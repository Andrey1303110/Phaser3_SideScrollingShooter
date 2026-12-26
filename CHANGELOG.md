# Changelog

## 2.19.1

- Keep small movements proportional near the center of both fixed and floating touch joysticks.
- Clear the directional arrow highlight correctly when a touch ends.

## 2.19.0

- Support Android TV with localized launcher banners, remote and gamepad controls, and TV-specific help. Enable auto-fire by default on TV.
- Support Android 8 and newer in the Android build.

## 2.18.1

- Redraw bridge approaches in Perm, Irkutsk and Samara and align traffic with the riverside roads across repeating panorama tiles.
- Improve the Kazan bridge approach and draw passing cars behind the bridge towers.
- Clean up building and tree transitions in the Kaliningrad, Ryazan and Tomsk panoramas.

## 2.18.0

- Give purchased F-16s missile evasion, quicker attacks and wider formation spacing. Show both jets in the workshop and animate their arrival on purchase.
- Increase enemy pressure in missions 1–6, limit random survival maps to completed missions and hold vampirism at 4/5 while health is full.
- Align tutorial rings, navigation buttons and achievement counters on tablets. Move FPS beside pause and show the mission and city in the pause menu.
- Keep the dragon still during pause, reposition the Su-25 exhaust and clean up skyline artifacts in Lviv, Mariupol, Zaporizhzhia and Kakhovka.
- Redraw the Vinnytsia water tower with an animated city flag.
- Add English and Ukrainian Android TV store artwork and replace the previous promotional video with an English short.

## 2.17.0

- Improve mobile controls with eight-direction arrow movement, persistent touch firing, minimum control opacity and clearer tutorials.
- Resume interrupted battles through the pause menu, synchronize skill timers with battle speed, and support Android back navigation, safe-area insets and differentiated vibration.
- Fix mission reward animation, collision and shield statistics, player-only skill charging, records and campaign skill selection.
- Add six air-defense interception achievements worth 42 crystals, and exclude unchosen branch achievements from completion counts.
- Set the experience curve to 1,000 initial XP and a 1.25 growth multiplier. Recalculate existing levels without reducing progress.
- Recover local saves from a backup, handle damaged records, prevent concurrent browser writes and report save failures.
- Improve mobile text layout, damage information and startup localization. Keep player-facing text in localization files and simplify save parsing and control-flow logic.
- Add regression checks for progression, achievements, rewards and save recovery.

## 2.16.1

- Add the missing animated three-blade tail rotor to the Mi-24 in combat and the field guide.
- Show the F-16's animated exhaust in the field guide and adjust the preview to fit the plume.

## 2.16.0

- Redesign the pause menu with bonus crystal objectives, progress and collected rewards. Slow the background action, zoom in on the dragon and ease back into combat on resume.
- Add a saved frame rate limit with 30, 60, 90, 120 FPS and unlimited options.
- Expand the field guide with allied aircraft, animated aircraft previews, updated missile artwork and revised descriptions in both languages.
- Set S-500 missile damage to 75 and highlight completed dragon evolution requirements on the upgrade screen.
- Sync the Android launcher icon with the Google Play artwork during builds.

## 2.15.1

- Enable R8 and Android resource shrinking. Verify that the app bundle includes the R8 mapping for Google Play crash reports.
- Keep JavaScript source maps locally and exclude them from the website, APK and app bundle.
- Handle Play Billing connection callbacks on the Android UI thread so the game can report store errors and retry safely.

## 2.15.0

- Show a fullscreen dragon evolution animation and the bonus earned when all four stats reach each five-level milestone. Delay achievement notices until the animation ends.
- Raise the Lviv TV mast and simplify the town hall tower. Add blinking lights to both landmarks.
- Refine the proportions of Kyiv’s Motherland Monument and add beacons to the sword, shield and pedestal.

## 2.14.1

- Restore fullscreen on desktop browsers when the player clicks or presses Enter or Space on the title screen.
- Show the desktop controls on startup and accept Enter or Space on the disclaimer screen. Holding a key no longer advances through both screens.

## 2.14.0

- Unlock Upgrade, Achievements and Survival after missions 1, 3 and 5. Show the required mission on locked buttons and highlight each new option with a one-time guide.
- Update English and Ukrainian briefings and voice recordings to introduce each unlock.
- Scale helicopter evasion from 50% to 90% and fighter and interceptor evasion from 35% to 75%. Heavy bombers now attempt to evade only 5% of incoming threats.
- Update the Android builds to AndroidX Core and WebKit 1.18.0 and Fragment 1.9.2.

