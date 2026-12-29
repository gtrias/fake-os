# CALITJA — comparisons against the reference frames

References: single frames, 1920x1080, in `../../refs/cyberpunk-braindance/`,
taken with `ffmpeg -ss <second>` and an agent name that says what it is, after
reading the robots.txt of archive.org. Author of both recordings: Xusder,
Internet Archive, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changes: scaled, and placed
next to the tribute. The `compare_*` pictures are under the same licence. They
are for review and are not shown on the site.

- `p4_28_26_white` — [Part 4 at 28:26](https://archive.org/details/2020-12-14-cyberpunk-2077-pc-time-to-braindance-part-4): the white screen on the way into the editor.
- `p4_29_04_play` — [Part 4 at 29:04](https://archive.org/details/2020-12-14-cyberpunk-2077-pc-time-to-braindance-part-4): playing at 1x, two seconds before the next one; two arrows over the playhead.
- `p4_29_06_play` — [Part 4 at 29:06](https://archive.org/details/2020-12-14-cyberpunk-2077-pc-time-to-braindance-part-4): visual layer, 00:07: two people as blocks of colour in front of a wall of vertical dots, with floating speech.
- `p4_29_36_pause` — [Part 4 at 29:36](https://archive.org/details/2020-12-14-cyberpunk-2077-pc-time-to-braindance-part-4): pause at 00:10: two bars over the playhead.
- `p4_30_30_visual` — [Part 4 at 30:30](https://archive.org/details/2020-12-14-cyberpunk-2077-pc-time-to-braindance-part-4): visual layer, 00:22, with the two panels of the tutorial and one hatched section.
- `p4_33_40_data` — [Part 4 at 33:40](https://archive.org/details/2020-12-14-cyberpunk-2077-pc-time-to-braindance-part-4): a scanned screen: lilac outline, camera window loading at 63 %, panel with the result.
- `p4_33_44_camera` — [Part 4 at 33:44](https://archive.org/details/2020-12-14-cyberpunk-2077-pc-time-to-braindance-part-4): the same camera window, loaded.
- `p4_37_40_audio` — [Part 4 at 37:40](https://archive.org/details/2020-12-14-cyberpunk-2077-pc-time-to-braindance-part-4): audio layer, 00:58: grey and white scene, green around the sound, an optional goal in red.
- `p4_39_05_playback` — [Part 4 at 39:05](https://archive.org/details/2020-12-14-cyberpunk-2077-pc-time-to-braindance-part-4): playback in first person: real colours, with the timeline still there.
- `p4_47_40_thermal` — [Part 4 at 47:40](https://archive.org/details/2020-12-14-cyberpunk-2077-pc-time-to-braindance-part-4): thermal layer, 00:27: blue room, yellow heat, all six keys.
- `p2_08_53_enter` — [Part 2 at 8:53](https://archive.org/details/2020-12-12-cyberpunk-2077-pc-the-rescue-part-2): the matrix arrives over a purple picture.
- `p2_08_54_hover` — [Part 2 at 8:54](https://archive.org/details/2020-12-12-cyberpunk-2077-pc-the-rescue-part-2): 5x5 matrix, 30.00, pointer on a code: its column is tinted and the buffer previews it.
- `p2_08_55_hover` — [Part 2 at 8:55](https://archive.org/details/2020-12-12-cyberpunk-2077-pc-the-rescue-part-2): pointer on the code the sequence asks for: it lights up there too.
- `p2_08_57_column` — [Part 2 at 8:57](https://archive.org/details/2020-12-12-cyberpunk-2077-pc-the-rescue-part-2): first code taken: the band is now a column and the clock runs, 28.62.
- `p2_08_58_column` — [Part 2 at 8:58](https://archive.org/details/2020-12-12-cyberpunk-2077-pc-the-rescue-part-2): 27.62, pointer on the second row of that column.
- `p2_08_59_open` — [Part 2 at 8:59](https://archive.org/details/2020-12-12-cyberpunk-2077-pc-the-rescue-part-2): sequence complete: its row turns mint green and the matrix fades.
- `p2_09_00_fill` — [Part 2 at 9:00](https://archive.org/details/2020-12-12-cyberpunk-2077-pc-the-rescue-part-2): a green panel where the matrix was.
- `p2_09_01_log` — [Part 2 at 9:01](https://archive.org/details/2020-12-12-cyberpunk-2077-pc-the-rescue-part-2): the log on the panel.
- `p2_09_02_done` — [Part 2 at 9:02](https://archive.org/details/2020-12-12-cyberpunk-2077-pc-the-rescue-part-2): the final message and the button to leave.
- `p2_09_03_leave` — [Part 2 at 9:03](https://archive.org/details/2020-12-12-cyberpunk-2077-pc-the-rescue-part-2): everything fades to purple.

Captures made with `node cyberpunk-braindance/capture.js <out-dir>`: headless
Chrome, 1920 px wide, so one pixel is one pixel of the frames. States set with
the `window.CALITJA.*` hooks (not game UI).

Each `compare_*.jpg`: frame on the left, build on the right, same scale. The
frames are direct screen recordings: no perspective to correct. The green FPS
counter belongs to the recording.

- `compare_1_visual-start` — `p4_29_06_play`
- `compare_2_visual-help` — `p4_30_30_visual`
- `compare_3_thermal` — `p4_47_40_thermal`
- `compare_4_audio` — `p4_37_40_audio`
- `compare_5_data` — `p4_33_40_data`
- `compare_6_camera` — `p4_33_44_camera`
- `compare_7_playback` — `p4_39_05_playback`
- `compare_8_lock-hover` — `p2_08_54_hover`, same table
- `compare_9_lock-column` — `p2_08_58_column`, same table
- `compare_10_lock-open` — `p2_09_02_done`
- `cap_*` — states with no frame here: the end of the memory, the list of
  clues, a lost lock, three sequences, and 360 px wide.
