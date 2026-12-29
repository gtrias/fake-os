# COAX — tribute to the extraction machine of Ghostbusters: Frozen Empire (2024)

## Intent

Rebuild one screen: the green tube monitor of the machine that takes spirits out of haunted objects. And turn it into something to do, with the warmth of the comedy: somebody small and shy lives in a household thing, and the machine gets it out only when it is used gently. The reference dossier is `memory/research/ghostbusters-frozen-empire.md`. The reference frames are in `refs/ghostbusters-frozen-empire/`.

It is a homage. Layout, proportions and colours are measured on pictures that Territory Studio publishes. The name, the shop, the people, the guests, the rules and all texts are the tribute's. To coax is to persuade gently; a coax is also a cable.

## Goals / Non-goals / Anti-goals

**Goals:**
- The monitor first, and best: seven states of the same screen, each next to its frame.
- One evening that a first visitor can finish: three things on the bench, three guests, three homes.
- The parts of the screen mean something: the double scale is the power, the dotted bracket is what the guest likes, the white frame searches.

**Non-goals:**
- The rest of the laboratory. The small desk beside the monitor is only after its cabinet.
- The video game that the same studio made for a television in the film. It is seen only from far away.

**Anti-goals:**
- No name, sign, text or formula of the film in the interface, and no brand plate on the monitor.
- Nobody is caught or hurt. A fright costs a little time, never the evening.

## How it's built

```
ghostbusters-frozen-empire/
├── index.html      # The bar, the monitor, the desk
├── style.css       # The case of the monitor, the desk, the narrow screen
├── type.js         # Two pixel letterings, drawn for this tribute
├── things.js       # What is made of dots: three things, the ball, three guests
├── works.js        # The rules: find, knock, coax, fright, home; no page
├── words.js        # Everything the machine and the page say; no page
├── screen.js       # The picture on the glass
├── app.js          # Hands, words, clock, sound
├── test.js         # Rules without a page, then the page in headless Chrome
├── capture.js      # Comparisons, and a real evening by keyboard
└── compare/        # Frame and build, side by side
```

- **Places:** all measures are units of the straightened film still 03, 1200 × 900 between the corners of the green border. How they were taken: `compare/README.md`.
- **Glass:** every point goes through the curve of the tube. What stands still is painted once, with its red a little larger and its blue a little smaller. Bars, dots and pins are painted over it. A very small copy of the picture, laid over it, makes the glow.
- **Dots:** things and guests are shapes filled with cells of one size. The same cells are solid while the thing is searched, thin while somebody leaves it, and amber when it is empty.
- **Narrow screen:** the thing, the scale and the guest move together, without the labels at the sides and without the pins. The words, the key and the lever stand below.
- **Rest:** 25 seconds after the last touch, when nothing is under way, nothing is drawn. If a picture needs more than 400 ms, the next one has fewer points; quick pictures bring them back.
- **`prefers-reduced-motion`:** the dots stand still, the guest is there at once, and the bracket of the second guest moves in steps.

**Controls:**

| Action | Keyboard | Pointer |
|---|---|---|
| The next thing: switch on, knock, let go, go on | `Enter` or space | the large key |
| Move the white frame | arrow keys | press or drag on the thing |
| Knock | `Enter`, space or `K` | the large key, or the ball |
| Power | `↑` `↓` | the lever, or the green dot on the scale |
| Choose a home | `↑` `↓`, `Enter` | press it |
| Hint | `H` | Hint |

## How to test

```sh
node ghostbusters-frozen-empire/test.js            # rules, then the page; one browser
node ghostbusters-frozen-empire/test.js --rules    # only the rules
node ghostbusters-frozen-empire/capture.js <dir>   # states and pages
node ghostbusters-frozen-empire/capture.js --visit <dir>  # an evening in real time
```

## Sources

- Territory Studio, project page: <https://territorystudio.com/project/ghostbusters-frozen-empire/>. Its robots.txt was read first (2026-12-29) and allows it.
- Design frames, under `https://territorystudio.com/wp-content/uploads/2024/02/`: `0000_Ghostbusters-Frozen-Empire-Beauty-Frame.jpg`, `0002_Ghostbusters-Frozen-Empire-Beauty-Frame.jpg`.
- Film stills, in the same place: `Ghostbusters-Frozen-Empire-Final-Frame-` with `00`, `03`, `04`, `05`, `06`, `08`, `010`, `011`, `012` and `015`, `.jpg`.
- Not used: YouTube, the closed videos on the project page, and the closed picture sites.

## What still differs

- In the film both figures are people. Here the left one is a thing and the right one is a small guest with eyes.
- The two warnings are only in the design frames. No published still of the film shows them.
- No moving picture was available. All times and movements are the tribute's.
- The film stills are grey-green and out of focus. The tribute has the clear colours of the design frames, with the green light at the edges as in the film.
- The film shows the monitor from the side, with a brand plate. Here it is seen from the front, without a plate, and the dark frame around the glass is wider at the left.
- The letters are our own. They are near in size and weight, not in every shape.
- At 14 % the lower line of the film is more than half full. Here it follows the percentage.
- The film keeps a small unreadable text near the ball. Here the count of the knocks stands at the right, where film still 06 has two white lines.
