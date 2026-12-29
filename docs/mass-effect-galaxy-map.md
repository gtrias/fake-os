# SINGLADURA — documentation

## Intent

A homage to the galaxy map of Mass Effect (BioWare, 2007), from Researcher's dossier
`mass-effect-galaxy-map.md` and frames of three permitted sources. The map, its camera,
its flags, its panel, the wheel of answers and the codex follow the frames. Names, places,
ship, people, texts, letters and pictures are our own.

*Singladura* is Catalan for the distance a ship covers in a day.

## Goals

- **S1, the map**: four levels that zoom into each other (galaxy, cluster, system,
  world), with the red cross, the flags, the panel and the four buttons.
- **A trip with an end**: seven cells of fuel, eleven systems, a lost probe, four notes
  that rule worlds out, and a decision.
- **S2, the wheel** and **S4, the codex**, as secondary screens. Also the bridge, where
  the map is opened and closed.
- Keyboard, mouse, touch and game controller, from 360 px wide.

## Non-goals

- The orange hologram on the forearm: no permitted frame shows it in this game.
- The lock game, the menu of a locker and the wheel of powers: not part of the map.
- The music and the sounds of the game.

## Commands

| Key | Button | What it does |
|---|---|---|
| arrows, mouse, finger, stick | | move the cross; on a world, scroll the text |
| Tab | | jumps to the next place, then to the buttons and out to the bar; Shift+Tab goes back |
| Enter, Space, `A`, click | A | goes in, travels, surveys, skims, answers |
| `X`, Esc, Backspace, right click, wheel | X | zooms out |
| `Y`, F2 | Y | calls the pilot |
| `B` | B | leaves the map |
| `C`, F3 | | codex |
| F1 | | map |

A press during the last half of a zoom acts at once. During the way in and a jump, a
press skips the rest.

**The rules.** A jump inside a cluster takes one cell, between clusters two to five. A
survey takes one. Skimming a gas giant gives three, once each, up to ten. Looking is free,
and the colour of a sun can be read from any distance. An empty tank with nothing to skim
means a tug: back home, seven cells, notes kept.

**The way (spoiler).** The three buoys are on the outermost worlds of the blue sun
(Medlar), the red giant (Old Penny) and the pulsar (Metronome). The four notes leave one
world: a red sun that never moves (four worlds), two shadows (three), eleven days (two),
1.2 g (one): Hinge, in Latch. The shortest trip with all the notes uses 13 cells, so at
least one giant has to be skimmed. The test walks every possible trip.

## How it's built

```
mass-effect-galaxy-map/
├── index.html    levels, panel, wheel, codex, buttons
├── style.css     lengths are pixels of a frame of 1280 × 720 (--u)
├── trip.js       clusters, suns, worlds, notes, fuel; no page and no drawing
├── texts.js      codex and talks
├── sky.js        galaxy, clouds, suns, worlds and landscapes, by WebGL from noise
├── art.js        bridge, pilot, ship, probe, pictures of the codex (canvas)
├── app.js        camera, cross, levels, survey, wheel, codex, sound
├── fonts.py      draws the two typefaces (*.woff); only to change a letter
├── test.js       DOM-stub tests
├── capture.js    captures, comparisons and real runs in headless Chrome
└── compare/      frames next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside the folder.

**The camera.** The rings on the galaxy are circles seen at an angle, and the cross is two
lines at right angles on the same plane. Ten rings, the cross and the core on three frames
(ns16 125, 130, 135) were fitted together with a camera of unknown place, turn and lens.
The solution puts every point within a few pixels: a lens 57° high, one unit above a
galaxy with a radius of about 1.75. With it the frame was turned into a view from above,
where the rings are round, and the bar, the inner ring and the winding of the arms were
read there. The slopes of the cross give the tilt on the other levels (46° in a cluster,
23–30° in a system). `app.js` uses that camera for the pointer and `sky.js` for the sky.

**The world.** The bright edge of ns16 395 is a circle of radius 2,272 with its centre at
(−137, 2487), to 0.6 pixels. That is a ball seen from an orbit of 4% of its radius.

**The panel, the buttons and the wheel** were measured on ns16 45 and 395 and on the still
steam-6623, enlarged; the codex on le03 855.

**The worlds.** Each has a mass, a radius, an orbit and a share of light it throws back.
Its year (Kepler), gravity (Newton) and temperature (balance of light and heat, plus what
the air keeps) are worked out in `trip.js`. The test checks the method with Jupiter, Earth
and Mars, and then every claim of the texts that has a number: the full moons, the turn of
the station, the ages of the suns, which worlds can be locked, where a sea can be liquid.
Travel between stars has no explanation, and the codex says so.

**Without a graphics card** the sky is drawn with fewer pixels. Without WebGL it stays
black, and the map works.

**Tests and captures:**

```bash
node mass-effect-galaxy-map/test.js
node mass-effect-galaxy-map/capture.js /tmp/singladura          # all states
node mass-effect-galaxy-map/capture.js --compare                # compare/
node mass-effect-galaxy-map/capture.js --play /tmp/singladura   # the whole trip, with real keys, mouse and touch
```

The visit is kept in the browser's own storage, under the key `singladura`.

## Motion and sound

With `prefers-reduced-motion` levels change at once, there is no jump, no blur and no
flash, the panel is simply there, and suns, worlds and pilot stand still. Otherwise the
only flash is one of half a second in a jump. The sound is synthesised and off by default.

## Provisional

- **Fuel, survey, notes** (—): not seen on the map of 2007; made for the tribute.
- **Mouse camera** (I): in the recording the cross is moved with a stick and stays near the
  middle. With a mouse it goes where the pointer is, and the camera turns less.
- **Scrolling of the panel** (Empty): by itself or by the player, not known.
- **Loading** (A-): four seconds on the console. Kept, and any key skips it.
- **Bridge** (I): our own drawing after the layout of le07 1305.
- **Phone layout** (I): no frame shows one.

## Sources

`robots.txt` read on 2026-12-29. `archive.org` closes only `/control/` and `/report/`;
`store.steampowered.com` does not close its app pages; the host of the Steam pictures has
none (404). Single frames were taken from the recordings by seeking, with an honest user
agent. Nothing comes from YouTube.

| Files in `refs/mass-effect-galaxy-map/` | Address |
|---|---|
| `ns16-*.jpg`, `ns15-*.jpg` | episodes 16 and 15 of <https://archive.org/details/nathansifugamings-lets-play-mass-effect>, uploaded by the player; the number is the second |
| `le03-855.jpg`, `le04-585.jpg`, `le07-*.jpg` | parts 03, 04 and 07 of <https://archive.org/details/mass-effect-legendary-edition-old-lp>; that it is the author's own upload is an inference |
| `steam-6623.jpg` | <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/17460/0000006623.1920x1080.jpg>, a still of <https://store.steampowered.com/app/17460/> |

The player's own camera, in the lower right corner of the `ns` frames, was covered with a
grey box before they were kept.
