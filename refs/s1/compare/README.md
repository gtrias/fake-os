# S1 — before / after vs references

References (not linked from the web), all downloaded from the Researcher
dossier: `../sci_fie_image02_doors.png`, `../01_53_58_nedryland.webp`,
`../01_54_04_nedryland.webp`, `../sci_fie_0400_system_secured.png`,
`../sci_fie_image03_composition.png`, `../sci_fie_image00_tour.png`,
`../sci_fie_image012_fences1.jpg`, `../00_54_48_tour_surveillance.webp`,
`../00_53_36_code.webp`, `../01_00_03_white_rabbit.webp`.

Captures made with headless Chromium (`viewport` 1280x960, `deviceScaleFactor`
1.25 → PNG 1600x1200) with `prefers-reduced-motion: reduce` for deterministic
states; the states are skipped with the keyboard hooks declared in
`s1/app.js` (`1`–`5`, `r`).

- `after_s1_unlocked.png` — `unlocked` state: plan with eight doors
  UNLOCKED, vehicle module at 13 mph, door list.
- `after_s1_reboot.png` — `reboot` state: `REBOOTING SYSTEM... /
  VOLUME — NEDRYLAND JP` and boot list.
- `after_s1_secured.png` — `secured` state: doors closed in green, ▶ green.
- `after_s1_system-secured.png` — `system-secured` state: adds the
  SYSTEM SECURED frame on the four sides.
- `after_s1_stopped.png` — `stopped` state: vehicle at 0 mph, lights
  off, doors open in the graphic, EXP in red.
- `after_collection.png` — the collection page with the S1 card.

`compare_s1_<state>.png` montages: reference on the left, build on the
right, per screen. The `stopped` state has no montage: the dossier has
no capture of it (the state appears in the states and transitions table,
source C/A-).

## Differences that remain (not invented, provisional)

- Plan geometry and door positions: traced by eye from `01_53_58`,
  `01_54_04` and `image02` (I). The reference plan is organic (closed
  curves, corridor with stairs); this build's is a polygon approximation,
  not a measured drawing.
- Vehicle module: the top graphic is simplified (box with a roof); the
  reference shows the Ford with windscreen and wheels. The doors open in
  the graphic are drawn two (the film's), not four (C, Sci-fi interfaces).
- Colours: all from the dossier samples (cool copy of 1:53:58) or from the
  working values of the DVD captures; the 4K/DVD edition is not pinned and
  no value is definitive (variables in `s1/style.css`). The build's chassis
  is more slender than the DVD's (lavender).
- Typefaces: all stacks are substitutes proposed by the dossier (I);
  Chromium/WebKit do not carry Chicago, Geneva, Monaco or Eurostile, and
  the fallback varies by engine (the captures were made with Chromium).
- Direction of the SYSTEM SECURED text rotation on the sides: unverified
  (I); the frame of capture 0400 is the only source.
- Doubtful dossier readings kept as such: subtitle
  `drawing number - 305pcoffintunaphooter` (A-, doubtful reading), two
  final codes of the left column (smudges, Gap), SYS ICONS labels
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