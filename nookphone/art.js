// Every drawing of SKERRY, as SVG text. All of it is made for this tribute; no outline comes from the game.
"use strict";
const ART = (() => {
  const INK = "#48382c", PAPER = "#f5f3e4";
  const p = (d, fill = "none", more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
  const line = (d, colour = INK, w = 5, more = "") => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const c = (x, y, r, fill, more = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
  const e = (x, y, rx, ry, fill, more = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
  const r = (x, y, w, h, fill, rx = 0, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${more}/>`;
  const g = (inner, transform = "") => `<g${transform ? ` transform="${transform}"` : ""}>${inner}</g>`;
  const svg = (inner, box = "0 0 100 100", more = "") => `<svg viewBox="${box}" aria-hidden="true" focusable="false" ${more}>${inner}</svg>`;
  /* Always the same numbers for the same seed. */
  const dice = (seed) => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };

  /* The outline of the phone: corners of 116 px with exponent 2.6, fitted to the frame (mean error 0.28 px). */
  function phone(w = 352, h = 526, k = 116, n = 2.6) {
    const pts = [];
    for (const [cx, cy, a] of [[w - k, k, -90], [w - k, h - k, 0], [k, h - k, 90], [k, k, 180]]) for (let i = 0; i <= 18; i++) {
      const t = (a + i * 5) * Math.PI / 180, x = Math.cos(t), y = Math.sin(t);
      pts.push([cx + Math.sign(x) * k * Math.abs(x) ** (2 / n), cy + Math.sign(y) * k * Math.abs(y) ** (2 / n)].map((v) => +v.toFixed(1)).join(" "));
    }
    return `M${pts.join("L")}Z`;
  }

  /* The nine icons. Flat pastel ground from the frame, thick brown drawing of our own. */
  const ICONS = {
    today: r(20, 36, 48, 42, INK, 12) + line("M68 44h7a9 9 0 0 1 0 20h-7", INK, 7) + r(27, 43, 34, 9, "#c9a0ff", 4) + line("M34 28q-5-6 0-12M46 28q-5-6 0-12M58 28q-5-6 0-12", "#fff", 5),
    stamps: p("M24 24l6 4 6-4 6 4 6-4 6 4 6-4 6 4 6-4 4 6-3 6 3 6-3 6 3 6-3 6 3 6-4 6-6-3-6 3-6-3-6 3-6-3-6 3-6-3-6 3-4-6 3-6-3-6 3-6-3-6 3-6-3-6z", INK, 'transform="rotate(-8 50 48)"') + line("M33 46q8.500-10 17 0t17 0M33 58q8.500-10 17 0t17 0", "#cfe0ff", 6, 'transform="rotate(-8 50 48)"') + c(74, 72, 13, "#f7f4e4") + line("M68 72l4 5 8-9", "#5878d4", 5),
    lives: line("M66 66l16 16", INK, 11) + c(46, 44, 27, INK) + c(46, 44, 20, "#fdf6da") + p("M31 50q2-14 15-14 8 0 10 6l7 1-7 4q-3 9-13 9-9 0-12-6z", "#a4662c") + line("M34 46l-3-13", "#a4662c", 5) + c(53, 41, 2, INK),
    handmade: r(28, 20, 40, 11, INK, 5) + r(28, 69, 40, 11, INK, 5) + r(33, 31, 30, 38, "#fbe2c4") + line("M33 38l30 5M33 47l30 5M33 56l30 5", "#c2502e", 4.500) + line("M63 61q22 6 14-14t4-26", "#c2502e", 3) + line("M81 21l-4 26", "#fff", 4),
    lamp: r(42, 47, 18, 34, INK, 6) + p("M36 32h30l-6 16H42z", INK) + p("M37 28 26 12h50L65 28z", "#f8e27c") + r(47, 56, 8, 11, "#f8e27c", 4),
    bell: p("M26 66q8-7 8-24 0-18 17-19 17 1 17 19 0 17 8 24z", INK) + c(51, 21, 5, INK) + p("M42 71h18q-2 10-9 10t-9-10z", INK) + line("M43 40q1-8 8-9", "#fbd0d6", 4.500) + line("M20 40q-3-9 3-17M82 40q3-9-3-17", "#fff", 4.500),
    map: r(46, 18, 8, 66, INK, 3) + p("M28 24h42l12 10-12 10H28z", INK) + p("M70 50H30l-11 9 11 9h40z", "#f7f4e4") + line("M36 34h28", "#80d4bc", 5) + line("M38 59h24", INK, 4) + e(50, 84, 20, 5, "#4fa58f"),
    wait: r(27, 17, 46, 9, INK, 4) + r(27, 74, 46, 9, INK, 4) + p("M32 26h36q0 16-13 24 13 8 13 24H32q0-16 13-24-13-8-13-24z", "#f9fae0") + p("M37 33h26q-3 9-13 15-10-6-13-15zM36 74q3-13 14-14 11 1 14 14z", "#8a9a1e") + line("M50 50v8", "#8a9a1e", 3),
    papers: line("M50 28q-2-16 8-14 7 2-2 14", INK, 4) + r(24, 27, 52, 56, INK, 9) + c(42, 48, 10, "#f7f4e4") + p("M28 68q2-11 14-11t14 11z", "#f7f4e4") + line("M62 44h7M62 54h7", "#88c488", 5) + line("M32 76h36", "#88c488", 4),
  };

  /* Things one can carry. */
  const MATS = {
    driftwood: p("M12 62q24-22 48-22l22-14 6 8-16 12q10 0 16 6l-6 9q-28-6-62 14-9-3-8-13z", "#a98460", `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`) + line("M28 62q18-10 34-10M66 46l8-6", "#6f5238", 3),
    jar: r(30, 26, 40, 60, "#cfe9e2", 11, `stroke="${INK}" stroke-width="3"`) + r(33, 16, 34, 12, "#8d9a92", 4, `stroke="${INK}" stroke-width="3"`) + line("M39 40v28", "#fff", 5) + p("M33 72q17-7 34 0v5q0 6-8 6H41q-8 0-8-6z", "#e6d59a"),
    beeswax: p("M22 48 36 26h28l14 22-14 24H36z", "#f0b840", `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`) + p("M34 48l8-12h16l8 12-8 13H42z", "#f9d878") + p("M22 48 36 72h28l14-24v8L64 80H36L22 56z", "#c98a20"),
    rope: [0, 1, 2].map((i) => e(50, 66 - i * 11, 32 - i * 3, 13, "#cda86a", `stroke="${INK}" stroke-width="3"`)).join("") + e(50, 43, 13, 5, "#8a6638") + line("M76 60q14 6 10 20", "#cda86a", 7) + line("M30 70l6 5M46 74l6 4M62 73l6 2M32 57l6 4M50 60l6 3", "#8a6638", 2.500),
    reed: [[-14, "#8fae4c"], [-5, "#a7c45c"], [5, "#7d9c40"], [14, "#a7c45c"]].map(([x, f]) => line(`M50 84Q${50 + x} 50 ${50 + x * 2.200} 20`, f, 6)).join("") + r(56, 14, 9, 22, "#7a4a28", 4, 'transform="rotate(12 60 25)"') + r(32, 18, 9, 20, "#7a4a28", 4, 'transform="rotate(-14 36 28)"') + line("M38 64h24", "#c9563c", 6),
    shell: p("M50 80Q18 66 16 40q8-16 16-8 4-14 18-14t18 14q8-8 16 8-2 26-34 40z", "#f6d9c8", `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`) + line("M50 76V28M44 74 32 36M56 74 68 36M40 70 22 44M60 70 78 44", "#d79a86", 3),
    quince: p("M50 26q26-6 30 22 1 32-26 34-10 2-14-2-24-4-22-30 4-24 32-24z", "#eec63c", `stroke="${INK}" stroke-width="3"`) + line("M50 27q-2-9 5-13", INK, 4) + p("M55 18q14-10 24 0-12 10-24 0z", "#6f9a45") + line("M33 46q2-9 10-11", "#fbe88e", 5),
    stone: e(50, 68, 34, 13, "#8f9aa0", `stroke="${INK}" stroke-width="3"`) + e(47, 50, 26, 11, "#aab4b8", `stroke="${INK}" stroke-width="3"`) + line("M34 48q8-4 16-3M32 66q10-4 20-3", "#d6dddf", 3),
  };

  /* Things one can make. */
  const MADE = {
    lantern: line("M36 30q14-24 28 0", "#7a5a3c", 5) + r(28, 28, 44, 8, "#8a6444", 3) + r(33, 36, 34, 44, "#dff0e4", 5, 'opacity=".9"') + p("M50 42q10 12 7 20-7 9-14 0-3-8 7-20z", "#f8b838") + p("M50 52q5 6 3 10-3 4-6 0-2-4 3-10z", "#fff3c0") + r(44, 66, 12, 13, "#f4ecd2", 2) + r(26, 80, 48, 8, "#8a6444", 3) + line("M31 36v44M69 36v44", "#a98460", 5),
    whistle: g(r(14, 42, 72, 15, "#a7c45c", 7, 'stroke="#667f30" stroke-width="3"') + p("M26 42h12l-6 8z", INK) + [50, 60, 70].map((x) => c(x, 49, 3, INK)).join("") + line("M44 43v13M80 43v13", "#c9563c", 4), "rotate(-24 50 50)"),
    bench: p("M8 46q42-9 84 0v11q-42-8-84 0z", "#b48e68") + line("M14 50q36-6 72 0", "#8a6444", 2.500) + line("M22 56l-6 26M78 56l6 26", "#8a6444", 8) + line("M22 68q28-6 56 0", "#cda86a", 4) + line("M17 47l6 9M77 47l7 9", "#cda86a", 4),
    chime: line("M20 22q30-9 60 0", "#a98460", 8) + line("M50 10v9", "#cda86a", 3) + [[27, 48], [42, 66], [58, 54], [73, 72]].map(([x, y], i) => line(`M${x} 22V${y}`, "#cda86a", 2.500) + g(MATS.shell, `translate(${x - 11} ${y - 6}) scale(.22)`) + g(MATS.shell, `translate(${x - 8} ${(y + 18) / 2 - 2}) scale(.16)`)).join(""),
    kite: p("M56 8 82 36 44 74 22 32z", "#f7f1dc", 'stroke="#8f6f4c" stroke-width="3" stroke-linejoin="round"') + p("M56 8 82 36 51 34zM44 74 22 32l29 2z", "#e0705c") + line("M56 8 44 74M22 32l60 4", "#8f6f4c", 2.500) + line("M44 74q-16 4-9 11t-9 9", "#8f6f4c", 2.500) + p("M32 78l9 3-6 6zM30 88l-9 0 4 6z", "#5a9fb0"),
    hat: e(50, 64, 42, 14, "#d8c878", 'stroke="#8f7a34" stroke-width="3"') + p("M28 62q0-34 22-34t22 34q-22 8-44 0z", "#e6d88e", 'stroke="#8f7a34" stroke-width="3"') + p("M28 54q22 9 44 0l1 9q-23 9-46 0z", "#c9563c") + line("M38 36l4 14M50 32v20M62 36l-4 14", "#b9a552", 2.500),
    jam: r(29, 34, 42, 48, "#e88a2c", 9) + r(29, 34, 42, 10, "#cfe9e2", 5) + p("M26 32q4-15 24-15t24 15q-24 9-48 0z", "#f3e6e0", 'stroke="#c9563c" stroke-width="2.500"') + line("M31 34q19 6 38 0", "#c9563c", 4) + r(36, 53, 28, 18, "#fdf6da", 3) + line("M42 62q4-6 8 0t8 0", "#a4662c", 3),
    boat: p("M10 52q40 14 80 0-6 24-24 26H34q-18-2-24-26z", "#a7c45c", 'stroke="#667f30" stroke-width="3" stroke-linejoin="round"') + line("M22 60l4 15M38 63l1 14M54 63l-1 14M70 61l-4 14", "#667f30", 3) + line("M48 56V14", "#8a6444", 4) + p("M51 17q26 10 24 32H51z", "#f7f1dc", 'stroke="#c9b98c" stroke-width="2"'),
    cairn: [[50, 80, 34, 11, "#8f9aa0"], [48, 63, 26, 9, "#aab4b8"], [52, 48, 20, 8, "#7f8a92"], [49, 35, 14, 7, "#b8c0c2"], [51, 24, 8, 5, "#97a2a6"]].map(([x, y, a, b, f]) => e(x, y, a, b, f, 'stroke="#59646a" stroke-width="2.500"')).join(""),
    mat: e(50, 56, 42, 25, "#cda86a", 'stroke="#8a6638" stroke-width="3"') + [33, 24, 15, 6].map((a) => e(50, 56, a, a * .580, "none", 'stroke="#8a6638" stroke-width="3" stroke-dasharray="8 3"')).join(""),
  };

  /* Ten families; the five of a family share their body and differ in colours and parts. */
  const BODY = {
    bird: ([back, front, wing, mark, tail = 0]) => line("M46 72v13M55 72v13M42 86h8M51 86h8", INK, 2.500) + p(tail ? "M28 56 14 24l10-3 16 27z" : "M28 56 8 72l5 7 28-13z", wing, `stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"`) + p("M24 60Q24 40 46 36q2-14 17-14 16 0 16 17 0 34-30 36-22 0-25-15z", back, `stroke="${INK}" stroke-width="2.500"`) + p("M50 73q24-3 27-28-12-2-17 6-8 10-10 22z", front) + p("M32 54q12-10 24 0-6 14-20 11z", wing) + p("M78 35l12 4-12 5z", "#6d5a48") + mark + c(68, 36, 3.500, "#1d1713") + c(69, 35, 1, "#fff"),
    wader: ([back, front, legs, bill, mark, long = 0]) => line("M44 66v21M54 66v21M44 87h9M54 87h9", legs, 3) + p("M8 52 34 40q16-6 26-6 2-14 15-14 13 1 13 14 0 12-12 16-4 20-28 20-26-2-40-18z", back, `stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"`) + p("M20 60q28 4 52-14 6 20-20 24-20 1-32-10z", front) + mark + line(`M87 33l${long ? 17 : 9} ${long === 2 ? 7 : 2}`, bill, 4) + c(77, 31, 2.800, "#1d1713"),
    mouse: ([fur, belly, ear, tail, nose = 0]) => line(tail, "#a5786a", 4) + p(`M14 70q-4-34 34-36 22 0 ${32 + nose} 28 2 8-6 10z`, fur, `stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"`) + p(`M26 71q14-12 34-6l${18 + nose} 5q0 3-4 3z`, belly) + e(56, 38, ear, ear * 1.100, fur, `stroke="${INK}" stroke-width="2.500"`) + e(56, 39, ear * .550, ear * .600, "#e0a89c") + c(68, 52, 3.200, "#1d1713") + c(82 + nose, 63, 3, "#b0605c") + line("M30 73h8M60 73h8", "#d79a86", 4),
    lizard: ([skin, spots, belly, crest = 0]) => line("M66 34q16-2 18 8M58 44q-14-6-20 4M38 60q14 6 12 18M30 54q-14-8-20 2", skin, 6) + line("M72 26Q58 32 50 46T28 66 12 88", INK, 17) + line("M72 26Q58 32 50 46T28 66 12 88", skin, 12) + (crest ? line("M64 24q-14 8-22 20t-20 20", belly, 4, 'stroke-dasharray="4 5"') : line("M66 32q-10 6-16 16t-20 20", belly, 3)) + p("M66 22q12-14 22-8 6 9-8 20-10 2-14-12z", skin, `stroke="${INK}" stroke-width="2.500"`) + [[60, 34], [50, 48], [40, 58], [28, 68]].map(([x, y]) => c(x, y, 2.500, spots)).join("") + c(78, 19, 2.500, "#1d1713"),
    worm: ([skin, light, w, d = "M14 66q14-34 32-8t26-8 12-28", rings = "2 9", legs = 0]) => (legs ? line(d, legs, w + 11, 'stroke-dasharray="1.500 5" stroke-linecap="butt"') : "") + line(d, INK, w + 5) + line(d, skin, w) + line(d, light, w * .400, `stroke-dasharray="${rings}"`),
    fly: ([body, stripe, wing, size, tail = ""]) => tail + line("M50 46 28 30M50 52 24 56M52 58l-14 22M56 46l20-18M57 52l24 2M56 58l14 22", INK, 2) + e(33, 42, size, 11, wing, `transform="rotate(24 33 42)" stroke="#7a94a0" stroke-width="1.500" opacity=".92"`) + e(71, 42, size, 11, wing, `transform="rotate(-24 71 42)" stroke="#7a94a0" stroke-width="1.500" opacity=".92"`) + e(52, 60, 8, 23, body, `stroke="${INK}" stroke-width="2"`) + line("M46 56h12M46 64h12M47 72h10", stripe, 3.500) + c(52, 34, 8, body, `stroke="${INK}" stroke-width="2"`) + c(47, 31, 3, "#8c2f22") + c(57, 31, 3, "#8c2f22"),
    shrimp: ([shell, line2, feel, hump = 0]) => line(`M74 40Q92 ${30 - hump} 94 ${12 + hump}M74 44q20 0 22-${14 - hump}`, feel, 2) + line("M34 64l-4 12M44 68l-3 12M54 68v12M63 64l4 12M70 58l7 10", line2, 3) + p(`M80 42Q64 ${24 - hump} 40 34 18 46 18 70l-8 10 14 2 6-10q2-12 16-12 26 8 34-18z`, shell, `stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"`) + line("M60 32q6 12 0 25M48 33q5 12 1 24M37 38q6 9 4 20M28 47q6 6 7 14", line2, 2.500) + c(74, 39, 3.500, "#1d1713"),
    star: ([colour, dot, arms, fat, w = 0]) => { let s = ""; for (let i = 0; i < arms; i++) { const a = 360 / arms * i; s += w ? g(line("M50 48q7-12 0-20t2-20", INK, w + 4) + line("M50 48q7-12 0-20t2-20", colour, w) + line("M50 40q6-8 0-14t2-16", dot, 2, 'stroke-dasharray="1 5"'), `rotate(${a} 50 50)`) : g(p(`M${50 - fat} 52Q${50 - fat * .600} 26 50 10q${fat * .600} 16 ${fat} 42z`, colour, `stroke="${INK}" stroke-width="2.500"`), `rotate(${a} 50 50)`); } for (let i = 0; i < arms && !w; i++) s += g(p(`M${50 - fat + 1.500} 54Q${50 - fat * .600 + 1} 28 50 14q${fat * .600 - 1} 14 ${fat - 1.500} 40z`, colour) + c(50, 24, 2.500, dot) + c(50, 34, 2.500, dot), `rotate(${360 / arms * i} 50 50)`); return s + c(50, 50, w ? 9 : fat, colour, w ? `stroke="${INK}" stroke-width="2.500"` : "") + c(50, 50, 4, dot); },
    shell: ([d, fill, marks, colour, w = 3]) => p(d, fill, `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`) + line(marks, colour, w),
    bat: ([fur, wing, ear]) => p("M50 44Q36 22 8 26q8 8 6 24 10-6 16 4 8-6 12 6l8-2 8 2q4-12 12-6 6-10 16-4-2-16 6-24-28-4-42 18z", wing, `stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"`) + line("M42 46 14 50M44 48 30 54M58 46l28 4M56 48l14 6", INK, 1.500) + e(50, 54, 10, 17, fur, `stroke="${INK}" stroke-width="2"`) + p(`M42 38l-1-${ear}q6 1 8 ${ear - 3} 3-${ear - 4} 9-${ear - 3}l-1 ${ear}z`, fur, `stroke="${INK}" stroke-width="2" stroke-linejoin="round"`) + c(50, 39, 9, fur) + c(46.500, 38, 1.800, "#1d1713") + c(53.500, 38, 1.800, "#1d1713"),
  };
  const LOOK = {
    wren: ["bird", ["#a4662c", "#dcb98c", "#7d4a1e", line("M58 29q10-5 17 0", "#ecd8b4", 3) + line("M34 56l16 2M36 62l12 1", "#c89058", 2), 1]],
    robin: ["bird", ["#8a7354", "#f1ece0", "#6d5a40", p("M60 25q18-3 18 16 0 14-16 16-10-14-2-32z", "#e0702c")]],
    goldcrest: ["bird", ["#93a04c", "#e9e6cc", "#5d6a30", line("M55 26q9-5 18 0", INK, 6) + line("M57 25q8-3 15 0", "#f8d030", 3) + line("M34 56l16 2", "#f4f2dc", 3)]],
    tit: ["bird", ["#f4f2ea", "#f3d74c", "#4c8cc0", p("M50 31q8-12 25-5l-2 5z", "#4c8cc0") + line("M52 38l26-1", INK, 3)]],
    linnet: ["bird", ["#a98460", "#ead9c4", "#7a5230", e(68, 57, 8, 9, "#d2504c") + c(66, 27, 4.500, "#d2504c")]],
    turnstone: ["wader", ["#b8683a", "#f7f4ea", "#e8802c", INK, line("M60 42q8 8 16 4M30 48l22 4", INK, 6)]],
    plover: ["wader", ["#b59a78", "#fbf9f0", "#f0902c", "#f0902c", line("M62 46q8 6 18 1", INK, 6) + line("M70 23l15 4", INK, 4)]],
    dunlin: ["wader", ["#a3683e", "#e4dcd0", INK, INK, e(48, 62, 13, 7, "#2d2621") + line("M28 47l22 2", "#5e3a22", 4), 2]],
    sanderling: ["wader", ["#c3c8ca", "#ffffff", INK, INK, line("M24 50l26 2", "#8c9498", 4)]],
    oystercatcher: ["wader", ["#2b2826", "#fdfcf6", "#e88080", "#e8502c", c(77, 31, 5, "#e8502c"), 1]],
    wood: ["mouse", ["#b98046", "#fbf1df", 12, "M16 66Q-4 84 26 90t44-2"]],
    bank: ["mouse", ["#a0552e", "#d8c4a8", 6, "M16 68q-8 8-4 16"]],
    dormouse: ["mouse", ["#e0a04c", "#fbe9c6", 7, "M16 66Q-2 74 8 88q16 4 26-4"]],
    shrew: ["mouse", ["#3a3838", "#eceae4", 4, "M16 68Q2 76 8 90", 10]],
    harvest: ["mouse", ["#dd8a3c", "#ffffff", 8, "M16 66Q-6 90 34 88t30-6"]],
    wall: ["lizard", ["#8d8a4c", "#4e4a28", "#c9c68a"]], smooth: ["lizard", ["#a78a4c", "#4a3a20", "#ee8c3c", 1]], sand: ["lizard", ["#6fae44", "#3c5c24", "#c8a468"]], palmate: ["lizard", ["#8c9a68", "#3e4430", "#f0dc84", 1]], viviparous: ["lizard", ["#8a5e38", "#f0dca8", "#5c3a20"]],
    slowworm: ["worm", ["#c49a64", "#ecd0a0", 10, "M10 74q10-40 34-24t10 22 30-14 4-38", "30 4"]], earthworm: ["worm", ["#d08a80", "#eeb8ac", 9]], leech: ["worm", ["#4a5230", "#8f9a54", 15, "M22 70q8-34 30-22t26-18", "3 7"]], ragworm: ["worm", ["#5f9a70", "#c8644c", 10, undefined, "3 5", "#c8644c"]], lugworm: ["worm", ["#6a4038", "#a87060", 13, "M16 62q18-30 34-4t34-22", "2 6", "#b04a3a"]],
    hoverfly: ["fly", ["#f2b630", INK, "#e6f0f2", 20]], lacewing: ["fly", ["#8fcc58", "#5f9a34", "#dff2d4", 27]], mayfly: ["fly", ["#b89a68", "#6f5838", "#eef2ea", 22, line("M50 82l-8 14M52 82v15M54 82l8 14", INK, 2)]], caddis: ["fly", ["#8a6a44", "#5c4428", "#c6a87a", 24, line("M50 28 34 6M54 28 70 6", INK, 2)]], crane: ["fly", ["#a08c70", "#6e5c44", "#ece8dc", 24, line("M46 48 12 20M46 54 6 66M48 60 24 94M58 48l34-28M58 54l40 12M56 60l24 34", INK, 2)]],
    sandhopper: ["shrimp", ["#d8c498", "#8a7248", "#8a7248", 6]], prawn: ["shrimp", ["#f2d6c4", "#d0644c", "#d0644c", 0]], shrimp: ["shrimp", ["#b59468", "#6e5434", "#6e5434", -4]], ghost: ["shrimp", ["#eef4f2", "#e09a94", "#b0a09c", -2]], mysid: ["shrimp", ["#c0dcd8", "#5a8a8c", "#5a8a8c", 4]],
    brittle: ["star", ["#c87050", "#f4d8b8", 5, 0, 6]], cushion: ["star", ["#e8b04c", "#fdf0c4", 5, 22]], bloody: ["star", ["#a83c58", "#f0a8b4", 5, 11]], sunstar: ["star", ["#e8703c", "#fde2b8", 11, 9]], feather: ["star", ["#e0688c", "#fbd4dc", 10, 0, 3]],
    limpet: ["shell", ["M10 76Q40 26 50 24t40 52q-40 12-80 0z", "#cbbd98", "M50 28 26 76M50 28 40 80M50 28l10 52M50 28l24 48", "#8f7f58"]],
    periwinkle: ["shell", ["M22 60q0-34 34-38l14-6-4 12q18 14 14 34-8 22-32 20-26-2-26-22z", "#5c6470", "M30 50q20-16 44 0M44 34q12-4 22 4M34 66q16-10 34 2", "#9aa4ae"]],
    topshell: ["shell", ["M50 12l38 58q-38 18-76 0z", "#e4c8c0", "M42 28q8 4 17 0M33 42q17 8 34 0M23 56q27 12 54 0M36 38l-8 24M50 30v46M64 38l8 24", "#a8505c"]],
    whelk: ["shell", ["M54 8q26 20 24 46-2 26-24 36-8-4-10-16-20-14-12-34 6-20 22-32z", "#f3ead2", "M40 32q16 8 32 0M34 48q22 10 44 0M38 64q18 8 36 2", "#b98a50", 5]],
    chiton: ["shell", ["M50 10q30 4 30 40T50 90Q20 88 20 50t30-40z", "#8a9a70", "M32 26q18-8 36 0M28 38q22-9 44 0M27 50q23-9 46 0M28 62q22-9 44 0M32 74q18-8 36 0", "#4c5a38", 4]],
    pipistrelle: ["bat", ["#8a5a38", "#4a3428", 11]], noctule: ["bat", ["#c07a34", "#5c3c28", 9]], daubenton: ["bat", ["#a08878", "#6c5a50", 12]], longeared: ["bat", ["#b09070", "#7a6250", 26]], serotine: ["bat", ["#5a3a28", "#2c2220", 12]],
  };
  const animal = (id) => BODY[LOOK[id][0]](LOOK[id][1]);

  /* People: grown-ups, tall, with small plain faces. */
  const FOLK = {
    you: { skin: "#c98f68", hair: "#2f2723", cut: "crop", coat: "#2f8f83", legs: "#3c4460", extra: "#f0b848" },
    odile: { skin: "#e8b896", hair: "#c9c6c0", cut: "bun", coat: "#2f4f86", legs: "#5a5148", extra: "#e8e2cc" },
    bram: { skin: "#8a5a3c", hair: "#2a211d", cut: "beard", coat: "#e2b64a", legs: "#6d5a40", extra: "#f7f1dc" },
    ines: { skin: "#d9a07a", hair: "#6b2f22", cut: "curls", coat: "#7d6aa8", legs: "#4a4450", extra: "#c93a34" },
    hesper: { skin: "#f0cdb4", hair: "#f3f0e8", cut: "long", coat: "#6d8f4a", legs: "#7a5a3c", extra: "#c9563c" },
    ravi: { skin: "#a86f48", hair: "#1f1b1c", cut: "quiff", coat: "#c8644c", legs: "#39505c", extra: "#8fd0c8" },
    nerys: { skin: "#eab897", hair: "#8a6a3c", cut: "cap", coat: "#4a8a9a", legs: "#5a5148", extra: "#f2d060" },
  };
  /* A head in a box of 100, chin at 78. */
  function head(id, { hat = false, scarf = true, back = false } = {}) {
    const { skin, hair, cut, coat, extra } = FOLK[id], under = { bun: c(50, 14, 11, hair), curls: [[26, 40], [24, 54], [74, 40], [76, 54], [30, 27], [70, 27], [50, 18], [40, 20], [60, 20]].map(([x, y]) => c(x, y, 12, hair)).join(""), long: p("M24 44q0-28 26-28t26 28l4 38H20z", hair) }[cut] || "";
    const top = { crop: p("M27 46q-2-28 23-28t23 28q-6-14-22-14T27 46z", hair), bun: p("M27 46q0-26 23-26t23 26Q66 32 50 32T27 46z", hair), beard: p("M29 42q2-20 21-20t21 20q-8-10-21-10t-21 10z", hair) + p("M29 52q2 28 21 28t21-28q-3 10-11 11-10-4-20 0-8-1-11-11z", hair), curls: p("M28 42q4-20 22-20t22 20q-10-9-22-8t-22 8z", hair), long: p("M27 48q0-28 23-28t23 28Q64 40 58 30 46 42 27 48z", hair), quiff: p("M27 46q-1-14 8-20 14-12 34-4 6 10 3 24-4-12-10-14-20 4-35 14z", hair), cap: p("M27 48v10q-4-4-3-12zM73 48v10q4-4 3-12z", hair) + p("M25 40q2-22 25-22t25 22q-25-7-50 0z", extra) + line("M22 41q28-9 56 0", "#c9a030", 5) }[cut];
    const face = back ? "" : c(41, 50, 2.600, "#2a211d") + c(59, 50, 2.600, "#2a211d") + line(cut === "beard" ? "M45 65q5 3 10 0" : "M44 63q6 4 12 0", cut === "beard" ? "#c99a80" : "#8a4a3c", 2.500) + line("M50 51q3 5-1 6", "#00000030", 2) + e(35, 58, 4.500, 3, "#d8685022") + e(65, 58, 4.500, 3, "#d8685022");
    const worn = hat ? g(MADE.hat, "translate(9 -25) scale(.82)") : "";
    const neck = r(43, 70, 14, 16, skin) + p("M14 104q2-22 26-24 10 7 20 0 24 2 26 24z", coat) + (scarf && id === "ines" ? line("M36 83q14 9 28 0", extra, 9) + line("M61 86l5 15", extra, 8) : "");
    return under + neck + e(50, 50, 22.500, 27, skin) + (back ? c(27, 53, 4.500, skin) + c(73, 53, 4.500, skin) + p("M26.500 48q-3-31 23.500-31t23.500 31q0 14-7 20-16 7-33 0-7-6-7-20z", hair) + line("M50 20q-8 14-6 30M56 22q8 12 5 28M40 26q-7 10-5 24", "#54473f", 2) : face) + (back ? "" : top) + worn;
  }
  /* A whole person in a box of 120 x 300, feet at 296. */
  function person(id, { back = false, hat = false, scarf = true, phone: held = false } = {}) {
    const { skin, coat, legs, extra } = FOLK[id], shade = "#00000022";
    return e(62, 295, 46, 6, "#00000030")
      + line("M50 196v84M72 196v84", legs, 17) + p("M36 278h24v14H34q-2-8 2-14zM63 278h22q6 6 5 14H63z", "#3a2f28")
      + line("M36 100Q22 140 26 178", coat, 17) + (held ? line("M86 100q18 24 2 44l-10-14", coat, 16) + c(76, 128, 7, skin) + r(66, 102, 20, 29, PAPER, 7) : line("M86 100q14 40 10 78", coat, 17) + c(96, 188, 8, skin)) + c(26, 188, 8, skin)
      + p("M34 92q27-14 54 0 6 54 12 128-39 12-78 0 6-74 12-128z", coat) + p("M62 88v138q20 0 38-6Q94 146 88 92q-12-6-26-4z", shade)
      + (back ? line("M38 96l46 78", extra, 5) + r(68, 166, 32, 27, extra, 7) + r(68, 166, 32, 11, shade, 5) : line("M61 100v108", shade, 3) + c(56, 122, 2.500, "#00000055") + c(56, 146, 2.500, "#00000055") + c(56, 170, 2.500, "#00000055"))
      + g(head(id, { back, hat, scarf }), "translate(13 0) scale(.97)");
  }

  /* Small pictures of the places, 120 x 90, on a patch of foam. */
  const roof = (x, y, w, h, wall, top, door = "#6b4a34") => r(x, y, w, h, wall) + p(`M${x - 6} ${y + 2} ${x + w / 2} ${y - h * .720} ${x + w + 6} ${y + 2}z`, top) + r(x + w / 2 - 5, y + h - 15, 10, 15, door) ;
  const VIEW = {
    jetty: r(12, 56, 92, 8, "#b48e68") + line("M22 64v14M44 64v14M66 64v14M90 64v14", "#7a5a3c", 5) + roof(64, 30, 34, 26, "#f4ecd2", "#4a6fa8") + line("M28 56V26", "#7a5a3c", 4) + r(22, 18, 13, 14, "#f8d860", 3),
    pools: p("M14 66q2-26 22-28 8-16 24-8 20-6 28 14 18 4 16 24z", "#8b8f98") + p("M30 62q12-12 26 0zM64 60q9-9 20 0z", "#5cc4c4") + line("M34 36q6-6 12-2", "#b9bcc2", 3),
    orchard: r(28, 44, 6, 26, "#7a5a3c") + r(78, 44, 6, 26, "#7a5a3c") + c(31, 32, 20, "#5d9a48") + c(80, 32, 20, "#6fae54") + [[22, 30], [36, 38], [34, 22], [72, 36], [86, 28], [84, 42]].map(([x, y]) => c(x, y, 4, "#f0c83c")).join("") + r(47, 50, 18, 20, "#f4ecd2", 3) + line("M47 57h18M47 64h18", "#c9a860", 2.500),
    spring: e(58, 58, 44, 14, "#8b8f98") + e(58, 56, 34, 9, "#6cd0d0") + p("M44 50q2-24 16-26 14 4 14 26z", "#a2a6ae") + line("M59 34v20", "#d6f4f2", 6) + line("M22 58l-4-26M29 58l1-30M92 58l4-24", "#7d9c40", 4),
    lookout: p("M12 70q20-42 48-44 34 2 48 44z", "#6fae54") + p("M40 70q4-22 20-44 6 22 2 44z", "#a2a6ae") + line("M70 32V4", "#7a5a3c", 4) + p("M72 6l22 6-22 8z", "#e0705c"),
    commons: line("M10 26Q58 46 108 24", "#7a5a3c", 2.500) + [[24, 31, "#e0705c"], [44, 36, "#f0c83c"], [64, 36, "#5aa0b8"], [84, 32, "#e0705c"]].map(([x, y, f]) => p(`M${x - 6} ${y}h12l-6 11z`, f)).join("") + r(20, 52, 78, 7, "#c39a6c", 2) + line("M28 59v13M90 59v13", "#8a6444", 5) + line("M14 66h22M82 66h22", "#8a6444", 5) + c(48, 48, 4, "#f4ecd2") + r(62, 42, 7, 10, "#e88a2c", 2),
  };
  const foam = p("M8 66q-10-12 12-14 40-12 82 0 20 4 10 16 4 14-26 16-40 6-66-2-16-4-12-16z", "#c9f0e6");

  const hand = p("M8 6q7-5 12 3l11 20q5-7 11-2 6-5 11 1 7-3 10 5 6 12 2 24l-3 6-26 10-6-7Q14 58 9 47q1-8 10-3L6 14q-1-5 2-8z", "#fff", 'stroke="#3c382c" stroke-width="4.500" stroke-linejoin="round"') + line("M32 30l5 11M43 28l5 11M54 30l4 9", "#3c382c", 3) + p("M36 72l28-11 4 9-28 12z", "#5aa79b", 'stroke="#3c382c" stroke-width="4" stroke-linejoin="round"');
  const pebble = p("M14 40Q8 20 34 14q28-6 36 12 6 20-16 28-30 8-40-14z", "currentColor") + line("M22 34q10-10 26-12M28 46q14 0 26-10", "var(--on, #5878d4)", 5);

  /* ---- the island behind the phone ---- */
  const SKIES = [
    { top: "#86c4ea", low: "#fdeade", sea: "#7dbcc8", far: "#8fb0ae", ground: "#7fae62", dark: "#5f9150", tint: "#ffc890", by: .1 },
    { top: "#6cb8e8", low: "#d6eff2", sea: "#4fa8c4", far: "#7fb098", ground: "#76b454", dark: "#559440", tint: "#ffffff", by: 0 },
    { top: "#7c86c0", low: "#f9b988", sea: "#7a8cae", far: "#8a7c8c", ground: "#8c9a50", dark: "#6b7c40", tint: "#e07a50", by: .2 },
    { top: "#0c1040", low: "#232c70", sea: "#222f74", far: "#1f2858", ground: "#24504c", dark: "#183a40", tint: "#141a58", by: .58 },
  ];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
  const shade = (markup, sky) => sky.by ? markup.replace(/#[0-9a-f]{6}(?![0-9a-f])/gi, (h) => mix(h, sky.tint, sky.by)) : markup;

  /* Ground that ends in blades of grass: x from -700 to 1980. */
  function edge(f, seed, blades) {
    const roll = dice(seed), pts = []; for (let x = -700; x <= 1980; x += 20) { pts.push(`${x} ${f(x).toFixed(1)}`); if (blades && roll() > .550) pts.push(`${x + 5} ${(f(x) - 6 - roll() * 7).toFixed(1)}`, `${x + 9} ${f(x + 9).toFixed(1)}`); }
    return `M-700 1200L${pts.join("L")}L1980 1200Z`;
  }
  const tree = (x, y, s, leaf = "#4f8f48", lean = 0) => g(p(`M-9 0q4-60 ${lean}-110h12q-2 60 9 110z`, "#7a5a3c") + [[-34, -120, 42], [30, -128, 46], [0, -168, 46], [-6, -118, 40]].map(([a, b, q]) => c(a + lean * 1.500, b, q, leaf)).join("") + [[-44, -140, 16], [18, -176, 18], [44, -140, 14]].map(([a, b, q]) => c(a + lean * 1.500, b, q, "#ffffff", 'opacity=".12"')).join(""), `translate(${x} ${y}) scale(${s})`);
  const rock = (x, y, s, f = "#8b8f98") => g(p("M-60 0q-8-34 20-42 14-28 46-16 34 0 42 30 18 10 12 28z", f) + p("M-34-36q12-20 34-16-8 14-34 16z", "#ffffff", 'opacity=".2"'), `translate(${x} ${y}) scale(${s})`);
  const tuft = (x, y, f = "#5a8f3c") => line(`M${x} ${y}l-8-20M${x + 5} ${y}l0-26M${x + 10} ${y}l9-19`, f, 4);
  const sheds = (x, y, s, wall, top) => g(roof(-46, -60, 92, 60, wall, top) + r(-34, -44, 20, 18, "#f8e08c", 2) + r(16, -44, 20, 18, "#f8e08c", 2), `translate(${x} ${y}) scale(${s})`);

  /* One place at one time of day. made: what stands there. */
  function scene(place, stage, made = {}) {
    const sky = SKIES[stage], roll = dice(41 + stage), sea = place === "lookout" ? 430 : place === "orchard" || place === "spring" ? 0 : 440;
    const has = (id, x, y, s) => made[id] ? g(MADE[id], `translate(${x} ${y}) scale(${s})`) : "";
    let s = `<defs><linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="${sky.top}"/><stop offset="1" stop-color="${sky.low}"/></linearGradient></defs>` + r(-700, -500, 2680, 1100, "url(#sky)");
    if (stage === 3) { for (let i = 0; i < 90; i++) s += c((roll() * 2600 - 680).toFixed(0), (roll() * 780 - 370).toFixed(0), (1 + roll() * 1.600).toFixed(1), roll() > .800 ? "#f7d8c0" : "#e6ecff"); s += c(1178, 150, 34, "#f6eccb") + c(1190, 140, 5, "#e2d3a4") + c(1168, 162, 8, "#e2d3a4"); }
    else { s += c([1130, 1040, 1120][stage], [330, 90, 330][stage], [40, 34, 46][stage], ["#fff2cc", "#fffbe0", "#ffe0a0"][stage]); for (const [x, y, w] of [[90, 90, 1], [640, 150, .800], [1010, 210, 1.100], [1420, 90, 1], [-260, 180, 1.200]]) s += g(e(0, 0, 64, 17, "#fff") + e(-26, -11, 28, 18, "#fff") + e(18, -15, 34, 22, "#fff"), `translate(${x} ${y}) scale(${w})`).replace("<g", '<g opacity=".6"'); }
    if (sea) { s += r(-700, sea, 2680, 700, sky.sea); for (let i = 0; i < 42; i++) { const y = sea + 10 + roll() * 150, x = roll() * 2500 - 650, w = 14 + (y - sea) * .400; s += line(`M${x.toFixed(0)} ${y.toFixed(0)}q${(w / 4).toFixed(0)}-5 ${(w / 2).toFixed(0)} 0t${(w / 2).toFixed(0)} 0`, mix(sky.sea, "#ffffff", stage === 3 ? .13 : .280), 2.500); } s += p(`M330 ${sea}q40-34 110-26 60-26 120 4 70 0 90 22z`, sky.far); }
    else s += p(edge((x) => 415 + 42 * Math.sin(x / 210) + 18 * Math.sin(x / 77), 3), sky.far) + p(edge((x) => 462 + 24 * Math.sin(x / 160 + 2), 5), mix(sky.far, sky.dark, .600));
    const t = (m) => shade(m, sky), low = (f, seed, colour = sky.ground, blades = true) => p(edge(f, seed, blades), colour);
    const floor = (x) => 520 + 8 * Math.sin(x / 130);
    const freckles = (colour, n = 60) => { let o = ""; for (let i = 0; i < n; i++) { const x = roll() * 2600 - 660, y = 548 + roll() * 420, z = 6 + roll() * 9; o += p(`M${x.toFixed(0)} ${y.toFixed(0)}l${z.toFixed(0)} ${(-z * .500).toFixed(0)} ${(z * .500).toFixed(0)} ${z.toFixed(0)}z`, colour, 'opacity=".45"'); } return o; };
    if (place === "jetty") {
      s += low((x) => 548 + 6 * Math.sin(x / 90), 7, t("#e2cf98"), false) + freckles(t("#c9b478"));
      s += t(p("M560 700 640 508h560l220 192z", "#b48e68") + [528, 552, 582, 620, 662].map((y, i) => line(`M${640 - (y - 508) * .420} ${y}H${1200 + (y - 508) * 1.150}`, "#7a5a3c", 3)).join("") + [[660, 508], [860, 508], [1060, 508]].map(([x, y]) => r(x, y - 46, 14, 70, "#7a5a3c", 4)).join("") + line("M667 474q100 40 200 0t200 0", "#cda86a", 5) + g(p("M-120 0h240l-28 46H-92z", "#c8504c") + r(-52, -40, 86, 42, "#f4ecd2", 5) + r(-40, -30, 22, 18, "#8fd0dc", 3) + r(-6, -30, 22, 18, "#8fd0dc", 3) + line("M56 0v-90", "#7a5a3c", 5), "translate(1300 462)"));
      s += t(r(1120, 380, 12, 134, "#7a5a3c", 4) + line("M1126 392h-46", "#7a5a3c", 8)) + (made.lantern ? c(1086, 440, stage === 3 ? 120 : 60, "#ffe9a0", `opacity="${stage === 3 ? .25 : .16}"`) + g(MADE.lantern, "translate(1052 396) scale(.7)") : "") + t(has("mat", 960, 632, 1.300));
    } else if (place === "pools") {
      s += t(rock(120, 520, 2, "#7d828c") + rock(1180, 500, 1.900, "#7d828c")) + low((x) => 530 + 14 * Math.sin(x / 70), 9, mix("#a9a698", sky.tint, sky.by), false) + t([[680, 690, 120, 26], [1010, 700, 150, 30], [840, 548, 70, 11], [360, 640, 170, 30], [80, 700, 130, 24]].map(([x, y, a, b]) => e(x, y, a + 9, b + 6, "#8b8a84") + e(x, y, a, b, "#4fb4bc") + line(`M${x - a * .500} ${y - 4}q${a * .250}-8 ${a * .500} 0`, "#c9f0ee", 3)).join("") + rock(560, 560, .7) + rock(1160, 610, .9)) + t(has("cairn", 1090, 480, 1.100));
    } else if (place === "orchard") {
      s += t(p("M520 540q-14-96 60-104 40-34 96-12 60-22 104 14 70-12 84 40 26 26 10 62z", "#4f8840") + [[570, 480], [640, 450], [710, 480], [790, 470], [840, 510]].map(([x, y]) => c(x, y, 17, "#639c4c")).join("")) + low(floor, 11) + freckles(sky.dark) + t([[60, 560, 1.500], [350, 548, 1.300], [1120, 552, 1.600]].map(([x, y, q]) => tree(x, y, q, "#5d9a48") + [[-50, -120], [10, -150], [46, -118], [-14, -190], [20, -108]].map(([a, b]) => c(x + a * q, y + b * q, 11, "#f0c83c")).join("")).join("") + [[1210, 610], [1290, 640]].map(([x, y]) => r(x, y - 78, 66, 78, "#f4ecd2", 5) + line(`M${x} ${y - 54}h66M${x} ${y - 28}h66`, "#c9a860", 4) + r(x - 6, y - 88, 78, 14, "#8a6444", 4) + r(x + 22, y - 16, 22, 6, INK, 3)).join("")) + t(has("chime", 1010, 318, 1.200));
    } else if (place === "spring") {
      s += t(rock(980, 530, 3.200, "#8b8f98") + rock(1160, 540, 2.200, "#7d828c") + p("M940 400q14 60 6 150h44q-8-90 4-150z", "#c9eef0")) + low(floor, 13) + freckles(sky.dark) + t(e(960, 566, 210, 30, "#7d8a80") + e(960, 562, 198, 25, "#5cc0c8") + line("M850 560q30-8 60 0M960 552q26-8 52 0M1040 570q26-8 52 0", "#d6f4f2", 3.500) + [600, 624, 1160, 1190, 1214].map((x, i) => line(`M${x} 590q-4-60 ${i % 2 ? 14 : -12}-110`, "#7d9c40", 6) + r(x + (i % 2 ? 9 : -17), 462, 11, 34, "#7a4a28", 5)).join("") + tree(180, 560, 1.700, "#4f8840") + tree(1330, 590, 1.500, "#4f8840")) + t(has("boat", 1040, 500, .700) + has("whistle", 618, 500, .600));
    } else if (place === "lookout") {
      s += low((x) => x < 900 ? 545 + Math.max(0, 260 - x) * .1 : 545 - (x - 900) * .1, 15) + freckles(sky.dark) + t(tree(250, 575, 1.400, "#4f8840", 34) + rock(1200, 540, 1.300) + r(1120, 280, 9, 262, "#7a5a3c", 3) + p("M1129 286q46-12 84 8-40 6-84 26z", "#e0705c") + tuft(590, 560) + tuft(980, 548) + tuft(660, 640)) + t(made.kite ? line("M1010 250Q900 380 1124 420", "#f4ecd2", 2) + has("kite", 920, 150, 1.300) : "");
    } else if (place === "commons") {
      s += t(sheds(560, 520, 1.100, "#f4ecd2", "#4a6fa8") + sheds(1190, 516, 1.300, "#f0d8c0", "#a8503c") + tree(360, 535, 1.200) + tree(1390, 540, 1.400)) + low(floor, 17) + freckles(sky.dark) + t(line("M500 330Q760 430 1130 320", "#7a5a3c", 3) + [560, 640, 720, 800, 880, 960, 1040].map((x, i) => { const y = 330 + 53 * (1 - ((x - 800) / 300) ** 2) + 2; return p(`M${x - 15} ${y}h30l-15 28z`, ["#e0705c", "#f0c83c", "#5aa0b8"][i % 3]); }).join("") + p("M960 552h330l40 34H940z", "#c39a6c") + r(940, 586, 390, 11, "#8a6444", 3) + line("M970 597v66M1300 597v66", "#8a6444", 12) + e(1040, 566, 22, 6, "#f4ecd2") + e(1150, 570, 22, 6, "#f4ecd2")) + t(has("jam", 1216, 516, .600) + has("bench", 1080, 600, 1.500));
    } else {
      s += low((x) => 520 + 5 * Math.sin(x / 90), 19, mix("#e2cf98", sky.tint, sky.by), false) + freckles(mix("#c9b478", sky.tint, sky.by)) + t(p("M1400 560Q1100 540 900 600T420 660 120 800h420q260-120 520-140t420-60z", "#5cc0c8") + line("M1180 580q30-8 60 0M880 640q30-8 60 0M620 692q30-8 60 0", "#d6f4f2", 3.500) + rock(1220, 530, 1.100) + tuft(1090, 545) + tuft(1010, 535));
    }
    return s;
  }

  /* The last picture: the water shines. */
  function glow() {
    const roll = dice(77); let s = "";
    for (let i = 0; i < 230; i++) { const x = roll() * 2560 - 660, y = 446 + roll() * (x < 540 ? 96 : 54), w = 18 + (y - 440) * .700; s += line(`M${x.toFixed(0)} ${y.toFixed(0)}q${(w / 4).toFixed(0)}-7 ${(w / 2).toFixed(0)} 0t${(w / 2).toFixed(0)} 0`, roll() > .400 ? "#4ff0e0" : "#b8fff0", (1.200 + roll() * 2.200).toFixed(1), `opacity="${(.350 + roll() * .600).toFixed(2)}"`); }
    return p("M-700 440H1980V508H640L622 550H-700z", "#20c8c8", 'opacity=".28"') + s + g(["hesper", "bram", "odile", "ines", "nerys", "ravi"].map((id, i) => g(person(id, { back: i % 2 === 0 }), `translate(${[446, 556, 846, 960, 1062, 1166][i]} ${[268, 260, 262, 254, 266, 258][i]})`)).join("")).replace(/#[0-9a-f]{6}(?![0-9a-f])/gi, (h) => mix(h, "#103058", .550));
  }

  /* Rough edges for the map, as if painted with a dry brush. */
  function rough(points, seed, by = 3.500, close = true) {
    const roll = dice(seed), out = [], n = points.length, at = (i) => close ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < (close ? n : n - 1); i++) { const [a, b, q, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], steps = Math.max(3, Math.round(Math.hypot(q[0] - b[0], q[1] - b[1]) / 5)); for (let k = 0; k < steps; k++) { const t = k / steps, f = (j) => .500 * (2 * b[j] + (q[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * q[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * q[j] + d[j]) * t ** 3); out.push(`${(f(0) + (roll() - .500) * by).toFixed(1)} ${(f(1) + (roll() - .500) * by).toFixed(1)}`); } }
    if (!close) out.push(points[n - 1].join(" ")); return `M${out.join("L")}${close ? "Z" : ""}`;
  }

  return { INK, svg, p, line, c, e, r, g, dice, phone, ICONS, MATS, MADE, animal, head, person, VIEW, foam, hand, pebble, scene, glow, rough, mix };
})();
if (typeof module === "object") module.exports = ART;
