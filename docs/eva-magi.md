# TRIAD — tribute to the MAGI of Neon Genesis Evangelion (1995)

## Intent

Homage to the screens of the MAGI, the three computers that decide by
majority in *Neon Genesis Evangelion*. The key episode is 13, where an
intruder takes them one by one. Reference dossier:
`memory/research/evangelion-nerv-magi.md`. Frames: `refs/eva-magi/`.

The dossier recommends a homage with its own name, logo and texts, so this
one is called **TRIAD** and its three sages are ASTROLABE, MERIDIAN and
VESPER, with its own kanji and codes. No name of the three computers and no
logo of the series is used. Composition, proportions and colours follow the
frames.

## Goals / Non-goals / Anti-goals

**Goals:**

- S1 Council: the voting sheet, the breach block by block and the
  counter-program.
- S2 Self-check: three squares around a ring, lit in turn.
- S3 Warnings: eight full-screen cards.
- S4 Sync: the graph with two crossing bundles of waves.

**Non-goals (not built):**

- The holographic projections of the command room (dossier S3).
- The title cards (dossier S4): they are editing, not an interface.
- The EMERGENCY plaque that floats over a scene, the BORDER-LINE diagram
  and the small data monitors.
- Sound: the dossier has not analysed it.

**Anti-goals:**

- No Matisse EB: it is a commercial font.
- No text of the series beyond common warning words (EMERGENCY, ALERT,
  CAUTION, WARNING, REFUSED, PASSWORD, ERROR, LOST).

## How to use it

| Screen | Keyboard | Pointer |
|---|---|---|
| Any | `F1`-`F4` change screen | tabs |
| Council | `P` vote, `1` `2` `3` vote of each sage, `B` breach, `Enter` counter-program, `C` camera | buttons; click a sage to change its vote |
| Self-check | `Space` run or hold, `1` `2` `3` light a sage | buttons; click a square |
| Warnings | `←` `→` change card; on PASSWORD, type and `Enter` | buttons; click the card |
| Sync | `←` `→` phase | drag the graph, or the slider |

What comes from the film: a person at a keyboard ends the crisis with one
key (`ri_00_21_enter_key`), and PASSWORD cuts to ERROR. In the film nobody
touches the sheet; clicking the sages is an addition for the visitor.

`C` goes through three views: flat, tilted as in IN 2:02 and close-up as in
VZ 0:02. The last two apply the real perspective of those frames.

## How it's built

```
eva-magi/
├── index.html   four screens and the console with the commands
├── style.css    sampled colours as CSS variables, 360 px, reduced motion
├── shapes.js    traced and measured shapes (kanji outlines, blocks, circuit)
├── app.js       SVG screens and their behaviour
├── test.js      DOM-stub tests
├── capture.js   captures with headless Chrome; fails on console errors
└── compare/     each frame next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside
the folder.

**Measuring.** The council is always filmed at an angle. Twelve sides of its
panels were fitted on `in_02_02` and required to be horizontal or vertical;
the residual is 1.1 thousandths or less of the unit used (the left panel is
595). The height was then fixed by making the two diagonal connectors
perpendicular to the cuts they join: the four edges give 1.04, 1.043, 1.046
and 1.058, and 1.045 is used. The self-check was squared with its own frame.
The cards and the graph are filmed face-on and were measured directly.

**Tracing.** The three stages of the invasion come from `vz_00_02`,
`vz_00_10` and `vz_00_19`, corrected with the same panel, separated by
colour and reduced to a grid of 5 units. The circuit of the route card is a
threshold of a frame without text, simplified to polygons.

**Colours.** Sampled from the frames after converting the video with its own
matrix (BT.709); they match the dossier's.

**Tests and captures:**

```bash
node eva-magi/test.js
python3 -m http.server 8741 &
node eva-magi/capture.js /tmp/triad              # all states
node eva-magi/capture.js --probe 360 /tmp/m.png # 360 px wide
```

## Flashing

The film flashes fast: ERROR alternates red and black every 1/24 s in the
clip and REFUSED pulses about 3.4 times per second. That can trigger
photosensitive seizures. Here ERROR is still, and nothing else
flashes more than twice per second. With `prefers-reduced-motion` nothing blinks, scrolls
or pulses, and the breach moves on in a few steps.

## Provisional

- **Meaning of the colours** (I): green while deliberating or in favour, blue
  against, red captured. The film only shows the sequence.
- **Approval** (I): no frame shows it. The word 承認 and its yellow are the
  tribute's.
- **Votes**: against by default, as in the frames; that each sage can change
  its vote is an addition.
- **Right edge of the sheet** (I): never in frame. It mirrors the left one.
- **Rhythm** (I): the breach lasts about half a minute, in one take; the film
  cuts between shots. The last cell waits for the visitor and never falls.
- **Blocks** of the top panel, of the last quarter of the left one and of the
  restoration (I): own layout with the look of the frames.
- **Sync** (I): that white means both bundles agree, and that the counter
  closes on zero.
- **Data lines** and numbers are invented. EXTENTION, misspelled in the
  series, is not copied.
- **Type** (C/I): the dossier gives Helvetica for the Latin text. The kanji
  are Noto Serif JP Black, a free substitute for Matisse EB.

## Notes for the dossier

- The return to normal, a gap in the dossier, is at IN 2:05-2:07: one blue
  cell in the lower left corner of the left panel, blocks that fill it, then
  the other two panels at once, and the "rejected" status.
- The EMERGENCY plaque has six sides in `ir_00_14_plaque`, not eight.
- While deliberating, the panels go completely black between beats and the
  status box is yellow (IN 1:58-2:02).

## Sources

Clips, all listed in the dossier:

| Code | Clip | Used for |
|---|---|---|
| IN | [Interfaces of Neon Genesis Evangelion (upscaled)](https://www.youtube.com/watch?v=zI2Fme6k-Iw) | council, self-check, cards, sync |
| VZ | [evangelion virus scene](https://www.youtube.com/watch?v=VmDZFrZZWOU) | stages of the breach |
| RI | [Ritsuko VS Ireul (EXTENDED)](https://www.youtube.com/watch?v=5jOFmyoaRqw) | the key press |
| IR | [Neon Genesis Evangelion: Ireul](https://www.youtube.com/watch?v=y9nGy6NiZr8) | the plaque (not built) |
| E13 | [n g e capitulo 13](https://www.youtube.com/watch?v=xJXTVNYeMP4) | episode 13, order of the states |

IN is upscaled with AI and VZ is a different copy: the original colour cannot
be fixed. Kanji outlines: [Noto Serif CJK](https://github.com/notofonts/noto-cjk),
SIL Open Font License 1.1.

Labels: A = seen in the episode; A- = seen in a clip; B = production
material; C = third parties; I = inference.
