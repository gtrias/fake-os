"use strict";
/* TRIAD — tribute to the MAGI screens of Neon Genesis Evangelion (1995).
   Names, kanji and texts are the tribute's own; positions, proportions and
   colours are measured on the frames of refs/eva-magi/ after correcting
   their perspective (docs/eva-magi.md explains how).
   Units: S1 uses the corrected sheet (left panel = 595 x 479 units);
   S2, S3 and S4 use the pixels of the 1440 x 1080 frames. */
(() => {
  const { GLYPHS, BREACH, CIRCUIT, STRIPES } = window.TRIAD_SHAPES;
  const REDUCED = !!(window.matchMedia
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const $ = (id) => document.getElementById(id);

  /* ================= SVG helpers ================= */
  const NS = "http://www.w3.org/2000/svg";
  function el(parent, name, attrs = {}, text) {
    const node = document.createElementNS(NS, name);
    for (const k of Object.keys(attrs)) node.setAttribute(k, attrs[k]);
    if (text != null) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }
  function svgRoot(parent, viewBox, cls, label) {
    return el(parent, "svg", { viewBox, class: cls, role: "img", "aria-label": label });
  }
  const poly = (parent, points, fill, cls = "") =>
    el(parent, "polygon", { points: points.join(" "), fill, class: cls });
  const box = (parent, x, y, w, h, attrs) =>
    el(parent, "rect", { x, y, width: w, height: h, ...attrs });

  /* Text forced into a measured box: the capitals run from `top` to `base`
     and the line from x0 to x1. The series squeezes its Helvetica the same
     mechanical way (dossier, tag C). Capital height of Helvetica: .716 em. */
  function fit(parent, str, x0, x1, top, base, attrs = {}) {
    const serif = /serif/.test(attrs.class || "") && !/sans/.test(attrs.class);
    return el(parent, "text", {
      class: "sans", x: x0, y: base,
      "font-size": ((base - top) / (serif ? 0.66 : 0.716)).toFixed(1),
      textLength: x1 - x0, lengthAdjust: "spacingAndGlyphs", ...attrs,
    }, str);
  }
  /* One letter per cell, like the data lines at the top left; `wide` is the
     horizontal stretch of the letters. */
  function cells(parent, str, first, pitch, top, base, wide, cls) {
    return el(parent, "text", {
      class: "sans " + cls, y: base, "text-anchor": "middle", "font-weight": 700,
      "font-size": ((base - top) / 0.716).toFixed(1), transform: `scale(${wide} 1)`,
      x: Array.from({ length: 16 }, (_, i) => ((first + i * pitch) / wide).toFixed(1)).join(" "),
    }, str);
  }
  function glyph(parent, ch, x0, x1, y0, y1, attrs = {}) {
    const [w, h, d] = GLYPHS[ch];
    return el(parent, "path", {
      d, transform: `translate(${x0} ${y0}) scale(${((x1 - x0) / w).toFixed(4)} ${((y1 - y0) / h).toFixed(4)})`,
      ...attrs,
    });
  }
  function doubleRule(parent, x0, x1, y, h, gap) {
    box(parent, x0, y, x1 - x0, h, { class: "rule" });
    box(parent, x0, y + gap, x1 - x0, h, { class: "rule" });
  }
  /* The status box holds one word per state; only one is shown. */
  function statusBox(parent, x0, x1, y0, y1, inset, words, glyphBox) {
    const g = el(parent, "g", { class: "status-box" });
    box(g, x0, y0, x1 - x0, y1 - y0, {});
    box(g, x0 + inset, y0 + inset, x1 - x0 - 2 * inset, y1 - y0 - 2 * inset, {});
    const [gx0, gx1, gy0, gy1] = glyphBox;
    const parts = {};
    for (const key of Object.keys(words)) {
      const word = words[key];
      const w = el(g, "g");
      const step = (gx1 - gx0) / word.length;
      Array.from(word).forEach((ch, i) =>
        glyph(w, ch, gx0 + i * step + step * 0.05, gx0 + (i + 1) * step - step * 0.05, gy0, gy1));
      parts[key] = w;
    }
    return {
      node: g,
      set(key, tone) {
        for (const k of Object.keys(parts)) parts[k].setAttribute("visibility", k === key ? "inherit" : "hidden");
        g.setAttribute("class", "status-box " + (key ? tone : "off"));
      },
    };
  }

  /* ================= S1. Council ================= */
  const SAGES = {
    1: { name: "MERIDIAN", points: [[1047, 567], [1400, 567], [1400, 1046], [798.7, 1046], [798.7, 791]],
      label: [850, 1275, 1300, 1330, 1355, 801, 868], origin: [800, 960] },
    2: { name: "ASTROLABE", points: [[441, 0], [958.5, 0], [958.5, 548], [804, 694], [594, 694], [441, 548]],
      label: [452, 862, 887, 910, 943, 395, 474], origin: [600, 690] },
    3: { name: "VESPER", points: [[0, 567], [354.6, 567], [595.4, 791], [595.4, 1046], [0, 1046]],
      label: [102, 431, 456, 480, 517, 798, 868], origin: [0, 1046] },
  };
  const WORDS = { talk: "協議中", no: "却下", yes: "承認" };

  /* Camera positions of the series: plane -> frame homographies recovered
     while correcting in_02_02 (wide) and vz_00_02 (close). */
  const SHEET = { x: -160, y: -240, w: 1720, h: 1480 };
  const CAMERAS = {
    flat: null,
    wide: [[1.1175106, -0.1278012, 142.92222], [0.2951323, 0.8028698, -66.9012271], [0.0001505, -0.0001065, 1]],
    close: [[2.3057723, -0.2854987, 288.1140938], [0.5108108, 1.7530189, -992.2391785], [0.0001473, -0.0001066, 1]],
  };

  const s1 = {
    phase: "idle",      /* idle | voting | ruled | breach | cornered | recovery */
    caseNo: 214,
    vote: { 1: false, 2: false, 3: false },     /* true = in favour */
    tone: { 1: "mint", 2: "mint", 3: "mint" },  /* mint | blue | red */
    camera: "flat",
    timers: [],
    panels: {},
  };

  const s1Svg = svgRoot($("s1Screen"), `${SHEET.x} ${SHEET.y} ${SHEET.w} ${SHEET.h}`, "council",
    "Council sheet: ASTROLABE 2 at the top, VESPER 3 at the left and MERIDIAN 1 at the right, joined around the word TRIAD");
  const s1Texts = {};
  let s1Status;

  function buildCouncil() {
    /* double frame of the sheet; the right side is the mirror of the left (I) */
    box(s1Svg, -56, -115, 1512, 1249, { class: "sheet-line" });
    box(s1Svg, -88, -195, 1576, 1385, { class: "sheet-line" });

    doubleRule(s1Svg, -48, 435, 3, 10, 20);
    doubleRule(s1Svg, -48, 435, 206, 10, 19);
    doubleRule(s1Svg, 966, 1448, 3, 10, 20);
    doubleRule(s1Svg, 966, 1448, 206, 10, 19);
    const ink = { class: "ink-council" };
    glyph(s1Svg, "議", -4, 174, 46, 194, ink);
    glyph(s1Svg, "題", 213, 389, 46, 194, ink);
    glyph(s1Svg, "裁", 1007, 1181, 46, 194, ink);
    glyph(s1Svg, "定", 1222, 1396, 46, 194, ink);

    s1Texts.code = fit(s1Svg, "", -6, 360, 242, 311, { class: "sans ink-council", stroke: "#e8701f", "stroke-width": 2 });
    s1Texts.lines = [342, 387, 432, 477].map((top) => cells(s1Svg, "", 74, 25.9, top - 2, top + 23, 1.08, "ink-council"));

    /* connectors, square to the cuts they join */
    el(s1Svg, "path", { class: "link", d: "M470,694 L538,620 M929,694 L861,620 M590,875 H804" });
    fit(s1Svg, "TRIAD", 606, 787, 724, 781, { class: "serif ink-council" });

    const defs = el(s1Svg, "defs");
    for (const n of [2, 3, 1]) {
      const sage = SAGES[n];
      const g = el(s1Svg, "g", { class: "panel hit" });
      const clip = el(defs, "clipPath", { id: "clip" + n });
      const pts = sage.points.join(" ");
      el(clip, "polygon", { points: pts });
      el(g, "polygon", { points: pts, class: "base" });
      const blocks = el(g, "g", { class: "cells", "clip-path": `url(#clip${n})` });
      const layer = {
        edge: el(blocks, "path", { class: "edge" }),
        fill: el(blocks, "path", { class: "fill" }),
        void: el(blocks, "path", { class: "void" }),
        cuts: el(blocks, "path", { class: "cuts" }),
      };
      const [x0, x1, dot, d0, d1, top, base] = sage.label;
      const name = el(g, "g", { class: "name" });
      fit(name, sage.name, x0, x1, top, base, { "letter-spacing": 7 });
      el(name, "circle", { cx: dot, cy: (top + base) / 2 + 2, r: 8 });
      fit(name, String(n), d0, d1, top, base);
      el(g, "polygon", { points: pts, class: "panel-outline" });
      g.addEventListener("click", () => toggleVote(n));
      s1.panels[n] = { g, layer, lit: true, taken: [] };
    }
    s1Status = statusBox(s1Svg, 1090, 1394, 358, 516, 20, WORDS, [1140, 1346, 388, 486]);
  }

  function s1Caption(text) { $("s1Status").textContent = text; }
  function drawData() {
    s1Texts.code.textContent = `CASE : ${s1.caseNo}`;
    const breach = ["breach", "cornered", "recovery"].includes(s1.phase);
    const rows = ["UNIT:TRIAD_SYS", `EXTENT:${breach ? 6144 : 4096}`, "LIVE_MODE:OFF", "WEIGHT:AAA"];
    s1Texts.lines.forEach((node, i) => { node.textContent = rows[i]; });
  }
  function drawPanel(n) {
    const p = s1.panels[n];
    const tone = s1.tone[n];
    p.g.setAttribute("class", `panel hit ${tone === "mint" ? "" : tone}${p.lit ? "" : " dark"}`);
  }
  function drawButtons() {
    for (const n of [1, 2, 3]) {
      const captured = s1.tone[n] === "red";
      const b = $("s1Sage" + n);
      b.innerHTML = `<kbd>${n}</kbd> ${SAGES[n].name}: ${captured ? "captured" : s1.vote[n] ? "in favour" : "against"}`;
      b.setAttribute("aria-pressed", String(captured || s1.vote[n]));
    }
    const invaded = [1, 2, 3].some((n) => s1.tone[n] === "red") || s1.phase === "breach";
    $("s1Vote").disabled = !["idle", "ruled"].includes(s1.phase);
    $("s1Breach").disabled = !["idle", "ruled"].includes(s1.phase);
    $("s1Enter").disabled = !invaded || s1.phase === "recovery";
  }
  function drawCouncil() {
    drawData();
    [1, 2, 3].forEach(drawPanel);
    drawButtons();
  }

  /* timers that die together when the sequence changes */
  function later(ms, fn) { s1.timers.push(setTimeout(fn, ms)); }
  function stopSequence() { s1.timers.forEach(clearTimeout); s1.timers = []; }

  /* ---- blocks ---- */
  const CELL = 5;
  function noise(seed) {
    let v = seed >>> 0;
    return () => { v = (Math.imul(v, 1664525) + 1013904223) >>> 0; return v / 4294967296; };
  }
  /* The invasion of VESPER, traced: three stages, each entering from the
     right edge as in the shot, then the rest of the panel. */
  function tracedBreach() {
    const rand = noise(13);
    const out = [];
    BREACH.forEach((stage, k) => {
      for (const cell of stage.split(" ")) {
        const [c, r, w, h] = cell.split(",").map(Number);
        const x = c * CELL, y = 567 + r * CELL;
        const near = 1 - (x + (w * CELL) / 2) / 600;
        out.push({ x, y, w: w * CELL, h: h * CELL, t: (k + Math.min(0.99, near * 0.75 + rand() * 0.2)) / 4 });
      }
    });
    for (const b of slabs(3, [600, 700], 29)) out.push({ ...b, t: 0.76 + b.t * 0.23 });
    return out;
  }
  /* Horizontal slabs that leave `from` like a front: the look of the blocks
     is A-, their exact layout is the tribute's (I). */
  function slabs(n, from, seed) {
    const rand = noise(seed);
    const xs = SAGES[n].points.map((p) => p[0]), ys = SAGES[n].points.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const far = Math.max(...SAGES[n].points.map((p) => Math.hypot(p[0] - from[0], p[1] - from[1])));
    const out = [];
    for (let y = y0; y < y1; y += 23) {
      for (let x = x0; x < x1;) {
        const w = Math.min(x1 - x, 23 + Math.floor(rand() * 4) * 23);
        const d = Math.hypot(x + w / 2 - from[0], y + 11 - from[1]) / far;
        out.push({ x, y, w, h: Math.min(23, y1 - y), t: Math.min(0.99, d * 0.74 + rand() * 0.24) });
        x += w;
      }
    }
    return out;
  }
  const pathOf = (list) => list.map((b) => `M${b.x},${b.y}h${b.w}v${b.h}h${-b.w}z`).join("");
  function drawBlocks(n, blocks, p, tone, voids = !REDUCED) {
    const { layer } = s1.panels[n];
    s1.panels[n].taken = blocks.filter((b) => b.t <= p);
    const taken = pathOf(s1.panels[n].taken);
    layer.edge.setAttribute("d", taken);
    layer.fill.setAttribute("d", taken);
    layer.fill.setAttribute("class", "fill " + tone);
    /* new blocks open black before they take the colour (A-, VZ 0:03) */
    layer.void.setAttribute("d", voids ? pathOf(blocks.filter((b) => b.t > p && b.t <= p + 0.035)) : "");
  }
  function clearBlocks(n) {
    const { layer } = s1.panels[n];
    s1.panels[n].taken = [];
    for (const k of ["edge", "fill", "void", "cuts"]) layer[k].setAttribute("d", "");
  }
  /* Partition lines left behind by each stage, read on the corrected frames. */
  const CUTS = [
    "M92,667V904H0M92,792H132V782H305M404,832V945H535V922M404,875H500",
    "M91,692V902M0,902H156V931H350M228,931V1046M247,1046V1000H319V1046M313,567V702M233,706L490,697",
    "M0,638H120V686H0M59,686V747M0,777H237V901M36,777V863M328,909H595M164,924V1038",
  ];
  function wipe(n, blocks, tone, ms, done, onStep) {
    const steps = REDUCED ? 4 : Math.max(8, Math.round(ms / 90));
    let i = 0;
    const step = () => {
      i++;
      const p = i / steps;
      drawBlocks(n, blocks, p, tone);
      if (onStep) onStep(p);
      if (i < steps) later(ms / steps, step);
      else {
        s1.tone[n] = tone;
        clearBlocks(n);
        drawPanel(n);
        drawButtons();
        if (done) done();
      }
    };
    step();
  }

  /* The front of the counter-program leaves the lower left corner. A sage
     that has fallen is won back whole; one still fighting loses only the
     blocks the intruder had taken. */
  function winBack(n, seed, ms, done) {
    const panel = s1.panels[n];
    if (s1.tone[n] === "red") { wipe(n, slabs(n, SAGES[n].origin, seed), "blue", ms, done); return; }
    if (!panel.taken.length) { done(); return; }
    panel.layer.cuts.setAttribute("d", "");
    const [x0, y0] = SAGES[n].origin;
    const left = panel.taken.map((b) => ({ ...b, t: 1 - Math.min(1, Math.hypot(b.x + b.w / 2 - x0, b.y + b.h / 2 - y0) / 780) }));
    const steps = REDUCED ? 2 : Math.max(8, Math.round(ms / 90));
    let i = 0;
    const step = () => {
      i++;
      if (i >= steps) { clearBlocks(n); done(); return; }
      drawBlocks(n, left, 1 - i / steps, "red");
      later(ms / steps, step);
    };
    step();
  }

  /* ---- vote ---- */
  function toggleVote(n) {
    if (s1.tone[n] === "red") { s1Caption(`${SAGES[n].name} is captured: it votes with the intruder.`); return; }
    if (["breach", "cornered", "recovery"].includes(s1.phase)) return;
    s1.vote[n] = !s1.vote[n];
    if (s1.phase === "ruled") resetCouncil();
    drawButtons();
    s1Caption(`${SAGES[n].name} will vote ${s1.vote[n] ? "in favour" : "against"}.`);
  }
  function resetCouncil() {
    stopSequence();
    s1.phase = "idle";
    for (const n of [1, 2, 3]) {
      s1.tone[n] = "mint";
      s1.panels[n].lit = true;
      clearBlocks(n);
    }
    s1Status.set(null);
    drawCouncil();
  }
  function putToVote() {
    if (!["idle", "ruled"].includes(s1.phase)) return;
    resetCouncil();
    s1.phase = "voting";
    s1.caseNo += 25;
    drawCouncil();
    s1Status.set("talk", "on");
    s1Caption(`Case ${s1.caseNo}: the three sages are deliberating.`);
    if (REDUCED) { later(1800, rule); return; }
    /* the panels go dark and come back while they deliberate (A-, IN 1:58-2:02) */
    let beat = 0;
    const blink = () => {
      beat++;
      for (const n of [1, 2, 3]) { s1.panels[n].lit = beat % 2 === 0; drawPanel(n); }
      if (beat < 6) later(560, blink); else rule();
    };
    later(900, blink);
  }
  function rule() {
    const yes = [1, 2, 3].filter((n) => s1.vote[n]).length;
    s1.phase = "ruled";
    for (const n of [1, 2, 3]) {
      s1.tone[n] = s1.vote[n] ? "mint" : "blue";
      s1.panels[n].lit = true;
    }
    s1Status.set(yes >= 2 ? "yes" : "no", yes >= 2 ? "on" : "");
    drawCouncil();
    s1Caption(`Case ${s1.caseNo} ${yes >= 2 ? "approved" : "rejected"}: ${yes} of 3 in favour.`);
  }

  /* ---- breach and counter-program ---- */
  function breach() {
    if (!["idle", "ruled"].includes(s1.phase)) return;
    resetCouncil();
    s1.phase = "breach";
    s1.caseNo += 25;
    for (const n of [1, 2, 3]) s1.tone[n] = "blue";
    s1.tone[1] = "red";
    s1Status.set("talk", "on");
    drawCouncil();
    s1Caption("MERIDIAN captured. The intruder moves on to ASTROLABE.");
    later(1400, () => wipe(2, slabs(2, [958, 600], 7), "red", 5200, () => {
      s1.caseNo += 24;
      drawData();
      s1Caption("ASTROLABE captured. VESPER is the last one. Press Enter to answer.");
      let stage = -1;
      const blocks = tracedBreach();
      later(900, () => wipe(3, blocks, "red", 21000, cornered, (p) => {
        const k = Math.floor(p * 4) - 1;
        if (k !== stage && k < 3) {
          stage = k;
          s1.panels[3].layer.cuts.setAttribute("d", k < 0 ? "" : CUTS[k]);
        }
      }));
    }));
  }
  /* One blue cell holds in the lower left corner (A-, IN 2:05). */
  function cornered() {
    s1.phase = "cornered";
    const { layer } = s1.panels[3];
    layer.fill.setAttribute("class", "fill blue");
    layer.cuts.setAttribute("d", CUTS[2]);
    let on = false;
    const hold = () => {
      on = !on;
      layer.fill.setAttribute("d", on || REDUCED ? "M3,1027h44v17h-44z" : "");
      layer.void.setAttribute("d", on || REDUCED ? "" : "M3,1027h44v17h-44z");
      if (!REDUCED) later(500, hold);
    };
    hold();
    drawButtons();
    s1Caption("One cell of VESPER still holds. Press Enter.");
  }
  function counterProgram() {
    if ($("s1Enter").disabled) return;
    const cell = s1.phase === "cornered";
    stopSequence();
    s1.phase = "recovery";
    s1.caseNo += 50;
    drawData();
    drawButtons();
    s1Status.set("talk", "on");
    s1Caption("Counter-program running.");
    if (cell) { clearBlocks(3); s1.tone[3] = "red"; drawPanel(3); }
    const ms = 1500;
    winBack(3, 5, ms, () => {
      let open = 2;
      const end = () => {
        if (--open) return;
        s1.phase = "ruled";
        for (const n of [1, 2, 3]) s1.vote[n] = false;
        s1Status.set("no", "");
        drawCouncil();
        s1Caption(`Case ${s1.caseNo} rejected: the three sages are back.`);
      };
      winBack(2, 11, ms, end);
      winBack(1, 17, ms, end);
    });
  }

  /* ---- camera ---- */
  function mul(a, b) {
    return a.map((row) => b[0].map((_, j) => row.reduce((s, v, k) => s + v * b[k][j], 0)));
  }
  function applyCamera() {
    const h = CAMERAS[s1.camera];
    $("s1Camera").innerHTML = `<kbd>C</kbd> Camera: ${{ flat: "flat", wide: "tilted, as filmed", close: "close-up, as filmed" }[s1.camera]}`;
    if (!h) {
      s1Svg.setAttribute("class", "council");
      s1Svg.setAttribute("style", "");
      return;
    }
    const k = ($("s1Screen").clientWidth || 1440) / 1440;
    const m = mul([[k, 0, 0], [0, k, 0], [0, 0, 1]],
      mul(h, [[1 / k, 0, SHEET.x], [0, 1 / k, SHEET.y], [0, 0, 1]]));
    s1Svg.setAttribute("class", "council shot " + s1.camera);
    s1Svg.setAttribute("style", `width:${SHEET.w * k}px;height:${SHEET.h * k}px;transform:matrix3d(${[
      m[0][0], m[1][0], 0, m[2][0], m[0][1], m[1][1], 0, m[2][1], 0, 0, 1, 0, m[0][2], m[1][2], 0, m[2][2]].join(",")})`);
  }
  function setCamera(name) { s1.camera = name; applyCamera(); }
  function nextCamera() {
    const names = Object.keys(CAMERAS);
    setCamera(names[(names.indexOf(s1.camera) + 1) % names.length]);
  }

  /* ================= S2. Self-check ================= */
  const s2 = { lit: { 1: false, 2: true, 3: true }, running: false, step: 0, timer: null, units: {} };
  /* order read at IN 1:43-1:44; there it changes every 0.1 s, here every
     0.6 s so that it does not flash */
  const CHECK = [[2, 3], [], [2], [1], [2, 3], [3], [], [1]];

  function buildCheck() {
    const svg = svgRoot($("s2Screen"), "0 0 1440 1080", "", "Self-check: three squares around a ring, lit in turn");
    const ink = { class: "ink-check" };
    box(svg, 91, 101, 1259, 909, { class: "check-frame" });
    for (const x of [148, 920]) { doubleRule(svg, x, x + 376, 135, 6, 13); doubleRule(svg, x, x + 376, 271, 6, 13); }
    glyph(svg, "議", 181, 321, 165, 263, ink);
    glyph(svg, "題", 349, 489, 165, 263, ink);
    glyph(svg, "裁", 952, 1091, 165, 263, ink);
    glyph(svg, "定", 1121, 1262, 165, 263, ink);
    fit(svg, "CASE : 107", 163, 436, 305, 364, { class: "sans ink-check", stroke: "#fda516", "stroke-width": 3 });
    ["UNIT:TRIAD_SYS", "EXTENT:2048", "LIVE_MODE:ON", "WEIGHT:A__"].forEach((row, i) => {
      const top = 393 + i * 37.4;
      cells(svg, row, 171, 20.2, top, top + 27, 0.8, "ink-check");
    });
    el(svg, "circle", { cx: 723, cy: 592, r: 295, class: "check-ring" });
    fit(svg, "TRIAD", 612, 831, 555, 608, { class: "serif ink-check" });
    /* [centre, turn, number box, name box]; the name always faces the ring */
    const place = {
      2: [723, 299.5, 0, [-46, 42, -121, -14], [-143, 145, 107, 143]],
      3: [467, 741, 60, [-44, 48, 22, 128], [-110, 102, -133, -97]],
      1: [974, 741.7, -60, [-22, 36, 18, 124], [-142, 143, -136, -100]],
    };
    for (const n of [2, 3, 1]) {
      const [cx, cy, turn, num, name] = place[n];
      const g = el(svg, "g", { class: "unit hit", transform: `translate(${cx} ${cy}) rotate(${turn})` });
      box(g, -166, -166, 332, 332, { class: "base" });
      const label = el(g, "g", { class: "label" });
      fit(label, String(n), ...num, { "font-weight": 700 });
      fit(label, SAGES[n].name, ...name, { stroke: "#020503", "stroke-width": 1, "letter-spacing": 3 });
      g.addEventListener("click", () => toggleUnit(n));
      s2.units[n] = g;
    }
    statusBox(svg, 1055, 1287, 326, 425, 13, { talk: WORDS.talk }, [1076, 1266, 345, 411]).set("talk", "");
  }
  function drawCheck() {
    for (const n of [1, 2, 3]) {
      s2.units[n].setAttribute("class", "unit hit" + (s2.lit[n] ? " lit" : ""));
      $("s2Unit" + n).setAttribute("aria-pressed", String(s2.lit[n]));
    }
    $("s2Run").innerHTML = `<kbd>Space</kbd> ${s2.running ? "Hold" : "Run check"}`;
  }
  function checkStep() {
    s2.step = (s2.step + 1) % CHECK.length;
    for (const n of [1, 2, 3]) s2.lit[n] = CHECK[s2.step].includes(n);
    drawCheck();
    s2.timer = setTimeout(checkStep, 600);
  }
  function runCheck(on) {
    clearTimeout(s2.timer);
    s2.running = on;
    drawCheck();
    $("s2Status").textContent = on ? "Case 107: checking the sages in turn." : "Held. Light any sage with 1, 2 or 3.";
    if (on) s2.timer = setTimeout(checkStep, 600);
  }
  function toggleUnit(n) {
    if (s2.running) runCheck(false);
    s2.lit[n] = !s2.lit[n];
    drawCheck();
    $("s2Status").textContent = `${SAGES[n].name} ${s2.lit[n] ? "lit" : "dark"}.`;
  }

  /* ================= S3. Warnings ================= */
  const mirror = (pts, axis) => pts.map(([x, y]) => [2 * axis - x, y]);
  const both = (svg, pts, fill, axis = 720) => { poly(svg, pts, fill); poly(svg, mirror(pts, axis), fill); };

  const CARDS = {
    emergency: ["EMERGENCY", (svg) => {
      const red = "#d21100";
      const flash = el(svg, "g", { class: "pulse-a" });
      both(flash, [[0, 90], [105, 0], [303, 0], [0, 262]], red);
      both(flash, [[440, 50], [508, 0], [688, 0], [626, 50]], red);
      both(flash, [[180, 281], [264, 212], [441, 212], [372, 281]], red);
      poly(flash, [[566, 283], [642, 213], [797, 213], [873, 283]], red);
      both(flash, [[0, 786], [170, 786], [0, 940]], red);
      both(flash, [[298, 854], [368, 789], [557, 789], [480, 854]], red);
      poly(flash, [[672, 856], [716, 812], [760, 856]], red);
      both(flash, [[270, 880], [270, 1012], [300, 1015], [228, 1080], [32, 1080]], red);
      both(flash, [[445, 1080], [523, 1015], [676, 1015], [606, 1080]], red);
      for (const y of [62, 864]) {
        Array.from("緊急事態").forEach((ch, i) => glyph(flash, ch, 342 + i * 196, 502 + i * 196, y, y + 136, { fill: red }));
      }
      const bars = el(svg, "g", { class: "pulse-b" });
      for (const x of [284, 1119]) for (const y of [69, 850]) box(bars, x, y, 28, 138, { fill: "#f3701f" });
      box(svg, 0, 684, 1440, 18, { fill: "#c60f00" });
      const word = el(svg, "g", { class: "marquee" });
      for (const x of [20, 2120]) fit(word, "EMERGENCY", x, x + 1522, 370, 637, { fill: "#f3590f", stroke: "#f3590f", "stroke-width": 13 });
    }],
    alert: ["ALERT", (svg) => {
      box(svg, 0, 0, 1440, 1080, { fill: "#d72103" });
      for (const flip of [false, true]) {
        const y = (v) => (flip ? 1062 - v : v);
        for (const x of [582, 316, 47]) both(svg, [[x - 141, y(0)], [x - 5, y(0)], [x + 138, y(184)], [x, y(184)]], "#050000");
        poly(svg, [[702, y(0)], [738, y(0)], [720, y(20)]], "#050000");
        box(svg, 0, flip ? 851 : 197, 1440, 11, { fill: "#720900" });
      }
      box(svg, 0, 1062, 1440, 18, { fill: "#d72103" });
      for (const x of [582, 316, 47]) both(svg, [[x - 141, 1062], [x - 5, 1062], [x - 19, 1080], [x - 155, 1080]], "#050000");
      poly(svg, [[702, 1062], [738, 1062], [753, 1080], [687, 1080]], "#050000");
      const c = el(svg, "g", { class: "caution" });
      poly(c, [[68, 438], [1370, 438], [1297, 564], [143, 564]], "#050000");
      both(c, [[0, 438], [48, 438], [120, 564], [0, 564]], "#050000");
      fit(c, "CAUTION", 625, 810, 575, 615, { fill: "#8a1505", "font-weight": 700 });
      poly(c, [[180, 620], [1257, 620], [1249, 638], [188, 638]], "#2b0300");
      both(c, [[0, 620], [155, 620], [166, 638], [0, 638]], "#2b0300");
      fit(svg, "ALERT", 58, 1380, 277, 809, { "font-weight": 700, fill: "#040000", stroke: "#040000", "stroke-width": 12, class: "sans alert-word" });
    }],
    refused: ["REFUSED", (svg) => {
      box(svg, 0, 119, 1440, 860, { fill: "#e01300" });
      const ink = "#300300";
      both(svg, [[0, 201], [488, 201], [488, 278], [0, 278]], ink, 733);
      fit(svg, "WARNING", 512, 955, 191, 288, { fill: "#6e0800", "font-weight": 700 });
      both(svg, [[0, 500], [164, 338], [181, 338], [181, 442], [0, 618]], ink, 733);
      both(svg, [[75, 685], [182, 577], [182, 685]], ink, 733);
      both(svg, [[0, 338], [30, 338], [0, 364]], ink, 733);
      const w = el(svg, "g", { class: "fade-word" });
      box(w, 216, 336, 1038, 344, { fill: "none", stroke: "#b51000", "stroke-width": 12 });
      fit(w, "REFUSED", 262, 1210, 401, 629, { fill: "#5c0600", "font-weight": 700 });
      box(svg, 0, 719, 1440, 26, { fill: "#720900" });
      fit(svg, "PROXY KEY", 438, 1035, 768, 854, { fill: "#7c0900", "font-weight": 700 });
      fit(svg, "SKY-00", 566, 910, 882, 956, { fill: "#7c0900", "font-weight": 700 });
      box(svg, 0, 901, 535, 43, { fill: ink });
      box(svg, 944, 901, 496, 43, { fill: ink });
    }],
    password: ["PASSWORD", (svg) => {
      fit(svg, "PASSWORD", 412, 1014, 500, 575, { fill: "#ef7c29", stroke: "#ef7c29", "stroke-width": 3 });
      const typed = box(svg, 1040, 489, 31, 92, { fill: "#d67421", class: "cursor" });
      s3.cursor = typed;
    }],
    error: ["ERROR", (svg) => {
      box(svg, 0, 0, 1440, 1080, { fill: "#d61209" });
      box(svg, 36, 429, 1360, 238, { fill: "none", stroke: "#4a0400", "stroke-width": 9 });
      /* wide flared capitals, redrawn on the measured stems */
      const ink = { fill: "#1c0100" };
      el(svg, "path", { ...ink, d: "M125,486H300V495H156V543H295V552H156V602H300V612H125Z" });
      for (const x of [335, 574, 1097]) {
        el(svg, "path", { ...ink, transform: `translate(${x} 486)`, "fill-rule": "evenodd",
          d: "M0,0H128C186,0 214,16 214,40C214,64 180,79 128,80L205,126H164L76,72H112C160,70 184,58 184,39C184,20 162,9 118,9H30V126H0Z" });
      }
      el(svg, "path", { ...ink, "fill-rule": "evenodd",
        d: "M797,550a134,65 0 1,0 268,0a134,65 0 1,0 -268,0M820,550a111,55 0 1,1 222,0a111,55 0 1,1 -222,0" });
    }],
    lost: ["LOST", (svg) => {
      box(svg, 0, 160, 1440, 827, { fill: "#de151f" });
      fit(svg, "LOST", 88, 1372, 205, 945, { fill: "#250301", "font-weight": 700 });
    }],
    breach: ["BREACH WARNING", (svg) => {
      const grad = el(el(svg, "defs"), "linearGradient", { id: "stripes", gradientUnits: "userSpaceOnUse", x1: 0, x2: 1440, y1: 0, y2: 0 });
      for (const [x, color] of STRIPES) el(grad, "stop", { offset: (x / 1440).toFixed(4), "stop-color": color });
      box(svg, 0, 0, 1440, 1080, { fill: "url(#stripes)" });
      box(svg, 0, 0, 331, 1080, { fill: "#ba110c" });
      const g = el(svg, "g", { class: "spread" });
      for (const [x, y0, w, y1, fill] of [
        [331, 305, 171, 886, "#df3091"], [502, 392, 36, 822, "#c3100c"], [538, 372, 26, 822, "#c3100c"],
        [564, 471, 168, 711, "#d21650"], [732, 428, 48, 748, "#cc1557"], [780, 512, 15, 668, "#8d0f2a"],
        [795, 514, 123, 667, "#d8258b"], [918, 458, 32, 704, "#ba110a"], [950, 530, 51, 588, "#e6416c"],
        [1001, 507, 23, 650, "#ba110a"], [1024, 530, 50, 583, "#e04050"], [1074, 541, 142, 572, "#d53b1d"], [1216, 508, 28, 650, "#8f0f08"], [1244, 550, 60, 564, "#b8501c"],
      ]) box(g, x, y0, w, y1 - y0, { fill });
      const o = "#f86d08";
      const thin = "#f05a12";
      [354, 601, 841, 1056, 1278].forEach((x, i) => {
        box(svg, x, 132, 138, 87, { fill: "none", stroke: thin, "stroke-width": 4, rx: 7 });
        fit(svg, "SECTOR", x + 7, x + 130, 142, 172, { fill: thin, stroke: thin, "stroke-width": 1.5, "font-weight": 700 });
        fit(svg, "#" + (i + 1), x + 50, x + 86, 180, 209, { fill: thin, "font-weight": 700 });
      });
      box(svg, 206, 254, 90, 637, { fill: "none", stroke: thin, "stroke-width": 5, rx: 9 });
      const side = el(svg, "g", { transform: "translate(219 272) rotate(90)" });
      fit(side, "UNREGISTERED PROCESS", 0, 600, -64, 0, { fill: thin, stroke: thin, "stroke-width": 4 });
      fit(svg, "SUBSYSTEM #1", 693, 1125, 778, 820, { fill: o, "font-weight": 700 });
      box(svg, 678, 836, 665, 176, { fill: "none", stroke: o, "stroke-width": 7, rx: 13 });
      fit(svg, "BREACH WARNING", 698, 1325, 857, 995, { fill: o, "font-weight": 700 });
    }],
    trace: ["BREACH ROUTE", (svg) => {
      box(svg, 0, 0, 1440, 1080, { fill: "#830903" });
      const board = el(svg, "g", { class: "board" });
      for (const place of ["rotate(180 360 270)", "translate(0 -540)", "rotate(180 360 270) translate(0 1080)"]) {
        el(board, "path", { d: CIRCUIT, fill: "#0a0100", transform: `scale(2) ${place}` });
      }
      const o = "#f96c12";
      box(svg, 51, 109, 554, 73, { fill: "none", stroke: o, "stroke-width": 4, rx: 10 });
      fit(svg, "BREACH ROUTE TRACE", 66, 592, 119, 173, { fill: o, "font-weight": 700 });
      s3.digits = [207, 243, 279, 314, 350].map((y) => fit(svg, digits(36), 62, 595, y, y + 26, { fill: o, stroke: o, "stroke-width": 0.8 }));
      s3.clocks = [774, 884].map((y) => fit(svg, clock(), 1036, 1350, y, y + 78, { fill: o, "font-weight": 700 }));
    }],
  };
  const s3 = { card: "emergency", rand: noise(5), timer: null, cursor: null, digits: null, clocks: null };
  function digits(n) { return Array.from({ length: n }, () => Math.floor(s3.rand() * 10)).join(""); }
  function clock() { return [0, 0, 0].map(() => digits(2)).join(":"); }

  function showCard(key) {
    s3.card = key;
    const host = $("s3Screen");
    while (host.firstChild) host.removeChild(host.firstChild);
    s3.cursor = s3.digits = s3.clocks = null;
    clearTimeout(s3.timer);
    const svg = svgRoot(host, "0 0 1440 1080", "card-svg", CARDS[key][0]);
    CARDS[key][1](svg);
    svg.addEventListener("click", () => { if (key === "password") $("s3Input").focus(); else stepCard(1); });
    for (const k of Object.keys(CARDS)) $("s3-" + k).setAttribute("aria-current", String(k === key));
    $("s3Form").hidden = key !== "password";
    $("s3Input").value = "";
    $("s3Status").textContent = key === "password" ? "Type a password and press Enter." : "";
    if (s3.digits && !REDUCED) {
      const tick = () => {
        s3.clocks.forEach((node) => { node.textContent = clock(); });
        s3.digits.forEach((node) => { node.textContent = digits(36); });
        s3.timer = setTimeout(tick, 500);
      };
      s3.timer = setTimeout(tick, 500);
    }
  }
  function stepCard(by) {
    const keys = Object.keys(CARDS);
    showCard(keys[(keys.indexOf(s3.card) + by + keys.length) % keys.length]);
  }
  function buildCards() {
    for (const key of Object.keys(CARDS)) {
      const b = document.createElement("button");
      b.setAttribute("type", "button");
      b.id = "s3-" + key;
      b.textContent = CARDS[key][0];
      b.addEventListener("click", () => showCard(key));
      $("s3Cards").appendChild(b);
    }
  }
  /* the cursor runs with the text; PASSWORD cuts to ERROR (A-, IN 1:13) */
  function typePassword() {
    if (s3.cursor) s3.cursor.setAttribute("x", 1040 + Math.min(12, $("s3Input").value.length) * 26);
  }
  function sendPassword(evt) {
    if (evt) evt.preventDefault();
    if (s3.card !== "password") return;
    showCard("error");
    $("s3Status").textContent = "Password refused.";
  }

  /* ================= S4. Sync ================= */
  const s4 = { phase: 20, drag: null };
  const PERIOD = 1450, AMP = 288, MID = 550, TUBES = 7, GAP = 94;

  /* Joints of one tube: point and unit normal, 18 segments per period. */
  const JOINTS = Array.from({ length: 63 }, (_, k) => {
    const a = ((k - 22) / 18) * 2 * Math.PI;
    const slope = ((AMP * 2 * Math.PI) / PERIOD) * Math.sin(a);
    const len = Math.hypot(1, slope);
    return { x: ((k - 22) / 18) * PERIOD, y: MID - AMP * Math.cos(a), nx: -slope / len, ny: 1 / len };
  });
  function strands(offsets) {
    let d = "";
    for (let t = 0; t < TUBES; t++) {
      for (const o of offsets) {
        JOINTS.forEach((j, i) => {
          d += `${i ? "L" : "M"}${(j.x + t * GAP + j.nx * o).toFixed(0)},${(j.y + j.ny * o).toFixed(0)}`;
        });
      }
    }
    return d;
  }
  /* rings where the segments of a tube meet: 17 across, 7 along */
  function rings() {
    let d = "";
    for (let t = 0; t < TUBES; t++) {
      for (const j of JOINTS) {
        const at = (n, along) => `${(j.x + t * GAP + j.nx * n + j.ny * along).toFixed(0)},${(j.y + j.ny * n - j.nx * along).toFixed(0)}`;
        d += `M${at(-17, 0)}L${at(-7, 7)}L${at(7, 7)}L${at(17, 0)}L${at(7, -7)}L${at(-7, -7)}z`;
      }
    }
    return d;
  }
  const SEGMENTS = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "fabc", 8: "abcdefg", 9: "gfabcd" };
  const STROKE = { a: "M0,0H24", b: "M24,0V23", c: "M24,23V46", d: "M24,46H0", e: "M0,46V23", f: "M0,23V0", g: "M0,23H24" };
  function readout() {
    /* the counter closes on zero as the phases meet (I) */
    const v = Math.abs(s4.phase);
    const s = `${String(Math.floor(v / 10)).padStart(2, "0")}${String((v * 7919) % 100000).padStart(5, "0")}`;
    return [["0", 1119], [s[0], 1185], [s[1], 1217], [s[2], 1284], [s[3], 1317], [s[4], 1350], [s[5], 1383], [s[6], 1414]];
  }
  function buildSync() {
    const svg = svgRoot($("s4Screen"), "0 0 1440 1080", "graph", "Two crossing bundles of waves, blue and red, on a scale from minus five to plus five");
    s4.svg = svg;
    const one = strands([-17, -6, 6, 17]) + rings();
    s4.trail = el(svg, "path", { class: "wave trail", d: strands([-14, 14]) });
    s4.red = el(svg, "path", { class: "wave crimson", d: one });
    s4.blue = el(svg, "path", { class: "wave blue", d: one, transform: "translate(-30 0)" });
    el(svg, "path", { class: "pale", "stroke-width": 15, d: "M0,124H1440M0,949H1440" });
    let marks = "";
    for (const x of [233, 567, 901, 1234]) for (const y of [182, 514, 848]) marks += `M${x - 20},${y}h40M${x},${y - 20}v40`;
    for (let y = 137; y < 942; y += 13.35) marks += `M128,${y.toFixed(1)}h23`;
    for (let y = 148; y < 930; y += 33.2) marks += `M1299,${y.toFixed(1)}h21`;
    el(svg, "path", { class: "pale", "stroke-width": 3, d: marks });
    let ticks = "M700.5,957V1000", dots = "";
    for (let i = -5; i <= 5; i++) {
      const x = 700.5 + i * 133.3;
      if (i) ticks += `M${x.toFixed(1)},968V1000`;
      ticks += `M${(x + 66.6).toFixed(1)},973V994`;
      const w = i ? 34 : 18;
      fit(svg, i > 0 ? "+" + i : String(i).replace("-", "\u2212"), x - w / 2, x + w / 2, 1016, 1039, { class: "sans pale-ink", "font-weight": 700 });
    }
    for (let x = 7; x < 1440; x += 13.33) dots += `M${x.toFixed(1)},984h3`;
    el(svg, "path", { class: "pale", "stroke-width": 3.5, d: ticks });
    el(svg, "path", { class: "pale", "stroke-width": 3, d: dots });
    el(svg, "path", { class: "pale", "stroke-width": 3, d: "M1085,62h16M1093,52v20M1085,79h16M1166,53v4M1166,74v4M1263,53v4M1263,74v4" });
    s4.digits = el(svg, "path", { class: "pale", "stroke-width": 3.5 });

    svg.addEventListener("pointerdown", (e) => {
      s4.drag = { x: e.clientX, phase: s4.phase };
      if (svg.setPointerCapture) svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener("pointermove", (e) => {
      if (!s4.drag) return;
      const k = 1440 / ($("s4Screen").clientWidth || 1440);
      setPhase(s4.drag.phase + (e.clientX - s4.drag.x) * k);
    });
    for (const type of ["pointerup", "pointercancel"]) svg.addEventListener(type, () => { s4.drag = null; });
  }
  function setPhase(v) {
    s4.phase = Math.max(-300, Math.min(300, Math.round(v / 5) * 5));
    const synced = s4.phase === 0;
    s4.svg.setAttribute("class", "graph" + (synced ? " synced" : ""));
    s4.red.setAttribute("transform", `translate(${-30 + s4.phase} 0)`);
    s4.trail.setAttribute("transform", `translate(${-30 + s4.phase + Math.sign(s4.phase || 1) * 150} 0)`);
    s4.digits.setAttribute("d", readout().map(([n, x]) =>
      Array.from(SEGMENTS[n], (s) => STROKE[s].replace(/M(\d+),(\d+)/, (_, a, b) => `M${+a + x},${+b + 41}`)
        .replace(/H(\d+)/, (_, a) => `H${+a + x}`).replace(/V(\d+)/, (_, b) => `V${+b + 41}`)).join("")).join(""));
    $("s4Phase").value = String(s4.phase);
    $("s4Status").textContent = synced ? "Synchronised." : `Phase ${s4.phase > 0 ? "+" : "\u2212"}${Math.abs(s4.phase)}. Bring it to zero.`;
  }

  /* ================= Navigation and keyboard ================= */
  const VIEWS = ["s1", "s2", "s3", "s4"];
  let view = "s1";
  function setView(id) {
    view = id;
    for (const v of VIEWS) {
      $("view-" + v).hidden = v !== id;
      $("tab-" + v).setAttribute("aria-selected", String(v === id));
    }
    document.body.className = "view-" + id;
    if (id === "s2") runCheck(!REDUCED); else { clearTimeout(s2.timer); s2.running = false; }
    if (id === "s3") showCard(s3.card); else clearTimeout(s3.timer);
    if (id === "s1") applyCamera();
  }

  function onKey(e) {
    const fn = /^F([1-4])$/.exec(e.key);
    if (fn) { e.preventDefault(); setView("s" + fn[1]); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea") return;
    /* Enter and Space belong to a focused button or link */
    if ((tag === "button" || tag === "a") && (e.key === "Enter" || e.key === " ")) return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const act = {
      s1: { p: putToVote, b: breach, c: nextCamera, Enter: counterProgram,
        1: () => toggleVote(1), 2: () => toggleVote(2), 3: () => toggleVote(3) },
      s2: { " ": () => runCheck(!s2.running), 1: () => toggleUnit(1), 2: () => toggleUnit(2), 3: () => toggleUnit(3) },
      s3: { ArrowRight: () => stepCard(1), ArrowLeft: () => stepCard(-1) },
      s4: { ArrowRight: () => setPhase(s4.phase + 5), ArrowLeft: () => setPhase(s4.phase - 5) },
    }[view][key];
    if (act) { e.preventDefault(); act(); }
  }

  buildCouncil();
  buildCheck();
  buildCards();
  buildSync();
  resetCouncil();
  setCamera("flat");
  setPhase(20);
  s1Caption("Put a case to the vote, or let the intruder in.");

  for (const v of VIEWS) $("tab-" + v).addEventListener("click", () => setView(v));
  $("s1Vote").addEventListener("click", putToVote);
  $("s1Breach").addEventListener("click", breach);
  $("s1Enter").addEventListener("click", counterProgram);
  $("s1Camera").addEventListener("click", nextCamera);
  for (const n of [1, 2, 3]) {
    $("s1Sage" + n).addEventListener("click", () => toggleVote(n));
    $("s2Unit" + n).addEventListener("click", () => toggleUnit(n));
  }
  $("s2Run").addEventListener("click", () => runCheck(!s2.running));
  $("s3Form").addEventListener("submit", sendPassword);
  $("s3Input").addEventListener("input", typePassword);
  $("s4Phase").addEventListener("input", () => setPhase(Number($("s4Phase").value)));
  window.addEventListener("keydown", onKey);
  window.addEventListener("resize", applyCamera);

  /* Inspection hooks for the test and the captures (fake-os chrome). */
  window.TRIAD = {
    get view() { return view; },
    s1, s2, s3, s4, setView, setCamera, showCard, setPhase, runCheck,
    /* freezes a moment of the council for the captures */
    freeze(tones, status, blocks) {
      resetCouncil();
      Object.assign(s1.tone, tones);
      if (status) s1Status.set(...status);
      drawCouncil();
      if (blocks) {
        const k = blocks.stage;
        s1.panels[3].layer.cuts.setAttribute("d", CUTS[k - 1]);
        drawBlocks(3, tracedBreach(), k / 4, "red");
        s1.panels[3].layer.void.setAttribute("d", "");
      }
    },
    freezeRecovery(p) {
      this.freeze({ 1: "red", 2: "red", 3: "red" }, ["talk", "on"]);
      drawBlocks(3, slabs(3, SAGES[3].origin, 5), p, "blue", true);
    },
  };
})();
