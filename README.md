# fiction-os

The repository is called `fake-os`; the site is fiction-os,
https://fiction-os.genar.me.

Web collection **client-side only** (Cloudflare Pages) of fictional
operating systems from movies. No backend, no build step:
static HTML/CSS/JS, served as-is.

## Collection

`systems.jsonl` holds the collection, one system per line. The home page,
the data sheets and the links from the catalog are rendered from it.

## Pages

The site is static. A script without dependencies renders the pages from
the data, and the result is committed, because the deploy has no build step:

```sh
node tools/build.mjs           # writes the pages
node tools/build.mjs --check   # fails if a committed page differs from the data
node tools/pages.test.mjs      # uses the pages in headless Chrome, 1440 and 360 px
node tools/bar.test.mjs        # uses the bar of every tribute, 1440 and 360 px
```

| Source | Page |
|---|---|
| `systems.jsonl` | `index.html` |
| `sheets/<sheet>.html` + the data line | `docs/<sheet>.html` |
| `catalog/entries/*.jsonl` + `catalog/verified.json` | `catalog/index.html`, `catalog/data.json` |

Never edit a generated page by hand. After a merge conflict in one of them,
resolve the sources and run the script again.

- `site/site.css` — the styles; `site/list.js` — search, facets, sort, grid
  and pages; `site/sheet.js` — the evidence filter. Without JavaScript the
  lists, the sheets and the links still work.
- `site/bar.css` — the bar at the top of every tribute; see "Adding a new
  system".
- `site/canvas-filter.js` — blur for `ctx.filter` in Safari, whose canvas has
  none. A tribute that sets `ctx.filter` loads it before its own scripts:
  `<script src="../site/canvas-filter.js"></script>`.
- `site/tokens.css` — an exact copy of `dist/tokens.css` of genar-brand.
  To update it, copy the file again. `site/tokens.local.css` has the two
  values that genar-brand does not have yet.
- `thumbs/` — captures of the tributes, never film frames.

## Reference catalog

`catalog/` is a verified catalog of references to computer systems in
fiction: one JSON object per line in `catalog/entries/*.jsonl` (name,
kind, work, franchise, year, medium, description, source, quote,
optional `year_source`). `catalog/verified.json` records the entries
whose quote and work title were confirmed against their source.

Only invented systems belong in the catalog: a real product or program shown in a work is no entry; an invented system on real hardware is.

The browsable page is `catalog/index.html` (published at `/catalog/`),
with every entry in the HTML. It is generated: never edit the page or
`catalog/data.json` by hand.

- `node catalog/verify.mjs` fetches each pending source and updates
  `verified.json`.
- `node catalog/check.mjs` prints the offline counts of valid, unique,
  verified entries (`METRIC references=…`).
- `node tools/build.mjs` renders the page, `catalog/data.json` and the count
  on the home page from the valid, unique, verified entries. It stops on an
  invalid entry.

The page builds its attribution from the source hosts present in the
entries. When a new wiki appears, read the licence on that wiki's own
copyright page and add it to `WIKIS` in `tools/catalog.mjs`; do not assume
the licence.

After adding or verifying entries, run `node tools/build.mjs` and commit the
generated files together with the entries.

## Structure

