# LONGHAND — homage to the aircraft tablet of Mission: Impossible – Rogue Nation (2015)

## Intent

Rebuild the tablet that works a transport aircraft from outside, and turn its purpose round: the crew asks for help, and somebody on the ground lends a hand. The reference dossier is `memory/research/mi-rogue-nation-a400m.md`. The frames are in `refs/mi-rogue-nation-a400m/`.

It is a homage. Places, proportions and colours come from the pictures. The name, the aircraft, the crew, the cargo, every text and every sound are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**

| View | Dossier | Frame |
|---|---|---|
| Fuel pumps: the aircraft from below | S1, state 1 | `M_003` |
| Hydraulics: from above, behind a wing | S1, state 2 | `M_004` |
| Power bus: the nose, and a word across it | S1, state 3 | `M_016` |
| Rear hatches: the ramp | S1, state 4 | `M_017` |
| Rear hatches: the pins beside the door | S1, state 5 | `M_018` |
| Cold ring, from the side and from above | S2 | `M_014`, `M_013` |

**Non-goals**
- The tablet as an object, its reflections and its green cast in the film.
- A real aircraft. The systems are simple rules.

**Anti-goals**
- No name, sign, logo or Russian text of the film in the interface. `test.js` looks for them.
- No attack and no trick: nothing works before the crew opens the line.
- The nine monitors of the dossier's S3, which follow people's calls.
- No way to lose, and no score.

## The call

| Step | What the visitor does | The rule |
|---|---|---|
| Fuel | pump 3 off, bypass open, slider to the white mark | in that order |
| Hydraulics | opens three valves, moves one slider | the right side as the left |
| Power | asks the captain, closes three breakers | only the ones read out |
| Ramp | raises it with two jacks, four steps each | neither may lead by more than two |
| Pins | drives six pins | corners first |
| Ring | opens six valves | after each one, the one straight across |

A wrong order says why it is wrong, and changes nothing. The clock starts at 12:00. Below 1:30 the captain flies one more round, which gives six minutes.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next step, on a fresh page | `Tab`, `Enter` | button |
| Another system | `1` to `5`, or arrows and `Enter` on the tabs | tab |
| Sliders | left and right | drag |
| Find a control from the aircraft | | mark on the aircraft |
| Turn the aircraft | arrows on the picture, `0` to go back | drag, double click to go back |
| Ring from above or the side | `V` | button |
| Aircraft, cold ring | `F1`, `F2` | tabs in the bar |

## How it's built

```
mi-rogue-nation-a400m/
├── index.html    # The tablet, the ring, the line with the crew
├── style.css     # One unit is one pixel of the frames; another order on a narrow window
├── fonts.css     # One open face, embedded (made by fonts.py, licence in OFL.txt)
├── mission.js    # The call: steps, answers, clock; no picture
├── plane.js      # The aircraft as nets of points, its pipes, the cameras
├── xray.js       # Lines and faces as light, and the way between two cameras
├── scene.js      # Large picture, front view, plan, pump, bench of switches
├── ring.js       # The cold ring in both arrangements
├── app.js        # Panel, windows, marks, keys, pointer, time, sound
├── test.js       # The call by its rules, then one visit in headless Chrome
├── capture.js    # States, comparisons, and a first visit with real keys
└── compare/      # Frame and tribute side by side
```

- **One aircraft, six cameras.** Hubs, wing tips, edges and outlines were measured on the frames. The plan in the third window gave the lengths. A least squares fit then found the heights and, for each frame, where the camera is, how it is turned and its lens. In the two wide views most of the points fall within eight pixels of the frame, and the worst are off by about seventeen. The nose and the ramp were fitted from fewer points and are looser.
- **The front view is not one true picture.** Its body is too narrow for its engines, so body, wheels and tail are moved.
- **Light, not surfaces.** Faces are brighter where they turn away from the eye, and everything adds up, as in the frames. Nothing is sorted by depth.
- **The ring** of the side view is a torus without perspective: both ellipses of the frame give a radius of 217, a tube of 57 and a tilt of 27.7 degrees. Its hole is 22 pixels higher than that, and is moved.
- **Canvas 2D, no WebGL.** The large picture is drawn again only when the camera, the ramp or the pins change. While it moves it has fewer lines and no faces. If pictures are slow, they get fewer points. At rest nothing is drawn.
- **Less motion:** the camera jumps, and nothing blinks.

Colours and labels: see the [sheet](mi-rogue-nation-a400m.html).

## Test

`node mi-rogue-nation-a400m/test.js` (needs Chrome; `--rules` for the part without it). A visitor who follows the sentences, wrong orders at each step, and a visitor who only waits. Then one visit in Chrome: the first `Tab` and `Enter`, the focus after each change of the panel, colours and marks at measured places, the ring from both sides, the turn of the aircraft, 360 px and reduced motion.

Captures: `node mi-rogue-nation-a400m/capture.js <out-dir> [state …] [--narrow]`, `--compare`, or `--play` for a whole visit in real time.

## What still differs from the frames

- The aircraft is our own model, with fewer and more regular lines. The frames have joints, hatches, flaps and a wheel house in more detail.
- Nose: the frame has a tangle of soft, blurred cables and sees part of a wing and an engine at the top. Here there are fewer cables, with harder edges, and the wing falls outside the picture. The three yellow boxes are flatter.
- Ramp: our panel is less curved at its front edge, and the body beside it has fewer lines.
- Front view: rounder body, thinner blades, no cockpit frames.
- The third window has a simpler pump, and a drawn bench of switches where the frame has something like a photograph.
- The second window lists what was done, where the frame has false code.
- English titles are shorter than the Russian ones.
- The ring has the same panels, with other contents, and one button that the frames do not have.
- Below the tablet there is one line for the crew and the clock.
