# MOTH — homage to the ship's terminal of Event[0] (2016)

## Intent

Rebuild the terminal of Event[0] as one sees it when sitting down at it, and give the visitor somebody to talk to. The dossier is `memory/research/kaizen-terminal.md`; the frames are in `refs/kaizen-terminal/`.

The dossier asks for a homage. Layout, colours, pace and blinks are measured. The name, the ship, its people, the story, every text, the brand of the case, the figure on the screen and the broken pictures are the tribute's. MOTH is the little moth drawn in the corner of the screen: the one that goes to every lamp.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the talk, typed freely, in the round glass.
- S2: the whole terminal on its cabinet.
- S3 to S6: switch-on, the lock, the grid of letters, the broken pictures.
- A story that can be finished in a first visit, by typing or with the buttons alone.

**Non-goals**
- S7, the red room: it is the light of the place, and the screen does not change.
- The broken camera picture of 61.6 s, the piano and the kitchen.

**Anti-goals**
- No name, person, ship, script, phrase, logo or figure of the game in the interface.
- No language model and no request to a server. What is typed stays in the page.
- No colour for moods: no frame shows one.

## The visit

1. Press the blue button.
2. MOTH wants a name, or an honest refusal, before she talks about doors.
3. She will not open the lamp room. Ask why.
4. Answer her reason.
5. The lock wants four figures, new in each visit. She knows both halves without knowing the whole.
6. The bolt is jammed by five of her words. Type or pick them before the reading gets there. If it does, it starts again, slower.
7. Light the lamp. Then keep the promise.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Switch on, wake | `Enter` | blue button, or the terminal |
| Say something | type, `Enter` | the lines under the screen |
| See the whole answer at once | `Enter` on an empty line | click the glass |
| Lock | `0` to `9`, `Backspace`, `X` | keypad under the screen |
| Letters | type the word, `Esc` | any letter of the word |
| Whole terminal or near | `F2` | button in the bar |

## How it is made

```
kaizen-terminal/
├── index.html   glass, controls and help
├── style.css    colours and places, in units of the corrected frame
├── talk.js      the parser, what she knows, her memory and her moods
├── works.js     rules of the lock and of the letters
├── case.js      the terminal, the room and the moth, as SVG
├── broken.js    the broken pictures, on a canvas
├── app.js       screens, typing, camera, input, sound
├── type.woff, figures.woff, type-UFL.txt   typeface, cut, and its licence
├── test.js      talk, lock, letters and a whole visit
├── capture.js   captures, and two real visits in headless Chrome
└── compare/     each frame beside the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests.

- **Perspective.** The edges of the screen's bezel give a quadrilateral. Taking the centre of the picture as the centre of the lens, its real proportion comes out at 1.28 in one image and 1.32 in another; 1.27 is used. Every frame is warped to the same rectangle, 530,170 to 1419,870, and those are the units of the style sheet. In those units a letter is 11.7 wide and a line 23.7 high.
- **Outline of the glass.** Traced from the edges found in the corrected image 1beac9.
- **The parser.** `tidy()` opens contractions and mends one wrong letter in words of five or more. `RULES` is a list of subjects; the first that fits wins. An answer depends on the subject, on what she has already said, on the open question and on her mood (wary, afraid, warm, cross, after).
- **Not understanding.** She names the word she does not know, or says that she did not follow, and offers a subject she has not talked about yet. Nothing is guessed.
- **Narrow screens.** Below 820 px the page shows the glass alone, with 46 or 34 letters a line, and the whole terminal behind a button.
- **Reduced motion.** Answers appear at once, nothing blinks or slides, there is one broken picture, and the letters are read more slowly.

```bash
node kaizen-terminal/test.js
node kaizen-terminal/capture.js <out-dir> [state ...]
```

## Where each value comes from

| Element | Value | Source |
|---|---|---|
| Glass | `#070d10` | 1beac9: `#070f11` to `#091012` |
| Machine | `#18c4e4` | 1beac9, 2fc81e: `#08c0e0` to `#18c8e0` |
| Person, box | `#fcf5ea`, `#fcf2e6` | 1beac9 |
| Figure | `#00afc8` | 1beac9 |
| Actions | `#fcc81c` | 2fc81e: `#f8c018` to `#fed320` |
| Lock | `#d5e179`, wrong `#a93b48` | launch trailer, 41.3 and 42.4 s |
| Letters | `#e0b838`, `#70e850`, `#e5e5d4`, `#e0303a` | launch trailer, 65 s |
| Broken | `#1c0d10`, `#c0c070` | teaser, 57.83 s |
| Pace | 20 letters a second, 0.08 s before, 0.1 s between sentences | short clip, 5.92 to 8.24 s |
| Cursor | on 0.54 s, off 0.50 s | short clip |
| Switch-on | line 0.13 s, empty 0.10 s | teaser, 20.80 to 21.03 s |
| Wrong code | red 0.10 s, lime 0.23 s, red 0.20 s | launch trailer, 42.37 to 42.87 s |

