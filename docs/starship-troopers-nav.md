# RECKONING — tribute to the navigation screens of Starship Troopers (1997)

## Intent

RECKONING (after *dead reckoning*: finding your place from speed, time and heading) rebuilds the navigation screens of *Starship Troopers*: the plot of the planets, the course analysis, the drive, the collision alarm and the landing. It is a homage: the layout, the proportions, the colours and the times come from frames and from the studio's own films. The name, the boat, the ports, the lettering, the planet pictures and the texts are its own, and it carries post instead of soldiers.

## Goals

- The plot first, and best: the whole sequence of the studio's film, with a camera fitted frame by frame.
- Planets where they really are on any date from 1950 to 2049, and courses that could be flown.
- A voyage that can be finished on a first visit: choose a port, compare three courses, engage, turn once, land.
- A choice that asks for reading: the red label marks the best average, and the port may need something else.

## Non-goals

- No names, emblems, slogans, dialogue, people or music of the film, and nothing that praises its war.
- No screen without a usable frame: the start of the station, the dock, the gravity well, the captain's screen, the descent corridor and the menu bar of the newscast are left out.
- No physics of a real mission: courses lie on the plane of the ecliptic and only the Sun pulls.

## How it's built

| File | What it holds |
|---|---|
| `sky.js` | positions of the planets, Lambert's problem, free fall, the three courses; without a page |
| `voyage.js` | what each port asks, the rock, the ground, the end of the voyage; without a page |
| `paint.js` | everything on canvas: plot, stars, drive, scope, ground, parcels, chart, planet pictures |
| `app.js` | screens, controls, clock, sound |
| `fonts.py` | draws the lettering and writes `reckoning-*.woff`; needs fontTools, only to change the letters |

- **One unit.** `--u` is one pixel of the studio's 500 × 375 picture of a whole screen, so every place in `style.css` is a measured number.
- **The camera.** Each frame of the studio's film was fitted with eight ellipses that share one set of radii. Centre, scale, tilt and roll are the table `FILM` in `paint.js`. Any port ends where Jupiter ends in the film.
- **The sky.** The angles are true. The distances follow the radii of the film. The port and the planet of a stop are drawn where they will be when the boat meets them.
- **The courses.** The quickest that a tank allows, the cheapest, and the best way by another planet, where the tank is filled. A port's terms are set so that one of the three meets them.
- **The rock.** It leans to one side. The turn away from that side is shorter, and the same turn moves the boat less with every second.
- **Two looks.** "On the set" changes the palette to the monitor filmed on the set, with its glass and frame.
- **The visit is kept** only as the list of ports served, in `localStorage`.
- **`prefers-reduced-motion`:** no sweep, no blinking, no waves, no colours in the drive; the parcels are down at once.
- **Narrow screens:** the same parts, stacked, with keys at least 40 px high.

**Controls:**

| Action | Key | Pointer |
|---|---|---|
| Screens | `F1` … `F6` | the bar, or the tabs of the boat |
| The main thing | `Enter` | the lit key |
| Planet | `←` `→` or `1` … `7` | a planet on the plot, or the keys |
| Date | `↑` `↓` by months | the keys, by days or months |
| Another course | `↑` `↓` on the plot, `←` `→` or `A` `B` `C` on the scales | the keys below |
| Turn the boat | `←` `→` by 0.2°, `↑` `↓` by 1° | the keys, or drag on the scope |
| Stop the clock | `C` | STOP CLK |
| Move over the ground | arrows | the ground, or the keys |
| Pages of the school | `1` … `4` | the numbered keys; the pen draws on the page |

A fresh visit has the focus on PLOT, so the first `Enter` and the first `Tab` act inside the tribute. `Shift`+`Tab` leads to the bar.

```bash
node starship-troopers-nav/test.js            # needs Chrome for the second half
node starship-troopers-nav/capture.js <out-dir> [state ...]
```

## Provisional

- That the studio's films play at true speed.
- The data, the line of the course and the last sign of the plot: they are in the studio's version, and the stills of the film stop before them.
- What each key does, and how a course is corrected: no frame shows it.
- The lettering of the film: no source names it.
- All sounds: own synthesis. The audio of the film was not studied.

## Visual references

- **Live view:** [fiction-os.genar.me/starship-troopers-nav](https://fiction-os.genar.me/starship-troopers-nav/)
- **Reference frames:** `refs/starship-troopers-nav/`
- **Comparisons:** `starship-troopers-nav/compare/`

## Sources

- Dossier: `memory/research/starship-troopers-nav.md`
- Frames `jupiter_<second>`, `graphics_<second>` and `bftr_*`: Banned From the Ranch Entertainment, [page on Starship Troopers](http://vfxhq.com/bftr/projects/starship.html), the studio that made the screens
- Frames `sfi_*`: [Sci-fi interfaces](https://scifiinterfaces.com/category/starship-troopers-1997/?order=asc)
- Frames `fg_*`: [Film Grab](https://film-grab.com/2016/11/23/starship-troopers/)
- Positions: [JPL Solar System Dynamics](https://ssd.jpl.nasa.gov/planets/approx_pos.html)
- The robots.txt of these sites was read on 2026-12-29 before any frame: vfxhq.com has none, and the other two allowed these paths. Later that day Film Grab showed a bot check, and one request to Sci-fi interfaces got no answer in 300 seconds, so nothing more was asked of either. Nothing was downloaded from YouTube.
- Labels: A- = seen in a frame; B = material or words of the studio; C = third parties; I = inference
