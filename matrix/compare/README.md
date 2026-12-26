# MATRIX — comparacions contra els fotogrames de referència

Referències: fotogrames extrets amb ffmpeg dels clips del dossier
(`matrix-1999.md`, taula «Clips vistos»), descarregats amb yt-dlp:
`YYNFwguI_OQ` (op, 23 s), `kdAMq5LdAvs` (kn, 128 s), `MvEXkd3O2ow`
(nb, 155 s), `0PxTAn4g20U` (tr, 26 s) i `-Ddyt-eYofE` (sh, 226 s).
Els fotogrames viuen a `refs/matrix/` (prefix = clip; el temps és
dins del clip).

Captures fetes amb `capture.js` (Chrome headless via CDP, viewport
1280x960, `deviceScaleFactor` 1.25 → PNG 1600x1200) amb
`prefers-reduced-motion: reduce` per congelar les animacions
provisionals; els estats es salten amb els hooks `window.MATRIX.*`
(chrome de fake-os, no de la pel·lícula).

Montatges `compare_*.png`: referència a l'esquerra, construcció a la
dreta.

- `compare_s1_rain` — `op_00_02_rain` (OP 0:02, pluja de codi) vs
  l'estat `s1`.
- `compare_s1_title` — `op_00_07_title` (OP 0:07, títol que es forma)
  vs `s1-title`.
- `compare_s2_terminal` — `op_00_19_terminal` (OP 0:19, terminal verd)
  vs `s2`.
- `compare_s3_cabin` — `nb_00_04_cabin` (NB 0:04, cabina de la nau)
  vs `s3`.
- `compare_s4_nmap` — `tr_00_20_granted` (TR 0:20, avís i nodes
  offline) vs `s4-granted`.
- `compare_s4_schema` — `tr_00_23_schema` (TR 0:23, esquema de xarxa)
  vs `s4-schema`.

## Diferències que queden (provisional, no inventat)

- Densitat i brillantor de la pluja: la referència és un clip 640×266
  (ampliat); la construcció fa cel·les de 20 px a 1280×960 amb cua i
  alfa provisionals (I).
- Glifs: dibuixats a mà per al tribut (I); els de la pel·lícula són el
  katakana de Whiteley (B) i no es transcriuen.
- S2: el tall a primer pla gran i granulat és (I); els textos de la
  referència no es transcriuen.
- S3: quinze monitors i la seva disposició són provisionals
  (A- diu ~10–15); el blau, el magenta i el cian són del dossier (A-),
  els valors exactes (I).
- S4: l'estructura es descriu del dossier (A-/B), no es transcriu; els
  noms i paràmetres són propis del tribut (I); el verd blavós és del
  dossier (A-).
- No construït: el zoom dins d'un caràcter de l'obertura (I) i el so.