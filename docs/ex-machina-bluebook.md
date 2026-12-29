# GLASSHOUSE — homage to the desktop and the search engine of Ex Machina (2014)

## Intent

Rebuild the two desktops that Territory Studio designed for the film: the one with the browser and the search
engine over black and white towers, and the one with terminals over a waterfall. The reference dossier is
`memory/research/ex-machina-bluebook.md`. The frames are in `refs/ex-machina-bluebook/`.

It is a homage, not a copy. The names, marks, people, places, texts, pictures, code and sounds are the
tribute's own.

## Goals / Non-goals / Anti-goals

**Goals:** S1 of the dossier as a working desktop, S2 as a second desk of the same system, and the mail (S4) as
one more window. The visitor finds out which question of a program is its own, and decides about a door.

**Non-goals (not built):** the monitors that watch (S3), because the only still shows them small and far away;
the coloured tabs with icons; the toolbar for writing letters.

**Anti-goals:**

- No name, person, text, mark or code of the film. `test.js` looks for the names.
- No frame of the film on the site: only links to the source.
- Nobody is watched. The log keeps questions, never who asked.

## How to use it

| Action | Keys | Press |
|---|---|---|
| Next step | `F4` | the red button under the desktop |
| City desk, Falls desk | `F1`, `F2` | the buttons at the top |
| Search | type, `Enter` | `SHOW ALL`; `ASKED ONLY` and the kinds of page filter it |
| Answer LINNET | `1`, `2` or own words, `Enter` | the numbered lines |
| Look a question up | `look 3` in the prompt | `LOOK IT UP`, or type it into Lodestar |
| Move a window | arrows on its handle, `Shift` for more | drag its top bar or its ear |
| Fill the desk | `Esc` to go back | the square, or two presses on the bar |
| Doors | `open 4`, `shut 4` | the lines of the window Doors |

On a fresh visit the keyboard is in the search field. The first `Tab` goes to `SHOW ALL`, never to the bar of
the site.

## The visit

1. LINNET asks five questions in the prompt.
2. Each one is looked up in Lodestar. The number of times, the hours and a note tell where it comes from.
3. The visitor marks it: people asked it, planted by the house, or its own.
4. The report goes to Orla Venn. Wrong marks come back with their number.
5. Door 4 opens or stays shut, for good.

The log is alive: a search adds one, and a sentence that nobody has typed is kept. Looking up the question that
is LINNET's own puts it into the log, and one of the two ends depends on that.

## How it's built

```
ex-machina-bluebook/
├── index.html      windows, bar, line under the desktop
├── style.css       places in px of the 1200 x 675 frames, times --u
├── web.js          the invented web, the log and the engine. No page
├── story.js        LINNET, letters, marks, ends. No page
├── app.js          windows, browser, postbox, editors, prompt, doors, sound
├── *.webp          the three pictures
├── pictures.mjs    computes them; pictures.py turns them into .webp
├── test.js         the rules without a browser, then the page in one Chrome
├── capture.js      captures, and a real visit in real time
└── compare/        each frame next to the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests. The fonts are in the folder, with
their licences in `FONTS.txt`.

```bash
node ex-machina-bluebook/test.js
node ex-machina-bluebook/capture.js <out-dir> [state ... | visit]
python3 ex-machina-bluebook/compare/compare.py <out-dir>
node ex-machina-bluebook/pictures.mjs <out-dir> && python3 ex-machina-bluebook/pictures.py <out-dir>
```

- **Search:** a sentence becomes words without endings; a rare word weighs more than a common one. Two
  questions are the same above 0.93 of shared weight, and close above 0.2.
- **Editors:** they show the functions of the page as the browser holds them, so the code is always the real one.
- **Pictures:** the city is a grid of towers seen by rays, with one reflection. The mountain is a terrain worn by a
  million drops of rain. The falls are drops that run down a wall, added up as in a long exposure.
- **At rest nothing is drawn.** Frames are only asked for while LINNET is typing.

## Measures

Px of the two design frames (B):

| Part | Place |
|---|---|
| Browser | x 398 to 1097, y 17.5 to 609; bar 48.5 high |
| Address, tabs | x 496 to 999, y 30.5 to 45.5; x 628 and 742, 104.5 wide, y 54 to 66 |
| Disc | centre 685, 209, radius 116; letters 35 high, x 570 to 908 |
| Search bar, small buttons | x 577 to 906, y 357 to 374; 67 wide, y 375 to 385 |
| Kinds of page | x 443 to 1039, eight of 73.5, y 420 to 434 |
| Editors | x 13 to 672, y 303 to 653; from x 218, y 175.5 to 413; lines every 10 |
| Fourth window | to x 1155, y 218 to 583 |
| Falls desk | windows at 96, 133 · 181, 191 · 454, 242; the first two 487 wide, the third 607 |

The dossier says that the windows have no shadow. Both frames show a dark soft one over the light parts, so it is
built. The list of the mail was read after correcting its perspective; the corners are in `compare/compare.py`.

**Reduced motion:** LINNET's lines come at once. Nothing else moves by itself.

## Provisional

- All behaviour and all times. LINNET types 48 letters a second.
- Whether the film shows these screens exactly like the design frames; in the two stills they are darker.
- The typefaces: the nearest free ones that were found.
- The size of the mail window and its reading side.
- Letters are larger than in the frames when the window is small.

## Visual references

- **Live view:** [fiction-os.genar.me/ex-machina-bluebook](https://fiction-os.genar.me/ex-machina-bluebook/)
- **Reference frames:** `refs/ex-machina-bluebook/`
- **Comparisons:** `ex-machina-bluebook/compare/`

## Sources

[Territory Studio, Ex_Machina](https://territorystudio.com/project/ex_machina/) (B), read on 2026-12-29. Its
`robots.txt` allows every agent, and it answers a request that names this project and says that it comes from an AI
agent. No bot check. Nothing comes from YouTube, film-grab.com, scifiinterfaces.com or interfaceingame.com.

All files are under `https://territorystudio.com/wp-content/uploads/2018/08/`:
`Films_Ex_Machina_M_001.jpg`, `Films_Ex_Machina_M_004.jpg`, `Films_Ex_Machina_M_007.jpg`,
`Films_Ex_Machina_M_017.jpg`, `Films_Ex_Machina_M_018.jpg`, `Films_Ex_Machina_M_020.jpg`,
`Film_Ex_Machina_L_005.jpg`, `Film_Ex_Machina_L_007.jpg`.

Labels: A- = seen in a still; B = the makers; I = inference.