## 2.13.0

- Keep Scorching Beam and Storm Pulse active for half a second as the dragon moves, hitting targets that enter their range.
- Count only the player's kills toward skill charges in Assault missions.
- Restore 5% of maximum health for every five aircraft destroyed with Life Steal. Update the skill preview and both translations.
- Shorten the gaps between Survival groups and waves and increase the pace more quickly.
- Soften the bright edges along the Donetsk skyline.

## 2.12.0

- Detect Google Play Games on PC and desktop browsers automatically. Use a 16:9 viewport on desktop and preserve phone touch controls.
- Add WASD movement, left mouse button firing and Esc or P to pause and resume. Keep arrow keys and Space available.
- Show desktop controls in the tutorial, settings and help in English and Ukrainian.

## 2.11.0

- Offer Operation Daybreak on Android as a one-time Google Play purchase after the main campaign. Restore ownership through Google Play and preserve existing mission progress.

## 2.10.3

- Use Android Back to pause or resume a battle. Pause gameplay and audio when the app moves into the background.
- Keep the screen awake, restore immersive mode on focus and simplify landscape orientation handling.
- Reload the game once after a WebView renderer failure and remove the unused nearby Wi-Fi permission.

## 2.10.2

- Remove campaign F-16 upgrade chatter from Daybreak assault missions in Pskov and Yaroslavl while keeping their original attack briefings.

## 2.10.1

- Improve the dragon's fire effect on Standard graphics with the same particle appearance and 20% fewer particles than on High graphics.
- Prevent overlapping wing sounds when opening the main menu and stop playback when leaving it.

## 2.10.0

- Add a hidden developer panel for unlocking campaign and Daybreak missions, granting 1,000 crystals, adjusting player and dragon upgrade levels, and toggling the in-game FPS counter.
- Refresh the loading screen artwork and center the main menu title and dragon above the footer controls.
- Refine allied aircraft movement and missile launch clearance in air assaults. Let the formation fly off and the camera zoom back before showing victory results.
- Use a shared background scroll speed across missions and adjust the Moscow anthem volume.

## 2.9.3

- Send enemies in faster waves in Daybreak air assaults and shorten enemy helicopter and fighter reloads by 25%.
- Stagger allied attacks, vary each pilot's flight and firing rhythm, and let Black Hawks open with different weapons.
- Raise the assault music volume and give F-16 missiles a distinct launch sound.
- Move Falcon and Breeze's radio exchanges into the English and Ukrainian briefings for missions 8 and 14.

## 2.9.2

- Show a one-time preview when players first select Operation Daybreak from the campaign map. The English and Ukrainian previews introduce VIP escorts, air assaults, air defense zones and the skills unlocked after DLC mission 3.

## 2.9.1

- Give motorboats and cabin boats in city backgrounds smoother outlines, shaded hulls, reflections and animated wakes. Their colors now follow the time of day.

## 2.9.0

- Turn Operation Daybreak missions 6, 8 and 14 into air assaults with 200, 350 and 500 targets. Two Black Hawks support the dragon in all three missions, joined by two F-16s in mission 8 and four in mission 14. Reinforcements replace lost aircraft without a workshop purchase.
- Send enemies in concentrated waves and zoom out by 25–35% while keeping controls and the HUD at their usual size.
- Add a quiet hard rock soundtrack, radio exchanges, flybys, tracer bursts and falling wreckage. Update the English and Ukrainian briefings and their voice recordings.
- Track assault records separately and preserve existing campaign progress.

## 2.8.2

- Keep the F-16 exhaust flame and damage smoke aligned with the nozzle during acceleration, braking and pitch changes.
- Detect head-on collisions at the F-16 nose, excluding the antenna. The contact area extends from the centre of the tail flag to the underside of the fuselage. Each collision costs one hit point and destroys the enemy.
- Keep the English “Purchased” label on one line on the F-16 workshop button.

## 2.8.1

- Give fighters, MiG-31s, heavy bombers, helicopters and the VIP escort distinct idle flight motion in the campaign and DLC. Each aircraft starts at its own point in the cycle.
- Unlock the F-16 pair for 50 crystals from mission 5. Purchased aircraft join campaign missions 9–15 and become available immediately in Survival.
- Give each F-16 five hit points, a health bar and damage smoke. Increase engagement frequency, limit launches to 45 degrees from forward and shrink allied missiles.
- Extend the pilots' story through missions 9–11 with Ukrainian and English voiceovers and update the workshop briefing.
- Sharpen menu icons, highlight affordable purchases and improve mission selection on completed map flags.

