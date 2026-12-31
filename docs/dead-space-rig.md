# WICK — homage to the suit display of Dead Space (2008)

## Intent

Rebuild how the suit of the game shows things: a tube of light on the back, a ring on the shoulder, and a display
that hangs in the air and builds itself line by line. The reference dossier is `memory/research/dead-space-rig.md`.
The frames are in `refs/dead-space-rig/`.

It is a homage, not a copy. The name, the suit, the station, the people, the things, the texts, the letters, the
plan and the sounds are the tribute's own.

## Goals / Non-goals / Anti-goals

**Goals:** S1 of the dossier (the display) first: inventory, map, tasks and records. Then S2 (tube and ring), S3
(the call), S4 (the store) and, of S6, the plate of a thing and the plate of a task. A shift that a visitor can finish.

**Non-goals (not built):** S5, the upgrade bench, and of S6 the light that shows the way, the count of shots and the
door discs: no frame to measure.

**Anti-goals:**

- No name, person, text, logo, sound or suit of the game. `test.js` looks for the names.
- No frame of the game on the site: only links to the sources.
- Nothing gory, and nobody to shoot.

## How to use it

| Action | Keys | Press |
|---|---|---|
| What the plate in front says | `Enter` | the round button |
| Walk | `←` `→` | the names of the rooms |
| Pack, map | `I`, `M` | `Pack`, `Map` |
| Another screen | `Q` `E`, `Page Up` `Page Down` | the small tabs, the pills |
| Move, choose | arrows, `Enter` | the place; twice for its menu |
| Turn the map, zoom, paths | arrows, `+` `-`, `Enter` | drag, wheel |
| Supply window: lists, answer | `←` `→`, `Y` `N` | tabs, buttons |
| Back, close, hang up | `Esc` | `Exit` |

On a fresh visit the keyboard is on `Go on`. The first `Tab` goes to `Hang up`, never to the bar of the site.

## The shift

Three parts for one boiler, in four rooms in a row.

| Room | Part | What is in the way |
|---|---|---|
| Lock Room | flame glass | the pack is full: use or drop something |
| Supply Corner | spark lead, 320 chits | there are 180: sell something |
| Fan Passage | drive belt | a fan: half a ring holds it still for 25 s; the charger is free |
| Boiler Hall | | fit the three, light it |

- The tube is warmth, 0 to 100, in four lengths. A walk costs 12, or 6 with the second lining.
- Parts cannot be dropped or sold. A warmer that is not needed is not used up.
- Who is too cold and has no warmer can stamp their feet. Who has nothing left to sell gets the spark lead for what
  is in the pocket. `test.js` sends 60 careless visitors through.

## How it's built

```
dead-space-rig/
├── index.html    bar, room, wearer, call, plate, display, supply window
├── style.css     places in units of the frames: 1568 x 882, 10 units = 1rem
├── letters.css   the letters, two weights, drawn by art/letters.py
├── rules.js      pack, rooms, prices, warmth, ring. No page
├── plan.js       the map: boxes, turned and drawn from far to near, as SVG
├── app.js        pictures, order of the lights, keys, pointer, focus, sound, clock
├── img/          pictures drawn by art/render.py
├── art/          render.py (wearer, things, rooms, caller), letters.py
├── test.js       the rules without a browser, then the page in one Chrome
├── capture.js    captures, wide and at 360 px
└── compare/      each frame next to the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests. The two scripts in `art/` were used once;
they work from formulas and read no picture.

```bash
node dead-space-rig/test.js
node dead-space-rig/capture.js <out-dir> [state ...]
python3 dead-space-rig/compare/compare.py <out-dir>
python dead-space-rig/art/render.py <out-dir> [name ...]     # numpy, pillow
python dead-space-rig/art/letters.py <file.css>              # shapely, fonttools, brotli
```

There is one clock. It draws while the tube fills or the ring runs down, waits with one timer while something is
expected, and stops otherwise. A key ends an opening that is still going on.

## Measurements

From the frames, 1920 x 1080, given in units of 1/1568 of the width.

- **Plane of the display** (`ds_6_0_022`): vertical lines meet far below; the plane is smaller by 0.000154 per unit
  downwards. That is a turn of 8° seen from 904 units. Corrected this way, all plates are square.
- **Inventory:** places every 87 x 89.5; side columns 213 wide; plates 36 high; the middle column has a step of 9.
- **Store** (`ds_7_0_001`): fitted to four corners, 915 x 583 seen from 1374 units, turned -16.1° and -8.2°.
- **Opening**, at 10 pictures a second: the hexagon grows in 0.3 s, stays to 0.7 s and shrinks to 1 s; then the header;
  0.2 s later the lines, and the content in 0.4 s. Plates grow from the middle.
- **Another tab:** the content is gone at once, 0.2 s of nothing, header, content.
- **Closing**, at 15 pictures a second: 0.6 s. The dossier had this as unknown.
- **Text page:** about 30 letters a second. [INFERENCE] from frames 1/3 s apart.
- **Colours:** tube #5dd4ac, plates #2e3b42, warning #2f1504 to #52180a, tasks near #22a23c.

## Frames

All from [GVQwqME-SK0](https://www.youtube.com/watch?v=GVQwqME-SK0) (VideoGameCinema, chapter 1). They were cut on this
machine, with the permission of the owner, from seven short clips that start at 300, 763, 1204, 1274, 1676, 1728 and
1788 s, three pictures a second. `ds_6_0_022` is picture 22 of clip 6: 1728 + 21/3 = 1735 s.

| Frame | Second | Shows |
|---|---|---|
| `ds_6_0_022`, `ds_6_0_024` | 1735.0, 1735.7 | inventory; with its menu |
| `ds_4_0_017`, `ds_4_0_011`, `ds_4_0_007` | 1279.3, 1277.3, 1276.0 | menu and tabs; map; hexagon |
| `ds_6_0_008`, `ds_6_0_010`, `ds_6_0_012` | 1730.3, 1731.0, 1731.7 | hexagon; header alone; map |
| `ds_6_0_014`, `ds_6_0_017` | 1732.3, 1733.3 | mission; database |
| `ds_3_0_001`, `ds_3_0_007`, `ds_3_0_024` | 1204.0, 1206.0, 1211.7 | objective; hexagon over a thing; text page |
| `ds_6_0_006`, `ds_6_0_029` | 1729.7, 1737.3 | small window going out; plate of a thing |
| `ds_7_0_001`, `ds_7_0_013` | 1788.0, 1792.0 | store; back of the suit |
| `ds_5_0_017` | 1681.3 | call |
| `ds_1_0_028`, `ds_2_0_002` | 309.0, 763.3 | tube without ring; short tube |

## Decisions and provisional

- **Warmth, not health.** A tube that runs out needs a reason to look at it. Here the reason is the cold.
- **The full pack is the first thing to solve**, because that is what happens in the recording: the hand stops, the
  display opens, something goes, the hand takes.
- **Own suit:** a quilted coat, a round hood and belts. The ribs, the helmet and the plates of the game are not there.
- The task that is open is white. In the frame all lines are green, and the plan shows another task: green seems to
  mean done [INFERENCE].
- The blink of a tube that is nearly empty, the length of a full ring, prices, and what the tabs of the store do are
  provisional.
- The ring waits while the display is open.
- At 360 px the plates stay the same and stand closer together; tools and parts go below. Not from the game.

What still differs is listed in [the comparisons](../dead-space-rig/compare/README.md).
