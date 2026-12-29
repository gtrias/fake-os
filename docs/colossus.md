# CRAG — tribute to the control room of Colossus: The Forbin Project (1970)

## Intent

Reproduce the control room of the computer of *Colossus: The Forbin Project*: a sign of amber lamps hung in the middle of a round room, output stations with a round tube and a printer, a polar map where a blue route looks for its way, the picture of the machine's cameras, a loudspeaker and a lamp panel. The reference dossier is `memory/research/colossus.md`. The reference frames are in `refs/colossus/`.

The dossier asks for a homage with its own name, logo and texts. Layout, proportions and colours are measured on the frames. The name (CRAG, a steep rough rock), the other machine (SHOAL, a bank of sand under shallow water), the people, the texts and the language are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals:**
- Build the sign and the station first, then the map, the camera, the loudspeaker and the lamp panel.
- Let the visitor talk to the machine by typing, and decide what becomes of the link between two machines.
- Show the common language as mathematics that grows, and make it possible to learn it.

**Non-goals:**
- The remote control, the video telephones, the office sign and the front of the machine hall.
- The last image of the film, in four parts.

**Anti-goals:**
- No name, logo, person or phrase of the film in the interface.
- No human victims. The only target is an empty rock.
- No claim about how the film shows the mathematics: no frame was found.

## How it's built

```
colossus/
├── index.html      # Bar, six empty screens and the dock
├── style.css       # Page, dock and states; the colours of the pictures are in art.js
├── map.js          # Rings, coasts, missiles, nodes and tubes, traced by script
├── talk.js         # The machine: phases, replies, language, ends. No DOM
├── art.js          # The six pictures and the letters, as SVG text
├── app.js          # Shows the state on the pictures, input, sound
├── type.woff       # Liberation Sans Bold, capitals (type-OFL.txt)
├── test.js         # The machine alone, then the page on a DOM stub
├── capture.mjs     # Frame and build side by side, with headless Chrome
└── compare/        # The results
```

- **Units:** each picture uses the pixels of its frame, so a number in `art.js` can be read on the frame. The room keeps the camera of its frame: the sign is seen a little from the left, and its lamps are placed between the four corners of its face.
- **Map:** the frames of the animation are joined by median, which removes the moving route. A homography is fitted to the rings and spokes (they agree within about 2 units of 1560), and coasts, missiles and tubes are traced on the corrected picture.
- **Search:** the 18 states and their times come from the animation. A closed relay stops the roads that pass through it, and the machine keeps the first road that is left.
- **Language:** a ◊ b = a × b + a + b. The order does not matter, 0 changes nothing, and 1 ◊ 1 = 3. Every line on the glass is computed, and the test checks them.
- **Typing:** the field has the focus from load, except where the finger is the pointer, so the phone keyboard stays closed. A letter typed anywhere on the page goes to the field.
- **Understanding:** `subject()` in `talk.js` names what a phrase is about (the other machine, open, cut, meaning and so on), and the moment decides what it does. A question about the line, such as “should I cut it?”, never touches it. The test holds the phrases.
- **Pace:** the open sum waits 26 seconds before the machines go on, and missing it closes no end. The count after a cut lasts about 34 seconds and stops while the page is hidden.
- **`prefers-reduced-motion`:** the text does not run in, the circle jumps instead of gliding, the grille stays still, and the sums and lamps change more slowly.
- **Narrow screens:** each picture moves closer to the part that speaks. The map can be dragged sideways, and the roads also have buttons.

**Controls:**

| Action | Key | Pointer | By typing |
|---|---|---|---|
| Talk | any letter, `Enter`; `Esc` leaves the field | the field, or the ready phrases | |
| Screens | `1` to `6` while the field is empty and no sum is open | tabs; sign, station and side map in the room | |
| Open or restore the line | | button, or both red switches | “open the line” |
| Close a road | `Tab`, `Enter` on a relay | relay, or button | |
| Cut the line | | button, or a red switch | “cut” |
| Move the eye | arrows, `+` `-`, `Enter` | move and click | |
| Answer a sum | | | the number |
| Sound | | button | |

**Running tests:**
```bash
node colossus/test.js
```

`window.CRAG` is for tests and captures.

## Visual references

- **Live view:** [fiction-os.genar.me/colossus](https://fiction-os.genar.me/colossus/)
- **Reference frames:** `refs/colossus/`
- **Comparisons:** `colossus/compare/`

## Sources

- Dossier: `memory/research/colossus.md`
- Frames: Sci-fi Interfaces ([the AI](https://scifiinterfaces.com/2019/11/08/colossus-unity-world-control-the-ai/), [routing board](https://scifiinterfaces.com/2019/10/29/routing-board/), [camera vision](https://scifiinterfaces.com/2019/10/22/unity-vision/), [computer center](https://scifiinterfaces.com/2019/10/09/colossus-computer-center/)) and [Starring the Computer](https://starringthecomputer.com/feature.html?f=1)
- Labels: A- = seen in a frame without film time; C = third parties; I = inference
