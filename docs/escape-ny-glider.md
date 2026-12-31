# KITE — tribute to the glider screen of Escape from New York (1981)

## Intent

Reproduce the navigation screen of the glider in Escape from New York, and let the visitor fly with it. The control room that follows the glider and the map of the prologue are the other two screens. The reference dossier is `memory/research/escape-ny-glider.md`. The reference frames are in `refs/escape-ny-glider/`.

The dossier asks for a homage with its own name, logo, texts and figures. The camera, the number and size of the blocks, the lines, the cross, the colours and the place of the labels are measured on the frames. The name (KITE), the island of Noctera, its plan, its roofs, all the words and the lettering are the tribute's. A kite is a light frame that flies on the wind, and also a bird of prey.

## Goals / Non-goals / Anti-goals

**Goals:**
- S1 of the dossier: the city in green lines with real perspective and hidden lines removed, five views, the warning, the view of the roof and the count of metres.
- A flight that a visitor who has never seen the page can finish, and that can fail and be flown again.
- S2: lamps, radars and neon map, following the same flight.
- S4: the map of the prologue, as the opening.

**Non-goals:**
- S3, the countdown watch. The dossier found no image of it in a source that we may use.
- The outline of the city in the titles, the desk with the microphone, the large panel of white lamps.

**Anti-goals:**
- Not in the interface: the title of the film, its characters, its places and institutions, the badge, the sign of the control room, the name of the glider.
- The real plan of the city, and its towers.
- Music, sounds or lines of the film.

## How it's built

```
escape-ny-glider/
├── index.html      # Three screens, their buttons and the text that guides the flight
├── style.css       # Colours and layout
├── city.js         # The island: shores, districts, buildings, streets, roofs; does a line meet a building?
├── flight.js       # The glider: course, speed, help, warning, landing
├── letters.js      # Figures of fourteen segments; square capitals for the maps
├── render.js       # The picture of the city, in WebGL 2
├── app.js          # Screens, cross and labels, controls, lamps, radars, sound
├── test.js         # Flights with keys and pointer, on a DOM stub
├── capture.js      # Captures with headless Chrome via CDP
└── compare/        # Frame and build side by side
```

- **The film was not computer graphics.** John Wash describes a model: blocks of white plexiglass painted black, edges milled down to the white, flat light, high-contrast film, colour and labels added optically. One model had more than a thousand blocks; larger ones of an avenue and of the towers served for the close views (B). The version with paint or tape under black light, in Wikipedia and in blogs (C), disagrees.
- **The picture repeats the model.** Each building is a black box that hides what is behind it. Its edges are cut at 45 degrees and light up as much as they face the camera: that is why far edges of a roof are missing, near corners make a Y, and upright edges die out on their way down. A small blur and a hard threshold stand for the film; green, halo and grain come last.
- **Camera:** two families of parallel streets and the upright edges of the main frame give the focal length (1680 px for a picture 1200 wide) and the tilt (17 degrees down). The figure 535 on the screen is taken as its height in metres, and that sets the scale of the city.
- **Measured against the main frame** (`ba_nose_view`), in the same areas and with the same threshold: see `compare/README.md`.
- **Flight:** raising the nose slows the glider, a dive speeds it up, below 40 knots the nose drops. The roof accepts up to 79 knots, 9 m/s of descent and 26 degrees of bank.
- **Help:** on by default. Once the dot is within 5 degrees of the cross and the hands are off, the glider holds it there, takes the brake out at 330 m and rounds out over the roof. It does not avoid walls.
- **`prefers-reduced-motion`:** no trembling, no bank of the picture, no cut to the view below, still grain, still lamps, and the opening map appears drawn.
- **Without WebGL 2** the flight says that the city cannot be drawn. The maps, the lamps and the radars work.
- **Narrow screens:** the picture is nearly square, the labels are larger, and the maps are cropped or stacked.
- **Sound:** off by default. Filtered noise for the wind, short tones for the warning and the end. Own synthesis.

