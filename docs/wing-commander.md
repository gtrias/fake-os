# TERNLINE — homage to the cockpit of Wing Commander (1990)

## Intent

Rebuild the green cockpit of the DOS game, and the thing that makes it memorable: a face that takes your display while you need it. The reference dossier is `memory/research/wing-commander.md`. The frames are in `refs/wing-commander/`.

It is a homage. Places, proportions, colours and three times are measured. The name, the ship, the people, the places, the outlines, the letters, the texts and the sounds are the tribute's. A tern is a small sea bird that flies very far.

## Goals / Non-goals / Anti-goals

**Goals**

| Screen | Dossier | Frames |
|---|---|---|
| The panel, with the window and the launch tube | S1 | `steam_ss8_nav`, `steam_ss2_locked`, `trailer_21.0_tube` |
| Left display: plan of the ship, what is broken, what is being mended | S2 | the same, `steam_ss4_red_damage` |
| Right display: course, scan, lock, lists, faces, snow | S3 | `wol_0303` to `wol_0564` |
| Speeds, shields, armour, lock, fuel, radar | S4 | the same |
| Chart, and the log at the end | S5 | `wol_0576_map`, `wol_0576_map_empty` |

**Non-goals**
- The grey and the red cockpit (S6). They belong to other ships.
- The hand and the legs of the pilot, the autopilot scene and the rooms of the home ship.

**Anti-goals**
- No name, label, ship, person, text, emblem, outline or sound of the game in the interface. `test.js` looks for the names.
- No weapon. Where the game has guns, this ship has a lamp.
- No dead end: Siskin cannot be lost, and a missed landing is only another round.

## The patrol

1. **Tube.** Control says good evening. `Enter`.
2. **WICK.** A lamp that went dark. Three flashes with the lamp in the sight.
3. **Ice.** Siskin offers to look round the left. Then something hits him, and pieces of it hit you.
4. **Find him.** He sees nothing. Turn to him and flash.
5. **Chart.** Through the ice, or round by EMBER.
6. **Home.** He flies in your lamplight.
7. **Door.** He goes first along your light, or both together. At 140 or less.

| Rule | Value |
|---|---|
| Siskin sees your lamp for | 9 to 16 s, more when he trusts you |
| His engine | gets hot over 185, stops when too hot, runs again after some seconds |
| His air | 4:30. A piece of ice costs him 12 s. At zero the tug has him |
| Your lamp | 7 flashes, one more each 1.7 s; 3 when it is damaged |
| Mending | 14 s for each part; `D` chooses which one first |
| A question waits | 13 s, then silence is the answer |

| What you say | What it changes |
|---|---|
| Kettle | Siskin's trust; the log at the end |
| The log, "Later" | Control calls again in the ice |
| "Go. Stay in sight." | He is far away when he is hit |
| The piano: "I will look" | The piano is on the scan; found, it brings light |
| The piano: "My friend is hurt" | Oake lights his big lamp: less ice, and one sees it earlier |
| To Control: the truth | A wider door with two rows of lamps. Siskin minds only if you kept silent before |
| "Talk to me" | He sees your lamp for longer |

## Controls

| Action | Key | Pointer |
|---|---|---|
| Steer | arrows | hold in the window |
| Slower, faster | `S`, `W` (`-`, `+`) | buttons, or the two speed windows |
| Flash the lamp | `F`, `Space`, `Enter` | button, or the keys under the radar |
| Turn to the white cross | `A` | button, or HELM |
| Answer, choose | `1` to `5` | the line on the display, or a button |
| Radio | `C` | button, or the right display |
| Scan the next one | `T` | button, or the radar |
| Mend this first | `D` | button, or the left display |
| Chart | `M`, `Esc` | button |
| Tug, twice | `X` | button, or the sign above |
| Pause | `P` | button in the bar |

`Enter` and `Space` press a button when a button has the focus.

## How it's built

```
wing-commander/
├── index.html    # The picture, the enlarged displays, the words and buttons
├── style.css     # The page around the picture; another order on a narrow window
├── screen.js     # 320 x 200 points: lines, shapes, letters, small solid models
├── cockpit.js    # The panel, the instruments, both displays, chart, tube
├── faces.js      # Three people in eleven greens
├── outside.js    # Stars, ice, ships and lamps in the window
├── patrol.js     # Places, ships, talks and rules; no picture
├── app.js        # Keys, pointer, time, sound, buttons
├── test.js       # Whole nights by the rules, then one in headless Chrome
├── capture.js    # States, comparisons, and a first visit with real keys
└── compare/      # Frame at the left, tribute at the right
```

- **One point is one point.** The recording is an exact double of the 320 x 200 picture. Each corner of the panel was read there under a grid of ten points and used as a coordinate. The frames are flat screens seen from the front, so there was no perspective to correct.
- **Drawn, not copied.** The panel is a list of shapes with a fixed grain. No picture file is used.
- **The picture is an array of numbers.** No WebGL: a whole picture takes a few milliseconds of one processor core, so it does not need a graphics card.
- **One display for everything.** Calls, lists, course and scan share the right display, in this order. That is the difficulty of the patrol.
- **Nothing moves, nothing is drawn.** In the tube, on the chart and in the log there is one picture for each blink, and none with reduced motion. Reduced motion also takes away the snow, the band across the faces, the shake and the flight through the tube.
- **Time.** Thirty steps a second. When the machine is slow, the night is slower too, and no step is skipped.

Colours and labels: see the [sheet](wing-commander.html).

## Test

`node wing-commander/test.js` (needs Chrome; `--rules` for the part without it). A pilot that follows the sentence below the picture flies whole nights: short, long, silent, too fast, without the lamp, too fast at the door, and with the tug. It checks what the answers and the damage change, that every text fits, and that no name of the game is in the page. Then one night in Chrome with real keys, with the clock of the tribute moved by hand: the first `Tab` and `Enter`, steering, the face and the snow, the radio, the chart, the accident, the landing, the focus at every step, the measured points, 360 px and reduced motion. About 5 s of CPU.

Captures: `node wing-commander/capture.js <out-dir> [state …]`, `--compare`, or `--play [short|long]` for a whole visit in real time, which reads only the sentence and the buttons.

## What still differs from the game

- Hand, legs and stick are gone. In their place are two pedals, the ribs of the floor and a flask.
- The letters are one point taller, so some labels are closer together.
- The panel has less hand-made shading than the original, and its grilles, screws and lamps are simpler.
- The plan of the ship has fewer lines, because every closed shape on it is a system that can break.
- The ships are solid models with flat faces. In the game they are pictures that get larger.
- The faces show a mouth. In the game the companion wears a mask.
- The speech stays in the window about 2.6 s longer than the face.
- The tube is seen in the 4:3 panel. The frame has the wide one of the new edition.
