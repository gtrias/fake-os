# S2 — abans / després vs referències

Referències (no enllaçades des de la web): `../00_59_48_gr_osview.webp`,
`../hwd_jpark13l.jpg`, `../00_40_49_ping.webp`,
`../00_43_24_Motorola_Envoy_2.webp`, `../Jurassic_Park_3D_browsing_0100.png`.

- `before_s2_1280x1024.png` — abans: responsive, hint modern, barres buides,
  sense titlebars 4Dwm, cursor lluny del text, fons pla.
- `after_s2_1280x1024.png` — després: pantalla fixa 1280×1024 (5:4)
  escalada, 4Dwm, gr_osview, terminal blau, cursor de bloc adjacent.
- `after_s2_1600x900.png` — després a finestra moderna: la pantalla es
  centra amb barres negres, com un monitor.

## Corregit en aquesta passada

- Pantalla 1280×1024 escalada amb JS; res d'UI moderna fora de la pantalla
  a `/s2/` (sense topbar ni hint).
- Finestres 4Dwm: marc bisellat 3D, botó de menú esquerra, minimitzar/
  maximitzar dreta, títol cursiva amb serifs.
- Fons 4Dwm gris-blavós motejat (abans: punts plans sobre gris clar).
- gr_osview vertical a l'esquerra: llegenda `user/sys/intr/idle` per fila,
  CPU 0 majoritàriament blau, CPU 1–3 verd idle, CPU Wait buit.
- Terminal blau `#082a84`, Courier amb serifs 26px, cursor de bloc verd
  adjacent al text (input ocult + text renderitzat), prompt `>` i
  `access secu` preomplert com a la captura.
- Finestra fosca a baix a l'esquerra, icones SGI dalt a l'esquerra.
- CRT subtil: scanlines + vinyeta; punter de fletxa vermella (A).

## Diferències que queden (no inventat)

- Glifs i posició exacta dels botons de titlebar 4Dwm: aproximats, no
  mesurats fila a fila.
- Filera de barres per sota de `Gfx` a gr_osview: tallades a les captures,
  no modelades.
- Contingut de la finestra fosca: Buit al dossier (columnes il·legibles);
  es manté il·legible a propòsit.
- Textura exacta del fons 4Dwm: aproximació CSS, no la textura original.
- Blau del terminal: `#031640` (Sanglard) vs `#082a84` (DVD); s'ha usat
  el segon. Edició no fixada.
- Seqüència magic word: font C (recreació de fans), provisional.
- Xifres dels pings: lectures A-/I, dubtoses.


## Segona passada (després de comparar amb 00_59_48)

Corregit: capçalera gr_osview en una sola línia (etiqueta + llegenda de
colors), barres gruixudes a tota l'amplada, valors de la captura
(CPU 0 blau dominant, CPU 1–3 verd idle, Real Memory cian+blau+verd,
CPU Wait buit amb llegenda `io swap pio`, SysAct blava+cian, Gfx cian
curta amb barra), finestra alta i enganxada al terminal, terminal
21px Courier en negreta gris clar amb cursor de bloc verd visible a
l'estat inicial, logotip SGI en SVG (cub de tres triangles), fons de
soroll fi gris com a tele sense senyal.

Provisional: paraules de la llegenda de Real Memory, SysAct i Gfx
(il·legibles a la captura); seqüència magic word (font C); xifres dels
pings (A-/I); blau `#082a84` vs `#031640`.

## Tercera passada (després de comparar amb 00_59_48, 0100 i 00_43_24)

Corregit: gr_osview compacta (alçada al contingut, files juntes, sense
franja buida sota la barra de títol); logotip SGI en SVG amb triangles
blancs a les cares laterals del cub isomètric (vista a la part superior
de 00_59_48); fons de soroll fi gris fosc/mitjà generat amb canvas
(aleatori, sense repetició visible).

Queda provisional: paraules de la llegenda de Real Memory, SysAct i Gfx;
seqüència magic word (font C); xifres dels pings (A-/I); blau
`#082a84` vs `#031640`.