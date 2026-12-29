# SIXBAY — tribute to the case of Keep Talking and Nobody Explodes (2015)

## Intent

Reproduce the object that the game puts in the player's hands: a steel case with six bays, a red clock and modules with a green lamp, that turns so that its sides can be read. The reference dossier is `memory/research/ktane-bomb.md`. The reference frames are in `refs/ktane-bomb/`.

Only the shape of the object is a copy. The dossier asks for a homage with its own name, modules, rules, signs and texts. The manual of the game was not opened for this work.

## Goals / Non-goals / Anti-goals

**Goals**
- S1, the face of the case, as a solid object: proportions, clock, error box, lamps and yellow frame as measured.
- S4, its sides, because the rules need them. S5, the menu case, as the set-up.
- Five bays that can be understood from the binder, and an end that a first visit can reach.

**Non-goals**
- Modules on the back, modules that ask for attention from time to time, the room of the missions.
- Two players. Here one visitor has the case and the binder.

**Anti-goals**
- No name, sign, rule, word list or sentence of the game or its manual in the interface.
- No real explosion. It is a training charge and holds paper.

## The visit

1. **Start the clock**, or go without one. Eight minutes, five bays.
2. **Open a bay.** The binder turns to its page. A table there has four lines.
3. **Look at the side** that the page asks for: cells on the left, serial plate on the right, pilot lamp on top, stamp on the base. The slip at the top of the binder keeps what was seen.
4. **Do what the line says** and press the key of the bay.
5. **Notice the mistake.** One line was changed by a former pupil, and it is always one that this case needs. The figure in the margin is the number of the line and its figures added up, so it still gives the old value. Click a line to mark it.
6. **Read the report**, look for the line if it is still missing, and wind up another charge.

| Bay | What one does | What it asks the case |
|---|---|---|
| MANIFOLD | opens taps until the needle stands at a pressure | cells |
| DROP | leans three gates so that a ball falls into a cup | last letter of the serial |
| TUMBLER | sets three stops on a dial of twelve | last figure of the serial |
| FLAGS | puts four arms low, level or high | pilot lamp |
| TAPE | finds a pattern of holes among eight | stamp |

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next control, use it | `Tab`, `Enter` | click |
| From bay to bay, past the edge to a side | arrows | click; drag the case |
| In a bay: another key, change it | `←` `→`, `↑` `↓` | click |
| Turn the dial, move the tape | `←` `→` | buttons, or drag them |
| Look at the side the page asks for, and back | `L` | button, or the slip |
| Step back | `Esc` | button |
| To the binder and back; its pages | `B`; `PgUp` `PgDn` | click |
| Keys, sound | `H`, `N` | buttons in the bar |

## How it's built

```
ktane-bomb/
├── index.html    # Stage, bar and list of keys
├── style.css     # Binder, report, set-up case, 360 px
├── lettering.js  # Condensed capitals drawn as strokes, for the plates and the pencil
├── rules.js      # The charge from one number: facts, tables, changed line, judging, clock; no DOM
├── shapes.js     # Case and bays as triangles, and where a hand can touch them; no DOM
├── scene.js      # Pictures of the plates, WebGL, projection, scale
├── room.js       # The workshop behind, painted once, by day and in red
├── binder.js     # Pages, slip, report and set-up case as HTML
├── app.js        # Focus, turning, pressing, time, ball, paper, sound
├── test.js       # Whole lessons with a stand-in for the browser, 400 charges, the triangles
├── capture.js    # States, the case held as in the frames, real visits in headless Chrome
└── compare/      # Frame and tribute side by side
```

- **Proportions.** Lines were fitted to the four edges of the case in three frames, and the camera solved from their corners. With the usual 60° of view, a face of 1490 by 1000 falls within 2 px of every corner. The long side in the trailer gives a depth of 500, within 3 px. `capture.js` holds the tribute with the same turns to compare.
- **Places.** The clock, the error box, the speaker, the bays and the ribs were read on the straightened frame.
- **Real buttons.** Every bay, key and side is a `<button>` laid over the picture and moved with it. The yellow frame of the game is the focus of the keyboard.
- **Drawn when needed.** Nothing is drawn while nothing moves. A tick of the clock redraws only its own box. The picture starts at half size, grows while it is quick, and one above 400 ms lowers it at once. At rest it is drawn once more, sharp, if the machine can.
- **One changed line.** `rules.js` changes one value of one line that the case needs, and leaves the margin alone. `test.js` checks 400 charges: only that line fails its sum.
- **The clock waits** while the set-up case or the list of keys is open, or the page is hidden.
- **Without WebGL** the same buttons show their names, and the lesson can still be done.
- **`prefers-reduced-motion`:** the case and the ball jump to their place, the paper lies on the floor at once.
- **Focus.** A fresh page has the focus on the first action of the tribute. `test.js` and `capture.js` check it with `document.activeElement`. A button that goes away gives the focus to the next action.

```bash
node ktane-bomb/test.js
node ktane-bomb/capture.js <out-dir> [state ... | visit]
```

## What the frames add to the dossier

- The case is as deep as half its height: 500 of 1000 (`trailer_side_right`, A-).
- All the wide shots agree with a camera of 60° and no roll (A-).
- The top carries the serial plate in `steam_bomb_vr_0431`, a long side carries it in `trailer_side_plate`: its place changes from case to case (A-).
- The rim goes from pale cyan above to lavender below, in every frame by day (A-).

## Provisional

- Everything that moves: durations are not in the sources. The speed after one error is the dossier's measurement on an edited trailer.
- That an error turns on the red light. The frames show red light without errors too.
- 1.5 times the speed after two errors.
- The left side, the lamp on top and the stamp on the base. No still shows the sides from the front.
- The binder beside the case: no frame of it. It is ours.

## Visual references

- **Live view:** [fiction-os.genar.me/ktane-bomb](https://fiction-os.genar.me/ktane-bomb/)
- **Reference frames:** `refs/ktane-bomb/`
- **Comparisons:** `ktane-bomb/compare/`

## Sources

- Dossier: `memory/research/ktane-bomb.md`
- `steam_*`, `trailer_*`: [Steam, Keep Talking and Nobody Explodes](https://store.steampowered.com/app/341800/), stills and trailer. The robots.txt of the store does not forbid the page; the two image and video hosts have none (404).
- `web_*`: [keeptalkinggame.com](https://keeptalkinggame.com/), the official site. Its robots.txt allows everything.
- [Wikipedia](https://en.wikipedia.org/wiki/Keep_Talking_and_Nobody_Explodes), as read by the dossier: people, dates, engine.
- Nothing comes from YouTube, scifiinterfaces.com, film-grab.com or tcrf.net, and nothing from the manual of the game.
- Labels: A- = seen in a still or in the edited trailer; B = official material; C = third parties; I = inference
