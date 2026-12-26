# MU/TH/UR 6000 — comparacions contra els fotogrames de referència

Referències: fotogrames extrets amb ffmpeg dels clips del dossier
(dossier `alien-1979.md`, taula «Clips vistos»), descarregats amb yt-dlp
des de YouTube: `4ivoXZnkdyA` (UI), `2ywWFvjE-yU` (BT), `6Xr4VBgxr58`
(RT), `-ToFt7_fi9Q` (SO1). Els mp4 no es committen; a
`../../refs/alien/` només hi queden els JPG extrets (segons de clip del
dossier) i dos marmosaics de l'arrencada (`mosaic_ui_0_24`,
`mosaic_bt_0_32`).

Captures fetes amb `capture.js` (Chrome headless via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) amb
`prefers-reduced-motion: reduce` per congelar les animacions
provisionals; els estats es salten amb els hooks `window.MOTHER.*`
(de fake-os, no de la pel·lícula).

Montatges `compare_*.png`: referència a l'esquerra, construcció a la
dreta.

- `compare_s1_matrix` — `s1_address_matrix` (BT 1:04, soroll + línies
  horitzontals) vs la taula «OVERMONITORING ADDRESS MATRIX» amb la
  línia blanca que la recorre.
- `compare_s1_inquiry` — `s1_ready_inquiry` (UI 0:40, indicador +
  pregunta amb cursor) vs la consulta de prova amb resposta de dues
  línies.
- `compare_s2_boot` — `s2_magenta_logo` (UI 0:02, rètol de blocs) vs
  els panells encenent-se de S2.
- `compare_s3_orbit` — `s3_orbit_insertion` (UI 1:10) vs el gràfic
  orbital de S3 amb rellotge i columnes.
- `compare_s4_counting` — `s4_selfdestruct_count` (UI 4:20, octàgon
  taronja + comptador) vs S4 comptant.

## Diferències que queden (provisional, no inventat)

- Colors: els verds de S1 surten de les mostres del dossier (A-:
  #78d890–#80e098 línies noves, #28a858 resposta, negre pur); la resta
  de tons (magenta, blau/cian, taronja, groc-verd, vermell del S4) són
  valors de treball (I) a `style.css`, sense mostra al dossier.
- Tipografia: «Eurostile Extended» és una inferència (Buit al dossier);
  Michroma + Share Tech Mono són el substitut web triat aquí (I).
- Codis de la taula d'adreces i noms de subsistemes: el dossier només
  llegeix «atmosfera, navegació, interfície, coberta…» (A-); els codis
  (AT-114, NV-207…) i la meitat restant de noms són valors de treball
  provisionals (Buit).
- Ritmes: soroll d'arrencada, escaneig de la matriu, barra de llum,
  durada del rètol i ritme del comptador del S4 són provisionals
  (Buit al dossier, excepte ~10-15 l/s per a la resposta, que és I).
- El text del rètol magenta de S2 no és llegible (A-/C): es representa
  amb blocs de contorn decoratius, sense text.
- Casos que no es construeixen: la sala blanca amb 40 TV i llumetes
  (escenografia, no interfície), el so de teclat i brunzit, els reflex
  dels cascos són decoratius i estàtics.