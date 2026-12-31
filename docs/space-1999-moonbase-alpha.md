# NORTHSLOPE — homage to the main computer of Space: 1999 (1975–77)

## Intent

Rebuild how the computer of the base looks and works: a big screen that writes in green, page by page; a
wall of panels with 81 keys without labels and a printer of paper slips; a hand communicator; tube monitors;
and the punched cards of the second year. Places, proportions and colours are measured on frames. The
reference dossier is `memory/research/space-1999-moonbase-alpha.md`. The frames are in
`refs/space-1999-moonbase-alpha/`.

It is a homage, not a copy. The name, the world, the people, the story, all the texts, the face, the signs
and the lettering are the tribute's own. A *north slope* is the side of a valley that gets no sun.

## Goals / Non-goals / Anti-goals

**Goals:** S1 to S5 of the dossier in one visit with an end. The visitor asks, reads, and answers by hand
what the computer refuses to decide.

**Non-goals (not built):** the sign of the computer room, which belongs to the series; the printer with the
wall clock; the voice of the computer.

**Anti-goals:**

- No name, person, sign, sentence or sound of the series. `test.js` looks for the names.
- No frame of the series on the site: only links to the sources.
- No answer is called wrong.

## How to use it

| Action | Keys | Press |
|---|---|---|
| Do the marked action | `Enter` | the green button |
| Other actions | `Tab`, or `1` to `9` by their order | the buttons |
| Turn the pages of the wall | `Enter` | the big screen |
| Print a slip | arrows, `Enter` | a key of the panel |
| Read one of the last six slips again | `Tab`, `Enter` | a plate of the printer |
| Put a slip or a card down | `Esc` | the picture |
| Knock back | `Enter` or `Space` | `Knock`, or the hand set |
| Go to a screen | `F1` to `F5` | the tabs |

On a fresh visit the keyboard is on `Next page`. The first `Tab` goes to `Skip to the questions`, never to
the bar.

## The story

Something knocks under the ice, two metres below the drill. The tank holds water for 11 shifts.

| Column of keys | What its nine slips tell |
|---|---|
| red 1, red 2 | the drill; the heat |
| white 1, white 2 | the water tank; the ice |
| red 3, 4, 5 | the people; the air; the doors |
| black | the knock |
| last red | the notes of the night watch |

A row is a shift; row 9 is tonight. Three facts open answers:

| Fact | Where | Opens |
|---|---|---|
| It gives back the numbers of the drill, nine seconds after | black, rows 3 to 8; notes, 4 and 7 | nothing: it tells what you are deciding about |
| There is other ice to the east | second white column, row 4 | *Move the drill east* |
| Tonight it began, with 2, 3, 1 | black, row 9; or the traces of the monitors, held | *Knock back* |

*Drill on* is always possible. The wall never chooses: it says that this needs somebody with hands. Each
answer changes the last pages of the wall, the clock and the notice of the monitors, the yard, the pumps and
the card.

## How it's built

