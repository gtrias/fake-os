# HOLDFAST — tribute to the command screens of Mockingjay, Part 1 (2014)

## Intent

Rebuild the screens of the underground command room: first of all the round scope in amber, then the consoles, the plan and the fans. And give them a kind purpose. The reference dossier is `memory/research/mockingjay-d13.md`. The reference frames are in `refs/mockingjay-d13/`.

It is a homage. Layout, proportions and colours are measured on stills that Cantina Creative published. The name, the place, the people, the codes and all texts are the tribute's. A holdfast is the part of a seaweed that grips the rock.

## Goals / Non-goals / Anti-goals

**Goals:**
- The round scope first, and best, in its two versions: the table of the film and the screen of the set.
- One goal for the visitor: 140 of 140 people home before the storm is over.
- A count that matters: who is counted wrong stands before a shut door, and the visitor has to look again.

**Non-goals:**
- A game that can be lost. The worst night is a long one.
- The picture wall, the light table and the glass board of the film.

**Anti-goals:**
- No name, emblem or text of the film in the interface.
- No enemies, weapons or orders. The scope hears people who asked to be looked for, all of them grown up.
- No movement presented as measured. No permitted source shows the screens in motion.

## How it's built

```
mockingjay-d13/
├── index.html      # The bar, the canvases, the words, the keys
├── style.css       # The room around the screens; another order on a narrow screen
├── chart.js        # The two charts, traced; tunnels, doors and the shortest way
├── type.js         # The lettering, as strokes
├── night.js        # The rules: people, doors, lift, fans, ice; no page
├── story.js        # All words outside the screens; no page
├── scope.js        # The round scope and its sight
├── walls.js        # Wheel, levels, plan, fans, iced tunnel
├── app.js          # Hands, views, clock, sound
├── test.js         # Rules without a page, then the page in headless Chrome
├── capture.js      # Comparisons, and a real night that measures the answer to a key
└── compare/        # Corrected frame and build, one above the other
```

- **Perspective:** on both scopes the grid of small crosses is square, and its crosses give the correction. After it, the ring is round to within one percent, and the grid has the same step on both: 0.152 of the radius. For the sight and the plan, where the grid is weak, the correction is the one that makes all rings round with one middle.
- **Units:** `chart.js` uses 400 for the inner radius of the ring, with the middle at 500, 500. The other screens keep the pixels of their corrected frame.
- **Two charts, one night:** both charts have the same places and the same tunnels, with other points. A way takes as long in each, so the chart can change while people walk.
- **Light:** a conic gradient over a ground that is drawn once. Ground, lines, plan and console are kept until the size changes.
- **Shares:** twelve fans. Three shares move one door, the lift or a heater. The air falls when fewer fans blow than the house breathes, and below 40 percent everything is slow.
- **Pace:** the scope draws at most about 20 pictures a second, the other screens 8. After a slow picture the page rests as long as the picture took. A picture of more than 400 ms makes the next one smaller. Paused, before the watch and after the night, nothing is drawn.
- **`prefers-reduced-motion`:** the light stands still, lamps and marks do not pulse, fans do not turn. People still walk, because that is the night. The button Still does the same.

**Controls:**

| Action | Keyboard | Pointer |
|---|---|---|
| Next action | `Tab`, `Enter` | the bright button |
| Choose a group | `←` `→` | its mark, or its tag on the board |
| Bring the line level | hold `←` or `→` | hold a button, or pull sideways on the scope |
| Count | `1` to `6` | the numbers |
| Door | `1` `2` `3` | the button, or the door on the scope |
| Hall | `1` `2` `3` | the button, or the hall on desk and plan |
| Shares | `←` `→` on the desk | the buttons, or a segment of the wheel |
| Everything in words | `R` | Read the scope |
| Pause | `P` | Pause |
| Scope, desk, plan, fans | `F1` to `F4` | tabs in the bar |

## Checks

```sh
node mockingjay-d13/test.js            # everything
node mockingjay-d13/test.js --rules    # only the rules and the words
node mockingjay-d13/capture.js         # comparisons; needs the reference frames
node mockingjay-d13/capture.js --visit # a real night by keyboard
```

## Sources

- Cantina Creative, project page with the film stills and the on-set stills: <https://www.cantinacreative.com/film/hunger-games-mockingjay>. Its robots.txt was read first (2026-12-29) and admits all agents for this page.
- Not used: the two reels of the studio on Vimeo, YouTube, and the sites that refuse our reader.

## What still differs

- The marks of the film chart are round in the film. Here they have six sides and a number.
- The ground of the set screen is an aerial photograph. Here it is made from noise, with less detail.
- The photographed screens are out of focus, with glow and colour fringes. Here they are sharp.
- The levels have more and smaller lines in the film.
- The plan has more cracks and fragments in the film, and three small signs at its left side that cannot be read.
- In the film, two blue segments and part of a third can be seen in the wheel. Here three are blue at the start, and the visitor changes them.
