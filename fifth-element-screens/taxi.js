"use strict";
/* S2, the panel of the taxi. In the film the taxi itself reads the licence and
   says the points that are left, and its map shows a street in lines with a
   crimson warning. Here it is a water taxi: green is water, and the warning is a
   low bridge. Places of the scale, the map, the sign and the round mark:
   sfi_attack_006 and _008, corrected (A-). The canals are the tribute's own. */

FILAT.screens.taxi = (() => {
  const { $, deck, wake, beep } = FILAT;
  const OCHRE = "#e0a05a", DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]], WAYS = ["north", "east", "south", "west"];
  const NX = 6, NY = 5, P = 200, HALF = 24, SPEED = 40, BRIDGE = .6, START = [0, 0], PIER = [4, 3], FULL = 4;
  const edge = (i, j, d) => { const [a, b] = DIRS[d], x = i + a, y = j + b; return i + j <= x + y ? `${i},${j},${x},${y}` : `${x},${y},${i},${j}`; };
  /* Every way to the pier has a low bridge; the others can be avoided with the map. */
  const LOW = new Set(["4,2,4,3", "3,3,4,3", "4,3,5,3", "4,3,4,4", "0,1,0,2", "1,1,2,1", "2,2,2,3", "3,1,3,2", "1,3,1,4"]);
  const TUNNEL = new Set(["1,0,2,0", "2,2,3,2", "0,3,1,3", "4,1,5,1"]);
  const S = { state: "licence", at: [...START], dir: 0, pos: 0, turn: null, points: FULL, duck: false, warned: false, hit: 0, eye: 17, angle: 0, from: 0, t: 0, said: "", heard: 0 };
  let sheet;

  const inside = ([i, j]) => i >= 0 && j >= 0 && i < NX && j < NY;
  const next = (d) => [S.at[0] + DIRS[d][0], S.at[1] + DIRS[d][1]];
  const free = (d) => inside(next(d));
  const here = () => { const [a, b] = DIRS[S.dir]; return [(S.at[0] + a * S.pos) * P, (S.at[1] + b * S.pos) * P]; };
  const low = () => LOW.has(edge(...S.at, S.dir));
  const far = () => { const [x, z] = here(); return Math.hypot(PIER[0] * P - x, PIER[1] * P - z); };
  function side() {   // where the pier is, in words
    const dx = PIER[0] - S.at[0], dy = PIER[1] - S.at[1], [a, b] = DIRS[S.dir], f = dx * a + dy * b, r = dx * b - dy * a, out = [];
    if (f) out.push(`${Math.abs(f)} ${f > 0 ? "ahead" : "behind"}`); if (r) out.push(`${Math.abs(r)} to the ${r > 0 ? "right" : "left"}`);
    return out.length ? out.join(" and ") : "here";
  }
  function say(text) { S.said = text; S.heard = FILAT.calm ? text.length : 0; }

  /* ---- the picture ---- */
  let cam = null;
  function look() { const [x, z] = here(); cam = { x, z, y: S.eye, s: Math.sin(S.angle), c: Math.cos(S.angle) }; }
  const turnTo = ([x, y, z]) => { const a = x - cam.x, b = z - cam.z; return [a * cam.c - b * cam.s, y - cam.y, a * cam.s + b * cam.c]; };
  const NEAR = 1.5, flat = ([x, y, z]) => [462 + 480 * x / z, 402 - 480 * y / z];
  function clip(points, closed = true) {
    const out = [], n = points.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = points[i], b = points[(i + 1) % n];
      if (a[2] >= NEAR) out.push(a);
      if ((a[2] >= NEAR) !== (b[2] >= NEAR)) { const k = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, NEAR]); }
    }
    if (!closed && points[n - 1][2] >= NEAR) out.push(points[n - 1]);
    return out;
  }
  function shape(c, points, fill, stroke, closed = true) {
    const p = clip(points.map(turnTo), closed); if (p.length < 2) return;
    c.beginPath(); p.forEach((q, i) => { const [x, y] = flat(q); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); if (closed) c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.stroke(); }
  }
  const wire = (c, a, b, tone) => shape(c, [a, b], null, tone, false);
  /* Four sides of a block with three houses each, made once. */
  const houses = (() => {
    const all = [], r = FACES.dice(12), B = P - 2 * HALF;
    for (let i = -1; i < NX; i++) for (let j = -1; j < NY; j++) {
      const x0 = i * P + HALF, z0 = j * P + HALF;
      for (let s = 0; s < 4; s++) for (let k = 0; k < 3; k++) {
        const a = B * k / 3, b = B * (k + 1) / 3, at = (t) => s === 0 ? [x0 + t, z0] : s === 1 ? [x0 + B, z0 + t] : s === 2 ? [x0 + t, z0 + B] : [x0, z0 + t];
        all.push({ p: at(a), q: at(b), h: 58 + 170 * r() * r() + 26 * r(), posts: 2 + Math.floor(4 * r()), floors: r() < .45 ? 2 + Math.floor(4 * r()) : 0, fill: r() < .3 ? "rgba(66,80,116,.66)" : r() < .6 ? "rgba(78,64,76,.74)" : "rgba(34,27,42,.84)", ledge: r() < .3 });
      }
    }
    return all;
  })();
  function water(c) {
    const r = FACES.dice(Math.floor(S.t * 6) + 5);
    for (let i = 0; i < NX; i++) for (const s of [-1, 1]) lane(c, r, [i * P + s * 8, 0], [i * P + s * 8, (NY - 1) * P], [4.4, 0]);
    for (let j = 0; j < NY; j++) for (const s of [-1, 1]) lane(c, r, [0, j * P + s * 8], [(NX - 1) * P, j * P + s * 8], [0, 4.4]);
  }
  function lane(c, r, [x0, z0], [x1, z1], [wx, wz]) {
    shape(c, [[x0 - wx, 0, z0 - wz], [x1 - wx, 0, z1 - wz], [x1 + wx, 0, z1 + wz], [x0 + wx, 0, z0 + wz]], "rgba(38,150,52,.92)", null);
    c.lineWidth = 1.6; for (let i = 0; i < 7; i++) { const k = r() * 2 - 1; wire(c, [x0 + wx * k, 0, z0 + wz * k], [x1 + wx * k, 0, z1 + wz * k], r() < .5 ? "rgba(92,240,96,.7)" : "rgba(12,60,24,.75)"); }
  }
  function drawHouse(c, h, z) {
    const [x0, z0] = h.p, [x1, z1] = h.q, fade = Math.max(.28, 1 - z / 760), tone = `rgba(224,160,90,${fade})`, at = (t, y) => [x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t];
    c.lineWidth = z < 130 ? 2.4 : 1.7; shape(c, [at(0, 0), at(0, h.h), at(1, h.h), at(1, 0)], h.fill, tone);
    for (let i = 1; i <= h.posts; i++) wire(c, at(i / (h.posts + 1), 0), at(i / (h.posts + 1), h.h), tone);
    for (let i = 1; i <= h.floors; i++) wire(c, at(0, h.h * i / (h.floors + 1)), at(1, h.h * i / (h.floors + 1)), `rgba(224,160,90,${fade * .7})`);
    if (h.ledge) for (const y of [3, 6, 9]) wire(c, at(0, y), at(1, y), tone);
  }
  function across(c, i, j, d, t, y0, y1, deep, tone, fill) {   // a beam over the canal
    const [a, b] = DIRS[d], x = (i + a * t) * P, z = (j + b * t) * P, X = Math.abs(b) * (HALF + 2), Z = Math.abs(a) * (HALF + 2), o = (s, y, e) => [x + s * X + e * a * deep, y, z + s * Z + e * b * deep];
    for (const e of [1, -1]) shape(c, [o(-1, y0, e), o(1, y0, e), o(1, y1, e), o(-1, y1, e)], fill, tone);
    shape(c, [o(-1, y0, -1), o(1, y0, -1), o(1, y0, 1), o(-1, y0, 1)], fill, tone); for (const y of [y0 + (y1 - y0) / 3, y0 + (y1 - y0) * 2 / 3]) wire(c, o(-1, y, -1), o(1, y, -1), tone);
  }
  function tunnel(c, i, j, d) {
    const [a, b] = DIRS[d], ring = (t) => Array.from({ length: 11 }, (_, k) => { const w = Math.PI * k / 10, s = -Math.cos(w) * HALF, y = 12 + Math.sin(w) * 34; return [(i + a * t) * P + s * b, k === 0 || k === 10 ? 0 : y, (j + b * t) * P + s * a]; });
    const rings = []; for (let t = .15; t <= .86; t += .055) rings.push(ring(t));
    c.lineWidth = 2.2; for (const q of rings) shape(c, q, null, "rgba(224,160,90,.85)", false);
    for (let k = 0; k < 11; k++) wire(c, rings[0][k], rings.at(-1)[k], "rgba(224,160,90,.6)");
  }
  function world(c) {
    look(); c.fillStyle = "#120d15"; c.fillRect(0, 0, 1000, 750);
    c.lineJoin = "round"; c.lineCap = "round"; water(c);
    const items = [];
    for (const h of houses) { const m = turnTo([(h.p[0] + h.q[0]) / 2, 0, (h.p[1] + h.q[1]) / 2]); if (m[2] > -40 && m[2] < 760 && Math.abs(m[0]) < 60 + m[2] * 1.3) items.push([m[2], () => drawHouse(c, h, Math.max(1, m[2]))]); }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) for (const d of [0, 1]) {
      if (!inside([i + DIRS[d][0], j + DIRS[d][1]])) continue;
      const k = edge(i, j, d), at = (t) => turnTo([(i + DIRS[d][0] * t) * P, 0, (j + DIRS[d][1] * t) * P])[2];
      if (LOW.has(k)) { const t = S.dir > 1 ? 1 - BRIDGE : BRIDGE, z = at(t); if (z > -5 && z < 760) items.push([z, () => { c.lineWidth = 2.2; across(c, i, j, d, t, 13, 24, 7, OCHRE, "rgba(40,30,44,.8)"); }]); }
      else if ((i * 3 + j * 5 + d) % 5 < 3) { const z = at(.42); if (z > 4 && z < 760) items.push([z, () => { c.lineWidth = 1.8; across(c, i, j, d, .42, 74, 84, 4, "rgba(224,160,90,.8)", "rgba(52,60,92,.5)"); }]); }
      if (TUNNEL.has(k)) { const z = at(.5); if (z > -90 && z < 700) items.push([z, () => tunnel(c, i, j, d)]); }
    }
    items.sort((a, b) => b[0] - a[0]).forEach(([, f]) => f());
    const m = turnTo([PIER[0] * P, 0, PIER[1] * P]);   // the pier: a post with a light
    if (m[2] > 3 && m[2] < 700 && (S.at[0] === PIER[0] || S.at[1] === PIER[1])) { c.lineWidth = 3; const x = PIER[0] * P, z = PIER[1] * P; wire(c, [x, 0, z], [x, 26, z], "#e6d84a"); const [X, Y] = flat(turnTo([x, 29, z])); c.fillStyle = "#e6d84a"; c.beginPath(); c.arc(X, Y, Math.max(3, 900 / m[2]), 0, 7); c.fill(); }
  }

  function scale(c) {   // metres to the pier
    const T = 95, Y = 586; ["#5a2f8c", "#93271f", "#2fa045", "#d59a52", "#d3cf43", "#d9d2ea"].forEach((f, k) => { c.fillStyle = f; c.fillRect(14, Y - T * (k + 1), 36, T); });
    c.strokeStyle = "#cfc8e2"; c.lineWidth = 2.5; c.strokeRect(14, Y - 6 * T, 36, 6 * T); c.beginPath(); for (let k = 1; k < 6; k++) { c.moveTo(14, Y - T * k); c.lineTo(54, Y - T * k); } c.stroke();
    c.fillStyle = c.strokeStyle = "#cfc8e2"; c.font = "17px 'Filat Wide', sans-serif"; c.lineWidth = .8; for (let k = 1; k <= 6; k++) { c.fillText(k * 100, 54, Y - T * k + 7); c.strokeText(k * 100, 54, Y - T * k + 7); }
    const y = Y - Math.min(600, far()) / 100 * T; c.fillStyle = "#fff"; c.strokeStyle = "#120d15"; c.lineWidth = 3; c.beginPath(); c.moveTo(20, y); c.lineTo(56, y - 13); c.lineTo(56, y + 13); c.closePath(); c.stroke(); c.fill();
  }
  function map(c) {   // turns with the boat, as in sfi_attack_004 and _006
    const [x, z] = here(), k = 31 / P, X = 877, Y = 94;
    c.save(); c.beginPath(); c.rect(785, 15, 185, 150); c.clip(); c.fillStyle = "#0a0810"; c.fillRect(785, 15, 185, 150); c.translate(X, Y); c.rotate(-S.angle);
    const box = (i, j, f) => { c.fillStyle = f; for (const s of [0, 1]) c.fillRect((i * P + HALF - x) * k + s * (P / 2 - HALF + 4) * k, -((j + 1) * P - HALF - z) * k, (P / 2 - HALF - 4) * k, (P - 2 * HALF) * k); };
    for (let i = -5; i < NX + 5; i++) for (let j = -5; j < NY + 5; j++) { const out = i < 0 || j < 0 || i >= NX - 1 || j >= NY - 1; box(i, j, out ? "#6d6886" : (i * 7 + j * 3) % 11 === 0 ? "#52c65a" : "#cdc6e6"); }
    for (const e of LOW) { const [a, b, d, f] = e.split(",").map(Number), t = BRIDGE, u = ((a + (d - a) * t) * P - x) * k, v = -((b + (f - b) * t) * P - z) * k; c.fillStyle = "#e0392f"; if (d > a) c.fillRect(u - 2.5, v - 7, 5, 14); else c.fillRect(u - 7, v - 2.5, 14, 5); }
    /* The pier stays on the edge of the map while it is far. */
    const pu = (PIER[0] * P - x) * k, pv = -(PIER[1] * P - z) * k, cs = Math.cos(S.angle), sn = Math.sin(S.angle), rx = pu * cs + pv * sn, ry = pv * cs - pu * sn, m = Math.min(1, 80 / Math.abs(rx || 1), (ry < 0 ? 67 : 58) / Math.abs(ry || 1)), u = pu * m, v = pv * m;
    c.fillStyle = "#e6d23c"; c.fillRect(u - 7, v - 7, 14, 14); c.strokeStyle = "#0a0810"; c.lineWidth = 2; c.strokeRect(u - 7, v - 7, 14, 14);
    c.restore(); c.strokeStyle = "#e0392f"; c.lineWidth = 3; c.beginPath(); c.arc(X, Y, 11, 0, 7); c.moveTo(X, Y - 18); c.lineTo(X, Y - 4); c.stroke();
  }
  function mark(c) {   // yellow in a black ring: the next turn, or a wave
    const X = 886, Y = 615; c.fillStyle = "#0a0a0c"; c.beginPath(); c.arc(X, Y, 78, 0, 7); c.fill(); c.fillStyle = "#c9c63a"; c.beginPath(); c.arc(X, Y, 65, 0, 7); c.fill();
    c.strokeStyle = "#0e0e10"; c.lineWidth = 11; c.lineJoin = "miter"; c.lineCap = "butt"; c.save(); c.translate(X, Y);
    if (S.warned || S.duck) { for (const y of [14, 36]) { c.beginPath(); c.moveTo(-42, y); c.bezierCurveTo(-26, y - 18, -16, y + 14, 0, y); c.bezierCurveTo(16, y - 14, 26, y + 18, 42, y); c.stroke(); } c.beginPath(); c.moveTo(0, -48); c.lineTo(0, -14); c.moveTo(-18, -28); c.lineTo(0, -10); c.lineTo(18, -28); c.stroke(); }
    else { c.rotate({ left: 0, right: Math.PI, ahead: Math.PI / 2 }[S.turn ?? "ahead"]); for (const x of [-22, 24]) { c.beginPath(); c.moveTo(x + 14, -23); c.lineTo(x - 12, 0); c.lineTo(x + 14, 23); c.stroke(); } }
    c.restore();
  }
  function sign(c) {   // box and letters from sfi_attack_008
    c.fillStyle = "rgba(142,20,58,.88)"; c.fillRect(95, 210, 835, 296); c.fillStyle = c.strokeStyle = "#a9c4c8"; c.lineWidth = 13; c.lineJoin = "round"; c.font = "126px 'Filat Wide', sans-serif"; c.textAlign = "center";
    for (const [t, y, w] of [["BRIDGE", 326, 590], ["LOW AHEAD", 480, 790]]) { c.fillText(t, 512, y, w); c.strokeText(t, 512, y, w); } c.textAlign = "left";
  }
  function draw() {
    const c = sheet(); world(c); scale(c); map(c);
    c.fillStyle = c.strokeStyle = "#c9c3dc"; c.lineWidth = 1.6; c.font = "31px 'Filat Wide', sans-serif"; [["Salt Basin", "Mill Basin", "Reed Basin"][Math.min(2, Math.floor((S.at[1] + 1) / 2))], "Nine Canals", S.state === "end" ? "Pier" : `Boat ${WAYS[S.dir]}`].forEach((t, i) => { c.fillText(t, 14, 648 + i * 44); c.strokeText(t, 14, 648 + i * 44); });
    if (S.warned && !S.duck && (FILAT.calm || Math.floor(S.t * 3) % 2 === 0 || FILAT.still)) sign(c);
    mark(c);
    if (S.hit > 0) { c.fillStyle = `rgba(190,40,60,${S.hit * .5})`; c.fillRect(0, 0, 1000, 750); }
    if (S.state === "licence") { c.fillStyle = "rgba(8,6,10,.62)"; c.fillRect(0, 0, 1000, 750); }
    const v = S.said.slice(0, Math.floor(S.heard)); if ($("voice").textContent !== v) $("voice").textContent = v;
    $("slot").dataset.in = String(S.state !== "licence"); $("card").disabled = S.state !== "licence";
    const dots = S.state === "licence" ? "" : "●".repeat(S.points) + "○".repeat(FULL - S.points); if ($("points").dataset.dots !== dots) { $("points").dataset.dots = dots; $("points").textContent = dots && `Points ${dots}`; $("points").setAttribute("aria-label", `${S.points} of ${FULL} points`); }
  }

  /* ---- what can be done ---- */
  function ask() {
    if (S.state === "licence") deck("Take a water taxi home", "The taxi reads your licence by itself. Put it in the slot: you have four points, and each low bridge that you hit costs one.", [["card", "Put the licence in", card, "Enter"], ["patrol", "Back to the patrol", () => FILAT.open("scan")]]);
    else if (S.state === "ready") deck("Ready", "Go to the yellow square on the small map. The red marks are low bridges: duck under them, or find another canal.", [["go", "Start the engine", start, "Enter"], ["patrol", "Back to the patrol", () => FILAT.open("scan")]]);
    else if (S.state === "ride") {
      const wait = S.pos === 0 && !S.turning && S.turn === null;
      deck(S.warned && !S.duck ? "A low bridge: duck!" : wait ? "Which way?" : "On the way", `The pier is ${side()}. ${S.warned && !S.duck ? "Press ↓ or Duck before the bridge." : wait ? ways() : "Choose the next turn now, or at the crossing."}`,
        [["ahead", "▲ Ahead", () => steer("ahead"), "↑"], ["left", "◀ Left", () => steer("left"), "←"], ["right", "Right ▶", () => steer("right"), "→"], ["duck", "Duck", duck, "↓"]]);
    } else if (S.state === "end") deck("You are home", `The licence comes back with ${S.points} of ${FULL} points${S.points === FULL ? ": not one scratch" : ""}.`, [["lab", "Look into the lab", () => FILAT.open("lab")], ["again", "Ride again", () => begin()]]);
    else deck("No points left", "The taxi keeps the licence and lets you out. Tomorrow you get four new points.", [["again", "Try again", () => begin(), "Enter"], ["patrol", "Back to the patrol", () => FILAT.open("scan")]]);
  }
  const turned = (way) => (S.dir + { ahead: 0, left: 3, right: 1 }[way]) % 4;
  const ways = () => { const w = ["left", "ahead", "right"].filter((q) => free(turned(q))); return w.length > 1 ? `You can go ${w.slice(0, -1).join(", ")} or ${w.at(-1)}.` : w.length ? `You can only go ${w[0]}.` : "This is a corner."; };
  function begin() { Object.assign(S, { state: "licence", at: [...START], dir: 0, angle: 0, pos: 0, turn: null, turning: false, points: FULL, duck: false, warned: false, hit: 0, eye: 17 }); say("Good evening. Please insert your licence."); ask(); wake(); }
  function card() { if (S.state !== "licence") return; S.state = "ready"; say(`Thank you, Teo. You have ${FULL} points left. The tank is half full.`); beep(300, .12, "square", .05, 900); ask(); wake(); }
  function start() { S.state = "ride"; say("Mind the bridges."); beep(70, .7, "sawtooth", .06, 140); ask(); wake(); }
  function steer(way) {
    if (S.state !== "ride") return;
    const wait = S.pos === 0 && !S.turning;
    if (wait && !free(turned(way))) { say("There is a wall there."); beep(160, .12); wake(); return; }
    S.turn = way; beep(500, .04); if (wait) leave(); ask(); wake();
  }
  function leave() { const to = turned(S.turn); S.turn = null; S.from = S.angle; let d = (to - S.dir + 4) % 4; if (d === 3) d = -1; S.dir = to; S.goal = S.angle + d * Math.PI / 2; S.turning = d !== 0; if (FILAT.calm) { S.angle = S.goal; S.turning = false; } S.pos = .0001; }
  function duck() { if (S.state !== "ride" || S.pos === 0 || !low() || S.pos > BRIDGE) { say(S.state === "ride" ? "No bridge here." : S.said); wake(); return; } if (S.duck) return; S.duck = true; say("Heads down."); beep(300, .12, "triangle", .07, 200); ask(); wake(); }
  function pass() {   // under the bridge, or into it
    S.warned = false; if (S.duck) { say("Clear."); } else { S.points--; S.hit = 1; beep(80, .5, "sawtooth", .1, 40); say(S.points ? `That was the roof. You have ${S.points} ${S.points === 1 ? "point" : "points"} left.` : "That was the last point. Please get out."); if (!S.points) { S.state = "lost"; } } ask();
  }
  function arrive() {
    S.at = next(S.dir); S.pos = 0; S.duck = false; S.warned = false;
    if (S.at.join() === PIER.join()) { S.state = "end"; say(`The pier. You have ${S.points} points left. Mind the step.`); beep(660, .3, "triangle", .07); ask(); return; }
    if (S.turn && free(turned(S.turn))) leave(); else { S.turn = null; } ask();
  }

  /* ---- time ---- */
  function step(dt) {
    let busy = false; S.t += dt;
    if (S.heard < S.said.length) { S.heard += dt * 26; busy = true; if (Math.floor(S.heard / 3) !== Math.floor((S.heard - dt * 26) / 3)) beep(230 + 40 * (S.said.charCodeAt(Math.floor(S.heard)) % 5 || 0), .05, "triangle", .04); }
    if (S.hit > 0) { S.hit = FILAT.calm ? 0 : Math.max(0, S.hit - dt * 1.6); busy = true; }
    const eye = S.duck && S.pos < BRIDGE + .1 ? 7 : 17; if (Math.abs(eye - S.eye) > .1) { S.eye = FILAT.calm ? eye : S.eye + (eye - S.eye) * Math.min(1, dt * 7); busy = true; } else S.eye = eye;
    if (S.state !== "ride" || S.pos === 0) return busy;
    if (S.turning) { const d = Math.sign(S.goal - S.angle) * dt * 1.7; if (Math.abs(S.goal - S.angle) <= Math.abs(d)) { S.angle = S.goal; S.turning = false; } else S.angle += d; return true; }
    const was = S.pos, bridge = low(); let to = FILAT.calm ? 1 : was + dt * SPEED / P;
    if (bridge && !S.warned && was < .03) { S.warned = true; beep(900, .18, "square", .06, 600); say("Low bridge. Low bridge."); ask(); }
    if (S.warned && FILAT.calm && !S.duck) { S.pos = .3; return busy; }                       // no clock with reduced motion: it waits for the key
    if (bridge && was < BRIDGE && to >= BRIDGE) { S.pos = to = Math.min(to, .999); pass(); if (S.state !== "ride") return true; }
    if (to >= 1) arrive(); else S.pos = to;
    if (S.warned && !S.duck && Math.floor(S.t * 3) !== Math.floor((S.t - dt) * 3)) beep(760, .1, "square", .05);
    return true;
  }
  function key(k) { const w = { ArrowUp: "ahead", ArrowLeft: "left", ArrowRight: "right" }[k]; if (S.state !== "ride") return false; if (w) { steer(w); return true; } if (k === "ArrowDown") { duck(); return true; } return false; }
  function init() { sheet = FILAT.sheet("taxi", 1000, 750); $("card").addEventListener("click", card); say("Good evening. Please insert your licence."); }

  return { S, init, enter: ask, step, draw, key, card, start, steer, duck, begin, low, LOW, edge, PIER };
})();
