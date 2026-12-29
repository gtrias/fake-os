# TRIVET — comparisons against the reference frames

References, in `../../refs/2036-origin-unknown-arti/`: renders (`render_*`) and film stills (`film_*`) published by Territory Studio. Their addresses are in `docs/2036-origin-unknown-arti.md`.

Made with `node 2036-origin-unknown-arti/capture.js <folder>` (headless Chrome) and `python3 2036-origin-unknown-arti/compare/compare.py <folder>`. The frame is at the left, the tribute at the right.

| File | Frame | Tribute |
|---|---|---|
| `compare_s1_pink` | `render_0019`, from the front | it was wrong |
| `compare_s1_lime` | `render_0018`, near | the open tunnel |
| `compare_s1_amber` | `render_0017`, left head | it thinks |
| `compare_s1_amber_side` | `render_0017`, right head | the same, from the side |
| `compare_s1_cyan` | `render_0012`, turned | it asks |
| `compare_s1_dots` | `film_20` | at rest |
| `compare_s1_dots_side`, `compare_s1_dots_blue` | `film_22`, `film_23` | at rest, turned away |

## How the measures were taken

1. In eight views of the head, the edges of the ball, the ring and the glass, the corners of the triangle and, where it is seen, the vanishing point of the tunnel were read in px.
2. One camera for each view and one head for all of them were fitted to those points (least squares). In radii of the ball: ring 0.737, glass 0.651 and 0.037 in front of the ring, corners of the triangle 0.597 from the middle. The camera of each view is in `capture.js`.
3. With the camera known, each wall of the tunnel was unrolled into a flat picture. There, every look is a simple pattern: bands at certain depths, cut or not into cells. Spacing, widths, number of cells and fading were read on it.
4. The unrolled walls also show that the front triangle is a window: the tunnel ends in a clean diagonal at its edges, and only a faint ghost goes on outside.

The mount, the room, the clumps of dots and the reflections are different on purpose. What else differs is listed at the end of `docs/2036-origin-unknown-arti.md`.
