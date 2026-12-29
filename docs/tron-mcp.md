# CUSTOS — tribute to the computers of Tron (1982)

## Intent

Homage to the computers of the real world in *Tron* (1982): the executive's
glass desk, the terminals of his company and the aiming screen of the laser.
Reference dossier: `memory/research/tron-1982.md`. Frames: `refs/tron-mcp/`.

The dossier asks for own names and texts, so the program is called **CUSTOS**,
the company **NORVANE**, and the people Arden, Marlowe and Reeve. The plate,
the pictures, the access request, the password, the words of the panels and
the closing phrase (`NOTHING FOLLOWS`) are the tribute's. The program has no
face: in the real world of the film it is only text and voice.

## Which screens have a frame

| Screen | Permitted frame | State |
|---|---|---|
| S1 Glass desk | `bluscreens_10`, `laughingplace_3`, `bluscreens_21`, `filmgrab_24`, `filmsite_tron26` | layout measured |
| S2 Company terminal | **none** | layout from the numbers of the dossier; own case. `filmsite_tron12` shows another terminal, the one at home: used only for the letters |
| S3 Laser | `filmsite_tron28`, 160 px wide, cut at both sides | layout measured, 1 px of it is 9 here |

Until a permitted frame of the company terminal is found, this tribute waits
and is not counted.

A first version was measured on stills of a gallery that shows a bot check.
Those stills were removed, with everything traced from them, and the screens
were measured again on the frames above.

## Corrections to the dossier

1. **The desk has a keyboard.** `bluscreens_10` shows the executive typing on
   it, lit under the glass, while his request is being written beside it. The
   dossier says nobody types.
2. **The "red hexagonal keys" are not keys.** `filmsite_tron26` shows eleven
   red squares joined by bars. They fit the "connected red shapes" that the
   dossier lists among the pictures of the voice insert (I). Here they are a
   picture.

Also seen: the small panel carries the company's plate and a sixth, small red
key (`bluscreens_10`); on the desk there are a number pad, a panel with a
green and a red line, a window with a blue picture and a list in an orange
frame (`laughingplace_3`).

## Goals / Non-goals / Anti-goals

**Goals:**

- S1 Glass desk: open the session on the glass keyboard, then talk. The desk
  from above, two closer views and the voice insert.
- S2 Terminal: typed requests under `REQUEST:`, the withdrawal of access with
  date and closing phrase, and the machine taking the screen.
- S3 Laser: scan, lock and activate.

**Non-goals (not built):**

- The last screen of the desk, in green serif letters (`filmsite_tron92`,
  160 px): too small to read its layout.
- The home terminal (dossier S4), and the number pad on the desk.
- Audible voice and sounds: not documented.
- The face of the program inside the computer world.

**Anti-goals:**

- No name, logo, dialogue or closing phrase of the film. Only the generic
  labels of the dossier are kept: REQUEST, ACCESS CODE, PASSWORD, MODE, SCAN,
  LOCK, TARGET, LOCK ON, ACTIVATE.
- No images from sites that refuse agents or show a bot check.

## How to use it

| Screen | Keyboard | Pointer |
|---|---|---|
| Any | `F1`-`F3` change screen | tabs |
| Desk, session | type a request that names CUSTOS, `Enter`, password `KEYSTONE`, `Enter` | keys in the glass, or "Type the request for me" |
| Desk, talking | write in "Your voice", `Enter` | suggested questions |
| Desk, small panel | `1`-`6`; `Esc` shows the whole desk | keys of the panel, or the buttons |
| Desk, door | `L` lets him in, `S` sends him away | the green or the red line |
| Terminal | type and `Enter`; `HELP` lists the requests | buttons that type for you |
| Laser | `S` scan, arrows aim, `L` lock, `A` activate, `R` bring him back | buttons, drag to aim, ACTIVATE on the screen |

The voice field is outside the desk on purpose: it stands for speech.
On the terminal, `ACCESS CODE 9` and then `PASSWORD HERON` wakes the laser.

## How it's built

