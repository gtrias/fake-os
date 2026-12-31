# TAILORBIRD — homage to the microscope console of No Time to Die (2021)

## Intent

Rebuild the microscope console of the island laboratory: a blue-green disc on nearly black, code that climbs beside it, and an orange circuit. The reference dossier is `memory/research/no-time-to-die-lab.md`. The frames are in `refs/no-time-to-die-lab/`.

It is a homage. Places, proportions, colours and part of the movement are measured on design frames of the studio that made the screens. The name, the texts, the code, the pictures in the discs and the sounds are the tribute's.

The film uses this machine for a weapon. Here it is the opposite: 313 tiny menders repair something small, and the visitor finds the one that is out of step.

## Goals / Non-goals / Anti-goals

**Goals**

| Screen | Dossier | Frames |
|---|---|---|
| Zoom | S1c | `Bond-NTTD-03-2.jpg`, `Bond-NTTD-03.gif`, and the shot `…Obruchevs-Lab-00.jpg` |
| Cleaning | S1a | `Bond-NTTD-01-2.jpg`, `Bond-NTTD-01.gif` |
| Check | S1b | `Bond-NTTD-04-2.jpg`, `Bond-NTTD-04.gif` |
| Valves | S2 | `Bond-NTTD-02-2.jpg`, `Bond-NTTD-02-1.gif` |
| Thread | S3 | `Bond-NTTD-05-2.jpg`, the only one |
| Tanks | S4 | `Bond-NTTD-06-2.jpg`, the only one |

**Non-goals**
- The laboratory of the first part of the film. It is white and orange, another design.
- The grey films of the machines on the same page of the studio.

**Anti-goals**
- No name, label, title, code, person or logo of the film in the interface. `test.js` looks for them.
- No picture of the film as a texture. Clouds are noise, menders and patients are drawn.
- No weapon, no poison, nobody who is watched.
- No dead end: a wrong block, a wrong mark and a failed trial are explained, and the work goes on.

## The work

| Step | Screen | What the visitor does |
|---|---|---|
| Focus | Zoom | turns the focus until the menders are sharp |
| Block | Zoom | finds, among five blocks, the one where a mender moves while the others rest |
| Wash | Cleaning | washes dust and hairs away |
| Lamp | Cleaning | sets the lamp to the beat of the swarm: rings and menders stand still |
| Mark | Cleaning | puts the cross on the one that still moves |
| Who | Check | reads the list and says who has to change (not asked for the first patient) |
| Dial | Check | turns the dial until its shadows close |
| Trial, writing | Check | `SIM`, then `PROGRAMMING` |
| Home | Tanks | sends the menders home and opens the next tank |

| Patient | Swarm, one (beats a second) | Why the one is out of step |
|---|---|---|
| Bumblebee wing | 2.4, 1.9 | it is late |
| Date seed | 1.8, 1.2 | no current: the valves must lead it to its block |
| Letter, 1911 | 3.1, 2.3 | it carries glass wool: the thread needs three other pieces |
| Swift egg | 2.9, 4.1 | it is right: it follows the heart under the shell, and the other 312 have to change |

## Controls

| Action | Key | Pointer |
|---|---|---|
| Main action | `Tab` once, `Enter` | the orange button |
| Focus, lamp, dial | arrows | slider; drag or wheel on the picture; halves of the rings; turn the dial |
| Block | arrows | the labels at the left |
| Cross | arrows, with `Shift` larger steps | click in the disc |
| Who | buttons | `P1`, `P2` |
| Valves | buttons | the three valves |
| Screens | `1` to `6` | the bar |
| Hold the picture | `H` | the bar |

## How it's built

```
no-time-to-die-lab/
├── index.html    # The bar, the sentence with its buttons, six empty screens
├── fonts.css     # Subsets of two typefaces, embedded
├── style.css     # Colours; pieces in place, or in a flow on a narrow window
├── core.js       # Patients, steps, beats, valves and thread; no picture, no clock
├── scope.js      # The pictures in the discs, on canvas, each a function of the time
├── screens.js    # Six screens as SVG pieces, in units of the frame (1568 x 882)
├── app.js        # Keys, pointer, time, sound, drawing
├── test.js       # Four patients by the rules, then one visit in headless Chrome
├── capture.js    # States, comparisons, and a whole visit with real keys
└── compare/      # Frame at the left, tribute at the right
```

- The frames are seen from the front, so there is no perspective to correct. All six share 16:9, and every number in `screens.js` is a position on the frame at 1568 x 882.
- The time moves in steps of 0.04 s, as in the animations. When nothing moves, nothing is drawn.
- The discs start at half resolution and grow while pictures come in time. One picture later than 0.4 s puts them at a quarter.
- With `prefers-reduced-motion`, or with `Hold`, the discs stand still and show trails instead: the one swims against the others, and leaves a white mark in the washed picture.

Test: `node no-time-to-die-lab/test.js` (`--rules` for the part without Chrome).
Captures: `node no-time-to-die-lab/capture.js <out-dir> [state …]`, `--compare`, `--play`.

## What the frames say

- The zoom is the only one of the six that a shot of the film shows, on a monitor at an angle. The labels at the left stand in two columns there and in one on the front frame.
- The code climbs one line every 0.24 s (dossier, difference between pictures).
- The orange stays about 1.1 s on each valve and passes on with about 0.25 s of overlap (dossier).
- On the zoom the lit labels are 345, 667, 728, 123 and 264, the others are dim. The tribute uses this for the five blocks to look at.
- The cleaning frame says x34K, the other two X22K.

## Provisional

- The frames are from August 2020, before the film came out. They may be design versions.
- The order of the screens and what makes them change. No source says it.
- What each control does. No frame shows anybody using it.
- The beats, the wash (2.6 s), the trial (3.2 s) and the 14 lines of the writing.
- Both typefaces: chosen by comparing the letters. The figure 0 of Space Mono is drawn as an O, as on the frames.
- The sharp view of the zoom, the needle in the check and the six marks on the lower rings: not on the frames.
- The blurred shapes, specks and lights are generated, so they never lie as on the frames.

## Visual references

- **Live view:** [fiction-os.genar.me/no-time-to-die-lab](https://fiction-os.genar.me/no-time-to-die-lab/)
- **Reference frames:** `refs/no-time-to-die-lab/`
- **Comparisons:** `no-time-to-die-lab/compare/`

## Sources

- Dossier: `memory/research/no-time-to-die-lab.md`
- Territory Studio, [project page of the film](https://territorystudio.com/project/bond-no-time-to-die/). Its robots.txt allows all agents; read on 2026-12-29 before the download. The files are under `https://territorystudio.com/wp-content/uploads/2020/08/`, and the shot of the film under `…/2021/06/`. Of each animation, `refs/` keeps a sheet of twelve pictures (`…_frames.jpg`), not the file of 8 MB.
- Typefaces: [Bai Jamjuree](https://github.com/cadsondemak/Bai-Jamjuree) and [Space Mono](https://github.com/googlefonts/spacemono), SIL Open Font License
- Labels: A- = seen in a frame without film time; B = production material; C = third parties; I = inference
