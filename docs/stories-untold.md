# EBBTIDE — homage to the screens of Stories Untold (2017)

## Intent

Rebuild how the old screens of Stories Untold look and work: a text adventure on a wooden television
whose events reach the room around it, the tape that loads it, a green computer with a manual, a bench
of instruments and a shore radio. Places, bend, colours and times are measured on frames. The reference
dossier is `memory/research/stories-untold.md`. The frames are in `refs/stories-untold/`.

It is a homage, not a copy. The name, the adventure, the title picture, the seal, the labels, the
photographs, the box and the lettering are the tribute's own. The *ebb tide* is the water going out;
the adventure happens in the slack water after it, when nothing moves.

## Goals / Non-goals / Anti-goals

**Goals:** S1 to S5 of the dossier, in one story with an end: an adventure with a proper parser, one
experiment in three tests, and a message to a boat.

**Non-goals (not built):** the microfilm reader (S6), which the permitted frames show only small and from
afar, and the hospital corridor of the last episode (S7), which has no screen.

**Anti-goals:**

- No name, title, phrase, code, brand, seal, person or sound of the game. `test.js` looks for them.
- None of the family story of the game. Nothing gory.
- No frame of the game on the site: only links to the sources.
- Never more than three flashes a second, and none with reduced motion.

## How to use it

| Action | Keys | Press |
|---|---|---|
| Write to the adventure | type, `Enter` | the field, or a word button |
| End the tape, a page or a reply | any key | the screen |
| Look at the whole room, or only the television | `Tab` to `Lean in` | `Lean in` |
| Pick up the telephone of the room | `answer telephone` | the telephone |
| Turn pages of the manual | `0` to `3`, arrows, `Enter` | the buttons, the screen |
| Instruments, receiver | `Tab`, `Space`, arrows | the controls, or the instruments in the picture |
| Go to a screen | `F1` to `F4` | the tabs |

On a fresh visit the keyboard is on the line of the television. The first `Tab` goes on to the buttons
under the picture, never to the bar.

## The story

**Slack Water** has three places and one problem: the last boat sees two lights and cannot come in. One
is the lamp that the player lights in the window. The other is a television, in an office, with somebody
in front of it.

| In the text | In the room of the television |
|---|---|
| the lamp in the window is lit | the desk lamp flickers and goes out; the clock blinks to 00:00; the second photograph has a light |
| the telephone rings | the telephone on the wall rings too |
| after the call | something writes on the visitor's own line |
| the clock starts again | the clock radio runs to 23:40 |
| the player looks at the person | a figure stands in the glass |
| the television is turned off (its own switch works too) | the picture closes, the room is dark, and the tape loads again, broken |
| the box is taken | the telephone rings, and this time it is for the visitor |
| the boat is in | the lamp comes on again |

**Parser.** 42 verbs with their synonyms, 26 things, first letters (`exa lam`), particles in both places
(`turn off the lamp`, `turn the lamp off`), `it`, `then`, questions that wait for an answer (`Take what?`),
`again`, `undo` for up to 60 turns, `hint`. A word it does not know is named in the reply and costs no turn.
`test.js` tries every verb with every thing in seven points of the story: 5,000 lines or more, none without
an answer, all inside the band of four lines.

**The bench.** Each test has the settings that the manual gives, but one: the note of the box, which is
found by looking, because the picture shakes less the nearer it is. The green button says which setting is
missing.

**The radio.** The code is the hour of the last boat, and the note on the terminal says so. The boat is a
bright line in the waterfall. What the visitor writes to her is the last line of the adventure.

## How it's built

```
stories-untold/
├── index.html    picture, controls of the four screens, bar of the site
├── style.css     the page
├── font.js       the letter of the television, dot by dot
├── core.js       the adventure: parser, places, replies, undo. No page
├── lab.js        rules and texts of the bench, the manual and the radio. No page
├── view.js       WebGL 2: bend, halo, grain, and light of the glass on the room
├── rooms.js      the television room, painted lit and dark
├── screens.js    what the television shows: story, tape, title picture
├── benches.js    the other three rooms and their screens; what can be pressed
├── app.js        events, camera, keys, pointer, sound
├── test.js       parser, story, bench, radio, and a whole visit on a stand-in for the browser
├── capture.js    captures, and whole visits in Chrome
└── compare/      each frame next to the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests.

```bash
node stories-untold/test.js
node stories-untold/capture.js <out-dir> [state ... | story | phone | calm | flash]
```

A room is painted once, in pixels of the frames (1920 × 816), with a hole where the glass is. The screen is
drawn flat and a shader bends it into the hole. Without WebGL 2 the same room is drawn with a straight glass.
A computer that needs more than 70 ms for a picture gets a smaller one.

## The glass

The bend of the television was fitted by least squares to the still of the dark room: 206 points on the
edges of the title bar, the two rules and the entry band, 21 on their ends, and 22 letters. With *X* and *Y*
the frame in units of 270 and 225 px from (405, 428):

```
(a, b) = homography(X, Y) − m        m = (−0.9765, −0.2288)
(u, v) = (a, b) · (1 + 0.0296 r² + 0.0078 r⁴) + m        r² = a² + b²
column = 21 + 22 u        line = 11 + 11 v
```

The bar and the rules come out straight to 0.03 of a line or better (0.6 px), and the letters to 0.16 of a
column. On that flat screen everything has a round place:

| Part | Lines, from the top of the text |
|---|---|
| Title bar | −1.44 to −0.49, letters at 0.8 of the size |
| Text of the place | from 0; a line is ten dots, a letter six |
| First rule; reply | 11.23; from 11.6 |
| Second rule; entry band | 16.11; 16.58 to 18.08, letters at 17 |
| Tape: dark field; picture | −0.3 to 17.7; 0.36 to 17.1 |

The other three glasses were fitted on their edges and, in the terminal, on the box of the code.

## What the frames add to the dossier

- The entry band is **lighter** than the background and grey-green, `#515654`, not a little darker.
- Yellow letters have a red shadow at their right; the white ones of the entry line, a blue-green one.
- The title bar is wider than the text: 44.6 letters.
- The receiver has six fine tuning keys, from three minus signs to three plus signs. The still cuts the last.
- The border of the tape has three sizes of stripes: about 0.7, 1.9 and 1.5 lines for each pair.

