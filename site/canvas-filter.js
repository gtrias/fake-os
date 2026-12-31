// ctx.filter for browsers whose 2D canvas has none (Safari). Load it before the scripts that draw.
// Knows "none", "blur(<n>px)" and "brightness(<0..1>)", one at a time: what the tributes use. Where the browser has
// ctx.filter, this file does nothing.
// While a filter is set, the context gets its own drawing methods: each one draws on a spare canvas, softens that, and
// puts it on the page's canvas with the alpha, blending and clip of the moment. Without a filter nothing is in the way.
(() => {
  const C = globalThis.CanvasRenderingContext2D, P = C?.prototype;
  if (!P || "filter" in P) return;
  const STYLE = ["fillStyle", "strokeStyle", "lineWidth", "lineCap", "lineJoin", "miterLimit", "lineDashOffset", "font", "textAlign", "textBaseline", "direction", "letterSpacing", "wordSpacing", "fontKerning", "imageSmoothingEnabled", "imageSmoothingQuality"];
  const pairs = (a) => a.flatMap((v, i) => i % 2 ? [] : [[v, a[i + 1]]]);
  const box = (x, y, w, h) => [[x, y], [x + w, y], [x, y + h], [x + w, y + h]], round = (x, y, rx, ry = rx) => box(x - rx, y - ry, 2 * rx, 2 * ry);
  // Points around what each method adds to the path.
  const PATH = {
    moveTo: (...a) => pairs(a), lineTo: (...a) => pairs(a), quadraticCurveTo: (...a) => pairs(a), bezierCurveTo: (...a) => pairs(a), arcTo: (a, b, c, d) => pairs([a, b, c, d]),
    arc: (x, y, r) => round(x, y, r), ellipse: (x, y, a, b) => round(x, y, Math.max(a, b)), rect: box, roundRect: box, closePath: () => [],
  };
  // Points around what each method draws; null: not known, so the whole canvas.
  const DRAW = {
    fill: (s, path) => typeof path === "object" ? null : s.points, stroke: (s, path) => path ? null : s.points,
    fillRect: (s, ...a) => box(...a), strokeRect: (s, ...a) => box(...a), fillText: () => null, strokeText: () => null,
    drawImage: (s, i, ...a) => a.length > 4 ? box(...a.slice(4)) : a.length > 2 ? box(...a) : box(a[0], a[1], i.naturalWidth || i.videoWidth || i.width, i.naturalHeight || i.videoHeight || i.height),
  };
  const spare = [0, 1].map(() => document.createElement("canvas").getContext("2d"));
  const states = new WeakMap();
  const place = (m, points) => points.map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]);

  // A spare canvas, empty in w × h and a little around it, because a stretched picture also takes from its neighbours.
  // It only grows, so a page that draws all the time makes no new ones.
  function clean(g, width, height) {
    const w = width + 8, h = height + 8;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    if (g.canvas.width < w || g.canvas.height < h) { g.canvas.width = Math.max(w, g.canvas.width); g.canvas.height = Math.max(h, g.canvas.height); } else g.clearRect(0, 0, w, h);
  }
  // Five weights in a row have the variance of their distance, squared: a Gaussian of that size.
  function soften(from, to, w, h, dx, dy) {
    clean(to, w, h); to.globalCompositeOperation = "lighter";
    for (const [i, part] of [1, 4, 6, 4, 1].entries()) { to.globalAlpha = part / 16; to.drawImage(from.canvas, 0, 0, w, h, (i - 2) * dx, (i - 2) * dy, w, h); }
  }

  function paint(ctx, s, name, args) {
    const [, kind, value] = /^\s*(blur|brightness)\(\s*([\d.]+)(?:px)?\s*\)\s*$/.exec(s.filter) ?? [], amount = Number(value), m = ctx.getTransform(), { width, height } = ctx.canvas;
    const usesPath = (name === "fill" && typeof args[0] !== "object") || (name === "stroke" && !args[0]);
    if (!kind || (kind === "blur" && !amount) || (usesPath && !s.path)) return P[name].apply(ctx, args);
    const blur = kind === "blur" ? amount : 0, edge = Math.ceil(blur * 3);
    // The part of the canvas that this can touch, with the room that the blur needs around it.
    let left = -edge, top = -edge, right = width + edge, bottom = height + edge;
    const points = DRAW[name](s, ...args);
    if (points) {
      const at = usesPath ? points : place(m, points), pen = /^stroke/.test(name) ? ctx.lineWidth * Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) * (ctx.lineJoin === "miter" ? ctx.miterLimit / 2 : 1) : 0, more = edge + pen + 2;
      for (const [x, y] of at) if (!Number.isFinite(x + y)) return undefined;
      const xs = at.map((p) => p[0]), ys = at.map((p) => p[1]);
      left = Math.max(left, Math.floor(Math.min(...xs) - more)); right = Math.min(right, Math.ceil(Math.max(...xs) + more));
      top = Math.max(top, Math.floor(Math.min(...ys) - more)); bottom = Math.min(bottom, Math.ceil(Math.max(...ys) + more));
    }
    if (!(right > left && bottom > top)) return undefined;
    // A wide blur is done small and stretched: the same picture for much less work.
    const k = blur > 1.2 ? 1.2 / blur : 1, w = Math.ceil((right - left) * k), h = Math.ceil((bottom - top) * k), [a, b] = spare;
    clean(a, w, h); a.save();
    for (const key of STYLE) if (key in ctx) a[key] = ctx[key];
    a.setLineDash(ctx.getLineDash()); a.setTransform(k, 0, 0, k, -left * k, -top * k); a.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    if (usesPath) { const path = pathNow(s, m); if (name === "fill") a.fill(path, ...args); else a.stroke(path); } else a[name](...args);
    a.restore();
    if (blur) { soften(a, b, w, h, blur * k, 0); soften(b, a, w, h, 0, blur * k); } else if (amount < 1) { a.globalCompositeOperation = "source-atop"; a.globalAlpha = 1 - amount; a.fillStyle = "#000"; a.fillRect(0, 0, w, h); }
    P.save.call(ctx); P.setTransform.call(ctx, 1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    P.drawImage.call(ctx, a.canvas, 0, 0, w, h, left, top, w / k, h / k); P.restore.call(ctx);
    return undefined;
  }

  // The path so far, in the coordinates of matrix m: a page may turn or scale the canvas between two parts of a path.
  function pathNow(s, m) {
    const o = s.matrix;
    if (["a", "b", "c", "d", "e", "f"].some((key) => o[key] !== m[key])) { const path = new Path2D(); path.addPath(s.path, m.inverse().multiply(o)); s.path = path; s.matrix = m; }
    return s.path;
  }

  const own = { // the methods of a context while a filter is set
    save() { states.get(this).stack.push(states.get(this).filter); P.save.call(this); },
    restore() { const s = states.get(this); P.restore.call(this); set(this, s.stack.pop() ?? "none"); }, // the state before the first filter had none
    beginPath() { const s = states.get(this); P.beginPath.call(this); s.path = new Path2D(); s.matrix = this.getTransform(); s.points = []; },
  };
  for (const [name, around] of Object.entries(PATH)) if (P[name]) own[name] = function (...args) {
    const s = states.get(this); P[name].apply(this, args); if (!s.path) return;
    const m = this.getTransform(); pathNow(s, m)[name](...args); s.points.push(...place(m, around(...args)));
  };
  for (const name of Object.keys(DRAW)) own[name] = function (...args) { return paint(this, states.get(this), name, args); };

  function set(ctx, filter) {
    let s = states.get(ctx);
    if (!s) { if (filter === "none") return; states.set(ctx, s = { filter, stack: [], path: null, matrix: null, points: [] }); Object.assign(ctx, own); }
    s.filter = filter;
    if (filter === "none" && !s.stack.length) { states.delete(ctx); for (const name of Object.keys(own)) delete ctx[name]; }
  }
  Object.defineProperty(P, "filter", { configurable: true, enumerable: true, get() { return states.get(this)?.filter ?? "none"; }, set(value) { set(this, String(value).trim() || "none"); } });
})();
