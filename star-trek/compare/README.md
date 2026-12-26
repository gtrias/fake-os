# LYRA — comparacions contra els fotogrames de referència

Referències: fotogrames extrets amb ffmpeg del clip del dossier
(`star-trek-tng-lcars.md`, taula «Clip vist»), descarregat amb yt-dlp:
`yYQstX10yv8` (DA, 293 s, 960×720). Els fotogrames viuen a
`refs/star-trek/` (prefix = clip; el temps és dins del clip).

Captures fetes amb `capture.js` (Chrome headless via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) amb
`prefers-reduced-motion: reduce` per congelar les animacions
provisionals; els estats es salten amb els hooks `window.LYRA.*`
(chrome de fake-os, no del sistema).

Montatges `compare_*.png`: referència a l'esquerra, construcció a la
dreta.

- `compare_v1_console` — `da_01_19_t79` (DA 1:19, consola inclinada i
  panell mural) vs `v1-touch`.
- `compare_v2_wall` — `da_02_34_t154` (DA 2:34, panell mural de
  dades) vs `v2`.
- `compare_v3_schema` — `da_02_22_t142` (DA 2:22, esquema de la nau)
  vs `v3`.
- `compare_v4_table` — `da_01_58_t118` (DA 1:58, taula de situació)
  vs `v4`.

## Diferències que queden (provisional, no inventat)

- Paleta i tipografia: pròpies del tribut (I); la paleta mesurada als
  fotogrames i la lletra de la sèrie no es copien (disseny protegit
  per CBS; el dossier té Buit pel que fa al nom de la font).
- Marcs: arcs de corba dibuixats de nou (I), no la silueta dels
  colzes de la sèrie (A- en descriu la forma; es redibuixa).
- Esquema de la nau: el traç és una nau pròpia del tribut (I); la
  sèrie mostra la seva nau (A-).
- Densitat i disposicions: provisionals (I); la referència és un
  clip 960×720 amb gra de vídeo.
- No construït: el so no és analitzat (I); la navegació no té lògica
  de menús documentada (I) i aquí només hi ha pestanyes de chrome.