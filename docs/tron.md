# ENCOM OS — Tron: Legacy (2010)

## Intent

Reproduir les interfícies ENCOM que apareixen a Tron: Legacy (2010), el sistema operatiu de la corporació ENCOM. El dossier de referència és a `memory/research/tron-legacy-2010.md`. Les captures de referència són a `refs/tron/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduir les quatre interfícies documentades: S1 (mur de la sala de juntes), S2 (taula de llum tàctil amb terminal emacs eshell), S3 (tauleta d'OS12 i mòbil), S4 (terminal de l'oficina amagada d'en Flynn, «SolarOS 4.0.1»).
- Implementar la sessió Unix de S4 amb ordres reals (`ps`, `grep`, `kill`, `top`, `iostat`).
- Marcar com a provisional tot el que no surt a cap captura o font.

**Non-goals:**
- No construir la consola per accedir als sistemes de Rinzler (no existeix a la pel·lícula; Rinzler és un programa de dins de la Grid).
- No implementar la projecció de la sala de juntes en directe (només la interfície).
- No reproduir el so del sistema.

**Anti-goals:**
- No inventar textos o ordres que no surten a cap captura o font.
- No copiar textos de la pel·lícula sense font verificada.

## Com està fet

**Estructura:**
```
tron/
├── index.html    # Estructura HTML amb les quatre vistes separables
├── style.css     # Estils amb variables CSS per colors (blau fosc, groc, cian)
├── app.js        # Lògica del terminal eshell, sessió Unix, comptes enrere
├── test.js       # Proves DOM stub
└── capture.js    # Script de captures CDP
```

**Decisions de motor:**
- El mur de la sala de juntes (S1) es genera amb indicadors, globus, borsa i compte enrere mm:ss:cc.
- La taula de llum (S2) té un teclat dibuixat i un lector d'empremtes, amb terminal eshell interactiu.
- La sessió Unix de S4 usa ordres reals i mostra panells top/iostat.
- Els colors segueixen el dossier: fons #000000–#000810, línies blau gris #7090b0–#a0c0d0, accents grocs.

**Execució dels tests:**
```bash
node tron/test.js
```

## Referències visuals

- **Vista live:** `http://localhost:8123/tron/` (dev service) o `https://fake-os.dev.genar.me/tron/`
- **Captures de referència:** `refs/tron/` (11 fotogrames del clip HK del dossier)
- **Comparacions:** `tron/compare/` (montatges per pantalla)

## Fonts

- Dossier: `memory/research/tron-legacy-2010.md`
- Clips: HK (11 fotogrames)
- Crèdits: GMUNK, Sargeant, Lewandowski i Nimoy a Digital Domain
- Etiquetes: A- = vist en fotograma sense minut; C = tercers; I = inferència
