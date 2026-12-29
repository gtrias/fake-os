# PRECINCT OS — homage to the police laptop of The Batman (2022)

## Intent

Rebuild the desktop on which a storage device is decrypted, as a desktop that works, and give the decryption a purpose: not to expose people, but to find somebody who would like to be found. The dossier is `memory/research/the-batman.md`; the frames are in `refs/the-batman/`.

The dossier asks for a homage. Places, sizes, colours and times are measured on the design that the studio published. The name, the city, the people, the texts, the pictures and the riddles are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the desktop, the notice, the bar, the explorer and the pictures, laid over the design and compared.
- S2 the mail and the notices of sent mail, S3 the page of clips with its lock.
- A real desktop: windows move, overlap and keep the focus; files open; the search looks through files, mail and letters.
- A night with an end that a first visit can reach, by keyboard, mouse or touch.

**Non-goals**
- S4, the other computer: the only frame is a tilted layout sheet.
- The green terminal on a tablet and the dark version of the page of clips.

**Anti-goals**
- No name, sign, cypher or sentence of the film in the interface. The test looks for them.
- No danger: no crime, no threat, no countdown. The clock follows the story, and nothing can be lost.
- Nobody in the pictures. The man who took them says why.
- No mail that sends itself. In the film the program sends the pictures out alone; here the visitor reads the text and chooses who gets it.

## The visit

1. **The stick.** A notice says VOLUME LOCKED and asks a riddle.
2. **Part 1** opens 48 pictures of lit windows, all taken at ten to three. Twelve cover the screen. One clock in them is wrong, and it is half hidden: a window has to be moved.
3. **Part 2.** He has rung the night desk four times. The search finds the reports.
4. **Part 3.** He has written three letters. The mail filter took them for junk, and the last one has his name.
5. **Part 4** leads to his page. One clip is locked, and the eleven blocks of the notice have almost all of its key.
6. **Who should know?** Seven places are awake at that hour. The visitor ticks them and sends the mail, or tells nobody and goes alone. Both are an end.

Each riddle has three hints; the last one tells the word. The first comes by itself after 90 seconds without news.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Back to the notice | `S` | red flag at the top, first icon below |
| Search | `/` | field at the lower left |
| Mail, files | `M`, `F` | icons below |
| Next window, close it | `W`, `Esc` | press it, × |
| Move a window | arrows on its title | drag the title |
| Pictures side by side, close them | `T`, `P` | buttons of the explorer |
| Files, folders, messages, pictures | arrows, `Enter` | press them |
| Hint, help | `?`, `H` | HINT, H |
| Skip the entrance | `Enter` | press the background |

The keys with a letter work when the visitor is not writing.

## How it is built

- Plain HTML, CSS and JavaScript, no request to the network. `story.js` has the night and the answers and runs without a page; `pictures.js` draws the pictures and the clips; `app.js` has the windows and the programs.
- **One unit.** `--u` is 1/1500 of the width of the design. At 1500 × 844 the desktop can be laid over a frame of the design, four times larger.
- **Measured movement.** The notice follows a list of places and widths, one for each frame of the design. The other steps have the same number of frames as there.
- **Time.** The page has its own clock. When nothing moves, nothing runs; a test moves the clock by hand.
- **Pictures** are drawn on a canvas once, when they open. No WebGL.
- **`fonts.css`** is made by `fonts.py`: subsets of two open faces.
- **Focus.** When a button goes away, the focus goes to the next action. If the visitor is reading something else when a notice comes back, the focus stays there.
- **`prefers-reduced-motion`:** every step ends at once; a clip shows one picture for each line.
- **Narrow screens:** one window at a time, the directory in a drawer, buttons for a finger.
- **Sound:** off by default, own synthesis.

## Test

`node the-batman/test.js` (needs Chrome; `--rules` for the part without it). It checks that each riddle opens with its word and with no other, that each word can be found, that the film's names stay out, that the first `Tab` and `Enter` of a fresh visit act inside the tribute, the times of the entrance and of the bar, that windows move and overlap, that the focus is never lost, a whole night by keys, and another by touch at 360 px without motion.

Captures: `node the-batman/capture.js <out-dir> [state …]`. With `--play` it makes a whole visit with real keys, in real time and without the hooks.

## What the frames add to the dossier

- The sign in the notice is an octagon, not a circle.
- The explorer has ten columns, and the last row has eight files: 48.
- The brightest part of the background is at 39 % and 45 % of the screen, lower than noted.
- The pictures do not open at full size: each grows for about four frames.
- The files `0000` and `0002_THE-BATMAN-RATAALADA.jpg` show the green desktop on a tablet; `0001` and `0003` show the terminal. The dossier has them the other way round.

## Provisional

- **All times.** They are counted on the moving pictures of the design (25 frames a second), not on the film.
- Every small text of the directory: it cannot be read at 375 px.
- What a click does. No frame shows anybody using this desktop, except a pointer over the mail and one on the dialog of the video.
- The typefaces.

## What still differs from the film

- On film the laptop is much darker and at an angle. The night colours are the film's, made 1.5 times lighter; the page starts with the design's.
- The notice gets longer to hold a riddle and a field. While it unlocks, it has the design's size again.
- The pictures are drawings of empty places, brighter than the film's photographs, because their clocks must be read.
- The mail window is more than twice as wide as in the design, has the sender in each message, and fewer folders.
- The page of clips is a window of this desktop, with three clips and fewer comments; in the film it fills another monitor.
- The two columns of files have even steps; in the design they are irregular. The strip under the menu bar and the icons of the task bar are simpler.

## Sources

- Dossier: `memory/research/the-batman.md`
- Frames: Territory Studio, [The Batman](https://territorystudio.com/project/the-batman/). Its robots.txt closes only one internal file. Seventeen files were fetched, one every three seconds.
- Faces: [Bai Jamjuree](https://github.com/google/fonts/tree/main/ofl/baijamjuree) and [Noto Sans Mono](https://github.com/google/fonts/tree/main/ofl/notosansmono), SIL Open Font License 1.1
- Labels: A- = seen in a frame without film time; B = production material; C = third parties; I = inference
