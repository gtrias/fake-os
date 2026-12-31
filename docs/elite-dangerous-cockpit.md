# WHEELHOUSE — homage to the cockpit of Elite Dangerous (2014)

## Intent

Homage to the holographic instruments of a ship's cockpit in *Elite Dangerous*, by Frontier Developments. Reference dossier: `memory/research/elite-dangerous-cockpit.md`. Frames: `refs/elite-dangerous-cockpit/`.

The names, ships, makers, stations, logos, ranks and texts of the game are protected, and its three energy columns with a reset are its mark. This one is called **WHEELHOUSE**, after the small house on a deck where a ship is steered. Its ship, port, worlds, people, orders, texts, icons, lettering and sounds are our own. Composition, colours and measured times follow the frames.

There is no fight. The visitor delivers two loads: twelve crates of lemons to the port of Tallow, and eight crates of fig saplings to a greenhouse on Cinder, one jump away.

## Goals / Non-goals / Anti-goals

**Goals**

| Screen | Dossier | Frames |
|---|---|---|
| Dashboard: scanner, target, compass, ship, energy, status, bands, sign | S1 | `steam_ss7_cockpit` |
| Side panels: places, orders, who is near, target; ship, energy, cargo, scanner, log, keys | S2 | `clip_navigation-menu_*`, `iig_ship-screen-*` |
| Berth: platform with a wire ship | S3 | `clip_landing-hud_3.0` |
| Ground disc | S4 | `iig_landed-on-planet`, `clip_lift-off_*` |
| Jump | S6 | `iig_cockpit-before-jump`, `clip_hyperdrive-jump_*`, `clip_arriving-near-sun_3.0` |
| Chart of the suns | S7 | `iig_galaxy-map` |
| Short menu on the berth | part of S5 | `iig_hangar` |

**Non-goals**
- The big menu of the station (the rest of S5), the map of one system, the fight display and the scanner for exploration.
- Real flight: there is no inertia between stars, and the ship helps a lot.

**Anti-goals**
- No name, ship, station, logo, rank icon or sentence of the game in the interface.
- Nothing that moves on the scanner without being there.
- No dead end: the tank never runs dry and the ship cannot be lost.

## The visit

1. **Ask.** `Enter` asks Tallow for a berth. Four minutes.
2. **Fly.** Turn to the berth (or let the ship turn), hold `W`. The ship slows down by itself near the berth.
3. **Hover.** At 340 m the scanner turns into the platform. Legs out, slide over the red rings, hold `S`. The mark is 12 m wide to each side.
4. **Deliver.** The bay opens and the crates go out. The menu of the berth has the next order.
5. **Jump.** Set the course on the chart, take off, fly 1.8 km away, jump.
6. **Land on Cinder.** The scanner turns into the red disc; the rings of the field are on it.

A bump costs 30% of the skin, which mends. Without skin, or with the legs in on a berth, a crate cracks. The end says how many arrived whole and how long it took.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next step | `Enter` | yellow button |
| Steer; slide over a berth | arrows | drag the window |
| Faster, slower; up, down | `W`, `S` | buttons (hold), or the speed gauge |
| Turn to the target | `A` | button, or the compass |
| Next target | `T` | button, or the target panel |
| Legs | `G` | button |
| Ask for a berth | `B` | left panel, third page |
| Side panels | `Q`, `E` | buttons, or the icons at the top left |
| Chart | `M` | button |
| Jump, call it off | `J` (`Esc`) | yellow button |
| Energy | `1`–`4` | the columns, or the right panel |
| Range of the scanner | `-` `+` | the ruler |
| Close a panel | `Esc` | button |
| In a panel: along the tabs, through the list | `←` `→`, `↑` `↓` | click |
| On the chart: turn, nearer | arrows, `-` `+` | drag, wheel |

## How it's built

```
elite-dangerous-cockpit/
├── index.html    # Bar, window, panel, chart, strip of controls
├── style.css     # Panels, chart and strip, 360 px
├── type.py       # Draws the two typefaces: wheelhouse.woff, wheelhouse-figures.woff
├── flight.js     # The rules, without a page: places, scanner, ship, berth, jump, orders
├── shapes.js     # The port, the ship and the greenhouse; lit, and as holograms
├── view.js       # The two canvases: window and dashboard
├── app.js        # Keys, mouse, touch, side panels, chart, menu, sound, loop
├── test.js       # A whole visit on a stand-in for the page
├── capture.js    # States, montages and real runs in headless Chrome
└── compare/      # Frame and tribute side by side
```

