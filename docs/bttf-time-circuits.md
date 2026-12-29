# TORNADA — tribute to the time circuits of Back to the Future (1985)

## Intent

Reproduce the date panel of the car in Back to the Future (1985): three rows of lit figures for the destination, the present and the last departure, and the separate box that counts up to 88. The reference dossier is `memory/research/bttf-time-circuits.md`. The reference frames are in `refs/bttf-time-circuits/`.

The dossier asks for a homage with its own name, labels and dates. The layout, proportions, colours, figures and rhythm are measured on the frames. The name (TORNADA), the row names, the dates, the lettering and the view through the glass are the tribute's. *Tornada* is Catalan for "return". It is also the name of the closing lines of a troubadour poem.

## Goals / Non-goals / Anti-goals

**Goals:**
- Build S1 (the three rows, with the keypad) and S2 (the speed box) of the dossier.
- Let the visitor make the whole trip: type a date, set it, accelerate to 88 and jump.
- Keep the rhythm of the lamps: a dark row, the figures together, the month late.

**Non-goals:**
- S3 (the Y-shaped device) and S4 (switch, needle gauges, LED columns) of the dossier.
- The needle speedometer of the car. It is not the thing that shows 88.
- Sound: a gap in the dossier.

**Anti-goals:**
- No name, label, date or character of the film in the interface.
- No response to things the panel does not have, such as a clock setting.

## How it's built

```
bttf-time-circuits/
├── index.html      # Rows, speed box, keypad, controls
├── style.css       # Colours of the rows, metal, keypad
├── app.js          # Traced strokes, dates, rhythm, the run and the jump
├── test.js         # DOM stub tests, with the measured rhythm
├── capture.js      # Captures and three real trips with headless Chrome via CDP
└── compare/        # Frame and build side by side
```

- **Perspective:** each row of the still is corrected with its own homography, from the four outer corners of its windows. Positions are the mean of the three rows. The tapes keep the place they have in each row.
- **Figures:** the seven strokes are the outlines of an 8 on the corrected frame, found by colour threshold. The O, C, T, N and V of the month follow the frames. The other letters are own.
- **Lettering:** own strokes, on the measured height and width. No web font.
- **Typed digits:** they do not appear on the rows until the date is set, because the film never shows the rows while someone types. They are shown in the controls, outside the panel.
- **Date format:** `MMDDYYYY`, or `MMDDYYYYHHMM` with a 24-hour clock. Dates that do not exist are refused, and the row does not change.
- **`prefers-reduced-motion`:** no white flash, no sparks, a still view, and the dots of the hour do not blink. The trip lasts the same.
- **Flashes:** one white flash for each jump.
- **Narrow screens:** speed box, rows, controls and keypad in one column. The rows stay close to the keypad.

**Keys:**

| Action | Key | Pointer |
|---|---|---|
| Type the date | `0`–`9` | keypad |
| Set the date | `Enter` | key under the fourth light, or `Set date` |
| Undo a digit, clear | `Backspace`, `Esc` | `Undo`, `Clear` |
| Accelerate, or let go | `↑` | `Accelerate` |
| Brake | `↓` | `Brake` |
| Panel on or off | `P` | `Power` |

With the panel off the car still reaches 88, but nothing happens.

```bash
node bttf-time-circuits/test.js
node bttf-time-circuits/capture.js <out-dir> [state ...]
```

## What the frames add to the dossier

YouTube asked for a bot check, so the clips of the dossier were not downloaded. The frames come from other published stills and from GIFs of the film series on its GIPHY channel.

