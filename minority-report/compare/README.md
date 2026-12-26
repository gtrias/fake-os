# VIDRE — comparacions contra els fotogrames de referència

Referències: fotogrames extrets amb ffmpeg dels clips del dossier
(`minority-report-2002.md`, taula «Clips vistos»), descarregats amb
yt-dlp: `33Raqx9sFbo` (MR, 108 s, 720p) i `vrYKQiyeNv0` (PI, 601 s,
480×272). Els fotogrames viuen a `refs/minority-report/` (prefix =
clip; el temps és dins del clip). Tots queden com a referències
visuals del dossier.

Captures fetes amb `capture.js` (Chrome headless via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) amb
`prefers-reduced-motion: reduce` per congelar la deriva
provisional; els estats es salten amb els hooks `window.VIDRE.*`
(chrome de fake-os, no del sistema).

Montatges `compare_*.png`: referència a l'esquerra, construcció a la
dreta.

- `compare_v1_glass` — `mr_00_12_t12` (MR 0:12, la pantalla corbada
  amb la franja de xifres a la vora de dalt) vs `v1`.
- `compare_v1_frags` — `mr_00_24_t24` (MR 0:24, fragments que suren a
  profunditats diferents) vs `v1`.
- `compare_v2_gestures` — `mr_00_34_t34` (MR 0:34, els guants amb les
  puntes que fan llum) vs `v2-drag` (fragment agafat, mogut i
  ampliat amb els gestos simulats).
- `compare_v3_lists` — `pi_01_30_t90` (PI 1:30, columna de text petit
  blanc) vs `v3`.
- `compare_v3_files` — `pi_01_50_t110` (PI 1:50, quadrícula de fitxes
  amb foto) vs `v3`.
- `compare_v3_ruler` — `pi_04_20_t260` (PI 4:20, regle de coordenades
  a sota) vs `v3`.

## Diferències que queden (provisional, no inventat)

- La pantalla del film és vidre afegit en postproducció (B, MIT
  News): la corba aquí és una simulació CSS (perspectiva i foscor
  laterals), no mesurada (I).
- Paleta: els extrems de fons, imatges i llums són mostres del
  dossier (A-); els valors exactes són de treball (I) a
  `minority-report/style.css`.
- Tipografia: el dossier té Buit; la monoestreta és un substitut
  provisional (I).
- Fragments: els del film són vídeo en gris i blanc; aquí són dibuix
  gris en CSS (la checklist demana dibuix de nou), amb vores
  difuminades i profunditat (A- per al principi; I per a la forma).
- Llindars dels gestos (clic < 400 ms, escombrada > 0.0012 frac/ms)
  no documentats: provisionals (I).
- Dades i textos (noms, adreces, xifres, rellotge): propis del
  tribut; cap diàleg ni text de pantalla de la pel·lícula es
  transcriu.
- No construït: els precogs a la piscina, la bola de fusta amb el
  nom, el so; el cursor no hi és per disseny (A-).