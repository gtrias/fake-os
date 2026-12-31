# WEIR — homage to the wall relay and base terminals of Doom (2016)

## Intent

Rebuild the security relay that the player touches in the first minutes of Doom, with its measured layout and times, and the terminals, signs, visor and menus of the same base. The dossier is `memory/research/uac-terminal.md`; the frames are in `refs/uac-terminal/`.

The dossier asks for a homage. Places, proportions, colours and times are measured. The name, the mark, the station, its people, its accident, the map, the pictures, the icons and every text are the tribute's. A *weir* is a low dam that holds water back and lets some of it pass.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the relay, all its states, at the measured times.
- S2 to S6: the wall terminal, the visor and the display, the menus, the signs, the power board, the drone and the lost picture.
- A visit that can be finished the first time, by keyboard, mouse or touch.

**Non-goals**
- S7, a screen of the intelligence of the base, and S8, the wall screens of the energy tower. No permitted frame shows them.
- The fourth tab of the menus and the hologram of the speaker.
- Walking. The corridor is one wall with six things to use.

**Anti-goals**
- No name, mark, organisation, person, phrase, icon or map of the game in the interface.
- No enemies, weapons, gore or hell.

## The visit

1. The relay says that main power is lost. FULL REPORT starts the survey; it ends in a call from Marta Quer.
2. The visor finds its marks, and the corridor opens.
3. The wall terminal has five records. One system leaked current before the main bus tripped at 03:14:19. Another stopped earlier, but by hand. Cut off the one that leaked.
4. The power board starts the main power. With the leak still there, it trips.
5. The drone wakes up and gives a rack: eight cells, or seven that pump twice as fast.
6. In the menus, pumps 4 and heating 2 empty the gallery. Then sluice 5 and heating 2.
7. Sluice Nine opens.

The line under the screen always says what comes next. The system that leaks, its times and its current change with every visit. Warmth falls until the heating runs; it is a warning and never ends the visit.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Choose, press | `Tab` or arrows, `Enter` | click or touch |
| Next moment of the report | `Enter` on Skip ahead | Skip ahead |
| Step back | `Esc` | Step back |
| Suit menus | `M` | Suit menus |
| Sound | `N` | Sound, in the bar |

EARLIER shows older notes of the relay. LAMP OFF stops the red light of the room.

## How it's built

```
uac-terminal/
├── index.html   # Bar, stage, line under the stage
├── style.css    # Colours, states, 360 px
├── texts.js     # Every text of the station
├── rules.js     # State, times, what can happen; no DOM
├── art.js       # Every drawing, as SVG text; no DOM
├── app.js       # Screens, buttons, keys, clock, sound
├── test.js      # Rules, then whole visits in headless Chrome
├── capture.js   # States in headless Chrome
├── text.woff, wide.woff   # Saira and Michroma, cut to Latin, with their licences
└── compare/     # Frame and tribute side by side
```

- **Units of the frame.** `app.js` places everything with the coordinates measured on the corrected frame: 1200 x 620 for the glass of the relay, 1600 x 900 for the rest. A text is placed by its baseline and the height of its capitals.
- **The report is a function of time.** `relayAt(t)` sets the whole screen from the seconds since the touch, so it can jump, stop and be tested.
- **The map** is an invented height field. Marching squares cut it at five heights and join the pieces into paths, so the dashes run on.
- **Narrow windows.** Under 700 px the same parts stand one under another, and the corridor has a list of places.
- **`prefers-reduced-motion`:** no fades, no red lamp, no gliding; the sight and the zoom jump; the meters and the wave stand still.
- **Focus.** A fresh page has the focus on FULL REPORT. The first `Tab` and `Enter` act in the tribute, never in the bar. `test.js` checks it with `document.activeElement`.

```bash
node uac-terminal/test.js            # needs Chrome; --rules runs without it
node uac-terminal/capture.js <out-dir> [--narrow] [state ...]
```

## Times of the report

Seconds after the touch, from the dossier. The first clip starts 0.75 s before the touch; the second one follows it at 11 s, which is our join (I).

| Moment | s | Source |
|---|---|---|
| All fades but the heading | 0.5 | clip, ±0.25 s |
| Survey starts, has gaps | 1.0, 2.25 | clip |
| Title rises, red words, box | 3.0, 3.25, 3.75 | clip |
| Four lines | 4.25, 5.25, 6.25, 7.0 | clip |
| Red line and its bar | 9.0, 9.25 | clip |
| Map box, land | 12.0, 12.75 | clip |
| Three posts | 13.25, 14.5, 15.75 | clip |
| Zoom, orange box, camera | 17.0, 18.5, 19.25 | clip |
| Two cameras, last page, call | 23, 27, 31 | recording, ±2 s |
| End | 41.25 | recording |

## What the frames add to the dossier

- With two cameras, the first box is twice as wide as the second: 688 and 342 units of 1200 (`wl_187`, A-).
- The orange box over the map holds a plan in orange lines before the camera opens (`sc_8.0`, A-).
- The rings and the lamp behind the glass are darker after the alert state (`sr_2.25`, `sr_10.75`, A-).
- The lost picture is #a16484 in the middle (`wl_4980`, A-).

## Provisional

- Sounds: the dossier did not listen to the game.
- Typefaces: not identified. Michroma and Saira are the nearest open ones we know.
- The red drawing over the first camera: described by the dossier; the frame kept here does not show it.
- What the list of the terminal, the tabs and the switches do in the game.
- Movement in the menus and on the hall screen.

## Visual references

- **Live view:** [fiction-os.genar.me/uac-terminal](https://fiction-os.genar.me/uac-terminal/)
- **Reference frames:** `refs/uac-terminal/`
- **Comparisons:** `uac-terminal/compare/`

## Sources

- Dossier: `memory/research/uac-terminal.md`
- `iig_*`, `sr_*`, `sc_*`, `tt_*`, `cal_*`: [Interface In Game, Doom](https://interfaceingame.com/games/doom/), stills and clips. Its robots.txt allows everything.
- `wl_*`: [World of Longplays, “PC Longplay DOOM (2016)”](https://archive.org/details/PC_Longplay_DOOM_2016v2) on archive.org, the original file; the number is the second. robots.txt closes only /control/ and /report/.
- `td_10.5`: [Steam, DOOM](https://store.steampowered.com/app/379720/), trailer at 10.5 s. Its video host has no robots.txt (404).
- Fonts: [google/fonts](https://github.com/google/fonts), Michroma and Saira, SIL Open Font License.
- Nothing comes from YouTube, tcrf.net or scifiinterfaces.com.
- Labels: A- = seen in a frame; B = production material; C = third parties; I = inference
