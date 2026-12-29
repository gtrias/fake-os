# ARGILA — tribute to the behaviour tablet and the control room of Westworld, season 1 (2016)

## Intent

Homage to three screens of *Westworld*, season 1 (2016, Jonathan Nolan and Lisa
Joy): the folding tablet that holds the character of an artificial person, the
tablet used in the field, and the control room. The screen graphics are by
Chris Kieffer, who explains them in an interview of 2017 (B). Reference
dossier: `memory/research/westworld-delos.md`. Frames: `refs/westworld-delos/`.

The dossier asks for a homage. This one is called **ARGILA** (clay, in
Catalan). It has its own land (Terrabruna), five people, 120 traits, emblem,
pictograms and texts. Composition, proportions and colours follow the series.

## Goals / Non-goals / Anti-goals

**Goals:**

| Key | Screen | Dossier | Frame |
|---|---|---|---|
| F1 | Profile: wheel, five columns, header, boxes, radar | S1 | `ss027_layers` |
| F2 | Handset: map, menu, call, weak line | S2 | `ss010` |
| F2 | Handset: contour map of a sector | S2 | `ss021` |
| F3 | Watch room: relief and console | S3 | `ss007`, `ss012` |

The main interaction: turn one trait up or down, see the wheel, the columns and
the radar follow, upload it, hear the person answer, and undo it.

**Non-goals (not built):**

- S4: the head scan (`ss008`), the code graph (`ss009`) and the hexagonal
  keyboard (`ss004`). Stills exist. The full body scanner was only found on
  YouTube.
- S5, the dialogue tree that predicts speech: no permitted still shows it.

**Anti-goals:**

- No name, logo, person, number, phrase or trait name of the series in the
  interface.
- No timing presented as measured.
- No requests, dependencies or build step.

## How it's built

```
westworld-delos/
├── index.html      # Three views and the controls under them
├── style.css       # Page and layout; the panels share the flat coordinates
├── shapes.js       # Measured data: traits in wheel order, values, traced contours
├── people.js       # People, questions, answers
├── app.js          # State, drawings (SVG and canvas), keys, pointer, sound
├── test.js         # The page's scripts on a DOM stub
├── capture.js      # Captures and real runs with headless Chrome via CDP
├── round.woff2     # Montserrat, subset (round-OFL.txt)
├── sign-*.woff2    # Barlow, subset (sign-OFL.txt)
└── compare/        # Frame and build side by side
```

- **Tablet:** the still shows it at an angle, and the sheet of layers under it
  shows the same graphics flat, 170 px wide. Eleven pairs of points give the
  homography; they agree within 1.2 px. All of S1 is drawn in the coordinates
  of that flat layer, times eight (1365 x 1100).
- **Wheel:** sampled around the centre of the squared still. The dots repeat
  exactly 60 times on each ring, starting at 4.74 degrees. The bar beside each
  name was measured outwards; four units are one point of the scale.
- **Radar:** the corners of its shape were read on its layer. Its 20 traits sit
  on the slots of the wheel with the nearest length.
- **Handset:** squared on the frame of the map. Its height is the one that
  makes the locator ring a circle. The contours are traced over that picture.
- **Sector map:** the outline is traced and laid flat. The distance to it, bent
  by noise, gives the height, and marching squares give the lines. That is why
  tilt, turn, rise, pan and zoom work.
- **Room:** traced on the still. The console is drawn flat, once, and laid on
  its place in the room by two homographies, so both copies always agree.
- **Answers:** for each question, the trait furthest from 10 answers. The five
  main ones weigh 1.6 times, the last one changed three times.
- **`prefers-reduced-motion`:** values jump, nobody walks on the relief, and
  the warning does not blink.
- **Narrow screens:** the panels stack. A window follows the chosen trait at a
  readable size, and the console breaks into three rows.

**Controls:**

