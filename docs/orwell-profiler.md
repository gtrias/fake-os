# MIRROR — homage to the profiler of Orwell (2016)

## Intent

Homage to the surveillance desk of *Orwell: Keeping an Eye On You* (2016), by
Osmotic Studios: at the left the profile of a person, at the right what the system
has read about her, and marked fragments that go from one side to the other.
Reference dossier: `memory/research/orwell-profiler.md`. Frames:
`refs/orwell-profiler/`.

The dossier says that the names, the logos, the characters, the phrases, the
pictures and the sounds are protected. This one is called **MIRROR** (the glass where
you see yourself, and the logo is two triangles that face each other). Its country, people, pages, portraits, pictures, icons, texts and tones
are our own. Composition, proportions, colours and the gesture follow the game.

## Goals / Non-goals / Anti-goals

**Goals:**

| Screen | Dossier | Frame |
|---|---|---|
| Desk: profile and web page | S1 | Steam 925264, studio 1, trailer 40 s |
| Fragments: take, drag, send | S2 | studio 1, trailer 46.5, 48 and 49 s |
| Two versions | S3 | trailer 53.5 and 55 s |
| Profile by categories | S4 | Steam 7e1712 and abe1ca, studio 1 and 10 |
| Relationships | S5 | Steam 925264, 418851 and 246bfc |
| List of communications, chat, call, live chat | S6 | Steam f572a3, 418851 and abe1ca, trailer 37.5 s |
| Computer, devices, document | S7 | Steam 7e1712, trailer 58.5 and 60.5 s |
| Bookmarks | S8 | trailer 41.5 s |
| Message of the adviser, approximate | S9 | none: written measures of the dossier |

**Non-goals (not built):**

- The square seen by a camera that recognises faces: it is not part of the desk.
- The encrypted chat and the call with a wave of sound.
- Days, episodes and saved games. One case, a few minutes long.

**Anti-goals:**

- No name, phrase, logo, face or picture of the game in the interface. `test.js`
  looks for them. The game is cited only here, on the sheet and in the data of the
  collection.
- No frame of the game on the site: only links to the source.
- No real country, party, religion or event.
- No right answer. The visitor can clear her only by reading her messages,
  listening to her calls or entering her computer, and even then her profile is kept.

## How to use it

| Action | Keyboard | Pointer |
|---|---|---|
| Take a fragment | `Tab` to it, `Enter` | drag it, press it, or tap it |
| Send it, or keep it | `Enter`, `Esc` | let go on the profile or outside; `Keep it here` |
| Two versions | `Enter` on a yellow fragment | press it: disable, send, show the other |
| Tools and sources | `Tab`, `Enter` | the three tabs; the dark tab lists all the sources |
| Close a message | `Esc` | press anywhere |
| End the case | `Close the file` | the same button |

A finger scrolls the page, so with touch a fragment is tapped, not dragged.

**The case (spoiler).** Tamsin Orrel cut the power herself, because a railing was
live and somebody was about to touch it. She had reported the cable three times,
and her chief denies it. All of that can be found, together with jokes, tablets,
a letter that she never sent and a birthday. The file holds seven fragments of
twenty.

| Conclusion | When |
|---|---|
| A file is opened on you | fewer than three fragments |
| Tamsin is detained | what weighs against her adds up to three or more |
| Tamsin is cleared | less than that, and the cable is in the file |
| Jory, her friend, is detained | no cable, and enough about him |
| Nobody did it | anything else |

Each line can also bring something of its own: the tablets, the letter and the
grandmother have consequences in any conclusion. If the cable is not in the file,
somebody gets hurt two weeks later.

## How it's built

