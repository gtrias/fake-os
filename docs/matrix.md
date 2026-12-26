# The Matrix — The Matrix (1999) and The Matrix Reloaded (2003)

## Intent

Reproduce the interfaces that appear in The Matrix (1999) and The Matrix Reloaded (2003): the code rain, green terminal, ship consoles, and Trinity's nmap. The reference dossier is at `memory/research/matrix-1999.md`. Reference screenshots are at `refs/matrix/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce the four documented views: S1 (code rain with hand-drawn glyphs and title opening), S2 (green terminal that types itself without responding to keys), S3 (ship console with 15 tube monitors), S4 (nmap/ssh shell with pop-up windows and network diagram).
- Implement Reloaded's nmap with real Unix commands and network diagram.
- Mark as provisional everything that doesn't appear in any screenshot or source.

**Non-goals:**
- Don't copy the movie's famous phrases («Wake up, Neo...», «Follow the white rabbit»).
- Don't build the opening zoom (not built).
- Don't reproduce the system sound.

**Anti-goals:**
- Don't invent texts or glyphs that don't appear in any screenshot or source.
- Don't copy movie texts without verified sources.

## How it's built

**Structure:**
```
matrix/
├── index.html    # HTML structure with four separable views
├── style.css     # Styles with CSS variables for colors (phosphor green, black)
├── app.js        # Rain logic, terminal, consoles, nmap
├── test.js       # DOM stub tests
└── capture.js    # CDP capture script
```

**Engine decisions:**
- Code rain (S1) is generated with hand-drawn glyphs (rotated katakana, numbers) that fall with bright head and green tail.
- Green terminal (S2) types itself without responding to keys (as in the movie).
- Ship console (S3) has 15 tube monitors with rain and blue/magenta graphics.
- Reloaded's nmap (S4) uses real Unix commands and shows pop-up windows and network diagram.

**Running tests:**
```bash
node matrix/test.js
```

## Visual references

- **Live view:** `http://localhost:8123/matrix/` (dev service) or `https://fake-os.dev.genar.me/matrix/`
- **Reference screenshots:** `refs/matrix/` (14 frames extracted from 5 dossier clips)
- **Comparisons:** `matrix/compare/` (montages per screen)

## Sources

- Dossier: `memory/research/matrix-1999.md`
- Clips: 5 clips (The Matrix 1999 and The Matrix Reloaded 2003)
- Credits: code rain designed by Simon Whiteley
- Labels: A- = seen in frame without timestamp; C = third parties; I = inference
