# HAZE — tribute to the recording editor and the code matrix of Cyberpunk 2077 (2020)

## Intent

Reproduce two interfaces of Cyberpunk 2077 (CD Projekt Red, 2020) as they look in version 1.0: the braindance editor, which plays a recorded memory in three layers, and Breach Protocol, a matrix of codes with a clock. The reference dossier is `memory/research/cyberpunk-braindance.md`. The reference frames are in `refs/cyberpunk-braindance/`.

The dossier asks for a homage with its own name, company, texts, scene and drawings. Layout, proportions, colours, rules and speeds are measured on the frames. The rest is the tribute's. A *haze* is a thin mist in the air: the memory looks like one.

## Goals / Non-goals / Anti-goals

**Goals:**
- S1, the editor: three layers, playhead, play, forward, rewind, restart, playback in first person, and clues to scan.
- S2, the matrix: 5x5 codes, row and column in turn, buffer, clock, win and loss.
- Work by keyboard and by pointer, and at 360 px wide.

**Non-goals:**
- S3, the optical scanner of the dossier. It has a permitted frame, but this work was limited to S1 and S2.
- The matrix of version 2.0, tables larger than 5x5, and the skills that change the time.

**Anti-goals:**
- No name of the game, its companies, people or programs in the interface.
- No frame of the game on the site.
- No line of the game's dialogue, tutorial or log.

## How it's built

```
cyberpunk-braindance/
├── index.html      # Both screens; positions in pixels of the 1920x1080 frames
├── style.css       # Colours and layout, and the stacked layout under 860 px
├── scene.js        # The recording: room, people, story, clues and the rasteriser
├── app.js          # Editor, matrix, keys, pointer, sound
├── test.js         # DOM stub tests, with the measured values
├── capture.js      # Captures and real runs with headless Chrome via CDP
├── rajdhani-*.woff2, OFL.txt   # Font, cut to basic Latin, and its licence
└── compare/        # Frame and build side by side
```

- **No perspective correction was needed:** the frames are direct screen recordings. The tilt of the corner panels is part of the interface, so it is measured (2.9° on the left, 3° on the right) and drawn.
- **The memory:** a bakery at four in the morning. Someone takes the jar of starter. About 55,000 points sampled from surfaces, painted as blocks by a small rasteriser with a depth buffer. Each point has one colour for each layer.
- **Length:** 54 seconds. The frames give that for the game's first recording: 00:22 at 40.7 % of the track and 00:48 at 88.2 %.
- **Tables can always be opened:** the sequences are cut from a legal walk over the table.
- **The two screens meet:** the message on the phone is locked, and the lock opens it.
- **Sound:** short tones of our own synthesis, off by default.
- **`prefers-reduced-motion`:** no white screen, no glitch, still rings in the audio layer, no growing panel. The memory still plays when asked.

**Controls:**

| Action | Key | Pointer |
|---|---|---|
| Editor, lock | `F1` `F2` | tabs |
| Play and pause | `Space` | button |
| Forward, rewind, restart | hold `E` `Q` `R` | hold the button |
| Go to a time | arrows, `Home`, `End` on the timeline | drag the timeline |
| Layer | `L`, or `1` `2` `3` | button |
| Scan | hold `F` | hold the marker or the button |
| Look, walk | arrows, `W` `A` `S` `D` | drag the picture |
| Playback in first person | `V` | button |
| List of clues, help | `Z`, `H` | tab, button |
| Matrix: move, pick | arrows, `Enter` or `F` | the code |
| Matrix: close | `C` or `Esc` | button |

```bash
node cyberpunk-braindance/test.js
node cyberpunk-braindance/capture.js <out-dir> [state ...]
```

## What the frames add to the dossier

- Over the playhead there are two bars in pause and two arrows in play (`p4_29_06_play`, A-).
- With the pointer on a code, the buffer previews it, the line it would open is tinted, and the sequence lights the code if it is the next one (`p2_08_54_hover`, `p2_08_55_hover`, A-).
- When two sections cross in one layer, the track is solid there (`p4_47_40_thermal`, A-).
- In playback the timeline stays on screen (`p4_39_05_playback`, A-).

## Provisional

- How long a scan takes (1.5 s) and how it is aimed. No frame shows it. Here `F` turns the view to the nearest clue.
- The arrows to the left while rewinding (I). The sign at the end of the recording follows the dossier's description of a clip.
- The red panel of a lost matrix, and the times and lengths of the lock with three sequences: the dossier saw them on YouTube clips, which were not opened here. Its buffer of six is our choice (I).
- Losing by time or by a full buffer: the dossier infers the same red panel (I).
- The rule that a sequence can start anywhere in the buffer, the shared codes and the lighting of codes from a sequence come from third parties (C).
- The white screen lasts 1.4 s here; in the game, about 7 s with a flicker. The flicker is left out.
- The font: modders say it is Rajdhani (C). The frames agree.
- `Help`, `Scan`, dragging the timeline and the choice of lock are additions of the tribute. Playback is on `V`, because `Tab` must move the focus on a web page.
- The dossier dates the recordings to version 1.0 or its first patch (I).

## What still differs

- The scene is another one, so its shapes and light differ. The game's cloud is finer and softer, with fog and light that a flat rasteriser does not have.
- The audio layer has less white glare, and its figures are a flatter green.
- The thermal layer has fewer pink edges on bodies.
- The small print is bars: the game's cannot be read. The faint blocks behind the matrix are missing.
- The globe, the logos and the icons are replaced by our own drawings.

## Visual references

- **Live view:** [fiction-os.genar.me/cyberpunk-braindance](https://fiction-os.genar.me/cyberpunk-braindance/)
- **Reference frames:** `refs/cyberpunk-braindance/`, not shown on the site
- **Comparisons:** `cyberpunk-braindance/compare/`, not shown on the site

## Sources

- Dossier: `memory/research/cyberpunk-braindance.md`
- Frames `p4_*`: Xusder, [“Time to Braindance - Part 4”](https://archive.org/details/2020-12-14-cyberpunk-2077-pc-time-to-braindance-part-4), Internet Archive, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Frames `p2_*`: Xusder, [“The Rescue - Part 2”](https://archive.org/details/2020-12-12-cyberpunk-2077-pc-the-rescue-part-2), Internet Archive, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Single frames were taken with ffmpeg. The robots.txt of archive.org allows these paths. The green FPS counter in the corner belongs to the recording, not to the game.
- Clips seen only by the dossier: [WreakingHavok, tutorial at 7:30](https://youtu.be/w6-jZLclPsQ?t=450), [end of the recording at 11:40](https://youtu.be/w6-jZLclPsQ?t=700), [TerryB2, a lost matrix at 0:01](https://youtu.be/ROr1BBqnGoo?t=1)
- Rules of the matrix: [Timur Iskhakov, “Breaching Breach Protocol”](https://timiskhakov.github.io/posts/breaching-breach-protocol), [Gamepressure](https://www.gamepressure.com/cyberpunk-2077/hacking/z7c78e) (C)
- Font: [Rajdhani](https://fonts.google.com/specimen/Rajdhani), Indian Type Foundry, SIL Open Font License 1.1
- Labels: A- = seen in a frame, cited by clip and second; B = production material; C = third parties; I = inference
