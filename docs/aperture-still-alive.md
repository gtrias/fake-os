# GLOWWORM — homage to the end credits of Portal (2007)

## Intent

Homage to the terminal that closes *Portal* (Valve, 2007): a letter typed on
the left, a list of names climbing on the right, and under it a drawing made of
characters that changes with the words. Reference dossier:
`memory/research/aperture-still-alive.md`. Frames: `refs/aperture-still-alive/`.

The dossier asks for a homage, so everything on the screen belongs to the
tribute. GLOWWORM (a small beetle that glows at night, like a tiny lamp) is the machine of a
lighthouse, station of the invented Ostrel Lamp & Signal. It writes a last
letter to the keeper who has just left. Its letter, names, boats and nine
drawings were made for this page. The song of the game, its words and its
melody are not used.

## Goals / Non-goals / Anti-goals

**Goals:**

- The credits terminal in all its moments: empty frames, four pages of letter,
  list, drawings and closing message.
- The grid, colour, type and typing rhythm of the game.
- A visitor who can play, pause, restart, change page and type orders.

**Non-goals (not built):**

- The sign of the test chambers (dossier S2).
- The credits and signs of *Portal 2* (dossier S3).

**Anti-goals:**

- No name, logo, text, drawing, song or melody of the game.
- No glow or scan lines: the game shows flat text.

## How to use it

| Action | Keyboard | Pointer |
|---|---|---|
| Play, pause | `Space` | button, or press the screen |
| Restart | `Home` | button |
| Change page | `←` `→` | buttons `1`-`4` |
| Type an order | just type, then `Enter`; `Esc` clears | field and Send |
| Sound | order `SOUND ON` | button |

Orders: `HELP`, `PLAY`, `PAUSE`, `RESTART`, `PAGE 1`-`PAGE 4`, `SHOW KEEPERS`,
`DRAW` with the name of a drawing (or the name alone), `SOUND ON`, `SOUND OFF`.

In the game nobody can touch this screen. Every control is an addition. What a
visitor types appears in the right panel, because the list of the game also
opens with an order after a `>`.

## How it's built

```
aperture-still-alive/
├── index.html   the three zones of the screen and the controls
├── style.css    measures of the captures, 360 px layout, embedded type
├── content.js   letter, list and drawings, with their seconds
├── app.js       the screen as a function of time; orders, keys, sound
├── test.js      DOM-stub tests
├── capture.js   captures with headless Chrome; fails on console errors
├── GUST-FONT-LICENSE.txt
└── compare/     each game screenshot next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside
the folder. The screen depends on one number, the second of the sequence.

**Measures** (1024 × 768 screenshots; four of them agree to the pixel):

| Item | Value |
|---|---|
| Character | 10 px wide; rows of 23 px, 18 px in the drawing |
| Left panel | x 6-495, y 18-730; 49 dashes, 29 bars at each side |
| Right panel | x 504-1009, y 18-392; 49 dashes, 16 bars; 15 rows |
| Double edge in the middle | bars at x 494.5 and 504.5 |
| First baseline | y 43 on the left, 52 on the right |
| Drawing | 40 × 20 characters, x 561-961, first baseline y 408 |

**Colour.** `#dea111` on black, from the thickest strokes of the 1600 × 1200
screenshot. The dossier proposes `#c8a03c`, sampled from video: video and small
JPEG files grey thin coloured strokes. Our capture, saved with the same
colour reduction, gives `#cda240`; the game at that size gives `#d4a22a`.

**Type.** Glowworm Mono, a renamed subset of TeX Gyre Cursor Bold. Its letters
match the 1600 × 1200 screenshot closely.

**Drawings.** Own vector shapes, averaged over a grid of 40 × 20 cells and
turned into characters from light to dense.

```bash
node aperture-still-alive/test.js
python3 -m http.server 8741 &
node aperture-still-alive/capture.js /tmp/glowworm               # all states
node aperture-still-alive/capture.js --probe 360 /tmp/m.png     # 360 px wide
```

## Accessibility