| Screen | Action | Key | Pointer |
|---|---|---|---|
| Profile | Choose a trait | `←` `→`, `O` other ring, `1`–`5` | a name, a column, the list |
| | Change it | `↑` `↓` | drag the name outwards, drag the column, the slider |
| | Upload, cancel, undo | `Enter`, `Esc`, `Z` | buttons, on the glass too |
| | Radar, next question, next person | `R`, `Q`, `P` | buttons, on the glass too |
| Handset | Menu, then call | `Enter` | the mark on the map |
| | Hold, hang up, who answers | `H`, `E`, `T` | buttons on the glass |
| | Ground: move, zoom, turn, tilt, sector | arrows, `+` `-`, `[` `]`, `I` `K`, `S` | drag, buttons on the glass |
| Watch room | Turn the relief, hour | `←` `→`, `↑` `↓` | drag the relief, the ring with dots |
| | Follow a person, closer, profile | `1`–`5`, `C`, `Enter` | the console |
| All | Screens, sound | `F1` `F2` `F3`, `M` | tabs |

```bash
node westworld-delos/test.js
node westworld-delos/capture.js <out-dir> [state ...]
```

## What the frames add to the dossier

- The wheel has two rings of 60 names, 120 in all, not about 80 (A-).
- The name next to the needle is pulled 36 units inwards from its ring (A-).
- The lengths of the bars of the outer ring repeat every 24 names (A-).
- The dial has two arcs around it in the layer of the wheel (A-). Here they
  show the two readings.
- The designer calls the tablets “tri-fold” (B). The dossier says two leaves.
- The article has eight stills of the series, not seven.

## Provisional

- **All timing.** No episode was watched and no clip was measured.
- What each control does, the order of the four states of the handset, the
  meaning of the two readings of the dial, and the second confirmation over 16.
- The rule that picks an answer, and the vital signs that follow Temper.
- A held line that clears after a few seconds.
- The closer view of the relief. The console is in the frames; the use of its
  windows is ours.
- The light of the relief by hour: a third party says the model showed the time
  of day (C). The colours are ours.
- The fonts of the series are not identified.

## Visual references

- **Live view:** [fiction-os.genar.me/westworld-delos](https://fiction-os.genar.me/westworld-delos/)
- **Reference frames:** `refs/westworld-delos/`
- **Comparisons:** `westworld-delos/compare/`

## Sources

- Dossier: `memory/research/westworld-delos.md`
- Interview and stills: Tobias van Schneider,
  [“Behind the scenes of the Westworld UI”](https://vanschneider.com/blog/behind-the-scenes-of-the-westworld-ui/),
  17 June 2017. Its robots.txt closes only `/archive` and `/homepage`; that of
  the image host, storage.ghost.io, only PDF files. Read on 29 December 2026.
- Images, under `https://storage.ghost.io/c/be/f2/bef2fe50-a0a2-464d-b3e5-1c155fe25c68/content/images/wp-content/uploads/2017/06/`:

  | File here | File there |
  |---|---|
  | `ss027_layers.jpg` | `WW_SS027_Layers-1024x852.jpg` |
  | `ss010.jpg` | `WW_SS010-1024x576.jpg` |
  | `ss021.jpg` | `WW_SS021-1024x576.jpg` |
  | `ss007.jpg` | `WW_SS007-1024x576.jpg` |
  | `ss012.jpg` | `WW_SS012-1024x576.jpg` |
  | `ss008.jpg` | `WW_SS008-1024x576.jpg` |
  | `ss009.jpg` | `WW_SS009-1-1024x576.jpg` |
  | `ss004.jpg` | `WW_SS004-1024x576.jpg` |

- On the relief model, as cited by the dossier: [AWN, “The many visual worlds of Westworld”](https://www.awn.com/vfxworld/many-visual-worlds-westworld)
- Typefaces: [Montserrat](https://github.com/google/fonts/tree/main/ofl/montserrat) and [Barlow](https://github.com/google/fonts/tree/main/ofl/barlow), SIL Open Font License
- Labels: A- = seen in a frame without episode time; B = production material; C = third parties; I = inference
