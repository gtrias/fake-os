# GROTTO — tribute to the healing table and the sand table of Black Panther (2018)

## Intent

GROTTO (a small cave, here a shelter under a rock) rebuilds two screens of the laboratory in the film: the panel of light on the wall of the healing bay, with the hologram of a broken back, and the table of black sand that takes the shape of places and people. It is a homage: layout, proportions and colours come from stills; the name, the valley, the people, the signs and the errand are its own.

## Goals

- The wall first: tiles, panel, bed and bones on their place in the frame, with the lens of the frame.
- The two gestures of the film: a hand that rises, and two hands that pull apart.
- Sand that is really there: grains that rise as houses, a boat and people, and piles that the hand moves.
- One errand with an end: a patient is healed, tells who is missing, and eleven people are found.

## Non-goals

- No names, lines, faces, emblem or music of the film, and no weapons.
- The film's alphabet is not copied. The 36 signs of GROTTO are lines between the seven points of a wall tile; no script that people use was a model.
- The murals of the laboratory are not copied. The slanted wall has height lines of a hill.
- No hologram car, seat of sand, beads, wrist rings or cockpit.

## How it's built

| File | What it holds |
|---|---|
| `core.js` | everything that happens, without a page: bones, waves, talk, piles of sand, people, boat, crew |
| `gl.js` | WebGL 2 helpers, the lens of a film frame, closed shells from distance fields (surface nets) |
| `glyphs.js` | the 36 signs, and texts that turn into our letters |
| `wall.js` | the bent wall, the traced panel, the bones |
| `bed.js` | the head of the bed from above, with its band of tiles |
| `hall.js` | the glass walls with floating signs and the names |
| `sand.js` | the shapes, the grains, the table and the room around it |
| `app.js` | guide, steps, keys, pointer, sound |
| `bay.webp`, `bed-*.webp` | the patient and the bed, rendered by `capture-bodies.js` from the tribute's own model |
| `fonts.css` | Tomorrow, a subset, embedded |

- **The wall is solved, not guessed.** 191 joints of the tiles were found in the last picture of the lifting loop. A lens, a place and a bent wall were fitted to them, with a middle error of 1.4 px of 1920. A flat wall does not fit: the error is more than ten times larger. The panel was traced on the flattened wall and put back.
- **The table is solved too**, from its twelve corners: a hexagon longer than it is wide, seen through a long lens.
- **The patient is a picture with a mask.** The distance field takes about two minutes for each picture, so it is rendered once. The alpha channel says where the patient is, and the signs of the bed go behind her.
- **The sand.** Each grain knows its place in the old shape and in the new one, and grains are sorted by place, so they travel little. The ground is a table of 128 × 88 piles that a hand can push; half of what it takes stays as a bank and half runs out over the table, and nothing is lost. Dark triangles under the grains keep the light out.
- **Light load.** 240,000 grains, 110,000 on phones, 60,000 with "Light sand"; a slow machine gets fewer by itself.
- **`prefers-reduced-motion`:** no flight of grains, no sliding cameras, no turning or pulsing tiles, waves and breath stand still, screens change at once.
- **Narrow screens:** each step shows the part of the frame that matters, the table is seen from its short side, and the guide goes below.
- Needs WebGL 2. Without it the page says so.

**Controls:**

| Action | Key | Pointer |
|---|---|---|
| Next step | `Enter` | the orange button |
| Raise the hand, pull apart | `↑`, `→` | drag over her chest, or button |
| Choose a bone, take it | `←` `→`, `Enter`, or `1` … `9` | touch it |
| Length and height of the wave | arrows, held | drag over the wall, the two sliders, or their − and + buttons |
| Ask her | `1` `2` `3` | hexagons at the right of her head, or buttons |
| Beat the sand | `B` | touch the sand, or button |
| Go to a place | `1` `2` `3` | touch its light, or button |
| Move the hand; down and up | arrows; `Space` | drag over the sand |
| Take the hand to the next place; sweep there | `N`; `S` | buttons |
| Back to the valley | `Esc` | button |
| Read the signs | `R` | button in the bar |
| Wall, bed, sand, glass | `F1` … `F4` | tabs |

