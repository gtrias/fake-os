# NORTHSLOPE — comparisons against the reference frames

Each picture has the frame at the left, with its perspective corrected, and the tribute at the right, with the
same crop. `compare.py` has the points of each frame. Every measure of the tribute was read on these
corrected frames.

```bash
node space-1999-moonbase-alpha/capture.js <dir> frames
python3 space-1999-moonbase-alpha/compare/compare.py <dir>
```

| Picture | Frame | What to look at |
|---|---|---|
| `compare_s1_wall` | `spb3137` | letters, lines, squares, plates, dials. The words, the figure and the sectors are ours |
| `compare_s1_outside` | `spb2560` | the screen with a picture. The yard is ours |
| `compare_s2_keys` | `spmolad2439` | colours and places of the keys, metal edge |
| `compare_s2_slip` | `spmolad2439` | plates, slots, green marks, size of the paper |
| `compare_s2_printer` | `spbs1390` | the whole printer, lamps |
| `compare_s2_wall` | `spbs3035` | one bank of panels |
| `compare_s2_whole` | `spbs3035` | long shot, not corrected; the tribute draws all eight banks from the front |
| `compare_s3_hand` | `spb0648` | hood, screen, grille. Own face; no hand |
| `compare_s4_sign` | `spmolad0309` | left half of the monitors. Its large screen was fitted by symmetry |
| `compare_s4_clock` | `spvr1741` | right half, darker in the frame |
| `compare_s5_desk` | `spjtw1692` | the card desk. Own labels |
| `compare_s5_lamps` | `spjtw0216` | the black panels, dark in the frame. Own labels |

`cap_*` are captures of the final version: the slip and the card in the hand, and the page at 360 px.
