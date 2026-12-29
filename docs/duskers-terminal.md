# GRAPNEL — homage to the drone terminal of Duskers (2016)

## Intent

Homage to the terminal of *Duskers* (2016), by Misfits Attic, the studio of Tim
Keenan: a console where the player writes orders for four drones inside abandoned
ships. Reference dossier: `memory/research/duskers-terminal.md`. Frames:
`refs/duskers-terminal/`.

The dossier says that the name, the logo, the names of ships, systems and drones,
the texts, the signs, the typefaces and the sounds are protected. This one is
called **GRAPNEL** (a small anchor with hooks, thrown to catch and tow a wreck). Its wrecks, drones, plans, signs,
words, letters and beeps are our own. Composition, proportions, colours and the
syntax of the orders follow the game.

## Goals / Non-goals / Anti-goals

**Goals:**

| Screen | Dossier | Frame |
|---|---|---|
| Plan, console and four cards | S1 | site 2 (lossless), 6 and 8; Steam 4 |
| What a drone sees, and how the picture breaks | S2 | Steam 1, 5, 9 and 12; site 1; launch trailer 48.6 s; teaser 2, 45 to 58 s |
| Stars: universe, galaxy, system | S3 | Steam 11, site 4 |
| Drones before boarding | S4 | site 5, Steam 6 |
| Start-up, docking and report, as text | S5 | launch trailer 9 to 11 s; teaser 1, 22 s |

**Non-goals (not built):**

- The screens of modifications and of the exchange between two drones. The table
  of S4 changes and mends the drones instead.
- Radiation, traps, turrets, stealth, towing, probes, terminals inside the wreck,
  upgrades of the ship.
- A wall of cameras: the game has none.

**Anti-goals:**

- No name, text or sign of the game in the interface. `test.js` looks for them.
  The game is cited only here, on the sheet and in the data of the collection.
- No frame of the game on the site: only links to the source.
- It is not one more green terminal: each colour has a job.

## How to use it

| Action | Keyboard | Pointer |
|---|---|---|
| Open or close a door | `d3` | press the door |
| Send a drone | `navigate 1 r3` | press the drone, then the room |
| Use an upgrade | `gather`, `generator`, `motion 3`, `lure` | press it on the card |
| Any other order, or several | `d3; navigate 1 r5; gather` | keys above the console; doors, rooms and drones add their names |
| Finish a word, older orders | `Tab`, `↑` `↓` | — |
| Plan or drone | `Space` | `view` |
| Drive the drone | arrows, in its view | press the floor |
| Choose a drone | `1`–`4`, with an empty line | press its card |
| Big console, signs, whole plan | `F8`, `'`, `Home` | `Max`, —, `[ ]` |

The way through the first wreck: `a1` → `navigate 2 r2` → `generator` → `d1` →
`navigate 1 3 r3` → `gather 1` → `motion 3` → `d4`, wait until r5 is still, `d4`
→ fuel in r4, r7 and r8 → `navigate all r1` → `a1` → `exit`. The orange box gives
each step from what is true at that moment. There are other ways: a lure, or the
airlock `a2`, which empties r6 with everything in it.

## How it's built

