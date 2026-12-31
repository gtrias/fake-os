# GALENA — tribute to the Codec of Metal Gear Solid (1998)

## Intent

Reproduce the radio of the first Metal Gear Solid (PlayStation, 1998): two green portraits, a dial with signal bars between them, and the talk in plain grey text on black. The reference dossier is `memory/research/metal-gear-solid-codec.md`. The reference frames are in `refs/mgs-codec/`.

Metal Gear Solid, the Codec, its characters and its portraits belong to Konami. The dossier asks for a homage with its own name, portraits, frequencies and texts. The layout, proportions and rhythm come from the frames, and the colours from the dossier. *Galena* is the crystal of the first home-made radios.

## Goals / Non-goals / Anti-goals

**Goals:**
- Build the four screens of the dossier: S1 the call, S2 the incoming call, S3 the idle dial, S4 the memory of contacts.
- Let the visitor answer, tune, call, move the text on and pick a contact.

**Non-goals:**
- The saving screen. In the game you save by calling a character.
- The boxed text and the 3D portraits of the later games.
- The sounds of the game.

**Anti-goals:**
- No name, character, frequency or line of the game in the interface.
- No traced portraits.

## How it's built

```
mgs-codec/
├── index.html      # Picture and controls
├── style.css       # Page and controls; the picture has no CSS colours
├── portraits.js    # Eight own portraits, painted as shapes, reduced to 52 x 89 tones
├── app.js          # Panel, dial, text, talks, states, keyboard, pointer and ring
├── test.js         # DOM stub tests of the whole visit
├── capture.js      # Captures and two real visits with headless Chrome via CDP
└── compare/        # Frame and build side by side
```

- **Grid:** a canvas of 320 x 224, painted at four times that size. Positions are checked on clip SD, good to about one pixel.
- **Bars:** nine, with the width of each pixel row read from the frame.
- **Text:** the visitor's sans serif, drawn on the small grid. The same words go to a live region for screen readers.
- **Opening:** figures, panel, bars, portraits, text, in about two seconds. `Enter` skips it.
- **End of a call:** a received call closes the radio and goes back to the scene. A call made by the visitor goes back to the dial.
- **`prefers-reduced-motion`:** no opening, no fades, no blinking, steady bars, still faces and snow.
- **Narrow screens:** the empty margins of the picture are trimmed, and every action has a button at least 44 px high.

**Keys:**

| Action | Key | Pointer |
|---|---|---|
| Answer a call | `S` or `Enter` | the red plate, `Answer` or `Select` |
| Open or leave the radio | `S` | `Select`, or the line under the dial to leave |
| Tune, hold to run | `←` `→` | the arrows of the dial, or the buttons |
| Transmit | `↑` or `Enter` | the `PTT` label or button |
| Memory | `↓` | the `MEMORY` label or button |
| Pick a contact | arrows and `Enter` | the name |
| Next text | `Enter` or `Space` | the picture, or `Next` |
| Back | `Esc` | the `MEMORY` label or `Select` |
| Walk (S2) | arrows | buttons |
| Ring | — | `Ring off` / `Ring on` |

One contact is not in the memory at first. As in the game, its frequency has to be found outside the radio.

```bash
node mgs-codec/test.js
node mgs-codec/capture.js <out-dir> [state ...]
```

## What the frames add to the dossier

All from clip SD, frame by frame, unless noted (A-):

- There are nine signal bars, not about eleven. They light up one every 0.07 s and rest at eight.
- A small grey ▼ at the lower right shows that the text can move on. It appears with the text. The dossier had not seen any sign.
- The call plate has a fixed place on the screen, x 40–58 % and y 22–27 %. It does not follow the character. The manual prints it in the same place (B).
- The plate blinks in pairs: 0.27 s on, 0.17 off, 0.27 on, 0.63 off.
- The red of the plate is added to the scene behind it.
- `PRESS SELECT TO EXIT` blinks: 1.73 s on, 0.4 s off.
- A held arrow moves one step, waits 0.37 s, and then moves 30 steps a second.
- From the call to the first bar there are 1.8 s. The portraits open 0.37 s later, the right one a frame before the left.
- The rows of the memory slide out from behind the first one in about 0.13 s.
- After a received call the radio closes: portraits, panel, figures, black, scene. After a tuned call the dial comes back.
- When the player moves the text on, it changes at once, with one empty frame in between.

## Provisional

- Exact colours of the lit edges, the rails, the exit line, the unchosen names and the ▼. The dossier did not measure them and clip SD is too dark; only their relative brightness was seen.
- The thin frame, and the boxes behind labels and arrows: described in the dossier (A-), not visible in the frames used here.
- The frame, boxes and lines of the memory window: described in the dossier on the PC version (A-), not visible here.
- Levels of the bars while someone speaks, and how long each turn lasts. In clip SD the player skips the talks.
- Range of the dial (143.00–144.99) and its wrap at the ends.
- Place and time on screen of `NO RESPONSE`: the words are in the manual (B), no frame shows them.
- Order of the contacts and the way a new one joins the list.
- Fonts: unknown in the game.
- Ring: own synthesis, three falling notes, off by default. The ring of the game has two tones (A-, fan upload).

## Visual references

- **Live view:** [fiction-os.genar.me/mgs-codec](https://fiction-os.genar.me/mgs-codec/)
- **Reference frames:** `refs/mgs-codec/`
- **Comparisons:** `mgs-codec/compare/`, with the source of each frame

## Sources

- Dossier: `memory/research/metal-gear-solid-codec.md`
- Clip SD: [Metal Gear Solid (PS), Extreme mode, 1:54:02, by Matt Powell, Speed Demos Archive](https://archive.org/details/MetalGearSolid_Extreme_15402)
- Printed manual, Spanish edition: [archive.org, SLES-01734](https://archive.org/details/SLES01734_Manual_JPG)
- Digital manual in English: [PlayStation, 2018](https://secure.cdn.us.playstation.com/manuals/classic/games/metal-gear-solid-manual-en.pdf)
- Labels: A- = seen in a frame (part and second of the clip in the file name); B = official material; C = third parties; I = inference
