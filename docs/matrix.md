# The Matrix — The Matrix (1999) i The Matrix Reloaded (2003)

## Intent

Reproduir les interfícies que apareixen a The Matrix (1999) i The Matrix Reloaded (2003): la pluja de codi, el terminal verd, les consoles de la nau i el nmap de Trinity. El dossier de referència és a `memory/research/matrix-1999.md`. Les captures de referència són a `refs/matrix/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Reproduir les quatre vistes documentades: S1 (pluja de codi amb glifs dibuixats a mà i obertura al títol), S2 (terminal verd que s'escriu sol sense respondre a tecles), S3 (consola de la nau amb 15 monitors de tub), S4 (shell nmap/ssh amb finestres emergents i esquema de xarxa).
- Implementar el nmap de Reloaded amb ordres Unix reals i esquema de xarxa.
- Marcar com a provisional tot el que no surt a cap captura o font.

**Non-goals:**
- No copiar les frases conegudes de la pel·lícula («Wake up, Neo...», «Follow the white rabbit»).
- No construir el zoom de l'obertura (no construït).
- No reproduir el so del sistema.

**Anti-goals:**
- No inventar textos o glifs que no surten a cap captura o font.
- No copiar textos de la pel·lícula sense font verificada.

## Com està fet

**Estructura:**
```
matrix/
├── index.html    # Estructura HTML amb les quatre vistes separables
├── style.css     # Estils amb variables CSS per colors (verd fòsfor, negre)
├── app.js        # Lògica de la pluja, terminal, consoles, nmap
├── test.js       # Proves DOM stub
└── capture.js    # Script de captures CDP
```

**Decisions de motor:**
- La pluja de codi (S1) es genera amb glifs dibuixats a mà (katakana girats, xifres) que cauen amb cap brillant i cua verda.
- El terminal verd (S2) s'escriu sol sense respondre a tecles (com a la pel·lícula).
- La consola de la nau (S3) té 15 monitors de tub amb pluja i gràfics blaus/magenta.
- El nmap de Reloaded (S4) usa ordres Unix reals i mostra finestres emergents i esquema de xarxa.

**Execució dels tests:**
```bash
node matrix/test.js
```

## Referències visuals

- **Vista live:** `http://localhost:8123/matrix/` (dev service) o `https://fake-os.dev.genar.me/matrix/`
- **Captures de referència:** `refs/matrix/` (14 fotogrames extrets dels 5 clips del dossier)
- **Comparacions:** `matrix/compare/` (montatges per pantalla)

## Fonts

- Dossier: `memory/research/matrix-1999.md`
- Clips: 5 clips (The Matrix 1999 i The Matrix Reloaded 2003)
- Crèdits: pluja de codi dissenyada per Simon Whiteley
- Etiquetes: A- = vist en fotograma sense minut; C = tercers; I = inferència
