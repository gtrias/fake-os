# CAPARRUT — tribute to the ship computer of Red Dwarf (1988)

## Intent

Bring to the browser a ship computer that is only a face on black, and let the visitor have an argument with it. The reference dossier is `memory/research/red-dwarf-holly.md`. The reference frames are in `refs/red-dwarf-holly/`.

The dossier asks for a homage with its own name, face, logo and texts. The layout, proportions and colours are measured on the frames. The face, the ship, the people, the crisis, the box and every line are the tribute's. *Caparrut* is Catalan for stubborn, from *cap*, head.

## Goals / Non-goals / Anti-goals

**Goals:**
- Build S1, the face in the monitor, first and best: a head that speaks, blinks, looks away and loses its patience.
- Give the pictures of the different periods: flat tones, plain, grey edge, blue field, blue ring.
- A small crisis with an end, solved by talking and by a box with two buttons, in a first visit and without a way to lose.
- Be different from ARNA (`kaizen-terminal/`): there a kind machine hides a fear behind a door; here a proud one is wrong, and the joke is in its face and its pauses.

**Non-goals:**
- The cockpit of the smaller ship and the status screens: nothing can be read in the only still.
- The flat screen of 2017 and the light golden frame: they are only on video.

**Anti-goals:**
- No name, person, phrase or logo of the series in the interface, and no face that looks like its actors.
- No film frame on the site. No network and no language model.

## How it's built

```
red-dwarf-holly/
├── index.html      # Bar, monitor, window, bridge, console, and the talk under them
├── style.css       # Places of each part, phone layout
├── fonts.css       # Subset of Bedstead, embedded
├── face.js         # The head as distances to shapes, and the five pictures, in two shaders
├── face.webp       # Fifteen ready poses of the same head, for a browser without WebGL
├── voice.js        # Letters to sounds: the shape of the lips and the synthetic voice
├── story.js        # Without a page: parser, clues, patience, home, box, log, every line
├── ship.js         # Monitor frame, lens, bridge, console, stars, places, label tape
├── app.js          # Performs a line: words, pauses, looks, screens; controls and keys
├── test.js         # Talk, voice, page on a stand-in for the DOM, protected names, in Node
├── capture.js      # Captures, comparisons, ready poses and real runs with headless Chrome
└── compare/        # Frame and build side by side
```

- **The head** is a list of simple shapes joined softly: skull, jaw, nose, lids, lips, curls. Sixteen numbers move it. It is drawn at 364 × 324, smaller if the machine is slow, and enlarged like old video.
- **A line** holds stage directions between the words: `{wait .8}`, `{look 1 0}`, `{mood cross}`, `{shut}`, `{view window}`. That is where the comic timing is.
- **The moon** in the window is the same head, in blue and mirrored, with the same lips and lids at the same moment. It rises with each clue.
- **Ten clues, three needed:** describe it, turn, brake, say hello, close the eyes, make a face, put out the lamp, measure, jump, ask the console.
- **Home** is one of eight places: one or two suns, green or orange, ring or no ring. The computer is wrong about two or three of them in each visit. The console shows which.
- **`prefers-reduced-motion`:** an answer comes at once, the face changes without moving, the places change without sliding.
- **Sound:** off by default. One buzz and one hiss through moving filters, made with Web Audio.

**Controls:**

| Screen | Action | Key | Pointer |
|---|---|---|---|
| All | Say something | type, `Enter` | field, buttons under it |
| All | Say the grey words, or show the rest of an answer | `Enter` on an empty line | the caption |
| All | Change screen | `F1` to `F4` | tabs |
| All | Go back to the monitor | `Esc` | tab |
| Monitor | Tap the glass | `Tab`, `Enter` | the face |
| Bridge | START, STOP | `Tab`, `Enter`, or type it | the two buttons |
| Console | Ask a question | `Tab`, `Enter` | the four groups of lights |

On a fresh visit the line has the focus: the first `Enter` shows the rest of the greeting, the second one says “What moon?”, and the first `Tab` goes to the button next to the line. None of them reaches the links of the bar.

```bash
node red-dwarf-holly/test.js
node red-dwarf-holly/capture.js <out-dir> [state ... | --compare | --cells | --run]
```

## What the frames add to the dossier

- The frame of series III–V has two steps: a lit band, then a darker one, then the glass. The glass is 218 × 194 of the 300 × 245 px of the still, 1.12 : 1.
- In that still, dark red runs out to the right of the hair and of the neck. It looks like the smear of a video camera (I).
- The grey edge goes from #7d7d7d to black in 11.5 of 176 px, 6.5 % of the width.
- The top cards of the bridge are drawings on lit panels: an outlined triangle with rings, a cream card with a black scribble, a fan of white strokes.

## Provisional

- **Every time and movement.** No permitted video exists, so nothing was measured.
- **The blue field.** The dossier saw it only in a thumbnail on YouTube. Its colours are used; there is no still to compare.
- **Who made the effect of the face is not known.** The credits name graphic designers and video effects, and no source links any of them to it.
- What the people of the stills cover: the desk and the full width of the lavender screen.
- The three repeated blocks of the console, and its proportions once put straight.
- The typed talk, the captions and their letters: the stills show no text by the face.

## Visual references

- **Live view:** [fiction-os.genar.me/red-dwarf-holly](https://fiction-os.genar.me/red-dwarf-holly/)
- **Reference frames:** `refs/red-dwarf-holly/`
- **Comparisons:** `red-dwarf-holly/compare/`

## Sources

The robots.txt of each site was read on 2026-12-29 before the download, and none refuses our agent; `starringthecomputer.com` has none. The agent was `fiction-os-tribute/1.0`. `reddwarf.co.uk` asks for 10 seconds between requests; they were 11 apart. Nothing was downloaded from YouTube, and nothing was requested from scifiinterfaces.com.

- `of_hunting_1` to `of_hunting_4`: official site, “Holly Hunting”, <https://reddwarf.co.uk/features/analysis/holly-hunting>. Files `holly_hunting_1.jpg` to `holly_hunting_4.jpg` under that address.
- `of_production_1`: <https://reddwarf.co.uk/series/1/production/production_holly.jpg>
- `of_ring`: <https://reddwarf.co.uk/database/mechanicals/images/Holly11.jpg>
- `of_sets_2`, `of_sets_3`: <https://reddwarf.co.uk/series/2/sets/sets_1.jpg>, <https://reddwarf.co.uk/series/3/sets/sets_1.jpg>
- `of_sets_4_bunks`, `of_sets_7_cockpit`: <https://reddwarf.co.uk/series/4/sets/sets_bunks.jpg>, <https://reddwarf.co.uk/series/7/sets/sets_cockpit.jpg>
- `wp_face`: Wikipedia in English, a non-free file used there under fair use, <https://upload.wikimedia.org/wikipedia/en/0/01/HollyRed.jpg>
- `stc_console`: Starring the Computer, <https://www.starringthecomputer.com/snapshots/red_dwarf_c64.jpg>
- Font: Bedstead by Ben Harris, public domain, <https://bjh21.me.uk/bedstead/>
- Labels: A- = seen in a frame without a film time; B = production material; C = third parties; I = inference
