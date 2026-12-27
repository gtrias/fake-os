# fake-os

Col·lecció web **client-side only** (Cloudflare Pages) de sistemes
operatius ficticis de pel·lícules. Sense backend, sense build step:
HTML/CSS/JS estàtic, servit tal qual.

## Col·lecció

| Codi | Sistema | Estat |
|---|---|---|
| S2 | Terminal SGI / IRIX — *Jurassic Park* (1993) | `s2/` — disponible |
| S1 | NEDRYLAND — *Jurassic Park* (1993) | `s1/` — disponible |
| WOPR | WOPR — *WarGames* (1983) | `wopr/` — disponible |
| ALIEN | MU/TH/UR 6000 «Mother» — *Alien* (1979) | `alien/` — disponible |
| TRON | ENCOM OS — *Tron: Legacy* (2010) | `tron/` — disponible |
| ESPER | ESPER — *Blade Runner* (1982) | `blade-runner/` — disponible |
| GIBSON | Gibson — *Hackers* (1995) | `hackers/` — disponible |
| MATRIX | The Matrix (1999) · *Reloaded* (2003) | `matrix/` — disponible |
| LYRA | Homenatge a Star Trek TNG (1987–94) | `star-trek/` — disponible |
| ONA | Homenatge a Her (2013) | `her/` — disponible |
| VIDRE | Homenatge a Minority Report (2002) | `minority-report/` — disponible |

## Arxiu / enciclopèdia

L'arrel del repo és un arxiu de referència d'aquests sistemes, no només
una pàgina de col·lecció:

- `index.html` — índex amb cerca (nom, pel·lícula, any, director) i
  filtres (pel·lícula, any, estat verificat/provisional); targetes amb
  nom, pel·lícula, any, paleta, estat i enllaços.
- `docs/<name>.html` — pàgina de referència per sistema: fitxa completa
  (títol, subtítol, any, direcció, estat, paleta, tipografia,
  comportament), captures de referència anotades, taula real vs
  inventat amb etiquetes A/A-/B/C/I, què és provisional i per què,
  enllaç a la versió interactiva i fonts.
- `encyclopedia.css` — full compartit de l'índex i les pàgines de
  referència.

Tot estàtic i client-side only: cap build step, cap backend.

## Estructura

```
index.html      Arxiu: índex amb cerca i filtres (pel·lícula, any, estat)
                + targetes per sistema (nom, pel·lícula, any, paleta,
                estat, enllaços)
encyclopedia.css Full compartit de l'índex i les pàgines de referència
docs/           Pàgines de referència per sistema (<name>.html) i posts
                de documentació (.md, anglès)
s2/
  index.html    Escriptori 4Dwm (fons de soroll gris, icones, gr_osview) + terminal
  style.css     Paleta i tipografia en variables CSS (`:root`); terminal blau
                provisional (`--term-bg`), Courier per inferència (I), cursor de bloc verd
  app.js        Prompt `>`, historial, autocompletat (Tab), `access`, `status network`, `ping`
s1/
  index.html    Carcassa Macintosh: barres, tira location/keys/LEVEL, banda groga,
                pestanyes, botonera, llistes GLITCHES, SYS ICONS; plànol amb vuit portes
  style.css     Paleta i tipografia en variables CSS (`:root`); colors provisionals
                (edició 4K/DVD no fixada); estats de les portes en CSS
  app.js        Estats del plànol (unlocked/reboot/secured/system-secured/stopped),
                demo provisional, hooks de teclat; controls decoratius sense listeners
  test.js       Prova DOM stub (node s1/test.js)
wopr/
  index.html    Tres vistes separables (S1 cian, S2 verd, S3 paret de pantalles)
  style.css     Paleta i tipografia en variables CSS (`:root`); colors i durades
                provisionals; escombrat horitzontal amb overlay CSS
  app.js        Motor de teletip, seqüències S1/S2, comptadors, ZERO→S3,
                mapes/tres en ratlla/estratègies/missatge final de S3
  test.js       Prova DOM stub (node wopr/test.js)
alien/
  index.html    Quatre vistes separables (S1 sala de Mother, S2 arrencada,
                S3 pont, S4 autodestrucció)
  style.css     Paleta i tipografia en variables CSS (`:root`); verds de S1
                mostrejats (A-), resta provisional (I); «Eurostile Extended»
                és inferència, substitut web Michroma
  app.js        Seqüència S1 (soroll → matriu → rètol → indicador → pregunta
                → resposta amb barra de llum), teclat només a S1, text propi
                del tribut; panells S2, vectors S3, comptador S4
  test.js       Prova DOM stub (node alien/test.js)
  capture.js    Captures deterministes amb Chrome headless via CDP
  compare/      Captures i montatges contra els fotogrames de referència
tron/
  index.html    Quatre vistes separables (S1 mur de la sala, S2 taula de llum + eshell,
                S3 tauleta i mòbil, S4 oficina amagada)
  style.css     Paleta i tipografia en variables CSS (`:root`); línies blau gris i
                accents grocs (A-), resta provisional (I)
  app.js        Compte enrere mm:ss:cc, globus girant, terminals eshell (S2) i
                Unix (S4) amb ordres reals, barra de pujada; teclat només terminals
  test.js       Prova DOM stub (node tron/test.js)
  capture.js    Captures deterministes amb Chrome headless via CDP
  compare/      Captures i montatges contra els fotogrames de referència
blade-runner/
  index.html    Escena única: caixa negra amb monitor de tub, foto de vídeo,
                retícula blava, creu blanca, lectures ZM/NS/EW, rectangles
                concèntrics i foto instantània
  style.css     Colors i tipografia en variables CSS (`:root`); tot provisional
                (font Buit al dossier; colors com a aproximacions A-)
  app.js        Motor d'ordres (move/zoom/stop/back/print): creu, comptadors,
                salt d'enquadrament, cian en moviment, so mecànic provisional
  test.js       Prova DOM stub (node blade-runner/test.js)
  capture.js    Captures deterministes amb Chrome headless via CDP
  compare/      Captures i montatges contra els fotogrames de referència
hackers/
  index.html    Tres vistes separables (S1 ciutat de text, S2 murs de dades,
                S3 virus i atacs); pestanyes F1-F3 i botó d'atac són chrome
  style.css     Paleta en variables CSS (`:root`): blau amb neons i terra
                lila (A-), resta provisional (I); cartell i monoespaiada
                inferides (I)
  app.js        Vol de càmera sense cursor, navegació per fitxers (△ obre
                segona columna, previsualització), quadrícula parpellejant,
                panell 90, atac i Da Vinci; textos propis del tribut
  test.js       Prova DOM stub (node hackers/test.js)
  capture.js    Captures deterministes amb Chrome headless via CDP
  compare/      Captures i montatges contra els fotogrames de referència
matrix/
  index.html    Quatre vistes separables (S1 pluja, S2 terminal, S3 nau,
                S4 nmap); pestanyes F1-F4 i botó «obertura» són chrome
  style.css     Paleta en variables CSS (`:root`): verds de la pluja i del
                terminal (A-), verd blavós de S4 (A-), resta provisional
                (I); monoespaiada de terminal inferida (I)
  app.js        Motor de pluja amb glifs dibuixats a mà (I), obertura al
                títol, escriptura automàtica, consola de la nau i shell de
                S4 (nmap/rootreset/ssh/nodectl); textos propis del tribut
  test.js       Prova DOM stub (node matrix/test.js)
  capture.js    Captures deterministes amb Chrome headless via CDP
  compare/      Captures i montatges contra els fotogrames de referència
star-trek/
  index.html    Quatre vistes separables (V1 consola, V2 mur de dades,
                V3 esquema, V4 taula); pestanyes F1-F4 i el commutador
                de so són chrome
  style.css     Paleta en variables CSS (`:root`): 5 pastels propis de
                treball (I); la de la sèrie no es copia (protegit per
                CBS); Barlow Condensed substitut provisional (I)
  app.js        Construcció determinista dels panells (LCG), tocs amb
                pitets i estat, navegació per pestanyes; textos propis
                del tribut
  test.js       Prova DOM stub (node star-trek/test.js)
  capture.js    Captures deterministes amb Chrome headless via CDP
  compare/      Captures i montatges contra els fotogrames de referència
her/
  index.html    Tres vistes separables (V1 instal·lació, V2 repòs,
                V3 veu); pestanyes F1-F3, replay de veu i commutador
                de so són chrome
  style.css     Paleta càlida pròpia en variables CSS (`:root`);
                vinyeta càlida; cap text a la pantalla (A-)
  app.js        Traç ondulat redibuixat que respira i es tanca en
                cercle, escala d'icones de contorn, seqüència de veu
                simulada amb respostes tallades; textos propis
  test.js       Prova DOM stub (node her/test.js)
  capture.js    Captures deterministes amb Chrome headless via CDP
  compare/      Captures i montatges contra els fotogrames de referència
minority-report/
  index.html    Tres vistes separables (V1 pantalla de visió, V2 gestos,
                V3 panell de dades); pestanyes F1-F3 són chrome
  style.css     Paleta en variables CSS (`:root`): gris i blanc fred sobre
                negre amb accents cian (mostres A-), resta provisional (I);
                monoestreta per a una tipografia desconeguda (I)
  app.js        Vidre corbat amb perspectiva; fragments que suren a
                profunditats diferents amb vores difuminades; franja de
                xifres a la vora de dalt; gestos: mà oberta atura,
                arrossegar agafa, escombrada aparta, roda/pinça amplia,
                gir de canell gira; cap cursor; panell de dades amb fitxes,
                llistes i plànols; textos propis
  test.js       Prova DOM stub (node minority-report/test.js)
  capture.js    Captures deterministes amb Chrome headless via CDP
  compare/      Captures i montatges contra els fotogrames de referència
```

