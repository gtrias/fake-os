# PORTER — tribute to the cockpit of Titanfall 2 (2016)

## Intent

Rebuild the cockpit of the machine in Titanfall 2 as its pilot sees it: a hatch that closes and turns into a screen, the link that starts it, the round answer prompts, the breakdown and the way out. The reference dossier is `memory/research/titanfall2-bt-cockpit.md`. The reference frames are in `refs/titanfall2-bt-cockpit/`.

It is a homage. Layout, proportions, colours and steps are measured on the frames. The name, the people, the place, the rules of the machine and all texts are the tribute's. A *porter* is somebody who carries things for others.

## Goals / Non-goals / Anti-goals

**Goals:**
- The view of the cabin first, and best: the screen in five sheets, the lines between them, the bar, the marks, the cabin around.
- One goal for the visitor: to bring Elna Roure out of a storm, together with a machine that does not know its driver yet.
- Answers that change something, and that can be read again at the end.

**Non-goals:**
- The interface for the player: weapons, abilities, buttons of the controller, map, menus.
- The call at the upper right of the view. It belongs to the helmet of the pilot.
- The outside view of a pilot climbing in.

**Anti-goals:**
- No name, emblem, icon, rule, phrase or sound of the game in the interface.
- No weapon. Where the game shows a gun, the tribute has a hand that carries people.

## How it's built

```
titanfall2-bt-cockpit/
├── index.html      # The bar, the picture, the prompt, the controls
├── style.css       # Page around the picture; another order on a narrow screen
├── kit.js          # Drawing tools, the lettering of the link, colours apart, glow
├── world.js        # The outside: sky, flooded ground, trees, weir house, the hand
├── cabin.js        # Cabin, small screens, lines, marks, and the two views while leaving
├── story.js        # Words, questions and the rules of the walk; no drawing
├── app.js          # Clock, parts of the way, picture, keys, sound
├── test.js         # Rules without a browser, then the page in headless Chrome
├── capture.js      # Captures, comparisons and two whole visits in headless Chrome
└── compare/        # Frame and build, one above the other
```

- **Places:** everything is drawn in the pixels of the frames, 1920 x 1080. A place in the code is a place in the frame.
- **Tracing:** the still and the trailers show the same view with another outside. Laid over each other, what does not change is the cabin. Its outlines were read on that picture.
- **Five sheets:** the long hexagon is the joint between the sheets of the screen. The outside is drawn once and cut along those lines, so each sheet can start, darken or fail by itself.
- **The outside:** ground and water are worked out point by point on a small picture, from the distance of each point. Trees, reeds and houses are drawn once and then placed by distance, with a second copy in the colour of the mist over them.
- **Colours apart:** the picture is drawn three times, in red, green and blue, a few pixels from each other.
- **Walk:** `story.js` moves the machine. Wind pushes the mark, leaning pushes it back, and standing still calms it. The numbers are ours.
- **Light:** the link has one flash, and the hatch one short bright start. The test measures the light of the picture through both parts.
- **`prefers-reduced-motion`:** no flash, no shaking, no steps, still rain and still green lines.
- **Narrow screens:** the picture shows the middle of the cabin, and the words, the answers and the controls come under it.
- **Slow machines:** the outside gets coarser, not the cabin or the letters, when the page cannot draw 20 times a second.

**Controls:**

| Action | Keyboard | Pointer |
|---|---|---|
| The next thing to do | `Enter` | main button |
| Walk, stand still | `↑` `↓`, or `W` `S` | main button |
| Lean | hold `←` `→`, or `A` `D` | hold a lean button, or a half of the picture |
| Answer | `↑` `↓`, or `Tab` and `Enter` | the answer |
| Go to a part | | Hatch, Link, Walk, Breakdown in the bar |

A fresh page has the focus on the main button: the first `Enter` closes the hatch and the first `Tab` goes to “Straight to the walk”. The bar is reached with `Shift+Tab`.

**What the answers do:**

| Question | First answer | Second answer |
|---|---|---|
| Are you afraid? | every gust is called two seconds before | faster steps, and only the arrow warns |
| Which road? | dyke: dry, strong wind | under water: slower, less wind |
| She does not know this hand | the hatch opens, and she comes by herself | quicker, but the hand must be steadier |
| Have you dropped anybody? | the truth | “I am holding on” |
| The leg is caught | leave, and come back | one more step |

The last three write the third habit.

**Running the tests:**

```sh
node titanfall2-bt-cockpit/test.js
node titanfall2-bt-cockpit/capture.js <folder> --visit     # two whole visits in real time, needs Chrome
node titanfall2-bt-cockpit/capture.js <folder> --compare   # needs the frames in refs/
```

## What the frames add to the dossier

- The black hexagon is not a frame. It is the joint of the sheets of the screen (multiplayer trailer, 86.6 to 87.2 s; recording, 2029 to 2032 s).
- At 59.4 s of the campaign trailer the dossier sees the hatch closed and off, and at 59.5 s the screen too bright. The black lines are in front of both pictures: what passes is a deck of the hangar, outside, and then the sky below it. So the bright start of the screen is an inference. It is kept, small and once.
- Answers and link can be read at 1920 x 1080 in the recording; the dossier had most of them at 533 x 300. The chosen answer is about `#ceab61` over the picture, older lines are `#e0e0e0`, the ring is `#5d96d6`.
- The lines of the link are 72 px apart, with 17.95 px from letter to letter.

## Visual references

- Live view: [`titanfall2-bt-cockpit/index.html`](../titanfall2-bt-cockpit/index.html)
- Data sheet: [`titanfall2-bt-cockpit.html`](titanfall2-bt-cockpit.html)

## Sources

- Dossier: `memory/research/titanfall2-bt-cockpit.md` (29 December 2026)
- Interface In Game, whose robots.txt allows all agents: [“Titan HUD”](https://interfaceingame.com/screenshots/titanfall-2-titan-hud/), [“Pilot ejecting”](https://interfaceingame.com/screenshots/titanfall-2-pilot-ejecting/)
- Steam, [page of the game](https://store.steampowered.com/app/1237970/): frames of Single Player Gameplay Trailer (`*_sp_*`) and Multiplayer Gameplay (`*_mp_*`)
- Internet Archive, World of Longplays, [“PC Longplay [997] Titanfall 2”](https://archive.org/details/PC_Longplay_887_Titanfall_2), played by Spazbo4 (`*_wl_*`)

Everything that no frame shows is marked as provisional, or as the tribute's own, in the data sheet.
