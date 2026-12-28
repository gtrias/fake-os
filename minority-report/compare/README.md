# VIDRE — comparisons against the reference frames

References: frames extracted with ffmpeg from the dossier clips
(`minority-report-2002.md`, «Clips viewed» table), downloaded with
yt-dlp: `33Raqx9sFbo` (MR, 108 s, 720p) and `vrYKQiyeNv0` (PI, 601 s,
480×272). The frames live in `refs/minority-report/` (prefix =
clip; the time is within the clip). All remain as the dossier's
visual references.

Captures made with `capture.js` (headless Chrome via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) with
`prefers-reduced-motion: reduce` to freeze the provisional
drift; the states are skipped with the `window.VIDRE.*` hooks
(fake-os chrome, not the system's).

`compare_*.png` montages: reference on the left, build on the right.

- `compare_v1_glass` — `mr_00_12_t12` (MR 0:12, the curved screen
  with the digit strip at the top edge) vs `v1`.
- `compare_v1_frags` — `mr_00_24_t24` (MR 0:24, fragments floating at
  different depths) vs `v1`.
- `compare_v2_gestures` — `mr_00_34_t34` (MR 0:34, the gloves with
  the fingertips lighting up) vs `v2-drag` (fragment grabbed, moved
  and zoomed with the simulated gestures).
- `compare_v3_lists` — `pi_01_30_t90` (PI 1:30, column of small
  white text) vs `v3`.
- `compare_v3_files` — `pi_01_50_t110` (PI 1:50, grid of cards
  with photo) vs `v3`.
- `compare_v3_ruler` — `pi_04_20_t260` (PI 4:20, coordinate rule
  below) vs `v3`.

## Differences that remain (provisional, not invented)

- The film's screen is glass added in postproduction (B, MIT
  News): the curve here is a CSS simulation (perspective and side
  darkness), not measured (I).
- Palette: the background, images and lights extremes are samples of
  the dossier (A-); the exact values are working values (I) in
  `minority-report/style.css`.
- Typography: the dossier has a Gap; the condensed mono is a
  provisional substitute (I).
- Fragments: the film's are video in gray and white; here they are
  gray CSS drawing (the checklist asks for a redrawn drawing), with
  blurred edges and depth (A- for the principle; I for the shape).
- Gesture thresholds (click < 400 ms, sweep > 0.0012 frac/ms)
  not documented: provisional (I).
- Data and texts (names, addresses, digits, clock): the tribute's
  own; no film dialogue or on-screen text is
  transcribed.
- Not built: the precogs in the pool, the wooden ball with the
  name, the sound; the cursor is absent by design (A-).