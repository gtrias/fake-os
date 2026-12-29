# SLOOP — tribute to the ship computer of WALL·E (2008)

## Intent

Homage to the screens aboard the cruise ship of *WALL·E* (2008, Andrew
Stanton, Pixar): the bridge, the helm switch, the lifeboat, the chairs, and
what the robots see. Reference dossier: `memory/research/walle-axiom.md`.
Stills: `refs/walle-axiom/`.

The dossier says that names, logo, characters, phrases and sound are
protected. This one is called **SLOOP** (a small sailing boat with one mast), and has its
own emblem, probes (HERON), faces, notices, plant, scenes and lettering.
Composition, proportions, colours and rhythm follow the film.

## Goals / Non-goals / Anti-goals

**Goals:** eight screens, each measured on a still.

| Key | Screen | Dossier | Still |
|---|---|---|---|
| F1 | Bridge: status screen and probe screen | S5, not described | `bluscreens_33` |
| F2 | Helm switch, manual or auto | S6 | `walle-otto03`, `walle-otto04` |
| F3 | Lifeboat board | auxiliary | `walle_0_58_17_full`, `walle-reportcard05` |
| F4 | Chair screen: notices and call | S4 | `walle-socialnetwork01`, `walle-hoverchair08`, `09` |
| F6 | Jump countdown on the dome | not in the dossier | `bluscreens_53` |
| F7 | Visor of a working robot | S2 | `walle_0_39_25_full`, `walle_0_09_27_full`, `walle-duststorm04` |
| F8 | Probe scanner | S3 | `bluscreens_18`, `bluscreens_47` |
| F9 | Sun gauge on the chest | S1 | `bluscreens_28`, `walle-lifeboat08` |

**Non-goals (not built):**

- The bridge clock, the day dial and the floating panels (S5a–S5c), and the
  wall screen that answers questions (S5d): no permitted still shows them.
- The molecules and DNA of the scanner: only described in the dossier.
- The company graphics (S7): they are what must not be copied.
- The autopilot's red view: it is in the stills, not in the dossier.

**Anti-goals:**

- No start-up chime of any computer. The sound is synthesised, off by
  default, and the full gauge plays its own slow stack of fourths.
- No frame of the film on the page or on the sheet: only links to them.

## How to use it

| Screen | Keyboard | Pointer |
|---|---|---|
| Any | `F1`–`F4`, `F6`–`F9` (`F5` still reloads) | tabs |
| Bridge | `←` `→` system, `C` call in a probe, `R` start again | the black plate; each probe |
| Helm | `↑` manual, `↓` auto, `Space` flips | the red block; every key |
| Lifeboat | `S` scuttle, `Space` red button, `T` random tiles, `L` auto helm, `R` reset | the same parts of the board, and each lit tile |
| Chair | `1`–`4` call, `H` hang up, `O` new colour, `Space` screen | faces and notices |
| Jump | `Space` start or hold, `R` reset, arrows move the mark | click the globe |
| Visor | `1` `2` `3` modes, `←` `→` turn, `+` `−` closer or wider, `A` alert | tabs of the visor; drag to turn |
| Scanner | `Enter` scan, arrows aim, `R` again | point and press |
| Gauge | `Space` charge, `D` drain | the glass |

What comes from the film: the thumb on the red block, which darkens three
keys; the button of the lifeboat that stops nothing (C, scifiinterfaces); the
random presses on its board; the screen of the chair that folds into a line,
and the clothes that change colour.

## How it's built

