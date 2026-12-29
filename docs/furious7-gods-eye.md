# SKYGLASS — tribute to the search machine of Furious 7 (2015)

## Intent

SKYGLASS rebuilds the screens of the program that finds a face in the film: the collage of cameras with the red circle, the head of points, the red line over a town, the square from above and the globe, as Cantina Creative drew them. It is a homage: layout, proportions and colours come from the stills of the studio; the name, the town, the people, the case and the texts are its own.

## Goals

- The collage first: red circle, camera panels, white bar, cyan cells, orange name, mosaic, each at its place in the frame.
- The screens have a use. Every part that the visitor sees can change what is found.
- Something to finish, that can be understood in a first visit: one photograph, one person, two decisions.
- Every face and every camera picture computed in the page. No photograph, no film, no real person or place.

## Non-goals

- No name, person, town, logo, record or sentence of the film, and no eye as a sign.
- No face recognition. The page knows six invented adults and a formula. It never asks for the visitor's camera, stores nothing and sends nothing.
- No target and no chase. Nobody under 18 is searched, followed or described.
- The town at night with its list of names, the number plates and the telephone of the frames are not built.

## The case

Odile Marrack, 83, asks for Nessa Quill, whom she lost at a ferry sixty years ago. In the photograph Nessa is 22, and the lamp stands at her left.

| The visitor | The machine says | What is wrong |
|---|---|---|
| searches with the photograph | 99 %, a woman of 24 | the photograph is sixty years old, and so is the face it looks for |
| adds sixty years | 94 %, a woman of 79 | same age, same lamp, another face |
| moves the light | 93 %, a woman of 80 | the same again |
| opens a camera by hand | 72 %, a woman with another name | nothing: the four marks are the same |

The formula is 45 parts age, 45 parts lamp and 10 parts face, times how clear the camera is. It stands in the code column of the screen. For no setting of years and light does the right woman come first; `test.js` tries all of them. The white bar is this number. The cells are another one: how much of the face the camera really saw. With the wrong light she is half in the dark, and the machine fills the dark half with blocks of its own.

The four squares around the face, which the film shows and does not explain, are the marks to compare: hairline, ear, eyebrow and chin. Two run in the family and two were earned, so the granddaughter at the tram stop has only the first two.

Then the machine follows Nessa without being asked. Each street tells more about her, and the visitor can stop it. The last street tells that she once asked not to be found. The visitor decides if she is told who is asking, and if the machine is switched off: four endings, and a fifth one for a visitor who switches it off before.

## How it's built

| File | What it holds |
|---|---|
| `story.js` | the case, without a page: people, formula, marks, steps, words |
| `raster.js` | a small software renderer: triangles, depth, one soft shadow |
| `head.js` | one head made of numbers; persons, age and light are changes of it |
| `world.js` | street, crossing, car deck, square, town and globe |
| `studio.js` | turns them into pictures with the colours of the frames, in a worker |
| `type.js` | the lettering, drawn as strokes |
| `screens.js` | the screens, in the units of the 1440 × 600 frames, and the narrow ones |
| `app.js` | clock, keys, pointer, sound, and what is drawn when |
| `medium.woff`, `bold.woff` | Rajdhani, a subset, for the text under the screen |

- **One unit is one pixel of the frame.** The three states of the collage are three lists of places read on `f7_f9`, `f7_f7` and `f7_f4`; the panels move from one to the next.
- **The colours are measured by brightness.** For each brightness step of a frame the middle colour of all its points was read. A computed street gets that ramp, and the same darkest, middle and brightest values as the street of the frame.
- **The monitor was filmed at an angle.** One homography fitted to the corners of its five panels (rms 0.64 px) makes all of them rectangles.
- **The town lies on the red line.** Its corner and its two directions were read on the frame; the streets, blocks and houses are made up along them.
- **Age and light are real changes of the picture,** not a second drawing: the skin folds, the cheeks sink, the hair turns grey, and a lamp throws a shadow.
- **Light load.** 2D canvas, no WebGL. The heavy pictures are made in a worker, faces first, so keys never wait for them. The screen starts at half its size and grows while pictures are quick; one above 0.4 s halves it at once. When nothing moves, nothing is drawn; a picture that stays is drawn once more, finer.
- **`prefers-reduced-motion`:** no turning rings, no flicker, no columns between screens; every step happens at once.
- **Narrow screens:** a drawing of its own, 480 × 640, with the face, one camera and the numbers.

