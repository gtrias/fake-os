# WOPR — WarGames (1983)

## Intent

Reproduce the WOPR (War Operation Plan Response) system that appears in WarGames (1983), the military computer that simulates nuclear wars and plays tic-tac-toe. The reference dossier is at `memory/research/wargames-1983.md`. Reference screenshots are at `refs/wopr/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce the three documented screens: S1 (David's home terminal, cyan text), S2 (NORAD green terminal), S3 (wall of large screens with vector maps and tic-tac-toe).
- Implement the literal sequence from the dossier: logon with «INDENTIFICATION NOT RECOGNIZED BY SYSTEM», help, list of 15 games, conversation with Joshua, side selection, «AWAITING FIRST STRIKE COMMAND».
- Mark as provisional everything that doesn't appear in any screenshot or source.

**Non-goals:**
- Don't build S4 (WOPR/LED) or S5 (out of scope of the dossier).
- Don't implement Joshua's voice (not verified).
- Don't reproduce the teletype sound.

**Anti-goals:**
- Don't invent commands or responses that don't appear in any screenshot or source.
- Don't copy movie texts without verified sources (only literals from the dossier).

## How it's built

**Structure:**
```
wopr/
├── index.html    # HTML structure with three separable views
├── style.css     # Styles with CSS variables for colors (cyan S1, green S2)
├── app.js        # Teletype logic, sequences, tic-tac-toe
└── test.js       # DOM stub tests
```

**Engine decisions:**
- Text appears letter by letter with a block cursor (as in the movie).
- The three screens are separable views with tab navigation (F1-F3).
- Tic-tac-toe in S3 is played with a simple AI that always chooses NONE (as in the movie).
- Vector maps are generated with SVG to simulate USA (blue) and USSR (red).

**Running tests:**
```bash
node wopr/test.js
```

## Visual references

- **Live view:** `http://localhost:8123/wopr/` (dev service) or `https://fake-os.dev.genar.me/wopr/`
- **Reference screenshots:** `refs/wopr/` (8 frames extracted from dossier clips)
- **Comparisons:** `wopr/compare/` (montages per screen)

## Sources

- Dossier: `memory/research/wargames-1983.md`
- Clips: MGM, Movieclips (10 clips from the movie at 1080p)
- Labels: A- = seen in frame without timestamp; C = third parties; I = inference
