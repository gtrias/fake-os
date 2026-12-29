# CORDILL — homage to the messenger of Emily Is Away (2015)

## Intent

Homage to the instant messenger of *Emily Is Away* (Kyle Seeley, 2015): one chat
window on a blue desktop, three numbered answers, and a message that the player
has to write after choosing it. Reference dossier:
`memory/research/emily-is-away-im.md`. Frames: `refs/emily-is-away-im/`.

The dossier says that names, emblem, icons, people, texts and sounds of the game
are protected, and that its desktop imitates a well-known photograph. This one is
called **CORDILL** (*string*, in Catalan): a telephone of two tins. The people,
the story, the pictures, the letters and the village on the desktop are our own.
Layout, proportions, colours and pauses follow the game.

## Goals / Non-goals / Anti-goals

**Goals:**

| Screen | Dossier | Frame |
|---|---|---|
| Chat, with its colours | S1 | e1-2, e1-3, e1-5, trailer 17–110 s |
| List of contacts | S2 | trailer, 13.5 s |
| Contact card | S3 | e1-4 |
| Sign in | S4 | e1-1, trailer 7.5 s |
| Desktop and taskbar | S5 | all |
| Icons | S6 | trailer, 9.5 and 11.5 s |

**Non-goals (not built):**

- The layout of *Emily Is Away Too* (S7), with contacts at the side.
- The text of an away message, and how the game goes from one year to the next: no
  permitted frame shows them.

**Anti-goals:**

- No name, phrase, icon or emblem of the game in the interface, and nothing that
  recalls the real clients of the time. `test.js` looks for the words.
- No frame of the game on the site: only links to the source.

## How to use it

| Action | Keyboard | Pointer or touch |
|---|---|---|
| Choose an answer | `1` `2` `3`, or arrows and `Enter` | the answer |
| Write it | any key | the box |
| Rub out, take the choice back | `Backspace`, `Esc` | — |
| Send | `Enter` | the envelope |
| Colours of your letters | `Tab`, `Enter` | the two buttons over the box |
| Berta's card, your picture | `Tab`, `Enter` | the card, your picture |
| Put a window away, bring it back | `Tab`, `Enter` | its two buttons, the taskbar |

**Write for me**, in the bar, writes the whole message as soon as it is chosen. It
is for whoever cannot, or does not want to, press forty keys.

**The ends (spoiler).** Answers move a hidden number between −6 and 21. In the last
question, *ill come in april* gives “Wind in April” from 12 up; from 4 up, that
answer and *ill write to you* give “A Street on Paper”, and below that “Nobody's
Turn”. *we leave it here* always gives “A Good Line”. Who keeps the kite, the pier,
the party, the platform and the first answer to the news come back later.

## How it's built

```
emily-is-away-im/
├── index.html     windows, pictures and signs (SVG on small grids), the village
├── style.css      every length is counted in dots of the game's screen
├── story.js       five evenings, answers, cards, ends
├── app.js         windows, conversation, writing, colours, sound
├── cordill.ttf    our lettering
├── lettering.py   draws it; only needed to change a letter
├── test.js        DOM-stub tests
├── capture.js     captures, montages and real runs in headless Chrome
└── compare/       frames next to the final version
```

Plain HTML, CSS and JS: no build step, no dependencies, no requests outside the
folder.

**The measures.** The frames have 1920 × 1080 px and the windows lie on a grid of
256 × 144 dots, 7.5 px each. `--p` is one dot and scales with the page. The log was
read by rows of pixels: 69 px from one short message to the next, 54 px between two
lines of the same message. The bases of the letters in the captures are within one
pixel of the frames.

**The letters** have their own, finer grid: a stroke is 5.7 px. The proportions are
those of the game; the shapes were drawn anew.

**An answer** in `story.js` is `[label, message, reply, { near, set, note }]`, and
any text may be a function of what was chosen before.

**The visit** is kept in the browser's own storage, under the key `cordill`, at the
start of each evening.

**Tests and captures:**

```bash
node emily-is-away-im/test.js
node emily-is-away-im/capture.js /tmp/cordill           # every screen
node emily-is-away-im/capture.js --play /tmp/cordill    # five evenings with keys, mouse and touch
node emily-is-away-im/capture.js --compare              # the montages; needs ffmpeg
```

## Motion and sound

With `prefers-reduced-motion` the caret does not blink and the notes do not fade.
The pauses stay, because they are part of the conversation. The sound is
synthesised and off by default. Following the trailer, sending and receiving take
less than half a second and receiving is higher; nothing else of the sound of the
game was copied.

## Provisional

- **Any key writes** (C), and how many letters each one gives (I).
- **Keys** `1`–`3`, `Enter`, `Backspace`, `Esc` (I): the trailer shows a pointer.
- **Length of the sign** (I): 1 s, and 20 ms more for each letter from the
  twentieth, up to 2 s. It fits the measured times.
- **Pause between two messages in a row** (I).
- **Opening the chat from the list** (Empty): by itself or with a click.
- **Clock** (Empty): real time from the hour of each evening.
- **The cross** (I) puts a window away instead of closing it.
- **Phone layout** (I): no frame shows one.

## Sources

`robots.txt` read on 2026-12-29. `store.steampowered.com` closes only paths that
were not used. The two hosts of Steam pictures and trailers have none (404).
Nothing comes from YouTube or archive.org.

| Files in `refs/emily-is-away-im/` | Address |
|---|---|
| `e1-1.jpg` | <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/417860/ss_08e2c212c04db9807696a24d142d5b788d4cfc42.1920x1080.jpg> |
| `e1-2.jpg` | <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/417860/ss_129aad1aeb5c744405fa6327a7fe27fa836de812.1920x1080.jpg> |
| `e1-3.jpg` | <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/417860/ss_7318e7d1c250028664392d1fa59cf663a8340cce.1920x1080.jpg> |
| `e1-4.jpg` | <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/417860/ss_92777cdd4e4beb3c320b4e9af4cc975575af5426.1920x1080.jpg> |
| `e1-5.jpg` | <https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/417860/ss_8bf4d3f32941669c39cae1e9ece6f66e3c84bccd.1920x1080.jpg> |
| `t1-*.jpg` | [trailer of the Steam page](https://video.akamai.steamstatic.com/store_trailers/417860/46456/090f0010064b37edee6c78c22d0901106b600f70/1751280784/hls_264_master.m3u8); the number is the second |
