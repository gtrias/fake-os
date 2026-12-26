# ENCOM OS — Tron: Legacy (2010)

## Intent

Reproduce the ENCOM interfaces that appear in Tron: Legacy (2010), the ENCOM corporation's operating system. The reference dossier is at `memory/research/tron-legacy-2010.md`. Reference screenshots are at `refs/tron/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce the four documented interfaces: S1 (boardroom wall), S2 (light table with emacs eshell terminal), S3 (OS12 tablet and mobile), S4 (Flynn's hidden office terminal, «SolarOS 4.0.1»).
- Implement the S4 Unix session with real commands (`ps`, `grep`, `kill`, `top`, `iostat`).
- Mark as provisional everything that doesn't appear in any screenshot or source.

**Non-goals:**
- Don't build the console to access Rinzler's systems (doesn't exist in the movie; Rinzler is a program inside the Grid).
- Don't implement the boardroom projection in real-time (only the interface).
- Don't reproduce the system sound.

**Anti-goals:**
- Don't invent texts or commands that don't appear in any screenshot or source.
- Don't copy movie texts without verified sources.

## How it's built

**Structure:**
```
tron/
├── index.html    # HTML structure with four separable views
├── style.css     # Styles with CSS variables for colors (dark blue, yellow, cyan)
├── app.js        # eshell terminal logic, Unix session, countdowns
├── test.js       # DOM stub tests
└── capture.js    # CDP capture script
```

**Engine decisions:**
- The boardroom wall (S1) is generated with indicators, globe, stock market, and countdown mm:ss:cc.
- The light table (S2) has a drawn keyboard and fingerprint reader, with interactive eshell terminal.
- The S4 Unix session uses real commands and shows top/iostat panels.
- Colors follow the dossier: background #000000–#000810, lines blue-gray #7090b0–#a0c0d0, yellow accents.

**Running tests:**
```bash
node tron/test.js
```

## Visual references

- **Live view:** `http://localhost:8123/tron/` (dev service) or `https://fake-os.dev.genar.me/tron/`
- **Reference screenshots:** `refs/tron/` (11 frames from the HK dossier clip)
- **Comparisons:** `tron/compare/` (montages per screen)

## Sources

- Dossier: `memory/research/tron-legacy-2010.md`
- Clips: HK (11 frames)
- Credits: GMUNK, Sargeant, Lewandowski, and Nimoy at Digital Domain
- Labels: A- = seen in frame without timestamp; C = third parties; I = inference
