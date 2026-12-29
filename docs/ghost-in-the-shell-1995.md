# GUAITA — tribute to the computer screens of Ghost in the Shell (1995)

## Intent

Reproduce four groups of screens of Ghost in the Shell (1995, Mamoru Oshii): the security console, the tracking map, the brain scan and the keyboard for split fingers. The reference dossier is `memory/research/ghost-in-the-shell-1995.md`. The reference frames are in `refs/ghost-in-the-shell-1995/`.

The dossier asks for a homage with its own name, texts and drawings. Layout, proportions, colours and the shapes of maps and diagrams are measured on the frames. The name (GUAITA), the words, the numbers, the code and the people are the tribute's. *Guaita* is Catalan for the person who keeps watch.

## Goals / Non-goals / Anti-goals

**Goals:**
- S3, the security console, as the main interaction: log in, choose a sensor, search the record. It has a clear frame for each state.
- S2, the tracking map: streets with a route, globe, road and towers.
- S4, the brain scan, with a rectangle that the visitor can move.
- S5, the keyboard: the visitor's own keys light it.

**Non-goals:**
- **S1, the opening credits, are not built.** No frame of the wall of digits could be obtained. YouTube asks for a bot check on the clips of the dossier. Art of the Title, FanCaps and other sites that publish those credits do not allow this crawler in their `robots.txt`. A screen is not built from a description alone, and the dossier's measurements are kept there for the day a frame is available.
- The face profiles of S5: the faces are characters of the film.
- S6, the dive, and the brain hologram. The hologram is not interactive.
- The 3D city of the opening and the first view of the tracking.

**Anti-goals:**
- No name of the film, its organisations or its characters in the interface.
- No screen text of the film, except the five sensor names of the menu, a plain list of words.
- Nothing that falls: there is no rain of characters.
- No music or sound of the film.

## How it's built

```
ghost-in-the-shell-1995/
├── index.html      # One picture tube, the keyboard, and the controls
├── style.css       # Fonts, layout, 360 px
├── shapes.js       # Measured and traced shapes: streets, brain, keys
├── app.js          # The four screens and their behaviour, on canvas
├── test.js         # DOM stub tests
├── capture.js      # Captures and three real visits with headless Chrome via CDP
├── *.woff2         # Subsets of EB Garamond, Tinos and Arimo (fonts-OFL.txt)
└── compare/        # Frame and build side by side
```

- **Coordinates:** all screens but the keyboard are drawn in pixels of the stills, 592 x 320. The dark lines of the tube repeat every 4.8 px, as in the frames.
- **Plan:** a camera was fitted on 13 corners of the Y-shaped building. The mean error is about 6 px; the lower arm has up to 15.
- **City:** the avenues are measured points. Each quarter runs between two measured curves. The places of the streets were found by adding up the light along each possible street. Where one was missing in a regular row, it was filled in. The route is the shortest way over the crossings of those streets.
- **Globe:** 19 parallels and 19 meridians. The projection was fitted on the lines of the still.
- **Brain:** the scan rectangle was squared in two frames. The sections and the finished brain are traced by levels of light. Between the two sections one shape turns into the other.
- **Keyboard:** the middle value of the 35 pictures of the GIF removes most of the fingers. One homography squares the board. About 40 keys light up at some moment of the GIF, and they fix the grid.
- **Sound:** own beeps, off by default.
- **`prefers-reduced-motion`:** nothing turns or slides by itself, the route appears at once, the fingers part at once, and fast typing changes keys once a second.
- **Fast typing:** the film changes the lit keys on every picture. Here they change three times a second, to avoid flicker.
- **Narrow screens:** one column. The buttons under the picture do everything.

**Controls:** `F1`–`F4` change the screen.

| Screen | Action | Key | Pointer |
|---|---|---|---|
| Console | Password | any letters, `Enter` | field, or `Type it for me` |
| | Choose a sensor | `↑` `↓` `Enter`, `1`–`5` | click the line, or buttons |
| | Search the record | `←` `→` | drag the picture, or the slider |
| | Replay, go back | `Space`, `Esc` | buttons |
| Map | City, globe, road, towers | `1`–`4` | buttons |
| | Move the target, send the unit | arrows, `Enter` | click a crossing, button |
| | Next unit | `U` | button |
| | Mode of the globe | `↑` `↓` `Enter` | click the line |
| | Close in, hold position | `Space` | button |
| Scan | Pause, scan again | `Space` | button |
| | Move the rectangle | `←` `→` | drag |
| Keyboard | Type | your keyboard | tap the keys |
| | Close the hands | `Esc` | button |

