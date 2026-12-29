# RUSTLE — homage to the tracker and terminals of Alien: Isolation (2014)

## Intent

Rebuild the motion tracker, the green terminals and the yellow rewiring console of Alien: Isolation, and give them the use they have in the game: to cross a dark place where something moves. The dossier is `memory/research/alien-isolation-terminals.md`; the frames are in `refs/alien-isolation-terminals/`.

The dossier asks for a homage. Layout, colours and start sequences are measured. The name, the depot, its people, every text, the marks, the plan, the codes and the typefaces are the tribute's. A rustle is the small dry noise of something that moves in the dark.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the tracker, with a real thing to track.
- S2: the desks, with their start, drawers, letters, voice notes, refused and sealed drawers and keypad.
- S3: the breaker board, with a budget that forces a choice.
- S5: the opening, on a worn tape.
- A visit that can be finished the first time, in some three minutes of walking.

**Non-goals**
- S4, the emergency station: it has no screen.
- S6, the access tuner, the map and the door panel.

**Anti-goals**
- The thing is never drawn. `deck.js` has no picture of it.
- No name, text, code, mark or sound of the game or of its franchise.
- The tape look stays in the opening and in the start of the board. The desks start clean, as in the frames.
- It does not repeat `alien/`, which is the ship's computer of the 1979 film.

## The visit

1. Follow the pale bar on the edge of the tracker to the watch room. The desk has the first two figures.
2. Cross the hall to the office. A voice note has the other two. The code opens the stores drawer, and that releases the switch room door.
3. At the board, all nine units are in use. The lift needs four and the lobby door two.
4. Call the lift. It is loud and takes 14 seconds. Stand still, lower the tracker, step in.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Walk, turn | `W` `S` `A` `D` or arrows; `Z` `C` to the side; `Shift` runs | buttons under the picture; drag the picture to turn |
| Tracker up or down | `Space` | Tracker |
| Use what is in front | `E` or `Enter` | Use, or the label on the picture |
| Desk | arrows, `Enter`, `Page Down`, `Esc`; figures on the keypad | drawers, titles, keys, order strip |
| Board | arrows, `Enter`, `Q` `E` for the place, `Esc` | systems, places, order strip |

## How it is made

```
alien-isolation-terminals/
├── index.html   the four screens, controls and help
├── style.css    places and colours, in units of the corrected frames
├── world.js     the plan, the visitor, the thing, the tracker's reading, the power
├── desks.js     what is written on the desks, and how one moves through it
├── tracker.js   the tracker, on a canvas
├── deck.js      the dark deck, a column at a time on a small canvas
├── tape.js      the opening
├── app.js       screens, input, sound
├── pixel.woff, pixel-bold.woff   own typefaces, drawn by compare/font.py
├── test.js      rules, desks, board and whole visits, without a browser
├── capture.js   captures, and two real visits in headless Chrome
└── compare/     each frame beside the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests.

- **The grid of blocks as a test card.** Between its start and its menu, a terminal shows even rows of blocks for a quarter of a second. 148 of their centres give a third degree curve that undoes the angle and the bulge of the glass, with an error of 1.04 px. The camera does not move, so the same curve corrects every other frame. Those pixels are the units of the style sheet.
- **The thing.** It walks to a place, waits, and walks on; what waits is not on the tracker. A noise reaches as many squares as it is loud, along the way one can walk: steps 3.4, running 9, the tracker 2.6 while it reads something, the lift 16. The siren and the fan cover part of it. If it hears the visitor it comes; if it arrives and hears nothing, it goes past.
- **It has to end.** Each time it finds the visitor it hears 30% less. In 16 simulated visits that never stop walking it finds them 1.9 times on average, and 0.3 if they stop when it is near. All of them end.
- **The goal bar** follows the way one can walk, not a straight line through walls.
- **The lamps** lose up to 88% of their light where it stands. It is the only sign of it in the picture.
- **Narrow screens.** Below 760 px a desk is one column with letters of 17.5 px, and the plan of the board goes under the switches.
- **Reduced motion.** No opening, no start sequences, no blinking; the tracker goes up and down at once.

```bash
node alien-isolation-terminals/test.js
node alien-isolation-terminals/capture.js <out-dir> [state ...]
```

## Where each value comes from

| Element | Value | Source |
|---|---|---|
| Cone | 41.2 degrees to each side; spokes at 0 and 21 | FER_tracker, turned 8.7 degrees |
| Arcs | outer 655, inner 628, dashed 490, 328, 190, of a glass of 940 x 833 | FER_tracker |
| Tracker lines, text | `#c0f8c0`, `#6df874` | FER_tracker |
| Tracker glass | `#2f712f` in the middle, `#132d11` in the corner | FER_tracker |
| Raising it | lights only for 0.25 to 0.3 s | E8 360.75 to 361.25 |
| Desk bars, row, letters | `#14bf5e`, `#0c5d31`, `#b6c4aa` | E1 360, corrected |
| Desk glass | `#062204` to `#0d2410` | E1 360 |
| Desk start | 2.25 s, blocks 0.25 s | E1 345.7 to 348.5 |
| Empty message | 0.55 s | E1 407 to 408 |
| Board | `#54544e`, `#f3f3b0`, `#c4ae2c`, on `#f4f4f1` | E8 204, 208 |
| Board start | 0.25, 2.5, 0.25 and 1 s | E8 199 to 203.5 |
| Opening | noise 1 s, ghosts 0.7 s, mark 2.9 s, band 0.4 s, strips 1.8 s | E3 trailer 17.5 to 24, made shorter |

