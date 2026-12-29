# RECKONING: comparisons against the reference frames

References are in `../../refs/starship-troopers-nav/`. They were fetched with an agent name that says what it is, one by one, after reading the robots.txt of each host.

- `jupiter_<second>`, `graphics_<second>`: frames of two small films, 160 × 120, on the [studio's page](http://vfxhq.com/bftr/projects/starship.html) (Banned From the Ranch Entertainment; no robots.txt): [Jupiter Plot](http://vfxhq.com/bftr/movies/starship.jupiter.mov), [montage of graphics](http://vfxhq.com/bftr/movies/starship.graphics.mov)
- `bftr_*`: flat pictures of the same page (500 × 375, and 213 × 176 for `bftr_deploy`)
- `sfi_*`: stills and frames of a clip, 853 × 480 and 545 × 354, from Sci-fi interfaces: [STARNAV](https://scifiinterfaces.com/2014/06/02/starnav/), [Plotting course](https://scifiinterfaces.com/2014/06/12/plotting-course/), [Course optimal](https://scifiinterfaces.com/2014/06/24/course-optimal/)
- `fg_*`: stills of [Film Grab](https://film-grab.com/2016/11/23/starship-troopers/). Only read: `fg_007` for the lettering, `fg_028` for the bridge.

Captures: `node starship-troopers-nav/capture.js <out-dir>`, headless Chrome, the screen alone. States are set with the `window.RECKONING` hooks, which are not film UI. Date of all captures: 29 December 2026.

Each `compare_*.jpg`: frame on the left, build on the right, both on the same grid of 500 × 375. Frames filmed on the set have their perspective corrected. Black areas on the left are outside the frame.

- `01_plot_start`: `jupiter_01.13`, the first frame of the plot
- `02_plot_uranus`: `jupiter_03.40`
- `03_set_neptune`, `04_set_jupiter`: `sfi_starnav03`, `sfi_starnav07`, on the set
- `05_ring`: `jupiter_04.97`; `06_set_ring`: `sfi_starnav08`, the last state seen in the stills of the film
- `07_line`: `jupiter_06.27`; `08_drawn`: `jupiter_07.13`. Studio version only
- `09_finding_ring`: `graphics_03.97`; `10_finding`: `sfi_plottingcourse02`
- `11_bars`: `graphics_08.40`; `12_best`: `sfi_course-optimal_50`
- `13_drive`, `14_drive_colours`, `15_drive_white`: `graphics_41.53`, `_42.53`, `_43.53`
- `16_rock`: `bftr_collision`; `17_set_rock`: `graphics_35.80`
- `18_ground`: `graphics_39.97`
- `19_parcels`: `bftr_deploy`
- `20_news`: `bftr_starchart`; `21_school`: `bftr_class`
- `cap_page_1440`, `cap_page_set_1440`, `cap_phone_360_*`: the page, wide and at 360 px

## Differences that remain

By design (homage):

- Names, signs, stamps, keys, lettering, planet pictures, boat, notices and birds are own.
- The planets are where they are on the chosen date, so their places on the orbits differ. The course is a real arc, so its shape differs too.
- The picked port has a yellow ring while the plot waits, and the Earth has its violet one. In the film the violet ring comes with the yellow one.
- The scope shows a rock, its path and the room around the boat. The film shows an empty cone.
- The chart of the news is the dust around the Sun, not a galaxy.
- The drive changes colour every 0.5 s instead of 0.13 s, and signs blink slower, for safety.

Not matched:

- The plot opens a little larger than in the studio's film, and the small dots of the outer planets are not all of the same size.
- The pictures of the planets are drawn dot by dot. The film uses photographs.
- The monitor of the set glows and blurs. "On the set" has its colours, its frame and one reflection, without the blur.
- The lettering of the keys is narrower than the film's, and the long sign of the plot a little wider.
- `11_bars` was filmed close and cut at the left, so the first units of that screen are supposed.
- `18_ground` is small, blurred and at an angle. Only the division of the screen and the colours can be trusted.
- The large ring of 09 is taken a moment later, so it is smaller.
