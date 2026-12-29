# NEST — comparisons against the reference frames

At the left, the recording; at the right, the tribute. References in `../../refs/heart-of-darkness-os/`:
`pc_` is the Windows recording, `psx_` the PlayStation one, and the number is the second. Addresses and rules
in [docs/heart-of-darkness-os.md](../../docs/heart-of-darkness-os.md).

Made with `node heart-of-darkness-os/capture.js <out-dir> pairs`: headless Chrome, the picture at 4:3, the
clock stopped through `window.NEST`. PlayStation frames are stretched from 640 × 450 to 640 × 480.

| Montage | Frame | Note |
|---|---|---|
| `compare_s1_line`, `compare_s1_open` | `psx_21.75`, `psx_22.25` | the camera of the frame is already nearer |
| `compare_s1_typing`, `compare_s1_order` | `pc_284.5`, `pc_286.0` | |
| `compare_s1_mission`, `compare_s1_cursor`, `compare_s1_check` | `pc_287.0`, `pc_293.0`, `pc_298.75` | |
| `compare_s1_things`, `compare_s1_fan`, `compare_s1_fly` | `pc_301.0`, `pc_300.25`, `pc_301.5` | |
| `compare_s2_settings`, `compare_s2_ok` | `psx_23.0`, `psx_25.5` | |
| `compare_s2_off_line`, `compare_s2_off_dot` | `psx_26.25`, `psx_26.5` | |
| `compare_s3_computer` to `compare_s3_switch` | `psx_21.0` to `psx_48.75` | `compare_s3_way`, `compare_s3_way2`: the camera on its way |
| `compare_s3_line`, `compare_s3_dot` | `psx_54.25`, `psx_54.5` | |
| `compare_s5_films` | `psx_43.25` | own film |
| `compare_s8_red`, `compare_s8_glow`, `compare_s8_open` | `pc_326.1`, `pc_327.35`, `pc_328.4` | |
| `compare_s9_panel`, `compare_s9_live`, `compare_s9_fly` | `pc_381.8`, `pc_382.4`, `pc_356.0` | |

## Differences that remain

- By design: names, texts, icons, things, films, sign, sticker, cupboard, ship, and what is in the cupboard.
  No hands, no faces.
- The tribute is sharper: the game has 256 × 192 px. Its letters have straighter strokes and more light.
- The chooser has two lines about the thing at the left, where the frame is empty, and a count instead of the
  word under the frame while nothing is chosen.
- The settings have their value under each name.
- The tree house is simpler and cleaner: flatter wood, fewer cables, tools and scratches, and softer sun. The
  metal of the game has stronger lights.
- The cupboard is seen from the front; in the frames it is turned, and its right end comes nearer.
- The panel is evenly lit; in the frames near the end a flash makes it almost white.
- The sky is calmer than the clouds of the frame, and has a lamp, a kite and a goat.
