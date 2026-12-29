# WANE — homage to the laptop countdown of Independence Day (1996)

## Intent

Homage to the laptop of *Independence Day* (1996, Roland Emmerich) on which an
engineer finds a countdown inside a signal, and to two monitors of the cable
company where he works. Reference dossier: `memory/research/id4-virus-upload.md`.
Stills: `refs/id4-virus-upload/`.

The names, the maker of the laptop and its system are protected. This one is
called **WANE** (to grow smaller, as the moon does) and has its own signal, words, icons and
window frames. Arrangement, proportions and colours follow the stills.

## Goals / Non-goals / Anti-goals

**Goals:** three screens, each measured on a still.

| Key | Screen | Dossier | Still |
|---|---|---|---|
| F1 | Laptop: signal picture, tools and clock | S1, state A | `stc_powerbook_5300_1` |
| F2 | Feed table | S3 | `stc_apple_macintosh_iix_2` |
| F3 | Eight lines | S3 | `stc_apple_macintosh_iivx_1` |

**Non-goals (not built):**

- **The virus upload** (S1, state B): no permitted still shows it. The same
  goes for the skull (S2) and the alien interface (S5).
- The war room and the laboratory (S4): outside this tribute.

**Anti-goals:**

- No film, maker or company name in the interface, and no copy of a real
  desktop system.
- No frame of the film on the page or on the sheet: only links to the sources.

## How to use it

| Screen | Keyboard | Pointer |
|---|---|---|
| Any | `F1`–`F3` | tabs |
| Laptop | `C` clean, `←` `→` length, `M` mark, `U` undo, `W` profile, `R` rulers, `S` start clock, `X` start over, `K` roll up the clock, `L` last ten seconds | the palette and slider on the screen, or the buttons below |
| Feed table | arrows choose, `Enter` opens | press a cell, press it again to open |
| Eight lines | `←` `→` line, `↑` `↓` dot, `Enter` levels it, `X` start over | drag a dot |

The way to the clock: clean twice, go down from 108 to 96, mark; 84, mark; 72,
mark; start. A length one off the right one is accepted and corrected.

## How it's built

```
id4-virus-upload/
├── index.html   three screens, each with its console and status line
├── style.css    sampled colours, laptop body, 360 px, reduced motion
├── app.js       signal picture on canvas, the rest in SVG; tools and clock
├── test.js      DOM-stub tests
├── capture.js   captures and real runs with headless Chrome
└── compare/     each still next to the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests.

**Measuring.** Each screen was squared by its four corners to 1280 x 960, and
the code uses those pixels. The bright cells of the feed table are traced: each
cell of the still against the middle value of its row.

**Signal.** A row of the picture is one length of the recording. If the length
is longer than the signal, each row meets it a little earlier and the stripes
lean. The upper rows are one pass and the lower rows the next, 12 shorter.

**Clock.** It counts to a moment, not in steps, so a sleeping tab does not delay
it. Nothing runs once it is at zero.

```bash
node id4-virus-upload/test.js
node id4-virus-upload/capture.js /tmp/wane
```

## Motion and sound

Only the clock moves. With `prefers-reduced-motion` it changes once a second and
its hundredths stay at 00. The tick and the last low note are synthesised, not
from the film, and off by default.

## Real vs invented

| Element | Label | Note |
|---|---|---|
| Blue desktop: signal picture at the left, list at the upper right, palette at the lower right, clock over all three | A- | powerbook_5300_1, squared |
| Clock: six thin green seven segment figures with cut corners, and two small ones for hundredths, on near black | A- | powerbook_5300_1; positions, sizes and colours measured |
| Picture in two halves: noise at the left, stripes at the right, broken by a seam | A- | powerbook_5300_1; the signal itself is the tribute’s |
| Nine tools in three rows, a cyan bar and a slider | A- | places measured; icons redrawn |
| The clock runs in real time, reaches 00:00:00:00 and stays there without blinking | A- | dossier, from a clip not opened for this tribute |
| Seventeen coloured bands, eight columns, one salmon mark | A- | apple_macintosh_iix_2; colours and bright cells traced |
| Eight lines in two groups of four, a dot and a gap on each, blocks of text at the right | A- | apple_macintosh_iivx_1; dots rounded to a grid |
| In the film, the hidden signal gets shorter and turns out to be a countdown | C | Wikipedia, through the dossier |
| Stacking the signal in rows of one length; stripes that stand up when the length is right | I | the film does not show how it is measured |
| Lengths 96, 84 and 72, fifteen seconds a pass, and the minute and a half that follows | I | own numbers |
| What each tool does; the mark that can be opened; the dots that are levelled | I | no still or source explains them |
| Name WANE, words, icons, signal, window frames, ticks | — | the tribute’s own; not in the film |
| Virus upload, its bar and the skull | — | not built: no permitted still shows them |

## Provisional

- The virus upload is left out. It is the best known moment of the laptop, but no still that may be used shows its screen. The skull is left out for the same reason.
- Timing: all of it. The stills have no film time, and the start of a minute and a half is the tribute’s own arithmetic.
- The way to find the signal: the film says that it gets shorter, not how the tools work.
- Text: nothing small can be read on stills 400 pixels wide, so no word is copied from them.
- Meaning of the two cable company screens: here, a table of feeds and a set of delays.
- Colours: the laptop is overexposed on its only still, so the film may be darker.
- White spot and pale streak on the green monitor: taken for reflections, and not drawn.
- Not built either: the maps of the war room, the laboratory monitor and the alien interface.

## Notes for the dossier

- On the still, the figures of the clock are upright and almost joined at the
  corners; the dossier describes them as slanted, from the clip.
- The signal window has two pictures side by side, not one: noise at the left,
  and stripes at the right with a break at 72 % of the height of the screen.
- The green monitor has eight lines with one dot on each, at different heights,
  not one vertical row of yellow dots.

## Sources

| Files | Page | Used for |
|---|---|---|
| `stc_powerbook_5300_1`, `_2` | [Starring the Computer, laptop](https://www.starringthecomputer.com/appearance.html?c=54&f=47) | laptop |
| `stc_apple_macintosh_iix_1`–`_3` | [Starring the Computer, IIx](https://www.starringthecomputer.com/appearance.html?f=47&c=93) | feed table (`_2`) |
| `stc_apple_macintosh_iivx_1`–`_3` | [Starring the Computer, IIvx](https://www.starringthecomputer.com/appearance.html?f=47&c=495) | eight lines (`_1`) |
| `stc_apple_macintosh_lc_1`, `_2` | [Starring the Computer, LC](https://www.starringthecomputer.com/appearance.html?f=47&c=106) | context |
| `sfi_independenceday01`, `02` | [Sci-fi Interfaces](https://scifiinterfaces.com/2015/02/16/5-sci-fi-u-s-presidents-not-using-interfaces/) | context |

Not used: the copy of the film clip on archive.org, and anything from YouTube.
What the dossier says about the clock at zero comes from that clip and was not
checked here.

Labels: A- = seen in a still or a clip, without film time; C = third parties;
I = inference.
