# ONA — Her (2013)

## Intent

Reproduce the OS1 interface from Her (2013) as a tribute with its own name, logo, and palette. The reference dossier is at `memory/research/her-2013.md`. Reference screenshots are at `refs/her/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce the three documented screen types: installation screen (flat red-orange rectangle centered on cream margin, white wavy line that breathes), rest screen (warm nearly empty), voice installation simulation.
- Implement voice installation with three very brief personal questions (how sociable are you, do you want a male or female voice, etc.).
- Mark as provisional everything that doesn't appear in any screenshot or source.

**Non-goals:**
- Don't copy the movie's dialogue (the dossier only describes the pattern).
- Don't implement Theodore's voice (not built).
- Don't reproduce the system sound.

**Anti-goals:**
- Don't invent texts or shapes that don't follow the dossier's principles.
- Don't copy movie texts without verified sources.
- Don't use the name «OS1» (the tribute is called ONA).

## How it's built

**Structure:**
```
her/
├── index.html    # HTML structure with three separable views
├── style.css     # Styles with CSS variables for colors (own warm palette)
├── app.js        # Installation logic, breathing line, questions
├── test.js       # DOM stub tests
└── capture.js    # CDP capture script
```

**Engine decisions:**
- The installation screen (S1) is generated with flat terracotta rectangle centered on cream margin.
- The wavy line is generated with SVG and breathes with CSS animations.
- The rest screen (S2) is warm nearly empty, with a single breathing element.
- Voice installation (S3) is simulated with text and three questions that cut responses.

**Running tests:**
```bash
node her/test.js
```

## Visual references

- **Live view:** `http://localhost:8123/her/` (dev service) or `https://fake-os.dev.genar.me/her/`
- **Reference screenshots:** `refs/her/` (frames extracted from IO dossier clips)
- **Comparisons:** `her/compare/` (montages per screen)

## Sources

- Dossier: `memory/research/her-2013.md`
- Clips: IO (installation frames)
- Credits: Jonze (director), McFetridge and K.K. Barrett (unverified)
- Labels: A- = seen in frame without timestamp; C = third parties; I = inference
