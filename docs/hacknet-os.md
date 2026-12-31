# BURROW — homage to the hacker desktop of Hacknet (2015)

## Intent

Rebuild how the desktop of Hacknet works: four panels, programs that take room
in a column of memory, ports that turn from red to green, and a red clock. The
places, proportions, colours, memory and times are measured on frames. The
reference dossier is `memory/research/hacknet-os.md`. The frames are in
`refs/hacknet-os/`.

It is a homage, not a copy. The name, the machines, the people, the programs,
the theme names, every figure and all texts are the tribute's own. A burrow is a hole
that an animal digs: here, the attic from which you poke into other machines.

## Goals / Non-goals / Anti-goals

**Goals:** S1 to S7 of the dossier: desktop, ports, programs, trace, network, themes
and start. The visitor can play it from the first machine to the last.

**Non-goals (not built):**

- Message board, chat, web pages, clock, file decoding, and the program that stops the trace.
- The “Trap” button of the shells. The frames do not show what it does.
- Attacks on the visitor's own machine.

**Anti-goals:**

- No name, program, theme, character, server, phrase or sound of the game in the interface. `test.js` looks for them.
- No frame of the game on the site: only links to the sources.
- No real address. The machines use the ranges reserved for documentation (RFC 5737).

## How to use it

| Action | Type | Press |
|---|---|---|
| Reach a machine | `connect 192.0.2.7`, or its name | its dot in the network |
| See its ports | `probe` | Probe System |
| Open a port | `latchkey 22` | the red row of the port |
| Answer a firewall | `analyze`, `solve <answer>` | Analyze, the capital of each row, Answer |
| Flood a proxy | `shell` on each machine of yours, then `overload` | Leave a Shell, Overload |
| Get in | `skeleton`, or `login <user> <password>` | Get in, Login |
| Files and logs | `ls` `cd` `cat` `scp` `rm` | the rows, Copy, Delete |
| Free memory | `ps`, `kill <number>` | Close |
| Leave | `dc` | Disconnect |
| Themes | `theme moss` | the gear |
| Everything | `help` | the question mark |

`Tab` completes, `↑` and `↓` bring back lines, `Esc` returns to the terminal.
The disk at the top keeps the session in this browser, up to the last finished job.

## How it's built

```
hacknet-os/
├── index.html   the panels, the bar of the site, how it works
├── style.css    colours of each theme, places, 360 px, reduced motion
├── core.js      rules and little world: commands, memory, trace, jobs. No page
├── art.js       block letters, programs, network, backgrounds
├── app.js       draws what core.js says; every button runs a command
├── test.js      plays the four jobs, the emergency and both ends of it
├── capture.js   captures, and whole runs by keyboard and by pointer in Chrome
└── compare/     each frame next to the final version
```

Plain HTML, CSS and JS: no build step, dependencies or outside requests.

**Measuring.** The frames are direct captures, so there is no perspective to
correct. The stills are 1920 px wide and the desktop is laid out in those pixels.
The recording is 1280 × 720, with the game in 4:3 in the middle.

**One clock.** `core.js` moves only with `tick(seconds)`. The test plays an hour
in a moment, and the captures stop where they need.

```bash
node hacknet-os/test.js
node hacknet-os/capture.js <out-dir> [state ... | keyboard | pointer]
```

## Places, in px of `ss_182ebf`

| Part | x | y |
|---|---|---|
| Top bar | 0–1919 | 0–19 |
| Memory | 3–254 | 21–795 |
| Strip under it | 3–254 | 796–1078 |
| Display | 257–1177 | 21–866 |
| Network | 257–1177 | 871–1075 |
| Terminal | 1180–1917 | 21–1075 |
| Label of a panel | | 14 high |
| Buttons of a machine | 281–581 | from 239, 40 high, every 45 |
| Rows of ports (`ss_8f137b`) | 262–682 | from 275, 41 high, every 45 |
| Rows of files (`ss_f8e81a`) | 262–1157 | from 93, 20 high, every 24 |

The other places of the panels: `ss_7ce553` (display and network, terminal, memory),
`ss_2e1431` and `off7` (memory, terminal and network, display), `ss_d6f994`
(memory, display, terminal and network).

## What the frames add to the dossier

**The memory of each program can be read.** The dossier left it open. In the
1080-line stills, the height of a block in px is its memory in MB. The totals
written at the top confirm it:

| Frame | Total | Sum |
|---|---|---|
| `ss_182ebf` | 595 | notes 349 + last program 246 |
| `ss_f8e81a` | 746 | tutorial 500 + last program 246 |
| `ss_8f137b` | 288 | 2 shells × 40 + web 208 |
| `ss_2e1431` | 558 | database 350 + web 208 |
| `off7` | 712 | 3 shells × 40 + database 350 + remote shell 242 |
| `off1` | 596 | last program 246 + database 350 |
| Recording, 51 s | 510 | mission program 60 + web 208 + remote shell 242 |
| Recording, 64 s | 410 | 60 + database 350 |
| Recording, 74 s | 606 | 60 + port 21 (expansion) 190 + post 356 |
| Recording, 80 s | 416 | 60 + post 356 |
| Recording, 109 s | 706 | 60 + port 104 400 + last program 246 |

A block gives its memory back while it folds: 273 MB at 71 s, between 600 and 250.

**The firewall has one capital in each row.** In `ss_8f137b` all other letters are
lower case. The capitals of each pass, from top to bottom, are E K D F R N, and
that is the answer typed below. Each pass leaves more zeros.