- **The dots of the hour blink** (A-). The dossier says that no lamp blinks. On the GIF of the rows they are lit for 11 film frames and dark for 11, the three rows in step: about 0.92 s for each cycle. This assumes that the GIF runs at film speed (I).
- **The figures also light in two steps** (A-): dim on one frame, full on the next. Then the month does the same.
- **The jump, on the clock of the GIF** (A-): 88 with sparks; the light starts to cover the glass at 0.45 s; white at about 0.8 s; a cut to a dark field; 88 for 0.33 s more; then 87, 86, 85, 84, 83, each for about 0.27 s. The falling numbers agree with the dossier.
- **What the rows mean:** the still reads 01:21, 01:22 and 01:20. That fits a trip that left at 01:20 and arrived at 01:21, with the present one minute later (I). So after a jump the destination stays, the present becomes the destination and goes on, and the last row takes the moment of departure.

From the dossier, measured on clips not seen here (A-): the row stays dark for five frames after a date is set and about six at power on, the light of the keypad stays on for about 0.4 s, 86 lasts 0.5 s and 87 lasts 0.4 s.

## Provisional

- The keypad. The only frame found is from part II (1989). The dossier saw the first film's keypad only in part. The key under the fourth light is hidden by the finger. An auction description says there is a button there (C).
- The colour of the fourth light, from the same frame.
- What the red, amber and green lights mean. Here they are on when the panel is on.
- How the digits are typed: order, 24-hour clock, what happens with a wrong date.
- The climb from 0 to 85 and the fall from 82 to 0. The film shows neither whole.
- The three rows going dark at the arrival. The film cuts away from the panel.
- The left end of the speed box, cut by the published frame.
- The letters of the month, other than C, N, O, T and V.
- The exact colours: they depend on the copy.
- Times are clip time, not film time.

## Visual references

- **Live view:** [fiction-os.genar.me/bttf-time-circuits](https://fiction-os.genar.me/bttf-time-circuits/)
- **Reference frames:** `refs/bttf-time-circuits/`
- **Comparisons:** `bttf-time-circuits/compare/`

## Sources

- Dossier: `memory/research/bttf-time-circuits.md`
- FG: [film-grab.com, still 18](https://film-grab.com/wp-content/uploads/photo-gallery/18%20%28108%29.jpg), from the [page of the film](https://film-grab.com/2015/10/20/back-to-the-future/). The three rows. Layout and colours.
- GY rows: [GIPHY, Back to the Future Trilogy channel](https://giphy.com/gifs/BTTF-back-to-the-future-bttf-one-xFPPCepF6cMkO4Ie9k). The rows at an angle, 115 frames.
- GY speed: [GIPHY, Back to the Future Trilogy channel](https://giphy.com/gifs/BTTF-back-to-the-future-bttf-one-ykSV717QxGYBA1nMvE). The speed box, the jump and the fall to 83.
- GY on: [GIPHY, fan GIF](https://giphy.com/gifs/back-to-the-future-dgEIhYAo3lZiE). Power on, frame by frame. Only for the order, not for times.
- CB: [CinemaBlend, still](https://cdn.mos.cms.futurecdn.net/PsHLFPjBDPVkLRN3fXncWg.jpg), from [this article](https://www.cinemablend.com/news/2565136/back-to-the-future-delorean-time-machine-facts). The needle speedometer. Not built.
- SFI: [Sci-fi interfaces, Time circuits](https://scifiinterfaces.com/2015/10/21/time-circuits/), stills of [the keypad](https://i0.wp.com/scifiinterfaces.com/wp-content/uploads/2015/10/bttf_135.jpg?ssl=1) and [the rows](https://i0.wp.com/scifiinterfaces.com/wp-content/uploads/2015/10/bttf_137.jpg?ssl=1), both from part II.
- On the keypad: [Propstore auction, The Saleroom](https://www.the-saleroom.com/en-gb/auction-catalogues/propstore/catalogue-id-the-pr10029/lot-506ae1f6-104b-4496-8d21-b096011728f9)
- On the production: [interview with Michael Fink, backtothefuture.com](https://www.backtothefuture.com/news/2018/12/27/an-interview-with-back-to-the-future-special-effects-consultant-michael-fink), cited by the dossier
- Labels: A- = seen in a frame without film time; B = production material; C = third parties; I = inference
