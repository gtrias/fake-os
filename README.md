# fake-os

Col·lecció web **client-side only** (Cloudflare Pages) de sistemes
operatius ficticis de pel·lícules. Sense backend, sense build step:
HTML/CSS/JS estàtic, servit tal qual.

## Col·lecció

| Codi | Sistema | Estat |
|---|---|---|
| S2 | Terminal SGI / IRIX — *Jurassic Park* (1993) | `s2/` — disponible |
| S1 | NEDRYLAND — *Jurassic Park* (1993) | `s1/` — disponible |

## Estructura

```
index.html      Pàgina de col·lecció (entrades S2 i S1)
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
```

## Executar localment

```sh
python3 -m http.server 8000
# http://localhost:8000/        col·lecció
# http://localhost:8000/s2/     terminal SGI
# http://localhost:8000/s1/     interfície NEDRYLAND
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
