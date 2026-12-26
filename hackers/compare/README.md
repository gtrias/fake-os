# GIBSON — comparacions contra els fotogrames de referència

Referències: fotogrames extrets amb ffmpeg dels clips del dossier
(`hackers-1995.md`, taula «Clips vistos»), descarregats amb yt-dlp:
`Bmz67ErIRa4` (Movieclips, «Hack the Gibson», 155 s, 720p) i
`hTekDcdtVcg` (Jeremy Hart, «Hackers Virus Scene», 44 s, 270p).
Els fotogrames viuen a `refs/hackers/` (prefix `mc_` = clip de
Movieclips, temps dins del clip; `vs_` = clip de Jeremy Hart).

Captures fetes amb `capture.js` (Chrome headless via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) amb
`prefers-reduced-motion: reduce` per congelar les animacions
provisionals; els estats es salten amb els hooks `window.HACKERS.*`
(chrome de fake-os, no de la pel·lícula).

Montatges `compare_*.png`: referència a l'esquerra, construcció a la
dreta.

- `compare_s1_towers` — `mc_01_12_towers` (MC 1:12, torres de text)
  vs l'estat `s1`.
- `compare_s1_labels` — `mc_01_16_labels` (MC 1:16, etiquetes de
  contorn neó) vs `s1`.
- `compare_s1_flight` — `mc_01_27_corridor` (MC 1:27, passadís de
  vol) vs `s1`.
- `compare_s2_calm` — `mc_00_26_grid_calm` (MC 0:26, mur verd/groc)
  vs `s2`.
- `compare_s2_attack` — `mc_00_36_grid_attack` (MC 0:36, mur
  lila/vermell) vs `s2-attack`.
- `compare_s3_launching` — `mc_00_02_launching` (MC 0:02, rètol
  «LAUNCHING») vs `s3-launch`.
- `compare_s3_eating` — `mc_00_05_eating` (MC 0:05, personatge que
  es menja números) vs `s3-attack`.
- `compare_s3_davinci` — `mc_00_51_tanker` (MC 0:51, filferro vermell)
  vs `s3-davinci`.

## Diferències que queden (provisional, no inventat)

- Colors: el blau de les torres (#2040a0–#2040c0) i el lila del terra
  són del dossier (A-); els valors exactes dels neons, verds i
  atacs són de treball (I) a `hackers/style.css`.
- Tipografia: el dossier té Buit; la cartell gruixuda i la
  monoespaiada són inferència (I).
- El vol és una simulació 2.5D (capes de paral·laxi + terra amb
  `rotateX`), no un vol de càmera real; la pel·lícula va construir la
  ciutat amb maquetes i control de moviment (B, Morrison a Art of the
  Title).
- No construït: la previsualització de fractals 3D, el vaixell real
  intercalat, el hack de la televisió i els portàtils.
- Textos, noms i icones: propis del tribut; «system command shell»,
  «LAUNCHING» i «Da Vinci» els autoritzen el dossier/encàrrec.