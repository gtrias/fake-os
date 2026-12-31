# PLUMELINE — homage to the launch wall of Invasion (2021 series)

## Intent

Rebuild the wall of screens of a launch, and let a visitor take two people from the pad to the first words from orbit. The reference dossier is `memory/research/invasion-jasa.md`. The frames are in `refs/invasion-jasa/`.

It is a homage. Places, proportions and colours come from the pictures. The name, the launch place, the rocket, the ship, the people, the dishes, every text, every video and every sound are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**

| View | Dossier | Frame |
|---|---|---|
| Wall: four windows, rocket, five columns | S1 | `INVASION-Final-JASA-7`, `-11`; edges from `-10` |
| Plot: height still to climb, thrusters, dial | S3 | `INVASION-Bullpen-00` |
| Track: map, orbit, three dishes, two scales | S2 | `INVASION-Bullpen-02` |
| Link: recordings, player, message, plan | S4 | `INVASION-Final-JASA-12` |

**Non-goals**
- The consoles on the desks, the panel in the capsule, the audio station of the antennas.
- Real orbital mechanics. Speed and height are simple curves.

**Anti-goals**
- No name, sign, logo or Japanese text of the series in the interface. `test.js` looks for them.
- No way to lose, and no score.

## The flight

| Step | What the visitor does | Where the answer is |
|---|---|---|
| Five desks | gives one of five orders to each | the red row, its limit, and the sentence |
| Count | starts it; can hold it until the engines light | the blue count |
| Two calls | boosters, then stage, when the mark is in the gap | the rails of the video, and a copy at the desk |
| Two burns | thrusters A and B bring the nose to 0, then burn | the dial |
| Dish | picks the one that the ship passes next | the map |
| Scale | turns the dish until ACT is REF | the calibration panel |
| Contact | answers, and plays eight recordings | the console |

A wrong order says why it is wrong. Who does not make a call within eleven seconds sees the computer make it; with reduced motion the mark waits instead.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next step | `Enter`, `Space` | first button |
| Order, dish, answer | `1` to `5`, up and down | button, or the list on the wall |
| Another desk | left and right | button, or the list on the wall |
| Hold the count | `H` | button |
| Thrusters | up and down | button, or rows A and B |
| Turn the dish | left and right | button, or the two halves of the scales |
| Step closer | `Z`, `Esc` to step back | click one of the three screens |
| Views | `F1` to `F4` | tabs in the bar |
| Start again | `R` | button |

## How it's built

```
invasion-jasa/
├── index.html    # The screen, one sentence, the reading, the buttons, the count
├── style.css     # The room and the desk; another order on a narrow window
├── fonts.css     # One open face, embedded (made by fonts.py, licence in OFL.txt)
├── texts.js      # Desks, orders, names in the tables, dishes, conversation, recordings
├── flight.js     # Desks, count, calls, burns, dish and contact; no picture
├── land.js       # Coast lines (Natural Earth, public domain), simplified
├── pen.js        # Text, bars, noise, soft light, kept pictures
├── film.js       # The videos: pad, flight, cabin, engines, arm, side, sea, recordings
├── wall.js       # The wall in the units of the front picture
├── screens.js    # Plot, track and link
├── app.js        # Size, time, keys, pointer, sound
├── test.js       # The flight by its rules, then one visit in headless Chrome
├── capture.js    # States, comparisons, and a first visit with real keys
└── compare/      # Frame and tribute side by side
```

- **One unit is one pixel of the front picture**, 1920 wide. That picture shows the middle of the wall. The wide shot of the room shows all of it, small and at an angle: a projection was fitted for the right screen (nine points in both pictures, all within one unit) and for the middle one (twelve points, within ten). The left screen did not fit well, so its left edge comes from its two equal columns. The wall goes from -187 to 2038, and from -52 to 505.
- **The console** was put straight with the four corners of its player. The proportion of the pane follows from the perspective itself (1.395).
- **The map** is a plain cylindrical one: 3.744 units for a degree. The fit was found by moving a coast line of Natural Earth over the frame. Tracks and curve were read from the picture point by point.
- **Every video is drawn** with shapes, noise and light. There is no picture file.
- **Canvas 2D, no WebGL.** Tables, plans and maps are kept as pictures. While something moves there are at most 30 pictures a second; at rest only the small figures change. If pictures are slow, they are drawn with fewer points and the figures stop changing.
- **Narrow window:** the parts of each view come one below the other. While a desk is asked, the first part is the table with its bad number.

Colours and labels: see the [sheet](invasion-jasa.html).

## Test

`node invasion-jasa/test.js` (needs Chrome; `--rules` for the part without it). A visitor who follows the sentences, calls that are too early or never made, a held count, and actions out of turn. Then one visit in Chrome with the clock moved by hand: the first `Tab` and `Enter`, orders given on the wall, the focus after each change of buttons, colours at measured points, 360 px and reduced motion.

Captures: `node invasion-jasa/capture.js <out-dir> [state …] [--narrow]`, `--compare`, or `--play` for a whole visit in real time.

## What still differs from the frames

- The videos are drawings. The pad, the suits, the engines and the sea have less detail and less grain than filmed pictures, and the rocket has another shape.
- The wall is sharper and a little brighter. In the pictures the camera makes it soft, and lamps are reflected on it.
- The tables have English names. Titles are short words where the frame has longer Japanese ones, and the numbers can be read when one steps closer.
- The lower lists of the wall say what we want them to: the picture shows only their places.
- In the frames one booster picture and the whole rocket belong to about the same second. Here the boosters go when the visitor calls.
- The land on the map has an even noise; the frame has real relief.
- The console is seen from the front, without its metal frame and screws.
- The blue count is one panel at the desk, not two on the walls, and it is brighter.
