# BESSONA — tribute to the police screens of Blade Runner 2049 (2017)

## Intent

Homage to two police screens of *Blade Runner 2049* (2017, Denis Villeneuve):
the viewer of the DNA archive and the panel of the spinner. The screen graphics
of the film are by Territory Studio, London (B). Reference dossier:
`memory/research/br2049-lapd.md`. Frames: `refs/br2049-lapd/`.

The dossier says that names, logos, characters, figures and phrases are
protected. This one is called **BESSONA** (a twin, in Catalan). It has its own
force (the Salobre Harbour Watch), case, records, strands, portrait, emblems
and lettering. Composition, proportions and colours follow the film.

Our case: the index of the archive is burnt. A child was entered twice, once
LOST and once FOUND, under two numbers. Two of the nine films hold the same
strand, and only the eye can find them.

## Goals / Non-goals / Anti-goals

**Goals:**

| Key | Screen | Dossier | Frame |
|---|---|---|---|
| F1 | Archive: fault | S1, state 1 | `denabase1` |
| F1 | Archive: films, and the lens | S1, state 2 | `denabase3`, `denabase4` |
| F1 | Archive: two empty records | S1, state 3 | `denabase5` |
| F1 | Archive: same house, and the match | S1, state 4 | `denabase6` |
| F2 | Panel of the patrol craft | S3 | `spinner_02`, `spinner_01_01_05`, `spinner_01_01_54` |

**Non-goals (not built):**

- S2, the memory orb and its archive, and S5, the hologram's panel: they were
  only found on YouTube, and no permitted frame shows them.
- S4 (baseline test), S6 (morgue) and S7 (office): outside this tribute.
- The tablet with police photographs (`spinner_00_10_53`), and the map and the
  drone views of the panel.

**Anti-goals:**

- No name, badge, brand, number, strand, phrase or face of the film. Where the
  film shows a car brand, there is a windmill of an invented maker.
- No frame of the film on the page or on the sheet: only links to them.

## How to use it

**F1, archive**

| State | Keyboard | Pointer |
|---|---|---|
| Fault | `Enter` reads by eye | the blue screen |
| Films | `←` `→` strip, `[` `]` or `1`–`9` film, `↑` `↓` wind a row, `PgUp` `PgDn` twelve rows, `Space` run or stop, `Z` lens, `A` `B` put the film on a side, `Enter` compare, `R` start again | click a strip; drag or wheel to wind; buttons |
| Records | `1`–`4` tabs, `V` or `Enter` check, `X` other side (narrow screens), `Esc` films, `R` start again | the tabs of each record; buttons |

**F2, patrol craft**

`0` whole panel, `1`–`3` closer to a display, `P` auto-helm, arrows steer and
change speed, `C` take a call, answer it and acknowledge the order, `M` maker
page. By pointer: the displays and the buttons.

## How it's built

