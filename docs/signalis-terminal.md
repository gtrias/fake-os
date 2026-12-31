# HOARFROST — tribute to the machines of Signalis (2022)

## Intent

Rebuild the machines that the heroine of Signalis works with her hands: the fuse board, the card printer, the terminal of a store, the reader of lock pins and the cockpit, plus the start-up of a system. The reference dossier is `memory/research/signalis-terminal.md`. The reference frames are in `refs/signalis-terminal/`.

It is a homage. Layout, proportions and colours are measured on the frames. The name, the place, the people, the labels, the marks and the rules are the tribute's. *Hoarfrost* is the white ice that grows on everything in a still, cold night: here, on the wires and on the glass.

## Goals / Non-goals / Anti-goals

**Goals:**
- The fuse board first, and best: seven columns, two readers, a red lever.
- One goal for the visitor, bringing back the power of a snowed-in post, in which each machine gives what the next one needs.
- A board that can be solved by thinking and is new in each visit.

**Non-goals:**
- The menus of the player: inventory, radio, map.
- The status picture with a face: it is not known whether it belongs to the story.
- The red box on a wall: no permitted still.

**Anti-goals:**
- No name, emblem, sign, text or picture of the game in the interface.
- Not the puzzle of the game, nor its solution.

## How it's built

```
signalis-terminal/
├── index.html      # The bar, an empty stage and the panel with the words
├── style.css       # Page around the picture; pieces of it on a narrow screen
├── kit.js          # A 640 x 360 picture in memory: shapes, light, letters, perspective
├── rules.js        # What each machine does, from the seed of the night
├── board.js        # Fuse board
├── desks.js        # Card desk, store, start-up
├── lock.js         # Pin reader
├── cab.js          # Cab of the tractor
├── app.js          # Hands, clock, words, help, sound
├── test.js         # Tests with a stand-in for the browser
├── capture.js      # Captures, comparisons and a real visit in headless Chrome
└── compare/        # Frame and build, one above the other
```

- **Grid:** in the two press stills every colour change falls on a grid of 3 x 3 pixels, so the game's pictures are 640 x 360. The tribute draws at that size, pixel by pixel, and enlarges the result. Places in the code are places in the still.
- **Perspective:** the glass of the card terminal and that of the pin reader are seen at an angle. Their pictures are drawn flat and laid on the four corners read on the frame.
- **Light:** a machine is drawn once with its fixed light. Lamps and tubes then add theirs to what is under them.
- **Controls:** each switch or key is a real button without a look of its own over the picture, with a name and a state for screen readers. The panel says in words what the picture shows.
- **The board:** both rails start at 160 volts. Columns that are on act from left to right: a coil adds, striped resistors halve, round contacts make the rails change places. `rules.js` tries the 128 ways and keeps a board only if one of them alone gives the wanted values.
- **The rule of the game is another one.** The trailer readings fit “coil multiplies, resistor takes away, round contact adds”. That is our inference, and it is why the tribute does something else.
- **`prefers-reduced-motion`:** no torn picture, no drift of the readers, the start-up text at once, the end at once.
- **Narrow screens:** the picture is cut into pieces, and each control goes to a piece that a finger can use.

**Controls:**

| Machine | Keyboard | Pointer |
|---|---|---|
| All | `Tab`, `Enter`; `H` for help | the switches and keys themselves |
| Board | `1`–`7`, or `←` `→` and `Enter`; the lever comes after switch 7 | switches, lever |
| Card desk | arrows and `Enter`; `↓` from the last row to PRINT CARD | slot, dots, PRINT CARD |
| Store | arrows steer, `Enter` takes the box | keys with arrows, middle key |
| Lock | `←` `→` choose a pin, `↑` `↓` move it, `E` listens | rockers, large key |
| Cab | `↑` `↓` choose a knob, `←` `→` turn it, then JOIN | left and right half of a knob, JOIN |

A fresh page has the focus on the first switch: the first `Enter` works it and the first `Tab` goes to the second. The bar is reached with `Shift+Tab`.

**Running the tests:**

```sh
node signalis-terminal/test.js
node signalis-terminal/capture.js <folder> --visit     # keyboard, mouse and touch, needs Chrome
node signalis-terminal/capture.js <folder> --compare   # needs the frames in refs/
```

## Visual references

- Live view: [`signalis-terminal/index.html`](../signalis-terminal/index.html)
- Data sheet: [`signalis-terminal.html`](signalis-terminal.html)

## Sources

- Dossier: `memory/research/signalis-terminal.md` (29 December 2026)
- rose-engine, [press kit](https://rose-engine.org/press/Presskit_SIGNALIS.html): [fuse board](https://rose-engine.org/press/signalis/images/SIGNALIS%20Puzzle%202.png), [pin reader](http://rose-engine.org/signalis/images/screens/8.png)
- Steam, [page of the game](https://store.steampowered.com/app/1262350/): [cockpit](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1262350/ss_4ec0c13288054a99bc3987680a914ccda834e7f6.1920x1080.jpg), and frames of the trailers Launch Trailer, Gameplay Overview, Release Date Trailer and Spring 2022 Press Showcase

Everything that no frame shows is marked as provisional, or as the tribute's own, in the data sheet.
