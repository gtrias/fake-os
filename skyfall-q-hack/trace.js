"use strict";
/* Screen 2, the laptop: a log of rows on the left, the city on the right. Follow the file from row to row. Units of 1240 x 700. */
(function (root) {
  const CORE = root.CORE || require("./core.js"), { MONO, LABEL } = root.NET || require("./net.js"), { say, box, rule, noise } = root.CHROME || require("./chrome.js");
  const TAU = Math.PI * 2, W = 1240, H = 700, MAP = [402, 64, 820, 626], ROWS = 28, FIRST = 6;
  const T = { grey: "#8d9ea6", dark: "#1a2c36", teal: "#2f8f99", road: "#2a7c86", pale: "#7fd3da", amber: "#cf8a2e", gold: "#e8a52e", bg: "#061016" };
  const CHAIN = [["GALLOWMEAD", 6], ["PENNY BASIN", 19], ["LARKSPUR", 11], ["WEXMILL", 24], [null, 15]];   /* station and row; the last one is the room */
  const spot = (name) => name ? CORE.STATIONS[name].slice(0, 2) : CORE.PLACE;
  const north = (y) => (40.26 - y * .0001).toFixed(4), west = (x) => (2.2 - x * .0001).toFixed(4);
  function rows() {
    const R = CORE.rng(77), out = [], links = CHAIN.map(([name]) => spot(name)), taken = new Set(links.map((p) => north(p[1])));   /* no two rows with the same N: it is what the visitor looks for */
    for (let i = 1; i <= ROWS; i++) { const link = CHAIN.findIndex(([, n]) => n === i); let at = links[link]; if (link < 0) { do at = [-420 + R() * 1000, -420 + R() * 640]; while (taken.has(north(at[1]))); taken.add(north(at[1])); } out.push({ no: i, at, n: north(at[1]), w: west(at[0]), route: [10 + R() * 240, 20 + R() * 280, R() * 299, 10 + R() * 80].map((v) => Math.floor(v)).join(".") }); }
    return out;
  }
  function create() {
    const list = rows(), S = { step: 0, row: FIRST, log: [], done: false, since: 99, tries: 0 }, ask = () => { const next = list[CHAIN[S.step + 1][1] - 1]; return `row ${String(S.row).padStart(2, "0")} passed it on to N ${next.n}`; };
    S.log = ["// trace of three files", "the last hand was row 06", ask()];
    return {
      S, list, next: () => S.done ? null : CHAIN[S.step + 1][1],
      choose(no) {
        if (S.done || no === S.row) return false; S.since = 0;
        if (no !== CHAIN[S.step + 1][1]) { S.tries++; S.log.push(`row ${String(no).padStart(2, "0")}: N ${list[no - 1].n}, nothing passed here`); return false; }
        S.step++; S.row = no; if (S.step === CHAIN.length - 1) { S.done = true; S.log.push(`row ${no} wrote the files`, "TRACE LOCKED: under plover green, door 3"); } else S.log.push(ask()); return true;
      },
      again() { Object.assign(S, { step: 0, row: FIRST, done: false, since: 99, tries: 0 }); S.log = ["// trace of three files", "the last hand was row 06", ask()]; },
      goal: () => S.done ? "Found. The files were written in a room under Plover Green, behind door 3." : S.step ? `Good. Read the console again: find the row with the new N value. ${CHAIN.length - 1 - S.step} to go.` : "The console says which N value the file came from. Find the row of the list with that value, and choose it.",
      hint: () => S.done ? null : `It is row ${String(CHAIN[S.step + 1][1]).padStart(2, "0")}.`,
    };
  }
  function painter(city, net) {
    const R = CORE.rng(31), blocks = Array.from({ length: 420 }, () => { const a = R() * TAU, r = 13 + Math.sqrt(R()) * 170, x = CORE.PLACE[0] + Math.cos(a) * r * 1.3, y = CORE.PLACE[1] + Math.sin(a) * r, h = [.35, .35, 1.1][Math.floor(R() * 3)] + (R() - .5) * .12, w = 1.6 + R() * R() * 8, d = 1.6 + R() * 3.4; return [[-w, -d], [w, -d * .8], [w * .8, d], [-w, d]].map(([p, q]) => [x + p * Math.cos(h) - q * Math.sin(h), y + p * Math.sin(h) + q * Math.cos(h)]); });
    let cam = null;
    return {
      /* the grey frame with its instruments; only decoration */
      frame(ctx, t) {
        box(ctx, 0, 0, W, H, T.grey); box(ctx, 0, 0, W, 24, "#c3ced2"); say(ctx, "MADEIXA / TRACE", W / 2, 16, 10, T.dark, LABEL, "center"); box(ctx, 0, 24, W, 26, "#a3b2b8"); for (let i = 0; i < 34; i++) { const x = 12 + i * 21 + (i > 14 ? 130 : 0); box(ctx, x, 30, 13, 13, i % 5 ? "#dfe6e8" : "#6d818a", "#4a5d66", 1); if (i % 5) rule(ctx, [[x + 3, 36 + noise(i) * 5, x + 10, 33 + noise(i + 9) * 7]], "#33464f", 1.4); } box(ctx, 332, 29, 118, 15, "#eef3f4", "#5f737c", 1); box(ctx, 1080, 29, 140, 15, "#24363f");
        box(ctx, 7, 56, 106, 98, "#7a8c94", "#4d626b"); ctx.strokeStyle = "#dbe5e8"; for (const [r, w] of [[40, 8], [27, 2], [14, 3]]) { ctx.lineWidth = w; ctx.beginPath(); ctx.arc(60, 104, r, 0, TAU); ctx.stroke(); } rule(ctx, [[60, 104, 60 + 34 * Math.cos(t * .4), 104 + 34 * Math.sin(t * .4)]], "#24363f", 2);
        for (const x of [9, 63]) { box(ctx, x, 168, 48, 56, T.bg, "#4d626b"); for (let i = 0; i < 4; i++) box(ctx, x + 4, 176 + i * 11, 10 + 28 * noise(i + x, Math.floor(t * 2)), 6, T.pale); }
        box(ctx, 7, 238, 106, 104, T.bg, "#4d626b"); ctx.strokeStyle = T.teal; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(60, 290, 42, 0, TAU); ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = T.pale; ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 1.9 + t * .1; ctx[i ? "lineTo" : "moveTo"](60 + 34 * Math.cos(a), 290 + 34 * Math.sin(a)); } ctx.closePath(); ctx.stroke();
        box(ctx, 7, 356, 106, 224, T.bg, "#4d626b"); for (let i = 0; i < 18; i++) say(ctx, `${String(i + 1).padStart(2, "0")} ${Math.floor(noise(i) * 900 + 100)}  ${noise(i, Math.floor(t)) > .3 ? "IDLE" : "LIVE"}`, 13, 371 + i * 12, 10.5, T.pale, MONO); for (let i = 0; i < 4; i++) { box(ctx, 9, 598 + i * 22, 102, 3, "#4d626b"); box(ctx, 14 + 70 * noise(i, 3), 593 + i * 22, 7, 13, "#dfe6e8", "#4d626b", 1); }
        box(ctx, 118, 54, W - 124, H - 60, T.bg, "#dfe6e8", 2);
      },
      map(ctx, t, G, dt, still) {
        const S = G.S, want = S.done ? { x: CORE.PLACE[0], y: CORE.PLACE[1], z: 4.6 } : { x: 84, y: -92, z: .74 }; cam ||= { ...want }; const k = still ? 1 : 1 - Math.exp(-dt * 1.9); for (const a in cam) cam[a] += (want[a] - cam[a]) * k;
        const [mx, my, mw, mh] = MAP, z = cam.z, near = CORE.clamp((z - 1.4) / 2); ctx.save(); ctx.beginPath(); ctx.rect(...MAP); ctx.clip(); box(ctx, ...MAP, "#04121a"); ctx.translate(mx + mw * (S.done ? .42 : .5), my + mh * .52); ctx.scale(z, z); ctx.translate(-cam.x, -cam.y);
        const path = (list, w, c, a = 1) => { ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (const l of list) net.trace(ctx, l); ctx.stroke(); };
        ctx.lineCap = "butt"; ctx.lineJoin = "round"; ctx.strokeStyle = "#1c5a64"; ctx.globalAlpha = .3; ctx.lineWidth = 1 / z; ctx.beginPath(); for (let i = -16; i < 20; i++) { ctx.moveTo(i * 60, -700); ctx.lineTo(i * 60, 700); ctx.moveTo(-1000, i * 60); ctx.lineTo(1200, i * 60); } ctx.stroke();
        if (near) { ctx.globalAlpha = near * .9; ctx.fillStyle = "#123c44"; ctx.strokeStyle = "#2a7c86"; ctx.lineWidth = .35; for (const b of blocks) { ctx.beginPath(); b.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](...p)); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
        ctx.globalAlpha = .8; ctx.strokeStyle = T.road; ctx.lineWidth = 1.3 / z ** .6; ctx.beginPath(); net.flatStreets(ctx); ctx.stroke(); path(city.wide.map((r) => r.pts), near ? 5 / z ** .3 : 4, "#39a3ad", .8); path([city.river], 40, "#56b9c2"); path([city.river], 36, "#23808b");
        const spots = G.list.map((r) => r.at); ctx.globalAlpha = .75; ctx.strokeStyle = T.amber; ctx.lineWidth = 1.5 / z; ctx.setLineDash([5 / z, 2 / z]); ctx.beginPath(); if (S.done) for (const p of spots) { ctx.moveTo(...CORE.PLACE); ctx.lineTo(...p); } else spots.forEach((p, i) => { const q = spots[(i * 5 + 3) % spots.length]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 420) { ctx.moveTo(...p); ctx.lineTo(...q); } }); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#ffd98a"; ctx.globalAlpha = 1; for (const p of spots) ctx.fillRect(p[0] - 3 / z, p[1] - 3 / z, 6 / z, 6 / z);
        ctx.strokeStyle = "#f4c04a"; ctx.lineWidth = 3 / z; ctx.beginPath(); CHAIN.slice(0, S.step + 1).forEach(([n], i) => { ctx[i ? "lineTo" : "moveTo"](...spot(n)); }); ctx.stroke();
        ctx.font = `${10.5 / z}px ${LABEL}`; for (const [name, [x, y]] of Object.entries(CORE.STATIONS)) { ctx.globalAlpha = .9; ctx.strokeStyle = "#04121a"; ctx.lineWidth = 4 / z; ctx.textAlign = "left"; ctx.strokeText(name, x + 8 / z, y - 6 / z); ctx.fillStyle = T.pale; ctx.fillText(name, x + 8 / z, y - 6 / z); }
        const [x, y] = S.done ? CORE.PLACE : G.list[S.row - 1].at; ctx.globalAlpha = 1; if (S.done) { ctx.fillStyle = "#6fd6dd"; ctx.beginPath(); [[-9, -3], [-6, -8], [-2, -9], [4, -7], [8, -1], [5, 1], [4, 7], [-1, 9], [-3, 5], [-8, 3]].forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](x + p[0], y + p[1])); ctx.fill(); }
        ctx.strokeStyle = "#f2f6f7"; ctx.lineWidth = 1.6 / z; ctx.beginPath(); ctx.moveTo(x - 1400, y); ctx.lineTo(x + 1400, y); ctx.moveTo(x, y - 1000); ctx.lineTo(x, y + 1000); ctx.stroke(); ctx.restore();
        const X = mx + mw * (S.done ? .42 : .5) + (x - cam.x) * z, Y = my + mh * .52 + (y - cam.y) * z, side = X > mx + mw - 110 ? -1 : 1, B = X + 58 * side; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); for (const [cx, cy, w, h] of [[X, Y, 15, 15], [B, Y, 32, 19]]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { ctx.moveTo(cx + i * w, cy + j * (h - 7)); ctx.lineTo(cx + i * w, cy + j * h); ctx.lineTo(cx + i * (w - 7), cy + j * h); } ctx.stroke(); box(ctx, B - 28, Y - 15, 56, 30, "#04121ad0"); say(ctx, S.done ? "LOCK" : "TRACE", B, Y - 2, 9, "#fff", LABEL, "center"); say(ctx, S.done ? "DOOR 3" : `ROW ${String(S.row).padStart(2, "0")}`, B, Y + 11, 8, "#ffd98a", LABEL, "center");
        say(ctx, "TARNWICK, WHOLE CITY", mx + 12, my + 18, 10, "#dfeff1"); say(ctx, `N ${G.list[S.row - 1].n}  W ${G.list[S.row - 1].w}`, mx + 270, my + 18, 13, "#dfeff1", MONO); say(ctx, "FILES 3", mx + mw - 14, my + 18, 10, "#dfeff1", LABEL, "right"); box(ctx, ...MAP, null, T.teal, 1.5);
      },
      reset() { cam = null; },
    };
  }
  const API = { create, painter, rows, CHAIN, ROWS, MAP, W, H, T };
  if (typeof module === "object" && module.exports) module.exports = API; else root.TRACE = API;
})(typeof window === "undefined" ? globalThis : window);
