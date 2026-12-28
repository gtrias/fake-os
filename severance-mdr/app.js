"use strict";
/* GARBELL — a Severance tribute (2022–).
   Tags: A- seen in a frame of a clip (refs/severance-mdr/), I inference.

   Everything inside the tube is drawn on one canvas, on a plane of
   1600x1240 units: the frames SC 0:12, SC 0:56 and HC 0:22 were rectified
   to that plane with a homography and every position below was read there.

   Time only moves through step(ms), so tests and captures are exact. */

(() => {
  /* ================= measured geometry ================= */

  /* The five boxes hang from the lower line, so both layouts share the
     vertical offsets; NARROW is the tribute's own rearrangement (I). */
  function makeLayout(W, bottom, boxX0, boxPitch, boxW, side) {
    return {
      W, H: bottom + 212,
      x0: side, x1: W - side, top: 300, bottom,          /* double lines (A-) */
      head: { x: boxX0, y0: 180, y1: 244 },
      mark: { cx: W - 240 * (side / 60), cy: 205, rx: 117, ry: 60 },
      boxes: [0, 1, 2, 3, 4].map((i) => ({ x: boxX0 + i * boxPitch, w: boxW })),
      boxY0: bottom + 20, boxY1: bottom + 73,
      barY0: bottom + 88, barY1: bottom + 128,
      ruleY: bottom + 141, hexY: bottom + 180,
    };
  }
  const WIDE = makeLayout(1600, 1028, 129, 280.4, 226, 60);
  WIDE.popup = { x0: 218, x1: 1390, y0: 495, y1: 906 };
  WIDE.zooms = [46.8, 73, 90];   /* digit pitch: CO 0:58, SC 0:12, SC 0:56 (A-) */
  WIDE.zoom = 1;
  const NARROW = makeLayout(860, 1188, 44, 159, 136, 28);
  NARROW.mark.cx = 712;
  NARROW.popup = { x0: 90, x1: 770, y0: 580, y1: 900 };
  NARROW.zooms = [73, 90, 116];
  NARROW.zoom = 1;

  const DIGIT = 0.45;            /* font size / pitch (A-) */
  const LENS = 1.1;              /* extra scale under the cursor (A-, SC 0:12) */
  const GROUP = 1.25;            /* extra scale of a found group (A-, SC 0:56) */
  const DRIFT = 0.15;            /* digit drift / pitch (A-, SC 0:31–0:35) */
  const DRIFT_MS = 3600;         /* its period (A-, same shot) */

  const T = {
    lids: 250, fall: 1200,       /* SC 0:55–0:57 (A-) */
    count: 420,                  /* 99% -> 100% after the fall, HC 0:01 (A-) */
    close: 700, refill: 1800,    /* (I) */
    popup: 450,                  /* HC 0:05 (A-) */
    dissolve: 2000,              /* HC 0:22–0:24 (A-) */
    flip: 220,                   /* CO 1:57, a card falls in under 0.2 s (A-) */
  };

  const C = {
    cyan: "#a8f8f8", line: "#64fbf4", soft: "#38d8de", bg: "#021d33",
    head: "#03162f", ink: "#0a3f55",
  };
  const DIGITS = '"MDR Digits", ui-sans-serif, system-ui, sans-serif';
  const NAMES = '"MDR Names", ui-sans-serif, system-ui, sans-serif';

  /* Own file names (the series uses town names too: other towns). */
  const FILES = ["Arbeca", "Beget", "Canejan", "Durro", "Espot", "Farrera", "Isil",
    "Mura", "Olot", "Prades", "Rupit", "Siurana", "Tavertet", "Unarre", "Vilada"];
  const SHARES = [34, 33, 33];   /* three groups fill a box (I) */

  /* ================= state ================= */

  const S = {
    view: "index", t: 0, L: WIDE, reduced: false,
    file: 11, opened: -1, flip: null, finished: new Set(),
    bins: [0, 0, 0, 0, 0], lids: [0, 0, 0, 0, 0],
    pitch: 73, cam: { c: 0, r: 0 }, cursor: { x: 0, y: 0 },
    groups: [], holes: new Map(), drop: null, seed: 1, rnd: 1,
    popupAt: 0, dissolveAt: 0, rewardAt: 0,
  };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const smooth = (k) => k * k * (3 - 2 * k);
  const key = (c, r) => c + "," + r;

  function hash(a, b, s) {
    let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(s, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function random() { return hash(S.rnd++, 7, S.seed); }

  const complete = () => Math.floor(S.bins.reduce((a, b) => a + b, 0) / 5);

  /* digit of a cell; a refilled cell gets a new one */
  function digitAt(c, r) {
    const h = S.holes.get(key(c, r));
    return Math.floor(hash(c, r, S.seed + 11 + (h ? h.n : 0)) * 10);
  }
  const cellX = (c) => S.L.x0 + (c - S.cam.c) * S.pitch;
  const cellY = (r) => S.L.top + (r - S.cam.r) * S.pitch;

  /* Each digit drifts on one axis; about half of them hardly move (A-). */
  function drift(c, r, boost) {
    if (S.reduced) return hash(c, r, 5) > 0.8 ? [0, (hash(c, r, 6) - 0.5) * 2 * DRIFT * S.pitch] : [0, 0];
    const amp = DRIFT * S.pitch * Math.min(1.3, hash(c, r, 3) ** 2 + boost);
    const v = Math.sin((S.t / DRIFT_MS + hash(c, r, 4)) * Math.PI * 2) * amp;
    return hash(c, r, 5) > 0.45 ? [0, v] : [v, 0];
  }

  function lens(c, r) {
    const d = Math.hypot(S.cursor.x - cellX(c), S.cursor.y - cellY(r)) / S.pitch;
    return LENS * clamp((1.95 - d) / 1.5, 0, 1);
  }

  /* ================= groups ================= */

  function visible() {
    return {
      c0: Math.ceil(S.cam.c - 0.5), c1: Math.floor(S.cam.c + (S.L.x1 - S.L.x0) / S.pitch + 0.5),
      r0: Math.ceil(S.cam.r - 0.5), r1: Math.floor(S.cam.r + (S.L.bottom - S.L.top) / S.pitch + 0.5),
    };
  }

  /* A connected cluster of 5–9 digits in up to 3 rows (A-: «30 / 9014 / 6541»
     and «365 / 03»). Where groups appear and which box takes them is (I). */
  function spawnGroup() {
    const v = visible();
    const open = S.bins.map((b, i) => i).filter((i) => {
      const waiting = S.groups.filter((g) => g.bin === i).length + (S.drop && S.drop.bin === i ? 1 : 0);
      return Math.round(S.bins[i] / 33.4) + waiting < SHARES.length;
    });
    if (!open.length) return false;
    for (let tries = 0; tries < 40; tries++) {
      const c = Math.floor(mix(v.c0 + 1, v.c1 - 4, random()));
      const r = Math.floor(mix(v.r0 + 1, v.r1 - 3, random()));
      const clash = S.groups.some((g) => g.cells.some((q) => q.c > c - 3 && q.c < c + 6 && q.r > r - 2 && q.r < r + 4))
        || [...S.holes.values()].some((h) => h.until > S.t && h.c >= c - 1 && h.c <= c + 4 && h.r >= r - 1 && h.r <= r + 3);
      if (clash) continue;
      const size = 5 + Math.floor(random() * 5);
      const cells = [{ c: c + 1, r: r + 1 }];
      while (cells.length < size) {
        const from = cells[Math.floor(random() * cells.length)];
        const side = Math.floor(random() * 4);
        const q = { c: from.c + [1, -1, 0, 0][side], r: from.r + [0, 0, 1, -1][side] };
        if (q.c < c || q.c > c + 3 || q.r < r || q.r > r + 2) continue;
        if (!cells.some((o) => o.c === q.c && o.r === q.r)) cells.push(q);
      }
      S.groups.push({ cells, bin: open[Math.floor(random() * open.length)], heat: 0, hot: false });
      return true;
    }
    return false;
  }

  function tendGroups() {
    const v = visible();
    S.groups = S.groups.filter((g) => g.cells.some((q) =>
      q.c >= v.c0 && q.c <= v.c1 && q.r >= v.r0 && q.r <= v.r1));
    const want = S.L === WIDE ? 4 : 3;
    while (S.groups.length < want && spawnGroup());
  }

  const hotGroup = () => S.groups.find((g) => g.hot);

  const foundText = (g) => `Group found: ${g.cells.length} digits. Enter sends it to a box.`;

  function feelCursor() {
    let best = null, near = 1.05;
    for (const g of S.groups) {
      for (const q of g.cells) {
        const d = Math.hypot(S.cursor.x - cellX(q.c), S.cursor.y - cellY(q.r)) / S.pitch;
        if (d < near) { near = d; best = g; }
      }
    }
    const was = hotGroup();
    for (const g of S.groups) g.hot = g === best;
    if (best && best !== was) say(foundText(best));
    if (S.reduced) for (const g of S.groups) g.heat = g.hot ? 1 : 0;
  }

  /* Enter, space or a click on a found group. In the series a hand rests on
     the ball and another presses a key before the drop (A-, SC 0:54, CH 1:55). */
  function sendGroup() {
    const g = hotGroup();
    if (S.view !== "refine" || !g || S.drop) return false;
    S.groups = S.groups.filter((o) => o !== g);
    S.drop = {
      at: S.t, bin: g.bin, counted: false,
      cells: g.cells.map((q) => {
        const n = digitAt(q.c, q.r);
        const [dx, dy] = drift(q.c, q.r, 0);
        return { n, x: cellX(q.c) + dx, y: cellY(q.r) + dy };
      }),
    };
    for (const q of g.cells) {
      const old = S.holes.get(key(q.c, q.r));
      S.holes.set(key(q.c, q.r), { ...q, n: (old ? old.n : 0) + 1, until: S.reduced ? S.t - 600 : S.t + T.lids + T.fall + T.refill });
    }
    if (S.reduced) step(T.lids + T.fall + T.count + T.close + 1);
    return true;
  }

  function countDrop() {
    const d = S.drop;
    d.counted = true;
    const i = Math.min(SHARES.length - 1, Math.round(S.bins[d.bin] / 33.4));
    S.bins[d.bin] = Math.min(100, S.bins[d.bin] + SHARES[i]);
    say(`Box 0${d.bin + 1}: ${S.bins[d.bin]}%. ${FILES[S.file]} ${complete()}% complete.`);
  }

  /* ================= files, views, time ================= */

  function openFile(i) {
    S.file = (i + FILES.length) % FILES.length;
    S.opened = S.file;
    S.seed = 101 + S.file * 17;
    S.rnd = 1;
    S.bins = [0, 0, 0, 0, 0];
    S.lids = [0, 0, 0, 0, 0];
    S.drop = null;
    S.groups = [];
    S.holes.clear();
    resetSheet();
    setView("refine");
    const here = hotGroup();      /* the cursor may start on a group */
    say(`File ${FILES[S.file]} open. 0% complete.${here ? " " + foundText(here) : ""}`);
  }

  function resetSheet() {
    S.pitch = S.L.zooms[S.L.zoom];
    S.cam = { c: -0.96, r: -0.96 };          /* first digit of SC 0:12 (A-) */
    S.cursor = { x: S.L.W * 0.551, y: mix(S.L.top, S.L.bottom, 0.584) };
    S.groups = [];
  }

  function setView(view) {
    if (view !== "index" && view !== "refine") {
      /* reached from the tabs: the file is shown finished */
      S.bins = [100, 100, 100, 100, 100];
      S.drop = null;
      S.groups = [];
    }
    S.view = view;
    S.lids = [0, 0, 0, 0, 0];
    S.flip = null;
    if (view === "done") {
      S.popupAt = S.t - (S.reduced ? T.popup : 0);
      S.finished.add(S.file);
      say(`${FILES[S.file]}: 100% complete. Enter to continue.`);
    }
    if (view === "reward") {
      S.finished.add(S.file);
      S.rewardAt = S.t;
      S.popupAt = Math.min(S.popupAt, S.t - T.popup);
      say("Reward: a pastel mountain, a heron on the summit. Enter returns to the files.");
    }
    if (view === "refine") { tendGroups(); feelCursor(); }
    chrome();
    draw();
  }

  function flipTo(dir) {
    if (S.view !== "index" || S.flip) return;
    const to = (S.file + dir + FILES.length) % FILES.length;
    say(FILES[to] + (S.finished.has(to) ? ", 100% complete" : ""));
    if (S.reduced) S.file = to;
    else S.flip = { at: S.t, from: S.file, to, dir };
    draw();
  }

  function step(ms) {
    S.t += ms;
    if (S.flip && S.t - S.flip.at >= T.flip) { S.file = S.flip.to; S.flip = null; }
    if (S.view === "refine") {
      for (const g of S.groups) g.heat = clamp(g.heat + (g.hot ? ms : -ms) / 260, 0, 1);
      const d = S.drop;
      if (!d && !S.groups.length) tendGroups();
      if (d) {
        const t = S.t - d.at, end = T.lids + T.fall + T.count;
        S.lids[d.bin] = Math.min(clamp(t / T.lids, 0, 1), clamp((end + T.close - t) / T.lids, 0, 1));
        if (!d.counted && t >= end) countDrop();
        if (t >= end + T.close) {
          S.lids[d.bin] = 0;
          S.drop = null;
          if (complete() === 100) { setView("done"); return; }
          tendGroups();
          feelCursor();
        }
      }
    }
  }

  /* Enter / space / click, by view */
  function accept() {
    if (S.view === "index") { if (!S.flip) openFile(S.file); }
    else if (S.view === "refine") sendGroup();
    else if (S.view === "done") setView("reward");
    else setView("index");
    draw();
  }

  /* ================= sheet movement ================= */

  /* the cursor pushes the sheet when it reaches the edge (I) */
  function moveCursor(x, y) {
    const L = S.L, m = 14;
    const cx = clamp(x, L.x0 + m, L.x1 - m), cy = clamp(y, L.top + m, L.bottom - m);
    if (x !== cx || y !== cy) pan((x - cx) / S.pitch, (y - cy) / S.pitch);
    S.cursor = { x: cx, y: cy };
    feelCursor();
  }
  function pan(dc, dr) {
    S.cam.c += dc;
    S.cam.r += dr;
    if (!S.drop) tendGroups();
  }
  function zoom(dir) {
    if (S.view !== "refine" || S.drop) return;
    const z = S.L.zooms;
    const next = z[clamp(z.indexOf(S.pitch) + dir, 0, z.length - 1)];
    const c = S.cam.c + (S.cursor.x - S.L.x0) / S.pitch;
    const r = S.cam.r + (S.cursor.y - S.L.top) / S.pitch;
    S.pitch = next;
    S.cam = { c: c - (S.cursor.x - S.L.x0) / next, r: r - (S.cursor.y - S.L.top) / next };
    tendGroups();
    feelCursor();
    draw();
  }
  function nextGroup() {
    if (S.view !== "refine" || !S.groups.length) return;
    const g = S.groups[(S.groups.indexOf(hotGroup()) + 1) % S.groups.length];
    const n = g.cells.length;
    const cx = g.cells.reduce((a, q) => a + cellX(q.c), 0) / n;
    const cy = g.cells.reduce((a, q) => a + cellY(q.r), 0) / n;
    const q = g.cells.slice().sort((a, b) =>
      Math.hypot(cellX(a.c) - cx, cellY(a.r) - cy) - Math.hypot(cellX(b.c) - cx, cellY(b.r) - cy))[0];
    S.cursor = {
      x: clamp(cellX(q.c) + S.pitch * 0.3, S.L.x0 + 14, S.L.x1 - 14),
      y: clamp(cellY(q.r) + S.pitch * 0.3, S.L.top + 14, S.L.bottom - 14),
    };
    feelCursor();
    draw();
  }

  /* ================= drawing ================= */

  const $ = (id) => document.getElementById(id);
  const canvas = $("screen");
  const main = canvas.getContext("2d");
  const layer = () => document.createElement("canvas");
  const blurs = [layer(), layer(), layer()];   /* 1/2, 1/4, 1/8 */
  const phos = layer(), sheet = layer(), art = layer(), mask = layer();
  let g = phos.getContext("2d");
  let scale = 1;

  function size() {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    const L = window.innerWidth <= 620 ? NARROW : WIDE;
    const changed = L !== S.L;
    S.L = L;
    const px = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(box.width * px);
    canvas.height = Math.round(box.height * px);
    scale = canvas.width / L.W;
    phos.width = canvas.width; phos.height = canvas.height;
    blurs.forEach((l, i) => { l.width = Math.ceil(canvas.width / 2 ** (i + 1)); l.height = Math.ceil(canvas.height / 2 ** (i + 1)); });
    art.width = Math.round(L.W / 8); art.height = Math.round(L.H / 8);
    mask.width = Math.round(L.W / 16); mask.height = Math.round(L.H / 16);
    paintGlass();
    scenery = null;
    if (changed) {
      resetSheet();
      if (S.view === "refine") { tendGroups(); feelCursor(); }
    }
    draw();
  }

  /* The tube bends the picture: horizontal lines rise in the middle, 20
     units at the upper double line and nothing at the lower one (A-,
     rect_sc_00_12, rect_hc_00_22). */
  function bend(x, y) {
    const L = S.L, u = (x - L.W / 2) / (L.W / 2 - L.x0);
    return -24 * clamp((L.bottom - y) / (L.bottom - 150), 0, 1.1) * (1 - Math.min(1, u * u));
  }
  const unbend = (x, y) => y - bend(x, y - bend(x, y));

  function hline(x0, x1, y, w, color) {
    g.beginPath();
    const n = Math.max(2, Math.ceil((x1 - x0) / 60));
    for (let i = 0; i <= n; i++) {
      const x = mix(x0, x1, i / n);
      g.lineTo(x, y + bend(x, y));
    }
    g.lineWidth = w;
    g.strokeStyle = color || C.line;
    g.stroke();
  }
  function vline(x, y0, y1, w) {
    g.beginPath();
    g.moveTo(x, y0 + bend(x, y0));
    g.lineTo(x, y1 + bend(x, y1));
    g.lineWidth = w;
    g.strokeStyle = C.line;
    g.stroke();
  }
  function frame(x0, y0, x1, y1, w) {
    hline(x0 - w / 2, x1 + w / 2, y0, w);
    hline(x0 - w / 2, x1 + w / 2, y1, w);
    vline(x0, y0, y1, w);
    vline(x1, y0, y1, w);
  }
  function panel(x0, y0, x1, y1, color) {
    g.beginPath();
    for (let i = 0; i <= 16; i++) { const x = mix(x0, x1, i / 16); g.lineTo(x, y0 + bend(x, y0)); }
    for (let i = 16; i >= 0; i--) { const x = mix(x0, x1, i / 16); g.lineTo(x, y1 + bend(x, y1)); }
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }
  /* text by its cap height, centred or from the left, optionally squeezed */
  function text(s, x, y, o) {
    g.save();
    g.translate(x, y + bend(x, y));
    g.font = `${o.weight} ${o.size}px ${o.family || NAMES}`;
    g.textAlign = o.align || "left";
    g.textBaseline = "alphabetic";
    const w = g.measureText(s).width || 1;
    g.scale(o.width ? o.width / w : o.max && w > o.max ? o.max / w : 1, 1);
    if (o.outline) {
      g.lineJoin = "round";
      g.lineWidth = o.outline;
      g.strokeStyle = C.line;
      g.strokeText(s, 0, 0);
    }
    g.fillStyle = o.color || C.cyan;
    g.fillText(s, 0, 0);
    g.restore();
  }

  function tubePath(c, inset) {
    const L = S.L, x0 = 30 * L.x0 / 60 + inset, x1 = L.W - x0;
    const y0 = 44 + inset, y1 = L.H - 4 - inset, r = 140 - inset, bow = 22;
    c.beginPath();
    c.moveTo(x0 + r, y0 + bow * 0.5);
    c.quadraticCurveTo(L.W / 2, y0 - bow * 0.5, x1 - r, y0 + bow * 0.5);
    c.quadraticCurveTo(x1 - r * 0.12, y0 + r * 0.12, x1, y0 + r);
    c.lineTo(x1, y1 - r);
    c.quadraticCurveTo(x1 - r * 0.12, y1 - r * 0.12, x1 - r, y1 - bow * 0.5);
    c.quadraticCurveTo(L.W / 2, y1 + bow * 0.5, x0 + r, y1 - bow * 0.5);
    c.quadraticCurveTo(x0 + r * 0.12, y1 - r * 0.12, x0, y1 - r);
    c.lineTo(x0, y0 + r);
    c.quadraticCurveTo(x0 + r * 0.12, y0 + r * 0.12, x0 + r, y0 + bow * 0.5);
    c.closePath();
  }

  /* static glass: rim, blue-black field, teal halo behind the digits (A-) */
  let glassFor = null;
  function paintGlass() {
    const plain = S.view === "index";
    glassFor = plain;
    sheet.width = canvas.width; sheet.height = canvas.height;
    const c = sheet.getContext("2d"), L = S.L;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    tubePath(c, 0);
    const rim = c.createLinearGradient(0, 0, L.W, L.H);
    rim.addColorStop(0, "#12709a"); rim.addColorStop(0.45, "#07344f"); rim.addColorStop(1, "#1284a6");
    c.fillStyle = rim;
    c.fill();
    c.save();
    tubePath(c, 18 * L.x0 / 60);
    c.clip();
    c.fillStyle = C.bg;
    c.fillRect(0, 0, L.W, L.H);
    if (!plain) {
    const upper = c.createLinearGradient(0, 40, 0, L.top);
    upper.addColorStop(0, "#041a44"); upper.addColorStop(1, C.head);
    c.fillStyle = upper;
    c.fillRect(0, 0, L.W, L.top - 8);
    const lower = c.createLinearGradient(0, L.bottom, 0, L.H);
    lower.addColorStop(0, C.bg); lower.addColorStop(0.6, "#04203a"); lower.addColorStop(1, "#0a3560");
    c.fillStyle = lower;
    c.fillRect(0, L.bottom, L.W, L.H - L.bottom);
    }
    const halo = c.createRadialGradient(L.W / 2, (L.top + L.bottom) / 2, 60, L.W / 2, (L.top + L.bottom) / 2, L.W * 0.56);
    halo.addColorStop(0, "#083f5a"); halo.addColorStop(0.6, "#05354f"); halo.addColorStop(1, "#032845");
    c.fillStyle = halo;
    if (plain) c.fillRect(0, 0, L.W, L.H);
    else c.fillRect(L.x0, L.top - 22, L.x1 - L.x0, L.bottom - L.top + 22);
    c.restore();
  }

  function drawMark() {
    /* own mark: a sieve seen from above, a hexagon with its mesh */
    const { cx, cy, rx, ry } = S.L.mark;
    const hex = () => {
      g.beginPath();
      for (const [x, y] of [[-1, 0], [-0.62, -1], [0.62, -1], [1, 0], [0.62, 1], [-0.62, 1]]) {
        g.lineTo(cx + x * rx, cy + y * ry + bend(cx, cy));
      }
      g.closePath();
    };
    g.save();
    hex();
    g.fillStyle = C.head;
    g.fill();
    g.save();
    g.clip();
    g.lineWidth = 5;
    g.strokeStyle = C.line;
    g.beginPath();
    for (let i = -4; i <= 4; i++) {
      const x = cx + i * 46, y = cy + bend(cx, cy);
      g.moveTo(x - ry, y - ry); g.lineTo(x + ry, y + ry);
      g.moveTo(x + ry, y - ry); g.lineTo(x - ry, y + ry);
    }
    g.stroke();
    g.restore();
    hex();
    g.lineWidth = 8;
    g.strokeStyle = C.line;
    g.stroke();
    g.fillStyle = C.head;
    g.fillRect(cx - rx + 14, cy - 21 + bend(cx, cy), rx * 2 - 28, 44);
    text("GARBELL", cx, cy + 16, { size: 47, weight: 800, align: "center", width: 186 });
    g.restore();
  }

  function drawHeader() {
    const { x, y0, y1 } = S.L.head, end = S.L.mark.cx - S.L.mark.rx + 30;
    const pct = complete(), name = FILES[S.file];
    const right = S.L.mark.cx - S.L.mark.rx - 26, tight = S.L.W < 1000 ? 270 : 400;
    g.font = `700 51px ${NAMES}`;
    const room = S.L.W < 1000 ? 150 : 420;
    const nameEnd = x + 28 + Math.min(room, g.measureText(name).width || 1);
    if (pct > 0) {
      /* the header is a progress bar: stripes that widen to solid (A-, HC 0:22);
         its state between 0 and 100 is (I) */
      const from = nameEnd + 20, to = mix(from, end, pct / 100);
      const solid = Math.min(mix(from, end, 0.55), right - Math.min(tight, 375)), pitch = 26 * S.L.W / 1600;
      for (let a = from; a < to; a += pitch) {
        const w = Math.min(pitch, pitch * mix(0.12, 1, clamp((a - from) / (solid - from), 0, 1)));
        panel(a, y0, Math.min(to, a + w + 0.6), y1, C.line);
      }
    }
    hline(x - 4, end, y0, 8);
    hline(x - 4, end, y1, 8);
    vline(x, y0, y1, 8);
    text(name, x + 28, y1 - 18, { size: 51, weight: 700, max: room, outline: 3 });
    const label = pct + "% Complete";
    if (pct === 100) text(label, right, y1 - 17, { size: 47, weight: 400, align: "right", width: Math.min(tight, 375), color: C.ink });
    else text(label, right, y1 - 16, { size: 47, weight: 700, align: "right", width: pct < 10 ? Math.min(tight, 325) : Math.min(tight, 350), outline: 9, color: "#06283c" });
    drawMark();
  }

  function doubleLine(y) {
    hline(S.L.x0, S.L.x1, y - 6, 8);
    hline(S.L.x0, S.L.x1, y + 4, 9, C.soft);
  }

  function drawBoxes() {
    const L = S.L;
    L.boxes.forEach((b, i) => {
      const x0 = b.x, x1 = b.x + b.w, open = S.lids[i];
      if (open > 0) {
        /* the lid splits in two leaves hinged on the corners (A-, SC 0:56) */
        g.clearRect(x0 - 2, L.bottom - 13, b.w + 4, 28);
        hline(x0, x1, L.bottom - 9, 7);
        vline(x0, L.bottom - 9, L.boxY0, 7);
        vline(x1, L.bottom - 9, L.boxY0, 7);
        const len = Math.min(124, b.w * 0.53), a = Math.PI * 0.75 * smooth(open);
        for (const [hx, dir] of [[x0, 1], [x1, -1]]) {
          const ex = hx + dir * Math.cos(a) * len, ey = L.bottom - 9 - Math.sin(a) * len;
          g.beginPath();
          g.moveTo(hx, L.bottom - 9); g.lineTo(ex, ey); g.lineTo(ex, ey + 26); g.lineTo(hx, L.boxY0 - 1);
          g.closePath();
          g.fillStyle = "#03233a"; g.fill();
          g.lineWidth = 7; g.strokeStyle = C.cyan; g.lineJoin = "round"; g.stroke();
        }
      }
      frame(x0, L.boxY0, x1, L.boxY1, 7);
      text("0" + (i + 1), x0 + b.w / 2, L.boxY1 - 14, { size: 36, weight: 700, align: "center", family: DIGITS, outline: 2 });
      const pct = S.bins[i];
      if (pct) panel(x0, L.barY0, mix(x0, x1, pct / 100), L.barY1, C.line);
      frame(x0, L.barY0, x1, L.barY1, 7);
      const full = pct >= 34;      /* the figure lies on the filled part */
      text(pct + "%", x0 + 14, L.barY1 - 9, {
        size: 34, weight: full ? 500 : 700, family: DIGITS, color: full ? C.ink : C.cyan, outline: full ? 0 : 2,
      });
    });
    hline(L.x0 + 36, L.x1 - 36, L.ruleY, 7);
    const hex = (v) => "0x" + ((v % 0x1000000 + 0x1000000) % 0x1000000).toString(16).toUpperCase().padStart(6, "0");
    /* two hexadecimal values (A-); that they follow the sheet is (I) */
    text(`${hex(0x1a2c40 + S.file * 977 + Math.round(S.cam.c * 97))}\u2003:\u2003${hex(0x0b7e15 + Math.round(S.cam.r * 97))}`,
      L.W / 2 + 10, L.hexY, { size: 40, weight: 700, outline: 2, align: "center", family: DIGITS, width: Math.min(513, L.W * 0.7) });
  }

  function digit(n, x, y, k, alpha) {
    const s = S.pitch * DIGIT * k;
    g.font = `${k > 1.35 ? 600 : 700} ${s.toFixed(1)}px ${DIGITS}`;
    g.globalAlpha = alpha;
    const by = y + bend(x, y) + s * 0.35;
    g.fillText(n, x, by);
    if (k < 1.35) { g.lineWidth = s * 0.06; g.strokeText(n, x, by); }  /* the small ones look heavier (A-) */
  }

  function drawGrid() {
    const L = S.L, v = visible(), hot = new Map();
    for (const q of S.groups) for (const e of q.cells) hot.set(key(e.c, e.r), q);
    g.save();
    g.beginPath();
    for (let i = 0; i <= 24; i++) { const x = mix(L.x0, L.x1, i / 24); g.lineTo(x, L.top + bend(x, L.top)); }
    g.lineTo(L.x1, L.bottom); g.lineTo(L.x0, L.bottom);
    g.clip();
    g.fillStyle = g.strokeStyle = C.cyan;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    for (let r = v.r0; r <= v.r1; r++) {
      for (let c = v.c0; c <= v.c1; c++) {
        let alpha = 1;
        const hole = S.holes.get(key(c, r));
        if (hole && S.t < hole.until + 600) {
          if (S.t < hole.until) continue;
          alpha = (S.t - hole.until) / 600;
        }
        const q = hot.get(key(c, r));
        const [dx, dy] = drift(c, r, q ? 0.7 * (1 - q.heat) : 0);  /* restless groups: the cue (I) */
        const calm = q ? 1 - 0.7 * q.heat : 1;
        const k = 1 + Math.max(lens(c, r), q ? GROUP * smooth(q.heat) : 0);
        digit(digitAt(c, r), cellX(c) + dx * calm, cellY(r) + dy * calm, k, alpha);
      }
    }
    if (S.drop) drawFall();
    g.restore();
  }

  function drawFall() {
    const d = S.drop, L = S.L, box = L.boxes[d.bin];
    const tx = box.x + box.w / 2, low = Math.max(...d.cells.map((q) => q.y));
    const place = (q, t) => {
      /* the lowest digits leave first and all funnel into the box (A-) */
      const k = clamp((t - T.lids - (low - q.y) * 0.5) / (T.fall - 260), 0, 1);
      const sway = Math.sin(k * Math.PI) * 26;
      return [mix(q.x, tx + (q.x - tx) * 0.12, smooth(Math.min(1, k * 1.25))) - sway, mix(q.y, L.bottom + 60, k * k)];
    };
    const t = S.t - d.at;
    for (const q of d.cells) {
      for (let e = 4; e >= 0; e--) {
        const [x, y] = place(q, t - e * 34);
        if (y < L.bottom + 40) digit(q.n, x, y, 1 + GROUP, e ? 0.3 - e * 0.05 : 1);
      }
    }
  }

  function drawCursor() {
    /* small hollow triangle (A-, CH 1:53) */
    const { x, y } = S.cursor, by = y + bend(x, y);
    g.beginPath();
    g.moveTo(x, by); g.lineTo(x + 8, by + 42); g.lineTo(x + 33, by + 25);
    g.closePath();
    g.fillStyle = "#04283f"; g.fill();
    g.lineWidth = 7; g.lineJoin = "miter"; g.strokeStyle = C.cyan; g.stroke();
  }

  function drawPopup() {
    const p = S.L.popup, k = clamp((S.t - S.popupAt) / T.popup, 0, 1);
    const from = { x: S.cursor.x, y: S.cursor.y };
    const at = (q) => {
      const e = Math.max(0.04, smooth(clamp(q, 0, 1)));
      const cx = mix(from.x, (p.x0 + p.x1) / 2, e), cy = mix(from.y, (p.y0 + p.y1) / 2, e);
      const w = (p.x1 - p.x0) / 2 * e, h = (p.y1 - p.y0) / 2 * e;
      return [cx - w, cy - h, cx + w, cy + h, e];
    };
    const [x0, y0, x1, y1, e] = at(k);
    panel(x0, y0, x1, y1, "#04344e");
    if (k < 1) {   /* phosphor trail of the growing frame (A-, HC 0:06) */
      for (const lag of [0.16, 0.08]) {
        const [a, b, c, d, f] = at(k - lag);
        g.globalAlpha = 0.35;
        frame(a, b, c, d, 9 * f);
      }
      g.globalAlpha = 1;
    }
    frame(x0 + 5 * e, y0 + 5 * e, x1 - 5 * e, y1 - 5 * e, 9 * e);
    frame(x0 + 17 * e, y0 + 17 * e, x1 - 17 * e, y1 - 17 * e, 8 * e);
    text("100%", mix(x0, x1, 0.5), mix(y0, y1, 0.645), {
      size: 166 * e, weight: 500, align: "center", family: DIGITS, width: 552 * e,
    });
  }

  /* ---- the card index (A-, CO 1:56–2:05). In the clip it floats over the
     scene; showing it inside the tube to choose a file is (I). ---- */
  function drawIndex() {
    const L = S.L, w = Math.min(640, L.W * 0.62), h = w * 0.617, r = w * 0.035;
    const cx = L.W / 2, hinge = L.H * 0.525, gap = w * 0.028;
    const x0 = cx - w / 2;
    const f = S.flip, p = f ? smooth(clamp((S.t - f.at) / T.flip, 0, 1)) : 0;
    g.lineWidth = w * 0.017;
    g.strokeStyle = C.line;
    g.lineJoin = "round";
    const leaf = (sy, i, body) => {       /* sy 1: above the hinge, -1: folded below */
      g.save();
      g.translate(0, hinge);
      g.scale(1, sy);
      g.beginPath();
      g.roundRect(x0, -gap - h, w, h, r);
      if (body) { g.fillStyle = "#04263c"; g.fill(); }
      g.stroke();
      if (i != null) {
        const slot = x0 + w * (0.1 + 0.14 * (i % 5));   /* tabs step sideways */
        g.beginPath();
        g.roundRect(slot, -gap - h - w * 0.1, w * 0.23, w * 0.11, [w * 0.045, w * 0.045, 0, 0]);
        g.fillStyle = C.line;
        g.fill();
        g.fillStyle = "#04263c";
        g.font = `700 ${w * 0.075}px ${NAMES}`;
        g.textAlign = "center";
        g.fillText(FILES[i][0], slot + w * 0.115, -gap - h - w * 0.02);
        g.font = `300 ${w * 0.185}px ${NAMES}`;
        g.fillStyle = C.cyan;
        const tw = g.measureText(FILES[i]).width || 1;
        const s = Math.min(1, w * 0.84 / tw);
        g.translate(cx, -gap - h * 0.47);
        g.save();
        g.scale(s, 1);
        g.fillText(FILES[i], 0, 0);
        g.restore();
        if (S.finished.has(i)) {
          g.font = `500 ${w * 0.07}px ${DIGITS}`;
          g.fillText("100%", 0, h * 0.24);
        }
      }
      g.restore();
    };
    /* the open card squashes towards the rings and uncovers the next one
       (A-, CO 1:57); below them its back is blank */
    const top = f ? (f.dir > 0 ? f.to : f.from) : S.file;
    const moving = f && (f.dir > 0 ? f.from : f.to);
    const turn = f && f.dir < 0 ? 1 - p : p;
    leaf(-1, null, true);
    leaf(1, top, true);
    if (f) {
      const c = Math.cos(turn * Math.PI);
      leaf(Math.abs(c) < 0.02 ? 0.02 : c, c > 0 ? moving : null, true);
    }
    /* the two rings */
    for (const k of [0.252, 0.748]) {
      g.beginPath();
      g.roundRect(x0 + w * k - w * 0.024, hinge - w * 0.124, w * 0.048, w * 0.248, w * 0.024);
      g.fillStyle = C.cyan;
      g.fill();
    }
    /* edges of the other cards, seen as rungs that close up at the ends */
    for (const left of [x0 - w * 0.157, x0 + w * 1.047]) {
      for (let i = 0; i < 9; i++) {
        const a = ((i + (f ? f.dir * p : 0) + 9) % 9) / 8 * 2 - 1;
        const y = hinge + Math.sin(a * 1.25) / Math.sin(1.25) * w * 0.235;
        g.fillStyle = a < -0.6 ? C.line : C.soft;
        g.fillRect(left, y - w * 0.011, w * 0.11, w * (a < -0.6 ? 0.026 : 0.017));
      }
    }
  }

  /* ================= the reward: own pastel animation ================= */

  /* Palette measured on HC 0:28 and 1:20 (A-); mountain, heron and staging
     are the tribute's own (I): the series shows its founder. */
  const SKY = [[0, 239, 119, 111], [0.14, 250, 200, 160], [0.34, 249, 234, 212],
    [0.52, 228, 196, 205], [0.68, 188, 232, 250], [1, 239, 244, 250]];
  const rgb = (a) => `rgba(${a[0] | 0},${a[1] | 0},${a[2] | 0},${a[3] === undefined ? 1 : a[3].toFixed(2)})`;
  const blend = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  function noise(x, y, s) {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
    return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v);
  }
  const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15;

  let scenery = null;
  function paintScenery() {
    const w = art.width, h = art.height;
    const plane = (paint, pw = w, ph = h) => {
      const c = layer();
      c.width = pw; c.height = ph;
      const q = c.getContext("2d");
      for (let y = 0; y < ph; y++) {
        for (let x = 0; x < pw; x++) {
          const col = paint(x / h, y / h, x, y);
          if (col) { q.fillStyle = rgb(col); q.fillRect(x, y, 1, 1); }
        }
      }
      return c;
    };
    const sky = plane((x, y) => {
      const v = clamp(y + (noise(x * 2, y * 22, 40) - 0.5) * 0.09, 0, 1);
      const i = Math.max(1, SKY.findIndex((s) => s[0] >= v));
      const a = SKY[i - 1], b = SKY[i];
      return blend(a.slice(1), b.slice(1), (v - a[0]) / (b[0] - a[0]));
    });
    /* cumulus: a union of discs, lit on top, dissolving at the foot */
    const cloud = (puffs, foot, s) => plane((x, y) => {
      let top = null, inside = 0;
      for (const [cx, cy, r] of puffs) {
        const dx = (x - cx) / r + (noise(x * 18, y * 18, s) - 0.5) * 0.3;
        if (Math.abs(dx) < 1) { inside = Math.max(inside, 1 - Math.abs(dx)); const v = cy - r * Math.sqrt(1 - dx * dx) * 0.8; if (top === null || v < top) top = v; }
      }
      if (top === null || y < top) return null;
      const d = (y - top) / (foot - top) + (noise(x * 6, y * 20, s + 3) - 0.5) * 0.4;
      if (d > 1) return null;
      return [...blend([253, 251, 254], [238, 196, 205], clamp(d * 1.5, 0, 1)), clamp((1 - d) * 2.2, 0, 1) * mix(1, clamp(inside * 5, 0, 1), clamp(d * 4, 0, 1))];
    });
    const ridge = (base, rise, lit, dark, s) => plane((x, y) => {
      const crest = base - rise * fbm(x * 2.3, 0, s) - 0.05 * noise(x * 15, 3, s);
      if (y < crest) return null;
      const streak = fbm(x * 9 + (y - crest) * 4, (y - crest) * 1.6, s + 5);
      const snow = clamp(1 - (y - crest) * 14 + (streak - 0.5) * 2, 0, 1) * 0.6;
      return blend(blend(lit, dark, clamp(streak * 1.7 - 0.35, 0, 1)), [205, 214, 238], snow);
    });
    /* the summit: a long lit left slope, a steep right face, streaks that
       run down from the top */
    const ax = w / h * 0.6;
    const peak = plane((x, y, px, py) => {
      const e = y - 0.05;
      if (e < 0) return null;
      const d = x - ax - 0.035 + 0.05 * Math.sin(e * 9) * e;
      const rough = (noise(y * 24, 2, d < 0 ? 60 : 61) - 0.5) * 0.04 * Math.min(1, e * 12);
      const half = d < 0 ? 0.16 * Math.sqrt(e) + 0.52 * e + 0.02 : 0.015 + 0.34 * Math.max(0, e - 0.03) ** 0.7;
      if (Math.abs(d) > half + rough) return null;
      const fan = d / (0.1 + e * 0.75);          /* constant along a streak */
      const lane = fbm(fan * 4 + 20 + e * 1.2, e * 2.2, 62), fine = noise(fan * 16 + 40, e * 5, 64);
      const seam = clamp((fan - 0.04 + (noise(e * 9, 5, 65) - 0.5) * 0.35) * 5, 0, 1);
      const face = blend(blend([232, 160, 178], [186, 134, 192], clamp(lane * 2 - 0.45, 0, 1)),
        blend([226, 234, 249], [160, 146, 188], clamp(lane * 2.2 - 0.6, 0, 1)), seam);
      const red = clamp((fbm(fan * 3.2 + 60, e * 1.7, 66) - 0.52) * 7, 0, 1) * mix(0.85, 0.55, seam);
      const snow = clamp((fbm(fan * 4.6 + 90, e * 1.4, 68) - 0.56) * 8, 0, 1) * 0.8;
      const col = blend(blend(face, [196, 76, 116], red * clamp(e * 4, 0, 1)), [242, 240, 250], snow);
      const grain = (fine - 0.5) * 26 + (hash(px, py, 9) - 0.5) * 14;
      return col.map((v) => clamp(v + grain, 0, 255));
    }, w, Math.round(h * 1.2));
    const wide = w / h;
    scenery = {
      sky, peak, ax,
      far: cloud([[0.1, 0.44, 0.1], [0.22, 0.4, 0.09], [0.34, 0.45, 0.1], [0.47, 0.47, 0.07],
        [wide - 0.02, 0.42, 0.13], [wide - 0.16, 0.48, 0.08]], 0.62, 21),
      low: cloud([[0, 0.86, 0.16], [0.17, 0.92, 0.12], [0.34, 0.9, 0.1], [0.52, 0.95, 0.13], [0.7, 0.92, 0.1],
        [0.86, 0.94, 0.12], [1.04, 0.88, 0.14], [1.24, 0.9, 0.14]], 1.15, 27),
      ridges: [ridge(0.78, 0.3, [205, 140, 184], [148, 110, 160], 31),
        ridge(0.95, 0.46, [205, 104, 148], [128, 72, 124], 33),
        ridge(1.1, 0.62, [214, 87, 127], [122, 56, 98], 37)],
    };
  }

  /* own sprite, 1 = body, 2 = light */
  const HERON = {
    stand: ["....11..", "...12111", "...11...", "....1...", "...11...", "..111...", ".11121..",
      "111211..", "11111...", ".111....", "...1....", "...1....", "...1....", "..11...."],
    up: ["............1....", "...........11....", ".........1111....", ".......11111.....", "......11111......",
      ".11..111111......", "12111111111112111", ".......1111......"],
    down: [".11..............", "12111111111112111", "......111111.....", ".......11111.....", "........11111....",
      "..........111....", "...........11....", "............1...."],
  };
  function sprite(q, rows, x, y, s) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === ".") return;
      q.fillStyle = ch === "1" ? "#1b2f52" : "#8fa6c4";
      q.fillRect(Math.round(x + i * s), Math.round(y + j * s), Math.ceil(s), Math.ceil(s));
    }));
  }

  /* climb 0–6 s, heron 6–10 s, flight 10–16 s, then an empty sky (I; the
     order landscape -> summit -> figure -> flight -> empty sky is A-) */
  function drawArt(ms) {
    if (!scenery) paintScenery();
    const q = art.getContext("2d"), w = art.width, h = art.height;
    const climb = smooth(clamp(ms / 6000, 0, 1)), a = scenery;
    q.globalAlpha = 1;
    q.imageSmoothingEnabled = false;
    q.drawImage(a.sky, 0, 0);
    q.drawImage(a.far, 0, Math.round(mix(-0.1, 0.02, climb) * h));
    q.drawImage(a.ridges[0], 0, Math.round(climb * 0.16 * h));
    const py = Math.round(mix(0.62, 0.2, climb) * h);
    q.drawImage(a.ridges[1], 0, Math.round(climb * 0.42 * h));
    q.drawImage(a.peak, 0, py);
    q.drawImage(a.low, 0, Math.round(mix(0.02, 0.1, climb) * h));
    q.drawImage(a.ridges[2], 0, Math.round(climb * 0.95 * h));
    const hx = a.ax * h, hy = py + 0.05 * h - 13;
    if (ms >= 5200 && ms < 10000) sprite(q, HERON.stand, hx, hy, 1);
    if (ms >= 7000 && ms < 10000) {
      q.fillStyle = "#c23a48";
      q.font = `700 ${Math.round(h * 0.062)}px ${DIGITS}`;
      q.textAlign = "left";
      q.fillText("100%", Math.round(hx - h * 0.33), Math.round(hy + 4));
    }
    if (ms >= 10000 && ms < 16000) {
      const k = (ms - 10000) / 6000;
      const x = hx + Math.sin(k * 5.2) * h * 0.3 - k * h * 0.35, y = hy - Math.sin(k * Math.PI) * h * 0.13 + k * h * 0.3;
      sprite(q, Math.floor(ms / 260) % 2 ? HERON.up : HERON.down, x, y, mix(1.35, 0.5, k));
    }
  }

  function drawReward() {
    const t = S.t - S.rewardAt;
    drawArt(S.reduced ? 7600 : Math.max(0, t - T.dissolve * 0.6));
    const k = S.reduced ? 1 : t / T.dissolve;
    if (k < 1) {
      /* the screen breaks into blocks from the middle outwards (A-, HC 0:22) */
      drawRefine(true);
      composite();
      const m = mask.getContext("2d"), w = mask.width, h = mask.height;
      m.clearRect(0, 0, w, h);
      m.fillStyle = "#000";
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const d = Math.hypot(x / w - 0.5, (y / h - 0.42) * 0.8) / 0.62;
          const n = hash(x >> 1, y >> 1, 71) * 0.24 + hash(x, y, 72) * 0.1 + noise(x / 7, y / 7, 73) * 0.3;
          if (d * 0.5 + n < k * 1.15) m.fillRect(x, y, 1, 1);
        }
      }
    }
    main.save();
    main.setTransform(scale, 0, 0, scale, 0, 0);
    tubePath(main, 18 * S.L.x0 / 60);
    main.clip();
    main.imageSmoothingEnabled = false;
    if (k < 1) {
      const c = phos.getContext("2d");
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.imageSmoothingEnabled = false;
      c.globalCompositeOperation = "copy";
      c.drawImage(mask, 0, 0, phos.width, phos.height);
      c.globalCompositeOperation = "source-in";
      c.drawImage(art, 0, 0, phos.width, phos.height);
      c.globalCompositeOperation = "source-over";
      main.drawImage(phos, 0, 0, S.L.W, S.L.H);
    } else {
      main.drawImage(sheet, 0, 0, S.L.W, S.L.H);
      main.drawImage(art, 0, 0, S.L.W, S.L.H);
    }
    main.restore();
    if (k >= 1) {
      /* the lit picture tints the rim (A-) */
      main.save();
      main.setTransform(scale, 0, 0, scale, 0, 0);
      tubePath(main, 9 * S.L.x0 / 60);
      main.lineWidth = 18 * S.L.x0 / 60;
      const rim = main.createLinearGradient(0, 0, 0, S.L.H);
      rim.addColorStop(0, "#8a4a58"); rim.addColorStop(0.5, "#3a3568"); rim.addColorStop(1, "#174a78");
      main.strokeStyle = rim;
      main.stroke();
      main.restore();
    }
  }

  function begin() {
    g = phos.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.clearRect(0, 0, phos.width, phos.height);
    g.setTransform(scale, 0, 0, scale, 0, 0);
  }

  /* glass + phosphor + a cheap bloom (small copy, stretched, added) */
  function composite() {
    if (glassFor !== (S.view === "index")) paintGlass();
    /* halve in steps: one big reduction would skip strokes */
    let from = phos;
    for (const l of blurs) {
      const b = l.getContext("2d");
      b.clearRect(0, 0, l.width, l.height);
      b.drawImage(from, 0, 0, l.width, l.height);
      from = l;
    }
    main.setTransform(1, 0, 0, 1, 0, 0);
    main.clearRect(0, 0, canvas.width, canvas.height);
    main.drawImage(sheet, 0, 0);
    main.globalCompositeOperation = "lighter";
    main.globalAlpha = 0.7;
    main.imageSmoothingEnabled = true;
    main.drawImage(blurs[2], 0, 0, canvas.width, canvas.height);
    main.globalAlpha = 1;
    main.globalCompositeOperation = "source-over";
    main.drawImage(phos, 0, 0);
    /* scan lines, visible inside the strokes (A-, CO 1:15) */
    const gap = Math.max(3, Math.round(5 * scale));
    main.globalCompositeOperation = "source-atop";
    main.fillStyle = "rgba(0,20,40,.13)";
    for (let y = 0; y < canvas.height; y += gap) main.fillRect(0, y, canvas.width, Math.max(1, gap / 3));
    main.globalCompositeOperation = "source-over";
  }

  function drawRefine(finished) {
    begin();
    drawGrid();
    doubleLine(S.L.top);
    doubleLine(S.L.bottom);
    drawHeader();
    drawBoxes();
    if (finished) drawPopup(); else drawCursor();
  }

  function draw() {
    if (S.view === "reward") { drawReward(); return; }
    if (S.view === "index") { begin(); drawIndex(); } else drawRefine(S.view === "done");
    composite();
  }

  /* ================= chrome, input ================= */

  let said = "";
  function say(s) { if (s !== said) { said = s; $("live").textContent = s; } }

  const HELP = {
    index: "↑ ↓ or wheel turn the cards · Enter or click opens the file",
    refine: "Move over the restless digits · click or Enter sends the group to its box · arrows move the cursor, N next group, + − zoom, drag moves the sheet",
    done: "Enter or click to continue",
    reward: "Enter or click returns to the files",
  };
  const OK = { index: "open file", refine: "send to box", done: "continue", reward: "back to files" };
  function chrome() {
    document.body.className = "view-" + S.view;
    for (const v of ["index", "refine", "done", "reward"]) {
      $("tab-" + v).setAttribute("aria-pressed", String(v === S.view));
    }
    $("help").textContent = HELP[S.view];
    $("padOk").textContent = OK[S.view];
  }

  function tab(view) {
    if (view === "refine" && (S.opened !== S.file || complete() === 100)) openFile(S.file);
    else setView(view);
  }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const fn = { F1: "index", F2: "refine", F3: "done", F4: "reward" }[e.key];
    if (fn) { e.preventDefault(); tab(fn); return; }
    if (e.key === "Escape") { setView("index"); return; }
    /* a focused button or link keeps its own keys */
    if (e.target && /^(A|BUTTON)$/.test(e.target.tagName)) return;
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (e.key === "Enter" || e.key === " ") { if (!e.repeat) accept(); }
    else if (arrow && S.view === "index") flipTo(arrow[0] + arrow[1]);
    else if (arrow && S.view === "refine") {
      const d = S.pitch * (e.shiftKey ? 2 : 0.5);
      moveCursor(S.cursor.x + arrow[0] * d, S.cursor.y + arrow[1] * d);
      draw();
    } else if (S.view === "refine" && /^n$/i.test(e.key)) nextGroup();
    else if (e.key === "+" || e.key === "=") zoom(1);
    else if (e.key === "-") zoom(-1);
    else return;
    e.preventDefault();
  }

  function toPlane(e) {
    const b = canvas.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width * S.L.W, y = (e.clientY - b.top) / b.height * S.L.H;
    return { x, y: unbend(x, y) };
  }
  const inGrid = (p) => p.x > S.L.x0 && p.x < S.L.x1 && p.y > S.L.top && p.y < S.L.bottom;

  let press = null;
  function onDown(e) {
    const p = toPlane(e);
    press = { ...p, last: p, moved: false };
    if (canvas.setPointerCapture && e.pointerId != null) canvas.setPointerCapture(e.pointerId);
    if (S.view === "refine" && inGrid(p)) { moveCursor(p.x, p.y); draw(); }
  }
  function onMove(e) {
    const p = toPlane(e);
    if (press) {
      if (Math.hypot(p.x - press.x, p.y - press.y) > 24) press.moved = true;
      if (press.moved && S.view === "refine" && !S.drop) {
        pan((press.last.x - p.x) / S.pitch, (press.last.y - p.y) / S.pitch);
      }
      press.last = p;
    }
    if (S.view === "refine" && inGrid(p)) { moveCursor(p.x, p.y); if (S.reduced) draw(); }
  }
  function onUp(e) {
    if (!press) return;
    const p = toPlane(e), { moved, y } = press;
    press = null;
    if (S.view === "index" && moved) { flipTo(p.y > y ? 1 : -1); return; }
    if (moved || (S.view === "refine" && !inGrid(p))) return;
    accept();
  }

  let wheelAt = -1e9;
  function onWheel(e) {
    if (S.view !== "index" && S.view !== "refine") return;
    e.preventDefault();
    if (!e.deltaY || e.timeStamp - wheelAt < 160) return;
    wheelAt = e.timeStamp;
    if (S.view === "index") flipTo(e.deltaY > 0 ? 1 : -1);
    else zoom(e.deltaY > 0 ? -1 : 1);
  }

  window.addEventListener("keydown", onKey);
  window.addEventListener("resize", size);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", () => { press = null; });
  canvas.addEventListener("wheel", onWheel, { passive: false });
  for (const v of ["index", "refine", "done", "reward"]) $("tab-" + v).addEventListener("click", () => tab(v));
  $("padPrev").addEventListener("click", () => flipTo(-1));
  $("padNext").addEventListener("click", () => flipTo(1));
  $("padOut").addEventListener("click", () => zoom(-1));
  $("padIn").addEventListener("click", () => zoom(1));
  $("padGroup").addEventListener("click", nextGroup);
  $("padOk").addEventListener("click", accept);

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  S.reduced = motion.matches;
  motion.addEventListener("change", () => { S.reduced = motion.matches; loop(); draw(); });

  /* With reduced motion nothing runs between events. */
  let running = false, last = 0;
  function loop() {
    if (running || S.reduced) return;
    running = true;
    last = 0;
    requestAnimationFrame(tick);
  }
  function tick(now) {
    if (S.reduced || api.frozen) { running = false; return; }
    step(last ? Math.min(100, now - last) : 0);
    last = now;
    draw();
    requestAnimationFrame(tick);
  }

  /* inspection hooks for test.js and capture.js, not the system's */
  const api = {
    state: S, FILES, T, WIDE, NARROW, frozen: false,
    step, draw, setView, openFile, sendGroup, nextGroup, zoom, moveCursor,
    complete, digitAt, cellX, cellY, size, lens, bend, unbend,
  };
  window.GARBELL = api;

  resetSheet();
  S.seed = 101 + S.file * 17;
  chrome();
  size();
  loop();
  if (document.fonts) {
    Promise.all([document.fonts.load('700 20px "MDR Digits"'), document.fonts.load('700 20px "MDR Names"')])
      .then(() => { size(); });
  }
})();
