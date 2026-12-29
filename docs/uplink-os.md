# DETOUR — homage to the gateway of Uplink (2001)

## Intent

Rebuild how the desktop of Uplink works: a map with a route of stops, a door
with a code lock, programs that are dropped on their target, and a trace that
walks back along the route. Places, colours, the map and the times of the lock
are measured on frames. The reference dossier is `memory/research/uplink-os.md`.
The frames are in `refs/uplink-os/`.

It is a homage, not a copy. The name, the agency, the machines, the people, the
programs, the prices, the icons and all texts are the tribute's own. The name
is the longer way round, which is how you go to every machine.

## Goals / Non-goals / Anti-goals

**Goals:** S1 to S7 of the dossier: desktop, map, connection and door, pages of
the machines, messages and errands, start, cypher. The visitor can play an
evening from the first errand to the last.

**Non-goals (not built):**

- Stock exchange, console, news, ranking and the chat with other hackers.
- The later map with bright outlines. The older one is on the official stills.
- Choice of a town for the gateway, and the code card of the box.

**Anti-goals:**

- No name, company, text, logo, picture or sound of the game in the interface. `test.js` looks for the names.
- No frame of the game on the site: only links to the sources.
- No real address. The machines use the ranges reserved for documentation (RFC 5737).
- Everybody in it is an adult.

## How to use it

1. **Next**, at the bottom, always says what comes next. `N` goes to that control, and `Enter` presses it. With no name you begin as guest.
2. Errand House has the errands, the programs and the parts. You start with 650 credits.
3. The small map opens the big one (`M`). Click the machine you want to reach and the stops on the way.
4. The large icon opens the programs (`P`). Take one and drop it on its target. `Esc` puts it away.
5. `<` and `>` beside a running program give it less or more of the processor.
6. Sweep the log, then press Disconnect (`D`).

`Tab` goes round inside the desktop, in reading order. `Shift+Tab` before the first
control leads out to the bar of the site.

| Program | Drop it on | Time alone |
|---|---|---|
| Code_Spinner | the Code field | 17.5 s for 8 letters, measured |
| Cypher_Comb | the screen of figures | 20 s |
| Proxy_Sleeper | the proxy, in the analyser or under Security | 9 s |
| File_Fetcher | a file, then a place in memory | 2 s a block |
| File_Eraser | a file | 1.5 s a block |
| Log_Broom | a line of the log | 3.5 s |
| Trace_Watch, Map_Shadow | nothing: they show the trace | – |

## How it's built

```
uplink-os/
├── index.html    the bar of the site and the fixed parts of the desktop
├── style.css     a plane of 640 x 480 units; under 800 px, one column
├── texts.js      machines, programs, errands, letters
├── game.js       the rules: route, programs, trace, logs, money. No page
├── app.js        turns the state into HTML, and paints what moves
├── art.js        icons, monitors, portrait, painted map
├── land.js       coastline, written by worldmap.py
├── fonts.css     lettering, written by lettering.py
├── test.js       rules, whole evenings, and the page in one Chrome
├── capture.js    captures for the comparisons, and a visit by keyboard
└── compare/      each frame next to the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests.

**Measuring.** The frames are direct captures, so there is no perspective to
correct. The stills are 640 × 480 and 1024 × 768 with the same layout, so all places are
in units of the first. At 1024 the letters of the game are smaller against the
rest than at 640; the tribute follows 1024.

**The map.** `worldmap.py` was fitted on the still of 640 × 480: its land was taken as
a mask, and the public-domain coastline of Natural Earth was laid over it with
three projections. Robinson, 1.755 px a degree, middle at 2.5° W, covers 82% of the union
of both. Equirectangular covers 71%. The rest is mostly small islands and the soft edge.

**One clock.** `game.js` moves only with `step(seconds)`. Tests and captures stop
the desktop's clock and move it by hand. When nothing runs, one timer a second
moves the clock. In pause there is none.

```bash
node uplink-os/test.js              # about 5 s of CPU; --rules for the part without a page
node uplink-os/capture.js <out-dir> [state ... | --play]
```

## What the frames add to the dossier

- **The ten arrows beside the old map are not arrows.** They are the crosses of the list of machines, half covered by the map. Other frames have the same crosses at the same places, 15 px apart. Here they show in the same way.
- **The bar under “CPU usage” is the share, not the progress.** It stands under a ruler from 0 to 100. In the main still both programs have 44%, and a program alone fills the bar. The colour goes from green over cyan to blue while the work advances.
- **The cypher has 14 rows, not 19.** Thirty columns.
- **The lock** was read again at 4 frames a second: 2.5, 4.75, 7, 9, 11, 13.25, 15.25 and 17.5 s.
- **Texts are written at about 35 letters a second,** read at 8 frames a second between 8 and 13 s.

## The trace

A monitored machine starts it when a program attacks, or when you log in with a code
you already know. It needs the seconds of the machine plus those of every stop.
Lighthouses hold 40, a directory 12. A stop used in one errand holds half in the
next, so the best route changes every time. Your line carries four stops, or
seven with a part from the shop.

If it arrives: the line is cut, 400 credits, one mark, and the machine changes
its code. If you leave lines in a log, somebody needs 40 s and 15 s a stop to
walk back; you can return and sweep them before that. Three marks close the
gateway. Then the last errand can be taken again.

What is bought can be given back at the same price, half of the pay can be asked
in advance, and an errand can be abandoned. So there is no state without a way out.

## Motion, sound and small screens

With `prefers-reduced-motion` the first connection and the loading are skipped, menus do not slide,
the lock shows dots instead of spinning letters, and the trace box does not flash.

Sound is synthesised here and off by default. The dossier has no data on the original sounds.

Under 800 px the parts stand one under the other, the map becomes a picture
with a list of machines, and the programs, the trace and the line Next stay at the bottom.

## Provisional

- The pace of the trace, its beeps, and what the second number of the trace box means.
- What happens when you are caught, and the walk along the logs.
- The movement of the cypher.
- The lettering. Drawn after the shapes in the frames, not identified.
- The analyser belongs to the desktop here. In the game it is bought.

## Visual references

- **Live view:** [fiction-os.genar.me/uplink-os](https://fiction-os.genar.me/uplink-os/)
- **Reference frames:** `refs/uplink-os/`
- **Comparisons:** `uplink-os/compare/`

## Sources

robots.txt read on 2026-12-29: store.steampowered.com, upload.wikimedia.org,
archive.org and raw.githubusercontent.com do not refuse these paths. The image hosts of Steam and GOG have none (404).

- `st_*`: Steam, <https://store.steampowered.com/app/1510/>
- `gog_*`: GOG, <https://www.gog.com/en/game/uplink_hacker_elite>
- `wp_code`: Wikipedia, <https://en.wikipedia.org/wiki/Uplink_(video_game)>
- `sr_*`: single frames of a recording by its own player, <https://archive.org/details/Uplink_SS_2012>; the number is the second
- Coastline: Natural Earth 1:110m, public domain, <https://www.naturalearthdata.com/>
