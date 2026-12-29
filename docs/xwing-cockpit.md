# LONGSPUR — homage to the fighter cockpit of Star Wars: X-Wing (1993)

## Intent

Rebuild the cockpit that a player of 1993 had in front: a black window between white posts, two round radars, and a painted panel with a screen in the middle. And give it one question that only this panel can ask: who is behind you? The reference dossier is `memory/research/xwing-cockpit.md`. The reference frames are in `refs/xwing-cockpit/`.

It is a homage. Places, proportions and colours are measured on two official stills and on the trailer. The name, the craft, the shapes, the painting, the places, the people and all texts are the tribute's. A longspur is a small bird of open country; a dabchick is a round one that dives.

## Goals / Non-goals / Anti-goals

**Goals**

| Screen | Dossier | Frames |
|---|---|---|
| Cockpit from the front | S1 | `steam_ss4`, `steam_ss1`, `wp_vga` |
| Middle screen: what is chosen | S2 | `steam_ss4`, `trailer_3.5s` |
| Middle screen: results | S2 | `steam_ss1` |
| Middle screen and sight at work | S2 | `trailer_18.4s`, `trailer_19.6s` |
| Middle screen, empty; streaks of stars | S2, S1 | `trailer_13.6s`, `trailer_25s` |
| Radars | S3 | `steam_ss4`, `steam_ss1` |
| Message line | S4 | `steam_ss1`, `trailer_13.6s` |

**Non-goals**
- The cockpit of the other craft (S5, `trailer_8s`), the briefing and the views from outside.
- The numbers of the real game.

**Anti-goals**
- No name, craft, emblem, sentence, music or sound of the game in the interface.
- No fight. Nobody is shot at.
- No help that gives the trick away: when the tug follows a stray, only the instruments show it, until the visitor asks.

## The visit

1. **Cast off.** `Enter`. The stars stretch, and the course begins. The tug DABCHICK is behind.
2. **Five marks.** Turn to the mark, come nearer than 650 m and hold it in the sight: 1.2 s green, 1.5 s yellow. It is signed when DABCHICK is near too.
3. **Not to lose her.** She makes 55; the ship makes 100 with even energy. She sees only the lamp: 1.2 km with even energy, 2.3 with the most, half of it in the dust.
4. **Hail.** It comes from the front or from behind and cannot be dodged. The guard holds it when it is turned to that side.
5. **Strays.** Twice, a lamp comes up from behind and draws DABCHICK away. A strong lamp and a slow ship keep her. When she has gone: `Q`, turn to the stray, hold it in the sight. Or a flare.
6. **Home** to HARROW LIGHT, inside eight minutes. The end says how often she lost the light.

## Controls

| Action | Keyboard | Pointer |
|---|---|---|
| The next useful thing | `Enter` | yellow button |
| Steer | arrows | pull on the window, or the four buttons |
| Faster, slower | `W`, `S` | buttons, or the throttle |
| Energy to thrust, lamp, guard | `T`, `L`, `G` | buttons, or the three columns |
| Guard front, both, rear | `F`, `E`, `R` | buttons, the ring, or the switch |
| Who is behind? | `Q` | button, or the rear radar |
| Choose the next one | `N` | button, or a dot on a radar, or the thing in the window |
| Flare | `Space` | button, or the counter |
| Tally on the middle screen | `V` | button, or the screen |
| Pause | `P` | button |

## How it's built

```
xwing-cockpit/
├── index.html    # The bar, the picture, the keys at its sides
├── style.css     # Their places; another order on a narrow page
├── paint.js      # Pixels, lines, flat shapes, lettering, and the painted cockpit; no page
├── shapes.js     # The things outside, as convex parts; no page
├── flight.js     # The rules: ship, lamp, tug, strays, hail, sight, messages; no page
├── view.js       # One picture: outside, cockpit, instruments; no page
├── app.js        # Keys, mouse, touch, clock, sound
├── test.js       # Rules and picture in node, then the page in headless Chrome
├── capture.js    # States for the comparisons, and a real visit in real time
└── compare/      # Frame and tribute side by side, and compare.py
```

