# WARMER — tribute to the thermal vision of Predator (1987)

## Intent

A homage to three screens of *Predator* (John McTiernan, 1987): the shots seen through eyes that see heat, the mark that closes on a target, and the device on the wrist with four windows of red signs.

The dossier asks for a homage. Bands, colours, proportions and times are measured on frames of clips. The name, the forest, the people, the device, its signs and every text are the tribute's. *Warmer* is what children and grown-ups shout when somebody gets near the hidden thing.

## Goals / Non-goals / Anti-goals

**Goals**
- The thermal picture first, and best: real bodies in flat bands, and a forest that is only blue.
- The bars and the wrist as parts of one game, with an end that a first visit reaches.
- Keyboard, mouse and touch, from 360 px.

**Non-goals**
- Text or figures in the picture. The film has none.
- The strip of signs at the left edge while voices are recorded: no frame was available.
- The rays from the shoulder and the explosion: they are not a screen.

**Anti-goals**
- No name, creature, person, sign, device, sound or still of the film in the interface.
- Nobody is hunted. Everybody who hides is an adult, plays along, and gets supper.

## The evening

1. **Count.** Open the lid, press a window. Twenty-four red marks go out, four in a second.
2. **Look.** The forest is a ring of 360 degrees. A window has more marks the nearer its friend is: six when the friend is in the middle.
3. **Point.** Bars close on what is there. Osk stands behind a tree that is too narrow. Hanne has a wet blanket and forgot her eyes. Tibor sits beside a kettle. A cow and a stone are warm too, and do not play.
4. **Sedge** is covered in mud and has no colour at all. Her window is the only help. She accepts a wet cloth.
5. **Supper**, and another evening with other places.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Big button | `Enter` | click |
| Turn | arrows, `A` `D` | drag; press a place; the buttons ← → |
| Closer, back | `C` | button, wheel |
| Ask a window; again: a direction | `1`–`4` | the window |
| Eyes, wrist | `F1`, `F2`, `W` | tabs |
| Turn a face; wipe the mud | arrows; `Enter` | drag |

## How it's built

```
predator-thermal/
├── index.html   # Bar, picture, wrist, controls
├── style.css    # Controls, 360 px
├── people.js    # Bodies as formulas, their mesh, and a warmth for every point; no DOM
├── forest.js    # The blue ring, painted from numbers, and what hides whom; no DOM
├── eye.js       # Drawing of the bodies, bands, trail, grain, bars; no DOM
├── wrist.js     # Plan of the box and its signs; no DOM
├── round.js     # The game and every word; no DOM
├── app.js       # Keys, pointer, focus, time, sound
├── layers/      # The box and the ground, rendered by bake/
├── bake/        # plates.js renders them, pack.py writes them as WebP
├── test.js      # Rules, picture, then visits in headless Chrome
├── capture.js   # States of the comparisons; --play, a visit with real keys
└── compare/     # Film frame at the left, tribute at the right
```

- **Warmth, then colour.** Each body is a distance formula turned into a mesh when it is first needed. Every point has two warmths: one for a near face, one for people at some metres. The picture holds warmth, not colour; a small blur makes each edge run through all the bands, as in the film; the bands come last.
- **No WebGL.** 250 lines are few, so the processor draws them. The picture starts with 200 lines, grows while it is quick, and loses lines at once after a slow one.
- **When nothing moves, nothing is drawn.** Twelve seconds after the last action the friends hold their breath and the page stops drawing.
- **The wrist** is a map of heights with one fire as light. The plan is the film frame turned back by 29.5 degrees.
- **`prefers-reduced-motion`:** no turning flight, no trail, no grain, no breathing; the lid is open at once and the mark is shown closed.
- **Focus.** A fresh page has the focus on the big button. When a button goes away, the focus goes to the big one.

To render the wrist again: `node predator-thermal/bake/plates.js <dir> && python3 predator-thermal/bake/pack.py <dir>`.

```bash
node predator-thermal/test.js            # --rules: the part without Chrome
node predator-thermal/capture.js <dir>   # then: python3 predator-thermal/compare/build.py <dir>
node predator-thermal/capture.js --play <dir>
```

## Measured on the frames

| What | Value |
|---|---|
| Bands of a near face | nine, black to lilac; medians by clusters on `80EaBRgGylo` at 22 s |
| Bands of people further away | from black to magenta; `tsTkUZ8eNeU` at 10 s |
| Lines across the near face | 6.4 px of 1080, so 162 in the picture, 11 % darker |
| Bars | first 0.54 s alone, then 0.75 s to close, 0.21 s closed, 0.33 s as a line; closed mark 24 % of the width |
| Windows of the wrist | 125 × 243 px, 197 px from one to the next, turned 29.5 degrees; box 1027 × 535 |

## Provisional

- Colours: the copies of the film differ; the tables are a little lighter than the frames.
- Which part of a face is how warm: matched by eye to a few frames, on faces of our own.
- Length of the trail and strength of the grain.
- The rhythm of the red marks: 0.12 to 0.5 s in the clip, 0.25 s here.

## What still differs from the film

- Four bars and a square on its point, on purpose; the film has three bars and a triangle.
- Own box: arched windows, dots and arcs instead of capsules, an engraved lid. The lid opens along the box, not upright.
- The forest is drawn. Its leaves are cleaner and its blue is a little lighter than in the film.
- Clothes have fewer folds and objects than those of the film, and nobody carries a load.

## Visual references

- **Live view:** [fiction-os.genar.me/predator-thermal](https://fiction-os.genar.me/predator-thermal/)
- **Reference frames:** `refs/predator-thermal/`, named by clip, start second and number
- **Comparisons:** `predator-thermal/compare/`

## Sources

- Dossier: `memory/research/predator-thermal.md`
- Clips on YouTube: [80EaBRgGylo](https://www.youtube.com/watch?v=80EaBRgGylo&t=22) (22 s), [mGLXbK2XWMY](https://www.youtube.com/watch?v=mGLXbK2XWMY&t=46) (46 s) and [xEvb7B4O698](https://www.youtube.com/watch?v=xEvb7B4O698&t=56) (56 s) by Movieclips; [tsTkUZ8eNeU](https://www.youtube.com/watch?v=tsTkUZ8eNeU&t=10) (10, 52 and 100 s) by MPSquareTV
- [Joel Hynek, befores & afters, 2022](https://beforesandafters.com/2022/08/04/predator-vfx-supe-joel-hynek-recalls-the-days-of-optical-compositing-thermal-cameras-and-that-red-suit/): mirror, 250 lines, trail, blue negative
- [Wikipedia, Predator (film)](https://en.wikipedia.org/wiki/Predator_(film)): credits; the scanner, after *Cinefantastique*, December 1987
- Labels: A- = seen in a frame; B = words of the makers; C = third parties; I = inference
