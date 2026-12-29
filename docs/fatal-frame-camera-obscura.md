# LATENT — homage to the camera of Fatal Frame (2001–)

## Intent

Rebuild the viewfinder of the Camera Obscura as an instrument that can be held: the heavy frame, the lamp, the ring that fills, the flash. The dossier is `memory/research/fatal-frame-camera-obscura.md`; the stills and the trailer frames are in `refs/fatal-frame-camera-obscura/`.

The dossier asks for a homage. Places, sizes, colours and times are measured. The name, the ornament, the signs, the people, the house and the texts are the tribute's. A latent image is the one that is already in the plate before it is developed.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the viewfinder, laid over the two frontal stills. Both bodies are built.
- S0, the camera down, with only the lamp and the bar; S1b, the flash and the photograph on a pale sheet.
- A visit with an end: eight photographs for somebody who has forgotten what is in them.

**Non-goals**
- The viewfinders of Maiden of Black Water and of the remake of 2026: other designs, with one still each.
- Points, damage, combinations, lens upgrades, menus: scores of a game.

**Anti-goals**
- No horror, no figures, no faces, no fight. The lights are things: a kettle, a broom, a lamp.
- No names, texts, Japanese characters, crest or scrolls of the games. The test looks for the names.

## The visit

1. **The kitchen, by moonlight.** The camera is down. The lamp at the top is lit on one side: the light is there.
2. **The camera goes up.** Turn until the cloud of light is near the ring; let go, and the camera settles on it, as the ring of the trailer follows its subject. Twelve beads fill in 2.25 s, and the cloud becomes a thing.
3. **The ring turns gold,** and the room is seen as it was, furnished, with its lamps lit. Now the picture can be taken. Earlier gives a blur; without the light, only the empty room.
4. **The photograph.** Hester Loam, 78, says what it brings back. It goes to her table.
5. **The second camera.** Hester's camera only ever saw her sister Win. The fifth photograph shows where Win kept her own. It has the other body, and finds three more lights in the same rooms.
6. **The end:** the lamp in the window. Afterwards all lights are back, for both cameras.

The rooms can be visited in any order. The button always leads to the next step.

## What the parts do

| Part | In the stills | Here |
|---|---|---|
| Lamp at the top | four parts, the top one red | the lit side is the way to turn; the top means ahead |
| Ring | twelve beads, nine full | fills while the light is in it |
| Golden ring | four nodes, prongs, sparks | the right moment |
| Round lens button | a Japanese character | the shutter, with an own sign |
| White bar beside it | full | time left of the right moment |
| Blue stones | five, or three | photographs kept with this camera |
| Bar at the right | full, or partly red with the camera down | how near the light is |
| Orange tube (second body) | full | how full the ring is |
| Two grey buttons (second body) | two other characters | the other camera; camera down |

What they mean in the games is not known; the right column is the tribute's.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next step, take the picture | `Enter` on the button, `E` | the button, the lens, or the gold ring |
| Turn | arrows | drag the picture, or press where you want to look |
| Camera up or down | `C` | button |
| Hint | `H` or `?` | button |
| Room | `1`–`4` | button |
| Other camera | `X` | button |

## How it's built

```
fatal-frame-camera-obscura/
├── index.html        # Stage, words, buttons
├── style.css
├── house.js          # Rooms, lights, cameras, what comes next, texts, hints; no DOM
├── lights.js         # The eight things, drawn with lines, and their points
├── app.js            # Clock, view, ring, lamp, bars, photograph, pointer, keys, sound
├── frame-a.webp, frame-b.webp   # The two bodies
├── rooms/            # Each room NOW and THEN, as a strip of 200 degrees
├── make/frames.py    # Draws the bodies: height, colour, light (Pillow, numpy, scipy)
├── make/rooms.c      # Draws the rooms: a small path tracer with its own models
├── make/pictures.py  # Compiles and runs it, tone of the pictures
├── test.js           # The house, then visits in headless Chrome
├── capture.js        # States in headless Chrome, and a visit played by keys in real time
└── compare/          # Frames beside captures, and build.py
```

- **Measured, not guessed.** The stills are frontal, so no perspective had to be corrected. The page uses their units, 1920 × 1080. Each region of the bodies was compared with the still in mean colour and contrast.
- **The bodies are relief.** `make/frames.py` builds a height for every part, then light, shade, dirt and worn edges. The ornament is drawn as fronds with a rounded section and engraved lines.
- **The rooms exist twice.** The same model is drawn by moonlight without its furniture, and with furniture and lamps. The page changes between both at the golden moment.
- **No WebGL.** The strip is a cylinder. A camera sees each of its columns stretched by the angle to the middle, so some 260 narrow copies give a correct perspective.
- **Weak machines.** The picture starts at half size and grows while pictures come quickly; one that takes more than 400 ms halves it at once. The lamps and bars are drawn only when they change. At rest one fine picture is drawn, then nothing.
- **`prefers-reduced-motion`:** the light does not drift, the golden moment waits, there is no flash and no fading.
- **Narrow screens:** the dark sides of the frame are cut off, and all buttons are at least 44 px high.
- **Sound:** off by default. A note for each bead, a chord for the gold, a shutter. Own synthesis.

## Times

| What | Value | Source |
|---|---|---|
| Ring fills | 2.25 s | dossier: 2 to 2.5 s on the trailer |
| Flash | 0.27 s; 0.4 s at the right moment | measured on the trailer, 15 frames a second |
| Photograph on the sheet | until the visitor goes on | 0.67 s in the trailer |
| Golden moment | 6 s | provisional |
| Camera settles on a light within 12° to the side | about 1 s | provisional |

## Test

`node fatal-frame-camera-obscura/test.js` (needs Chrome; `--rules` for the part without it). It checks that two hundred orders of rooms lead to all eight pictures, that an empty room and a blur can be tried again, that the names of the games stay out, that the first `Tab` and `Enter` of a fresh visit act inside the tribute, one picture by keyboard, one by mouse, dragging and pressing, that the ring fills in 2 to 2.5 s, that the focus is never lost, that nothing is drawn at rest, and the whole visit by touch at 360 px with reduced motion.

Captures: `node fatal-frame-camera-obscura/capture.js <out-dir> [state …]`, or `--play <out-dir>` for a visit in real time.

## Visual references

- Interactive version: `../fatal-frame-camera-obscura/`
- Data sheet: `fatal-frame-camera-obscura.html`
- Comparisons: `fatal-frame-camera-obscura/compare/`

## Sources

- Dossier: `memory/research/fatal-frame-camera-obscura.md`, revised 2026-12-29.
- Stills and Story Trailer: Steam, https://store.steampowered.com/app/2130460/; other viewfinders: https://store.steampowered.com/app/3920610/ and https://store.steampowered.com/app/1732190/.
- Authors, years, rules: https://en.wikipedia.org/wiki/Fatal_Frame and https://en.wikipedia.org/wiki/Fatal_Frame:_Mask_of_the_Lunar_Eclipse.