- **Numbers, not a canvas.** The picture is a list of 640 × 480 colours, filled by the script. So the test can paint without a browser, and a picture takes about 5 ms without a graphics card.
- **Two sizes of pixel.** The stills have square text pixels on 640 × 480 and a panel with pixels of 2 × 2.4: a painting of 320 × 200, stretched. The tribute does the same.
- **The painting** is made of bars with a light across them, balls and plates. Sixteen steps go from black over dark blue to white, and between two steps the pixels alternate.
- **Flat shapes.** Every model is a list of convex parts. The parts go from far to near, and each face has one of eight lights. On the middle screen the same models are drawn with lines, and each face covers what is behind it.
- **True radars.** The place of a dot is the angle to the nose, or to the tail: the middle is straight ahead or straight behind, and the rim is level with the seat. Right is right on both.
- **Which lamp she follows:** the reach of a lamp divided by its distance. The strongest wins by a tenth, so that she does not waver.
- **Names fade.** A craft on the radar has a colour for twenty seconds after the visitor asked; then it is yellow again.
- **Pace:** about 30 pictures a second, fewer when a picture takes long, and none when nothing moves.
- **`prefers-reduced-motion`:** no streaks, no leaning in the turns, no shaking, no passing specks, and the model on the middle screen stands still.
- **Narrow page:** the two radars and the middle screen are shown a second time under the picture, at their own size.
- **Focus:** a fresh page has the focus on the cockpit. The first `Enter` casts off, and the first `Tab` goes to the main button. `test.js` checks it with `document.activeElement`.

## Checks

```sh
node xwing-cockpit/test.js
node xwing-cockpit/capture.js <folder>          # states and pages
python3 xwing-cockpit/compare/compare.py <folder>
node xwing-cockpit/capture.js --visit <folder>  # a real visit: how long a key waits for its picture
```

## What the frames add to the dossier

- The picture is 640 × 480, not 320 × 200: only the panel has the big pixels (`steam_ss1`, `steam_ss4`, I).
- While the sight works, the four strokes at its sides go dark, its brackets go bright blue, and orange when the eye is yellow (`trailer_18.4s`, `trailer_19.6s`, A-).
- The clock says 24:00 with the streaks of stars: the start of a flight, more than its end (`trailer_25s`, I).

## Provisional

- Speeds, distances, the rules of lamp, guard, hail and strays, and the eight minutes.
- What follows the yellow of the sight; how long a message stays.
- The meaning of the dots, of the blue figure over the clock, and of the small lines in the box.
- All sounds.

## What still differs

- The painted metal of the game has more detail: cables, screws, reflections. Ours has fewer things, and they are other things.
- The game shows textures and light on its slabs and craft. Here the shapes are flat.
- The posts of the frame are smoother; ours show the steps of the pixels more.
- The red lamp at the left is always lit in the game. Here it is dark until hail comes.
- The radars of the game have dots of one or two pixels. Ours have three, to be read on a small screen.

## Sources

- Dossier: `memory/research/xwing-cockpit.md`
- Frames `steam_*`: official stills of the [Steam page](https://store.steampowered.com/app/354430/), [1](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/354430/ss_0d3d16da744d10d893255d50b9d9dce15ac25282.1920x1080.jpg) and [4](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/354430/ss_78c304c4ad73fef3b221bee092486bc8031d40f0.1920x1080.jpg).
- Frames `trailer_*`: the trailer “SE Gameplay” of the same page, [stream](https://video.akamai.steamstatic.com/store_trailers/354430/75778/c1cb86cac729300f0cb3d838c8ac5f95472cdf76/1750514242/hls_264_master.m3u8). The number is the second.
- Frame `wp_vga`: [Wikipedia](https://en.wikipedia.org/wiki/File:Star_Wars_X-Wing_screenshot.jpg).
- The robots.txt of each host was read first (2026-12-29). The store and upload.wikimedia.org allow these paths; the two image hosts of Steam have none (404).
- On the game: [Wikipedia](https://en.wikipedia.org/wiki/Star_Wars:_X-Wing_(video_game)).
- Labels: A- = seen in a frame or an official still; B = production material; C = third parties; I = inference