```
systems.jsonl   The collection, one system per line
sheets/         Source of each data sheet
tools/          Scripts: pages, captures and their checks (not deployed)
site/           Tokens, styles and scripts of the pages
thumbs/         Captures of the tributes, 480 and 1280 px wide
index.html      Generated: the collection
docs/           Generated sheets (<name>.html) and documentation posts
                (.md, English)
s2/
  index.html    4Dwm desktop (gray noise background, icons, gr_osview) + terminal
  style.css     Palette and typography in CSS variables (`:root`); blue
                terminal provisional (`--term-bg`), Courier by inference (I),
                green block cursor
  app.js        Prompt `>`, history, autocomplete (Tab), `access`,
                `status network`, `ping`
s1/
  index.html    Macintosh chassis: bars, location/keys/LEVEL strip, yellow
                band, tabs, keypad, GLITCHES lists, SYS ICONS; map traced
                over the perspective-corrected stills, up to eight gates
  style.css     Palette and typography in CSS variables (`:root`);
                provisional colors (4K/DVD edition not fixed); gate states
                in CSS
  app.js        Map states (unlocked/reboot/secured/system-secured/stopped),
                provisional demo, keyboard hooks; decorative controls
                without listeners
  test.js       DOM stub test (node s1/test.js)
wopr/
  index.html    Three separable views (S1 cyan, S2 green, S3 wall of screens)
  style.css     Palette and typography in CSS variables (`:root`);
                provisional colors and durations; horizontal sweep with
                CSS overlay
  app.js        Teletype engine, S1/S2 sequences, counters, ZERO→S3,
                maps/tic-tac-toe/strategies/final message of S3
  test.js       DOM stub test (node wopr/test.js)
alien/
  index.html    Four separable views (S1 Mother room, S2 boot, S3 bridge,
                S4 self-destruction)
  style.css     Palette and typography in CSS variables (`:root`); S1
                greens sampled (A-), rest provisional (I); «Eurostile
                Extended» is inference, web substitute Michroma
  app.js        S1 sequence (noise → matrix → sign → indicator → question
                → answer with light bar), keyboard only on S1, tribute-
                specific text; S2 panels, S3 vectors, S4 counter
  test.js       DOM stub test (node alien/test.js)
  capture.js    Deterministic captures with headless Chrome via CDP
  compare/      Captures and montages against the reference frames
tron/
  index.html    Four separable views (S1 boardroom wall, S2 light table +
                eshell, S3 tablet and phone, S4 hidden office)
  style.css     Palette and typography in CSS variables (`:root`); gray-
                blue lines and yellow accents (A-), rest provisional (I)
  app.js        mm:ss:cc countdown, spinning globe, eshell (S2) and Unix
                (S4) terminals with real commands, upload bar; keyboard
                only on terminals
  test.js       DOM stub test (node tron/test.js)
  capture.js    Deterministic captures with headless Chrome via CDP
  compare/      Captures and montages against the reference frames
blade-runner/
  index.html    Single scene: black box with tube monitor, video photo,
                blue reticle, white cross, ZM/NS/EW readings, concentric
                rectangles and instant photo
  style.css     Colors and typography in CSS variables (`:root`); all
                provisional (font Empty in the dossier; colors as
                approximations A-)
  app.js        Command engine (move/zoom/stop/back/print): cross,
                counters, frame jump, cyan in motion, provisional
                mechanical sound
  test.js       DOM stub test (node blade-runner/test.js)
  capture.js    Deterministic captures with headless Chrome via CDP
  compare/      Captures and montages against the reference frames
hackers/
  index.html    Three separable views (S1 text city, S2 data walls,
                S3 virus and attacks); F1-F3 tabs and attack button are
                chrome
  style.css     Palette in CSS variables (`:root`): blue with neons and
                lilac ground (A-), rest provisional (I); poster and
                monospace inferred (I)
  app.js        Cursorless camera flight, file navigation (△ opens
                second column, preview), blinking grid, 90s panel,
                attack and Da Vinci; tribute-specific texts
  test.js       DOM stub test (node hackers/test.js)
  capture.js    Deterministic captures with headless Chrome via CDP
  compare/      Captures and montages against the reference frames
matrix/
  index.html    Four separable views (S1 rain, S2 terminal, S3 ship,
                S4 nmap); F1-F4 tabs and «opening» button are chrome
  style.css     Palette in CSS variables (`:root`): rain and terminal
                greens (A-), bluish green of S4 (A-), rest provisional
                (I); terminal monospace inferred (I)
  app.js        Rain engine with hand-drawn glyphs (I), opening to the
                title, automatic typing, ship console and S4 shell
                (nmap/rootreset/ssh/nodectl); tribute-specific texts
  test.js       DOM stub test (node matrix/test.js)
  capture.js    Deterministic captures with headless Chrome via CDP
  compare/      Captures and montages against the reference frames
star-trek/
  index.html    Four separable views (V1 console, V2 data wall,
                V3 schematic, V4 table); F1-F4 tabs and the sound
                toggle are chrome
  style.css     Palette in CSS variables (`:root`): 5 working pastels of
                our own (I); the series' one is not copied (protected by
                CBS); Barlow Condensed provisional substitute (I)
  app.js        Deterministic panel construction (LCG), taps with
                beeps and state, tab navigation; tribute-specific texts
  test.js       DOM stub test (node star-trek/test.js)
  capture.js    Deterministic captures with headless Chrome via CDP
  compare/      Captures and montages against the reference frames
her/
  index.html    Three separable views (V1 installation, V2 rest,
                V3 voice); F1-F3 tabs, voice replay and sound toggle are
                chrome
  style.css     Own warm palette in CSS variables (`:root`); warm
                vignette; no text on the screen (A-)
  app.js        Redrawn wavy line that breathes and closes in a circle,
                outline icon scale, simulated voice sequence with
                cut-off responses; tribute-specific texts
  test.js       DOM stub test (node her/test.js)
  capture.js    Deterministic captures with headless Chrome via CDP
  compare/      Captures and montages against the reference frames
minority-report/
  index.html    Three separable views (V1 vision screen, V2 gestures,
                V3 data panel); F1-F3 tabs are chrome
  style.css     Palette in CSS variables (`:root`): cool gray and white
                on black with cyan accents (samples A-), rest
                provisional (I); narrow mono for an unknown typeface (I)
  app.js        Curved glass with perspective; fragments floating at
                different depths with blurred edges; strip of digits at
                the top edge; gestures: open hand stops, drag grabs,
                sweep pushes away, wheel/pinch zooms, wrist turn
                rotates; no cursor; data panel with cards, lists and
                plans; tribute-specific texts
  test.js       DOM stub test (node minority-report/test.js)
  capture.js    Deterministic captures with headless Chrome via CDP
  compare/      Captures and montages against the reference frames
severance-mdr/
  index.html    Monitor traced in SVG around one canvas; F1-F4 tabs and
                the buttons under the monitor are chrome
  style.css     Office and chrome; two OFL font subsets embedded, so the
                page makes no network requests
  app.js        Card index, digit sheet with lens and groups, five boxes,
                100% box and reward, drawn on a 1600x1240 plane measured
                on rectified frames (A-); time moves only through step()
  test.js       DOM stub test (node severance-mdr/test.js)
  capture.js    Deterministic captures with headless Chrome via CDP
eva-magi/
  index.html    Four separable views (S1 council, S2 self-check, S3 warning
                cards, S4 sync graph) and the console with the commands
  style.css     Sampled colors in CSS variables (`:root`); 360 px layout;
                no motion with prefers-reduced-motion
  shapes.js     Traced shapes: kanji outlines (Noto Serif JP, OFL),
                stages of the breach, circuit, color stripes
  app.js        Vote, breach block by block, counter-program, cameras with
                the perspective of the frames, cards, password, phase
  test.js       DOM stub test (node eva-magi/test.js)
  capture.js    Captures with headless Chrome via CDP; fails on console
                errors and on requests to other origins
  compare/      Montages against the reference frames
catalog/       Reference catalog: entries (*.jsonl), verification
                (verify.mjs, verified.json) and the generated page
                (index.html, data.json)
```

## Run locally

```sh
python3 -m http.server 8000
# http://localhost:8000/          the collection
# http://localhost:8000/<slug>/   one tribute
# http://localhost:8000/catalog/  reference catalog
```

## S2 terminal commands

Documented in the Researcher's dossier (A/A-/C/I labels):

- `access secu…` — command seen at 0:59:48 (A; the `00_59_48` capture
  catches it mid-typing, `acc`; `hwd_jpark13l.jpg` shows `access secu`).
  `PERMISSION DENIED` response and the «magic word» sequence:
  **source C (fan recreation), provisional**.
- `status network` — view at 0:40:49 (A): four pings to `192.117.*` and
  `Network Status Okay.` (digits A-/I, doubtful).
- `ping <host>` — one of the hosts above.

The «System Security Interface» header, the `access` command and the
magic word messages are **invention for the movie, not IRIX**. The
commands `help`, `clear`, `history`, `echo`, `exit` and `research` are
local conveniences of fake-os, not documented in the movie; the
jurassicsystems.com recreations (`help`, `ls`, `display`, `system`) have
not been copied as if they were documented. History ↑/↓, Tab,
`Ctrl+L`/`Ctrl+C`.

## S1 NEDRYLAND interface

Built with the Researcher's dossier (A/A-/C/I labels); the best
reference screenshots per screen are in `refs/s1/` and the comparisons in
`refs/s1/compare/`.

States of the main view (map with gates):

- `unlocked` — five UNLOCKED gates (red, open), vehicle module at 13 mph,
  gate list, green ▶ (`image02`, A-).
