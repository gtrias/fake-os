# RONDA — homage to Battlestar Galactica, the miniseries (2003)

## Intent

Homage to the command-centre screens of *Battlestar Galactica*, the miniseries
(2003): the contact radar whose frame changes colour with the state of the ship,
the jump and the check of the position after it, and the damage board. Reference
dossier: `memory/research/bsg-dradis.md`. Frames: `refs/bsg-dradis/`.

The dossier says that names, emblems, ships, characters and phrases are
protected. This one is called **RONDA** (the round of a night watch, in Catalan). It has its
own ship (the *Gavina 12*, a gull), contacts, passwords, sections, texts, figures
and lettering. Composition, proportions and colours follow the frames.

Our story: nobody trusts a contact that cannot give the word of the day. The
visitor asks each one, tells friend from hostile, sounds the alert, holds out
until the jump clock reaches zero, turns a key, jumps, and proves where the ship
is. Hits set sections on fire, and the only cure is to open them to space.

## Goals / Non-goals / Anti-goals

**Goals:**

| Key | Screen | Dossier | Image |
|---|---|---|---|
| 1 | Contact radar, flat fan and red frame | S1 | `dradis_image091` |
| 1 | Contact radar, dome and ochre frame | S1 | `dradis_image032` |
| 2 | Jump clock | S2a | thumbnail only, linked below |
| 2 | Key with two blue rods | S2c | `ftl_key` |
| 2 | Position check, wide and close | S2b | `ftl_image051`, `ftl_image071`, `ftl_image08` |
| 3 | Damage board | S3a | `damage_image04` |
| 3 | Venting plate | S3a | `damage_image051` |
| 4 | Walls between computers (provisional) | S4 | thumbnail only, linked below |

**Non-goals (not built):**

- The chart table (S3b), the green plotting glass (S3c) and the telephones.
- The consoles around the room, and the bank of monitors that comes down from
  the ceiling.

**Anti-goals:**

- No name, seal, registration, ship, character or phrase of the story in the
  interface, and no number that its viewers would know.
- No screen that takes jump coordinates: there is none in the story (C). A key
  makes the jump.
- No frame on the page or on the sheet: only links to the sources.

## How to use it

| Screen | Keyboard | Pointer |
|---|---|---|
| Everywhere | `1`–`4` screens, `A` alert, `P` pause, `N` new watch, `M` sound | bar at the top |
| 1 Radar | `←` `→` contact, `Q` ask for the word, `F` friend, `H` hostile, `V` dome or flat | the contacts, the pills of the frame, the buttons |
| 2 Jump | `K` key in, then turned; `J` jump; `S` take a sight; `Enter` confirm | the drawn key and button, the buttons |
| 3 Damage | `←` `→` section, `C` clear the crew, `K` venting key | the sections, the plate, the buttons |
| 4 Walls | `L` link or cut | the sign, the button |

Rules, all ours:

- Friends answer with the word shown at the top left. Hostiles answer with
  another word, or not at all.
- The alert mans the guns and starts the clock (75 s). The guns need the alert
  and the mark. A hostile left unmarked comes through and hits.
- One large hostile stays far out and opens fire twice. The first hit is in the
  drive room, and the clock holds while it burns.
- A fire spreads after 16 s. With seven sections on fire the ship is lost.
- Venting takes the lives of whoever is still inside: clear the crew first.
- Linked computers charge three times as fast, but a wall falls every 4 s. When
  the last one falls, the clock goes back 20 s.

## How it's built

```
bsg-dradis/
├── index.html      # Four screens, their buttons and one status line
├── style.css       # Colours sampled on the frames, motion, narrow screens
├── shapes.js       # Lettering, clock figures, radar geometry, frame, ship
├── app.js          # Rules of the watch, then the drawing of each screen
├── test.js         # DOM stub test
├── capture.js      # Captures with headless Chrome via CDP
└── compare/        # Frame and build side by side
```

- **Radar:** both frames were squared with a homography onto one plane of
  1200 x 930. Twenty-six points of the two frames agree within 3.3 units (8 at
  worst), so they share one layout. The arcs share one centre, fitted within
  2.3 units: there are nine, 73.7 units apart, and the outer scale has a mark
  every 2 degrees. The disc of the dome is a true perspective fitted to its
  near edge, far edge and centre.
