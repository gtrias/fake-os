/* SKYGLASS — the studio: turns the numbers of head.js and world.js into pictures with the colours of the film.
   The four files that begin with "part" run once more in a worker made of their own text, so a slow machine still
   answers every key and nothing is loaded twice; without workers they run in the page. */
"use strict";
(function (part) { const root = typeof window === "undefined" ? globalThis : window; (root.PARTS ??= []).push(part); part(root); })(function (root) {
  const worker = typeof WorkerGlobalScope !== "undefined" && root instanceof WorkerGlobalScope;
  const node = typeof module !== "undefined", R = root.RASTER ?? (node && require("./raster.js")), HEAD = root.HEAD ?? (node && require("./head.js")), WORLD = root.WORLD ?? (node && require("./world.js"));
  const { clamp, smooth, noise, hash } = R;

  /* Colour for each brightness, read on the frames as the middle colour of all points of that brightness.
     p: how bright the darkest twentieth, the middle and the brightest twentieth of the picture are */
  const GRADE = {
    close: { r: "0:#03090f 16:#080f16 32:#0c272c 56:#184649 84:#3a6061 116:#5c7d7a 150:#8b9e96 190:#a9c4c5 240:#e2ead8", p: [30, 98, 160] },
    crossing: { r: "0:#010b0f 16:#08161c 32:#0a282c 56:#1e4245 84:#3c5d60 116:#5e7d7d 150:#849d99 190:#a9c4c5 240:#e2ead8", p: [18, 54, 142] },
    side: { r: "0:#00080a 16:#021518 32:#022a32 56:#0f484f 84:#306167 116:#5e7d7d 150:#859c97 190:#b6c4b8 240:#f0f2e0", p: [12, 30, 135] },
    band: { r: "0:#030b0c 16:#090f11 32:#122629 56:#2b3d3f 84:#49585a 116:#6b7878 150:#8f9a97 190:#bdc3b9 240:#eef0e2", p: [10, 28, 110] },
    town: { r: "0:#030a0d 16:#09171a 32:#10272e 56:#263e4a 84:#475863 116:#69777f 150:#8d989a 190:#b6bfbe 240:#e8ede6", p: [27, 62, 132] },
    above: { r: "0:#02080b 16:#061316 32:#14272a 56:#2d3b3d 84:#495a59 116:#6a7a77 150:#8d9a92 190:#b6c2b8 240:#e6ecdf", p: [17, 122, 172] },
    deck: { r: "0:#000b11 16:#001620 32:#012b37 56:#044c54 84:#176d6e 116:#4a8781 150:#7da198 190:#c1bda6 240:#efead2", p: [10, 40, 120] },
    skin: { r: "0:#04070a 16:#0a0d11 32:#1a2321 56:#363a35 84:#56554f 116:#77746f 150:#96938b 190:#bab7ac 240:#e8e6da" },
    lone: { r: "0:#020b10 16:#04151c 32:#062a35 56:#164a55 84:#3d6d72 116:#84968a 150:#bdb79a 190:#d8d2b2 240:#f2ecd0" },
    print: { r: "0:#0c0c0b 40:#35332e 90:#77736a 140:#aea99b 190:#d6d0bf 240:#f1ecdd" },
  };
  for (const g of Object.values(GRADE)) {
    const stops = g.r.split(" ").map((s) => { const [v, c] = s.split(":#"), n = parseInt(c, 16); return [+v, n >> 16, n >> 8 & 255, n & 255]; }), t = g.table = new Uint8Array(256 * 3);
    for (let v = 0, i = 0; v < 256; v++) { while (i < stops.length - 2 && v > stops[i + 1][0]) i++; const [a, b] = [stops[i], stops[i + 1]], k = (v - a[0]) / (b[0] - a[0]); for (let c = 0; c < 3; c++) t[v * 3 + c] = clamp(Math.round(a[c + 1] + (b[c + 1] - a[c + 1]) * k), 0, 255); }
  }
  function develop(shot, name) {
    const { w, h, l } = shot, g = GRADE[name], out = new Uint8ClampedArray(w * h * 4), some = Float32Array.from({ length: 4000 }, (_, i) => l[Math.floor(i / 4000 * l.length)]).sort(), q = (k) => some[Math.floor(k * 3999)];
    const xs = [0, q(.05) + 1e-4, q(.5) + 2e-4, q(.95) + 3e-4, Math.max(1.6, q(.95) * 1.8)], ys = [0, ...g.p, 245];
    for (let o = 0; o < w * h; o++) { const v = l[o]; let i = 0; while (i < 3 && v > xs[i + 1]) i++; const y = clamp(Math.round(ys[i] + (ys[i + 1] - ys[i]) * (v - xs[i]) / (xs[i + 1] - xs[i])), 0, 255) * 3; out[o * 4] = g.table[y]; out[o * 4 + 1] = g.table[y + 1]; out[o * 4 + 2] = g.table[y + 2]; out[o * 4 + 3] = 255; }
    return out;
  }

  /* the four places of a head that the machine marks: top, ear, brow, chin */
  const MARKS = { hair: [0, .62, .70], ear: [-.84, .07, -.12], brow: [.31, .25, .70], chin: [0, -.82, .74] };

  const MAKE = {
    place({ name, w, h, grade = name, blur = .8, move = 0, bloom = .5, grain = .03, ...o }) {
      const shot = WORLD.lens(WORLD.PLACES[name](w, h, o), { blur, move, bloom, grain }), out = { w, h, rgba: develop(shot, grade) };
      if (shot.who) out.who = HEAD.project(shot.cam, w, h, shot.who); return out;
    },
    /* a face as a camera sees it. fix 0 … 1: how much of the shadow the light correction takes out */
    face({ person, age, w, h, grade = "skin", fix = 0, guess = 0, ...o }) {
      const p = HEAD.face(person), q = HEAD.portrait(p, age, { w, h, fill: .03 + .30 * fix, back: .10 + .1 * fix, key: 1.05, ...o }), T = GRADE[grade].table, out = new Uint8ClampedArray(w * h * 4), lum = new Float32Array(w * h);
      for (let i = 0; i < w * h; i++) lum[i] = q[i * 4] * .32 + q[i * 4 + 1] * .52 + q[i * 4 + 2] * .16;
      const most = o.bright ?? 228, tone = (v) => Math.round(most * Math.pow(1 - Math.exp(-v * 1.55), .84));
      for (let i = 0; i < w * h; i++) { if (!q[i * 4 + 3]) continue; const v = clamp(tone(lum[i]) + (hash(i % w, i / w | 0, 3) - .5) * 7, 0, 255), t = Math.round(v) * 3, m = lum[i] || 1e-3; for (let c = 0; c < 3; c++) out[i * 4 + c] = T[t + c] * (1 + .15 * clamp(q[i * 4 + c] / m - 1, -.5, .6)); out[i * 4 + 3] = 255; }
      /* what the camera did not see, the machine fills in: flat blocks */
      if (guess > .02) {
        const b = Math.max(3, Math.round(h / 38));
        for (let y = 0; y < h; y += b) for (let x = 0; x < w; x += b) {
          let s = 0, n = 0; for (let j = y; j < Math.min(h, y + b); j++) for (let i = x; i < Math.min(w, x + b); i++) if (q[(j * w + i) * 4 + 3] && q.raster.m[j * w + i] === 1 && q.raster.a[(j * w + i) * 8 + 1] > -.95) { s += lum[j * w + i]; n++; }
          if (n < b * b * .4) continue; s /= n; if (s > .085 * guess + .02) continue;
          const v = Math.round(26 + 20 * hash(x / b, y / b, 5)); for (let j = y; j < Math.min(h, y + b); j++) for (let i = x; i < Math.min(w, x + b); i++) { const o = (j * w + i) * 4; if (!out[o + 3]) continue; const edge = j === y || i === x ? .5 : 1; out[o] = v * .35 * edge; out[o + 1] = v * 1.05 * edge; out[o + 2] = v * 1.12 * edge; }
        }
      }
      const marks = {}; for (const [k, at] of Object.entries(MARKS)) marks[k] = HEAD.project(q.cam, w, h, at).map((v, i) => v / (i ? h : w));
      return { w, h, rgba: out, marks };
    },
    /* the head made of points, for the search */
    points({ person, age, w, h, yaw = 0, pitch = 0, tall = 2.7, x = 0, y = -.28 }) {
      const p = HEAD.face({ ...person, hair: "bald", skin: .62 }), q = HEAD.portrait(p, age, { w, h, yaw, pitch, tall, x, y, lamp: -yaw + 6, high: 20, fill: .3, key: .8, back: 0, bare: true }), A = q.raster.a, Z = q.raster.z, out = new Uint8ClampedArray(w * h * 4), V = q.cam.f;
      for (let o = 0; o < w * h; o++) {
        if (!Z[o]) continue; const j = o * 8, l = 1 / (Math.hypot(A[j + 3], A[j + 4], A[j + 5]) || 1), face = -(A[j + 3] * V[0] + A[j + 4] * V[1] + A[j + 5] * V[2]) * l, low = smooth(-1.05, -1.6, A[j + 1]);
        const lit = clamp((q[o * 4] * .4 + q[o * 4 + 1] * .6) * 1.7), rim = Math.pow(1 - clamp(face), 1.7) * (1 - low * .6), u = A[j + 6] * 236, v = A[j + 7] * 200, on = u % 1 < .52 && v % 1 < .55, top = smooth(-.1, .7, A[j + 1]);
        const body = (.30 + .72 * lit) * (1 - .5 * low), dots = on ? .12 + .26 * top + .5 * rim : -.02 - .10 * top - .20 * rim, k = clamp(body + dots * (.55 + .5 * lit)), wh = clamp(rim * 1.25 * (on ? 1 : .55));
        out[o * 4] = 2 + 6 * k + wh * 178; out[o * 4 + 1] = 26 + 162 * k + wh * (196 - 162 * k) * .9; out[o * 4 + 2] = 34 + 148 * k + wh * (182 - 148 * k) * .85; out[o * 4 + 3] = 255 * clamp(.86 + .14 * k - low * .25);
      }
      const marks = {}, n = { hair: [0, .3, 1], ear: [-1, 0, .25], brow: [.35, .1, 1], chin: [0, -.1, 1] }; for (const [k, at] of Object.entries(MARKS)) marks[k] = [...HEAD.project(q.cam, w, h, at).map((v, i) => v / (i ? h : w)), -(n[k][0] * V[0] + n[k][1] * V[1] + n[k][2] * V[2])];
      return { w, h, rgba: out, marks };
    },
    globe({ size, turn, dark = 0 }) {
      const g = WORLD.globe(size, { turn, dark }), out = new Uint8ClampedArray(size * size * 4);
      for (let i = 0; i < size * size; i++) { const v = Math.min(1, g.l[i]); if (!v) continue; const a = g.land[i]; const w = v * v; out[i * 4] = a ? 58 + 160 * w : 16 + 170 * w; out[i * 4 + 1] = a ? 140 + 104 * w : 98 + 138 * w; out[i * 4 + 2] = a ? 172 + 78 * w : 158 + 92 * w; out[i * 4 + 3] = 255 * Math.min(1, 1.15 * Math.pow(v, .55)); }
      return { w: size, h: size, rgba: out, spots: [[.55, -2.15], [.10, -2.3], [-.35, -1.45], [.95, -1.55]].map(([a, b]) => g.at(a, b)) };
    },
  };
  const make = (kind, o) => MAKE[kind](o);

  if (worker) root.onmessage = ({ data }) => { try { const r = make(data.kind, data.o); root.postMessage({ key: data.key, r }, [r.rgba.buffer]); } catch (e) { root.postMessage({ key: data.key, error: String(e && e.stack || e) }); } };

  /* the page's side: ask for a picture by name; it comes when it is ready, the newest wish first */
  class Studio {
    constructor(onpicture) {
      this.done = new Map(); this.wishes = new Map(); this.busy = null; this.onpicture = onpicture; this.size = 1;   // size: a smaller one makes coarser pictures, for the tests
      try { const code = root.PARTS.map((part) => `(${part})(self);`).join("\n"), url = URL.createObjectURL(new Blob(["\"use strict\";\n", code], { type: "text/javascript" })); this.worker = new Worker(url); this.worker.onmessage = ({ data }) => this.take(data); this.worker.onerror = () => { this.worker = null; this.busy = null; this.next(); }; } catch { this.worker = null; }
    }
    /* `slot`: an older wish for the same slot is forgotten when it has not begun */
    get(key, kind, o, slot = key) {
      const have = this.done.get(key); if (have) { this.done.delete(key); this.done.set(key, have); return have; }
      if (this.busy !== key) { for (const [k, w] of this.wishes) if (w.slot === slot && k !== key) this.wishes.delete(k); if (!this.wishes.has(key)) this.wishes.set(key, { kind, o, slot }); this.next(); }
      return null;
    }
    get waiting() { return !!this.busy || this.wishes.size > 0; }
    next() {
      if (this.busy || !this.wishes.size) return; const rank = ([, w]) => w.kind !== "place" ? 0 : { close: 1, side: 2 }[w.o.name] ?? 3, [key, { kind, o }] = [...this.wishes].reduce((a, b) => rank(b) < rank(a) ? b : a);   // faces first
      this.wishes.delete(key); this.busy = key; if (this.size !== 1) for (const n of ["w", "h", "size"]) if (o[n]) o[n] = Math.round(o[n] * this.size);
      if (this.worker) this.worker.postMessage({ key, kind, o }); else setTimeout(() => this.take({ key, r: make(kind, o) }), 0);
    }
    take({ key, r, error }) {
      this.busy = null; if (error) { console.error(error); this.next(); return; }
      const c = document.createElement("canvas"); c.width = r.w; c.height = r.h; c.getContext("2d").putImageData(new ImageData(r.rgba, r.w, r.h), 0, 0);
      this.done.set(key, { ...r, rgba: null, c }); while (this.done.size > 90) this.done.delete(this.done.keys().next().value); this.next(); this.onpicture(key);
    }
  }

  root.STUDIO = { make, Studio, GRADE, MARKS };
  if (node) module.exports = root.STUDIO;
});
