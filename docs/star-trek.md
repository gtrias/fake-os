# LYRA — Star Trek: The Next Generation (1987–94)

## Intent

Reproduce the LCARS interface from Star Trek: The Next Generation as a tribute with its own name, shapes, palette, and text. The reference dossier is at `memory/research/star-trek-tng-lcars.md`. Reference screenshots are at `refs/star-trek/`.

**Important note:** LCARS is an actively protected design by CBS. This tribute is a homage that takes the principles (black background, flat blocks, narrow type, minimal animation) but not the exact elbow silhouette or palette, nor the name «LCARS».

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce the four documented screen types: flat touch console, mural data panel, ship schematic, situation table.
- Create a palette of 5 pastels of its own (beige, pale orange, lavender blue, dark purple, green).
- Implement touch interaction with provisional short beeps.
- Mark as provisional everything that doesn't appear in any screenshot or source.

**Non-goals:**
- Don't copy the exact LCARS elbow silhouette.
- Don't copy TNG's exact palette.
- Don't use the name «LCARS» (the tribute is called LYRA).
- Don't reproduce the beep sounds (not analyzed).

**Anti-goals:**
- Don't invent texts or shapes that don't follow the dossier's principles.
- Don't copy series texts without verified sources.

## How it's built

**Structure:**
```
star-trek/
├── index.html    # HTML structure with four separable views
├── style.css     # Styles with CSS variables for colors (own palette)
├── app.js        # Touch interaction logic, navigation
├── test.js       # DOM stub tests
└── capture.js    # CDP capture script
```

**Engine decisions:**
- The flat touch console (S1) is generated with rounded rectangular buttons in the own palette.
- The mural data panel (S2) has columns of rounded bars and «elbow» shapes drawn from scratch.
- The ship schematic (S3) is generated with light blue lines on black (own drawing, not TNG's).
- The situation table (S4) has illuminated graphics and a small vertical terminal.

**Running tests:**
```bash
node star-trek/test.js
```

## Visual references

- **Live view:** `http://localhost:8123/star-trek/` (dev service) or `https://fake-os.dev.genar.me/star-trek/`
- **Reference screenshots:** `refs/star-trek/` (frames extracted from DA dossier clip)
- **Comparisons:** `star-trek/compare/` (montages per screen)

## Sources

- Dossier: `memory/research/star-trek-tng-lcars.md`
- Clips: DA (Innovative Lifeform, «Star Trek: TNG - Data Utilizes His Andriodic Abilities to Seize Control of the Enterprise»)
- Credits: Michael Okuda, TNG scenic artist since 1987
- Labels: A- = seen in frame without timestamp; B = Michael Okuda; C = third parties; I = inference
