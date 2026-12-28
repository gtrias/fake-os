# GREGAL — tribute to the helmet HUD and the workshop of Iron Man (2008)

## Intent

Reproduce the two helmet displays of Iron Man (2008) and the workshop computer: light table with hologram, glass keyboard and drawing board. The reference dossier is `memory/research/iron-man-2008-jarvis.md`. The reference frames are in `refs/iron-man-jarvis/`.

The dossier asks for a homage with its own name, logo and texts. Layout, proportions and colours are measured on the frames. The name (GREGAL, the north-east wind), the places, texts and objects are the tribute's.

## Goals / Non-goals / Anti-goals

**Goals:**
- Build the three screens of the dossier: S1 cyan visor (F1), S2 white visor (F2), S3 workshop (F3 and F4).
- Take every position, size and colour from a frame.
- Let the visitor do what the pilot does: lock, climb, mark, zoom, take apart, throw away, wear.

**Non-goals:**
- The displays of Iron Man 2 and The Avengers, made by other studios.
- Shots of the pilot's face with mirrored text, the calibration among the cars, the phone call, the colour screen and the hologram of the whole suit.
- Sound: a gap in the dossier.

**Anti-goals:**
- No name, logo, text, weapon, face or helmet of the film.
- No fast flicker: the ice warning pulses once a second.

## How it's built

```
iron-man-jarvis/
├── index.html      # One picture, tabs above, controls below
├── style.css       # Palette, lettering and the page around the picture
├── app.js          # The eight shots, drawn as one SVG of 1920 x 800
├── scenes.js       # Harbour lights, valley and room, traced as outlines
├── wide.woff2      # Michroma, cut to ASCII and narrowed to 77 %
├── wide-OFL.txt    # Its licence
├── test.js         # DOM stub tests
├── capture.js      # Captures with headless Chrome via CDP
└── compare/        # Frame and build side by side
```

- **Perspective:** the light table was rectified from its four corners. On that plane its rings are true circles; `onTable()` puts the plane back in the shot. The visors lie on the film plane, with a slight tilt that is kept.
- **Traces:** the lights are the bright spots of the frame. Valley and room are outlines by brightness and colour, with people, brands and the film's own graphics painted out first. Ridge and shore of the map follow the frame.
- **Replaced objects:** weather rockets for the missiles, plywood figures for the people, a wind-gauge arm for the armoured arm, a lift pod for the helmet.
- **Small screens:** the picture keeps a readable size and pans sideways.
- **`prefers-reduced-motion`:** nothing moves by itself and every action lands at once. `P` freezes the moving parts.

**Keys:**

| Screen | Keys | Pointer |
|---|---|---|
| All | `F1`–`F4` screen, `1`–`3` shot, `P` freezes, `Tab` reaches every control | tabs and buttons |
| F1 Harbour | `←` `→` next object, `Enter` sheet, `↑` `↓` climb or descend, `H` horizon | click an object, look at a gauge and press it |
| F1 Map | `←` `→` flight, `↑` `↓` turn the globe, `Enter` follow it out | click a flight |
| F1 Climb | `↑` `↓`, `B` wakes the visor | buttons |
| F2 Range | `←` `→` aim, `Enter` marks, `F` fires paint, `R` sets it again | the sight follows, click marks |
| F2 Valley | arrows move the lens, `+` `-` zoom, `Enter` lens, `I` sheet | the lens follows, wheel zooms |
| F3 Hologram | `←` `→` turn, `X` apart or joined, `Tab` and `Delete` throw a part, `H` wear it, `R` bring back | drag a part, throw it off the table, drag the space around to turn |
| F3 Glass keys | letters and digits light their key, `T` table | click a key; TURN, SPLIT, JOIN, THROW and RESET act on the hologram |
| F4 Board | `←` `→` point, `↑` `↓` fan, `O` opens the shell | click a point, drag the slider |

On the glass keys the digits belong to the keyboard, so `1` and `2` do not change shot there.

```bash
node iron-man-jarvis/test.js
node iron-man-jarvis/capture.js <out-dir> [state ...]
```

## What the frames add to the dossier

- The five gauges change order between shots: figure, power, horizon, radar, map in flight; horizon, power, radar, figure over the map.
- The red column counts in steps of 20 and its zero is green. It moves apart from the green one.
- The warning at FF 2:21 can be read: it is about ice. The dossier had it as an inference.
- The keyboard is a fan of rings and four curved rows. The first keys count with dots and bars; others carry circuit symbols.

## Provisional

- Lettering: the film's typeface is not identified.
- Rhythms: start-up, jump of the ring, wait before the ice.
- The complete blackout of the visor: a gap in the dossier.
- What the fan keys do: the film shows only their labels.
- Seconds are clip seconds, not film time.

## Visual references

- **Live view:** [fiction-os.genar.me/iron-man-jarvis](https://fiction-os.genar.me/iron-man-jarvis/)
- **Reference frames:** `refs/iron-man-jarvis/`
- **Comparisons:** `iron-man-jarvis/compare/`

## Sources

- Dossier: `memory/research/iron-man-2008-jarvis.md`
- Clips: [FF, first flight](https://www.youtube.com/watch?v=PvYhZT99g1s), [GF, Gulmira](https://www.youtube.com/watch?v=PjJofEuSA78), [HT, light table](https://www.youtube.com/watch?v=GRCRCzrcAdc), [BM, building the armour](https://www.youtube.com/watch?v=Fbn49boptJg), [F22, phone call](https://www.youtube.com/watch?v=_873UeiwnVA)
- Stills: [scifiinterfaces, first-person view](https://scifiinterfaces.com/2015/07/21/iron-man-hud-1-person-view/) and [second-person view](https://scifiinterfaces.com/2015/07/29/iron-man-hud-2-person-view/), [HUDS+GUIS](https://www.hudsandguis.com/2011/01/23/ironman-hud-part-1)
- Production: [Before & After, the oral history of the original HUD](https://beforesandafters.com/2019/03/18/heads-up-the-oral-history-of-iron-mans-original-hud)
- Font: [Michroma](https://github.com/googlefonts/Michroma-font), SIL Open Font License 1.1
- Labels: A- = seen in a frame without film time; B = production material; C = third parties; I = inference
