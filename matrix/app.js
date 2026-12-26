"use strict";
/* MATRIX — The Matrix (1999) i el nmap de The Matrix Reloaded (2003).
   Dossier del Researcher: matrix-1999.md (etiquetes A-/B/C/I). Tot el
   que no surt a cap captura o fotograma va marcat com a provisional.
   Els textos de pantalla són propis del tribut: no es copien les
   frases conegudes de la pel·lícula («Wake up, Neo…», «Follow the
   white rabbit», «Knock, knock, Neo.»). (I) els glifs de la pluja són
   dibuixats a mà per al tribut (trams angulars que aproximen el
   katakana, alguns girats com en un mirall, barrejats amb xifres).
   Hooks de chrome de fake-os (no UI de la pel·lícula): window.MATRIX.* */

const $ = (id) => document.getElementById(id);

/* colors: variables CSS provisionals amb el mateix nom a style.css */
function cssVar(name, fallback) {
  if (typeof getComputedStyle === "function") {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name);
    if (v && v.trim()) return v.trim();
  }
  return fallback;
}

/* aleatorietat determinista (LCG): captures reproduïbles */
let _seed = 987654321;
function rnd() {
  _seed = (_seed * 1103515245 + 12345) & 0x7fffffff;
  return _seed / 0x7fffffff;
}

