# MU/TH/UR 6000 — comparisons against the reference frames

References: frames extracted with ffmpeg from the dossier clips
(dossier `alien-1979.md`, «Clips viewed» table), downloaded with yt-dlp
from YouTube: `4ivoXZnkdyA` (UI), `2ywWFvjE-yU` (BT), `6Xr4VBgxr58`
(RT), `-ToFt7_fi9Q` (SO1). The mp4s are not committed; in
`../../refs/alien/` only the extracted JPGs remain (clip seconds from
the dossier) and two boot mosaics (`mosaic_ui_0_24`,
`mosaic_bt_0_32`).

Captures made with `capture.js` (headless Chrome via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) with
`prefers-reduced-motion: reduce` to freeze the provisional
animations; the states are skipped with the `window.MOTHER.*` hooks
(fake-os ones, not the film's).

`compare_*.png` montages: reference on the left, build on the right.

- `compare_s1_matrix` — `s1_address_matrix` (BT 1:04, noise + horizontal
  lines) vs the «OVERMONITORING ADDRESS MATRIX» table with the
  white line scanning it.
- `compare_s1_inquiry` — `s1_ready_inquiry` (UI 0:40, indicator +
  question with cursor) vs the test query with a two-line answer.
- `compare_s2_boot` — `s2_magenta_logo` (UI 0:02, block sign) vs
  the S2 panels lighting up.
- `compare_s3_orbit` — `s3_orbit_insertion` (UI 1:10) vs the S3 orbit
  graph with clock and columns.
- `compare_s4_counting` — `s4_selfdestruct_count` (UI 4:20, orange octagon
  + counter) vs S4 counting.

## Differences that remain (provisional, not invented)

- Colours: the S1 greens come from the dossier samples (A-:
  #78d890–#80e098 fresh lines, #28a858 answer, pure black); the rest
  of the tones (magenta, blue/cyan, orange, yellow-green, S4 red) are
  working values (I) in `style.css`, without a dossier sample.
- Typography: «Eurostile Extended» is an inference (Gap in the dossier);
  Michroma + Share Tech Mono are the web substitute chosen here (I).
- Address table codes and subsystem names: the dossier only
  reads «atmosphere, navigation, interface, deck…» (A-); the codes
  (AT-114, NV-207…) and the remaining half of the names are working values
  provisional (Gap).
- Rhythms: boot noise, matrix scan, light bar,
  sign duration and S4 counter rhythm are provisional
  (Gap in the dossier, except ~10-15 l/s for the answer, which is I).
- The S2 magenta sign text is not legible (A-/C): it is represented
  with decorative outline blocks, without text.
- Cases that are not built: the white room with 40 TVs and pilot lights
  (set design, not interface), the keyboard sound and hum; the helmet
  reflections are decorative and static.