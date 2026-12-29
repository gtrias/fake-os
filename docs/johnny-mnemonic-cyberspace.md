# COBWEB — homage to the cyberspace of Johnny Mnemonic (1995)

## Intent

Homage to the cyberspace of *Johnny Mnemonic* (1995), by Robert Longo: a dark city of
data seen from inside and crossed with two gloves. Reference dossier:
`memory/research/johnny-mnemonic-cyberspace.md`. Frames:
`refs/johnny-mnemonic-cyberspace/`.

The dossier says that the brands, people, places, texts, faces and textures of the film
are protected. This one is called **COBWEB**: a net that somebody left behind. Its people,
hotel, towns, shop, messages, signs, lettering, pictures and sounds are our own.
Composition, colours and times follow the frames.

The cyberspace sequences were made by Sony Pictures Imageworks on PC computers, for
reasons of time and cost (B, text of the studio from 1995, link below). The gloves were
animated by hand by Glenn Campbell, without motion capture (B, same text).

## Goals / Non-goals / Anti-goals

**Goals:**

| Screen | Dossier | Frames |
|---|---|---|
| City: flight, stop, crossing, selector, globe | S1 | flight 8, 24, 34; selector 28, 40; globe 3, 30, 55 |
| World map with a number pad | S2 | two stills; globe 70 for the coasts |
| Hotel: pyramid lock, floor plan, desk, drawer, ledger, translation | S3 | five stills; three sequences |
| Copy house: net, plan, machine, memory, times, pages | S4 | two stills; three sequences |
| Upload: layer, box with the red counter, three pictures | S9 | three stills |

The visitor can finish something: a fax from Nuna to Bru left room 312 of a hotel and never
arrived. Follow it, find it and bring it back.

**Non-goals (not built):**

- S5, the bulletin board: a cube with a face and the virus. The face is the work of known artists.
- S6, helmet and status panel; S7, telephones and fax; S8, company screens and the tracker's screen: they are outside the net.
- The final meeting in cyberspace, by Braid Media Arts: no frame was reviewed.

**Anti-goals:**

- No name, brand, sentence, face or cartoon of the film in the interface. `test.js` looks for them.
- No frame of the film on the site: only links to the source.
- The counter is not part of the layer. In the film it is a red display on a box, so here it stands outside the picture.

## How to use it

| Action | Keyboard | Pointer |
|---|---|---|
| Fly, raise the hands and stop | `Enter` | press the picture; or hold, and let go to stop |
| Look around | arrows | drag |
| Flick the selector | `←` `→` | drag or tap it |
| Pull apart the globe, the drawer, the net, the memory | `Enter` | drag, pinch, or tap |
| Number pad, clear | `0`–`9`, `⌫` | tap |
| Blocks of the lock: next, turn, put in | `N`, `T`, `Enter`; arrows to move | tap to turn, drag to its gap |
| Tables | arrows, `Enter` | tap; drag sideways for more columns; the nine arrows of the layer |
| Throw a page, keep it | `←` `→`, `Enter` | sweep it aside; pull it down |
| Close the hand on a picture | `Enter` | tap |
| Sound | `M` | button |

The way: flick to the world → pull the globe → `583` → the light on the coast → three
blocks → open the drawer → room 312 → fly → open the net → the fax machine → its memory →
21:40 → throw two pages, keep the third → press the button of the box → three pictures.
The line under the picture gives each step.

The picture has the focus when the page opens, so the first `Enter` flies and the first
`Tab` goes to the buttons of the gestures. `Shift+Tab` leads to the bar.

## How it's built

