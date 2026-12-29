# CUTAWAY — homage to the vision desk of Not For Broadcast (2022)

## Intent

Rebuild the desk of the game, and the thing that makes it work: what you choose goes out two seconds later, so there is always a moment to regret it. The reference dossier is `memory/research/not-for-broadcast-desk.md`. The frames are in `refs/not-for-broadcast-desk/`.

It is a homage. Places, proportions, colours and two rhythms are measured. The name, the programme, the people, the goat, the maker names, the icons, the letters, the texts and the sounds are the tribute's. A cutaway is the picture a director shows so that nobody sees the other one.

## Goals / Non-goals / Anti-goals

**Goals**

| Screen | Dossier | Frames |
|---|---|---|
| The whole desk, first version | S1 | `steam_ss00`, `steam_ss02`; also `ss03`, `ss06`, `ss08`, `ss09` |
| The desk without power | S1, state 8 | `trailer2_074.5_no_signal` |
| The tapes | S2 | `steam_ss01_tapes`, `trailer2_087_tapes` |
| The power board, by day and in the dark | S3 | `steam_ss04_power`, `trailer2_070.5_power_dark` |

**Non-goals**
- The later desk (`ss05`, `ss10`, `ss12` to `ss14`, first trailer), with its modules and headlines.
- The summary of the day and the life of the director. They are menus of the game.

**Anti-goals**
- No name, logo, brand, label, person or text of the game in the interface. `test.js` looks for them.
- No picture of the films. The programme is drawn by code.
- No way to lose. If everything slips out, Maud knew it all along and brings a second cake.

## The evening

1. **Before.** Load other tapes, or look at the bay from the power board. `Go on the air`.
2. **Part one.** Good evening, something tall, a song, a goat, a ribbon.
3. **Pause.** One tape, eleven seconds.
4. **Part two.** The lamp makes a noise. Maud puts on her coat. A cake rolls through the studio.
5. **Dark.** Somebody has plugged in the tea urn.
6. **Part three.** A lantern at the door, and then all the lights.

| Rule | Value |
|---|---|
| Delay between a cut and the right monitor | 2 s |
| A light turns red before the secret is in the picture | 1.2 s |
| The secret may be on the air for | 1.2 s, then Maud has seen it |
| A word is saved | when half of its red part is covered |
| One short press of HUSH lasts | 1.1 s |
| One face is long enough after | 7 s |
| The signal slides away | three times in an evening |
| What slipped out | 0: she had no idea. 1 or 2: a small idea. More: she baked a cake too |
| Meter | 3 to 12 neighbours at the party |

## Controls

| Action | Key | Pointer |
|---|---|---|
| Camera | `1` to `4` | the numbers |
| Hush, hold | `Space` or `H` | the orange button |
| Lever of the signal | `↑` `↓` | drag it |
| Applause, laughter, ooh, foghorn | `Q` `W` `E` `R` | the four red faces |
| Play a tape | `A` `B` `C` | the buttons at the right |
| Desk, tapes, power | `F1` `F2` `F3`, `Esc` for the desk | tabs in the bar, or the red button |
| Load, take out | `Tab`, `Enter` | the tape, or the button of the player |
| Switches and big handle | `Tab`, `Enter` | the plate, or the handle |
| Pause | `P` | button in the bar |

At the desk, `Space` always means HUSH, also when a camera button has the focus. `Enter` presses the button.

## How it's built

```
not-for-broadcast-desk/
├── index.html    # The picture, the sentence, the report
├── style.css     # The page around the picture
├── pen.js        # A flat panel laid on four corners of the frame; wood; slate letters
├── show.js       # The evening: words, secrets, lights, delay, meter; no picture
├── studio.js     # One studio, four windows on it; people, goat, cake, tapes
├── desk.js       # The desk: what never changes, and what lives
├── rooms.js      # The drawer with the players, and the power board
├── sound.js      # Sounds, made from waves and noise
├── app.js        # Keys, pointer, time, focus, narrow window
├── test.js       # Whole evenings by the rules, then one in headless Chrome
├── capture.js    # States, comparisons, and a first visit with real keys
└── compare/      # Frame at the left, tribute at the right
```

- **Measured, then laid down.** The desk is seen from the front, but its four panels, the players and the power board slope. Each one was straightened from its four corners, measured flat, and is drawn flat. `PEN.panel` puts it back on the same corners.
- **The picture is a function of the second.** `STUDIO.shoot` paints the studio at any moment, so the right monitor asks for the moment two seconds ago. No film is stored.
- **One studio.** The four cameras are windows on the same drawing. If the goat walks through camera 1, it also walks behind Tobias.
- **Real buttons.** The drawn buttons have transparent `<button>` elements on them, and the lever is an `<input type="range">`.
- **Narrow window.** Below 700 px the same picture is cut into its parts, and they stand below each other. The sentence stays at the bottom.
- **Weak machines.** No WebGL. The part of the desk that never changes is painted once. Pictures that take too long make the next ones smaller and fewer; one above 400 ms does it at once. The clock of the evening is slower then, and skips nothing.
- **Nothing moves, nothing is drawn.** Before and after the programme the page is still. With reduced motion the studio is a row of still pictures, one each second, without snow that dances.

Colours and labels: see the [sheet](not-for-broadcast-desk.html).

## Test

`node not-for-broadcast-desk/test.js` (needs Chrome; `--rules` for the part without it). Somebody who reads only the sentence, a third of a second late, directs a whole evening and keeps the secret. Somebody who does nothing also gets to the party. It checks the delay, the clock, the tape, the urn, the word hushed in time or not, that the best picture never shows the secret, and that no name of the game is in the page. Then one evening in Chrome with real keys, with the clock moved by hand: the first `Tab` and `Enter`, pointer, focus at every step, the measured points, 360 px and reduced motion. About 5.5 s of CPU, Chrome included.

Captures: `node not-for-broadcast-desk/capture.js <out-dir> [state …]`, `--compare`, or `--play` for a whole visit in real time, which reads only the sentence.

## What still differs from the game

- The programme is drawn, and the game is filmed.
- The desk is the first version, in dark wood. The light of the room is simpler: fewer shadows, less worn metal, cleaner edges.
- The message button has a word on it, and its icon is another one. Three of the four faces have other icons.
- The plate beside the camera buttons, the brands and the booklet have other words.
- In the stills the players stand in a darker room, and the desk above them is the later one. Here it is the first.
- The dark power board is seen from the same place as by day. In the trailer the head is turned a little more.
- Behind the windows there is a harbour with a lighthouse, not a city.
- The green shapes on the wave screen of the trailers belong to the later desk. Here a short green tick says that the signal is mended.
