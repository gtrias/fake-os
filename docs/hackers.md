# Gibson — Hackers (1995)

## Intent

Reproduir la interfície Gibson que apareix a Hackers (1995), la visualització 3D de l'estructura de fitxers i xarxes. El dossier de referència és a `memory/research/hackers-1995.md`. Les captures de referència són a `refs/hackers/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduir les tres capes visuals documentades: S1 (ciutat de text amb torres de vidre blau i terra de placa de circuit lila), S2 (murs de dades verd/groc que passen a lila/vermell en atac), S3 (virus multimèdia dels 90 amb dibuixos, icones grosses i filferro vermell).
- Implementar el vol 2.5D entre les torres i la navegació per fitxers.
- Marcar com a provisional tot el que no surt a cap captura o font.

**Non-goals:**
- No copiar els textos de pantalla de la pel·lícula (el dossier només descriu el llenguatge visual).
- No implementar el control de moviment real (només simulació 2.5D).
- No reproduir el so del sistema.

**Anti-goals:**
- No inventar textos o icones que no surten a cap captura o font.
- No copiar textos de la pel·lícula sense font verificada (només «system command shell», «LAUNCHING» i «Da Vinci», autoritzats).

## Com està fet

**Estructura:**
```
hackers/
├── index.html    # Estructura HTML amb les tres vistes separables
├── style.css     # Estils amb variables CSS per colors (blau, lila, cian, magenta, groc)
├── app.js        # Lògica del vol 2.5D, navegació, atac, virus
├── test.js       # Proves DOM stub
└── capture.js    # Script de captures CDP
```

**Decisions de motor:**
- La ciutat de text (S1) es genera amb torres de vidre blau translúcides i terra de placa de circuit lila.
- El vol 2.5D es simula amb transformacions CSS i JavaScript.
- Els murs de dades (S2) canvien de color segons l'estat (verd/groc normal, lila/vermell atac).
- El virus multimèdia (S3) es genera amb icones grosses i filferro vermell.

**Execució dels tests:**
```bash
node hackers/test.js
```

## Referències visuals

- **Vista live:** `http://localhost:8123/hackers/` (dev service) o `https://fake-os.dev.genar.me/hackers/`
- **Captures de referència:** `refs/hackers/` (24 fotogrames extrets dels clips del dossier)
- **Comparacions:** `hackers/compare/` (montatges per pantalla)

## Fonts

- Dossier: `memory/research/hackers-1995.md`
- Clips: 2 clips de la pel·lícula (batalla final)
- Crèdits: gràfics de pantalla de Neville Brody, títols de Richard Morrison
- Etiquetes: A- = vist en fotograma sense minut; C = tercers; I = inferència
