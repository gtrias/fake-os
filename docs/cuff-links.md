# FOOTPATH — homage to the wrist map of Death Stranding (2019)

## Intent

Rebuild the map that the wrist device of Death Stranding projects, with the screens around it, and let the visitor use it for what it is for: carry something to somebody, on foot. The dossier is `memory/research/cuff-links.md`; the frames are in `refs/cuff-links/`.

The dossier asks for a homage. Places, slopes and colours are measured. The name, the country, its houses and people, the things, the signs, the seal, the rose, the letters and every text are the tribute's. A *footpath* is a narrow path made by walking. The bird of the seal is a plover, a small one that runs along the ground.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the relief, the strip, the card, the list of errands, the route.
- S2 to S5: the side menu, the lists, the load, the door, the report, the row of bars, the count of thanks.
- An errand that can be finished on a first visit, by keyboard, mouse or touch.

**Non-goals**
- The private room, the map of the terminal, the green table, the wheel of gear, the archive and the tips.
- A screen for the scanner. The game has none; here it is one sign beside the walker.
- The way back home.

**Anti-goals**
- No name, person, place, phrase, logo, sign or face of the game in the interface.
- No fines and no bad words in the report. The thanks of the game are only positive (B), and so are the stones here.

## The visit

1. **Choose an errand.** Three houses wait: glass for a school across a river, a hive that must stay level over a range, a clock for a hut that is all uphill.
2. **Pack.** Back, two sides, hands, or the shelf. Heavy things low, frail things on top or in the hands, both sides alike. Waders, a ladder and a rope weigh, and pay for it on the way.
3. **Draw the way.** Point by point, or along the old trail. Each leg says how far, how steep and how wet it is. The strip at the bottom right adds it all up against the daylight.
4. **Walk.** Fast time, with a stop for each decision: water, steep ground, wind, a cairn, tired legs. The price of each answer is beside it.
5. **Hand over** and read the report. The stones go on the cairn, and the relay lifts the dark squares around that house.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next control, use it | `Tab`, `Enter` | click |
| Move the map; choose in a list | arrows (`Shift`: farther) | drag; click |
| Closer, farther | `+` `-` | wheel, pinch |
| Turn, tilt, come back to you | `Q` `E`, `T`, `C` | right button or two fingers; buttons |
| Set a point, take it back, old trail | `Enter`, `Backspace`, `O` | click the ground; buttons |
| Where a thing goes; arrange | `1`–`5`, `A` | the signs beside the line |
| Answers; stop; faster | `1`–`3`, `Space`, `F` | buttons |
| Menu, back, keys, sound | `M`, `Esc`, `H`, `N` | buttons |

## How it's built

```
cuff-links/
├── index.html    # Stage, bar and list of keys
├── style.css     # Places read from the frames, the turned plane, 360 px
├── fonts.css     # Lettering, made by lettering.py
├── lettering.py  # Draws the two faces from strokes; not used by the page
├── texts.js      # Places, people, things, errands, every answer
├── icons.js      # Signs, line drawings, busts, the one who carries; plain data
├── relief.js     # Heights, streams, trails, light, projection, cost of the ground; no DOM
├── trip.js       # Load and balance, route, decisions, walk, report; no DOM
├── app.js        # Screens, lines over the map, keys, pointer, time, sound
├── test.js       # A whole visit with a stand-in for the browser, and the rules
├── capture.js    # States and real visits in headless Chrome
└── compare/      # Frame and tribute side by side
```

- **One plane.** Eleven edges in four frames slope in proportion to their distance from the middle. That is one plane turned about its left side: 8.2e-5 per pixel from x = 190, y = 540. `style.css` keeps the places as read on the frame, and one matrix turns everything written.
- **The relief is data.** Noise gives the form of the land. Hollows are filled from the edge inwards, the rain of every cell runs down, and where it gathers it digs a bed with a width and a depth. The old trails are the easiest ways over that ground.
- **The picture** is a straight projection drawn column by column, from the viewer to the horizon, on a plain canvas. It turns, tilts and comes closer, and the light always falls from the upper left of the screen. A point of the screen gives back its metre, also behind a hill.
- **Cost.** Speed follows Tobler's hiking function, less in water, on stone and under a load. Breath pays for climbing with weight. The same rule colours the marks around the sight, the route and its profile.
- **No chance.** The same load on the same route gives the same report.
- **`prefers-reduced-motion`:** the map jumps instead of gliding, the walk is a few stills, the report is there at once. It can also be set in System.
- **Focus.** A fresh page has the focus on the first action of the tribute. The first `Tab` and `Enter` act there. `test.js` and `capture.js` check it with `document.activeElement`.

```bash
node cuff-links/test.js
node cuff-links/capture.js <out-dir> [state ... | visit]
```

## What the frames add to the dossier

- The slope of the lines is a real turn of the whole plane, not a drawing: titles, lists, bars and pills all agree with it (A-).
- Blocks at the right are not wider than at the left. The game takes that part of the turn back (A-).
- The weight is cyan at 20.0 of 120 kg (`iig_delivery-terminal`) and yellow at 55.4 (`iig_orders`). The limit lies in between (A-).
- The report exists in two states: empty, with rings where the seal goes, and full (`iig_results`, `iig_results-2`, A-).

## Provisional

- Everything that moves: only stills were used. The rhythm of the report, the walk and the glide of the map are ours.
- The limit where the weight turns yellow, 45 % of the most.
- Red, blue and orange mean load, breath and daylight here. In the game they are blood, stamina and stress; the last one is third-party information (C).
- The marks in blue, yellow and red on the ground: noted by the dossier on a recording, not checked on a frame of ours.
- The map turns so that the house one goes to is up while drawing and walking.

## Visual references

- **Live view:** [fiction-os.genar.me/cuff-links](https://fiction-os.genar.me/cuff-links/)
- **Reference frames:** `refs/cuff-links/`
- **Comparisons:** `cuff-links/compare/`

## Sources

- Dossier: `memory/research/cuff-links.md`
- `iig_*`: [Interface In Game, Death Stranding](https://interfaceingame.com/games/death-stranding/), twenty stills. Its robots.txt allows everything.
- `ss_wrist`: Steam, [Death Stranding](https://store.steampowered.com/app/1190460/). The image host has no robots.txt (404).
- `wp_scanner`: Wikipedia, [pre-release gameplay screenshot](https://en.wikipedia.org/wiki/File:Death_Stranding_pre-release_gameplay_screenshot.png). robots.txt of upload.wikimedia.org allows it.
- [World of Longplays](https://archive.org/details/PS4_Longplay_Death_Stranding), only as read by the dossier. Nothing was downloaded from it.
- Nothing comes from YouTube, scifiinterfaces.com or tcrf.net.
- Labels: A- = seen in a frame; B = words of the makers; C = third parties; I = inference
