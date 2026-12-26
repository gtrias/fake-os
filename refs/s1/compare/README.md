# S1 — abans / després vs referències

Referències (no enllaçades des de la web), totes descarregades del dossier
del Researcher: `../sci_fie_image02_doors.png`, `../01_53_58_nedryland.webp`,
`../01_54_04_nedryland.webp`, `../sci_fie_0400_system_secured.png`,
`../sci_fie_image03_composition.png`, `../sci_fie_image00_tour.png`,
`../sci_fie_image012_fences1.jpg`, `../00_54_48_tour_surveillance.webp`,
`../00_53_36_code.webp`, `../01_00_03_white_rabbit.webp`.

Captures fetes amb Chromium headless (`viewport` 1280x960, `deviceScaleFactor`
1.25 → PNG 1600x1200) amb `prefers-reduced-motion: reduce` per tenir els
estats deterministes; els estats es salten amb els hooks de teclat declarats
a `s1/app.js` (`1`–`5`, `r`).

- `after_s1_unlocked.png` — estat `unlocked`: plànol amb vuit portes
  UNLOCKED, mòdul vehicle a 13 mph, llista de portes.
- `after_s1_reboot.png` — estat `reboot`: `REBOOTING SYSTEM... /
  VOLUME — NEDRYLAND JP` i llista d'arrencada.
- `after_s1_secured.png` — estat `secured`: portes tancades en verd, ▶ verd.
- `after_s1_system-secured.png` — estat `system-secured`: hi afegeix el
  marc SYSTEM SECURED als quatre costats.
- `after_s1_stopped.png` — estat `stopped`: vehicle a 0 mph, llums
  apagades, portes obertes al gràfic, EXP en vermell.
- `after_collection.png` — la pàgina de col·lecció amb la tarjeta S1.

Montatges `compare_s1_<estat>.png`: referència a l'esquerra, construcció a
la dreta, per pantalla. L'estat `stopped` no té montatge: el dossier no hi
té cap captura (l'estat surt a la taula d'estats i transicions, font C/A-).

## Diferències que queden (no inventat, provisional)

- Geometria del plànol i posició de les portes: traçades a ull de
  `01_53_58`, `01_54_04` i `image02` (I). El plànol de referència és orgànic
  (corbes tancades, corredor amb escales); el d'aquesta construcció és una
  aproximació amb polígons, no un dibuix mesurat.
- Mòdul vehicle: el gràfic de dalt és simplificat (caixa amb teulat); el de
  referència mostra el Ford amb parabrisa i rodes. Les portes obertes al
  gràfic es dibuixen dues (les de la pel·lícula), no quatre (C, Sci-fi
  interfaces).
- Colors: tots de les mostres del dossier (còpia freda de 1:53:58) o dels
  valors de treball de les captures DVD; l'edició 4K/DVD no està fixada i
  cap valor és definitiu (variables a `s1/style.css`). La carcassa de la
  construcció és més esquifida que la del DVD (lavanda).
- Tipografies: totes les pilles són substituts proposats pel dossier (I);
  Chromium/WebKit no porten Chicago, Geneva, Monaco ni Eurostile, i la
  reserva varia segons el motor (les captures s'han fet amb Chromium).
- Sentit de la rotació del text SYSTEM SECURED als laterals: no comprovat
  (I); el marc de la captura 0400 és l'única font.
- Lectures dubtoses del dossier conservades com a tals: subtítol
  `drawing number - 305pcoffintunaphooter` (A-, lectura dubtosa), dos
  codis finals de la columna esquerra (taques, Buit), etiquetes de
  SYS ICONS (taques, Buit), text de la barra de menús (taques, Buit).
- Temps: la demo automàtica (12 s + 3 s) i la durada de les transicions
  són provisionals; el dossier no documenta cap durada (només que
  UNLOCKED → SECURED passa en menys de 6 s, 1:53:58 → 1:54:04, A).

## No construït (fora d'aquest abast, no inventat)

- Vistes *Tour Surveillance* i *Animal Paddocks* (mapa de satèl·lit,
  tanques que cauen, UNARMED): pantalles separades del dossier.
- Pantalla de codi MPW amb el botó vermell `EXECUTE ?` (0:53:36).
- S5 (Nedry animat): mida, posició, títol i bucle són Buit; queda per a
  una fase posterior.