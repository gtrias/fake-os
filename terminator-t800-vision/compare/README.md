# CARMINE — comparisons against the reference frames

References: frames of the clip `hMl3D_J9wOs` ("Classic Terminator HUD
Evolution (1984–2003)", 1080p stream), downloaded with yt-dlp and cut with
ffmpeg. The mp4 is not committed; the frames are in
`../../refs/terminator-t800-vision/`, named by clip second.

Captures made with `node terminator-t800-vision/capture.js <out-dir>`: headless
Chrome, picture of exactly 1920x1036, `prefers-reduced-motion: reduce`, states
set with the `window.CARMINE.*` hooks (not film UI).

Each `compare_*.jpg`: frame on the left (without its black bars), build on the
right, same scale.

- `compare_s1_menu` — 0:12.3, the six replies.
- `compare_s1_bar` — 0:12.6, the light bar on the third row.
- `compare_s1_chosen` — 0:13.6, the chosen reply alone.
- `compare_s2_dump` — 0:41.4, hex dump and sum table (the film is halfway
  through the dump, the build shows it complete).
- `compare_s2_routine` — 0:26.2, routine and response graph.
- `compare_s2_listing` — 0:34.0, assembler listing.
- `compare_s2_sight` — 0:30.0, compass, sight and equates.
- `compare_s3_disc` — 0:01.3, aiming disc (the film is still drawing the sight).
- `compare_s3_range` — 0:37.5, range lines, antenna and address table.
- `compare_s4_read` — 0:15.9, the address book.
- `cap_phone_360` — the build at 360 px wide.

## Differences that remain

- Texts, names, numbers and code are the tribute's own, by design.
- Lettering: drawn for the tribute on measured proportions. The film's
  typefaces are not identified; its big letters are a little rounder.
- Backgrounds: traced outlines with grain, so small lamps, page lines and
  texture are lost, and edges are softer than on film. The driver of 0:30.0
  and the people of the alley are not there; the runner is an own drawing.
- Handwriting: upright and even, the film's is a fast cursive.
- The light bar is a little flatter than the film's burnt-out glow.
- Range lines: at 0:37.5 the frame shows three pairs, the neighbouring frames
  five; the build always shows five.
- Flicker: the film flashes the bar 6 times a second and the chosen line about
  12; the build stays under 3 flashes a second.
