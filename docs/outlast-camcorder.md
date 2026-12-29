# HUSHWING — homage to the camcorder of Outlast (2013)

## Intent

Rebuild the viewfinder of the camcorder, and give it a night worth filming. Hushwing is an old country name for the barn owl. The game uses the green picture for fear; here the same picture is for patience. The dossier is `memory/research/outlast-camcorder.md`; the frames are in `refs/outlast-camcorder/`.

The dossier asks for a homage. Places, proportions and colours of the viewfinder are measured on the frames. The name, the meadow, the animals, the people and every text are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the viewfinder with night view, measured on the capture of the forest.
- S2: the same viewfinder without night view, because half of the night needs the dark.
- S3: the camera from outside, whose small screen grows into the picture.
- A first visit that ends, by keyboard, mouse or touch.

**Non-goals**
- The earlier viewfinder of Trailer 1, with another layout.
- Notes, menus and key hints: they belong to the game, not to the camera.

**Anti-goals**
- No name, person, place, text, picture or sound of the game. The test looks for the names.
- No horror. Nobody is hurt, and nobody is followed.

## The night

| Who | What it takes |
|---|---|
| Barn owl, in the loft of the mill | night view and zoom |
| Hedgehog, at the white bowl | night view, and nothing that moves: he rolls up when the camera turns |
| Roe deer, on the far bank | the moon and a long zoom; the lamp only lights the mist |
| Glow-worms, past the big tree | no lamp, and three seconds for the camera to get used to the dark |
| What knocks at the punt | wait in the dark for three knocks, then the night view |

A shot takes four quiet seconds. The two openings of the frame close meanwhile. A battery holds 40 s of night view, and there are three. When all are flat, the next night begins and the book keeps what it has.

## Controls

| Action | Key | Pointer |
|---|---|---|
| What the big button says | `Enter` | the button |
| Look around | arrows | drag, or press a place in the picture |
| Zoom | `+` `-` (or `T` `W`) | wheel, two fingers, the buttons T and W |
| Night view | `N` | the big button |
| Listen; again: turn to the sound | `H` | button |
| New battery | `B` | button |
| Camera down and up | `C`, `F1`, `F2` | button; press the small screen |

## How it's built

```
outlast-camcorder/
├── index.html    # The camera (SVG), the picture (canvas), the writing in it (SVG), desk and book
├── style.css
├── night.js      # The rules, the texts and the help; no DOM
├── finder.js     # The picture: two layers, tone curve, corners, grain; no WebGL
├── app.js        # Input, clock, writing, focus, sound
├── layers/       # The rendered meadow: moon, lamp, and six poses of each animal
├── bake/         # meadow.c renders the layers, pack.py writes them as WebP
├── test.js       # The rules, then visits in headless Chrome
├── capture.js    # States in headless Chrome; --play visits with real keys in real time
└── compare/      # Frames above, captures below, and build.py
```

- **Measured, not guessed.** The captures are frontal, so there is no perspective to correct. The writing is an SVG in px of a capture of 1728 × 1080. The outline of the camera is traced over the frame of the trailer, and the live picture is laid on its four corners with a matrix.
- **Two lights.** `meadow.c` is a small ray tracer: two million blades, leaves, planks and spines, no textures. It writes what the moon shows and what a lamp beside the lens shows. The page mixes the two for one direction and zoom. So the night view is a real change of light, not a filter.
- **The tone curve** from grey to green is the mean colour for each grey of two captures. The grain has their width: about three px along a line, less than two across.
- **Animals** are the same place rendered again with somebody in it, so shadows, grass and reflections are right.
- **Weak machines.** The picture has 256 000 points or fewer and is enlarged by the browser, which also gives the softness of the original. Slow pictures make it smaller, quick ones larger. While the camera is down, nothing is drawn.
- **`prefers-reduced-motion`:** no sway, no moving grain, no moths, and the camera is up at once.
- **Sound:** off by default; own synthesis. Every sound is also written at the edge of the picture.

To render the meadow again: `cc -O3 -march=native -ffast-math -fopenmp bake/meadow.c -lm -o meadow && ./meadow <dir> && python3 bake/pack.py <dir>`.

## Test

`node outlast-camcorder/test.js` (needs Chrome; `--rules` for the part without it). It checks what each animal needs, the battery, that following the page's words leads to the end from five beginnings and in two shapes of picture, that the names of the game stay out, that the first `Tab` and `Enter` of a fresh visit act inside the tribute (`document.activeElement`), the clock, the green of the night view, keyboard, mouse, focus, and a whole night by touch at 360 px with reduced motion.

Captures: `node outlast-camcorder/capture.js <out-dir> [state …]`, then `python3 outlast-camcorder/compare/build.py <out-dir>`.

## What the frames add to the dossier

- The second small sign has a short box, a cone and rays. The dossier calls it a loudspeaker; it can also be read as a lamp, and then both signs belong to the night view and disappear with it.
- Trailer 1 shows the whole movement at 116 s: the camera comes up from below, the flip screen turns to the front, and it fills the picture 0.6 s later.
- In the capture of the forest the battery is not full: about 6 % is missing at the left.

## Provisional

- How long a battery lasts, what happens when it is empty, and the speed and range of the zoom.
- Moonlight without night view: the only frame is a room with lamps.
- The soft picture while the camera turns, and the time it needs to get used to the dark.
- Sound: the dossier has none.

## What still differs from the frames

- The scene, on purpose: a quiet meadow, without rain, lightning or people.
- The shadows are a little lighter than in the captures, so that the place can be read.
- The captures have two sizes of indicators; the tribute uses the smaller one, and a larger one on telephones.
- DV, STILL and F1.8 instead of the words of the game, and own drawings for the eye and the lamp.
- The small screen of the camera shows the final viewfinder, not the earlier one of the trailer.

## Sources

- Dossier: `memory/research/outlast-camcorder.md`
- Captures, “Launch Trailer” and “Trailer 1”: [Steam, Outlast](https://store.steampowered.com/app/238320/)
- Night view and batteries, date, studio: [Wikipedia](https://en.wikipedia.org/wiki/Outlast_(video_game))
- Labels: A- = seen in a frame; B = the makers; C = third parties; I = inference