- **Frame:** ochre `#b89868` in quiet times, rosy red `#783858` on alert, both
  sampled.
- **Plotter:** orbits, dashes and markers are traced over the two close frames.
  The distant shot of the console gives the size of the part they cut off.
- **Board:** squared with a homography; the ship is ours, with ten sections in
  three views and lamps in rows, as on the board.
- **Lettering:** strokes on a 4 x 6 grid, square like the letters of the plotter.
- **No network requests**, no dependencies, no build step.

```bash
node bsg-dradis/test.js
python3 -m http.server 8741 &
node bsg-dradis/capture.js /tmp/ronda               # all states
node bsg-dradis/capture.js --probe 360 /tmp/m.png    # 360 px wide
```

## Motion and sound

With `prefers-reduced-motion` nothing blinks, slides or flashes: the radar and
the clock change once a second, without hundredths, and the plotter is close from
the start. Otherwise the lamps blink about once a second, and the jump is one
soft flash. The sound is synthesised and off by default; the sound of the story
was not analysed.

## What the frames add to the dossier

- The flat view has nine arcs, not seven: the outer scale, seven more and the
  small one around the ship (A-).
- The two views share the same frame, block by block (A-).
- The console of `ftl_image08` shows the whole plotter, small: two panels, five
  tabs and large words at the lower left (A-).

## Provisional

- **All timing** (I): no video could be measured. The clock, the approach of the
  contacts, the blinking and the zoom are ours.
- **What the labels of the radar say** (I): they cannot be read in the frames.
- **Which view belongs to which state** (I): the frames show the dome in ochre
  and the fan in red. That the red is the alert is from scifiinterfaces (C).
- **Red for hostile contacts** (C): the frames only show a green one.
- **The blue band across the fan** (I): we take it for the edge of a moon.
- **The jump clock**: its only image is a thumbnail of a later episode, not of
  the miniseries. It is filmed at an angle and partly covered. The figures and
  the red outline follow it; the rest is ours. That it counts down is inference.
- **The walls (S4)**: also one thumbnail of a later episode, half covered. The
  whole screen is provisional.
- **The jump** (C): the key, the dark button and the order of the steps are from
  scifiinterfaces. The post around the key is ours.
- **Sights on three marks** (I): in the story an officer reads the screen and
  confirms. The three lines are ours.
- **Lamps** (C): green is sound, blinking red is fire, dark is open to space.

## Sources

- C: scifiinterfaces.com, articles on the miniseries:
  [Dradis Console](https://scifiinterfaces.com/2016/10/04/dradis-console/),
  [FTL Activation](https://scifiinterfaces.com/2016/09/06/ftl-activation/),
  [Damage Control](https://scifiinterfaces.com/2016/09/27/damage-control/),
  [CIC](https://scifiinterfaces.com/2016/08/23/cic/),
  [Captain's Board](https://scifiinterfaces.com/2016/09/20/captains-board/).
  Its `robots.txt` closes only `/wp-admin/` (checked 2026-12-29).
- Thumbnails of the official channel, looked at and not stored:
  [clock](https://i.ytimg.com/vi/KHUVaqkBqhI/maxresdefault.jpg),
  [walls](https://i.ytimg.com/vi/6CkDyc1TLrQ/maxresdefault.jpg).
- C: [Battlestar Wiki, CIC](https://en.battlestarwiki.org/CIC), through the
  dossier.

Direct addresses: prefix `https://scifiinterfaces.com/wp-content/uploads/`.

| File in `refs/bsg-dradis/` | Address |
|---|---|
| `dradis_image091`, `_image032`, `_image061` | `2016/08/image091.jpg`, `image032.jpg`, `image061.jpg` |
| `ftl_image051`, `_image071`, `_image08` | `2016/07/image051.jpg`, `image071.jpg`, `image08.jpg` |
| `ftl_key` | `2016/07/desktop_2014_06_20_17_25_34_414.jpg` |
| `damage_image04`, `_image051` | `2016/06/image04.jpg`, `image051.jpg` |
| `cic_image03`, `_image06` | `2016/06/image03.jpg`, `image06.jpg` |
| `board_image07`, `_image061`, `_image05` | `2016/06/image07.jpg`, `image061.jpg`, `image05.jpg` |

Labels: A- = seen in a frame without episode time; C = third parties;
I = inference.
