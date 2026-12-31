# LOOKOUT — comparisons against the reference frames

Frame on the left, build on the right, same scale. The frames are in
`../../refs/ghost-in-the-shell-1995/`; the source URLs are in
[docs/ghost-in-the-shell-1995.md](../../docs/ghost-in-the-shell-1995.md).

Captures made with `node ghost-in-the-shell-1995/capture.js <out-dir>`:
headless Chrome, 1240x860, states set with the `window.LOOKOUT` hooks (not film
UI). The figures of the bays and of the status board are set close to those of
the frame.

- `compare_login`, `compare_menu`, `compare_plan`, `compare_bays` — the
  security console, state by state.
- `compare_optical`, `compare_thermo` — the door record, plain and infrared.
- `compare_city` — the street map with a route.
- `compare_globe`, `compare_bird`, `compare_junction`, `compare_towers` — the
  other views of the map.
- `compare_scan-a`, `compare_scan-b`, `compare_scan-end` — the scan: two
  positions of the rectangle and the finished brain.
- `compare_keys-film` — the keyboard, with the button **Film angle** on. The
  board is drawn flat and gets the homography measured on the GIF.
- `cap_page`, `cap_phone_360*` — the whole page, and three screens at 360 px
  wide.

## Differences that remain

By design (homage):

- Names, words, numbers, code and signs are the tribute's.
- The person at the door has no face, and there is one person, not two.
- The hands are simpler: no palms, wrists or thumbs with their own joints.

Found when comparing:

- The film is softer: its lines are blurred by the video. Here they are sharp.
- Plan: the corners of the lower arm are up to 15 px away from the frame. The
  corners of the other arms are within 5 px.
- City: the streets at the upper right follow the general direction only. In
  the frame several grids cross there.
- Globe: the lower pole is about 10 px lower than in the frame.
- Junction: the target marker stands clearer than in the frame, where a white
  triangle covers it.
- Towers: the background between the towers is made up; the faces are traced.
- Scan: the two yellow places have more regular dots.
- Keyboard: the shadows between keys and the tools around the board are not
  drawn.
