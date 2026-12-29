# MASOVER — homage to the station cameras of Observation (2019)

## Intent

Rebuild how the screens of Observation look and work: the player is the intelligence of a space station,
and sees it through its cameras. Places, bend, colours and the times of one signal are measured on frames.
The reference dossier is `memory/research/observation-sam.md`. The frames are in `refs/observation-sam/`.

It is a homage, not a copy. The name, the station, its planet, its rooms, the person, the probe, the words,
the marks and the lettering are the tribute's own. A *masover* is, in Catalan, the person who lives in a
country house and keeps it while the owners are away.

## Goals / Non-goals / Anti-goals

**Goals:** S1 to S6 of the dossier, in one story with an end: find a person who does not answer, and free
the ferry that takes her home. S1, the view of a camera, comes first.

**Non-goals (not built):** the menus with the map of the station (S7), which no permitted frame shows; the
content of the laptops (S8), which is not readable in any frame; the row of controller buttons at the foot of the
frames, which belongs to the console and not to the station.

**Anti-goals:**

- No name, module code, sensor, phrase, logo, patch, person or sound of the game. `test.js` looks for them.
- Not its story, and no horror. Nobody is hurt.
- No frame of the game on the site: only links to the sources.
- Never more than three flashes a second. With reduced motion the picture stands still.

## How to use it

| Action | Keys | Press |
|---|---|---|
| Go to the next thing, and connect | `Enter`, `Enter` | the main button, or the thing itself in the picture |
| Turn the camera, look with the probe | arrows | drag the picture |
| Zoom | `+` `−` | wheel, two fingers |
| Change the angle, the outside camera | `A` to `D`, `1` `2` | the squares in the picture, the buttons |
| Fly the probe | `W` `A` `S` `D`, `R` `F`, `Q` `E` | hold the buttons |
| Choose a hook; open it | arrows or `1` to `8`; `Enter` | the hook in the picture, or its button |
| Leave a tape, the probe, the clamp | `Esc` | `Leave` |
| Go to a screen | | `Go to a screen`, below |

On a fresh visit the keyboard is on the picture: the first `Enter` connects to the hatch in front of the
camera. The first `Tab` goes to the main button, never to the bar.

## The story

The station Pedralta goes round Venus. Its system wakes up, and Nerea Pons, the only person on board, does not answer.

| Step | Screen |
|---|---|
| Connect to HATCH 1. A signal arrives for a second: STILL HERE | cameras (S1), signal (S5) |
| Her laptop in the workshop has a recording: she went to the dock | tape (S6) |
| The dock has no cameras. BALDUFA, a probe like a spinning top, flies there | probe (S3) |
| She is at her desk, well. Her headset has lost its link, and it was her suit that kept calling | probe |
| Connect to the camera line on her desk | cameras |
| Find the clamp at the far end of the station | outside (S4) |
| Open eight hooks, each when its mark lights, before the time runs out | clamp (S2) |
| The ferry GAVINA leaves | outside |

`Enter` alone goes through all of it but the hooks. It never undoes the visitor's hand: what is put in the
middle frame is what gets connected. If the time of the clamp ends, the hooks close and it can be tried again.

## How it's built

