"use strict";
/* BURROW: what is drawn by hand. Letters of blocks, one picture for each program,
   the network, the room behind the panels and the strip under the memory.
   The pictures follow the kind and the rhythm of those in the recording, with
   the tribute's own figures and texts. */
const BURROW_ART = (() => {
  /* ---- block letters: 4 x 5 blocks, 57 x 71 px in the clock of the still ---- */
  const GLYPHS = {
    0: "1111 1001 1011 1101 1111", 1: "0110 1110 0110 0110 0110", 2: "1111 0001 1111 1000 1111", 3: "1111 0001 0111 0001 1111", 4: "1001 1001 1111 0001 0001",
    5: "1111 1000 1111 0001 1111", 6: "1111 1000 1111 1001 1111", 7: "1111 0001 0011 0010 0010", 8: "1111 1001 1111 1001 1111", 9: "1111 1001 1111 0001 1111",
    A: "1111 1001 1111 1001 1001", B: "1110 1001 1110 1001 1110", C: "1111 1000 1000 1000 1111", D: "1110 1001 1001 1001 1110", E: "1111 1000 1110 1000 1111", F: "1111 1000 1110 1000 1000",
    G: "1111 1000 1011 1001 1111", H: "1001 1001 1111 1001 1001", I: "11 11 11 11 11", K: "1001 1010 1100 1010 1001", L: "1000 1000 1000 1000 1111", M: "11011 11111 10101 10001 10001", N: "1001 1101 1111 1011 1001",
    O: "1111 1001 1001 1001 1111", P: "1111 1001 1111 1000 1000", R: "1111 1001 1111 1010 1001", S: "1111 1000 1111 0001 1111", T: "11111 00100 00100 00100 00100", U: "1001 1001 1001 1001 1111", V: "1001 1001 1001 1010 0100", W: "10001 10001 10101 11111 11011", Y: "1001 1001 1111 0010 0010",
    ":": "0 1 0 1 0", ".": "0 0 0 0 1", " ": "00 00 00 00 00",
  };
  function blocks(text) {
    let x = 0, d = "";
    for (const c of text) {
      const rows = (GLYPHS[c] ?? GLYPHS[" "]).split(" ");
      rows.forEach((row, y) => {
        for (let i = 0; i < row.length; i++) if (row[i] === "1") { let n = 1; while (row[i + n] === "1") n++; d += `M${x + i} ${y}h${n}v1h${-n}z`; i += n; }
      });
      x += rows[0].length + .85;
    }
    return { d, w: x - .85 };
  }
  function sign(svg, text) {
    const { d, w } = blocks(text);
    if (!svg.firstChild) svg.innerHTML = "<path/>";
    svg.setAttribute("viewBox", `0 0 ${w} 5`); svg.style.aspectRatio = `${w} / 5`;
    svg.firstChild.setAttribute("d", d);
  }

  /* ---- numbers that look random and are always the same ---- */
  const hash = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const orders = new Map();
  function order(seed, n) { // a shuffled 0..n-1
    const key = seed + "/" + n;
    if (!orders.has(key)) {
      const a = Array.from({ length: n }, (_, i) => i).sort((p, q) => hash(seed + p) - hash(seed + q)), at = [];
      a.forEach((cell, i) => { at[cell] = i; });
      if (orders.size > 40) orders.clear();
      orders.set(key, at);
    }
    return orders.get(key);
  }

  /* ---- the programs. g: context, w x h: size, u: px of the still, q: 0..1, t: seconds ---- */
  const MONO = 'Consolas, "Lucida Console", Menlo, "DejaVu Sans Mono", "Liberation Mono", monospace';
  const text = (g, s, x, y, size, color, align = "left", weight = "") => { g.font = `${weight} ${size}px ${MONO}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); };
  const bar = (g, w, h, u, q, color, rest) => { const b = 13 * u; g.fillStyle = rest; g.fillRect(2, h - b - 2, w - 4, b); g.fillStyle = color; g.fillRect(2, h - b - 2, (w - 4) * Math.min(1, q), b); return h - b - 4; };

  const LEDGER = "SHELF 01 : plum, 11 jars|SHELF 02 : fig, 6 jars|SHELF 03 : empty since march|key 0x00c4 -> 0x01f0|key 0x01f0 -> 0x0c1d|lid 0x0c1d : tight|lid 0x0c1e : tight|lid 0x0c1f : loose|  prying 0x0c1f ...|00 1f 3c 00 00 7a 11 04|1f 3c 00 00 7a 11 04 9b|SHELF 04 : quince, 9 jars|SHELF 05 : what is this|  prying 0x0c2a ...|3c 00 00 7a 11 04 9b 00|hinge 0x0c2a : rust|hinge 0x0c2b : rust|  one more push|-- END OF SHELVES --".split("|");
  const WORDS = "kneader apron oven rye crust ladle jam thimble button lantern marble pocket kettle walnut teapot biscuit parsley drawer ribbon whistle pebble mitten bucket cellar noodle turnip saucer mustard trolley almond candle feather gravel hatbox inkwell jigsaw kipper lentil muffin nutmeg orchard pickle quince radish slipper tangle umbrella velvet waffle yarn".split(" ");

  const PICTURES = {
    latchkey(g, w, h, u, p) { // a grid of 8 x 14 numbers; each goes to 0 and green
      text(g, p.q < 1 ? "Trying the latch..." : "It gives.", 3, 12 * u, 11.500 * u, "#e8eeee");
      const top = 16 * u, cw = w / 8, ch = (h - top) / 14, at = order(p.seed, 112), done = p.q * 112;
      for (let i = 0; i < 112; i++) {
        const x = (i % 8) * cw, y = top + Math.floor(i / 8) * ch, free = at[i] < done;
        g.fillStyle = free ? (done - at[i] < 5 && p.q < 1 ? "#1f8a24" : "#305030") : "#4c1c1c"; g.fillRect(x + 1, y + 1, cw - 2, ch - 2);
        text(g, free ? "0" : String(Math.floor(hash(p.seed + i * 7 + (p.still ? 0 : Math.floor(p.t * 6 + i))) * 256)), x + cw / 2, y + ch * .76, Math.min(11 * u, ch * .8), "#f2dede", "center");
      }
    },
    ripple(g, w, h, u, p, c) { // white hills, grey pulses behind, the rest of the bar in white
      const low = bar(g, w, h, u, p.q, c.hi, "#fff"), t = p.still ? 1.3 : p.t, n = 90;
      g.lineWidth = 1; g.strokeStyle = "#8b8f90"; g.beginPath();
      let last = null;
      for (let i = 0; i <= 28; i++) {
        const r = hash(p.seed + i + Math.floor(t * 5)), y = r > .72 ? 6 * u : r < .14 ? low - 1 : low * .63;
        if (last === null) g.moveTo(0, y); else { g.lineTo((i - .6) * w / 28, last); g.lineTo(i * w / 28, y); } last = y;
      }
      g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = Math.max(1, 1.2 * u); g.beginPath(); g.moveTo(2, low);
      for (let i = 0; i <= n; i++) g.lineTo(3 + i / n * (w * .92), low * .44 - Math.abs(Math.sin(i / n * Math.PI * 8 + t * 5)) * low * .1 + low * .06);
      g.lineTo(w * .95, low); g.stroke();
    },
    cellar(g, w, h, u, p, c) { // lines of a ledger run down; at the end a band says it is open
      const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, "#04080a"); s.addColorStop(1, `rgba(${c.tint}, .9)`); g.fillStyle = s; g.fillRect(0, 0, w, h);
      text(g, "A LID IS LOOSE", 4, 15 * u, 11.500 * u, "#fff"); text(g, ("Going down the steps" + ">".repeat(12)).slice(0, 4 + Math.floor(p.q * 90)), 4, 28 * u, 11.500 * u, "#fff");
      const line = 8.500 * u, rows = Math.floor((h - 44 * u) / line), shown = Math.floor(p.q * (rows + 6));
      for (let i = 0; i < Math.min(rows, shown); i++) text(g, LEDGER[(i + Math.max(0, shown - rows)) % LEDGER.length], 4, 46 * u + i * line, 7.500 * u, "#cfdcd8");
      if (p.q > .86) { const y = h * .36, b = h * .31; g.fillStyle = "rgba(18, 22, 16, .96)"; g.fillRect(0, y, w, b); g.fillStyle = "#33502f"; g.fillRect(0, y, w, 3 * u); g.fillRect(0, y + b - 3 * u, w, 3 * u); text(g, "LID OFF", w / 2, y + b / 2 + 8 * u, 24 * u, "#f4fff0", "center"); }
    },
    turnstile(g, w, h, u, p) { // stars, then points that pull each other in, one disc, a flash across
      const cx = w / 2, cy = h / 2, t = p.still ? 0 : p.t, pull = Math.max(0, Math.min(1, (p.q - .25) / .5));
      g.fillStyle = "#e6e6e6";
      if (p.q < .3) for (let i = 0; i < 46; i++) g.fillRect(hash(p.seed + i) * w, (hash(p.seed + i * 3) * h + t * 6) % h, 1.5, 1.5);
      if (p.q > .15 && p.q < .8) {
        g.strokeStyle = "#a02226"; g.fillStyle = "#e8323a"; g.lineWidth = 1;
        for (let i = 0; i < 22; i++) {
          const a = hash(p.seed + i) * 6.28 + t * .7, far = (1 - pull * .8) * (0.25 + hash(p.seed + i * 5) * .75), x = cx + Math.cos(a) * far * w * .52, y = cy + Math.sin(a) * far * h * .52, k = far + .12;
          g.beginPath(); g.moveTo(x, y); g.lineTo(cx + (x - cx) * k * .5, cy + (y - cy) * k * .5); g.stroke(); g.beginPath(); g.arc(x, y, (i % 6 ? 2 : 5 + pull * 9) * u, 0, 7); g.fill();
        }
      }
      if (p.q >= .7) {
        const r = Math.min(1, (p.q - .7) / .2) * 34 * u;
        g.strokeStyle = "#c22a30"; g.lineWidth = 1; g.beginPath();
        for (let i = 0; i < 26; i++) { const a = hash(p.seed + i * 9) * 6.28, l = r * (1.3 + hash(p.seed + i) * 1.6); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); } g.stroke();
        g.fillStyle = "#f0424a"; if (p.q > .88) g.fillRect(0, cy - 2 * u, w, 4 * u); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
      }
    },
    pigeonhole(g, w, h, u, p) { // letters pushed in from both sides; the sorted ones turn green
      text(g, "Pushing letters through...", 3, 12 * u, 11 * u, "#e8eeee");
      const top = 16 * u, line = Math.max(3, 5 * u), rows = Math.floor((h - top) / line), t = p.still ? 0 : Math.floor(p.t * 7);
      for (let i = 0; i < rows; i++) {
        const gap = .12 + .1 * Math.sin(i * .21 + p.seed), l = .5 - gap * hash(p.seed + i + t) * 1.7, r = .5 + .02 + gap * hash(p.seed + i * 3 + t) * 1.7;
        g.fillStyle = i / rows < p.q ? "#3f8a43" : "#fff"; g.fillRect(0, top + i * line, l * w, line * .6); g.fillRect(r * w, top + i * line, w, line * .6);
      }
    },
    sandglass(g, w, h, u, p) { // lines of light that grow from the left until all is red
      g.fillStyle = "#07000f"; g.fillRect(0, 0, w, h);
      const line = Math.max(2, 3 * u), rows = Math.ceil(h / line);
      for (let i = 0; i < rows; i++) { const slow = .3 + hash(p.seed + i) * 1.3; g.fillStyle = hash(p.seed + i * 11) > .5 ? "#e80812" : "#c4060e"; g.fillRect(0, i * line, w * Math.min(1, p.q * 1.2 * slow + p.q ** 4), line + (p.q > .97 ? 1 : 0)); }
      if (p.q >= 1) { g.fillStyle = "#e80812"; g.fillRect(0, 0, w, h); }
    },
    skeleton(g, w, h, u, p, c) { // words in two columns, a wire keyhole that turns; at the end a key cut in lines
      const low = bar(g, w, h, u, p.q, c.hi, "#0a0a0a"), rows = 17, line = (low - 6 * u) / rows, found = p.q >= 1, t = p.still ? 1 : p.t, cx = w / 2;
      if (found) {
        g.fillStyle = "#5c6062"; const s = Math.max(2, 2.600 * u), top = h * .1, k = low * .86;
        for (let y = 0; y < k; y += s) for (let x = -34 * u; x < 34 * u; x += s) {
          const f = y / k, r = Math.hypot(x, y - k * .24), inside = (r < 31 * u && r > 13 * u) || (Math.abs(x) < 7 * u && f > .4 && f < .97) || (x > 0 && x < 24 * u && ((f > .7 && f < .77) || (f > .84 && f < .95)));
          if (inside && hash(Math.round(x / s) * 31 + Math.round(y / s) * 17) > .12) g.fillRect(cx + x, top + y + Math.sin(x * .2) * 2, s * .9, s * .6);
        }
      } else {
        g.strokeStyle = "rgba(235, 238, 240, .55)"; g.lineWidth = .8; g.beginPath(); let prev = null;
        for (let r = 0; r < 15; r++) {
          const z = 1 - r / 17, a = Math.sin(t * .9 + r * .16) * .7, ring = [];
          for (let i = 0; i < 14; i++) { // round above, a skirt below
            const b = i / 14 * 6.283, skirt = Math.sin(b) > .55 ? 1.75 : 1, x = Math.cos(b) * (skirt > 1 ? 1.2 : 1), y = Math.sin(b) * skirt;
            ring.push([cx + (x * Math.cos(a) - y * Math.sin(a) * .35) * z * w * .36, low * .4 + (y + x * Math.sin(a) * .35) * z * low * .33]);
          }
          ring.forEach(([x, y], i) => { const q = ring[(i + 1) % 14]; g.moveTo(x, y); g.lineTo(q[0], q[1]); if (prev) { g.moveTo(x, y); g.lineTo(prev[(i + r) % 14][0], prev[(i + r) % 14][1]); } }); prev = ring;
        }
        g.stroke();
      }
      const roll = found || p.still ? 0 : Math.floor(t * 9), color = found ? "#8b8f91" : "#fff";
      for (let i = 0; i < rows; i++) {
        text(g, WORDS[(p.seed + i * 3 + roll) % WORDS.length], 3, (i + 1) * line, 11 * u, color);
        text(g, WORDS[(p.seed + i * 5 + roll + 7) % WORDS.length], w - 4, (i + 1) * line, 11 * u, color, "right");
      }
      if (found) {
        g.fillStyle = "#fff"; g.fillRect(14 * u, low * .27, w - 28 * u, 2 * u); g.fillRect(14 * u, low * .65, w - 28 * u, 2 * u);
        g.shadowColor = "#fff"; g.shadowBlur = 5; text(g, "THE DOOR", cx, low * .43, 27 * u, "#fff", "center"); text(g, "IS OPEN", cx, low * .6, 27 * u, "#fff", "center"); g.shadowBlur = 0;
      }
    },
    guide(g, w, h, u, p, c) { // threads between points that drift
      g.lineWidth = 1; const t = p.still ? 0 : p.t * .16, pts = Array.from({ length: 34 }, (_, i) => [((hash(i * 3) + Math.sin(t + i) * .05) * 1.1 - .05) * w, (.25 + .75 * Math.sqrt(hash(i * 7)) + Math.cos(t * 1.3 + i) * .04) * h]);
      g.strokeStyle = c.hi; g.globalAlpha = .3; g.beginPath(); pts.forEach(([x, y], i) => { for (const j of [i * 5 + 3, i * 11 + 1]) { g.moveTo(x, y); g.lineTo(...pts[j % 34]); } }); g.stroke();
      g.globalAlpha = 1; g.fillStyle = "#dff"; pts.forEach(([x, y]) => g.fillRect(x, y, 1.4, 1.4));
    },
  };

  /* ---- the network: discs and rings, measured on the still (r 13, 7, 23) ---- */
  function spot(kind, u, label, side) { // side: where the name goes; 0 is under the dot
    const r = (n) => (n * u).toFixed(1), arc = (radius, from, to) => { const p = (a) => `${(Math.cos(a) * radius * u).toFixed(1)} ${(Math.sin(a) * radius * u).toFixed(1)}`; return `M${p(from)}A${r(radius)} ${r(radius)} 0 ${to - from > Math.PI ? 1 : 0} 1 ${p(to)}`; };
    const [disc, core, ring] = { home: ["#6ee764", "#2c7a2a", "#85fb73"], known: ["var(--dim-node)", "#0a2430", "var(--node)"], mine: ["var(--node)", "var(--dim-node)", "var(--dim-node)"], here: ["#ff5a5e", "#c23034", "#ffb0b0"], won: ["#fff", "#73797b", "#d8dcdd"], alarm: ["#7d1a20", "#40090d", "#e23a40"] }[kind];
    let more = `<circle r="${r(23)}" fill="none" stroke="${disc}" stroke-width="${r(2)}" opacity=".2"/>`;
    if (kind === "home") more = `<path class="turn" d="${arc(19, .6, 5.6)}" fill="none" stroke="${ring}" stroke-width="${r(1.4)}"/>`;
    if (kind === "here") more = `<circle r="${r(24)}" fill="#de0000" opacity=".22"/><g class="turn" fill="none" stroke="#e01a1e" stroke-width="${r(2)}"><path d="${arc(20, .2, 1.9)}"/><path d="${arc(24, 2.4, 4.4)}"/><path d="${arc(28, 4.8, 5.9)}"/><path d="${arc(20, 3.1, 5.2)}"/></g>`;
    if (kind === "won") more += `<g class="turn" fill="none" stroke="#9aa0a3" stroke-width="${r(2)}" opacity=".7"><path d="${arc(27, 2.9, 4.4)}"/><path d="${arc(27, 4.8, 5.8)}"/><path d="M${r(16)} 0H${r(30)}M${r(12)} ${r(12)}L${r(23)} ${r(23)}M${r(10)} ${r(-20)}L${r(18)} ${r(-32)}"/></g>`;
    return `<circle class="hit" r="${Math.max(22, 24 * u)}"/>${more}<circle r="${r(10.5)}" fill="${core}" stroke="${disc}" stroke-width="${r(5)}"/><circle r="${r(6.5)}" fill="none" stroke="${ring}" stroke-width="1"/><text x="${r(30 * side)}" y="${side ? 4 : 36}" text-anchor="${["end", "middle", "start"][side + 1]}" font-size="${Math.max(11, 12 * u)}">${label}</text>`;
  }

  /* ---- the room behind the panels, one for each theme; nothing of a photograph ---- */
  const WALLS = {
    rust(g, w, h) { // shelves in a dark attic with a skylight
      const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, "#0a1216"); s.addColorStop(.6, "#101a26"); s.addColorStop(1, "#060a0c"); g.fillStyle = s; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(38, 62, 96, .5)"; g.beginPath(); g.moveTo(w * .52, h * .28); g.lineTo(w * .6, h * .25); g.lineTo(w * .6, h * .5); g.lineTo(w * .52, h * .5); g.fill();
      for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "rgba(30, 48, 76, .42)" : "rgba(6, 9, 14, .6)"; g.beginPath(); g.moveTo(w * (.2 + i * .035), h * (.72 - i * .025)); g.lineTo(w * (.56 + i * .03), h * (.52 - i * .02)); g.lineTo(w * (.57 + i * .03), h * (.54 - i * .02)); g.lineTo(w * (.21 + i * .035), h * (.745 - i * .025)); g.fill(); }
      g.strokeStyle = "rgba(60, 86, 120, .16)"; for (let i = 0; i < 7; i++) g.strokeRect(w * (.7 + i * .05), -5, w * .03, h * (.7 + .05 * (i % 3)));
    },
    plum: bokeh("#070a14", "#123050", [60, 130, 170]), slate: bokeh("#050708", "#121a1b", [120, 165, 160]),
    honey(g, w, h) { g.fillStyle = "#0b0906"; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = w * (.2 + i * .1), s = g.createLinearGradient(x, h, x + w * .22, h * .1); s.addColorStop(0, "rgba(120, 70, 10, 0)"); s.addColorStop(.5, i % 3 ? "rgba(150, 110, 30, .3)" : "rgba(130, 40, 16, .3)"); s.addColorStop(1, "rgba(120, 70, 10, 0)"); g.strokeStyle = s; g.lineWidth = w * .045; g.beginPath(); g.moveTo(x, h * 1.05); g.lineTo(x + w * .24, -h * .05); g.stroke(); } },
    moss(g, w, h) { g.fillStyle = "#060b07"; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const x = w * (.35 + hash(i) * .6), y = h * (.5 + hash(i * 3) * .5), l = h * (.1 + hash(i * 5) * .35), b = (hash(i * 7) - .5) * w * .16; g.strokeStyle = `rgba(${40 + i}, ${80 + hash(i) * 70}, 40, .28)`; g.lineWidth = 2 + hash(i * 9) * 5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + b * .3, y - l * .7, x + b, y - l); g.stroke(); } },
    chalk(g, w, h) { g.fillStyle = "#c6d2ca"; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = i % 5 ? "rgba(250, 252, 250, .25)" : "rgba(30, 34, 32, .22)"; g.beginPath(); g.ellipse(hash(i) * w, hash(i * 3) * h, 20 + hash(i * 5) * w * .12, 8 + hash(i * 7) * h * .06, hash(i) * 3, 0, 7); g.fill(); } },
  };
  function bokeh(dark, light, [r, gr, b]) {
    return (g, w, h) => {
      const s = g.createLinearGradient(0, h, w, 0); s.addColorStop(0, dark); s.addColorStop(.5, light); s.addColorStop(1, dark); g.fillStyle = s; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) { const x = hash(i) * w, y = hash(i * 3 + 1) * h, q = w * (.008 + hash(i * 5) * .03); g.fillStyle = `rgba(${r}, ${gr}, ${b}, ${.05 + hash(i * 7) * .14})`; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.strokeStyle = `rgba(${r}, ${gr}, ${b}, .16)`; g.stroke(); }
    };
  }

  /* ---- the strip under the memory: lines from the left, a dotted wave at the right ---- */
  function strip(g, w, h, t, tint) {
    g.clearRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { const l = .42 + .13 * Math.sin(y * .021 + t * .21) + .1 * Math.sin(y * .057 - t * .13) - (hash(y) > .8 ? .05 : 0); g.fillStyle = `rgba(${tint}, .5)`; g.fillRect(0, y, w * l, 2.600); }
    for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(${tint}, ${.95 - k * .13})`; for (let y = 0; y < h; y += 3) g.fillRect(w * (.77 + .05 * Math.sin(y * .03 + t * .4 + k * .16) + .02 * Math.sin(y * .11 - t * .7)) + k * 2.500, y, 1.500, 1.500); }
  }

  // drawn for the tribute: a squat machine with a tube, a drawer and a cup on top
  const MACHINE = '<svg viewBox="0 0 112 93" aria-hidden="true"><path d="M20 12L30 6H84L90 12V66H20ZM30 6V2H40V6M20 12L10 20V60L20 66M27 19H72V52H27ZM30 22H69V49H30ZM78 20H84V26H78ZM78 32H84M78 37H84M78 42H84M12 68H98L104 74V86H12ZM60 74H94V79H60ZM20 74H34M12 86L4 90H100L104 86M33 28L38 32L33 36M42 37H50"/></svg>';
  // whole rows of px: body 32 x 20, bow 22 wide; the open one stands apart from its body
  const LOCK = (open) => `<svg viewBox="0 0 32 32" aria-hidden="true"><path fill-rule="evenodd" d="${open ? "M5 2H27V10H21V6H11V10H5ZM0 13H5V17H11V13H21V17H27V13H32V32H0Z" : "M5 1H27V12H32V32H0V12H5ZM11 6V12H21V6Z"}"/></svg>`;

  return { sign, blocks, PICTURES, WALLS, spot, strip, MACHINE, LOCK, GLYPHS };
})();
if (typeof module !== "undefined") module.exports = BURROW_ART;
