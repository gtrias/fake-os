"use strict";
/* A pilot for test.js and capture.js, not loaded by the page: it reads what the screens and the words show, and moves the wheel. */
const pilot = (F, S) => {
  const h = { turn: 0, push: 0, act: null }, R = F.range(S), a = F.turnTo(S), can = F.next(S); if (S.phase === "moored") return { ...h, act: "go" }; if (S.phase === "done") return h; if (S.fans.includes(0) && !S.starting) h.act = "fan";
  const to = (x, y) => { const L = F.local(S), T = F.local(S, x, y), d = T.side - L.side, e = T.ahead - L.ahead; h.turn = Math.abs(d) > 1.5 ? Math.sign(d) : 0; h.push = T.ahead < 1 ? 0 : Math.abs(e) > 1.5 && !(e > 0 && L.ahead > F.REACH - 3) ? Math.sign(e) : 0; if (T.ahead < 1) { h.turn = 0; h.push = -1; } };
  if (S.mode === "flight") { h.turn = Math.abs(a) > 3 ? F.clamp(a / 18, -1, 1) : 0; h.push = R < 48 || Math.abs(a) > 70 && S.v > 7 ? -1 : S.v < 16 && !(Math.abs(a) > 70 && S.v > 5) ? 1 : 0; return h; }
  if (S.job) { if (S.job.what === "lower") { const p = F.info(S.job.id); to(p.x, p.y); } return h; }
  if (can === "lower" || can === "down") return { ...h, act: "go" };
  const id = S.goal; if (id === "hill") { if (!F.home(S)) h.push = 1; return h; } if (R > 85) { h.push = 1; return h; } if (S.on && F.of(S, S.on).state !== "found") return h; if (!F.of(S, id).exact) { if (!S.hail) h.act = "horn"; return h; } const p = F.info(id); to(p.x, p.y); return h;
};
if (typeof module === "object") module.exports = pilot;
