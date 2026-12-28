# CARMINE — tribute to the T-800 vision of The Terminator (1984)

## Intent

Reproduce the red point of view of the machine in The Terminator (1984): the reply menu, the columns of 6502 code, the aiming disc and the text read from an address book. The reference dossier is `memory/research/terminator-1984-hud.md`. The reference frames are in `refs/terminator-t800-vision/`.

The dossier asks for a homage with its own name, logo and texts. The layout, colours and rhythm are measured on the frames. The name (CARMINE), replies, code, labels, address book entries and lettering are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals:**
- Build the four screen types of the dossier: S1 reply menu, S2 code columns, S3 aiming and instruments, S4 reading.
- Take every position, size and colour from a frame.
- Let the visitor operate a picture that nobody operates in the film.

**Non-goals:**
- The vision of Terminator 2 (1991), which the dossier covers only as a comparison.
- Sound: a gap in the dossier.

**Anti-goals:**
- No reply, listing, name or phone number of the film is copied.
- No fast flicker. The film flashes the menu up to 12 times a second.

## How it's built

```
terminator-t800-vision/
├── index.html      # One picture, four views over it, controls below
├── style.css       # Measured lengths in pixels of the 1920 x 1036 picture
├── app.js          # Scene painter, 6502 assembler, the four screens
├── scenes.js       # Backgrounds as traced outlines, by brightness
├── *.woff2         # Own lettering: block, block-light, line, hand
├── make-fonts.py   # Draws those fonts (only needed to change a glyph)
├── test.js         # DOM stub tests
├── capture.js      # Captures with headless Chrome via CDP
└── compare/        # Frame and build side by side
```

- **Perspective:** none to correct. The HUD lies on the film plane: the menu lines and the range lines tilt by about 0.2°.
- **Backgrounds:** outlines traced from the frames at seven brightness levels. `app.js` paints them, adds grain and maps brightness to the reds measured on the frames.
- **Code columns:** one 6502 routine written for the tribute. It finds the brightest column of a scan line and turns the head towards it. The page assembles it, and the hex dump, routine, listing and sum table all come from that result. The test runs the dump on a small 6502.
- **Flicker:** slowed to under three flashes a second. `prefers-reduced-motion` shows every screen complete and still. `P` freezes the moving parts.

**Keys:**

| Screen | Keys | Pointer |
|---|---|---|
| All | `F1`–`F4` change screen, `P` freezes | tabs and buttons |
| F1 Reply | `↑` `↓` move the bar, `Enter` says it, `1`–`6` pick a row, `K` knocks again | point at a reply, click it |
| F2 Code | `←` `→` `Space` cut to another shot | buttons |
| F3 Target | arrows steer the disc, `Space` gives it back, `1` `2` `3` instruments, `R` range, then `↑` `↓` | the disc follows; drag for range |
| F4 Read | `↑` `↓` change entry, `Enter` reads again | click the handwriting |

```bash
node terminator-t800-vision/test.js
node terminator-t800-vision/capture.js <out-dir> [state ...]
```

## What the frames add to the dossier

Measured on the 1080p stream at 30 fps:

- The light bar spends 0.07–0.13 s on each row, not ~0.25 s. On the fifth row it flashes four times.
- The chosen reply is not a hard cut: it grows out of its row in 0.2 s while the menu fades, then flickers.
- The address book lines are uncovered together, left to right, in about 0.3 s.
- The range lines start as five full lines that part in the middle, the top one first, until short dashes are left.
- `PROGRAM CHECK IS : 0502` matches the length of the object file: $90E0 to $95E1 is $0502 bytes. The dossier calls it a checksum (source C). This is an inference (I).

## Provisional

- Lettering: the film's typefaces are not identified.
- The runner's path, the arrow-key steps and the order of the shots in F2.
- Seconds are clip seconds, not film time. The clip is a fan edit of a remastered copy, so its red may differ from the 1984 release.

## Visual references

- **Live view:** [fiction-os.genar.me/terminator-t800-vision](https://fiction-os.genar.me/terminator-t800-vision/)
- **Reference frames:** `refs/terminator-t800-vision/`
- **Comparisons:** `terminator-t800-vision/compare/`

## Sources

- Dossier: `memory/research/terminator-1984-hud.md`
- Main clip: [Classic Terminator HUD Evolution (1984–2003)](https://www.youtube.com/watch?v=hMl3D_J9wOs)
- Second clips: [The Terminator Termo-Vision Compilation](https://www.youtube.com/watch?v=CZlEiD6Nmnc), [Terminator Vision](https://www.youtube.com/watch?v=v0vbTHd04gE)
- Still: [HUDS+GUIS, The evolution of Machine Vision](https://www.hudsandguis.com/2011/01/02/terminator-the-evolution-of-machine-vision)
- On the code: [Michael Steil, The 6502 in "The Terminator"](https://www.pagetable.com/?p=64)
- Labels: A- = seen in a frame without film time; B = production material; C = third parties; I = inference
