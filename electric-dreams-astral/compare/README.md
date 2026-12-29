# WANDERLARK — comparisons against the reference frames

References, in `../../refs/electric-dreams-astral/`: design frames published by Territory Studio (B). Their addresses are in `docs/electric-dreams-astral.md`.

Made with `node electric-dreams-astral/capture.js <folder>` (headless Chrome) and `python3 electric-dreams-astral/compare/compare.py <folder>`. The frame is at the left, the tribute at the right. The page is captured at the size of the frames: it shows x 40–1560 and y 30–895 of them.

| File | Frame | Tribute |
|---|---|---|
| `compare_s1_menu` | `L_0013` | the menu, with the visitor's note under the panel |
| `compare_s1_route` | `L_007` | the route |
| `compare_s1_approach` | `L_0026` | the tour itinerary, with the arrival time |
| `compare_s1_call` | `L_0019` | the line, while it logs in |
| `compare_s1_window` | `L_0018` | the papers and the window |
| `compare_s1_welcome` | `L_0027`, from the narrower panel | the first screen |
| `compare_s1_atlas` | `L_0029`, from the narrower panel | the star atlas |

## How the measures were taken

1. The frames are frontal, so there was no perspective to correct. The panel itself is bent: its left edge stands at x 78 at the top, 87 in the middle and 77 at the bottom; its lower edge at y 784 in the corners and 777 in the middle. The outline of the tribute goes through those points.
2. Positions of cells, buttons, boxes, icons and texts were read on the frame in px of 1600 × 900, and are written as such in `app.js` (`at(x, y, w, h)`).
3. The curves of the three maps were traced: a few seeds by hand along each line, then every point moved to the darkest pixel across the line (Gaussian blur 1 px, search ± 12 px), a running median and mean over 7 points, and one cubic piece for about every 95 px. Two curve ends near the edge of the glass were set by hand on the enlarged frame.
4. The 74 dots of the atlas are the dark spots found inside the loop of `L_0029`, with their area as size.
5. The dots of `L_0027` have a pitch of 22.3 × 19.4 px and a radius of 6.5 px, which falls to 2 px in the last rows. The tribute's bird uses that pitch and that fall in its own outline.
6. Colours were sampled after a blur of 2 to 6 px.
7. Type: the letters of the frames were laid next to nine free typewriter faces. Space Mono fits (the hanging arms of the T, the slashed 0, the G and the %).

What differs on purpose, and what else differs, is at the end of `docs/electric-dreams-astral.md`.