```
orwell-profiler/
├── index.html    the parts of the desk
├── style.css     positions, type and colours; 1rem is ten pixels of the frames
├── case.js       people, sources, fragments, their weight, the conclusions
├── art.js        the drawings: desk, portraits, pictures, icons
├── app.js        the desk, sending, the adviser, keys, sound
├── *.woff        three subsets of Ubuntu, 30 kB in all, and UFL.txt
├── test.js       every selection of fragments, and the page on a DOM stub
├── capture.js    captures and real runs in headless Chrome
└── compare/      frames next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside the
folder.

**The measures.** The stills are the screen itself, 1920 × 1080, so the edges of
panels, rows and tabs were read on their rows and columns of pixels. The open tab
runs down into its panel with the slope of the arrows, and the white lines open
around it.

**The letters.** The widths of seventeen texts in the stills, from the big name to the
small tabs, agree with Ubuntu at 53.8, 29.6, 20, 17.6 and 13.4 pixels. The three
files hold basic Latin and a few signs, without hints, and are called “Ubuntu
derivative MIRROR”, as the licence asks.

**The drawings.** A portrait is painted with a few soft shapes on 100 × 100
points. Points are laid along their outlines and, more loosely, over the rest, and
the triangles between them take the colour below. Eyes, glasses and lips go on top
with sharp edges. The desk uses the same triangles, few and large, over the light
measured on Steam 925264. Each drawing is made the first time it is needed.

**The conclusion** is one function without side effects. `test.js` runs it on every
selection of up to seven fragments that can exist, and reaches the five
conclusions by pressing only what is on the page.

**Tests and captures:**

```bash
node orwell-profiler/test.js
node orwell-profiler/capture.js /tmp/mirror          # all states
node orwell-profiler/capture.js --play /tmp/mirror   # three visits, with real mouse, keys and touch
```

## Motion and sound

With `prefers-reduced-motion` the dark screen appears at once, the ring of the
upload does not turn and the live chat shows all its messages together. The states
of a sending keep their time, because they say what is happening. The only things
kept in the browser are the conclusions already seen, under the key `mirror`.
Sound is synthesised and off by default.

## Provisional

- **The adviser** (I): the dossier found her message only in a small thumbnail of a
  YouTube video, and nothing was taken from there. A frame made by the owner would
  settle it.
- **Three categories** (Empty): Health, Activities and Opinions are our names.
- **Sent and disabled fragments** (Empty): a thin line, and crossed out.
- **What lights a fragment** (Empty): here they are lit from the start.
- **Press on a person** (I): opens that profile.
- **Red frame, white line, icon of a list** (I): the newest line, a relation without
  proof, a source with fragments left.
- **Open mail, conclusion, observer** (Empty): no frame; they use the same panels.
- **Order of a call** (A-, not followed): the still has the newest at the top; here
  it reads from first to last.
- **Times** (A-, trailer, cut): 0.9 s, 0.9 s and one message a second.
- **Phone layout** (I): no frame shows one.

## Sources

`robots.txt` read on 2026-12-29. `store.steampowered.com` closes only paths that
were not used. The two hosts of Steam pictures and trailers have none (404).
`www.osmoticstudios.com` allows everything but one path that was not used. Nothing
comes from YouTube.

| Files in `refs/orwell-profiler/` | Address |
|---|---|
| `steam-<first six letters>.jpg` | six stills of <https://store.steampowered.com/app/491950/>, at `shared.akamai.steamstatic.com/store_item_assets/steam/apps/491950/` |
| `web-01.png`, `web-04.png`, `web-10.png`, `web-day4.png` | [1](https://www.osmoticstudios.com/wp-content/uploads/2019/02/1_Screenshot_Day1.png), [4](https://www.osmoticstudios.com/wp-content/uploads/2019/02/4_Screenshot_Day2.png), [10](https://www.osmoticstudios.com/wp-content/uploads/2019/02/10_Screenshot_Day2.png), [day 4](https://www.osmoticstudios.com/wp-content/uploads/2019/02/Day4_Hacker_convoHarrison.png), linked from the [page of the game](https://www.osmoticstudios.com/orwell-keeping-an-eye-on-you/) |
| `tr-*.jpg` | [“Orwell Updated Trailer”](https://video.akamai.steamstatic.com/store_trailers/491950/291414/9e40987effc626babaf4cff3e06870010370b211/1751292280/hls_264_master.m3u8) of the Steam page, 1080p; the number is the second |

- C: [Game Developer](https://gamedeveloper.com/design/believing-is-seeing-i-orwell-i-and-surveillance-sims), on the adviser who knows only the profile.
- C: [Press Start](https://press-start.com.au/?p=38519), on blue, yellow and what is lost.
- C: [Wikipedia](https://en.wikipedia.org/wiki/Orwell_(video_game)), on episodes and the limit of the last one.
- Typeface: [Ubuntu](https://github.com/google/fonts/tree/main/ufl/ubuntu), Ubuntu Font Licence 1.0.