## What the frames add to the dossier

- **The machine's type is upright, not italic.** On the corrected frames the letters of both voices stand straight. In the pictures as filmed both lean at the left and straighten towards the right: that lean is the angle of the camera and the curve of the glass. The tribute draws both upright.
- **The typeface coincides with Ubuntu Mono Bold**, letter by letter and in its spacing.
- **How the grid moves.** Orange letters are not read yet. The reading starts at the upper left and spreads; letters are green for a moment, then white, or red if they belong to a word. The words can be read while they are still orange. Our rule comes from that.
- **The bars of 57.5 s are text**: 47 columns of `|`, with holes and signs, 21 lines high.
- The grid is lit by the room: its warm grey is not the black of the talk.

## Provisional

- What sets off the broken pictures, what the lock does with the right code, how the letters are played.
- When old lines go dark. Two images show the last two turns bright; 1beac9 shows four.
- The first line of the switch-on may be a cut of the trailer.
- Light and colour of the plastic.
- All sounds. They are synthesised here and off by default.

## Visual references

- **Live view:** [fiction-os.genar.me/kaizen-terminal](https://fiction-os.genar.me/kaizen-terminal/)
- **Reference frames:** `refs/kaizen-terminal/`
- **Comparisons:** `kaizen-terminal/compare/`

## Sources

robots.txt read on 2026-12-29: store.steampowered.com allows the page of the game; the hosts that serve its files, `shared.akamai.steamstatic.com` and `video.akamai.steamstatic.com`, have none (404). The game's own site and its co-publisher's refuse our agent and were not used. Nothing comes from YouTube.

| Files | Source |
|---|---|
| `ss_*` | images of [the store page](https://store.steampowered.com/app/470260/): [1beac9](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/470260/ss_1beac983204aaaffb76a56f9a055216007b10a30.1920x1080.jpg), [2fc81e](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/470260/ss_2fc81e554d1f060aa15978bb4d6b086c38854240.1920x1080.jpg), [e7f3d5](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/470260/ss_e7f3d5a4ed2a84c04c22238e52c97b4a7060859f.1920x1080.jpg), [271fd0](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/470260/ss_271fd0c100e3c12890a13519384f3ef30ad49f18.1920x1080.jpg), [86671a](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/470260/ss_86671af86f24b3785fa6f68e1990ae8b7278c23e.1920x1080.jpg), [c81868](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/470260/ss_c81868f43633b4460d1c2d1fcfef7105500440d8.1920x1080.jpg), [21c99e](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/470260/ss_21c99e8ad275bb4784e467749376785f5050723e.1920x1080.jpg), [b6bfb7](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/470260/ss_b6bfb72f80b1b84a36a02486e33af757bf2bb1f4.1920x1080.jpg) |
| `L_*`; the number is the second | [launch trailer](https://video.akamai.steamstatic.com/store_trailers/470260/72536/357fcadcff583071d8c482457fc41c2b760a3562/1751291025/hls_264_master.m3u8) of the store page, 1080p |
| `T_*` | [announcement teaser](https://video.akamai.steamstatic.com/store_trailers/470260/63979/5f4df070413fcc2bb76509d76a750b5e1851c7c0/1751290390/hls_264_master.m3u8), the same |
| `E_*` | [short clip](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/470260/extras/4f73e42ff471268f675d94882d68ff5b.mp4) of the store page |

- Kill Screen, [an interview with Sergey Mohov](https://killscreen.com/previously/articles/event0/) (B) and [a review](https://killscreen.com/previously/articles/event0-will-break-humanity/) (C), read by the dossier.

Labels: A- = seen in a frame, with its source; B = the makers' own words; C = press; I = inference.
