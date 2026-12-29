# TANDEM VISOR — tribute to the pilots' visor of Pacific Rim: Uprising (2018)

## Intent

Rebuild the aiming layer that two pilots see from inside the head of a giant machine: a ring of light in the middle, four words at its corners, a chevron of plates at each side. And make it a visor for two: one body, moved by two people, that shows how far apart they are. The reference dossier is `memory/research/pacific-rim-uprising.md`. The reference frames are in `refs/pacific-rim-uprising/`.

It is a homage. Layout, proportions and colours are measured on design frames and stills that Territory Studio publishes. The name, the emblem, the machine, the harbour, the people and all texts are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals:**
- The visor first, and best, over a grey sea and a harbour in 3D.
- One interaction: two halves that must move together. It goes both ways: she waits for you, and sometimes you must go to her.
- One goal for the visitor: a fallen lighthouse stands again, and the harbour gate is shut before high water.

**Non-goals:**
- A walking simulator. The way is given, and no attempt ends before the gate.
- The visors of the other machines of the film.

**Anti-goals:**
- No monsters, weapons or broken city.
- No name, emblem, machine or pilot of the film in the interface.
- No movement presented as measured. No permitted source shows the visor in motion.

## How it's built

```
pacific-rim-uprising/
├── index.html      # The bar, two canvases, the words, the controls
├── style.css       # Page around the picture; another order on a narrow screen
├── kit.js          # Own thin lettering, lines that glow, colours
├── crew.js         # The two halves, the waves, the steps, the tide; no page
├── story.js        # Words and hints; no page
├── world.js        # Sea, harbour, tower, gate, hands and cabin, in WebGL
├── visor.js        # Screen 1, and the rings of the start
├── cabin.js        # Screen 2: the light consoles over the cabin
├── panels.js       # Screens 3 to 5: crew, chart, harbour office
├── app.js          # Hands, views, clock, pictures, sound
├── test.js         # The rules without a page, then the page in headless Chrome
├── capture.js      # Comparisons, and a real visit that measures the answer to a key
└── compare/        # Frame and build, one over the other
```

- **Places:** `visor.js` is written in the pixels of the design frame, 1568 × 667, middle of the sight at 784, 324.
- **Two sights:** in the final design, a red ring sits inside two orange bars. In another design frame the orange part has left the red one. Here the red ring is the left half and the orange part is the right half. When both are together, they make the first frame; when not, the second.
- **What the readings say:** the percent at each side is the share of the load. The two plates in the MODE box open with the gap. The scale at the right is the tide.
- **The work:** a mark shows where both halves must be. The step goes on at the pace of `together × near`: how close the halves are to each other, and how close their middle is to the mark. In the two heavy steps, more than 2.5 m of gap makes the work slip back.
- **Ines:** she goes to the mark, slows down when you are far, and leans a little to your side. After a wave from her side she cannot come back alone.
- **Tide:** 4.10 m to 5.30 m in 200 s of work. High water before the gate is shut changes the ending, but does not stop it.
- **World and visor agree:** the camera turns so that the work lies exactly at the mark.
- **Pace:** the world begins at .3 of its size, grows while its pictures take less than 22 ms, and halves at once after one above 400 ms. A slow world is drawn less often than the visor, and a key draws the visor first. When even the smallest is too slow, plain lines take over until the next start. When nothing moves, nothing is drawn.
- **`prefers-reduced-motion`:** no sway, no lean, no water on the glass, no turning beam. The machine still moves, because that is the work.

**Controls:**

| Action | Keyboard | Pointer |
|---|---|---|
| Start, again | `Enter` | main button |
| Right half | arrows | hold a button, or drag on the picture |
| Left half, with two people | `W` `A` `S` `D` | hold a button, or drag the left sight |
| Pause | `P` | Pause |
| Screens | `1` to `5` | tabs in the bar |

## Checks

```sh
node pacific-rim-uprising/test.js            # everything
node pacific-rim-uprising/test.js --rules    # only the halves and the words
node pacific-rim-uprising/capture.js         # comparisons; needs the reference frames
node pacific-rim-uprising/capture.js --visit # a real visit: how long a key waits for its picture
```

## Sources

- Territory Studio, project page with film stills, design frames and sketches: <https://territorystudio.com/project/pacific-rim-uprising/>. Its robots.txt was read first (2026-12-29) and admits all agents for these paths.
- Not used: the video of the studio on Vimeo, and YouTube.

## What still differs

- The dossier calls the sight an octagon. The design frames show ten sides, and so does the tribute.
- The line design has a larger circle, and no orange. The tribute keeps one layout, that of the final design, and only changes the colour of the middle.
- In the final design each layer lies at its own depth, tilted. Here the layers are flat, with a shifted echo behind them.
- The design has no mark on the target, no ring of progress and no dashed line between the sights. They are ours, so that a first visit can be understood.
- Cabin: the film has real actors, a set full of parts, and consoles of thousands of small lit pieces. Here there are two figures without faces, a simple room, and consoles of lines. The film camera looks from one side; ours looks from the middle.
- Crew: the design shows the heartbeat of a pilot. Here the two lines are the movements of the halves.
- Chart and office have fewer small figures than the designs, and are sharp from edge to edge.
