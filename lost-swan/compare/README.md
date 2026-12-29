# VETLLA — comparisons against the reference frame

References in `../../refs/lost-swan/`, 400 px wide, not retouched. Source: Starring
the Computer, [“Apple II in Lost - Season 2 (2005)”](https://www.starringthecomputer.com/appearance.html?f=127&c=37).
The site has no robots.txt: that address returns its home page (2026-12-29).

- `stc_apple_ii_1.jpg` — the computer from the front. The only one that shows the screen.
- `stc_apple_ii_2.jpg` — the computer from its left side.
- `stc_apple_ii_3.jpg` — the repair. It helps to read the plate and the keys.

Captures made with `node lost-swan/capture.js <out-dir>`: headless Chrome, states
set with the `window.VETLLA.*` hooks (not terminal UI).

The frame is corrected with two homographies, one for each plane. Pixels of the
frame → units of the drawing:

- Monitor, dark recess: (95, 43.3) (297, 31.3) (305.8, 148.7) (99.2, 168.3) → 1000 x 600.
- Keyboard deck: (114, 212) (306, 188) (345, 243) (136, 266) → 1000 x 487.

Each `compare_*.jpg`: frame on the left, build on the right.

- `compare_1_monitor` — the monitor.
- `compare_2_prompt` — the prompt and the cursor. The frame has them seven pixels high.
- `compare_3_side_panel` — plate, lamp and compartments.
- `compare_4_keyboard` — the keyboard.
- `compare_5_in_the_frame` — the build in the perspective of the frame, laid over it and brought down to its sharpness.
- `cap_typed`, `cap_dark` — the build alone, with figures and at zero. No permitted frame shows these states.
- `cap_page_1280`, `cap_phone_360` — the page, wide and at 360 px.

## Differences that remain

By design (homage):

- The emblem, the texts of the plate and the keyboard, and the letters of the keys.
- The plate has a line of text between two lines. The frame has three lines.

Not matched:

- The build is seen from the front: no left side of the monitor, and the keyboard is not foreshortened.
- The keys are flatter. In the frame, each one shows its sides and a different glare.
- In the frame the cursor is pale with a saturated green edge on its right. In the build the green is even.
- The glass is clean. In the frame there is a faint reflection in the middle.
- The set stands alone: no desk, no room.