```
space-1999-moonbase-alpha/
├── index.html    picture, actions, bar of the site
├── style.css     the page
├── letters.js    the wide capitals, letter by letter
├── story.js      pages, slips, facts, answers, code of the cards. No page
├── scenes.js     the big screen, the panel with keys, the whole wall
├── rooms.js      the hand set, the monitors, the card desk and the lamps
├── app.js        state, controls, keys, pointer, time, sound
├── test.js       whole visits on a stand-in for the browser
├── capture.js    captures, and whole visits in Chrome
└── compare/      each corrected frame next to the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests.

```bash
node space-1999-moonbase-alpha/test.js
node space-1999-moonbase-alpha/capture.js <out-dir> [frames | visit | phone]
python3 space-1999-moonbase-alpha/compare/compare.py <out-dir>
```

The picture is a canvas. What stands still is painted once for each view; the rest, when it moves. Every
control in the picture is a real button that lies over it, so the keyboard and a screen reader find it. In a
narrow window the picture shows one part at a time and goes to the part that is used.

## What the frames add to the dossier

- **One drawing, two frames.** `spmolad2439` (frontal) and `spbs1390` (at an angle) show the same printer.
  With 950 × 514 for its thin frame, the green marks and the lamps come out round in both.
- The printer has **six thin slots** at the right, one under the other, and the lamps are **ten rows of
  seven**, two of them in two colours.
- The colours of the keys go by column: red, red, white, white, red, red, red, black, red.
- A panel is **twice as wide as it is high**. Eight rows of them make a bank.
- The group of monitors is **symmetrical** about the two small ones. It gives the size of the large left one.
- The text of the big screen stands 13 px to the right of the middle of the glass.

Letters of the big screen, in heights of a capital: stem 0.34, bar 0.28, `H` and `O` 1.34 wide, 0.2 between
two letters, 2.7 from line to line.

## Times

No permitted source shows any screen moving. Everything here is provisional.

| What | Value |
|---|---|
| Text of the wall | 20 letters a second |
| Wait between pages | 1.5 s, and 0.075 s for each letter; any press goes on |
| A slip; a card | 1.5 s; 1.1 s |
| Squares | one change each 0.84 s at most |
| Traces | six seconds from side to side |
| Knock | counted after 2 s of silence, or 1 s when it is right; right at any speed if the two waits are clearly longer |

**Reduced motion:** pages, slips and cards are whole at once; pages wait for a press; squares, lamps, traces
and the face stand still.

## Provisional

- What a key, a plate or a lamp does: the series does not say.
- The colour of the monitors: black and white for the guide (C), blue-cyan in the stills (A-).
- The left half of the monitors, filmed from below: fitted with 16 points, 12 px off on
  average and 27 px at one corner of the large screen, because the housings stand out of the panel.
- Two of the eight banks and the panels that no frame shows near.
- Black panels of the second year: the only frame is dark, and two people hide part of it.
- The lamps of the big screen show the knock, 2, 3, 1, now and then. That is ours.
- Sound is synthesised here and off by default.

## Visual references

- **Live view:** [fiction-os.genar.me/space-1999-moonbase-alpha](https://fiction-os.genar.me/space-1999-moonbase-alpha/)
- **Reference frames:** `refs/space-1999-moonbase-alpha/`
- **Comparisons:** `space-1999-moonbase-alpha/compare/`

## Sources

Read on 2026-12-29: catacombs.space1999.net has no `robots.txt` (404) and showed no bot check. Twenty images,
one every six seconds or more, with the name of this project as user agent. Nothing comes from YouTube,
scifiinterfaces.com or film-grab.com.

The address of a frame is `https://catacombs.space1999.net/main/images/spacehd/<path>.jpg`:

| Screen | Paths |
|---|---|
| S1 big screen | `b/spb3137`, `b/spb3169`, `b/spb2560` |
| S2 panels, keys, slips | `bs/spbs3035`, `molad/spmolad2439`, `bs/spbs1390`, `bs/spbs1146`, `ratm/spratm2735` |
| S3 hand communicator | `b/spb0648`, `molad/spmolad1454` |
| S4 monitors | `molad/spmolad0309`, `vr/spvr1741`, `molad/spmolad0156`, `btb/spbtb2290`, `b/spb0214`, `b/spb1684`, `bs/spbs1090`, `bs/spbs1099` |
| S5 year two | `jtw/spjtw1692`, `jtw/spjtw0216` |

- Guide (C), read by the dossier: [Computer input and output](https://catacombs.space1999.net/main/cguide/uccompio.html), [Keypad and printer panels](https://catacombs.space1999.net/main/cguide/umkeypadpanel.html), [Computers](https://catacombs.space1999.net/main/cguide/ummission2.html), [Big screen](https://catacombs.space1999.net/main/cguide/ummission3.html).
- Order of the pages (C): [transcript of “Breakaway”](https://catacombs.space1999.net/main/tscript/z01b.html). Not copied.

Labels: A- = seen in a still, with its code; C = third parties; I = inference.