```
johnny-mnemonic-cyberspace/
├── index.html   picture, line of help, buttons
├── style.css    page around the picture
├── shapes.js    traced shapes: coasts, floor plan, shop, gloves; own letters, signs and lock
├── rules.js     places, gestures and times. No screen and no sound
├── city.js      the city and the tunnel, in WebGL 2
├── rooms.js     gloves, selector, layer and rooms, on a canvas above the city
├── app.js       keys, pointer, words, sound, loop
├── test.js      a pilot that does the errand; rules; the page on a DOM stub
├── capture.js   captures and real runs in headless Chrome
└── compare/     frames next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside the folder.

**The city.** The big blocks were not placed by eye: each one is given by the rectangle that
it covers in frame 40 of the selector sequence and by a distance, and the script works
out its place in space. At the crossing they fall where the frame has them, and from
anywhere else they are a real place. The small parts, between them and beyond the edges, are
made by a fixed random series. The vanishing point is at (543, 242) of 996 × 550. The streaks of
the flight are a radial blur towards it.

**The shapes.** Every frame used for tracing is seen from the front, so no perspective had to be
corrected. The coasts are contours of the median of seven frames of the globe sequence,
simplified to 0.7 px. The left half of the floor plan was read on an enlarged frame; the
right half is its mirror, as in the film.

**The rooms.** They are drawn in the plane of the frames, 996 × 550. A wide window shows
more at the sides; a narrow one moves the parts closer and lays the tables out again.

**Times**, counted in frames and shown at 24 a second:

| What | Frames |
|---|---|
| Launch, stop | 17, 6 |
| Globe pulled flat | 12 |
| Floor plan: lines, cards, relief | 0–19, 24–57, from 70 |
| Drawer: found, grows | 30, 57 |
| Plan of the shop opens | 20 |
| A page thrown away | 15 |

**Tests and captures:**

```bash
node johnny-mnemonic-cyberspace/test.js
node johnny-mnemonic-cyberspace/capture.js <out-dir>                         # all states, 996 × 550
node johnny-mnemonic-cyberspace/capture.js --play <out-dir> [keys|mouse|touch]   # the whole errand in the live page
```

## Motion and sound

With `prefers-reduced-motion` there are no streaks, sway or flashes; the tunnel stands
still, and lines and texts come whole. Sound is synthesised and off by default.

## Provisional

- **Colours** (A-): many frames are GIF files, with 256 colours at most. They are approximate.
- **Seconds** (I): one picture of the file is taken as one frame of the film.
- **Length of the flights and of the upload** (I): chosen here. A third-party source gives about a minute for the upload (C); here it is about a quarter of that.
- **Faces of the selector** (I): the film shows how it turns, not what each one does.
- **Rule of the lock** (I): the film moves the blocks without one that can be read.
- **Start and rhythm of the counter** (Empty).
- **Movement of the tunnel** (Empty): only stills.
- **Typefaces** (Empty): the wide capitals look like Eurostile Extended (I); ours are drawn as lines.
- **Who made the layer of the upload** (Empty): the sources do not agree.
- **Phone layout** (I): no frame shows one.

## Sources

The frames were downloaded from `scifiinterfaces.com` on 2026-12-29. Its `robots.txt`, read that day,
closes only `/wp-admin/`, and no check was met. Later the same day the site showed a bot check to another worker, so it is
**not to be requested again**; the files in `refs/` stay as a private reference. `gndn.wordpress.com` closes only paths
that were not used. Nothing comes from YouTube.

| Files in `refs/johnny-mnemonic-cyberspace/` | Article by Hugh Fisher |
|---|---|
| `jm-1-internet-2021` | <https://scifiinterfaces.com/2016/10/27/internet-2021/> |
| `jm-30-*` | <https://scifiinterfaces.com/2017/02/21/cyberspace-the-hardware/> |
| `jm-31-*`, `jm-32-beijing-a`, `-c`, `-d` | <https://scifiinterfaces.com/2017/03/07/cyberspace-navigation/> |
| `jm-32-beijing-b`, `jm-33-*`, `jm-34-*` | <https://scifiinterfaces.com/2017/03/14/cyberspace-beijing-hotel/> |
| `jm-35-*` | <https://scifiinterfaces.com/2017/03/20/cyberspace-newark-copyshop/> |
| `jm-7-uploading-*` | <https://scifiinterfaces.com/2016/12/07/brain-upload/> |

A name that ends in `-f040` is picture 40 of a GIF file, counted from 0.

- B: [Behind the scenes at Sony Pictures Imageworks](https://gndn.wordpress.com/2015/06/20/johnny-mnemonic-behind-the-scenes-at-sony-pictures-imageworks/), text of the studio from 1995, kept in a copy.
- B: Artie Romero, [Johnny Mnemonic: Hollywood Goes Cyberpunk](https://www.artiestick.com/johnny.htm).
- C: Hugh Fisher, the articles above; [Wikipedia](https://en.wikipedia.org/wiki/Johnny_Mnemonic_(film)).
