# SNOWDRIFT — homage to the control rooms of GoldenEye (1995)

## Intent

Homage to three screens of *GoldenEye* (1995, Martin Campbell): the terminal of
the programmer, the control room with its wall, and the visor of the
helicopter. Who drew the screens of the film is not known. Reference dossier:
`memory/research/goldeneye-severnaya.md`. Frames: `refs/goldeneye-severnaya/`.

The dossier says that names, logos, characters and phrases are protected. This
one is called **SNOWDRIFT** (a bank of snow piled by the wind). It is the desk of the Long
Night Board, an invented office that lends daylight to dark harbours with a
mirror in orbit. It has its own clerk, holiday figure, emblem, harbours,
lettering and jokes. Composition, proportions and colours follow the film.

## Goals / Non-goals / Anti-goals

**Goals:**

| Key | Screen | Dossier | Still |
|---|---|---|---|
| F1 | Orbit desk: password window and table | S1 | 016 |
| F1 | Orbit desk: blue state | S1 | 017 |
| F2 | Control room: wall and three monitors | S2 | 048 |
| F2 | Control room: red fault notice | S2 | 054 |
| F3 | Visor | S6 | 013 |

**Non-goals (not built):**

- S3 (alarm, choice of target and shot), S4 (the terminal of the other
  programmer) and S5 (map with yellow arcs): no permitted frame shows them.
  They were only found on YouTube, and nothing is downloaded from there.

**Anti-goals:**

- No name, brand, logo, person, place, phrase or number of the film on the
  screens. The film is cited only here, on the sheet and on the card.
- No frame of the film on the site: only links to the source.

## How to use it

| State | Keyboard | Pointer |
|---|---|---|
| Password | type the word, `Enter`; `↓` another clue | text field and buttons |
| Table | arrows change cell, digits write, `Backspace`, `L` next harbour of the list, `Enter` plot, then send | cells, `PLOT ORBIT`, buttons |
| Blue state | arrows bring the dish to the middle, `Enter` sends, `Esc` table | the round buttons of the screen |
| Control room | `Enter` opens the mirror, `0`–`5` where to look, `R` start again | monitors and wall; the slot of the orange monitor |
| Visor | arrows aim, `+` `-` zoom, `P` print | click to aim, drag, wheel, the figures of the scale |

The way through: guess the password from its clue (each miss gives a letter);
row 3 of the table is off the map and has to be changed; plot, trim the dish
and send. The room follows the three rows that were sent. The visitor opens the
mirror, and after four seconds the dish jams. The visor finds out why.

LONG is degrees east. LAT is degrees up from the south pole, so 090 is the
equator. The three groups are degrees, thousandths and millionths.

## How it's built

```
goldeneye-severnaya/
├── index.html   three screens, each with its console
├── style.css    page, 360 px, reduced motion
├── shapes.js    own lettering, traced coast, skyline and small map
├── app.js       SVG screens and their behaviour
├── test.js      DOM-stub tests
├── capture.js   captures with headless Chrome; fails on console errors
└── compare/     each still next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside the
folder. Everything is drawn in the pixels of the 1920 × 832 stills.

**Measuring.**

- *Terminal:* the still is almost frontal. A homography fitted to 19 points of
  the window and the table squares it within 3 px (6 px at the tilted left end
  of the table).
- *Blue state:* the monitor is filmed from the side and its glass is curved. It
  was unrolled between its upper and lower edges.
- *Room:* wall and monitors were squared one by one and put back with their tilt.
- *Fault:* squared from the second line of text. The joint between panels falls
  on the middle of that line, and the upper edge gives the scale of the wall.
- *Coast, skyline, small map and column of text:* traced by program over the
  squared stills (threshold, thinning to one pixel, straight pieces), not by
  eye. The coast fits a Mercator projection within 5 units of 1680, so the
  coordinates that the visitor types fall where they should.

**Tests and captures:**

```bash
node goldeneye-severnaya/test.js
python3 -m http.server 8741 &
node goldeneye-severnaya/capture.js /tmp/snowdrift                # all states
node goldeneye-severnaya/capture.js --probe 360 /tmp/m.png   # 360 px wide
```

## Motion and sound

With `prefers-reduced-motion` nothing slides, shakes or blinks: the mirror jumps
from stop to stop and the clock of the visor stands still. On narrow screens the
window moves to the part that matters at each step. The sound is synthesised and
off by default; the sound of the film was not analysed.

## Provisional

- **All timing** (I): no duration has been measured. The passes (2.6 s), the
  stops (1.3 s) and the light (4.2 s) are ours.
- **What the controls do** (I): the stills show states, not commands. The
  password is never seen being typed; the clue is ours.
- **Access granted** (I, invented): in the film it is a gesture of the
  programmer, not a screen. Here it is an exaggerated state with our own words.
- **Blue state** (I): whether it is the same program is not known. Using it to
  aim the dish is ours, and so are its texts: those of the still are illegible.
- **Globe** (I, invented): no still shows the result of plotting an orbit.
- **Wall after sending** (I): the table in the middle, the track and the light.
- **From order to fault** (I): that something blocks the antenna is from the
  story (C, Wikipedia). The cause here is ours.
- **Fault notice on the wall:** size and place are deduced, not seen whole.
- **Side monitors of the room** (I): completed by symmetry; people hide them.
- **Visor:** the scene, the scale of the zoom and the print are ours.
- **Lettering:** the fonts are not identified. Ours is drawn in strokes; the
  fault notice uses the sans serif of the system.

## Sources

- A-: [film-grab, "GoldenEye"](https://film-grab.com/2022/11/08/goldeneye/).
  Its `robots.txt` closes only `/wp-admin/` (checked 2026-12-29).
- C: [Wikipedia, "GoldenEye"](https://en.wikipedia.org/wiki/GoldenEye), on the
  story and the computers.

Direct addresses: prefix
`https://film-grab.com/wp-content/uploads/photo-gallery/`.

| File in `refs/goldeneye-severnaya/` | Address | Used for |
|---|---|---|
| `film-grab-016.jpg` | `Goldeneye_016.jpg` | F1 |
| `film-grab-017.jpg` | `Goldeneye_017.jpg` | F1, blue state |
| `film-grab-048.jpg` | `Goldeneye_048.jpg` | F2 |
| `film-grab-054.jpg` | `Goldeneye_054.jpg` | F2, fault |
| `film-grab-013.jpg` | `Goldeneye_013.jpg` | F3 |
