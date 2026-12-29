"use strict";
/* NIGHTJAR — the screen in the middle of the wheel (1148 x 646 px in the design) and the lines on the window (1920 x 1080).
   Every place, radius and angle here was measured on the frames of the design. */
window.WHEEL = (() => {
  const W = 1148, H = 646, C = [573.6, 323.4], { RED } = PEN, RAD = Math.PI / 180, two = (n) => String(Math.abs(Math.round(n))).padStart(2, "0").slice(-2);
  const signed = (v, d = 1) => (v < 0 ? "-" : "") + Math.abs(v).toFixed(d);
  /* Bright at 0, dark after .48 s, bright again after .96 s: a straight line down and up. */
  const BEAT = .96, beat = (t) => Math.abs(1 - 2 * ((t % BEAT) / BEAT));
  /* A lamp that goes on: two pictures of 40 ms on, two off, three times, and then it stays. */
  const flash = (age, on) => age < .48 ? Math.floor(age / .08) % 2 === 0 : on;
  const KEYS = [
    { id: "hail", text: "HAIL.1", x: 46, y: 471, bright: true }, { id: "lamp", text: "LMP-2", x: 46, y: 519, solid: true }, { id: "chart", text: "MAP.3", x: 149, y: 519, bright: true },
    { id: "loupe", text: "HOT.4", x: 1015, y: 471, bright: true }, { id: "fans", text: "FAN-6", x: 911, y: 519 }, { id: "hill", text: "HILL", x: 1015, y: 519, solid: true },
  ];
  const hit = (x, y) => { const k = KEYS.find((q) => x > q.x - 8 && x < q.x + 96 && y > q.y - 6 && y < q.y + 42); return k ? k.id : x > 782 && x < 1102 && y > 562 && y < 612 ? "call" : null; };
  const key = (p, k, on, small) => { const solid = on ?? k.solid; if (solid) p.box(k.x + 1, k.y + 1, 87, 35, 0, "", "#a4a4a2"); else p.box(k.x, k.y, 88, 36, 2.6, p.GREY); p.text(k.text, k.x + 44, k.y + 18, small ? 18 : 15.5, { a: "c", c: solid ? p.INK : k.bright ? p.WHITE : p.GREY, gap: small ? 0 : .7 }); };
  const bar = (p, x, y, w, h, one, dot, more, tx, fill, c = 16) => { p.box(x, y, w, h, 2.6, p.GREY, fill); p.text(one, x + (c < 16 ? 9 : 15), y + h / 2 + .5, c, { gap: .6 }); p.box(dot - 3, y + h / 2 - 3.5, 6, 6, 0, "", p.WHITE); const room = x + w - dot - 26, long = [...more].length * c * .98, k = Math.min(1, room / long); p.text(more, Math.max(dot + 13, Math.min(tx, x + w - long * k - 12)), y + h / 2, c * k, { gap: k * .7 }); };

  /* The horizon alone: here in the middle of the screen, and again, whole, in the middle of the dials. */
  const horizon = (p, v, { small = false, full = false } = {}) => {
    const g = p.g, [cx, cy] = C;
    /* The great circle: two rows of marks at the sides, one arc above, one below. */
    if (full) p.arc(cx, cy, 341, 0, 360, 3); else { p.arc(cx, cy, 341, 234.3, 302.9, 3); p.arc(cx, cy, 341, 56.3, 125.4, 3); }
    const ticks = []; if (full) for (let i = 0; i < 120; i++) ticks.push(i * 3 + v.bank); else for (let i = -14; i <= 14; i++) for (const base of [269.2, 88.1]) { const a = base + i * 3.02 + v.bank; if (Math.abs(a - (base > 180 ? 270 : 90)) < 33.8) ticks.push(a); } p.rays(cx, cy, ticks, 316, 327, 1.6, p.SOFT);
    p.rays(cx, cy, full ? DIALS.every(16, v.bank) : [-22.4, 0, 22.4].flatMap((a) => [270 + a + v.bank, 90 + a + v.bank]), 295, 328, 9.5, p.WHITE); p.arc(cx, cy, 284.5, -44, 44, 1.5); p.arc(cx, cy, 284.5, 135.5, 224.5, 1.5);
    /* The red mark: to where you should turn. In the middle: right ahead. */
    const a = Math.max(-40, Math.min(40, v.turn * .5)); g.save(); g.translate(cx, cy); g.rotate(a * RAD); p.chevron(0, -266.5, 22, 14, "up", 4.4, RED); g.restore();
    p.text(signed(v.nose), cx + 1.5, 85.5, small ? 26 : 19, { a: "c", gap: 1 });
    ["N", "F", "D"].forEach((s, i) => p.text(s, [531, 574, 617.7][i], 179, 18, { a: "c", w: 600 }));
    for (const [y, x, w, d] of [[218, 507, 132, 477], [248, 531, 87, 500], [435.5, 508, 130, 477], [473.5, 461, 224, 431], [519.5, 433, 276, 403]]) { p.line([x, y, x + w, y], 2, p.BLOOD); p.ticks([[d, y, d + 20, y], [2 * cx - d - 20, y, 2 * cx - d, y]], 2.2, p.WHITE); }
    p.line([511, 324, 373.6, 524.6], 1.5); p.line([640.6, 324, 776, 524.6], 1.5); p.line([480, 324, 374.5, 472], 1.7, p.BLOOD); p.line([671, 324, 777.5, 473.5], 1.7, p.BLOOD);
    /* The wings lean with the ship. */
    g.save(); g.translate(cx, cy); g.rotate(v.bank * RAD); p.g.beginPath(); g.moveTo(-251, 0); g.lineTo(-87.2, 0); g.arc(0, 0, 87.2, Math.PI, 0, true); g.lineTo(260, 0); g.lineWidth = 4.8; g.strokeStyle = p.WHITE; g.stroke(); p.box(-270, -9.2, 18.4, 18.4, 2.2, p.WHITE, "#000"); p.box(260.5, -9.2, 18.4, 18.4, 2.2, p.WHITE, "#000"); g.restore(); p.arc(cx, cy, 11.4, 0, 360, 2.2);
  };

  /* v: everything that the screen shows, as plain numbers and words. small: a narrow window, fewer and larger words. */
  const draw = (p, v, small = false) => {
    p.begin(0, 0, W, H); const [cx] = C, m = v.mix, fly = 1 - m; p.box(0, 0, W, H, 1.4, "#b0b0a0");
    for (const k of KEYS) key(p, k, v.keys[k.id] ?? null, small);
    bar(p, 46, 569.5, 320, 36, "OVER", 171, v.over, 244, null, small ? 17 : 16); bar(p, 782, 569.5, 320, 36, "CALL", 871, v.call, 950, null, small ? 17 : 16);

    if (fly > .01) {
      p.alpha(fly);
      horizon(p, v, { small });
      p.line([46, 325, 216, 325], 2.6, "#8f1212"); p.line([932, 325.5, 1105, 325.5], 2.6, "#8f1212"); if (!small) p.text(`HORIZON / ${Math.abs(v.bank * 7.53 + 15.9).toFixed(4)}`, 46, 311, 9.6, { gap: .4 });
      if (small) { p.text("RANGE", 46, 62, 19, { gap: .5 }); p.text(Math.round(v.range), 46, 96, 30); p.text("SPEED", 1102, 62, 19, { a: "r", gap: .5 }); p.text(v.speed.toFixed(1), 1102, 96, 30, { a: "r" }); }
      else {
        const L = (s, y, x = 160.5, c = p.WHITE) => p.text(s, x, y, 9.6, { a: "r", c, gap: .35 }); L(`- L ${two(v.ahead)}`, 55.8); L("ROOFS LIT", 73.2); L("MIN", 90.6); L(v.minutes, 90.6, 88.7); L("-", 108.4); L(`${Math.round(v.alt)}M`, 108.4, 88.7); L(`RANGE/${v.range.toFixed(3)}`, 132.8, 162.7); L(`GRID ${v.grid}`, 158.7, 160.5, p.DIM);
        [["HDG", String(Math.round(v.hdg)).padStart(3, "0")], ["BRG", v.brg.toFixed(3)], ["SPD", v.speed.toFixed(3)], ["TRP", v.trip], ["FLD", v.flood]].forEach(([k, n], i) => { const y = [55.9, 72.2, 89, 105.5, 121.7][i]; p.text(k, 994, y, 9.8, { w: 600, gap: .4 }); p.text(n, 1036.5, y, 9.4, { c: "#b1afa6", gap: .35 }); });
        p.text(`GRID ${v.grid}`, 992, 145.4, 9.4, { c: "#a5a39b", gap: .5 }); p.text(`WIND SPD/ ${v.wind.toFixed(2)}`, 993, 161, 9.6, { c: v.gust ? "#d23a3a" : p.SOFT, gap: .6 });
      }
    }
    if (m > .01) {
      p.alpha(m); const x = 575.5, y = 328.6, soft = p.SOFT;
      p.text("WIND SPEED", x, 55.3, small ? 14 : 9.2, { a: "c", gap: .35 }); p.text(v.wind.toFixed(3), x, small ? 76 : 68.6, small ? 16 : 9.2, { a: "c", gap: .3, c: v.gust ? "#e04545" : p.WHITE }); if (!small) p.chevron(576.5, 88.5, 15, 13, "down", 3.2, RED); p.chevron(576.5, 578, 15, 13, "up", 3.2, RED);
      [240, 373.5, 650, 784].forEach((q, i) => { const s = v.seats[i]; p.box(q, 50, 127, 28, 4.3, "#e2dfd3", s ? "#686866" : null); p.line([q + 22.5, 70, q + 22.5, 77], 2, "#d8d5c9"); p.text("S", q + 121.5, 64, 14, { a: "r" }); });
      bar(p, 46, 87, 318, 30, "TRIP", 144, v.tripWord, 208, "#242421", 14); bar(p, 784, 87, 316, 30, "TO", 882, v.call, 946, "#242421", 14);
      /* Two brackets round the word. */
      for (const s of [-1, 1]) { const o = s < 0 ? 0 : 180; p.arc(x, y, 118.8, o - 45, o + 45, 1.5); p.arc(x, y, 134.3, o - 12, o + 12, 1.5); p.ray(x, y, o, 118.8, 134.3, 4); p.rays(x, y, [o - 45, o + 45], 118.8, 134, 1.2, soft); p.rays(x, y, [o - 45, o + 45], 139, 151, 3.2, p.WHITE); }
      const word = v.word, light = v.blink ? beat(v.since) : 1; p.alpha(m * light); p.text(word, x, 329, word.length > 9 ? 25 : 31.5, { a: "c", gap: word.length > 9 ? 1.6 : 3.4 }); p.alpha(m);
      const long = [], short = []; for (let i = 0; i < 10; i++) for (const q of [340, 791]) { long.push([q, 231 + i * 20, q + 16, 231 + i * 20]); short.push([q + 4, 241 + i * 20, q + 13, 241 + i * 20]); } p.ticks(long, 2, "#a3a19a"); p.ticks(short, 2.4, p.WHITE);
      if (!small) {
        const L = (s, q, c = p.WHITE, e = 324) => p.text(s, e, q, 9.6, { a: "r", c, gap: .5 }), R = (s, q) => p.text(s, 822.6, q, 9.6, { gap: .4 });
        L(`- L-${two(v.ahead)}`, 242.3, p.WHITE, 318); L("ROOFS LIT", 260); L("SVC", 277.8, soft); L("-", 295.6); L("ROPE", 330.4, soft); L("RANGE /", 392.5); L("GRID", 410, p.DIM); R("FLD", 243); R("LO", 258.6); R(`${v.grid} - ${v.trip}`, 331); R(v.alt.toFixed(1), 375.5); R(v.range.toFixed(3), 393.2); R(String(Math.round(v.hdg)).padStart(3, "0"), 411);
      }
      /* Arrows: how far the lamp is to the side and ahead; at the end, how far the wind has pushed it. */
      const arrow = (s) => { const e = (q) => s < 0 ? q : W - q; p.box(s < 0 ? 47 : 1089.5, 320, 11, 11, 1.2, "#6f6e68"); p.line([e(63), 326, e(222), 327.3], 2.4); p.line([e(63), 326, e(72), 326], 4.6); p.line([e(213), 327.3, e(222), 327.3], 4.6); p.chevron(s < 0 ? 233 : 914.5, 327.5, 12, 14, s < 0 ? "right" : "left", 3.2, v.hint === s ? "#ff4a3d" : "#a01515"); };
      arrow(-1); arrow(1); if (!small) { const D = (q, r, l, a, b) => { const n = p.text(`${l} ${two(a)} `, q - 29, r, 9.2, { c: "#cfccc0", gap: .3 }); p.text(two(b), q - 29 + n + 1, r, 9.2, { gap: .3 }); }; D(144, 314, "LAT", v.side < 0 ? -v.side : 0, v.side * 10 % 100); D(144, 338, "FWD", v.ahead, v.ahead * 100 % 100); D(994, 317, "LAT", v.side > 0 ? v.side : 0, v.side * 10 % 100); D(994, 338, "FWD", v.ahead, v.ahead * 100 % 100); D(524, 599.6, "OFF", v.off, v.off * 100 % 100); D(631, 599.6, "HLD", v.look, v.look * 100 % 100); }
    }
    p.alpha(1).glow(.42, .5);
  };

  /* The numbers for both screens out of the flight. */
  const numbers = (S, extra) => {
    const L = FLIGHT.local(S), G = S.goal === "hill" ? null : FLIGHT.info(S.goal), n = S.aboard.reduce((q, id) => q + FLIGHT.info(id).n, 0), p = FLIGHT.spot(S, S.goal), turn = FLIGHT.turnTo(S), on = S.on && FLIGHT.info(S.on), found = on && FLIGHT.of(S, S.on).state === "found", J = S.job;
    const word = S.phase === "done" ? "ALL HOME" : J ? J.what === "down" ? "LANDING" : { light: "HOLD LIGHT", wind: "WAIT WIND" }[J.stop] ?? "LOWERING" : found ? `FOUND ${on.n}` : S.mode === "scan" && FLIGHT.home(S) && n ? "THE HILL" : S.on ? "HOLD LIGHT" : "SCANNING";
    return { nose: S.nose, bank: S.bank, turn, range: FLIGHT.range(S), hdg: (S.hdg + 360) % 360, brg: (FLIGHT.bearing(S, p) + 360) % 360, speed: S.v * 3.6, alt: S.alt, wind: S.wind, gust: S.wind > FLIGHT.LIMIT, grid: TOWN.grid(S.x, S.y), over: TOWN.over(S.x, S.y), call: G ? `${G.place} ${G.n}` : "KILN HILL",
      trip: `${S.trips + 1}${["ST", "ND", "RD"][S.trips] ?? "TH"}`, tripWord: `${S.trips + 1} · ${n} ABOARD`, minutes: (S.air / 60).toFixed(3), flood: (3.4 + S.t * .0006).toFixed(3), ahead: L.ahead, side: L.side, off: on ? Math.hypot(S.ax - on.x, S.ay - on.y) : 0, look: S.on ? FLIGHT.of(S, S.on).look : 0, word, blink: word === "SCANNING", since: S.since, seats: [0, 1, 2, 3].map((i) => i < n), hint: S.mode === "scan" && G && FLIGHT.range(S) < 95 ? Math.sign(Math.round(FLIGHT.local(S, p.x, p.y).side / 8)) : 0, keys: {}, mix: S.mode === "scan" ? 1 : 0, ...extra };
  };
  return { W, H, C, draw, horizon, numbers, hit, beat, flash, BEAT, KEYS, two, signed };
})();
