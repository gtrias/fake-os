# PLUMBLINE — tribute to the desktop of The Operator (2024)

## Intent

Reproduce the work computer of The Operator: a dark desktop with floating windows, a register of people, an officer who writes in a column on the right, and a cyan line that joins the open question to its answer. The reference dossier is `memory/research/the-operator-fbi.md`. The reference frames are in `refs/the-operator-fbi/`.

The dossier asks for a homage with its own name, agency, seal, people and texts. A plumb line is a weight on a string: it shows what stands straight. Here a line shows whether an answer holds.

## Goals / Non-goals / Anti-goals

**Goals:**
- Build S1 (the desktop with the register of people) and S1b (the linking mode) from the front stills.
- A short case that a first visitor can finish, in which the register is wrong about a person.
- S0 (start-up and sign-in) and S2 (menu, terminal, calculator, notepad), which have a front still each.

**Non-goals:**
- S3, the old blue evidence system. It belongs to the plot of the game.
- The video player, the face mesh, the phone map, the chemical analysis and the audio player.
- The office monitor of the trailer.

**Anti-goals:**
- No name, seal, motto, program, message or picture of the game in the interface.
- No portrait or data of a real person. Nobody under age appears.
- No dead end: a wrong answer gets a reply and costs nothing.

## The case

An empty van stands by a ferry slip with its engine running. WHEELBASE says that it belongs to Dorothea Vance. ROLLCALL says that she died in 1989, and the desk puts a tick on that answer. The visitor has to prove the card wrong with a later date, find whose death it was, find where she went, and put the card right.

The file `About_ROLLCALL` explains the mistake: papers are matched by first name, the first three letters of the last name, and the date of birth.

## How it's built

```
the-operator-fbi/
├── index.html      # The desk: bars, desktop, call column, sign-in
├── style.css       # Colours and layout, in pixels of the 1920 x 1080 frames
├── story.js        # People, vehicles, files, talk and rules of the case, without a page
├── art.js          # Seal, icons, portraits and photos, as SVG
├── app.js          # Windows, call, linking, terminal, calculator, sound
├── lettering.py    # Makes the five fonts; not used by the page
├── plumb-*.woff    # Plumb Mono (own drawing) and Plumb Sans (Source Sans 3, cut down; OFL.txt)
├── test.js         # The case without a page, then the page in one headless Chrome
├── capture.js      # Captures in the states of the frames, and a whole visit by keyboard
└── compare/        # Frame and build side by side: compare_<screen>.jpg
```

- **Layout:** one unit is one pixel of the frames. The stills are flat and seen from the front, so there is no perspective to correct.
- **Type sizes** come from the width of words in the stills, divided by the width of the same words in the font.
- **Clock:** every wait goes through one clock in `app.js`. The test stops it and moves it by hand.
- **The next step:** `guide()` knows the next useful control. The `?` shows it, and the focus goes there when the focused control disappears.
- **`prefers-reduced-motion`:** no start-up text, no moving line, no pulse.
- **Narrow screens:** one window at a time; the call has its own page, opened from the bar at the bottom.
- **Sound:** off by default; oscillators only.

**Controls:**

| Action | Key | Pointer |
|---|---|---|
| Sign in, pick up, answer | `Enter` | the button |
| Bring the next message at once | `Enter` in the call | click on the messages |
| Go to the next control | `Tab` | |
| Answer the open question | `Enter` on the yellow box, `Tab` or arrows, `Enter` | the box, then the fact |
| Leave the linking mode, the menu or the hint | `Esc` | click outside |
| What now? | `Enter` on `?` | the `?` |
| Move a window | | drag its title |
| Terminal | `help`, `ls`, `cd`, `open`, `find`, `date`, `whoami`, `clear`, `exit` | |

```bash
node the-operator-fbi/test.js
node the-operator-fbi/capture.js <out-dir> [state ...]
node the-operator-fbi/capture.js <out-dir> --narrow [state ...]
node the-operator-fbi/capture.js <out-dir> --play [360]
```

## What the frames add to the dossier

- **Linking (A-):** in the trailer the tint takes about 0.27 s (18.70–18.97). The line starts at both ends at once and meets in the middle about 0.5 s later (19.10–19.60). The tick appears where the halves meet.
- **Files (A-):** the bar goes from 56 % to 96 % in 0.34 s (7.33–7.67), about 120 % a second.
- **Search (A-):** the card takes the place of the search in the same window (11.40–11.47). `ss2` shows two windows, so a second one can be opened.
- **Letters (I):** the clean sans agrees with Source Sans in shape and in the width of words, small capitals included.
- **Fringes (A-):** the red of the whole picture sits about one pixel to the left and the blue about one to the right.

## Provisional

- The rhythm of the messages, the length of a search (0.9 s) and of a call. The trailer is a montage and cannot give them.
- The red cross and the reply for a wrong answer, the waiting call, and what the `?` does.
- The commands of the terminal, except `ls` and `cd`, which `ss5` shows.
- The colour fringe is on letters, icons and window edges, not on the whole picture.
- The bend of the glass is only in the last line of the sign-in warning.
- Labels such as `RECORD FACTS`, `CLEARANCE DENIED` or `PICK UP` replace those of the game.

## Visual references

- **Live view:** [fiction-os.genar.me/the-operator-fbi](https://fiction-os.genar.me/the-operator-fbi/)
- **Reference frames:** `refs/the-operator-fbi/`
- **Comparisons:** `the-operator-fbi/compare/compare_*.jpg`

## Sources

- Dossier: `memory/research/the-operator-fbi.md`
- Stills `ss0`–`ss12`, Announcement Trailer (`ann`) and Future Game Show Trailer (`fgs`): [Steam, The Operator](https://store.steampowered.com/app/1771980/The_Operator/). The robots.txt of the shop allows the page; the hosts of the pictures and the trailers have none (404). Read on 2026-12-29 with an honest user agent.
- [Wikipedia, The Operator (video game)](https://en.wikipedia.org/wiki/The_Operator_(video_game)): author, year of the story, inspiration.
- Font: [Source Sans 3](https://github.com/adobe-fonts/source-sans), SIL Open Font License.
- Labels: A- = seen in a frame or an official still; B = production material; C = third parties; I = inference