- `reboot` — eight UNLOCKED gates, `REBOOTING SYSTEM... / VOLUME —
  NEDRYLAND JP` and boot list (1:53:58).
- `secured` — the eight gates closed (green) and green ▶ button (1:54:04).
- `system-secured` — adds the SYSTEM SECURED frame: side bands over the
  strips, two boxes over the map (`0400`, A-).
- `stopped` — vehicle at 0 mph, no headlight beams (`image03`, A-); gates
  open in the graphic and red EXP tags are source C, provisional.

State changes only come from:

- a provisional automatic demo: at 12 s the gates close and 3 s
  later the frame appears. No duration is documented (dossier: time =
  provisional);
- keyboard hooks `1`–`5` and `r` (repeat the demo): **inspection hooks,
  not movie UI**.

The visible controls (tabs, HOLD/QUIT/NEW/NEXT and transport,
security/power/fence, menu bar, SYS ICONS) carry `data-decorative`
and **no listener**: the movie never shows them operating (dossier
«Gaps / Functionals»). Clicking them does nothing, by design.

Test: `node s1/test.js` (DOM stub: states, speed pill, hooks,
demo and decoratives).

Provisional in S1 (dossier «What remains provisional»):

- all colors (4K vs DVD edition not fixed): variables in
  `s1/style.css`, no definitive value;
- all typography: approximations (I) with the web substitutes that
  the dossier proposes;
- transition times: blink, order and duration;
- S5 (animated Nedry): not built — size, position, title and loop are
  Empty; left for a later phase;
- doubtful readings: two final codes of the left column (smudges),
  subtitle of the fences, a `Y` of vehicle and the plan number
  (`drawing number - 305pcoffintunaphooter`);
- map in the `stopped` state: no capture shows it, so it repeats the five
  gates of `unlocked`. The geometry itself is traced over the
  perspective-corrected captures (method and measured error in
  `refs/s1/compare/README.md`);
- not built: Tour Surveillance and Animal Paddocks views and the MPW
  code screen with `EXECUTE ?` (separate screens, out of this scope).

## WOPR interface (WarGames 1983)

Built with the Researcher's dossier `wargames-1983.md` (labels
A-/C/I) and the reference frames of `refs/wopr/` (downloaded
from the dossier clips with yt-dlp and extracted with ffmpeg); the
comparison captures are in `wopr/compare/`, side by side with the frame.

Three separable views by tabs (fake-os chrome) or `F1`/`F2`/`F3`:

- **S1, David's home terminal**: cyan text (`#4ff1fd`–`#67fafd`,
  samples from the clip, A-) on black; logon sequence («LOGON: 000001»,
  «INDENTIFICATION NOT RECOGNIZED BY SYSTEM» — the wrong spelling is
  from the movie and is copied as-is —, «--CONNECTION TERMINATED--»),
  `Help`, `Help Games`, `List Games`, conversation with Joshua, side
  choice with discontinuous vector outlines (the chosen line goes dark,
  A- SP 5:21), «AWAITING FIRST STRIKE COMMAND» with thick line and
  objectives. Computer in caps, user in lower/upper case;
  two spaces after each period; blank line between turns; the
  screen scrolls up when full.
- **S2, NORAD green terminal**: literal text from the dossier, kill
  ratio table and fixed bottom strip with «GAME TIME ELAPSED» and
  «ESTIMATED TIME REMAINING» counting (game values
  provisional). Typing `ZERO` cuts to S3.
- **S3, big screens**: wall with glowing white frame; vector
  maps (USA blue, USSR red, rest green); tic-tac-toe with
  thick grid and X/O; «FORCE LOSS PROJECTION -- PERSONNEL» table;
  «STRATEGY:»/«WINNER:» list all `NONE`; final message
  «A STRANGE GAME. THE ONLY WINNING MOVE IS NOT TO PLAY.» letter by
  letter; orange markers in segments.

Interaction: keyboard only, as in the movie. Inside the glass the mouse
does nothing (no listener); the navigation tabs and the `F1`–`F3` hooks
and `window.WOPR.*` are fake-os inspection chrome, not movie UI. The
undocumented entries (any text outside `help`/`help games`/`list games`/
`joshua`/`1`/`2`/`zero`) get no response: nothing is invented.

Test: `node wopr/test.js` (DOM stub: full S1 sequence, S2 counters,
`ZERO`→S3, S3 phases, navigation hooks and decoratives).

Provisional in WOPR:

- all colors except the S1 cyan (dossier samples): the S2/S3 green,
  the map blue/red/green, the marker orange and the S3 white-
  blue are working values (I) in `wopr/style.css`;
- typography: VT323 is the fan choice (C); the real font is not
  identified (dossier «Open points»); the sweep is a CSS overlay (I);
- teletype rhythm and S3 phases: no duration documented (Empty);
- kill ratio table: MILITARY SUBS/TACTICAL AIRCRAFT/GROUND
  FORCES rows and 12/39/58/69/22/45/70/89 percentages read by this
  worker from clip MC4 (0:30–0:34); 49/72 MILLION and headers from
  the dossier; the column layout is an approximation (I);
- INDIA PAKISTAN WAR, MEDITERRANEAN WAR, HONGKONG VARIANT,
  TURKISH HEAVY, NATO INCURSION, ICELAND ESCALATION and VIETNAMESE
  RETALIATION strategies read by this worker from clip MC11 (0:42–0:56);
- tic-tac-toe sequence and rhythm, trajectories and explosions:
  Empty in the dossier, provisional presets;
- «FINE.» (Empty in the dossier) is kept because the dossier keeps it;
- S4 (WOPR, LED launch code) and S5 (school terminal/Pan Am):
  out of this scope.

## MU/TH/UR 6000 «Mother» interface (Alien 1979)

Built with the Researcher's dossier `alien-1979.md` (labels
A-/B/C/I) and the reference frames of `refs/alien/` (downloaded
from the dossier clips with yt-dlp and extracted with ffmpeg); the
captures and comparisons are in `alien/compare/`. The movie's dialogues
are **not copied**: the tribute texts are original and only follow
their shape (requests for evaluation and options, «cannot compute»,
«insufficient data», references to special orders).

Four separable views by tabs (fake-os chrome) or `F1`-`F4`:

- **S1, Mother room**: documented sequence (A-) — boot
  noise → «OVERMONITORING ADDRESS MATRIX» table with a white
  line running through it → «INTERFACE 2037» sign → indicator
  «INTERFACE 2037 READY FOR INQUIRY» underlined → question letter by
  letter → light bar sweeping the line → answer of 1-5 lines in dim
  green. Phosphor green text with halo on pure black (dossier
  samples), near white-yellow block cursor, sent lines underlined and
  blank line between blocks. The keyboard writes queries; the screen
  clears and starts again from the indicator.
