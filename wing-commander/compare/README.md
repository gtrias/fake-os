# TERNLINE — comparisons against the reference frames

References, in `../../refs/wing-commander/`, fetched on 2026-12-29 with an agent name that says what it is, after reading the robots.txt of each host.

- `steam_*`: stills of the [shop page](https://store.steampowered.com/app/1996640/).
- `trailer_*`: the trailer on the same page; the number is the second.
- `wol_*`: the [recording by World of Longplays](https://archive.org/details/PC_Longplay_Wing_Commander_-_Secret_Missions_1) on the Internet Archive; the number is the second of the file.

Each picture: frame at the left, the picture of the tribute alone at the right, both in 4:3. Made with `node wing-commander/capture.js wing-commander/compare --compare`.

| File | Frame | State |
|---|---|---|
| `compare_s1_nav.webp` | `steam_ss8_nav` | `still` |
| `compare_s1_lock.webp` | `steam_ss2_locked` | `scan` |
| `compare_s1_tube.webp` | `trailer_21.0_tube` | `tube` |
| `compare_s2_damage.webp` | `steam_ss4_red_damage`, another cockpit; only the left display and the damage compare | `damage` |
| `compare_s3_face.webp` | `wol_0305_face` | `face` |
| `compare_s3_list.webp` | `wol_0426_list` | `list` |
| `compare_s3_orders.webp` | `wol_0427_orders` | `orders` |
| `compare_s3_snow.webp` | `wol_0560_snow` | `snow` |
| `compare_s3_home.webp` | `wol_0574_home` | `nest` |
| `compare_s5_empty.webp` | `wol_0576_map_empty` | `opening` |
| `compare_s5_chart.webp` | `wol_0576_map` | `choose` |

What differs is listed at the end of `docs/wing-commander.md`.
