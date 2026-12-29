# WAVE — comparisons against the reference frames

References: frames extracted with ffmpeg from the dossier clip
(`her-2013.md`, «Clips viewed» table), downloaded with yt-dlp:
`f9Hg1x-Ctlw` (IN, 282 s) and `MewaWzkA9SU` (IO, 81 s), both 720p.
The frames live in `refs/her/` (prefix = clip; the time is within
the clip). `in_00_01_t1` («OS¹» box), `in_00_06_t6` (wide monitor
shot), `in_01_20_t80` and the IO frames (`io_*`, the same scene with
subtitles) remain as the dossier's visual references.

Captures made with `capture.js` (headless Chrome via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) with
`prefers-reduced-motion: reduce` to freeze the provisional
animations; the states are skipped with the `window.HER.*` hooks
(fake-os chrome, not the system's).

`compare_*.png` montages: reference on the left, build on the right.

- `compare_v1_install` — `in_01_16_t76` (IN 1:16, monitor with the
  rectangle and the trace) vs `v1`.
- `compare_v3_voice` — `in_00_30_t30` (IN 0:30, voice questions
  with the screen not changing) vs `v3-q`.
- `compare_v3_circle` — `in_01_26_t86` (IN 1:26, the trace closes in
  a circle) vs `v3-circle`.
- `compare_v3_done` — `in_01_28_t88` (IN 1:28, cream screen with
  only the icon diagonal) vs `v3-done`.
- `compare_v2_rest` — `in_01_28_t88` (IN 1:28) vs `v2`: the rest
  screen is a tribute extrapolation; the dossier has a Gap for what
  is shown after the setup.

## Differences that remain (provisional, not invented)

- Palette and typography: the tribute's own (I); the values measured
  on the frames and the film's font (dossier: Gap) are not
  copied.
- Trace: redrawn drawing (the dossier checklist asks for own drawing,
  not the OS1 trace); the film's tangled ribbon and ring are not
  reproduced.
- Icons: thin-outline little squares redrawn with simple symbols
  (A- describes them; I redraws them); their meaning is a Gap in the
  dossier.
- Voice: simulated with text subtitles; the film's dialogue is not
  transcribed (I) and the questions are paraphrases of the A- descriptions
  (sociability, man's or woman's voice, relationship with the mother).
- Rhythms and durations: provisional (I); the setup sound is not
  analysed in the dossier.
- Not built: no face or avatar (A-/C); the screen does not respond to
  any input (the interaction is by voice).