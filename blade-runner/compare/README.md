# ESPER — comparacions contra els fotogrames de referència

Referències: fotogrames extrets amb ffmpeg dels clips del dossier
(`blade-runner-1982.md`, taula «Clips vistos»), descarregats amb yt-dlp:
`vLIllB1JVm4` (BR — Bunt, escena sencera, 209 s, 720p) i `8-Rw-XAsBhM`
(PA — ThexBorg, 260 s, 720p). El clip PA no afegeix informació estructural
nova (prop i cian ja a BR); es fa servir per confirmar-los.

Captures fetes amb `capture.js` (Chrome headless via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) amb
`prefers-reduced-motion: reduce` per congelar les animacions
provisionals; els estats es salten amb els hooks `window.ESPER.*`
(chrome de fake-os, no de la pel·lícula).

Montatges `compare_*.png`: referència a l'esquerra, construcció a la
dreta.

- `compare_overview` — `br_00_34_overview` (BR 0:34, vista general) vs
  l'estat `idle` amb retícula, creu i lectures.
- `compare_cyan` — `br_01_02_cyan_move` (BR 1:02, monocrom cian en
  moviment) vs `moving` (creu desplaçada, comptadors a mig comptar,
  làmpesa encesa).
- `compare_readouts` — `br_01_53_readouts` (BR 1:53, lectures ZM/NS/EW)
  vs les mateixes lectures en `idle`.
- `compare_rects` — `br_02_16_rects` (BR 2:16, rectangles concèntrics)
  vs `zoom`.
- `compare_print` — `br_03_10_print` (BR 3:10, foto instantània) vs
  `print` (còpia en paper amb la cara ampliada).

## Diferències que queden (provisional, no inventat)

- Colors: el càlid ~#b0b080, el cian, el blau de la retícula i les
  lectures #a0a0a0–#a0b0c0 són aproximacions del dossier (A-); els
  valors exactes són de treball (I) a `style.css`.
- Tipografia: el dossier té Buit sobre la font de les lectures; «fina,
  monoespaiada i de contorn» és la descripció del fotograma i el
  substitut web es tria per (I).
- Foto: imatge generada per a fake-os, no la de la pel·lícula; els punts
  de la ruta i els valors ZM/NS/EW són propis del tribut.
- Durada de les fases, ritme dels comptadors, gra i escaneig i el so
  mecànic: Buit al dossier, provisionals.
- No construït: el gir de perspectiva dins de la foto (darrere la
  cortina de perles) i la veu.