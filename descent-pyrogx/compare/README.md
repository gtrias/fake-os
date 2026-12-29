# SHAFTLINE — comparisons against the reference frames

References, in `../../refs/descent-pyrogx/`: nine official stills of the Steam page (`steam_ss0` to `ss8`) and frames of its trailer (`trailer_<second>s`). Their addresses are in `docs/descent-pyrogx.md`.

Made with `node descent-pyrogx/capture.js <folder>` (headless Chrome) and `python3 descent-pyrogx/compare/compare.py <folder>`. The frame is at the left, the tribute at the right, both at 960 × 600: 320 × 200 dots, three times.

| File | Frame | Tribute |
|---|---|---|
| `compare_s1_cockpit` | `steam_ss5` | red rock, 142 and 141 |
| `compare_s1_slate` | `steam_ss1` | blue rock, 150 and 143 |
| `compare_s1_low_energy` | `steam_ss0` | 72: bars half empty, a machine before a door |
| `compare_s1_low_field` | `steam_ss8` | 38: dark ring, a message |
| `compare_s1_passes` | `trailer_39.0s` | three lamps lit |
| `compare_s1_left`, `_middle`, `_right` | `steam_ss5`, close | |
| `compare_s2_red`, `_violet`, `_yellow` | `trailer_35.0s`, `21.2s`, `93.3s` | the three tints |
| `compare_s3_call`, `compare_s3_report` | `steam_ss4`, `steam_ss6` | text over a planet |
| `compare_s4_sheet` | `trailer_47.0s` | machine sheet |

Ship, tools, stores, rock, doors, machine, planets, words and letters are different on purpose. What else differs is listed in `docs/descent-pyrogx.md`.
