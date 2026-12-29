"use strict";
/* The dark deck, drawn a column at a time on a small canvas. It has no drawing of the thing that moves: only its shadow on the lamps. */
const FressaDeck = (() => {
  const T = 64, SUB = 4; /* texture side, light samples a square */
  const noise = (seed) => { let n = seed; return () => (n = n * 16807 % 2147483647) / 2147483647; };
  /* A texture is colour that takes light and colour that gives it. */
  function texture(paint) {
    const c = document.createElement("canvas"); c.width = T * 2; c.height = T; const g = c.getContext("2d", { willReadFrequently: true });
    g.fillStyle = "#000"; g.fillRect(0, 0, T * 2, T); g.save(); g.beginPath(); g.rect(0, 0, T, T); g.clip();
    paint(g, (f) => { g.restore(); g.save(); g.translate(T, 0); g.beginPath(); g.rect(0, 0, T, T); g.clip(); f(); });
    return g.getImageData(0, 0, T * 2, T).data;
  }
  const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const speckle = (g, seed, n, a) => { const r = noise(seed); for (let i = 0; i < n; i++) box(g, r() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * .6})`, r() * T, r() * T, 1 + r() * 5, 1); };
  function wall(g) {
    box(g, "#7c8494", 0, 0, T, T); box(g, "#5a6170", 0, 0, T, 7); box(g, "#3c414c", 0, 7, T, 2); box(g, "#8d95a4", 4, 12, 26, 30); box(g, "#8d95a4", 34, 12, 26, 30);
    for (let i = 0; i < 6; i++) box(g, "#444a57", 38, 16 + i * 4, 18, 2);
    box(g, "#343944", 0, 45, T, 3); box(g, "#666e7e", 0, 48, T, 12); box(g, "#262a32", 0, 60, T, 4); box(g, "#3c414c", 31, 9, 2, 36); box(g, "#a8aebb", 4, 12, 26, 1); speckle(g, 5, 130, .16);
  }
  const TEX = {};
  function textures() {
    TEX["#"] = texture((g) => wall(g));
    TEX.X = texture((g) => { box(g, "#59605f", 0, 0, T, T); g.strokeStyle = "#8a918f"; g.lineWidth = 7; g.strokeRect(3, 3, 58, 58); g.beginPath(); g.moveTo(4, 4); g.lineTo(60, 60); g.moveTo(60, 4); g.lineTo(4, 60); g.stroke(); box(g, "#4a504f", 22, 22, 20, 20); g.strokeStyle = "#7d5550"; g.lineWidth = 2; g.strokeRect(25, 25, 14, 14); speckle(g, 9, 160, .18); });
    const desk = texture((g, lit) => {
      wall(g); box(g, "#b9b4a6", 6, 13, 52, 38); box(g, "#1b1c1c", 11, 17, 34, 27); box(g, "#2a2a2a", 49, 20, 6, 20); box(g, "#8c877b", 4, 51, 56, 6);
      lit(() => { box(g, "#0b4016", 13, 19, 30, 23); box(g, "#14bf5e", 14, 20, 28, 2); box(g, "#1a8a45", 14, 25, 7, 4); box(g, "#1a8a45", 14, 31, 7, 4); box(g, "#1a8a45", 23, 25, 19, 3); for (let i = 0; i < 4; i++) box(g, "#54a86a", 24, 31 + i * 3, 17 - i * 3, 1); });
    });
    TEX[1] = TEX[2] = desk;
    TEX.R = texture((g, lit) => { wall(g); box(g, "#26304a", 5, 9, 54, 46); box(g, "#0c0d10", 9, 13, 22, 18); box(g, "#0c0d10", 34, 13, 22, 18); lit(() => { box(g, "#6a6a4e", 10, 14, 20, 16); box(g, "#e8eb95", 11, 15, 18, 2); box(g, "#e8eb95", 12, 20, 7, 3); box(g, "#e8eb95", 21, 20, 7, 3); box(g, "#e8eb95", 12, 25, 7, 3); box(g, "#54544a", 35, 14, 20, 16); for (let i = 0; i < 5; i++) { box(g, "#e8eb95", 36 + i * 4, 14, 2, 1); box(g, "#5cff4a", 10 + i * 4, 34, 2, 2); } box(g, "#d8d4e0", 37, 35, 16, 9); }); });
    TEX.L = texture((g, lit) => { wall(g); box(g, "#2a2d35", 12, 6, 40, 58); box(g, "#6d7480", 16, 10, 15, 54); box(g, "#6d7480", 33, 10, 15, 54); lit(() => { box(g, "#dfe9ff", 4, 10, 5, 48); box(g, "#dfe9ff", 55, 10, 5, 48); }); });
    TEX.lift = texture((g, lit) => { wall(g); box(g, "#c9cfda", 12, 6, 40, 58); lit(() => { box(g, "#eef3ff", 4, 10, 5, 48); box(g, "#eef3ff", 55, 10, 5, 48); box(g, "#c8d4ea", 14, 8, 36, 50); box(g, "#7d8696", 18, 14, 28, 40); }); });
    const door = (light) => texture((g, lit) => { box(g, "#4b515e", 0, 0, T, T); box(g, "#6a7180", 6, 4, 25, 60); box(g, "#6a7180", 33, 4, 25, 60); for (let i = -1; i < 9; i++) { g.fillStyle = i % 2 ? "#8b7a35" : "#1c1c1e"; g.beginPath(); g.moveTo(6 + i * 7, 38); g.lineTo(13 + i * 7, 38); g.lineTo(9 + i * 7, 45); g.lineTo(2 + i * 7, 45); g.fill(); } speckle(g, 3, 80, .15); lit(() => { box(g, light, 27, 24, 10, 6); }); });
    TEX.D = TEX.G = door("#e03a24");
    TEX.floor = texture((g) => { box(g, "#5b6272", 0, 0, T, T); box(g, "#30343e", 0, 0, T, 2); box(g, "#30343e", 0, 0, 2, T); for (let y = 4; y < T; y += 6) for (let x = 4 + y % 4; x < T; x += 8) box(g, "#7b8292", x, y, 4, 1); speckle(g, 7, 90, .2); });
    TEX.roof = texture((g) => { box(g, "#4d5361", 0, 0, T, T); box(g, "#2b2f38", 0, 0, T, 3); box(g, "#2b2f38", 0, 0, 3, T); box(g, "#5d6473", 10, 10, 44, 44); });
    TEX.tube = texture((g, lit) => { box(g, "#4d5361", 0, 0, T, T); lit(() => { box(g, "#dfe8ff", 14, 8, 10, 48); box(g, "#dfe8ff", 40, 8, 10, 48); }); });
  }

  function make(canvas, world) {
    const F = world, W = F.W, H = F.H, LW = W * SUB, LH = H * SUB, reach = []; let g, back, img, data, cw, ch, lamps = null; const lights = new Float32Array(LW * LH), tube = {};
    if (!TEX["#"]) textures();
    /* Which lamp reaches which place: worked out once a lamp, again when a door opens. */
    function shine(w) {
      lamps = `${w.switchDoor}${w.power.door}`; F.LAMPS.forEach((l, i) => {
        tube[Math.floor(l[1]) * W + Math.floor(l[0])] = i; const a = reach[i] = new Float32Array(LW * LH);
        for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { const px = (x + .5) / SUB, py = (y + .5) / SUB, d = Math.hypot(px - l[0], py - l[1]); if (d < 9 && !F.solid(w, Math.floor(px), Math.floor(py)) && F.sight(w, l[0], l[1], px, py)) a[y * LW + x] = 1 / (1 + d * d * .32); }
      });
    }
    function size(aspect) { ch = 190; cw = Math.max(150, Math.min(460, Math.round(ch * aspect))); canvas.width = cw; canvas.height = ch; g = canvas.getContext("2d"); back = Object.assign(document.createElement("canvas"), { width: cw, height: ch }).getContext("2d"); img = g.createImageData(cw, ch); data = new Uint32Array(img.data.buffer); }
    const level = [];
    function lightAt(x, y) { const u = x * SUB - .5, v = y * SUB - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = Math.min(LW * (LH - 1) - 2, Math.max(0, j * LW + i)); return (lights[k] * (1 - a) + lights[k + 1] * a) * (1 - b) + (lights[k + LW] * (1 - a) + lights[k + LW + 1] * a) * b; }
    function draw(w) {
      if (lamps !== `${w.switchDoor}${w.power.door}`) shine(w);
      lights.fill(0); F.LAMPS.forEach((l, i) => { const p = level[i] = F.lamp(w, l); if (p) { const a = reach[i]; for (let k = 0; k < a.length; k++) lights[k] += a[k] * p; } });
      const me = w.me, plane = Math.min(.95, .42 * cw / ch), dx = Math.cos(me.a), dy = Math.sin(me.a), px = -dy * plane, py = dx * plane, mid = ch * .47, glow = w.tracker && !w.seated ? .16 : .06;
      const put = (k, t, u, v, light, near) => {
        const i = (v * T * 2 + u) * 4, e = i + T * 4, l = .035 + light * .95, r = t[i] * (l * .8 + near * .45) + t[e], gr = t[i + 1] * (l * .9 + near) + t[e + 1], b = t[i + 2] * (l * 1.12 + near * .5) + t[e + 2];
        data[k] = 0xff000000 | (b > 255 ? 255 : b) << 16 | (gr > 255 ? 255 : gr) << 8 | (r > 255 ? 255 : r);
      };
      for (let x = 0; x < cw; x++) {
        const cam = 2 * x / cw - 1, rx = dx + px * cam, ry = dy + py * cam, ax = Math.abs(1 / rx), ay = Math.abs(1 / ry), sx = rx < 0 ? -1 : 1, sy = ry < 0 ? -1 : 1;
        let i = Math.floor(me.x), j = Math.floor(me.y), tx = (rx < 0 ? me.x - i : i + 1 - me.x) * ax, ty = (ry < 0 ? me.y - j : j + 1 - me.y) * ay, side = 0;
        for (let n = 0; n < 60; n++) { if (tx < ty) { tx += ax; i += sx; side = 0; } else { ty += ay; j += sy; side = 1; } if (F.solid(w, i, j)) break; }
        const d = Math.max(.05, side ? ty - ay : tx - ax), c = F.cell(i, j), t = c === "L" && w.lift === 0 ? TEX.lift : TEX[c], hit = side ? me.x + d * rx : me.y + d * ry, h = ch / d * .95, top = mid - h * .5, bottom = mid + h * .5;
        let u = Math.floor((hit - Math.floor(hit)) * T); if (side ? ry > 0 : rx < 0) u = T - 1 - u; if (side && ry > 0 || !side && rx < 0) u = Math.max(0, u);
        const lx = me.x + rx * d - (side ? 0 : sx * .12), ly = me.y + ry * d - (side ? sy * .12 : 0), light = lightAt(lx, ly) * (side ? .82 : 1), near = glow / (.5 + d * d * .5);
        const y0 = Math.max(0, Math.ceil(top)), y1 = Math.min(ch, Math.ceil(bottom));
        for (let y = y0; y < y1; y++) put(y * cw + x, t, u, Math.min(T - 1, Math.floor((y - top) / h * T)), light * (1 - Math.abs((y - mid) / h) * .5), near);
        for (let y = 0; y < ch; y++) {
          if (y >= y0 && y < y1) { y = y1 - 1; continue; }
          const down = y > mid, z = ch * .475 / Math.abs(y + .5 - mid), fx = me.x + rx * z, fy = me.y + ry * z, a = Math.floor(fx), b = Math.floor(fy), lamp = down ? undefined : tube[b * W + a];
          const uu = Math.floor((fx - a) * T) & 63, vv = Math.floor((fy - b) * T) & 63, l = lightAt(fx, fy) * (down ? .9 : .4), n = glow / (.5 + z * z * .5);
          if (lamp !== undefined && level[lamp] > .02) { const e = TEX.tube, k = (vv * T * 2 + uu) * 4 + T * 4; if (e[k]) { const p = Math.min(1, .15 + level[lamp]); data[y * cw + x] = 0xff000000 | 255 * p << 16 | 240 * p << 8 | 225 * p; continue; } }
          put(y * cw + x, down ? TEX.floor : TEX.roof, uu, vv, l, n);
        }
      }
      back.putImageData(img, 0, 0); g.filter = w.tracker ? "blur(.8px)" : "blur(.35px)"; g.drawImage(back.canvas, 0, 0); /* the eye is on the tracker: the rest goes soft */
    }
    return { size, draw };
  }
  return { make };
})();
if (typeof module !== "undefined") module.exports = FressaDeck;