## 2.8.0

- Add a permanent pair of allied F-16s for 50 crystals, available from campaign mission 12. They fly autonomously in missions 12–15, intercept missiles, attack aircraft and adapt their formation, thrust and pitch to the dragon's movement.
- Introduce Falcon and Breeze in conditional campaign briefings with English and Ukrainian voiceovers.
- Refine campaign and DLC encounter pacing, missile behavior and enemy category labels. Make MiG-31 exclusive to DLC missions and remove Ka-50 from DLC encounters.
- Add aimed two-missile salvos for Su-47 and Su-57 with distinctive missile art.
- Redraw DLC skill icons, improve skill-tree layout and unlock the fourth skill after completing DLC mission 3.

## 2.7.1

- Reduce the size of Standard and HD images while keeping their formats and dimensions.
- Remove unused MP3 tags from English and Ukrainian dialogue. Encode higher-bitrate lines at 96 kbps and retain the existing audio stream for lines already at or below that bitrate.

## 2.7.0

- Give all speaking characters consistent fictional first and last names in Ukrainian and English.
- Fade from mission selection into combat, keep menu clicks audible through scene changes, and reveal results and rewards in sequence.
- Limit simultaneous aircraft in campaign and DLC missions, space out late waves, and scale campaign aircraft weapons by mission tier.
- Smooth fighter altitude changes, give fighters more room to start an overflight, and allow hits once two thirds of an aircraft is visible.
- Count ramming toward mission objectives and move the dragon’s rear contact boundary inward by 20% of its hitbox width.
- Give campaign ground missiles a chance to miss, with 10% for S-300, 5% for S-400 and 3% for S-500.
- Lower level XP requirements by another 15%. Increase fireball size and flight speed by 5% for every five levels reached in all four stats.
- Add intermediate achievements, increase late rewards, and highlight page controls when unclaimed rewards are in that direction. Award 3 crystals for choosing Attack and 6 for choosing Defense.
- Match the fireball across graphics settings with fewer particles on Standard. Strengthen water movement in Zaporizhzhia and clean up sky remnants around the Zaporizhzhia and Mariupol skylines.

## 2.6.1

- Keep Full HD at native resolution while adapting cosmetic effects to sustained frame times. Keep texture filtering enabled and avoid full-frame WebGL multisampling.
- Scroll native panorama strips, crop transparent HD rows and share a small effects atlas for city lights, ripples and engine glow.
- Reuse player shots, particle emitters and explosions. Limit particle counts, update HUD labels only on changes and skip unrelated projectiles in ground-effect checks.

## 2.6.0

- Add a first air-defense crossing over Ufa, introduce S-500 encounters over Tula and intensify the Kaliningrad finale. Update six English and Ukrainian briefing recordings.
- Stagger salvos, show a pulsing red reticle per launch, strengthen DLC helicopter projectiles and animate aircraft pitch around individual pivots.
- Charge the beam with 20 destroyed targets including interceptions. Only central fireballs can pierce two targets. Each upgrade now changes its stat by 2%.
- Allow overlapping fire sounds and fade the oldest when more than ten are playing.
- Render at 720p or 1080p with separate texture sets, load mission backgrounds on demand and restart after a graphics quality change.

## 2.5.3

- Redraw all 15 Voices on Air city panoramas at 1720 × 576 with more detailed skylines, waterfronts and reflections.
- Align bridge traffic, boats, lights, smoke, flags and the Kaliningrad lighthouse with the new artwork. Reposition the victory flag on the Moscow clock tower.

## 2.5.2

- Recharge the shield 30 seconds after a hit, absorb collisions and reduce Storm Pulse to 215 pixels.
- Add five ramming medals and hide DLC achievements until the map opens.
- Allow hits at 80% visibility and increase campaign spawn intervals by 15% from mission 4.
- Use single launches in the campaign, up to two in regular DLC missions and up to three in both special zones. Switch types after the first zone.
- Update the mission 12 briefing in both languages, add a defeat cue and improve upgrade feedback, menus and reports.

## 2.5.1

- Restore the original image formats and loading paths for campaign and DLC assets.
- Optimize PNG images in place while preserving dimensions and pixel alpha.

## 2.5.0