```
br2049-lapd/
├── index.html   two screens, each with its console of commands
├── style.css    sampled colours, 360 px, reduced motion
├── shapes.js    own lettering, strands and records
├── app.js       SVG screens and their behaviour
├── test.js      DOM-stub tests
├── capture.js   captures with headless Chrome; fails on console errors
└── compare/     each frame next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside
the folder. Everything is drawn in the pixels of the 1750 × 729 frames, so a
capture can be laid over its frame.

**Measuring.**

- *Archive:* the frames are filmed face-on and were measured directly. The
  strips and the lens are one drawing: rows are 11.1 pixels apart in
  `denabase3` and 43.9 in `denabase4`, so the lens looks 3.95 times closer.
- *Records:* `denabase6` is the layout of `denabase5` seen 1.046 times closer,
  with the rails slid along their length. The tribute moves the same way.
- *Panel:* each display of `spinner_02` was squared with a homography. The
  engine display fits the clean 1600 × 1200 design; the four chart boxes gave
  the points. The frame cuts the displays at the bottom: from there down, the
  layout follows the designs `design_KSP_0002`, `_0008` and `_00012` (B).

**Tests and captures:**

```bash
node br2049-lapd/test.js
python3 -m http.server 8741 &
node br2049-lapd/capture.js /tmp/bessona              # all states
node br2049-lapd/capture.js --probe 360 /tmp/m.png    # 360 px wide
```

## Motion and sound

With `prefers-reduced-motion` nothing slides, runs or blinks: the films jump
twelve rows instead of running, and the check gives its result at once. The
sign of a call dims once per second. The sound is synthesised and off by
default; the sound of the film was not analysed.

## Provisional

- **Order of the states** of the archive (I): the dossier infers it from the
  story and the frames.
- **All timing** (I): the spin of the films, their speed, the 1.6 s of the
  check, the speed of the ground. No duration has been measured.
- **What the controls do** (I): winding, sides, tabs and check. The film shows
  the states, not the commands.
- **Result of the check** (I): the frames show that field crossed out. The
  words "same strand" and the count of differences are ours.
- **Origin and Tally tabs** (I): the film shows the tabs, not their pages.
- **Green reading cursor** (B): from the design `design_D_00037`; no frame of
  the film shows it.
- **Triplets:** letters go in threes, as in the frames. The clean designs put
  them in pairs.
- **Panel** (I): auto-helm, steering, speed, and what the figures mean. That
  the displays change with a call is from Engadget (C); that `spinner_01_01_05`
  is a call and `spinner_01_01_54` an order is inference.
- **Lettering:** the fonts are not identified. Ours is drawn in strokes.

## Sources

- B: [Territory Studio, "Blade Runner 2049"](https://territorystudio.com/project/blade-runner-2049/):
  frames `denabase0`–`6` and `spinner_*`, and the clean designs `design_*`.
- [film-grab, "Blade Runner 2049"](https://film-grab.com/2019/05/24/blade-runner-2049/):
  stills 024 and 025, the eyepiece seen from outside.
- C: [Engadget, 2017-10-20](https://www.engadget.com/2017-10-20-designing-the-technology-of-blade-runner-2049.html),
  on how the screens were made and triggered on set.
- Clips, only linked, not downloaded or checked (seconds from the dossier, ±10 s):
  [DNA archive, 2:13](https://youtu.be/04He1qcAgv8?t=133),
  [official reel of the studio, 0:47](https://youtu.be/H07HumKRQKE?t=47),
  [spinner in flight, 0:46](https://youtu.be/Yv8xEhv_hLE?t=46).

Both sites allowed all agents for those paths in `robots.txt` (checked
2026-12-29). Direct addresses: prefix
`https://territorystudio.com/wp-content/uploads/`.

| File in `refs/br2049-lapd/` | Address |
|---|---|
| `denabase0`–`6.jpg` | `2020/10/Blade_Runner_2049_LAPD_Denabase0-1750x729.jpg` … `6` |
| `spinner_02.png` | `2020/10/Blade_Runner_2049_Ks_Spinner_02-1-1750x729.png` |
| `spinner_00_10_53.png` | `2020/10/Blade_Runner_2049_00_10_53_07-e1603214589931-1750x730.png` |
| `spinner_01_01_05.png` | `2020/10/Blade_Runner_2049_01_01_05_04-e1603214502993-1750x726.png` |
| `spinner_01_01_54.png` | `2020/10/Blade_Runner_2049_01_01_54_21-e1603214533340-1750x726.png` |
| `design_D_*.jpg` | `2018/08/TerritoryStudio_BR_D_00036a.jpg`, `_00037`, `_00038`, `_00039` |
| `design_KSP_*.jpg` | `2018/09/TerritoryStudio_BR_KSP_0001.jpg`, `_0002`, `_0003`, `_0007`, `_0008`, `_00010`, `_00012`, `_00013`, `_00014` |
| `filmgrab_024.jpg`, `_025` | `https://film-grab.com/wp-content/uploads/photo-gallery/bladerunner024.jpg`, `025` |
