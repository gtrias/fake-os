# STRANDLINE — homage to the identity checks of Gattaca (1997)

## Intent

Rebuild the card that every check of the film ends in, and the machines around it: the finger gate, the analyser, the hand reader, the archive monitor and the desk. The dossier is `memory/research/gattaca-gate.md`; the frames are in `refs/gattaca-gate/`.

The dossier asks for a homage. Places, proportions, colours and times are measured on the frames. The name, the institute, the people, the faces, the seals, the two words, the numbers and every text are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the card, on its three screens, and the way it comes on.
- S2, S3 and S4, which have permitted frames.
- The idea of the film as something to do: pass with samples that are not yours, and see who the machine says you are.
- A first visit that ends, by keyboard, mouse or touch, in about 40 seconds.

**Non-goals**
- The counter where a hair is analysed, and the last test with the doctor: no permitted frame.
- The transparent screen of 262 s in the clip, and the wide shots of the gate and of the room.

**Anti-goals**
- No name, place, person, face, seal, word or number of the film. The test looks for them.
- No joke about an illness or a disability. The film's refused card lists illnesses; this one lists “wakes late” and “sings flat”.
- Everybody is an adult who does not exist.

## The day

The visitor is Wren Adair, who plots orbits at Corrin Reach. Her own samples are below the line. Tobias Lunde, above it, has lent her his.

| Place | What the visitor does | With an own sample |
|---|---|---|
| Gate | presses the lent fingertip on the steel box; the green light comes on | the red light; try again |
| Sample | pours from the cup into the funnel, presses ANALYSE; the card says CLEARED and shows a man with a beard | REFUSED, a number and no name; rinse |
| Desk | sweeps her own hairs off the keys, leaves one of his | the reader finds hers |
| Reader | watches the inspector read the hair | the search on the archive monitor, REFUSED; one hour back |
| Registry | in the evening, puts in a hair of her own | this is the end of the day |

One line below the picture always says who the visitor is, and who the registry says she is.

## Controls

| Action | Key | Pointer |
|---|---|---|
| What the big button says | `Enter` | the button, or the thing itself: pad, cup, funnel, button, keys, reader |
| Tobias's sample, own sample | `1`, `2` | the two buttons |
| Let the inspector in without sweeping | — | button, at the desk |

## How it's built

```
gattaca-gate/
├── index.html    # The picture and the desk with the words and buttons
├── style.css     # The page around the picture
├── rules.js      # The day: places, samples, times, refusals; no DOM
├── card.js       # The card on a canvas: layout, inks, the 48 frames of its arrival, the search
├── scenes.js     # Gate, analyser, desk and reader as SVG, traced over the frames
├── app.js        # Camera, moving parts, buttons, clock, sound
├── faces/        # Six invented people, and make.py that computes them
├── strand*.woff2 # Subsets of TeX Gyre Pagella (fonts-LICENSE.txt)
├── test.js       # The rules, then one headless Chrome
├── capture.js    # Captures, and a whole visit in real time (--play)
└── compare/      # Frame and tribute side by side
```

- **Card:** drawn in thousandths of its width, from the frame at 411 s after correcting its perspective. The archive monitor shows the same card stretched by a third, as its frame does. In a narrow window it keeps the proportions of the others.
- **Arrival:** a list of 48 film frames. Each one says which strips of the card go where, which row is drawn out and where the dark bands are.
- **Camera:** each scene is one large picture. From the funnel to the monitor the view really travels up over the machine, as in the film.
- **Faces:** `make.py` computes each head as a relief, lights it from the left and draws the hair one by one. No photograph, no picture generator. The page gives the grey its two colours.
- **Nothing moves, nothing is drawn:** the rows of letters on a card go for 14 seconds and rest.
- **`prefers-reduced-motion`:** only the results: the light, the card.
- **Sound:** off by default; short tones made by the page.

```bash
node gattaca-gate/test.js
node gattaca-gate/capture.js <out-dir> [state …]
node gattaca-gate/capture.js --play <out-dir>
```

## What the frames add to the dossier

The clip `06lJhEc7zIo` was added after the dossier was written. It answers two of its open questions.

- **How the card comes on at the analyser** (A-, 11.14 to 13.10 s, 48 frames): 2 dark, 1 with grey bars, 1 pale, 12 green, 12 blue, 5 with the card still, 14 in which it rolls down once and comes back from above. The hand reader does the same in fewer frames.
- **The two rows of letters run to the left** (A-, `IwuTa-jy63E`, 411 s): about 10 and 21 per cent of the width in a second.
- The letters look like Palatino (I): wide A, open P, slanted serifs. The dossier thought of Garamond.
- In the search on the archive monitor each person takes four frames: card, falling card, empty, letters drawn out (A-, `NIIZ2P-fiyI`, 104.7 to 105.5 s, a trailer).

## Provisional

- The red light of the gate: no frame shows it lit. That it stays as long as the green one is an inference.
- The time from button to card, hidden by a cut. Here the view travels for 1.8 s, as in the film, and the card comes on.
- The needle: the film shows it for 3 seconds, the tribute for 1.
- The reader takes the 48 frames of the analyser. In the trailer it is shorter, but a trailer is cut.
- What the search does before a refusal: order from the trailer.
- The keys of the desk seen from the front, and their place below the monitor: the film shows them from the side, in another shot.
- What the seals mean in the film. Here a disc stands above a line, or below it.
- Sound: the dossier has none.

## What still differs from the frames

- The words CLEARED and REFUSED are longer than the film's first word, so the face stands a little to the left.
- The two shots of the analyser do not agree on the blue; the tribute is in between.
- The arrival has fewer and cleaner stripes than the film's.
- No hands at the analyser. Those that hold the reader are simple shapes.
- The faces are computed, and look a little like sculptures.
- The machine has no maker's name. The one in the frame is a real one.

## Visual references

- **Live view:** [fiction-os.genar.me/gattaca-gate](https://fiction-os.genar.me/gattaca-gate/)
- **Reference frames:** `refs/gattaca-gate/`
- **Comparisons:** `gattaca-gate/compare/`

## Sources

- Dossier: `memory/research/gattaca-gate.md`
- Clips: [Gattaca, first 10 minutes](https://www.youtube.com/watch?v=IwuTa-jy63E) and [trailer](https://www.youtube.com/watch?v=NIIZ2P-fiyI), both Sony Pictures; [the analyser, Movieclips](https://www.youtube.com/watch?v=06lJhEc7zIo&t=12)
- On the film: [Wikipedia](https://en.wikipedia.org/wiki/Gattaca)
- Letters: [TeX Gyre Pagella](https://ctan.org/pkg/tex-gyre-pagella), GUST Font License
- Labels: A- = seen in a frame; B = the makers; C = third parties; I = inference
