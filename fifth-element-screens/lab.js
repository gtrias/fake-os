"use strict";
/* S3, a panel of the laboratory. In the film a body grows over its bones while a
   mark runs along a rail, over three boxes with a word each. Here the visitor names
   a canal animal from its bones. Places: sfi_lab_0151 and _029, right half (A-).
   The animals, their bones and the texts are the tribute's own. */

FILAT.screens.lab = (() => {
  const { $, deck, wake, beep } = FILAT, W = 960, H = 440, OY = 40, L = 34, R = 911, MID = 218 + OY;
  const S = { state: "start", at: 0, part: 0, flesh: 0, good: 0, sum: 0, wrong: [], t: 0 };
  const GREEN = "#74d06c", FLESH = "#a02a34", PALE = "#b9d6cc";
  let sheet;

  /* ---- animals: bones and skin as lines, x from 0 to 877, y from the middle ---- */
  const curve = (f, a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, f(x)]; });
  const ring = (x, y, w, h, n = 14) => Array.from({ length: n + 1 }, (_, i) => [x + w * Math.cos(i / n * 6.2832), y + h * Math.sin(i / n * 6.2832)]);
  function spine(out, f, a, b, d, h) { for (let x = a; x < b; x += d) { const y = f(x), s = f(x + d * .72); out.push([[x, y - h], [x + d * .72, s - h], [x + d * .72, s + h], [x, y + h], [x, y - h]]); } }
  function bone(out, [x0, y0], [x1, y1], w) { const n = Math.hypot(x1 - x0, y1 - y0), a = (x1 - x0) / n, b = (y1 - y0) / n, o = (t, s) => [x0 + a * n * t - b * w * s, y0 + b * n * t + a * w * s]; out.push([o(0, 1.5), o(.07, 1), o(.14, .55), o(.86, .5), o(.94, 1), o(1, 1.4), o(1, -1.4), o(.93, -1), o(.86, -.5), o(.14, -.55), o(.06, -1), o(0, -1.4), o(0, 1.5)]); }
  function skin(top, low, a, b, rows, d) { const out = []; for (let k = 0; k <= rows; k++) out.push(curve((x) => top(x) + (low(x) - top(x)) * k / rows, a, b, 40)); for (let x = a; x <= b; x += d) out.push(Array.from({ length: rows + 1 }, (_, k) => [x + 5 * Math.sin(k / rows * 3.14), top(x) + (low(x) - top(x)) * k / rows])); return out; }
  const swell = (x, a, b, p = .6) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (x - a) / (b - a))) ** p)), .75);

  function pike() {
    const b = [], mid = (x) => 2 + 5 * Math.sin(x / 190), top = (x) => mid(x) - 12 - 47 * swell(x, -30, 900, .8), low = (x) => mid(x) + 12 + 43 * swell(x, -20, 860, .8);
    b.push([[0, -4], [60, -14], [118, -28], [176, -42], [196, -30], [186, 8], [196, 34], [160, 40], [120, 24], [60, 12], [6, 10], [0, -4]], ring(122, -14, 13, 10), [[8, 3], [70, 4], [128, 10], [160, 26]]);
    for (let i = 0; i < 12; i++) b.push([[14 + i * 10, 3 + i * .1], [18 + i * 10, -4 - (i % 3)], [22 + i * 10, 3 + i * .1]]);
    spine(b, mid, 202, 786, 15, 5); for (let x = 214; x < 560; x += 15) b.push([[x, mid(x) + 6], [x + 12, mid(x) + 24], [x + 26, low(x) - 10]], [[x, mid(x) - 6], [x + 9, mid(x) - 18], [x + 20, top(x) + 12]]);
    for (let x = 566; x < 770; x += 15) b.push([[x, mid(x) + 6], [x + 14, low(x) - 6]], [[x, mid(x) - 6], [x + 14, top(x) + 6]]);
    for (let i = 0; i < 9; i++) b.push([[600 + i * 13, top(600 + i * 13) - 2], [622 + i * 14, top(600 + i * 13) - 30 + i * 2]], [[612 + i * 13, low(612 + i * 13) + 2], [634 + i * 13, low(612 + i * 13) + 28 - i * 2]], [[790, 2], [872 - Math.abs(i - 4) * -2, -52 + i * 13]]);
    for (let i = 0; i < 6; i++) b.push([[200 + i * 5, 38], [226 + i * 13, 62 - i * 2]]);
    return { bones: b, skin: skin(top, low, 0, 800, 6, 34).concat([[[790, -14], [877, -58], [850, 0], [877, 60], [790, 18]]]) };
  }
  function heron() {
    const b = [], neck = (x) => -6 + 34 * Math.sin((x - 190) / 200 * 6.283) * Math.min(1, (x - 170) / 60), back = (x) => x < 392 ? neck(x) : 8 * Math.sin((x - 392) / 70);
    const top = (x) => (x < 168 ? -5 - 13 * (x / 168) ** 2 : x < 380 ? neck(x) - 15 - 12 * swell(x, 330, 480) : -18 - 40 * swell(x, 372, 640, .7)), low = (x) => (x < 168 ? 4 + 9 * (x / 168) ** 2 : x < 380 ? neck(x) + 15 + 8 * swell(x, 330, 480) : 16 + 34 * swell(x, 372, 640, .7));
    b.push([[0, 0], [60, -4], [122, -8], [128, -2], [60, 1], [0, 0]], [[4, 2], [66, 5], [128, 8]], [[122, -8], [136, -20], [160, -24], [182, -16], [190, -2], [180, 10], [150, 14], [126, 8]], ring(146, -8, 9, 8));
    spine(b, neck, 192, 388, 14, 5); spine(b, back, 392, 600, 13, 5);
    for (let x = 404; x < 520; x += 12) b.push([[x, 6], [x - 8, 24], [x + 4, 42], [x + 16, 46]]); b.push([[398, 14], [420, 52], [500, 56], [534, 40], [520, 48], [420, 48]]);
    bone(b, [412, -12], [520, -34], 5); bone(b, [520, -34], [420, -44], 5); bone(b, [424, -46], [560, -56], 3.5); for (let i = 0; i < 7; i++) b.push([[440 + i * 18, -47 - i], [548 + i * 13, -40 + i * 5]]);
    b.push([[560, -14], [586, -28], [616, -22], [634, -2], [612, 14], [574, 16], [560, 4]]);
    bone(b, [596, 4], [664, 30], 5); bone(b, [664, 30], [760, -2], 4); bone(b, [760, -2], [840, 26], 4); bone(b, [588, 8], [650, 44], 5); bone(b, [650, 44], [742, 18], 4); bone(b, [742, 18], [820, 48], 4);
    for (const [x, y] of [[840, 26], [820, 48]]) for (const [u, v] of [[36, -14], [37, 0], [32, 12], [-14, 10]]) b.push([[x, y], [x + u * .5, y + v * .7], [x + u, y + v]]);
    return { bones: b, skin: skin(top, low, 0, 640, 6, 30).concat(skin((x) => 2 + 26 * swell(x, 590, 740) - 5, (x) => 14 + 32 * swell(x, 590, 740) + 5, 592, 860, 3, 34)) };
  }
  function newt() {
    const b = [], mid = (x) => 6 * Math.sin(x / 95) * Math.min(1, x / 400), top = (x) => mid(x) - (x < 130 ? 8 + 26 * swell(x, -40, 190, 1) : x < 430 ? 24 + 12 * swell(x, 120, 440, 1) : 26 * (1 - (x - 430) / 460) ** .6 + 3 + 12 * swell(x, 430, 877, .8)), low = (x) => 2 * mid(x) - top(x);
    b.push([[0, 0], [20, -20], [62, -32], [104, -26], [118, -8], [118, 8], [104, 26], [62, 32], [20, 20], [0, 0]], ring(48, -15, 13, 9), ring(48, 15, 13, 9), [[4, -8], [44, 0], [4, 8]], [[72, -28], [86, 0], [72, 28]]);
    spine(b, mid, 122, 440, 14, 6); for (let x = 128; x < 420; x += 14) b.push([[x + 5, mid(x) - 7], [x + 14, mid(x) - 19 - 3 * swell(x, 120, 430, 1)]], [[x + 5, mid(x) + 7], [x + 14, mid(x) + 19 + 3 * swell(x, 120, 430, 1)]]);
    for (let x = 440; x < 866; x += 13) { const h = 6 * (1 - (x - 440) / 460); b.push([[x, mid(x) - h], [x + 9, mid(x + 9) - h], [x + 9, mid(x + 9) + h], [x, mid(x) + h], [x, mid(x) - h]], [[x + 4, mid(x) - h], [x + 11, mid(x) - h - 9 * (1 - (x - 440) / 470)]]); }
    for (const s of [-1, 1]) for (const [x, d] of [[150, -1], [410, 1]]) { bone(b, [x, s * 20], [x + d * 24, s * 46], 3.5); bone(b, [x + d * 24, s * 46], [x + d * 58, s * 44], 3); for (let i = 0; i < 4; i++) b.push([[x + d * 60, s * 44], [x + d * (74 + 2 * i), s * (36 + i * 7)], [x + d * (90 - Math.abs(i - 1.5) * 5), s * (30 + i * 11)]]); }
    b.push(ring(416, 0, 20, 17, 8)); const out = skin(top, low, 0, 872, 6, 30);
    for (const s of [-1, 1]) for (const [x, d] of [[150, -1], [410, 1]]) out.push([[x - 14, s * 24], [x + d * 16, s * 56], [x + d * 58, s * 54], [x + d * 92, s * 62], [x + d * 94, s * 28], [x + d * 60, s * 34], [x + d * 30, s * 36], [x + 14, s * 24]]);
    return { bones: b, skin: out };
  }
  const CASES = [
    { name: "Pike", from: "one scale", all: ["Newt", "Pike", "Eel"], make: pike, bye: "It eats the label and leaves by the canal." },
    { name: "Heron", from: "one feather", all: ["Duck", "Swan", "Heron"], make: heron, bye: "It stands on the taxi pier again, on one leg." },
    { name: "Newt", from: "one toe", all: ["Newt", "Otter", "Pike"], make: newt, bye: "It grew the rest by itself. They do that." },
  ];
  const made = CASES.map((q) => { const m = q.make(); for (const k of ["bones", "skin"]) m[k] = m[k].map((p) => ({ p, x: Math.min(...p.map((v) => v[0])), z: Math.max(...p.map((v) => v[0])) })); return m; });

  /* ---- the picture ---- */
  function lines(c, list, a, b, tone, width) {   // only between a and b
    if (b <= a) return; c.save(); c.beginPath(); c.rect(L + a - 1, 0, b - a + 1, H); c.clip(); c.strokeStyle = tone; c.lineWidth = width; c.beginPath();
    for (const { p, x, z } of list) if (z >= a && x <= b) p.forEach(([u, v], i) => { if (i) c.lineTo(L + u, MID + v); else c.moveTo(L + u, MID + v); }); c.stroke(); c.restore();
  }
  function helix(c) {   // balls on four strands, near ones over far ones
    const balls = [], turn = FILAT.calm ? .6 : S.t * .35, r = FACES.dice(31 + S.at);
    for (const [phase, set] of [[0, ["#3a50d8", "#5a3fc0", "#3a50d8", "#7a46c0", "#3a50d8"]], [2.1, ["#b56a3a", "#a83a34", "#b56a3a", "#8c2f38", "#b56a3a"]], [4.2, null]]) for (let i = 0; i < 74; i++) for (let k = 0; k < (set ? 5 : 1); k++) {
      const x = 506 + i * 5.45 + (r() - .5) * 5, a = i * .165 + phase + turn + (set ? k - 2 : 0) * .33, wide = 58 + (r() - .5) * 9; balls.push([Math.sin(a), x, 76 + Math.cos(a) * wide, set ? 6 + 2.4 * r() : 10, set?.[k]]);
    }
    c.save(); c.beginPath(); c.rect(496, 0, 420, 170); c.clip();
    for (const [z, x, y, w, f] of balls.sort((p, q) => p[0] - q[0])) { const k = .55 + .45 * (z + 1) / 2; c.globalAlpha = k; c.beginPath(); c.arc(x, y, w, 0, 7); c.fillStyle = f ?? "#06291f"; c.fill(); c.strokeStyle = f ? "#d3dcf4" : "#4fe0bc"; c.lineWidth = f ? 1 : 1.6; c.stroke(); if (f) { c.beginPath(); c.arc(x + 1, y + 1, w * .45, 0, 7); c.strokeStyle = "rgba(20,10,40,.65)"; c.stroke(); } }
    c.restore();
  }
  function draw() {
    const c = sheet(), at = S.part * (R - L), m = made[S.at], text = (t, x, y, size, tone, align = "left") => { c.font = `${size}px 'Filat Mono', monospace`; c.fillStyle = tone; c.textAlign = align; c.fillText(t, x, y); };
    c.fillStyle = "#040202"; c.fillRect(0, 0, W, H); c.lineJoin = "round"; c.lineCap = "round"; helix(c);
    c.strokeStyle = PALE; c.lineWidth = 1.4; c.beginPath(); c.moveTo(118, 14); c.lineTo(118, 31 + OY); c.lineTo(57.5, 31 + OY); c.lineTo(57.5, 61 + OY); c.lineTo(118, 61 + OY); c.lineTo(118, 80 + OY); c.lineTo(233, 80 + OY); c.lineTo(233, 14); c.closePath(); c.stroke();
    text(`${S.at + 1} / 3`, 88, 50 + OY, 13, PALE, "center"); text(`FROM ${CASES[S.at].from.toUpperCase()}`, 175, 127 + OY, 11, "#6f8f86", "center");
    c.strokeStyle = "#a3262c"; c.beginPath(); c.arc(190, 34 + OY, 28, 0, 7); c.stroke(); c.strokeStyle = "#d59a52"; c.beginPath(); c.arc(169, 12 + OY, 11, 0, 7); c.stroke();
    c.strokeStyle = GREEN; c.beginPath(); const rays = S.state === "start" ? 0 : Math.round(16 * S.part); for (let i = 0; i < rays; i++) { const a = .1 + i * .39; c.moveTo(180, 24 + OY); c.lineTo(190 + 27 * Math.cos(a), 34 + OY + 27 * Math.sin(a)); } c.stroke();
    c.strokeStyle = "#a3262c"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(332, 84 + OY); c.lineTo(368, 52 + OY); c.lineTo(513, 52 + OY); c.stroke(); c.lineWidth = 1.6; c.strokeRect(513, 20 + OY, 75, 66);
    const seen = m.bones.filter((q) => q.z <= at).length, say = S.state === "start" ? ["Sample ready.", "Nothing drawn yet."] : ["Drawing the bones from left to right:", `${seen} of ${m.bones.length} lines, ${Math.round(S.part * 100)} per cent.`, "Say its name as soon as you know it.", ...S.wrong.map((w) => `It is not a ${w.toLowerCase()}.`), ...(S.state === "grow" || S.state === "done" ? [`It is a ${CASES[S.at].name.toLowerCase()}.`] : [])];
    say.forEach((t, i) => text(t, 264, 100 + OY + i * 10.5, 9, GREEN));
    const grown = R - L - S.flesh * (R - L); lines(c, m.bones, 0, Math.min(at, R - L), GREEN, 1.5); if (S.flesh > 0) lines(c, m.skin, grown, R - L, FLESH, 1.5);
    const x = L + (S.flesh > 0 ? grown : at), rail = c.createLinearGradient(30, 0, 911, 0); rail.addColorStop(0, "#9fb5a6"); rail.addColorStop(1, "#1d211e"); c.fillStyle = rail; c.fillRect(30, 318 + OY, 881, 6);
    c.fillStyle = "#cdf060"; c.fillRect(Math.min(905, x) - 5, 305 + OY, 10, 33);
    c.strokeStyle = "#6fae69"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(30, 346 + OY); c.lineTo(911, 346 + OY); for (let i = 0; i <= 37; i++) { c.moveTo(30 + i * 23.81, 346 + OY); c.lineTo(30 + i * 23.81, (i === 0 || i === 37 ? 354 : 352) + OY); } c.stroke();
    const busy = S.state === "grow"; for (const [a, b, t, tone] of [[31, 282, "BEGIN", "#cfe6dc"], [351, 594, S.state === "draw" ? "STATUS:WHAT IS IT" : S.state === "done" ? "STATUS:AWAKE" : "STATUS", S.state === "draw" ? "#8ade80" : "#cfe6dc"], [667, 912, busy ? "WAKING" : "WAKE", busy ? "#c0503c" : "#cfe6dc"]]) { c.strokeStyle = PALE; c.lineWidth = 1.3; c.strokeRect(a, 368 + OY, b - a, 27); text(t, (a + b) / 2, 388.5 + OY, 18, tone, "center"); }
    c.textAlign = "left";
  }

  /* ---- what can be done ---- */
  function ask() {
    const q = CASES[S.at], n = `Animal ${S.at + 1} of ${CASES.length}`;
    if (S.state === "start") deck(n, `Somebody sent ${q.from} from the canals. The panel draws the bones, and you name the animal: the sooner, the better.`, [["begin", "Begin", begin, "Enter"], ["patrol", "Back to the patrol", () => FILAT.open("scan")]]);
    if (S.state === "draw") deck("What is it?", S.wrong.length ? `Not a ${S.wrong.at(-1).toLowerCase()}. Look again.` : "The bones appear from left to right.", [...q.all.filter((a) => !S.wrong.includes(a)).map((a) => ["is-" + a, a, () => name(a), String(q.all.indexOf(a) + 1)]), ...(FILAT.calm && S.part < 1 ? [["more", "Draw more", () => { S.part = Math.min(1, S.part + .2); ask(); wake(); }]] : [])]);
    if (S.state === "grow") deck(`A ${q.name.toLowerCase()}!`, `You knew it at ${Math.round(S.knew * 100)} per cent of the bones. Now it wakes up.`, []);
    if (S.state === "done") deck(`The ${q.name.toLowerCase()} is awake`, q.bye, [["next", S.at + 1 < CASES.length ? "Next animal" : "Finish", next, "Enter"]]);
    if (S.state === "end") deck("All three are back in the canals", `You needed ${Math.round(S.sum / CASES.length * 100)} per cent of the bones on average.`, [["ship", "See the ship", () => FILAT.open("ship")], ["again", "Again", () => { Object.assign(S, { at: 0, sum: 0 }); reset(); }]]);
  }
  function reset() { Object.assign(S, { state: "start", part: 0, flesh: 0, wrong: [] }); ask(); wake(); }
  function begin() { S.state = "draw"; if (FILAT.calm) S.part = .2; beep(200, .3, "sine", .08, 420); ask(); wake(); }
  function name(a) {
    if (S.state !== "draw") return; if (a !== CASES[S.at].name) { S.wrong.push(a); S.part = Math.min(1, S.part + .1); beep(170, .2); ask(); wake(); return; }
    S.knew = S.part; S.sum += S.part; S.state = "grow"; beep(523, .12, "triangle", .08, 784); ask(); wake();
  }
  function next() { if (S.at + 1 < CASES.length) { S.at++; reset(); } else { S.state = "end"; ask(); } }
  function step(dt) {
    S.t += dt; const live = !FILAT.calm;   // the helix turns
    if (S.state === "draw" && live) { const was = Math.floor(S.part * 37); S.part = Math.min(1, S.part + dt / 16); if (Math.floor(S.part * 37) !== was) beep(1100, .012, "square", .02); }
    if (S.state === "grow") { if (S.part < 1) S.part = live ? Math.min(1, S.part + dt * .9) : 1; else S.flesh = live ? Math.min(1, S.flesh + dt / 2.4) : 1; if (S.flesh >= 1) { S.state = "done"; ask(); } return true; }
    return live;
  }
  function key(k) { const n = "123".indexOf(k); if (S.state === "draw" && n >= 0 && k) { const a = CASES[S.at].all[n]; if (!S.wrong.includes(a)) name(a); return true; } return false; }
  function init() {
    sheet = FILAT.sheet("lab", W, H);
    $("lab").addEventListener("click", (e) => { const r = $("lab").getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; if (y < 400) return; if (x < 290 && S.state === "start") begin(); else if (x > 660 && S.state === "done") next(); });
  }
  return { S, init, enter: ask, step, draw, key, first: () => S.state === "draw" && !S.wrong.length ? $("stage") : null, begin, name, next, reset, CASES };
})();