## Executar localment

```sh
python3 -m http.server 8000
# http://localhost:8000/        col·lecció
# http://localhost:8000/s2/     terminal SGI
# http://localhost:8000/s1/     interfície NEDRYLAND
# http://localhost:8000/wopr/   interfície WOPR
# http://localhost:8000/alien/  interfície Mother
# http://localhost:8000/tron/  interfície ENCOM OS
# http://localhost:8000/blade-runner/  interfície Esper
# http://localhost:8000/hackers/  interfície Gibson
# http://localhost:8000/matrix/  interfície Matrix
# http://localhost:8000/star-trek/  interfície LYRA
# http://localhost:8000/her/  interfície ONA
# http://localhost:8000/minority-report/  interfície VIDRE
```

## Comandes del terminal S2

Documentades al dossier del Researcher (etiquetes A/A-/C/I):

- `access secu…` — ordre vista a 0:59:48 (A; la captura `00_59_48` la
  agafa a mig escriure, `acc`; `hwd_jpark13l.jpg` mostra `access secu`). Resposta `PERMISSION DENIED`
  i seqüència de la «magic word»: **font C (recreació de fans), provisional**.
- `status network` — vista a 0:40:49 (A): quatre pings `192.117.*` i
  `Network Status Okay.` (xifres A-/I, dubtoses).
- `ping <host>` — un dels hosts de dalt.

La capçalera «System Security Interface», l'ordre `access` i els missatges
de magic word són **invenció per a la pel·lícula, no IRIX**. Les ordres
`help`, `clear`, `history`, `echo`, `exit` i `research` són comoditats
locals de fake-os, no documentades a la pel·lícula; les recreacions de
jurassicsystems.com (`help`, `ls`, `display`, `system`) no s'han copiat
com si fossin documentades. Historial ↑/↓, Tab, `Ctrl+L`/`Ctrl+C`.

## Interfície S1 NEDRYLAND

Construïda amb el dossier del Researcher (etiquetes A/A-/C/I); les millors
captures de referència per pantalla són a `refs/s1/` i les comparacions a
`refs/s1/compare/`.

Estats de la vista principal (plànol amb portes):

- `unlocked` — vuit portes UNLOCKED (vermell, obertes), mòdul vehicle a
  13 mph, llista de portes.
- `reboot` — `REBOOTING SYSTEM... / VOLUME — NEDRYLAND JP` i llista d'arrencada (1:53:58).
- `secured` — portes tancades (verd) i botó ▶ verd (1:54:04).
- `system-secured` — hi afegeix el marc SYSTEM SECURED als quatre costats (A-).
- `stopped` — vehicle a 0 mph, llums apagades i portes obertes al gràfic (C/A-).

