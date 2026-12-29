# WANDERLARK — homage to the passenger panel of Electric Dreams: Impossible Planet (2017)

## Intent

A cheap tour ship has a panel in each cabin: pale cyan, blue buttons, yellow adverts that never stop. It sells a view. The tribute keeps that screen and lets you find out how much of the view is there. The reference dossier is `memory/research/electric-dreams-astral.md`. The reference frames are in `refs/electric-dreams-astral/`.

It is a homage. Layout, curves, colours and type are measured on design frames. The company, the ship, its bird, the wordmarks, the places, the people, the story and all texts are the tribute's.

## Goals / Non-goals / Anti-goals

- **Goals:** the seven passenger screens that have a frame: welcome, menu, route, arrival, call, planet card and star map. All ten buttons of the menu do something. A visit has a question, a way to look for the answer, and an end.
- **Non-goals:** the dark panel of the crew, the vision room, the robot (it has no screen), and submenus that no frame shows. `TEMPERATURE`, `LIGHTS` and `ASSISTANCE` answer in a box on the menu.
- **Anti-goals:** a trick on an old man. Nobody is punished for a kind lie, and nobody is laughed at for believing it.

## The visit

You are in cabin C14 of the Wanderlark, twelve minutes from the Lantern Veil. Osgood Tarn, in C15, took a cabin without a window. He saw the Veil once, 52 years ago, and asks whether it is as bright as it was.

1. **Route information:** fly the route, or pull the ship along it. It turns round at 21 parsecs. The Veil is at 412.
2. **View map:** turn the years. The last star of the Veil went out in 2611.
3. **Planet information:** the window. Put out the lights, and the colours go with them.
4. **What is left:** a grey cloud and, in one of the rings, a star two years old.
5. **Make call:** you can tell Osgood only what you have noticed. You can also tell him that it is as bright as he remembers. He remembers what you said before.

There are three ends. Osgood sleeps well with the view he had. Or he knows, and tells you about the mail boat. Or he comes to your window, with the lights out, and the two of you name the star. The panel uses that name from then on.

## Controls

| Action | Keyboard | Pointer |
|---|---|---|
| The next useful thing | `Enter` | the button |
| Go from control to control | `Tab`, or arrows to the nearest button | |
| Back to the menu | `Esc` | `< MENU` in the head |
| Move the ship | arrows, `Page Up/Down`, `Home`, `End` on the ship | drag it, or `FLY THE ROUTE` |
| Turn the years | arrows on the slider | the slider, or `TURN THE YEARS` |
| Lights, air, screen effects, larger text | `LHT`, `AIR`, `SET`, `MAG` in the head | the same |

## How it's built

```
electric-dreams-astral/
├── index.html    # The bar and the empty parts of the panel
├── style.css     # One length, --u, is one pixel of the frames; the narrow page; the embedded font
├── story.js      # What is true, what is noticed, what can be said, the three ends; no page
├── shapes.js     # Traced curves, bird, wordmarks, icons, plan, and the two pictures in the window
├── app.js        # The screens, keys, pointer, clock and sound
├── test.js       # Rules in node, then the page in headless Chrome
├── capture.js    # The screens at the size of the frames, and pages at other sizes
└── compare/      # Frame and tribute side by side, compare.py, and how it was measured
```

- **Frame pixels.** Everything in the panel is placed with the numbers read on the frames. The window sets only the scale.
- **Two pictures in one window.** The true sky is painted once. The curtains of colour lie over it, and their opacity follows the cabin lights.
- **No WebGL and no picture loop.** The page is HTML and SVG. The adverts stop half a minute after the last touch; then only the clock changes, once a second.
- **Narrow or low windows** get the same parts one under the other. The tour map can be moved sideways there.
- **`prefers-reduced-motion`:** the adverts stand still, screens change at once, the ship and the years jump to where they were going.
- **Focus:** a fresh page has the focus on the panel. The first `Enter` begins, the first `Tab` goes to that same button. When a button goes away, the focus goes to the next action.
- **Type:** Space Mono (SIL Open Font License 1.1), a subset inside `style.css`.

## Checks

```sh
node electric-dreams-astral/test.js
node electric-dreams-astral/capture.js <folder>
python3 electric-dreams-astral/compare/compare.py <folder>
```

## What the frames add to the dossier

- The panel is pulled out at the corners: its sides bend inwards, not outwards. Left edge: x 78, 87 and 77 of 1600 from top to bottom (B).
- The type is Space Mono, or a face that cannot be told from it at this size (I, from nine faces laid next to the frame).
- In `L_007` the route goes past the ring of the destination and does not touch it (B). The story of the tribute starts there.
- The small cells `AIR`, `LHT`, `SET` and `MAG` change between light and dark from frame to frame (B): `LHT` is dark in `L_0013`, `SET` and `MAG` in `L_0026`. Here they are switches.

## Provisional

- All movement and all times. There was no permitted clip: the speed of the adverts, the change of screen and the log-in are ours.
- Which button opens which screen. No frame shows it.
- Which of the two menus is in the episode. The tribute follows `L_0013`.
- What `AIR`, `LHT`, `SET` and `MAG` mean.
- Whether the bent edges, the ghost of the head and the colour fringes belong to the panel or to the studio's presentation. `SET` turns the fringes off.
- All sounds.

## What still differs

- `L_0027` and `L_0029` come from a narrower panel (about 3:2) with the head of the crew. Here all screens are on the wide one, so these two are drawn at 0.93 of their size with more room at the sides.
- The frames are blurred towards the edges and have stronger colour fringes, dust and stains. Ours are weaker, so that small text can be read.
- The head is less bent at the right end, and the bar code is regular.
- The second line of adverts is cyan in `L_007` and yellow in `L_0026`. Here it is always yellow.
- `L_0018` has a globe, small gauges round it and a pad of four arrows. Here there is a round window with lamps, and no pad.
- `L_0029` has pale second copies of its orbits. Ours has one of each, and a slider for the years.
- A `< MENU` cell, the box of notices and the visitor's note under the panel are not in any frame.

## Sources

- Dossier: `memory/research/electric-dreams-astral.md`
- Frames: Territory Studio, [Electric Dreams](https://territorystudio.com/project/electric-dreams/). Each file is `https://territorystudio.com/wp-content/uploads/2018/08/Territory_Studio_ScreenGFX_Electric_Dreams_<name>.jpg`, with the name that it has in `refs/`. The robots.txt was read first (2026-12-29): it allows these paths.
- Type: [Space Mono](https://fonts.google.com/specimen/Space+Mono), © 2016 The Space Mono Project Authors, SIL Open Font License 1.1
- Labels: B = production material; I = inference