- Include Ukrainian and English Google Play screenshots for phones and tablets, the store icon and the feature graphic.
- Enlarge the final-form skill list and halve wing volume in the workshop and skill previews.
- Compress backgrounds and portraits with WebP and losslessly repack PNG artwork and icons.
- Select Kyiv missions 1, 4 and 7 directly via standard map markers linked to the printed Kyiv dot.
- Migrate progress to versioned snapshots with atomic purchases and session fallback.
- Award up to three crystals per campaign mission, with two hand-crafted objectives per mission and live progress on pause.
- Lower upgrade increments to 2.5% and XP requirements by 15%.
- Add a skippable first flight, damage feedback controls, evolution previews and persistent result cards.

## 2.4.1

- Restore 300 enemy aircraft in the Moscow finale.

## 2.4.0

- Use one Daybreak encounter configuration for mission cards and enemy spawns. Mission 1 features FPV drones, Mi-28N and Ka-50, and later combat missions add Su-47 and Su-57.
- Make the VIP helicopter follow the dragon with inertia and pitch. Enemies target the transport, and victory requires escorting it to the right edge after the countdown. Add escalating damage smoke and a distinct hit explosion.
- Let the dragon fly up to the left edge outside escort missions. Enemy aircraft become vulnerable after fully entering the viewport, and missiles can be intercepted beyond the edge.
- Rework ground missile salvos and guidance in the campaign, Daybreak and endless mode.
- Add the Moscow mission's soundtrack and victory sequence with credits.

## 2.3.0

- Turn three Daybreak episodes into VIP escort missions. Protect a Ukrainian Mi-2T with animated rotors, damage smoke, and a dedicated hull impact sound.
- Replace the Tula and Kaliningrad battles with timed S-400 crossings. Dodge missile salvos with player fire and offensive skills disabled.
- Give Daybreak its own aircraft roster. Move the MiG-31 to Daybreak as its sole strategic aircraft, with the Tu-95, Tu-160, and Tu-22M in the main campaign.
- Update and re-record the escort and air-defense briefings. Add three satirical Skobeeva broadcasts in Samara, Pskov, and Yaroslavl.

## 2.2.1

- Restore the original enemy counts across all 15 main campaign missions.

## 2.2.0

- Add S-300 missiles from campaign mission 12 and S-400 missiles from Daybreak mission 1. S-400 launches become more frequent in later missions.
- Give both missiles larger, distinct sprites and animate their vertical launch, steering fins, and boost toward the dragon.
- Add proximity bursts with visible fragments. A near miss deals half the damage of a direct hit.

## 2.1.5

- Enlarge and redraw boats with distinct hulls and wakes. Slow them to just above the waterfront scroll speed.
- Make traffic follow the shape and slope of the bridge deck.

## 2.1.4

- Align bridge traffic in Dnipro, Henichesk, and Vinnytsia. Adjust the Donetsk beacon and raise Lviv’s tower with a blinking light.
- Make waterfronts bluer and clearer, especially in Luhansk. Lower dry city skylines.
- Redraw the fireball, soften it, and align the particles. Improve fighter climbs, including the Su-47 and Su-57.
- Show damage taken in the workshop. The first defense upgrade lowers it to 97%.
- Unlock all maps and enemy types in endless mode when Daybreak opens.

## 2.1.3

- Clear waterfront haze and improve Chain Lightning, Storm Pulse, and their previews.
- Adjust the Daybreak button, fighter climbs, and FPV dash, steering, and audio.

## 2.1.2

- Add defense to the workshop, carry over existing upgrade levels, and update the guide and intro.
- Increase fireball size by 10%.

## 2.1.1

- Animate all 30 city backgrounds and clean up the skyline edges.

## 2.1.0

- Move Daybreak mission 12 to Kaliningrad and update its map, artwork, and briefings.
- Rebalance music and dialogue. Update speaker labels and localized interface settings.
- Improve aircraft dodges, homing missiles, FPV behavior, and the Scorching Beam’s lightning reach.

## 2.0.1

- Set collision damage to 80 for helicopters, 105 for fighters, and 125 for strategic aircraft.
- Refine the workshop, dialogue panels, intro replay, and audio mixing.

## 2.0.0

- Add Operation Daybreak, a 15-mission expansion with a separate map, records, bilingual voiceovers, and a replayable finale.
- Add FPV drones, Ka-52 and Mi-28N helicopters, Su-47 and Su-57 fighters, and separate drone kill tracking.
- Revamp the campaign map, skill tree, workshop, achievements, battle HUD, and localizations.
- Add movement presets, fullscreen and responsive layouts, new opening and result screens, retry, and updated scenery and audio.
- Carry upgrades and branch skills into endless mode. Add dragon growth and its copper-and-gold final form.
- Validate saved progress, support optional asset recovery, and add voiceover tooling and Capacitor setup.

