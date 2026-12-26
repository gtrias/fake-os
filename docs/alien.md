# MU/TH/UR 6000 — Alien (1979)

## Intent

Reproduir el sistema MU/TH/UR 6000 que apareix a Alien (1979), l'ordinador de la nau Nostromo. El dossier de referència és a `memory/research/alien-1979.md`. Les captures de referència són a `refs/alien/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduir les quatre famílies de pantalles: S1 (sala de Mother, verd sobre negre), S2 (arrencada, magenta/verd/blau), S3 (pont, vectors blaus i cian), S4 (autodestrucció, octàgon amb comptador).
- Implementar la seqüència completa de S1: soroll, taula d'adreces, rètol, indicador, pregunta, resposta.
- Marcar com a provisional tot el que no surt a cap captura o font.

**Non-goals:**
- No copiar els diàlegs complets de Mother (el dossier només descriu la forma, no el text).
- No implementar la veu de MU/TH/UR.
- No reproduir el so del sistema.

**Anti-goals:**
- No inventar textos o diàlegs que no surten a cap captura o font.
- No copiar textos de la pel·lícula sense font verificada.

## Com està fet

**Estructura:**
```
alien/
├── index.html    # Estructura HTML amb les quatre vistes separables
├── style.css     # Estils amb variables CSS per colors (verd fòsfor, magenta, blau)
├── app.js        # Lògica del teletip, seqüències, octàgon
└── test.js       # Proves DOM stub
```

**Decisions de motor:**
- El text surt lletra a lletra amb un cursor de bloc brillant amb halo (com a la pel·lícula).
- Les quatre pantalles són vistes separables amb navegació per pestanyes.
- L'octàgon de S4 es genera amb SVG i canvia de blau a vermell segons el comptador.
- Els vectors del pont (S3) es generen amb SVG per simular el plotter de film FR80.

**Execució dels tests:**
```bash
node alien/test.js
```

## Referències visuals

- **Vista live:** `http://localhost:8123/alien/` (dev service) o `https://fake-os.dev.genar.me/alien/`
- **Captures de referència:** `refs/alien/` (24 fotogrames extrets dels clips del dossier)
- **Comparacions:** `alien/compare/` (montatges per pantalla)

## Fonts

- Dossier: `memory/research/alien-1979.md`
- Clips: 4 clips de la pel·lícula (yt-dlp)
- Etiquetes: A- = vist en fotograma sense minut; C = tercers; I = inferència
