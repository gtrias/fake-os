# DRAWER — homage to the system inside Superhot (2016)

## Intent

Rebuild how the text computer around Superhot looks and works: a file manager on a
curved glass, a chat, a warning, and red messages whose light leaves the window.
Places, bend, colours and times are measured on frames. The reference dossier is
`memory/research/piOS-superhot.md`. The frames are in `refs/pios-superhot/`.

It is a homage, not a copy. The name, the people, the story, the games, the pictures,
the two giant words, the labels and the lettering are the tribute's own. Its drawers are the folders of the disk.

## Goals / Non-goals / Anti-goals

**Goals:** S1 to S6 of the dossier: file manager, start, chat, red and broken states,
blocks and static, giant words. A visit has an end: every drawer open.

**Non-goals (not built):** the shooting game, the score in large letters, the drawing
that is uploaded, the symbol of the end and the credits.

**Anti-goals:**

- No name, word, label, file, phrase, logo or sound of the game in the interface.
  `test.js` looks for them.
- No frame of the game on the site: only links to the sources.
- Never more than three flashes a second, and none with reduced motion.

## How to use it

| Action | Keys | Press |
|---|---|---|
| Choose, open, go back | arrows, `Enter`, `Esc` | a line, the same line again, `/..` |
| Answer on the line | any key writes; `Enter` sends | the screen |
| Spider: one step; wait one beat | arrows; `Space` | beside her; on her |
| Lamps | arrows, `Enter` | the lamp |
| Turn the moon, move the boat | left and right | left or right half |

The machine has the keyboard from the first moment. `Tab` goes on to what is under the
screen, never to the bar.

## The story

One number, `step`, only goes up. `core.js` says for each step what is on the disk, what
the note says and who is on the line.

| Step | What there is to do |
|---|---|
| 0 | Berta calls: `line.exe` |
| 1 | `spider.exe`, first wall |
| 2 | somebody else is on the line |
| 3 | the cellar is shut. A letter says that its word is the name of a boat, and that there is a picture of her |
| 4 | walls 2 and 3, in the cellar |
| 5 | the last talk |
| 6 | `last.txt` |
| 7 | every drawer is open |

**Spider.** A step of the spider is a step of the rain, and nothing moves between them.
Each wet column has a drop every 8 or 12 rows, which falls 1, 2 or 3 rows in a step, down
to the first ledge. Grey dots show the places that it will pass in the next step. The rain
repeats every 24 steps, so a program can look at every state: the shortest ways are 19,
67 and 80 steps. After three falls, `N` goes on to the next wall.

## How it's built

```
pios-superhot/
├── index.html        the screen, the row of keys for phones, the bar of the site
├── style.css         the place of the screen on the page
├── font.js           the alphabet, dot by dot, and the blocks and lines of a box
├── screen.js         a page of characters: bend, halo, red light
├── core.js           disk, story, talk, spider and lamps. No page
├── pictures.js       boat, candle, moon and the strokes of the giant words
├── app.js            each screen, keys, pointer, sound
├── test.js           rules, disk, and a whole visit by its keys
├── capture.js        captures, and whole visits in Chrome
├── capture.solve.js  the shortest way up a wall; not deployed
└── compare/          each frame next to the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests.

```bash
node pios-superhot/test.js
node pios-superhot/capture.js <out-dir> [state ... | story | phone | calm | flash]
```

## The page and the glass

All the stills fall on one page of **64 × 24 characters**, in the middle of a screen of
96 × 27 cells. A cell is 40 × 80 px in the 4K stills: 8 × 16 dots of 5 px.

| Part | Columns | Rows |
|---|---|---|
| Manager: frame | 3–60 | 0–23 |
| Names, kinds, panel | from 4, 17, 27 | from 1 |
| Lines between them | 16, 25 | |
| Status line, path | | 21, 22 |
| Clock, version | end at 57 | 0, 23 |
| Message box | 27–58 | from 1 |
| Chat: frame | 0–63 | 0–23 |
| Friend's boxes end; player's begin | 61; 2 | from 1, without gaps |
| Warning: title, lines, box | centred | 8; 10, 11; 13–15 |

The bend was fitted by least squares to 282 points along the lines of two stills. With
*x* and *y* in cells from the middle of the glass:

```
x' = x (0.99433 − 2.398e-4 y² + 2.61e-6 x² + 5.3e-9 y⁴)
y' = y (1.00053 − 2.293e-5 x² + 4.18e-5 y² − 1.3e-9 x⁴)
```

The root mean square error is 0.16 dots, 0.8 px in the 4K stills. Each cell is drawn as a small
slanted plate, which is also why thin seams show in the lines, as in the frames.

**Light.** Three layers: a near halo, a wide one, and light that runs about seven cells
along the row. White shines much more than grey. The page keeps the brighter of the text
and its halo, not their sum, so grey stays grey (`#afc0c6`). The red light is added over
all of it: `#340203`, one row high, from edge to edge.

