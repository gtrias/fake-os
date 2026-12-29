# FANALER — homage to the profiler of Watch Dogs (2014)

## Intent

Rebuild the card that Watch Dogs puts beside whoever one looks at, with the screens around it, and turn what it is for: not to take something from a stranger, but to notice who needs help. The dossier is `memory/research/ctos-profiler.md`; the frames are in `refs/ctos-profiler/`.

The dossier asks for a homage. The places, colours and times of the card and of the jump are measured. The name, the square, its people, faces, facts, messages, signs and letters are the tribute's. *Fanaler* is Catalan for a lamplighter: somebody who walks through a town at evening, looks at everybody and leaves a light on.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the card, its writing in half a second, the flash, the cyan of an open phone.
- S2 to S6: the card on things, red when shut; the jump through grey points; the wires; the opening; the call.
- A story with an end that a first visit can reach, by keyboard, mouse or touch.
- A street that is alive: thirty people, each one worth a look.

**Non-goals**
- Panels of the phone, contacts, enemies, driving, skills, towers.
- Walking. The visitor stands on one spot and has six cameras.

**Anti-goals**
- No name, person, place, phrase, logo or sign of the game in the interface.
- Nothing about the real visitor: no camera, no place, no guess about the machine, nothing stored or sent. The test looks for it in the code.
- No bad life made into a joke. The facts are kind.
- No child in the machine. A child walks on the square like everybody else, but has no name, card or phone, cannot be chosen, and whoever walks with one cannot be followed. Everybody with a card is an adult.

## The evening

1. **Look.** Point at somebody, or use the arrows. A card says who it is, with one odd fact.
2. **Read.** A cyan edge means an open phone. One message says who is missing, the next one how to find him.
3. **Open the wires.** The east side is shut. Its wires end in a grey cabinet: turn the rings until the blue line reaches the lock.
4. **Call and blink.** He never lets a telephone ring; she waits under a light. In any order.
5. **The card about you.** What was looked at, read and asked in this visit, and one fact that follows from it.

A hint comes when asked for, and by itself after 45 s without news. The last hint of each step names the camera and the button; in the wires, it marks the next ring.

A few people are tied to each other: the baker and the student, the judge and the piano tuner. Nothing says so, but the facts do.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Choose a person or a thing | `←` `→` | point; tap |
| Read, follow, use | `Enter` | button on the card |
| Ask (and be seen) | `H` | button on the card |
| Look around, closer | `W` `A` `S` `D`, `+` `-` | drag; wheel, pinch |
| Camera, next camera, street | `1`–`6`, `C`, `0` or `Esc` | diamonds, buttons |
| Map | `M` | button |
| Wires: next ring, turn it | arrows, `Enter` | click |
| Hint, pause | `?`, `P` | buttons |

## How it's built

```
ctos-profiler/
├── index.html    # Stage, bar, task, card, wires, call, map, end
├── style.css     # Places read from the frames, 360 px
├── fonts.css     # Small monospaced letters, made by lettering.py
├── lettering.py  # Draws them from strokes; not used by the page
├── texts.js      # The thirty people, the things, every line
├── square.js     # Where things stand, walks, cameras, sight, the wires; no DOM
├── game.js       # What was done, who goes where because of it, the task, the last card; no DOM
├── faces.js      # Portraits and photos of things, drawn in 2D
├── view.js       # The picture: WebGL2
├── app.js        # Card, jumps, keys, pointer, time, sound
├── test.js       # The rules, then whole evenings in headless Chrome
├── capture.js    # States in headless Chrome, and an evening played by keys alone
├── nogl.js       # Stand-in for WebGL2, for test.js and capture.js; not used by the page
└── compare/      # Frames beside captures
```

- **A walk is a function of the second.** Nobody is moved step by step, so a test can ask where everybody is at any moment and check that nobody goes through a tree.
- **Walkers are capsules.** Some twenty-five for each person, one instanced draw for all.
- **The jump** is the same square, drawn three more ways: points taken from its surfaces, its edges, and thin bands of light, all added over black.
- **Slow machines** get fewer pixels: the size of the picture follows the time of a frame.

Colours, times and places: see the [sheet](ctos-profiler.html).

## Test

`node ctos-profiler/test.js` (needs Chrome; `--rules` for the part without it). It checks that everybody with a card is an adult, that nobody walks through things, that every person passes before some camera, that the wires have an answer, that the two meet whenever they are called, that the last card only counts, that the names of the game stay out, that the first `Tab` and `Enter` of a fresh visit act inside the tribute, the half second of the card, the times of the jump, and whole evenings by keyboard, by pointer and at 360 px with reduced motion.

The drawing is replaced by a stand-in there, which keeps the test at some 11 s of CPU; the state `dropped` of `capture.js` checks the real one.

Captures: `node ctos-profiler/capture.js <out-dir> [state …]`. With `--play`, it plays one evening from a fresh visit with real keys, without the hooks, and prints the time of each step.

## What still differs from the game

- The game is lit and modelled like a film. Here people and houses are simple shapes; the card, not the street, is the copy.
- The card stands near its person. In the game it keeps to one place beside the player.
- The jump has fewer torn, smeared surfaces than the clip.
- The wires form a flat net before the visitor. In the game one goes along them from node to node.
- The puzzle of turning rings has no frame behind it: its look is the tribute's.
