# DUNEGLASS — comparisons against the reference frames

References, in `../../refs/highfleet-nav/`: four stills of the [shop page](https://store.steampowered.com/app/1434950/), 1920 x 1080, fetched on 2026-12-29 with an agent name that says what it is, after reading robots.txt (the shop allows the page; the picture host has none).

Each picture: frame at the left, the console alone at the right, both in 16:9 or the same part of it. Made with `node highfleet-nav/capture.js highfleet-nav/compare --compare`.

| File | Frame | State |
|---|---|---|
| `compare_s1_deck.webp` | `steam_ss10_module_closed` | `f10` |
| `compare_s1_s2_radio.webp` | `steam_ss01_radio_open` | `f01` |
| `compare_s1_s3_radar.webp` | `steam_ss20_radar_open` | `f20` |
| `compare_s1_zoom.webp` | `steam_ss26_map_zoom` | `f26` |
| `compare_detail_receiver.webp`, `compare_detail_bearings.webp` | `steam_ss01_radio_open` | `f01` |
| `compare_detail_radar.webp` | `steam_ss20_radar_open` | `f20` |
| `compare_detail_covers.webp`, `compare_detail_right.webp`, `compare_detail_foot.webp` | `steam_ss26_map_zoom` | `f26` |

What differs is listed at the end of `docs/highfleet-nav.md`.
