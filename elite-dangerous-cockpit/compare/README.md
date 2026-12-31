# WHEELHOUSE — comparisons against the reference frames

References in `../../refs/elite-dangerous-cockpit/`: official stills of the Steam page
(`steam`), stills of interfaceingame.com (`iig`) and frames of its clips (`clip`, with the
second). Nothing comes from YouTube. Addresses and rules in
[docs/elite-dangerous-cockpit.md](../../docs/elite-dangerous-cockpit.md).

Made with `node elite-dangerous-cockpit/capture.js --compare`: headless Chrome, the window
at 1920 × 1080. Left: the game. Right: the tribute.

| Montage | Frame | Note |
|---|---|---|
| `1_dashboard` | steam_ss7 | every position comes from here |
| `2_charging` | iig cockpit-before-jump | |
| `3_berth` | clip landing-hud 3.0 | |
| `4_mosaic` | clip navigation-menu 0.8 | .2 s after the triangles start |
| `5_left_panel` | iig communications-and-navigation | |
| `6_right_panel` | iig ship-screen-status | |
| `7_ground` | iig landed-on-planet | |
| `8_lift_off` | clip lift-off 5.3 | |
| `9_tunnel`, `10_burst` | clip hyperdrive-jump 3.0, 5.6 | |
| `11_arrival` | clip arriving-near-sun 3.0 | |
| `12_chart` | iig galaxy-map | |
| `13_berth_menu` | iig hangar | |

## Differences that remain

- By design: every name, text, icon, ship, port and letter is our own, and there are four
  columns of energy with other names instead of three with a reset.
- The interfaceingame stills are from another ship and a later version: there the
  dashboard stands a little lower and wider, on red pads, under a curved frame. The
  tribute keeps the places of steam_ss7 in every screen.
- What is outside the window is drawn with flat faces. The game has materials, shadows,
  reflections and far more stars.
- The cockpit is plain: no cable, no dials, no worn metal, no pipe under the side panels.
- The holograms have fewer lines, because the models have fewer faces.
- On the scanner there are seven things at most; the still has about ten.
- Beside the panels there is no artificial horizon and no speed scale in the window.
- The sign of the arrival has bars, not the triangle of the game.
- The chart has twelve named suns, and no coloured lines of trade between them.
- The menu of the berth has the next step lit; in the frame the first icon is lit.
