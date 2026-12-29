# SHAFTLINE — homage to the ship cockpit of Descent (1995)

## Intent

Homage to the cockpit of the player's ship in *Descent*, by Parallax Software. Reference dossier: `memory/research/descent-pyrogx.md`. Frames: `refs/descent-pyrogx/`.

The names, logos, texts, ship, weapons, robots, textures and sounds of the game are protected. This one is called **SHAFTLINE**, after the guide line that runs through the mine. Its ship (PIT WREN), mine (SKARN DEEP), people, tools, machine, planets, textures, lettering and sounds are our own. Layout, proportions, colours and tint times follow the frames.

There is no fight. Five miners are behind a fall of rock, and the visitor brings them out.

## Goals / Non-goals / Anti-goals

**Goals**

| Screen | Dossier | Frames |
|---|---|---|
| Cockpit: posts, panel, bars, numbers, ring, two screens, lamps, plate | S1 | `steam_ss0`, `ss1`, `ss2`, `ss3`, `ss5`, `ss7`, `ss8`, `trailer_39.0s` |
| Over the glass: sight, messages, red, violet and yellow | S2 | `steam_ss5`, `ss8`, `trailer_21.2s`, `33.8s`, `35.0s`, `93.3s` |
| The call and the report, over a planet | S3 | `steam_ss4`, `steam_ss6` |
| Machine sheet | S4 | `trailer_47.0s`, `trailer_88.0s` |

**Non-goals**
- The map of the mine (S5): no picture that we may use.
- Points and lives. Their place holds the count of the people aboard.

**Anti-goals**
- No name, ship, weapon, robot, logo or sentence of the game in the interface.
- No dead end: cells fill slowly from zero, and an empty field only brings the ship back.

## The visit

1. **Read.** `Enter` turns the call into the machine sheet, and again into the cockpit.
2. **Fly.** The lamps of the line run towards the nearest person. `Enter` lets the ship follow it; any key of the stick takes it back.
3. **Clear the way.** Two falls of rock (cutter), two steam pipes (foam, or a pause of 2.2 s), two haulers (two tones of the horn). At each one the ship stops and `Enter` does the work.
4. **Take them aboard.** One second beside a person is enough. Three of them carry a pass: blue, yellow, red.
5. **Come home.** The red pass opens the chimney back to the first hall. The lock ends the visit when nobody is left inside; before that it takes off whoever is aboard and fills field and cells.

With `Enter` alone it takes under two minutes.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Next useful thing | `Enter` | orange button, or the ring on the panel |
| Turn | arrows | drag the window, or buttons |
| Roll | `Q`, `E` | buttons |
| Ahead, back, left, right, up, down | `W`, `S`, `A`, `D`, `R`, `F` | buttons (hold) |
| Use the tool | `Space` | tap the window, or button |
| Cutter, hush horn | `1`, `2` | buttons, or the left screen |
| Flares, foam | `3`, `4` | buttons, or the right screen |
| Throw one | `X` | button |
| Pause | `P` | button |

## How it's built

```
descent-pyrogx/
├── index.html    # Bar, picture, keys
├── style.css     # Places, 360 px
├── pic.js        # 320 x 200 dots, shapes, our own letters
├── panel.js      # The cockpit: fixed drawing, instruments, tools
├── mine.js       # Rooms joined by their sides, routes, walls that push back; SKARN DEEP
├── eye.js        # Textures, light, triangles, people, the hauler
├── flight.js     # The rules, without a page
├── view.js       # The three pictures: call, machine sheet, cockpit
├── app.js        # Keys, mouse, touch, sound, clock
├── test.js       # Mine, rules and picture in Node; the page in one Chrome
├── capture.js    # States for the comparisons, pages, a real visit
└── compare/      # Frame and tribute side by side
```

