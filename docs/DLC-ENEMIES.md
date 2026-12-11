# DLC enemies

The new types appear only in Operation Daybreak. Campaign and endless selection
still use the original helicopter, jet and strategic jet. DLC missions start with 15
targets and reach 300 in mission 15. The attack timings below are base values. FPV windup,
DLC helicopter aim and launch intervals, and DLC jet salvo intervals are reduced by
5% in missions 1–5, 7.5% in 6–10, and 10% in 11–15.

| Missions | Original types | FPV | Ka-52 | Mi-28N | Su-47 | Su-57 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1–2 | 85 | 15 | 0 | 0 | 0 | 0 |
| 3–5 | 75 | 15 | 10 | 0 | 0 | 0 |
| 6–8 | 65 | 15 | 10 | 10 | 0 | 0 |
| 9–11 | 55 | 15 | 10 | 10 | 10 | 0 |
| 12–14 | 45 | 15 | 10 | 10 | 10 | 10 |
| 15 | 40 | 15 | 12 | 12 | 11 | 10 |

Largest remainders convert percentages to exact counts. Original types split
their share evenly. Debuting types enter fourth in their first mission. At most
two DLC types appear consecutively; the remaining order is shuffled per attempt.

- FPV: 138px/s approach, 1000ms tracking after entry, a 600ms pause, then
  a fixed-bearing 368px/s dash. Contact damage 25, interceptable by shield;
  reward 150. Counts as a mission target and life-steal kill, with separate drone
  casualty statistics. The 4-second electric motor loop is shared across drones,
  capped at volume 0.24, plays at 1.15× speed and rises to 1.33× during a nearby dash,
  pauses with the scene and is destroyed on shutdown.
- Ka-52: 90% base helicopter speed, at least 900ms aiming and 3200ms between
  launches; reward 350. Mi-28N: 80%, 1100ms, 2800ms, reward 375.
- Both helicopters: guided rockets at 220px/s, 45 degrees/s steering for 2500ms,
  then straight flight; expire at 6000ms. Damage 35, interception reward 100.
- Su-47: 250px/s, 2600ms salvo interval, reward 450. Su-57: 290px/s,
  2300ms salvo interval, reward 500. Both fire two ordinary jet missiles 333ms
  apart. Destroying/stopping the aircraft cancels its pending second launch.

Art sources, final prompts and ElevenLabs sound provenance are
in `art/source/dlc-enemies`. All sprites face left in side projection. Mi-28N's
main and tail rotor blades are drawn from its rotor configuration, not painted
into the sprite. Game atlases are packed at 2x logical resolution.

Su-47 and Su-57 are named frames in `src/assets/sprites/jet.png` and its JSON.
Ka-52, Mi-28N and FPV are named frames in `helicopter.png` and its JSON.

Run `npm run voiceover:check` to verify dialogue exports.
