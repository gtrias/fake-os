# AIRGLOW — tribute to the glass command screens of The Avengers (2012)

## Intent

AIRGLOW rebuilds two places of the bridge in the film: the upright sheets of glass of the commander, with a red map and people in windows, and the stations of the crew, whose screens are all teal or all orange during the take-off. It is a homage: layout, proportions, colours and the closing gesture come from stills and one loop; the name, the ship, the callers, the places, the texts and the story are its own. Airglow is the faint light that the night sky has by itself.

## Goals

- The glass first: every part at its place in the frame, with the perspective of the frame taken out.
- The gesture of the film: one touch in the middle, the windows fall, the map slides away, a town comes in.
- Something to finish: one watch with an end, that can be understood in a first visit.
- A map that is right: rings are real circles on the globe, the night and the sun follow today's date.

## Non-goals

- No name, emblem, person, line, number or label of the film.
- No screen without a permitted frame: the glass of the laboratory, the search by face, the tracking map and the state of the engines are left out.
- Nobody is watched or followed. The visitor looks for a sound, not for a person.

## The watch

1. Three posts felt a low note. Ask each one when it came.
2. Turn the clock back. Each ring is as wide as the way that the note still had to travel; at one hour all three pass through one town.
3. Six stations go from water to flight. Each one says what it waits for, not who must go first.
4. Over the town, move the sight to where the hum is loudest, and listen.
5. Call the person who can stop it, and choose how.

There are three watches, with other towns, other hours and another thing that hums.

## How it's built

| File | What it holds |
|---|---|
| `core.js` | everything that happens, without a page: the globe, the calls, rings, stations, town |
| `glass.js` | the glass: still parts, windows, layers of the map, rings, the ground in perspective |
| `people.js` | the callers, drawn with paths and light that bleeds in from the edges |
| `deck.js` | the bridge, the leaning sheets, the desk and its screens |
| `app.js` | guide, keys, pointer, sound, and what is drawn when |
| `map.webp` | the red map, made by `make-map.py` from NASA's Blue Marble and Natural Earth |
| `town.webp` | the town from above, made by `make-town.py`; every roof is a random rectangle |
| `fonts.css` | Saira, three subsets with another name, embedded |

- **The glass is solved, not guessed.** The sixteen corners of the four windows, the upper edge and both sides of the sheet were read on the still, and one projection was fitted to them. The error (root mean square) is 1.4 px of 1920. The round mark gave the proportion of height and width. All places in `glass.js` were read on the flattened picture.
- **The map has the scale of the film.** On the flattened still, the coast of Australia fits a plain equirectangular map of 4.87 px for each degree, with longitude 0 at 711 of 1600.
- **The gesture was measured on the loop**, picture by picture: the largest window falls first, all are gone after about .4 s, and the push takes about .44 s, with a dark gap between map and town. The article calls it a push wipe.
- **The town is a plane in perspective.** The picture lies on it with a CSS matrix, and the same matrix turned round says which roof is under the pointer.
- **Screens of the desk and leaning sheets** are flat canvases, laid on four corners read from the stills.
- **Light load.** No WebGL. A picture is drawn only when something moves. If one takes more than .4 s, the moving pictures get smaller at once; the one that stays is sharp again.
- **`prefers-reduced-motion`:** screens change at once, no blinking, no waves, no flight.
- **Narrow screens:** the same parts have another arrangement, with the tabs below; the deck and the desk show the part that matters.

**Controls:**

| Action | Key | Pointer |
|---|---|---|
| Next step | `Enter` | the yellow button |
| Ask a caller | `1` … `4` | touch the window, or button |
| Touch the middle of the glass | `Tab` to it, `Enter` | touch it |
| Turn the clock | arrows, with `Shift` faster | pull over the map, slider, or buttons |
| Choose a station; turn it | `1` … `6`; `Enter` | touch it; button |
| Move the sight; listen | arrows, with `Shift` faster; `Enter` | touch or pull; touch again |
| Calls, map, view from above | `Tab` to the square keys | the square keys `1C`, `2M`, `3S` |
| Walk behind the glass | `B` | the square key `4B` |
| Something on the map | `Tab` to the tabs | the eleven tabs |
| Glass, deck, desk | `F1`, `F2`, `F3` | tabs of the bar |

The whole watch also works with `Tab` and `Enter` alone. When a button goes away, the focus goes to the next action.

```bash
node avengers-helicarrier/test.js                         # needs Chrome
node avengers-helicarrier/capture.js <out-dir> [state ...]
python3 avengers-helicarrier/make-map.py <blue-marble.jpg> <land-50m.json> avengers-helicarrier/map.webp
python3 avengers-helicarrier/make-town.py avengers-helicarrier/town.webp
```

## What the frames add to the dossier

- The map is equirectangular and its bright parts are those of a satellite picture: ice, deserts and high ground (A-).
- The windows do not shrink when they close. They fall out at the lower edge, one after the other (A-).
- The view from above does not cover the map. It pushes the map out, and both move (A-).

## Provisional

- That the loop runs at the speed of the film.
- The lower edge of the glass, which no still shows, and the height of the sheet.
- All other times, the lettering, and what the crew's screens show.
- The sound: own synthesis, off by default; the sound of the film was not studied.
- That teal means water and orange means flight. The source only says that no screen mixes them during the take-off (C).

## Visual references

- **Live view:** [fiction-os.genar.me/avengers-helicarrier](https://fiction-os.genar.me/avengers-helicarrier/)
- **Reference frames:** `refs/avengers-helicarrier/`
- **Comparisons:** `avengers-helicarrier/compare/`

## Sources

- Dossier: `memory/research/avengers-helicarrier.md`
- Frames of the glass: scifiinterfaces.com, ["Carrier Control"](https://scifiinterfaces.com/2015/06/11/carrier-control/), files `https://scifiinterfaces.com/wp-content/uploads/2015/06/` + `avengers-fury-secure-transmission01.png`, `-02.png`, `-03.png`, `dismiss.gif`
- Frames of the crew: scifiinterfaces.com, ["Orange/blue SHIELD Agent Interfaces"](https://scifiinterfaces.com/2015/12/15/orangeblue-shield-agent-interfaces/), files `https://scifiinterfaces.com/wp-content/uploads/2015/12/` + `avengers-helicarrier-agent02.png`, `vlcsnap-2015-12-12-` + `22h10m16s662.png`, `22h11m19s469.png`, `22h11m40s678.png`, `22h13m47s233.png`
- The robots.txt of scifiinterfaces.com closes only `/wp-admin/`. It was read first, requests were one at a time and about 7 seconds apart, with a user agent that names this project (`fiction-os-tribute/1.0`) and its address. All of them were made before the site closed itself again on 2026-12-29; since then nothing is requested from it. Nothing was downloaded from YouTube or film-grab.com.
- Production: [ProVideo Coalition](https://www.provideocoalition.com/marvels_the_avengers_taking_the_hud_to_new_heights/), [Pushing Pixels](https://www.pushing-pixels.org/?p=7447), [fxguide](https://www.fxguide.com/?p=31955), as read by the dossier
- Map data: NASA, Blue Marble (copy in the npm package three-globe 2.31.0) and Natural Earth 1:50m (npm package world-atlas 2.0.2), public domain
- Lettering: [Saira](https://github.com/Omnibus-Type/Saira), SIL Open Font License 1.1
- Labels: A- = seen in a frame without film time; B = production material; C = third parties; I = inference
