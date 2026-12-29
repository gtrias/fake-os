# SKERRY — homage to the island phone of Animal Crossing: New Horizons (2020)

## Intent

Rebuild the phone one gets on arriving at the island, with the applications that permitted stills show, and give a visitor one whole small day with it. The dossier is `memory/research/nookphone.md`; the frames are in `refs/nookphone/`.

The dossier asks for a homage. Places, proportions and colours are measured. The name, the island, its people, animals, things, icons, texts and rules are the tribute's. A *skerry* is a small rocky island.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the phone, as in the still, and usable.
- S2 to S7 on the whole screen, as in the game, all about the same island.
- A day with an end that a first visit can reach, by keyboard, mouse or touch.

**Non-goals**
- The camera, the second page of icons, and every other application without a permitted frame.
- The 3D look of the game. The island is flat and drawn from numbers.

**Anti-goals**
- No name, person, animal, icon, title or sentence of the game in the interface. `test.js` looks for the names.
- Nothing about the real visitor is read, stored or sent.

## The day

| Favour | Uses |
|---|---|
| Odile, a light for the jetty | recipe, map, three things to find, the finished lantern |
| Bram, who is singing in the hedge | the island, the book of small animals, showing a page |
| Ines, a red scarf | the squares of the map: where the west stream reaches the sand |

| Rule | |
|---|---|
| Each favour moves the day on | 7:12 AM, 11:40 AM, 4:20 PM, 9:03 PM, in any order of favours |
| Walking, making and waiting take minutes | But they never skip a part of the day |
| Things grow back | When one leaves a place and returns |
| Bats | Come out from the late afternoon |
| Nothing is caught | An animal is looked at, and stays |
| Pebbles | A stamp gives 20, a favour 200. They buy nothing |
| The fifth circle of Today | Only happens with the phone away, at night |

## Controls

| Action | Key | Pointer |
|---|---|---|
| Choose | arrows or `Tab` | point |
| Open, walk, pick up, talk | `Enter` | click |
| Back; at the phone, put it away | `Esc` | the line at the bottom right |
| Phone out or away | `P` | same; also the second dot |
| Wait a while | `W` | same, or its icon |
| Next sign in Handmade and Small Lives | `Q` `E` | click |

## How it's built

```
nookphone/
├── index.html    # The island, the phone, one place for the applications
├── style.css     # 1rem is 10 px of the frames, so the places are the measured ones; 360 px
├── island.js     # Places, people, recipes, animals, cards, the map and the rules; no DOM
├── art.js        # Every drawing, as SVG text
├── app.js        # Screens, focus, keys, sound
├── rounded-*.woff, OFL.txt   # M PLUS Rounded 1c, a subset
├── test.js       # The rules, then days in headless Chrome
├── capture.js    # States in headless Chrome, and a day played by keys alone
└── compare/      # Frames beside captures
```

- **The outline of the phone.** A script read the edge of the cream shape every 6 px and looked for the corner that fits: 116 px, exponent 2.6, with a mean error of 0.28 px. An ordinary round corner does not fit.
- **The frames are flat.** They are captures of a screen, so there was no perspective to correct.
- **One focus.** The chosen thing is the one with the focus. The hand stands beside it, and the large name follows it. When a screen changes, the focus goes to the next useful action.
- **Animals from ten bodies.** Each family has one drawing with parts and colours that change: fifty animals, one column for each family, as the frame orders them.
- **One day, one light.** Every colour outside goes through the light of the hour, so the same place has four looks.
- **No loop.** The page draws when something changes. Between two actions it does nothing.

Colours and labels: see the [sheet](nookphone.html).

## Test

`node nookphone/test.js` (needs Chrome; `--rules` for the part without it). It checks the rules above in all six orders of the favours, that all fifty animals can be met and all ten things made, the ages, the protected names, that the page asks for nothing outside, that the first `Tab` and `Enter` of a fresh visit act on the phone, the measured places, the three favours and the end by keys and by pointer with the focus never lost, and every application at 360 px. About 7 s of CPU.

Captures: `node nookphone/capture.js <out-dir> [state …]`. With `--play` it plays the day from a fresh visit with real keys, without the hooks.

## What still differs from the game

- The scene behind the phone is flat paper, not 3D, and the first screen of a visit is in the morning. The frame is at night; the comparison uses the last evening.
- The letters are a little thinner and rounder than those of the game.
- The map has six people instead of eleven, and a bag in the space that is left. The island has another shape, with a bay.
- The nine cards of stamps have hours instead of dates, and simpler textures. There are no multipliers.
- Handmade has ten recipes, so the third row of the frame is empty. The things are flat drawings, not models.
- The book has exactly ten columns. In the frame an eleventh is cut off by the edge.
- Today has one more line, which says what comes next.
