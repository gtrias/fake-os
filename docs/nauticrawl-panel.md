# MUDLARK — tribute to the control panel of Nauticrawl (2019)

## Intent

Rebuild the panel of the walking machine: the round sonar, the large screen, the terminals, the dials and the red handles. And keep what makes it fun: a machine without a manual, learnt by touching it. The reference dossier is `memory/research/nauticrawl-panel.md`. The reference frames are in `refs/nauticrawl-panel/`.

It is a homage. Layout, proportions and colours are measured on screenshots that Steam publishes. The name, the lake, the people, the rules, the goal and all texts are the tribute's. A mudlark is somebody who looks for useful things in the mud of a river.

## Goals / Non-goals / Anti-goals

**Goals:**
- The main panel first, and best: one front view, as in the open screenshot.
- One goal that a first visitor understands from a note: three lamps, before the ferry comes.
- Learning by touch: every control answers, and what is understood gets a label.

**Non-goals:**
- The game. This is only the machine inside its story, with other rules.
- A night that can be lost.
- The upper station and the crystal screen.

**Anti-goals:**
- No name, text, sign or solution of the game in the interface. The solutions were not looked up.
- No enemies and no weapons. The one large animal in the lake sleeps, and may come along.

## How it's built

```
nauticrawl-panel/
├── index.html      # The bar, the canvas, the note, the words
├── style.css       # The note and the words around the panel; another order on a narrow screen
├── lake.js         # The lake bed in six-sided cells, what is seen from one, the shortest way
├── type.js         # The letters of the screens, as strokes
├── works.js        # The rules: battery, oil, steam, heat, walk, lamps, hints; no page
├── words.js        # Everything the machine and the page say; no page
├── panel.js        # The panel: what stands still, and what moves
├── app.js          # Hands, views, clock, sound
├── test.js         # Rules without a page, then the page in headless Chrome
├── capture.js      # Comparisons, and a real night that measures the answer to a key
└── compare/        # Frame and build, side by side
```

- **Places:** all measures are in a frame 1568 wide, the size at which the open screenshot (`ss4`) was measured. Other shots are nearer to the panel; the scope gives their scale: 1.54 for `ss6`, 1.38 for `ss2`, 1.88 for `ss9`. The large screens of `ss6`, `ss7` and `ss9` were made straight by their four corners before the frame and the box were measured.
- **Two layers:** metal, leather and frames are painted once for each light (off, blue, amber, red, with or without the work light). Needles, screens, lamps and levers are painted over them.
- **Hands:** each control is a real button over the canvas, so Tab, Enter and a screen reader work. A button is never removed. Its name is what it looks like, until the visitor has understood it.
- **Scope:** rays from the machine to the rock, joined to straight edges. The newest view is bright; the older ones are kept in a second canvas, which is turned under the glass.
- **Lamps:** the hum is a curve through four heights. Each thin lever sets one quarter.
- **Narrow screen:** the same parts, one below the other, with the words fixed at the lower edge.
- **Rest:** when a needle only creeps, there are two or three pictures a second. When nothing moves, nothing is drawn. If the moving layer needs more than 400 ms, the next picture has fewer points; quick pictures bring them back.
- **`prefers-reduced-motion`:** turns, paces and sectors are there at once, nothing trembles, no ring closes. The button Still does the same.

**Controls:**

| Action | Keyboard | Pointer |
|---|---|---|
| Any control | `Tab`, `Enter` | press it |
| Turn, walk | `←` `→`, `↑` | wheel, tall red lever |
| Let steam out | `↓` | red handle on the lower dial |
| Look round, knock | `L`, `K` | blue buttons |
| Thin levers | `↑` `↓`, `←` `→` to the next | pull them |
| Hint, scope in words | `H`, `R` | buttons on the note |
| Panel, scope, large screen | `F1` `F2` `F3`, `Esc` back | tabs |

## How to test

```sh
node nauticrawl-panel/test.js          # rules, then the page; one browser
node nauticrawl-panel/test.js --rules  # only the rules
node nauticrawl-panel/capture.js       # comparisons, needs refs/nauticrawl-panel/
node nauticrawl-panel/capture.js --visit # a real night by keyboard
```

## Sources

- Steam, store page with the screenshots and the teaser: <https://store.steampowered.com/app/922100/>. Its robots.txt was read first (2026-12-29); the hosts of the pictures and of the video have none (404).
- Interviews with the author: [Film Stories](https://filmstories.co.uk/gaming/deep-dive-a-chat-with-the-creator-of-nauticrawl/) and [Artribune](https://www.artribune.com/progettazione/new-media/2020/01/intervista-andrea-interguglielmi-videogioco/), as quoted in the dossier.
- Not used: the site of the developer, which refuses our reader; YouTube; and the closed picture sites.

## What still differs

- The cabin of the game is a scene with real lights, dust and blur. Here it is drawn flat, sharper and a little brighter.
- The leather has loose folds in the game. Here the cushions are regular.
- The log shows about 28 lines in the game. Here it shows 19, with larger letters.
- The side screens stand at a slight angle in the game. Here they are straight.
- The marks on the sonar, the corner of the warning box, the flap and the signs on the dials are our own drawings.
- The grid of points has four levers here, and two in the game.
- In the red light, the game still shows its log. Here red always comes with the warning box.
