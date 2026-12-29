# LUSTRE DECK — homage to the two bridges of Avenue 5 (2020)

## Intent

Avenue 5 has two bridges: a splendid one that the passengers see, and the real one, hidden below. The tribute rebuilds the screens of both and makes the joke playable: everything that shines is useless, and a small damp screen decides. The reference dossier is `memory/research/avenue5-bridge.md`. The reference frames are in `refs/avenue5-bridge/`.

It is a homage. Places, proportions and colours are measured on the frames. The name, the ship, the people, the texts and the lettering are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**

| Screen | Dossier | Frame |
|---|---|---|
| Saturn, in gold | S1 | `design_saturn_f040` |
| Saturn, as the glass table | S1 | `series_ep3_table_009`, `series_ep3_table_001` |
| Destination | S1 | `design_destination_f040` |
| Ship | S1 | `design_ship_f055` |
| Bulletin | S1 | `design_notice_f010` |
| Comfort | S1 | `design_ring_f020` |
| Course, on the show deck | S1 | `design_course_f030` |
| Grand stair | S1 | `design_room_f020` |
| Course, on the real deck | S2 | `design_trajectory_f030` |
| Warning | S2 | `series_ep1_warning`, corrected in `series_ep1_warning_corrected` |
| Hull scan | S3 | `design_scan_f020`, `series_ep4_scan` |
| From below | S3 | `design_remote` |

**Non-goals**
- The thruster screen and the map of the solar system. Frames of both exist in the same source.
- Mission control, the tablet and the other rooms.

**Anti-goals**
- No name, sign, emblem, person or phrase of the series in the interface.
- No button of the show deck that helps the ship.

## The visit

1. **Take the bridge.** `Enter`. Pym, in the engine room, says how far off course the ship is.
2. **Announce something.** On the show deck, Bulletin: a toast, a waltz or flares. It hides a burn for 26 s the first time, 15 the second, 8 the third.
3. **Burn.** On the real deck, Course: a side, a length from 1 to 9 s, and Burn. One second turns 0.06°. Without a bulletin, a burn costs 38% of the guests' mood.
4. **The sensor.** After the first burn it fails, and the warning comes up. Closing the warning does not help. The hull scan takes 14 s and runs by itself, so there is time to go up and press things that shine.
5. **The last burn.** Pull out what blocked the sensor, read the course, burn again. Within 0.03° the flight is won.

The guests lose patience faster while the captain is downstairs: 0.8% a second, against 0.25% upstairs. Each splendid thing is worth 8, then 4, 2 and 1. The window closes after five minutes.

## Controls

| Action | Keyboard | Pointer |
|---|---|---|
| Other deck | `D` | the two deck buttons |
| Actions of the screen | `1`–`9`, or `Tab` and `Enter` | the buttons, or the same place on the picture |
| Side, on the course screen | `←` `→` | Port, Starboard |
| Length | `↑` `↓` | Longer, Shorter |
| Gold or glass table, pause, sound | | buttons in the bar |

## How it's built

```
avenue5-bridge/
├── index.html      # The bar, the picture, the controls
├── style.css       # Colours of each deck for the controls; order on a narrow page
├── lettering.js    # One set of strokes, drawn as lines or as square dots
├── pen.js          # Lines, light, buttons; the bloom and the scale of gold
├── rules.js        # The flight, without a page
├── show.js         # Seven golden screens
├── real.js         # Course, warning, hull scan, view from below
├── app.js          # Keys, pointer, words, sound, loop
├── test.js         # The page on a stand-in of the browser, with its own clock
├── capture.js      # States for the comparisons, and real visits in Chrome
└── compare/        # Frame and tribute side by side
```

- **Units:** everything is placed in the 1568 by 882 units in which the frames were measured. The warning has its own 1176 by 882, the monitor after the perspective correction.
- **Gold:** the frames hold one scale of colour, from black through brown and gold to white. The drawn ground gets its bloom and is then put on 16 steps measured on four frames. The glass table uses a scale measured on the picture of the series.
- **Two layers:** the ground of a screen is drawn once and kept. What moves or answers is drawn over it, 25 times a second at most.
- **A slow machine:** plain 2D canvas, no WebGL. The scale starts at 0.7 and grows while pictures are quick; one picture above 400 ms lowers it at once. A new screen shows what answers first and its ground in the next picture.
- **When nothing moves, nothing is drawn:** with less motion or on pause, only a change draws a picture.
- **`prefers-reduced-motion`:** the pictures stand still, the warning does not blink, and a scan advances in steps.
- **Focus:** it starts on “Take the bridge”. When the button that has it goes away, it passes to the next action.

```bash
node avenue5-bridge/test.js
node avenue5-bridge/capture.js <out-dir> [state ...]
node avenue5-bridge/capture.js <out-dir> visit
```

## Provisional

- What each button does. The frames show buttons lit or dark, and only the keypad of the table being touched.
- The order of the screens, how the warning appears and goes, and its blink of once a second.
- The place of the keypad on the table: the pictures are at an angle, with hands in front.
- The lengths of the loops are the dossier's measurements; the movement inside them is simplified.
- The lettering is drawn by eye over the frames. The small texts of the frames cannot be read.
- All sound. No source has any.

## What still differs from the frames

- The ship is another one, with simple crates and plates instead of a modelled hull.
- The planet has soft bands where the frame has a rendered surface, and the rings are drawn, not made of dust.
- The frames are GIFs with a grain of few colours. The tribute has no grain.
- The console of the warning is a flat drawing of a photographed set.

## Visual references

- **Live view:** [fiction-os.genar.me/avenue5-bridge](https://fiction-os.genar.me/avenue5-bridge/)
- **Reference frames:** `refs/avenue5-bridge/`
- **Comparisons:** `avenue5-bridge/compare/`

## Sources

- Dossier: `memory/research/avenue5-bridge.md`
- Territory Studio, [Avenue 5](https://territorystudio.com/project/avenue-5/). Its robots.txt, read on 2026-12-29, allows the page and the pictures. The design stills are single pictures of the animated files there.
