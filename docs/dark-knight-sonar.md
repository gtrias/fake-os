# UNDERTONE — tribute to the wall of sonar screens of The Dark Knight (2008)

## Intent

UNDERTONE (a low voice under the others) rebuilds the curved wall of screens that shows a city by sound. It is a homage: the layout, the proportions and the colours come from stills; the name, the town, the people, the voices and the errand are its own.

## Goals

- The wall first: 384 panes on the arc of the film's set, each with its own scene.
- Sound that draws: waves are spheres, and only what they touch can be seen.
- One errand with an end: three or four echoes, one voice, four screens, a way through the walls.
- The question of the film, put to the visitor: the machine hears everybody, and burning it is the good end.

## Non-goals

- No names, symbols, lines, faces or music of the film, and no police or weapons in the scenes.
- No text on the wall: no still shows any. The guide is a pane under it.
- No vehicles and no lenses from outside: there is no permitted still of their screens.

## How it's built

| File | What it holds |
|---|---|
| `core.js` | the search without a page: rings, voices, her way, the water, the keys |
| `town.js` | Port Sarrel as boxes and tubes, its people, and the ear of each screen |
| `bodies.js` | people: limbs joined by a distance field, turned into triangles by surface nets |
| `scene.js` | what an ear hears at a moment |
| `echo.js` | the shells and waves, and the pass that breaks the picture |
| `room.js` | the room, the panes, the floor, the sparks |
| `app.js` | camera, guide, keys, pointer, sound |
| `fonts.css` | Sofia Sans Condensed, a subset, embedded |

- **The camera is solved, not guessed.** A lens, an arc and a pitch were fitted on frame 005: 48 columns on 131.6 degrees, with rows 0.572 columns high. The first and last columns fall within 3 px of the frame, and the test checks it. Everything else in the room stands where its foot meets the floor in the frame.
- **The wall is the town.** Screen (row, column) hears place (street, number), so a walker who leaves one screen comes into the next.
- **Light load.** Three stills in each frame, two of the 16 sharper panes near the eye, and one full picture when a screen is open. A slow machine gets a coarser picture and fewer stills by itself.
- **`prefers-reduced-motion`:** no shake, no sliding cameras, no veil, rings appear at once, the way through the walls goes in steps, and the sparks stay still.
- **Narrow screens:** the eye starts near the wall, a drag goes along it, and the guide goes below.
- Needs WebGL 2. Without it the page says so.

**Controls:**

| Action | Key | Pointer |
|---|---|---|
| Choose a screen, or go to the next | arrows | tap; drag or wheel to move along the wall |
| Send an echo | `Enter` | button |
| Look inside | `Space` | button, or a second tap |
| Closer, whole wall | `Z` | button, wheel |
| Say whose voice it is | `1` … `5` | the line, or the person |
| Back to the wall | `Esc` | button |
| Through the walls | arrows, held | hold the picture, or buttons |
| Turn the keys, leave it on | `1` `2`, `L` | buttons |
| Hold the tide | | button |

```bash
node dark-knight-sonar/test.js                      # needs Chrome
node dark-knight-sonar/capture.js <out-dir> [state ...]
```

## Provisional

- All times and movement: there was no permitted video.
- The search, the rings, the water and the keys: not in the film.
- The order of the end, and the dark wall after it.
- The number of columns: from the spacing on one still.

## Visual references

- **Live view:** [fiction-os.genar.me/dark-knight-sonar](https://fiction-os.genar.me/dark-knight-sonar/)
- **Reference frames:** `refs/dark-knight-sonar/`
- **Comparisons:** `dark-knight-sonar/compare/`

## Sources

- Dossier: `memory/research/dark-knight-sonar.md`
- Frames `buf_003` to `buf_023`: [BUF, "Batman the Dark Knight"](https://buf.com/films/batman-the-dark-knight/), files `https://buf.com/wordpress/wp-content/uploads/2013/11/DARKKNIGHT_<number>.jpg`. Its robots.txt closes only `/wordpress/wp-admin/`.
- Not used: Film Grab, which the dossier also lists. On 2026-12-29 it answered with a bot check.
- How the sonar was made: [AWN](https://www.awn.com/vfxworld/dark-knight-grounding-batman-part-2), [CGW](https://www.cgw.com/Publications/CGW/2008/Volume-31-Issue-8-Aug-2008-/Extreme-Effects-Inspiration.aspx)
- Labels: A- = seen in a frame without film time; B = production material; C = third parties; I = inference
