# NEST — homage to the tree house computer of Heart of Darkness (1998)

## Intent

Rebuild the computer that a boy built in his tree house, as a system that can really be used: a green
television on a typewriter that starts from a line, checks itself, and shows things as wires; and the tree
house around it as its desktop. The reference dossier is `memory/research/heart-of-darkness-os.md`. The
frames are in `refs/heart-of-darkness-os/`.

It is a homage, not a copy. The name, the boy, the goat, the ship, the cupboard, the icons, the letters, the
things and every text are the tribute's own. NEST has its letters cut out of eggs.

## Goals / Non-goals / Anti-goals

**Goals:** S1 of the dossier first and best (start, first texts, check, chooser, switch-off); S2, the same
machine as settings; S3, the walk; S8, the cupboard; S9, the panel; S5, the choice of a film. One story with
an end, and a machine that is still of use after it.

**Non-goals (not built):** title (S6), memory card (S7), choice of level (S4). Choice of player and of
checkpoint: no permitted frame shows them.

**Anti-goals:**

- No name, face, logo, text, music or drawing of the game. `test.js` looks for the names.
- No weapon: the cupboard has a jar and a helmet.
- No frame of the game on the site: only links to the sources.
- Nothing flashes more than three times a second, and nothing rolls or turns with reduced motion.

## How to use it

| Where | Keys | Press |
|---|---|---|
| Start | any key goes faster; `Enter` at (ENTER) | the picture |
| Computer | write, `Enter`; `Tab` ends a word; `↑` `↓` older lines | the field, the word buttons |
| Chooser | `←` `→`, `Enter` takes, `Backspace` puts back | the thing, its edges, a box |
| Settings | `←` `→` `↓`, `Enter` | an icon, OK |
| Tree house | `←` `→`, `Enter` opens | the arrows, the label, the object |
| Cupboard | hold `Enter` or `Space` | hold the glove |
| Panel | `1` `2` `3`, `↑` | the red switches, the lever |
| Flight | arrows | hold a place of the sky, or the buttons |
| Films | `←` `→`, `Enter`, `Esc` | the pills |
| Anywhere | `Esc` goes back, `F1` to `F4` jump | the tabs |

On a fresh visit the keyboard is on the line of the machine. The first `Tab` goes to the button beside it and
the first `Enter` makes the start faster; neither reaches the bar. `test.js` says so with
`document.activeElement`, and `capture.js visit` does the whole visit in Chrome with keys only.

**The machine.** 23 words with their synonyms, nine files, files of the visitor, sums (read by hand: nothing
typed is ever run), a game with a number, big letters, and `teach`, which gives it a new word. A word it does
not know is named in the answer, with the nearest one it does know.

Nothing typed while it writes is lost. The letters stay on the line, `Enter` puts the line in a queue, and each
one is obeyed in order, with its echo, as soon as the machine is ready; also during the start, and while the
camera comes back to the glass. If a line waits, a long answer rolls instead of asking for (ENTER). `Esc`
forgets the queue. `test.js` types two lines during the start and one during a long answer.

**The goal.** Six needs; for each, one thing that works and one that only seems to. `check` says which is
which and why. The place is kept in the browser. The flight always ends: `test.js` flies it in the three
winds, with both controls, from four starts, in less than a minute.

## How it's built

```
heart-of-darkness-os/
├── index.html    picture, controls of each scene, bar of the site
├── style.css     the page
├── font.js       one set of strokes for all the letters
├── geo.js        solids made of faces, and matrices
├── things.js     the twelve things, and how to draw them as wires
├── core.js       files, words, the ship, the flight. No page
├── screen.js     the green monitor, flat
├── gl.js         WebGL 2: one lamp with shadows, wood and metal, the bent glass
├── room.js       the tree house, placed on the frames
├── pictures.js   labels, films, the sky and the green ball
├── sound.js      synthesis, off by default
├── app.js        scenes, camera, keys, pointer
├── test.js       the machine, and whole visits on a stand-in for the browser
├── capture.js    captures, comparisons, and whole visits in Chrome
└── compare/      each frame next to the final version
```

Plain HTML, CSS and JS: no build step, dependencies, pictures or outside requests.

```bash
node heart-of-darkness-os/test.js
node heart-of-darkness-os/capture.js <out-dir> [state ... | visit | phone | mouse | calm | flat | pairs]
```

`pairs` writes `compare/` again.

`visit` is a whole visit in real time. On a loaded machine without a graphics card it has taken eight minutes, so give
it no shorter limit; if it is stopped from outside, it says so.

