# NEDRYLAND — Jurassic Park (1993)

## Intent

Reproduce the Macintosh NEDRYLAND interface that appears in Jurassic Park (1993), the system Nedry uses to control the park fences. The reference dossier is at `memory/research/so-jurassic-park-1993.md` (sections «S1: composition» and «S1: literal texts»). Reference screenshots are at `refs/s1/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce the complete chassis: Mac menu bar, two columns, yellow title band with LEVEL, SCREEN bar, VEHICLE/TOUR/POWER/TIME tabs, 2-row button panel, GLITCHES list with CLEAR/CHECK/FAILED pills, and SYS ICONS bar.
- Implement the floor plan as the main view, with the gates each still shows (five with the vehicle on screen, eight during the reboot) and UNLOCKED/SECURED/REBOOTING/SYSTEM SECURED/STOPPED states.
- Mark as provisional everything that doesn't appear in any screenshot or source.

**Non-goals:**
- Don't build the Tour/Paddocks views (empty in dossier).
- Don't build the MPW screen with EXECUTE ? (empty in dossier).
- Don't build S5 Nedry animation (empty in dossier).

**Anti-goals:**
- Don't invent texts or commands that don't appear in any screenshot or source.
- Don't copy movie texts without verified sources.

## How it's built

**Structure:**
```
s1/
├── index.html    # HTML structure with complete chassis
├── style.css     # Styles with CSS variables for colors and dimensions
├── app.js        # State logic, transitions, decorative controls
└── test.js       # DOM stub tests
```

**Engine decisions:**
- States are managed with a simple state machine (UNLOCKED → SECURED → SYSTEM SECURED frame).
- Transitions have provisional durations (the movie only says gates go from UNLOCKED to SECURED in less than 6 seconds).
- Decorative controls (tabs, buttons, SYS ICONS) have no listeners, as in the movie.
- The floor plan is inline SVG traced over perspective-corrected stills, not by eye. The film's own grid was fitted to a square lattice in 1:53:58, 1:54:04 and `image02`, and all three agree. One grid cell = 80 plan units; the curved corridors are arcs around the centre mark at (77,1203).
- Gates: `image02` marks five and the two reboot stills mark eight. The three extra ones (main room, stair tower, right wing) are drawn as plain wall until the reboot. The lobby's south gate has two leaves.
- The layout of the whole screen was measured the same way on `image03` and `image02`.

**Provisional (no still shows it):**
- The plan in the `stopped` state: it repeats the five gates of `unlocked`.
- The open car doors and the red EXP tags in `stopped` (source C). `image03` shows the vehicle at 0 mph with EXP 4 and 5 still green.
- Colors, typography and transition durations.

**Running tests:**
```bash
node s1/test.js
```

## Visual references

- **Live view:** [fiction-os.genar.me/s1](https://fiction-os.genar.me/s1/)
- **Reference screenshots:** `refs/s1/` (10 screenshots from dossiers)
- **Comparisons:** `refs/s1/compare/` (montages per state, plus an overlay of the plan on the corrected stills)

## Sources

- Dossier: `memory/research/so-jurassic-park-1993.md` (sections «S1: composition», «S1: literal texts», «S1 to build»)
- Screenshots: Fabien Sanglard, scifiinterfaces.com, archive.irixnet.org
- Labels: A = seen in screenshot with timestamp; A- = without timestamp; C = third parties; I = inference
