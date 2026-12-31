"use strict";
/* What an ear hears at a moment: which places are drawn, who is there, which waves are on their way, and how the picture breaks. */
(function () {
  const node = typeof module !== "undefined", CORE = node ? require("./core.js") : window.UNDERTONE_CORE, TOWN = node ? require("./town.js") : window.UNDERTONE_TOWN, { STEPS } = node ? require("./bodies.js") : window.UNDERTONE_BODIES;
  const { ROWS, COLS, N, PLACE: { L, D, RISE }, hash, at, rc, ground, clamp } = CORE;
  const mix = (a, b, k) => a + (b - a) * k, frame = (q) => ((Math.floor(q * STEPS) % STEPS) + STEPS) % STEPS;
  /* Her way through one place: in at the side she comes from, out at the side she takes, and at the end through a door. */
  function run(game) {
    const { S, path, way } = game, i = S.girl, [r, c] = rc(path[i]), from = way[i - 1], to = way[i], y0 = ground(r), pts = [];
    pts.push(!from ? [4, 0, -3.4] : from === "right" ? [.3, 0, -3.4] : from === "left" ? [11.7, 0, -3.4] : [10.75, 0, -.4], [6.4, 0, -2.8]);
    if (to === "right") pts.push([12.6, 0, -3.4]); else if (to === "left") pts.push([-.6, 0, -3.4]); else if (to === "up") pts.push([10.75, 0, -4], [10.75, 0, -7.2], [10.75, RISE, -19.6]); else pts.push([4.6, 0, -4.4], [4.6, 0, -10]);
    const len = pts.slice(1).map((p, k) => Math.hypot(...p.map((v, j) => v - pts[k][j]))), all = len.reduce((a, b) => a + b, 0); let d = clamp(S.walk, 0, 1) * all, k = 0; while (k < len.length - 1 && d > len[k]) d -= len[k++];
    const a = pts[k], b = pts[k + 1], q = clamp(d / len[k], 0, 1), going = S.phase === "follow"; return { x: c * L + mix(a[0], b[0], q), y: y0 + mix(a[1], b[1], q), z: r * D + mix(a[2], b[2], q), yaw: going ? Math.atan2(b[0] - a[0], a[2] - b[2]) : 2.7, mesh: "her" + (going ? frame(S.walk * all / 1.5) : 0), size: .88, glow: 1.5 };
  }
  /* Inside the walls her voice carries: she shines through them from the start. */
  function girl(game) { const { S } = game; if (S.phase === "inside" || S.phase === "found") { const h = game.her(); return { x: h.x, y: h.y - 1.2, z: h.z, yaw: S.phase === "found" ? Math.atan2(S.far.x - h.x, h.z - S.far.z) : 2.6, mesh: "sitcall", size: .88, glow: 1.7 * Math.exp(Math.min(2, game.left() * .05)) }; }
    return run(game); }
  const waveOf = (x, y, z, t, key, k = 1, v = 8) => { const P = 2.6 + hash(key) * 1.8, q = ((t + hash(key + 1) * P) % P + P) % P; return [x, y, z, .3 + q * v, k * Math.min(1, (P - q) / 1.1)]; };
  function around(cam, t, game, { wide = 2, s = null, own = null, most = 5 } = {}) {
    const c0 = clamp(Math.floor(cam.x / L), 0, COLS - 1), r0 = clamp(Math.ceil((cam.z - 4.6) / D), 0, ROWS - 1), S = game.S, rows = [], bodies = [], waves = [], alone = ["inside", "found"].includes(S.phase) ? game.path.at(-1) : -1;   // nobody else is where she hides
    for (const r of [r0, r0 - 1]) {
      if (r < 0) continue; const a = Math.max(0, c0 - wide), b = Math.min(COLS - 1, c0 + wide); rows.push([at(r, a), at(r, b)]); if (game.wet(r)) continue;
      const add = (p, glow) => bodies.push({ ...p, mesh: p.pose === "walk" ? "walk" + frame(p.stride) : p.pose, glow });
      for (let c = Math.max(a, c0 - 1); c <= Math.min(b, c0 + 1); c++) if (at(r, c) !== alone) TOWN.crowd(at(r, c)).forEach((p, i) => { add(p, r === r0 ? 1 : .6); if (p.talks && r === r0) waves.push([Math.hypot(p.x - cam.x, p.z - cam.z) + (s === at(r, c) ? -40 : 0), waveOf(p.x, p.y + 1.45 * p.size, p.z - .1, t, at(r, c) * 5 + i, .8)]); });
      for (const p of TOWN.walkers(r, t)) if (Math.abs(p.x - cam.x) < 22) { add(p, r === r0 ? 1 : .6); if (p.talks && r === r0) waves.push([Math.abs(p.x - cam.x) + 6, waveOf(p.x, p.y + 1.5, p.z, t, r * 97 + Math.round(p.size * 999), .7)]); }
    }
    const her = girl(game), near = Math.hypot(her.x - cam.x, her.z - cam.z), ends = ["choice", "kept", "burn", "quiet", "late"].includes(S.phase); if (near < 60 && !ends) { bodies.push(her); waves.push([-50, waveOf(her.x, her.y + 1.3, her.z, t * 1.15, 4242, S.phase === "inside" ? 2.2 : 1, S.phase === "inside" ? 13 : 8)]); }
    waves.sort((a, b) => a[0] - b[0]); const list = waves.slice(0, most).map((w) => w[1]); if (own) list.push(own);
    if (!list.length) list.push(waveOf(c0 * L + 5, ground(r0) + 4, r0 * D - 4.5, t, r0 * 48 + c0, .7));
    return { rows, bodies: bodies.sort((a, b) => Math.hypot(a.x - cam.x, a.z - cam.z) - Math.hypot(b.x - cam.x, b.z - cam.z)).slice(0, 16), waves: list, sea: game.level(), time: t, base: .02 };
  }
  /* Each screen breaks its picture in its own way: some with long streaks, a few almost white. */
  function look(s, t, calm) { const h = (i) => hash(s * 23 + i), wild = h(1); return { mid: [.25 + h(2) * .5, .3 + h(3) * .4], streak: wild < .14 ? 1.3 : .1 + h(4) * .4, gain: h(5) < .08 ? 7 : 1.6 + h(6) * 2.2, mist: .05 + h(7) * h(7) * .5, shake: calm ? 0 : 1, fringe: 1, grain: .14, seed: h(8) * 40 + (calm ? 0 : Math.floor(t * 12) % 997) }; }
  const still = (s, t, game) => { const plain = game.path.includes(s) && ["search", "look", "follow"].includes(game.S.phase), cam = TOWN.ear(s, plain); return { cam, scene: around(cam, t, game, { s, wide: Math.abs(cam.yaw) > .9 ? 3 : 1 }) }; };
  /* The new screen of the end where the machine stays on: the room itself, and somebody at the desk. */
  const seen = (room, t) => ({ cam: { x: room.x + 1.5 + Math.sin(t * .13) * .15, y: room.y + 2.25, z: room.z + .9, yaw: -.2, pitch: -.14, roll: .03, fov: 78 }, scene: { rows: [[N, N]], bodies: [{ x: room.x + .2, y: room.y, z: room.z - 4.2, yaw: 0, mesh: "sit", size: 1, glow: 1.5 }], waves: [waveOf(room.x + .2, room.y + 1.2, room.z - 4.2, t, 77, 1.1), waveOf(room.x, room.y + 1.8, room.z - 7.3, t, 78, .5)], sea: -999, time: t, base: .14 } });
  const API = { around, look, still, seen, girl, mix }; if (node) module.exports = API; else window.UNDERTONE_SCENE = API;
})();
