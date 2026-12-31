# DOMEWARDEN — homage to the city computer of Logan's Run (1976)

## Intent

Rebuild the room where the computer of a domed city talks to one person: black glass, a mirror floor, four boards of light on a slope, one grey screen with one sign. The dossier is `memory/research/logans-run-computer.md`; the frames are in `refs/logans-run-computer/`.

The dossier asks for a homage. Places, proportions and colours are measured on the frames. The name, the city, the sign, the drawings on the boards, the people and every text are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the hall from its two frontal shots, the screen, the boards, the light that reads a face, the overload.
- A visit with an end: find out what a key opens.
- "No" is an answer. It can be given twice, and nothing is taken for it.

**Non-goals**
- The life clock in the palm: no frame shows it.
- The control room of the guards: its frames are oblique, with actors in front, and no screen in them can be read.

**Anti-goals**
- Nobody dies, nobody is hunted, nobody has an age limit.
- No ankh, no names, no lines of the film. The test looks for the names.

## The visit

1. **The glass.** A key has come in from outside. The visitor takes it.
2. **The chair.** Sit down, or leave.
3. **The screen.** The computer shows the sign and asks for help.
4. **The four boards.** Each remembers one thing from outside, drawn on four rings that have slipped. Turn them until the drawing is whole.
5. **The light.** The computer says what it tells the city every morning: no water, no air, nobody, nothing grows. The visitor shows the board that says otherwise.
6. **The overload.** It asks which of them is wrong, and then asks itself. The bulbs run, the rings spin, the lamps go out. Nobody is hurt.
7. **The door.** There was one in the back wall all the time.

The second screen is the **Linkline**, a booth where a person appears out of a cloud of threads. Four grown-up neighbours have each noticed something that fits one board.

## Controls

| Action | Key | Pointer |
|---|---|---|
| The way on | `Enter` on the marked button | the button, or the thing in the picture: key, chair, board, door |
| Choose a board, or show it | `1`–`4` | press it |
| Turn a ring | `←` `→` | drag it, or press it for one step |
| Choose a ring | `↑` `↓` | press it |
| Back to the hall | `Esc` | button |
| Hint | `H` or `?` | button |
| Hall, Linkline | `F1`, `F2` | tabs |

## How it's built

```
logans-run-computer/
├── index.html
├── style.css
├── rules.js          # The talk, the rings, the hints; no DOM
├── view.js           # The pictures: rooms, screen, boards, scan, booth
├── app.js            # Clock, buttons, keys, pointer, sound
├── pictures/         # The hall in light groups, the head, the callers
├── make/room.c       # Draws the hall: a small ray tracer with its own model
├── make/people.c     # Draws the head and the callers
├── make/pictures.py  # Compiles and runs both (gcc, numpy, scipy, Pillow)
├── test.js
├── capture.js        # States in headless Chrome, and a visit played by keys
└── compare/          # Frames beside captures, and build.py
```

- **One model, two cameras.** Both frames of the room have one vanishing point. With the camera height taken from the door, the posts of the left wall stand 3.02 m apart in the first shot, and the same wall fits the second. So both views are the same model.
- **Light in groups.** The hall is saved as steps: house light, one step for each board, daylight in the door. The page adds them, so each board can go up, down or out, with its reflections.
- **The boards** are drawn on a canvas in the two slanted frames measured on the shot of the overload: modules of 5 × 5 bulbs around a square of three modules, a round lamp, five rings, pairs of spokes. To play, the camera moves so that one board is whole in the picture.
- **The scanned head** and the callers are soft shapes made for this page. They look like nobody.
- **At rest nothing is drawn.** A slow machine gets a smaller picture while things move, and a fine one at rest.
- **`prefers-reduced-motion`:** no camera movement, spin, sparks or flashes; the lamps go out row by row.
- **Narrow screens:** the picture is cut to 4:3 around what matters, and all buttons are at least 44 px high.
- **Sound:** off by default, own synthesis.

## Measured

| What | Value | Source |
|---|---|---|
| Screen | 46.5% wide, 2.07:1, `#333639`, frame `#787978` | trailer, 63.5 s |
| Sign | 31% of the height of the screen, a little above and right of its middle | trailer, 63.5 s |
| Boards | bulbs `#fdba72`, rings `#39faec` | second trailer, 134–135 s |
| Cloud to person | 3.7 s | second trailer, one uncut shot |
| Overload | 9 s, rows of bulbs at 80 ms | provisional |

## Test

`node logans-run-computer/test.js` (needs Chrome; `--rules` for the part without it). Four hundred ways through the talk come to the open door; a wrong board can be tried again; "no" is taken; the names of the film stay out; the first `Tab` and `Enter` of a fresh visit act inside the tribute; rings by keyboard, dragging and pressing; the booth; the whole visit by keyboard; a visit by touch at 360 px with reduced motion; the focus is never lost, and nothing is drawn at rest.

Captures: `node logans-run-computer/capture.js <out-dir> [state …]`, or `--play <out-dir>` for a visit in real time.

## Visual references

- Interactive version: `../logans-run-computer/`
- Data sheet: `logans-run-computer.html`
- Comparisons: `logans-run-computer/compare/`

## Sources

- Dossier: `memory/research/logans-run-computer.md`, 2026-12-31.
- Clips: Arrow Video, https://youtu.be/5jmuBjgvnuQ?t=50 and `?t=62`, `?t=83`; Warner Bros. Rewind, https://youtu.be/JPauhZFMXo8?t=50 and `?t=76`, `?t=129`.
- The work: https://en.wikipedia.org/wiki/Logan%27s_Run_(film).
