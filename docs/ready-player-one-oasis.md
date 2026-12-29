# DRIFTVISOR — tribute to the visor of Ready Player One (2018)

## Intent

DRIFTVISOR rebuilds what the main character of the film sees on the glass of his visor: the cyan and green design of Territory Studio, inside the lens of the film, and the tunnel of light on the way in. It is a homage: layout, proportions and colours come from the stills of the studio; the name, the world, the people, the search and the texts are its own.

## Goals

- The visor first: every part at its place in the design frame, in the shape of the lens.
- The visor has a use. The world shows what one hopes for, and only the visor says what is there. Each stop needs another part of it.
- Something to finish, that can be understood in a first visit: five stops, a lantern, and somebody to give it to.
- A real world in three dimensions, that also a machine without a graphics card can draw.

## Non-goals

- No name, player mark, company, person, vehicle, weapon or sentence of the film.
- The visor of the company's soldiers, its screens, and the visors of the other players are not built.
- No fighting and no clock to run against.

## The night

| Stop | What the eye sees | What the visor says |
|---|---|---|
| The landing | three doors | two of them have no distance, no age and no height: `00` |
| The canal | two doors of one size | one is 8 m away and one 62 m: RANGE |
| The five arches | five doors | one is 47 years old: AGE |
| The towers | two friends who call | one of them has no pulse: PULSE |
| The dome | six lanterns | none is there; the small arrow above the sight is lit |

A wrong door leads back to the same stop and takes one stripe of CHARGE. After the fourth stripe it is full again, so there is no dead end. The lantern goes to the ferry, to the night school or to the next visitor, and the field lights up. Another night has other places and other voices.

## How it's built

| File | What it holds |
|---|---|
| `core.js` | everything that happens, without a page: stops, things, readings, sight, doors, gift |
| `hud.js` | the glass: lettering, three dresses, message, round view, lens and its plastic |
| `world.js` | the field: boxes, doors, voices and lanterns, turned and cut in front of the eye |
| `tunnel.js` | the start, from the red lens to the streaks |
| `app.js` | guide, keys, pointer, sound, and what is drawn when |
| `fonts.css` | Oxanium, a subset with another name, for the text under the visor |

- **One unit is one pixel of the design frame.** The places in `hud.js` are those of the 1600 × 680 frames, counted from the middle.
- **The boxes were traced, then put in 3D.** For each long box the far end was read in pixels, and how much larger its near end is. That gives its place in the world, so the first look is the frame, and one can turn away from it.
- **The arrows close in** from 402 to 186 px from the middle. Those are the two distances in the cyan and the red design.
- **The lettering is drawn:** strokes on a field of 4 × 4 with cut corners, no font file.
- **Light load.** Lines on a 2D canvas, no WebGL. A picture is drawn only when something moves. If one takes more than 0.4 s, the next ones have fewer dots at once.
- **The tunnel does not flash:** `test.js` measures the light of each quarter of the picture over the whole tunnel.
- **`prefers-reduced-motion`:** five still pictures instead of the tunnel; turns and flights happen at once.
- **Narrow screens:** the lens is higher, and the same parts are larger and closer together.

**Controls:**

| Action | Key | Pointer |
|---|---|---|
| Next step | `Enter` | the bright button |
| Look around | arrows | drag the view, or the arrow buttons |
| Turn to a thing | `Tab` to "Next door", `Enter` | touch it |
| Look closer; back | "Look closer"; `Esc` | touch it again; "Back" |
| Drift a few steps | `W` `A` `S` `D` | — |
| Colours of the visor | `C` | the three buttons |
| Start again; visor | `F1`, `F2` | tabs of the bar |

The whole night also works with `Tab`, `Enter` and the arrows. When a button goes away, the focus goes to the next action.

```bash
node ready-player-one-oasis/test.js                        # needs Chrome
node ready-player-one-oasis/capture.js <out-dir> [state ...]
python3 ready-player-one-oasis/compare/compare.py <out-dir>
```

## What still differs from the frames

- The name has other letters, and a lantern stands where the design has a weapon.
- The four counters have small labels, which the cyan design has not; without them nobody could know what they count.
- The lens is sharp and evenly lit. In the film it is dark, out of focus, and held by a hand.
- On the page, the lower corners of the lens are less cut than in the film, so that the lower counters fit.
- The dress with menus has about a third of the small boxes of its frame, and it keeps the thick arrows, faint.
- The tunnel is lines and flat light: no metal, wet floor, torn edges or lens blur.

## Provisional

- Every movement and every time. No moving picture was seen.
- Why the arrows stand wide in one design and close in the other.
- Which design is in the film, and if one is ever seen whole.
- The order of the tunnel, taken from the numbers of the files.
- The sound: own synthesis, off by default; the sound of the film was not studied.

## Visual references

- **Live view:** [fiction-os.genar.me/ready-player-one-oasis](https://fiction-os.genar.me/ready-player-one-oasis/)
- **Reference frames:** `refs/ready-player-one-oasis/`
- **Comparisons:** `ready-player-one-oasis/compare/`

## Sources

- Dossier: `memory/research/ready-player-one-oasis.md`
- Frames: [Territory Studio, Ready Player One](https://territorystudio.com/project/ready-player-one/), files `https://territorystudio.com/wp-content/uploads/2018/07/ReadyPlayerOne_` + `GSSDev_TerritoryStudio_007.jpg`, `_008`, `_009`, `_012`; `HeroVisors_TerritoryStudio_001.jpg`, `_002`, `_003`, `_007`; `Huds_TerritoryStudio_001.jpg`; `TunnelSeq_TerritoryStudio_002.jpg` to `_010`; `IOIDev_TerritoryStudio_001.jpg`
- The robots.txt of territorystudio.com was read first and closes only one JSON file. Requests were one at a time, 2 seconds apart, with a user agent that names this project (`fiction-os-research/1.0`). That name did not say that an AI agent was asking; a later request that said so was answered in the same way. Nothing was requested from YouTube, Vimeo, film-grab.com or scifiinterfaces.com.
- Text under the visor: [Oxanium](https://github.com/sevmeyer/oxanium), SIL Open Font License 1.1
- Labels: A- = shot of the film without its time; B = design or words of the studio; C = third parties; I = inference
