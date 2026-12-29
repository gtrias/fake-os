# CARAPACE — comparisons against the reference frames

References in `../../refs/half-life-hev/`: store images (`steam-`) and frames of a
recording that its author uploaded to archive.org (`g-`, with the second).
Nothing comes from YouTube. Addresses and rules in
[docs/half-life-hev.md](../../docs/half-life-hev.md).

Captures made with `node half-life-hev/capture.js <out-dir>`: headless Chrome, the
clock stopped through `window.CARAPACE`, a stage of the size of each frame. Left: the
game. Right: the tribute. No frame is filmed at an angle, so none needed its
perspective corrected. The small crops are the same pixels on both sides.

| Picture | Frame | Shows |
|---|---|---|
| `compare_s1_display`, `_details` | `steam-70_00` | whole display; the two groups below, the lamp, the mark of a blow |
| `compare_s1_no_tool` | `steam-70_03` | no ammunition with a hand tool |
| `compare_s1_lamp_red` | `steam-70_06` | lamp with an empty battery |
| `compare_s1_empty` | `steam-70_10` | zero in the magazine and in the reserve; colours at rest |
| `compare_s2_menu` | `g-1751.25`, `g-1745.5`, `g-1617.75` | columns 3, 1 and 5 open; crops moved 3 px, as the recording is |
| `compare_s4_before`, `_suit_on` | `g-504.5`, `g-504.75` | nothing, and then everything |
| `compare_s4_lamp_on`, `_pickup` | `g-508.0`, `g-514.0` | lamp lit; a cell taken |
| `compare_s5_title`, `_place_typing`, `_place`, `_name` | `g-3.0`, `g-6.0`, `g-6.5`, `g-14.5` | texts of the ride |

## Differences that remain

- By design: cross, silhouette, lamp, tools, signs, texts, place and names are our own.
- Figures are drawn as lines, so they have no pixels and no halo of the picture format.
- In `steam-70_03` and `steam-70_06` the whole display is about 4 % smaller than ours: the store reduced those two images.
- Our column 3 has two tools, so its second one is chosen in the first menu; column 2 is empty.
- The letters of the texts are those of the system: a similar one, a little narrower.
- In `s5_place_typing` our second line is ahead by some letters: the exact start is only known to a quarter of a second.
- The tool in the hand is simpler and has no animation of the fingers.
