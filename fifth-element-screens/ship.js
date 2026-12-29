"use strict";
/* S4, the tracking screen of the ship. In the film three and then nine points
   follow a tube of lines to a red ball. Here they are lamps for a dark moon, and
   the visitor keeps them away from the wall. Places: sfi_ship_032 corrected, and
   sfi_ship_036 for the points and the red lines (A-). Own texts and moon. */

FILAT.screens.ship = (() => {
  const { $, deck, wake, beep } = FILAT, A = [82, 338, 26, 150], B = [882, 371, 21, 112], NEED = 9;
  /* The points of sfi_ship_036: one in front, then pairs, the last row of four. */
  const FORM = [[0, 0], [-1, -1], [-1, 1], [-2, -2], [-2, 2], [-3, -3], [-3, 3], [-3, -1], [-3, 1]];
  const S = { state: "choose", n: 0, x: 0, y: 0, v: 0, left: [], lit: 0, sent: 0, lost: 0, t: 0, wind: 1, side: 1 };
  let sheet, noise = [];
  const mix = (t) => A.map((a, i) => a + (B[i] - a) * t);
  const D = 19;   // between points, in pixels of the corrected frame
  /* Gusts over a steady drift: lamps left alone always meet the wall. */
  const gust = (t) => Math.sin(t * 1.1 + S.wind) * .62 + Math.sin(t * 2.3 + S.wind * 2.1) * .38 + S.side * .163;
  const spot = ([a, b]) => { const t = S.x + a * D / 800, [cx, cy] = mix(Math.max(0, t)); return [cx + (t < 0 ? t * 800 : 0), cy + S.y + b * D, t]; };

  function ball(c) {
    const X = 1042, Y = 380, r = 192, turn = FILAT.calm ? 0 : S.t * .12, k = S.lit / NEED;
    c.lineWidth = 2; c.strokeStyle = k >= 1 ? "#e8c860" : "#b04656"; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI + turn % (Math.PI / 12), w = Math.cos(a) * r; c.beginPath(); c.ellipse(X, Y, Math.abs(w), r, 0, Math.PI / 2, Math.PI * 1.5, w < 0); c.stroke(); }
    c.fillStyle = "#ffe07a"; const q = FACES.dice(8); for (let i = 0; i < NEED; i++) { const y = Y - 120 + 240 * q(), w = Math.sqrt(r * r - (y - Y) ** 2), x = X - w * (.42 + .5 * q()); if (i < S.lit) { c.shadowColor = "#ffd860"; c.shadowBlur = 16; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); c.shadowBlur = 0; } }
  }
  function draw() {
    const c = sheet(), text = (t, x, y, size, tone, gap = "0px", face = "Filat Mono") => { c.font = `${size}px '${face}', monospace`; c.letterSpacing = gap; c.fillStyle = tone; c.fillText(t, x, y); c.letterSpacing = "0px"; };
    const bg = c.createRadialGradient(500, 380, 60, 500, 380, 720); bg.addColorStop(0, "#1b242c"); bg.addColorStop(1, "#0b1016"); c.fillStyle = bg; c.fillRect(0, 0, 1000, 750); c.lineCap = "round";
    ball(c);
    c.lineWidth = 1.6; for (let i = 1; i < 11; i++) { const [x, y, w, h] = mix(i / 11); c.strokeStyle = `rgba(112,170,110,${.5 + .2 * (i % 2)})`; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.setLineDash(i % 2 ? [] : [12, 9]); c.stroke(); } c.setLineDash([]);
    c.strokeStyle = "#7ac95e"; c.lineWidth = 4; c.beginPath(); c.moveTo(A[0] + 6, A[1] - A[3]); c.lineTo(B[0], B[1] - B[3]); c.moveTo(A[0], A[1] + A[3]); c.lineTo(B[0], B[1] + B[3]); c.stroke();
    c.strokeStyle = "#c9d8f0"; c.lineWidth = 4; c.beginPath(); c.moveTo(A[0] - 26, A[1]); c.lineTo(B[0] + 52, B[1]); c.stroke();
    c.strokeStyle = "#dbe8f4"; c.lineWidth = 6; for (const [x, y, w, h] of [A, B]) { c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.stroke(); }
    c.strokeStyle = "#d3e0ea"; c.lineWidth = 4; c.setLineDash([5, 7]); c.beginPath(); c.moveTo(885, 0); c.lineTo(879, 750); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#b8404a"; c.beginPath(); c.arc(A[0] - 28, A[1], 9, 0, 7); c.fill();
    if (S.state === "fly") {
      const [x] = spot([0, 0]); c.strokeStyle = "rgba(190,70,84,.9)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 14, 170); c.lineTo(x - 14, 566); c.stroke(); text("your lamps", x - 46, 584, 13, "#c25a66");
      c.fillStyle = "#eafcff"; c.shadowColor = "#9fe8f4"; c.shadowBlur = 10; for (const i of S.left) { const [u, v] = spot(FORM[i]); c.beginPath(); c.arc(u, v, 6.5, 0, 7); c.fill(); } c.shadowBlur = 0;
      const g = gust(S.t); c.strokeStyle = c.fillStyle = "#e0a05a"; c.lineWidth = 3; const X = Math.min(840, x + 70), l = g * 58; c.beginPath(); c.moveTo(X, 338); c.lineTo(X, 338 + l); c.stroke(); c.beginPath(); c.moveTo(X - 8, 338 + l); c.lineTo(X + 8, 338 + l); c.lineTo(X, 338 + l + Math.sign(g) * 11); c.fill();
    }
    text(String(S.state === "fly" ? S.left.length : S.n).padStart(2, "0"), 40, 92, 82, "#e2f0f6", "2px"); c.strokeStyle = "#e2f0f6"; c.lineWidth = 4; if (String(S.state === "fly" ? S.left.length : S.n).length < 2) { c.beginPath(); c.moveTo(52, 78); c.lineTo(74, 46); c.stroke(); }
    text("LAMPS", 512, 67, 19, "#dfe9ee", "6px"); const k = Math.floor(S.t * 7); for (let j = 0; j < 23; j++) for (let i = 0; i < 9; i++) { const q = noise[(j * 9 + i + k * 9) % noise.length]; c.fillStyle = ["#8fa6b4", "#5d7a6a", "#b0a070", "#28323a"][q]; c.fillRect(630 + i * 7, j * 7, 6, 5); }
    ["", "Moon: Muda. No light,", "no sound, nobody home.", "Tube open. Wind moves", "the lamps: hold them", "near the white line.", `Sent ${S.sent}, lost ${S.lost},`, `alight ${S.lit} of ${NEED}.`].forEach((t, i) => text(t, 720, 62 + i * 17, 10.6, "#c8d6da"));
    c.fillStyle = "#e6eef2"; c.fillRect(22, 573, 125, 15); text(S.state === "fly" ? "FLYING" : "WAITING", 22, 624, 29, "#dfe9ee");
    text(`${String(Math.round(S.x * 561)).padStart(4, "0")}:561`, 336, 638, 44, "#a8434e", "6px"); text("MU", 738, 655, 49, "#a8434e"); text(String(6600 + S.lit * 6), 806, 655, 49, "#e6f2f6");
  }

  function ask() {
    if (S.state === "choose") deck(S.sent ? `${S.lit} of ${NEED} lamps are alight` : "Light the dark moon", `${S.sent ? "" : "Send lamps through the tube; the moon needs nine. "}Few lamps are easy to steer; many reach closer to the wall. How many now?`, [[3, "3 lamps", () => launch(3), "3"], [6, "6 lamps", () => launch(6), "6"], [9, "9 lamps", () => launch(9), "9"]]);
    if (S.state === "fly") deck("Keep them in the middle", FILAT.calm ? "The orange arrow is the wind. Each press moves the lamps one step ahead." : "The orange arrow is the wind. Push the other way.", [["up", "▲ Up", () => push(-1), "↑"], ["down", "▼ Down", () => push(1), "↓"], ...(FILAT.calm ? [["hold", "Hold", () => push(0), "Enter"]] : [])]);
    if (S.state === "end") deck("The moon is alight", `${S.sent} lamps sent, ${S.lost} lost in the tube. Somebody up there switches one on and off: thank you.`, [["patrol", "Back to the patrol", () => FILAT.open("scan")], ["again", "Again", begin]]);
  }
  function begin() { Object.assign(S, { state: "choose", n: 0, x: 0, y: 0, v: 0, left: [], lit: 0, sent: 0, lost: 0 }); ask(); wake(); }
  function launch(n) { if (S.state !== "choose") return; Object.assign(S, { state: "fly", n, x: 0, y: 0, v: 0, side: -S.side, sent: S.sent + n, left: FORM.map((_, i) => i).slice(0, n), wind: S.sent * .7 + 1 }); beep(120, .6, "sawtooth", .07, 500); ask(); wake(); }
  function push(d) { if (S.state !== "fly") return; if (FILAT.calm) { S.y += d * 26; for (let i = 0; i < 12; i++) fly(1 / 15, d === 0 ? .4 : 1); draw(); wake(); return; } S.v += d * 46; beep(d < 0 ? 520 : 390, .03, "triangle", .05); wake(); }
  function fly(dt, k = 1) {
    S.t += FILAT.calm ? dt : 0; S.v += gust(S.t) * 92 * k * dt; S.v *= Math.pow(.42, dt); S.y += S.v * dt; S.x += dt / 11;
    const before = S.left.length; S.left = S.left.filter((i) => { const [, y, t] = spot(FORM[i]), [, cy, , h] = mix(Math.max(0, t)); return Math.abs(y - cy) < h - 4; });
    if (S.left.length < before) { S.lost += before - S.left.length; beep(140, .25, "sawtooth", .07, 60); }
    if (S.x >= 1 || !S.left.length) { S.lit = Math.min(NEED, S.lit + (S.x >= 1 ? S.left.length : 0)); S.n = 0; S.state = S.lit >= NEED ? "end" : "choose"; S.x = 0; beep(S.left.length ? 700 : 120, .4, "triangle", .08); ask(); return false; }
    return true;
  }
  function step(dt) { if (FILAT.calm) return false; S.t += dt; if (S.state === "fly") fly(dt); return true; }
  function key(k) {
    if (S.state === "choose" && ["3", "6", "9"].includes(k)) { launch(+k); return true; }
    if (S.state === "fly" && (k === "ArrowUp" || k === "ArrowDown")) { push(k === "ArrowUp" ? -1 : 1); return true; } return false;
  }
  function init() {
    sheet = FILAT.sheet("ship", 1000, 750); const r = FACES.dice(3); noise = Array.from({ length: 9 * 61 }, () => Math.floor(r() * 4));
    $("ship").addEventListener("pointerdown", (e) => { const b = $("ship").getBoundingClientRect(); if (S.state === "fly") push((e.clientY - b.top) / b.height * 750 < mix(S.x)[1] + S.y ? -1 : 1); });
  }
  return { S, init, enter: ask, step, draw, key, begin, launch, push, FORM };
})();
