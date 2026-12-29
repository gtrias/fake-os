# ESCOLTA — homage to the interview database of Her Story (2015)

## Intent

Homage to the police computer of *Her Story* (Sam Barlow, 2015): a desk of the
nineties in a curved monitor, and a database of filmed answers that can only be
entered by searching for words. Reference dossier:
`memory/research/her-story-database.md`. Frames: `refs/her-story-database/`.

The dossier says that names, emblem, pictures, transcripts, notes and set phrases
of the game are protected. This one is called **ESCOLTA** (*listen*, in Catalan).
It belongs to the Harbour Lights Inquiry Office, and its tapes are about the fog
bell of Sandrake, an island that does not exist. Layout, proportions, colours and
the rules of the search follow the game.

## Goals / Non-goals / Anti-goals

**Goals:**

| Screen | Dossier | Frame |
|---|---|---|
| Desk and search window, with and without glare | S1, S5 | steam-47f0e5, lp 220, lp 540 |
| Notice of the search | S1 | trailer, 37.2 s |
| Window of a clip | S2 | steam-47f0e5, lp 260, lp 340 |
| Player | S3 | steam-9a5538, steam-eb901a |
| Checker, two notes, bin, board game, settings, clock | S4 | lp 40–220, trailer 38 s |

**Non-goals (not built):**

- The reflection of a person in the glass: no permitted frame shows it.
- The conversation near the end of the game: no permitted frame, and it gives the
  story away.
- The orders that raise the limit to fifteen after the credits (C).

**Anti-goals:**

- No film, photograph or likeness of a real person. The clips are drawings.
- No name, phrase, transcript, emblem or icon of the game in the interface.
  `test.js` looks for them. The game is cited only here, on the sheet and in the
  data of the collection.
- No frame of the game on the site: only links to the source.

## How to use it

| Action | Keyboard | Pointer |
|---|---|---|
| Search | type in the field, `Enter` | Search |
| Open a clip, play it | `Tab`, `Enter`, `Enter` | the picture, Play |
| In the player: stop and go on, move, leave | `Space`, `←` `→`, `Esc` | the picture, the bar, the cross |
| Close a window | `Esc` | the cross |
| Move a window | — | drag its title |
| Move on the board of Turncoats | arrows, `Enter` | the square |

Rules of the search: every word has to be in the clip; whole words; capitals and
apostrophes do not matter; words in quotes have to be side by side; tags count as
words. The results are in order of recording and only the first five are shown.

**The way through (spoiler).** `BELL` gives eight clips and shows five of the
first days, when everybody lies. One sentence is said word for word by six
people; it can be searched in quotes. Pim lets the word `raft` slip. It leads to
Maud, who floated the bell out to the sandbar and rang it by hand. `wind` tells
why it had to be there, `red` where it is now, `bulb` or `dead` what went wrong
in the tower, and `padlock` why they all kept quiet. The five clips that prove the
answers are never among the results of the first search.

## How it's built

```
her-story-database/
├── index.html    the desk, its windows and the icons (SVG on a 32 × 32 grid)
├── style.css     every length is a length of lp 220: 1rem is ten of its pixels
├── clips.js      witnesses, 37 clips, the report, the notes and the two ends
├── scenes.js     drawings: rooms, people, things on the table, stamp, wall, clock
├── app.js        search, windows, player, checker, report, Turncoats, sound
├── test.js       DOM-stub tests
├── capture.js    captures and real runs in headless Chrome
└── compare/      frames next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside the
folder.

**The measures.** In lp 220 the game shows its screen without glare: flat, 934 ×
700 pixels, with pure colours. Windows, bands, buttons and texts were read on its
rows and columns of pixels. The frames with glare were only used for the glass.
The letters on the wall lie on a circle of 268 pixels around the middle of the
screen, checked on five letters and a dot of two frames (lp 40 and lp 220).

**The glass.** Four layers lie over the desk: the rows of the tube with dark
edges, a haze, and two lamps. The halo of a lamp is blended with `color-dodge`,
which makes it cyan on the desk and violet on a window, as in the frames.

**The clips.** `scenes.js` draws a room, a person and the things on the table from
a few numbers for each clip, at most twelve times a second.

**The story is checked by the test.** Starting from `BELL`, and using only single
words heard in clips already found, every clip has to be reachable.

**The visit** is kept in the browser's own storage, under the key `escolta`. Log
off clears it.

**Tests and captures:**

```bash
node her-story-database/test.js
node her-story-database/capture.js /tmp/escolta          # all states
node her-story-database/capture.js --play /tmp/escolta   # the whole way, with real keys, mouse and touch
```

## Motion and sound

With `prefers-reduced-motion` the people do not move, the tape has no noise and
the hourglass does not turn. The subtitles, the clock of the stamp and the bar of
the search still advance, because they tell what is happening. The sound is
synthesised and off by default: keys, a tick while searching, and a murmur with a
different pitch for each witness. The sound of the game was not analysed.

## Provisional

- **The yellow eye** (I): read as "not seen yet" from lp 220 and lp 540.
- **Whole words** (I), and what the round button beside Search does (Empty): here
  it lists past searches.
- **Controls of the player** (Empty): moving the handle, pause and the return at
  the end of a clip are ours.
- **Session** (Empty): no limit here, in the order of adding.
- **Blocks of the checker** (I): in the game a clip looks like one block. With 37
  clips, each one gets a block for every 2.2 seconds, 269 in total.
- **Log off** (Empty): starts the visit again.
- **Typefaces** (I): a stack of system fonts.
- **Phone layout** (I): no frame shows one.

## Sources

`robots.txt` read on 2026-12-29. `store.steampowered.com` and `archive.org` close
only paths that were not used. The two hosts of Steam pictures and trailers have
none (404). Nothing comes from YouTube or LaunchBox.

| Files in `refs/her-story-database/` | Address |
|---|---|
| `steam-47f0e5.jpg`, `steam-0d88d8.jpg`, `steam-9a5538.jpg`, `steam-eb901a.jpg` | four stills of <https://store.steampowered.com/app/368370/>, from `api/appdetails?appids=368370` |
| `tr-*.jpg` | [trailer of the Steam page](https://video.akamai.steamstatic.com/store_trailers/368370/37248/8e1fb104299299f2752a02035548658ea269f7a4/1751271171/hls_264_master.m3u8); the number is the second |
| `lp-*.png` | [PC Longplay [663] Her Story](https://archive.org/details/PC_Longplay_663_Her_Story), World of Longplays; the number is the second |

- B: [Vice](https://www.vice.com/en/article/watching-as-detectives-the-truth-behind-her-story), Barlow on the limit of five.
- C: [BFI](https://www.bfi.org.uk/features/her-story-10-years), on the order of the results; [Wikipedia](https://en.wikipedia.org/wiki/Her_Story_(video_game)), on tags and the checker.
