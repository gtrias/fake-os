# GARBELL — Severance (2022–)

## Intent

Reproduce the terminal of the Macrodata Refinement (MDR) department in Severance: a sheet of numbers where some groups must be found and dropped into five boxes. The reference dossier is at `memory/research/severance-mdr.md`. Reference frames are at `refs/severance-mdr/`.

**Important note:** this is a homage. The company name, its globe logo, its file names, its founder and its music are not used. The tribute is called GARBELL («sieve» in Catalan) and has its own mark, file names and reward animation.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce the four screens seen in the clips: the card index of files, the number sheet, the «100%» box and the pastel reward.
- Take layout, proportions, colors and motion from the frames, measured after correcting the perspective.
- Let the visitor finish a file by keyboard, mouse or touch.
- Mark as provisional everything that doesn't appear in any frame or source.

**Non-goals:**
- No login or boot screen: no clip shows one.
- No sound: it is not analyzed in the dossier.
- No office rewards (the «waffle party», the band): they happen in a room, not on the screen.

**Anti-goals:**
- Don't copy code or decisions of lumon-industries.com, a separate fan tribute (for example, its colors by temper, which no frame shows).
- Don't present the tribute's own rules as facts of the series.

## How it's built

**Structure:**
```
severance-mdr/
├── index.html    # Monitor (SVG traced over a frame), one canvas, chrome
├── style.css     # Office, chrome and two embedded font subsets
├── app.js        # State, geometry, drawing and input
├── test.js       # DOM stub tests
├── capture.js    # Captures with headless Chrome via CDP
└── compare/      # Montages against the frames
```

**Engine decisions:**
- Frames SC 0:04, 0:12, 0:50, 0:56 and HC 0:22, 0:24, 0:30 were rectified with a homography whose four points are the ends of the two double lines. The result is a plane of 1600×1240 units; `app.js` draws in those units.
- The bend of the tube is measured too: horizontal lines rise 20 units in the middle of the upper double line and nothing at the lower one.
- Each digit drifts on one axis, up to 0.15 of the grid pitch, with a period of 3.6 s (SC 0:31–0:35).
- Digits under the cursor double. A found group grows 2.25 times.
- Three zoom levels, the three digit pitches seen in the clips (46.8, 73 and 90 units).
- Time only moves through `step(ms)`, so tests and captures are exact.
- With `prefers-reduced-motion` there is no loop: every action settles at once and the reward is one still picture.
- Below 620 px the cabinet is hidden and the tube becomes taller, with fewer columns.

**Controls:**

| Action | Keyboard | Pointer |
|---|---|---|
| Turn the cards | ↑ ↓ | wheel, vertical drag, ↑ ↓ buttons |
| Open the file | Enter | click |
| Move the cursor | arrows (Shift: faster) | move |
| Next group | N | «next group» button |
| Send the group to its box | Enter or space | click |
| Move the sheet | arrows at the edge | drag |
| Zoom | + − | wheel, + − buttons |
| Back to the files | Esc | «files» tab |

**Running tests and captures:**
```bash
node severance-mdr/test.js
python3 -m http.server 8731 &
node severance-mdr/capture.js /tmp/garbell
```

## Visual references

- **Live view:** [fiction-os.genar.me/severance-mdr](https://fiction-os.genar.me/severance-mdr/)
- **Reference frames:** `refs/severance-mdr/` (`rect_*` are the rectified ones)
- **Comparisons:** `severance-mdr/compare/`

## Sources

- Dossier: `memory/research/severance-mdr.md`
- Clips: SC [`Gnffe374Upw`](https://www.youtube.com/watch?v=Gnffe374Upw), HC [`U6EUG22elbs`](https://www.youtube.com/watch?v=U6EUG22elbs), CO [`-xeW1-bSXBk`](https://www.youtube.com/watch?v=-xeW1-bSXBk), CH [`h2kCUiftdF8`](https://www.youtube.com/watch?v=h2kCUiftdF8) (fan uploads, 1080p)
- Credits: Jeremy Hindle, production designer (B). Who designed and programmed the screen is not known.
- Fonts: Montserrat and Outfit, SIL Open Font License 1.1
- Labels: A- = seen in a frame of a clip; B = production source; C = third parties; I = inference
