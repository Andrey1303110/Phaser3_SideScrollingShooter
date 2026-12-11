# Changelog

## 2.1.4

- Align bridge traffic with the road in Dnipro, Henichesk, and Vinnytsia. Move the Donetsk beacon onto the slag heap’s tower.
- Give waterfronts a clearer shoreline and bluer water, especially in Luhansk. Lower the skyline in cities without water, and raise Lviv’s tower and add a blinking beacon.
- Redraw the fireball at twice the resolution, soften its opacity, and align it with the particle effect.
- Help fighters, including the Su-47 and Su-57, climb above the dragon before launching missiles.
- Show the percentage of damage the dragon takes in the workshop. The first defense upgrade reduces it to 97%, and each subsequent upgrade reduces the remaining damage by another 3%.
- Add all campaign and Operation Daybreak maps and enemy types to endless survival once the expansion unlocks.

## 2.1.3

- Reduce haze over city waterfronts so reflections and moving ripples are clearer.
- Brighten Chain Lightning and give Storm Pulse a more visible expanding wave. Update both skill previews.
- Match the Operation Daybreak button to the campaign header buttons, center it between the map legend and mission card, and remove its arrow.
- Make fighters more likely to climb into missile firing position when the dragon is above them.
- Give FPV drones a gradual dash, limited steering toward the dragon, and a higher motor pitch that rises as they accelerate.

## 2.1.2

- Add dragon defense as a workshop stat. It starts at 100%, increases by 3% per upgrade, and reduces incoming damage. Existing saves carry their fourth stat’s level over to defense.
- Update the workshop, the guide, and the English and Ukrainian opening briefings to describe dragon defense.
- Increase the base fireball size by 10%.

## 2.1.1

- Animate all 30 city backgrounds with location-specific details, including drifting smoke, working cranes, blinking beacons, lighthouse beams, bridge traffic, boats, flags, and fountains.
- Clean up traces of the original skies around spires and in gaps between buildings.

## 2.1.0

- Move Operation Daybreak mission 12, Overload, from Vologda to Kaliningrad. Replace the scrolling waterfront, move the map marker, and edit the Ukrainian and English briefings and voice recordings.
- Halve background music in combat and on the campaign map. Fade the music back in over 900 ms after dialogue and boost Marta's voice with gentle peak limiting.
- Name the commander-in-chief Ostap Vernyhora and move speaker labels farther from portraits. Add language-specific interface settings and widen the English Introduction button to fit on one line.
- Give helicopters a 75% chance to attempt a dodge when incoming player fire is detected. Speed up fighters, slow down strategic aircraft, and extend homing missile flight time and guidance.
- Let Chain Lightning arc from the Scorching Beam to aircraft within 35 pixels on either side of its centerline, including when the beam misses them directly.
- Add a blinking green light to FPV drones, speed up their approach and dash by about 12%, and raise their dash motor playback rate by 30%.

## 2.0.1

- Apply fixed collision damage to the dragon. Helicopters deal 80 damage, fighters deal 105, and strategic aircraft deal 125.
- Enlarge the workshop upgrade hint and achievement notifications. Center notifications in the column left of the upgrade cards and list all active skills under the dragon.
- Stop the previous wing sound when switching workshop tabs.
- Place the intro replay next to the campaign report and unlock it after the opening dialogue sequence.
- Redesign dialogue panels with larger speaker names and roles, portraits that extend beyond their frames, full-width subtitles, and a next button in the upper-right corner.
- Boost Marta's original Daybreak voice recordings during playback. Lower background music to 2.5% during dialogue and restore its previous volume afterward.

## 2.0.0

