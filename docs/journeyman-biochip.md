# HINDSIGHT — homage to the visor of The Journeyman Project (1993)

## Intent

Rebuild the silver visor of a time agent, with its dials, its panel and its chips, and give it a small errand of its own. The dossier is `memory/research/journeyman-biochip.md`; the frames are in `refs/journeyman-biochip/`.

The version is the one of *Pegasus Prime*, the remake of 1997 that is on sale again since 2014. Its captures are frontal and clean. Of the visor of 1993, which has another layout, there is only a small picture.

The dossier asks for a homage. Places, proportions and colours are measured on the frames. The name, the Office, the emblem, the chips, the rooms, the people, the song and every text are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the visor with the jump chip, measured on four captures, and its other chips.
- The rack of chips, the call and the way through time, which have permitted frames.
- An errand that is kind: put a thing back, be seen by nobody, leave the room as it was.
- A charge that really goes down.
- A first visit that ends, by keyboard, mouse or touch.

**Non-goals**
- The visor of 1993, the start check and the open inventory: no usable frame.
- Menus, help screens and cabins of vehicles: other machines, or the game's own interface.

**Anti-goals**
- No name, place, person, emblem, text or sound of the game. The test looks for the names.
- No weapon, no chase, nobody is hurt.

## The errand

Odile Marrow keeps the Stile at the Office of Small Repairs, in 2406. Her mother's song has four lines, and since the open day everybody knows only the first. Three visitors moved one thing each:

| Year | Place | What was moved | To put it right |
|---|---|---|---|
| 1893 | a ferry house | sheet two of the song keeps a window from rattling | a cork from the jar instead; the sheet to the harmonium; close the jar |
| 1954 | a weather hut | the heater has the only socket, so the recorder is dead | heater off, change the plugs, heater under the bench, start the reels |
| 2088 | a station on the sea floor | two tapes stand in each other's place, and the blank one will be wiped tonight | open the glass, find the two with the scan chip, change them, close the glass |

Somebody works in every room. After 8 to 14 seconds they stir, 1.6 seconds later they look round for 3 seconds. A thing takes about 2 seconds. Who works while they look is seen, and that room starts again. Who keeps still is not. Some things make a noise and bring the look forward.

The charge: 36, 32 or 24 per cent for the way, 0.12 a second while away, 8 a second while the guard chip hides the visitor from a look. At zero the Office pulls the visitor home and the room starts again.

## Controls

| Action | Key | Pointer |
|---|---|---|
| What the big button says | `Enter` | the button, or a second press on the thing |
| Previous, next thing | arrows | press a thing; the arrow buttons |
| Turn the view | — | drag, wheel, or the two halves of the compass |
| Rack of chips; a chip | `C`; `1` … `5` | button, or the card at the right of the display |
| Return | `R` | button, or RETURN on the display |
| What now? | `H` | button, or the emblem |
| Close the rack; skip a call | `Esc` | — |

## How it's built

```
journeyman-biochip/
├── index.html    # The window, the dials, the three cells, five displays, the desk
├── style.css     # One unit is one pixel of the frame; three free faces kept in the file
├── rules.js      # The office, the places, the looks, the chips, the charge, the help; no DOM
├── visor.js      # The metal, the dials, the rack and the card, on canvases
├── view.js       # The rooms and their changing parts, the call, the way over the Stile
├── app.js        # Keys, pointer, focus, displays, time, sound
├── scenes/       # The pictures, and the path tracer that made them (render.c, rooms.h, bake.py)
├── test.js       # The rules, then whole visits in headless Chrome
├── capture.js    # States in headless Chrome; --play visits with real keys in real time
└── compare/      # Frames and captures side by side, and build.py
```

- **The median as a ruler.** The visor is at the same place in eleven captures. The median of the eleven removes the rooms and leaves the metal, so its edges and its light could be read pixel by pixel. Nothing of that picture is in the tribute: the metal is drawn with gradients.
- **Rooms made for this.** The game showed pictures that were computed beforehand. So does the tribute: a small path tracer draws four rooms of 170 degrees, their people and every part that changes. The page only shows the results. `scenes/bake.py` makes them again.
- **At rest nothing is drawn.** Away from the Office the time runs in ten small steps a second, and a canvas is drawn only when something on it changes. The time stops while the page is hidden and during a call.
- **`prefers-reduced-motion`:** the view is there at once, the way over the Stile is one still picture, the face does not move.
- **Narrow screens:** the window takes the whole width, the big button comes below it, and then the display at twice the size.
- **Sound:** off by default; own synthesis, with a tune of our own for the four lines.

## Test

`node journeyman-biochip/test.js` (needs Chrome; `--rules` for the part without it). It checks every place in the right order and in others, a wrong swap, being seen, keeping still, the guard chip, an empty charge, and the help from 40 disordered beginnings. It looks for names of the game. In Chrome: the first `Tab` and `Enter` of a fresh visit act inside the tribute, nothing behind a call takes the focus, the first place by keyboard, the second by mouse, the third by touch at 360 px, the end, reduced motion and a clean console.

Captures: `node journeyman-biochip/capture.js <out-dir> [state …]`, then `python3 journeyman-biochip/compare/build.py <out-dir>`.

## What the frames add to the dossier

- The window is exactly 512 × 256 pixels, at (64, 64).
- The bar of energy empties from the left: its right end stays at the red part.
- In all captures of the present the bar is dark, not full. The tribute shows it dark at the Office.
- On the compass 45 degrees are about 58 pixels, and the letters shrink towards the sides, as on a drum.
- In the trailer the way through time lasts from about 48.6 to 50.6 s, a little longer than the dossier says.

## Provisional

- Every time except that one: no permitted video shows the visor at work.
- When the button of the way back is lit. It is dark in the capture of prehistory, and the reason is not known.
- The emblem as the button of the call. In the game of 1993 it was the way back.
- The red of the warning light: the manual names the light, no capture shows it lit.
- Sound: the dossier has none.

## What still differs from the frames

- The world in the window, on purpose.
- The metal is cleaner: the game's has scratches, dents and reflections of its rooms.
- The letters are close, not the same: the faces of the game are not identified.
- The pipes of the call are smooth, and the face has its natural colours instead of a red tint.
- The net at the end of the way is regular; the one of the game has round holes.
- A name below the thing at the left, marks around things in the window and all that is below the visor are the tribute's.

## Sources

- Dossier: `memory/research/journeyman-biochip.md`
- Captures and trailer: [Steam, The Journeyman Project 1: Pegasus Prime](https://store.steampowered.com/app/359420/)
- On the visor, the chips and the energy: [Presto Studios, online manual](http://thejourneymanproject.com/presto/journeymanturbo/jmp_manual.html), read for the dossier
- Dates and premise: [Wikipedia](https://en.wikipedia.org/wiki/The_Journeyman_Project_(video_game))
- Letters: Michroma, Aldrich and Anton (SIL Open Font License 1.1)
- Labels: A- = seen in a frame; B = the makers; C = third parties; I = inference
