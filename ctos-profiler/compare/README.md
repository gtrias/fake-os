# LAMPLIGHTER — comparisons against the reference frames

References, in `../../refs/ctos-profiler/`, fetched one by one with an agent name that says what it is, after reading the robots.txt of each host:

- `iig_*`: Interface In Game, <https://interfaceingame.com/games/watch-dogs/>. Six stills, and frames of the clips `hack-people` and `access-camera` (the number is the frame, at 60 a second).
- `wl_*`: World of Longplays, <https://archive.org/details/PC_Longplay_529_Watch_Dogs>. Single frames (the number is the second of the part).

Captures made with `node ctos-profiler/capture.js <out-dir>`: headless Chrome, 1920 × 1080 below the bar.

Each `compare_*.jpg`: frame above, tribute below, both the whole screen. `compare_0_card_detail.jpg` has both cards at the scale of 1080 lines. The scenes are different on purpose: what is compared is the interface.

What differs is listed at the end of `docs/ctos-profiler.md`.
