# TRACES — homage to the augmented reality of Tacoma (2017)

## Intent

Rebuild how the recordings of the station look and work: figures of light, one colour each, that act an evening
again in real rooms; a small bar to go back, hold and go on; and the fact that people part, so one recording has
to be seen several times. The reference dossier is `memory/research/tacoma-ar.md`. The frames are in
`refs/tacoma-ar/`.

It is a homage, not a copy. The name, the house, the people, the assistant, the story, the texts, the signs on
the figures and the sounds are the tribute's own.

## Goals / Non-goals / Anti-goals

**Goals:** S1 of the dossier in a real 3D house, and S2 to S5 inside the same visit. The visitor finds out who
turned the great lamp off, and why, and decides what to write.

**Non-goals (not built):** rooms without weight; physical terminals; the red frame on a wall; the damaged
recording.

**Anti-goals:**

- No name, person, text, sign, logo or sound of the game. `test.js` looks for the names.
- No frame of the game on the site: only links to the sources.
- No guide that solves it. The map tells where voices were missed, not what they say.

## How to use it

| Action | Keys | Press |
|---|---|---|
| Sign in; the marked action | `Enter` | `Go`; the button in the picture |
| Walk, turn | `W` `A` `S` `D`, arrows | the floor; drag to look |
| Follow a person | `1` to `4` | their button, or the figure |
| Play and hold | `Space` | the two strokes |
| Go back, go on | hold `Q`, hold `E` | hold the arrows, or press the bar |
| Own desktop | `C` | `Your desktop` |
| Close a desktop | `Esc` | the round button |

On a fresh visit the keyboard is on the name. The first `Tab` goes to `Go`, never to the bar of the site.

## The recording

Two minutes. The lamp goes out at 01:18.

| From | Kitchen | Hall | Workshop | Lamp room |
|---|---|---|---|---|
| 00:00 | supper, all four | | | |
| 00:35 | Jon and Warden count birds | Bruna calls Ada (00:40) | Teo alone with the fuses (00:41) | |
| 01:02 | | Jon looks for the key (01:09) | Ada on the radio | Bruna and Warden (01:04) |
| 01:15 | | | Jon and Teo accuse each other | **the lever**, and what the log will say |
| 01:47 | | Bruna at the door | the others | |

- A voice is heard in its own room, or at 2.4 m through an opening. Half of a line counts as heard.
- A reason can only be given after somebody has told it. The report also needs both rooms at 01:18: the lamp
  room and the workshop. Nobody was in both, so nobody can be followed once and give the whole answer.
- Desktops can be opened near their person, and only while they have them open. Each has two files that can be
  restored and two that are lost.

## How it's built

```
tacoma-ar/
├── index.html    stage, bar, label, sign-in panel
├── style.css     places in px of the 1920 x 1080 frames, times --u
├── story.js      people, ways, lines, files, panels, answers. No page
├── core.js       plan of the house, clock, hearing, ways, report. No page
├── body.js       the figures: tubes over a skeleton, for any second
├── house.js      the four rooms, from plain shapes
├── view.js       WebGL 1: rooms, figures, panels, glow
├── desk.js       the desktops, the round map, the report
├── app.js        keys, pointer, texts over the picture, sound, loop
├── test.js       the rules without a browser, then the page in one Chrome
├── capture.js    captures, and a real visit in real time
└── compare/      each frame next to the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests. Quicksand (SIL OFL 1.1) is in the
folder.

```bash
node tacoma-ar/test.js
node tacoma-ar/capture.js <out-dir> [state ... | visit]
python3 tacoma-ar/compare/compare.py <out-dir>
```

A figure is worked out from the second alone, so going back needs no memory of what was shown. Its depth is
drawn first and its colour after: only the skin shows, never the tubes inside. A picture of a quarter of the size
holds only the light; blurred, it is added at the end. Only the rooms and the people that can be seen
are drawn. The picture starts coarse and grows while the machine keeps up. On a slow one it rests after each
picture, so that keys are answered first, and the recording keeps its time. `capture.js <dir> visit` measures it.

## Measures

Px of the 1920 × 1080 stills of tacoma.game (A-):

| Part | Place |
|---|---|
| Strip | 828.5 to 1277.4 at the top, 827 to 1281 at the bottom, y 966.8 to 1013.4 |
| Dark line | in the strip, at the share of the time |
| Arrows, strokes | x 660 to 701 and 781 to 820; 713 to 769, y 958 to 1025 |
| Time, how long ago | base line at 1047, capitals of 19 |
| Label | x 809 to 1156, y 21 to 96, corners cut by 12; picture of 54 |
| Caption | x 711 to 1286, y 867 to 945 |

The workshop door is laid out over the still with four figures: floor points and figures of the same height give
an eye at 1.26 m and an opening 2.5 m away. For the visitor the eye is at 1.5 m. The panels were read after
correcting their perspective; the corners are in `compare/compare.py`.

| Time | Value | |
|---|---|---|
| Traces come back | 7 s | A-, ± 1 s |
| Going back | 24 times | A-, from two readings of the clock |
| Letters | 22 to 24 a second | provisional |
| A file is restored | 1.1 s | provisional; the ring lasts about 1 s in the trailer |
| Walk of the visitor | 1.7 m/s | provisional |

**Reduced motion:** the traces come in 1.2 s without blocks; figures change place once a second; the visitor
stands at once where they go; the ring, the beam and the birds stand still.

## Provisional

- Going on fast, closing a desktop and changing files: not seen in any frame.
- When the label comes: here it names the person in the middle of the view.
- Whether the captions belong to the system or to the game.
- The typeface: the nearest free one that was found.
- The colours of the figures, which change with the light of each room.
- S2 exists only in frames of trailers, not in a still.

## Visual references

- **Live view:** [fiction-os.genar.me/tacoma-ar](https://fiction-os.genar.me/tacoma-ar/)
- **Reference frames:** `refs/tacoma-ar/`
- **Comparisons:** `tacoma-ar/compare/`

## Sources

Read on 2026-12-29 with the name of this project as user agent. The `robots.txt` of tacoma.game has no rules;
shared.akamai.steamstatic.com and video.akamai.steamstatic.com have none (404). No bot check. Nothing comes from
YouTube, scifiinterfaces.com or film-grab.com.

| Files in `refs/` | Source |
|---|---|
| `tg_*` | `https://tacoma.game/screenshots/`: `Tacoma_Crew_Discussion.png`, `Tacoma_Observation_Dome.png`, `Tacoma_Pool_Table.png`, `Tacoma_Hub.png` |
| `ss*` | stills of the [Steam page](https://store.steampowered.com/app/343860/): `ss_5f28c187…`, `ss_52effc12…`, `ss_48d5bf31…`, `ss_51cdb08b…` |
| `td_<second>_*` | trailer “10 Minutes of Tacoma” on the Steam page, 1080p; seconds of the dossier, ± 2 |
| `ld_<second>_*` | trailer “Launch Day” on the Steam page, 1080p; ± 2 |

- [Game Informer, 13 July 2015](https://gameinformer.com/b/features/archive/2015/07/13/space-elevators-magnetic-boots-and-ar-the-futuristic-tech-of-tacoma) (B): how the system works in the story. Read by the dossier.
- [Gamereactor, 9 July 2015](https://www.gamereactor.eu/ar-sign-language-makes-sense-in-tacomas-space-station/) (B): writing with signs. Read by the dossier.

Labels: A- = seen in a still or a frame; B = the makers; C = third parties; I = inference.