```
tron-mcp/
├── index.html   three screens and their consoles
├── style.css    colours as CSS variables, 360 px, reduced motion
├── shapes.js    measured data, each number with its frame
├── app.js       drawing (SVG and one canvas) and behaviour
├── test.js      DOM-stub tests
├── capture.js   captures with headless Chrome; fails on console errors
└── compare/     each frame next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside
the folder.

**The desk.** One camera, recovered from `bluscreens_10` with two vanishing
points. In units of a fifteenth of the keyboard, the panel comes out square,
the typed line straight and both long edges of the table parallel, within 0.2
units. `laughingplace_3`, taken from the other side, fits the same plane with
1.7 px of error and gives the door panel, the window and the list. The closer
views are the same camera, enlarged.

**The voice insert.** Fitted on `bluscreens_21` with 1.7 px of error; the
heights of the lines of `filmgrab_24` agree within 3 px. The 34 boxes and 49 links of
the flow chart are traced from `bluscreens_21`, with dashes instead of words.

**Letters.** The desk uses a 5x7 dot face, proportional (I takes three dots, a
space three), checked against five lines of text. The terminal uses the same
grid with thick dots and touching lines. The laser screen uses a plain slanted
14-segment alphabet.

**Tests and captures:**

```bash
node tron-mcp/test.js
python3 -m http.server 8741 &
node tron-mcp/capture.js /tmp/custos              # all states
node tron-mcp/capture.js --probe 360 /tmp/m.png   # 360 px wide
```

## Provisional

- **The whole company terminal**: positions are the percentages of the
  dossier; letter shape from the home terminal; case and plate own (I).
- **All timing** (I): no clip could be used. Text runs at about 14 letters per
  second, within the 10 to 15 the dossier estimates by eye.
- **Voice insert written letter by letter** (I): the brief asks for the pace
  of speech; the frames show the text complete.
- **Keyboard going dark** after the password (I).
- **Left half of the keyboard** (I): under the actor's hand, mirrored. The
  order of the letters and the use of the wide keys too.
- **Keys of the small panel** (I): no frame shows what they do.
- **Door** (I): the panel shows a green and a red line, unreadable, and the
  window a blue picture. The words, the lobby, the visitor and the link
  between both are the tribute's.
- **Pictures**: key, harbour, beam gun, newspaper and heat picture are own
  drawings. Size, bars and order of the red squares (I).
- **Laser**: height of TARGET / LOCK ON, shape of the letters, and the way back
  from the tape (I). Colours from the dossier.
- **Colours**: every source has its own grading; the filmsite.org copies are
  visibly boosted.
- **Narrow screens** (I): the desk is seen from straight above and the laser
  lists go under the picture. The film has no such view.

## Sources

robots.txt of each site read on 2026-12-29 before downloading, for ClaudeBot,
anthropic-ai and all agents. Downloads with an honest user agent.

| Frames | Page | robots.txt |
|---|---|---|
| `bluscreens_10`, `bluscreens_21` | [bluscreens.net](https://www.bluscreens.net/tron.html), captures 10 and 21 | all agents: only `/ajax/` and `/apps/` closed |
| `filmgrab_24` | [film-grab.com](https://film-grab.com/2020/04/22/tron/), capture 24 | all agents: only `/wp-admin/` closed |
| `laughingplace_3` | [laughingplace.com](https://www.laughingplace.com/w/articles/2020/05/03/prop-culture-8-props-from-tron-we-want-to-know-more-about/), third prop | all agents: nothing closed |
| `filmsite_tron12`, `25`, `26`, `27`, `28`, `92` | [filmsite.org](https://www.filmsite.org/tron.html) | all agents: only `/generator/` and `/service/` closed |

Not used: movie-screencaps.com and YouTube (bot check); Fandom, RetroZap, DVD
Talk, The Digital Bits and Pradt (robots.txt answers 403); ASC, Art of the
Title, HUDS+GUIS, SecondTrack, ZDNet, TweakTown, Blu-ray.com, Plot Spoiler and
Blu-ray-rezensionen (refuse ClaudeBot); Reactor (bot check); the plates of
Jonny Campbell and the captures of The Great Disney Movie Ride (the first are
credited to movie-screencaps.com, the second have the size of its files);
full copies of the film on archive.org.

Third parties, through the dossier: Jonny Campbell,
[The typefaces of cinema's computers](https://jonnycampbell.com/notes/film-computer-type/)
(5x7 cell); DVD commentary (the desk was lit from below).

Labels: A- = seen in a frame or clip, without the film's time; B = production
material; C = third parties; I = inference.