## Times

| What | Value | Source |
|---|---|---|
| Reply | 20 letters a second | trailer, 15.3 to 17.8 s (A-) |
| Tape: red stripes, wide ones, thick red ones, colour | 0, 0.9, 3.5 and 6.7 s | trailer, 2.3 to 9.7 s (A-). It is edited: the game may take longer |
| Second start: white, stripes, broken picture | 0.8 s; about 3 s | trailer, 22 to 28.7 s (A-) |
| Upper lines tremble | 1 s | trailer (A-); that the story causes it is inferred (I) |
| Line that writes itself | 6 letters a second | the player's hand in the trailer (A-); the idea is ours |
| Seal of the manual | 4 s | trailer, 34.5 to 38.5 s (A-) |

Any key goes on. **Reduced motion:** the title is whole at once, nothing flashes, trembles or flickers, the
lamp goes out in one step and the camera cuts.

## Provisional

- When the text of the place changes, how fast it is written, and what the game answers to a word it does not
  know: no permitted source shows it.
- That the lamp goes out because of the text. The dossier has the two states of the room, not the change.
- Pages of the manual: no readable frame. The layout is ours; the seal and the green are measured.
- What the instruments do comes from a guide (C). The tests, the values and the three views are ours.
- The step between the code and the sending on the terminal, and the moving waterfall: not seen.
- Lettering: the television's is drawn for the tribute, close to the frame. The condensed capitals of the
  terminal are the system's sans, squeezed.
- Room in motion: the camera of the trailer moves slowly; here it leans in to read and sits back when
  something happens.
- Sound is synthesised here and off by default. Trailers have music over the game's sound, so none was studied.

## Visual references

- **Live view:** [fiction-os.genar.me/stories-untold](https://fiction-os.genar.me/stories-untold/)
- **Reference frames:** `refs/stories-untold/`
- **Comparisons:** `stories-untold/compare/`

## Sources

robots.txt read on 2026-12-29: store.steampowered.com closes only paths that were not used; its image and
video hosts have none (404). Nothing comes from YouTube.

| Files | Source |
|---|---|
| `ss_*` | [Stories Untold on Steam](https://store.steampowered.com/app/558420/), stills of 1920 × 1080: [dark room](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/558420/ss_ac4195725ed0a72e03223055303b912d36ed364c.1920x1080.jpg), [title](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/558420/ss_924cd30d76f368bd78cd68b81b85b8ad6d549cc7.1920x1080.jpg), [bench](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/558420/ss_0fbc97d86f6d2bd3a0c981a7dc557573ffa81a77.1920x1080.jpg), [terminal and receiver](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/558420/ss_40beee743e8a7eade66cadb3ec01ee94b5c654f4.1920x1080.jpg) |
| `tl_*`; the number is the second | [Launch trailer](https://video.akamai.steamstatic.com/store_trailers/558420/89224/148d65f948808f0cebbfeb6ec8a661ccbc3532a4/1750551241/hls_264_master.m3u8) of the same page, 1920 × 816 |
| `ta_*`; the number is the second | [Accolades trailer](https://video.akamai.steamstatic.com/store_trailers/558420/95594/c5eb7d5953961f53be54d3492960bb925be990e9/1750551248/hls_264_master.m3u8), 1920 × 1080 |

- The makers on the prototype and the game: [The House Abandon](https://screenburn.com/development-updates/2016/9/5/the-house-abandon), [Stories Untold Eve](https://screenburn.com/development-updates/2017/2/26/stories-untold-eve) (B), read by the dossier.
- Credits: [Wikipedia, Stories Untold](https://en.wikipedia.org/wiki/Stories_Untold_(video_game)) (C).
- What the instruments do: [walkthroughking.com](https://walkthroughking.com/text/storiesuntold.aspx) (C), read by the dossier. No solution is copied.

Labels: A- = seen in a frame, with its source; B = production material; C = third parties; I = inference.
