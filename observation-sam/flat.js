"use strict";
/* The same solids without WebGL 2: every triangle in one colour, the far ones first, on a plain canvas. */
const Flat = (() => {
  const { M, V } = Solid, NEAR = .08;
  function make(canvas) {
    const g = canvas.getContext("2d"), sets = {}; if (!g) return null;
    function add(name, m, bones) { sets[name] = { ...m, bones }; }
    function draw(views, post, hud) {
      const { width: w, height: h } = canvas; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
      for (const view of views) {
        const [bx, by, bw, bh] = view.box ?? [0, 0, 1, 1], W = bw * w, H = bh * h, X = bx * w + W / 2, Y = h - by * h - H / 2, f = W / 2 / Math.tan(view.fov / 2), back = M.back(view.eye), list = [];
        g.save(); g.beginPath(); g.rect(X - W / 2, Y - H / 2, W, H); g.clip();
        if (view.sky) { const q = M.at(back, view.sky.ball), r = view.sky.r * f / -q[2]; if (q[2] < 0) { g.fillStyle = "#d9b48c"; g.beginPath(); g.arc(X + q[0] * f / -q[2], Y - q[1] * f / -q[2], r, 0, 7); g.fill(); } }
        const paint = (s, m, bones) => {
          const n = s.v.length / 8, P = new Float32Array(n * 3), all = bones ? bones.map((b) => M.mul(back, b)) : null, one = all ? null : M.mul(back, m);
          for (let i = 0; i < n; i++) { const t = all ? all[s.bones[i * 4]] : one, x = s.v[i * 8], y = s.v[i * 8 + 1], z = s.v[i * 8 + 2]; P[i * 3] = t[0] * x + t[4] * y + t[8] * z + t[12]; P[i * 3 + 1] = t[1] * x + t[5] * y + t[9] * z + t[13]; P[i * 3 + 2] = t[2] * x + t[6] * y + t[10] * z + t[14]; }
          const step = bones ? 6 : 3; // a skin of small triangles: every second one, a little larger
          for (let i = 0; i < s.i.length; i += step) {
            const a = s.i[i], b = s.i[i + 1], c = s.i[i + 2], pic = s.c[a * 8 + 4]; if (pic === 6) continue;
            const p = [a, b, c].map((k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]); if (p.every((q) => q[2] > -NEAR)) continue;
            const u = V.cross(V.sub(p[1], p[0]), V.sub(p[2], p[0])); if (V.dot(u, p[0]) >= 0) continue; const N = V.unit(u), cut = [];
            for (let k = 0; k < 3; k++) { const q = p[k], r = p[(k + 1) % 3]; if (q[2] <= -NEAR) cut.push(q); if (q[2] <= -NEAR !== r[2] <= -NEAR) cut.push(V.mix(q, r, (-NEAR - q[2]) / (r[2] - q[2]))); }
            const mid = V.mul(V.add(V.add(p[0], p[1]), p[2]), 1 / 3), d = V.len(mid), light = .16 + .84 * Math.max(0, -V.dot(N, V.unit(mid))) / (1 + (view.sky ? d * .02 : d * .22)), glow = s.c[a * 8 + 7], k = glow ? 1.2 : light, blue = pic === 4;
            list.push([d, `rgb(${(blue ? 30 : s.c[a * 8]) * k | 0},${(blue ? 90 : s.c[a * 8 + 1]) * k | 0},${(blue ? 165 : s.c[a * 8 + 2]) * k | 0})`, cut.map((q) => [X + q[0] * f / -q[2], Y - q[1] * f / -q[2]])]);
          }
        };
        for (const [name, m] of view.sets) if (sets[name]) paint(sets[name], m ?? M.one()); if (view.body && sets.body) paint(sets.body, null, view.body);
        list.sort((a, b) => b[0] - a[0]); g.lineWidth = 1; for (const [, c, q] of list) { g.fillStyle = g.strokeStyle = c; g.beginPath(); q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); g.stroke(); } g.restore();
      }
      if (hud) g.drawImage(hud, 0, 0, w, h);
    }
    return { add, draw, flat: true, resize(w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } } };
  }
  return { make };
})();
