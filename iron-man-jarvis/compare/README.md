# GREGAL — comparisons against the reference frames

References: frames of the clips FF (`PvYhZT99g1s`), GF (`PjJofEuSA78`), HT
(`GRCRCzrcAdc`) and BM (`Fbn49boptJg`), downloaded with yt-dlp and cut with
ffmpeg, and stills from scifiinterfaces.com. The videos are not committed; the
frames are in `../../refs/iron-man-jarvis/`, named by clip second.

Captures made with `node iron-man-jarvis/capture.js <out-dir>`: headless
Chrome, picture of exactly 1920x800, `prefers-reduced-motion: reduce`, states
set with the `window.GREGAL.*` hooks (not film UI).

Each `compare_*.jpg`: frame on the left (without its black bars), build on the
right, same scale.

- `compare_harbour` — scifiinterfaces hud19 (FF about 1:43), lock on the wheel.
- `compare_sheet` — scifiinterfaces hud21 (FF about 1:54), information sheet.
  The film is close to a cabin; the build stays over the harbour.
- `compare_map` — scifiinterfaces hud17 (FF about 1:03), map of the coast.
- `compare_climb` — FF 2:12.0, record panel.
- `compare_ice` — FF 2:21.0, ice warning.
- `compare_range` — GF 1:47.0, marks.
- `compare_valley` — GF 2:31.2, zoom circle and sheet.
- `compare_table` — HT 2:48.3, light table.
- `compare_keys` — HT 0:01.5, glass keyboard.
- `compare_board` — BM 6:08.5, drawing board.
- `cap_phone_360` — the eight shots at 360 px wide.

## Differences that remain

- Names, texts, figures and objects are the tribute's own, by design. The
  board shows a lift pod, so its outline is not the film's.
- Lettering: Michroma is lighter than the film's bold and has rounder corners.
- The film's graphics are soft and grainy, out of focus in the climb; the
  build is sharp and a little brighter.
- Backgrounds: flat traced areas, without texture. The range is redrawn with
  plywood figures; the pilot and the brands of the workshop are not there.
- Map: ridge and shore are traced, the mesh between them is generated. The
  streets inside the globe and the radar are generated too.
- Hologram: thinner lines and less glow than the film's.
- Ice warning: the left column and the gauges stay in place instead of
  drifting, and the red bars come from FF 2:20.6.
- Glass keys: some symbols are redrawn or simplified, and the smallest
  labels of the fan are missing.
