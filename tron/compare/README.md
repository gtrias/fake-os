# ENCOM OS — comparacions contra els fotogrames de referència

Referències: fotogrames extrets amb ffmpeg del clip del dossier
(`tron-legacy-2010.md`, taula «Clips vistos»), descarregat amb yt-dlp:
`Qeh3E67brBs` (HK, Weyland, 268 s, 720p). El segon clip del dossier
(`45J_4J-hLm0`, AR — arcade) **no arriba a l'oficina amagada**, de manera
que **S4 no té fotogrames**: la seva vista és provisional (font C) i no
té comparació, tal com indica el dossier («Preguntes obertes»).

Correcció de minutatge: el dossier situa la tauleta a HK 3:44, però al
clip apareix a 3:46; el fotograma commiteat és `hk_03_46_tablet.jpg`.

Captures fetes amb `capture.js` (Chrome headless via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) amb
`prefers-reduced-motion: reduce` per congelar les animacions
provisionals; els estats es salten amb els hooks `window.TRON.*`
(de fake-os, no de la pel·lícula).

Montatges `compare_*.png`: referència a l'esquerra, construcció a la
dreta.

- `compare_s1_wall` — `hk_01_30_wall` (HK 1:30, mur en ús) vs el mur
  amb indicadors, globus, vídeo, borsa i compte enrere.
- `compare_s1_zero` — `hk_04_22_wall_zero` (HK 4:22, compte a zeros)
  vs `setCountdown(0)`.
- `compare_s2_table` — `hk_03_18_table` (HK 3:18, taula de llum) vs la
  taula amb miniatures, panells, teclat dibuixat i lector d'empremtes.
- `compare_s2_eshell` — `hk_03_56_eshell` (HK 3:56, terminal eshell)
  vs la sessió amb `ps -ef | grep` i `kill`.
- `compare_s3_tablet` — `hk_03_46_tablet` (HK 3:46, tauleta) vs la
  tauleta amb blocs blaus/grocs i percentatges.
- `compare_s3_mobile` — `hk_02_52_mobile` (HK 2:52, mòbil) vs la
  pantalla de pujada amb barra groga.

## Diferències que queden (provisional, no inventat)

- Colors: el rang de línies blau gris #7090b0–#a0c0d0 i els accents
  grocs/verd surten del dossier (A-); els valors exactes són de
  treball (I) a `style.css`.
- Tipografia: (I) sans geomètrica en majúscules per als panells i
  monoespaiada per als terminals; Rajdhani/Michroma/Share Tech Mono
  són substituts web (Buit al dossier).
- Mur: noms i valors dels indicadors, text de la franja de ciutats i
  valor inicial del compte enrere (04:00:00) són propis/provisionals
  (Buit al dossier, excepte el format mm:ss:cc i la composició, A-).
- Taula: el text de les columnes de codi i dels panells dreta és propi
  del tribut; el dossier només descriu l'estructura (Python i C,
  capçaleres en majúscules, peu amb nom d'usuari, A-).
- S4: sense fotogrames (buit del dossier); l'estructura de la sessió
  (whoami/uname/login/ps/kill/history, làser al final) i els panells
  top/iostat segueixen la font C, i el fons polsós és una descripció
  (C); tots els valors són provisionals.
- No construït: el vídeo del gos que pirata el mur (contingut de la
  pel·lícula; aquí la finestra de vídeo és un placeholder), els
  hologrames de la Grid i el so de les interfícies.