function hexRgb(hex) {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/* (I) glifs dibuixats a mà: trams en una graella 0..1 que aproximen
   glifs angulars tipus katakana. No són caràcters unicode: es
   dibuixen com a polilínies per al tribut. */
const GLYPH_STROKES = [
  [[0.1, 0.2, 0.9, 0.2], [0.6, 0.2, 0.4, 0.9]],
  [[0.2, 0.1, 0.2, 0.9], [0.2, 0.5, 0.8, 0.5]],
  [[0.5, 0.1, 0.5, 0.9], [0.1, 0.4, 0.9, 0.4]],
  [[0.15, 0.15, 0.85, 0.15], [0.5, 0.15, 0.5, 0.6], [0.2, 0.9, 0.5, 0.6], [0.8, 0.9, 0.5, 0.6]],
  [[0.2, 0.1, 0.2, 0.9], [0.8, 0.1, 0.8, 0.9], [0.2, 0.9, 0.8, 0.9]],
  [[0.1, 0.6, 0.5, 0.15], [0.5, 0.15, 0.9, 0.6]],
  [[0.2, 0.1, 0.8, 0.1], [0.8, 0.1, 0.8, 0.9]],
  [[0.15, 0.15, 0.85, 0.85], [0.85, 0.15, 0.15, 0.85]],
  [[0.2, 0.1, 0.5, 0.9], [0.8, 0.1, 0.5, 0.9]],
  [[0.1, 0.3, 0.9, 0.3], [0.1, 0.7, 0.9, 0.7]],
  [[0.3, 0.1, 0.3, 0.9], [0.7, 0.1, 0.7, 0.9]],
  [[0.1, 0.15, 0.9, 0.15], [0.5, 0.15, 0.5, 0.9], [0.2, 0.9, 0.8, 0.9]],
];

/* (I) lletres del títol, trams dibuixats a mà */
const TITLE_STROKES = {
  M: [[0, 1, 0, 0], [0, 0, 0.5, 0.6], [0.5, 0.6, 1, 0], [1, 0, 1, 1]],
  A: [[0, 1, 0.5, 0], [0.5, 0, 1, 1], [0.18, 0.66, 0.82, 0.66]],
  T: [[0, 0, 1, 0], [0.5, 0, 0.5, 1]],
  R: [[0, 1, 0, 0], [0, 0, 0.8, 0], [0.8, 0, 0.8, 0.45], [0.8, 0.45, 0, 0.45], [0.3, 0.45, 1, 1]],
  I: [[0.5, 0, 0.5, 1]],
  X: [[0, 0, 1, 1], [1, 0, 0, 1]],
};
const TITLE = "MATRIX";

/* ---------------- motor de pluja de codi (S1 i S3) ---------------- */
class Rain {
  constructor(canvas, opts = {}) {
    this.cv = canvas;
    this.ctx = canvas.getContext("2d");
    this.cell = opts.cell || 14;
    this.head = cssVar("--rain-head", "#eafff5");
    this.bright = cssVar("--rain-bright", "#b0f0d0");
    this.tail = cssVar("--rain-tail", "#208040");
    this.tail2 = cssVar("--rain-tail2", "#309050");
    this.bg = cssVar("--bg", "#000000");
    this.cols = [];
    this.resize();
  }
  resize() {
    const w = this.cv.clientWidth || 960;
    const h = this.cv.clientHeight || 540;
    this.cv.width = w;
    this.cv.height = h;
    const n = Math.max(1, Math.floor(w / this.cell));
    const rows = Math.max(1, Math.floor(h / this.cell));
    while (this.cols.length < n) this.cols.push(this.newCol(rows));
    this.cols.length = n;
  }
  newCol(rows) {
    const trail = 16 + Math.floor(rnd() * 12);
    const cells = [];
    for (let i = 0; i < trail; i++) cells.push(this.newCell());
    const row = Math.floor(rnd() * rows); // cap repartit per la pantalla (pluja ja en marxa)
    return {
      row,
      headRow: row,
      trail,
      cells,
    };
  }
  newCell() {
    if (rnd() < 0.22) return { t: "d", c: String(Math.floor(rnd() * 10)) };
    return { t: "g", i: Math.floor(rnd() * GLYPH_STROKES.length), m: rnd() < 0.25 };
  }
  step(dt) {
    const rows = Math.floor((this.cv.height || 540) / this.cell);
    for (const col of this.cols) {
      col.row += col.speed * dt;
      const r = Math.floor(col.row);
      if (r !== col.headRow) {
        col.headRow = r;
        col.cells.unshift(this.newCell());
        if (col.cells.length > col.trail) col.cells.pop();
      }
      if (rnd() < dt * 1.5) {
        const i = Math.floor(rnd() * col.cells.length);
        col.cells[i] = this.newCell();
      }
      if (col.headRow - col.trail > rows + 4) {
        col.row = -col.trail - rnd() * 6;
        col.cells = col.cells.map(() => this.newCell());
      }
    }
  }
  render(alpha = 1) {
    const ctx = this.ctx;
    const h = this.cv.height || 540;
    const rows = Math.floor(h / this.cell);
    ctx.save();
    ctx.fillStyle = this.bg;
    ctx.fillRect(0, 0, this.cv.width || 960, h);
    ctx.globalAlpha = alpha;
    for (let c = 0; c < this.cols.length; c++) {
      const col = this.cols[c];
      const x = c * this.cell;
      for (let i = 0; i < col.cells.length; i++) {
        const rowIdx = col.headRow - i;
        if (rowIdx < 0 || rowIdx >= rows) continue;
        const y = rowIdx * this.cell;
        const t = i / Math.max(1, col.cells.length - 1);
        const cell = col.cells[i];
        if (i === 0) {
          this.paint(cell, x, y, this.head, 1);
        } else if (i === 1) {
          this.paint(cell, x, y, this.bright, 0.95);
        } else {
          const col2 = mix(this.tail, this.tail2, t);
          this.paint(cell, x, y, col2, Math.max(0.35, 1 - t * 0.6));
        }
      }
    }
    ctx.restore();
  }
  paint(cell, x, y, color, alpha) {
    const ctx = this.ctx;
    const s = this.cell;
    ctx.save();
    ctx.globalAlpha = alpha;
    if (cell.t === "d") {
      ctx.fillStyle = color;
      ctx.font = `${Math.floor(s * 0.75)}px ui-monospace, Menlo, Consolas, monospace`;
      ctx.textBaseline = "alphabetic";
      ctx.fillText(cell.c, x + s * 0.12, y + s * 0.82);
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1, s * 0.11);
      ctx.lineCap = "square";
      if (cell.m) { // girat com en un mirall (A-)
        ctx.translate(x + s / 2, y + s / 2);
        ctx.scale(-1, 1);
        ctx.translate(-(x + s / 2), -(y + s / 2));
      }
      ctx.beginPath();
      for (const poly of GLYPH_STROKES[cell.i]) {
        ctx.moveTo(x + poly[0] * s, y + poly[1] * s);
        for (let k = 2; k < poly.length; k += 2) ctx.lineTo(x + poly[k] * s, y + poly[k + 1] * s);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}

/* ---------------- S1: obertura (pluja → títol) ---------------- */
const OPEN_RAIN_END = 5.5; // (I) ritme provisional
const OPEN_FADE_END = 7.0;
const OPEN_LETTER_STEP = 0.45;

const s1 = {
  t: 0,
  rain: null,
  phase() {
    if (this.t < OPEN_RAIN_END) return "rain";
    if (this.t < OPEN_FADE_END) return "fade";
    return "title";
  },
  tick(dt) {
    this.t += dt;
    if (this.phase() === "title") return; // títol sostingut
    this.rain.step(dt);
  },
  render() {
    const ph = this.phase();
    if (ph === "rain") this.rain.render(1);
    else if (ph === "fade") {
      this.rain.render(Math.max(0, 1 - (this.t - OPEN_RAIN_END) / (OPEN_FADE_END - OPEN_RAIN_END)));
    } else {
      this.renderTitle();
    }
  },
  renderTitle() {
    const ctx = this.rain.ctx;
    const w = this.rain.cv.width || 960;
    const h = this.rain.cv.height || 540;
    ctx.save();
    ctx.fillStyle = this.rain.bg;
    ctx.fillRect(0, 0, w, h);
    const shown = Math.min(TITLE.length, Math.floor((this.t - OPEN_FADE_END) / OPEN_LETTER_STEP) + 1);
    const lw = Math.min(w * 0.12, 110);
    const gap = lw * 0.22;
    const total = TITLE.length * lw + (TITLE.length - 1) * gap;
    let x = (w - total) / 2;
    const y = (h - lw) / 2;
    ctx.strokeStyle = this.rain.head;
    ctx.lineWidth = Math.max(2, lw * 0.09);
    ctx.lineCap = "square";
    ctx.shadowColor = this.rain.bright;
    ctx.shadowBlur = 14;
    for (let i = 0; i < shown; i++) {
      const poly = TITLE_STROKES[TITLE[i]];
      ctx.beginPath();
      for (const s of poly) {
        ctx.moveTo(x + s[0] * lw, y + s[1] * lw);
        for (let k = 2; k < s.length; k += 2) ctx.lineTo(x + s[k] * lw, y + s[k + 1] * lw);
      }
      ctx.stroke();
      x += lw + gap;
    }
    ctx.restore();
  },
  jumpTitle() { this.t = OPEN_FADE_END + TITLE.length * OPEN_LETTER_STEP + 0.2; },
  replay() { this.t = 0; },
};

/* ---------------- S2: terminal verd que s'escriu sol ---------------- */
const S2_HEAD = "1999-12-26 02:47:13 · INBOUND · LINE 07 · SIG 42";
/* textos propis del tribut (no les frases de la pel·lícula) */
const S2_MSGS = [
  "SIGNAL ACQUIRED · ORIGIN MASKED · BUFFER 61%",
  "DECRYPTING PAYLOAD · LAYER 1/3 … OK",
  "DECRYPTING PAYLOAD · LAYER 2/3 … OK",
  "PAYLOAD IS A VOICE · RECIPIENT UNKNOWN",
  "RETRYING CHANNEL 7 … HELD OPEN",
  "LISTENING.",
];
const s2 = {
  idx: 0,
  chars: 0,
  typing: false,
  closeup: false,
  start() {
    $("s2head").textContent = S2_HEAD;
    this.typeMsg();
  },
  typeMsg() {
    this.typing = true;
    this.chars = 0;
    this.closeup = this.idx % 2 === 1; // el muntatge talla a primer pla (I)
    $("s2close").hidden = !this.closeup;
    $("s2crt").hidden = this.closeup;
    this.tickType();
  },
  tickType() {
    const msg = S2_MSGS[this.idx % S2_MSGS.length];
    if (this.chars <= msg.length) {
      const part = msg.slice(0, this.chars);
      $("s2text").textContent = part;
      $("s2closeText").textContent = part;
      this.chars++;
      setTimeout(() => this.tickType(), 40); // (I) velocitat provisional
    } else {
      this.typing = false;
      setTimeout(() => {
        $("s2text").textContent = "";
        $("s2closeText").textContent = "";
        this.idx++;
        this.typeMsg();
      }, 1500); // (I) pausa provisional
    }
  },
};

/* ---------------- S3: consola de la nau ---------------- */
/* (A-) ~10-15 monitors penjats a altures diferents; la majoria amb
   pluja, alguns amb gràfics blaus, mapes i retícules magenta/cian.
   Disposició i quantitats: provisionals (I). */
const S3_MONITORS = [
  { x: 2, y: 5, w: 15, h: 26, kind: "rain" },
  { x: 18, y: 10, w: 12, h: 21, kind: "burst" },
  { x: 31, y: 4, w: 14, h: 25, kind: "rain" },
  { x: 46, y: 8, w: 12, h: 21, kind: "map" },
  { x: 59, y: 3, w: 14, h: 26, kind: "rain" },
  { x: 74, y: 9, w: 12, h: 21, kind: "reticle" },
  { x: 87, y: 5, w: 11, h: 20, kind: "rain" },
  { x: 5, y: 31, w: 13, h: 23, kind: "burst" },
  { x: 19, y: 34, w: 12, h: 21, kind: "rain" },
  { x: 54, y: 31, w: 13, h: 22, kind: "reticle" },
  { x: 69, y: 32, w: 13, h: 22, kind: "rain" },
  { x: 83, y: 34, w: 12, h: 21, kind: "map" },
  { x: 3, y: 57, w: 14, h: 23, kind: "rain" },
  { x: 20, y: 59, w: 12, h: 20, kind: "map" },
  { x: 86, y: 58, w: 12, h: 21, kind: "rain" },
];

function drawStaticMonitor(ctx, w, h, kind) {
  ctx.save();
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2;
  if (kind === "burst") { // gràfics blaus (A-)
    ctx.strokeStyle = cssVar("--s3-blue", "#38c8e8");
    ctx.lineWidth = 1.4;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * w * 0.06, cy + Math.sin(ang) * h * 0.06);
      ctx.lineTo(cx + Math.cos(ang) * w * 0.42, cy + Math.sin(ang) * h * 0.42);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.1, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === "map") { // mapes (A-)
    ctx.strokeStyle = cssVar("--s3-blue", "#38c8e8");
    ctx.fillStyle = cssVar("--s3-blue", "#38c8e8");
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (h / 4) * i;
      ctx.beginPath(); ctx.moveTo(w * 0.08, y); ctx.lineTo(w * 0.92, y); ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const x = w * (0.12 + 0.15 * i);
      ctx.fillRect(x - 3, h * 0.24 - 3, 6, 6);
      ctx.fillRect(x - 3, h * 0.62 - 3, 6, 6);
    }
  } else { // retícules magenta i cian (A-)
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = cssVar("--s3-magenta", "#e040c0");
    ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h) * 0.34, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = cssVar("--s3-cyan", "#40e0e0");
    ctx.beginPath(); ctx.arc(cx, cy, Math.min(w, h) * 0.2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.45, cy); ctx.lineTo(cx + w * 0.45, cy);
    ctx.moveTo(cx, cy - h * 0.4); ctx.lineTo(cx, cy + h * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}

const s3 = {
  rains: [],
  built: false,
  build() {
    if (this.built) return;
    this.built = true;
    const cabin = $("cabin");
    for (const m of S3_MONITORS) {
      const mon = document.createElement("div");
      mon.className = "mon k-" + m.kind;
      mon.style.left = m.x + "%";
      mon.style.top = m.y + "%";
      mon.style.width = m.w + "%";
      mon.style.height = m.h + "%";
      const cv = document.createElement("canvas");
      cv.width = 240;
      cv.height = 180;
      mon.appendChild(cv);
      cabin.appendChild(mon);
      if (m.kind === "rain") {
        this.rains.push(new Rain(cv, { cell: 8 }));
      } else {
        drawStaticMonitor(cv.getContext("2d"), 240, 180, m.kind);
      }
    }
    const kb = $("keyboard");
    for (let r = 0; r < 4; r++) {
      const row = document.createElement("div");
      row.className = "krow";
      for (let k = 0; k < 14; k++) {
        const key = document.createElement("span");
        key.className = "key";
        row.appendChild(key);
      }
      kb.appendChild(row);
    }
  },
  tick(dt) {
    for (const r of this.rains) r.step(dt);
  },
  render() {
    for (const r of this.rains) r.render(1);
  },
};

/* ---------------- S4: nmap / ssh de la Trinity (Reloaded) ---------------- */
/* Estructura segons el dossier (A-/B): escaneig nmap amb port SSH
   obert, exploit que reinicia la contrasenya de root, connexió ssh,
   ordre per apagar nodes, «access granted», llista de nodes offline
   i esquema de xarxa. Ordres unix reals (nmap, ssh) amb noms i
   paràmetres propis del tribut (I). Verd blavós, no el verd de 1999. */
const S4 = {
  stage: 0,
  buf: "",
  passOpen: false,
  warnOpen: false,
  dots: "",
  out: null,
  out_(line) {
    this.out.textContent = (this.out.textContent ? this.out.textContent + "\n" : "") + line;
  },
  prompt() {
    return this.stage >= 3 && this.sshDone ? "root@node07:~# " : "node07:~$ ";
  },
  sshDone: false,
  reset() {
    this.stage = 0;
    this.buf = "";
    this.dots = "";
    this.sshDone = false;
    $("s4pass").hidden = true;
    $("s4warn").hidden = true;
    $("s4grant").hidden = true;
    $("s4schema").hidden = true;
    this.out.textContent = "";
    this.out_("NODE07 · SESSION UPLINK 7 · 03:41:22");
    this.out_("// objectiu: trobar el node de la graella i apagar-lo");
    this.sync();
  },
  sync() {
    $("s4prompt").textContent = this.prompt();
    $("s4buf").textContent = this.buf;
  },
  key(e) {
    if (this.passOpen) {
      if (e.key === "Enter") {
        this.passOpen = false;
        $("s4pass").hidden = true;
        this.grant();
      } else if (e.key === "Backspace") {
        this.dots = this.dots.slice(0, -1);
        $("s4dots").textContent = this.dots;
      } else if (e.key.length === 1) {
        this.dots += "*";
        $("s4dots").textContent = this.dots;
      }
      return;
    }
    if (this.warnOpen) {
      this.warnOpen = false;
      $("s4warn").hidden = true;
      if (e.key === "y" || e.key === "Y") this.shutdown();
      else this.out_("shutdown abortat. torna a executar nodectl per reintentar.");
      return;
    }
    if (!$("s4schema").hidden) {
      $("s4schema").hidden = true;
      return;
    }
    if (e.key === "Enter") {
      const cmd = this.buf.trim();
      this.buf = "";
      this.sync();
      this.run(cmd);
    } else if (e.key === "Backspace") {
      this.buf = this.buf.slice(0, -1);
      this.sync();
    } else if (e.key.length === 1) {
      this.buf += e.key;
      this.sync();
    }
  },
  run(cmd) {
    this.out_("$ " + cmd);
    if (this.stage === 0) {
      if (/^nmap\s/.test(cmd)) this.scan();
      else this.unknown(cmd);
    } else if (this.stage === 1) {
      if (/^rootreset\s/.test(cmd)) this.exploit();
      else this.unknown(cmd);
    } else if (this.stage === 2) {
      if (/^ssh\s/.test(cmd)) this.ssh();
      else this.unknown(cmd);
    } else if (this.stage === 3) {
      if (/^nodectl\s/.test(cmd)) {
        this.warnOpen = true;
        $("s4warn").hidden = false;
      } else this.unknown(cmd);
    } else {
      this.unknown(cmd);
    }
  },
  scan() {
    this.out_("Starting tribute scan · nmap 2.54BETA25"); // versió real (B)
    this.out_("Scanning 10.7.0.0/24 …");
    this.out_("PORT      STATE  SERVICE");
    this.out_("22/tcp    open   ssh");
    this.out_("OS detection: signature unknown.");
    this.out_("1 host up: 10.7.0.4 — ssh reachable.");
    this.out_("// següent: reinicia l'accés root a 10.7.0.4");
    this.stage = 1;
  },
  exploit() {
    /* (I) nom d'eina propi del tribut; l'exploit SSH1 CRC32 és real (B) */
    this.out_("rootreset v0.3 — ssh1 crc32 exploit");
    this.out_("negotiating … ssh1 OK");
    this.out_("overflow crc32 … OK");
    this.out_("root password reset: accepted");
    this.out_("// següent: ssh root@10.7.0.4");
    this.stage = 2;
  },
  ssh() {
    this.passOpen = true;
    this.dots = "";
    $("s4dots").textContent = "";
    $("s4pass").hidden = false;
  },
  grant() {
    this.out_("ssh: root@10.7.0.4: access granted");
    $("s4grant").hidden = false;
    this.sshDone = true;
    setTimeout(() => {
      $("s4grant").hidden = true;
      this.stage = 3;
      this.out_("// següent: nodectl per apagar la graella");
      this.sync();
    }, 1200); // (I) durada provisional
  },
  shutdown() {
    /* l'avís i el (y/n) són estructura de la pel·lícula (A-); el text és propi */
    this.out_("nodectl --grid t3 --range 21-40");
    this.out_("node 21 … offline");
    this.out_("node 22 … offline");
    this.out_("node 23 … offline");
    this.out_("node 24 … offline");
    this.out_("sector t3 disconnectat.");
    this.stage = 4;
    this.schema();
  },
  schema() {
    const sc = $("s4schema");
    sc.hidden = false;
    const bus = document.createElement("div");
    bus.className = "bus";
    sc.appendChild(bus);
    const nodes = [
      [8, 18], [24, 18], [40, 18], [56, 18], [72, 18],
      [16, 52], [32, 52], [48, 52], [64, 52], [80, 52],
      [10, 84], [30, 84], [50, 84], [70, 84],
    ];
    for (const [x, y] of nodes) {
      const n = document.createElement("div");
      n.className = "snode";
      n.style.left = x + "%";
      n.style.top = y + "%";
      n.textContent = "N" + String(x).padStart(2, "0");
      sc.appendChild(n);
      const stem = document.createElement("div");
      stem.className = "stem";
      stem.style.left = x + "%";
      stem.style.top = Math.min(y, 40) + "%";
      stem.style.height = Math.abs(y - 40) + "%";
      sc.appendChild(stem);
    }
    const label = document.createElement("div");
    label.className = "slabel";
    label.textContent = "SECTORS OFFLINE: T3";
    sc.appendChild(label);
  },
  unknown(cmd) {
    this.out_("sh: " + (cmd || "") + ": command not found");
  },
};

/* ---------------- navegació i bucle ---------------- */
const state = { view: "s1" };
const REDUCED = typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function setView(v) {
  state.view = v;
  for (const id of ["s1", "s2", "s3", "s4"]) {
    $("view-" + id).hidden = id !== v;
    $("tab-" + id).setAttribute("aria-selected", id === v ? "true" : "false");
  }
  document.body.className = "view-" + v;
  if (v === "s3") s3.build();
}

function init() {
  s1.rain = new Rain($("rain"), { cell: 20 });
  s2.start();
  S4.out = $("s4out");
  S4.reset();
  for (const id of ["s1", "s2", "s3", "s4"]) {
    $("tab-" + id).addEventListener("click", () => setView(id));
  }
  $("btn-replay").addEventListener("click", () => { s1.replay(); setView("s1"); });
  window.addEventListener("keydown", (e) => {
    if (e.key === "F1") { setView("s1"); e.preventDefault(); return; }
    if (e.key === "F2") { setView("s2"); e.preventDefault(); return; }
    if (e.key === "F3") { setView("s3"); e.preventDefault(); return; }
    if (e.key === "F4") { setView("s4"); e.preventDefault(); return; }
    if (state.view === "s4") {
      S4.key(e);
      if (e.key.length === 1 || e.key === "Enter" || e.key === "Backspace") e.preventDefault();
    }
    /* S2: cap reacció a tecles de l'usuari — la màquina escriu sola (A-) */
  });
  window.addEventListener("resize", () => { s1.rain.resize(); });
  setView("s1");

  let last = 0;
  function loop(ts) {
    const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0.016;
    last = ts;
    if (!REDUCED) {
      s1.tick(dt);
      s3.tick(dt);
    }
    if (state.view === "s1") s1.render();
    if (state.view === "s3") { s3.render(); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

/* hooks de chrome per a captures i proves */
window.MATRIX = {
  state,
  setView,
  replay: () => s1.replay(),
  jumpTitle: () => { s1.jumpTitle(); setView("s1"); },
  submit: (cmd) => { S4.buf = cmd; S4.sync(); S4.key({ key: "Enter", preventDefault() {} }); },
  press: (key) => S4.key({ key, preventDefault() {} }),
  monitorCount: () => S3_MONITORS.length,
  rainCols: () => s1.rain ? s1.rain.cols.length : 0,
  phase: () => s1.phase(),
  stage: () => S4.stage,
  s2: () => ({ idx: s2.idx, chars: s2.chars, closeup: s2.closeup }),
};

init();