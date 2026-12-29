# HEARSAY — homage to the guidance map of Spy (2015)

## Intent

Rebuild the cyan map with its red and green ways, and give the visitor the job that belongs to it: guiding somebody by voice alone. The reference dossier is `memory/research/spy-cia-basement.md`. The frames are in `refs/spy-cia-basement/`.

It is a homage. Places, proportions, cameras and colours come from the pictures. The name, the town, the streets, the people, the errands, every text and every sound are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**

| View | Dossier | Frame |
|---|---|---|
| Map, from above | S1, state 1 | `M_009` |
| Map, turned with him | S1, state 2 | `M_010` |
| Find: far view, then the target | S2 | `M_005`, `M_007` |
| Review: the way he went and the quickest one | S2 | `M_008` |

**Non-goals**
- The flight instructions over a cockpit (S3).
- Real places. The dossier says that the original map shows a real city; ours is invented.

**Anti-goals**
- No name, sign, street or sentence of the film in the interface. `test.js` looks for them.
- Nobody is followed or hurt. Wilf is 58, knows the desk, and sends his own position.
- No way to lose, only to be late.

## The errands

| Errand | Why he does not listen | What helps |
|---|---|---|
| The tuba | he mishears the calls 2, 4, 7, 9 … | read what he heard, say it again |
| The parrot | at each corner it repeats the last call | a new call before every corner |
| The clock | it strikes for 4 of every 14 seconds | talk in between, or let him wait |

He walks 24 units a second and goes straight on when nobody speaks. The red street holds him for seven seconds, which cost 35 on the clock. After each corner both ways are solved again from where he is.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next step | `Enter` | the one button |
| Left, straight on, right, turn round | arrow keys | button, or press the street on the map |
| Wait, walk on | `W` | button, or press Wilf |
| Turn the map with him | `V` | button |
| He asks at every corner | `P` | button |
| Screens | `F1` to `F3` | tabs in the bar |

With reduced motion he asks at every corner from the start, the camera cuts instead of flying, and nothing pulses.

## How it's built

```
spy-cia-basement/
├── index.html    # The map, what Wilf says, the calls, the time
├── style.css     # The desk; another order on a narrow window
├── fonts.css     # One open face, embedded (made by fonts.py, licence in OFL.txt)
├── city.js       # Corners, streets, blocks with their roofs, the far town
├── texts.js      # Errands and everything that is said
├── walk.js       # Where he is, what he heard, both ways; no picture
├── map.js        # One camera, the paint of the town, lines, arrows, signs
├── screens.js    # Map, find, review
├── app.js        # Time, keys, pointer, sound, desk
├── test.js       # The walk by its rules, then one visit in headless Chrome
├── capture.js    # States, comparisons, and a whole visit with real keys
└── compare/      # Frame and tribute side by side
```

- **One unit is one pixel of the front picture**, on the ground. Streets and roofs near the first errand stand where that picture has them, with another plan and other roofs. The rest of the town comes from one seed.
- **The tilted picture shows the same place.** Seven points of the two ways were matched, and one camera was fitted to them: 45.5° of turn, 15.6° off the vertical, 545 units high. The mean error is about 9 pixels, because corners are round in one picture and arrows in the other. The turned map uses that camera and always lets him walk to the upper left.
- **Canvas 2D, no WebGL.** The town is kept as one picture until the camera moves. During a flight it has fewer points if the machine is slow. A key gets a quick picture first when a good one takes long. When nothing moves, nothing is drawn.
- **Roofs** are of four kinds: flat, meshed (triangles over loose points), split in parcels, and with a yard.

Colours and labels: see the [sheet](spy-cia-basement.html).

## Test

`node spy-cia-basement/test.js` (needs Chrome; `--rules` for the part without it). A visitor who follows the green line, a misheard call, the red street, a street that is not there, turning round, the parrot, the clock and waiting. Then one visit in Chrome with the clock moved by hand: the first `Tab` and `Enter`, calls by key and by press, both lines on the picture, the focus after each change of buttons, rest without drawing, 360 px and reduced motion.

Captures: `node spy-cia-basement/capture.js <out-dir> [state …] [--narrow]`, `--compare`, or `--play` for a whole visit in real time.

## What still differs from the frames

- The town is another one, on purpose. Roofs near the first errand keep the rhythm of the picture, not its shapes.
- The original mesh looks scanned: denser, with torn edges and long folds. Ours is cleaner, and its light and dark parcels are less strong in the tilted view.
- The right part of the front picture is nearly empty. Ours has houses there, because later errands need them.
- The diamond, the walker, the white arrow and the name of the busy street are not in the front picture.
- The grey far view of the original is filmed-looking, with dense white noise on the streets. Ours is a plain drawing with one straight quarter.
- In the grey tilted picture the red square stands up; ours lies on the roofs.
- The letters are Quantico, a little wider than the original.
