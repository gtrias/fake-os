# ONA — comparacions contra els fotogrames de referència

Referències: fotogrames extrets amb ffmpeg del clip del dossier
(`her-2013.md`, taula «Clips vistos»), descarregat amb yt-dlp:
`f9Hg1x-Ctlw` (IN, 282 s) i `MewaWzkA9SU` (IO, 81 s), tots dos 720p.
Els fotogrames viuen a `refs/her/` (prefix = clip; el temps és dins
del clip). `in_00_01_t1` (caixa «OS¹»), `in_00_06_t6` (plànol ample
del monitor), `in_01_20_t80` i els fotogrames d'IO (`io_*`, la mateixa
escena amb subtítols) queden com a referències visuals del dossier.

Captures fetes amb `capture.js` (Chrome headless via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) amb
`prefers-reduced-motion: reduce` per congelar les animacions
provisionals; els estats es salten amb els hooks `window.HER.*`
(chrome de fake-os, no del sistema).

Montatges `compare_*.png`: referència a l'esquerra, construcció a la
dreta.

- `compare_v1_install` — `in_01_16_t76` (IN 1:16, monitor amb el
  rectangle i el traç) vs `v1`.
- `compare_v3_voice` — `in_00_30_t30` (IN 0:30, preguntes per veu
  amb la pantalla que no canvia) vs `v3-q`.
- `compare_v3_circle` — `in_01_26_t86` (IN 1:26, el traç es tanca en
  cercle) vs `v3-circle`.
- `compare_v3_done` — `in_01_28_t88` (IN 1:28, pantalla crema amb
  només la diagonal d'icones) vs `v3-done`.
- `compare_v2_rest` — `in_01_28_t88` (IN 1:28) vs `v2`: la pantalla
  de repòs és una extrapolació del tribut; el dossier té Buit per al
  que es mostra després de la instal·lació.

## Diferències que queden (provisional, no inventat)

- Paleta i tipografia: pròpies del tribut (I); els valors mesurats
  als fotogrames i la font de la pel·lícula (dossier: Buit) no es
  copien.
- Traç: dibuix redibuixat (la checklist del dossier demana dibuix
  propi, no el traç d'OS1); la cinta enrevessada i l'anell del film
  no es reprodueixen.
- Icones: quadradets de contorn fi redibuixats amb símbols simples
  (A- els descriu; I els redibuixa); el seu significat és Buit al
  dossier.
- Veu: simulada amb subtitols de text; el diàleg de la pel·lícula no
  es transcriu (I) i les preguntes són paràfrasis de les descripcions
  d'A- (sociabilitat, veu d'home o de dona, relació amb la mare).
- Ritmes i durades: provisionals (I); el so de la instal·lació no és
  analitzat al dossier.
- No construït: cap cara ni avatar (A-/C); la pantalla no respon a
  cap entrada (la interacció és per veu).