- **Frame pixels.** The dashboard is written in pixels of `steam_ss7_cockpit` (1920 × 1080). Every line, text and gauge has the place and the slant it has there; `place()` puts a block on the page.
- **The disc.** Two edges and the middle give the homography that lays the scanner flat. The gauges at its sides turned out to be rings of the same plane. On the flat disc the ten radii are .304, .592, .70, .764, .816, .856, .888, .92, .955 and 1.
- **A true scanner.** `scan()` takes the places of things, turns them into the ship's own right, up and ahead, and puts them on the disc. The two lines open 31.5°; the window of the tribute has that angle too, so a thing level with the ship is between the lines exactly when it is in the window. `test.js` checks this for sixty directions.
- **Turning the head.** A side panel is an ordinary part of the page with a `matrix3d` that takes it to the four corners read on the frame. The blocks of the dashboard go to where the same frames show them, with one homography for each.
- **Holograms.** The faces that look at the pilot are filled dark; an edge with only one of them is the outline and is bright. So the models have no wrong lines, and the target turns as the ship goes round it.
- **The ground** is a ray for each cell of a small picture, on a world of 70 km.
- **A slow computer** gets fewer pixels, then no glow, then fewer pixels again.
- **`prefers-reduced-motion`:** panels open at once, without triangles; the jump has no streaks and no burst; the lamps do not blink and the wave over the fuel stands still.
- **Focus.** A fresh page has the focus on the cockpit. The first `Enter` asks for a berth, and the first `Tab` goes to the button of the next step. `test.js` and `capture.js --play` check it with `document.activeElement`.

```bash
node elite-dangerous-cockpit/test.js
node elite-dangerous-cockpit/capture.js <out-dir> [state ...]
node elite-dangerous-cockpit/capture.js --compare
node elite-dangerous-cockpit/capture.js --play <out-dir> [keys | mouse | touch]
```

## What the frames add to the dossier

- The scanner has ten rings, not four: two far apart and eight that close up towards the rim (`steam_ss7`, A-).
- The two lines of the scanner open 31.5° to each side (A-).
- The red marks under the panel of the jump are figures that count down: 4.7 at 1.1 s of the clip, 2.8 at 3.0 (A-).
- The lid of the ground disc leans with the ground (`iig_landed-on-planet`, A-).
- Two stills of interfaceingame.com, "Status" and "Fire groups", are the same picture. It shows the first page of the right panel, under the icon of a house (A-).

## Provisional

- Speeds, turns, the help near the berth, the hover, the size of the mark and the four minutes.
- What the ruler under the scanner does, and the rule of the rings.
- How a side panel closes, and how the chart opens and moves.
- The heights at which the ground disc appears (480 m) and gets flat (70 m).
- The length of the dark in the jump, 2.6 s.
- All sounds.

## Visual references

- **Live view:** [fiction-os.genar.me/elite-dangerous-cockpit](https://fiction-os.genar.me/elite-dangerous-cockpit/)
- **Reference frames:** `refs/elite-dangerous-cockpit/`
- **Comparisons:** `elite-dangerous-cockpit/compare/`

## Sources

- Dossier: `memory/research/elite-dangerous-cockpit.md`
- Frames `steam_*`: official stills of the [Steam page](https://store.steampowered.com/app/359320/), [ss7](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/359320/ss_4e5dd596e31a5342497f873068d4d0bd48349548.1920x1080.jpg) and [ss2](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/359320/ss_ae44ddd3966a26c5f5f431472eff949eaef329cd.1920x1080.jpg). Its robots.txt allows the store page; the host of the images has none (404).
- Frames `iig_*` and `clip_*`: [interfaceingame.com](https://interfaceingame.com/games/elite-dangerous/), stills `https://interfaceingame.com/wp-content/uploads/elite-dangerous/elite-dangerous-<name>.jpg` and clips `….mp4` with the same names. Its robots.txt allows everything. The number of a clip is the second.
- Measured by the dossier, not opened again: a [player's own recording](https://archive.org/details/elite-dangerous--2023-xbox) on archive.org.
- [UXmatters interview with Louise McLennan](https://www.uxmatters.com/mt/archives/2015/09/an-interview-with-louise-mclennan-designer-of-elite-dangerous.php) (2015), [Wikipedia](https://en.wikipedia.org/wiki/Elite_Dangerous)
- Labels: A- = seen in a frame or an official still; B = production material; C = third parties; I = inference
