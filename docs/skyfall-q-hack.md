# MADEIXA — tribute to the code wall of Skyfall (2012)

## Intent

Bring to the browser the blue wall of Skyfall where a sealed file is shown as a net that changes its form, turns red and ends in the shape of a city, and give the visitor the key to find. The reference dossier is `memory/research/skyfall-q-hack.md`. The reference frames are in `refs/skyfall-q-hack/`.

The dossier asks for a homage with its own name, logo and texts. The layout, proportions and colours are measured on the frames. The name, the city, its river, its transport lines, the people, the words and the drawings are the tribute's. *Madeixa* is the Catalan word for a skein of yarn.

## Goals / Non-goals / Anti-goals

**Goals:**
- Build S1, the wall, first: rings, white net, red net, transport lines, triangles, city.
- Make the net a real puzzle with an end: three files, three keys, one room.
- Put the four side monitors (S2) next to it, and three more screens after it: the laptop (S3b), the red tunnels and the coast (S4).
- Let everything be finished in a first visit, by keyboard, mouse or touch, without a way to lose.

**Non-goals:**
- The laptop of the enemy (S3a). Its only image is a small thumbnail on YouTube, so there is no permitted frame.
- The screens with faces and with station cameras. Permitted frames exist, but the pictures in them are photographs of actors, and the tribute draws no person.

**Anti-goals:**
- No name, logo, person, phrase or key of the film in the interface, and nothing of London or of its underground map.
- No film frame on the site.

## How it's built

```
skyfall-q-hack/
├── index.html      # Bar, room, wall, laptop, tunnels, coast and the line of advice
├── style.css       # Room, parts of the wall that are read, phone layout
├── fonts.css       # Subsets of three free fonts, embedded
├── core.js         # Without a page: city, forms of the net, pairs, story and times
├── net.js          # The net on a canvas, from the rings to the city
├── chrome.js       # Grid, rulers, header, footer and the four side monitors
├── trace.js        # Laptop
├── tunnels.js      # Tunnels in space
├── region.js       # Coast
├── app.js          # Camera over the room, controls, keys, sound
├── test.js         # Puzzle, page on a stand-in for the DOM, protected names, in Node
├── capture.js      # Captures, comparisons and real runs with headless Chrome via CDP
└── compare/        # Frame and build side by side
```

- **Coordinates:** the wall is drawn in units of 1900 × 1000, over the frame corrected by its four corners. The room uses the px of the wide frame, 1440 × 608.
- **City:** generated from one seed: a river, thirteen ribbons traced by hand for the tribute, 58 streets that wander outwards, 230 straight strokes and a dense centre. The same nodes make the net, so the red net and the city map are one thing.
- **Forms:** each node has a turn round the centre and a rank outwards. Nine functions fold that sheet into nine forms, after the nine of the proof sheet.
- **Puzzle:** 26 rows of six pairs, dealt again at each touch. Only the key can be read in each deal; the test reads 150 deals of each file with what the wall shows and nothing else.
- **Phone:** the net is on top, then the key, then the pairs, each row with the state of its station. The table on the left is not needed there.
- **`prefers-reduced-motion`:** the net and the rings are still, and the change after the key is three pictures: red net, city, place.
- **Sound:** off by default. Short tones made with Web Audio.

**The three files:**

| File | What is hidden | Rule |
|---|---|---|
| 1 | One station, in one row | A real pair has only 0–9 and A–F |
| 2 | Three stations, in three rows | The key is the one whose row is SHUT in the tracker |
| 3 | One pair in each column, and one false pair | The pair counts if its row is SHUT; read 001 to 006 |

**Controls:**

| Screen | Action | Key | Pointer |
|---|---|---|---|
| All | Change screen | `1` to `4` | tabs |
| All | Go back | `Esc` | tab |
| Wall | Open the file, change the form | `Enter` | the net |
| Wall | Pick a pair | `Tab`, arrows, `Enter` | the pair |
| Wall | Write the key, try it | type, `Enter` | field and TRY |
| Wall | Look at a side monitor | `Tab`, `Enter` | the monitor |
| Laptop | Choose a row | `↑` `↓`, `Enter` | the row |
| Tunnels | Move, knock | arrows, `Enter` | drag, pad, Knock |
| Coast | Choose a square | arrows, `Enter` | the square |

On a fresh visit the net has the focus: the first `Enter` opens the file and the first `Tab` goes to a side monitor. Neither reaches the links of the bar.

```bash
node skyfall-q-hack/test.js
node skyfall-q-hack/capture.js <out-dir> [state ... | --compare | --run]
```

## What the frames add to the dossier

- The corrected wall measures 1.90 : 1. That agrees with a 4K picture, 4096 × 2160, and with the designer's words on its resolution (I).
- The column of pairs has six columns numbered 001 to 006 and 47 rows, not eight columns (A-).
- The thick white double lines across the side monitors are lamps of the room, reflected on the glass. They run on over the black edge and are in the same place in two different states (A-). They are not a tube or a track, so the tribute does not draw them.
- With the net in red, the pieces on the lower left monitor are red too, with white labels (A-, `pp_bond`). In the other frame of the red net they are still white.
- In the wide frame the rings have curved lines like a globe at both sides (A-). Not built.

## Provisional

- **Every time and movement.** No permitted video exists, so nothing was measured. The order of the change comes from the storyboard (B) and the frames (A-).
- What a touch does, how the key is given, and what each button does.
- The transport lines, the triangles and the city map on the wall: the only source is the storyboard, a pencil drawing.
- The place of the tunnels, the coast and the laptop in the story.
- The fonts are free relatives of the originals, which are not identified.
- The rows of the tables are larger than in the frame, and there are fewer pairs, so that they can be read and touched.

## Visual references

- **Live view:** [fiction-os.genar.me/skyfall-q-hack](https://fiction-os.genar.me/skyfall-q-hack/)
- **Reference frames:** `refs/skyfall-q-hack/`
- **Comparisons:** `skyfall-q-hack/compare/`

## Sources

The robots.txt of each site was read on 2026-12-29 before the download, and none refuses our agent. The agent was `fiction-os-tribute/1.0`. Nothing was downloaded from YouTube.

- `sy_wall_red`: Shaun Yue, designer of screen graphics, <https://www.shaunyue.com/>. File `64ffe4824a833e9b6dfce80c_skyfall.crop_64_128040.jpg` on `cdn.prod.website-files.com`. The robots.txt of the site is empty; the host of the file answers 403 to that address.
- `pp_obfuscation`, `pp_boards1`, `pp_boards2`, `pp_maps`, `pp_map`, `pp_bond`, `pp_q-bond`: Pushing Pixels, interview with Shaun Yue, 6 April 2013, <https://www.pushing-pixels.org/?p=8784>. Files `skyfall-*@2x.jpg` in `https://www.pushing-pixels.org/wp-content/uploads/2013/04/`.
- `pp_walls-2015`: Pushing Pixels, interview with Andrew Booth of BLIND, 23 February 2015, <https://www.pushing-pixels.org/?p=9997>. File `skyfall@2x.jpg` in `https://www.pushing-pixels.org/wp-content/uploads/2015/02/`. The site asks for 10 seconds between requests; they were at least 11 apart.
- Fonts: Oxanium, Michroma and Share Tech Mono, <https://github.com/google/fonts>, SIL Open Font License.
- Labels: A- = seen in a frame without a film time; B = production material; C = third parties; I = inference