Els canvis d'estat només venen de:

- una demo automàtica provisional: als 12 s les portes es tanquen i 3 s
  després surt el marc. Cap durada està documentada (dossier: temps =
  provisional);
- hooks de teclat `1`–`5` i `r` (repetir la demo): **hooks d'inspecció, no
  UI de la pel·lícula**.

Els controls visibles (pestanyes, HOLD/QUIT/NEW/NEXT i transport,
security/power/fence, barra de menús, SYS ICONS) porten `data-decorative`
i **cap listener**: la pel·lícula no els mostra mai operant (dossier
«Buits / Funcionals»). Fer clic hi no fa res, per disseny.

Prova: `node s1/test.js` (stub DOM: estats, pastilla de velocitat, hooks,
demo i decoratius).

Provisional a S1 (dossier «Què queda provisional»):

- tots els colors (edició 4K vs DVD sense fixar): variables de
  `s1/style.css`, cap valor definitiu;
- totes les tipografies: aproximacions (I) amb els substituts web que
  proposa el dossier;
- temps de les transicions: parpelleig, ordre i durada;
- S5 (Nedry animat): no construït — mida, posició, títol i bucle són
  Buit; queda per a una fase posterior;
- lectures dubtoses: dos codis finals de la columna esquerra (taques),
  subtítol de les tanques, una `Y` de vehicle i el número de plànol
  (`drawing number - 305pcoffintunaphooter`);
- geometria del plànol i posició de les portes: traçades a ull de les
  captures (I), no mesurades;
- no construït: vistes Tour Surveillance i Animal Paddocks i la pantalla
  de codi MPW amb `EXECUTE ?` (pantalles separades, fora d'aquest abast).

## Interfície WOPR (WarGames 1983)

Construïda amb el dossier del Researcher `wargames-1983.md` (etiquetes
A-/C/I) i els fotogrames de referència de `refs/wopr/` (descarregats
dels clips del dossier amb yt-dlp i extrets amb ffmpeg); les captures
de comparació són a `wopr/compare/`, costat a costat amb el fotograma.

Tres vistes separables per pestanyes (chrome de fake-os) o `F1`/`F2`/`F3`:

- **S1, terminal de casa del David**: text cian (`#4ff1fd`–`#67fafd`,
  mostres del clip, A-) sobre negre; seqüència logon («LOGON: 000001»,
  «INDENTIFICATION NOT RECOGNIZED BY SYSTEM» — l'ortografia errònia és de
  la pel·lícula i es copia tal qual —, «--CONNECTION TERMINATED--»),
  `Help`, `Help Games`, `List Games`, conversa amb Joshua, tria de
  bàndol amb contorns vectorials discontinus (la línia triada s'apaga,
  A- SP 5:21), «AWAITING FIRST STRIKE COMMAND» amb línia gruixuda i
  objectius. Ordinador en majúscules, usuari en minúscules/majúscules;
  dues espais després de cada punt; línia en blanc entre torns; la
  pantalla puja quan s'omple.
- **S2, terminal verd de NORAD**: text literal del dossier, taula de
  kill ratios i franja inferior fixa amb «GAME TIME ELAPSED» i
  «ESTIMATED TIME REMAINING» que compten (valors de partida
  provisionals). Escriure `ZERO` talla a S3.
- **S3, pantalles grans**: paret amb marc blanc lluminós; mapes
  vectorials (EUA blau, URSS vermell, resta verd); tres en ratlla amb
  quadrícula gruixuda i X/O; taula «FORCE LOSS PROJECTION -- PERSONNEL»;
  llista «STRATEGY:»/«WINNER:» tota `NONE`; missatge final
  «A STRANGE GAME. THE ONLY WINNING MOVE IS NOT TO PLAY.» lletra a
  lletra; marcadors taronja en segments.

Interacció: només teclat, com a la pel·lícula. Dins del vidre el ratolí
no fa res (cap listener); les pestanyes de navegació i els hooks
`F1`–`F3` i `window.WOPR.*` són chrome d'inspecció de fake-os, no UI de
la pel·lícula. Les entrades no documentades (qualsevol text fora de
`help`/`help games`/`list games`/`joshua`/`1`/`2`/`zero`) reben cap
resposta: no s'inventa res.

Prova: `node wopr/test.js` (stub DOM: seqüència S1 completa, comptadors
S2, `ZERO`→S3, fases de S3, hooks de navegació i decoratius).

Provisional a WOPR:

- tots els colors excepte el cian de S1 (mostres del dossier): verd de
  S2/S3, blau/vermell/verd dels mapes, taronja dels marcadors i blanc-
  blavosa de S3 són valors de treball (I) a `wopr/style.css`;
- tipografia: VT323 és la tria dels fans (C); la font real no està
  identificada (dossier «Punts oberts»); l'escombrat és un overlay CSS (I);
- ritme del teletip i fases de S3: cap durada documentada (Buit);
- taula de kill ratios: files MILITARY SUBS/TACTICAL AIRCRAFT/GROUND
  FORCES i percentatges 12/39/58/69/22/45/70/89 llegits per aquest
  worker del clip MC4 (0:30–0:34); 49/72 MILLION i capçaleres del
  dossier; la disposició en columnes és una aproximació (I);
- estratègies INDIA PAKISTAN WAR, MEDITERRANEAN WAR, HONGKONG VARIANT,
  TURKISH HEAVY, NATO INCURSION, ICELAND ESCALATION i VIETNAMESE
  RETALIATION llegides per aquest worker del clip MC11 (0:42–0:56);
- seqüència i ritme del tres en ratlla, trajectòries i explosions:
  Buit al dossier, presets provisionals;
- «FINE.» (Buit al dossier) es conserva perquè el dossier el conserva;
- S4 (WOPR, codi de llançament LED) i S5 (terminal escolar/Pan Am):
  fora d'aquest abast.

## Interfície MU/TH/UR 6000 «Mother» (Alien 1979)

Construïda amb el dossier del Researcher `alien-1979.md` (etiquetes
A-/B/C/I) i els fotogrames de referència de `refs/alien/` (descarregats
dels clips del dossier amb yt-dlp i extrets amb ffmpeg); les captures i
comparacions són a `alien/compare/`. Els diàlegs de la pel·lícula **no es
copien**: els textos del tribut són propis i només en segueixen la forma
(peticions d'avaluació i d'opcions, «no ho puc calcular», «dades
insuficients», referències a ordres especials).

Quatre vistes separables per pestanyes (chrome de fake-os) o `F1`-`F4`:

- **S1, sala de Mother**: seqüència documentada (A-) — soroll
  d'arrencada → taula «OVERMONITORING ADDRESS MATRIX» amb línia blanca
  que la recorre → rètol «INTERFACE 2037» → indicador «INTERFACE 2037
  READY FOR INQUIRY» subratllat → pregunta lletra a lletra → barra de
  llum que escombra la línia → resposta d'1-5 línies en verd apagat.
  Text verd fòsfor amb halo sobre negre pur (mostres del dossier),
  cursor de bloc gairebé blanc-groguenc, línies enviades subratllades i
  línia en blanc entre blocs. El teclat escriu consultes; la pantalla
  s'esborra i torna a començar per l'indicador.
- **S2, arrencada de la nau**: panells que s'encenen soles (A-) —
  rètol de blocs de contorn (text no llegit), taules verdes inclinades,
  columnes blaves, matriu de 0/1 i cascos amb reflex vermell/blau
  (decoratius).
- **S3, pont**: vectors blaus/cian (retícula, «ORBIT INSERTION» →
  «APPROACH PARK ORBIT» → «PARK ORBIT», planeta de filferro vermell i
  blau, quadrats que giren), columnes de dades amb rellotge hh:mm:ss,
  relleu taronja amb pics i mapa de punts amb detector de moviment.
- **S4, autodestrucció**: octàgon de contorn amb creu en X i comptador
  de 5 xifres; blau/cian aturat, vermell/taronja quan compta.

Interacció: el teclat només respon a S1 (l'única pantalla amb escriptura
a la pel·lícula); la resta és decorativa i el ratolí no fa res dins de
cap vidre. Les pestanyes, `F1`-`F4` i `window.MOTHER.*` són chrome
d'inspecció de fake-os.

Prova: `node alien/test.js` (stub DOM: seqüència S1 completa, torns de
resposta, teclat mort fora de S1, navegació, continguts S2/S3/S4).
Captures: `node alien/capture.js <out.png> <estat>` (Chrome headless
via CDP; estats `s1-boot`, `s1-answer`, `s2`, `s3`, `s4-stopped`,
`s4-counting`, `collection`).

Provisional a ALIEN:

- colors: verds de S1 mostrejats del dossier (A-); magenta, blau/cian,
  taronja, groc-verd i vermell del S4 són valors de treball (I);
- tipografia: «Eurostile Extended» és una inferència (dossier: sense
  font de producció confirmada); Michroma + Share Tech Mono són el
  substitut web triat (I);
- ritmes: soroll, escaneig de la matriu, barra de llum, durada del
  rètol i ritme del comptador són provisionals (Buit); només les
  respostes segueixen ~10-15 l/s (I, a ull);
- codis de la taula d'adreces i meitat dels noms: valors de treball
  (Buit al dossier, que només llegeix «atmosfera, navegació,
  interfície, coberta…»);
- valors del rellotge (07:23:20) i del comptador S4 (10371): lectures
  d'un fotograma, provisionals;
- no construït: sala blanca amb 40 TV i llumetes (escenografia), so de
  teclat i brunzit, veu.

## Interfície ENCOM OS (Tron: Legacy 2010)

Construïda amb el dossier del Researcher `tron-legacy-2010.md` (etiquetes
A-/B/C/I) i els fotogrames de referència de `refs/tron/` (descarregats
del clip del dossier amb yt-dlp i extrets amb ffmpeg); les captures i
comparacions són a `tron/compare/`. Els textos de la pel·lícula **no es
copien**: els textos de pantalla són propis i només se'n copia
l'estructura, la retícula i el ritme; els noms de producte «ENCOM OS» i
«SolarOS 4.0.1» són els que autoritza l'encàrrec (noms de sistema
inventats a la pel·lícula).

