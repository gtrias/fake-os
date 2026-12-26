# WOPR — comparacions contra els fotogrames de referència

Referències: fotogrames extrets amb ffmpeg dels clips del dossier,
descarregats amb yt-dlp (MGM `YIh41wZEd5c` i `O1HuoYIsfhI`; Movieclips
`bh2ShAQ4lw0`, `9RRGvAB4HF8`, `F7qOV8xonfY`, `MpmGXeAtWUw`; l'extracte
4K de fans `Lmr9iaFr694`). El clip MGM de «Shall We Play A Game?» acaba
a 3:59, de manera que els fotogrames posteriors de la secció SP
(conversa, tria de bàndol, primer atac, mapes) surten de l'extracte 4K,
que coincideix amb el clip oficial (dossier: «El contingut coincideix
amb el clip oficial de MGM»).

Captures fetes amb Chromium headless (`viewport` 1280x960,
`deviceScaleFactor` 1.25 → PNG 1600x1200) amb
`prefers-reduced-motion: reduce` per congelar les animacions
provisionals; els estats es salten amb els hooks `window.WOPR.*`
(d'inpecció, no de la pel·lícula).

Montatges `compare_<vista>.png`: referència a l'esquerra, construcció a
la dreta.

- `compare_s1_logon` — `lg_01_10_logon` (cursor de bloc al `LOGON:`)
  vs arrencada de S1.
- `compare_s1_help` — `lg_01_35_help` («Help Logon» + «HELP NO…») vs
  resposta `HELP NOT AVAILABLE`.
- `compare_s1_games` — `lg_02_10_games` (help games + llista) vs
  llista completa amb `GLOBAL THERMONUCLEAR WAR`.
- `compare_s1_conversation` — `sp_05_00_conversation` vs conversa amb
  Joshua.
- `compare_s1_side` — `sp_05_20_choose_side` vs contorns discontinus +
  `WHICH SIDE DO YOU WANT?`.
- `compare_s1_strike` — `sp_05_30_first_strike` vs `AWAITING FIRST
  STRIKE COMMAND` + línia gruixuda.
- `compare_s2_table` — `mc4_00_32_table` vs taula de kill ratios amb la
  franja de temps.
- `compare_s3_tictactoe` — `mc10_00_30_tictactoe` vs paret amb el tres
  en ratlla.
- `compare_s3_strategy` — `mc11_00_42_strategy` vs llista d'estratègies.
- `compare_s3_final` — `mc11_01_40_final` vs missatge final lletra a
  lletra.
- `compare_s3_wall` — `mc7_00_40_wall` vs la paret completa.

## Diferències que queden (provisional, no inventat)

- Colors: només el cian de S1 surt de mostres del dossier
  (`#4ff1fd`–`#67fafd` sobre `#030308`–`#061423`); el verd de S2/S3, el
  blau/vermell/verd dels mapes, el taronja dels marcadors i el
  blanc-blavosa de S3 són valors de treball (I) a `wopr/style.css`.
- Tipografia: VT323 és la tria dels fans (C); la font real de la
  pel·lícula no està identificada. L'escombrat horitzontal és un
  overlay CSS (I), no el ratllat òptic del vídeo.
- Mapes vectorials: contorns simplificats traçats a ull dels fotogrames
  (I), no geografia mesurada; trajectòries i explosions són animacions
  provisionals (el dossier no dona seqüència ni ritme).
- Tres en ratlla: presets de partides i ritme (6 s / 12 s) són
  provisionals (dossier: seqüència i ritme Buit).
- Taula de kill ratios: capçaleres i 49/72 MILLION del dossier (A-);
  files MILITARY SUBS / TACTICAL AIRCRAFT / GROUND FORCES i
  percentatges 12/39/58/69/22/45/70/89 llegits per aquest worker del
  clip MC4 (0:30–0:34); la columna dreta retallada als fotogrames
  (Buit) no es construeix; la disposició en columnes és una
  aproximació (I).
- Llista d'estratègies: les 15 primeres files del dossier; INDIA
  PAKISTAN WAR, MEDITERRANEAN WAR, HONGKONG VARIANT, TURKISH HEAVY,
  NATO INCURSION, ICELAND ESCALATION i VIETNAMESE RETALIATION llegides
  per aquest worker del clip MC11 (0:42–0:56). Ordre i ritme de
  desplaçament: Buit.
- Marcadors taronja: valors del dossier (8342, 3513, 9055, 4456, 8754,
  6566); a la pel·lícula canvien entre fotogrames, aquí són fixos.
  L'etiqueta petita de sobre de cada marcador és Buit (cap lectura):
  es dibuix sense text.
- Comptadors de S2: valors de partida 45:34:08 / 27:58:26 (A-); a la
  pel·lícula els segons canvien entre fotogrames (MC4 mostra 45:34:03 /
  27:58:23), aquí compten a 1 s des de aquests valors.
- El vidre del monitor reflecteix David i l'habitació (A-): no
  reconstruït (no és interfície).
- No construït: S4 (WOPR i codi de llançament LED), S5 (terminal
  escolar i Pan Am), veu de Joshua, so de teclat.