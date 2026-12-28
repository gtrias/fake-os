# GIBSON — comparisons against the reference frames

References: frames extracted with ffmpeg from the dossier clips
(`hackers-1995.md`, «Clips viewed» table), downloaded with yt-dlp:
`Bmz67ErIRa4` (Movieclips, «Hack the Gibson», 155 s, 720p) and
`hTekDcdtVcg` (Jeremy Hart, «Hackers Virus Scene», 44 s, 270p).
The frames live in `refs/hackers/` (prefix `mc_` = Movieclips clip,
time within the clip; `vs_` = Jeremy Hart clip).

Captures made with `capture.js` (headless Chrome via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) with
`prefers-reduced-motion: reduce` to freeze the provisional
animations; the states are skipped with the `window.HACKERS.*` hooks
(fake-os chrome, not the film's).

`compare_*.png` montages: reference on the left, build on the right.

- `compare_s1_towers` — `mc_01_12_towers` (MC 1:12, text towers)
  vs the `s1` state.
- `compare_s1_labels` — `mc_01_16_labels` (MC 1:16, neon-outline
  labels) vs `s1`.
- `compare_s1_flight` — `mc_01_27_corridor` (MC 1:27, flight
  corridor) vs `s1`.
- `compare_s2_calm` — `mc_00_26_grid_calm` (MC 0:26, green/yellow wall)
  vs `s2`.
- `compare_s2_attack` — `mc_00_36_grid_attack` (MC 0:36,
  lilac/red wall) vs `s2-attack`.
- `compare_s3_launching` — `mc_00_02_launching` (MC 0:02, «LAUNCHING»
  sign) vs `s3-launch`.
- `compare_s3_eating` — `mc_00_05_eating` (MC 0:05, character
  eating numbers) vs `s3-attack`.
- `compare_s3_davinci` — `mc_00_51_tanker` (MC 0:51, red wire)
  vs `s3-davinci`.

## Differences that remain (provisional, not invented)

- Colours: the tower blue (#2040a0–#2040c0) and the ground lilac
  are from the dossier (A-); the exact values of the neons, greens and
  attacks are working values (I) in `hackers/style.css`.
- Typography: the dossier has a Gap; the thick poster and the
  monospace are inference (I).
- The flight is a 2.5D simulation (parallax layers + ground with
  `rotateX`), not a real camera flight; the film built the
  city with models and motion control (B, Morrison in Art of the
  Title).
- Not built: the 3D fractal preview, the real ship intercut,
  the television hack and the laptops.
- Texts, names and icons: the tribute's own; «system command shell»,
  «LAUNCHING» and «Da Vinci» are authorised by the dossier/commission.