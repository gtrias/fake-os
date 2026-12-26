# Esper — Blade Runner (1982)

## Intent

Reproduce the Esper machine that appears in Blade Runner (1982), the photo enlargement device with voice recognition that Deckard uses. The reference dossier is at `memory/research/blade-runner-1982.md`. Reference screenshots are at `refs/blade-runner/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce Deckard's single scene: small tube monitor, video photo with grain and scanning, blue 1/12 grid, white cross, ZM/NS/EW contour readouts that count, concentric rectangles when zooming, cyan in motion and color at rest, instant paper copy.
- Implement tribute-specific commands (MOU, AMPLIA, ATURA'T, ENRERE, IMPRIMEIX) with buttons and keyboard.
- Mark as provisional everything that doesn't appear in any screenshot or source.

**Non-goals:**
- Don't copy Deckard's dialogue or literal commands (the dossier only describes the pattern).
- Don't implement the perspective turn inside the photo (not built).
- Don't reproduce the machine's voice.

**Anti-goals:**
- Don't invent texts or commands that don't appear in any screenshot or source.
- Don't copy movie texts without verified sources.

## How it's built

**Structure:**
```
blade-runner/
├── index.html    # HTML structure with tube monitor embedded in black box
├── style.css     # Styles with CSS variables for colors (cyan, white, black)
├── app.js        # Readouts logic, zoom, motion, copy
├── test.js       # DOM stub tests
└── capture.js    # CDP capture script
```

**Engine decisions:**
- The photo is generated with grain and scanning to simulate the movie's video.
- ZM/NS/EW readouts count in real-time and change color according to state (motion/rest).
- Concentric rectangles appear when zooming.
- The instant copy is generated with a paper effect.

**Running tests:**
```bash
node blade-runner/test.js
```

## Visual references

- **Live view:** `http://localhost:8123/blade-runner/` (dev service) or `https://fake-os.dev.genar.me/blade-runner/`
- **Reference screenshots:** `refs/blade-runner/` (frames extracted from BR/PA dossier clips)
- **Comparisons:** `blade-runner/compare/` (montages)

## Sources

- Dossier: `memory/research/blade-runner-1982.md`
- Clips: 2 clips from the movie (BR/PA)
- Labels: A- = seen in frame without timestamp; C = third parties; I = inference
