# GARBELL — comparisons against the reference frames

References: frames extracted with ffmpeg from the dossier clips
(`severance-mdr.md`, «Clips vistos» table), downloaded with yt-dlp at
1080p: `Gnffe374Upw` (SC), `U6EUG22elbs` (HC), `-xeW1-bSXBk` (CO) and
`h2kCUiftdF8` (CH). The frames live in `refs/severance-mdr/` (prefix =
clip; the time is within the clip). The `rect_*` files are the same
frames with the perspective corrected to a plane of 1600x1240 units.

Captures made with `capture.js` (headless Chrome via CDP, viewport
1280x960, and 360x740 for the narrow layout). The page clock is frozen
and moved with the `window.GARBELL.*` hooks (fake-os chrome, not the
system's).

`compare_*.jpg` montages: reference on the left, build on the right.

- `compare_monitor` — `rect_sc_00_04_monitor` (SC 0:04) vs the page.
- `compare_grid` — `rect_sc_00_12` (SC 0:12, sheet at 0% with the lens).
- `compare_group` — `rect_sc_00_50` (SC 0:50, the group found).
- `compare_drop` — `rect_sc_00_56` (SC 0:56, box 01 open, group leaving).
- `compare_100` — `rect_hc_00_22` (HC 0:22, the 100% box).
- `compare_dissolve` — `rect_hc_00_24` (HC 0:24, the screen in blocks).
- `compare_reward` — `rect_hc_00_30` (HC 0:30, figure on the summit) vs
  the tribute's own mountain and heron.
- `compare_card` — `co_02_05_card` (CO 2:05, card of the file index).
- `compare_card_flip` — `co_01_57_card_flip` (CO 1:57, a card falling).
- `narrow_360` — the four views at 360 px (no reference: own layout, I).

## Differences that remain

- On purpose: name, mark, file names, coordinates, digits, and the reward
  (mountain, heron and staging are the tribute's own).
- Typography: the fonts of the series are not identified. Montserrat
  (digits) and Outfit (names) are the closest free ones found; the
  flag of the 1 and the outlined «0% Complete» are not identical.
- The figures inside the filled bars are darker than in the frame, where
  they are hard to read.
- Not drawn: the vertical phosphor stripes, reflections of the ceiling
  and the blur of the camera.
- The card index floats over the scene in the clip, half transparent;
  here it is a screen of the terminal (I).
- The header between 0% and 100% is not in any frame (I).
