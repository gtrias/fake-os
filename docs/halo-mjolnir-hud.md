# SPROUT — homage to the combat display of Halo: Combat Evolved (2001)

## Intent

Rebuild how the combat display of Halo: Combat Evolved works: a shield that
empties and grows back, a magazine drawn round by round, a tracker that sees
15 metres, and a display that switches on piece by piece. Places, proportions,
colours and times are measured on frames. The reference dossier is
`memory/research/halo-mjolnir-hud.md`. The frames are in `refs/halo-mjolnir-hud/`.

It is a homage, not a copy. The name, the suit, its wardens, the salt works, the
tools, every icon, the outline of the bar and all texts are the tribute's own.
A sprout is the new shoot of a plant that was cut; the shield grows back in the same way.

## Goals / Non-goals / Anti-goals

**Goals:** S1 of the dossier, the combat display, and S2, the calibration on waking.

**Non-goals (not built):**

- S3: zoom, split screen, pause menu, clock and flag.
- S4, the figure on the pedestal, and S5, the 2011 version as a screen of its own.
- The thin third bar under the health (recording D, 1340 s). It was not in the
  dossier, and no frame says what it measures.

**Anti-goals:**

- No name, character, weapon, place, phrase or sound of the game in the interface.
- No frame of the game on the site: only links to the sources.
- No visor frame around the picture. The frames show none.

## How to use it

| Action | Keyboard | Pointer |
|---|---|---|
| Walk, step aside | `W` `S` `A` `D`, `↑` `↓` | hold the buttons |
| Turn | `←` `→` | drag across the picture, or hold the buttons |
| Fire | hold `Space` or `F` | tap a point: turn to it and fire a short burst; or hold Fire |
| Refill, throw a jar, change tool | `R` `G` `Q` | buttons |
| Take a hit | `H` | button; or let a stray find you |
| Waking: look | arrows; `Y` reverses up and down | drag, or tap the lamp |
| Waking: walk, continue | `W`, `Enter` | buttons |
| Salt works, Waking, start over, sound | `F1` `F2` `X` `M` | buttons |

The strays do nothing until the visitor moves, and calm down after 20 seconds
without input.

## How it's built

```
halo-mjolnir-hud/
├── index.html   stage, controls and status line
├── style.css    colours with their source, places, 360 px, reduced motion
├── suit.js      rules: shield, health, tools, tracker, order of waking
├── scene.js     salt works and pump room, flat polygons on a canvas
├── app.js       the display in SVG, strays and wardens, input, sound
├── test.js      rules, and the page against a small DOM stub
├── capture.js   captures and real runs with headless Chrome
└── compare/     each frame next to the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests.

**Measuring.** The frames are direct captures, so there is no perspective to
correct. The three store images are 1920 x 1080 and the display is drawn in
those pixels. The recordings are smaller; the 720 x 576 one was widened to 4:3.

**One drawing, two versions.** The game exists in two drawings of the same
display. Places and sizes follow the 2020 PC version, which is sharp. From the
original console come the pale outline of the bar, the dim places of spent
rounds, the cone of the tracker, and all behaviour.

```bash
node halo-mjolnir-hud/test.js
node halo-mjolnir-hud/capture.js <out-dir> [state ...]
```

## Where each colour comes from

The recordings are analogue PAL, washed out and shifted. The store images are clean.

| Element | Value | Source |
|---|---|---|
| Plates, rounds, reticle | `#0a86f8`, `#1090ff` | store images |
| Shield, health | `#0a7ce8`, `#0a80f0` | store images |
| Figures | `#e0ecfc` | store images |
| Plate at zero | `#e8402a` | store image (`000`); that the grenade plate does it too, recording D, 286 s |
| Wardens on the tracker | `#fcff60` | store image |
| Strays on the tracker | `#e03030` | red in both; tone chosen, because both frames are faint |
| Outer layer of the double charge | `#78d858` | recording D |
| Middle layer | `#d04c68` | recording D shows `#c56681`; tone chosen |
| Health, yellow | `#f2e24a` | recording L |
| Health, red | `#d8202c` | recording L shows `#9b111a`; tone chosen |
| Spent rounds when few are left | `#e84848` | red in recording D; tone chosen |
| Outline of the bar, red when it warns | `#b9cbe0`, `#ff3a34` | recordings; red tone chosen |
| Messages | `#5f93cf` | store images show `#4a78aa`; made lighter to be read at 360 px |

## Times, measured frame by frame

D and L are the two recordings of the original console. Seconds are inside each file.