- **S2, ship boot**: panels lighting up on their own (A-) —
  outlined block sign (text unread), tilted green tables,
  blue columns, 0/1 matrix and helmets with red/blue
  reflection (decorative).
- **S3, bridge**: blue/cyan vectors (reticle, «ORBIT INSERTION» →
  «APPROACH PARK ORBIT» → «PARK ORBIT», red and blue
  wire planet, rotating squares), data columns with hh:mm:ss clock,
  orange relief with peaks and dot map with motion detector.
- **S4, self-destruction**: outlined octagon with X cross and
  5-digit counter; blue/cyan stopped, red/orange when counting.

Interaction: the keyboard only responds on S1 (the only screen with
typing in the movie); the rest is decorative and the mouse does nothing
inside any glass. The tabs, `F1`-`F4` and `window.MOTHER.*` are
fake-os inspection chrome.

Test: `node alien/test.js` (DOM stub: full S1 sequence, response
turns, dead keyboard outside S1, navigation, S2/S3/S4 contents).
Captures: `node alien/capture.js <out.png> <state>` (headless Chrome
via CDP; states `s1-boot`, `s1-answer`, `s2`, `s3`, `s4-stopped`,
`s4-counting`, `collection`).

Provisional in ALIEN:

- colors: S1 greens sampled from the dossier (A-); magenta, blue/cyan,
  orange, yellow-green and red of S4 are working values (I);
- typography: «Eurostile Extended» is an inference (dossier: no
  confirmed production font); Michroma + Share Tech Mono are the
  web substitute chosen (I);
- rhythms: noise, matrix scan, light bar, sign duration and counter
  rhythm are provisional (Empty); only the
  responses follow ~10-15 l/s (I, by eye);
- address table codes and half the names: working values
  (Empty in the dossier, which only reads «atmosphere, navigation,
  interface, deck…»);
- clock value (07:23:20) and S4 counter (10371): readings
  from a frame, provisional;
- not built: white room with 40 TVs and lights (set dressing), keyboard
  sound and hum, voice.

## ENCOM OS interface (Tron: Legacy 2010)

Built with the Researcher's dossier `tron-legacy-2010.md` (labels
A-/B/C/I) and the reference frames of `refs/tron/` (downloaded
from the dossier clip with yt-dlp and extracted with ffmpeg); the
captures and comparisons are in `tron/compare/`. The movie's texts are
**not copied**: the screen texts are original and only
their structure, reticle and rhythm are copied; the product names
«ENCOM OS» and «SolarOS 4.0.1» are the ones the brief authorizes
(system names invented in the movie).

Four separable views by tabs (fake-os chrome) or `F1`-`F4`:

- **S1, boardroom wall**: 3:1 projection with vertical list
  of indicators with yellow bars, globe of lines and dots that spins
  with the logo behind, video window (placeholder), blue
  stock chart with value in green, press panels and big
  mm:ss:cc countdown that counts down and stays at zero (A-).
- **S2, light table**: rounded-corner rectangle with
  thumbnail grid, text panels, QWERTY keyboard drawn
  with outlined keys, wave and small graphics, circular
  fingerprint reader and central terminal with emacs eshell session:
  device listing, prompt with user path and `#`, `ps -ef` filtered
  with `grep` and mode line in inverse video («*eshell*» and «(EShell)»).
  White text on black and monospace (A-).
- **S3, tablet and phone**: light tablet with blue and yellow blocks,
  «ENCOM OS» logo and big percentages; phone in black and yellow with
  progress bar and upload sign (A-).
- **S4, hidden office** (provisional, source C): Unix session with
  real commands (`whoami`, `uname -a`, `login`, `ps`, `kill`, `history`)
  on a dusty touchscreen; side top/iostat panels in monospace;
  proportional letter in the main window. The dossier has
  no frames: everything here is provisional.

Interaction: the keyboard responds on the S2 and S4 terminals (in the
movie the table is touched with fingers and the office is a touchscreen);
the rest of the glass and the mouse do nothing. The tabs, `F1`-`F4` and
`window.TRON.*` are fake-os inspection chrome.

Test: `node tron/test.js` (DOM stub: countdown, S2/S4 terminals,
navigation and dead keyboard outside the terminals).
Captures: `node tron/capture.js <out.png> <state>` (headless Chrome
via CDP; states `s1`, `s1-zero`, `s2`, `s2-hack`, `s3`, `s4`,
`s4-root`, `collection`).

Provisional in TRON:

- colors: the gray-blue line range #7090b0–#a0c0d0 and the
  yellow/green accents come from the dossier (A-); the exact values are
  working values (I);
- typography: (I) small geometric sans in caps for the panels
  and monospace for the terminals; Rajdhani/Michroma/Share Tech Mono
  are web substitutes (the dossier has no production font);
- initial countdown value (04:00:00), names and values of
  the indicators and S3 percentages: own/working (Empty);
- S4: no frames (dossier empty); the session structure and
  the top/iostat panels follow source C and the dusty background is a
  description (C);
- not built: the dog video from the movie (the video
  window is a placeholder), Grid holograms, sound.

## Publishing to Cloudflare Pages

```sh
# Option A: CLI (once: npx wrangler login)
npx wrangler pages deploy . --project-name fake-os

# Option B: Cloudflare Pages dashboard → Create → Pages → Upload assets,
# upload the repo root folder.
```

No build command, no special output directory (repo root).
Each new system is added as a static folder and Cloudflare Pages
publishes it automatically; no backend configuration.

## Adding a new system

A tribute adds these files and lines, and nothing else:

| File | What you do |
|---|---|
| `<slug>/` | the tribute: `index.html`, `style.css`, `app.js`, `test.js` |
| `sheets/<slug>.html` | write the data sheet |
| `docs/<slug>.md` | write the documentation post |
| `docs/README.md` | add its entry to the list of posts |
| `systems.jsonl` | add one line |
| `thumbs/<slug>.webp`, `thumbs/<slug>-full.webp` | made by `tools/thumbs.mjs` |
| `index.html`, `docs/*.html`, `catalog/index.html`, `catalog/data.json` | made by `tools/build.mjs`; never edit them |

Do not add a card to `index.html`, a page `docs/<slug>.html` or a row to this
README. `tributes/manifest.jsonl` gets its line only after the review.

