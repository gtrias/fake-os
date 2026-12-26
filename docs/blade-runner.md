# Esper — Blade Runner (1982)

## Intent

Reproduir la màquina Esper que apareix a Blade Runner (1982), el dispositiu d'ampliació fotogràfica amb reconeixement de veu que usa Deckard. El dossier de referència és a `memory/research/blade-runner-1982.md`. Les captures de referència són a `refs/blade-runner/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduir l'escena única de Deckard: monitor de tub petit, foto de vídeo amb gra i escaneig, retícula blava 1/12, creu blanca, lectures ZM/NS/EW de contorn que compten, rectangles concèntrics en ampliar, cian en moviment i color en repòs, còpia instantània en paper.
- Implementar ordres pròpies del tribut (MOU, AMPLIA, ATURA'T, ENRERE, IMPRIMEIX) amb botons i teclat.
- Marcar com a provisional tot el que no surt a cap captura o font.

**Non-goals:**
- No copiar el diàleg ni les ordres literals d'en Deckard (el dossier només descriu el patró).
- No implementar el gir de perspectiva dins la foto (no construït).
- No reproduir la veu de la màquina.

**Anti-goals:**
- No inventar textos o ordres que no surten a cap captura o font.
- No copiar textos de la pel·lícula sense font verificada.

## Com està fet

**Estructura:**
```
blade-runner/
├── index.html    # Estructura HTML amb el monitor de tub encastat en caixa negra
├── style.css     # Estils amb variables CSS per colors (cian, blanc, negre)
├── app.js        # Lògica de les lectures, zoom, moviment, còpia
├── test.js       # Proves DOM stub
└── capture.js    # Script de captures CDP
```

**Decisions de motor:**
- La foto es genera amb gra i escaneig per simular el vídeo de la pel·lícula.
- Les lectures ZM/NS/EW compten en temps real i canvien de color segons l'estat (moviment/repòs).
- Els rectangles concèntrics apareixen en ampliar.
- La còpia instantània es genera amb un efecte de paper.

**Execució dels tests:**
```bash
node blade-runner/test.js
```

## Referències visuals

- **Vista live:** `http://localhost:8123/blade-runner/` (dev service) o `https://fake-os.dev.genar.me/blade-runner/`
- **Captures de referència:** `refs/blade-runner/` (fotogrames extrets dels clips BR/PA del dossier)
- **Comparacions:** `blade-runner/compare/` (montatges)

## Fonts

- Dossier: `memory/research/blade-runner-1982.md`
- Clips: 2 clips de la pel·lícula (BR/PA)
- Etiquetes: A- = vist en fotograma sense minut; C = tercers; I = inferència