```
walle-axiom/
├── index.html   eight screens, each with its console of commands
├── style.css    sampled colours, 360 px, reduced motion
├── shapes.js    traced board and globe, and the lettering
├── app.js       SVG screens and their behaviour
├── test.js      DOM-stub tests
├── capture.js   captures with headless Chrome; fails on console errors
└── compare/     each still next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside
the folder. A screen is drawn when it is first opened, and nothing runs while
nothing moves.

**Measuring.** Tilted screens were squared before measuring:

- *Lifeboat board:* one homography that makes three dials round at once
  (planet, magenta and plotting disc; mean residual 1.8 % of the radius). The
  sharp close-up at 0:58:17 was then registered onto it.
- *Bridge:* each screen squared by its corners. Its proportion comes from the
  circles on it: three of them give 0.586, 0.589 and 0.590 (height / width).
- *Helm switch:* by the corners of the black panel, with the central key round.
- *Chair:* by its corners. The proportion, 1.7, comes from the one still that
  sees it almost face-on; half of that screen is hidden, so it is mirrored (I).
- Jump, visor and scanner are filmed face-on and were measured directly.

**Tracing.** The tiles around the red button come from a colour threshold on
the corrected close-up; the other panels, from points read on it. The
continents are a threshold of the still, simplified.

**Tests and captures:**

```bash
node walle-axiom/test.js
python3 -m http.server 8741 &
node walle-axiom/capture.js /tmp/sloop            # all states
node walle-axiom/capture.js --probe 360 /tmp/m.png   # 360 px wide
```

## Motion

The gauge warning and the alert blink 1.3 times per second; the film's warning
does about two. With `prefers-reduced-motion` nothing blinks, sweeps or
slides, and each change shows its result at once. The counts still count.

## Provisional

- **All timing** comes from the dossier, which measured it on clips that could
  not be checked here: the bars of the gauge, the 2.64 s of the scan, the fold
  of the chair screen, the change of colour.
- **Bridge** (I): what each circle means, the five systems, the check, and
  probes that come home when called.
- **Helm** (I): what the keys do. The film never says.
- **Lifeboat** (I): count from 20 (the highest number in a still), what
  happens at zero, and the tiles hidden behind a figure. The calm look, with
  plain blue sectors, is described by scifiinterfaces (C).
- **Chair** (I): what each notice does, and the left half of the call screen.
- **Jump** (I): that the lit arc is the time left, on a ring of 40 seconds.
  The still shows a quarter of the ring at 10. Moving the mark is an addition.
- **Visor** (I): what each mode does to the picture, and the rate of charge.
- **Scanner:** the final state (sign = plant) follows the percentages of the
  dossier, taken on a reframed clip. The still only shows the sign fading in.
- **Gauge:** the warning, and the tenth bar: the still shows nine.
- **Colours:** sampled on stills from three different copies of the film.
- **Lettering:** own strokes. The film's fonts are unknown.

## Notes for the dossier

- The upper tab of the visor reads ALLOCATE, not RELOCATE (`walle_0_39_25_full`).
- The PWR bar has two half cells and nine whole ones, not twelve equal
  segments. The first three are orange.
- S6, a gap in the dossier: once in manual, the lit half of the block is the
  upper one, and the three upper keys are dark (`walle-otto04`).
- `bluscreens_33` shows two bridge screens in use: a system diagram with the
  plate UNCHANGED, and a sheet of five probes, one returned with the plant.
- `bluscreens_53` shows a screen that is not in the dossier: the globe with a
  landing mark, a progress ring and the countdown.
- The visor is not a compass: 215 is labelled W, while 38 is NE and 123 is SE.

## Sources

Stills, each site read with its `robots.txt` allowing it:

| Files | Page | Used for |
|---|---|---|
| `walle_0_*_full` | [Typeset in the Future, «WALL·E»](https://typesetinthefuture.com/2018/12/04/walle/) | visor, lifeboat |
| `walle-otto03`, `04` | [scifiinterfaces, «Otto's manual control»](https://scifiinterfaces.com/2014/01/07/ottos-manual-control/) | helm switch |
| `walle-lifeboat06`, `08` | [scifiinterfaces, «The lifeboat controls»](https://scifiinterfaces.com/2014/01/02/the-lifeboat-controls/) | lifeboat, gauge |
| `walle-reportcard05` | [scifiinterfaces, report card](https://scifiinterfaces.com/2014/01/16/5651/) | whole lifeboat board |
| `walle-socialnetwork01`–`03` | [scifiinterfaces, «The hoverchair social network»](https://scifiinterfaces.com/2014/01/14/the-hoverchair-social-network/) | chair |
| `walle-hoverchair08`, `09` | [scifiinterfaces, «The hover chair»](https://scifiinterfaces.com/2014/01/09/the-hover-chair/) | chair |
| `walle-duststorm04` | [scifiinterfaces, «Dust storm alert»](https://scifiinterfaces.com/2013/12/17/dust-storm-alert/) | alert |
| `bluscreens_*` | [bluscreens, «WALL·E (2008)»](http://www.bluscreens.net/wallmiddote.html) | bridge, jump, scanner, gauge |

Not used: the clips of the dossier (YouTube asks for a bot check),
animationscreencaps.com (it refuses the images), and the two bridge boards on
the site of the film's graphics art director (their image host refuses the
download). Those boards are the best further reading on the bridge:
[Mark Cordell Holmes, «Visual storytelling»](https://www.markcordellholmes.com/visual-storytelling).
Who made the graphics:
[Thunderchunky, «Mark Holmes, Pixar graphics guru»](https://www.thunderchunky.co.uk/articles/mark-holmes-pixar-graphics-guru/) (B).

Labels: A- = seen in a still or a clip; B = production material; C = third
parties; I = inference.
