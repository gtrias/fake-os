# PETJADA — homage to the echo program of The Net (1995)

## Intent

Rebuild the program that shows what somebody typed at another desk, with some of the screens around it, and give it a purpose: not to follow a person, but to give a person her name back. The dossier is `memory/research/the-net-praetorian.md`; the frames are in `refs/the-net-praetorian/`.

The dossier asks for a homage. The places, sizes and colours are measured on the frames. The name, the town, the people, the texts, the mark and the story are the tribute's. *Petjada* is Catalan for footprint: every key leaves one. The mark is the track of a wading bird.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the plan of the desks and the transcript, measured on the frames and laid over them.
- S2 the search and the command window, S3 the access page and its warning, S6 the list and the seats, S7 the record and the spots.
- A story with an end that a first visit can reach, by keyboard, mouse or touch.

**Non-goals**
- S4, the small sign in the corner of a web page, and S5, the chat room. No permitted source has a frame of them.
- The tool that scans code, the pizza order, the parcel, hotel and police pages, the map of the trace program. Their frames exist; one tribute does not need them all.

**Anti-goals**
- No name, person, company, logo, code or sentence of the film in the interface. The test looks for them.
- Nothing that teaches how to enter a system. The word of the day is written on a note, because the visitor works there.
- No real addresses: only the ranges for documentation (RFC 5737) and names that end in `.example`.
- Nobody under 18 at the desks. The test looks at the ages.
- No echo of the real visitor outside the page. What desk B409 keeps is gone when the page closes, or when the echo is switched off.

## The visit

1. **The counter.** A woman waits. Desk B401 wrote down what she says, and when her card was last changed, and from which address.
2. **The line.** The address leads to a desk for loan. There, one line writes another name on card 4417.
3. **The hand.** It is signed “sollow”, but anybody can type that. Two things help: who was writing at another desk at that minute (the hour under the plan), and how people write “and”.
4. **The name.** In the same hour, somebody copied old paper cards.
5. **The card.** Only the name was changed: the rest of it still tells who she is. The visitor gives the word of the day and writes the name; any key gives the right letter.
6. **The boat.** The card works again, so she can go home. One seat is beside a cello.
7. **The echo.** To give back one name, the visitor has read eight people for an hour, and has been read. Off, or on? Both are an end.

A line that is no answer says why. A hint comes when asked for, and by itself after 75 s without news.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Choose a desk, open it | arrows, `Enter` | press it |
| The hour under the plan | `Tab`, then arrows | drag |
| Choose a line, press it | `↑` `↓`, `Enter` | press it |
| Desk before, desk after | `←` `→` | buttons below |
| Desks, search, card room, list | `D` `S` `C` `L` | buttons on the note |
| Menu, command window | `M`, `/` | buttons at the left |
| Back to the desks | `Esc` | button on the note |
| Hint | `?` or `H` | button on the note |
| Write the name | any key, then `Enter` | “Write it for me”, “Keep it” |

Commands: `help`, `whois <name>`, `find <address>`, `desk <B401>`, `card`, `list`, `clear`, `exit`.

## How it's built

```
the-net-praetorian/
├── index.html    # Windows, pages, the two notes
├── style.css     # The desk in px of a 640 x 480 screen; the telephone version
├── fonts.css     # Lettering, made by lettering.py
├── lettering.py  # Redraws open faces as bitmaps; not used by the page
├── story.js      # Desks, lines, answers, hints, search; no DOM
├── spots.js      # The picture that falls apart into spots
├── app.js        # Windows, keys, time, drawing, sound
├── test.js       # The story, then whole visits in headless Chrome
├── capture.js    # States in headless Chrome, and a visit played by keys alone
└── compare/      # Frames beside captures
```

- **Measured, not guessed.** Each frame was corrected with a homography. The whole monitor (pp5a) gives the size of the desktop; its buttons and its pattern put the two details of S1 on the same plane. In the overlays, desks, columns and rows agree within 3 px of the 640 px screen.
- **Letters.** The frames show letters of one bit. `lettering.py` draws open faces (all SIL Open Font License 1.1) at the size of the film's, turns each lit pixel into a square, and embeds the result. The faces are listed in `fonts.css`.
- **Spots.** A page is cut into irregular cells, and each point takes the colour of the middle of its cell: an SVG displacement filter with one map for each of six stages. The maps are made while the card lies there, one at a time, so that no key waits for them.
- **Time.** Nothing runs between two events. The page has its own clock, so that a test can move it.
- **`prefers-reduced-motion`:** the search ends at once, the card changes without spots, the cursors do not blink.
- **Narrow screens:** the windows unfold below the note, the kind of a line stands under its time, and the boat is seen from nearer.
- **Sound:** off by default. Short tones, own synthesis.

## Test

`node the-net-praetorian/test.js` (needs Chrome; `--rules` for the part without it). It checks that each question has its answer, that the alibi holds, that no desk writes while it is quiet, that the names of the film stay out, that the first `Tab` and `Enter` of a fresh visit act inside the tribute, that the focus is never lost, and three whole visits: by keys, by pointer, and at 360 px with reduced motion.

Captures: `node the-net-praetorian/capture.js <out-dir> [state …]`. With `--play`, it plays one visit from the beginning with real keys and without the hooks, and prints what the page says.

## What the frames add to the dossier

- The desktop is about 640 × 480 (I): its pattern repeats three times across and four times down, and the letters of the transcript have strokes of two pixels.
- Behind the transcript (pp5c) the desktop has no pattern; behind the plan (pp5b) it has one.
- The confirmation of the seat (pp8d) lies over a closer view of the aeroplane than the first page (pp8a).

## Provisional

- **All timings.** The scenes in motion exist only on YouTube, and nothing was downloaded from there.
- What is below the cut of the frames: the end of four desks, the lower wall, the counter, the feet of the transcript.
- What a press on a line does, and which button leads where.
- The scale of the command window, the warning and the last dialog, which the film shows only as details.
- The letters: similar faces, not the film's.

## What still differs from the film

- The pictures on the cards are flat drawings, not photographs.
- The screens of the film were filmed from a tube: they have a soft glow, a curve and a slant. Here they are flat and sharp.
- The boat has fewer and larger seats than the aeroplane, so that a finger can press them. The bars of the browser are reduced to a title and an address.
- The search window has a line to write in, the list has no menus, and the transcript has three buttons at its foot.
- The page of the record has a photo, a name and two panels, as pp7b, but not the row of buttons of pp5d.
- The marks of the desktop are thinner than the film's logo.

## Sources

- Dossier: `memory/research/the-net-praetorian.md`
- Frames `pp1` to `pp8`: Pushing Pixels, [interview with Todd A. Marks](https://www.pushing-pixels.org/2018/02/13/the-art-and-craft-of-screen-graphics-interview-with-todd-a-marks.html). Its robots.txt allows these paths with 10 s between requests, which was kept.
- Frames `vh_*`: vhistory, [tape 2397](https://vhistory.wordpress.com/2014/12/25/the-american-president-the-net-tape-2397/), captures of a VHS recording. Its robots.txt allows them.
- Frames `stc_*`: [Starring the Computer](https://www.starringthecomputer.com/feature.html?f=15), hardware only. The site has no robots.txt.
- Story and names: [Wikipedia](https://en.wikipedia.org/wiki/The_Net_(1995_film))
- Labels: A- = seen in a frame without film time; B = production material; C = third parties; I = inference