Run every command from the root of the repo.

1. Build the tribute in `<slug>/` (lower case, digits and hyphens). Do not share
   code between systems until it repeats. Every page has the same bar at the top,
   from `site/bar.css`; do not write another one. The `<title>` ends with
   ` · fiction-os`; the build stops if it does not. Load the bar after the page's
   own styles:

   ```html
   <link rel="stylesheet" href="style.css">
   <link rel="stylesheet" href="../site/bar.css">
   ```

   and make it the first element of `<body>`:

   ```html
   <nav class="site-bar" aria-label="NAME screens">
     <a href="../">← collection</a>
     <strong>NAME</strong>
     <a href="../docs/<sheet>.html">sheet</a>
     <div class="site-bar-tools">
       <span role="tablist" aria-label="Screens">
         <button type="button" id="tab-one" role="tab" aria-selected="true">One <kbd>F1</kbd></button>
       </span>
       <button type="button" id="sound" aria-pressed="false">Sound</button>
     </div>
   </nav>
   ```

   - `site-bar-tools` holds the page's own controls (screens, sound). Leave it
     out if there are none. `bar.css` styles `button`, `kbd`, `b` (a badge) and
     `label` with a checkbox; the state comes from `aria-selected` or
     `aria-pressed`. The styles of the page do not reach the bar.
   - The bar is 45 px high in a wide window and has more lines in a narrow one.
     To fill the rest of the window, make `<body>` a flex column and give the
     stage `flex: 1; min-height: 0`.
   - A tribute that fills the window, such as `s1/`, uses the quiet version: a
     small button in the corner that opens the links over the page, without a
     script. Its controls stay in the page.

     ```html
     <nav class="site-bar quiet" aria-label="fiction-os">
       <button type="button" popovertarget="site-links" aria-label="Collection and sheet" title="Collection and sheet">≡</button>
       <div id="site-links" popover>
         <a href="../">← collection</a>
         <strong>NAME</strong>
         <a href="../docs/<sheet>.html">sheet</a>
       </div>
     </nav>
     ```

     A text field in such a page must let Shift+Tab go, so that the keyboard
     reaches the button.
   - If `test.js` looks for protected names in the page, leave the address of
     the sheet out of that text: it can hold the title of the work.
   - Check it with `node tools/bar.test.mjs <slug>` (needs Chrome).

   Safari differs from Chrome in four things that the tributes use:

   - The canvas has no `ctx.filter`: load `site/canvas-filter.js` before your
     scripts. It is slow for many shapes in every frame; blur them once and keep
     the picture.
   - `filter: drop-shadow()` and the other CSS filter functions do nothing on an
     element inside an `<svg>`. If the picture needs it, use an SVG `<filter>`.
   - A `<select>` on a dark page needs `color-scheme: dark`.
   - An `<svg>` with only a height in percent can come out too large: give it a
     width too.

2. Write the sheet. Start from a copy:
   `cp sheets/br2049-lapd.html sheets/<slug>.html`. The file has no `<html>`,
   `<head>`, navigation or footer; the script adds them. Keep these parts:

   - `<h1>NAME — tribute to …</h1>` and `<p class="subtitle">…</p>`;
   - one `<section>` each, with these exact `<h2>` titles: `Sheet`,
     `What it is and what it shows`, `Real vs invented`,
     `What is provisional and why`, `Sources and references`. Others, such as
     `What the reference frames show`, are optional.

   The script stops and names the part if one is missing. In `Real vs
   invented`, labels A, A- and B are shown as sourced, I as inferred, C as
   provisional, and — as not graded. Leave out what you do not know. Link the
   sources; never link or show a file from `refs/` or `compare/`. Paths are
   relative to `docs/`: `../<slug>/`, `<slug>.md`.
3. Add one line to `systems.jsonl`, anywhere in the file. In the file it is a
   single line; this is an example to copy:

   ```json
   {"slug":"my-system","system":"Name in the work","homage":"NAME","work":"Title","year":1995,"years":"1995","creator":"Director or studio","medium":"Film","kind":"Interface","status":"provisional","sheet":"my-system","thumbnail":{"alt":"What the capture shows, in one sentence."},"description":"What the visitor sees and does."}
   ```

   | Field | Value |
   |---|---|
   | `slug` | folder of the tribute |
   | `system` | name of the system in the work |
   | `homage` | name of the tribute |
   | `work`, `creator` | title and author of the work |
   | `year`, `years` | number to sort by, and the text to show |
   | `medium` | `Film`, `Series` or `Game` |
   | `kind` | `AI`, `Computer`, `Interface` or `OS` |
   | `status` | `verified` or `provisional` |
   | `sheet` | name of the file in `sheets/`, without `.html` |
   | `description` | text of the preview |
   | `thumbnail` | `alt`, and if needed `run`, `wait` and `crop` (next step) |
   | `catalog` | optional, `name\|work` of its entry in `catalog/entries/` |
   | `keywords` | optional, more words for the search |

4. Take the capture with `node tools/thumbs.mjs <slug>` (needs Chrome) and
   look at the two files in `thumbs/`. It must show the screen of the tribute,
   not an empty start or our buttons. If it does not, add to `thumbnail` and
   run the command again:

   - `run`: page script that brings the tribute to a good state, for example
     `"run":"SNOWDRIFT.open('room')"`;
   - `wait`: ms between that script and the capture, 2500 if not given;
   - `crop`: `[x, y, width]` in px of a page 1280 wide, measured below the
     top bar. The height is always 3/5 of the width.

   Then write `alt` from what the capture shows.
5. Render and check. All must pass:

   ```sh
   node tools/build.mjs
   node tools/build.mjs --check
   node tools/pages.test.mjs
   node <slug>/test.js
   ```

6. Commit the sources, the two captures and the generated pages together.

If a merge conflicts in a generated page, resolve `systems.jsonl` first (keep
the lines of both sides), take either side of the page, and run
`node tools/build.mjs` again.

A branch in the old format (a card in `index.html` and a full page in
`docs/<slug>.html`): move the contents of `<main>` to `sheets/<slug>.html`
without the navigation, the header links and the "Back to the archive" links,
turn `<footer class="ref-foot">` into a `<section>`, discard its changes to
`index.html` and to the tables of this README, and go on from step 3.

## Sources and provisional points

Base: Researcher's dossier `so-jurassic-park-1993.md`, §S2 (2026-12-22).
Real: IRIX, 4Dwm, gr_osview, hardware, probable pings. Invented for
the movie: header, `access`, magic word.

