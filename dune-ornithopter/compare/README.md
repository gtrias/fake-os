# SIROCCO — comparisons against the reference pictures

References, in `../../refs/dune-ornithopter/`, all from <https://territorystudio.com/project/dune/>, fetched one by one with an agent name that says what it is, after reading the robots.txt:

- `film_*`: stills of the film (`DUNE-Final-Frame-*`), 1280 × 516. `film_007_flat` and `film_009_flat` are parts of them with the perspective corrected.
- `render_*`: renders of the final design. `rnd_*`: research pictures of each sphere.

Captures made with `node dune-ornithopter/capture.js`: headless Chrome, 1280 px wide at twice the density.

Each `compare_*.jpg`: the reference at the left (or above), the tribute at the right (or below), same part and same scale. In 3 and 13 the film looks from another place, so they compare light and parts, not places. In 11 the left sphere of the film is the cage and ours the compass: compare the light and the right sphere. Signs, emblem and texts are different on purpose.

What differs is listed at the end of `docs/dune-ornithopter.md`.
