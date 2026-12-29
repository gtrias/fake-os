# LONGSPUR — comparisons against the reference frames

References, in `../../refs/xwing-cockpit/`: two official stills of the Steam page (`steam_ss1`, `steam_ss4`), six frames of its trailer (`trailer_<second>s`) and one picture of Wikipedia (`wp_vga`). Their addresses are in `docs/xwing-cockpit.md`.

Made with `node xwing-cockpit/capture.js <folder>` (headless Chrome) and `python3 xwing-cockpit/compare/compare.py <folder>`. The frame is at the left, the tribute at the right, both at 960 × 720. The stills are 1600 × 1080 and are brought to 4:3, as in the trailer.

| File | Frame | Tribute |
|---|---|---|
| `compare_s1_cockpit` | `steam_ss4` | a stray is chosen, front guard weak |
| `compare_s1_panel` | the same, panel ×2 | |
| `compare_s1_tally` | `steam_ss1` | results on the middle screen |
| `compare_s1_jump` | `trailer_25s` | streaks at the start |
| `compare_s2_green`, `compare_s2_yellow` | `trailer_18.4s`, `trailer_19.6s` | the sight on a mark |
| `compare_s3_radars` | `steam_ss4`, left upper corner ×2 | |
| `compare_s4_message` | `steam_ss1`, message line ×2 | |

Craft, letters under the columns, names, the drawing in the ring and the small sign under the columns are different on purpose. What else differs is listed at the end of `docs/xwing-cockpit.md`.
