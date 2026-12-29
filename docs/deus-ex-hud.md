# SINEW — homage to the augmented vision display of Deus Ex (2000)

## Intent

Rebuild the interface of Deus Ex as it looks in play, in its default grey, with the menus and terminals behind it, and give the visitor a small errand that uses all of it. The dossier is `memory/research/deus-ex-hud.md`; the frames are in `refs/deus-ex-hud/`.

The dossier asks for a homage. Places, proportions, colours and the time of the hack are measured. The name, the depot, its people, the implants, the objects, the icons, the figures, the typefaces and every text are the tribute's. A sinew is the tough cord that joins muscle to bone.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the display in play, over a place one can walk.
- S2 to S6: inventory, implants and health, floating texts, terminals and cameras, the timed hack, the cash machine and the keypad.
- An errand that can be finished in a first visit, by keyboard, mouse or touch.

**Non-goals**
- Weapons and the ammunition box.
- The breath bar: no frame shows it.
- The pages of skills and images, and conversations with choices.

**Anti-goals**
- No name, organisation, person, place, phrase, icon or typeface of the game in the interface.
- The hack is not a puzzle. It is a clock, as in the game.

## The errand

Tram nine cannot leave without its route key.

1. The office is on the east side of the hall. The slate on the desk has the code, new in each visit.
2. The passage is watched. The watch panel, to the right of its entrance, puts the camera to sleep. It opens with the thaw or with a password, which is in the clerk's mail.
3. The keypad is on the right of the strongroom door.
4. The route key is on the pedestal.

Other ways: the splicer opens the keypad without the code; the Hush implant, from the capsule in the store room, hides one from the camera; the arc can be switched off alone. Nobody dies: whoever falls wakes by the south wall.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Walk, step aside | `W` `S` `A` `D`, `↑` `↓` | tap a thing or the floor; buttons |
| Turn, look up and down | `←` `→`, `PgUp` `PgDn` | drag |
| Use what the corners hold | `E`, `Enter` | tap it |
| Belt | `1` to `0` | the cells |
| Implants | `F2` `F4` `F8` `F9` | the icons |
| Inventory, health, implants, goals, talks, logs | `I` `H` `M` `G` `T` `L` | buttons |
| In a menu or terminal | the underlined letter | the button |
| Move a thing in the bag | `Shift` and arrows | drag, or tap a cell |
| Put it on the belt | a number | drag it there |
| Close | `Esc` | Exit, Log out |
| Colour, sound | `C` `N` | buttons of the bar |

## How it's built

```
deus-ex-hud/
├── index.html   stage, bar, our own controls
├── style.css    colours with their source, places, 360 px, reduced motion
├── world.js     rooms, light and a software renderer; no DOM
├── rules.js     health, energy, bag, implants, thaw, camera, door, goals; no DOM
├── texts.js     every text of the place
├── art.js       figures, icons, pictures on the walls, portrait
├── app.js       display, menus, terminals, input, sound
├── fonts.py     draws the four bitmap typefaces (*.woff); only to change a letter
├── test.js      rules, place and renderer
├── capture.js   captures, and two real visits in headless Chrome
└── compare/     each frame beside the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests. The typefaces are files of the folder.

- **Measuring.** The frames are direct captures at 640 × 480, so there is no perspective to correct. Every panel is placed in those pixels and scales with the stage.
- **The place** is drawn by our own renderer into a canvas of 640 × 480, the size of the recording. The light of each surface is computed once, when the page opens. On a slow machine the picture goes down to 480 or 320 wide.
- **Narrow screens.** The display keeps to the edges, the belt has two rows, and a menu becomes a column of its panels.
- **Reduced motion.** Text of a call appears at once, the message of the thaw does not blink, its letters change slowly. The camera still sweeps, because the rules need it.

```bash
node deus-ex-hud/test.js
node deus-ex-hud/capture.js <out-dir> [state ...]
```

## Where each value comes from

Seconds are those of the recording.

| Element | Value | Source |
|---|---|---|
| Body and energy, whole | `#00ff00` | 6270 |
| The same, low | `#e8ff00` at 42 % | 13200 |
| Colour in between | red = 633 × (0.795 − part), of 255 | nine bars, 4938 to 13680; within 3 of 255 |
| Panel over the scene | adds about 32 to each channel | 6270: `#2c2513` becomes `#494534` |
| Menus | `#272727`, inside `#1a1a1a`, lines `#454545` | 1950 |
| Terminals | buttons `#949696`, tab `#000016` to `#0000a3` | 4938 |
| Teal, violet, cyan | `#01696c`, `#313d85`, `#002841` | store images 1632, 1635, 1639 |
| Compass | 45° are 30 px, a mark every 3 px | 6270, 14460 |
| Cells of the bag | 53 px, 5 × 6 | 1950 |
| Bar of the hack | 169 × 12 px | 4938 |
| Hack | 10 s to get in, 25 s in all | dossier, 6722 to 6738 |
| Message 3 s, flash 0.4 s, warning 3 s, blink 1 s on and 0.33 s off | | the game's code, by the dossier |

## What the frames add to the dossier

- Store images 1633 and 1634 are in **grey**, not teal: their belt is `#727274`. Only 1632 is teal.
- With the keypad open the rest of the display is gone: body, compass, implants and belt (6240 and 21600 s).
- The energy bar and the parts of the body follow the same colour curve as the bar of the hack.
- When the call is on screen, a text opens lower, below it (330 s).

## Provisional

- The time between the last figure of the keypad and its answer; the speed of the text of a call.
- Colours under four tenths: red is an inference.
- The strength of a hit, the use of energy, the sweep and the reach of the camera, the speed of walking.
- Talks and logs: no frame of these pages was used.
- All sounds. They are synthesised here and off by default.
- The original typefaces are not identified.

## Visual references

- **Live view:** [fiction-os.genar.me/deus-ex-hud](https://fiction-os.genar.me/deus-ex-hud/)
- **Reference frames:** `refs/deus-ex-hud/`
- **Comparisons:** `deus-ex-hud/compare/`

## Sources

robots.txt read on 2026-12-29: archive.org closes only `/control/` and `/report/`; store.steampowered.com allows the page of the game; the hosts that serve the files, `dn710209.ca.archive.org` and `shared.akamai.steamstatic.com`, have none (404). Nothing comes from YouTube.

| Files | Source | Used for |
|---|---|---|
| `wl_*`; the number is the second | [PC Longplay 215, Deus Ex](https://archive.org/details/PC_Longplay_215_Deus_Ex) on archive.org, by Ironsharp for World of Longplays. Single frames of the .mkv, read at their second | every screen |
| `st_1631` to `st_1641` | [Deus Ex: Game of the Year Edition](https://store.steampowered.com/app/6910/) on Steam, for example [1632](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/6910/0000001632.1920x1080.jpg), [1635](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/6910/0000001635.1920x1080.jpg), [1639](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/6910/0000001639.1920x1080.jpg) | the other colours |

- The dossier also read the game's published code in [Shifter](https://github.com/TheLonerD/shifterdx) and [Vanilla Matters](https://github.com/TheMarkie/VanillaMatters) (B).

Labels: A- = seen in a frame, with its source; B = the game's own code or official material; I = inference.