Stays provisional:

- Magic word sequence (source C, no front capture).
- Ping digits (A-/I, doubtful) and host names.
- Terminal blue: `#031640` (Sanglard) vs `#082a84` (DVD); there is no
  fixed edition and neither is definitive. All colors live in
  CSS variables (`s2/style.css`, `:root`); the working value of
  `--term-bg` is `#082a84`, only for visual proximity to the captures.
- Terminal typography: **Courier is an inference (I)**: the
  captures show a Courier-like monospace with serifs, the
  exact face cannot be confirmed. Stack: Courier New, Courier,
  Nimbus Mono PS, Liberation Mono, monospace.
- 4Dwm background: light gray with dotted pattern (A, wide shot); at
  0:59:48 it is seen as gray noise. The exact texture and tone are a
  CSS approximation (not sampled); «IRIX 4, pre-Indigo Magic» is
  inference (I).
- Unreadable words in the gr_osview legend (Real Memory, 2nd of
  SysAct, 2nd of Gfx): drawn as color smudges, not as text.
  Read text: `user/sys/intr/idle`, `io`, `syscall`, `intr … swapbuf`.
- gr_osview with 4 CPUs (the real Crimson had 1); simulated bars.

Blocked — **not implemented nor invented** (no confirmed source):

- magic word (the current sequence is source C, provisional, see above);
- order and duration of the *fences* and *doors*;
- `EXECUTE ?`;
- «system ready»;
- Nedry (S5).

The terminal's `research` command lists these points.

## ESPER interface (Blade Runner 1982)

Built with the Researcher's dossier `blade-runner-1982.md` (labels
A-/C/I) and the reference frames of `refs/blade-runner/`
(downloaded from the dossier clips with yt-dlp and extracted with
ffmpeg); the captures and comparisons are in `blade-runner/compare/`.
The movie's photo and dialogue are **not copied**: the photo is
generated for fake-os and the commands are specific to the tribute
(`MOVE`, `ZOOM`, `STOP`, `BACK`, `PRINT`).

A single scene (the dossier: Esper has no other use in the movie),
with buttons and keyboard (`M`/`Z`/`T`/`R`/`P`) simulating the voice:

- **Tube monitor**: small, rounded corners, embedded in a
  big black box full of details (screws, grilles, sign, lamps,
  slot) (A-).
- **Video photo**: grain and scan lines; warm browns and yellow in
  color, cyan monochrome in motion (A-; cyan seems to be the «in
  motion or processing» state (I)).
- **Reticle**: fine blue grid, squares of ~1/12 of the width (A-).
- **Cross**: horizontal and vertical white lines crossing the whole
  screen and moving according to the command (A-).
- **Readings**: three fields below (`ZM`, `NS`, `EW`), two letters,
  a space and four digits; thin, monospace and outlined letter (A-).
  Only the field that is touched counts fast up to the new value (A-).
- **Zoom**: two or three concentric white rectangles closing
  on the point (A-).
- **Copy**: at the end an instant photo on paper comes out with the
  enlarged face (A-).

No errors or written responses; «STOP» leaves the image where it
is. The mechanical sound (square wave beeps) is optional and
provisional (Empty in the dossier).

Test: `node blade-runner/test.js` (DOM stub: commands, cross,
counters, motion and rest states, rectangles, copy, keyboard and
buttons).
Captures: `node blade-runner/capture.js <out.png> <state>` (headless
Chrome via CDP; states `idle`, `moving`, `zoom`, `print`, `collection`).

Provisional in ESPER:

- all colors: the dossier only gives approximations (A-): warm
  `#b0b080`, cyan, reticle blue and readings `#a0a0a0`–`#a0b0c0`; the
  exact values are working values (I) in `blade-runner/style.css`;
- typography: the dossier is Empty about the readings font; «thin,
  monospace and outlined» is the frame description and the web
  substitute is chosen by (I);
- phase durations, counter rhythm, grain and scanning, and the sound:
  Empty in the dossier, provisional;
- route points and ZM/NS/EW values: specific to the tribute (Empty in
  the dossier);
- not built: the perspective turn inside the photo (behind it the
  pearl curtain) and the voice.

## GIBSON interface (Hackers 1995)

Built with the Researcher's dossier (`hackers-1995.md`, labels
A-/B/C/I) and 24 frames extracted from the clips it lists
(«Clips viewed» table): `Bmz67ErIRa4` (Movieclips, «Hack the Gibson»,
720p) and `hTekDcdtVcg` (Jeremy Hart, «Hackers Virus Scene»), downloaded
with yt-dlp; the frames live in `refs/hackers/`. Three views:

