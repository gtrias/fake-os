# S1 — build vs references

References (not linked from the web), all downloaded from the Researcher
dossier: `../sci_fie_image02_doors.png`, `../01_53_58_nedryland.webp`,
`../01_54_04_nedryland.webp`, `../sci_fie_0400_system_secured.png`,
`../sci_fie_image03_composition.png`, `../sci_fie_image00_tour.png`,
`../sci_fie_image012_fences1.jpg`, `../00_54_48_tour_surveillance.webp`,
`../00_53_36_code.webp`, `../01_00_03_white_rabbit.webp`.

Captures made with headless Chrome (`viewport` 1280x960, `deviceScaleFactor`
1.25 → PNG 1600x1200) with `prefers-reduced-motion: reduce` for deterministic
states; the states are reached with the keyboard hooks declared in
`s1/app.js` (`1`–`5`, `r`).

- `after_s1_unlocked.png` — `unlocked` state: plan with five doors
  UNLOCKED, vehicle module at 13 mph, door list.
- `after_s1_reboot.png` — `reboot` state: eight doors UNLOCKED,
  `REBOOTING SYSTEM... / VOLUME — NEDRYLAND JP` and boot list.
- `after_s1_secured.png` — `secured` state: eight doors closed in green,
  ▶ green.
- `after_s1_system-secured.png` — `system-secured` state: adds the
  SYSTEM SECURED frame.
- `after_s1_stopped.png` — `stopped` state: vehicle at 0 mph, no beams.
- `after_collection.png` — the collection page with the S1 card.

Montages, reference on the left and build on the right:

- `compare_s1_unlocked.png`, `compare_s1_reboot.png`,
  `compare_s1_secured.png`, `compare_s1_system-secured.png` — per state.
- `compare_s1_unlocked-comp.png` — overall composition against `image03`.
- `compare_s1_vehicle.png`, `compare_s1_stopped-vehicle.png` — vehicle
  module against `image02` and `image03`, perspective corrected.
- `compare_s1_plan-overlay.png` — corrected still, plan, and the plan laid
  over 1:54:04 and `image02`. White = film and drawing coincide, orange =
  film only, blue = drawing only.

## How the plan was traced

1. The film's plan has its own grid. Its visible intersections were located
   in each still and fitted to a square lattice (homography plus a cubic
   term for the curved screen). Residual error, in pixels of each still:
   0.25 (1:53:58, 46 nodes), 0.25 (1:54:04, 45 nodes), 0.36 (`image02`,
   47 nodes).
2. Each still was resampled at 80 units per grid cell. The three corrected
   plans agree.
3. Walls, curves and stairs were snapped to the centre of the film's lines.
   The curved corridors came out as arcs around the centre mark at (77,1203).
4. Check: 2648 points along the drawn walls against the lines of 1:53:58 and
   1:54:04. Median distance 0.33 units, 95 % under 2.7 units (1 unit is about
   half a screen pixel). The search looked up to 9 units to each side; for
   21 points it found no line.

The bottom strip of the plan is cropped in 1:53:58 and 1:54:04: it comes from
`image02` only. So does the short flight at the top of the stair tower,
which the label covers in the other two; its steps are blurred.

## Doors

| Still | State in the build | Doors marked |
|---|---|---|
| `image02` | `unlocked` | 5 |
| 1:53:58 | `reboot` | 8 |
| 1:54:04 | `secured` | 8 |
| `0400` | `system-secured` | 8 |

The three that `image02` does not mark (main room, stair tower, right wing)
are plain wall there. The lobby's south door has two leaves when open.

## Differences that remain (not invented, provisional)

- `stopped` state: no still shows the plan with the vehicle stopped, so it
  repeats the five doors of `unlocked`. The open car doors and the red EXP
  tags are source C; `image03` shows 0 mph with EXP 4 and 5 still green.
- The auto-demo goes from `unlocked` straight to `secured`, so the doors go
  from five to eight without passing through the reboot.
- Colours: all from the dossier samples (cool copy of 1:53:58) or working
  values; the 4K/DVD edition is not pinned and no value is definitive
  (variables in `s1/style.css`). The DVD's chassis is more lavender.
- Typefaces: all stacks are substitutes proposed by the dossier (I). The
  film's titles are wider and heavier; the substitute is stretched.
- Vehicle: redrawn from stills where it is about 350 px wide; the finest
  body lines are simplified. The two red marks behind it are too blurred to
  tell their exact shape.
- Doubtful dossier readings kept as such: subtitle
  `drawing number - 305pcoffintunaphooter` (A-, doubtful reading), two
  final codes of the left column (smudges, Gap), SYS ICONS captions
  (smudges, Gap), menu bar text (smudges, Gap).
- Timing: the auto-demo (12 s + 3 s) and the transition durations are
  provisional; the dossier documents no duration (only that UNLOCKED →
  SECURED happens in under 6 s, 1:53:58 → 1:54:04, A).

## Not built (out of this scope, not invented)

- *Tour Surveillance* and *Animal Paddocks* views (satellite map,
  falling pens, UNARMED): separate screens of the dossier.
- MPW code screen with the red `EXECUTE ?` button (0:53:36).
- S5 (animated Nedry): size, position, title and loop are Gaps; left for
  a later phase.