Quatre vistes separables per pestanyes (chrome de fake-os) o `F1`-`F4`:

- **S1, mur de la sala de juntes**: projecció 3:1 amb llista vertical
  d'indicadors amb barres grogues, globus de línies i punts que gira
  amb el logotip al darrere, finestra de vídeo (placeholder), gràfica
  de borsa blava amb valor en verd, panells de premsa i compte enrere
  gran en format mm:ss:cc que baixa i queda a zeros (A-).
- **S2, taula de llum**: rectangle de cantonades arrodonides amb
  quadrícula de miniatures, panells de text, teclat QWERTY dibuixat
  amb tecles de contorn, ona i gràfiques petites, lector d'empremtes
  circular i terminal central amb sessió emacs eshell: llistat de
  dispositius, prompt amb camí d'usuari i `#`, `ps -ef` filtrada amb
  `grep` i línia de mode en vídeo invers («*eshell*» i «(EShell)»).
  Text blanc sobre negre i monoespaiat (A-).
- **S3, tauleta i mòbil**: tauleta clara amb blocs blaus i grocs,
  logotip «ENCOM OS» i percentatges grans; mòbil en negre i groc amb
  barra de progrés i rètol de pujada (A-).
- **S4, oficina amagada** (provisional, font C): sessió Unix amb ordres
  reals (`whoami`, `uname -a`, `login`, `ps`, `kill`, `history`) en una
  pantalla tàctil polsosa; panells laterals top/iostat en monoespaiada;
  lletra proporcional a la finestra principal. El dossier no té
  fotogrames: tot aquí és provisional.

