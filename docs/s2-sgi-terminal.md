# SGI Terminal — Jurassic Park (1993)

## Intent

Reproduir el terminal SGI IRIX que apareix a la taula de Nedry a Jurassic Park (1993). El dossier de referència és a `memory/research/so-jurassic-park-1993.md` (secció «S2: terminal»). Les captures de referència són a `refs/s2/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduir l'aspecte visual del terminal SGI IRIX 4 (4Dwm) amb el fons gris puntejat, les icones a dalt a l'esquerra, gr_osview vertical, i el terminal central blau.
- Implementar les ordres documentades a la pel·lícula: `help`, `dir`, `cd`, `time`, `power`, `dinosaurs`, `history`, Tab autocomplete, Ctrl+L/C.
- Marcar com a provisional tot el que no surt a cap captura amb minut o sense.

**Non-goals:**
- No reproduir la seqüència «magic word» completa (només les tres ordres inicials i el «access: PERMISSION DENIED»).
- No implementar la finestra d'escacs 3D que apareix al pla ample (0:43:24).
- No reproduir el so del terminal.

**Anti-goals:**
- No inventar ordres o responses que no surten a cap captura o font.
- No copiar textos de la pel·lícula sense font verificada.

## Com està fet

**Estructura:**
```
s2/
├── index.html    # Estructura HTML amb finestres i terminal
├── style.css     # Estils amb variables CSS per colors i dimensions
├── app.js        # Lògica del terminal, ordres, autocomplete
└── test.js       # Proves DOM stub
```

**Decisions de motor:**
- El terminal és un `div` amb `contenteditable` que gestiona les ordres amb JavaScript.
- Les ordres es processen amb una funció `processCommand()` que retorna responses.
- L'autocomplete amb Tab usa una llista de candidates predefinida.
- L'historial es manté en un array i es pot navegar amb les fletxes.
- gr_osview es genera amb divs i CSS per simular les barres de CPU.

**Execució dels tests:**
```bash
node s2/test.js
```

## Referències visuals

- **Vista live:** `http://localhost:8123/s2/` (dev service) o `https://fake-os.dev.genar.me/s2/`
- **Captures de referència:** `refs/s2/` (5 captures dels dossiers)
- **Comparacions:** `s2/compare/` (montatges abans/després)

## Fonts

- Dossier: `memory/research/so-jurassic-park-1993.md` (secció «S2: terminal»)
- Captures: Fabien Sanglard, scifiinterfaces.com, archive.irixnet.org
- Etiquetes: A = vist en captura amb minut; A- = sense minut; C = tercers; I = inferència