- Add Operation Daybreak, a 15-mission expansion unlocked after the main campaign, with a separate map, progression, and mission records.
- Add a campaign epilogue, mission briefings, and a replayable Daybreak finale with Ukrainian and English voiceovers, subtitles, and new character portraits.
- Introduce FPV drones with a warning before they charge and a distinct motor sound, Ka-52 and Mi-28N helicopters with guided rockets, and Su-47 and Su-57 jets with two-missile salvos. Track drone kills separately.
- Rework campaign navigation with a vertical map legend, flags anchored to completed markers, a pulsing current-mission marker, larger crystal balances, and easier access to mission reports.
- Redesign the skill tree and workshop with consistent preview sizes, highlighted unlock milestones, clearer status icons, and a distinct animation for each stat upgrade.
- Add a first-visit achievement guide and highlight unclaimed rewards in the main menu and on achievement tabs. Use location artwork for campaign milestones.
- Show level progress and experience gains as percentages, with level-up notifications. Use a green health bar, center the enemy wave counter below the battlefield, and hide the fire button when auto-fire is enabled.
- Choose fixed arrows, a fixed joystick, or a floating joystick that appears where you touch the left half of the battlefield.
- Carry purchased upgrades and unlocked skills from the chosen campaign branch into endless survival. Apply double XP once the corresponding skill is unlocked.
- Request browser fullscreen when the player accepts the disclaimer. Use the full landscape viewport and adapt layouts on resize, with larger dialogue text, menus, touch targets, and pause controls. Show the current episode and city on the Daybreak pause screen.
- Use Pangolin for Ukrainian and DishOut for English throughout the game interface, including the bilingual language picker.
- Add a new opening illustration, a rounded loading bar with a flying dragon, and dedicated victory and defeat screens. Players can retry directly after a defeat.
- Darken foreground trees for better enemy visibility, lower the dawn and sunset suns, and correct the silhouette of the Vinnytsia clock tower. Shorten the time between enemy spawns in campaign missions 2–5.
- Add a campaign map melody and localized mission-start calls followed by a short beat. Synchronize wing sounds with flight animations, lower missile launch and upgrade volumes, and fade battle audio over 200 ms when pausing.
- Increase the dragon's visible size as it matures in combat and in the workshop, keeping its combat hitbox the same size. Update crystal animations and play a sound when an achievement reward is claimed.
- Unlock a copper-and-gold final dragon form inspired by the opening illustration when all four upgrades reach level 30.
- Validate saved progress, settings, upgrades, and records while preserving support for older mission saves. Include Daybreak progress in the reset action.
- Show localized asset-loading errors with a retry option and allow play to continue when only optional assets are missing.
- Refactor battle controls, backgrounds, skills, and dialogue playback. Add voiceover export and validation scripts, update voiceover documentation and the bundled web build, and add Capacitor configuration.

## 1.15.2
- Minor fixes in code

## 1.15.1

- Count enemy aircraft still to come or still in play. Keep aircraft shot down as the mission record.
- Match campaign skill unlocks to the voiced briefings after victories in missions 3, 6 and 9. Remove the briefing overlay.
- Spawn campaign aircraft in random groups that grow by one possible aircraft every three missions.
- Scale achievement rewards from one to ten crystals and credit the difference once for previously claimed rewards.

## 1.15.0

- Show upgrade prices as groups of crystals and remove stray pixels from five aircraft frames.
- Require landscape orientation to start or play. Show a rotation prompt in portrait and resume when the device turns back.
- Unlock campaign skills after winning missions 4, 7 and 10. Show the thresholds in the skill tree, on mission cards and alongside the original briefing audio.
- Narrow the alternating double shot to 20 degrees on either side of the straight shot.
- Enable both skill branches, double experience and purchased stat upgrades in survival.
- Track the best number of aircraft downed per mission, including the last recorded sortie from older saves.

## 1.14.1

- Revise Ukrainian interface wording and campaign captions, and use «Апгрейд» consistently with the recorded introduction.
- Fix corrupted symbols in the double-experience HUD.

## 1.14.0

- Alternate a straight fireball with a pair fired 30 degrees above and below it. Update the skill preview and show which mission first benefits from each unlock.
- Add a replay button for the campaign introduction, automatically play newly unlocked mission briefings, and redesign voice language selection.
- Show remaining enemy aircraft during campaign missions and save the last sortie's count on each mission card.
- Award one crystal when the player claims an unlocked achievement. Animate the faceted crystal as it rotates and flies to the wallet.
- Smooth the dragon's wing and leg animation and update its appearance every five levels across all four stats.
- Remember the last upgrade tab and enlarge the dragon, stat icons, and purchase controls in the workshop.
- Align helicopter rocket exhaust with the nozzle and flight direction, and give strategic aircraft slower, smoother altitude changes.

