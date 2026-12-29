# NIGHTJAR — homage to the flight screens of the Owlship in Watchmen (2019)

## Intent

Rebuild the screen in the middle of the airship's steering wheel, with its two modes, and give it something to steer: a slow, round, silent airship over a drowned town at night, with one lamp. The dossier is `memory/research/watchmen-owlship.md`; the frames are in `refs/watchmen-owlship/`.

The dossier asks for a homage. Places, proportions, colours and times are measured on the designs that the studio published. The name, the codes, the map, the town, the people and all texts are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the screen of the wheel in both modes, traced and laid over the design.
- S2, the lines on the window, which build themselves; S3, five more screens: chart, heat glass, dials, fans, tools.
- A change of mode that needs no key: it follows what the hand does with the wheel.
- A night with an end that a first visit can reach, by keyboard, mouse or touch.

**Non-goals**
- The wide sheet of the whole front panel.
- The other machines on the same project page: they are not on the ship.

**Anti-goals**
- No name, code, emblem or place of the work in the interface. `test.js` looks for them.
- No weapons and no masks. The screen with three weapons became three tools.
- Nobody can be lost, no countdown. The number of trips is the only measure.
- No filmed frame on the site.

## The night

1. **Cast off** from Kiln Hill. Three calls have come in; three more follow after the first landing.
2. **Push** the wheel to go. The red mark on the upper arc says where to turn; RANGE says how far.
3. **Pull** until the ship stands. The second screen comes, and the wheel turns the lamp.
4. Look for the mark that the caller has described, or **sound the horn**: who is within 170 m answers with a light.
5. Rest the lamp on the people, lower the basket, and keep them in the light while the wind pulls at it.
6. Bring them to the lanterns. Twelve people, groups of 3, 1, 2, 2, 1 and 3, four seats: three trips are the fewest. The nearest roof first costs a fourth.

On the second trip one fan stops. It starts again on the screen Fans; without that the ship is only slower.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next step: cast off, basket, landing | `Enter` | main button |
| Push, pull, turn | arrows or `W` `A` `S` `D` | hold a button, or pull at the wheel |
| Lamp, when the ship stands | the same | press a place in the window |
| Horn | `H` | Horn, or HAIL.1 on the screen |
| Next goal | `C` | the list, or the bar CALL on the screen |
| Wheel, Window, Chart, Heat, Dials, Fans, Tools | `1` to `7` | tabs in the bar |
| Key of the open screen: lamp width, chart, colours, fan | `X` | third button |
| Position in words, pause, sound | `T`, `P`, `M` | buttons |

## How it's built

```
watchmen-owlship/
├── index.html      # The bar, the canvases, the words, the controls
├── style.css       # The cabin; another order on a narrow screen
├── fonts.css       # Made by fonts.py: three weights of Saira, embedded
├── town.js         # Roofs, trees, the hill, the six groups; no page
├── flight.js       # Ship, wheel, lamp, wind, people; no page
├── story.js        # Every word; no page
├── pen.js          # Lines, arcs, spaced letters and the halo, on a canvas
├── wheel.js        # S1, both modes
├── dials.js        # Round instruments, and S2
├── monitors.js     # S3: chart, heat glass, dials, fans, tools
├── night.js        # The window, in WebGL; and the same in thin lines
├── sound.js        # Own synthesis, off by default
├── app.js          # Hands, views, clock, pictures
├── pilot.js        # A pilot for the test and the captures; the page does not load it
├── test.js, capture.js
└── compare/        # Design and build, side by side and one over the other
```

- **Pixels of the design.** Every screen is drawn in the coordinates of its frame, 1148 × 646 for S1 and 1920 × 1080 for the others. The pen fits them to any canvas.
- **One centre.** Circles fitted to the lit pixels of the first picture show that all arcs of the flight mode share the centre (573.6, 323.4), with radii 341, 284.7 and 89.4, and errors under 0.3 px.
- **Rings.** The segments of the round instruments were read on polar pictures of the frames.
- **Halo.** The picture is copied twice into small canvases and laid over itself where it is brighter. Filled keys keep their grey.
- **Two ways of flying.** `flight.js` has one wheel and two modes. When the lamp is at the end of its reach, the ship follows it.
- **The window.** Sky, the town upside down, the water over it, the town, lights and rain. The light in the air is worked out from the nearest point between the look and the axis of the lamp.
- **Pace.** The window starts at .35 of its size and grows while its pictures take less than 20 ms. One above 400 ms halves it at once; when even the smallest is too slow, thin lines take over. After a slow picture the page rests as long as the picture took, and a key ends that rest. When nothing moves, nothing is drawn. After a minute without hands the ship waits.
- **Focus.** The main button is always the same element, so the focus stays on the next action.
- **`prefers-reduced-motion`:** no blinking word, no rain, no building of lines, no lean of the window. The wheel still turns, because it is the control.

## Test

```sh
node watchmen-owlship/test.js            # everything
node watchmen-owlship/test.js --rules    # only the flight and the words
node watchmen-owlship/capture.js <dir>   # every screen in the state of its frame; then compare/compare.py <dir>
node watchmen-owlship/capture.js <dir> --page
node watchmen-owlship/capture.js <dir> --visit   # a whole night with real keys, in real time
```

## What the frames add to the dossier

- All marks at the sides turn with the wings, the thin ones too. The arcs stand still.
- The right square of the wings stands 9 px farther out than the left one.
- S2 has six large lamps, three on each side. That is why the tribute has six roofs.
- One of the two stills of the series shows screen C on a curved monitor.

## Provisional

- No permitted shot shows S1 in the series. The loops are called generic by the studio.
- The wheel round the screen, the change of mode and the meaning of every number.
- The typeface.

## What still differs from the design

- Codes, words and numbers, on purpose. The large word has eight letters, not nine.
- The chart is another map: the flooded land fills more of it, and roofs and calls are drawn on it.
- Three tools in the place of three weapons, a lift fan in the place of the engine. The fan has fewer parts.
- The lines and halos of the design have the grain of a GIF; here they are clean, and the outer halo is a little weaker.
- Small letters are slightly wider than in the design.
- In the ship, screens stand in a cabin that is the tribute's own. In the two stills of the series the light is much darker and blue.

## Sources

- Territory Studio, project page with the loops, the sheet and the stills: <https://territorystudio.com/project/watchmen/>. Its robots.txt was read first (2026-12-29); it closes only one internal file. The files were fetched one by one, with a user agent that names this project's AI agent.
- Saira, by Omnibus-Type, SIL Open Font License 1.1: <https://github.com/google/fonts/tree/main/ofl/saira>.
- Not used: film-grab.com, scifiinterfaces.com and interfaceingame.com, which refuse our reader. Nothing was downloaded from YouTube.
