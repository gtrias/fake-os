# BRASSARD — homage to the wrist computer of Fallout 3 (2008) and Fallout 4 (2015)

## Intent

Reproduce the wrist computer through which Fallout 3 and Fallout 4 show the character, the inventory, the quests, the map and the radio. The dossier asks for an homage with its own name, figure, logo and texts, so the device here is the **BRASSARD**, in two models: **7** (after Fallout 3) and **15** (after Fallout 4). The reference dossier is `fallout-pip-boy.md` (Researcher). Reference frames are at `refs/pip-boy/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Take layout, proportions, colours and type from the frames, straightened where the screen is tilted.
- Keep the two games apart: three lit buttons and outlined selection in one, five tabs and a filled bar in the other.
- Let the visitor operate it: lists, equipment, supplies, ranks, notes, maps, stations, and the wheels and knobs of the case.

**Non-goals:**
- The arcade games on tape.
- Sounds of the device: the dossier has none measured.
- Tabs that no frame shows open: Knacks (perks), Quests, Radio and EFF on the Brassard 7. They are there, they do nothing and they say why.

**Anti-goals:**
- No mascot, names, logos, items, places, stations or songs of the games. The figure is a diver in a brass helmet; the world is a drowned coast.
- Do not trace the games' maps.

## How it's built

```
pip-boy/
├── index.html    # Chrome, glass and case
├── style.css     # Both models, in pixels of the straightened frames; embedded type
├── app.js        # Figure, screens, state, map, radio, case
├── test.js       # DOM stub tests
├── capture.js    # Captures for compare/ (headless Chrome)
├── OFL.txt       # Licence of the embedded type
└── compare/      # Game | tribute, one per screen
```

**Engine decisions:**
- Lengths are pixels of the straightened frame: 1280×960 for the Brassard 7, 1440×1080 for the 15. The page only scales them.
- Every shade is a share of one phosphor colour, as in the frames, so the four screen colours are one variable.
- The figure is one drawing posed by its joints; it walks, lifts, reads and holds things.
- The map is generated: height noise, coast by marching squares, roads by the cheapest way between places.
- Both models share the same bag, health and places.
- Type is embedded as subsets, so the page makes no request.
- Below 760 px the glass becomes a column and the case, a strip of buttons.
- With `prefers-reduced-motion` there is no start sequence, the figure stands still and the wave does not move.

**What answers:**

| | Pointer | Keyboard |
|---|---|---|
| Sections | tabs on the glass, lit buttons or selector on the case | `1`–`3` (7), `1`–`5` (15) |
| Sub-tabs | the row itself, the knob or selector wheel | `←` `→`, or `,` `.` on a map |
| Lists | press to select, press again to use; wheel on the case | `↑` `↓`, `Enter` |
| Items | DROP, FAV, SORT, COMPONENT VIEW | `D`, `F`, `S` |
| Map | drag, wheel, press a place, press again to travel | arrows, `+` `–`, `Enter`, `L` |
| Radio | a station, or the TUNE knob | `Enter` |
| Colour, start | dots in the bar, POWER | `C`, `R` |

**Running tests:**
```bash
node pip-boy/test.js
```

## Measured beyond the dossier

- **Boot type:** the start text of Fallout 4 is Share Tech Mono at 30 px in a 1080-line frame; the widths of four lines agree within 1% and so do the shapes, slashed zero included.
- **Fallout 4 type:** Roboto Condensed, without kerning: 700 for tabs and numbers, 400 for the rest.
- **Phosphor:** Fallout 4 app, bars at `#0cd717`; Fallout 3, bars at `#39e57d`; amber, taken from the Aid drawing.
- **Shares of the phosphor (Fallout 4 app):** next sub-tab 53%, the one after 27%, footer 21%, tables 26%, disabled button 45%.
- **Scan lines:** 4 px in the 1440×1080 app; about 6 px in the 720p Fallout 3 frames, strongest inside the drawings.
- **Scope:** 37 px a cycle, each with its own height.
- **Filled gaps:** Fallout 3's world map, local map and amber ITEMS, from two clips that the dossier did not have; Fallout 4's quests, workshops and supplies, from minutes 12–21 of F4G.

## Provisional

- Brassard 15, LOCAL MAP: the button is seen, the screen is not. It uses the plan of Fallout 3.
- Brassard 7 type: Fallout 3 uses Monofonto (C), a commercial font. Share Tech Mono stands in, with a plain zero.
- How long the start lasts, the speed of the walk and of the wave.
- What hurts and heals, and by how much. Limb bars stay full: no frame shows a hurt one.
- Blue and white screens: the options are in Fallout 3 (A-), the shades are our own.
- What the knobs of the case do. The cases keep the place of each control and are drawn anew.
- Radio tunes, their rhythm and the clicks. Sound is off until you turn it on.
- Sort, favourite mark and travel on the second press.

## Visual references

- **Live view:** [fiction-os.genar.me/pip-boy](https://fiction-os.genar.me/pip-boy/)
- **Frames:** `refs/pip-boy/`
- **Comparisons:** `pip-boy/compare/`

## Sources

- Clips in the dossier: [1-qpJUAwPc8](https://www.youtube.com/watch?v=1-qpJUAwPc8) (`f3_*`), [ORt8xPb8pqs](https://www.youtube.com/watch?v=ORt8xPb8pqs) (`n3_*`), [Zmfo2LHyGlg](https://www.youtube.com/watch?v=Zmfo2LHyGlg) (`col_*`), [FuLtYH7CkvE](https://www.youtube.com/watch?v=FuLtYH7CkvE) (`e3_*`), [OMGmDzc52hE](https://www.youtube.com/watch?v=OMGmDzc52hE) (`f4g_*`), [FZcCp_bwikg](https://www.youtube.com/watch?v=FZcCp_bwikg) (`app_*`).
- Clips added here: [LtVMF7WEBLA](https://www.youtube.com/watch?v=LtVMF7WEBLA) (`lm_*`), [nkMB_UVJsH8](https://www.youtube.com/watch?v=nkMB_UVJsH8) (`sb_*`).
- Embedded type: [Roboto Condensed](https://github.com/google/fonts/tree/main/ofl/robotocondensed) and [Share Tech Mono](https://github.com/google/fonts/tree/main/ofl/sharetechmono), SIL Open Font License 1.1.
- Labels: A- = seen in a clip frame; B = studio material; C = third parties; I = inference.
