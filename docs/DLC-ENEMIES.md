# DLC enemies

Daybreak uses its own aircraft roster, with the MiG-31 as its sole strategic aircraft.
The main campaign's strategic aircraft are the Tu-95, Tu-160 and Tu-22M. Endless
mode combines both rosters once Daybreak is unlocked. Mission 1 has 15 targets,
and the Moscow finale has 300. Missions 4, 10 and 13 use timed VIP escorts
with additional attackers assigned to the transport. Missions 3, 7 and 12 are silent
air-defense crossings. The attack timings below are base values. FPV windup,
DLC helicopter aim and launch intervals, and DLC jet salvo intervals are reduced by
5% in missions 1–5, 7.5% in 6–10, and 10% in 11–15.

| Missions | FPV | Ka-50 | Ka-52 | Mi-28N | Su-47 | MiG-31 | Su-57 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 40 | 35 | 0 | 25 | 0 | 0 | 0 |
| 2–3, 5–6 | 40 | 0 | 35 | 25 | 0 | 0 | 0 |
| 8–9, 11, 14–15 | 24 | 0 | 21 | 19 | 17 | 0 | 19 |
| 4 (escort) | 55 | 0 | 45 | 0 | 0 | 0 | 0 |
| 10 (escort) | 27 | 0 | 24 | 21 | 18 | 10 | 0 |
| 13 (escort) | 24 | 0 | 20 | 18 | 14 | 10 | 14 |

The table covers regular aircraft waves, including those in escort missions. Largest remainders convert percentages to exact counts.
Air assaults use the regular roster weights with concentrated drone, helicopter and fighter groups.
All three include two Black Hawks and free mission support independent of the campaign shop.
The HUD remains at normal size. Losses are replaced after 6.5 seconds.
The new briefing and records use the .assault suffix, preserving previous saves.

| Mission | Targets | F-16s in formation | World zoom | Aircraft cap |
| --- | ---: | ---: | ---: | ---: |
| 6, Omsk | 200 | 0 | 75% | 12 |
| 8, Pskov | 350 | 2 | 70% | 15 |
| 14, Yaroslavl | 500 | 4 | 65% | 18 |

Assaults spawn aircraft 85 ms apart, with 750 ms between waves and 2.4 s between groups.
When the aircraft cap is reached, the next slot is checked every 100 ms.
Enemy helicopter and fighter reload times are reduced by a further 25% in assaults.

The music loops at 24% volume. The briefings for missions 8 and 14 insert Falcon and
Breeze after Marta, using lines 4 and 5 from campaign scenes 12 and 14 respectively.
Each aircraft type shuffles its opening order at mission start. Pilots stagger their
first shots on contact and vary each reload by up to 15% around the formation's base
interval. One Black Hawk opens with tracers and the other with rockets.
Overlapping F-16 launches share one sound. Black Hawks keep the regular missile sound.

Mission cards list these aircraft and any extra attackers assigned to the transport.
The MiG-31 enters fourth in the regular roster for mission 10. The rest of the order is shuffled per attempt.

- FPV: 138px/s approach, 1000ms tracking after entry, a 600ms pause, then
  a fixed-bearing 368px/s dash. Contact damage 25, interceptable by shield;
  reward 150. Counts as a mission target and life-steal kill, with separate drone
  casualty statistics. The 4-second electric motor loop is shared across drones,
  capped at volume 0.24, plays at 1.15× speed and rises to 1.33× during a nearby dash,
  pauses with the scene and is destroyed on shutdown.
- Ka-52: 90% base helicopter speed, at least 900ms aiming and 3200ms between
  launches; reward 350. Mi-28N: 80%, 1100ms, 2800ms, reward 375.
- Ka-50 uses the campaign's Ka-50 sprite and unguided rockets.
- Ka-52 and Mi-28N: guided rockets at 220px/s, 45 degrees/s steering for 2500ms,
  then straight flight; expire at 6000ms. Damage 35, interception reward 100.
