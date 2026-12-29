# MAINSPRING — homage to the security monitor of Five Nights at Freddy's (2014)

## Intent

Rebuild the camera monitor of the game, and the office it stands in, and use them for another night: not to keep something out, but to find out who it is. The dossier is `memory/research/fnaf-security-office.md`; the frames are in `refs/fnaf-security-office/`.

The dossier asks for a homage. Places, sizes and colours are measured on the official stills. The name, the house, the people, the texts and every picture are the tribute's. A mainspring is the part of a clock that somebody has to wind.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the monitor, measured on the clean still and laid over it.
- S2: the office, with a door button and a lamp button at each side, and the bar that lifts the monitor.
- One night with a goal that a first visit can reach, by keyboard, mouse or touch.

**Non-goals**
- The start menu, the night card, the screen without power, the screen at six, the camera without a picture. No permitted source has a frame of them.

**Anti-goals**
- No name, character, room, poster, message or sound of the game, not even as a joke. The test looks for them.
- No jump scare, no sudden sound, no gore.
- Nobody under 18 is watched. The visitor of the night is 74.

## The night

1. **Midnight.** Thornby House is a museum of clocks. The storm has cut the mains, the clocks have stopped, and the house runs on a battery.
2. **Something moves.** Camera 1 shows it first. It stays twelve seconds in each room and goes on in the order of the numbers, like a hand on a dial.
3. **The night book.** Six things can be written down: somebody in a hood, a clock that goes again, a missing key, wet prints, a chair in another place, two cups gone. Each one is a difference in the pictures.
4. **The doors.** At three it stands at the left door, after five at the right one. A shut door only costs battery.
5. **Five o'clock.** The hour does not go on, because the monitor takes it from the clock in the office, and that one has stopped.
6. **The twelfth clock.** With the right door open and the right lamp on, she comes in. The visitor chooses the line that the day shift will read.

Without battery everything goes dark, the doors open, and she comes with a torch. Both ways are an end.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Begin | `Enter` | button |
| Choose a camera | arrows, `1` to `9`, `0`, `-` | press its box |
| Write down what is there | `N`, or `Enter` on the chosen box | button, or the box again |
| Lower or raise the monitor | `Space` or `M` | the bar, or the button |
| Left door, left lamp | `Q`, `A` | the plate on the wall |
| Right door, right lamp | `E`, `D` | the plate on the wall |
| Look around the office | `←` `→` | move the mouse, swipe, or the arrows at the edges |
| Hint | `H` or `?` | button |

A hint also comes by itself after a minute without news.

## How it's built

```
fnaf-security-office/
├── index.html    # Monitor, office, hud, night book
├── style.css     # Sizes in px of the frame of 1280 x 720; the telephone version
├── story.js      # Rooms, times, battery, findings, texts; no DOM
├── app.js        # Drawing, keys, noise, sound
├── rooms/        # Pictures of the rooms and of the office, made by rooms.py
├── rooms.js      # Where the clock of each room is, made by rooms.py
├── rooms.c, .h   # Models and path tracer; not used by the page
├── rooms.py      # Draws, cleans and grades the pictures; not used by the page
├── fonts.css     # Two faces, made by lettering.py
├── lettering.py  # The faces, dot by dot; not used by the page
├── test.js       # The night, then whole visits in headless Chrome
├── capture.js    # States in headless Chrome, and a night played by keys in real time
└── compare/      # Frames beside captures
```

- **Measured, not guessed.** The stills are flat captures, so there is no perspective to correct. Boxes and lines of the plan were read from the pixels of the clean still. In the overlays they agree within 1 px.
- **One office from two stills.** The two views of the office fit with a shift of 320 px, so the room is 1600 px wide. The model uses the same positions for doors, windows, lamp and desk.
- **Pictures drawn beforehand,** as in the game, but with our own models. The states of a room are different pictures. Hands and pendulums are drawn by the page on top.
- **Noise.** One picture of streaks, made once, with the length and height measured on the dark parts of the stills. Only its position changes. It starts at two changes a second and goes up to ten while the browser is quick; a change above 400 ms lowers it at once. No WebGL.
- **Time.** The page has its own clock, ten steps a second, so that a test can move it.
- **`prefers-reduced-motion`:** still noise, still pendulums, no bands, no sliding.
- **Narrow screens:** the plan goes under the picture, large enough for a finger, and the office is seen from nearer.
- **Sound:** off by default. Ticks, knocks and a hum, own synthesis, never loud.

## Test

`node fnaf-security-office/test.js` (needs Chrome; `--rules` for the part without it). It checks the way through the house, that each finding can be seen, what the battery pays, both ends, that the names of the game stay out, that the first `Tab` and `Enter` of a fresh visit act inside the tribute, the 0.9 s and 0.8 s of the red dot, that the focus is never lost, and whole nights by keys and by touch at 360 px with reduced motion.

Captures: `node fnaf-security-office/capture.js <out-dir> [state …]`. With `--play <out-dir>` it plays one night with real keys in real time.

Pictures: `python3 fnaf-security-office/rooms.py <work folder> [room:state …]` (gcc, ffmpeg, numpy, Pillow).

## What the frames add to the dossier

- The two stills of the office are one picture, 1600 × 720, seen through a window of 1280 (A-).
- The capitals are drawn on a grid of five by seven dots; the tags of the plan on five by six, with dots of 2 px (A-).
- The plate of the right door stands about 16 px lower than the left one (A-).

## Provisional

- Changing the camera, lifting the monitor, the movement of the noise: only stills and an edited trailer were available.
- All the times of the night and the price of each bar.
- The colour of three bars or more, and the look of a pressed button.
- The bar is pressed. In the game it is enough to pass over it (C).
- The letters: similar, not the game's.

## What still differs from the game

- The camera pictures are lighter on average, 40 of 255 against 28 to 33, so that a first visitor can see what has changed. The office is 22 to 26 against 13 to 17.
- The rooms are other rooms, with fewer objects and flatter materials than the game's.
- The office has a radio where the game has a fan, a tall clock and drawings of clocks instead of posters, and a red light that is weaker.
- The words are longer than the game's, so the bars of use start 11 px more to the right.
- The numbers on the plan go from 1 to 11, without letters.
- The night book under the screen does not exist in the game.

## Sources

- Dossier: `memory/research/fnaf-security-office.md`
- Stills and trailer: [Steam, app 319510](https://store.steampowered.com/app/319510/). The robots.txt of the store allows the page; the two hosts of the files have none. The files were first fetched with an agent name that gave the project and its address but not that it is an AI agent. The request was then repeated with that said: the page, a still and the trailer list were served the same.
- Rules and dates: [Wikipedia](https://en.wikipedia.org/wiki/Five_Nights_at_Freddy%27s_(video_game))
- Labels: A- = seen in a frame without time; B = production material; C = third parties; I = inference
