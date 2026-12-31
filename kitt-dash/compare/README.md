# GARNET — comparisons against the reference frames

References: published stills of seasons 3 and 4, in `../../refs/kitt-dash/`.
They were fetched with an agent name that says what it is, after reading the
robots.txt of each host.

- `ok_*` — 640x480, from KITT83 (robots.txt: all agents allowed outside
  `/search` and `/share-widget`; the image host allows them too):
  - <http://oregonkitt83.blogspot.com/2014/08/season-four-voice-box.html> (voice module, season 4)
  - <http://oregonkitt83.blogspot.com/2014/08/season-three-kitt-voice-box.html> (voice module, season 3)
  - <http://oregonkitt83.blogspot.com/2014/08/season-four-dash-electronics-speedometer.html> (speed panel, season 4)
  - <http://oregonkitt83.blogspot.com/2014/08/season-three-electronics-speedometer.html> (speed panel, season 3)
  - <http://oregonkitt83.blogspot.com/2014/08/season-three-electronics-compass.html> (compass)
  - <http://oregonkitt83.blogspot.com/2014/08/season-four-super-pursuit-mode.html> (auxiliary panel, message)
  - <http://oregonkitt83.blogspot.com/2014/08/season-four-one-tv-wdisplays.html> (monitor, season 4)
  - <http://oregonkitt83.blogspot.com/2014/08/season-three-kitt-one-tv-w-displays.html> (monitor, season 3)
- `kd_*`, `kb_*` — 450x338, from Knight Rider Archives (no robots.txt, 404):
  - <http://www.knightriderarchives.com/knight_rider/season_three/knight_of_the_drones>
  - <http://www.knightriderarchives.com/knight_rider/season_four/knight_behind_bars>

YouTube asked for a bot check, so the clips of the dossier were not opened.

Captures made with `node kitt-dash/capture.js <out-dir>`: headless Chrome, the
page's own panels at 1500 px wide and two device pixels each, states set with
the `window.GARNET.*` hooks (not film UI).

Each `compare_*.jpg`: frame on the left, with its perspective corrected, build
on the right, same scale and same crop. Black areas on the left are outside the
frame.

- `compare_1_voice_normal` — `ok_s4_voice_normal`, NORMAL, 18 segments.
- `compare_2_voice_pursuit` — `ok_s4_voice_pursuit`, PURSUIT.
- `compare_3_voice_cruise` — `ok_s4_voice_cruise`, AUTO CRUISE, columns dark.
- `compare_4_voice_short` — `ok_s3_voice`, 10 segments in the centre, 6 at the sides.
- `compare_5_left_289` — `ok_s4_speed_289`.
- `compare_6_left_004` — `ok_s4_speed_004`, the whole panel with the compass.
- `compare_7_left_012` — `ok_s3_speed_012`.
- `compare_8_left_off` — `ok_s4_speed_off`, switched off.
- `compare_9_compass` — `ok_s3_compass`, the compass from the front.
- `compare_10_aux_on` — `ok_s4_aux_on`, both units lit.
- `compare_11_aux_off` — `ok_s4_aux_off`, dark, with its door half open.
- `compare_12_monitor_status` — `ok_s4_monitor_status`, five gauges, two low.
- `compare_13_monitor_scan` — `ok_s4_monitor_scan`, scan of a house.
- `compare_14_monitor_car` — `ok_s3_monitor_car`, wire car.
- `compare_15_monitor_message` — `ok_s4_monitor_message`.
- `compare_16_monitor_fault` — `ok_s4_monitor_fault`.
- `compare_17_monitor_map` — `ok_s4_monitor_map`.
- `cap_page_1500`, `cap_phone_360` — the whole page, wide and at 360 px.

Not compared, used for reading only: `ok_s3_speed_055` (055 lights nine
segments), `kb_05` (cruise at 54), `kd_02` (order of the panels), `kd_06`.

## Differences that remain

By design (homage):

- `SAT COMM` and `MPI` are `SAT LINK` and `MAP`; the auxiliary panel says HIGH
  SPEED MODE and RAPID BRAKING SYSTEM. The other key labels name common
  instruments and stay.
- The texts on the monitor, the names and numbers on the map, the wire car and
  the red figure are own. The lines of the house and of the map are traced.
- The lettering is own. It has less contrast and rounder corners than the film's,
  most of all on the fault screen.
- Radio figures, counters and the lit arrow differ, because they are live.

Not matched:

- In some stills the side columns glow over their whole height, bright in the
  middle and dim at the ends. The build lights whole segments.
- The strip in `ok_s4_speed_004` is fully lit at 004. The build follows 012, 055
  and 289.
- The keys, the lamps and the signal bars change brightness and tint from shot to
  shot. In the build they have two states, on and off.
- The plastic, the steel and the corners of the monitor are flat gradients,
  without grain or scratches. The door of the auxiliary panel and the red
  reflections under the speed panel are not drawn.
- The wire car is taller at the back and has fewer lines.
- The dots of the field on the map are on a loose grid, not traced.
- The compass is up to 16 units off, on a panel 1980 wide.
