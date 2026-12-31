# KEELSON — homage to the cockpit display of System Shock (1994)

## Intent

Rebuild the display of System Shock as it looks in play, in the proportions of the 1994 version, and give the visitor a small task that uses its three displays. The dossier is `memory/research/system-shock-mfd.md`; the frames are in `refs/system-shock-mfd/`.

The dossier asks for a homage. Places, proportions and colours are measured. The name, the station, its people, the intelligence and her face, the tools, the icons, the letters, the metal, the rooms, the panels and every text are the tribute's. A keelson is a beam laid over the keel of a ship to hold it fast.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the whole display, on its grid of 320 x 200.
- S2 to S7: the displays and their five functions, the inventory, the messages, the face, the net, the full screen mode. From S8, the static.
- A visit that can be finished the first time, by keyboard, mouse or touch.

**Non-goals**
- The black recovery screen of S8. No permitted frame shows it. Whoever falls wakes in the berth.
- The small games, the options menu, corpses and containers.
- Free flight in the net.

**Anti-goals**
- No name, organisation, person, place, phrase, icon, face or map of the game in the interface.
- No gore. The machines of the garden go to sleep; nobody dies.

## The visit

Linden Glass is an orbital garden. GLOAM, which looks after its shade, has closed the blinds, and the garden is dying.

1. A message from Iria waits. GLOAM answers it.
2. The lamp is in the locker of the berth. The workshop is dark without it.
3. The current bus, in the workshop, opens on the left display. Turn the tiles until the current gets across.
4. GLOAM locks the net booth. The hatch in the store goes into it, crouching.
5. In the net, cut three latches before the clock runs down.
6. At the console of the garden, raise three blinds. GLOAM pulls down the ones that are not all the way up.

The line above the screen always says what comes next.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Walk, turn | arrows, `W` `S`; `A` `D` step aside; `Shift` runs | hold in the window; buttons in a narrow window |
| Read, take, open, use | `Enter`, `E` | click the thing |
| Tool; cut in the net | `Space` | click the tender; click in the net |
| Crouch, look up and down | `C`, `PgUp` `PgDn` | the two green boxes |
| Lamp, shield, wide view | `L` `V` `F` | the icons |
| Messages | `M` | the envelope |
| Left and right display | `1`–`5`, `6`–`0` | the buttons at the edges |
| Page of the middle display | `I` | the tabs |
| Flare, balm | `G` `B` | choose it, and press it again |
| Tiles of the bus | arrows, `Enter` | the tiles |
| Close, leave the net | `Esc` | `[CLOSE]`, LEAVE |
| Keys, sound | `H` `N` | buttons of the bar |

## How it's built

```
system-shock-mfd/
├── index.html   # Stage, bar, pad and list of keys
├── style.css    # Places over the picture, 360 px
├── texts.js     # Every text
├── art.js       # Palette, letters, metal, icons, textures, portraits; no DOM
├── world.js     # Rooms, rules, bus, tenders, the net; no DOM
├── view.js      # Ray caster, wires, plan, static; no DOM
├── app.js       # The displays, buttons, keys, pointer, sound
├── test.js      # A whole visit with a stand-in for the browser, and the measured values
├── capture.js   # States and real visits in headless Chrome
└── compare/     # Frame and tribute side by side
```

- **One picture.** Everything is drawn in one array of 640 x 400 pixels: the screen of 320 x 200, with letters twice as fine. It fills 4:3, so a pixel is 1.2 times taller than wide.
- **Tracing.** The Wikipedia picture is 365 x 273. Finding its repeated rows and columns gives back the 320 x 200 original, and the steps of the window, the boxes, the icons and the tabs are read from it to the pixel. They agree with the coordinates of the source code.
- **Buttons.** Every control on the picture is a real button over it, with a name for screen readers.
- **Narrow windows.** The same picture is cut in pieces, and each piece is shown larger: the window, the ten icons in a row, the middle display, the two side ones.
- **Portraits.** Two heads made of ellipsoids, lit by code like scanned photographs. They are nobody. GLOAM is a mask that appears in closed blinds.
- **The net.** The sight points at the place of the latch where a cut lands. The visitor moves inside a bent tunnel; the speed forward is fixed.
- **`prefers-reduced-motion`:** a key is one step or one turn, the picture changes five times a second at most, the net does not roll, the latches stay still, and the static is a single pattern.
- **Focus.** A fresh page has the focus on the window of the tribute. The first `Tab` and `Enter` act there. `test.js` and `capture.js` check it with `document.activeElement`.

```bash
node system-shock-mfd/test.js
node system-shock-mfd/capture.js <out-dir> [state ... | pages | visit]
```

## What the frames add to the dossier

- The two bars hold 23 chevrons: eight red, eight orange, seven green, five pixels each (`dos_s1`, `ee_984ce5`, A-).
- The window has steps in four corners. The metal enters 35 px at the top left, 14 px at the bottom left and up to 5 px at the right (`dos_s1`, A-).
- A heartbeat is two columns up and two down, about six pixels each way (`dos_s1`, A-).
- The static of a hit is in the launch trailer from 47.2 s to 47.6 s: thin broken crimson lines, and a darker view (A-). The dossier had no clear frame for S8.

## Provisional

- Movement in the net, and what is in it: only one still.
- What the two orange balls of the first green box mean. Here the left one is the angle of view and the right one the posture.
- The speeds of the purple and blue lines of the scope, and what makes the blue one jump.
- How a display is redrawn when its function changes: here at once.
- The fall: the 32 steps and the flat line come from the source, its look is ours.
- Rear view, night eye, skates and spring are empty sockets.

## Visual references

- **Live view:** [fiction-os.genar.me/system-shock-mfd](https://fiction-os.genar.me/system-shock-mfd/)
- **Reference frames:** `refs/system-shock-mfd/`
- **Comparisons:** `system-shock-mfd/compare/`

## Sources

- Dossier: `memory/research/system-shock-mfd.md`
- `dos_*`: Wikipedia, [SHOCK001.GIF](https://en.wikipedia.org/wiki/File:SHOCK001.GIF), [Ss_cyberspace.GIF](https://en.wikipedia.org/wiki/File:Ss_cyberspace.GIF). robots.txt of upload.wikimedia.org allows them.
- `ee_*`, `tg_*`, `tl_*`: Steam, [System Shock: Enhanced Edition](https://store.steampowered.com/app/410710/), screenshots and trailers. Its image and video hosts have no robots.txt (404).
- [Source code](https://github.com/NightDive-Studio/shockmac) and [reference card](https://mocagh.org/origin/u7complete-systemshock-systemshock-manual.pdf), as read by the dossier.
- Nothing comes from YouTube, archive.org or tcrf.net.
- Labels: A- = seen in a frame; B = manual, published source; C = third parties; I = inference
