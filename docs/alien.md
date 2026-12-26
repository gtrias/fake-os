# MU/TH/UR 6000 — Alien (1979)

## Intent

Reproduce the MU/TH/UR 6000 system that appears in Alien (1979), the Nostromo ship's computer. The reference dossier is at `memory/research/alien-1979.md`. Reference screenshots are at `refs/alien/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce the four screen families: S1 (Mother room, green on black), S2 (boot sequence, magenta/green/blue), S3 (bridge, blue and cyan vectors), S4 (self-destruct, octagon with counter).
- Implement the complete S1 sequence: noise, address table, sign, indicator, question, response.
- Mark as provisional everything that doesn't appear in any screenshot or source.

**Non-goals:**
- Don't copy Mother's complete dialogues (the dossier only describes the form, not the text).
- Don't implement MU/TH/UR's voice.
- Don't reproduce the system sound.

**Anti-goals:**
- Don't invent texts or dialogues that don't appear in any screenshot or source.
- Don't copy movie texts without verified sources.

## How it's built

**Structure:**
```
alien/
├── index.html    # HTML structure with four separable views
├── style.css     # Styles with CSS variables for colors (phosphor green, magenta, blue)
├── app.js        # Teletype logic, sequences, octagon
└── test.js       # DOM stub tests
```

**Engine decisions:**
- Text appears letter by letter with a bright block cursor with halo (as in the movie).
- The four screens are separable views with tab navigation.
- The S4 octagon is generated with SVG and changes from blue to red according to the counter.
- Bridge vectors (S3) are generated with SVG to simulate the FR80 film plotter.

**Running tests:**
```bash
node alien/test.js
```

## Visual references

- **Live view:** `http://localhost:8123/alien/` (dev service) or `https://fake-os.dev.genar.me/alien/`
- **Reference screenshots:** `refs/alien/` (24 frames extracted from dossier clips)
- **Comparisons:** `alien/compare/` (montages per screen)

## Sources

- Dossier: `memory/research/alien-1979.md`
- Clips: 4 clips from the movie (yt-dlp)
- Labels: A- = seen in frame without timestamp; C = third parties; I = inference