| What | Value | Where |
|---|---|---|
| Health lamps on waking | the first; the second 1.5 s later; then one every 0.5 s | L, 309.2 to 313.7 |
| Shield from empty to full | 4 s | L, 406.5 to 410.4 and 422.9 to 426.9 |
| Wait before it grows | 4.5 s | L, 418.4 to 422.9 |
| Blink of the red outline | 0.45 s | L, 409 to 430 |
| Rate of fire | 12.5 rounds a second, from the end of the lowest row | D, 1069.8 to 1072 |
| Refill | about 2.8 s; rounds and reserve change together, at the end | D, 1073.5 to 1076.4 |
| Spent rounds pulse red | every 0.54 s, from 10 of 60 down | D, 924 to 932; D, 1072 |
| A contact fades from the tracker | about 1.4 s | D, 1339.4 to 1340.8 |
| A message stays | about 4 s, the last one fading | D, 925 to 929 |

## What the frames add to the dossier

- **The shield does not drain over 8 seconds in the test.** It is full until L
  418.4 and empty in the next frames, after one flash. It then stays empty for
  4.5 s and fills in 4.
- **The health lamps light from the right.** The first is the last place, and
  what is left of the health is always at the right, as in the shield.
- Two lamps are red, not one: 1–2 red, 3–5 yellow, 6–8 blue.
- The change from light to dark blue at L 315 is the wall behind. The lamps are
  translucent and the player looked away from a bright panel.
- With few rounds left, the **spent** places turn red. The rounds that remain turn pale.
- The grenade plate turns red at zero, like the reserve (D, 286 s).
- The tracker of the original console has no rings: a blue disc, a lighter cone
  ahead, and a bright core. The rings belong to the later drawing.
- One store image has a soft ring at 56 px from the centre; the other has none
  there. It probably travels outwards (I).
- Your own movement leaves a mark in the middle of the tracker (store image; D, 1340.6 s).

## Motion and sound

The warnings blink about twice a second, under the limit of three. With
`prefers-reduced-motion` they stay lit, the flashes of a hit are gone, the ring
of the tracker and the wind pumps stand still, and the tool does not kick. The
strays still walk, because the tracker is about movement.

Sound is synthesised here, not taken from the game, and off by default. The
dossier has no data on the original sounds.

## Help added by us

In Waking, when the lit lamp is out of the picture, an arrow at the edge points to
it and the status line says the direction, for example “down and to the right”.
The game has no such arrow in the frames used here; it is the tribute's own, in the colour of
the lamp and not of the display.

## Provisional

- How often the tracker refreshes, and the speed of its ring. Two still images are all there is.
- The strength of a hit: a third of the shield. The one lamp of health per hit is also the tribute's.
- That the refill counts back what is left in the tool. The recording refills from zero.
- Rate and refill of the second tool. Only its twelve places and its red at four are seen.
- What switches on the tracker. In the game it appears after the tool, much later; the cause is not known.
- The waking is shorter: 3 seconds of dark instead of 33, and four lamps to look at instead of the game's guided test. The order is the game's.
- The kinds of crate, how the strays behave, and the start again after falling.
- The lettering of the game is not identified. The tribute draws its own figures and uses a system sans for messages.

## Visual references

- **Live view:** [fiction-os.genar.me/halo-mjolnir-hud](https://fiction-os.genar.me/halo-mjolnir-hud/)
- **Reference frames:** `refs/halo-mjolnir-hud/`
- **Comparisons:** `halo-mjolnir-hud/compare/`

## Sources

robots.txt read on 2026-12-29: store.steampowered.com and archive.org allow
these paths; the hosts that serve the images and the videos have none (404).
Nothing comes from YouTube.

| Files | Source | Used for |
|---|---|---|
| `st_new_night`, `st_new_beach`, `st_classic_multiplayer` | Store page of [Halo: Combat Evolved Anniversary](https://store.steampowered.com/app/1064221/) on Steam: [night](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1064221/ss_237c21c0824571f17ea6e286bfed88e83b0d1ac0.1920x1080.jpg), [beach](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1064221/ss_5b9465f7aa2cb4de67f724ef2bff98407f545a7c.1920x1080.jpg), [classic graphics](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1064221/ss_dcb1d72fa552c8a9e681beea3501d4ad9c0805fa.1920x1080.jpg) | places, shapes, colours |
| `d_*` (D) and `l_*` (L); the number is the second | [Halo Combat Evolved Xbox PAL Gameplay](https://archive.org/details/halo-combat-evolved-xbox-pal-gameplay-full-game-longplay) on archive.org, “Full Demostration” and “Full Game Longplay”. Single frames and short pieces, read at their second | behaviour, times, waking |

- The dossier also cites [David Candland's specification](https://david-candland.squarespace.com/halohud) of a later display (B) and [Halopedia](https://www.halopedia.org/Heads-up_display) (C, text only).

Labels: A- = seen in a frame, with its source; B = production material; C = third parties; I = inference.
