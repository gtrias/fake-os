# GALENA — comparisons against the reference frames

References in `../../refs/mgs-codec/`. Both sources are on archive.org, whose
robots.txt only closes `/control/` and `/report/` to all agents.

- `sd_pNN_MM_SS_S_*.png` — clip SD: [Metal Gear Solid (PS), Extreme mode, 1:54:02, by Matt Powell](https://archive.org/details/MetalGearSolid_Extreme_15402), a Speed Demos Archive run of the first game on PlayStation. The name gives the part, minute and second of the "IQ" files, 320x240, 30 frames a second. The frames are not retouched.
- `es_manual_p21_*.jpg` — page 21 of the [Spanish PlayStation manual, SLES-01734](https://archive.org/details/SLES01734_Manual_JPG), 600 dpi scan.

Captures made with `node mgs-codec/capture.js <out-dir>`: headless Chrome,
picture of 1280x896, states set with the `window.GALENA.*` hooks (not game UI).

Each `compare_*.jpg`: frame on the left, build on the right. No frame is filmed
at an angle. Clip SD keeps the height of the game and narrows the width to 0.89,
so its frames are brought back to the 320x224 grid. They are also lightened
(gamma 1.6), because the video is very dark: compare positions and shapes in
them, not colours.

- `compare_1_s1_received` — S1, received call. Part 2, 2:25.5.
- `compare_2_s1_tuned` — S1, call made by tuning, `PTT` lit. Part 3, 2:45.0.
- `compare_3_s1_memory` — S1, call from the memory, four lines. Part 13, 4:05.2.
- `compare_4_s2_call`, `compare_4b_s2_call_manual` — S2, the call plate. Part 7, 5:53.9, and the manual.
- `compare_5_s3_idle` — S3, idle. Part 13, 3:55.6.
- `compare_6_s3_tuning` — S3, left arrow held. Part 3, 2:09.0. The line under the dial blinks, and is out in the frame.
- `compare_7_s3_calling` — S3, transmitting. Part 3, 2:12.5.
- `compare_8_s4_memory` — S4, the memory. Part 13, 4:02.2.
- `compare_9_opening` — the portraits open from a strip. Part 2, 2:25.3.
- `cap_phone_360` — the build at 360 px wide.

## Differences that remain

By design (homage):

- Portraits, names, frequencies, talks, bitmap letters and the place of S2.
- The game shows its own scene and a radar in S2.

Not matched:

- The portraits are flatter and more graphic than the painted ones of the game.
- The dialogue uses the visitor's own sans serif on the 320x224 grid. Its
  strokes differ from the bitmap font of the game. Six measured lines are
  within 5 px with Liberation Sans, the font of these captures.
- The thin frame, the boxes behind the labels and arrows, and the boxes and
  lines of the memory cannot be seen in clip SD, whose dark tones are lost.
  They follow the dossier.
- Colours follow the dossier. The clip shows whiter figures.