**Controls:**

| Action | Key | Pointer or touch |
|---|---|---|
| Steer | arrows, or `W` `A` `S` `D` | press and hold on the picture, towards the place to go; or the arrow buttons |
| Brake | `Space` while held, `B` to leave it out | button |
| Views: nose, tail, port, starboard, down | `1` to `5` | buttons |
| Help, autopilot | `H`, `O` | buttons |
| Start again, other roof | `R`, `N` | buttons |
| Screens: island, flight, control room | `I`, `F`, `C` | tabs |
| Choose the roof in the control room | `N` | the two roofs on the map, or buttons |
| Read a row of lamps | `L` | press a panel |
| Pause, sound | `P`, `M` | buttons |

```bash
node escape-ny-glider/test.js
node escape-ny-glider/capture.js <out-dir> [port]        # with the repo served on port 8741
node escape-ny-glider/capture.js --probe 360 <out.png>   # narrow screen
```

## What the frames add to the dossier

- The cross is not a plain dashed line. The dashes of the horizontal line shrink from 57 px at the ends to 4 px in the middle, and the upright line has steps that grow away from the centre: to the right above it, to the left below it (`ba_nose_view`, A-).
- Only the edges of a roof that face the camera are visible (`ba_nose_view`, A-).
- The figure of the height is written `5.35`, with a dot after the five, and the speed has two dots after `AIR` (`ba_nose_view`, A-).
- The lamp panels have five rows, white, amber, red, white and amber, each with a full middle line and loose lamps above and below it (`fg_28`, A-).
- The rings of the prologue map are about 21 px apart in a picture 1568 wide (`fg_01`, A-).

## Provisional

- All timings, the order of the views, the moment of each cut and how the glider flies. Only stills were seen.
- `COLLISION`, the roof in `DOWN VIEW` and `DROP OFF` were seen only as thumbnails of 480 × 360 at i.ytimg.com. The videos were not opened. The line under the warning is read as a distance, with doubt; the count shows no figure.
- The montage of five views is probably fan-made. It was used for what each view looks like, not as a shot of the film.
- Metres and knots: the film gives no units.
- What the lamps, the radars and the map say, and that they follow the glider. Here each row of lamps is a figure of the flight in binary.
- Colours change from copy to copy: `wm_nose_view` is the same image as `ba_nose_view`, brighter.

## Visual references

- **Live view:** [fiction-os.genar.me/escape-ny-glider](https://fiction-os.genar.me/escape-ny-glider/)
- **Reference frames:** `refs/escape-ny-glider/`
- **Comparisons:** `escape-ny-glider/compare/`

## Sources

- Dossier: `memory/research/escape-ny-glider.md`
- `robots.txt` of the four hosts was read on 2026-12-29 before the downloads. None refuses these paths, and none names ClaudeBot or anthropic-ai.
- `ba_*`: befores & afters, [article with John Wash](https://beforesandafters.com/2021/07/12/escape-from-new-york-at-40-how-those-cg-glider-graphics-were-actually-achieved-with-physical-models/) (main still, model on the stage)
- `wm_*`: We Are the Mutants, [“The Glider Navigation Sequence”](https://wearethemutants.com/2017/02/14/the-glider-navigation-sequence-in-escape-from-new-york-1981/) (montage of five views, second copy of the main still, model)
- `fg_*`: FILMGRAB, [Escape from New York](https://film-grab.com/2025/07/25/escape-from-new-york/) (01 prologue; 06 radars; 12 white lamps; 28 lamp panels; 17 and 45 neon map)
- `yt_*`: thumbnails at i.ytimg.com of [QTdxsEMFcwI](https://www.youtube.com/watch?v=QTdxsEMFcwI) (collision, down view) and [dG9IUft6xzk](https://www.youtube.com/watch?v=dG9IUft6xzk) (drop-off)
- Labels: A- = seen in a frame without film time; B = production material; C = third parties; I = inference