## 1.15.2

- Minor code fixes.

## 1.15.1

- Count remaining aircraft and track kills separately. Spawn random enemy groups.
- Unlock skills after missions 3, 6, and 9 to match the briefings. Remove the briefing overlay.
- Raise achievement rewards and credit earlier claims.

## 1.15.0

- Require landscape mode, show crystal prices, and clean up aircraft sprites.
- Move skill unlocks to missions 4, 7, and 10. Enable both skill branches in survival.
- Narrow double fire to 20° and save best mission kill counts.

## 1.14.1

- Update Ukrainian wording and fix the double-XP display.

## 1.14.0

- Alternate straight and double fire. Show skill milestones and remaining enemies.
- Add intro replay, briefing autoplay, and a new language picker.
- Add crystal rewards, dragon growth, workshop polish, and smoother aircraft effects.

## 1.13.0

- Add aircraft dodges, retune flight speeds and reloads, and delay victory results for combat effects.
- Update the interception sound and store screenshots. Remove unused voice clips.

## 1.12.6

- Restore survival-only mission victories and lock helicopter rockets to their launch bearing.

## 1.12.5

- Require survival and one-third of enemy kills. Show mission progress and improve helicopter entry and spacing.

## 1.12.4

- Compress sprites.

## 1.12.3

- Add combat and reward sounds, improve campaign and skill screens, and update the helicopter sprite.

## 1.12.2

- Minor text fixes.

## 1.12.1

- Minor fixes.

## 1.12.0

- Update skill effects, dragon sprites, icons, and screenshots.

## 1.11.2

- Stagger menu cards and smooth screen transitions and disclaimer prompts.

## 1.11.1

- Improve disclaimer readability, scrolling, and tap-to-continue.

## 1.11.0

- Voice the intro and all 15 briefings in both languages. Revise the story and explain skill and achievement milestones.

## 1.10.3

- Add the President to the Mariupol and Donetsk briefings and update bilingual voiceover scripts.

## 1.10.2

- Refine campaign landmarks and add the Roshen fountain and other Vinnytsia landmarks.

## 1.10.1

- Fix briefing autoplay and fire audio. Increase XP gain.

## 1.10.0

- Redraw the young dragon and add growth stages tied to all four upgrades.

## 1.9.0

- Add 32 achievements, bilingual progress tracking, and unlock notifications. Credit eligible saves.

## 1.8.1

- Animate Tu-95 propellers and add jet exhaust to the other strategic aircraft.

## 1.8.0

- Redraw the dragon and aircraft, realign rotors, and extend the beam to the screen edge.

## 1.7.0

- Add permanent Attack and Defense branches with six skills, campaign milestones, and animated previews.
- Align fire and beam effects with the dragon’s mouth.

## 1.6.1

- Add workshop upgrade animations with icon pulses and sparks.

## 1.6.0

- Stop replaying briefings on completed mission cards. Enlarge completion flags and animate menu cards.
- Improve text size, wrapping, and contrast. Make the disclaimer scrollable.

## 1.5.4

- Centralize timing settings and game identifiers.

## 1.5.3

- Fix movement after mission completion and speed up helicopter flight and aiming.

## 1.5.2

- Update city art and add scrolling clouds, sun, and moon.

## 1.5.1

- Add saved auto-fire and separate control opacity settings. Improve the pause button and HUD.

## 1.5.0

- Replace all 15 backgrounds and add three-layer parallax to both modes.

## 1.4.0

- Redesign the menus, upgrades, and campaign map. Add mission details, briefing replay, and a campaign report.
- Improve dialogue and UI readability. Add settings for FPS, sound, language, and progress reset.

## 1.3.2

- Expand the intro’s gameplay guidance and update bilingual voiceover scripts.

## 1.3.1

- Fix menu transitions, touch controls, layout, upgrades, enemy timers, and location names.

## 1.3.0

- Add bilingual story and mission briefings with text playback and Russian lines for Skobeeva.
- Fix mission selection during the introduction.

## 1.2.0

- Add animated helicopter rotors, hovering, rockets, and level-based flight and attack timing.

## 1.1.3

- Fix repeated mission briefings.

## 1.1.2

- Redesign the pause menu and fix audio during transitions.

## 1.1.1

- Add a guide, improve mobile controls and balance, and fix bugs.

## 1.1.0

- Refactor game code.

## 1.0.1

- General fixes.

## 1.0.0

- Initial release.
