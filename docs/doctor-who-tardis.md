# VOLVELLE — homage to the scanner monitor of Doctor Who (console of 2005–2010)

## Intent

Rebuild the monitor that stands on the console, and give its drawings a meaning. On the prop there is nothing to read: circles, a hexagon, a leaning disc, a honeycomb. Here they are a language that the visitor learns by using it, to go somewhere and bring something back. The dossier is `memory/research/doctor-who-tardis.md`; the photographs are in `refs/doctor-who-tardis/`.

The dossier asks for a homage. Places, sizes and colours are measured on photographs of the props. The name, the signs, the people, the places, the texts and the paintings are the tribute's. A volvelle is a paper wheel in old books, with circles that turn on each other.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the monitor of 2005, measured on the sharp photograph and laid over it.
- S2: the wide monitor of the later console, as the window: the way, and the place.
- A language with few rules, where every drawing leads somewhere.
- An evening that a first visit can finish, by keyboard, mouse or touch.

**Non-goals**
- The tube monitor of the older consoles: switched off in every permitted photograph.
- The scanner of 1963, and what the scanner shows of the outside in an episode: no permitted source.

**Anti-goals**
- No name, ship, person, script, sound or music of the series. No police box, no console, no column. The test looks for the names.
- Not the yellow notes that are stuck to the frame of the prop.

## The language

| Drawing | Meaning |
|---|---|
| Hexagon with a door, three long waves, branch with buds, arches | house, water, tree, hill |
| Two circles that touch | beside |
| One circle in another | inside |
| Bead on the disc | the sun: at the top noon, at the right sunset, under the line night |
| Rings around the oval | fifty years back each, up to three |

Eighteen places, eight hours, four ages. The text under the picture says a drawing in words only as far as the visitor has learnt it: a sign is learnt by going where it leads.

The other marks mean something too. A plain small circle in the hexagon is a place that somebody else set; a barred one is the visitor's. The weak lines at the left are what the drawing before had. The honeycomb lights one cell for each new place. The short lines under the disc count the journeys.

## The evening

1. **The machine is on** and holds a drawing. It leads to a house under water. On its door is a slate.
2. **The slate**: the same two signs, joined, with another hour. Maud Pell, 81, sits on a bench by the water. She was born in that house, and would like a cutting of its pear tree.
3. **A drawing with a part missing**: one ring, no bead. "I was only ever home when the lamps were lit." A woman of thirty-one cuts the buds, and asks for a drawing in return. The visitor has to choose the right one of three.
4. **Only words** for the way back.

A wrong drawing is not a mistake: it leads to its own place, and the text says what is different. Afterwards the machine is free, with eighteen places to see.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Change a sign | `1`, `2` | the two small circles at the bottom left |
| Joined or inside | `3` | the small circle at the top right, or drag one circle into the other or out of it |
| Which one is inside | `4` | press the large circle |
| Hour | `5` | press or drag along the disc |
| Rings | `6` | the oval |
| Go; arrive now | `G`, `Enter` on the action | the flower, or the button |
| Hint | `H` or `?` | button |
| Drawing, window | `F1`, `F2` | tabs |

`Shift` with a number turns back. Every circle is also a button: `Tab` to it, then `Enter` or the arrows.

## How it's built

```
doctor-who-tardis/
├── index.html    # Two monitors, the buttons over the circles, the desk with the words
├── style.css     # Places of the circles in units of the screen; the telephone version
├── words.js      # The language, the evening, texts, hints; no DOM
├── signs.js      # The drawing on the blue screen and on the slates
├── places.js     # The eighteen places, small and plain, from their two things
├── window.js     # Nebula, painter, wide screen, metal of both frames
├── app.js        # Clock, drawing, pointer, keys, sound
├── test.js       # The language, then whole visits in headless Chrome
├── capture.js    # States in headless Chrome, and the evening played by keys in real time
└── compare/      # Photographs beside captures, and build.py, which corrects their perspective
```

- **Measured, not guessed.** The monitor of the sharp photograph is seen a little from the side. The four corners of its glass give the correction, and three circles that have to be round give the shape of the screen: 5:4. Circles, hexagon, oval and honeycomb agree with the photograph within a few pixels of 1000. The inside of the signs is redrawn.
- **The places are painted.** `places.js` draws a place at 640 × 360. `window.js` paints it over the nebula with four sizes of strokes, each along the edges of the picture, the thin ones only where there is something to see. It is about 15,000 strokes.
- **Work in short pieces.** Nebula, plan and strokes are generators that stop after some milliseconds, so a key is answered while they run. No WebGL.
- **Weak machines.** The picture starts at one pixel per pixel. It gets finer only while it is quick, and one picture above 400 ms makes it coarser at once. At rest the disc and the oval turn ten times a second for 40 seconds after the last touch; then nothing is drawn.
- **`prefers-reduced-motion`:** no turning, no way: the place is there at once.
- **Narrow screens:** the frame is cut to its edge, and each circle can be pressed on at least 44 px.
- **Sound:** off by default. Soft tones, own synthesis; the first sign gives the note.

## Test

`node doctor-who-tardis/test.js` (needs Chrome; `--rules` for the part without it). It checks the language, that a sign is read only after it is learnt, the way through the evening with wrong hours, years and answers, that the hints lead there from every drawing, that the names of the series stay out, that the first `Tab` and `Enter` of a fresh visit act inside the tribute, joining, nesting and turning by mouse, that the focus is never lost, and the whole evening by touch at 360 px with reduced motion.

Captures: `node doctor-who-tardis/capture.js <out-dir> [state …]`. With `--play <out-dir>` it plays the evening with real keys in real time. Then `python3 doctor-who-tardis/compare/build.py <out-dir>` (numpy, Pillow).

## What the photographs add to the dossier

- **The picture is not the same in all of them.** The layout is. But the oval at the lower left is flat in 2013 and nearly round in 2014, and the plan in the hexagon and the signs in the small circles change between 2012, 2013 and 2014. The monitor on display was playing something that moves (I).
- In 2012 there are two short arcs outside the large circle, at the lower right. They are not there in 2013. Here they turn when the machine sets off.
- The honeycomb has six light cells around a dark one, not seven equal ones.
- The white specks of the wide monitor all have the same small tail: the camera moved. They are points.

## Provisional

- Every state, movement and time.
- That the picture was seen in an episode.
- The blue: the photographs disagree, and the sharpest one is dark green.

## What still differs from the photographs

- The signs inside the circles, on purpose. The tribute's plan is simpler and easier to read.
- The disc has fewer and larger marks than the prop.
- The clouds of light behind the circles are weaker than in the photograph of 2012 and stronger than in the one of 2014.
- The nebula has another outline inside the same oval, and more cyan: 24% of the screen against 18%.
- The metal is cleaner and has no scratches. The frame is seen from the front, without its depth, and the plugs are simplified.

## Sources

- Dossier: `memory/research/doctor-who-tardis.md`
- Photographs: Wikimedia Commons, by Mark Healey (CC BY-SA 2.0), Steve Collis, Nelo Hotsuma, MangakaMaiden, Gary Bembridge, Paul Hudson, Rob Clarke (CC BY 2.0) and Evan Moss (CC BY-SA 2.0). Links in the [sheet](doctor-who-tardis.html) and in `refs/doctor-who-tardis/CREDITS.md`. The robots.txt of both hosts allows the pages and the files.
- Years: [Wikipedia](https://en.wikipedia.org/wiki/TARDIS)
- Labels: A- = seen in a photograph of the prop; C = third parties; I = inference
