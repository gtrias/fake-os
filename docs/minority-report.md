# VIDRE — Minority Report (2002)

## Intent

Reproduir la interfície Precrime de Minority Report (2002) com a homenatge amb patró d'interacció per gestos, pantalla de vidre transparent i corbada simulada, i paleta gris/blanc fred sobre negre amb accents cian. El dossier de referència és a `memory/research/minority-report-2002.md`. Les captures de referència són a `refs/minority-report/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduir els tres tipus de pantalla documentats: pantalla de visió (fragments de vídeo en gris i blanc que suren a diferents profunditats), interacció per gestos (simulada amb ratolí o tàctil), panell de dades (llistes de cerca, fitxes de persones, plànols de carrers).
- Implementar gestos amplis de director d'orquestra: aturar amb la mà oberta, apartar amb una escombrada, ampliar pinçant, girar el canell, agafar i arrossegar.
- Marcar com a provisional tot el que no surt a cap captura o font.

**Non-goals:**
- No copiar el diàleg de la pel·lícula (el dossier només descriu el patró).
- No construir les precogs a la piscina (no construïdes).
- No construir la bola de fusta (no construïda).
- No reproduir el so del sistema.

**Anti-goals:**
- No inventar textos o formes que no segueixin els principis del dossier.
- No copiar textos de la pel·lícula sense font verificada.
- No utilitzar el nom «Precrime» (el tribut es diu VIDRE).

## Com està fet

**Estructura:**
```
minority-report/
├── index.html    # Estructura HTML amb les tres vistes separables
├── style.css     # Estils amb variables CSS per colors (gris, blanc, cian, negre)
├── app.js        # Lògica de gestos, navegació, fragments que suren
├── test.js       # Proves DOM stub
└── capture.js    # Script de captures CDP
```

**Decisions de motor:**
- La pantalla de visió (S1) es genera amb fragments de vídeo en gris i blanc que suren a diferents profunditats (simulació CSS).
- La interacció per gestos (S2) es simula amb ratolí o tàctil (clic = aturar, drag = apartar, wheel = ampliar).
- El panell de dades (S3) té llistes de cerca, fitxes de persones i plànols de carrers dibuixats de nou.
- No hi ha cursor; tot és per gestos.

**Execució dels tests:**
```bash
node minority-report/test.js
```

## Referències visuals

- **Vista live:** `http://localhost:8123/minority-report/` (dev service) o `https://fake-os.dev.genar.me/minority-report/`
- **Captures de referència:** `refs/minority-report/` (23 fotogrames extrets dels dos clips del dossier)
- **Comparacions:** `minority-report/compare/` (montatges per pantalla)

## Fonts

- Dossier: `memory/research/minority-report-2002.md`
- Clips: 2 clips de la pel·lícula (PI)
- Crèdits: John Underkoffler (assessor de ciència, dissenyador de la interfície), Alex McDowell (disseny de producció)
- Etiquetes: A- = vist en fotograma sense minut; C = tercers; I = inferència