- Su-47: 250px/s, 2600ms salvo interval, reward 450. Su-57: 290px/s,
  2300ms salvo interval, reward 500. Both fire two ordinary jet missiles 333ms
  apart. Destroying/stopping the aircraft cancels its pending second launch.
- MiG-31: 185px/s, heavy strategic missiles, reward 500. First appears in mission 10.

Art sources, final prompts and ElevenLabs sound provenance are
in `art/source/dlc-enemies`. All sprites face left in side projection. Mi-28N's
main and tail rotor blades are drawn from its rotor configuration, not painted
into the sprite. Game atlases are packed at 2x logical resolution.

Su-47 and Su-57 are named frames in `src/assets/sprites/jet.png` and its JSON.
Ka-52, Mi-28N and FPV are named frames in `helicopter.png` and its JSON.

The VIP departs after 50 seconds in Perm, 62 in Irkutsk and 72 in Ryazan. The
escort succeeds once the transport reaches the right edge alive. The transport
takes five hits and follows the dragon at a short distance, easing into changes
of course and pitching with horizontal movement. The dragon's left flight
boundary leaves space for the transport behind it. Enemy drones, aircraft and ground missiles target the
transport. Orange-tinted aircraft are additional attackers assigned to the
escort. Escort records use their own entries for these three episodes.
Hull impacts use a dedicated short explosion sound. The engine emits light gray
smoke after the first hit. The second and third hits produce thicker, longer
plumes, and the fourth produces continuous dark smoke.

Tula and Kaliningrad use 39- and 49-second crossings through S-400 fire. A ground
marker precedes each launch. A brief targeting ring shows where the missile is
aimed as it launches. Kaliningrad groups some launches less than a second apart. Movement and
defensive shields are available throughout the crossing.
Aircraft waves, player fire, and automatic offensive skills are disabled. A
successful run records the percentage of health remaining.

Built-in ImageGen produced the Mi-2T sprite `src/assets/sprites/vip_helicopter.png`,
using a [Mi-2 photo](https://tvd.im/aviation/1449-mil-mi-2-hoplite.html) for the airframe
and the previous escort sprite for the painted finish. The 11.94 m fuselage displays
at about 170 game pixels, using the campaign's 18.17 m Mi-8 as the scale reference.
The game animates the three-blade main rotor and two-blade tail rotor at the same scale.
[Polish Aviation Museum, Mi-2T](https://muzeumlotnictwa.pl/en/eksponaty/wsk-mi-2t-wiarus-2/)
· [Vertical Flight Society, Mi-8](https://vertipedia.vtol.org/aircraft/getAircraft/aircraftID/117)
· [Czech Ministry of Defence, Mi-2 tail rotor](https://www.mo.gov.cz/scripts/detail.php?id=6294).

> Create a single new transparent 2D side-scrolling game sprite of an unarmed Ukrainian transport WSK PZL Mi-2T (Hoplite). First reference image is for Mi-2 airframe geometry only. Second reference image is for the game's painted-metal finish, palette and markings only. Strict orthographic right-facing starboard profile. Match the photo's genuine Mi-2 shape: very compact rounded bubble nose and sharply sloped two-pane windshield, short deep cabin with small rectangular side windows, distinctive raised bulky twin-engine housing perched directly above the cabin with round exhaust outlets, visible fixed tricycle landing gear with a small wheel beneath the nose and larger wheels under the rear cabin, and a long thin straight tapering tail boom with an upswept exposed tail gearbox at far left. Olive and sage camouflage, subtle metal panel detail, teal-gray glazing, one clear blue-over-yellow Ukrainian flag on the cabin side and a blue-over-yellow tail band, readable in a small sprite. Draw the rotor mast and both hubs for later procedural animation, with the tail hub on the visible side. Omit all rotor blades and their blur. Center the full airframe tightly within a wide transparent frame, with clear margin at all edges; keep the entire nose, tail, gearbox, wheels, and mast. Clean polished 2D game shading. No copied photo environment, registration markings, watermarks, text, armament, ground, or cast shadow.

Run `npm run voiceover:check` to verify dialogue exports.
