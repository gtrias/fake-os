# DUNEGLASS — homage to the navigation console of HighFleet (2021)

## Intent

Rebuild the console from which one commands the fleet in HighFleet, and the moment that makes it memorable: you hear a stranger on the radio, and you draw what you heard on the chart with your own hand. The reference dossier is `memory/research/highfleet-nav.md`. The frames are in `refs/highfleet-nav/`.

It is a homage. Places, proportions and colours are measured, and the behaviour of the controls comes from the official manual. The name, the badge, the ship, the people, the map, the letters, the texts and the sounds are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**

| Screen | Dossier | Frames |
|---|---|---|
| The chart inside the console | S1 | `steam_ss10_module_closed`, `steam_ss26_map_zoom`, and the other two |
| The listening post | S2 | `steam_ss01_radio_open`, the only one |
| The radar | S3 | `steam_ss20_radar_open`, the only one |

**Non-goals**
- The heat sensor, the radar warning wheel and the look of a decoded message: no permitted frame shows them.
- Fights, towns, shipyard, talks and menus. They are other scenes.

**Anti-goals**
- No name, label, badge, ship, place, person, text, texture or sound of the game in the interface. `test.js` looks for the names.
- No satellite photograph. The ground inside the ring is noise with light on it.
- No weapon. The launch desk fires flares, the aircraft are two gliders that look for people.
- No dead end: a call that is missed comes again, a bad bearing leads to a third one, and the wind is free.
- Everybody is a grown-up who calls because they want to be found.

## The search

1. **Telephone.** It blinks. Lift it, and the listening post slides out.
2. **Band, voice, direction.** One lamp blinks under three keys. The big knob brings up the first meter, the wheel the second one.
3. **Keep.** The words appear on the chart, with the bearing on yellow. The bearing is the one the visitor read, not the right one.
4. **Ruler.** It starts where the ship listened. Turn it to the bearing and put it down.
5. **To one side.** Fly to another place. The telephone blinks again there.
6. **X.** Where the lines cross. Fly to it.
7. **Ladder.** When Nim sees them in the yellow ring, fly over and lower it.

| Rule | Value |
|---|---|
| One second | 5 minutes on the chart; 15 with `Hurry` |
| Speed | 110 or 60 km/h, 35 with empty tanks |
| Yellow ring | 40 km |
| Listening window | 150 s for the first call, then 100 s |
| A clear bearing | within 6 degrees; up to 25 it is kept with gaps in the words |
| A line belongs to a bearing | from the same place, within 4 degrees |
| Radar | 90 km, or 140 km in a sector of 60 degrees; one turn in 6 s |
| Flare | seen from 330 km; the answer comes as a call |

All of these are ours. When the voice is heard close to the X, the sentence says so and offers to follow the new line.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Telephone | `P` | the telephone |
| Band | `1` `2` `3` | the three keys |
| Knob, wheel | `←` `→`, with `Shift` ten steps | drag round, or mouse wheel |
| Keep | `K` | the key in the striped field |
| Ruler, compass | `R`, `C`; arrows turn and stretch, `Enter` puts | click for the end, or drag from another start |
| Pencil, eraser | `X`, `E`; arrows, `Enter` | click |
| Set a course | arrows on the chart, `Enter` | click, or right click |
| Move, enlarge | arrows, `+` `-` | drag, mouse wheel, or the two buttons on a narrow window |
| Radar | `D` | the round cover; the tube closes it |
| Glider deck | `G` | the round key with the arrow |
| Flare, horn | `F`, `H` | red key, grey key |
| Ladder | `L` | the lever |
| Ask the captain | `B` | the third round key; each name key asks one of the crew |
| Hold the time | `Space` | button in the bar |
| Put a tool or a page away | `Esc` | right click |

`Enter` and `Space` press a button when a button has the focus.

## How it's built

```
highfleet-nav/
├── index.html    # The bar, the place of the console, the sentence and its buttons
├── style.css     # Where the panels stand; a column on a narrow window
├── letters.js    # One set of strokes: square for the glass, round for the plates
├── metal.js      # Plates, rust, screws, knobs, counters, lamps
├── console.js    # Twelve panels at the measured points
├── chart.js      # The glass: map, rings, tools, messages
├── search.js     # Ship, callers, radio, radar and rules; no picture
├── app.js        # Keys, pointer, time, sound, buttons
├── test.js       # Whole days by the rules, then one in headless Chrome
├── capture.js    # States, comparisons, and a first visit with real keys
└── compare/      # Frame at the left, tribute at the right
```

- **One point is one point.** The frames are flat pictures of 1920 x 1080, seen from the front, so there was no perspective to correct. Every corner and centre was read on enlarged parts of them and used as a coordinate.
- **Metal from noise.** A plate is a colour from top to bottom, then dirt, rust, running rust, a light and a dark edge, chips and grain. A panel is painted once; only needles, lamps, counters and knobs are drawn again.
- **Real buttons.** Each control is an HTML button or slider without a picture, over its painted panel. The keyboard and a screen reader find all of them.
- **The panels slide over the glass.** A press on their metal does not reach the chart: the page looks at the painted panel at that point. A knob taken while its panel still slides turns round the place where it will come to rest, so only the hand turns it.
- **No WebGL.** Panels are painted one at a time, so that a key gets its answer between two of them. When three pictures in a row take longer than 60 ms, the chart gets fewer points, and it gets them back when pictures are quick again.
- **Nothing moves, nothing is drawn.** At rest the page looks at the time about five times a second and draws only what changed. Reduced motion takes away the slides, the blinking and the bands on the glass.

Colours and labels: see the [sheet](highfleet-nav.html).

## Test

`node highfleet-nav/test.js` (needs Chrome; `--rules` for the part without it). A navigator who does what the sentence says finds all four callers: with exact bearings, with bearings 5 degrees off, and with rough ones. Then the meters, the time limit, wrong lines, empty tanks, radar, glider and flare. Then one visit in Chrome with real keys and a real mouse, with the clock of the tribute moved by hand: the first `Tab` and `Enter`, the knobs by key, drag and mouse wheel, a wheel taken while the radio still slides in, both ways to draw a line, the ladder, the focus at every step, the measured points, 360 px and reduced motion.

Captures: `node highfleet-nav/capture.js <out-dir> [state …]`, `--compare`, or `--play [n]` for a whole visit in real time.

## What still differs from the game

- The metal is noise and light, not hand-painted: fewer chips, simpler cables, no small print.
- The frames are darker at the right and warmer at the left, and differently in each. The tribute has one light.
- The telephone and the wheel of the aerial have less detail, and the hose and plug of the radio are simpler.
- In the game the ship can fly on while one listens. Here it stops, so that a bearing belongs to one place.
- The small tube shows one mail ship, not a fleet.
- Two large pictures of the frames are left out: the scores and the reputation sign. They belong to the game, not to the machine.
