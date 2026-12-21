# Phaser3_SideScrollingShooter

Phaser 3 side-scrolling shooter with a campaign, an endless mode, English and Ukrainian dialogues, and persistent player upgrades.

On Android phones, play in landscape orientation. Move with the left controls and hold the fire button on the right. Connecting a keyboard or mouse does not switch the phone to desktop mode.

Desktop browsers and Google Play Games on PC use a 16:9 viewport. Move with WASD or the arrow keys, hold Space or the left mouse button to fire, and press Esc or P to pause or resume. Settings show keyboard bindings on PC and control opacity sliders on phones. Auto-fire is available on both.

The Android Studio host checks the system feature `com.google.android.play.feature.HPE_EXPERIENCE` before loading the game and appends `InvadersPC/1` to the WebView user agent on PC. Keep this check in MainActivity when migrating the Android wrapper. The packaged game uses the same asset URL and Play Billing integration on both platforms.

Use Node.js 22.15.0 or newer and install dependencies with `npm ci`.

Animation durations, UI delays and timer variation are configured in `src/scripts/timing.js`, grouped by scene or prefab. Millisecond settings use the `_MS` suffix; animation rates use `_FPS`. Weapon reloads and level-specific enemy timings remain in the gameplay configuration in `src/scripts/constants.js`.

- `npm start` starts the Webpack development server.
- `npm run build` creates the production site in `dist/`.

Keep HD images and their atlas JSON files in `src/assets/hd/`, mirroring the paths under `src/assets/`. Update both versions when changing artwork. Webpack copies both sets unchanged, so a clean build needs no upscaling tools.

On Windows PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`.

Progress is stored locally on the device using WebView local storage. Clearing the app data removes the save. When storage is unavailable, the game continues with in-memory progress.

Choose **About the game** in the main menu for a short guide to the story, touch controls, game modes, combat and upgrades. Swipe horizontally or tap the large tabs/arrows to change sections; drag vertically to scroll. The guide follows the selected English or Ukrainian language and adapts to different landscape screen sizes.

The repository currently tracks `dist/`, and the Pages workflow publishes that directory directly. Rebuild before deploying source changes. See [REVIEW.md](REVIEW.md) for the code review, fixes and remaining limitations.

The Moscow mission uses the 1977 instrumental recording of the Soviet anthem, performed by the Soviet Ministry of Defence orchestra conducted by N. Mikhailov. [Recording and provenance on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Soviet_Union_national_anthem_(instrumental),_1977.oga).
