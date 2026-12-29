# FRESSA: comparisons against the reference frames

References: frames in `../../refs/alien-isolation-terminals/`. Nothing comes from YouTube. Sources in [docs/alien-isolation-terminals.md](../../docs/alien-isolation-terminals.md). The frames from archive.org had the camera of the player in a corner; it is blacked out.

Captures made with `node alien-isolation-terminals/capture.js <out-dir>`: headless Chrome, window of 1560 x 1221. The frame is on the left, corrected, and the tribute on the right, always the same window of the same units.

How each frame is corrected:

- **Tracker**: the first and last light of each column go to a rectangle of 1015 x 666. The angles come out square, so the photo is turned 8.7 degrees and hardly in perspective. Units: 1380 x 1110.
- **Desk**: the grid of blocks that the game shows for an instant (`E1_348.2`) is a test card. 148 block centres give a third degree curve that makes them even, with an error of 1.04 px. The same curve corrects the other frames, because the camera is in the same place. Glass: 1367 x 990.
- **Board**: the outer corners of the four boxes. Glass: 1085 x 793. For the plan, the two rows of yellow marks.
- **Opening**: seen from the front, not corrected.

| Picture | Frame |
|---|---|
| `compare_s1_ahead` | `FER_tracker` |
| `compare_s1_behind`, `_switch_on` | `E8_386`, `E8_361` |
| `compare_s1_nothing` | `SS_214490_tracker` |
| `compare_s2_start`, `_blocks`, `_category`, `_message` | `E1_346.5`, `E1_348.2`, `E1_407.5`, `E1_360` |
| `compare_s2_audio`, `_error` | `E8_1522`, `E8_1516` |
| `compare_s2_code`, `_locked` | `E24_521`, `E24_510` |
| `compare_s3_start`, `_menu`, `_plan` | `E8_200.5`, `E8_204`, `E8_208` |
| `compare_s5_ghosts`, `_mark`, `_strips`, `_title` | `TE3_18.75`, `TE3_19.75`, `TE3_21.5`, `TE3_24` |

`font.py` draws the two typefaces of the tribute. It needs fontTools.