Interacció: el teclat respon als terminals S2 i S4 (a la pel·lícula la
taula es toca amb els dits i l'oficina és una tàctil); la resta del
vidre i el ratolí no fan res. Les pestanyes, `F1`-`F4` i
`window.TRON.*` són chrome d'inspecció de fake-os.

Prova: `node tron/test.js` (stub DOM: compte enrere, terminals S2/S4,
navegació i teclat mort fora dels terminals).
Captures: `node tron/capture.js <out.png> <estat>` (Chrome headless
via CDP; estats `s1`, `s1-zero`, `s2`, `s2-hack`, `s3`, `s4`,
`s4-root`, `collection`).

Provisional a TRON:

- colors: el rang de línies blau gris #7090b0–#a0c0d0 i els accents
  grocs/verd surten del dossier (A-); els valors exactes són de
  treball (I);
- tipografia: (I) sans geomètrica petita en majúscules per als panells
  i monoespaiada per als terminals; Rajdhani/Michroma/Share Tech Mono
  són substituts web (el dossier no té font de producció);
- valor inicial del compte enrere (04:00:00), noms i valors dels
  indicadors i percentatges de S3: propis/de treball (Buit);
- S4: sense fotogrames (buit del dossier); l'estructura de la sessió i
  els panells top/iostat segueixen la font C i el fons polsós és una
  descripció (C);
- no construït: el vídeo del gos de la pel·lícula (la finestra de
  vídeo és un placeholder), hologrames de la Grid, so.

## Publicar a Cloudflare Pages

```sh
# Opció A: CLI (una sola vegada: npx wrangler login)
npx wrangler pages deploy . --project-name fake-os

# Opció B: tauler de Cloudflare Pages → Create → Pages → Upload assets,
# puja la carpeta de l'arrel del repo (index.html, styles.css, s2/).
```

Sense build command, sense output directory especial (arrel del repo).
Cada nou sistema s'afegeix com a carpeta estàtica i Cloudflare Pages el
publica automàticament; cap configuració de backend.

## Afegir un nou sistema

1. Crea `s1/index.html`, `s1/style.css`, `s1/app.js` (copia el patró de
   `s2/`; no comparteixis codi entre sistemes fins que es repeteixi).
2. Afegeix la tarjeta a `index.html` i la fila a la taula d'aquest README.
3. Prova local amb `python3 -m http.server 8000` i comprova els fluxos
   principals (arrencada, `help`, historial, autocompletat, `exit`).
4. Publica amb `npx wrangler pages deploy . --project-name fake-os`.

## Font i punts provisionals

Base: dossier del Researcher `so-jurassic-park-1993.md`, §S2 (2026-12-22).
Real: IRIX, 4Dwm, gr_osview, maquinari, pings probables. Inventat per a
la pel·lícula: capçalera, `access`, magic word.

Segueix provisional:

- Seqüència magic word (font C, sense captura frontal).
- Xifres dels pings (A-/I, dubtoses) i noms d'host.
- Blau del terminal: `#031640` (Sanglard) vs `#082a84` (DVD); no hi ha
  edició fixada i cap dels dos és definitiu. Tots els colors viuen a
  variables CSS (`s2/style.css`, `:root`); el valor de treball de
  `--term-bg` és `#082a84`, només per proximitat visual a les captures.
- Tipografia del terminal: **Courier és una inferència (I)**: les
  captures mostren una monoespaiada amb serifs de tipus Courier, no es
  pot confirmar la cara exacta. Pila: Courier New, Courier, Nimbus Mono PS,
  Liberation Mono, monospace.
- Fons 4Dwm: gris clar amb trama puntejada (A, pla ample); a 0:59:48 es
  veu com a soroll gris. La textura i el to exactes són una aproximació CSS
  (no mostrejada); «IRIX 4, anterior a Indigo Magic» és inferència (I).
- Paraules il·legibles a la llegenda de gr_osview (Real Memory, 2a de
  SysAct, 2a de Gfx): es dibuixen com a taques de color, no com a text.
  Text llegit: `user/sys/intr/idle`, `io`, `syscall`, `intr … swapbuf`.
- gr_osview amb 4 CPU (la Crimson real en tenia 1); barres simulades.

Bloquejat — **no implementat ni inventat** (sense font confirmada):

- paraula màgica (la seqüència actual és font C, provisional, vegeu dalt);
- ordre i durada de les tanques (*fences*) i portes (*doors*);
- `EXECUTE ?`;
- «system ready»;
- Nedry (S5).

La comanda `research` del terminal llista aquests punts.

## Interfície ESPER (Blade Runner 1982)

Construïda amb el dossier del Researcher `blade-runner-1982.md` (etiquetes
A-/C/I) i els fotogrames de referència de `refs/blade-runner/`
(descarregats dels clips del dossier amb yt-dlp i extrets amb ffmpeg);
les captures i comparacions són a `blade-runner/compare/`. La foto i el
diàleg de la pel·lícula **no es copien**: la foto és generada per a fake-os
i les ordres són pròpies del tribut (`MOU`, `AMPLIA`, `ATURA'T`, `ENRERE`,
`IMPRIMEIX`).

Una sola escena (el dossier: l'Esper no té un altre ús a la pel·lícula),
amb botons i teclat (`M`/`Z`/`T`/`R`/`P`) que simulem la veu:

- **Monitor de tub**: petit, de cantonades arrodonides, encastat en una
  caixa negra gran i plena de detalls (cargols, reixetes, rètol, Làmpades,
  ranura) (A-).
- **Foto de vídeo**: gra i línies d'escaneig; marrons i groc càlids en
  color, monocrom cian en moviment (A-; el cian sembla l'estat «en moviment
  o processant» (I)).
- **Retícula**: quadrícula blava fina, quadres de ~1/12 de l'amplada (A-).
- **Creu**: línies horitzontal i vertical blanques que travessen tota la
  pantalla i es mouen segons l'ordre (A-).
- **Lectures**: tres camps a sota (`ZM`, `NS`, `EW`), dues lletres, un
  espai i quatre xifres; lletra fina, monoespaiada i de contorn (A-).
  Només el camp que toca compta de pressa fins al valor nou (A-).
- **Ampliació**: dos o tres rectangles blancs concèntrics que es tanquen
  sobre el punt (A-).
- **Còpia**: al final surt una foto instantània en paper amb la cara
  ampliada (A-).

Sans errors ni respostes escrites; «ATURA'T» deixa la imatge on és. El so
mecànic (pitets d'ones quadrades) és opcional i provisional (Buit al
dossier).

Prova: `node blade-runner/test.js` (stub DOM: ordres, creu, comptadors,
estats de moviment i repòs, rectangles, còpia, teclat i botons).
Captures: `node blade-runner/capture.js <out.png> <estat>` (Chrome headless
via CDP; estats `idle`, `moving`, `zoom`, `print`, `collection`).

Provisional a ESPER:

- tots els colors: el dossier només dóna aproximacions (A-): càlid
  `#b0b080`, cian, blau de la retícula i lectures `#a0a0a0`–`#a0b0c0`; els
  valors exactes són de treball (I) a `blade-runner/style.css`;
- tipografia: el dossier té Buit sobre la font de les lectures; «fina,
  monoespaiada i de contorn» és la descripció del fotograma i el substitut
  web es tria per (I);
- durada de les fases, ritme dels comptadors, gra i escaneig, i el so:
  Buit al dossier, provisionals;
- punts de la ruta i valors de ZM/NS/EW: propis del tribut (Buit al
  dossier);
- no construït: el gir de perspectiva dins de la foto (darrere la cortina
  de perles) i la veu.

## Interfície GIBSON (Hackers 1995)

Construïda amb el dossier del Researcher (`hackers-1995.md`, etiquetes
A-/B/C/I) i 24 fotogrames extrets dels clips que llisten (taula
«Clips vistos»): `Bmz67ErIRa4` (Movieclips, «Hack the Gibson», 720p) i
`hTekDcdtVcg` (Jeremy Hart, «Hackers Virus Scene»), descarregats amb
yt-dlp; els fotogrames viuen a `refs/hackers/`. Tres vistes:

- **S1 Ciutat de text**: torres de vidre blau translúcid
  (#2040a0–#2040c0, mostra de píxels A-) amb columnes de text blanc i
  més torres darrere que formen una ciutat; terra de placa de circuit
  lila i blava amb pistes il·luminades (A-); etiquetes de fitxer de
  contorn neó (cian, magenta, groc) amb nom i símbol, △ marca
  directori (A-/C). La càmera vola entre les torres, gira i s'hi
  apropa (A-): només teclat, sense cursor. Navegació per fitxers:
  ↑↓ tria, Intro obre (△ obre segona columna) o previsualitza
  (notació matemàtica, C, provisional), Retrocés torna. En atac la
  paleta s'enfosqueix, torres vermelles marquen el codi maliciós i el
  cian i el lila marquen la selecció (A-/C).
- **S2 Murs de dades**: caixa petita amb rètol «system command
  shell» al mig d'una pantalla negra (A-; la frase l'autoritzen el
  dossier i l'encàrrec); quadrícula 20x10 de blocs com finestres
  d'edifici en verd i groc amb algun vermell, que s'encenen i
  s'apaguen (A-); en atac, lila i vermell (A-). La sala amb parets de
  pantalles i terra lluminós és decorativa (A-).
- **S3 Virus i atacs**: pantalla de llançament amb dibuixos acolorits
  i rètol «LAUNCHING» en lletra gruixuda de cartell (A-); panell de
  llançament d'estil Mac/Windows dels 90 amb caixa d'eines a
  l'esquerra, icones grosses (cara somrient amb pegat, tipus
  Pac-Man) i botons amb text a la dreta (A-); atac en marxa:
  personatge de dibuix que recorre la pantalla menjant-se columnes de
  números, text gran en groc i icona groga rodona (A-); amenaça
  física Da Vinci: rostre posteritzat en vermell i blau (A-; (I) el
  rostre sembla un dels personatges, no Leonardo), petrolier de
  filferro vermell sobre negre que es mou (A-) i mosaic de rostres
  amb siluetes vermelles i lectures verdes (A-).

Tecles: `F1`-`F3` pestanyes (chrome); a S1 vol `W/A/S/D/Q/E/Z/X` i
fitxers `↑/↓/Intro/Retrocés`; a S3 panell `L/I/C`. El botó «simula
atac» és chrome. El ratolí no respon fora del chrome: a la pel·lícula
no es veu cap cursor (A-).

Prova: `node hackers/test.js` (stub DOM: vol, navegació, previsualització,
atac, pestanyes i panell).
Captures: `node hackers/capture.js <out.png> <estat>` (Chrome headless
via CDP; estats `s1`, `s1-attack`, `s2`, `s2-attack`, `s3-launch`,
`s3-attack`, `s3-davinci`, `collection`).

Provisional a GIBSON:

- colors: fora del blau de les torres i del lila del terra, els valors
  exactes dels neons, verds i atacs són de treball (I) a
  `hackers/style.css`;
- tipografia: el dossier té Buit; la cartell gruixuda dels rètols i la
  monoespaiada petita de les etiquetes són inferència (I);
- ritmes: parpelleig dels blocs, velocitat del personatge, iteracions
  de la previsualització i moviment del petrolier són provisionals;
- noms, icones i textos de pantalla: propis del tribut; «system
  command shell», «LAUNCHING» i «Da Vinci» els autoritzen
  dossier/encàrrec;
- no construït: la previsualització de fractals 3D (només notació),
  el vaixell real intercalat amb el de filferro, el hack de la
  televisió i els portàtils.

## Interfície MATRIX (The Matrix 1999 · Reloaded 2003)

Construïda amb el dossier del Researcher (`matrix-1999.md`, etiquetes A-/B/C/I)
i 14 fotogrames extrets dels clips que llisten (taula «Clips vistos»):
`YYNFwguI_OQ` (op, obertura), `kdAMq5LdAvs` (kn, ordinador d'en Neo),
`MvEXkd3O2ow` (nb, cabina de la nau), `0PxTAn4g20U` (tr, nmap de Reloaded) i
`-Ddyt-eYofE` (sh, nau), descarregats amb yt-dlp; els fotogrames viuen a
`refs/matrix/`. Quatre vistes:

- **S1 Pluja de codi**: columnes verticals de mida igual i separades (A-),
  glifs dibuixats a mà (I) que aproximen el katakana, alguns girats com en un
  mirall, barrejats amb xifres (A-); cap gairebé blanc i verd clar
  (~#b0f0d0), cua que s'esvaeix a verd fosc (~#208040–#309050) sobre fons
  negre pur (A-); les columnes cauen a velocitats diferents i els caràcters
  d'una columna canvien mentre cauen (A-). Obertura: la pluja s'esvaeix i
  deixa trams que formen el títol «MATRIX» (A- per l'estructura; (I) la
  lletra dibuixada i el ritme).
- **S2 Terminal verd**: pantalla negra, línia monoespaiada verd a dalt a
  l'esquerra amb data, hora i trucada (~#60f090–#b0f0d0, A-) que acaba en
  cursor de bloc verd (A-); missatges que apareixen sols, lletra a lletra, i
  la pantalla s'esborra entre un i l'altre (A-); el tall a primer pla gran i
  granulat és (I). La màquina és «posseïda»: el text no reacciona a tecles
  de l'usuari (A-/I).
- **S3 Consola de la nau**: cabina fosca amb quinze monitors de tub penjats a
  altures diferents i un teclat al mig (A-: ~10–15; (I) la disposició
  exacta); la majoria mostren pluja verda, alguns gràfics blaus, mapes i
  retícules magenta i cian (A-); vidre amb reflexos (A-). L'operador llegeix
  la pluja: decoratiu, sense traducció a la pantalla (I).
- **S4 nmap de la Trinity (Reloaded, 2003)** (provisional, A-/B): text
  monoespaiat verd blavós (~#40b0a0–#60d0c0) sobre negre en una finestra de
  marc fi (A-); estructura: escaneig nmap amb el port SSH obert, ordre que
  reinicia la contrasenya de root, ssh com a root amb finestra petita de
  contrasenya, ordre per apagar nodes amb avís (y/n), «access granted» en
  finestra gran de marc doble, llista de nodes offline i esquema de xarxa
  (A-). Ordres unix reals (nmap 2.54BETA25, ssh — B) amb noms i paràmetres
  propis del tribut (I); finestres emergents amb barra de títol i dos
  quadradets (A-).

Tecles: `F1`-`F4` pestanyes (chrome); només S4 respon al teclat (ordres
unix). El botó «obertura» és chrome. El ratolí no respon fora del chrome: a
la pel·lícula no es veu cap cursor (A-).

Prova: `node matrix/test.js` (stub DOM: pluja, obertura, pestanyes,
escriptura automàtica, nau i ordres de S4).
Captures: `node matrix/capture.js <out.png> <estat>` (Chrome headless via
CDP; estats `s1`, `s1-title`, `s2`, `s3`, `s4-scan`, `s4-granted`,
`s4-schema`, `collection`).

Provisional a MATRIX:

- colors: el cap i la cua de la pluja, el verd del terminal i el verd
  blavós de S4 són del dossier (A-); els valors exactes, el blau dels
  gràfics i les retícules magenta/cian són de treball (I) a
  `matrix/style.css`;
- tipografia: el dossier té Buit; la monoespaiada de terminal i els glifs
  dibuixats a mà són inferència (I);
- ritmes: velocitat de la pluja, canvi de caràcters, velocitat d'escriptura,
  el tall a primer pla i les durades de finestres són provisionals (I);
- noms i textos de pantalla: propis del tribut; no es copien les frases
  conegudes de la pel·lícula; l'estructura del nmap es descriu, no es
  transcriu, del dossier (A-/B);
- no construït: el zoom dins d'un caràcter de l'obertura (I, per comprovar
  amb la pel·lícula) i el so.

## LYRA — Homenatge a Star Trek TNG (1987–94)

Base: dossier del Researcher `star-trek-tng-lcars.md` (etiquetes A-/B/C/I,
revisat 2027-01-26). Avís del dossier: el disseny de pantalles de la
sèrie és protegit activament per CBS, per això el tribut porta **nom
propi (LYRA), paleta pròpia, formes de marc dibuixades de nou i textos
propis**: no es fan servir el nom protegit, la silueta dels colzes de
la sèrie ni la paleta mesurada als fotogrames.

Quatre tipus de pantalla com a vistes separables (pestanyes `F1`-`F4` i
clics són chrome):

- **V1 consola tàctil plana**: superfície inclinada plena de botons
  rectangulars arrodonits en la paleta pròpia, amb grups separats per
  barres de color; cap tecla física, s'hi toca amb els dits o el
  ratolí (A- 1:12–1:19, 3:29). Cada toc emet un pitet curt (I),
  il·lumina el bloc i escriu l'estat («TOC: …»).
- **V2 panell mural de dades**: columnes de barres arrodonides, files
  de xifres petites en verd o blanc (A- 2:31–2:55), finestres petites
  de text a les cantonades i marcs de corba dibuixats de nou (arcs de
  questó amb cap rodó i buits, no els colzes de la sèrie).
- **V3 esquema de la nau**: panell molt ample amb un tall lateral en
  línies blau clar sobre negre i etiquetes petites (A- 2:22–3:26); el
  traç és una nau dibuixada per al tribut (I), no la de la sèrie.
- **V4 taula de situació**: taula horitzontal amb gràfics il·luminats
  (barres i arc, colors plans sense ombres) i un terminal vertical
  petit al costat (A- 1:49–1:58); tocar un gràfic advanceix la lectura
  d'escaneig.

Tecles: només `F1`-`F4` (chrome). La interfície és tàctil: no hi ha
ordres de teclat dins les vistes (A-: els actors toquen i el resultat
el diu el diàleg o un altre pla).

Prova: `node star-trek/test.js` (stub DOM: tocs a la consola i la
taula, pitets amb commutador, pestanyes, construcció dels panells).
Captures: `node star-trek/capture.js <out.png> <estat>` (Chrome
headless via CDP; estats `v1`, `v1-touch`, `v2`, `v3`, `v4`,
`collection`).

Provisional a LYRA:

- paleta: 5 pastels càlids i freds de treball (`:root` a
  `star-trek/style.css`); la paleta mesurada als fotogrames del
  dossier és de la sèrie i no s'usa;
- tipografia: el dossier té Buit (el nom de la font no es coneix);
  Barlow Condensed és el substitut web triat aquí (I);
- so: pitets quadrats curts (I, no analitzats al dossier), amb
  commutador al chrome;
- disposicions i densitats: provisionals (I); la majoria de panells
  són estàtics per disseny (B: Okuda, panells quasi estàtics);
- textos de pantalla: propis del tribut; no es transcriu cap text de
  pantalla de la sèrie.

## ONA — Homenatge a Her (2013)

Base: dossier del Researcher `her-2013.md` (etiquetes A-/B/C/I,
revisat 2027-01-26). La recomanació del dossier és un tribut amb
**nom, logotip i paleta propis**: el traç ondulat i la marca «OS1»
són elements identificatius de la pel·lícula, així que el traç es
dibuixa de nou (la checklist demana dibuix propi, no el traç
d'OS1) i la marca no s'usa.

Tres tipus de pantalla com a vistes separables (pestanyes `F1`-`F3`,
replay de veu i commutador de so són chrome; la pantalla no respon a
cap entrada: la interacció és per veu, A-):

- **V1 pantalla d'instal·lació**: rectangle vermell-taronja pla
  centrat sobre un marge crema ample, un sol traç blanc ondulat que
  es mou com una cinta i respira, escala petita d'icones de contorn
  a la cantonada de sota a l'esquerra (la primera, vermella; A-
  1:14–1:26) i cap text a la pantalla (A- 0:04–1:10).
- **V2 pantalla de repòs**: pantalla càlida quasi buida amb un sol
  element que respira (el traç en repòs, més lent i menys ample);
  extrapolació del tribut: el dossier té Buit per al que es mostra
  després de la instal·lació.
- **V3 instal·lació per veu (simulada)**: veu neutra que fa tres
  preguntes curtes i personals (sociabilitat, veu d'home o de dona,
  relació amb la mare: descripcions d'A-, no transcripcions), talla
  les respostes abans qu acabin i demana que s'esperi; al final el
  traç es tanca en cercle, les icones pugen una a una i el rectangle
  s'esvaeix deixa la pantalla crema (A- 1:14–1:26). Cap cara ni
  avatar: l'assistent és només veu (A-/C); els subtitols simulen la
  veu amb text (I, provisional).

Prova: `node her/test.js` (stub DOM: navegació per pestanyes, respir
del traç, escala d'icones, seqüència de veu amb talls, tancament en
cercle, esvaeix del rectangle i xilo amb commutador).
Captures: `node her/capture.js <out.png> <estat>` (Chrome headless
via CDP; estats `v1`, `v2`, `v3`, `v3-q`, `v3-cut`, `v3-circle`,
`v3-done`, `collection`).

Provisional a ONA:

- paleta: família càlida pròpia (`:root` a `her/style.css`); no es
  copien els valors mesurats als fotogrames del dossier (I);
- tipografia: el dossier té Buit (cap font documentada); Quicksand
  és el substitut web triat aquí (I); la pantalla no mostra text (A-);
- veu: simulada amb text; subtitols i preguntes són paràfrasis
  propies (el diàleg de la pel·lícula no es transcriu; I);
- so: xilos suaus al final de la càrrega (I, no analitzats), amb
  commutador al chrome;
- ritmes de la seqüència i velocitat de teclat: provisionals (I).

## VIDRE — Homenatge a Minority Report (2002)

Base: dossier del Researcher `minority-report-2002.md` (etiquetes
A/A-/B/C/I, revisat 2027-01-26). La recomanació del dossier és un
homenatge amb **nom, dades i textos propis**: el patró útil per a una
web és el d'interacció (finestres sense marc que es poden arrossegar,
ampliar, girar i apartar amb gestos sobre una superfície fosca
translúcida amb una franja de dades a dalt), però no es copien noms ni
textos de pantalla de la pel·lícula. La pantalla de vidre es va afegir
en postproducció (B, MIT News), per això l'aspecte es reconstrueix
dels clips, no es mesura.

Tres tipus de pantalla com a vistes separables (pestanyes `F1`-`F3` i
clics són chrome):

- **V1 pantalla de visió**: vidre transparent i corbada gran com una
  paret (simulada amb perspectiva CSS), fragments de visió en gris i
  blanc sense marc i amb les vores difuminades que suren a
  profunditats diferents (paral·laxi i desenfoc per profunditat),
  franja fina de xifres petites a la vora de dalt amb rellotge;
  fitxes de persones, llistes de cerca i plànols suren com a
  fragments (A-).
- **V2 interacció per gestos** (simulada amb ratolí o tàctil): mà
  oberta (clic) atura i reprèn; arrossegar agafa i mou; escombrada
  ràpida aparta (el fragment surt volanant); roda o pinça de dos dits
  amplia; gir de canell amb dos dits gira. Cap cursor (A-):
  `cursor: none` al vidre.
- **V3 panell de dades**: llista de cerca per àrea, quatre fitxes de
  persones amb foto redibuixada, plànol de carrer amb parcela i plànol
  de casa, i regle de coordenades a sota (A-; les dades són del
  tribut).

Interacció: només gestos dins del vidre i pestanyes de chrome; les
entrades no documentades no reben resposta. `window.VIDRE.*` són
hooks d'inspecció de fake-os.

Prova: `node minority-report/test.js` (stub DOM: navegació, deriva per
profunditats, mà oberta que atura, arrossegament, escombrada, roda,
gir de canell i panell de dades).
Captures: `node minority-report/capture.js <out.png> <estat>` (Chrome
headless via CDP; estats `v1`, `v2`, `v2-drag`, `v3`, `collection`).

Provisional a VIDRE:

- paleta: els extrems de fons (#000–#181818), imatges
  (#909090–#c0c0c0) i llums (#78a0c0–#d8f0f0) són mostres del
  dossier (A-); els valors exactes són de treball (I) a
  `minority-report/style.css`;
- tipografia: el dossier té Buit; la pila monoestreta és el substitut
  web triat aquí (I);
- corba: la pantalla era vidre afegit en postproducció (B); la
  simulació CSS (perspectiva i foscor laterals) no és mesurada (I);
- ritme de la deriva, disposicions dels fragments i llindars dels
  gestos (clic < 400 ms, escombrada > 0.0012 frac/ms): no
  documentats, provisionals (I);
- dades i textos (noms, adreces, xifres, rellotge): propis del
  tribut; no es transcriu cap diàleg ni text de pantalla de la
  pel·lícula;
- no construït: els precogs a la piscina, la bola de fusta amb el
  nom, el so; el cursor no hi és per disseny (A-).
