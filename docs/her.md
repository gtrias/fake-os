# ONA — Her (2013)

## Intent

Reproduir la interfície OS1 d'Her (2013) com a homenatge amb nom, logotip i paleta propis. El dossier de referència és a `memory/research/her-2013.md`. Les captures de referència són a `refs/her/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduir els tres tipus de pantalla documentats: pantalla d'instal·lació (rectangle vermell-taronja pla centrat sobre marge crema, traç blanc ondulat que respira), pantalla de repòs (càlida quasi buida), instal·lació per veu simulada.
- Implementar la instal·lació per veu amb tres preguntes personals molt breus (com és de sociable, si vol una veu d'home o de dona, etc.).
- Marcar com a provisional tot el que no surt a cap captura o font.

**Non-goals:**
- No copiar el diàleg de la pel·lícula (el dossier només descriu el patró).
- No implementar la veu d'en Theodore (no construïda).
- No reproduir el so del sistema.

**Anti-goals:**
- No inventar textos o formes que no segueixin els principis del dossier.
- No copiar textos de la pel·lícula sense font verificada.
- No utilitzar el nom «OS1» (el tribut es diu ONA).

## Com està fet

**Estructura:**
```
her/
├── index.html    # Estructura HTML amb les tres vistes separables
├── style.css     # Estils amb variables CSS per colors (paleta càlida pròpia)
├── app.js        # Lògica de la instal·lació, traç que respira, preguntes
├── test.js       # Proves DOM stub
└── capture.js    # Script de captures CDP
```

**Decisions de motor:**
- La pantalla d'instal·lació (S1) es genera amb rectangle terracota pla centrat sobre marge crema.
- El traç ondulat es genera amb SVG i respira amb animacions CSS.
- La pantalla de repòs (S2) és càlida quasi buida, amb un sol element que respira.
- La instal·lació per veu (S3) es simula amb text i tres preguntes que tallen les respostes.

**Execució dels tests:**
```bash
node her/test.js
```

## Referències visuals

- **Vista live:** `http://localhost:8123/her/` (dev service) o `https://fake-os.dev.genar.me/her/`
- **Captures de referència:** `refs/her/` (fotogrames extrets dels clips IO del dossier)
- **Comparacions:** `her/compare/` (montatges per pantalla)

## Fonts

- Dossier: `memory/research/her-2013.md`
- Clips: IO (fotogrames de la instal·lació)
- Crèdits: Jonze (director), McFetridge i K.K. Barrett (sense verificar)
- Etiquetes: A- = vist en fotograma sense minut; C = tercers; I = inferència
