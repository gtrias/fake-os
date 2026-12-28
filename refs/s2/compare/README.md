# S2 — before / after vs references

References (not linked from the web): `../00_59_48_gr_osview.webp`,
`../hwd_jpark13l.jpg`, `../00_40_49_ping.webp`,
`../00_43_24_Motorola_Envoy_2.webp`, `../Jurassic_Park_3D_browsing_0100.png`.

- `before_s2_1280x1024.png` — before: responsive, modern hint, empty bars,
  no 4Dwm titlebars, cursor far from the text, flat background.
- `after_s2_1280x1024.png` — after: fixed 1280×1024 (5:4) screen
  scaled, 4Dwm, gr_osview, blue terminal, block cursor adjacent.
- `after_s2_1600x900.png` — after in a modern window: the screen is
  centred with black bars, like a monitor.

## Fixed in this pass

- 1280×1024 screen scaled with JS; no modern UI outside the screen
  at `/s2/` (no topbar or hint).
- 4Dwm windows: 3D bevelled frame, menu button on the left, minimise/
  maximise on the right, italic serif title.
- Mottled grey-blue 4Dwm background (before: flat dots on light grey).
- Vertical gr_osview on the left: `user/sys/intr/idle` legend per row,
  CPU 0 mostly blue, CPU 1–3 green idle, CPU Wait empty.
- Blue terminal (`#082a84` as a working value, not definitive), Courier
  (inference I; see the fourth pass) 26px, green block cursor
  adjacent to the text (hidden input + rendered text), `>` prompt and
  `access secu` pre-filled as in the capture.
- Dark window at the bottom left, SGI icons at the top left.
- Subtle CRT: scanlines + vignette; red arrow pointer (A).

## Differences that remain (not invented)

- Exact glyphs and position of the 4Dwm titlebar buttons: approximated, not
  measured row by row.
- Row of bars below `Gfx` in gr_osview: cut off in the captures,
  not modelled.
- Dark window content: Gap in the dossier (illegible columns);
  kept illegible on purpose.
- Exact 4Dwm background texture: CSS approximation, not the original texture.
- Terminal blue: `#031640` (Sanglard) vs `#082a84` (DVD); the second
  was used. Edition not pinned.
- Magic word sequence: source C (fan recreation), provisional.
- Ping digits: readings A-/I, doubtful.


## Second pass (after comparing with 00_59_48)

Fixed: gr_osview header on a single line (label + colour legend), thick bars
at full width, values from the capture (CPU 0 dominant blue, CPU 1–3 green
idle, Real Memory cyan+blue+green, CPU Wait empty with legend `io swap pio`,
SysAct blue+cyan, Gfx short cyan with bar), tall window glued to the
terminal, terminal 21px Courier in light-grey bold with a visible green
block cursor at the initial state, SGI logo in SVG (cube of three
triangles), fine grey noise background like a TV without signal.

Provisional: Real Memory, SysAct and Gfx legend words (illegible in the
capture); magic word sequence (source C); ping digits (A-/I); blue
`#082a84` vs `#031640`.

## Third pass (after comparing with 00_59_48, 0100 and 00_43_24)

Fixed: compact gr_osview (height to content, rows together, no empty
band under the title bar); SGI logo in SVG with white triangles on the
side faces of the isometric cube (view at the top of 00_59_48); fine
dark/mid grey noise background generated with canvas (random, no visible
repetition).

Still provisional: Real Memory, SysAct and Gfx legend words; magic word
sequence (source C); ping digits (A-/I); blue `#082a84` vs `#031640`.

## Fourth pass (polish against README and dossier)

Fixed (presentation and documentation only):

- Palette and typography as CSS variables (`:root` of `s2/style.css`); no
  more fixed colours in rules, SVG or JS (the background noise reads
  `--noise-*`). `--term-bg` is a working value: neither `#031640` nor
  `#082a84` is definitive (edition not pinned).
- Courier is an **inference (I)**: the dossier says «fixed-pitch with slab
  serifs, Courier-like (I)». The font stack now ends in `monospace`
  (before `serif`, which fell back to a proportional).
- gr_osview legend: duplicated words removed (`SysAct …
  syscall syscall`, `Gfx … intr intr`); words illegible in the captures
  (Real Memory, 2nd of SysAct, 2nd of Gfx) are drawn as colour smudges
  instead of invented text; `pio` moves to cyan and `swapbuf` is
  kept (dossier).
- Scale: the stage is fixed and the screen is centred with
  `translate(-50%,-50%) scale()`; at 1600×900 the screen used to be
  cut off below. `after_*` captures regenerated (WebKit without any Courier
  type: the terminal shows a fallback monospace).
- The pre-loaded `access secu` command: `00_59_48` catches it mid-typing
  (`acc`); `hwd_jpark13l.jpg` shows `access secu`.
- Gaps blocked, not implemented nor invented: «magic word» sequence
  (source C only, provisional), order and duration of fences and doors,
  `EXECUTE ?`, «system ready», Nedry (S5).