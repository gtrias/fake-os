# Gibson — Hackers (1995)

## Intent

Reproduce the Gibson interface that appears in Hackers (1995), the 3D visualization of file and network structure. The reference dossier is at `memory/research/hackers-1995.md`. Reference screenshots are at `refs/hackers/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce the three visual layers: S1 (text city with blue glass towers and purple circuit board floor), S2 (data walls green/yellow that turn purple/red during attack), S3 (90s multimedia virus with drawings, large icons, and red wire).
- Implement 2.5D flight between towers and file navigation.
- Mark as provisional everything that doesn't appear in any screenshot or source.

**Non-goals:**
- Don't copy the movie's screen texts (the dossier only describes the visual language).
- Don't implement real motion control (only 2.5D simulation).
- Don't reproduce the system sound.

**Anti-goals:**
- Don't invent texts or icons that don't appear in any screenshot or source.
- Don't copy movie texts without verified sources (only «system command shell», «LAUNCHING», and «Da Vinci», authorized).

## How it's built

**Structure:**
```
hackers/
├── index.html    # HTML structure with three separable views
├── style.css     # Styles with CSS variables for colors (blue, purple, cyan, magenta, yellow)
├── app.js        # 2.5D flight logic, navigation, attack, virus
├── test.js       # DOM stub tests
└── capture.js    # CDP capture script
```

**Engine decisions:**
- The text city (S1) is generated with translucent blue glass towers and purple circuit board floor.
- 2.5D flight is simulated with CSS transforms and JavaScript.
- Data walls (S2) change color according to state (green/yellow normal, purple/red attack).
- The multimedia virus (S3) is generated with large icons and red wire.

**Running tests:**
```bash
node hackers/test.js
```

## Visual references

- **Live view:** `http://localhost:8123/hackers/` (dev service) or `https://fake-os.dev.genar.me/hackers/`
- **Reference screenshots:** `refs/hackers/` (24 frames extracted from dossier clips)
- **Comparisons:** `hackers/compare/` (montages per screen)

## Sources

- Dossier: `memory/research/hackers-1995.md`
- Clips: 2 clips from the movie (final battle)
- Credits: screen graphics by Neville Brody, titles by Richard Morrison
- Labels: A- = seen in frame without timestamp; C = third parties; I = inference
