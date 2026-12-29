# CUTAWAY — comparisons against the reference frames

References, in `../../refs/not-for-broadcast-desk/`, fetched on 2026-12-29 with an agent name that says what it is, after reading the robots.txt of the shop. The two picture hosts have no robots.txt.

- `steam_*`: stills of the [shop page](https://store.steampowered.com/app/1147550/), numbered from 0 in the order of the page. 7 and 11 are menus and were not fetched.
- `trailer1_*`, `trailer2_*`: the two trailers on the same page, “Controling The Broadcast” and “1.0 Release Trailer”; the number is the second.

Each picture: frame at the left, the picture of the tribute alone at the right, both in 16:9. Made with `node not-for-broadcast-desk/capture.js not-for-broadcast-desk/compare --compare`.

| File | Frame | State |
|---|---|---|
| `compare_s1_desk.webp` | `steam_ss00` | `like00` |
| `compare_s1_hush.webp` | `steam_ss02`, the same desk in another colour | `like02` |
| `compare_s1_no_feed.webp` | `trailer2_074.5_no_signal` | `like74` |
| `compare_s2_tapes.webp` | `steam_ss01_tapes` | `like01` |
| `compare_s3_power.webp` | `steam_ss04_power` | `power` |
| `compare_s3_dark.webp` | `trailer2_070.5_power_dark`, seen a little more from the right | `like70` |

What differs is listed at the end of `docs/not-for-broadcast-desk.md`.
