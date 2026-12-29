# CALLBOARD — tribute to the dispatch desk of Dispatch (2025)

## Intent

Reproduce the screen that the player of Dispatch sits at: a wire city in blue-green inside a curved glass, eight cards of people, and a call that opens in three panels. The reference dossier is `memory/research/dispatch-sdn.md`. The reference frames are in `refs/dispatch-sdn/`.

It is a homage. Layout, proportions and colours were measured; the town, the people, the calls, the signs and every text are ours. The people are neighbours with odd talents, not heroes.

## Goals / Non-goals / Anti-goals

**Goals**
- S1, the map with its cards, and the open call, as in the two stills.
- S2, the red screen, once in the evening.
- One evening that a first visit can play to the end, where listening matters more than arithmetic.

**Non-goals**
- The start of the terminal (S0): there is no still of it.
- The city in red fog, levels, skills to buy, dialogues.

**Anti-goals**
- No name, sign, portrait, call or piece of map of the game in the interface.
- No hurry while reading: the clock waits while a card is open.

## The visit

1. **Answer the telephone.** A pin stands on the map, and its place turns gold.
2. **Listen.** The tape has three parts. The first says what the caller asks for; the others say what is going on.
3. **Decide what is needed.** Three readings; the pale figure is the need of the one that is chosen.
4. **Choose who goes.** Their gold figure covers a part of the pale one. That part is the chance, if the reading is right.
5. **Send them.** They walk along the streets, work and ring back.
6. **See how it went.** The real need appears, a marker falls into it. On the covered part it went well.
7. **Live with it.** Helped places shine, others go grey, some callers ring again, and the night log keeps it all.

From the second evening on, some calls have another tape and another right reading.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next control, use it | `Tab`, `Enter` | click |
| Answer the next call, read the next report | `C` | click the pin |
| Caller tape | `←` `→` | arrows of the panel |
| What is needed | `↑` `↓` | click |
| A neighbour on or off the call | `1` … `8` | click, or drag the card into the call |
| Take everybody off; send | `X`; `S` | buttons |
| Skills as numbers | `N` | switch |
| Night log; faster | `L`; `F` | side keys |
| Red screen: walk, set a gate | arrows | knots, arrow buttons |
| Close | `Esc` | button |
| List of keys; sound | `H`; `M` | buttons in the bar |

## How it's built

```
dispatch-sdn/
├── index.html    # The glass, its parts, the bar and the list of keys
├── style.css     # Cards, panels, red screen; the same parts in one column for narrow windows
├── fonts.css     # Two open typefaces, embedded; made by fonts.py
├── city.js       # Curve of the glass, camera, plan of the town, its pen, walks along the streets; no DOM
├── people.js     # Eight neighbours: skills and portraits; outlines of the callers
├── calls.js      # Ten calls: tapes, readings, needs, results, consequences
├── desk.js       # The evening: clock, crew, chance, result; no DOM
├── line.js       # The red screen: net, gates, surge; no DOM
├── app.js        # Panels, pins, focus, time, sound
├── test.js       # Rules in Node, then one headless Chrome with the clock moved by hand
├── capture.js    # States, the screen set as in the stills, one real evening by keyboard
└── compare/      # Frame and tribute side by side
```

- **Curve.** Every corner of the panels, the cards and the frame of the map in the two stills was laid on one formula: `x` loses 1.65% × v² and 3% × u², `y` loses 4.5% × u². Undone, all the cards have one size and stand on one line. `lay()` in `app.js` gives each panel the matrix for its four bent corners, so the text stays text. The canvas bends each point.
- **Camera.** The two families of streets of `steam_map` run to one horizon. From their two points: a lens of 1620 px, 39° down, 25° to the side. `city.js` looks at another town with it.
- **Town.** 190 plots from one fixed seed, ten places drawn one by one, a bay and a canal. Solids are painted from far to near. The town is drawn once for each window size; a place that changes colour is drawn on a second canvas.
- **Chance.** Two figures with corners on the same five spokes. `shared()` adds the common area of the five sectors exactly. The marker is a random point of the real need, so the percentage is true: `test.js` checks it with 20,000 points.
- **Teams.** For each skill the best of them counts. The one with the right talent for a reading lifts all skills by one; the purple tag says so.
- **Time.** One second is one minute, three when nobody waits, six with `F`. Nothing is drawn while a card is open and nothing moves.
- **Under a card** the map is a small dark copy drawn large. A blur filter took almost a second without a graphics card.
- **Focus.** It starts on the first action. When a control goes away, the focus goes to the next one: a waiting pin, or the clock.
- **Under a card** nothing can be reached: pins and side keys are `inert`, and so is the crew when it has nothing to do. `Tab` goes round inside the card, `Shift+Tab` from its first control leads to the bar.
- **`prefers-reduced-motion`:** still clouds, people move from stage to stage, the marker is at its place at once.

```bash
node dispatch-sdn/test.js
node dispatch-sdn/capture.js <out-dir> [state ... | visit]
```

## What the frames add to the dossier

- The figure of the call is drawn pale, that of the heroes gold, and the common part changes colour with the result (`trailer_chance_088`, A-).
- The marker moves inside the pale figure and ends with a tick or a cross (`trailer_chance_088`, `trailer_result_055`, A-).
- The green header of a resting hero has a lighter part at the left, like a bar that fills (`steam_map`, A-).
- The ring of one pin is white only in part (`steam_map`, A-).

## Provisional

- Every duration. The trailers are cut every one to three seconds.
- That the chance is the common area. It fits the frames, but no source says it.
- That the chance is seen before sending, and what happens to a call that nobody answers.
- The rules of the red screen.
- The two typefaces.

## Visual references

- **Live view:** [fiction-os.genar.me/dispatch-sdn](https://fiction-os.genar.me/dispatch-sdn/)
- **Reference frames:** `refs/dispatch-sdn/`
- **Comparisons:** `dispatch-sdn/compare/`

## Sources

- Dossier: `memory/research/dispatch-sdn.md`
- `steam_*`, `trailer_*`: [Steam, Dispatch](https://store.steampowered.com/app/2592160/), stills and both trailers. The robots.txt of the store does not forbid the page; the image and video hosts have none (404).
- [Wikipedia](https://en.wikipedia.org/wiki/Dispatch_(video_game)), as read by the dossier: people, dates, engine.
- Nothing comes from YouTube, interfaceingame.com, scifiinterfaces.com, film-grab.com or tcrf.net.
- Labels: A- = seen in a still or in an edited trailer; B = official material; C = third parties; I = inference
