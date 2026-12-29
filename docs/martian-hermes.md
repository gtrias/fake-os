# YOLK — tribute to the screens of The Martian (2015)

## Intent

Bring together the ship consoles and the image receiver of The Martian, and give the visitor something to finish with them: spell a word to somebody on Mars, and fetch her. The reference dossier is `memory/research/martian-hermes.md`. The reference frames are in `refs/martian-hermes/`.

The dossier asks for a homage with its own name, logo and texts. The layout, proportions and colours are measured on the frames. The name, the people, the places, the ship, the pod, the maps and the texts are the tribute's. *Yolk* is the yellow centre of an egg, small and round, kept safe inside a shell.

## Goals / Non-goals / Anti-goals

**Goals:**
- Build S1 (three consoles) and S6 (log window, and pictures alone) first, and make them work together.
- Add S2 (diary frame), S3 (weather and soil), S4 (four tablets) and S5 (wall) as places to explore.
- Let the main story be finished in a first visit, by keyboard, mouse or touch, without a way to lose.

**Non-goals:**
- S7 (ascent vehicle), S8 (arm computer), the journal start page of S3, and the other consoles of S1. Permitted frames exist.
- A hexadecimal screen. The film has none: the code is a circle of signs on the ground, and here too.

**Anti-goals:**
- No name, logo, person or phrase of the film or of a space agency in the interface.
- No film frame or design file on the site, and no person drawn.

## How it's built

```
martian-hermes/
├── index.html      # Bar, steps, stage and the controls of each screen
├── style.css       # What is around the screens
├── fonts.css       # Subsets of free fonts and the own log lettering, embedded
├── core.js         # The story without a page: signs, pictures, pod, clamps
├── draw.js         # SVG helpers, the ship and the pod
├── ship.js         # S1: scheme, approach, flight
├── field.js        # S2 diary, S3 habitat, S4 rover, S5 wall
├── ground.js       # S6: ground, signs, board and receiver, on a canvas
├── app.js          # Screens, controls, clock, sound
├── test.js         # Story, drawings and protected names, in Node
├── capture.js      # Captures and real runs with headless Chrome via CDP
└── compare/        # Frame and build side by side
```

- **Coordinates:** each screen is drawn in px of its frame. The design files are flat, so no correction of perspective was needed. The set photographs, which are at an angle, were used only for reading.
- **Accuracy:** the cyan lines of the three ship screens were found by colour in the frame and in the capture. They agree within 2 px.
- **Signs:** a letter is its ASCII code in two hexadecimal signs. G is 4 7, O is 4 F. The 17th place of the ring is the board.
- **Ground:** made from noise, stones and strokes. A picture is a window on one turn of 360°.
- **Phone:** the panels of a screen are stacked, each as wide as the window, and the controls of the ship stay at the bottom.
- **`prefers-reduced-motion`:** pictures appear whole, the figures and the core stay still, and the page changes ten times a second at most. The pod and the camera still move, because the visitor steers with them.
- **Sound:** off by default. Short tones made with Web Audio.

**Controls:**

| Screen | Action | Key | Pointer |
|---|---|---|---|
| All | Change screen | `1` to `6` | tabs |
| Receiver | Spell a word | type, `Enter` | field and Send |
| Receiver | Turn, take a picture, see the board | `←` `→`, `Enter`, `B` | signs of the ring, buttons |
| Receiver | Pictures only | `P` | button |
| Ship | Steer | arrows | thrusters, sides of the large camera, buttons |
| Ship | Clamps | `L` `R` | clamps, buttons |
| Flight | Course | `←` `→` | L and R on the screen, buttons |
| Flight | Levers, pumps | `Tab`, `Enter` | on the screen |
| Diary | Camera, entry | `Tab`, `Enter` | buttons, field |
| Habitat | Hours, layer of the core | `←` `→`, `↑` `↓` | slider, map, core, buttons |
| Rover | Cruise, airlock, camera | `C` `A` `V` | on the screen, buttons |
| Base | Time, panel | `←` `→`, `Tab`, `Enter`, `Esc` | slider, panels |

```bash
node martian-hermes/test.js
node martian-hermes/capture.js <out-dir> [state ... | --run]
```

## What the frames add to the dossier

- The two consoles `M_014` and `hermes-docking` share one grid: the second is the first, 1.2 times larger, with the two upper middle panels replaced by one camera (B).
- In `M_014` the four thruster buttons all say `TH 01` (B). The tribute numbers them.
- The diary frame moves by some 15 px between stills: the text begins at x = 93 in `010` and at 78 in the others, on 1280 (A-).
- In film still `027` the pictures have lost lines: black strips at the top or the bottom edge (A-). The tribute draws them too.

## Provisional

- **Every time and movement.** No permitted video exists, so nothing was measured.
- S1, S3, S4, S5 and the log window of S6 come from design files of the studio, not compared with the film.
- What each control does, and the order of the story.
- Fonts are free relatives of the originals.
- Wind, soil and orbit values are invented.

## Visual references

- **Live view:** [fiction-os.genar.me/martian-hermes](https://fiction-os.genar.me/martian-hermes/)
- **Reference frames:** `refs/martian-hermes/`
- **Comparisons:** `martian-hermes/compare/`

## Sources

The robots.txt of each site was read on 2026-12-29 before the download, and none refuses our agent. The agent was `fiction-os-tribute/1.0`. Nothing was downloaded from YouTube or Vimeo.

- `ts_*`: Territory Studio, <https://territorystudio.com/project/the-martian/>. Files `Films_Martain_M_*`, `Films_Martian_*` in `https://territorystudio.com/wp-content/uploads/2018/09/`. Design files; `L_` and `MAV_B_` are set photographs.
- `pp_*`: Pushing Pixels, <https://www.pushing-pixels.org/?p=11034>. Files `*@2x.jpg` in `https://www.pushing-pixels.org/wp-content/uploads/2016/01/`. The site asks for 10 seconds between requests; they were 11 apart. Images of the studio.
- `fg_*`: Film Grab, <https://film-grab.com/2017/01/06/the-martian/>. Files `themartian*.jpg`, stills of the film without a time.
- `si_wall`: Sci-fi interfaces, <https://scifiinterfaces.com/2020/06/23/scifi-interfaces-qa-with-territory-studio/>.
- Fonts of the film, text only: <https://fontsinuse.com/uses/10500/the-martian-ui-graphics>
- Labels: A- = seen in a film still without a time; B = production material; C = third parties; I = inference
