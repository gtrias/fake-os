# YARN — homage to the screens of The Fifth Element (1997)

## Intent

Homage to four screens of *The Fifth Element* (1997), by Luc Besson: the scanner of the police car, the panel of the taxi, the progress panel of the laboratory and the tracking screen of the warship. Reference dossier: `memory/research/fifth-element-screens.md`. Frames: `refs/fifth-element-screens/`.

The names, people, brands, texts and pictures of the film are protected. This one is called **YARN**, after the threads that a net is made of, and the long stories told at a door. Its city, Nine Canals, its people, things, animals, texts, drawings and sounds are our own. Composition and colours follow the frames. Who designed the screens is not known.

The scanner of the film looks for a woman and finds nothing. Here the patrol looks for the owner of an umbrella.

## Goals / Non-goals / Anti-goals

**Goals**

| Screen | Dossier | Frames |
|---|---|---|
| Patrol: camera, category, net, boxes, result | S1 | `fg_24`, `sfi_122` to `sfi_128` |
| Taxi: licence, map, warning | S2 | `sfi_attack_003`, `004`, `006`, `008` |
| Lab: bones, outline, helix | S3 | `sfi_lab_0151`, `sfi_lab_029` |
| Ship: tube, points, ball | S4 | `sfi_ship_032`, `sfi_ship_036` |

**Non-goals**
- A screen of a police station: no frame shows one.
- The wall of screens of the president, the cruise ship, the encyclopedia and the roach camera.
- The helix with its table of numbers, the counter of the laboratory, the pale globe of the ship.

**Anti-goals**
- No name, person, place, brand, phrase or picture of the film in the interface.
- No real face, and no camera of the visitor. Every face comes from numbers.
- No clock that runs against a visitor who prefers reduced motion.

## The visit

1. **Patrol.** Three doors, three lost things. Choose one of the three people, take a picture, and read HOUSE and BOAT for a clue. FACE draws the net. Slide the three boxes to the hair line, the eyes and the mouth; a box in its place fills with red. Compare: the three numbers search a book of twelve people. Give the thing to the one who lost it. One owner is in no book.
2. **Taxi.** Put the licence in the slot. Go to the yellow square on the small map. The red marks are low bridges: duck, or lose one of four points.
3. **Lab.** The panel draws the bones from left to right. Name the animal; the sooner, the better.
4. **Ship.** Send 3, 6 or 9 lamps and keep them away from the wall. Few are easy to steer, many reach closer to it. The moon needs nine.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next step | `Enter` | green button |
| Screens | `F1`–`F4` | bar |
| Choose a person, take the picture | `←` `→`, `Enter` | click a person, click again |
| Category | arrows, `Enter` | click |
| Move a box, choose another | `↑` `↓`, `←` `→` | drag, click |
| Back to the door | `Esc` | button |
| Boat: ahead, turn, duck | `↑`, `←` `→`, `↓` | buttons |
| Name the animal | `1`–`3` | buttons |
| Lamps: how many, push | `3` `6` `9`, `↑` `↓` | buttons, click above or below |

## How it's built

```
fifth-element-screens/
├── index.html    # Bar, four screens, deck with the task and its buttons
├── style.css     # Places read from the frames, 360 px
├── mono.woff, wide.woff, fonts-OFL.txt
├── faces.js      # A face from numbers: relief, light, hair, net
├── people.js     # The lost book, the three doors, the clues
├── app.js        # Tabs, deck, focus, clock, keys, sound
├── scan.js       # S1
├── taxi.js       # S2
├── lab.js        # S3
├── ship.js       # S4
├── test.js       # A whole visit on a stand-in for the page
├── capture.js    # States and real runs in headless Chrome
└── compare/      # Frame and tribute side by side
```

- **One face, two pictures.** Each person has a height for every point of the face. Lit from the upper left it is the cold picture; joined with lines and turned a little it is the net. So the boxes fit both.
- **The search is real.** Hair line, eyes and mouth stand on a number of the grid. The three numbers together are different for everybody in the book. The search only knows the numbers: with loose boxes it can name the wrong person, and the text says that it is not sure.
- **The film's figures.** The counter stops at -003.478, -002.612 and -001.145, as on the frames. The fit waits at the second one for as long as the visitor wants.
- **The street** is a list of blocks in perspective, with bridges and tunnels, and the small map reads the same list.
- **`prefers-reduced-motion`:** text and net are there at once, the boat waits before each bridge, each press moves the lamps one step, and bones come with a button.
- **Focus.** A fresh page has the focus on the first action of the tribute. The first `Tab` and `Enter` act there. `test.js` and `capture.js` check it with `document.activeElement`.

```bash
node fifth-element-screens/test.js
node fifth-element-screens/capture.js <out-dir> [state ... | real]
```

## What the frames add to the dossier

- The text at the top of the scanner is a proportional sans with wide spacing, not a fixed-width face. The title, the buttons and the counter are fixed-width (A-).
- The counter of the laboratory has round figures with a slashed zero, not seven segments (A-).
- The picture comes back larger under the red strip (`sfi_128`, A-).
- `sfi_attack_006` shows the taxi's screen reversed, as in a mirror (A-).

## Provisional

- Everything that moves: only stills were used.
- The order of the first states of the scanner, and the counter as seconds (I).
- That the machine asks its visitor to place the boxes. In the film it works alone.
- Bridges, points of the licence as a game, wind in the tube: ours.

## Visual references

- **Live view:** [fiction-os.genar.me/fifth-element-screens](https://fiction-os.genar.me/fifth-element-screens/)
- **Reference frames:** `refs/fifth-element-screens/`
- **Comparisons:** `fifth-element-screens/compare/`

## Sources

- Dossier: `memory/research/fifth-element-screens.md`
- `fg_24`: [film-grab.com, The Fifth Element](https://film-grab.com/2017/11/02/the-fifth-element/). Fetched on 2026-12-29, before the site answered with a bot check. Nothing more was asked of it.
- `sfi_122` to `sfi_128`: [Profiling "CAT" scan](https://scifiinterfaces.com/2013/04/17/profiling-cat-scan/)
- `sfi_attack_*`: [Taxi navigation](https://scifiinterfaces.com/2013/04/09/taxi-navigation/). `sfi_licence_*`: [The Daffy Bastard](https://scifiinterfaces.com/2013/04/03/the-daffy-bastard/)
- `sfi_lab_*`: [Nucleolab display](https://scifiinterfaces.com/2013/04/11/nucleolab-display/), [kill switch](https://scifiinterfaces.com/2013/04/12/nucleolab-kill-switch/), [progress indicator](https://scifiinterfaces.com/2013/04/16/nucleolab-progress-indicator/)
- `sfi_ship_*`: [Surface scan](https://scifiinterfaces.com/2013/03/21/surface-scan/), [Missile scan](https://scifiinterfaces.com/2013/03/22/missile-scan/)
- Nothing comes from YouTube.
- Labels: A- = seen in a frame; C = third parties; I = inference
