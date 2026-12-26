# VIDRE — Minority Report (2002)

## Intent

Reproduce the Precrime interface from Minority Report (2002) as a tribute with gesture interaction pattern, transparent curved glass screen simulation, and gray/white cold palette on black with cyan accents. The reference dossier is at `memory/research/minority-report-2002.md`. Reference screenshots are at `refs/minority-report/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce the three documented screen types: vision screen (video fragments in gray and white floating at different depths), gesture interaction (simulated with mouse or touch), data panel (search lists, people cards, street plans).
- Implement broad conductor-like gestures: stop with open hand, push away with sweep, zoom pinch, wrist turn, grab and drag.
- Mark as provisional everything that doesn't appear in any screenshot or source.

**Non-goals:**
- Don't copy the movie's dialogue (the dossier only describes the pattern).
- Don't build the precogs in the pool (not built).
- Don't build the wooden ball (not built).
- Don't reproduce the system sound.

**Anti-goals:**
- Don't invent texts or shapes that don't follow the dossier's principles.
- Don't copy movie texts without verified sources.
- Don't use the name «Precrime» (the tribute is called VIDRE).

## How it's built

**Structure:**
```
minority-report/
├── index.html    # HTML structure with three separable views
├── style.css     # Styles with CSS variables for colors (gray, white, cyan, black)
├── app.js        # Gesture logic, navigation, floating fragments
├── test.js       # DOM stub tests
└── capture.js    # CDP capture script
```

**Engine decisions:**
- The vision screen (S1) is generated with video fragments in gray and white floating at different depths (CSS simulation).
- Gesture interaction (S2) is simulated with mouse or touch (click = stop, drag = push away, wheel = zoom).
- The data panel (S3) has search lists, people cards, and street plans drawn from scratch.
- No cursor; everything is by gestures.

**Running tests:**
```bash
node minority-report/test.js
```

## Visual references

- **Live view:** `http://localhost:8123/minority-report/` (dev service) or `https://fake-os.dev.genar.me/minority-report/`
- **Reference screenshots:** `refs/minority-report/` (23 frames extracted from two dossier clips)
- **Comparisons:** `minority-report/compare/` (montages per screen)

## Sources

- Dossier: `memory/research/minority-report-2002.md`
- Clips: 2 clips from the movie (PI)
- Credits: John Underkoffler (science advisor, interface designer), Alex McDowell (production designer)
- Labels: A- = seen in frame without timestamp; C = third parties; I = inference
