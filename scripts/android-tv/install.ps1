param([string]$App)
$ErrorActionPreference = 'Stop'
$main = Join-Path $App 'src\main'
$java = Join-Path $main 'java\com\game\invadersmustdie'
$activity = Join-Path $java 'MainActivity.java'
$source = [IO.File]::ReadAllText($activity)
if (!$source.Contains('extends TvActivity')) {
    $anchor = 'WebSettings settings = game.getSettings();'
    if (!$source.Contains('class MainActivity extends Activity') -or !$source.Contains($anchor)) {
        throw 'Check Android TV integration points in MainActivity.java'
    }
    $source = $source.Replace('class MainActivity extends Activity','class MainActivity extends TvActivity')
    $source = $source.Replace($anchor, "configureTv(game);`r`n        $anchor")
    [IO.File]::WriteAllText($activity, $source)
}
Copy-Item -LiteralPath "$PSScriptRoot\TvActivity.java" -Destination $java

$file = Join-Path $main 'AndroidManifest.xml'
[xml]$manifest = [IO.File]::ReadAllText($file)
$ns = 'http://schemas.android.com/apk/res/android'
$root = $manifest.DocumentElement
$application = $root.SelectSingleNode('application')
$launcher = $application.SelectSingleNode("activity[@*[local-name()='name'] = '.MainActivity']/intent-filter[category/@* = 'android.intent.category.LAUNCHER']")
if (!$launcher) { throw 'Missing MainActivity launcher' }
foreach ($name in 'android.software.leanback','android.hardware.gamepad','android.hardware.screen.landscape') {
    $node = $root.SelectSingleNode("uses-feature[@* = '$name']")
    if (!$node) {
        $node = $manifest.CreateElement('uses-feature')
        [void]$node.SetAttribute('name',$ns,$name)
        [void]$root.InsertBefore($node,$application)
    }
    [void]$node.SetAttribute('required',$ns,'false')
}
[void]$application.SetAttribute('banner',$ns,'@drawable/tv_banner')
$category = 'android.intent.category.LEANBACK_LAUNCHER'
if (!$launcher.SelectSingleNode("category[@* = '$category']")) {
    $node = $manifest.CreateElement('category')
    [void]$node.SetAttribute('name',$ns,$category)
    [void]$launcher.AppendChild($node)
}
$manifest.Save($file)

Add-Type -AssemblyName System.Drawing
foreach ($lang in 'eng','ukr') {
    $folder = if ($lang -eq 'ukr') { 'drawable-uk-xhdpi' } else { 'drawable-xhdpi' }
    $dir = New-Item -ItemType Directory -Force -Path "$main\res\$folder"
    $image = [Drawing.Image]::FromFile("$PSScriptRoot\..\..\art\google-play\android-tv\$lang\banner.png")
    $banner = [Drawing.Bitmap]::new(320,180)
    $graphics = [Drawing.Graphics]::FromImage($banner)
    try {
        $graphics.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.DrawImage($image,0,0,320,180)
        $banner.Save("$($dir.FullName)\tv_banner.png",[Drawing.Imaging.ImageFormat]::Png)
    } finally {
        $graphics.Dispose()
        $banner.Dispose()
        $image.Dispose()
    }
}
