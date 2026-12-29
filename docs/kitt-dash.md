# GRANA — tribute to the dashboard of Knight Rider, seasons 3–4 (1984–86)

## Intent

Reproduce the dashboard of KITT, the talking car of Knight Rider, as it looks in seasons 3 and 4: a voice module of three red columns between two rows of keys, a speed and radio panel, an auxiliary panel and one monitor. The reference dossier is `memory/research/kitt-dash.md`. The reference frames are in `refs/kitt-dash/`.

The dossier asks for a homage with its own name, labels and voice. The layout, proportions and colours are measured on the frames. The name (GRANA), the replies, the monitor texts and the lettering are the tribute's. *Grana* is the Catalan and Spanish name of the crimson dye made from cochineal.

## Goals / Non-goals / Anti-goals

**Goals:**
- Build S1, S3, S4 and S5 of the dossier in their season 3–4 form.
- Let the visitor talk to the car and see the voice module move with the reply.
- Make the modes and the keys work and change the panel.

**Non-goals:**
- The dashboards of the pilot and of seasons 1–2 (S1b, S1c, S3b, S4b), and the scanner on the nose (S2).
- The curved tachometer and the panel beside it. Not built yet. Clear stills of both exist in the same source.
- The green wireframe city on the monitor, and the many other pictures the monitor shows.
- The upper keys and the console.

**Anti-goals:**
- No name of the series, its car, its companies or its characters in the interface.
- No phrase, voice or sound of the series. The scanner sound is not there.
- No replies pretending to come from the series.

## How it's built

```
kitt-dash/
├── index.html      # Four pictures with their buttons, and the controls
├── style.css       # Colours and layout, in pixels of the corrected frames
├── shapes.js       # Lettering, panels, monitor pictures and the wire car, as SVG
├── app.js          # Phrases, voice, modes, speed, sound
├── test.js         # DOM stub tests, with the measured values
├── capture.js      # Captures and real runs with headless Chrome via CDP
└── compare/        # Frame and build side by side
```

- **Perspective:** each still is corrected with a homography and laid over the drawing. The keys and lamps of the voice module agree within 2 units of a panel 880 wide, the speed panel within 8 of 1980, and the auxiliary panel within 4 of 1010. The compass is seen at an angle or cut, and agrees within 16.
- **Voice:** a reply becomes one height for each column and each film frame (30 a second). Vowels set the height, spaces and stops make the dark frames. The same phrase always moves the same way.
- **Flicker:** the bars keep the film's rhythm, in an area of about 106 x 191 px on a wide screen. Visitors who ask for reduced motion get two changes a second.
- **Sound:** off by default. A sawtooth through two filters, one pair for each vowel. It murmurs with the rhythm of the bars; it does not say words.
- **Speech recognition is not used:** in some browsers it sends audio to a server, and the page makes no requests.
- **`prefers-reduced-motion`:** the bars change twice a second at most, the wire car and the scan stay still, and the radio changes only with the mode.
- **Narrow screens:** the pictures stack and are cropped to their working part. The compass is left out; “turn west” works by talking.

**Controls:**

| Action | Key | Pointer | By talking |
|---|---|---|---|
| Talk | `/`, then `Enter` | the field, or the ready phrases | |
| Normal, auto cruise, pursuit | `N` `A` `P` | lamps under the columns, or buttons | “pursuit” |
| High speed | `H` | left unit of the auxiliary panel, or button | “faster” |
| Brake | `B` | right unit of the auxiliary panel, or button | “stop” |
| Monitor: status, scan, map, car | `1` `2` `3` `4` | the keys beside the columns | “scan ahead” |
| Course | | compass arrows | “turn west” |
| A given speed | | | “drive at 80” |
| Fault and repair | | ready phrases | “test a fault”, “repair” |
| Power, sound | | buttons | “sleep”, “wake up” |

```bash
node kitt-dash/test.js
node kitt-dash/capture.js <out-dir> [state ...]
```

## What the frames add to the dossier