## 1.13.0

- Helicopters and jets can dodge incoming player fire, with a cooldown between attempts.
- Speed up helicopter maneuvers and shorten aircraft reload times. Standard jets remain the fastest aircraft, followed by strategic jets and helicopters.
- Replace the missile interception sound and allow 1.5 seconds for combat effects to finish before showing the victory result.
- Refresh the six English Google Play screenshots and remove 80 unused voice clips.

## 1.12.6

- Restore survival as the campaign victory condition and remove the aircraft quota.
- Aim helicopter rockets at the dragon on launch, giving the player a predictable path to dodge or intercept.

## 1.12.5

- Require players to survive and shoot down at least one third of campaign aircraft. Show mission progress during play.
- Shorten helicopter entry and spread their aiming positions across available airspace.

## 1.12.4

- Tinify sprites.

## 1.12.3

- Add six sound effects for combat, healing, and achievements.
- Play a single impact sound when the fire beam hits multiple targets.
- Update campaign navigation, mission details, and skill previews.
- Update the helicopter sprite.

## 1.12.2

- Small text fixes.

## 1.12.1

- Small fixes.

## 1.12.0

- Update skills effect.
- Update dragon sprites.
- Update icons.
- Add promo screenshots.

## 1.11.2

- Sequenced interface animations and scene transitions with async/await. Main menu cards now appear one at a time, and the disclaimer prompt fades in after the text while tap-to-continue stays available throughout.

## 1.11.1

- Enlarged the disclaimer text and let paragraphs wrap to the available screen width.
- Softened the confirmation prompt animation. Players can tap anywhere to continue or drag to scroll longer text.

## 1.11.0

- Added full voice acting for the campaign introduction and all 15 mission briefings, with 83 recorded lines per localization. Skobeeva speaks Russian in the Ukrainian version and English in the English version.
- Rewrote campaign dialogue to develop Bondarenko’s partnership with the dragon and explain skill branches, milestone rewards and achievement patches during the relevant briefings.

## 1.10.3

- Added lines for the President to the Mariupol and Donetsk briefings in Ukrainian and English.
- Updated the voiceover scripts and added JSON versions with all 83 lines per localization, grouped by character.

## 1.10.2

- Refined the landmarks in the first eight campaign panoramas, including Odesa's opera house, Kharkiv's Derzhprom and Lviv's Rynok Square.
- Added the Central Park entrance arch, the Roshen fountain and School No. 2 to the Vinnytsia waterfront panorama.

## 1.10.1

- Fix briefing autoplay sound, fires sound stopping
- Increase exp gain

## 1.10.0

- Redrew the player as a compact young dragon in level flight. Its torso tilts 45° while the muzzle points forward and the hind legs trail behind. All six wingbeats share the same face, scales and fire origin.
- The dragon matures each time all four upgrades reach another ten levels. Horns and a copper crest develop through level 40, then the gold markings deepen with each milestone. The menu, upgrade previews and both game modes reflect the player's saved progress.
- All ages use the same display scale and collision bounds. The finished flight animations ship as a PNG atlas with named frames.

## 1.9.0

- Added an achievement hall to the main menu with 32 awards across five categories. Each award shows its unlock condition and progress in English or Ukrainian.
- Added in-game notifications for newly earned awards. Achievement progress is saved between sessions, and existing saves receive credit for milestones they already track.

## 1.8.1

- Added animated contra-rotating propellers to the Tu-95 and glowing jet exhaust to the other three strategic bombers. The Tu-95 uses propellers for both numeric and string atlas frame names.

## 1.8.0

