# BECAINA — homage to the desktop and the web of Hypnospace Outlaw (2019)

## Intent

Homage to the operating system and the browser of *Hypnospace Outlaw* (2019).
Main author: Jay Tholen (Tendershoot), who did the design, writing, art and
music. Main programmer: Michael Lasch. Co-writer: Xalavier Nelson Jr. Reference
dossier: `memory/research/hypnospace-hypnos.md`. Frames:
`refs/hypnospace-hypnos/`.

The dossier says that names, logos, zones, pages, characters, icons, phrases and
music are protected. This one is called **BECAINA** (a nap, in Catalan). It
belongs to Ottoline Mattress & Network, who made beds until the beds began to
talk to each other. Zones, sleepers, rules, pictures, tunes and letters are our
own. Composition, proportions and colours follow the game.

## Goals / Non-goals / Anti-goals

**Goals:**

| Screen | Dossier | Frame |
|---|---|---|
| Browser, lilac and orange | S1 | press kit 2 and 4 |
| Column of rules, check, answer, covered text | S4 | press kit 1, Steam 7 and 13, trailer 2 at 32–37 s |
| Files, installer, helper, virus, settings, purchase | S5 | trailers 1 and 2 |
| Desk, bar and menu | S2 | press kit 5, Steam 15 |
| Board: letters and rounds | S3 | Steam 10 and 11 |

**Non-goals (not built):**

- Start-up and log-in: no permitted frame shows them. They are only on YouTube,
  and nothing is downloaded from there.
- A telephone dialler: the game has none. Its people connect with a headband
  while they sleep.
- Stickers on pages, the pet, music skins, the sound machine, the training
  video, the green theme.

**Anti-goals:**

- No name, page, character, phrase, icon or tune of the game in the interface.
  `test.js` looks for them. The game is cited only here, on the sheet and in the
  data of the collection.
- No frame of the game on the site: only links to the source.

## How to use it

| Action | Keyboard | Pointer |
|---|---|---|
| Anything on the screen | `Tab`, `Enter` | click or touch |
| Scroll | arrows, `Page Up`, `Page Down`, `Home`, `End` | wheel, bar, or drag on a phone |
| Search for a word | `/`, the word, `Enter` | magnifying glass, or a word of the right column |
| Report | `L`, `1`–`5`, `Tab` to the thing, `Enter` | lamp, rule, the thing |
| Go back, close | `Backspace`, `Esc` | arrow, cross |

The way through the first round: letter → Lantern Square → The Allotment →
Wilf's Whoppers → search `whopper` → GRAND MARROW 1999 → lamp, rule 1, the
picture → forty winks → The Night Shop. The second page with a clue is found the
same way (`cocoa`). Thirteen pages are reached by links; two only by a word.

## How it's built

```
hypnospace-hypnos/
├── index.html    canvas, text field and the line below
├── style.css     the page around the screen
├── letters.js    two pixel alphabets, and strokes for the headlines
├── pictures.js   small solid scenes and backgrounds, reduced to 216 colours
├── pages.js      zones, pages, sleepers, rules, letters, goods and tunes
├── app.js        drawing, windows, report, shop, helper, flock, sound
├── test.js       DOM-stub tests
├── capture.js    captures and real runs in headless Chrome
└── compare/      frames next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside the
folder.

**The grid.** In press kit 1 and 2 every dot is exactly 4 × 4 pixels, so the
screen was read back at 480 × 270 without loss. The tribute writes into an array
of 480 × 270 numbers and shows it at a whole multiple, with
`image-rendering: pixelated`. Positions in `app.js` are dots of those frames.
The Steam stills are JPEG: each dot is the mean of the four pixels in its middle.

**Agreement with press kit 2.** The left edge and the empty body beside the page
have the same colour, within 12 of 255, on every dot. The tool bar, with its own
title in the middle, has it on 93% of them.

**The pictures.** `pictures.js` walks a ray through shapes made of balls, rods
and boxes, lights them, and spreads the rounding error to the neighbours. It
runs in a worker, so the page can be used while the pictures arrive.

**The buttons.** The screen is one canvas. Over it lies one real button for each
thing that can be pressed, rebuilt from the same list that the pointer uses. A
hidden text carries the words of the page for screen readers.

**Phones.** Below 660 px the grid changes shape: half the width of the window,
two pixels a dot. The pages are laid out again for that width.

**Tests and captures:**

```bash
node hypnospace-hypnos/test.js
node hypnospace-hypnos/capture.js /tmp/becaina          # all states
node hypnospace-hypnos/capture.js --play /tmp/becaina   # the whole way, with real keys, mouse and touch
```

## Motion and sound

With `prefers-reduced-motion` nothing spins, shakes, flies or trails. The winks
are added at once. The steps of the check and the bar of the installer still
advance, because they tell what is happening. The sound is synthesised and off by
default; the sound of the game was not analysed.

## Provisional

- **All timing** (I): the trailers are edited. The order of the states is
  reliable, their length is not. Ours: 0.9 s for each step of the check, 2.6 s
  for the installer, ten seconds for a minute of the clock.
- **Typeface and sound** (Empty in the dossier): both are ours.
- **The check window** is salmon in every theme, as in Steam 7. In trailer 2 it
  has the light blue of the lilac theme.
- **The bar** (A-, contradictory): it is in a different place in several frames.
  On the desk it follows press kit 5; in the browser it ends where press kit 2
  ends; on the board it follows Steam 10.
- **Buttons of the bar and the round button of the browser** (I): what they do is
  not shown.
- **Buy, then file, then installer** (I): the frames show each part, not the
  chain.
- **Wrong reports** (C): in the game they have a price. Here they only get an
  answer.
- **How a virus goes away** (Empty): counting sheep and the lint roller are ours.
- **Phone layout** (I): no frame shows one.

## Sources

`robots.txt` read on 2026-12-29. `www.hypnospace.net` asks for ten seconds
between requests and closes no path that was used. `store.steampowered.com`
closes only paths that were not used. The two hosts of Steam pictures and
trailers have none (404).

| Files in `refs/hypnospace-hypnos/` | Address |
|---|---|
| `kit-1.png` … `kit-5.png` | `https://www.hypnospace.net/press/hypno-shot01.png` … `hypno-shot05.png` |
| `steam-01.jpg` … `steam-17.jpg` | the stills of <https://store.steampowered.com/app/844590/>, in the order of `api/appdetails?appids=844590` |
| `t1-*.jpg` | [“2020 Trailer”](https://video.akamai.steamstatic.com/store_trailers/844590/382869/677951e3bd659e7b3ffd7a1d117e8b9536dea3c8/1750588598/hls_264_master.m3u8); the number is the second |
| `t2-*.jpg` | [“New Launch Trailer”](https://video.akamai.steamstatic.com/store_trailers/844590/297722/5be28735629a9abce98c0866aa4c63105763c152/1750588593/hls_264_master.m3u8); the number is the second |

- B: [Game Developer, “Road to the IGF”](https://gamedeveloper.com/business/road-to-the-igf-tholen-lasch-nelson-jr-and-cochran-s-i-hypnospace-outlaw-i-), on the team, the palette and the dithering.
- C: [Engadget](https://www.engadget.com/2018/04/25/hypnospace-outlaw-geocities-internet-game/), on the helper and the trail of the pointer; [Wikipedia](https://en.wikipedia.org/wiki/Hypnospace_Outlaw), on the story.
