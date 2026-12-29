# VETLLA — tribute to the terminal of the Swan station, Lost (2004–2010)

## Intent

Reproduce the green computer terminal of the Swan station, from season 2 of Lost: a black screen with a prompt, `>:`, and a block cursor, where someone has to type six numbers before the time runs out, again and again. The reference dossier is `memory/research/lost-swan.md`. The reference frames are in `refs/lost-swan/`.

The dossier asks for a homage. The layout, proportions and colours are measured on a frame. The name (VETLLA), the station, the emblem, the sequence, the interval, the lettering and the texts are the tribute's. *Vetlla* is Catalan for a vigil, the act of staying awake to watch over something.

## Goals / Non-goals / Anti-goals

**Goals:**
- Build S1 of the dossier, the green terminal, with the monitor and the keyboard around it.
- Let the visitor type the sequence and press EXECUTE in time, on the real keyboard, on the drawn one or on a phone.
- Keep the screen as empty as in the frame: the prompt, the figures and the cursor, nothing else.

**Non-goals:**
- S2, the flap countdown, and S3, the glyphs and the failure of the system. No permitted frame of either was found, so they are not built. The time left is plain text in the page controls, outside the set.
- The room, the disk drive and the tape cabinets.

**Anti-goals:**
- No name, logo, number, interval, phrase or sound of the series in the interface.
- No invented text on the screen. What happened is told in the page controls.

## How it's built

```
lost-swan/
├── index.html      # The set as SVG, in units of the corrected frame, and the controls
├── style.css       # Place of the set, keys, controls, narrow screens
├── app.js          # Line of the screen, rules, clock, keyboard, sound
├── test.js         # DOM stub tests, with the measured values
├── capture.js      # Captures and real visits with headless Chrome via CDP
└── compare/        # Frame and build side by side
```

- **Perspective:** the frame is seen slightly from the left and from above. The face of the monitor and the plane of the keyboard are corrected apart, each with its own homography. In the monitor, the dark recess is 1000 x 600 units, which makes the tube 4:3 (I). In the keyboard, the distance between keys is the same both ways, as on a real one (I).
- **Set:** both planes are drawn from the front, one above the other. The frame shows them at different angles.
- **Rules:** a round lasts 11 minutes. The terminal takes input in the last 2. The visitor arrives 8 seconds before that.
- **Sound:** off by default. Two soft notes while the terminal listens, one faster note in the last 30 seconds, a low click for each key. All of it is synthesised on the page.
- **`prefers-reduced-motion`:** the cursor does not blink, the keys do not move and the screen goes dark at once.
- **Narrow screens:** only the tube is shown, with a keypad of large buttons under it.

**Controls:**

| Action | Key | Pointer |
|---|---|---|
| Type a figure or a space | `0`–`9`, `Space` | keys of the drawn keyboard, or the keypad on a phone |
| Take one back | `Backspace`, `←` | the `←` key |
| EXECUTE | `Enter` | the EXECUTE key |
| Go to the last 2 minutes, light the set again | | button |
| Hold the clock, sound | | buttons |

```bash
node lost-swan/test.js
node lost-swan/capture.js <out-dir>
```

## What the frames add to the dossier

- The cursor touches the colon while the terminal waits (A-). The dossier describes a space after the colon once there are figures. The tribute does both.
- One character is about 16 units wide and 38 high, in a tube about 670 wide: some 40 characters a line, taller than those of an Apple II (A-).
- The keyboard has rows of 13, 13, 13 and 12 keys and a space bar. The last key of the fourth row is wide and stands right after the `/` key (A-). This agrees with the place the dossier gives to EXECUTE.
- The monitor has a plate with a round emblem and dark lines, a red lamp under it, and two dark compartments (A-).

## Provisional

- **Early input leaves no trace.** The dossier says that input is not accepted before the last stretch (C). No source shows what the screen does.
- **A wrong sequence is wiped and the time still runs.** No source shows it.
- **The cursor blinks while the terminal listens.** No source says whether it blinks.
- **At zero the screen goes dark.** It is the tribute's own ending. In the series, the glyphs and the failure come here, and they are not built.
- **After EXECUTE the line is empty and a new round starts at once** (C for the new round, I for the empty line).
- The lettering is not identified. The tribute draws its own thick bitmap figures.
- The green joins two samples: the frame (#9eeeaf, pale from compression) and the close-up of the dossier (#6af57e).
- The light on the keys is that of the frame, where no letter can be read. The letters are those of a common keyboard of the time.
- The words on the keys other than EXECUTE do nothing.

## Visual references

- **Live view:** [fiction-os.genar.me/lost-swan](https://fiction-os.genar.me/lost-swan/)
- **Reference frames:** `refs/lost-swan/`, not published on the site
- **Comparisons:** `lost-swan/compare/`, not published on the site

## Sources

- Dossier: `memory/research/lost-swan.md`
- Frames: Starring the Computer, [“Apple II in Lost - Season 2 (2005)”](https://www.starringthecomputer.com/appearance.html?f=127&c=37). The site has no robots.txt: that address returns its home page. Checked on 2026-12-29.
- Clips named by the dossier, not opened or downloaded for this work: [Down To Zero Hour, 1:54](https://youtu.be/adyANNBNHn4?t=114) (close-up of the prompt), [The Swan Timer Countdown and System Failure, 3:16](https://youtu.be/IuP__umhFGc?t=196) (the EXECUTE key). The seconds are approximate.
- Plot: Wikipedia, [Orientation](https://en.wikipedia.org/wiki/Orientation_(Lost)), [Lockdown](https://en.wikipedia.org/wiki/Lockdown_(Lost)), read by the dossier
- Labels: A- = seen in a frame without episode time; B = production material; C = third parties; I = inference
