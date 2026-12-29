# MARGINALIA — homage to the archive tablet of Silo (2023 series)

## Intent

Rebuild the four views of the tablet that shows a hidden library of ciphers, and give a visitor something to do with them. The reference dossier is `memory/research/silo-legacy.md`. The frames are in `refs/silo-legacy/`.

It is a homage. Places, proportions, colours and the faces of the letters come from the frames. The name, the rooms, the people, the books, every text, the cover drawings, the cipher and the way it moves are the tribute's. Marginalia are the notes that readers leave in the margin.

## Goals / Non-goals / Anti-goals

**Goals**

| View | Dossier | Frame |
|---|---|---|
| Shelf: six books, a stair of covers, lists, the chosen book, its pages | S1 V1 | `silo_cypher2` |
| Sheet: old paper, five page tabs, seven strands that cross | S1 V2 | `silo_cypher1` |
| Count: a stack of sheets, the alphabet with its numbers, a tree | S1 V3 | `silo_cypher3` |
| Ring: two alphabets, the hidden words in the middle, what was read | S1 V4 | `silo_cypher4` |

**Non-goals**
- The assistant made of particles (S2). The one frame we may use shows it on a tilted slate about 60 points wide and out of focus: not enough to measure.
- The green terminals of the first season (S3). There is no picture of them that we may use.
- Voice. The source says that the archive is used by voice; here there are keys, buttons and touch.

**Anti-goals**
- No name, code, book title, label or page text of the series in the interface. `test.js` looks for them.
- No score, no clock, no way to lose. A wrong turn only says that it is wrong.

## The message

Somebody left a slip of numbers in the one book that was never lent. Each view gives one thing, and all four are needed.

| View | What the visitor finds | How |
|---|---|---|
| Shelf | the book | the list of loans is empty for one of twelve |
| Sheet | where the count begins | seven letters have a red pinhole; crossed four times they say FROM SIX |
| Count | a name | with A = 6 the first four numbers make one |
| Ring | the line | the first letter of the name goes to the top |

The cipher is real. A letter is changed on the ring (`top - letter`, the same both ways), then counted from six. The numbers go from 6 to 31, so a careful visitor can find the count without the pinholes. The books *Knotted Script*, *Counting Letters* and *The Mirror Alphabet* explain each step for those who read them.

After the last letter one can write a line of one's own. It comes out in numbers, in the same cipher. It is not kept or sent.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next step | `Enter`, `Space` | first button |
| Turn the shelf | arrows | covers, books, lists, wheel |
| Sort by loans | `S` | button, or the two dots at the top right |
| Collect a pinhole | `Enter` | the letter |
| Sheets of a book | arrows | the tabs beside the paper |
| Move the count | arrows | the two arrows on the paper |
| Turn the ring | arrows, or the letter that goes to the top | drag, wheel, or touch a letter |
| Views | `F1` to `F4` | tabs in the bar, or at the edge of the glass |
| Back, start again | `Esc`, `R` | buttons |

## How it's built

```
silo-legacy/
├── index.html    # The glass, one sentence, the buttons, the line of one's own
├── style.css     # The page and the steel edge; another order on a narrow window
├── fonts.css     # Two open faces, embedded (made by fonts.py, licence in OFL.txt)
├── texts.js      # Twelve books and the slip
├── archive.js    # Shelf, crossings, count, ring and the next step; no picture
├── pen.js        # Light, soft shapes, lines, circles, paper, book covers
├── room.js       # The blurred room, the labels at the edges, the stair of covers
├── views.js      # The four views
├── app.js        # Size, time, keys, pointer, sound
├── test.js       # The cipher by its rules, then one visit in headless Chrome
├── capture.js    # States, comparisons, and a first visit with real keys
└── compare/      # Frame at the left, tribute at the right
```

- **One point is one pixel of the frame.** The four frames are flat pictures of 1250 x 850 seen from the front, so there was no perspective to correct. Corners of covers, lines, circles and rows were read under a grid and used as coordinates.
- **The stair of covers** is a list of 29 measured places. When it turns, each cover goes from its place to the next one, with the colour and the blur of both.
- **The room** is thirty measured colours with smooth steps between them, and soft shapes on top. No picture file is used. The paper is made of noise.
- **The braid is true.** Each row is the row above with neighbours changed, so the letters arrive in order because of the drawing.
- **Canvas 2D, no WebGL.** What does not change is kept as a picture. When nothing moves, nothing is drawn. If pictures are slow, movement is left out.
- **Narrow window:** the parts of each view come one below the other, drawn again at a size that can be read.

Colours and labels: see the [sheet](silo-legacy.html).

## Test

`node silo-legacy/test.js` (needs Chrome; `--rules` for the part without it). The cipher both ways, a visitor who follows only the sentence and the first button, wrong books, wrong counts and wrong turns. Then one visit in Chrome with the clock moved by hand: the first `Tab` and `Enter`, covers and pinholes touched where they are drawn, the ring dragged, the focus after each change of buttons, 360 px and reduced motion.

Captures: `node silo-legacy/capture.js <out-dir> [state …] [--narrow]`, `--compare`, or `--play` for a whole visit in real time.

## What still differs from the frames

- The lists say something, so they have shorter rows than the frames, and fewer. The rows of the first list are book titles.
- The covers of the books are simpler and have our own drawings. In the frames one volume is a folder and another a page; here all are books.
- The paper has less text than in the frames, a note in red and a slip lying on it. Its stains fall in other places.
- The sheet with numbers has larger letters and shows the slip where the frame has running text.
- In the frame the diagram has seven columns and four results. Here all seven letters come out.
- The diagram in the frame uses Latin and Hebrew letters. Here only Latin ones, because each row is made from the row above.
- The gold tab at the edge is always the first one in the frames. Here it is the view that is open.
- The words in the middle of the ring are larger, and there is a small mark above it.
- Colour splitting at the edges of the covers is drawn with three thin lines and is weaker than in the frames.
- The slate in the hands is greener and darker in the shot of the series. The tribute follows the flat frames.
