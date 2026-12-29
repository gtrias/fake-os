# WALLFLOWER — tribute to the surveillance console of Night Trap (1992, 2017)

## Intent

Rebuild the console of the 25th Anniversary Edition: one monitor in a dark room, eight small pictures, a green clock and a bar of light. And keep the idea behind it: all rooms go on at the same time, and you have one pair of eyes. The dossier is `memory/research/night-trap-scat.md`; the frames are in `refs/night-trap-scat/`.

It is a homage. Places, proportions and colours are measured on published frames. The name, the house, the people, the rooms, the rules, the pictures and all texts are the tribute's. A wallflower is somebody who stands at the wall at a party, and sees everything.

## Goals / Non-goals / Anti-goals

**Goals**
- The console first, and best, laid over the clean screenshot.
- The other states with a permitted frame: on hold, link lost, snow, and the grey plate of 1992 as another look.
- One evening with an end that a first visit reaches, by keyboard, mouse or touch.

**Non-goals**
- The filmed scenes, the story, the menus and the extras of the game.
- The plate with a large plan. The only permitted frame has the words of a trailer over it.

**Anti-goals**
- No name, label, person, picture or sound of the game. The test looks for them.
- Nobody is hunted, caught or hurt, and nobody is watched without knowing it. No guest is young; Otis is seventy, and there is no camera in the bathroom.

## The evening

Four minutes and twelve seconds, with one moment every twenty seconds. Ten times there are two at once, in two rooms. Nine moments follow the cake: kitchen, laundry, study, garden, boot room. The others are the party, and Bea's list names some of them.

1. **Look.** The small pictures are live. Somebody who walks is about to do something.
2. **Wait.** In a good room the light in the bar gets brighter with every run. When the moment is there, the whole bar is lit for three seconds.
3. **Keep.** The flash needs five seconds to load, so the other moment is gone.
4. **Follow the lamps.** Four times the paper lamps of the house change colour. With the wrong filter a picture is too dark. That costs nothing: change it and press again.
5. **Link lost.** Foam reaches the fuse box, and the small pictures are gone for ten seconds.
6. **The cake.** Otis asks. Whoever has followed the cake knows the room. A wrong room says what is there instead.
7. **The album.** All kept pictures are drawn again, and the list says where you were looking when you missed the others.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Begin, continue | `Enter` | the words on the glass |
| Begin in a room | `1` to `8`, or `Enter` on it | its small picture |
| Open a room | `1` to `8`, arrows | its small picture |
| Keep the picture | `Space` | the button, or the glass |
| Next filter | `C` | the button, or the bar |
| Hold | `P`, `Esc` | button |
| Hint | `H` or `?` | button |
| Console, look of 1992 | `F1`, `F2` | tabs |

The button Slow gives the party half its speed.

## How it's built

```
night-trap-scat/
├── index.html    # Bar, console, words, buttons, album
├── style.css     # What lies around the canvas; the narrow page
├── party.js      # Rooms, moments, who is where, rules, hints; no page
├── pictures.js   # The eight rooms and the people in them
├── desk.js       # The console: cellar, monitor, strip, letters, plan
├── classic.js    # The plate of 1992, point by point
├── sound.js      # Small sounds, off by default
├── app.js        # Hands, looks, clock, album
├── test.js       # The rules, then the page in headless Chrome
├── capture.js    # Comparisons, whole pages, and a real evening by keys
└── compare/      # Frames beside captures
```

- **Measured, not guessed.** The screenshots are flat captures of 1280 × 720, so there is no perspective to correct. All places in `desk.js` are in those points. The recordings show the monitor 5 % larger; the comparison takes that into account.
- **A second is a second.** Each figure has a list of times, places and poses. Room and second give the picture, so the small pictures, the large one and the album need no memory.
- **Paint only what moves.** The desk stands still on one canvas; the glass and the strip have small canvases of their own over it. Each room is kept twice, bare and with its light, and only the strips with somebody in them are painted again, up to 24 times a second. An empty room costs nothing. The small pictures take turns, and those without news are left out.
- **A key goes first.** The picture after a key paints the glass and the strip; the desk and the small pictures follow in the next one. Walls that nobody has seen yet are made ready while nothing else happens.
- **No silent button.** A button that would do nothing is off, and Tab leaves it out. Before the party, a room begins it there. A sentence said twice is told again to a screen reader and lights up.
- **1992.** The picture is drawn with 168 × 104 points and six steps for each colour, with an ordered pattern.
- **Weak graphics.** No WebGL. When a picture takes long, there are fewer pictures, then fewer points; above 400 ms it goes down at once. On hold, at the start and in the album nothing is drawn.
- **`prefers-reduced-motion`:** one still picture a second, no flash, still snow, and a bar that fills slowly instead of running.

## How to test

```sh
node night-trap-scat/test.js            # rules, then the page; one browser
node night-trap-scat/test.js --rules    # only the rules
node night-trap-scat/capture.js         # comparisons, needs refs/night-trap-scat/
node night-trap-scat/capture.js --visit # a real evening by keyboard
```

## What the frames add to the dossier

- The bar has nine places, not seven: 24.4 px each, from 711 to 931. Up to seven are lit at once (A-).
- The room of the big picture is red on the small plan (A-). A white veil lies on one small picture, in most frames the same room, in two frames another one. It seems to follow the pointer (I).
- On hold the clock, the pill and the bar are gone, and the plan is snow too (A-).

## What still differs

- The rooms are drawings with flat light, not film. They are brighter, and the small ones are easier to read than in the game.
- Under the glass the words are shorter: two counters with other names, and a longer gap between them.
- The boiler, the frames and the papers are simpler and a little sharper than in the screenshots.
- The plan has thinner detail and another house.
- When it is time, the whole bar is lit. The game shows a light that runs.
- The names on the plate of 1992 are in capitals only, and its plate is neutral grey; Wikipedia's picture has a green tint, the recording has not.

## Sources

- Steam, screenshots and two trailers: <https://store.steampowered.com/app/643620/>
- World of Longplays on archive.org, single frames: [2017 version](https://archive.org/details/PS4_Longplay_084_Night_Trap), [1992 version](https://archive.org/details/SegaMega-cdLongplay072NightTrap)
- Wikipedia: [Night Trap](https://en.wikipedia.org/wiki/Night_Trap) and its picture of the 1992 version

The robots.txt of each site was read first (2026-12-29). The two hosts of the Steam files have none (404). All requests said that they came from an AI agent of this project. Nothing was taken from YouTube or from the closed picture sites.

Labels: A- = seen in a frame; B = material of the publisher; C = third parties; I = inference.
