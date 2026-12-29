# BUTTONHOLE — tribute to the PET of Starship Titanic (1998)

## Intent

Starship Titanic puts a whole conversation in a strip of 600 by 110 pixels. The tribute rebuilds that strip and gives it somebody to talk to: a steward who will not open a door. The reference dossier is `memory/research/starship-titanic-pet.md`. The reference frames are in `refs/starship-titanic-pet/`.

It is a homage. Places, proportions and colours of the panel are measured on the frames. The name, the ship, the robots, the room, the drawings and every line are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**

| Screen | Dossier | Frame |
|---|---|---|
| Natter: the talk, in stone | S1 | `steam_ss1_stone_talk`, `steam_ss3_stone_talk` |
| The same in silver and red wood | S1 | `gog_g3_silver_talk`, `gog_g4_wood_talk` |
| Pockets: seven drawers | S2 | `gog_g1_stone_bag`, `gog_g7_wood_bag` |
| Meddler: six drawers and a lever | S3 | `gog_g11_stone_wand` |
| Meddler: tubes, Transmit and Fetch | S3 | `gog_g9_silver_wand` |

**Non-goals**
- The fourth and fifth modes. No permitted frame shows them. Their drawings are on the panel, as in the frames, and say that they do nothing.

**Anti-goals**
- No name, robot, emblem, scene, texture or line of the game in the interface.
- No talker that pretends to understand. When a word is unknown, the robot names it.

## The evening

Pomfret wants three things, in any order. Hint gives the next step.

1. **A collar.** Call Barnaby, tell him that you lost a tie, and name a colour. He posts it: Meddler, second page, baggage tube, Fetch. Then Pockets, Wear.
2. **A signed chit.** Tansy signs sitting down and with light: Meddler, chair, lever. Then ask her, and give the chit to Pomfret.
3. **A reason.** Hunger and birthdays do not count. He has guarded the door for twenty-two years and has never seen the room. Ask him along.

## Controls

| Action | Keyboard | Pointer |
|---|---|---|
| Say something | write, `Enter`; `↑` brings back the last sentence | the line |
| Read back | `Page Up`, `Page Down` | the two arrows, or the wheel |
| Natter, Pockets, Meddler | `F1`, `F2`, `F3` | the drawings on the right |
| Call a robot | `Tab` to its picture, `Enter`; or begin with its name: “Tansy, …” | its picture, or the robot in the room |
| Back to Pomfret | `Esc` | click him |
| Give a thing | choose it, then Give | the same, or drag it to somebody |

## How it's built

```
starship-titanic-pet/
├── index.html      # The bar, the room, the panel, the list of the evening
├── style.css       # One unit is one pixel of the 640 by 480 frames; colours of the three faces
├── talk.js         # Words, subjects, and the choice between them
├── lines.js        # What each robot says about each subject
├── game.js         # The evening: robots, things, levers, tubes, hints. No page needed
├── sound.js        # Murmurs, clunk and waltz, synthesised
├── app.js          # The page: lines, drawers, drag, keys, clock
├── pictures/       # Made by art/
├── art/            # scene.cpp and make.py draw the room, robots and things; face.py makes the three textures
├── test.js         # The talker and the evening in Node; the page once in Chrome, with its own clock
├── capture.js      # States for the comparisons, and one whole evening in Chrome
└── compare/        # Frame and tribute side by side
```

- **The talker:** a sentence becomes a set of words. Synonyms become one word, contractions are opened, and one slip (two letters swapped, one missing, one too many) is forgiven in a word of five letters or more, unless it is an everyday word. Each subject has sets of words that must all be there, or a turn of phrase. The set with the most telling words wins; a greeting or a "please" gives way to the question that comes with it. Then the robot's part of the evening may answer; if not, the next line of that subject does. A subject asked more often than it has lines makes the robot notice.
- **The invitation:** it opens the door, so loose words are not enough. Only turns of phrase such as "with me", "join me", "together" or "keep me company" count, clause by clause, and a "not" before them turns them round. The rule prefers to miss an invitation than to hear one that was not there. `test.js` holds more than 400 sentences with the subject expected for each.
- **The pictures:** a small ray tracer in one C++ file, with spheres, boxes and cones, in the taste of 1998. The room is drawn once with Pomfret and once with the door open. Who comes in, the chair, and the mouths are parts laid over it.
- **A slow machine:** no canvas and no WebGL. The page changes a picture or a style only when something happens. When nobody speaks, no timer runs.
- **`prefers-reduced-motion`:** mouths, notes, needles and the opening do not move.
- **Focus:** it starts on the line. A drawer that is drawn again keeps it; when a thing leaves the pockets it passes to the line.

```bash
node starship-titanic-pet/test.js
node starship-titanic-pet/capture.js <out-dir> [state ... | visit]
python3 starship-titanic-pet/compare/compare.py <out-dir>
python3 starship-titanic-pet/art/make.py          # g++ with OpenMP, Pillow; several minutes
```

## Provisional

- Every time and every movement. No permitted video shows the panel.
- What the dials measure, why the face changes, and what the two small portraits do.
- The colour of the visitor's sentences on stone and silver.
- All sound. The game has recorded voices.

## What still differs from the frames

- The room and its people are others, on purpose, and brighter than most scenes of the game.
- The frames are 640 by 480 with the grain of their time; the tribute is sharp at any size.
- The text is Arial or its equivalent, with smooth edges. The label of the mode needs Gill Sans to look like the frame; without it, the visitor's sans serif is used.
- The five drawings have other shapes.
- The line of help under the pockets and the button Give are not in the frames.
- The frames have black margins at the sides in some versions; the tribute fills the width.

## Visual references

- **Live view:** [fiction-os.genar.me/starship-titanic-pet](https://fiction-os.genar.me/starship-titanic-pet/)
- **Reference frames:** `refs/starship-titanic-pet/`
- **Comparisons:** `starship-titanic-pet/compare/`

## Sources

- Dossier: `memory/research/starship-titanic-pet.md`
- [Steam](https://store.steampowered.com/app/467290/) and [GOG](https://www.gog.com/en/game/starship_titanic): stills. Their robots.txt, read on 2026-12-29, allows the pages; the two picture hosts have none.
- [Wikipedia, Starship Titanic](https://en.wikipedia.org/wiki/Starship_Titanic): modes, parser, designers.
