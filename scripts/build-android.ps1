param(
    [switch]$SkipWeb,
    [switch]$Signed,
    [switch]$TestBuild,
    [switch]$ResetPasswords,
    [string]$Project = "$HOME\AndroidStudioProjects\InvadersMustDie2",
    [int]$VersionCode
)
$ErrorActionPreference = 'Stop'
if ($TestBuild -and ($Signed -or $ResetPasswords)) { throw 'Conflicting signing options' }
$Signed = !$TestBuild
Set-Location (Split-Path $PSScriptRoot)
$Project = (Resolve-Path -LiteralPath $Project).Path
$app = Join-Path $Project 'app'
$assets = Join-Path $app 'src\main\assets'
$www = Join-Path $assets 'www'
$wrapper = Join-Path $Project 'gradlew.bat'
if (!(Test-Path $wrapper) -or !(Test-Path "$www\index.html") -or
    !(Select-String -LiteralPath "$app\build.gradle.kts" -SimpleMatch 'applicationId = "com.game.invadersmustdie"' -Quiet)) {
    throw "Unexpected Android project: $Project"
}
if (!$SkipWeb) {
    # Ordinary terminals may only expose the older system Node on PATH.
    $candidates = @((Get-Command node.exe -All -ErrorAction SilentlyContinue).Source)
    $candidates += "$HOME\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
    $node = $null
    foreach ($candidate in $candidates) {
        if (!$candidate -or !(Test-Path -LiteralPath $candidate -PathType Leaf)) { continue }
        $runtime = & $candidate -p 'process.versions.node'
        if (!$LASTEXITCODE -and [version]$runtime -ge [version]'22.15.0') {
            $node = $candidate
            break
        }
    }
    if (!$node) { throw 'Node.js >= 22.15.0 required' }
    Write-Host "Building dist with Node.js $runtime"
    $env:Path = (Split-Path $node) + ';' + $env:Path
    & $node node_modules/webpack/bin/webpack.js --mode production
    if ($LASTEXITCODE) { throw 'Webpack build failed' }
}
foreach ($file in 'index.html','main.js','phaser.js','assets') {
    if (!(Test-Path "dist\$file")) { throw "Missing dist\$file" }
}
& "$PSScriptRoot\android-tv\install.ps1" -App $app
# AndroidManifest.xml uses @drawable/logo for both icon and roundIcon.
Copy-Item -LiteralPath 'dist\assets\icons\google-play-512.png' -Destination "$app\src\main\res\drawable\logo.png"
if (Get-ChildItem -LiteralPath dist -Filter '*.map' -File -Recurse) {
    throw 'Source maps found in dist. Rebuild without -SkipWeb.'
}
$version = (Get-Content package.json -Raw | ConvertFrom-Json).version
if ($version -notmatch '^\d+\.\d+\.\d+[-+a-zA-Z0-9.]*$') { throw 'Invalid package version' }
$gradleFile = Join-Path $app 'build.gradle.kts'
$original = [IO.File]::ReadAllText($gradleFile)
$codePattern = [regex]'(?m)^([ \t]*versionCode[ \t]*=[ \t]*)(\d+)(?=[ \t]*(?://[^\r\n]*)?\r?$)'
$namePattern = [regex]'(?m)^([ \t]*versionName[ \t]*=[ \t]*)"[^"\r\n]*"(?=[ \t]*(?://[^\r\n]*)?\r?$)'
if ($codePattern.Matches($original).Count -ne 1 -or $namePattern.Matches($original).Count -ne 1) {
    throw "Expected one literal versionCode and versionName in $gradleFile"
}
$previousCode = [int]$codePattern.Match($original).Groups[2].Value
$nextCode = if ($Signed) { $previousCode + 1 } else { $previousCode }
if ($PSBoundParameters.ContainsKey('VersionCode') -and $VersionCode -ne $nextCode) {
    throw "Automatic versionCode is $nextCode. Omit -VersionCode."
}
Write-Host "Android versionName=$version versionCode=$nextCode"
$backup = Join-Path $Project 'www.previous'
$stage = Join-Path $Project "www-stage-$PID"
if (Test-Path $stage) { throw "Directory already exists: $stage" }
Copy-Item -LiteralPath dist -Destination $stage -Recurse
# Keep the first manual copy outside the packaged assets.
$old = if (Test-Path $backup) { Join-Path $Project "www-old-$PID" } else { $backup }
if (Test-Path $old) { throw "Directory already exists: $old" }
[IO.Directory]::Move($www,$old)
try { [IO.Directory]::Move($stage,$www) }
catch { [IO.Directory]::Move($old,$www); throw }
if ($old -ne $backup) {
    if ((Split-Path $old) -ne $Project -or (Split-Path $old -Leaf) -ne "www-old-$PID") { throw 'Unexpected backup path' }
    Remove-Item -LiteralPath $old -Recurse -Force
}
$flags = @('-p',$Project,'-I',"$PSScriptRoot\game-version.gradle","-PgameVersion=$version")
$flags += "-PgameCode=$nextCode"
if ($Signed) {
    [xml]$workspace = Get-Content -Raw -Encoding UTF8 "$Project\.idea\workspace.xml"
    $env:GAME_STORE = $workspace.SelectSingleNode('//option[@name="KEY_STORE_PATH"]').value
    $env:GAME_ALIAS = $workspace.SelectSingleNode('//option[@name="KEY_ALIAS"]').value
    if (!$env:GAME_ALIAS -or !(Test-Path -LiteralPath $env:GAME_STORE -PathType Leaf)) {
        throw 'Check the signing key in Android Studio'
    }
    $flags += @('--no-daemon','--no-configuration-cache','-PgameSigned=true')
    $profileDir = Join-Path $env:LOCALAPPDATA 'InvadersMustDie'
    $profileFile = Join-Path $profileDir 'android-signing.xml'
    $savePasswords = $ResetPasswords -or !(Test-Path -LiteralPath $profileFile)
    if (!$savePasswords) {
        $saved = Import-Clixml -LiteralPath $profileFile
        if ($saved.StorePath -ne $env:GAME_STORE -or $saved.Alias -cne $env:GAME_ALIAS) {
            throw 'Signing key changed. Check Android Studio and run with -ResetPasswords.'
        }
        $store = $saved.StorePassword
        $key = $saved.KeyPassword
    } else {
        Write-Host 'One-time setup. Windows will encrypt passwords for this account after verification.'
        $store = Read-Host 'Key store password' -AsSecureString
        $key = Read-Host 'Key password (Enter if same)' -AsSecureString
        if (!$key.Length) { $key = $store }
    }
    if ($store -isnot [securestring] -or $key -isnot [securestring] -or !$store.Length) {
        throw 'Missing signing passwords. Run with -ResetPasswords.'
    }
}
try {
    if ($Signed) {
        $env:GAME_STORE_PASSWORD = [Net.NetworkCredential]::new('', $store).Password
        $env:GAME_KEY_PASSWORD = [Net.NetworkCredential]::new('', $key).Password
    }
    & $wrapper @flags :app:assembleRelease :app:bundleRelease
    if ($LASTEXITCODE) { throw 'Gradle build failed' }
} finally {
    $env:GAME_STORE_PASSWORD = $null
    $env:GAME_KEY_PASSWORD = $null
}
$output = "$app\build\outputs"
$apk = "$output\apk\release\app-release.apk"
$metadata = Get-Content "$output\apk\release\output-metadata.json" -Raw | ConvertFrom-Json
if ($metadata.elements[0].versionCode -ne $nextCode -or $metadata.elements[0].versionName -cne $version) {
    throw 'Gradle produced an unexpected Android version'
}
$aab = "$output\bundle\release\app-release.aab"
Add-Type -AssemblyName System.IO.Compression.FileSystem
foreach ($packageFile in @($apk, $aab)) {
    $archive = [IO.Compression.ZipFile]::OpenRead($packageFile)
    try {
        if ($archive.Entries.FullName -like '*assets/www/*.map') { throw "Web source maps found in $packageFile" }
        if ($packageFile -eq $aab) {
            $mapping = $archive.GetEntry('BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map')
            if (!$mapping -or !$mapping.Length) { throw 'R8 mapping missing from the app bundle' }
        }
    } finally { $archive.Dispose() }
}
$tools = "$env:LOCALAPPDATA\Android\Sdk\build-tools\35.0.0"
function Get-ApkDigest($file) {
    $info = & "$tools\apksigner.bat" verify --print-certs $file
    if ($LASTEXITCODE -or !(($info -join "`n") -match 'certificate SHA-256 digest: ([a-fA-F0-9]{64})')) { throw "Cannot verify $file" }
    return $Matches[1]
}
$releaseDigest = 'd03311c27ef161d2bb0b0b1cf6993f5c678d7d6d1eceee749642052b78380d09'
$digest = Get-ApkDigest $apk
$cert = & keytool.exe -printcert -jarfile $aab
if ($LASTEXITCODE -or (($cert -join '') -replace ':','') -notmatch $digest) {
    throw 'APK and AAB signing certificates do not match'
}
if ($Signed -and $digest -ne $releaseDigest) {
    throw 'Unexpected signing certificate. Check the key in Android Studio.'
}
if (!$Signed) { Write-Warning 'For testing only. Do not upload to Google Play.' }
if ($Signed -and $savePasswords) {
    New-Item -ItemType Directory -Force -Path $profileDir | Out-Null
    # Windows PowerShell protects SecureString fields with current-user DPAPI.
    [pscustomobject]@{
        StorePath = $env:GAME_STORE
        Alias = $env:GAME_ALIAS
        StorePassword = $store
        KeyPassword = $key
    } | Export-Clixml -LiteralPath $profileFile
}
$destination = if ($Signed) { 'android-output' } else { 'android-local\test' }
$dest = New-Item -ItemType Directory -Force -Path $destination
Copy-Item $apk,$aab -Destination $dest.FullName
$mappingDir = New-Item -ItemType Directory -Force -Path "android-local\maps\$version"
$buildType = if ($Signed) { 'release' } else { 'test' }
Copy-Item "$output\mapping\release\mapping.txt" "$($mappingDir.FullName)\mapping-$nextCode-$buildType.txt"
if ($Signed) {
    if ([IO.File]::ReadAllText($gradleFile) -cne $original) {
        throw "Gradle file changed during the build. Check $gradleFile before retrying."
    }
    $updated = $codePattern.Replace($original, '$' + '{1}' + $nextCode)
    $updated = $namePattern.Replace($updated, '$1"' + $version + '"')
    $tempFile = "$gradleFile.$PID.tmp"
    [IO.File]::WriteAllText($tempFile, $updated)
    [IO.File]::Replace($tempFile, $gradleFile, "$gradleFile.previous")
    Write-Host "Updated $gradleFile"
}
Write-Host "APK and AAB: $($dest.FullName)"
