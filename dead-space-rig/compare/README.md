# WICK — comparisons against the reference frames

The frame is at the left, the tribute at the right. The frames are in `../../refs/dead-space-rig/`; clip, second
and address of each one are in [docs/dead-space-rig.md](../../docs/dead-space-rig.md). `_flat`: the perspective is
corrected in both pictures with the same corners.

```bash
node dead-space-rig/capture.js <dir>
python3 dead-space-rig/compare/compare.py <dir>
```

| Picture | Frame | What to look at |
|---|---|---|
| `compare_s1_inventory`, `_flat` | `ds_6_0_022` | the main one: places of all plates, the locked cells, the letters, the two shades of grey |
| `compare_s1_menu` | `ds_4_0_017` | the four tabs, the striped cell, the small menu |
| `compare_s1_map_flat`, `compare_s1_map` | `ds_6_0_012`, `ds_4_0_011` | title, legend, plan in see-through greys, green arrow, ring |
| `compare_s1_tasks_flat` | `ds_6_0_014` | two columns, green lines |
| `compare_s1_records_flat` | `ds_6_0_017` | six rows with a cut corner, tabs that overlap |
| `compare_s1_reader` | `ds_3_0_024` | text that is being written, two blue drawings |
| `compare_s1_opening` | `ds_4_0_007` | hexagon, wide letters, white bar, lines |
| `compare_s2_back`, `compare_s2_ring` | `ds_6_0_022`, `ds_7_0_013` | tube in four lengths, ring that is half full |
| `compare_s3_call`, `compare_s3_window` | `ds_5_0_017` | place and size of the window, its tab and foot, one colour |
| `compare_s4_supply`, `_flat` | `ds_7_0_001` | the turned frame, its chamfers, tabs, rows, the question |
| `compare_s6_card` | `ds_6_0_029` | round sign, slanted name, model, action below |
| `compare_s6_flag` | `ds_3_0_001` | plate of lines with a bright right edge |

## Differences that remain

- By design: names, texts, people, suit, things, signs, plan and rooms are the tribute's own.
- The display hangs 50 units lower than in the frames of the main clip, so that its tabs are whole in the window.
- The tube is half full and the ring too; in the frames of the game the tube is full.
- Frames without a command bar (`ds_6_0_017`) get one here, so that there is a visible way out.
- The second and the third tab of the records can be opened; in the frame they are dim and no clip opens them.
- The task that is open is white here. All lines of the frame are green.
- The arrow of the game is at the edge of the plan; here the visitor starts in the middle of it.
- The rooms are darker and simpler than those of the game, and nothing moves behind the display.
