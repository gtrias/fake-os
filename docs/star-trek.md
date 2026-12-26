# LYRA — Star Trek: The Next Generation (1987–94)

## Intent

Reproduir la interfície LCARS de Star Trek: The Next Generation com a homenatge amb nom, formes, paleta i textos propis. El dossier de referència és a `memory/research/star-trek-tng-lcars.md`. Les captures de referència són a `refs/star-trek/`.

**Nota important:** LCARS és un disseny protegit activament per CBS. Aquest tribut és un homenatge que agafa els principis (fons negre, blocs plans, tipus estret, poca animació) però no la silueta de colzes ni la paleta exactes, ni el nom «LCARS».

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduir els quatre tipus de pantalla documentats: consola tàctil plana, panell mural de dades, esquema de la nau, taula de situació.
- Crear una paleta pròpia de 5 colors pastel (beix, taronja pàl·lid, blau lavanda, lila fosc, verd).
- Implementar la interacció tàctil amb pitets curts provisionals.
- Marcar com a provisional tot el que no surt a cap captura o font.

**Non-goals:**
- No copiar la silueta exacta dels colzes de LCARS.
- No copiar la paleta exacta de TNG.
- No utilitzar el nom «LCARS» (el tribut es diu LYRA).
- No reproduir el so dels pitets (no analitzat).

**Anti-goals:**
- No inventar textos o formes que no segueixin els principis del dossier.
- No copiar textos de la sèrie sense font verificada.

## Com està fet

**Estructura:**
```
star-trek/
├── index.html    # Estructura HTML amb les quatre vistes separables
├── style.css     # Estils amb variables CSS per colors (paleta pròpia)
├── app.js        # Lògica de la interacció tàctil, navegació
├── test.js       # Proves DOM stub
└── capture.js    # Script de captures CDP
```

**Decisions de motor:**
- La consola tàctil plana (S1) es genera amb botons rectangulars arrodonits en la paleta pròpia.
- El panell mural de dades (S2) té columnes de barres arrodonides i formes en «colze» dibuixades de nou.
- L'esquema de la nau (S3) es genera amb línies blau clar sobre negre (dibuix propi, no la de TNG).
- La taula de situació (S4) té gràfics il·luminats i un petit terminal vertical.

**Execució dels tests:**
```bash
node star-trek/test.js
```

## Referències visuals

- **Vista live:** `http://localhost:8123/star-trek/` (dev service) o `https://fake-os.dev.genar.me/star-trek/`
- **Captures de referència:** `refs/star-trek/` (fotogrames extrets del clip DA del dossier)
- **Comparacions:** `star-trek/compare/` (montatges per pantalla)

## Fonts

- Dossier: `memory/research/star-trek-tng-lcars.md`
- Clips: DA (Innovative Lifeform, «Star Trek: TNG - Data Utilizes His Andriodic Abilities to Seize Control of the Enterprise»)
- Crèdits: Michael Okuda, artista escenogràfic de TNG des del 1987
- Etiquetes: A- = vist en fotograma sense minut; B = Michael Okuda; C = tercers; I = inferència
