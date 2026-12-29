# SIROCCO — tribute to the ornithopter instruments of Dune (2021)

## Intent

Rebuild the glass instruments in the cockpit of the ornithopters: four spheres lit from behind, each a small gyroscope, on a worn black panel. And give them work: a flight where the window shows nothing. The reference dossier is `memory/research/dune-ornithopter.md`. The reference frames are in `refs/dune-ornithopter/`.

It is a homage. Layout, proportions and colours are measured on stills of the film and on renders of Territory Studio. The name, the signs, the emblem, the place, the people and all texts are the tribute's. A sirocco is a wind that carries sand.

## Goals / Non-goals / Anti-goals

**Goals:**
- The four spheres first, and best: glass with something solid that turns inside, not flat screens.
- One goal for the visitor: to reach the well at Seven Stones by instruments, and to land there.
- Signs that are learnt by using them, with a notebook that fills by itself.

**Non-goals:**
- A flight simulator. The machine forgives, and no flight ends before the well.
- The sonic probe: no permitted picture shows it.
- The orange version of the panel, and the first model of the compass.

**Anti-goals:**
- No name, house, emblem or sign of the film in the interface.
- No movement presented as measured. No permitted source shows the instruments in motion.

## How it's built

```
dune-ornithopter/
├── index.html      # The bar, the canvases, the words, the controls
├── style.css       # Page around the panel; another order on a narrow screen
├── signs.js        # The twelve signs and the emblem
├── flight.js       # The machine, the wind, the steps of the way; no page
├── story.js        # Words, hints, the dials in words; no page
├── glass.js        # The lit things, in WebGL
├── plate.js        # Metal, rims, keys, cabin, sand, the end; and where everything stands
├── flat.js         # The same dials with plain lines, without WebGL
├── app.js          # Hands, light, views, clock, sound
├── test.js         # Flight without a page, then the page in headless Chrome
├── capture.js      # Comparisons, and a real visit that measures the answer to a key
└── compare/        # Frame and build, side by side
```

- **Places:** `PLATE.LAYOUT` holds them. The cabin is in the pixels of a film still (1280 wide). The radii inside each sphere were read on the render after unrolling it around its middle.
- **Glass:** for each pixel, the look enters a sphere, bends, and meets what is inside. The compass has two planes at different depths, the horizon a ball, the range finder a ball with bands, the cage three great circles. The cage is worked out three times, for red, green and blue.
- **One brightness, four lights:** every part is a brightness between dark and lit, and the state gives the colours. Only the needle, the wire, the wings and the near band are always red.
- **Cage:** the crossing with the ring is the goal. Its place in the sphere comes from where the goal lies, seen from the seat: up is ahead, the middle is below you.
- **Range finder:** the white band has the way left, the black one the twelfths of it, the upper one the way flown.
- **Inertia:** machine, ring, ball, cage and bands are pulled by springs with a mass, so that they swing a little.
- **Signs:** 0 to 11, four roots with none, one or two strokes. A sign is learnt after 0.7 s in the window of the compass, the height or the speed. The notebook stays for the next flight.
- **Pace:** the lit canvas begins at .3 of its size, grows while its pictures take less than 18 ms, and shrinks at once after one of more than 400 ms. When even the small one is too slow, plain lines take over. After a slow picture the page rests as long as the picture took, and a key ends that rest. When all is at rest there is one last fine picture, and then nothing is drawn.
- **`prefers-reduced-motion`:** no shaking, no fade of the light, no waving at the end. The instruments still move, because they are the flight.

**Controls:**

| Action | Keyboard | Pointer |
|---|---|---|
| Start, fly again | `Enter` | main button |
| Turn, nose up and down | hold the arrows | hold a button, or pull anywhere on the panel |
| Wings faster, slower | `W` `S` | the two buttons |
| The dials in words | `R` | Read the dials |
| Pause | `P` | Pause |
| Light of the panel | `L` | Light, in the bar |
| Panel, cabin | `F1` `F2` | tabs in the bar |

## Checks

```sh
node dune-ornithopter/test.js            # everything
node dune-ornithopter/test.js --rules    # only the flight and the words
node dune-ornithopter/capture.js         # comparisons; needs the reference frames
node dune-ornithopter/capture.js --visit # a real visit: how long a key waits for its picture
```

## Sources

- Territory Studio, project page with the film stills, the renders and the research pictures: <https://territorystudio.com/project/dune/>. Its robots.txt was read first (2026-12-29) and admits all agents for these paths.
- Not used: the videos of the studio on Vimeo, and YouTube.

## What still differs

- In the film the spheres are out of focus. Here the lines inside them can be read, also in the cabin.
- The film shows the block and the tapes from one side; here they are seen from the front.
- The rulers of the cage carry fewer marks than in the renders, and each inner triangle is simpler.
- The render of the range finder has small groups of figures. Here there is one large sign at each step, because it has to be read in flight.
- The green of the renders is more saturated. The green of the film stills was followed.
- The film cabin has people, seats and curved window frames. Here there are only the block, the posts and the grips.
