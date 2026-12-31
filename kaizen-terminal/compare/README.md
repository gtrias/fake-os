# MOTH — comparisons against the reference frames

References: frames in `../../refs/kaizen-terminal/`. Nothing comes from YouTube. Sources in [docs/kaizen-terminal.md](../../docs/kaizen-terminal.md).

Captures made with `node kaizen-terminal/capture.js <out-dir>`: headless Chrome, stage at 1500 x 980, `prefers-reduced-motion: reduce`. The frame is on the left, corrected to the outer edge of the screen's bezel, and the tribute on the right, always the same window of the same units. Two frames are not corrected: `compare_s3_line` and the standing terminal.

| Picture | Frame |
|---|---|
| `compare_s1_talk`, `compare_s1_glass` | `ss_1beac9` |
| `compare_s1_runs` | `ss_2fc81e` |
| `compare_s2_case`, `compare_s2_standing` | `ss_e7f3d5`, `ss_c81868` |
| `compare_s3_line` | `T_20.88` |
| `compare_s4_lock`, `compare_s4_wrong` | `L_42.3`, `L_42.4` |
| `compare_s5_letters` | `L_65.6` |
| `compare_s6_blocks`, `_blocks_2`, `_bars`, `_text` | `L_71.37`, `L_71.43`, `T_57.5`, `T_57.83` |

In `compare_s1_talk`, `_glass` and `_runs` every turn is bright, as in those two images. In use, turns before the last two go darker, as in `ss_271fd0`.
