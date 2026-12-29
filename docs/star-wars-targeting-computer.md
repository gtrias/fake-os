# SAFFRON — tribute to the targeting computer of Star Wars (1977)

## Intent

Reproduce the targeting computer seen in the cockpit during the last battle of Star Wars (1977): a trench in yellow lines, two red bars that close on the centre, and a red six-digit counter that falls to zero. The reference dossier is `memory/research/star-wars-1977-targeting.md`. The reference frames are in `refs/star-wars-targeting-computer/`.

The dossier asks for a homage with its own name, shapes and texts. The layout, proportions, colours and rhythm are measured on the frames. The name (SAFFRON), the figures, the pictograms, the target and the mark are the tribute's. *Saffron* is a spice from a crocus flower; it dyes things a deep yellow, like the lines of the display.

## Goals / Non-goals / Anti-goals

**Goals:**
- Build S1 of the dossier, from the far range to zero.
- Compute the picture from the measurements, one drawing for each film frame.
- Let the visitor make the run and the shot.

**Non-goals:**
- The other screens of the battle (S2–S6 in the dossier).
- Sound: a gap in the dossier.

**Anti-goals:**
- No name, symbol, ship or character of the film in the interface.
- No traced shapes.
- No fast flicker. At zero, the film changes picture on every frame or two.

## How it's built

```
star-wars-targeting-computer/
├── index.html      # Monitor and panel, controls below
├── style.css       # Panel, bezel and lamps, in pixels of the 1920 x 808 picture
├── app.js          # The picture as a function of the frames left to zero; the run
├── test.js         # DOM stub tests, with the measured values
├── capture.js      # Captures and three real runs with headless Chrome via CDP
└── compare/        # Frame and build side by side
```

- **Perspective:** none to correct. The insert is filmed square to the monitor.
- **Drawing:** a canvas. Each line is painted three times (wide halo, close halo, core), like a backlit gel.
- **Colours:** the cinema copy, not the 4K of Disney+: lines `#e8c820`, red `#f83008`, glass `#182808`.
- **Shot:** good from 0.25 s before zero until 1.4 s after it. In the film the shot goes out about 1.4 s after zero. One shot for each run.
- **Display off:** the run goes on without a picture. In the film the pilot switches the computer off before the shot (source C, dialogue).
- **`prefers-reduced-motion`:** the trench stays still, the counter changes at most three times a second and the mark does not alternate. The run lasts the same.
- **Narrow screens:** under 640 px only the monitor is shown, with all the controls below it.

**Keys:**

| Action | Key | Pointer |
|---|---|---|
| Run | `Enter` | click the glass, the `Run` button or the top left key |
| Fire | `Space` | click the glass, the `Fire` button or the orange key |
| Hold | `P` | `Hold` button or red key |
| Display on or off | `D` | `Display` button or blue key |
| Start far, middle, near | `1` `2` `3` | buttons, or the three white keys on the right |

```bash
node star-wars-targeting-computer/test.js
node star-wars-targeting-computer/capture.js <out-dir> [state ...]
```

## What the frames add to the dossier

The dossier marks the end of the count as a gap. Clip D77 shows it, from 7:55.0 to 7:56.8 (A-):

- An end wall comes from the vanishing point, with a circle and a cross on it. It is visible from about range 2000.
- At zero the trench disappears. A red cross fills the frame and alternates with four red arrowheads that point to the centre.
- The counter stays at 000000. After about 0.3 s the film cuts to the pilot's hand, and about 1.4 s after zero the shot goes out.

Measured on 1080p streams (A-):

- The counter falls 500 every five film frames, about 2,400 a second. The last hundred takes about 0.25 s.
- The ribs grow by 1.8 every five film frames. This is a loop of five drawings, not a true perspective (the loop is an inference, I).
- The distance from each bar to the centre is linear: 11 px + 0.0072 px for each unit of range, on a picture 1920 px wide.
- Each side wall has five equal bands, so twelve lines leave the vanishing point.

## Provisional

- The result of the shot. The film cuts away from the screen before any hit.
- The time window of the shot, the travelling red traces, the octagons after a hit, and the empty glass after a miss.
- What each key of the panel does.
- The blue tint of the bezel and the exact colours: they depend on the copy. The source of clip OR is unknown.
- Seconds are clip seconds, not film time.

## Visual references

- **Live view:** [fiction-os.genar.me/star-wars-targeting-computer](https://fiction-os.genar.me/star-wars-targeting-computer/)
- **Reference frames:** `refs/star-wars-targeting-computer/`
- **Comparisons:** `star-wars-targeting-computer/compare/`

## Sources

- Dossier: `memory/research/star-wars-1977-targeting.md`
- Clip OR: [Binary Retro Clips, cinema version](https://www.youtube.com/watch?v=YBU0sQzJFsE)
- Clip D77: [Prometheus of Videos, Battle of Yavin, Full Battle](https://www.youtube.com/watch?v=3yWrXPck6SI)
- Clip OF: [Star Wars, official clip, 4K master](https://www.youtube.com/watch?v=_J3EIFYsRVs), only to compare the colour
- On the production: [The Companion](https://thecompanion.app/star-wars-death-star-trench-run), [History of CG, Image West](https://historyofcg.com/pages/image-west)
- Labels: A- = seen in a frame without film time; B = production material; C = third parties; I = inference
