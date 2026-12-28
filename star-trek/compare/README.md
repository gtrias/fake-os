# LYRA — comparisons against the reference frames

References: frames extracted with ffmpeg from the dossier clip
(`star-trek-tng-lcars.md`, «Clip viewed» table), downloaded with yt-dlp:
`yYQstX10yv8` (DA, 293 s, 960×720). The frames live in
`refs/star-trek/` (prefix = clip; the time is within the clip).

Captures made with `capture.js` (headless Chrome via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) with
`prefers-reduced-motion: reduce` to freeze the provisional
animations; the states are skipped with the `window.LYRA.*` hooks
(fake-os chrome, not the system's).

`compare_*.png` montages: reference on the left, build on the right.

- `compare_v1_console` — `da_01_19_t79` (DA 1:19, sloped console and
  wall panel) vs `v1-touch`.
- `compare_v2_wall` — `da_02_34_t154` (DA 2:34, wall data
  panel) vs `v2`.
- `compare_v3_schema` — `da_02_22_t142` (DA 2:22, ship diagram)
  vs `v3`.
- `compare_v4_table` — `da_01_58_t118` (DA 1:58, situation table)
  vs `v4`.

## Differences that remain (provisional, not invented)

- Palette and typography: the tribute's own (I); the palette measured
  on the frames and the series' lettering are not copied (design
  protected by CBS; the dossier has a Gap for the font name).
- Frames: curve arcs redrawn (I), not the silhouette of the
  series' elbows (A- describes the shape; it is redrawn).
- Ship diagram: the trace is a tribute's own ship (I); the
  series shows its own ship (A-).
- Density and layouts: provisional (I); the reference is a
  960×720 clip with video grain.
- Not built: the sound is not analysed (I); the navigation has no
  documented menu logic (I) and here there are only chrome tabs.