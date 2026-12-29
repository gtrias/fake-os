# CLOSCA — homage to the suit display of Half-Life (1998)

## Intent

Homage to the display of the protective suit in *Half-Life* (1998), by Valve: a few
amber figures laid over the scene, without frames or panels, that light up when they
change and go dim again. Reference dossier: `memory/research/half-life-hev.md`.
Frames: `refs/half-life-hev/`.

The dossier says that the name, the logo, the people, the places, the phrases, the
pictures and the sounds are protected. This one is called **CLOSCA** (the shell of
an egg or a snail, in Catalan). Its suit, works, crew, tools, signs, figures, words
and sounds are our own. Composition, colours, thresholds and times follow the frames
and the client code that Valve publishes.

## Goals / Non-goals / Anti-goals

**Goals:**

| Screen | Dossier | Source |
|---|---|---|
| Health, energy, ammunition, lamp | S1 | four store images; code for thresholds and times |
| Five columns of tools | S2 | recording, 1617.75, 1745.5 and 1751.25 s; code |
| Warnings: side of a blow, what hurts, things taken | S3 | see below; code |
| The suit goes on, and speaks | S4 | recording, 504.5 to 514 s; code for the queue of the voice |
| Texts of the ride | S5 | recording, 0 to 18 s |

**Non-goals (not built):**

- S6, the display of *Half-Life 2*: pale yellow, with panels and labels. Only this mention.
- A second line for secondary ammunition, a radiation counter, drowning, enemies.
- The other nine signs of kinds of damage: the walk has three dangers with a sign.

**Anti-goals:**

- No name, phrase, picture or sound of the game in the interface. `test.js` looks for them.
- No frame of the game on the site: only links to the source.
- Nothing here is fired at anybody. The tools break planks, plug leaks, earth water and knock latches.

## Two things the frames show that the dossier did not have

- **The mark of a blow from the front.** Store images `70_00` and `70_03` show it: a
  red wedge, about 120 × 40 px, its upper edge at y 240 of 768. The code puts it at
  `height / 2 − 3 × 48`, which is 240. The code tints it with the colour of the
  health, amber at 94, and the picture is red, so the red must be in the drawing itself. The
  other three sides have no frame: here they are the same wedge, turned.
- **The lamp in red.** Store image `70_06` shows it with an empty battery.

The same images settle a doubt about the colours. In `70_10`, a quiet scene, the
figures add (100, 63, 0) to the background: exactly the 100 out of 255 of the code.
In `70_00` they are twice as bright because the player has just been hit and has just fired.

One reading of the code differs from the dossier: when the health is low, its cross and its
figure turn red, but the thin bar beside them is always filled with amber.

## How to use it

| Action | Keyboard | Pointer |
|---|---|---|
| Look | `←` `→`, `PgUp` `PgDn` | drag; or `L`, and the mouse alone |
| Walk, step aside | `W` `S` `A` `D`, `↑` `↓` | hold the buttons |
| Jump | `Space` | button |
| Open a column, next tool in it | `1`–`5` | buttons, or the cells on the picture |
| Take the chosen tool; use it | `X` or `Enter` | click or tap; the tool aims where you point |
| Close the columns | `Esc` | — |
| Switches and wall posts | `E`, hold | button Hand |
| Refill, lamp | `R`, `F` | button; tap the lamp on the picture |
| Skip the ride, try again | `Enter` | button |
| Sound | `M` | button |

The way out: suit room → pry bar (`1`), planks → foam gun (`3`), three leaks → rods
(`5`) into the live water, or over the crates → mains switch → along the ducts above
the gas → stud driver (`3` twice), two latches, bridge → down the ledges → lever of
the hoist. A line under the picture gives each step. There are wall posts for energy and
health, and first aid boxes and cells on the floor. A fall into the great shaft, or no
health, goes back to the last safe place.

## How it's built

