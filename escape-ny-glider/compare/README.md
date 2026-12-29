# ESTEL — comparisons against the reference frames

References: frames in `../../refs/escape-ny-glider/`, from beforesandafters.com,
wearethemutants.com, film-grab.com and thumbnails of i.ytimg.com. No video was
opened. Sources and rules in [docs/escape-ny-glider.md](../../docs/escape-ny-glider.md).

Captures made with `node escape-ny-glider/capture.js <out-dir>`: headless Chrome,
`prefers-reduced-motion: reduce`, a stopped clock. The first screen is the one a
visitor finds; the others are placed with the `window.ESTEL.*` hooks.

In each `compare_*.jpg` the frame comes first, on the left or on top.

| Montage | Frame |
|---|---|
| `compare_s1_nose` | `ba_nose_view`, the main reference, whole |
| `compare_s1_five_views` | `wm_five_views_montage`: probably a fan's montage, not a shot |
| `compare_s1_impact` | `yt_collision_thumb`, 480 × 360 |
| `compare_s1_down` | `yt_down_view_thumb`, 480 × 360 |
| `compare_s1_touch` | `yt_drop_off_thumb`, 480 × 360, without its black bands |
| `compare_s2_lamps` | `fg_28`, two panels, squared |
| `compare_s2_radar` | `fg_06`, one console, roughly squared: the round glass stays an oval |
| `compare_s2_map` | `fg_45` (near) and `fg_17` (whole) |
| `compare_s4_island` | `fg_01`, whole |

## Measured on `compare_s1_nose`

Same areas and same threshold in both pictures of 1200 × 673.

| | Frame | Build |
|---|---|---|
| Ground, median | 18, 24, 15 | 17, 24, 14 |
| Lit part of the picture | 8.2 % | 7.4 % |
| Lines far away: pieces, lit part, colour | 117, 8.9 %, 28 113 32 | 94, 11.1 %, 31 118 38 |
| Lines half way | 162, 15.0 %, 32 125 39 | 141, 19.2 %, 36 127 48 |
| Lines near | 44, 12.3 %, 33 127 45 | 33, 12.4 %, 35 125 45 |
| Width of the lines half way, median and 90 % | 4.0 and 4.5 px | 4.0 and 4.0 px |

## Differences that remain

- By design: name of the views, words, island, streets, towers, roofs, emblems and
  lettering are our own. One tower carries the red dot; in the film there are two.
- The cross stands in the middle of the picture. In the frame it is 16 px to the
  right and 6 px up, of 1200 × 673. In the middle, the dot on the cross is the way
  the glider goes.
- The far city has fewer and longer pieces of line than the frame, and its blocks
  stand in straighter rows.
- The frame has dust, scratches and an uneven ground; the build only grain.
- `COLLISION`: the building of the film ends in a stepped crown. Ours is the flat
  tower to land on.
- `DROP OFF`: the film shows an almost empty roof with small machines. Ours has the
  city behind it, and the count has a figure.
- Lamps: those of the film are out of focus and closer together.
- Radars: the traces of the film are a thin streak with noise around it; ours is a
  clean row of dots.
- Neon map: the streets of the film are denser, with more diagonals.
- Prologue: the coasts of the film have more small bends.
- Not built: S3, the countdown watch.
