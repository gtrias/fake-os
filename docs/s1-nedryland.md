# NEDRYLAND — Jurassic Park (1993)

## Intent

Reproduce the Macintosh NEDRYLAND interface that appears in Jurassic Park (1993), the system Nedry uses to control the park fences. The reference dossier is at `memory/research/so-jurassic-park-1993.md` (sections «S1: composició» and «S1: textos literals»). Reference screenshots are at `refs/s1/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce the complete chassis: Mac menu bar, two columns, yellow title band with LEVEL, SCREEN bar, VEHICLE/TOUR/POWER/TIME tabs, 2-row button panel, GLITCHES list with CLEAR/CHECK/FAILED pills, and SYS ICONS bar.
- Implement the floor plan with eight gates as the main view, with UNLOCKED/SECURED/REBOOTING/SYSTEM SECURED/STOPPED states.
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
- The floor plan is generated with SVG to simulate the eight gates and their positions.

**Running tests:**
```bash
node s1/test.js
```

## Visual references

- **Live view:** `http://localhost:8123/s1/` (dev service) or `https://fake-os.dev.genar.me/s1/`
- **Reference screenshots:** `refs/s1/` (10 screenshots from dossiers)
- **Comparisons:** `s1/compare/` (montages per state)

## Sources

- Dossier: `memory/research/so-jurassic-park-1993.md` (sections «S1: composició», «S1: textos literals», «S1 per construir»)
- Screenshots: Fabien Sanglard, scifiinterfaces.com, archive.irixnet.org
- Labels: A = seen in screenshot with timestamp; A- = without timestamp; C = third parties; I = inference
