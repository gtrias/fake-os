# ESPER — comparisons against the reference frames

References: frames extracted with ffmpeg from the dossier clips
(`blade-runner-1982.md`, «Clips viewed» table), downloaded with yt-dlp:
`vLIllB1JVm4` (BR — Bunt, whole scene, 209 s, 720p) and `8-Rw-XAsBhM`
(PA — ThexBorg, 260 s, 720p). The PA clip adds no new structural
information (cyan and brown already in BR); it is used to confirm them.

Captures made with `capture.js` (headless Chrome via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) with
`prefers-reduced-motion: reduce` to freeze the provisional
animations; the states are skipped with the `window.ESPER.*` hooks
(fake-os chrome, not the film's).

`compare_*.png` montages: reference on the left, build on the right.

- `compare_overview` — `br_00_34_overview` (BR 0:34, wide view) vs
  the `idle` state with grid, cross and readouts.
- `compare_cyan` — `br_01_02_cyan_move` (BR 1:02, monochrome cyan in
  motion) vs `moving` (moved cross, counters mid-count,
  lamp on).
- `compare_readouts` — `br_01_53_readouts` (BR 1:53, ZM/NS/EW readouts)
  vs the same readouts in `idle`.
- `compare_rects` — `br_02_16_rects` (BR 2:16, concentric rectangles)
  vs `zoom`.
- `compare_print` — `br_03_10_print` (BR 3:10, instant photo) vs
  `print` (paper copy with the enlarged face).

## Differences that remain (provisional, not invented)

- Colours: the warm ~#b0b080, the cyan, the grid blue and the
  readouts #a0a0a0–#a0b0c0 are dossier approximations (A-); the
  exact values are working values (I) in `style.css`.
- Typography: the dossier has a Gap on the readouts font; «thin,
  monospaced and outlined» is the frame description and the
  web substitute is chosen by (I).
- Photo: image generated for fake-os, not the film's; the route
  points and the ZM/NS/EW values are the tribute's own.
- Phase durations, counter rhythm, grain and scanlines and the
  mechanical sound: Gap in the dossier, provisional.
- Not built: the perspective turn inside the photo (behind it the
  pearl curtain) and the voice.