- `prefers-reduced-motion`: nothing starts or blinks by itself. It opens on a
  finished page; if you press play, whole lines appear and the list turns in
  blocks of 14.
- Below 640 px the three zones go one under the other, with 12 and 7 rows that
  follow the cursor.

## Provisional

- **All the times** come from the dossier (video AX) and could not be measured
  again: YouTube asked for a bot check. They are: frames at 0.8 s, text at 1 s,
  list at 10 s, first drawing at 24 s, pages at 55, 107.5 and 158.5 s, wipe at
  179.5 s, 9.5 characters per second, one name every 0.76 s, cursor of 0.64 s.
- **Typing of the list** (I): spread over the 0.76 s of each line. The dossier
  says about 0.3 s, but the eight screenshots taken while it runs all catch a
  half-typed line. With 0.3 s that would be very unlikely.
- **Start of each line of the letter**: own, to suit its words. The changes of
  drawing keep about the pace of the game.
- **Cursor of the list** before 10 s (I): hidden.
- **After the message** (I): the last lines climb and the screen waits.
- **Type** (I): the name of the game's font is unknown.
- **Orders, answers and controls**: additions.
- **Sound**: own synthesis, off by default. Clicks and slow broken chords in
  another key and metre. The game has only its song.

## Notes for the dossier

- The closing message starts while page 4 is still on the left
  (`sc_17295299`), about a second before the wipe.
- At 1024 × 768 the left panel has 29 bars and the right one 15 rows. The whole
  drawing fits. At 1600 × 1200 it is cut at the bottom, also in 4:3.
- The bars stand half a row below the text at 1024 × 768 and level with it at
  640 × 480 and 800 × 600.

## Sources

Screenshots published by players on Steam Community (its robots.txt allows
these pages):

| File | Page | What it shows |
|---|---|---|
| `sc_150298576_page1_start.jpg` | [150298576](https://steamcommunity.com/sharedfiles/filedetails/?id=150298576) | start of page 1: the list opens with its order; no drawing yet (1024×768) |
| `sc_408213427_page1_full.jpg` | [408213427](https://steamcommunity.com/sharedfiles/filedetails/?id=408213427) | page 1 complete, cursor on the next row (800×600) |
| `sc_69322542_page2_typing.jpg` | [69322542](https://steamcommunity.com/sharedfiles/filedetails/?id=69322542) | page 2 while it is typed (1024×768) |
| `sc_3706090216_page2_full.jpg` | [3706090216](https://steamcommunity.com/sharedfiles/filedetails/?id=3706090216) | page 2 complete; base of the measures (1024×768) |
| `sc_91267964_page3_typing.jpg` | [91267964](https://steamcommunity.com/sharedfiles/filedetails/?id=91267964) | page 3 while it is typed (1024×768) |
| `sc_361039467_page3_1600.jpg` | [361039467](https://steamcommunity.com/sharedfiles/filedetails/?id=361039467) | page 3 at the largest size; colour and letterforms (1600×1200) |
| `sc_161445214_page4_cursor.jpg` | [161445214](https://steamcommunity.com/sharedfiles/filedetails/?id=161445214) | page 4 just wiped, cursor alone (1024×768) |
| `sc_17295299_page4_full.jpg` | [17295299](https://steamcommunity.com/sharedfiles/filedetails/?id=17295299) | page 4 complete while the closing message starts (640×480) |
| `sc_31313311_closing.jpg` | [31313311](https://steamcommunity.com/sharedfiles/filedetails/?id=31313311) | closing message, left panel empty (640×480) |

- Dossier: `memory/research/aperture-still-alive.md`, for the times and the
  order of events.
- Type: [TeX Gyre Cursor](https://www.gust.org.pl/projects/e-foundry/tex-gyre/cursor),
  GUST Font License.
- Portal belongs to Valve; «Still Alive» is by Jonathan Coulton. This is a
  homage and is not affiliated with them.

Labels: A- = seen in a game screenshot or, for the times, in the dossier's
clip; I = inference or own.
