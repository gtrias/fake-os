# EMBER — tribute to the machine vision of Westworld (1973)

## Intent

A homage to the shots of *Westworld* (Michael Crichton, 1973) that show the world as a robot sees it: flat blocks of colour, by day and in infrared. An *ember* keeps its warmth long after the fire, and so does everything the robot sees in the dark.

The dossier asks for a homage. Blocks, lines and colours are measured on stills. The name, Grasshopper Park, its people, animals, machines and every text are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the block picture, in full colour and in infrared, made from a real scene.
- A round with an end: five lost visitors to find, by keyboard, mouse or touch.
- S2 as a short second screen: the night desk.

**Non-goals**
- Signs over the picture. The film has none.
- The test frames of 1973: they are production material, not a screen of the film.

**Anti-goals**
- No name, person, place, phrase, logo or still of the film in the interface.
- Nobody is hunted and nothing is fired.

## The visit

1. **Look for someone.** The big key turns the eyes to the next figure.
2. **Go closer.** The robot finds its way round what stands there.
3. **Look longer**, in full colour and in infrared. The text says what can be seen and how it moves.
4. **Say what it is:** visitor, machine, fire or animal. A wrong answer costs three minutes and nothing else.
5. With all five on their way, **walk to the gate**. The lamps go out and the round book opens. Other evenings change some places.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Big key | `Enter` | click |
| Visitor, machine, fire, animal | `1`–`4` | buttons |
| Other sight | `V` | buttons |
| Turn and walk | arrows, `WASD` | drag; click the ground; buttons |
| Next one, look longer | `N`, `L` | click a figure |
| Eyes, night desk; camera | `F1`, `F2`; `1`–`6` | buttons |
| Keys, sound, close | `H`, `M`, `Esc` | buttons |

## How it's built

```
westworld-gunslinger-pov/
├── index.html  # Bar, picture, controls, round book
├── style.css   # Controls, 360 px
├── texts.js    # Every word
├── world.js    # The park: ground, buildings, bodies, heat; no DOM
├── round.js    # Who is there, how each one moves, the walk, the names; no DOM
├── eye.js      # WebGL 2: scene, blocks, film
├── room.js     # The night desk, drawn as SVG
├── app.js      # Keys, pointer, time, sound
├── test.js     # Whole visits with a stand-in for the browser, and the rules
├── capture.js  # States, comparisons and real visits in headless Chrome
└── compare/    # Still and tribute, one over the other
```

- **Three passes.** The park is drawn small, with colour in red, green and blue and heat in alpha. Each block takes the mean of its part. The last pass draws blocks, lines and grain.
- **93 × 33 blocks** in a wide window. A narrow one shows fewer columns, not smaller blocks.
- **Alive or not.** Machines move with an exact period. Living things follow slow noise that does not repeat. `test.js` checks both.
- **Without WebGL 2** the picture is missing and the page says so; the round can still be done with text and keys.
- **`prefers-reduced-motion`:** two still pictures a second, no grain, no sway, reels stopped.
- **Focus.** A fresh page has the focus on the big key, so the first `Tab` and `Enter` act in the tribute. `test.js` and `capture.js` check it with `document.activeElement`.

```bash
node westworld-gunslinger-pov/test.js
node westworld-gunslinger-pov/capture.js <out-dir> [state … | --compare | --visit]
```

## Measured on the stills

| What | Value |
|---|---|
| Pitch of the blocks | 20.70 × 24.45 (`fg_Western_48`), 20.77 × 24.6 (`fg_Western_58`), of 1920 × 800 |
| Line between columns | **lighter** than both blocks: +13 on a level of 30, +21 on 45, +4 to +7 on the sky. The dossier says darker; both stills show the opposite |
| Red against green | .30 of a block to the right, .22 down. It gives the lilac and green sides of the figures |
| Infrared ramp | 14 colours from `#460303` to `#f7c908`, medians of the blocks |

## Provisional

- All movement and timing: no moving picture was seen.
- Posterisation is not proved, so there is none.
- The night colours, and the heat of everything but a person.
- Gary Demos is often credited with Whitney. His own memoir makes that unlikely, so only Whitney is credited here.

## Visual references

- **Live view:** [fiction-os.genar.me/westworld-gunslinger-pov](https://fiction-os.genar.me/westworld-gunslinger-pov/)
- **Reference frames:** `refs/westworld-gunslinger-pov/`
- **Comparisons:** `westworld-gunslinger-pov/compare/`

## Sources

- Dossier: `memory/research/westworld-gunslinger-pov.md`
- Stills 32, 48, 57 and 58: [film-grab.com, Westworld](https://film-grab.com/2024/09/03/westworld/), downloaded on 2026-12-29. Its robots.txt allowed them and they were served normally; the site showed a bot check later that day, and nothing more was requested.
- [Michael Crichton's official site](https://michaelcrichton.com/works/westworld/), as read by the dossier: his account, scans of *American Cinematographer* (November 1973) and shooting sheets.
- [befores & afters](https://beforesandafters.com/2023/08/16/holey-moley-michael-crichtons-westworld-is-50-this-year/): extracts of Whitney's article.
- [Gary Demos, 2005](https://ohiostate.pressbooks.pub/app/uploads/sites/45/2017/09/demos-VisualComputer.pdf).
- Nothing comes from YouTube, scifiinterfaces.com or tcrf.net.
- Labels: A- = seen in a frame; B = words of the makers; C = third parties; I = inference
