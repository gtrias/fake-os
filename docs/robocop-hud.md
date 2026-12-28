# TIN STAR 7 — homage to the machine vision of RoboCop (1987)

## Intent

Reproduce what the machine policeman of RoboCop sees: a camera picture crossed by scan lines, with green signs on top. The dossier asks for an homage with its own name, logo and texts, so the machine here is **TIN STAR 7**. The reference dossier is `robocop-1987-hud.md` (Researcher). Reference frames are at `refs/robocop-hud/`.

## Goals / Non-goals / Anti-goals

**Goals:**
- Take the position, size, colour and rhythm of every sign from the frames.
- Let the visitor do what the film does: test the eyes with a pen, make people talk, record and play back, look up a suspect.

**Non-goals:**
- S4, the boardroom wall of monitors: it shows a logo and a video, and has nothing to operate.
- Sound: the dossier has none described.
- Thermal vision and other modes the dossier has not seen.

**Anti-goals:**
- Do not copy the directives, the company logo, the police names, the file names of the start-up list or any actor's face.
- Do not use film stills in the page.

## How it's built

```
robocop-hud/
├── index.html    # The glass, the terminal and the controls
├── style.css     # Archive chrome, frame and cabinet
├── scenes.js     # Places and people, drawn on canvas
├── app.js        # Lettering, signs, sequences and terminal
├── test.js       # DOM stub tests
├── capture.js    # Captures for compare/ (headless Chrome)
└── compare/      # Film | tribute, one per screen
```

**Engine decisions:**
- One unit of the glass is one pixel of a 1920 × 1032 frame, so measured positions are used as they are.
- The picture is drawn twice through line masks, the second pass moved sideways. That is how Peter Kuran described the effect (B), and it gives the comb edges.
- The wide letters are an alphabet drawn for the tribute. The terminal uses system fonts fitted to the measured widths. No font is downloaded.
- Below 700 px the glass becomes upright and the signs are placed again.
- With `prefers-reduced-motion` nothing moves alone: signs appear whole, the start-up goes one step per press, and playback one second per press.

**What answers:**

| Screen | Pointer | Keyboard |
|---|---|---|
| All | tabs | `F1`–`F3` |
| S1 Vision | mode buttons; move the pen; click a face; click to give the order | `1`–`8`, arrows, `Enter`, `Space` |
| S2 Waking up | buttons; click for the next step | arrows, `Space`, `P` |
| S3 Terminal | any line of the screen; «Connect data spike» | three figures, arrows, `Enter`, `Esc` |

Playback replays what the visitor did in the last ten seconds, or a built-in recording if there is nothing yet.

**Running tests:**
```bash
node robocop-hud/test.js
```

## Measured beyond the dossier

- **Counter:** it is minutes, seconds and frames (`mm:ss.ff`, up to 29), not hours. It runs at 39.7 counts per second (BR 5:30–5:34).
- **Grid:** it is not fixed. The cells grow in steps, from 90 to 105, 112, 128, 160, 192, 219 and 498 px, and the lines get thicker (BR 0:45–0:51).
- **Start-up list:** it is typed letter by letter from the bottom, and the block climbs (BR 2:05). The long list is whole from its first frame (BR 1:27.6).
- **Typing speed:** about 60 letters per second (BR 5:44, 5:54).
- **Cross:** the lines come in thick and thin out in half a second; a box closes on the target (BR 5:10–5:14). The upright breaks around the label (BR 5:12).
- **Scan lines:** one every 10 px, 103 in the picture; stronger in the laboratory than on duty.

## Provisional

- Everything the visitor does to change modes: in the film the machine does it alone.
- Following the pen by hand, choosing who speaks, and the size of the voice waves.
- The man raising his hands, and the arrest of the officer as a button.
- Length of each start-up step.
- S3 colours and the 4 : 3 shape: the clip is small, compressed and looks squeezed.
- What the terminal does between one screen and the next, and every record in it.
- The narrow layout.
- Real typeface: unknown (dossier).

## What still differs from the film

- Places are simplified drawings, and the people are invented and still. The film has real shots with moving actors.
- The film letters are slightly uneven, as if drawn by hand; these are regular.
- The start-up list of 2:06 is shown over the first laboratory view, not over the party.
- The terminal letters are the visitor's system sans, not the humanist face of the film.

## Visual references

- **Live view:** [fiction-os.genar.me/robocop-hud](https://fiction-os.genar.me/robocop-hud/)
- **Frames:** `refs/robocop-hud/`
- **Comparisons:** `robocop-hud/compare/`

## Sources

- Clips: [2z8tQqZG8gI](https://www.youtube.com/watch?v=2z8tQqZG8gI) (`br_*`), [ia4wMU-vfrw](https://www.youtube.com/watch?v=ia4wMU-vfrw) (`pv_*`), [EFx9GMEseR0](https://www.youtube.com/watch?v=EFx9GMEseR0) (`mm_*`), [Tr3t1uZNbKo](https://www.youtube.com/watch?v=Tr3t1uZNbKo) (`d4_*`), [4067JlShikU](https://www.youtube.com/watch?v=4067JlShikU) (`fi_*`), [JjEm-podPO0](https://www.youtube.com/watch?v=JjEm-podPO0) (`id_*`).
- How the vision was made: Peter Kuran in [Cinefantastique, August 1993](https://scrapsfromtheloft.com/movies/robocop-3-1993-fred-dekker-making-of-cinefantastique/) (B).
- Labels: A- = seen in a clip frame; B = production; C = third parties; I = inference.