**The proxy stops the port programs, the firewall does not.** The recording
refuses a program while the proxy stands (51 s). In `ss_8f137b` ports open while
the firewall is still being analysed; only the last program waits.

**The red has an edge that moves.** In the recording a white line goes down 4.15 px
a second, from y 88 at 41 s to y 370 at 109 s, and what is above it is red. It starts when
the red theme does, at about 20 s. `off1` has the same line. The tribute uses it as the time that is left (I).

**White is not the only sign of “yours”.** `ss_182ebf` has a white dot with grey arcs;
`ss_f8e81a` a white dot with red ones. The tribute uses the first.

## Times

| Program of the tribute | Port | Memory | Time | Read on |
|---|---|---|---|---|
| `latchkey` | 22 | 242 | 8 s | recording, 45–53 |
| `turnstile` | 21 | 190 | 6 s | recording, 69–75.5; program of the expansion |
| `pigeonhole` | 25 | 356 | 11 s | recording, 72.5–84 |
| `ripple` | 80 | 208 | 14 s | recording, 39–53 |
| `cellar` | 1433 | 350 | 11 s | recording, 57–68 |
| `sandglass` | 104 | 400 | 24 s | recording, 86.5–110.5 |
| `skeleton` | – | 246 | 6 s | recording, 108.5–114.5 |
| proxy | – | – | 30 s × factor, shared among the shells | official guide; the sharing is ours |

## Motion, sound and small screens

With `prefers-reduced-motion` the start is skipped, the rings of the network stand
still, the strip does not move, and the pictures of the programs only show
their progress. The trace still counts.

Sound is synthesised here and off by default. The dossier has no data on the
original sounds.

Under 900 px the panels go one below the other: display, terminal, memory,
network. The trace stays at the bottom of the window. “Large text” makes the
letters of the desktop bigger on any screen; at 1920 px they are as small as in the game.

## Provisional

- The pace of the trace, 120 and 140 seconds of it, and what starts it.
- The lettering. System monospace, set to the measured width and line height.
- The messages. No permitted image shows them.
- The time of a pass over the firewall, and the 100 seconds of the emergency.
- The real length of the start. The trailer is edited.
- That a machine with a clock closes its doors when you leave early. The official guide describes such keepers; which machines have one is ours.

## Visual references

- **Live view:** [fiction-os.genar.me/hacknet-os](https://fiction-os.genar.me/hacknet-os/)
- **Reference frames:** `refs/hacknet-os/`
- **Comparisons:** `hacknet-os/compare/`

## Sources

robots.txt read on 2026-12-29: store.steampowered.com, steamcommunity.com,
archive.org and hacknet-os.com allow these paths (the last one asks for 10 seconds
between requests, respected). The two hosts that serve the images and the trailer
of Steam have none (404). Nothing comes from YouTube.

| Files | Source |
|---|---|
| `ss_*` | Store page of [Hacknet](https://store.steampowered.com/app/365450/) on Steam: [182ebf](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/365450/ss_182ebf5aa570fc0ad0d1d974d43137e858ddeb54.1920x1080.jpg), [f8e81a](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/365450/ss_f8e81ad1a729fc61689fee1c3f12d69853fdd32c.1920x1080.jpg), [8f137b](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/365450/ss_8f137b6ced4ca2e770ceca1e018d1afae378debf.1920x1080.jpg), [2e1431](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/365450/ss_2e1431ffb153024cf3e0080e6c1ce7b856c76aa7.1920x1080.jpg), [cb37cc](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/365450/ss_cb37cc7d09a1b4439a7799cc9ceb407a99731069.1920x1080.jpg), [7ce553](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/365450/ss_7ce55309743e48c5468dbc8fe402bdec01a20589.1920x1080.jpg), [5f7d86](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/365450/ss_5f7d861ef3f817a9c91e2c9a4be10897eca2b4b4.1920x1080.jpg), [054738](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/365450/ss_05473845b95bb947a6c4d4acc7a3aa83b7046748.1920x1080.jpg), [d6f994](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/365450/ss_d6f994b6e8007c8c35586fc178f49b25087a6a95.1920x1080.jpg) |
| `off1`, `off6`, `off7` | [hacknet-os.com](https://hacknet-os.com/): [1](https://hacknet-os.com/Screenshots/1.jpg), [6](https://hacknet-os.com/Screenshots/6.jpg), [7](https://hacknet-os.com/Screenshots/7.jpg). Images 2 to 5 are the same as four of Steam and are not kept |
| `tr_*`; the number is the second | [Official trailer on Steam](https://video.akamai.steamstatic.com/store_trailers/365450/39496/9a0fbabffd419ca5983102eb6d2621a00af58396/1750516645/hls_264_master.m3u8) |
| `seq_*`; the number is the second | [hacknetsequencer](https://archive.org/details/hacknetsequencer), the player's own recording, archive.org, 2025 |

- Text only: [Hacknet Extensions Guide [Official]](https://steamcommunity.com/sharedfiles/filedetails/?id=914587661) (B), read by the dossier; [a thread of the Steam forum](https://steamcommunity.com/app/365450/discussions/0/530649887203170214) (C); [Wikipedia](https://en.wikipedia.org/wiki/Hacknet) (C).

Labels: A- = seen in a frame, with its source; B = production material; C = third parties; I = inference.
