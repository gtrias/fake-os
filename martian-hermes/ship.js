"use strict";
/* The consoles of the ship, 1200 x 675 as in the design files: main scheme, approach, flight.
   Each screen: draw() for what stays, live(S) for what changes, hits for what can be pressed, crops for a phone. */
(function (root) {
  const { E, M, B, R, T, L, F, O, C, D, P, arc, ticks, G, rnd, ship, DEFS } = typeof module !== "undefined" ? require("./draw.js") : root.DRAW;
  const CY = "#58dcd0", TEAL = "#2f9a8e", DEEP = "#0b2f2c", GREEN = "#58a060", DIM = "#6a6a6a", GREY = "#8f8f8f", FEED = "#1f4a26", FILL = "#15998b";
  const pad = (v, k = 2) => String(Math.floor(v)).padStart(k, "0");
  const clock = (t) => `${pad(t / 3600 % 24)}:${pad(t / 60 % 60)}:${pad(t % 60)}`;
  const wob = (t, i, a) => a * Math.sin(t * .7 + i * 2.3) * Math.cos(t * .31 + i);

  const head = (x, y, s, feed = FEED) => T(x, y - 14, "FEED", 7, feed) + T(x, y, s, 15.3, "#fff", B);
  /* ---- left column, shared by the scheme and the approach ---- */
  const FEEDS = [["RS", "FH", "R - FED. 02", "029.100.202 HT.2"], ["MR", "GS", "R - FED. 05", "022.100.309 HT.3"], ["DS", "TS", "R - FED. 06", "030.102.450 HT.4"]];
  const KEYS = [["AA", "XP - 01", "1A"], ["AB", "FT - 02", "1B"], ["AC", "PL - 03", "1C"], ["AD", "NI - 04", "1D"], ["AE", "LP - 05", "1E"], ["AF", "TT - 06", "1F"], ["AG", "PL - 07", "1G"]];
  const LIT = [[0, 5, 6], [1, 2, 4], [0, 2, 3]];
  const appsY = [80, 264, 445];
  const apps = () => head(56, 72.5, "APPS") + appsY.map((y, i) => T(55, y + 12, `VALUES : APP ${i + 1}`, 7, "#ddd") + O(56, y + 19, 129, 70, "#b8b8b8", 1.2)
    + [0, 1].map((k) => { const by = y + 99 + k * 45; return T(175, by + 7.5, FEEDS[i][2], 6.6, CY, E + B) + T(175, by + 15.5, FEEDS[i][3], 6.4, TEAL, E) + T(175, by + 23.5, "v.2.0", 6.4, TEAL, E); }).join("") + L(`M55 ${y + 133.5}H185`, "#999", 1)).join("");
  const appsLive = (S) => appsY.map((y, i) => KEYS.map(([k, a, b], j) => {
    const on = LIT[i].includes(j), v = on ? 112.875 + i * 145.3 + j * 47.12 + wob(S.slow, i * 7 + j, 3) : j * 1.13 + i;
    return T(67, y + 33 + j * 8.1, k, 6.6, on ? CY : "#1d5f59") + T(118, y + 33 + j * 8.1, v.toFixed(3).padStart(7, "0"), 6.6, on ? "#fff" : "#4c4c4c", E) + T(132, y + 33 + j * 8.1, a, 6.6, on ? GREEN : "#254a2a") + T(174, y + 33 + j * 8.1, b, 6.6, on ? "#fff" : "#555", E);
  }).join("") + [0, 1].map((k) => { const on = S.feed === i * 2 + k, by = y + 99 + k * 45; return O(64, by, 22, 22, on ? "#fff" : "#4a4a4a", 1) + T(75, by + 14.5, FEEDS[i][k], 9, on ? "#fff" : "#8a8a8a", M + (on ? B : "")); }).join("")).join("");
  const appsHits = appsY.flatMap((y, i) => [0, 1].map((k) => [56, y + 92 + k * 45, 129, 34, `feed:${i * 2 + k}`, `Feed ${FEEDS[i][k]}`]));

  /* ---- bottom row: eight gauges, eight valves, four dials ---- */
  const COL = [194, 274.5, 354.5, 435, 515.5, 596, 676.5, 757], RIGHT = [837, 916, 995, 1075];
  const NAMES = [["CABIN", "PSI"], ["BRIDGE", "PSI"], ["AIRLOCK 1", "PSI"], ["AIRLOCK 2", "PSI"], ["AIRLOCK 3", "PSI"], ["FM HOLD", "µ"], ["CROSS", "ø"], ["RANGE", "M"]];
  const gauge = (S, i) => {
    const G = S.game, p = S.valves[i] ? 1 : 0;
    const air = 7.4 + 13.6 * p;
    return [8.2 + wob(S.slow, 1, .08), 6.6 + wob(S.slow, 2, .08), air + 1.4 + wob(S.slow, 3, .1), G.phase === "home" ? 27.3 - 20.7 * G.lock : 27.3 + wob(S.slow, 4, .1), 21.7 + wob(S.slow, 5, .1), 8.3 + wob(S.slow, 6, .1), Math.hypot(G.x, G.y) * 9, G.range][i];
  };
  const grid = (cam) => L(`M47 48.5H1153M47 625.5H1153M47 48V626M1153 48V626M194 48V626M837 48V626M47 79H1153M47 261H194M47 442H194M194 530H1153M194 594H1153`
    + (cam ? "M837 269.5H1153M837 300H1153" : "M516 48V270M194 270H837M194 300.5H1153") + COL.slice(1).concat(RIGHT.slice(1)).map((x) => `M${x} 530V626`).join(""), CY, 2);
  const bottom = () => COL.map((x, i) => T(x + 11, 543, NAMES[i][0], 6.8, GREEN) + T(x + 11, 582.5, "RATIO", 6.8, TEAL) + D(x + 62.5, 580, 1.4, "#fff") + D(x + 69, 580, 1.4, "#fff")
      + T(x + 27, 609, "CLOSE", 7.6, "#4e4e4e") + T(x + 27, 617.5, "OPEN", 7.6, "#4e4e4e") + T(x + 63, 609, pad(i + 1), 7.4, "#ddd", E) + L(`M${x + 55} 613.5h8`, "#999", 1.2)).join("")
    + ["POD POS.", "POD ANGLE", "POD SPEED", "POD HEIGHT"].map((s, i) => T(RIGHT[i] + 13, 607.5, s, 6.8, GREEN, ' opacity=".55"')).join("");
  const bottomLive = (S) => {
    const G = S.game, on = G.phase !== "spell";
    const pod = on ? [`${(Math.abs(G.x) * 65).toFixed(1)}° ${G.x < 0 ? "W" : "E"}`, `${Math.round(Math.abs(G.y) * 86)}° ${G.y < 0 ? "UP" : "DOWN"}`, G.phase === "steer" ? (G.range > 40 ? "14 M/S" : "8 M/S") : "0 M/S", G.phase === "climb" ? "RISING" : "96 KM"] : ["--", "--", "0 M/S", "GROUND"];
    const part = on ? [1 - Math.abs(G.x), 1 - Math.abs(G.y), 1 - G.range / 312, G.phase === "home" ? 1 : .35] : [0, 0, 0, .1];
    return COL.map((x, i) => {
      const v = gauge(S, i), shift = i === 7 ? -14 + 28 * Math.min(1, v / 312) : i === 6 ? -14 + Math.min(28, v * 3) : wob(S.slow, i, 6), far = i === 7 && v >= 100, val = i === 7 && !on ? "--" : far ? String(Math.round(v)) : v.toFixed(1);
      return T(x + 51, 559.5, val, 15.2, "#fff", E + B) + T(x + 55, 559.5, NAMES[i][1], 6.8, i === 3 && v > 20 ? "#7dc47f" : GREEN) + L(`M${x + 12} 569.5h57`, "#3a3a3a", 1) + L(`M${x + 23} 569.5h37M${x + 41 + shift} 566v5`, "#fff", 1.6)
        + (S.valves[i] ? C(x + 20, 606.5, 2.4, "#999", 1) + D(x + 20, 615, 2.8, "#3df02c") : D(x + 20, 606.5, 2.8, "#e8e8e8") + C(x + 20, 615, 2.4, "#666", 1));
    }).join("") + RIGHT.map((x, i) => {
      const cx = x + 40, a = Math.max(2, 358 * part[i]);
      return C(cx, 563, 17, "#777", 1.6) + L(arc(cx, 563, 17, 0, a), CY, 2.8) + L(`M${cx - 23} 563h12M${cx + 11} 563h12`, "#ddd", 1.6) + T(cx, 565.8, "µø¶λ"[i], 8, GREEN, M) + T(x + 13, 618.5, pod[i], 8.8, "#fff", B);
    }).join("");
  };
  const bottomHits = COL.map((x, i) => [x + 2, 596, 77, 29, `valve:${i}`, `Valve ${pad(i + 1)}, ${NAMES[i][0].toLowerCase()}`]);

  /* ---- camera overlay ---- */
  const camText = (S, x, y, k, z, big) => {   /* offsets from the middle of the picture, in px of the small camera */
    const G = S.game, on = G.phase !== "spell", f = (v) => (v <= -.05 ? "- " : "") + Math.abs(v).toFixed(1), t = (dx, dy, s, o = "") => T(x + dx * k[0], y + dy * k[1], s, z, "#fff", o + ' letter-spacing=".04em"');
    const left = ["POD - ROVELL", "M_FA_1", "A_1_1", on ? "SU READYAUTO" : "SU STANDBY", "DS"];
    return left.map((s, i) => t(-144, -92.5 + i * 12.5, s)).join("") + ["APPROACH", ...(big ? [] : ["PCE DUPL", G.phase === "home" ? "LOCKED" : "ACTIVE 2"])].map((s, i) => t(-17, -92.5 + i * 12.5, s)).join("")
      + t(143, -92.5, S.game.fired.some((v) => v > 0) ? "THRUST ON" : "THRUST", E) + t(143, -80, "GSO", E) + t(143, -42.5, "GZ", E) + t(143, -30, "KRO", E)
      + [G.x * 3.1, G.y * 3.1, -.5].map((v, i) => t(-144, 20 + i * 12.5, "»") + t(-99, 20 + i * 12.5, f(v), E)).join("") + t(-93, 70, G.range.toFixed(1), E) + t(-93, 82.5, "- 0.14", E)
      + t(-144, 95, G.phase === "home" ? "0_CAUGHT" : "0_FAILURE") + t(82, 20, "AZM") + t(143, 20, f(G.x), E) + t(82, 32.5, "ELV") + t(143, 32.5, f(G.y), E) + t(143, 45, "CROSS", E) + t(143, 57.5, "FMHOLD", E) + t(82, 70, `ø  ${(69.9 - G.range / 40).toFixed(1)}`) + t(82, 82.5, "µ -0.12");
  };
  const ruler = (x, y, w, h, s) => { let d = `M${x - w} ${y}H${x + w}M${x} ${y - h}V${y + h}`; for (let i = -w; i <= w; i += s) d += `M${x + i} ${y}v${i % (s * 5) ? -s * .7 : -s * 1.4}`; for (let i = -h; i <= h; i += s) d += `M${x} ${y + i}h${i % (s * 5) ? -s * .7 : -s * 1.4}`; return d; };
  const podAt = (S, x, y, unit, spread, clip) => {
    const G = S.game; if (G.phase === "spell" || G.phase === "climb") {   /* the planet's edge, nothing on it yet */
      const up = G.phase === "climb" ? 1 - G.lift / 4 : 0;
      return `<g clip-path="url(#${clip})">${L(`M${x - 700} ${y + unit * 2.1}A900 900 0 0 1 ${x + 700} ${y + unit * 2.1}`, "#777", unit * .5, ' opacity=".5"')}${L(`M${x - 700} ${y + unit * 1.8}A900 900 0 0 1 ${x + 700} ${y + unit * 1.8}`, "#d8d8d8", 1.5)}${up > 0 ? D(x + spread * .62, y + unit * .6 - up * (unit * .6 + spread * .46), 2 + up * unit * .1, "#fff") : ""}<rect x="${x - 400}" y="${y - 300}" width="800" height="600" fill="url(#scan)"/></g>`;
    }
    const s = unit / 100 / (1 + G.range / 60);
    return `<g clip-path="url(#${clip})"><g transform="translate(${(x + G.x * spread).toFixed(1)} ${(y + G.y * spread).toFixed(1)}) scale(${s.toFixed(3)})"><use href="#pod"/></g><rect x="${x - 400}" y="${y - 300}" width="800" height="600" fill="url(#scan)"/></g>`;
  };

  /* ---- thrusters, clamps ---- */
  const TX = [238.5, 316, 391, 467], WAY = ["left", "up", "down", "right"], SIGN = ["◂", "▴", "▾", "▸"];
  const thrusters = () => head(204, 72.5, "THRUSTERS PANEL") + TX.map((x, i) => {
    let s = T(x, 92, `TH-EN 0${i + 1}`, 7.4, i % 2 ? "#79b97e" : GREEN, M) + O(x - 28, 99, 57, 22, "#5d5d5d", 1) + O(x - 6, 127, 11, 4.5, "#aaa", 1);
    s += L(`M${x - 13} 141V133.5H${x + 13}V141M${x - 13} 151V155M${x + 13} 151V155M${x - 13} 165V171.5H${x + 13}V165M${x - 3} 171.5V188M${x + 8} 176V188`, "#999", 1);
    for (const a of [-13, 13]) for (const y of [146, 160]) s += O(x + a - 4.7, y - 5, 9.4, 10, "#aaa", 1) + L(`M${x + a - 4.7} ${y - 5}l9.4 10m0 -10l-9.4 10`, "#aaa", 1);
    s += F(x + 2, 166.5, 4.5, 10.5, "#000") + O(x + 2, 166.5, 4.5, 10.5, "#ccc", 1) + O(x - 14, 188, 28, 9.5, "#8a8a8a", 1) + T(x, 195.4, `LP A${"ABCD"[i]}`, 6.4, TEAL, M) + L(`M${x - 7} 198L${x - 19} 228.5H${x + 18}L${x + 7} 198`, "#b5b5b5", 1.1);
    return s + (i ? L(`M${(TX[i - 1] + x) / 2} 87V256`, "#12302f", 1) : "");
  }).join("");
  const thrustersLive = (S) => TX.map((x, i) => { const on = S.game.fired[i] > 0; return T(x, 108.3, clock(12000 + i * 1410 + S.slow) + ":" + pad((S.slow * 7 + i * 13) % 60), 7.6, TEAL, M) + T(x, 116.6, clock(49000 - i * 5900 - S.slow) + ":00", 7.6, TEAL, M)
    + (on ? `<path d="M${x - 17} 227L${x} 250L${x + 16} 227Z" fill="${CY}" opacity=".75"/>` : "") + T(x, 221, SIGN[i], 15, on ? "#fff" : TEAL, M) + F(x - 23, 240, 47, 16.5, "#000") + O(x - 23, 240, 47, 16.5, on ? "#ddd" : "#2fa99a", 1.4) + F(x - 20.5, 242.5, 42, 11.5, on ? FILL : DEEP) + T(x, 251, `TH 0${i + 1}`, 7, "#fff", M + B); }).join("");
  const thrusterHits = TX.map((x, i) => [x - 36, 83, 73, 182, `burn:${WAY[i]}`, `Thruster 0${i + 1}, steer ${WAY[i]}`]);
  const clampsPanel = (dx, title) => head(525 + dx, 72.5, title) + [540, 787].map((x) => T(x + 6.5 + dx, 194.5, "LP", 6.8, "#ccc", M) + T(x + 23.5 + dx, 194.5, "HP", 6.8, "#ccc", M) + T(x + 15 + dx, 213, "CLP - AA1", 6.8, GREEN, M)).join("") + O(582 + dx, 99, 194, 120, "#c4c4c4", 1.2)
    + ["A-Q1", "V.092.239.390", "A-Q3", "V.053.020.448"].map((s, i) => T([537, 609, 683.5, 756.5][i] + dx, 237.5, s, 6.8, GREY)).join("");
  const clampsLive = (S, dx) => {
    const G = S.game, now = [];
    now.push(["[ring] F-15 ROVELL..", "#fff"], ["/ - CLAMP CONTROL -        R4 0F 23 UI 90", GREY]);
    if (G.phase === "spell") now.push(["POD ON THE GROUND", "#fff"], ["WAITING FOR THE WORD", GREY]);
    else if (G.phase === "climb") now.push(["POD LIFTS OFF", "#fff"], ["OPEN CLAMP L AND CLAMP R", GREY]);
    else if (G.phase === "steer") now.push([G.clamps.L && G.clamps.R ? "CLAMPS OPEN" : "CLAMPS SHUT: OPEN L AND R", "#fff"], [Math.hypot(G.toX, G.toY) < .12 ? "1   [ON THE CROSS]" : "0   [STEER TO THE CROSS]", GREY], [G.range > 40 ? `RANGE ${Math.round(G.range)} M` : G.range > 0 && !(G.clamps.L && G.clamps.R && Math.abs(G.toX) < .09 && Math.abs(G.toY) < .09) ? "RANGE 40 M, HOLDING" : `RANGE ${G.range.toFixed(1)} M`, CY]);
    else if (G.phase === "clamps") now.push(["POD IN THE RING", "#fff"], ["1   [CLOSE L AND R]", CY]);
    else now.push(["POD CAUGHT", "#fff"], [G.lock < 1 ? `AIRLOCK 2 EQUALIZING ${Math.round(G.lock * 100)} %` : "AIRLOCK 2 EQUAL. DOOR FREE", CY], ["WELCOME ABOARD, JANA", "#fff"]);
    return [["L", 540], ["R", 787]].map(([s, x]) => {
      x += dx; const open = G.clamps[s], c = open ? "#fff" : "#7a7a7a", h = open ? 26 : 13;
      return O(x + 1, 99, 27, 27, c, 1.3) + T(x + 14.5, 116.5, s, 11, c, M + B) + F(x + 1, 131, 28, 3.6, open ? "#fff" : "#6a6a6a") + [2, 19].map((d) => F(x + d, 147.5, 8.6, 33.5, "#3a3a3a") + F(x + d, 147.5, 8.6, h, "#23c9b8")).join("");
    }).join("") + now.map(([s, c], i) => T(591 + dx, 117 + i * 11.4, s, 7.6, c, c === "#fff" ? B : "")).join("")
      + [G.clamps.L, G.clamps.R, G.phase === "clamps" || G.phase === "home", G.phase === "home"].map((on, i) => { const x = [537, 609, 683.5, 756.5][i] + dx; return on ? F(x, 243, 62, 8.5, FILL) : O(x + .5, 242, 62, 8.5, "#1f7a6c", 1.2); }).join("");
  };
  const clampHits = (dx) => [["L", 530], ["R", 778]].map(([s, x]) => [x + dx, 92, 48, 128, `clamp:${s}`, `Clamp ${s}, open or close`]);

  /* ---- tables of small type ---- */
  const table = () => {
    const y = (k) => 316.5 + k * 7.75, two = (x, k, a, v, xe) => T(x, y(k), a, 6.5, GREEN) + T(xe, y(k), v, 6.5, "#777", E), three = (k, a, v) => T(973, y(k), a, 6.5, GREEN, E) + T(1040, y(k), v, 6.5, "#777", E);
    let s = L("M934.5 312V521M1046.5 312V521M935 344.5H1046M935 465.5H1046M1047 374.5H1143M1047 438.5H1143", "#8a8a8a", 1);
    [["GMT", "212:06:28:00.00"], ["MET", "001:20:46:00.00"], ["ORB", "29"]].forEach(([a, v], i) => { s += two(848, i, a, v, 927); }); s += T(848, y(3), "VID", 6.5, GREEN) + T(866, y(3), "EV3", 6.8, "#fff", B) + T(882, y(3), "000", 6.5, "#777");
    s += T(887, 354.5, "R50 STATE VECTOR", 7, "#fff", M + B);
    [["POSITION (KM)", ["X", "-6478.838", "Y", "-237.73", "Z", "-204.221"]], ["VELOCITY (KMS)", ["VX", "2.823095", "VY", "6.105616", "VZ", "3.724057"]], ["POSITION (M)", ["X", "-6478838.4", "Y", "-237730.1", "Z", "-204221.4"]], ["VELOCITY (MPS)", ["VX", "2823.0952", "VY", "6105.6161", "VZ", "3724.0575"]]]
      .forEach(([t, v], i) => { const q = 368 + i * 36.8; s += T(887, q, t, 6.6, TEAL, M); for (let k = 0; k < 3; k++) s += T(858, q + 9.3 + k * 7.6, v[k * 2], 6.5, GREEN) + T(915, q + 9.3 + k * 7.6, v[k * 2 + 1], 6.5, "#8a8a8a", E); });
    [["HA", "331.052"], ["METHA", "001:20:55:33"], ["HP", "317.509"], ["METHP", "001:21:43:40"]].forEach(([a, v], i) => { s += three(i, a, v); });
    [["VI", "3389.6023"], ["VREL", "3241.2021"], ["¶", "0.2447"], ["¶ REL", "118.8002"], ["¶ TEI", "116.5301"], ["C »", "10:25:33"], ["D »", "10:13:33"], ["HS", "329.64287"], ["HO", "324.3224"], ["R", "20002.623"], ["S", "32998.236"]].forEach(([a, v], i) => { s += three(4.8 + i, a, v); });
    [["T.AN", "001:21:28:35"], ["R.AN", "130:51:46W"], ["BETA ANG", "1.234"], ["PERIOD", "001:58:52"], ["RA R50", "199.8234"], ["DEC R50", "-9.8131"]].forEach(([a, v], i) => { s += three(20.7 + i, a, v); });
    ["STOP OPTION", "MVI, MVE", "ALT, RAD", "FPA", "LAT", "LONG", "GMTTH", "METTH"].forEach((a, i) => { s += T(1055, y(i), a, 6.5, GREEN); }); s += T(1139, y(0), "TIM", 6.5, TEAL, E);
    [["REFDAY", "SOL 212"], ["LO", "287:09:42:00"], ["EPH   3 GOOD  TUP", "2"], ["POD WEIGHT", "2934.0"], ["KV  1.000   KC", "1.100"], ["AREA", "83.7"], ["INT MED    EPH", "DM"]].forEach(([a, v], i) => { s += two(1055, 9.2 + i, a, v, 1139); });
    s += T(1097, 450, "KEPLERIAN ELEMENTS", 6.6, TEAL, M);
    [["A", "3772.5382"], ["E", "0.001064"], ["I R50", "28.48285"], ["I TEI", "28.45928"], ["WP R50", "91.29347"], ["WP TEI", "91.92837"], ["N", "109.8247746"], ["M", "109.847262"]].forEach(([a, v], i) => { s += two(1055, 19 + i, a, v, 1139); });
    return s;
  };

  /* ---- screen 1: main scheme ---- */
  const scheme = {
    size: [1200, 675],
    draw() {
      let s = DEFS + F(0, 0, 1200, 675, "#000") + apps() + thrusters() + clampsPanel(0, "CLAMPS CONTROL") + head(849, 72.5, "BRIDGE CAMERA") + head(204, 294, "ROVELL MAIN SCHEME") + table() + bottom();
      let marks = ""; for (const [x, k] of [[208.5, 1], [822.5, -1]]) { marks += `M${x + 6 * k} 316H${x}V514H${x + 6 * k}`; for (let y = 324; y < 512; y += 7.9) marks += `M${x} ${y}h${5 * k}`; }
      s += L(marks, "#7a7a7a", 1);
      for (let i = 0; i <= 8; i++) { const x = 246 + i * 67.6; s += T(x, 320, pad(i * 10), 7.6, "#1f6f66", M) + T(x, 514, pad(i * 10), 7.6, "#1f6f66", M) + L(`M${x} 325V502`, i % 2 ? "#262626" : "#123c39", 1); }
      s += G(236, 416, 1, ship);
      for (const [x, y] of [[225, 394], [448, 394], [724, 394]]) s += O(x, y, 49, 49, "#2fa99a", 1);
      s += L("M231.5 347V394M458 347V394M737 347V394", "#2fa99a", 1) + L("M231.5 335V342M458 335V342M737 335V342", "#fff", 2.2);
      s += T(236, 341.5, "BRIDGE VAL.", 7.8) + T(236, 367.5, "RELATIVE VALUE", 9.6) + T(465, 341.5, "AIRLOCK 2 VAL.", 7.8) + T(745.5, 341.5, "REACTOR AA 3", 7.8) + ["β= -0.5, ø= 60°", "Ω= -0.5, ø= 30°", "µ= -0.5, ø= 0°"].map((t, i) => T(745.5, 355.5 + i * 10, t, 7.2, "#ddd")).join("");
      for (const [x, v] of [[225, "X=340.0"], [448, "X=230.0"], [724, "X=109.0"]]) s += [v, "Y=245.0", "Z=567.0"].map((t, i) => T(x, 454.5 + i * 10, t, 7.8, "#1f7a70")).join("");
      return s;
    },
    live(S) {
      const G = S.game, v = gauge(S, 3);
      return podAt(S, 997, 187, 97, 80, "clip-small") + L(ruler(997, 190, 158, 108, 5), "#999", .6, ' opacity=".7"') + L("M838 191.5H1152M999.5 80V299", "#ddd", .8, ' stroke-dasharray="2 1.6"') + camText(S, 996, 194, [1, 1], 8.6)
        + grid(false) + appsLive(S) + thrustersLive(S) + clampsLive(S, 0) + bottomLive(S)
        + T(235, 356.5, gauge(S, 1).toFixed(1), 13, "#fff", B) + T(264.5, 356.5, "PSI", 9.6, "#2f7a36") + T(462.5, 356.5, v.toFixed(1), 13, "#fff", B) + T(494.5, 356.5, "PSI", 9.6, "#2f7a36") + T(465, 367.5, G.phase === "home" && G.lock >= 1 ? "EQUAL VALUE" : "WARNING VALUE", 9.6);
    },
    hits: [[838, 80, 314, 219, "screen:approach", "Bridge camera, open large"], ...thrusterHits, ...clampHits(0), ...bottomHits, ...appsHits],
    crops: [[838, 49, 314, 251], [195, 49, 321, 221], [516, 49, 321, 221], [837, 530, 316, 96], [195, 271, 322, 259], [515, 301, 322, 229], [194, 530, 322, 96], [515, 530, 322, 96], [838, 300, 314, 230]],
  };

  /* ---- screen 2: the approach, one large camera ---- */
  const approach = {
    size: [1200, 675],
    draw: () => DEFS + F(0, 0, 1200, 675, "#000") + apps() + clampsPanel(321, "CLAMPS PANEL") + head(204, 72.5, "ROVELL EXTERIOR CAM") + head(848, 293.5, "DOCKING SENSORS") + table() + bottom(),
    live: (S) => F(204, 90, 622, 428, "#060606") + podAt(S, 515, 304, 190, 190, "clip-big") + L(ruler(519, 307, 308, 210, 14.5), "#aaa", 1.2, ' opacity=".75"') + L("M204 312.5H826M525 90V518", "#fff", 1.4, ' stroke-dasharray="5 3.5"') + camText(S, 510, 315, [1.94, 1.95], 15, true)
      + grid(true) + appsLive(S) + clampsLive(S, 321) + bottomLive(S),
    hits: [[204, 90, 622, 90, "burn:up", "Steer up"], [204, 428, 622, 90, "burn:down", "Steer down"], [204, 180, 300, 248, "burn:left", "Steer left"], [526, 180, 300, 248, "burn:right", "Steer right"], ...clampHits(321), ...bottomHits, ...appsHits],
    crops: [[196, 49, 640, 481], [838, 49, 315, 221], [837, 530, 316, 96], [194, 530, 322, 96], [515, 530, 322, 96], [838, 270, 314, 260]],
  };

  /* ---- screen 3: flight ---- */
  const C2 = "#48d0d0", HOT = "#00f0f0", BAR = "#0a222e", LOW = "#02152a", OFFC = "#1c5a5a";
  const SW = [["PPL", 32, "PPL - 02", 56], ["EXL", 85.5, "EXL - 44", 100], ["APP", 139, "APP - 78", 78], ["OTS", 192.5, "OTS - 05", 23], ["FDS", 32, "FDS - 18", 37], ["TFG", 85.5, "TFG - 23", 80], ["ULS", 139, "ULS - 56", 50], ["MRF", 192.5, "MRF - 04", 100]];
  const ENG = [[870, 128, "HYD PUMP 1"], [983, 128, "HYD PUMP 2"], [1038, 102, "PTU"], [1095, 128, "ELEC PUMP"], [983, 185, "X FEED"], [847, 232, "LEFT TANK PUMP 1"], [889, 232, "LEFT TANK PUMP 2"], [941, 232, "CENTRE PUMP 1"], [983, 232, "CENTRE PUMP 2"], [1025, 232, "CENTRE PUMP 3"], [1076, 232, "RIGHT TANK PUMP 1"], [1118, 232, "RIGHT TANK PUMP 2"]];
  const WARN = [["O2 PRESS"], ["H2 PRESS"], ["FUEL CELL", "REAC"], ["FUEL CELL", "STACK TEMP"], ["FUEL CELL", "PUMP"], ["CABIN ATM"], ["HEATER", "TEMP"], ["MAIN BUS", "UNDERVOLT"], ["AC", "VOLTAGE"], ["AC", "OVERLOAD"], ["PAYLOAD", "WARNING"], ["GPC"], ["FCS", "SATURATION"], ["OMS KIT"], ["-----"]];
  const band = (x, y, w, h, s) => F(x, y, w, h, BAR) + head(x + 9, y + h - 9, s, "#2f8a3a");
  const eng = (S) => ENG.map(([x, y], i) => {
    const open = i === 3 || i === 4, on = S.engine[i];
    const [a, b] = open ? ["OPEN", on ? "ON" : "OFF"] : [on ? "PUMP" : "FAULT", on ? "ON" : "OFF"], hot = open ? on : on;
    return F(x, y, 33, 33, "#04141a") + O(x, y, 33, 33, hot ? HOT : "#2a7a7a", 1.2) + T(x + 16.5, y + 11.5, a, 7.8, hot ? HOT : TEAL, M + B) + O(x + 4, y + 16.5, 25, 12.5, hot ? "#fff" : "#6a6a6a", 1) + T(x + 16.5, y + 25.8, b, 7.4, hot ? "#fff" : "#999", M + B);
  }).join("");
  const flight = {
    size: [1200, 675],
    draw() {
      const r = rnd(3); let s = F(0, 0, 1200, 675, "#000");
      /* bands */
      s += band(8, 19, 388, 35, "TARGET ORBITS") + band(8, 299, 388, 35, "L - PANEL") + F(8, 249, 388, 50, LOW) + F(8, 572, 388, 24, LOW) + band(407, 19, 389, 35, "FLIGHT PANEL") + band(407, 423, 389, 35, "FUEL TANKS") + F(407, 632, 389, 25, LOW) + band(804, 19, 388, 34, "ENGINE CHECKS") + band(804, 281, 388, 36, "PRESSURE PANEL") + band(804, 473, 388, 36, "WARNINGS") + F(804, 632, 388, 25, LOW);
      /* orbits */
      s += T(18, 72, "ORBIT", 8, GREEN) + T(50, 72, "ROVELL", 8) + T(113, 72, "FRM", 8, TEAL) + T(133, 72, "ECL", 8) + T(162, 72, "PRJ", 8, TEAL) + T(181, 72, "ECL", 8);
      ["-- OCL . EL . --", "SMA", "SMI", "PEA", "APA", "ALT", "ESC", "T", "PET", "APT", "VEL", "INC", "LAN", "LPE", "AGP", "TRA"].forEach((t, i) => { s += T(21, 87.5 + i * 10.1, t, 7.4, "#7a7a7a"); if (i) s += T(79, 87.5 + i * 10.1, ["1.766M", "1.674M", "200.3K", "201.4K", "0.0003", "8.124K", "7665K", "3.536K", "0.05°", "6.94°", "70.87°", "3.93°", "25.54°", "50.00K", "K"][i - 1], 7.4, "#5a5a5a", E); });
      s += C(115, 163, 73.5, "#fff", 1.4) + C(115, 163, 64, "#555", 1) + L("M115 161L91 93", "#aaa", 1) + L("M44 182L184 139", "#bbb", 1, ' stroke-dasharray="6 4"');
      s += T(214, 72, "PLANET", 8) + T(214, 81.5, "TO PLANET", 8) + T(385, 72, "TGT HOME", 8, GREEN, E) + T(385, 81.5, "SRC ROVELL", 8, GREEN, E) + T(215, 113, "TARGET INTERCEPT", 7.4, "#6a6a6a");
      [["TEJ", "0.000", 133], ["MHD", "53.533", 143], ["EJA", "2.42°", 163.5], ["KNA", "0.44°", 174], ["RIN", "0.28°", 184], ["PEA", "594.90M", 194]].forEach(([a, v, y]) => { s += T(215, y, a, 7.4, "#7a7a7a") + T(243, y, v, 7.4, "#5a5a5a"); });
      s += C(305.5, 163, 73.5, "#fff", 1.4) + C(305.5, 163, 29, "#777", 1) + C(305.5, 163, 4, "#ddd", 1) + D(305.5, 163, 1.4, "#fff") + `<ellipse cx="316" cy="175" rx="56" ry="38" transform="rotate(48 316 175)" fill="none" stroke="#999" stroke-width="1" stroke-dasharray="4 3"/>` + L("M308 166L355 217", "#bbb", 1.2) + L("M303 166L280 193", "#ddd", 1, ' stroke-dasharray="3 3"') + `<circle cx="365" cy="120.5" r="5" fill="#000" stroke="#fff" stroke-width="1.3"/>` + D(242.5, 200.5, 2.6, "#fff") + `<path d="M364 197.500l9.5 9.500l-9.5 9.500l-9.5 -9.500z" fill="#000" stroke="#fff" stroke-width="1.3"/>`;
      s += T(188, 266, "NEUTRAL", 7.4, GREEN, E) + T(188, 290, "NEUTRAL", 7.4, GREEN, E) + T(214, 266.5, "G   L1   20.000", 9.6) + T(214, 290, "G   L2   ---", 9.6) + T(188, 587, "RELATIVE", 7.4, GREEN, E) + T(22, 587.5, "+ 00:01:41", 9.4);
      s += F(20, 609, 270, 16, "#222") + F(20, 627, 270, 16, "#222") + F(294, 609, 89, 16, "#3a3a3a") + F(294, 627, 89, 16, "#3a3a3a") + L("M294 607V645", "#888", 1.5) + T(26, 621.3, "FC STATE", 11.5) + T(26, 639, "VT SHUTTLE", 11.5) + T(284, 621.3, "RAISE_LOW_POINT", 11.5, GREEN, E) + T(284, 639, "RING_INIT", 11.5, GREEN, E);
      /* flight */
      s += T(600, 68.5, "ALTITUDE", 7.6, HOT, M) + O(565, 71, 73, 27, "#aaa", 1.2) + T(601, 109, "KM", 7.4, "#777", M);
      for (const [x, a, k] of [[428, "62 ›", 0], [774, "‹ 32", 1]]) { const o = k ? E : ""; s += T(x, 80, a, 8.4, HOT, o) + T(x, 89.5, "TCS", 8.4, "#fff", o) + T(x, 99, "AUTO", 8.4, "#999", o); }
      for (const [x, o] of [[517, E], [706, E]]) s += T(x, 80, "-64", 8.4, CY, o) + T(x, 89.5, "-23", 8.4, CY, o) + T(x, 99, "300", 8.4, CY, o); for (const [x, o] of [[556, E], [649, ""]]) s += T(x, 80, "SAT", 8.4, GREEN, o) + T(x, 89.5, "PAN", 8.4, GREEN, o) + T(x, 99, "TRS", 8.4, GREEN, o);
      s += L("M475.5 72V99M725.5 72V99", "#777", 1);
      for (const [y, x0] of [[119.5, 427], [401, 476]]) { const x1 = 1201 - x0 - 0; s += F(x0, y - 5, x1 - x0 + 1, 10, "#062c2c"); let d = ""; for (let i = 0, x = x0 + 9; x < x1; x += 14.35, i++) d += i % 4 ? `M${x} ${y - 1}v2` : `M${x} ${y - 3}v6`; s += L(d, "#9ab", 1.2); }
      for (const x of [431, 769]) { const k = x < 600; s += C(x, 139, 3, "#aaa", 1) + D(x, 149, 3.2, k ? HOT : "#0d4f4f") + T(k ? 440 : 760, 142, "CLOSE", 8.4, "#555", k ? "" : E) + T(k ? 440 : 760, 152, "OPEN", 8.4, "#555", k ? "" : E) + T(k ? 480 : 708, 142, k ? "01" : "02", 8.4) + L(k ? "M480 148h10" : "M708 148h10", "#3f8f48", 1.5); }
      s += L("M456 181H474.500V396M744 181H726V396M474.5 181Q600 93 726 181", "#aaa", 1.4);
      for (let i = 0; i < 9; i++) { const y = 198 + i * 21.1, a = i % 2 === 0; s += L(`M457 ${y}h8M737 ${y}h8`, GREEN, 1.4); if (a) { const b = i === 4; s += T(b ? 448 : 448, y + (b ? 4.5 : 3), pad(80 - i * 10), b ? 13 : 9, b ? "#fff" : "#9a9a9a", E + (b ? B : "")) + T(750, y + (b ? 4.5 : 3), String(300 - i * 25), b ? 13 : 9, b ? "#fff" : "#9a9a9a", b ? B : ""); } }
      for (const [x, t] of [[424, ["AUTO", "ABORT"]], [728, ["MECO", "TARGET"]]]) s += O(x + .5, 381, 48, 24, "#aaa", 1.2) + T(x + 24.5, 391.5, t[0], 8.2, "#fff", M) + T(x + 24.5, 401, t[1], 8.2, "#fff", M);
      for (const [x, t] of [[480, "L"], [706, "R"]]) s += O(x + .5, 184, 15, 15, CY, 1.2) + T(x + 8, 195, t, 8.5, CY, M + B);
      for (const x of [503, 694]) s += [..."VOR"].map((t, i) => T(x, 331 + i * 12, t, 9, "#ddd", M)).join("") + T(x - 1, 380, "ADF", 8.8, GREEN, M);
      s += C(599, 285, 87.5, "#fff", 1.6) + F(530.5, 286, 10, 53, "#0d9a98") + F(656, 286, 10, 53, "#0d9a98");
      s += `<path d="M593.5 183.500h11l-5.5 9.500zM593.5 385h11l-5.5 -9.500zM498.5 279.500v11l9.5 -5.500zM699.5 279.500v11l-9.5 -5.500z" fill="#fff"/><path d="M527 212l8 -3l-1 9zM671 212l-8 -3l1 9zM527 357l8 3l-1 -9zM671 357l-8 3l1 -9z" fill="#777"/>` + L("M548 287L556 281.500H642L650 287L642 292.500H556Z", "#ccc", 1.3) + L("M560 287H640", "#ddd", 1.2, ' stroke-dasharray="4 3"');
      /* tanks */
      for (const [x, t] of [[423, "L"], [765, "R"]]) s += O(x, 471, 16, 15, "#777", 1) + T(x + 8, 482, t, 8, "#ddd", M + B);
      [["STAGE 01", "TANK - AA"], ["STAGE 01", "TANK - AB"], ["STAGE 02", "TANK - BA"], ["STAGE 02", "TANK - BB"]].forEach(([a, b], i) => { const x = [474.5, 549.5, 652, 727][i]; s += T(x, 478, a, 8.6, "#4f9a57", M) + T(x, 491, b, 8.6, TEAL, M) + [-24.5, 2.5].map((d) => F(x + d, 502, 22, 106, "#262626") + F(x + d + 6.5, 502, 9, 106, OFFC)).join("") + C([475, 549, 655, 729][i], 620, 2, "#999", 1); });
      s += T(602, 483, "%", 8.8, "#ddd", M) + [100, 80, 60, 40, 20, "00"].map((t, i) => T(602, 507.5 + i * 19.5, t, 9, HOT, M + B)).join("") + L("M423 620H778", "#555", 1); let e = ""; for (const [x, k] of [[423, 1], [780, -1]]) { e += `M${x + 5 * k} 498H${x}V611H${x + 5 * k}`; for (let y = 505; y < 610; y += 7.5) e += `M${x} ${y}h${4 * k}`; } s += L(e, "#777", 1);
      s += T(421, 646.5, "THRUSTERS CONSUMABLES", 7.6, "#7a8a99") + T(687, 646.5, "HYDROGEN", 7.6, HOT, E) + T(709, 646.5, "STAGES", 7.6);
      /* engine checks */
      for (const [x, y, w, t] of [[867, 62, 38, "GREEN"], [983, 62, 32, "BLUE"], [1092, 62, 40, "YELLOW"], [867, 185, 35, "ENG 1"], [943, 185, 31, "APU"], [1096, 185, 35, "ENG 2"]]) s += O(x, y, w, 13, "#777", 1) + T(x + w / 2, y + 9.5, t, 7.8, "#bbb", M);
      s += L("M886 82V128M1000 82V128M1113 82V128M1000 93H1042M1070 93H1113M1055 97V102M961 128V106H1000M884 198V225M848 225H928M848 225V232M905 225V232M928 225V232M959 198V225M942 225H1056M942 225V232M1000 218V232M1041 225V232M1114 198V225M1076 225H1152M1093 225V232M1135 225V232", "#3f8f48", 1.2) + L("M1016 145L1022 152H1040M1070 152H1088L1095 145", "#777", 1) + `<path d="M882.5 86l3.5 -7l3.5 7zM996.5 86l3.5 -7l3.5 7zM1109.5 86l3.5 -7l3.5 7z" fill="#58a060"/>`;
      s += O(1041, 146, 28, 12, "#777", 1) + T(1055, 155, "AUTO", 7.6, "#aaa", M) + T(850, 114, "ENG 1", 7.8, "#bbb") + T(925, 108, "MAN ON", 7.8, "#bbb") + T(1055, 95.5, "PTU", 7.8, "#bbb", M) + T(1120, 114, "ELEC", 7.8, "#bbb") + T(999, 181.5, "X FEED", 7.6, "#bbb", M) + F(925, 112, 31, 49, "#0a2024") + O(925, 112, 31, 49, "#2a7a7a", 1) + F(931, 119, 8, 16, HOT) + F(942, 119, 8, 16, HOT) + F(931, 135, 8, 12, OFFC) + F(942, 135, 8, 12, OFFC) + T(940.5, 157, "RAT", 7.6, CY, M);
      s += [["LT TK", 853], ["PUMPS", 893], ["CTR", 940], ["CTR TK", 1029], ["RT TK", 1081], ["PUMPS", 1121]].map(([t, x]) => T(x, 220, t, 7.6, "#bbb")).join("") + L("M815 105V163M815 181V252M1181 105V163M1181 181V252M815 170H1181", "#777", 1.2, "");
      for (const x of [826, 1168]) s += [..."HYD"].map((t, i) => T(x, 125 + i * 12, t, 8.6, "#ddd", M)).join("") + [..."FUEL"].map((t, i) => T(x, 201 + i * 12, t, 8.6, "#ddd", M)).join("");
      /* pressure */
      for (const [x, y, a, b] of [[861, 350, "AA", "01"], [861, 429, "AB", "02"], [1134, 350, "BA", "01"], [1134, 429, "BB", "02"]]) s += C(x, y, 20.5, "#ddd", 1.4) + C(x, y, 22.5, "#555", .8) + T(x - 42, y - 12, a, 8.6) + T(x + 42, y - 12, b, 8.6, "#ddd", E) + T(x - 31, y + 30, "O2", 8, "#4f9a57") + T(x - 13, y + 37, "Oı", 8, "#4f9a57") + T(x + 6, y + 37, "Hı", 8, "#4f9a57") + T(x + 21, y + 30, "N2", 8, "#4f9a57") + L(ticks(x, y, 28, 4, 135, 225, 30), "#888", 1);
      [["OIL", "PRES", 346], ["OIL", "TEMP", 385], ["OIL", "QTY", 421], ["VIB", "", 454]].forEach(([a, b, y], i) => { const c = i === 2 ? TEAL : HOT; s += T(997, b ? y - 1 : y + 3, a, 8, c, M + B) + T(997, y + 7.5, b, 8, c, M + B) + O(934, y - 7.5, 25, 15, "#666", 1) + O(1034.5, y - 7.5, 25, 15, "#666", 1); if (i < 2) s += L(`M968 ${y + 14}h12M974 ${y - 14}v28M1018 ${y + 14}h12M1023 ${y - 14}v28`, "#777", 1) + `<path d="M975 ${y - 2.5}l4 2.500l-4 2.500zM1022 ${y - 2.5}l-4 2.500l4 2.500z" fill="#ddd"/>`; });
      s += L("M815 527H1181M815 557H1181M815 586H1181M815 615H1181", "#3f3f3f", 1) + T(818, 646.5, "THRUSTERS CONSUMABLES", 7.6, "#7a8a99") + T(1084, 646.5, "HYDROGEN", 7.6, "#2a6a78", E) + T(1106, 646.5, "STAGES", 7.6);
      s += L("M8 19H396V657H8ZM8 54H396M8 249H396M8 274.500H396M8 299H396M8 334H396M8 572H396M8 596H396M203 54V299M203 334V596M407 19H796V657H407ZM407 54H796M407 423H796M407 458H796M407 632H796M699 632V657M804 19H1192V657H804ZM804 53H1192M804 281H1192M804 317H1192M804 473H1192M804 509H1192M804 632H1192M918.5 317V473M1078.5 317V473M804 395H918M1079 395H1192M1096 632V657", C2, 2);
      return s;
    },
    live(S) {
      const t = S.slow; let s = "";
      s += `<circle cx="${P(115, 163, 73.5, 14 + t * 2)[0]}" cy="${P(115, 163, 73.5, 14 + t * 2)[1]}" r="4.5" fill="#fff"/>` + `<rect x="178.5" y="134" width="10" height="10" fill="#000" stroke="#fff" stroke-width="1.3"/>`;
      s += T(22, 266.5, `+ ${clock(138 + t)}`, 9.4) + T(22, 290.5, `- ${clock(Math.max(0, 109 - t))}`, 9.4);
      SW.forEach(([name, dy, code, full], i) => {
        const y = 334 + dy, on = S.levers[i], right = i > 3, x = right ? 330 : 24, bar = right ? 223 : 100, v = S.level[i];
        s += F(x, y, 52, 21, on ? "#fff" : "#7a7a7a") + F(right ? x + 4 : x + 34, y + 3.5, 14, 14, on ? "#0a2740" : "#1c1c1c") + T(right ? x + 47 : x + 7, y + 17, name, 6.8, "#000", (right ? E : "") + B) + L(`M${right ? 318 : 88.5} ${y}v21`, "#777", 1.2);
        s += T(right ? 305 : 100, y - 4, Math.round(v), 11.5, "#fff", (right ? E : "") + B) + T(right ? 271 : 127, y - 4, "%", 8.4, GREEN) + T(right ? 223 : 182, y - 4, code, 7.6, TEAL, right ? "" : E) + F(bar, y, 82, 21, "#262626") + F(bar, y + 6, 82, 9, "#0d5a5a") + F(right && i !== 4 ? bar + 82 - .82 * v : bar, y + 6, .82 * v, 9, HOT);
      });
      s += T(214, 587, `G   TOTAL   ${(S.level.reduce((a, v, i) => a + (S.levers[i] ? v : 0), 0) / 24.35).toFixed(3)}`, 9.6) + T(377, 621.3, S.fc[0] ? "ON" : "OFF", 11.5, S.fc[0] ? HOT : TEAL, E) + T(377, 639, S.fc[1] ? "ON" : "OFF", 11.5, S.fc[1] ? HOT : TEAL, E);
      s += T(601, 91, (120.56 + wob(t, 3, .3)).toFixed(2), 17, "#fff", M + B);
      /* card of the compass and the arc of the course */
      let d = "", nums = ""; for (let a = 0; a < 360; a += 6) d += ticks(599, 285, 84, a % 20 ? 10 : 14, a - S.course, a - S.course, 1);
      for (let i = 0; i < 12; i++) { const a = i * 30 - 15 - (S.course - 134.5), [x, y] = P(599, 285, 62, a); nums += `<text x="${x}" y="${y}" font-size="13" fill="#fff" font-weight="700" text-anchor="middle" dominant-baseline="central" transform="rotate(${(a).toFixed(1)} ${x} ${y})">${[0, 3, 6, 9, 12, 14, 16, 18, 20, 22, 24, 26][i]}</text>`; }
      s += L(d, "#ddd", 1.3) + nums;
      const first = Math.ceil(S.course - 3.1); for (let c = first; c <= S.course + 3.1; c++) { const a = (c - S.course) * 9.7, [x, y] = P(600, 372, 217, a), [u, v] = P(600, 372, 230 - Math.abs(a) * .18, a), [p, q] = P(600, 372, 236 - Math.abs(a) * .18, a); s += L(`M${p} ${q}L${u} ${v}`, "#ccc", 1.3) + `<text x="${x}" y="${y}" font-size="12.5" fill="#a5a5a5" text-anchor="middle" dominant-baseline="central" transform="rotate(${(a * 1.05).toFixed(1)} ${x} ${y})">${(c + 360) % 360}</text>`; }
      const goal = Math.max(-3.2, Math.min(3.2, 136 - S.course)), [gx, gy] = P(600, 372, 246 - Math.abs(goal) * 1.5, goal * 9.7), ok = Math.abs(136 - S.course) < .3;
      s += `<path d="M-7 -5H7L0 7Z" transform="translate(${gx} ${gy}) rotate(${goal * 9.7})" fill="${ok ? "#3df02c" : "#000"}" stroke="${ok ? "#3df02c" : HOT}" stroke-width="1.5"/><path d="M-7 -5H7L0 7Z" transform="translate(520 143) rotate(-22)" fill="#000" stroke="#3f8f48" stroke-width="1.5"/><path d="M546 133h7l-3 5z" fill="#fff"/>`;
      [[90, 90], [56, 56], [69, 69], [80, 80]].forEach((p, i) => { const x = [474.5, 549.5, 652, 727][i]; p.forEach((v, k) => { const pump = S.engine[[5, 7, 9, 10][i] + k] ? 0 : 0, h = 1.04 * (v - S.burnt * 6 + pump); s += F(x + (k ? 9 : -18), 608 - h, 9, h, HOT); }); });
      s += eng(S);
      [[861, 350, 132], [861, 429, 225], [1134, 350, 225], [1134, 429, 222]].forEach(([x, y, a], i) => { const [u, v] = P(x, y, 15, a + wob(t, i, 4)); s += L(`M${x} ${y}L${u} ${v}`, "#fff", 1.4) + D(x, y, 2, "#fff"); });
      [[64, 64], [77, 34], [66, 77], [53, 53]].forEach(([a, b], i) => { const y = [346, 385, 421, 454][i]; s += T(946.5, y + 3, a + Math.round(wob(t, i, 1)), 8.4, "#ccc", M) + T(1047, y + 3, b + Math.round(wob(t, i + 4, 1)), 8.4, "#ccc", M); });
      const bad = warnings(S);
      WARN.forEach((w, i) => { const x = 852 + (i % 5) * 73.5, y = [544, 573, 602][Math.floor(i / 5)], c = bad.includes(i) ? "#fff" : "#6a6a6a", o = M + (bad.includes(i) ? B : ""); if (bad.includes(i)) s += F(x - 34, y - 13, 68, 23, "#0d4f4f"); s += w.length > 1 ? T(x, y - 1.5, w[0], 9, c, o) + T(x, y + 7.5, w[1], 9, c, o) : T(x, y + 3, w[0], 9, c, o); });
      return s;
    },
    hits: [...SW.map(([name, dy], i) => [i > 3 ? 316 : 14, 334 + dy - 8, 74, 38, `lever:${i}`, `Lever ${name}`]), [294, 608, 90, 17, "fc:0", "FC state"], [294, 626, 90, 17, "fc:1", "VT shuttle"], [420, 126, 90, 80, "turn:-1", "Turn left"], [690, 126, 90, 80, "turn:1", "Turn right"], ...ENG.map(([x, y, name], i) => [x - 2, y - 2, 37, 37, `engine:${i}`, name.toLowerCase()])],
    crops: [[407, 18, 390, 405], [804, 18, 389, 263], [804, 472, 389, 186], [7, 298, 390, 360], [7, 18, 390, 281], [407, 422, 390, 236], [804, 280, 389, 193]],
  };
  /* A lever down or a pump off lights the warning beside it. The film's rule is not known. */
  function warnings(S) {
    const bad = [];
    if (!S.levers[0]) bad.push(0); if (!S.levers[1]) bad.push(1); if (!S.levers[2]) bad.push(5); if (!S.levers[3]) bad.push(6); if (!S.levers[5]) bad.push(8); if (!S.levers[6]) bad.push(12); if (!S.levers[7]) bad.push(10);
    if (!S.engine[3]) bad.push(7); if (!S.engine[4]) bad.push(4);
    if (S.engine.filter(Boolean).length > 6) bad.push(9);
    return bad;
  }

  const SHIP = { scheme, approach, flight, warnings, gauge };
  if (typeof module !== "undefined") module.exports = SHIP; else root.SHIP = SHIP;
})(globalThis);
