# WOPR — comparisons against the reference frames

References: frames extracted with ffmpeg from the dossier clips,
downloaded with yt-dlp (MGM `YIh41wZEd5c` and `O1HuoYIsfhI`; Movieclips
`bh2ShAQ4lw0`, `9RRGvAB4HF8`, `F7qOV8xonfY`, `MpmGXeAtWUw`; the fan
4K extract `Lmr9iaFr694`). The MGM «Shall We Play A Game?» clip ends
at 3:59, so the later frames of the SP section (conversation, side
choice, first strike, maps) come from the 4K extract, which matches
the official clip (dossier: «The content matches the official MGM
clip»).

Captures made with headless Chromium (`viewport` 1280x960,
`deviceScaleFactor` 1.25 → PNG 1600x1200) with
`prefers-reduced-motion: reduce` to freeze the provisional
animations; the states are skipped with the `window.WOPR.*` hooks
(inspection hooks, not the film's).

`compare_<view>.png` montages: reference on the left, build on the
right.

- `compare_s1_logon` — `lg_01_10_logon` (block cursor at the `LOGON:`)
  vs the S1 boot.
- `compare_s1_help` — `lg_01_35_help` («Help Logon» + «HELP NO…») vs
  the `HELP NOT AVAILABLE` response.
- `compare_s1_games` — `lg_02_10_games` (help games + list) vs
  the full list with `GLOBAL THERMONUCLEAR WAR`.
- `compare_s1_conversation` — `sp_05_00_conversation` vs the conversation
  with Joshua.
- `compare_s1_side` — `sp_05_20_choose_side` vs broken contours +
  `WHICH SIDE DO YOU WANT?`.
- `compare_s1_strike` — `sp_05_30_first_strike` vs `AWAITING FIRST
  STRIKE COMMAND` + thick line.
- `compare_s2_table` — `mc4_00_32_table` vs the kill ratio table with
  the time band.
- `compare_s3_tictactoe` — `mc10_00_30_tictactoe` vs the wall with the
  tic tac toe.
- `compare_s3_strategy` — `mc11_00_42_strategy` vs the strategies list.
- `compare_s3_final` — `mc11_01_40_final` vs the final message letter
  by letter.
- `compare_s3_wall` — `mc7_00_40_wall` vs the full wall.

## Differences that remain (provisional, not invented)

- Colours: only the S1 cyan comes from dossier samples
  (`#4ff1fd`–`#67fafd` on `#030308`–`#061423`); the S2/S3 green, the
  map blue/red/green, the counter orange and the S3 blue-white are
  working values (I) in `wopr/style.css`.
- Typography: VT323 is the fans' choice (C); the film's real font is
  not identified. The horizontal scanlines are a CSS overlay (I), not
  the optical striping of the video.
- Vector maps: simplified contours traced by eye from the frames (I),
  not measured geography; trails and explosions are provisional
  animations (the dossier gives no sequence or rhythm).
- Tic tac toe: game presets and rhythm (6 s / 12 s) are provisional
  (dossier: sequence and rhythm Gap).
- Kill ratio table: headers and 49/72 MILLION from the dossier (A-);
  MILITARY SUBS / TACTICAL AIRCRAFT / GROUND FORCES rows and
  percentages 12/39/58/69/22/45/70/89 read by this worker from the
  MC4 clip (0:30–0:34); the right column cut off in the frames
  (Gap) is not built; the column layout is an approximation (I).
- Strategies list: the first 15 rows from the dossier; INDIA
  PAKISTAN WAR, MEDITERRANEAN WAR, HONGKONG VARIANT, TURKISH HEAVY,
  NATO INCURSION, ICELAND ESCALATION and VIETNAMESE RETALIATION read
  by this worker from the MC11 clip (0:42–0:56). Order and scroll
  rhythm: Gap.
- Orange counters: dossier values (8342, 3513, 9055, 4456, 8754,
  6566); in the film they change between frames, here they are fixed.
  The small label above each counter is a Gap (no reading): it is
  drawn without text.
- S2 clocks: start values 45:34:08 / 27:58:26 (A-); in the film the
  seconds change between frames (MC4 shows 45:34:03 / 27:58:23), here
  they count at 1 s from these values.
- The monitor glass reflects David and the room (A-): not
  reconstructed (not interface).
- Not built: S4 (WOPR and LED launch code), S5 (school terminal and
  Pan Am), Joshua's voice, keyboard sound.