- Redrew the green dragon with shaded scales and more detailed wings, preserving the six flight poses, 8 FPS cadence and frame-3 wing sound.
- Added detailed fighter, bomber and helicopter artwork at twice the original atlas resolution, keeping world sizes and collision bounds unchanged.
- Aligned helicopter rotor overlays with the new artwork and retained the dragon's mouth emission point.
- Extended the beam and its hit band to the visible camera edge, beyond the movement area's side margin.

## 1.7.0

- Added a permanent choice between Attack and Defense after the first victory in Kharkiv. The next two skills unlock after the first victories in Vinnytsia and Dnipro.
- Added the skill tree to Upgrades, the next skill to the stats screen, and first-victory rewards to mission cards.
- Added double fire, piercing fireballs, and an automatic beam for Attack. Added a shield, life steal, and double campaign experience for Defense.
- Illustrated the skill tree and added animated previews for all six skills, with matching effects in battle.
- Aligned fire and beam emission with the dragon's mouth, tucked effects behind its head, and tapered the beam's origin in battle and previews.

## 1.6.1

- Added a card highlight, icon pulse and a sparkling dragon effect when applying an upgrade.
- Made upgrade effects brighter and matched their colors to the icons.

## 1.6.0

- Stopped automatically playing briefings when opening completed mission cards.
- Doubled the size of completed-mission flags on the campaign map.
- Added a staggered fade, slide and scale entrance for the three main menu cards.
- Enlarged small labels across menus, mission details, settings, upgrades and the game HUD.
- Centered multiline button labels and wrapped long translations without shrinking below a readable size.
- Improved text contrast and canvas text sharpness on high-density displays.
- Made the disclaimer readable with scrolling on smaller screens.

## 1.5.4

- Moved animation durations, transition delays and timer settings into a shared timing config.
- Centralized resource names, translation and storage keys, events and state identifiers.

## 1.5.3

- Fixed held movement carrying the dragon off screen during the end-of-level transition.
- Halved helicopter aiming delays and increased flight speeds by 20%.

## 1.5.2
- Updated city artwork and added level-specific clouds, sun and moon with independent parallax speeds.

## 1.5.1
- Added saved auto-fire and separate joystick/fire-button opacity settings.
- Moved pause away from screen edges and enlarged health bars and score text.

## 1.5.0

- Replaced all 15 level backgrounds with new location artwork.
- Added three-layer, frame-rate-independent parallax in campaign and endless modes.

## 1.4.0

- Increased dialogue text and next-button sizes.
- Added a persistent FPS counter toggle in settings.
- Unified UI typography, buttons and spacing across game screens.
- Redesigned upgrades and improved dialogue readability.
- Removed unused assets and the obsolete mission card, preserving voiceovers.
- Redesigned the campaign map with mission details, district selection and a separate report.
- Added briefing replay and campaign progress feedback.
- Redesigned the main menu with an animated dragon and responsive mode cards.
- Added settings for sound, language and progress reset with confirmation.
- Made the settings panel compact and added a back arrow.

## 1.3.2

- Expanded the introduction with controls, experience and upgrade guidance.
- Updated voiceover scripts in Ukrainian and English.

## 1.3.1

- Fixed rapid menu transitions and mission card animation cleanup.
- Improved touch controls, background sizing and upgrade handling.
- Fixed enemy attack timer cleanup and health bar positioning.
- Corrected location names.

## 1.3.0

- Added a story introduction and unique mission dialogues in Ukrainian and English.
- Added Russian dialogue for Skobeeva in the Ukrainian version.
- Added text-only playback until new voiceovers are ready.
- Fixed mission selection during the introduction.

## 1.2.0

- Added animated helicopter rotors.
- Added helicopter hovering, rocket attacks and random flight maneuvers.
- Added level-based helicopter speed and attack timing.

## 1.1.3

- Fixed repeated briefings when reopening the same mission.

## 1.1.2

- Redesigned pause menu.
- Fixed audio playback during screen transitions.

## 1.1.1

- Added an in-game guide.
- Improved mobile controls and game balance.
- Fixed gameplay bugs.

## 1.1.0

- Global refactoring.

## 1.0.1

- General fixes.

## 1.0.0

- Initial release.