- The dark labels under `NORMAL` can be read in `ok_s4_voice_normal`: `AUTO CRUISE` and `PURSUIT` (A-). Some shots of both seasons say `NORMAL CRUISE` (`ok_s3_voice`, `ok_s4_voice_cruise`, A-).
- Lit, `AUTO CRUISE` is yellow-green (`ok_s4_voice_cruise`, A-).
- The small bar on the left has one light for each mode, beside its lamp (A-).
- The speed strip has 14 segments, not 15: six green, one amber, seven red. `SIGNAL` and `TUNING` have 20, not 25. The compass bars have 10 (A-).
- The strip follows neither its printed scale nor one rule: 012 lights three segments, 055 nine, 289 all of them, 004 all of them too (A-).
- The compass can light two arrows at once, with a bar for each (`ok_s3_compass`, A-). The tribute lights one.
- With the cruise lamp lit, the car does 54 (`kb_05`, A-).
- The monitor also shows a table of five gauges, a system message, a fault screen, a blue wire car, the scan of a house and a map (A-).

## Provisional

- **All timings come from the dossier, not from this work.** YouTube asked for a bot check, so the clips were not opened again. The 19 changes a second, the dark frames between words, the two segments in silence, the 11 mph a second and the speed of 159 are the dossier's.
- What each key does. The stills do not show it.
- The link between the words and the heights of the bars.
- The number of lit segments of the strip between 012, 055 and 289.
- How fast the car slows down, and the rhythm of the radio search.
- The movement of the red figure and the turn of the wire car: only stills were available.
- The order of the panels follows `kd_02`, but the place of the auxiliary panel is the tribute's.
- The lettering of the panel is not identified. The tribute draws its own condensed capitals.
- Colours are samples of stills whose grading changes from shot to shot. Where they disagree, a value in between is used.

## Visual references

- **Live view:** [fiction-os.genar.me/kitt-dash](https://fiction-os.genar.me/kitt-dash/)
- **Reference frames:** `refs/kitt-dash/`
- **Comparisons:** `kitt-dash/compare/`

## Sources

- Dossier: `memory/research/kitt-dash.md`
- Frames `ok_*`: KITT83, a fan's blog with stills of each panel by season. Its robots.txt allows all agents outside `/search` and `/share-widget`; that of the image host, blogger.googleusercontent.com, allows these images.
  - <http://oregonkitt83.blogspot.com/2014/08/season-four-voice-box.html> (voice module, season 4)
  - <http://oregonkitt83.blogspot.com/2014/08/season-three-kitt-voice-box.html> (voice module, season 3)
  - <http://oregonkitt83.blogspot.com/2014/08/season-four-dash-electronics-speedometer.html> (speed panel, season 4)
  - <http://oregonkitt83.blogspot.com/2014/08/season-three-electronics-speedometer.html> (speed panel, season 3)
  - <http://oregonkitt83.blogspot.com/2014/08/season-three-electronics-compass.html> (compass)
  - <http://oregonkitt83.blogspot.com/2014/08/season-four-super-pursuit-mode.html> (auxiliary panel, message)
  - <http://oregonkitt83.blogspot.com/2014/08/season-four-one-tv-wdisplays.html> (monitor, season 4)
  - <http://oregonkitt83.blogspot.com/2014/08/season-three-kitt-one-tv-w-displays.html> (monitor, season 3)
- Frames `kd_*` and `kb_*`: Knight Rider Archives, [“Knight of the Drones”](http://www.knightriderarchives.com/knight_rider/season_three/knight_of_the_drones) and [“Knight Behind Bars”](http://www.knightriderarchives.com/knight_rider/season_four/knight_behind_bars). The site has no robots.txt (404).
- Clips measured by the dossier: [The New And Improved KITT](https://www.youtube.com/watch?v=KtLrh1PB9b0), [Super Pursuit Mode Activated](https://www.youtube.com/watch?v=aWn_Q41X2RE)
- Labels: A- = seen in a frame without episode time; B = production material; C = third parties; I = inference
