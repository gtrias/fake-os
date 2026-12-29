# HOMECOMING — comparisons against the reference frames

Frame on the left, build on the right, same scale. The frames are in
`../../refs/bttf-time-circuits/`; see the list and the source URLs in
[docs/bttf-time-circuits.md](../../docs/bttf-time-circuits.md).

Captures made with `node bttf-time-circuits/capture.js <out-dir>`: headless
Chrome, 1500x860, states set with the `window.HOMECOMING.*` hooks (not film UI).
The dates of the build are its own. For the comparisons they have figures
close to those of the frame.

- `compare_1_rows_frame` — the three rows, as filmed.
- `compare_2_rows_corrected` — the same frame with each row corrected with its
  own homography, from the four outer corners of its windows.
- `compare_3_rows_colon` — another shot, at an angle, with the dots of the hour lit.
- `compare_4_1_on-dark` to `compare_4_4_on-full` — power on: dark, figures,
  month dim, month full.
- `compare_5_speed_88` — the speed box at 88, first light.
- `compare_6_1_speed_burst`, `compare_6_2_speed_white`, `compare_6_3_speed_arrived`
  — the light grows, covers the glass, and the arrival. The grey strip on the
  left is outside the published frame.
- `compare_7_speed_83` — after the arrival, slowing down.
- `compare_8_keypad` — the keypad. The frame is from part II.
- `cap_console`, `cap_phone_360` — the whole page, and at 360 px wide.

## Differences that remain

By design (homage):

- Row names, dates, the words on the speed box, the lettering of the tapes and
  the view through the glass are own. The car radio has no lettering.
- The rows are square to the viewer and aligned. In the film each box stands a
  little in front of the one above, so the rows shift sideways.

Not matched:

- The metal of the film is smoother, with finer marks. Here it is computed.
- The film tapes are a little crooked, and their red is uneven.
- The lamps of the film have a visible lens and a reflection.
- The figures of the speed box are softer in the film, and less even.
- The published frame cuts the speed box on its left, so its left end and the
  middle of its label are provisional.
- The keypad digits use a system font, so they change with the machine.
