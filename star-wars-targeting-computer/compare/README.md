# SAFFRON — comparisons against the reference frames

References: frames of two clips, downloaded with yt-dlp and cut with ffmpeg.
The mp4s are not committed; the frames are in
`../../refs/star-wars-targeting-computer/`, named by clip and clip second.

- OR = `YBU0sQzJFsE`, cinema version, old transfer. Layout and colours.
- D77 = `3yWrXPck6SI`, fan restoration of the cinema version. The end of the count.

Captures made with `node star-wars-targeting-computer/capture.js <out-dir>`:
headless Chrome, picture of exactly 1920x808, states set with the
`window.SAFFRON.*` hooks (not film UI).

Each `compare_*.jpg`: frame on the left, build on the right, same scale.

- `compare_1_far` — D77 5:22.8, range 0475xx, another cockpit panel.
- `compare_2_middle` — OR 0:10.8, range 0356xx.
- `compare_3_closing` — OR 0:21.8, range 0211xx.
- `compare_4_near` — D77 7:48.0, range 0098xx.
- `compare_5_wall_far` — D77 7:55.6, range 0011xx, the end wall.
- `compare_6_wall` — D77 7:55.9, range 0004xx.
- `compare_7_wall_near` — D77 7:56.0, range 00008x.
- `compare_8_cross` — D77 7:56.4, zero, red cross.
- `compare_9_mark` — D77 7:56.5, zero, red mark.
- `cap_phone_360` — the build at 360 px wide.

## Differences that remain

By design (homage):

- The figures, the pictograms on the keys, the octagon on the end wall and the
  four double chevrons are own drawings. The film has a circle with a full
  cross, and four diagonal arrowheads.
- The build keeps one panel and the yellow of OR for every range. D77 is more
  orange, and the pilot of 5:22.8 has another panel.

Not matched:

- The film's lines are a little brighter and softer, and the glass has gold
  reflections on its sides.
- The ribs are within 8 px of the frames, of a frame 714 px wide.
- D77 mixes neighbouring film frames, so it shows faint double lines.
- The bezel is flatter than the real one, and the two cut keys on the right
  have no pictogram.
