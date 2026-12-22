# fake-os

Col·lecció web **client-side only** (Cloudflare Pages) de sistemes
operatius ficticis de pel·lícules. Sense backend, sense build step:
HTML/CSS/JS estàtic, servit tal qual.

## Col·lecció

| Codi | Sistema | Estat |
|---|---|---|
| S2 | Terminal SGI / IRIX — *Jurassic Park* (1993) | `s2/` — disponible |
| S1 | NEDRYLAND — *Jurassic Park* (1993) | Pròxim |

## Estructura

```
index.html      Pàgina de col·lecció (entrada S2, S1 marcat com a pròxim)
s2/
  index.html    Escriptori 4Dwm (fons puntejat, icones, gr_osview) + terminal
  style.css     Terminal blau #031640, Courier amb serifs, cursor de bloc verd
  app.js        Prompt `>`, historial, autocompletat (Tab), `access`, `status network`, `ping`
```

## Executar localment

```sh
python3 -m http.server 8000
# http://localhost:8000/        col·lecció
# http://localhost:8000/s2/     terminal SGI
```

## Comandes del terminal S2

Documentades al dossier del Researcher (etiquetes A/A-/C/I):

- `access secu…` — ordre vista a 0:59:48 (A). Resposta `PERMISSION DENIED`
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

## Afegir un nou sistema (S1 NEDRYLAND després)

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
  edició fixada. Fons puntejat 4Dwm: inferència I.
- gr_osview amb 4 CPU (la Crimson real en tenia 1); barres simulades.

La comanda `research` del terminal llista aquests punts.
