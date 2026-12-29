# NIGHTJAR — comparisons against the reference frames

References, in `../../refs/watchmen-owlship/`, all from Territory Studio, <https://territorystudio.com/project/watchmen/>, fetched one by one after reading the robots.txt of the site. They are designs, seen from the front, so there is no perspective to correct. The two stills of the series show no screen of the wheel.

- `compare_s1_*`: the screen of the wheel. `Owl_SW_Flight_…gif` picture 0; `Owl_SW_Attack_…gif` pictures 0 and 6.
- `compare_s2_*`: the lines on the window while they build themselves. `Owl_HUD_Attack_…gif` pictures 12, 16, 20 and 30.
- `compare_s3_*`: heat glass (screen C), chart (G), dials (H), fans (E), tools (I), picture 0 of each.

Frame at the left, tribute at the right, same scale. In `overlay_*` the frame is red and the tribute blue green; where both agree, the line is white.

Made with `node watchmen-owlship/capture.js <dir>` and `python3 watchmen-owlship/compare/compare.py <dir>`. Words, codes, numbers, map, tools and engine are different on purpose. What else differs is listed at the end of `docs/watchmen-owlship.md`.