## What the frames add to the dossier

- The page of 64 × 24 characters. The dossier counts about 57 for the manager, which is
  the inside of its frame.
- The manager and the chat are on the same page, so they have the same bend.
- Horizontal and vertical lines are characters: they break where the cells meet.
- The line between names and kinds is white beside the entries and grey below them.
- Blocks, static, rectangle, diamond and red noise are made of block characters of the
  same page, not of free pixels.
- The boxes of the chat follow each other without an empty row, and a box grows while it
  is written.

## Times

| What | Value | Source |
|---|---|---|
| Start | 0.8 · 1.8 · 4.9 · 6.6 · 7.2 s | recording (A-) |
| Letters of the start | 40 a second | recording (A-) |
| Friend; cursor | 32 a second; 0.22 s on, 0.42 s off | Steam animation (B) |
| Keeper | 15 a second | recording (A-) |
| Blocks, rectangle, static | 0.9, 1, 5.2 s | recording (A-) |
| Words | 0.9, gap 0.8, then 1 s each | recording (A-) |

Any key ends the start, the static and the words.

**Reduced motion** (asked by the computer, or `Calm` in SETUP): the start is complete at
once, the static is one line of text, messages come whole, pictures stand still and both
words are shown together. `capture.js flash` measures the light of the whole screen 30 times a
second from the blocks to the last word.

## Provisional

- How the bar moves in the list: only still frames (I). Here it jumps.
- That any key writes an answer already chosen (I), and that it writes two letters a time.
- The friend's rhythm inside the game.
- When the diamond and the red blocks come, and for how long.
- The clock: it shows the visitor's hour.
- Red text is as dark as in the frames, so its contrast is low. `SETUP` can change the
  glow, and everything is also said to screen readers.
- Under 700 px the page has 38 columns, with the panel under the list. No frame shows this.
- Sound is synthesised here and off by default. The dossier has no data on the original.

## Visual references

- **Live view:** [fiction-os.genar.me/pios-superhot](https://fiction-os.genar.me/pios-superhot/)
- **Reference frames:** `refs/pios-superhot/`
- **Comparisons:** `pios-superhot/compare/`

## Sources

robots.txt read on 2026-12-29: interfaceingame.com allows all; archive.org closes only
`/control/` and `/report/`; the image host of Steam has none (404). Nothing comes from
YouTube.

| Files | Source |
|---|---|
| `iig_*` | [Interface In Game, Superhot](https://interfaceingame.com/games/superhot/), 3840 × 2160. Each file is `https://interfaceingame.com/wp-content/uploads/superhot/superhot-<name>.jpg` |
| `ss_3_chat`, `ss_7_manager` | [SUPERHOT on Steam](https://store.steampowered.com/app/322500/): [chat](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/322500/ss_7d2f3db42595a665912155fa44a9b65f807fd483.1920x1080.jpg), [manager](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/322500/ss_298fcbe1a5464113bfcd77c521b5318a76a31b40.1920x1080.jpg) |
| `ex_*`; the number is the second | Animations of the same page: [b4bb](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/322500/extras/b4bb2273c6c641b49c6b79f84a9a1f5a.mp4), [5ef5](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/322500/extras/5ef5196a14c8c627c14a443587972785.mp4) |
| `wl_*`; the number is the second | [World of Longplays, Xbox One Longplay 033](https://archive.org/details/Xbox_One_Longplay_33_SUPERHOT), played by Spazbo4, uploaded by World of Longplays |

- Credits and story: [Wikipedia, Superhot](https://en.wikipedia.org/wiki/Superhot) (C).

Labels: A- = seen in a frame, with its source; B = production material; C = third parties; I = inference.
