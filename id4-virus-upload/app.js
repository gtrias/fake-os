"use strict";
/* MINVA — homage to the laptop countdown of Independence Day (1996).
   Coordinates are pixels of the squared stills, 1280 x 960 (A-). The film does
   not explain its tools: what each one does here is the tribute's (I).
   window.MINVA.* are hooks for tests and captures. */
(() => {
  const $ = (id) => document.getElementById(id);
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* The signal is stacked in rows of `length` samples. Each pass is 12 shorter
     than the one before: after the third there are six left, 15 s each (I). */
  const PASSES = [96, 84, 72], SHRINK = 12, SECONDS_PER_PASS = 15;
  const TOTAL = PASSES.at(-1) / SHRINK * SECONDS_PER_PASS * 1000;
  const MIN = 60, MAX = 120, FIRST = 108;
  const LEVEL = 0;                                   /* level of the two dots that already agree */
  const OFFSETS = [-11, -6, -4, 1, 0, 0, 8, 13];     /* A-: dots of the still, in steps of 25 px */
  const MARKED = { row: 9, col: 6 };                 /* A-: the only cell with a salmon mark */

  const S = {
    view: 1, sound: false,
    length: FIRST, clean: 0, marks: [], wave: false, ruler: false, shade: false,
    clock: "idle", left: TOTAL,                      /* idle | run | zero */
    row: 0, col: 5,
    line: 0, dots: [...OFFSETS],
  };
  let ends = 0, frame = 0, lastSecond = 0;

  const say = (n, text) => { $("status" + n).textContent = text; };
  const pass = () => Math.min(S.marks.length, PASSES.length - 1);
  const rect = (x, y, w, h, fill, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
  const text = (x, y, size, fill, words, more = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${words}</text>`;

  /* ---- signal picture ---- */
  const hash = (x, y) => {
    let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b);
    const top = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * s;
    return top + (hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * s - top) * t;
  };
  /* The tribute's own burst: dark bars, as fractions of one length. */
  const BARS = [[.02, .115], [.185, .235], [.29, .35], [.41, .5], [.57, .605], [.665, .715], [.82, .86]];
  const burst = (u) => {                              /* signed distance to the nearest edge, > 0 in a bar */
    u -= Math.floor(u);
    let d = -1;
    for (const [a, b] of BARS) d = Math.max(d, Math.min(u - a, b - u));
    return d;
  };
  /* Lean, in lengths per row of the picture: the fold is longer than the
     signal, so each row meets it a little earlier. */
  const lean = (zone) => {
    const signal = PASSES[pass() + zone] ?? PASSES[pass()] - SHRINK;
    return (S.length - signal) * .00017;
  };
  const SEAM = 280;                                   /* A-: the picture breaks at y = 690 */
  const GRIT = [1.5, .7, .3, .13];
  const ink = (v, px, i) => {                         /* dark navy, blue edges, pale cyan (A-) */
    v = v < 0 ? 0 : v > 1 ? 1 : v;
    const lo = v < .5, k = lo ? v * 2 : v * 2 - 1;
    px[i] = lo ? 22 + 50 * k : 72 + 104 * k;
    px[i + 1] = lo ? 24 + 100 * k : 124 + 122 * k;
    px[i + 2] = lo ? 62 + 158 * k : 220 + 34 * k;
    px[i + 3] = 255;
  };
  function paint(id, value) {
    const c = $(id), g = c.getContext("2d"), img = g.createImageData(c.width, c.height);
    for (let y = 0, i = 0; y < c.height; y += 1) for (let x = 0; x < c.width; x += 1, i += 4) ink(value(x, y), img.data, i);
    g.putImageData(img, 0, 0);
  }
  const grain = (x, y) => .5 + (noise(x / 4, y / 7.5) * .7 + noise(x / 2.3 + 40, y / 5) * .45 - .55) * 2.5;
  const drawRaw = () => paint("raw", grain);
  function drawFold() {
    const grit = GRIT[S.clean], up = lean(0), low = lean(1), w = $("fold").width;
    paint("fold", (x, y) => {
      const low_ = y > SEAM, row = y - SEAM;
      const u = x / w + row * (low_ ? low : up) + (low_ ? .055 : 0) + (noise(x / 14, y / 4.5) - .5) * .034;
      const seam = Math.abs(y - SEAM) < 9 ? (noise(x / 7, y / 3) - .4) * 1.3 * (1 - Math.abs(y - SEAM) / 9) : 0;
      return .5 - burst(u) * 34 + (grain(x + 300, y) - .5) * grit + seam;
    });
  }
  /* How upright the upper stripes are, from 0 to 1: the blue bar of the palette. */
  const upright = () => Math.max(0, 1 - Math.abs(S.length - PASSES[pass()]) / 16);

  /* ---- desktop: everything that stays still (A-: layout; I: words, icons) ---- */
  const EDGE = "#1f7fd2", FACE = "#58d8fd", PALE = "#7be2fd", INK = "#174a8c";
  const pane = (x, y, w, h, title, tx) => rect(x + 5, y + 5, w, h, "#1c78cc") + rect(x, y, w, h, FACE, `stroke="${EDGE}" stroke-width="3"`)
    + rect(x + 3, y + 3, w - 6, 40, PALE) + rect(x + 12, y + 13, 18, 18, "none", `stroke="${EDGE}" stroke-width="2"`)
    + text(tx, y + 30, 18, INK, title, 'text-anchor="middle" font-weight="700"');
  const TOOLS = [                                     /* 3 x 3, as in the still; own icons */
    ["clean", "Clean the picture", '<path d="M8 12 34 24 62 50M56 52l14 0-6-14z" stroke-width="7"/><path d="M78 30l6-6M88 38l8-4M82 46l8 4" stroke-width="3"/>'],
    ["mark", "Mark this length", '<path d="M44 14h8M58 14h10M24 24v8M84 24v8" stroke-width="4"/><path d="M24 28h60M36 40h36" stroke-width="5"/>'],
    ["wave", "Profile of the stripes", '<path d="M14 40q7-26 14 0t14 0 14 0 14 0 14 0 12-6" stroke-width="3"/>'],
    ["shorter", "Shorter length", '<path d="M22 15v32M34 15v32" stroke-width="7"/><path d="M50 15v32M62 15v32M74 15v32" stroke-width="3"/><path d="M90 15v32" stroke-width="6"/>'],
    ["undo", "Undo the last mark", '<path d="M26 34q10-16 22-4t22 2 18-4" stroke-width="2" opacity=".45"/>'],
    ["longer", "Longer length", '<path d="M22 20v22M32 20v22" stroke-width="3"/><path d="M48 15v32M60 15v32M71 15v32" stroke-width="8"/><path d="M88 20v22" stroke-width="3"/>'],
    ["ruler", "Rulers", '<path d="M10 32h86" stroke-width="8"/>'],
    ["start", "Start the clock", '<path d="M22 20h24M52 20h12M70 20h18" stroke-width="5"/><path d="M46 34h18l-9 12z" stroke-width="3"/>'],
    ["reset", "Start over", '<path d="M12 14h84M12 21h84M12 28h84M12 35h84M12 42h84M12 49h84" stroke-width="3" opacity=".55"/>'],
  ];
  const at = (i) => [[745, 870, 1000][i % 3], [642, 714, 788][Math.floor(i / 3)]];
  function drawDesk() {
    let d = rect(0, 0, 1280, 960, "#2ea6fc") + rect(0, 0, 1280, 960, "none", 'stroke="#1c5fb4" stroke-width="12"');
    d += rect(6, 6, 1268, 40, "#84e2fd") + `<path d="M44 16a11 11 0 1 0 10 17a9 9 0 0 1-10-17z" fill="${INK}"/>`;
    ["File", "Pass", "Fold", "Window"].forEach((w, i) => { d += text([78, 146, 218, 386][i], 33, 18, INK, w, 'font-weight="700"'); });
    d += `<circle cx="1174" cy="26" r="9" fill="none" stroke="${EDGE}" stroke-width="3"/>` + rect(1220, 17, 22, 17, "none", `stroke="${EDGE}" stroke-width="3"`);

    d += pane(10, 56, 706, 894, "Picture", 235);
    d += text(32, 124, 14, INK, "as received");
    d += rect(29, 137, 314, 744, "#1a4a94") + rect(349, 127, 358, 764, "#1a4a94");
    d += rect(20, 926, 300, 16, "#3ba8ee") + rect(330, 926, 380, 16, "#3ba8ee");
    for (let x = 340; x < 700; x += 12) d += rect(x, 928, 2, 10, "#1c5a9c");

    d += pane(738, 56, 512, 540, "Lengths", 1000);
    d += text(790, 121, 14, INK, "pass") + text(1100, 121, 14, INK, "length");
    d += rect(746, 130, 76, 456, "#5accfa") + rect(822, 130, 388, 456, "#76f8ff") + rect(1214, 130, 28, 456, "#46b8f6");
    for (let y = 142; y < 580; y += 18) d += rect(770, y, 34, 6, "#38a4e8");

    d += rect(721, 605, 538, 348, "#1c78cc") + rect(716, 600, 536, 348, FACE, `stroke="${EDGE}" stroke-width="3"`) + rect(719, 603, 530, 18, PALE);
    TOOLS.forEach(([name, , icon], i) => {
      const [x, y] = at(i);
      d += rect(x + 5, y + 6, 108, 62, "#1a62ae") + rect(x, y, 108, 62, "#64e0fd", 'stroke="#a8f2ff" stroke-width="3"')
        + `<g id="icon-${name}" transform="translate(${x} ${y})" fill="none" stroke="#1c4f94">${icon}</g>`;
    });
    d += rect(1137, 652, 82, 264, "#2a94e0") + rect(1140, 655, 76, 258, "#3fb4f0");
    d += '<rect id="level" x="1140" y="655" width="76" height="258" fill="#2bf4f8"/>';
    d += rect(1177, 662, 3, 244, "#27b4d8") + rect(1155, 768, 10, 5, "#1a78b8") + rect(1192, 768, 10, 5, "#1a78b8");
    d += rect(750, 899, 366, 8, "#2f93dc") + rect(750, 908, 366, 3, "#9beeff");
    $("desk").innerHTML = d;
    $("hits").innerHTML = TOOLS.map(([name, label], i) => {
      const [x, y] = at(i);
      return `<button type="button" data-do="${name}" title="${label}" aria-label="${label}, on the screen" style="--x:${x};--y:${y};--w:108;--h:62"></button>`;
    }).join("") + '<button type="button" data-do="shade" title="Roll up the clock" aria-label="Roll up the clock, on the screen" style="--x:1080;--y:218;--w:70;--h:38"></button>';
  }

  /* ---- seven segments: thin strokes, cut corners (A-) ---- */
  const DIGITS = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcdfg"];
  const PLACES = [182, 302, 460, 580, 728, 848];
  const digit = (i, x, y, w, h, t) => {
    const r = x + w, m = y + h / 2, b = y + h, c = w * .16;
    const k = c * .8, n = c * .12, lines = {          /* the corner is cut and joined; a small gap only at mid height */
      a: `M${x + c} ${y}H${r - c}`, b: `M${r - k} ${y + n}L${r} ${y + c}V${m - 4}`, c: `M${r} ${m + 4}V${b - c}L${r - k} ${b - n}`,
      d: `M${x + c} ${b}H${r - c}`, e: `M${x} ${m + 4}V${b - c}L${x + k} ${b - n}`, f: `M${x + k} ${y + n}L${x} ${y + c}V${m - 4}`, g: `M${x + c * .7} ${m}H${r - c * .7}`,
    };
    return Object.entries(lines).map(([s, p]) => `<g id="d${i}${s}" class="seg"><path d="${p}" stroke-width="${t + 6}"/><path d="${p}" stroke-width="${t}"/></g>`).join("");
  };
  function drawOver() {
    let d = '<g id="rulers" visibility="hidden">';
    for (const b of BARS) d += rect(352 + b[0] * 352, 130, 2, 758, "#ff8a2a");
    d += '</g><g id="rows"></g><path id="profile" fill="none" stroke="#174a8c" stroke-width="3" d=""/>';
    d += text(44, 905, 15, INK, "1:16") + text(364, 911, 15, INK, "", 'id="foot"');
    d += rect(161, 221, 1005, 36, "#1a62ae") + '<g id="clock">' + rect(161, 221, 1005, 294, "#1758a4") + rect(155, 215, 1003, 294, FACE, `stroke="${EDGE}" stroke-width="3"`)
      + rect(164, 257, 982, 208, "#1b2036") + rect(158, 468, 997, 36, "#62d8fd") + rect(194, 470, 36, 30, "none", `stroke="#1f6fc0" stroke-width="3"`)
      + rect(1084, 470, 30, 30, "none", `stroke="#1f6fc0" stroke-width="3"`) + rect(1118, 470, 30, 30, "#a4f2ff");
    PLACES.forEach((x, i) => { d += digit(i, x + 5, 286, 82, 152, 8); });
    for (const x of [427, 700, 967]) for (const y of [335, 383]) d += `<circle class="colon" cx="${x}" cy="${y}" r="8"/>`;
    d += digit(6, 993, 341, 54, 97, 6) + digit(7, 1073, 341, 54, 97, 6) + "</g>";
    d += rect(155, 215, 1003, 40, PALE, `stroke="${EDGE}" stroke-width="3"`) + rect(170, 226, 18, 18, "none", `stroke="${EDGE}" stroke-width="2"`)
      + text(664, 245, 18, INK, "Time left", 'text-anchor="middle" font-weight="700"')
      + rect(1090, 227, 18, 16, "none", `stroke="${EDGE}" stroke-width="3"`) + rect(1120, 233, 20, 4, EDGE);
    $("over").innerHTML = d;
  }
  const pad = (n) => String(n).padStart(2, "0");
  const face = (ms) => {
    const cs = Math.max(0, Math.floor(ms / 10));
    return pad(Math.floor(cs / 360000)) + pad(Math.floor(cs / 6000) % 60) + pad(Math.floor(cs / 100) % 60) + pad(cs % 100);
  };
  let shown = "";
  function show(figures) {                            /* only the figures that change */
    for (let i = 0; i < 8; i += 1) {
      if (figures[i] === shown[i]) continue;
      const lit = figures[i] === "-" ? "g" : DIGITS[figures[i]];
      for (const s of "abcdefg") $("d" + i + s).setAttribute("class", lit.includes(s) ? "seg on" : "seg");
    }
    shown = figures;
  }
  const showClock = () => show(S.clock === "idle" ? "--------" : face(calm.matches ? Math.ceil(S.left / 1000) * 1000 : S.left));

  function drawTools() {
    drawFold();
    const h = Math.round(258 * upright());
    $("level").setAttribute("y", 655 + 258 - h); $("level").setAttribute("height", h);
    $("rulers").setAttribute("visibility", S.ruler ? "visible" : "hidden");
    $("foot").textContent = "length " + S.length;
    $("rows").innerHTML = PASSES.map((v, i) => {
      const y = 152 + i * 27, done = i < S.marks.length;
      return text(840, y, 20, "#0e3f86", i + 1, 'font-weight="700"') + text(1100, y, 20, "#0e3f86", done ? S.marks[i] : i === S.marks.length ? "?" : "·", 'font-weight="700"')
        + (done && i ? text(900, y, 18, "#0e3f86", S.marks[i - 1] - S.marks[i] + " shorter") : "");
    }).join("");
    /* Rows added up, column by column: tall only when the stripes stand up. */
    let p = "";
    if (S.wave) for (let x = 0; x <= 90; x += 1) {
      let sum = 0;
      for (let y = 180; y < SEAM; y += 5) sum += burst(x / 90 + (y - SEAM) * lean(0) * 4) > 0 ? 1 : 0;
      p += `${x ? "L" : "M"}${828 + x * 4.2} ${580 - sum * 3}`;
    }
    $("profile").setAttribute("d", p);
    $("clock").setAttribute("visibility", S.shade ? "hidden" : "visible");
    for (const k of ["wave", "ruler", "shade"]) $(k).setAttribute("aria-pressed", String(S[k]));
    $("start").setAttribute("aria-disabled", String(S.marks.length < 3 || S.clock !== "idle"));
    $("last").setAttribute("aria-disabled", String(S.clock !== "run"));
    $("icon-start").setAttribute("opacity", S.marks.length < 3 ? ".45" : "1");
    for (const id of ["slide", "length"]) $(id).value = S.length;
    $("lengthOut").textContent = S.length;
  }
  const look = () => {
    if (S.marks.length === 3) return "All three passes are marked. The clock can start.";
    if (S.clean < 2) return `Length ${S.length}. Too much noise to see. Clean the picture.`;
    const off = S.length - PASSES[pass()];
    if (Math.abs(off) <= 1) return `Length ${S.length}. The upper stripes stand up. Mark it.`;
    return `Length ${S.length}. The upper stripes lean ${off > 0 ? "right: it is too long" : "left: it is too short"}.`;
  };
  function setLength(v) {
    S.length = Math.max(MIN, Math.min(MAX, Math.round(v)));
    drawTools(); say(1, look());
  }

  /* ---- clock: ends at a moment, so a sleeping tab does not delay it ---- */
  function tick(now) {
    frame = 0;
    S.left = Math.max(0, ends - now);
    if (S.left === 0) { S.clock = "zero"; showClock(); drawTools(); beep(110, 1.4); say(1, "Zero. The signal has ended. The clock stays here."); return; }
    showClock();
    const second = Math.ceil(S.left / 1000);
    if (second !== lastSecond) { lastSecond = second; beep(second <= 10 ? 990 : 660, .06); }
    frame = requestAnimationFrame(tick);
  }
  function run(ms) {
    S.clock = "run"; S.left = ms; lastSecond = Math.ceil(ms / 1000);
    ends = performance.now() + ms;
    if (!frame) frame = requestAnimationFrame(tick);
    showClock(); drawTools();
  }
  function stop() { if (frame) cancelAnimationFrame(frame); frame = 0; S.clock = "idle"; S.left = TOTAL; showClock(); }

  /* ---- sound: own synthesis, off until asked ---- */
  let audio = null;
  function beep(freq, len) {
    if (!S.sound || !audio) return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = "triangle"; o.frequency.value = freq;
    g.gain.setValueAtTime(.09, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + len);
  }

  /* ---- feed table (A-: bands, columns, mark; I: words) ---- */
  const HUE = { g: ["#48a566", "#4fd26a"], w: ["#bcd4d9", "#e4f8f8"], b: ["#4690de", "#54b6fc"], n: ["#7c6e5c", "#8f7d62"], p: ["#cf5c98", "#f070b2"], t: ["#3f9898", "#4cb8b0"] };
  const BANDS = [["g", 150, 45], ["w", 197, 42], ["b", 241, 48], ["n", 291, 40], ["p", 333, 53], ["t", 388, 44], ["w", 434, 41], ["b", 477, 47], ["g", 526, 45], ["t", 573, 45], ["n", 620, 37], ["p", 659, 54], ["b", 715, 43], ["w", 760, 42], ["g", 804, 53], ["n", 859, 35], ["b", 896, 47]];
  /* Bright cells, traced: each cell of the still against the middle of its row (A-). */
  const BRIGHT = ["00011100", "01011100", "01101100", "01011100", "01111000", "01001100", "01001100", "00111100", "01011100", "01101110", "01011100", "01111100", "01000101", "01001110", "00111100", "01001100", "01101100"];
  const COLS = [52, 215, 290, 410, 525, 745, 845, 1070, 1186];
  const WORDS = ["relay", "north", "spare", "loop", "dish 4", "talk", "rain", "sport", "relief", "late", "test card", "music", "hold", "coast"];
  function drawTable() {
    let d = rect(0, 0, 1280, 960, "#4d4d57") + rect(0, 26, 1270, 44, "#dde8f6");
    ["File", "Feeds", "Hours", "Help"].forEach((w, i) => { d += text([28, 100, 200, 310][i], 55, 20, "#4b5568", w); });
    d += rect(4, 84, 1186, 36, "#eefcfe") + text(560, 109, 20, "#4b5568", "Feeds, tonight", 'text-anchor="middle"') + rect(4, 120, 1186, 30, "#a9c7ce");
    COLS.slice(0, -1).forEach((x, i) => { d += rect(x + 14, 127, Math.min(70, COLS[i + 1] - x - 28), 17, "#dcf1ee") + text(x + 18, 142, 15, "#40545c", pad(18 + i > 23 ? i - 6 : 18 + i) + ":00"); });
    d += rect(4, 150, 46, 794, "#9ab2ba");
    BANDS.forEach(([k, y, h], r) => {
      d += rect(50, y - 3, 1136, h + 3, "#6b7f80");
      COLS.slice(0, -1).forEach((x, c) => {
        const bright = BRIGHT[r][c] === "1";
        d += rect(x, y, COLS[c + 1] - x, h - 2, HUE[k][bright ? 1 : 0]) + (r === MARKED.row && c === MARKED.col ? "" : text(x + 8, y + h / 2 + 6, 15, "#1c2c34", WORDS[(r * 5 + c * 3) % WORDS.length], 'opacity=".45"'));
      });
      d += text(12, y + h / 2 + 6, 16, "#33434b", pad(r + 1));
    });
    d += rect(COLS[S.col], 150, COLS[S.col + 1] - COLS[S.col], 794, "#fff", 'opacity=".1"');
    d += rect(860, 575, 176, 22, "#d9a392");
    const [, y, h] = BANDS[S.row];
    d += rect(COLS[S.col] + 1, y, COLS[S.col + 1] - COLS[S.col] - 3, h - 2, "none", 'stroke="#101820" stroke-width="4"');
    for (const [x, yy, w, hh] of [[1196, 158, 26, 22], [1192, 238, 66, 24], [1188, 288, 40, 46], [1188, 370, 40, 46]]) d += rect(x, yy, w, hh, "#c3dcde") + rect(x + 6, yy + 6, w - 12, 5, "#7d9398");
    $("table").innerHTML = d;
  }
  function pick(row, col) {
    S.row = Math.max(0, Math.min(BANDS.length - 1, row)); S.col = Math.max(0, Math.min(COLS.length - 2, col));
    drawTable();
    const hit = S.row === MARKED.row && S.col === MARKED.col;
    say(2, `Feed ${S.row + 1}, column ${S.col + 1}. ${hit ? "A mark: something repeats here. Open it." : "Nothing repeats here."}`);
    return hit;
  }

  /* ---- eight lines (A-: lines, gaps, dots, blocks of text; I: what they mean) ---- */
  const LINES = [138, 205, 271, 338, 512, 580, 648, 718];
  const BLOCKS = [[92, 1205, 6], [180, 1165, 6], [250, 1190, 2], [290, 1190, 2], [330, 1190, 2], [398, 1190, 6], [430, 1190, 3], [480, 1010, 3], [520, 1040, 3], [560, 1020, 3], [590, 960, 3], [620, 1190, 4], [740, 1195, 6], [862, 1195, 5], [890, 1195, 5], [940, 1195, 5]];
  const NOTES = ["eight lines, one sender", "the dot is the last burst", "", "", "", "it comes late on some lines", "bring them to one level", "up and down move it", "left and right choose", "enter does it for you", "x puts them back", "a level row means one signal", "nobody asked for it", "it is on every feed", "it is not ours", ""];
  const dotY = (v) => 295 + v * 25;
  function drawLines() {
    let d = '<radialGradient id="glow"><stop offset=".45" stop-color="#cdf890"/><stop offset=".7" stop-color="#8cc867"/><stop offset="1" stop-color="#1f8446" stop-opacity=".5"/></radialGradient>' + rect(0, 0, 1280, 960, "#1f8446");
    LINES.forEach((x, i) => {
      const y = dotY(S.dots[i]), gap = y + 190;
      const on = i === S.line ? "#8fd088" : "#6cae70";
      d += rect(x - 19, 0, 38, 960, on) + rect(x - 23, gap, 46, 24, "#1a6e3a");
      for (let k = 6; k < 960; k += 16) d += rect(x - 12, k, 24, 3, "#4c9458");
      d += `<circle cx="${x}" cy="${y}" r="36" fill="url(#glow)"/>`;
      if (i === S.line) d += `<circle cx="${x}" cy="${y}" r="34" fill="none" stroke="#e9ffd0" stroke-width="4"/>`;
    });
    d += rect(790, 215, 405, 145, "#3f9455");
    BLOCKS.forEach(([y, end, weight], i) => { d += rect(800, y - weight * 3, end - 800, weight * 6, "#6cae70", `opacity="${weight > 2 ? 1 : .45}"`) + text(808, y + 7, 19, "#0c4a25", NOTES[i]); });
    $("lines").innerHTML = d;
  }
  function moveDot(i, v) {
    S.line = Math.max(0, Math.min(7, i));
    S.dots[S.line] = Math.max(-11, Math.min(18, Math.round(v)));
    drawLines();
    const left = S.dots.filter((k) => k !== LEVEL).length, off = S.dots[S.line];
    say(3, left === 0 ? "All eight are level: one signal, on every line. The laptop can measure it (F1)."
      : `Line ${S.line + 1}: ${off === LEVEL ? "level" : Math.abs(off) + (off > 0 ? " too low" : " too high")}. ${left} still out of level.`);
  }

  /* ---- commands ---- */
  function view(n) {
    S.view = n;
    for (const i of [1, 2, 3]) { $("view" + i).hidden = i !== n; $("tab" + i).setAttribute("aria-pressed", String(i === n)); }
  }
  const LAPTOP = {
    clean() { S.clean = Math.min(3, S.clean + 1); drawTools(); say(1, S.clean < 2 ? "Some noise is gone. Clean once more." : look()); },
    shorter: () => setLength(S.length - 1),
    longer: () => setLength(S.length + 1),
    mark() {
      if (S.marks.length === 3 || S.clean < 2 || Math.abs(S.length - PASSES[pass()]) > 1) return say(1, look());
      S.length = PASSES[pass()]; S.marks.push(S.length); drawTools();
      const n = S.marks.length;
      say(1, n === 1 ? "Pass 1: 96. Now the next pass is on top, and it leans. Is it shorter?"
        : n === 2 ? "Pass 2: 84. That is 12 shorter. One more, to be sure."
        : "Pass 3: 72. Again 12 shorter. At this rate it runs out: six passes, a minute and a half. Start the clock.");
    },
    undo() {
      if (!S.marks.length) return say(1, "There is no mark to undo.");
      if (S.clock !== "idle") return say(1, "The clock has started. Start over to measure again.");
      S.marks.pop(); drawTools(); say(1, "Mark removed. " + look());
    },
    wave() { S.wave = !S.wave; drawTools(); say(1, S.wave ? "Profile on, under the clock: it is tall when the stripes stand up." : "Profile off."); },
    ruler() { S.ruler = !S.ruler; drawTools(); say(1, S.ruler ? "Rulers on. The stripes should run along them." : "Rulers off."); },
    shade() { S.shade = !S.shade; drawTools(); say(1, S.shade ? "The clock is rolled up. The whole picture is in sight." : "The clock is open."); },
    start() {
      if (S.clock !== "idle") return say(1, S.clock === "run" ? "The clock is already running." : "The clock has reached zero. Start over to measure again.");
      if (S.marks.length < 3) return say(1, `The clock needs three marks. You have ${S.marks.length}.`);
      S.shade = false; run(TOTAL); say(1, "The clock is running: a minute and a half. Nothing stops it.");
    },
    last() {
      if (S.clock !== "run") return say(1, "The clock is not running.");
      if (S.left > 10000) run(10000);
      say(1, "Ten seconds or less.");
    },
    reset() { stop(); Object.assign(S, { length: FIRST, clean: 0, marks: [], wave: false, ruler: false, shade: false }); drawTools(); say(1, "Something repeats in the noise. Clean the picture, then change the length until the upper stripes stand up."); },
  };
  const TABLE = {
    up: () => pick(S.row - 1, S.col), down: () => pick(S.row + 1, S.col), left: () => pick(S.row, S.col - 1), right: () => pick(S.row, S.col + 1),
    open() { if (pick(S.row, S.col)) { view(1); say(1, "Feed 10 is on the laptop. " + look()); } },
  };
  const LEVELS = {
    up: () => moveDot(S.line, S.dots[S.line] - 1), down: () => moveDot(S.line, S.dots[S.line] + 1),
    left: () => moveDot(S.line - 1, S.dots[Math.max(0, S.line - 1)]), right: () => moveDot(S.line + 1, S.dots[Math.min(7, S.line + 1)]),
    open: () => moveDot(S.line, LEVEL),
    reset() { S.dots = [...OFFSETS]; moveDot(0, S.dots[0]); },
  };
  function act(name) {
    if (/^view[123]$/.test(name)) return view(+name.at(-1));
    if (name === "sound") {
      S.sound = !S.sound; $("sound").setAttribute("aria-pressed", String(S.sound));
      if (S.sound) { audio ??= new window.AudioContext(); audio.resume(); beep(660, .06); }
      return;
    }
    [LAPTOP, TABLE, LEVELS][S.view - 1][name]?.();
  }

  const KEYS = [
    { c: "clean", m: "mark", w: "wave", arrowleft: "shorter", arrowright: "longer", u: "undo", r: "ruler", s: "start", x: "reset", k: "shade", l: "last" },
    { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", enter: "open" },
    { arrowup: "up", arrowdown: "down", arrowleft: "left", arrowright: "right", enter: "open", x: "reset" },
  ];
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(), tag = e.target?.tagName;
    if (/^f[123]$/.test(k)) { e.preventDefault(); return view(+k[1]); }
    if (tag === "INPUT" && k.startsWith("arrow")) return;                      /* the slider moves itself */
    if (k === "enter" && (tag === "BUTTON" || tag === "A" || tag === "SUMMARY")) return;
    const name = KEYS[S.view - 1][k];
    if (name) { e.preventDefault(); act(name); }
  });
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (b) act(b.dataset.do); });
  for (const id of ["slide", "length"]) $(id).addEventListener("input", (e) => setLength(+e.target.value));

  const point = (svg, e) => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1280, (e.clientY - r.top) / r.height * 960]; };
  $("table").addEventListener("pointerdown", (e) => {
    const [x, y] = point($("table"), e), row = BANDS.findIndex((b) => y >= b[1] - 3 && y < b[1] + b[2]), col = COLS.findIndex((c, i) => x >= c && x < COLS[i + 1]);
    if (row < 0 || col < 0) return;
    if (row === S.row && col === S.col) TABLE.open(); else pick(row, col);
  });
  let held = -1;
  const near = (x) => LINES.reduce((best, v, i) => Math.abs(v - x) < Math.abs(LINES[best] - x) ? i : best, 0);
  $("lines").addEventListener("pointerdown", (e) => {
    const [x, y] = point($("lines"), e);
    if (x > 770) return;
    held = near(x); $("lines").setPointerCapture(e.pointerId); moveDot(held, (y - 295) / 25);
  });
  $("lines").addEventListener("pointermove", (e) => { if (held >= 0) moveDot(held, (point($("lines"), e)[1] - 295) / 25); });
  for (const t of ["pointerup", "pointercancel"]) $("lines").addEventListener(t, () => { held = -1; });

  drawDesk(); drawOver(); drawRaw(); LAPTOP.reset(); pick(0, 5); LEVELS.reset(); view(1);
  window.MINVA = { S, act, PASSES, TOTAL, face, upright,
    /* A still clock and picture, to compare with a still. */
    pose(ms, more = {}) { stop(); Object.assign(S, more); S.clock = "hold"; S.left = ms; show(face(ms)); drawTools(); } };
})();
