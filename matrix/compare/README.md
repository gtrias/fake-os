# MATRIX — comparisons against the reference frames

References: frames extracted with ffmpeg from the dossier clips
(`matrix-1999.md`, «Clips viewed» table), downloaded with yt-dlp:
`YYNFwguI_OQ` (op, 23 s), `kdAMq5LdAvs` (kn, 128 s), `MvEXkd3O2ow`
(nb, 155 s), `0PxTAn4g20U` (tr, 26 s) and `-Ddyt-eYofE` (sh, 226 s).
The frames live in `refs/matrix/` (prefix = clip; the time is
within the clip).

Captures made with `capture.js` (headless Chrome via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) with
`prefers-reduced-motion: reduce` to freeze the provisional
animations; the states are skipped with the `window.MATRIX.*` hooks
(fake-os chrome, not the film's).

`compare_*.png` montages: reference on the left, build on the right.

- `compare_s1_rain` — `op_00_02_rain` (OP 0:02, code rain) vs
  the `s1` state.
- `compare_s1_title` — `op_00_07_title` (OP 0:07, title forming)
  vs `s1-title`.
- `compare_s2_terminal` — `op_00_19_terminal` (OP 0:19, green terminal)
  vs `s2`.
- `compare_s3_cabin` — `nb_00_04_cabin` (NB 0:04, ship cabin)
  vs `s3`.
- `compare_s4_nmap` — `tr_00_20_granted` (TR 0:20, warning and
  offline nodes) vs `s4-granted`.
- `compare_s4_schema` — `tr_00_23_schema` (TR 0:23, network schema)
  vs `s4-schema`.

## Differences that remain (provisional, not invented)

- Rain density and brightness: the reference is a 640×266 clip
  (upscaled); the build uses 20 px cells at 1280×960 with provisional
  tail and alpha (I).
- Glyphs: hand-drawn for the tribute (I); the film's are Whiteley's
  katakana (B) and are not transcribed.
- S2: the cut to the big grainy close-up is (I); the reference texts
  are not transcribed.
- S3: fifteen monitors and their layout are provisional
  (A- says ~10–15); the blue, magenta and cyan are from the dossier (A-),
  the exact values (I).
- S4: the structure is described from the dossier (A-/B), not
  transcribed; the names and parameters are the tribute's own (I); the
  bluish green is from the dossier (A-).
- Not built: the zoom inside a character of the opening (I) and the sound.