- **Dots of the frames.** The stills are 640 × 400, two pixels a dot. The middle value of the seven cockpit stills removes the view and leaves the panel; every corner in `panel.js` was read there, on a grid.
- **Rooms.** A room has six sides. A new one grows out of any side of another, with a turn, a slope and a roll. `bridge()` joins two open sides with a smooth curve: the chimney is one. The test checks that no room is inside another.
- **No graphics card.** `eye.js` draws the triangles itself: 320 × 135 dots, 64 × 64 textures, 32 steps of light, a depth for each dot. It starts in the room of the ship and goes on through every mouth in sight. A picture takes about 4 ms in Node.
- **One geometry.** The triangles that are drawn are the ones that push the ship back.
- **The line** is also the pilot. `next` says what `Enter` does, and the same function writes the label of the button.
- **Tints** are added to every dot, panel too, and fall in a straight line, as measured.
- **At rest** nothing is drawn: on the call and the report, in a pause, and after half a minute without a hand on the stick. The mine waits too.
- **`prefers-reduced-motion`:** tints at a third, still lamps on the line, nobody waves, the machine does not turn, its text is there at once.
- **Focus.** A fresh page has the focus on the cockpit. The first `Tab` goes to the orange button, the first `Enter` turns the page. The keys of the ship are disabled outside the cockpit; a focus on one of them goes to the orange button. `test.js` checks it with `document.activeElement`.

```bash
node descent-pyrogx/test.js
node descent-pyrogx/capture.js <out-dir>
node descent-pyrogx/capture.js --visit <out-dir>
python3 descent-pyrogx/compare/compare.py <out-dir>
```

## What the frames add to the dossier

- The text page over the blue planet is the still that the dossier lists as `ss4`, and its `ss3` is a cockpit. The files here keep the numbers of the dossier's links.
- The tints are added to the colours of the whole picture, black included: about +121 red, +66 red and +58 blue, or +59 red, +59 green and +27 blue. They fall in a straight line for 1.7, 1.1 and 1.4 s (trailer, one frame every tenth of a second, A-).
- The text of the robot sheet appears letter by letter, about 31 a second (trailer 86.6–88.5, A-).
- The right post is not the mirror of the left one: it stands about eight dots further out at the top (A-).

## What still differs from the frames

- Our panel has harder edges: the stills have soft shades between the parts.
- The rock of the mine has larger, calmer patches than the textures of the game.
- The dark edge under the messages is not in the frames.
- The ring round the ship is a plain shape; the one of the game follows the wings of its ship.
- The planets have simpler clouds, and the station is smaller.
- No points, no lives, no map.

## Provisional

- Speeds, turns, the help that levels the ship, the times of steam and doors.
- What the plate does, and when it blinks.
- The turn of the machine, about eight seconds.
- All sounds.

## Visual references

- **Live view:** [fiction-os.genar.me/descent-pyrogx](https://fiction-os.genar.me/descent-pyrogx/)
- **Reference frames:** `refs/descent-pyrogx/`
- **Comparisons:** `descent-pyrogx/compare/`

## Sources

- Dossier: `memory/research/descent-pyrogx.md`
- Frames `steam_ss0` to `ss8`: official stills of the [Steam page](https://store.steampowered.com/app/273570/), at `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/273570/`: [ss0](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/273570/ss_c30222dfd837be6f33a88536ea9223131a3bb11d.1920x1080.jpg), [ss1](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/273570/ss_7c2464c1fcdba1f2068358b6eb0aec1c871b57ed.1920x1080.jpg), [ss2](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/273570/ss_b6f29c3efd03a4d8c631a8bb3fa16ea76afe945a.1920x1080.jpg), [ss3](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/273570/ss_79eed87ae865427cc796435c2f4bc72fc666a268.1920x1080.jpg), [ss4](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/273570/ss_157044629bb3b6294ebfa492d71aa8556649feb4.1920x1080.jpg), [ss5](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/273570/ss_01807b284fe89f21d50cf4f3bbd148a72e7b154a.1920x1080.jpg), [ss6](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/273570/ss_9806a3b57e5ea533198434ffa4b68ad476ecd43a.1920x1080.jpg), [ss7](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/273570/ss_42d51f4f5d3efebc737cd0ce7db3d3f26ec4fcfb.1920x1080.jpg), [ss8](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/273570/ss_615dcf0b61e4c7a3dcd744eec5557c0c99a24880.1920x1080.jpg)
- Frames `trailer_*`: the trailer of the same page, [HLS list](https://video.akamai.steamstatic.com/store_trailers/273570/17323/33f9ef6207f245fb8c32a055a2312f5043ec3fe4/1750500125/hls_264_master.m3u8?t=1447360404). The number is the second. The robots.txt of the store allows the page; the two image hosts have none (404).
- [Wikipedia, Descent (video game)](https://en.wikipedia.org/wiki/Descent_(video_game))
- Labels: A- = seen in a frame or an official still; B = production material; C = third parties; I = inference