**Controls:**

| Action | Key | Pointer |
|---|---|---|
| Next step | `Enter` | the bright button |
| Compare a mark | `M`, or the button | a square around the face |
| Open a camera | `1` … `6` | its button, or a small picture at the edge |
| Not her | `N` | the button |
| Years, light, turn | arrows on the slider | the slider; drag the head |
| Match, Head, Trace, Feed | `F1` … `F4` | tabs of the bar |

The whole case works with `Enter` and the arrows. When a control goes away, the focus goes to the next action.

```bash
node furious7-gods-eye/test.js                               # needs Chrome
node furious7-gods-eye/capture.js <out-dir> [state ...] [visit]   # visit: a whole case in real time
python3 furious7-gods-eye/compare/compare.py <out-dir>
```

## What the frames add to the dossier

- The red circle does not stand out of the face panel. The panel cuts it, in `f7_f4` above and below (A-).
- The points are not 5 × 5. They stand in rows of 2, 4, 6, 6, 4 and 2 in `f7_f4`, and of 2, 4, 4, 4, 4 and 2 in `f7_f7` (A-).
- There are twelve cells for 65 % and ten for 55 %. One cell is worth about 5.5, and the row grows with its number (A-).
- `f7_f7` has three rings, not two: a thin whole one, a middle one and a thick one, both broken (A-).
- The two short lines beside the face are turned by about 5° in `f7_f7` and level in `f7_f4` (A-).
- A fine screen of dots lies over all pictures: 4.57 points across, rows 3.94 apart (A-).

## What still differs from the frames

- The faces are computed heads: smoother, stiffer and with less hair than people, and larger in the circle than the face of the film.
- The streets have fewer things: no wires, no signs, no crowds, and simple cars.
- In the search and the lock, the film is darker, less sharp and has more layers.
- The collage has fewer lines of small data, and the edges at the left are calmer.
- The square from above is less detailed and a little softer. A van stands where the film has a car.
- The globe has thinner clouds of points. Its continents are invented.
- The texts under the cells, in the two empty camera frames and on the head are additions, because the visitor has to know what they mean.

## Provisional

- Every movement and every time. No moving picture was seen; the order search, lock, match comes from the percentages.
- What the two percentages measure in the film.
- That the head turns, and that the columns stand between two screens.
- The sound: own synthesis, off by default; the sound of the film was not studied.

## Visual references

- **Live view:** [fiction-os.genar.me/furious7-gods-eye](https://fiction-os.genar.me/furious7-gods-eye/)
- **Reference frames:** `refs/furious7-gods-eye/`
- **Comparisons:** `furious7-gods-eye/compare/`

## Sources

- Dossier: `memory/research/furious7-gods-eye.md`
- Text, credits and frames: [Cantina Creative, Furious 7](https://www.cantinacreative.com/film/furious-7). The files are at `https://images.squarespace-cdn.com/content/v1/612fec29295535076af32776/`; the exact addresses are in `furious7-gods-eye/compare/README.md`.
- The robots.txt of cantinacreative.com was read first: ClaudeBot and anthropic-ai have the same rules as everybody, and the pictures are not closed. The host of the pictures has no robots.txt (404). Requests were one at a time, 2 seconds apart, with a user agent that names this project and says that an AI agent asks.
- Text under the screen: [Rajdhani](https://github.com/google/fonts/tree/main/ofl/rajdhani), SIL Open Font License 1.1
- Labels: A- = shot of the film without its time; B = words of the studio; C = third parties; I = inference
