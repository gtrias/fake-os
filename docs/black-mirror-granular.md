# SKEP — tribute to the bee control desk of Black Mirror: Hated in the Nation (2016)

## Intent

Reproduce the desk from which a company watches its robot bees: a dark screen of windows with curves, a running table and one bee in wire, and the map that goes with it. The reference dossier is `memory/research/black-mirror-granular.md`. The reference frames are in `refs/black-mirror-granular/`.

It is a homage. Layout, proportions and colours were measured; the bee, the valley, the names and every text are ours. The story of the episode stays outside.

## Goals / Non-goals / Anti-goals

**Goals**
- S1, the desk, in its two states: waves (Hum) and bee (Bee), as in the two flat stills.
- S2, the map (Valley), in its two pictures: yellow flags at a slant, red cores from above.
- Something to find out and finish in a first visit, where every curve on the screen means something.

**Non-goals**
- The two states in which the system is switched off: they are only on YouTube.
- The map in light over the ground: an effect on the shot, not a screen.

**Anti-goals**
- No name, path, logo, code or bee of the work in the interface.
- Nobody hurt, nobody watched, no clock that runs against the visitor.

## The visit

1. **Which group?** Two hundred bees in eight groups come home. Each stem is a bee; its grey part grows down to the violet dot. In one group it never does.
2. **What is odd?** One bee of that group fills the desk. Six parts can be read; one or two are not as usual.
3. **Where?** The cyan line in the circle is the last dance: angle from the sun, seconds for the distance. On the map the place has to agree with it.
4. **Why?** Six reasons. A wrong one costs twenty minutes, is struck out and gives a hint. The right one calls them home.

Six evenings, six groups, six reasons. In two of them the bees are not where they danced: once their clock is an hour behind, and once their flowers were driven away.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next step | `Enter` | button in the bottom line |
| Group, part of the bee, place | `←` `→` | click it |
| Hive log; next bee; next place | `↑` `↓` | click |
| A group on the Hum screen | `0` … `7` | click its column |
| Hum, Bee, Valley | `F1` `F2` `F3` | tabs, or WINDOW |
| Turn the bee, pull the map | tools; arrows | drag |
| Say why, when they are found | `W` | button |
| Notes; list of keys; sound | `N`; `H`; `M` | menu, bar |
| Close a card | `Esc` | button, or a click outside |

## How it's built

```
black-mirror-granular/
├── index.html    # The windows, the panel of the map, the line with the next step
├── style.css     # Desk as a grid in the proportions of the stills; one column under 860 px
├── fonts.css     # Three open typefaces, embedded; made by fonts.py
├── night.js      # Places, dances, readings, six evenings; no DOM
├── hum.js        # Large graph, dotted waves, table, small charts
├── bee.js        # The bee in wire and the drawing board around it
├── valley.js     # The map: camera, plan, flags, clouds, the way home
├── app.js        # Screens, cards, focus, keys, time, sound
├── test.js       # Rules in Node, then one headless Chrome with the clock moved by hand
├── capture.js    # States, the screens set as in the stills, one real visit by keyboard
└── compare/      # Still and tribute side by side
```

- **Curves.** A script read the lines from the pixels of `px_console_waves`: the top of the white hill and the two dots of each stem. They are the lists at the top of `hum.js`. The voice of a group changes the height, the speed and the tremble of the dotted waves.
- **Bee.** About twenty thousand short strokes on eggs, sleeves and balls, from one fixed seed: panels with hatching, a honeycomb on the eyes, fur, wings with veins. The left half is the mirror of the right one. Each part hides what is behind it with a dark egg, and a stroke gets brighter the more it faces the viewer.
- **Circles.** Radii, scales and rulers were measured on `pp_console_bee` and are drawn in its pixels.
- **Camera.** In `pp_map_yellow` a hexagon is 22 px wide near the top and 54 px near the bottom, and its height against its width grows with it. That gives a horizon 379 px above a picture 1440 wide, a lens of 1049 px and an angle of 36.8°. `valley.js` looks at another valley with it.
- **Dance.** Heading and length are computed from the places in metres, so bee, map and table cannot disagree. An hour of sun is 15°, and Low Hollow lies 15° from Mill Meadow, at the same distance.
- **Time.** A picture is made in turns of a few milliseconds on a canvas that is not on the screen, and put there when it is whole: the large graph in four turns, the bee in six, the map in three. The stems and the scale have a canvas of their own that changes only when a bee comes home; the table is painted only when it has a new line. With an open card, or on the map at rest, nothing is drawn.
- **A key goes first.** No turn begins before the words that answer a key are on the screen. On the Hum screen the chosen group is a light over the graph, so a key paints no graph at all, only the dotted waves; the curves stand still for a fifth of a second. On a slow machine the bee and the map jump to their place.
- **Focus.** One button always holds the next step and never goes away. Under an open card everything is `inert`, and `Tab` goes round inside the card.
- **`prefers-reduced-motion`:** still curves, dusk comes at once, the bee and the map jump to their place, the way home is told in the card.

```bash
node black-mirror-granular/test.js
node black-mirror-granular/capture.js <out-dir> [state ... | visit | phone]
```

## What the frames add to the dossier

- The table runs upwards: the rows of the still with the bee are those of the still with the waves, four lines higher (A-).
- The two maps have different points of view: the yellow one looks down at about 37° (I), the red one straight down (A-).
- The palette of tools has twelve rows, not nine (`pp_console_bee`, A-).

## Provisional

- Every movement and every duration; how one screen changes into another.
- What the curves, the violet numbers, the circles and the scale mean.
- That the two maps are two states of one screen.
- The three typefaces.

## Visual references

- **Live view:** [fiction-os.genar.me/black-mirror-granular](https://fiction-os.genar.me/black-mirror-granular/)
- **Reference frames:** `refs/black-mirror-granular/`
- **Comparisons:** `black-mirror-granular/compare/`

## Sources

- Dossier: `memory/research/black-mirror-granular.md`
- `px_*`: [Pushing Pixels, interview with Simon Russell](https://www.pushing-pixels.org/2018/03/19/the-screens-of-black-mirror-interview-with-simon-russell.html). robots.txt read first; ten seconds between requests.
- `pp_*`: [Painting Practice, Black Mirror](https://paintingpractice.com/portfolio/black-mirror/). robots.txt read first; it closes nothing.
- [Wikipedia](https://en.wikipedia.org/wiki/Hated_in_the_Nation), as read by the dossier: credits, date.
- Nothing comes from YouTube, interfaceingame.com, scifiinterfaces.com, film-grab.com or tcrf.net.
- Labels: A- = seen in a still; B = production material; C = third parties; I = inference
