# ENCOM OS — comparisons against the reference frames

References: frames extracted with ffmpeg from the dossier clip
(`tron-legacy-2010.md`, «Clips viewed» table), downloaded with yt-dlp:
`Qeh3E67brBs` (HK, Weyland, 268 s, 720p). The second dossier clip
(`45J_4J-hLm0`, AR — arcade) **does not reach the hidden office**, so
**S4 has no frames**: its view is provisional (source C) and has no
comparison, as the dossier indicates («Open questions»).

Timing correction: the dossier places the tablet at HK 3:44, but in
the clip it appears at 3:46; the committed frame is `hk_03_46_tablet.jpg`.

Captures made with `capture.js` (headless Chrome via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) with
`prefers-reduced-motion: reduce` to freeze the provisional
animations; the states are skipped with the `window.TRON.*` hooks
(fake-os ones, not the film's).

`compare_*.png` montages: reference on the left, build on the right.

- `compare_s1_wall` — `hk_01_30_wall` (HK 1:30, wall in use) vs the wall
  with indicators, globe, video, stock and countdown.
- `compare_s1_zero` — `hk_04_22_wall_zero` (HK 4:22, countdown at zero)
  vs `setCountdown(0)`.
- `compare_s2_table` — `hk_03_18_table` (HK 3:18, light table) vs the
  table with thumbnails, panels, drawn keyboard and fingerprint reader.
- `compare_s2_eshell` — `hk_03_56_eshell` (HK 3:56, eshell terminal)
  vs the session with `ps -ef | grep` and `kill`.
- `compare_s3_tablet` — `hk_03_46_tablet` (HK 3:46, tablet) vs the
  tablet with blue/yellow blocks and percentages.
- `compare_s3_mobile` — `hk_02_52_mobile` (HK 2:52, mobile) vs the
  upload screen with the yellow bar.

## Differences that remain (provisional, not invented)

- Colours: the blue-grey line range #7090b0–#a0c0d0 and the
  yellow/green accents come from the dossier (A-); the exact values are
  working values (I) in `style.css`.
- Typography: (I) geometric sans in uppercase for the panels and
  monospace for the terminals; Rajdhani/Michroma/Share Tech Mono
  are web substitutes (Gap in the dossier).
- Wall: indicator names and values, city strip text and
  initial countdown value (04:00:00) are own/provisional
  (Gap in the dossier, except the mm:ss:cc format and the composition, A-).
- Table: the code columns text and the right panels are the tribute's own;
  the dossier only describes the structure (Python and C,
  uppercase headers, footer with user name, A-).
- S4: no frames (dossier Gap); the session structure
  (whoami/uname/login/ps/kill/history, laser at the end) and the panels
  top/iostat follow source C, and the dusty background is a description
  (C); all values are provisional.
- Not built: the dog video that pirates the wall (film content;
  here the video window is a placeholder), the Grid holograms and the
  interface sounds.