- **S1 Text city**: towers of translucent blue glass
  (#2040a0–#2040c0, pixel sample A-) with columns of white text and
  more towers behind forming a city; lilac and blue circuit-board
  ground with lit traces (A-); outlined neon file
  labels (cyan, magenta, yellow) with name and symbol, △ marks
  directory (A-/C). The camera flies between the towers, turns and
  approaches (A-): keyboard only, no cursor. File navigation:
  ↑↓ selects, Enter opens (△ opens second column) or previews
  (mathematical notation, C, provisional), Backspace goes back. During
  an attack the palette darkens, red towers mark the malicious code
  and cyan and lilac mark the selection (A-/C).
- **S2 Data walls**: small box with «system command
  shell» sign in the middle of a black screen (A-; the phrase is
  authorized by the dossier and the brief); 20x10 grid of blocks like
  building windows in green and yellow with some red, lighting up and
  going out (A-); during an attack, lilac and red (A-). The room with
  walls of screens and luminous floor is decorative (A-).
- **S3 Virus and attacks**: launch screen with colored drawings
  and «LAUNCHING» sign in bold poster letter (A-); panel of
  Mac/Windows-style 90s launch with tool box on
  the left, big icons (smiley face with patch, Pac-Man
  type) and text buttons on the right (A-); attack in progress:
  cartoon character running across the screen eating columns of
  numbers, big yellow text and round yellow icon (A-); Da Vinci
  physical threat: posterized face in red and blue (A-; (I) the
  face seems to be one of the characters, not Leonardo), red wire
  oil tanker on black that moves (A-) and mosaic of faces
  with red silhouettes and green readings (A-).

Keys: `F1`-`F3` tabs (chrome); on S1 it flies with `W/A/S/D/Q/E/Z/X`
and files with `↑/↓/Enter/Backspace`; on S3 panel `L/I/C`. The
«simulate attack» button is chrome. The mouse does not respond outside
the chrome: in the movie no cursor is seen (A-).

Test: `node hackers/test.js` (DOM stub: flight, navigation, preview,
attack, tabs and panel).
Captures: `node hackers/capture.js <out.png> <state>` (headless Chrome
via CDP; states `s1`, `s1-attack`, `s2`, `s2-attack`, `s3-launch`,
`s3-attack`, `s3-davinci`, `collection`).

Provisional in GIBSON:

- colors: outside the blue of the towers and the lilac of the ground,
  the exact values of the neons, greens and attacks are working values
  (I) in `hackers/style.css`;
- typography: the dossier is Empty; the bold poster of the signs and
  the small monospace of the labels are inference (I);
- rhythms: block blinking, character speed, preview iterations
  and tanker movement are provisional;
- names, icons and screen texts: specific to the tribute; «system
  command shell», «LAUNCHING» and «Da Vinci» are authorized by
  the dossier/brief;
- not built: the 3D fractal preview (only notation),
  the real ship interleaved with the wire one, the hack of the
  television and the laptops.

## MATRIX interface (The Matrix 1999 · Reloaded 2003)

Built with the Researcher's dossier (`matrix-1999.md`, labels A-/B/C/I)
and 14 frames extracted from the clips it lists («Clips viewed»
table): `YYNFwguI_OQ` (op, opening), `kdAMq5LdAvs` (kn, Neo's
computer), `MvEXkd3O2ow` (nb, ship cabin), `0PxTAn4g20U` (tr, nmap of
Reloaded) and `-Ddyt-eYofE` (sh, ship), downloaded with yt-dlp; the
frames live in `refs/matrix/`. Four views:

- **S1 Code rain**: vertical columns of equal size and separated (A-),
  hand-drawn glyphs (I) approximating katakana, some rotated like in a
  mirror, mixed with digits (A-); head almost white and light
  green (~#b0f0d0), tail fading to dark green (~#208040–#309050) on
  pure black background (A-); the columns fall at different speeds and
  the characters of a column change while falling (A-). Opening: the
  rain fades and leaves segments forming the title «MATRIX» (A- for
  the structure; (I) the drawn letter and the rhythm).
- **S2 Green terminal**: black screen, monospace green line at top
  left with date, time and call (~#60f090–#b0f0d0, A-) ending in
  a green block cursor (A-); messages that appear on their own, letter
  by letter, and the screen clears between one and the other (A-); the
  cut to big grainy close-up is (I). The machine is «possessed»: the
  text does not react to user keys (A-/I).
- **S3 Ship console**: dark cabin with fifteen tube monitors hung at
  different heights and a keyboard in the middle (A-: ~10–15; (I) the
  exact layout); most show green rain, some blue graphics, maps and
  magenta and cyan reticles (A-); glass with reflections (A-). The
  operator reads the rain: decorative, no translation on the screen
  (I).
- **S4 Trinity's nmap (Reloaded, 2003)** (provisional, A-/B): bluish
  green monospace text (~#40b0a0–#60d0c0) on black in a thin-framed
  window (A-); structure: nmap scan with the SSH port open, command
  that resets the root password, ssh as root with small password
  window, command to power off nodes with warning (y/n), «access
  granted» in big double-frame window, list of offline nodes and
  network schema (A-). Real unix commands (nmap 2.54BETA25, ssh — B)
  with tribute-specific names and parameters (I); popup windows with
  title bar and two little squares (A-).

Keys: `F1`-`F4` tabs (chrome); only S4 responds to the keyboard
(unix commands). The «opening» button is chrome. The mouse does not
respond outside the chrome: in the movie no cursor is seen (A-).

Test: `node matrix/test.js` (DOM stub: rain, opening, tabs,
automatic typing, ship and S4 commands).
Captures: `node matrix/capture.js <out.png> <state>` (headless Chrome
via CDP; states `s1`, `s1-title`, `s2`, `s3`, `s4-scan`, `s4-granted`,
`s4-schema`, `collection`).

Provisional in MATRIX:

- colors: the head and tail of the rain, the terminal green and the
  bluish green of S4 are from the dossier (A-); the exact values, the
  blue of the graphics and the magenta/cyan reticles are working
  values (I) in `matrix/style.css`;
- typography: the dossier is Empty; the terminal monospace and the
  hand-drawn glyphs are inference (I);
- rhythms: rain speed, character change, typing speed,
  the close-up cut and the window durations are provisional (I);
- names and screen texts: specific to the tribute; the known phrases
  of the movie are not copied; the nmap structure is described, not
  transcribed, from the dossier (A-/B);
- not built: the zoom inside a character of the opening (I, to check
  with the movie) and the sound.

## LYRA — Tribute to Star Trek TNG (1987–94)

Base: Researcher's dossier `star-trek-tng-lcars.md` (labels A-/B/C/I,
revised 2027-01-26). Dossier warning: the series' screen design is
actively protected by CBS, which is why the tribute carries **its own
name (LYRA), own palette, frame shapes redrawn from scratch and own
texts**: it does not use the protected name, the elbow silhouette of
the series nor the palette measured on the frames.

Four screen types as separable views (tabs `F1`-`F4` and
clicks are chrome):

- **V1 flat touch console**: inclined surface full of rounded
  rectangular buttons in the own palette, with groups separated by
  color bars; no physical key, touched with fingers or the
  mouse (A- 1:12–1:19, 3:29). Each tap emits a short beep (I),
  lights the block and writes the state («TOC: …»).
- **V2 wall data panel**: columns of rounded bars, rows
  of small digits in green or white (A- 2:31–2:55), small text
  windows in the corners and frame curves drawn from scratch (arcs of
  questó with round end and voids, not the elbows of the series).
- **V3 ship schematic**: very wide panel with a side section in
  light blue lines on black and small labels (A- 2:22–3:26); the
  trace is a ship drawn for the tribute (I), not the one of the
  series.
- **V4 situation table**: horizontal table with lit graphics
  (bars and arc, flat colors without shadows) and a small vertical
  terminal next to it (A- 1:49–1:58); touching a graphic advances the
  scan reading.

Keys: only `F1`-`F4` (chrome). The interface is touch: there are no
keyboard commands inside the views (A-: the actors touch and the
result is told by the dialogue or another shot).

Test: `node star-trek/test.js` (DOM stub: taps on the console and the
table, beeps with toggle, tabs, panel construction).
Captures: `node star-trek/capture.js <out.png> <state>` (headless
Chrome via CDP; states `v1`, `v1-touch`, `v2`, `v3`, `v4`,
`collection`).

Provisional in LYRA:

- palette: 5 warm and cool working pastels (`:root` in
  `star-trek/style.css`); the palette measured on the frames of
  the dossier belongs to the series and is not used;
- typography: the dossier is Empty (the font name is unknown);
  Barlow Condensed is the web substitute chosen here (I);
- sound: short square beeps (I, not analyzed in the dossier), with
  toggle in the chrome;
- layouts and densities: provisional (I); most panels
  are static by design (B: Okuda, nearly static panels);
- screen texts: specific to the tribute; no screen text of
  the series is transcribed.

## WAVE — Tribute to Her (2013)

Base: Researcher's dossier `her-2013.md` (labels A-/B/C/I,
revised 2027-01-26). The dossier's recommendation is a tribute with
**own name, logo and palette**: the wavy line and the «OS1» mark
are identifying elements of the movie, so the line is
redrawn (the checklist asks for own drawing, not the OS1
trace) and the mark is not used.

Three screen types as separable views (tabs `F1`-`F3`,
voice replay and sound toggle are chrome; the screen does not respond
to any input: the interaction is by voice, A-):

- **V1 installation screen**: flat red-orange rectangle
  centered on a wide cream margin, a single white wavy line that
  moves like a ribbon and breathes, small scale of outline icons
  in the bottom left corner (the first one, red; A-
  1:14–1:26) and no text on the screen (A- 0:04–1:10).
- **V2 rest screen**: warm nearly empty screen with a single
  element that breathes (the line at rest, slower and less wide);
  extrapolation of the tribute: the dossier is Empty for what is shown
  after the installation.
- **V3 voice installation (simulated)**: neutral voice asking three
  short personal questions (sociability, male or female voice,
  relationship with the mother: A- descriptions, not transcriptions),
  cuts the responses before they end and asks to wait; at the end the
  line closes in a circle, the icons rise one by one and the rectangle
  fades leaving the cream screen (A- 1:14–1:26). No face or
  avatar: the assistant is voice only (A-/C); the subtitles simulate
  the voice with text (I, provisional).

Test: `node her/test.js` (DOM stub: tab navigation, breath
of the line, icon scale, voice sequence with cuts, closing in
circle, fade of the rectangle and chime with toggle).
Captures: `node her/capture.js <out.png> <state>` (headless Chrome
via CDP; states `v1`, `v2`, `v3`, `v3-q`, `v3-cut`, `v3-circle`,
`v3-done`, `collection`).

Provisional in WAVE:

- palette: own warm family (`:root` in `her/style.css`); the values
  measured on the frames of the dossier are not copied (I);
- typography: the dossier is Empty (no documented font); Quicksand
  is the web substitute chosen here (I); the screen shows no text
  (A-);
- voice: simulated with text; subtitles and questions are own
  paraphrases (the movie's dialogue is not transcribed; I);
- sound: soft chimes at the end of the load (I, not analyzed), with
  toggle in the chrome;
- sequence rhythms and keyboard speed: provisional (I).

## PANE — Tribute to Minority Report (2002)

Base: Researcher's dossier `minority-report-2002.md` (labels
A/A-/B/C/I, revised 2027-01-26). The dossier's recommendation is a
homage with **own name, data and texts**: the useful pattern for a
web is the interaction one (frameless windows that can be dragged,
enlarged, rotated and pushed away with gestures on a dark
translucent surface with a data strip at the top), but the movie's
names and screen texts are not copied. The glass screen was added
in post-production (B, MIT News), which is why the look is
reconstructed from the clips, not measured.

Three screen types as separable views (tabs `F1`-`F3` and
clicks are chrome):

- **V1 vision screen**: big transparent curved glass like a
  wall (simulated with CSS perspective), gray and white vision
  fragments without frame and with blurred edges that float at
  different depths (parallax and blur by depth),
  thin strip of small digits at the top edge with clock;
  people cards, search lists and plans float as
  fragments (A-).
- **V2 gesture interaction** (simulated with mouse or touch): open
  hand (click) stops and resumes; drag grabs and moves; fast
  sweep pushes away (the fragment flies out); wheel or two-finger
  pinch zooms; two-finger wrist turn rotates. No cursor (A-):
  `cursor: none` on the glass.
- **V3 data panel**: search list by area, four people cards
  with redrawn photo, street plan with plot and house plan, and
  coordinate ruler below (A-; the data is specific to the tribute).

Interaction: only gestures inside the glass and chrome tabs; the
undocumented entries get no response. `window.PANE.*` are
fake-os inspection hooks.

Test: `node minority-report/test.js` (DOM stub: navigation, drift by
depths, open hand that stops, drag, sweep, wheel,
wrist turn and data panel).
Captures: `node minority-report/capture.js <out.png> <state>` (headless
Chrome via CDP; states `v1`, `v2`, `v2-drag`, `v3`, `collection`).

Provisional in PANE:

- palette: the background extremes (#000–#181818), images
  (#909090–#c0c0c0) and lights (#78a0c0–#d8f0f0) are samples from
  the dossier (A-); the exact values are working values (I) in
  `minority-report/style.css`;
- typography: the dossier is Empty; the narrow mono stack is the
  web substitute chosen here (I);
- curve: the screen was glass added in post-production (B); the
  CSS simulation (perspective and side darkness) is not measured (I);
- drift rhythm, fragment layouts and gesture
  thresholds (click < 400 ms, sweep > 0.0012 frac/ms): not
  documented, provisional (I);
- data and texts (names, addresses, digits, clock): specific to
  the tribute; no dialogue or screen text of the movie is
  transcribed;
- not built: the precogs in the pool, the wooden ball with the
  name, the sound; the cursor is not there by design (A-).

## TRIAD — Tribute to Neon Genesis Evangelion (1995)

Base: Researcher's dossier `evangelion-nerv-magi.md` (labels A/A-/B/C/I,
revised 2027-01-28). The dossier recommends a homage with **own name, logo
and texts**: the three sages, the kanji and the codes are the tribute's.
Layout, proportions and colors are measured on the frames after correcting
their perspective. Commands, measurements, what is provisional and what is
not built: [docs/eva-magi.md](docs/eva-magi.md).

Test: `node eva-magi/test.js`.
Captures: `node eva-magi/capture.js <out-dir>` (all states) or
`--probe 360 <out.png>` (narrow screen), with the repo served on port 8741.