```
observation-sam/
├── index.html    picture, controls, bar of the site
├── style.css     the page
├── fonts.py      the lettering, as strokes; makes the two .woff files (needs fontTools)
├── solid.js      matrices, and solids from boxes, lathes, lofts and tubes
├── pictures.js   the surfaces and signs, painted at the start
├── station.js    the rooms, the outside, the cameras, what can be connected
├── body.js       Nerea: a skin around round bones, and the bones. Also the worker that makes all the solids
├── core.js       the rules and the story. No page
├── view.js       what each moment shows: lights, poses, kind of tape
├── hud.js        the lines and letters over the picture
├── engine.js     WebGL 2: lights, shadows, soft light, colours that slip, grain, bend
├── flat.js       the same without a graphics card, in a worker: textures and lights, without shadows and shine
├── pace.js       how large the next picture is, from the time the last ones took
├── sound.js      sounds, made here
├── app.js        time, keys, pointer, buttons
├── test.js       solids, rules, the whole story, the page on a stand-in for the browser
├── capture.js    captures, and whole visits in Chrome
└── compare/      each frame next to the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests. There is no image file: the
station is about 105,000 triangles, made when the page opens.

```bash
node observation-sam/test.js
node observation-sam/capture.js <out-dir> [state ... | start | keys | phone | calm | flat | flash]
```

The picture starts at 18 % of its width and grows while the pictures are quick; on a normal card it is at full size
before the start screen goes away. One picture of more than 400 ms makes it small again. Nothing is asked of the card
before it has finished the last picture, so the keys and buttons never wait for it.

Without WebGL 2, when the driver says that the processor does the drawing (SwiftShader, llvmpipe), or when the smallest
picture still takes more than 400 ms, `flat.js` draws in a worker: small while something moves, and once more with all
its dots when it stands still. The letters stay sharp, over the picture. `capture.js` always uses the whole engine at
full size, except in `flat` and `start`.

## Measurements

All in pixels of the 1920 × 1080 stills, where the picture takes the rows 102 to 978. With *x*, *y* from
the centre and *u*, *v* the same from −1 to 1:

```
x on the glass = x (1 − 0.018 v²)        y on the glass = y (1 − 0.0225 u²)
```

The three frames of the camera view are straight before that bend. `hud.js` has the places in frame pixels.

| Part | Value |
|---|---|
| Outer frame, open below | corners at (29, 127) and (1887, 943); white at 46 % |
| Middle and small corners | from (102, 186) with arms of 133; from (430, 333) with arms of 62 |
| Letter for angles | squares of 36 × 39, every 41.8 |
| Ring of the clamp | centre (393, 533), radius 215; hooks every 45° |
| Arcs of the probe | radius 328 and 154, not from one centre |
| Rule of the outside view | a line every 32.6, every third one thicker |

## What the frames add to the dossier

- The links of stills 4 and 5 of the dossier are exchanged: in the order of the store, the camera view with the
  floating probe is `ss_d75c8b…`, and `ss_a702eb…` is the mission patch, without an interface.
- The foreign signal does not change from upright to slanted and back. The upper part of the picture leans, by a
  different amount in nearly every frame: 2, 23, 27, 39, 29, 6, 62, 5, 28, 38, 23, 43, 21 and 7 pixels over the height of the letters.
- Then it rolls for 11 frames, by 282, 308, 211, 183, 171, 136, 188, 249, 247, 202 and 221 lines, and the
  part that leaves below comes in above. The tribute plays these numbers.
- White letters have a dark blue shadow at their right, and red and green ones a pale left edge and a slow
  colour at the right, as on a video tape.
- The view of the probe has a fine net over the picture, one line every 4 or 5 pixels.

## Provisional

- **Every time except the signal and the red dot of the tape.** No permitted source shows the game being
  played. The change of camera (0.28 s), the turn (0.7 s), the hatch (1.6 s), the 60 seconds of the
  clamp and the 6 seconds of a mark are ours.
- How the game shows what a camera can connect to. The tribute uses the frame that the probe has.
- What happens on the clamp: the still shows a time, eight hooks and one of them chosen. The marks that light,
  their order, the ring that empties and the 3 lost seconds are ours.
- Inactive angles are read as cameras that do not answer (I).
- The probe turns and flies as its button names say (A-). Its speed is ours.
- Lettering: narrow, square, all of one width (A-). It is not identified; ours is drawn for the tribute.
- Sound: synthesised here and off by default. The trailer has music over the game's sound, so none was studied.

## Visual references

- **Live view:** [fiction-os.genar.me/observation-sam](https://fiction-os.genar.me/observation-sam/)
- **Reference frames:** `refs/observation-sam/`
- **Comparisons:** `observation-sam/compare/`

## Sources

robots.txt read on 2026-12-29: store.steampowered.com closes only paths that were not used; its image and
video hosts have none (404). Nothing comes from YouTube.

| Files | Source |
|---|---|
| `ss_*` | [Observation on Steam](https://store.steampowered.com/app/906100/), ten stills of 1920 × 1080: cameras [2e67ec](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/906100/ss_2e67ecc06456f62b88cf055589e77b6d4a83caf7.1920x1080.jpg), [d75c8b](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/906100/ss_d75c8b038992b7514e9500a5daf84bff4276e528.1920x1080.jpg), [4aba01](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/906100/ss_4aba0134a8284b955609964aa42b960a9e178d00.1920x1080.jpg), [e7477a](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/906100/ss_e7477ac905ccea9e1856cf60df8bba297e96d649.1920x1080.jpg); clamp [81f4ff](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/906100/ss_81f4ff971e71e33c85afa57aaa1c4c1a83962b03.1920x1080.jpg); probe [8bafc0](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/906100/ss_8bafc09bc4ccb68925bc9feab53d4ace7986f869.1920x1080.jpg), [a7da70](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/906100/ss_a7da70754939b6c1d6e61f630fe8f2973bb4f611.1920x1080.jpg); outside [6e66d7](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/906100/ss_6e66d719ced7a2ec1a3afb30c4c771f680de2e1f.1920x1080.jpg), [e1d520](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/906100/ss_e1d520cb7eb6d8065ee56f5cd82df12a6cf2d74a.1920x1080.jpg); no interface [a702eb](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/906100/ss_a702ebf986b0af788539b30f8c29b18d5ce022dd.1920x1080.jpg) |
| `tl_*`; the number is the second | [Launch trailer](https://video.akamai.steamstatic.com/store_trailers/906100/189349/9d2f366701a1bdfb6aca24f937f43d324fd941cc/1751161671/hls_264_master.m3u8) of the same page, 1920 × 1080, 30 frames a second |

- Credits and dates: [Wikipedia, Observation](https://en.wikipedia.org/wiki/Observation_(video_game)) (C).
- Cameras as the eyes of the machine, faults of a video tape: [PC Gamer](https://www.pcgamer.com/uk/how-ai-thriller-observation-is-the-spiritual-successor-to-alien-isolation/), [Engadget](https://www.engadget.com/2019-05-22-observation-ai-space-station-puzzle-game.html) and [VideoGamer](https://www.videogamer.com/reviews/observation-review) (C), read by the dossier.
- Names of the actions: [Gamepressure](https://www.gamepressure.com/observation/controlskeybinds-pc-ps4/z2c6b7) (C), read by the dossier.

Labels: A- = seen in a frame, with its source; B = production material; C = third parties; I = inference.
