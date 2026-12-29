"use strict";
/* Screen 3: the tunnels under the city as red lines in space, two pairs of dashed lines, and a cross in the middle that looks for a door. Metres; 1500 x 700 on the screen. */
(function (root) {
  const CORE = root.CORE || require("./core.js"), { MONO } = root.NET || require("./net.js"), { say, box } = root.CHROME || require("./chrome.js"), TAU = Math.PI * 2, W = 1500, H = 700;
  const CUTS = { x: [-150, 118], z: [-120, 96] };   /* the dashed lines; they cross in four places */
  const DOORS = [{ at: [-150, -120], tag: "*A0107", say: "A pump. It is warm, and nobody answers." }, { at: [118, -120], tag: "*D1126", say: "Door 1. Bricked up long ago." }, { at: [-150, 96], tag: "*L1522", say: "Door 2. A cupboard with brooms." }, { at: [118, 96], tag: "*W0303", say: "Door 3.", room: true }];
  const LIMIT = [230, 180], REACH = 9, yaw = -.52, pitch = .62, cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), GOAL = [118, 96];
  const onScreen = (x, z) => [x * cy - z * sy, (x * sy + z * cy) * sp];   /* metres right and down, as seen */
  function build() {
    const R = CORE.rng(19), parts = [], tags = [];
    const add = (list, a = 1) => parts.push({ list, a }), line = (o, p, q) => o.push([p, q]);
    const tunnel = (p, q, r, y = 0, sides = 12) => { const o = [], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, at = (d, k) => { const h = k / sides * TAU; return [p[0] + ux * d - uz * Math.cos(h) * r, y + Math.sin(h) * r, p[1] + uz * d + ux * Math.cos(h) * r]; }; for (let k = 0; k < sides; k++) for (let d = 0; d < L; d += 40) line(o, at(d, k), at(Math.min(L, d + 40), k)); for (let d = 0; d <= L; d += 14) for (let k = 0; k < sides; k++) line(o, at(d, k), at(d, k + 1)); add(o, .8); };
    const run = (pts, w, h, y = 0) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const [p, q] = [pts[i], pts[i + 1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / L * w / 2, nz = (q[0] - p[0]) / L * w / 2, c = (e, s, t) => [e[0] + nx * s, y + (t ? h : 0), e[1] + nz * s]; for (const s of [-1, 1]) for (const t of [0, 1]) line(o, c(p, s, t), c(q, s, t)); for (const e of [p, q]) { line(o, c(e, -1, 0), c(e, 1, 0)); line(o, c(e, 1, 0), c(e, 1, 1)); line(o, c(e, 1, 1), c(e, -1, 1)); line(o, c(e, -1, 1), c(e, -1, 0)); } } add(o); };
    const crate = (x, z, w, d, h, y = 0) => { run([[x - w / 2, z], [x + w / 2, z]], d, h, y); };
    const works = (x, z, w, d, h) => {   /* a machine hall: a thick lattice with arches */
      const o = [], g = (i, j, k) => [x + (i / 11 - .5) * w + (R() - .5) * 2, k / 4 * h * (.72 + .28 * Math.sin(i * 1.3 + j)), z + (j / 6 - .5) * d + (R() - .5) * 2];
      for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) for (let k = 0; k < 5; k++) { const p = g(i, j, k); if (i < 11) line(o, p, g(i + 1, j, k)); if (j < 6) line(o, p, g(i, j + 1, k)); if (k < 4) line(o, p, g(i, j, k + 1)); if (k < 4 && i < 11) line(o, p, g(i + 1, j, k + 1)); if (R() < .7 && k < 4 && j < 6) line(o, p, g(i, j + 1, k + 1)); if (R() < .6 && k && i < 11) line(o, p, g(i + 1, j, k - 1)); }
      for (let i = 0; i < 11; i += 2) for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI, b = (k + 1) / 8 * Math.PI, X = x + (i / 11 - .42) * w, r = w / 14; line(o, [X + Math.cos(a) * r, h + Math.sin(a) * r, z + d / 2], [X + Math.cos(b) * r, h + Math.sin(b) * r, z + d / 2]); } add(o, .95);
    };
    const stairs = (x, z, n, turn) => { const o = []; for (let i = 0; i < n; i++) { const p = (s, q, t) => turn ? [x + s * 9, i * 1.7 + t, z + (i + q) * 3.2] : [x + (i + q) * 3.2, i * 1.7 + t, z + s * 9]; line(o, p(-1, 0, 0), p(1, 0, 0)); line(o, p(-1, 0, 0), p(-1, 0, 1.7)); line(o, p(1, 0, 0), p(1, 0, 1.7)); line(o, p(-1, 0, 1.7), p(1, 0, 1.7)); line(o, p(-1, 0, 1.7), p(-1, 1, 1.7)); line(o, p(1, 0, 1.7), p(1, 1, 1.7)); } add(o); };
    const shaft = (x, z, r, h) => { const o = []; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, b = (k + 1) / 12 * TAU; line(o, [x + Math.cos(a) * r, 0, z + Math.sin(a) * r], [x + Math.cos(a) * r, h, z + Math.sin(a) * r]); for (let y = 0; y <= h; y += h / 5) line(o, [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [x + Math.cos(b) * r, y, z + Math.sin(b) * r]); } add(o); crate(x, z, r * 2.6, r * 2.6, 7, h); };
    tunnel([-420, 10], [420, 40], 13); tunnel([-420, 48], [420, 78], 13); tunnel([-420, -200], [420, -240], 15); tunnel([-60, 260], [60, -300], 9, -22); tunnel([-420, 190], [-90, 130], 11); tunnel([-90, 130], [260, 250], 11);
    works(-80, -88, 96, 46, 30); works(-40, -56, 62, 30, 20); works(-268, 118, 70, 60, 32); works(250, -60, 80, 44, 28); works(20, 196, 84, 40, 26);
    run([[-230, -40], [-150, -120], [-70, -150], [60, -160], [118, -120], [190, -110]], 9, 8, 4); run([[-150, 96], [-90, 64], [-20, 60], [40, 96], [118, 96]], 9, 8, 4); run([[118, -120], [130, -20], [118, 96], [150, 150]], 8, 8, 4); run([[-150, -120], [-190, -10], [-150, 96]], 8, 8, 4); run([[190, -110], [260, -150], [330, -130]], 12, 6, 2);
    stairs(20, -140, 13, false); stairs(-40, 52, 12, true); stairs(150, 20, 15, true); stairs(-210, -80, 12, false); for (const [x, z] of [[48, -52], [-116, 24], [196, 118], [-206, 60], [92, 150]]) shaft(x, z, 6, 30 + R() * 14); for (const [x, z, w, d] of [[60, -96, 30, 18], [170, 52, 34, 22], [-104, 126, 26, 20], [-190, -150, 40, 16], [196, -176, 46, 18], [70, 30, 20, 30], [-30, -186, 34, 14]]) crate(x, z, w, d, 12);
    for (const { at, room } of DOORS) { crate(at[0], at[1], room ? 26 : 18, room ? 20 : 14, room ? 13 : 10, 4); }
    const far = []; for (let i = 0; i < 46; i++) { const p = [-400 + R() * 800, 0, -300 + R() * 560], q = [p[0] + (R() - .5) * 420, 0, p[2] + (R() - .5) * 300]; line(far, p, q); } add(far, .4);
    for (let i = 0; i < 26; i++) tags.push([-300 + R() * 600, 14, -220 + R() * 430, "*" + "RNKTY"[Math.floor(R() * 5)] + String(1000 + Math.floor(R() * 8999))]); for (const d of DOORS) tags.push([d.at[0] + 6, 26, d.at[1] - 8, d.tag, true]);
    return { parts, tags };
  }
  function create() {
    const S = { x: -40, z: -20, seen: [], done: false, note: "" }, near = () => DOORS.find((d) => Math.hypot(d.at[0] - S.x, d.at[1] - S.z) < REACH) || null;
    return {
      S, near, move(dx, dz) { if (S.done) return; S.x = CORE.clamp(S.x + dx, -LIMIT[0], LIMIT[0]); S.z = CORE.clamp(S.z + dz, -LIMIT[1], LIMIT[1]); S.note = ""; },
      knock() { if (S.done) return false; const d = near(); if (!d) { S.note = "Only rock here. Doors are where two dashed lines cross."; return false; } S.x = d.at[0]; S.z = d.at[1]; if (!S.seen.includes(d.tag)) S.seen.push(d.tag); if (d.room) S.done = true; S.note = d.say; return !!d.room; },
      again() { Object.assign(S, { x: -40, z: -20, seen: [], done: false, note: "" }); },
      goal: () => S.done ? "Door 3 opens. A lamp, a kettle, a spinning wheel, and a note: “You untied it. Bring wool.”" : S.note || (near() ? "Something is here. Knock." : "Look for door 3. Move until the white cross is where two dashed lines meet, then knock."),
      hint: () => { if (S.done) return null; const [r, d] = onScreen(GOAL[0] - S.x, GOAL[1] - S.z), way = [Math.abs(d) < 5 ? "" : d > 0 ? "down" : "up", Math.abs(r) < 6 ? "" : r > 0 ? "right" : "left"].filter(Boolean); return way.length ? `Go ${way.join(" and ")}. Two dashed lines meet there.` : "You are on it. Knock."; },
    };
  }
  function painter() {
    const { parts, tags } = build(), OX = W / 2, OY = H * .56;
    return {
      /* right and down on the screen, as steps on the ground */
      along: (right, down) => { const u = right, v = down / sp; return [u * cy + v * sy, -u * sy + v * cy]; },
      draw(ctx, t, G, zoom = 1.3) {
        const S = G.S, eye = 620, Q = (p) => { const x = p[0] - S.x, z = p[2] - S.z, u = x * cy - z * sy, w = x * sy + z * cy, v = p[1] * cp - w * sp, d = eye - w * cp - p[1] * sp; return d < 60 ? null : [OX + u * eye / d * 3.5 * zoom, OY - v * eye / d * 3.5 * zoom]; };
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#22303d"); g.addColorStop(.35, "#18222f"); g.addColorStop(1, "#141b29"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.lineWidth = 1.5; ctx.strokeStyle = "#cb2b4d";
        for (const { list, a } of parts) { ctx.globalAlpha = a; ctx.beginPath(); for (const [p, q] of list) { const b = Q(p), c = Q(q); if (!b || !c || (b[0] < -40 && c[0] < -40) || (b[0] > W + 40 && c[0] > W + 40) || (b[1] < -40 && c[1] < -40) || (b[1] > H + 40 && c[1] > H + 40)) continue; ctx.moveTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); } ctx.stroke(); }
        ctx.globalAlpha = 1; const dash = (at) => { for (let d = -400; d < 400; d += 11) { const p = [Q(at(d - 2.6, -1.5)), Q(at(d + 2.6, -1.5)), Q(at(d + 2.6, 1.5)), Q(at(d - 2.6, 1.5))]; if (p.some((v) => !v)) continue; ctx.fillStyle = Math.sin(d * .051 + t * .8) > .55 ? "#e3cfe6" : "#58bfe0"; ctx.beginPath(); p.forEach((v, i) => ctx[i ? "lineTo" : "moveTo"](...v)); ctx.fill(); } };
        for (const x of CUTS.x) dash((d, w) => [x + w, 6, d]); for (const z of CUTS.z) dash((d, w) => [d, 6, z + w]);
        for (const [x, y, z, s, door] of tags) { const p = Q([x, y, z]); if (p) say(ctx, s, p[0], p[1], door ? 19 : 15, door ? "#ff9fb0" : "#d2405c", MONO); }
        if (S.done) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.6; ctx.beginPath(); const [x, z] = [S.x, S.z], c = [[-13, -10], [13, -10], [13, 10], [-13, 10]]; for (let i = 0; i < 4; i++) for (const y of [4, 17]) { const a = Q([x + c[i][0], y, z + c[i][1]]), b = Q([x + c[(i + 1) % 4][0], y, z + c[(i + 1) % 4][1]]), u = Q([x + c[i][0], 21 - y, z + c[i][1]]); ctx.moveTo(...a); ctx.lineTo(...b); ctx.moveTo(...a); ctx.lineTo(...u); } ctx.stroke(); }
        const hit = G.near(), X = OX, Y = OY - 6 * cp * 3.5 * zoom, s = 32; ctx.strokeStyle = hit ? "#ffe9a8" : "#e6f4fb"; ctx.lineWidth = 3; ctx.setLineDash([4, 2.5]); ctx.strokeRect(X - s, Y - s, s * 2, s * 2); ctx.beginPath(); ctx.moveTo(X - s, Y); ctx.lineTo(X + s, Y); ctx.moveTo(X, Y - s); ctx.lineTo(X, Y + s); ctx.stroke(); ctx.setLineDash([]); box(ctx, X - 4, Y - 4, 8, 8, ctx.strokeStyle);
        say(ctx, hit ? hit.tag : `${(S.x + 400).toFixed(0)} / ${(S.z + 300).toFixed(0)}`, X + s + 10, Y - s + 12, 17, "#e6f4fb", MONO);
      },
    };
  }
  const API = { create, painter, build, DOORS, CUTS, LIMIT, W, H };
  if (typeof module === "object" && module.exports) module.exports = API; else root.TUNNELS = API;
})(typeof window === "undefined" ? globalThis : window);
