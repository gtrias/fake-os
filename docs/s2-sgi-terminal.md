# SGI Terminal — Jurassic Park (1993)

## Intent

Reproduce the SGI IRIX terminal that appears on Nedry's table in Jurassic Park (1993). The reference dossier is at `memory/research/so-jurassic-park-1993.md` (section «S2: terminal»). Reference screenshots are at `refs/s2/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduce the visual appearance of the SGI IRIX 4 terminal (4Dwm) with the dotted gray background, icons at top-left, vertical gr_osview, and central blue terminal.
- Implement the commands documented in the movie: `help`, `dir`, `cd`, `time`, `power`, `dinosaurs`, `history`, Tab autocomplete, Ctrl+L/C.
- Mark as provisional everything that doesn't appear in any screenshot with or without timestamp.

**Non-goals:**
- Don't reproduce the complete «magic word» sequence (only the three initial commands and «access: PERMISSION DENIED»).
- Don't implement the 3D chess window that appears in the wide shot (0:43:24).
- Don't reproduce the terminal sound.

**Anti-goals:**
- Don't invent commands or responses that don't appear in any screenshot or source.
- Don't copy movie texts without verified sources.

## How it's built

**Structure:**
```
s2/
├── index.html    # HTML structure with windows and terminal
├── style.css     # Styles with CSS variables for colors and dimensions
├── app.js        # Terminal logic, commands, autocomplete
└── test.js       # DOM stub tests
```

**Engine decisions:**
- The terminal is a `div` with `contenteditable` that manages commands with JavaScript.
- Commands are processed with a `processCommand()` function that returns responses.
- Tab autocomplete uses a predefined list of candidates.
- History is maintained in an array and can be navigated with arrow keys.
- gr_osview is generated with divs and CSS to simulate CPU bars.

**Running tests:**
```bash
node s2/test.js
```

## Visual references

- **Live view:** `http://localhost:8123/s2/` (dev service) or `https://fake-os.dev.genar.me/s2/`
- **Reference screenshots:** `refs/s2/` (5 screenshots from dossiers)
- **Comparisons:** `s2/compare/` (before/after montages)

## Sources

- Dossier: `memory/research/so-jurassic-park-1993.md` (section «S2: terminal»)
- Screenshots: Fabien Sanglard, scifiinterfaces.com, archive.irixnet.org
- Labels: A = seen in screenshot with timestamp; A- = without timestamp; C = third parties; I = inference
