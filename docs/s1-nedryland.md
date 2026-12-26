# NEDRYLAND — Jurassic Park (1993)

## Intent

Reproduir la interfície Macintosh NEDRYLAND que apareix a Jurassic Park (1993), el sistema que usa Nedry per controlar les tanques del parc. El dossier de referència és a `memory/research/so-jurassic-park-1993.md` (secció «S1: composició» i «S1: textos literals»). Les captures de referència són a `refs/s1/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduir la carcassa completa: barra de menús Mac, dues columnes, banda de títol groga amb LEVEL, barra SCREEN, pestanyes VEHICLE/TOUR/POWER/TIME, botonera de 2 files, llista GLITCHES amb pastilles CLEAR/CHECK/FAILED i barra SYS ICONS.
- Implementar el plànol amb vuit portes com a vista principal, amb estats UNLOCKED/SECURED/REBOOTING/SYSTEM SECURED/STOPPED.
- Marcar com a provisional tot el que no surt a cap captura o font.

**Non-goals:**
- No construir les vistes Tour/Paddocks (buits al dossier).
- No construir la pantalla MPW amb EXECUTE ? (buida al dossier).
- No construir S5 Nedry animat (buida al dossier).

**Anti-goals:**
- No inventar textos o comandes que no surten a cap captura o font.
- No copiar textos de la pel·lícula sense font verificada.

## Com està fet

**Estructura:**
```
s1/
├── index.html    # Estructura HTML amb la carcassa completa
├── style.css     # Estils amb variables CSS per colors i dimensions
├── app.js        # Lògica dels estats, transicions, controls decoratius
└── test.js       # Proves DOM stub
```

**Decisions de motor:**
- Els estats es gestionen amb una màquina d'estats simple (UNLOCKED → SECURED → marc SYSTEM SECURED).
- Les transicions tenen durades provisionals (la pel·lícula només diu que les portes passen d'UNLOCKED a SECURED en menys de 6 segons).
- Els controls decoratius (pestanyes, botons, SYS ICONS) no tenen listeners, com a la pel·lícula.
- El plànol es genera amb SVG per simular les vuit portes i les seves posicions.

**Execució dels tests:**
```bash
node s1/test.js
```

## Referències visuals

- **Vista live:** `http://localhost:8123/s1/` (dev service) o `https://fake-os.dev.genar.me/s1/`
- **Captures de referència:** `refs/s1/` (10 captures dels dossiers)
- **Comparacions:** `s1/compare/` (montatges per estat)

## Fonts

- Dossier: `memory/research/so-jurassic-park-1993.md` (seccions «S1: composició», «S1: textos literals», «S1 per construir»)
- Captures: Fabien Sanglard, scifiinterfaces.com, archive.irixnet.org
- Etiquetes: A = vist en captura amb minut; A- = sense minut; C = tercers; I = inferència