```bash
node ghost-in-the-shell-1995/test.js
node ghost-in-the-shell-1995/capture.js <out-dir> [state ...]
```

## What the frames add to the dossier

- **OPTICAL and THERMO have a picture** (A-): the same page of scifiinterfaces publishes the door record in plain colour and in infrared. According to that page, they come before the login, asked for by voice (C). Here they hang from the menu.
- **The arcs of the bays share one scale** (A-): both arcs of the still fit about 0.104 degrees for each unit of the first figure.
- **The board has about 98 keys** (A-): 5 rows of small keys and a bar, 3 rows of words, 5 labels, 6 big keys and 2 at the side. This agrees with the count of about 100 (C).
- **The lit keys change on every picture of the GIF** (A-). The time between pictures is 0.04 s, if the GIF runs at film speed (I).

Times from the dossier, measured on a copy not seen here (A): four dots in about 1 s, plan 4.5 s, replay 6.5 s, route 2 s, scan and yellow places 3 to 4 s in all.

## Provisional

- What the two figures of each bay mean. Here: the weight now and the highest weight.
- The record itself: times, weights, unit and people. The idea that the weight tells more than the picture comes from the scene, as told by scifiinterfaces (C).
- What NET-WORK and SOUND show. No frame, so they flash and stay on the menu.
- Any password opens. The film shows only dots.
- How the operator moves the map. The film shows it moving alone; the target, the units and the modes are the tribute's.
- The movement between the stills: turn of the plan, slide of the road, sections before the first still and after the second.
- The height of the keyboard. The angle of the camera hides it, so it is a guess, 1.25 times the squared picture.
- The letters on the keys. In the frames they cannot be read, except some labels.
- One stroke lights three keys. The film shows many at once, with no rule.
- Fonts: the real ones are unknown. These are free ones with similar shapes.
- Colours: samples of one copy. Copies differ.
- Who drew the screens: the end credits do not say (dossier).

## Visual references

- **Live view:** [fiction-os.genar.me/ghost-in-the-shell-1995](https://fiction-os.genar.me/ghost-in-the-shell-1995/)
- **Reference frames:** `refs/ghost-in-the-shell-1995/`
- **Comparisons:** `ghost-in-the-shell-1995/compare/`

## Sources

All frames come from [scifiinterfaces.com](https://scifiinterfaces.com/category/ghost-in-the-shell-1995/), by Christopher Noessel. Its `robots.txt` allows all agents. The file names are the ones of the site.

| Page | Files |
|---|---|
| [Section No9's crappy security](https://scifiinterfaces.com/2013/07/22/section-no9s-crappy-security/) | `gits-sec9_security-02` to `-05`, `-08`, `-09` |
| [Virtual 3D Scanner](https://scifiinterfaces.com/2013/07/03/virtual-3d-scanner/) | `gits-3dscanner-001` to `-038` |
| [Real-Time, Full Scan, Hacking](https://scifiinterfaces.com/2013/07/15/real-time-full-scan-hacking/) | `gits-cybrain-05` to `-07` |
| [The secret of the tera-keyboard](https://scifiinterfaces.com/2013/07/24/the-secret-of-the-tera-keyboard/) | `gits-hands-01` to `-05`, `typing.gif` |
| [Category page](https://scifiinterfaces.com/category/ghost-in-the-shell-1995/) | `gits-profile-06` (not built) |

- Dossier: `memory/research/ghost-in-the-shell-1995.md`
- Fonts: [EB Garamond](https://github.com/octaviopardo/EBGaramond12), [Tinos](https://github.com/googlefonts/tinos), [Arimo](https://github.com/googlefonts/arimo), SIL Open Font License 1.1.

Labels: A = seen in the film with time (dossier); A- = seen in a still; B = production material; C = third parties; I = inference.