**The scale of the picture.** Without a graphics card a picture of the tree house costs about four times more at
565 lines than at 240, so there it starts at 240 lines (380 on the glass, which is for reading). A picture above
400 ms lowers the scale at once, and so do six above 45 ms; after twenty quick ones it grows, if the bigger
picture would still be quick. If WebGL is refused or lost, the page asks again.

## The frames

The game draws at 256 × 192 (C). The Windows recording is 640 × 480. The PlayStation one is 640 × 450 for the
same picture, so its heights are multiplied by 480 / 450 before measuring.

**The glass.** Seven lines that must be straight (the four sides of the chooser's frame, two sides of the
boxes, the rule) were traced on the frames at 286 and 300.5 s, 300 points in all, and the bend was fitted by
least squares. With *q* the distance from (311.6, 252.1) in units of 320 px:

```
flat = centre + (frame − centre) · (1 + 0.0043 q² + 0.0305 q⁴)
```

The lines come out straight to 0.6 px. On that flat screen:

| Part | Place, px of 640 × 480 |
|---|---|
| Rule under the name | y 129 |
| First line, the order | 183, 224; then a line every 30 |
| Capitals; small letters | 24 high, 16 wide; 17 high, 13.6 wide |
| Mission: outline, box, heavy line | baselines 240, 234, 288 |
| Check | columns 153 and 390; lines 189, 229, 272, 347 |
| Chooser: frame; boxes | 319 to 614 × 54 to 333; six of 79 × 81 every 95, from y 372 |
| Outline of the glass | 480 × 374 at 283 s; exponent 3.2 |

**The tree house.** The camera of each stop has a focal length of 640 px, and the main wall is 640 units
away: 1 unit is 1 px. `at(px, py, z)` in `room.js` gives the point that this camera sees at a px of the
recording, so the monitor, the knobs, the keys, the reels, the shelves, the pipes and the panel are where the
frames have them. Computer, arm and cupboard are on one wall; the other three stops are a quarter turn each.

## What the frames add to the dossier

- The lighter band of the glass rolls down in four steps of 0.1 s: 2.5 times a second.
- The chooser goes through all its things, 0.07 to 0.2 s each. Only the chosen ones stop, get the word under
  the frame, and jump to a box in one step of 0.1 s.
- The objects of the chooser do not turn. Ours do, so that they can be recognised.
- The walk between two stops takes 0.75 to 1.5 s, less than the dossier says.

## Times

| What | Value | Source |
|---|---|---|
| From the line to the whole screen | 1.0 s | 280.3 to 281.3 s (A-) |
| Command | 9 letters a second | 283 to 285.6 s (A-) |
| Check | 26 letters a second | 296.5 to 298.6 s, on the face (A-) |
| Thing to its box | 0.5 s | ours; one step in the film |
| Walk | 0.75, 0.9, 1.5, 1.3, 1.3 s | PlayStation, 28 to 48.5 s (A-); from the last to the first, ours |
| Label shrinks to two arrows | 0.25 s | PlayStation, 34 s (A-) |
| Switch-off: band, line, dot | 0.75 s | PlayStation, 26 to 26.75 s (A-) |

## Provisional

- Sound, submenus and the names of the letters: nothing seen or heard.
- A prompt that answers: in the film the boy writes one command.
- What the instruments of the panel do, and that the ball shows a friend.
- The corner between two walls, the way from the switch to the computer, and all that a wide window shows
  beyond the frames.

## Visual references

- **Live view:** [fiction-os.genar.me/heart-of-darkness-os](https://fiction-os.genar.me/heart-of-darkness-os/)
- **Reference frames:** `refs/heart-of-darkness-os/`
- **Comparisons:** `heart-of-darkness-os/compare/`

## Sources

archive.org/robots.txt, read on 2026-12-29, closes only `/control/` and `/report/`. Only the needed seconds
were read. Nothing comes from YouTube.

| Files | Source |
|---|---|
| `pc_*`; the number is the second | World of Longplays, [PC Longplay Heart of Darkness EU](https://archive.org/details/pc-longplay-heart-of-darkness-eu) |
| `psx_*`; the number is the second | World of Longplays, [PSX Longplay [070] Heart of Darkness](https://archive.org/details/PSX-Longplay-070-Heart-of-Darkness) |

- The menus in words: [manual of the PlayStation version, Spain](https://archive.org/details/sles-00465-spain-manual_RAW) (B), read by the dossier.
- 256 × 192 and the structure of the menu: [cyxx/hode](https://github.com/cyxx/hode) (C), read by the dossier.
- Credits: [Wikipedia, Heart of Darkness](https://en.wikipedia.org/wiki/Heart_of_Darkness_(video_game)) (C).

Labels: A- = seen in a frame, with its source; B = production material; C = third parties; I = inference.
