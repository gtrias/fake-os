# WOPR — WarGames (1983)

## Intent

Reproduir el sistema WOPR (War Operation Plan Response) que apareix a WarGames (1983), l'ordinador militar que simula guerres nuclears i juga a tres en ratlla. El dossier de referència és a `memory/research/wargames-1983.md`. Les captures de referència són a `refs/wopr/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduir les tres pantalles documentades: S1 (terminal de casa del David, text cian), S2 (terminal verd de NORAD), S3 (paret de pantalles grans amb mapes vectorials i tres en ratlla).
- Implementar la seqüència literal del dossier: logon amb «INDENTIFICATION NOT RECOGNIZED BY SYSTEM», help, llista de 15 jocs, conversa amb Joshua, tria de bàndol, «AWAITING FIRST STRIKE COMMAND».
- Marcar com a provisional tot el que no surt a cap captura o font.

**Non-goals:**
- No construir S4 (WOPR/LED) ni S5 (fora d'abast del dossier).
- No implementar la veu de Joshua (no verificada).
- No reproduir el so del teletip.

**Anti-goals:**
- No inventar ordres o responses que no surten a cap captura o font.
- No copiar textos de la pel·lícula sense font verificada (només els literals del dossier).

## Com està fet

**Estructura:**
```
wopr/
├── index.html    # Estructura HTML amb les tres vistes separables
├── style.css     # Estils amb variables CSS per colors (cian S1, verd S2)
├── app.js        # Lògica del teletip, seqüències, tres en ratlla
└── test.js       # Proves DOM stub
```

**Decisions de motor:**
- El text surt lletra a lletra amb un cursor de bloc (com a la pel·lícula).
- Les tres pantalles són vistes separables amb navegació per pestanyes (F1-F3).
- El tres en ratlla de S3 es juga amb una IA simple que sempre tria NONE (com a la pel·lícula).
- Els mapes vectorials es generen amb SVG per simular EUA (blau) i URSS (vermell).

**Execució dels tests:**
```bash
node wopr/test.js
```

## Referències visuals

- **Vista live:** `http://localhost:8123/wopr/` (dev service) o `https://fake-os.dev.genar.me/wopr/`
- **Captures de referència:** `refs/wopr/` (8 fotogrames extrets dels clips del dossier)
- **Comparacions:** `wopr/compare/` (montatges per pantalla)

## Fonts

- Dossier: `memory/research/wargames-1983.md`
- Clips: MGM, Movieclips (10 clips de la pel·lícula a 1080p)
- Etiquetes: A- = vist en fotograma sense minut; C = tercers; I = inferència
