# TALAIA — tribute to the light table of Oblivion (2013)

## Intent

Homage to the glass table that watches the sky and the drones in *Oblivion*
(2013, Joseph Kosinski), to the display on the glass of the ship, and to what a
drone sees. Reference dossier: `memory/research/oblivion-tower-desk.md`.
Frames: `refs/oblivion-tower-desk/`.

The dossier says that names, logo, characters, phrases, ship, drones and the
satellite picture are protected. This one is called **TALAIA** (a watchtower, in
Catalan). It has its own emblem, station (31), coast, closed zone, ship, drones,
barges, officer, pilot, goat and texts. Composition, proportions, colours and
rhythm follow the frames.

## Goals / Non-goals / Anti-goals

**Goals:**

| Key | Screen | Dossier | Frame |
|---|---|---|---|
| F1 | The table: link, mission, legend, map, cameras, deck | S1 | `gm_table_02`, `gm_table_21_live`, `gm_table_01_set` |
| F2 | The glass of the ship: level flight, mark, storm, return | S2 | `gm_ship_02`, `_12`, `_09`, `_07` |
| F3 | What a fallen drone sees, in orange | S3 | `gm_drone_01_film`, `gm_drone_03`, `_04` |

**Non-goals (not built):**

- The other screens of the table (S4): drones, rigs, weather and orbit.
- The window with the unknown signal, and the one with the biological trail.
- The gesture with two fingers that sends data to command.
- The look on the set, bluer and brighter. The page follows the clean renders.

**Anti-goals:**

- No name, logo, number or phrase of the film in the interface.
- No trace of the satellite picture.
- No frame of the film on the page or on the sheet: only links to the sources.

## How to use it

| Screen | Keyboard | Pointer |
|---|---|---|
| Any | `F1`–`F3`, `M` sound | tabs |
| Table | `Enter` on, arrows move, `A` go to the fallen drone, `Enter` pick up and let go, `Esc` cancel, `D` let one fall, `1` `2` `3` cameras, `L` `R` deck, `S` `P` `K` channels and link, `O` power | touch the glass; hold a red drone until the ring appears and drag it to the ship; parts of the picture |
| Ship | arrows, `F` follow the mark, `H` return, `Enter` wake the drone | drag; buttons |
| Drone | arrows, `Enter` analyze, `T` back to the table | move and press |

A drone falls six seconds after the table is switched on. The mark reaches the
ship, the ship flies there, the drone recognises its pilot and flies again.

## How it's built

```
oblivion-tower-desk/
├── index.html     three screens, each with its buttons
├── style.css      page, 360 px, reduced motion
├── shapes.js      every drawing, as SVG, in the pixels of the 1280 x 720 renders
├── app.js         the world behind the screens, and the input
├── terrain.webp   own coast; ground.webp, own ground in false colour
├── terrain.py     the script that draws both, from noise and erosion
├── line-*.woff2   Rajdhani, with its licence in line-OFL.txt
├── test.js        DOM-stub tests
├── capture.js     captures, and real mouse, keys and touch, in headless Chrome
└── compare/       each frame next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside the
folder.

**Measuring.** The renders are seen from the front, so positions were read
directly on enlarged crops, with no perspective to correct. The film frames of
the table are filmed at an angle and were used for behaviour, not for layout.

- *Table:* one grid of 16.67 px carries the map. Main lines every four blocks,
  nodes on every crossing, columns 1–13 and rows A–G.
- *Ship:* all arcs share the centre (640, 359.5). In the heading scale, 30 units
  take 30 degrees.
- *Drone:* the three curves of the frame are arcs of 526, 466 and 453 px. The
  film squeezes the render to 98 % by 94 %; the page does the same.
- *Colours:* averages of the same areas in frame and build. They differ by 13
  levels of 255 at most on the map, and by 22 on the drone's ground.

**Terrain.** `terrain.py` makes a height map from noise, lets water cut it, and
lights it from the upper left. It reads no picture.

**Typeface.** The film's is Blender (C, one source), which is commercial. The
page uses Rajdhani (SIL Open Font License), the closest of 28 free ones set next
to the frame. The thin display words are own strokes.

```bash
node oblivion-tower-desk/test.js
node oblivion-tower-desk/capture.js /tmp/talaia          # all states
node oblivion-tower-desk/capture.js --run /tmp/talaia    # real input, 1440 and 360 px
uv run --with numpy,numba,pillow oblivion-tower-desk/terrain.py
```

## Motion

From the published sequences (time of the GIF, maybe not of the film): the table
lights in about half a second, the map a little later; the red drone blinks
every 1.2 s; the ring appears after 0.24 s; the mark reaches the ship after 0.7 s
and is white for about a second. The deck turns in 3 s (dossier, a deleted scene).

With `prefers-reduced-motion` nothing blinks or drifts, the table appears at
once, the deck turns at once, and the ship advances in steps of half a second.

## Provisional

- **Film times:** none is known. All rhythms come from GIFs or from the dossier.
- **Table** (I): moving a cell with the four squares and the keys; the readout of
  the cell; how a drone falls and which; the dashed circle around the ship; what
  the channels, the link and the arrows of the deck do; the two camera views.
- **The ring** (I): its lower half. A hand covers it in the frame.
- **Ship** (I): steering, the auto-pilot, speeds and distances, the hint that
  says where to turn, and what the numbers in the corners mean.
- **Storm zone** (I): it replaces the radiation of the film.
- **Drone** (I): moving the ring, the 1.65 s of the analysis, `REFUSED`, the goat
  and the pilot. `ANALYZING` and a red verdict exist only in the renders (B).
- **Switching off** (I): the film never shows it (C, scifiinterfaces).
- **Sound:** own synthesis, off by default. The film's could not be heard.

## What still differs

- The map of the frame is a photograph, richer than the drawn one.
- The drone's view of the film has a real person, a lens curve that tilts the
  side lines, and glow. Here the figures are flat and the lines level.
- The smallest texts of the frames cannot be read, so theirs are invented.
- Rajdhani is a little narrower than the film's type, and its digits differ.
- The film's altitude scale and speed scale do not move in the renders; here
  they follow the flight.

## Notes for the dossier

- `gm_table_21_live` keeps MAIN MAP lit while the ship's camera is shown.
- The set frame shows small signs inside the four squares; the render does not.
- Several map icons have a number, and the map has more numbers inside each cell
  when it is seen closer (`si_blink`).

## Sources

Each site was read after its `robots.txt`, which allows it, with an agent name
that says what it is.

| Files | Page | Used for |
|---|---|---|
| `gm_*` | [GMUNK, «Oblivion GFX»](https://gmunk.com/Oblivion-GFX) (images on freight.cargo.site) | layout, colours, type |
| `fg_*` | [film-grab, «Oblivion»](https://film-grab.com/2014/01/24/oblivion/) | the table and the drone's view in the film |
| `si_*` | [scifiinterfaces, «Oblivion»](https://scifiinterfaces.com/category/oblivion-2013/) | switching on, blinking, hold and drag |

- Typeface of the film, and shooting in camera: [ProVideo Coalition](https://www.provideocoalition.com/hud-and-gui-graphics-in-oblivion/) (C), through the dossier.
- Rajdhani: [Google Fonts repository](https://github.com/google/fonts/tree/main/ofl/rajdhani).
- Not used: archive.org, YouTube, Behance, artofvfx.com, awn.com.

Labels: A- = seen in a frame without film time; B = production material; C =
third parties; I = inference.
