# FILAT — comparisons

Left, the frame (`refs/fifth-element-screens/`); right, the tribute in headless Chrome. Work material: the site does not show it.
Frames filmed at an angle are corrected with a plane fitted to their straight lines; black areas on the left are outside the frame.

| File | Frame | State of `capture.js` |
|---|---|---|
| `compare_s1_camera.jpg` | `sfi_122` | `scan-camera` |
| `compare_s1_pick.jpg` | `fg_24_search` | `scan-pick` |
| `compare_s1_net.jpg` | `sfi_126` | `scan-net` |
| `compare_s1_boxes.jpg` | `sfi_127` | `scan-boxes` |
| `compare_s1_noname.jpg` | `sfi_128` | `scan-noname` |
| `compare_s2_street.jpg` | `sfi_attack_006`, turned back from its mirror image | `taxi-street` |
| `compare_s2_tunnel.jpg` | `sfi_attack_004`, not corrected | `taxi-tunnel` |
| `compare_s2_warning.jpg` | `sfi_attack_008` | `taxi-sign` |
| `compare_s3_growth.jpg` | `sfi_lab_0151`, right half | `lab-0-grow` |
| `compare_s4_three.jpg` | `sfi_ship_032` | `ship-3` |
| `compare_s4_nine.jpg` | `sfi_ship_036`, same scale at the white ring | `ship-9` |
| `cap_page_1440.jpg`, `cap_phone_360.jpg` | — | `page-camera`, `phone-fit` |

```bash
node fifth-element-screens/capture.js <out-dir>         # the states and the real runs
node fifth-element-screens/capture.js <out-dir> real    # only the real runs, by keyboard and pointer
```

## What still differs

- The faces are drawn, with flat light and simple hair; the film has a photograph.
- The net has even triangles. The film's is denser around the eyes and the nose, and wider at the top.
- The camera shows three people at a door, not one on a ledge.
- The street is cleaner: fewer lines, no blur, and its green path reaches the viewer. The tunnel is seen from its middle.
- The letters of the warning are Michroma, wider and lighter than the film's.
- The helix is a rope of balls in three colours; the film's is a closed surface with four.
- The bones are of a pike, a heron and a newt, not of a person.
- The tube has a dark blue ground in one still and black in the other. The tribute keeps the blue.
- Signs, names and texts are different on purpose.
