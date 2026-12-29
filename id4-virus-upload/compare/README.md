# MINVA — comparisons against the reference stills

References: published stills in `../../refs/id4-virus-upload/`, fetched with an
agent name that says what it is. starringthecomputer.com has no robots.txt (the
address returns its home page); scifiinterfaces.com only closes `/wp-admin/`.

Montages: squared still on the left, tribute on the right, both 800 x 600.

- `compare_1_laptop_screen` — `stc_powerbook_5300_1`, screen squared by its four
  corners to 1280 x 960. The tribute is posed at the same time and with the
  upper stripes upright (`MINVA.pose`).
- `compare_2_laptop_body` — the same still, not squared, with the whole lid.
- `compare_3_feed_table` — `stc_apple_macintosh_iix_2`, screen squared. The
  frame cuts off its top edge.
- `compare_4_eight_lines` — `stc_apple_macintosh_iivx_1`, screen squared.

`cap_*`: the tribute alone: first look, three marks, clock rolled up, zero, and
each screen at 360 px wide.

Made with `node id4-virus-upload/capture.js <out-dir>`, which also plays the
main interaction by keyboard and by pointer.

## Differences that remain

- The stills are 400 px wide and soft; the tribute is sharp. No small text can
  be read on them, so every word is the tribute's own.
- Laptop: the signal is another one, on purpose; its stripes are fewer and more
  even, and the lower half leans more. The still is overexposed and its blue
  uneven. The fingers over the picture and the maker's marks are not drawn, nor
  is the keyboard. The slider sits where the length says, not where it is on
  the still.
- Feed table: column edges are soft on the still; the row number, the cell
  frame and the hours are added.
- Eight lines: the dots are moved to a grid of 25 px (up to 12 px away from the
  still). The white spot and the pale streak are taken for reflections of the
  room and left out (I).
