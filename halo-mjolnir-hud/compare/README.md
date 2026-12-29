# REBROT — comparisons against the reference frames

References: frames in `../../refs/halo-mjolnir-hud/`. Nothing comes from YouTube.
Sources and rules in [docs/halo-mjolnir-hud.md](../../docs/halo-mjolnir-hud.md).

Captures made with `node halo-mjolnir-hud/capture.js <out-dir>`: headless Chrome,
stage at 1920 x 1080, `prefers-reduced-motion: reduce`, so the warnings are lit.
In each picture the frame comes first and the tribute below it.

| Picture | Frame |
|---|---|
| `compare_1_full` | `st_new_night`, whole |
| `compare_2_rounds`, `compare_3_shield`, `compare_4_reticle`, `compare_5_tracker_quiet` | `st_new_night`, the same pixels in both |
| `compare_6_tracker_contacts` | `st_new_beach`, the same pixels in both |
| `compare_7_low` | `d_930` |
| `compare_8_part_of_magazine` | `d_1340` |
| `compare_9_pins` | `d_290` |
| `compare_10_none_left` | `st_classic_multiplayer` (reserve), `d_286` (grenades) |
| `compare_11_layers` | `d_1080`, `d_1340` |
| `compare_12_part` | `d_260` |
| `compare_13_waking_health` | `l_311`, `l_312`, `l_313`, `l_315` |
| `compare_14_waking_shield` | `l_407`, `l_421`, `l_431` |
| `compare_15_waking_room` | `l_313`, whole |

`d_*` was recorded at 720 x 576 and is widened to 4:3. `d_*` and `l_*` show the
drawing of the original console, so their blocks are cropped to the same width
and not to the same pixels.

## Differences that remain

- By design: icons, outline of the bar, figures, texts, tool, hand and places are our own.
- Bar: one curve down at the right end. The game has a step on top and a diagonal end.
- Health: gaps between the lamps as in the 2020 version. On the original console
  they almost touch and sit against the bar.
- Tracker: outline, rings and cross of the 2020 version, with the wide cone of the
  original console. The 2020 version has only a small wedge in the core.
- Colours: more saturated than the recordings, because they follow the store images.
- Messages: a system sans. The lettering of the game is squarer.
- The original console is 4:3 and its blocks are larger on the screen. Here they
  follow the 16:9 version, and grow on narrow windows.