```
duskers-terminal/
├── index.html    the screens and the console
├── style.css     positions, type and colours; one --u is one pixel of the frame
├── ship.js       the wreck and its rules: plans, drones, orders. No screen
├── view.js       signs, furniture, points, and the faults of the picture
├── app.js        plan, cards, console, stars, drones, text, keys, sound
├── letters.py    the three alphabets, as strokes; makes the .woff files
├── *.woff        the result, 9 kB in all
├── test.js       plays the rules, and the page on a DOM stub
├── capture.js    captures and real runs in headless Chrome
└── compare/      frames next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside the
folder. `letters.py` needs fontTools, and only to change a letter.

**The plan.** In site 2, a door is 43 px wide, and rooms are whole numbers of half
doors, one door apart. The plans use that half door as their unit (21.5 px at
1600 px). The first wreck is made by hand; the others grow from the airlock, room
by room, from a seed. `test.js` checks 400 of them: nothing overlaps, and three
fuel can be reached without entering a room where something lives.

**The points.** Each room is a cloud of points made once from its seed: beams on
every unit, a double line for the walls, furniture and cables. Only those in
front of the drone and near it are drawn, in four steps of brightness. The glow
is the light that falls on each cell of 16 px, spread to its neighbours and laid
over the points.

**The faults.** Order and length are those of the trailers: coloured copies; snow
for 0.23 s and black for 0.1 s; for a drone that stops, bands for 1.0 s and then
a card that lights and fades in 1.10, 0.77 and 0.60 s.

**Tests and captures:**

```bash
node duskers-terminal/test.js
node duskers-terminal/capture.js /tmp/grapnel          # all states
node duskers-terminal/capture.js --play /tmp/grapnel   # the whole way, with real keys and touches
```

## Motion and sound

With `prefers-reduced-motion` there is no snow, flicker, shake or fade: the
damaged picture is still, the lost one goes straight to its card, and texts
appear at once. Drones still move, because that is the game. Sound is synthesised
and off by default.

## Provisional

- **Speeds, bites and waits** (I): no source gives them. A drone crosses 4.4 half
  doors a second, a bite takes 14 points, and from the second wreck a door gives
  way after 50 s with a drone on the other side.
- **Dashes and stripes** (I): both are seen on the plan, their meaning is not
  known. Here dashes mean “not seen yet” and stripes mean “open to space”.
- **Colour of the points** (I): green with power, white without, red with company.
- **When a fault appears** (I): the trailers show faults, not causes.
- **Cursor** (Empty): on for at least 0.5 s in the trailer. Here it does not blink.
- **Key that accepts the grey letters** (Empty): `Tab` or `→` here.
- **Curved monitor** (A-, only in trailers): it may not be in the game.
- **Universe tab** (Empty): no permitted frame shows it.
- **Phone layout** (I): no frame shows one.

## Sources

`robots.txt` read on 2026-12-29. `duskers.misfits-attic.com` closes only internal
scripts. `store.steampowered.com` closes only paths that were not used. The two
hosts of Steam pictures and trailers have none (404). Nothing comes from YouTube
or from archive.org.

| Files in `refs/duskers-terminal/` | Address |
|---|---|
| `web-01.jpg` … `web-08.png` | `http://duskers.misfits-attic.com/Screenshots/Duskers_SEA_SS_01.jpg` … `_08.png`, linked from the [media page](http://duskers.misfits-attic.com/Media.html) or its folder |
| `steam-00.jpg` … `steam-11.jpg` | the stills of <https://store.steampowered.com/app/254320/>, in order from 0; the sheet counts from 1 |
| `lt-*.jpg` | [“Duskers Launch Trailer”](https://video.akamai.steamstatic.com/store_trailers/254320/59409/647b9d05a8372b114a3e36f5502e4c11e9633753/1750489444/hls_264_master.m3u8); the number is the second |
| `go-*.jpg` | [“Duskers Gameplay Overview”](https://video.akamai.steamstatic.com/store_trailers/254320/40235/5cee420a290f08bb9a92c70c3100ff398f661389/1750489409/hls_264_master.m3u8); the number is the second |
| `t1-*.jpg` | [“Teaser Trailer (part 1)”](https://video.akamai.steamstatic.com/store_trailers/254320/40236/4b37269918051f8ccd60452ae2c198a0c6923ccc/1750489415/hls_264_master.m3u8), early access |
| `t2-*.jpg` | [“Teaser Trailer (part 2)”](https://video.akamai.steamstatic.com/store_trailers/254320/57741/9ebbbc69ce7c029d6cfd5fdcee7f0776ed81d577/1750489417/hls_264_master.m3u8), before version 1.0 |

- B: [official manual](http://duskers.misfits-attic.com/DuskersManual.pdf), on commands, keys and `degauss`.
- B: Tim Keenan, [“How Duskers became a thing”](http://misfitsattic.blogspot.com/2014/08/how-duskers-became-thing.html); [interview at NYU Game Center](https://gamecenter.nyu.edu/2017-igf-interviews-duskers/).