```
half-life-hev/
├── index.html   stage, line of help, buttons
├── style.css    page; the display is added to the scene with plus-lighter
├── map.js       the works, carved with boxes; lamps, pipes, signs, places of things
├── rules.js     body, suit, tools, dangers, voice. No screen and no sound
├── scene.js     the picture, in WebGL 1; surfaces and light are made at the start
├── hud.js       the display, on a canvas of its own
├── app.js       keys, pointer, sound, loop
├── test.js      a pilot that plays the whole walk; rules; the page on a DOM stub
├── capture.js   captures and real runs in headless Chrome
└── compare/     frames next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside the folder.

**The display.** Intensities are numbers from 0 to 255, as in the code: amber #FFA000
times the intensity, added to the picture. Health and energy go from 228 to 100 in 5
seconds and ammunition from 200, 20 a second. Red #FA0000 from 25 of health down, at
full strength from 15. Lamp at 100 or 225, #FF1010 under a fifth of battery. Positions
come from the code (figures of 20 × 24 px, 36 px above the lower edge) and agree with the
frames to 2 px at 1024 × 768. The energy group is the exception: the code of
today puts it at three widths of its picture, the frames at a fifth of the screen, and here
the frames win.

**The works.** The rooms are boxes taken out of solid rock. The same cells serve for the
walls, for what stops the body and for how far a line goes. Each surface gets a small
map of the light of its lamps, with shadows, in three parts: always on, with the mains, and
flickering. It is done once, at the start: about two seconds on a busy machine.

**The rules.** Energy takes 80 % of a blow at half price, and nothing of a fall. Falls
hurt above 580 units a second and kill at 1024. The voice has a queue of four, 3.5
seconds between sentences, and a time without repeating each one.

**Tests and captures:**

```bash
node half-life-hev/test.js
node half-life-hev/capture.js /tmp/closca          # all states
node half-life-hev/capture.js --play /tmp/closca   # real keys, mouse and touch, 1440 and 360 px
```

On a machine without a graphics
card, the real runs draw one picture in eight.

## Motion and sound

With `prefers-reduced-motion` the shaft stays dark during the ride and its texts come
whole; there is no shake, sway, flicker, moving steam or red flash. Steam, gas and arcs
are drawn still. Sound is synthesised and off by default. With sound on, the voice is
the one of the browser, or a murmur where there is none; its words are always on the picture
and in the page.

## Provisional

- **Three of the four sides of a blow** (I): turned from the one that is seen.
- **Signs of heat, current and gas** (Empty): place, blink and life are in the code; no frame shows a drawing. Size of 64 px (I).
- **Red health** (B): colour and thresholds from the code; no frame shows it.
- **When the suit speaks, and what it says** (I): the order and the gaps are the game's. The sentences, and the warnings on entering a place, are ours.
- **Place of the spoken words** (I): the game does not write them.
- **Length of the welcome** (Empty): two sentences here.
- **Letter of the texts** (Empty): not identified; a bold humanist one of the system.
- **Strength of steam, water and gas, walking speed, refill time** (I): chosen for this walk.
- **Phone layout** (I): no frame shows one.

## Sources

`robots.txt` read on 2026-12-29. `store.steampowered.com` closes only paths that were not
used; its picture host has none (404). `archive.org` closes only `/control/` and
`/report/`; its file host has none (404). The recording was uploaded by its own author
(licence CC BY-NC-ND 3.0); its frames are only a private reference. Nothing comes from YouTube.

| Files in `refs/half-life-hev/` | Address |
|---|---|
| `steam-70_00.jpg`, `_03`, `_06`, `_10` | store images `0000002354`, `0000002344`, `0000002347` and `0000002351` of <https://store.steampowered.com/app/70/> |
| `steam-280_01.jpg` | store image `0000000188` of <https://store.steampowered.com/app/280/> |
| `steam-220_06.jpg` | a store image of <https://store.steampowered.com/app/220/>, for contrast |
| `g-*.jpg` | [“Half-Life Gameplay – Part 1 – No Commentary”](https://archive.org/details/hl1part1), by Gametacle; the number is the second |

- B: [client and server code](https://github.com/ValveSoftware/halflife), published by Valve: `cl_dll/hud.h`, `health.cpp`, `battery.cpp`, `flashlight.cpp`, `ammo.cpp`, `ammohistory.cpp`, `message.cpp`; `dlls/player.cpp`, `player.h`, `items.cpp`. Read for numbers; no line of it is used.
