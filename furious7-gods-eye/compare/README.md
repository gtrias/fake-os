# SKYGLASS — comparisons against the reference frames

References: stills of the film on the page of its screen designers, [Cantina Creative](https://www.cantinacreative.com/film/furious-7), 1440 × 600, in `../../refs/furious7-gods-eye/`. The server sends them as WebP under a `.jpg` name; the files here have the true ending. Every address begins with `https://images.squarespace-cdn.com/content/v1/612fec29295535076af32776/`:

| File | Address |
|---|---|
| `f7_f4` | `2473ada7-538c-48c2-9764-9dc92a0255ec/f7_f4.jpg` |
| `f7_f7` | `66aa886d-316b-41f0-aafb-8f5ba962bbb6/f7_f7.jpg` |
| `f7_f9` | `cdc68015-c6d4-4f65-a1a8-8fd87947aa1f/f7_f9.jpg` |
| `f7_f8` | `534d3eb4-86cd-4fa3-9127-9240b13419cc/f7_f8.jpg` |
| `f7_f17` | `c07b6efc-6da7-47f7-bf6e-7d382e7e96b4/f7_f17.jpg` |
| `f7_f13` | `e9bcd811-dc74-4760-a247-9dc1233b0c60/f7_f13.jpg` |
| `f7_f20` | `99e13e94-02b9-4db7-bf6e-2273f52f7410/f7_f20.jpg` |
| `f7_f23` | `5f36aa4f-b634-4af6-9c67-2904420a5b1b/f7_f23.jpg` |
| `f7_f10` | `7e76c043-84b5-479a-a724-69b4f4e9a116/f7_f10.jpg` |
| `f7_f19` | `67efb05a-8dd4-4a7d-9e23-6a421f9e1443/f7_f19.jpg` |
| `f7_f22` | `3a3c8b14-e489-4039-9775-1c36953803df/f7_f22.jpg` |

Captures: `node furious7-gods-eye/capture.js <dir>`, headless Chrome, the canvas of the page at 1440 × 600, states set with the `window.SKYGLASS.*` hooks. Montages: `compare.py`.

The frame is above or at the left, the build below or at the right, same scale and same crop. Only `f7_f20` was filmed at an angle; its perspective is corrected with one homography.

- `compare_01` to `03` — `f7_f4`, the match; whole, face, cameras.
- `compare_04`, `05` — `f7_f7`, the lock; whole, face.
- `compare_06`, `07` — `f7_f9`, the search; whole, mosaic.
- `compare_08` — `f7_f20`, the head.
- `compare_09` — `f7_f8`, the town, with two of the four streets followed.
- `compare_10` — `f7_f17`, the square.
- `compare_11` — `f7_f23`, the globe.
- `compare_12` — `f7_f10`, the columns between two screens. Compared for form and colour, not for places.
- `cap_page_*`, `cap_phone_*` — the page at 1440 × 900 (`low`: 1366 × 640) and at 360 px.

Used for reading only: `f7_f13`, `f7_f19`, `f7_f22`.

What still differs is listed in `../../docs/furious7-gods-eye.md`.