The whole story also works with `Tab` and `Enter` alone. When an action goes away, the focus goes to the next one, or to the picture when there is none. `Tab` goes round in the tribute, and `Shift`+`Tab` from the picture leads out to the bar.

```bash
node black-panther-wakanda/test.js                         # needs Chrome
node black-panther-wakanda/capture.js <out-dir> [state ...]
node black-panther-wakanda/capture-bodies.js [name ...]    # renders the pictures of the patient again
```

## What the frames add to the dossier

- The panel does not show the back of an eye, as the source article says. From near, the picture is three bones of the back, the broken one orange between two cyan ones (A-).
- The box at the top left has more than a breathing wave: three rows, with a thick wave over a thin one in the middle and a heartbeat below (A-).
- The panel lies flat on the wall at the start of the lifting loop, with the tiles visible through it, and becomes a dark, deep glass at the end (A-).
- The wall is bent, and its tiles are about a tenth taller than regular hexagons (from the fit, I).
- The dossier measured the amber of the sand on a picture that the author of the article had edited. On the unedited still it is `#f2d8a5` at the core and `#b98c55` around it (A-).

## Provisional

- All times except the two gestures (1.11 s and 2.04 s), and these come from loops whose speed was set by the author of the article.
- The treatment with two waves, the questions, the search, the crew and the boat: not in the film.
- How the sand rises and falls: described by Perception (B), but no permitted picture shows it in motion.
- The top of the wave box: outside the frame.
- The order in which the tiles of the bed turn.
- The orange, which is stronger than in the stills because the grading of the film washes it out.
- The sound: own synthesis; the sound of the film was not studied.

## Visual references

- **Live view:** [fiction-os.genar.me/black-panther-wakanda](https://fiction-os.genar.me/black-panther-wakanda/)
- **Reference frames:** `refs/black-panther-wakanda/`
- **Comparisons:** `black-panther-wakanda/compare/`

## Sources

- Dossier: `memory/research/black-panther-wakanda.md`
- Frames of the bay, the bed and the passage: scifiinterfaces.com, ["Wakandan Med Table"](https://scifiinterfaces.com/2021/01/18/wakandan-med-table/), files `https://scifiinterfaces.com/wp-content/uploads/2021/01/` + `Black-Panther-Med-Table-00001.png`, `-00002-1.png`, `-00013.png`, `-00014.png`, `Black-Panther-Med-gesture-lift.gif`, `Black-Panther-Med-gesture-scale-not-scale.gif`. Of the two loops, `refs/` keeps the first and the last picture (`gesture-*_NN.png`)
- Frames of the tables: scifiinterfaces.com, ["Vibranium sand tables"](https://scifiinterfaces.com/2020/09/21/vibranium-sand-tables/), files `https://scifiinterfaces.com/wp-content/uploads/2020/09/` + `Black-Panther-00007.png`, `-00017.png`, `-00023.png`, `Black-Panther-3D-print.png`
- Frames `story_1` to `story_3`: ["Realtime story visualization"](https://scifiinterfaces.com/2020/07/29/realtime-story-visualization/), pictures embedded in that article and served by googleusercontent.com
- The robots.txt of scifiinterfaces.com closes only `/wp-admin/`. It was read first, requests were 6 seconds apart, one at a time, with a user agent that names this project (`fiction-os/1.0`, then `fiction-os-tribute/1.0`) and its address. Nothing was downloaded from YouTube, and nothing was requested from film-grab.com.
- On the design: [questions and answers with Perception](https://scifiinterfaces.com/2021/04/13/sci-fi-interfaces-qa-with-perception-studio/), [case study by Perception, copy of 2019](https://web.archive.org/web/20191005071905/http://experienceperception.com/black-panther-fui.html), both as read by the dossier
- On the alphabet of the film: [PRINT](https://www.printmag.com/comics-animation-design/the-typography-of-black-panther/), as read by the dossier
- Lettering: [Tomorrow](https://github.com/MonicaRizzolli/Tomorrow), SIL Open Font License 1.1
- Labels: A- = seen in a frame without film time; B = production material; C = third parties; I = inference
