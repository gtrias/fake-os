# FLATTERY — homage to the rating app of Black Mirror: Nosedive (2016)

## Intent

Rebuild the screens with which everybody rates everybody in "Nosedive", and let the visitor find out what a star costs, and what happens when one stops giving them. The dossier is `memory/research/nosedive-rating.md`; the frames are in `refs/nosedive-rating/`.

The dossier asks for a homage. Places, proportions and colours are measured. The name, the street, its people, portraits, pictures, texts and rules are the tribute's. *Flattery* is praise that wants something back.

## Goals / Non-goals / Anti-goals

**Goals**
- S1 first: the phone, as in the still, and usable.
- S3, the profile on glass, and S4, the wall of the office, both with something to do.
- A day with an end that a first visit can reach, by keyboard, mouse or touch.

**Non-goals**
- S2, the name and the number seen through the eyes. No permitted frame shows it, only a thumbnail on YouTube.
- Hands, faces of actors, the office itself.

**Anti-goals**
- No name, person, sentence or logo of the episode or its concepts in the interface. `test.js` looks for them.
- Nothing about the real visitor is read, stored or sent.
- Nobody under 18 has a number. `test.js` checks the ages.

## The day

Ten steps, from 7:15 to 19:00. Supper on the roof is for 4.4 and over; the visitor starts at 4.218.

| Rule | |
|---|---|
| The average of the Row never moves | The number of whoever is rated changes, and a neighbour pays for it or gains by it |
| What you give is what you get | The same stars come back. The lowest neighbour pays for your gain, the highest gains from your loss |
| Five for everybody opens the door | And the courier falls under 3.150, and loses the van |
| The office | The adviser offers to cut the lines to the three lowest: .015 each, paid by them |
| Phone down | No number moves. People say what they did not post |
| Seven o'clock | Phone up: the roof, or a shut door. Phone down: the table in the street |
| Empty chairs | Whoever got one or two stars, or was cut, stays away until you knock |

The table in the street can be reached from every ending, so no day is lost.

## Controls

| Action | Key | Pointer |
|---|---|---|
| Write, post | letters, `Enter` | letters on the screen, POST |
| Choose stars | `1`–`5`, `←` `→` | click, or slide along them |
| Give them | `Enter` or `↑` | slide the phone up, or the button |
| Put the phone down | `D` | button |
| Phone, profile, wall | `F1`, `F2`, `F3`; `Esc` goes back | buttons in the bar |
| Tabs, people on the wall, chairs | arrows, `Enter` | click |

## How it's built

```
nosedive-rating/
├── index.html    # The phone, the profile, the wall, seven o'clock
├── style.css     # Places read from the frames, 360 px
├── story.js      # People, texts, steps and rules; no DOM
├── wall.js       # 415 circles and 42 lines, traced over the frame with a script
├── art.js        # People, pictures and places, drawn in 2D from numbers
├── app.js        # State to page, the clock, gestures, keys, sound
├── roman.woff, italic.woff, OFL.txt   # Roboto, a subset with its weights
├── test.js       # The rules, then whole days in headless Chrome
├── capture.js    # States in headless Chrome, and a day played by keys alone
└── compare/      # Frames beside captures
```

- **Straightened first.** The still shows the phone at an angle. The projection of its photograph gives the angle and the true proportions (1.26 to 1 by calculation; 1.235 makes the portrait an exact circle, and is used). Every place in `style.css` is then a hundredth of the width of the screen.
- **The same angle again.** At the start the phone lies on the table with the four corners of the still, and then turns to the visitor. Throwing stars and putting the phone down use the same projection.
- **The wall.** A script looks for dark discs in the frame, and keeps a line only when the pixels along its whole length are darker than their surroundings. The faint net that the small still does not resolve joins the points where lines meet, and is marked as inference.
- **Focus.** Each place is drawn twice: sharp with the true face, and small and soft with the smile. Putting the phone down fades from one to the other.
- **No loop.** The page draws when something changes. Between two actions it does nothing.

Colours and labels: see the [sheet](nosedive-rating.html).

## Test

`node nosedive-rating/test.js` (needs Chrome; `--rules` for the part without it). It checks the rules above, the ages, the protected names, that the page asks for nothing outside, that the first `Tab` and `Enter` of a fresh visit act on the phone, the measured places, both keyboards, the order of a rating, the slide, a day by keys with the focus never lost, and a day by pointer at 360 px with reduced motion. About 7 s of CPU.

Captures: `node nosedive-rating/capture.js <out-dir> [state …]`. With `--play` it plays one day from a fresh visit with real keys, without the hooks.

## What still differs from the film

- Photographs are drawings here, and there are no hands. The cup has another pattern, and a peach lies where the biscuit was.
- The page is brighter than the stills, and small letters on the profile are darker than there, so that they can be read.
- The screen of the phone lets less through than the real prop: colour gradients stand for the finger and the table behind it.
- The wall has the strong lines of the frame, but only a part of the faint ones.
- The profile has two comments beside each post, and no line with the names of those who rated.
- The curve of the day has one step for each rating; the one in the still rises over many.
- The screen while rating has no frame behind it: its look is the tribute's.
