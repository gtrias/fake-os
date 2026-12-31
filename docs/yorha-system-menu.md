# TWILL — tribute to the system menu of NieR:Automata (2017)

## Intent

TWILL (a strong cloth with slanted lines) rebuilds the system menu of *NieR:Automata* and the screens around it: the chips, the start-up check, the display, the hacking game and the faults. It is a homage: the layout, the proportions, the colours and the times come from frames; the name, the machine, the people, the place, the icons, the shapes and the texts are its own.

## Goals

- The menu first, and best: seven tabs measured on 1080p stills, and an opening measured on a 60 fps clip.
- A machine to look after, with a story in its archive: read, make room, undo three knots, close the net.
- Choices that cost something: every part that comes back pushes something else out of the column, and the next knot feels it.
- An end that can be chosen: the operating chip comes out after a warning, and goes back in with one key.

## Non-goals

- No names, emblem, phrases, characters, icons, sounds or music of the game.
- No transport screen, crossed shortcut menu, title screen or board for the voice, although there are frames of them.
- No terminals of the base and no QUESTS list as in the game: there is no permitted frame that shows them well.

## How it's built

| File | What it holds |
|---|---|
| `core.js` | chips, budget, stores, archive and duties, without a page |
| `knots.js` | the knot game, without a page; time moves only through `step()` |
| `knotview.js` | the board in perspective, with the corners measured on the recording |
| `scene.js` | the orchard, Tack, the map, the pictures, the icons and the cut in triangles |
| `app.js` | screens, menu, opening, start-up, controls, sound |
| `fonts.css` | Zen Kaku Gothic New, a subset, embedded |

- **One unit.** `--u` is one pixel of a 1920 × 1080 frame, so every place in `style.css` is the measured number.
- **The cut.** The 162 triangles are a `clip-path` over the menu itself. The same path opens it and closes it.
- **The torn menu.** An SVG filter moves the red channel one way and the other two the other way, more towards the edges.
- **The visit is kept** in `localStorage`, only in the browser. "Begin from nothing" forgets it.
- **`prefers-reduced-motion`:** no cut, no letters that settle, no shaking and no moving outside; start-up shows its 18 lines at once and waits. The knots still move, because they are the game.
- **Narrow screens:** the panels stack, the column of chips goes first, the help bar stays at the foot, and the camera of a knot follows the needle.

**Controls:**

| Action | Key | Pointer |
|---|---|---|
| Screens | `F1` … `F4` | the bar |
| Skip the start-up | `Enter` | the button |
| Change tab | `←` `→` or `A` `D` | the tab |
| Go into a list, move, choose | `↓` `↑` or `S` `W`, `Enter` | the row |
| Back, and then close the menu | `Esc` | "Back" in the help bar |
| Move in a knot | arrows or `W` `A` `S` `D` | the pointer, or a drag anywhere |
| Stitch | hold `Space` | hold the button, or touch |
| Pause a knot | `Esc` or `P` | leave the window |
| Outside: talk, menu, net | `T` `M` `N` | buttons |
| A hole of the net | `1` … `5` | the hole |

The needle aims by itself at the nearest thing. Easy mending halves the cost of a hit, slows everything down, stops the clock and stitches by itself.

```bash
node yorha-system-menu/test.js
node yorha-system-menu/capture.js <out-dir> [state ...]   # "play" does only the whole visits
```

## Provisional

- The tab of duties, what follows a lost knot, and the end without the operating chip: no permitted frame shows them.
- How the column of chips moves when a chip goes in or out.
- That orange dots can be stopped: inferred from their colour.
- The lettering of the game: no primary source names it.
- All sounds: own synthesis. The audio of the game was not studied.

## Visual references

- **Live view:** [fiction-os.genar.me/yorha-system-menu](https://fiction-os.genar.me/yorha-system-menu/)
- **Reference frames:** `refs/yorha-system-menu/`
- **Comparisons:** `yorha-system-menu/compare/`

## Sources

- Dossier: `memory/research/yorha-system-menu.md`
- Frames `pg_*`: Hisayoshi Kijima, ["NieR:Automata UI design"](https://www.platinumgames.com/official-blog/article/9624), PlatinumGames blog, 2017
- Frames `iig_*`: [Interface In Game, NieR:Automata](https://interfaceingame.com/games/nierautomata/). `iig_use_<second>`, `iig_boss_<second>`, `iig_start_<second>` and `iig_weapons_<second>` are from its four clips.
- Frames `wl_p<part>_<second>`: World of Longplays, ["PS4 Longplay - NieR Automata (EU)"](https://archive.org/details/PS4_Longplay_NieR_Automata_EU), single frames of the original recording
- The robots.txt of the three sites allows all agents for these paths (read on 2026-12-29). Nothing was downloaded from YouTube.
- Labels: A- = seen in a frame; B = material or words of the studio; C = third parties; I = inference
