# BRASSARD — comparisons against the game frames

Game on the left, final build on the right. `_a` is the Brassard 7 (after
Fallout 3), `_b` the Brassard 15 (after Fallout 4). Times are clip times.

Fallout 3 frames show the screen tilted and slightly curved: they were
straightened by a four-corner projection on the ends of the screen's own
frame, to 1280×960. The in-game Fallout 4 frames (`s3_aid_b`, `s4_quests_b`,
`s4_workshops_b`) were straightened to the 1440×1080 of the official app,
which is already flat. A trace of the curve remains in the left halves.

Captures: `node pip-boy/capture.js <out-dir>` (headless Chrome, page at the
size of the frame, reduced motion, states set with `window.BRASSARD`).

- `s0_case_*` — F3 0:04 and E3 0:14, whole device.
- `s1_status_b`, `s1_status_a`, `s1_tox_a` — APP 0:32; F3 0:04 and 0:10.
- `s2_aptitude_b`, `s2_knacks_b` — APP 0:36 and 1:10.
- `s2_aptitudes_a`, `s2_skills_a`, `s2_general_a` — F3 0:15, 0:33 and 0:50.
- `s3_weapons_b`, `s3_junk_b`, `s3_components_b`, `s3_aid_b` — APP 2:32, 3:23 and 3:26; F4G 12:16.
- `s3_aid_a` — SB 0:49, amber.
- `s4_quests_b`, `s4_workshops_b`, `s4_stats_b` — F4G 16:00 and 20:29; APP 4:23.
- `s4_notes_a` — N3 0:11.
- `s5_map_b`, `s5_map_border_b` — APP 5:26 and 4:53. The coast is another one on purpose.
- `s5_worldmap_a`, `s5_localmap_a` — LM 0:05 and 1:36.
- `s6_radio_b` — APP 6:01.
- `s7_stream_b`, `s7_boot_b`, `s7_figure_b` — APP 0:04, 0:11 and 0:13.

Names, texts, figure, items, icons, map and numbers differ on purpose.
«DEMO MODE» belongs to the app and is left out.
