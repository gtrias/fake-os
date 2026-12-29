# THRESHOLD — tribute to the link room and the operations table of Avatar (2009)

## Intent

THRESHOLD (the sill of a door, and the line to cross) rebuilds four screens of the human base of *Avatar*: the glass pane with the transparent head, the monitor of a pod, the holographic table and the layer of the video log. It is a homage: the layout, the proportions and the colours come from stills; the name, the people, the place, the head, the ground and the texts are its own.

## Goals

- The link room first: the pane and the pod monitor, measured on Hybride's own material.
- One errand from the start to the end: scan, five areas, two rhythms, a walk, a way back, a search and a kept entry.
- Two endings that lead on: a safe one, and a hard one if the link breaks while the other body is on its feet.

## Non-goals

- No names, logos, script, people or lines of the film.
- No display of the walking machine and no curved screen: there is no permitted still of them.
- No glass tablets: the making-of shows them (1:06–1:19), but small and dark.

## How it's built

| File | What it holds |
|---|---|
| `core.js` | the link and the search, without a page |
| `ground.js` | the isle: one height map, drawn as a cloud on the table and as a landscape through her eyes |
| `glass.js` | room, head, brain, threads, slices and the face |
| `pod.js` | the three windows of the monitor |
| `table.js` | room, flags, orbits and signs of the table |
| `app.js` | screens, guide, controls, sound |
| `fonts.css` | Barlow Semi Condensed, a subset, embedded |

- **Frames turned the right way round.** Most stills look at the glass or the table from behind. They were mirrored first, and positions were measured then. The strip over the head was corrected with four points.
- **One isle, two pictures.** What the other body sees is computed from the same heights as the table, so the marks she passes are the marks on the table.
- **Four crossings.** Each pass leaves two stripes. The false ones are chosen so that no other crossing is within 5 m of the height she remembers.
- **`prefers-reduced-motion`:** orbits, traces and sparks stay still, and the view through her eyes changes in steps.
- **Narrow screens:** the head fills the width and its lists go below, the windows of the pod stack, and the guide stays at the foot of the screen.

**Controls:**

| Action | Key | Pointer |
|---|---|---|
| Screens | `F1` … `F4` | the bar |
| Go on: lid, scan, table, flag, log | `Enter` | the green button |
| Open an area | `1` … `5` | the circle on the brain |
| Rate and lag | arrows on the sliders | the sliders, or a drag on the large window |
| Steady, lie down, break off | `S` `L` `B` | buttons |
| Enlarge what she sees | | the large window |
| Passes | `1` `2` | buttons |
| Move the flag | arrows, with `Shift` faster | a tap on the ground or on an echo |
| Turn the isle | `Q` `E` | a drag, or buttons |
| Layers and views of the glass | | the menu and the three small pictures |

```bash
node avatar-ops-holotable/test.js
node avatar-ops-holotable/capture.js <out-dir> [state ...]   # "play" does only the whole way
```

## Provisional

- All times and all movement. No permitted video shows these screens at work.
- The use of the tabs, the menu, the flags, the orbits and the wedge.
- The half of the table that a man covers in the only still.
- The rings of the scan: Hybride names them, but no still shows them on the head.
- The small signs of the pod monitor cannot be read: its picture is 480 px wide in the source.

## Visual references

- **Live view:** [fiction-os.genar.me/avatar-ops-holotable](https://fiction-os.genar.me/avatar-ops-holotable/)
- **Reference frames:** `refs/avatar-ops-holotable/`
- **Comparisons:** `avatar-ops-holotable/compare/`

## Sources

- Dossier: `memory/research/avatar-ops-holotable.md`
- Frames `fg_032` and `fg_034`: [Film Grab, Avatar](https://film-grab.com/2020/02/21/avatar/). Its robots.txt closes only `/wp-admin/`.
- Frames `hy_*`: [Hybride, Avatar](https://web.archive.org/web/20160213052426/http://hybride.com/en/portfolio/avatar), the 2016 copy of the studio's site. Frames `hy_mk_<second>` are from its [making-of](https://web.archive.org/web/20160506064351/http://hybride.com/assets/uploads/videos/0e1d7-av_montage_makingof_hd_edit_rfwm_on.mp4). The robots.txt of hybride.com allows ClaudeBot and anthropic-ai.
- On the operations centre: [CGW, 2009](https://www.cgw.com/Press-Center/Web-Exclusives/2009/Prime-Focus-Adds-Graphic-Dimension-to-Avatar.aspx)
- Labels: A- = seen in a frame without film time; B = production material; C = third parties; I = inference
