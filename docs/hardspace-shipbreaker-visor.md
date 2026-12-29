# SLACKWATER — homage to the visor of Hardspace: Shipbreaker (2022)

## Intent

Rebuild the writing on the glass of a worker's helmet, and make its scanner the heart of a small piece of work. Slack water is the short time between two tides, when nothing pushes. An old ship is cut like that here: only when nothing inside her is under pressure. The dossier is `memory/research/hardspace-shipbreaker-visor.md`; the frames are in `refs/hardspace-shipbreaker-visor/`.

The dossier asks for a homage. Places, proportions and colours of the writing are measured on the frames. The name, the ship, the yard, the lettering, the people and every text are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the visor of version 1.0, measured on three captures of 1920 × 1080.
- S2: the scanner, with its three tabs, as the moment when the visitor understands the ship.
- An order that can be found by looking and thinking, and a mistake that costs something but never the work.
- A first visit that ends, by keyboard, mouse or touch.

**Non-goals**
- The visor of the early access of 2020, which is another layout. Its trailer is used only for the two tabs of the scanner that no capture of 1.0 shows.
- The living quarters, the job board, tutorials and menus: other machines, or the game's own interface.

**Anti-goals**
- No name, company, ship, model, person, text or sound of the game. The test looks for the names.
- No debt, no death, no weapon.

## The work

The *Wendletrap* looked after beacons for sixty-one years. Five lines run through her, and five joints hold her together.

| Line | Colour | To empty it |
|---|---|---|
| Core | violet | lower the rods: needs power, and the cooling to carry the heat away |
| Fuel | red | the pump: needs power |
| Cooling | cyan | only when the core is cold |
| Air | magenta | a wheel, by hand, at any time |
| Power | green | the breaker; everything above that needs power stops with it |

In the sounder a line that still holds something is filled, and an empty one is hollow. The five squares on the card of a joint say which lines in it are live; until a joint has been looked at, they show question marks.

A joint that is cut live costs segments of the suit's skin and what was in the pipe. The work goes on. The wide flame cuts twice as fast and overheats.

Behind the galley plate hangs a flat tin box that is on no list: a magnetic chess board, with a game that has been standing for nineteen years. The lid and the watch bill say together whose it is.

## Controls

| Action | Key | Pointer |
|---|---|---|
| What the big button says | `Enter` | the button, or a second press on the part |
| Next part in a direction | arrows | press a dot on the ship |
| Next, previous part | `N`; the arrow buttons | buttons |
| Sounder; its tabs | `X`, `F2`; `1` `2` `3` | button; the names on the glass; the wheel |
| Turn around the ship; nearer | `W` `A` `S` `D`; `+` `-` | drag; wheel |
| Stand back, lamp, flame | `B`, `L`, `C` | buttons |
| What now? | `H` | button |

## How it's built

```
hardspace-shipbreaker-visor/
├── index.html    # Two canvases, the tabs over the glass, the board, the desk
├── style.css     # The frame of 16:9 and the desk; the telephone version
├── lettering.js  # Own square letters of one stroke
├── ship.js       # The rules, the texts and the help; no DOM
├── yard.js       # The ship and the dock, from boxes, drums and pipes; where to look at each part
├── view.js       # WebGL: the dock, the planet, the ship in wire
├── visor.js      # The writing on the glass, wide and narrow
├── app.js        # The eye, the clock, keys, pointer, focus, sound, the board
├── test.js       # The rules, then whole visits in headless Chrome
├── capture.js    # States in headless Chrome; --play visits with real keys in real time
└── compare/      # Frames above, captures below, and build.py
```

- **Measured, not guessed.** The frames are frontal, so there is no perspective to correct. Every line, bar, bracket and text of `visor.js` has the pixel of the frame, in 1920 × 1080.
- **One model, two views.** The visor draws the outside of the ship. The sounder draws the same parts as wire, with the pipes inside, and fills the chosen kind.
- **Weak machines.** The picture starts at half scale. It grows while pictures are quick, and one above 400 ms halves it at once. The writing is on its own canvas and stays sharp.
- **At rest nothing is drawn** nine seconds after the last touch, except the clock of the shift once a second, on the glass alone.
- **`prefers-reduced-motion`:** the eye is there at once; no sway, no shake, no sparks that move, a weak tint instead of a flash.
- **Narrow screens:** under 1000 px the writing has its own layout, and the texts of the cards are repeated below the picture.
- **Sound:** off by default; own synthesis.

## Test

`node hardspace-shipbreaker-visor/test.js` (needs Chrome; `--rules` for the part without it). It checks the right order, wrong orders that can still be finished, the help from 32 different beginnings, that the names of the game stay out, that the first `Tab` and `Enter` of a fresh visit act inside the tribute, a live and a cold cut by keyboard, pressing and dragging by mouse, that the focus is never lost, and the whole work by touch at 360 px with reduced motion.

Captures: `node hardspace-shipbreaker-visor/capture.js <out-dir> [state …]`, then `python3 hardspace-shipbreaker-visor/compare/build.py <out-dir>`.

## What the frames add to the dossier

- The bar of the suit has room for 13 segments. All three captures show 10. The two at the left are always red: they mark the end of the bar, not the damage.
- The scale at the left has 12 short marks, 35 px apart; the first and the last are 46 px from the ends.
- The long bar at the top is not always empty: in the capture with the torch it has a first thin mark at the left. So it does count something.
- The lines behind the scanner are about 7 px apart, half dark and half light, and bend like the meridians of a ball.
- In the scanner of 1.0 the wires of the ship are partly dotted.

## Provisional

- Every time: the trailers are cut, so no duration could be measured. The grey wash of 0.3 s when the sounder rises comes from one frame of the trailer.
- The tabs FRAME and LOOSE and the card of the sounder: from the trailer of 2020, in the lettering and the places of 1.0.
- The meaning given to the squares, the long bar, the risk number and the house.
- The green box AIR INSIDE: the captures show only the red one. The trailer has a green one with another shape.
- Sound: the dossier has none.

## What still differs from the frames

- The world behind the glass, on purpose: plain shapes and flat light instead of the game's textures, shadows and bloom.
- The letters have the same height and step, but are smooth strokes instead of a pixel face, with a dark edge so that they can be read over a white ship.
- No glove, tutorial marks or guide arrows on the floor.
- The coloured parts of the sounder have no halo, and there are fewer, simpler wires.
- The rim of the helmet is wider in the corners.
- The small dots on the parts that can be aimed at are the tribute's.

## Sources

- Dossier: `memory/research/hardspace-shipbreaker-visor.md`
- Captures and “Gameplay Overview Trailer”: [Steam, Hardspace: Shipbreaker](https://store.steampowered.com/app/1161580/)
- On the design: [Xbox Wire, 23 August 2022](https://news.xbox.com/en-us/2022/08/23/how-blackbird-interactive-crafted-an-immersive-future-for-hardspace-shipbreaker/)
- Dates and premise: [Wikipedia](https://en.wikipedia.org/wiki/Hardspace:_Shipbreaker)
- Labels: A- = seen in a frame; B = the makers; C = third parties; I = inference