## What the frames add to the dossier

- **The bar of the goal lights before the picture.** At E8 361 the screen is still dark and the bar is there.
- **The tracker shows less when nothing moves.** In the store image without contacts the boxes 1 and 2 and the three labels are missing and the figure has six decimals. In the frames with a contact they are all there. One image is not proof; the tribute does it this way as an inference.
- **The glass of the tracker is not square**: 1.13 wide for 1 high.
- **The desk has four drawers**, and their order changes: PERSONAL is first at E1 360 and second at E24 510.
- **A drawer has two states**: solid pale when the choice is there, and with two pale sides when it is in the titles.
- **What is left and what is used on the board add up to 9** in the frames (0 and 9, 4 and 5).
- The bars of the desk are lighter than in the dossier, `#14bf5e` and not `#08a860`.

## Provisional

- Pace of the dot, reach of the tracker, unit of its figure, meaning of the boxes and labels.
- All sounds. They are synthesised here and off by default.
- The effects of each system of the board.
- The left end of the title bar and the first drawer: in the recordings the camera of the player covers them.

## Visual references

- **Live view:** [fiction-os.genar.me/alien-isolation-terminals](https://fiction-os.genar.me/alien-isolation-terminals/)
- **Reference frames:** `refs/alien-isolation-terminals/`
- **Comparisons:** `alien-isolation-terminals/compare/`

## Sources

robots.txt read on 2026-12-29: archive.org closes only `/control/` and `/report/`; store.steampowered.com allows the page of the game; the hosts of its files, `shared.akamai.steamstatic.com` and `video.akamai.steamstatic.com`, have none (404), and neither has feralinteractive.com. Nothing comes from YouTube.

| Files | Source |
|---|---|
| `FER_tracker`, `FER_hud` | [motion_tracker.jpg](https://www.feralinteractive.com/en/manuals/alienisolation/latest/steam/motion_tracker.jpg), [game_screen.png](https://www.feralinteractive.com/en/manuals/alienisolation/latest/steam/game_screen.png), from the manual of Feral Interactive |
| `SS_214490_tracker`, `SS_282514_tracker`, `SS_282510_tv` | store images: [base game](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/214490/ss_90419f0e549d54138abfeb3c7b78e4b5427afdb0.1920x1080.jpg), [Safe Haven](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/282514/ss_5a5c3e8b2c8e7a1c1209c310ab95a020eb590cd4.1920x1080.jpg), [Last Survivor](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/282510/ss_5913f447083525de6e928b21d9102cf51fce7508.1920x1080.jpg) |
| `TE3_*`; the number is the second | [E3 trailer](https://video.akamai.steamstatic.com/store_trailers/214490/21896/55e5a17d6114f3213c209e1dc68271b27edb4417/1750481001/hls_264_master.m3u8) of the store page, 1080p |
| `E1_*` | [episode 1](https://archive.org/details/alien-isolation-ep-1-co-captin-approves), recorded and uploaded by Notlad, 4K |
| `E8_*` | [episode 8](https://archive.org/details/alien-isolation-ep-8-hes-right-above-me), the same |
| `E24_*` | [episode 24](https://archive.org/details/alien-isolation-ep-24-a-server-farm-friend), the same |

Single frames were read from the recordings, not the whole files.

- GamesRadar, [Why detail is king in Alien: Isolation](https://www.gamesradar.com/why-detail-king-alien-isolation/); PC Gamer, [The making of Alien: Isolation](https://www.pcgamer.com/the-making-of-horror-masterpiece-alien-isolation-it-was-a-giddy-exhausting-intense-time/); TechRadar, [The technology of fear](https://www.techradar.com/news/gaming/the-technology-of-fear-how-alien-isolation-will-scare-you-back-to-the-1970s-1267946) (B, read by the dossier).

Labels: A- = seen in a frame, with its source; B = official material or the makers' own words; C = press; I = inference.
