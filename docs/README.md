# Documentació de la col·lecció fake-os

Aquesta documentació descriu com s'han construït els sistemes operatius ficticis de la col·lecció fake-os, basant-se en els dossiers de recerca de Researcher i les captures de referència de les pel·lícules i sèries.

## Estructura de la documentació

Cada sistema té un post de documentació amb la següent estructura:

- **Intent**: Què reprodueix i des d'on (dossier, fotogrames de referència).
- **Goals / Non-goals / Anti-goals**: Abast de la versió web; què NO respon, què és inferència vs font.
- **Com està fet**: Estructura de carpetes, decisions de motor, com executar els tests.
- **Referències visuals**: Enllaç a la vista live + captures.
- **Fonts**: Dossier, clips, crèdits, etiquetes.

## Posts disponibles

### Jurassic Park (1993)

- [S2 — Terminal SGI](s2-sgi-terminal.md): El terminal IRIX que apareix a la taula de Nedry.
- [S1 — NEDRYLAND](s1-nedryland.md): La interfície Macintosh que usa Nedry per controlar les tanques.

### WarGames (1983)

- [WOPR](wopr.md): El sistema d'operacions de defensa que simula guerres nuclears.

### Alien (1979)

- [MU/TH/UR 6000](alien.md): L'ordinador de la nau Nostromo.

### Tron: Legacy (2010)

- [ENCOM OS](tron.md): Les interfícies de la corporació ENCOM.

### Blade Runner (1982)

- [Esper](blade-runner.md): La màquina d'ampliació fotogràfica amb reconeixement de veu.

### Hackers (1995)

- [Gibson](hackers.md): La visualització 3D de l'estructura de fitxers i xarxes.

### The Matrix (1999) i The Matrix Reloaded (2003)

- [The Matrix](matrix.md): La pluja de codi, el terminal verd, les consoles de la nau i el nmap.

### Star Trek: The Next Generation (1987–94)

- [LYRA](star-trek.md): Homenatge a LCARS amb nom, formes, paleta i textos propis.

### Her (2013)

- [ONA](her.md): Homenatge a OS1 amb nom, logotip i paleta propis.

### Minority Report (2002)

- [VIDRE](minority-report.md): Homenatge a Precrime amb patró d'interacció per gestos.

## Metodologia

Tots els tributs segueixen la mateixa metodologia:

1. **Dossier de recerca**: Researcher investiga la pel·lícula/sèrie i crea un dossier amb etiquetes A/A-/B/C/I (vist en captura amb minut / sense minut / material de producció / tercers / inferència).
2. **Captures de referència**: Es descarreguen fotogrames dels clips de YouTube llistats al dossier.
3. **Construcció**: Es construeix la interfície client-side only (HTML/CSS/JS estàtic) seguint els principis del dossier.
4. **Comparacions**: Es generen captures de comparació contra els fotogrames de referència.
5. **Documentació**: Es crea un post de documentació seguint la plantilla Intent/Goals/Non-goals.

## Notes importants

- **Protecció de dissenys**: Alguns dissenys (com LCARS) són protegits activament. En aquests casos, els tributs són homenatges amb nom, formes, paleta i textos propis, no còpies.
- **Textos de pel·lícules**: No es copien textos de pel·lícules sense font verificada. Només es fan servir els literals del dossier o textos propis.
- **Provisional**: Tot el que no surt a cap captura o font es marca com a provisional i es documenta al post.
