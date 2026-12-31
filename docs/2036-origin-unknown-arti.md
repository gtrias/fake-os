# TRIVET — homage to the assistant of 2036 Origin Unknown (2018)

## Intent

A white ball hangs from the ceiling. It has no eye and no face: in its round black glass there is a triangle, and the triangle goes in, like a tunnel. The tribute keeps that picture and gives it a use. A good question has three sides, too. The reference dossier is `memory/research/2036-origin-unknown-arti.md`. The reference frames are in `refs/2036-origin-unknown-arti/`.

It is a homage. Proportions, patterns and colours are measured on renders and stills. The name, the mount, the place, the people, the story and all texts are the tribute's. A trivet is a stand with three legs.

## Goals / Non-goals / Anti-goals

**Goals**

| Screen | Dossier | Frames |
|---|---|---|
| At rest: broken green-cyan dots | S1 | `film_20`, `film_22`, `film_23` |
| It thinks: amber lines | S1 | `render_0017` |
| It explains: tunnel of lime squares | S1 | `render_0018`, `render_009SQ` |
| It was wrong: pink lines | S1 | `render_0019` |
| It asks: cyan dots with violet spots | S1 | `render_0012` |

**Non-goals**
- The wall of screens of mission control (S2). It is not by the same studio, and the only permitted picture has the actress in front of it.
- A voice. The words are text; the optional sound is a few soft notes.

**Anti-goals**
- No name, emblem, person or sentence of the film in the interface.
- No eye, no face, no red at rest.
- No help that spoils the point: TRIVET says nothing about what was not asked.

## The visit

You come on duty at 06:00. TRIVET ran Fennick Weir alone last night, and it left a sheet with seven lines. Five are its decisions. Before seven, each needs your answer: let it stand, or change it.

1. **Ask only “why”** and you get “Because it was better.” It is true, and it is no use.
2. **Ask a whole question:** what it did, rather than what, for whom. TRIVET compares only with what it could really have done, and the sheet says what was impossible that night. For whom it did it is not always what the sheet suggests.
3. **Each side that holds** closes its side of the triangle. One that does not falls apart, and TRIVET says why.
4. **When the three hold,** the tunnel opens, and TRIVET explains. `Go deeper` goes on into it. TRIVET does not say that there is more: two of its decisions were wrong, and that is said only at the end of the tunnel.
5. **At the end TRIVET asks you** about one of your own decisions, with a whole question.
6. **The sheet at 07:20** shows what came of it, and how much TRIVET knew that nobody asked.

A question costs three minutes, so there are twenty. The twenty lamps on the wall count them.

## Controls

| Action | Keyboard | Pointer |
|---|---|---|
| Ask; the next useful thing | `Enter` | the lilac button |
| Go from side to side of the question | `Tab` | that side of the triangle in the glass, or its list |
| Choose | arrows | the option |
| Go deeper | `Enter` | the button, or the open tunnel |
| Let it stand, change it | `Tab`, `Enter` | the buttons |

## How it's built

```
2036-origin-unknown-arti/
├── index.html    # The bar, the head, the question as a form
├── style.css     # Three parts round the head; under it on a narrow page
├── story.js      # The night, the answers and the rules; no page
├── scene.js      # The picture: camera, head, ring, glass, tunnel; no page
├── app.js        # The question, the springs of the head, keys, pointer, sound
├── test.js       # Rules and camera in node, then the page in headless Chrome
├── capture.js    # Poses for the comparisons, pages, and a real visit in real time
└── compare/      # Frame and tribute side by side, compare.py, and how it was measured
```

- **One camera.** Ball, ring, glass and tunnel are placed in space and projected, so the head can turn. The five looks use the same three walls with another pattern.
- **A window.** The tunnel is drawn whole and then taken away outside the front triangle, down to a faint ghost, as in the renders.
- **Dots in clumps.** At rest a soft noise decides which dots are lit. To close a side is to raise its threshold.
- **No WebGL.** It is a 2D canvas: about 25 ms for a picture of 1280 × 675 without a graphics card on the busy build machine. When pictures are slow the canvas gets smaller, and it grows again when they are quick.
- **Rest.** At rest a few dots change every 0.45 s. Half a minute after the last touch they stand still, and nothing is drawn.
- **A form.** The three sides are groups of radio buttons, so arrows, `Enter` and screen readers work as in any form.
- **`prefers-reduced-motion`:** no turning, nodding or flying, the dots stand still, and the words come at once.
- **Focus:** a fresh page has the focus on the stage. The first `Enter` asks, and the first `Tab` goes to the question. A button that goes away hands the focus to the next action. `test.js` checks both with `document.activeElement`.

## Checks

```sh
node 2036-origin-unknown-arti/test.js
node 2036-origin-unknown-arti/capture.js <folder>            # poses and pages
python3 2036-origin-unknown-arti/compare/compare.py <folder>
node 2036-origin-unknown-arti/capture.js --visit <folder>    # a real visit: how long a key waits until the page has changed
```

## What the frames add to the dossier

- The front triangle is a window. In `render_0017` (right head) and `render_0012` the tunnel is cut in a clean diagonal at its edge (B).
- Lines and dots are one thing: a flat pattern on three walls, the same on each. Lines are bands across the wall; dots are the same bands cut into cells, about 17 on each side in `render_0018` (B).
- In the stills the dots stand on a regular grid, too, with two brightnesses, and in clumps of two to six (`film_22`, `film_23`, A-).
- The glass stands a little in front of the ring. The tunnel turns with the head: its end moves towards the side that the glass turns away from (B).

## Provisional

- What each colour means. No source says it; here amber thinks, lime explains, pink was wrong and cyan asks.
- All movement and all times: the nod, the turn to the side you work on, the dots that change, the way into the tunnel. There was no permitted clip to measure.
- Which of these looks are in the film. The stills show only the green-cyan dots.
- The lettering of the page: a system typeface. The glass has no text in any frame.
- All sounds.

## What still differs

- The film's ball hangs from an arm with elbows and discs. Ours hangs from one smooth tube, on purpose.
- The renders reflect a real room in the glass and on the ring. Ours has a few soft lights and a window.
- `render_0018` and `render_0019` have small smears of light near the corners. Ours have none.
- The dots of the film are brighter in the middle and a little blurred. Ours are flat, with a soft light around them.
- `film_20` has more dots near the left end of the floor and almost none above it. Our clumps fall in other places.
- The lines of `render_0017` are of many widths and slightly shaken. Ours are regular.

## Sources

- Dossier: `memory/research/2036-origin-unknown-arti.md`
- Frames: Territory Studio, [2036 Origin Unknown](https://territorystudio.com/project/2036-origin-unknown/). Each file is `https://territorystudio.com/wp-content/uploads/2018/09/Origin_Unknown_ARTi_TerritoryStudio_<n>.jpg`; `render_<n>` keeps the number, and `film_20` to `film_23` are `00.jpg20` to `00.jpg23`. The robots.txt was read first (2026-12-29): it allows these paths.
- On the film: [Wikipedia](https://en.wikipedia.org/wiki/2036_Origin_Unknown)
- Labels: A- = seen in a still of the film without its time; B = production material; C = third parties; I = inference
