"use strict";
/* HINDSIGHT, the metal: the silver frame, its dials, the rack of chips and the card of the chip that is in.
   Units are those of the frames of the game, 640 x 480; the page shows the strip from y 18 to y 450.
   Places, sizes and colours are measured on the median of eleven captures; the emblem, the chips and the words are our own. */
const VISOR = (() => {
  const TOP = 18, WIDE = "Hind Wide", SQUARE = "Hind Square";
  const line = (c, horizontal, stops) => { const a = stops[0][0], b = stops.at(-1)[0], g = horizontal ? c.createLinearGradient(a, 0, b, 0) : c.createLinearGradient(0, a, 0, b); for (const [at, col] of stops) g.addColorStop((at - a) / (b - a), "#" + col); return g; };
  const poly = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
  const block = (c, x, y, w, h, fill) => { c.fillStyle = fill; c.fillRect(x, y, w, h); };
  const round = (c, x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); };
  /* a word as wide and as high as in the frame */
  function word(c, text, x, y, w, cap, { font = WIDE, fill = "#fff", align = "left", bold = 0 } = {}) {
    const size = cap / (font === WIDE ? .75 : .7); c.save(); c.font = `${size}px "${font}"`; if (font === WIDE) c.wordSpacing = size * .3 + "px"; const m = c.measureText(text).width, k = w ? w / m : 1; c.translate(align === "right" ? x - m * k : align === "center" ? x - m * k / 2 : x, y); c.scale(k, 1); c.fillStyle = fill; c.textBaseline = "alphabetic"; c.fillText(text, 0, 0); if (bold) { c.strokeStyle = fill; c.lineWidth = bold; c.lineJoin = "round"; c.strokeText(text, 0, 0); } c.restore();
  }
  function engraved(c, text, x, y, w, cap) {
    word(c, text, x + 1.1, y + 1.1, w, cap, { fill: "#0e0c0a", bold: 2.4 }); word(c, text, x - .5, y - .5, w, cap, { fill: "#3a372f", bold: 2.2 });
    word(c, text, x, y, w, cap, { fill: line(c, false, [[y - cap, "e6dfc8"], [y - cap * .5, "bdb498"], [y - cap * .3, "8f8770"], [y, "b9b096"]]), bold: cap < 9 ? 1 : 1.4 });
  }
  let grain = null;
  function noise() {
    if (grain) return grain; grain = document.createElement("canvas"); grain.width = grain.height = 160; const c = grain.getContext("2d"), d = c.createImageData(160, 160); let s = 7;
    for (let i = 0; i < d.data.length; i += 4) { s = s * 16807 % 2147483647; const v = s % 256; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; } c.putImageData(d, 0, 0); return grain;
  }
  const begin = (canvas, x, y, w, h, u) => { const k = u * Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); const c = canvas.getContext("2d"); c.scale(k, k); c.translate(-x, -y); return c; };

  /* ---- the frame ---- */
  function metal(canvas, u) {
    const c = begin(canvas, 0, TOP, 640, 432, u); block(c, 0, 0, 640, 480, "#000");
    /* the dark works of the suit at the left edge */
    c.save(); poly(c, [0, 20], [14, 24], [30, 40], [41, 46], [41, 76], [33, 82], [33, 316], [42, 312], [42, 326], [30, 336], [0, 346]); c.clip(); block(c, 0, 0, 44, 350, line(c, true, [[0, "000000"], [12, "050507"], [28, "16181a"], [42, "26282a"]]));
    for (const [y0, n] of [[52, 9], [268, 8]]) for (let i = 0; i < n; i++) { block(c, 13, y0 + i * 6.4, 8, 3, "#25282c"); block(c, 23, y0 + i * 6.4 + 1, 9, 3.4, "#2f3236"); block(c, 23, y0 + i * 6.4 + 4.4, 9, 1.6, "#1a0c0c"); }
    block(c, 14, 112, 19, 36, "#1d2126"); block(c, 16, 114, 10, 9, "#33205c"); block(c, 17, 116, 7, 5, "#4b2d86"); block(c, 24, 252, 7, 7, "#46308a"); block(c, 14, 236, 17, 14, "#1f2226");
    let g = c.createRadialGradient(29, 170, 2, 24, 177, 24); g.addColorStop(0, "#5c3c3c"); g.addColorStop(.7, "#33201f"); g.addColorStop(1, "#0b0606"); c.fillStyle = g; c.beginPath(); c.ellipse(24, 177, 9.5, 23, 0, 0, 7); c.fill(); c.strokeStyle = "#15171a"; c.lineWidth = 1.4; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(14 + i * 5, 200); c.lineTo(16 + i * 4, 236); c.stroke(); }
    round(c, -6, 314, 47, 18, 8, line(c, false, [[314, "0c0e0e"], [319, "4a5252"], [324, "2c3131"], [332, "0a0a0a"]])); block(c, 0, 20, 34, 300, "rgba(0,0,0,.34)"); round(c, 32, 300, 10, 26, 5, line(c, true, [[32, "151819"], [37, "5c6666"], [42, "20272a"]])); block(c, 0, 0, 20, 350, line(c, true, [[0, "000000ff"], [20, "00000000"]])); c.restore();

    /* the lower panel: ribbed side, white lip, and the wing with the emblem at the right */
    poly(c, [464, 334], [537, 334], [534, 341], [497, 428], [488, 441], [464, 443]); c.fillStyle = line(c, false, [[334, "2c2826"], [345, "343130"], [372, "302d2d"], [420, "2a2624"], [443, "453b37"]]); c.fill(); c.strokeStyle = "#6b2b1c"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(536, 338); c.lineTo(498, 428); c.quadraticCurveTo(492, 441, 480, 443); c.stroke();
    c.save(); poly(c, [474, 385], [512, 385], [496, 428], [474, 428]); c.clip(); for (let i = 0; i < 6; i++) { round(c, 475, 386 + i * 7, 40 - i * 3.4, 5.4, 2, line(c, false, [[386 + i * 7, "0b0909"], [388.5 + i * 7, "1b1715"], [391.4 + i * 7, "423a36"]])); } c.restore();
    round(c, 52, 330, 24, 112, [0, 0, 0, 14], line(c, true, [[52, "2a0f0a"], [57, "302923"], [60, "35322f"], [62, "1a1c1c"], [65, "2d353a"], [70, "4a5e68"], [73, "16202a"]]));
    for (let i = 0; i < 13; i++) { round(c, 62, 336 + i * 6.1, 9, 4.6, 2, line(c, false, [[336 + i * 6.1, "7f959e"], [338 + i * 6.1, "42545c"], [340.6 + i * 6.1, "0a1014"]])); block(c, 55, 336 + i * 6.1, 4, 1, "#100c0a"); }
    c.beginPath(); c.moveTo(52, 410); c.lineTo(52, 428); c.quadraticCurveTo(53, 442, 68, 443); c.lineTo(480, 443); c.lineTo(466, 431); c.lineTo(72, 431); c.lineTo(72, 414); c.closePath(); c.fillStyle = line(c, false, [[410, "4e5557"], [424, "7d8686"], [431, "b9c0c4"], [432, "eceef3"], [433.6, "ebecf0"], [434.6, "cecfd1"], [435.4, "7e807d"], [438, "4a4a43"], [441, "221c16"], [443, "0a0806"]]); c.fill();
    block(c, 464, 332, 7, 100, line(c, true, [[464, "506a75"], [467, "73909c"], [468.6, "6f7d84"], [470, "494d50"], [471, "34383a"]])); poly(c, [464, 431], [471, 426], [471, 443], [464, 437]); c.fillStyle = "#8d989c"; c.fill();
    block(c, 72, 332, 392, 99, "#07070b");

    /* the upper frame: four bars, each lit from its own side */
    c.save(); c.beginPath(); c.moveTo(58, 37.4); c.lineTo(586, 37.4); c.quadraticCurveTo(598.4, 37.4, 598.4, 50); c.lineTo(598.4, 324); c.quadraticCurveTo(598, 337.6, 584, 337.8); c.lineTo(464, 337.8); c.lineTo(464, 332.5); c.lineTo(47, 333.4); c.lineTo(44, 326); c.lineTo(33.4, 316); c.lineTo(33.4, 76); c.lineTo(43.8, 72); c.lineTo(43.8, 52); c.quadraticCurveTo(44, 37.6, 58, 37.4); c.closePath(); c.clip();
    block(c, 33, 60, 32, 278, line(c, true, [[33, "0c0f10"], [36, "101111"], [42, "1d1f1e"], [47, "2e3233"], [51, "42454a"], [55, "595c65"], [58, "6d6f7c"], [60, "9091a5"], [62, "b6bad7"], [63.4, "c6caea"], [65, "c1c5e3"]]));
    for (const y of [102.5, 266]) block(c, 33, y, 31, 17, line(c, true, [[33, "040405"], [44, "08070c"], [52, "1c1b23"], [58, "414052"], [62, "56546a"], [64, "65637a"]])); for (const y of [102.5, 118.5, 266, 282]) block(c, 40, y, 24, .8, "#0b0a10");
    block(c, 33, 283, 31, 40, line(c, true, [[33, "10131300"], [48, "2f3537aa"], [56, "5f6b70"], [60, "7b8c95"], [64, "93b2c6"]]));
    poly(c, [33, 36], [600, 36], [600, 40], [576, 64], [33, 64]); c.fillStyle = line(c, false, [[37, "3a4036"], [38.4, "6a7064"], [40, "8a8b83"], [42, "7a7f77"], [44, "605f58"], [50, "4c4a44"], [56, "57483f"], [58, "6b4738"], [60, "b88571"], [61.4, "e9b9a8"], [62.6, "f8cdbf"], [64, "f2cabd"]]); c.fill();
    poly(c, [33, 36], [132, 36], [132, 58.5], [64, 58.5], [58, 64], [58, 74], [33, 80]); c.fillStyle = line(c, true, [[33, "1c1c1b"], [60, "2a2a27"], [90, "3f3d38"], [132, "5c5952"]]); c.fill(); block(c, 50, 36, 82, 2.4, line(c, true, [[50, "30332d"], [132, "7f8378"]])); poly(c, [58, 62], [62, 58.5], [132, 58.5], [132, 64], [64, 64], [64, 76], [58, 76]); c.fillStyle = line(c, true, [[56, "4b4152"], [64, "8a849c"], [100, "a99396"], [132, "c9a698"]]); c.fill(); c.strokeStyle = "#14121a"; c.lineWidth = .9; c.beginPath(); c.moveTo(34, 78); c.quadraticCurveTo(44, 78, 48, 70); c.lineTo(52, 70); c.stroke();
    poly(c, [44, 334], [64, 320], [576, 320], [600, 340], [464, 340], [464, 333]); c.fillStyle = line(c, false, [[320, "ecedee"], [321.4, "e6ebec"], [322.6, "c9d1d1"], [324, "8e938d"], [325.4, "5e615a"], [328, "474844"], [331, "443d3a"], [334, "56372d"], [336, "7d2c18"], [337.8, "3a140e"]]); c.fill(); block(c, 44, 330.4, 420, 3, line(c, false, [[330.4, "252a2400"], [332, "12150f"], [333.4, "050505"]]));
    poly(c, [576, 64], [600, 40], [600, 335], [592, 336], [576, 320]); c.fillStyle = line(c, true, [[576, "e0e6f2"], [578.6, "dae6ee"], [580.4, "c4d5d2"], [582, "a4bfaa"], [583.4, "8a987e"], [585, "66635b"], [589, "57504a"], [595, "43403d"], [598, "2c2a2a"]]); c.fill();
    round(c, 48, 304, 14, 26, 7, line(c, true, [[48, "4b5250"], [54, "9aa3a0"], [58, "c6cecd"], [62, "a3b6bf"]])); round(c, 47, 319, 27, 13, 5, line(c, false, [[319, "e2e7e8"], [323, "aab3b2"], [328, "4e534f"], [332, "181a17"]])); block(c, 63, 316, 10, 4.6, "#c9d3d8"); c.restore();
    c.strokeStyle = "#10110f"; c.lineWidth = .9; for (const [a, b] of [[72, 347.5], [361, 555]]) { c.beginPath(); c.moveTo(a, 320); c.lineTo(a, 327); c.lineTo(b, 327); c.lineTo(b, 320); c.stroke(); for (const x of [a + 13, b - 20]) block(c, x, 325, 6.5, 2, "#0b0b0a"); }
    c.strokeStyle = "#5a2415"; c.lineWidth = 1; c.beginPath(); c.moveTo(598.6, 292); c.lineTo(598.6, 322); c.quadraticCurveTo(598, 337.8, 584, 338.2); c.lineTo(474, 338.2); c.stroke();
    /* the warm plate with eight rivets */
    c.beginPath(); c.moveTo(601.5, 86); c.quadraticCurveTo(609, 186, 602.5, 288); c.lineTo(588, 276); c.lineTo(587, 230); c.lineTo(588, 96); c.closePath(); c.fillStyle = line(c, true, [[587, "76594a"], [590, "5d4838"], [595, "4f3b31"], [601, "4a372e"], [604, "33201a"], [608, "0d0604"]]); c.fill(); c.strokeStyle = "#d8b67c"; c.lineWidth = 1; c.beginPath(); c.moveTo(601.5, 86); c.lineTo(588, 96); c.lineTo(587.2, 200); c.stroke(); c.strokeStyle = "#a8522c"; c.beginPath(); c.moveTo(587.2, 200); c.lineTo(588, 276); c.lineTo(602, 288); c.stroke();
    for (let i = 0; i < 8; i++) { const y = 110.5 + i * 22.2, x = 598.5 + 1.6 * Math.sin((i + .6) / 8 * 3.14); round(c, x - 5, y - 2.6, 11.5, 6.4, 3, "#120b09"); c.fillStyle = "#b5562f"; c.fillRect(x + 1, y - 3.2, 5.6, 1.3); g = c.createRadialGradient(x - 1.2, y - .3, .3, x, y + .6, 3.2); g.addColorStop(0, "#8d8480"); g.addColorStop(1, "#2c2725"); c.fillStyle = g; c.beginPath(); c.arc(x - .6, y + .5, 2.7, 0, 7); c.fill(); }
    /* the housing of the compass and the recesses of the dials */
    poly(c, [202.6, 60], [202.6, 37], [205, 34], [214.6, 26.4], [320, 26.4], [331, 33], [333.4, 37], [333.4, 60]); c.fillStyle = line(c, true, [[202, "191712"], [208, "3a372f"], [214, "57503f"], [219, "2a241c"], [221, "4c473c"], [314, "544e42"], [317, "8d857a"], [320, "5a4238"], [326, "49332a"], [333, "2e2019"]]); c.fill(); block(c, 219, 26.4, 97, 10.6, line(c, false, [[26.4, "23221e"], [28, "48443a"], [30, "524d43"], [32.4, "34332d"], [34.4, "56594e"], [37, "587068"]])); block(c, 202.6, 59, 131, 5, line(c, false, [[59, "54402f"], [61, "86634f"], [63, "bb8f78"], [64, "cda08a"]])); c.strokeStyle = "#0a0907"; c.lineWidth = .8; for (const x of [219.4, 316.6]) { c.beginPath(); c.moveTo(x, 27); c.lineTo(x, 61); c.stroke(); }
    for (const [x, w] of [[133, 69.6], [333.6, 106]]) { round(c, x, 40, w, 20.6, 1.5, "#4b2b20"); block(c, x + 1, 41.4, w - 2, 18, "#150c36"); }
    /* the holder of the warning lamp */
    block(c, 545, 38, 5, 19, line(c, false, [[38, "2b2a2c"], [42, "777a80"], [46, "2a2a2c"], [57, "0b0a0a"]])); for (const x of [560.6, 566]) round(c, x, 36.8, 5.4, 20.6, 1, line(c, false, [[37, "1b1a1c"], [41, "5d5f66"], [45, "2a292c"], [57, "080707"]])); round(c, 594, 43, 4, 7, 2, "#3f3c3a");
    c.save(); c.globalCompositeOperation = "source-atop"; c.globalAlpha = .55; c.globalCompositeOperation = "overlay"; c.fillStyle = c.createPattern(noise(), "repeat"); c.scale(.5, .5); c.fillRect(66, 36, 1150, 860); c.restore();
    engraved(c, "YEAR", 75.5, 54.4, 50, 10); engraved(c, "CHARGE", 450, 54.6, 77.5, 9.8);
  }

  /* ---- year, compass, charge, lamp: one strip, x 130 … 600, y 34 … 62 ---- */
  const NAMES = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  function dials(canvas, u, { year, heading, charge, low }) {
    const c = begin(canvas, 130, 34, 470, 28, u), glass = (x, w) => { block(c, x, 42, w, 17, line(c, false, [[42, "21234c"], [43, "505aa8"], [44.2, "b4ccf4"], [45.6, "a4b6ea"], [47, "6a7ac6"], [49, "3a4696"], [51.6, "2c3478"], [55, "2a2c66"], [57, "4a3f78"], [58, "5345b7"], [59, "220d72"]])); };
    c.save(); c.beginPath(); c.rect(134, 42, 67.6, 17.4); c.clip(); glass(134, 68); const long = year.length > 4; word(c, year, 168, 56.6, long ? 58 : 47.5, 9.4, { fill: "#1b2f66", align: "center", bold: 2.4 }); word(c, year, 168, 56.4, long ? 58 : 47.5, 9.4, { fill: line(c, false, [[47, "7fe2f8"], [52, "5cc7ea"], [57, "46a9d6"]]), align: "center", bold: .9 }); c.restore();
    c.save(); c.beginPath(); c.rect(220, 37.4, 96, 22.6); c.clip(); block(c, 220, 37, 96, 23, line(c, false, [[37, "3953b1"], [39, "4f78d0"], [42, "3a4fb4"], [44, "222a86"], [50, "1e2076"], [55, "262a86"], [57, "4b50a4"], [59, "2f2f8c"], [60, "191658"]]));
    for (let i = 0; i < 20; i++) { block(c, 221.4 + i * 4.8, 38.4, 3.4, 3, i % 5 === 2 ? "#dff6ff" : "#8fd0fb"); block(c, 222 + i * 4.8, 55.6, 1.8, 2, i > 12 ? "#d2506a" : "#8a93d8"); } c.strokeStyle = "#5c78d8"; c.lineWidth = .5;
    for (let d = Math.ceil((heading - 42) / 7.5) * 7.5; d < heading + 42; d += 7.5) { const a = (d - heading) * Math.PI / 180, x = 268 + 77 * Math.sin(a); if (((d % 45) + 45) % 45 === 0) { const n = NAMES[((Math.round(d / 45) % 8) + 8) % 8], near = Math.max(0, 1 - Math.abs(d - heading) / 34), cap = n.length > 1 ? 6.2 + 1.6 * near : 7 + 2.8 * near; word(c, n, x, 47.6 + cap / 2, 0, cap, { fill: near > .5 ? "#a8e0fc" : "#7fb4ea", align: "center", bold: n.length > 1 ? .5 : 1.4 }); } else block(c, x - .4, ((d % 22.5) + 22.5) % 22.5 === 0 ? 44.6 : 46, .9, ((d % 22.5) + 22.5) % 22.5 === 0 ? 8 : 5, "#6fa8ec"); }
    block(c, 220, 37, 9, 23, line(c, true, [[220, "0a0a30c0"], [229, "0a0a3000"]])); block(c, 307, 37, 9, 23, line(c, true, [[307, "0a0a3000"], [316, "0a0a30c0"]])); c.restore();
    c.save(); c.beginPath(); c.rect(334.6, 42, 103.6, 17.4); c.clip(); glass(334, 105); block(c, 424, 43, 11, 5, "#b2405f"); block(c, 424, 54.4, 11, 4.6, "#9b2c62"); for (let i = 0; i < 9; i++) { block(c, 337 + i * 9.7, 44.6, 4.4, 2, "#e8f6ff"); block(c, 338 + i * 9.7, 55.6, 1.6, 2.4, "#6a63b8"); } block(c, 336, 48, 98.6, 6.2, "#1b1a58"); if (charge !== null) { const w = 98.6 * charge / 100; block(c, 434.6 - w, 48, w, 6.2, low ? line(c, false, [[48, "ff8f6a"], [51, "f0563c"], [54.2, "d8402e"]]) : line(c, false, [[48, "58bfe2"], [51, "46b0d8"], [54.2, "48b0d8"]])); if (w > 1) block(c, 434.6 - w, 48, 1, 6.2, low ? "#ffd0b8" : "#a8d8f4"); } c.restore();
    for (const [x, w, r] of [[549.6, 11, 1], [571.6, 22.6, [1, 8, 8, 1]]]) { round(c, x, 38.6, w, 14.6, r, low ? line(c, false, [[38.6, "b19292"], [41.6, "ffd9c8"], [44, "d87a62"], [47, "e24a2c"], [50.6, "ff6a3c"], [53, "ff9a60"]]) : line(c, false, [[38.6, "7f90a8"], [41.4, "c0cad6"], [44, "7f90b0"], [46, "5a7ea2"], [48.4, "3ea2d2"], [51, "38cdf6"], [53, "5edcf6"]])); if (low) { c.save(); c.shadowColor = "#ff5a30"; c.shadowBlur = 8 * u; block(c, x + 2, 49, w - 5, 2, "#ff8a5a"); c.restore(); } }
  }

  /* ---- chips: the mark, the window colour ---- */
  const TONE = { guide: ["#686800", "#a8a020"], jump: ["#805000", "#c86a1a"], map: ["#188020", "#1c8a34"], guard: ["#008050", "#109a74"], scan: ["#185080", "#1c8cc0"] };
  function bullet(c, x, y, chip, lit) {                                            /* a chip in the rack, 30 x 36 */
    const [, tone] = TONE[chip.id]; for (const s of [0, 1]) for (let i = 0; i < 4; i++) block(c, x - 2.6 + s * 31.6, y + 4 + i * 7.6, 3.2, 3.4, lit ? "#c8e21c" : "#c07a2a");
    round(c, x, y, 30, 36, 2, line(c, true, [[x, "c6c4c2"], [x + 2.4, "8b8886"], [x + 27, "75716f"], [x + 30, "3b3837"]])); block(c, x + 1, y, 28, 1.5, "#b9b6b4"); block(c, x + 1, y + 33.6, 28, 2.2, "#4a4644"); block(c, x + 3, y + 5.6, 5, 4.2, lit ? "#ffe21c" : "#e0341c"); for (let i = 0; i < 5; i++) { block(c, x + 2.6, y + 12 + i * 4.1, 6, 2.5, lit ? "#f0e818" : i % 2 ? "#a8451c" : "#e08a2a"); block(c, x + 2.6, y + 14.5 + i * 4.1, 6, 1.4, "#2a1a12"); }
    block(c, x + 10.6, y + 11.4, 17, 20, lit ? "#38d8e0" : "#3a3634"); block(c, x + 11.8, y + 12.6, 14.6, 17.6, tone); const g = c.createRadialGradient(x + 19, y + 24, 1, x + 19, y + 22, 13); g.addColorStop(0, "rgba(255,240,170,.35)"); g.addColorStop(1, "rgba(0,0,0,.3)"); c.fillStyle = g; c.fillRect(x + 11.8, y + 12.6, 14.6, 17.6); word(c, chip.mark, x + 19.1, y + 25, 0, 8, { fill: "#fff", align: "center", bold: .9 }); block(c, x + 13.4, y + 27.4, 11.4, 1, "rgba(255,255,255,.55)");
  }
  function rack(canvas, u, chips, on) {
    const c = begin(canvas, 360, 190, 196, 137, u); block(c, 362, 194, 192, 132, "#0b0a10"); const g = c.createRadialGradient(458, 262, 10, 458, 262, 130); g.addColorStop(0, "#151428"); g.addColorStop(1, "#050509"); block(c, 366, 214, 184, 96, g);
    for (const s of [0, 1]) { const x = s ? 549 : 362; block(c, x, 194, 5, 126, line(c, true, [[x, "14120f"], [x + 2.4, "6b6663"], [x + 5, "1a1816"]])); for (let i = 0; i < 17; i++) block(c, x, 216 + i * 6, 5, 1.2, "#0c0b0a"); }
    poly(c, [362, 194], [398, 194], [402, 191.6], [513, 191.6], [517, 194], [554, 194], [554, 215], [362, 215]); c.fillStyle = line(c, false, [[191.6, "9b989f"], [194, "55525a"], [198, "2b292f"], [206, "1d1a20"], [212, "3a2c31"], [215, "171318"]]); c.fill();
    for (const x of [376, 393, 516, 533]) { block(c, x, 196, 7, 18, line(c, true, [[x, "0b0a0c"], [x + 3, "5b5860"], [x + 7, "0d0c0f"]])); } for (const x of [384, 526]) block(c, x, 201, 7, 10, "#241c28"); for (const x of [368.6, 542.6]) { c.save(); c.shadowColor = "#ff3a14"; c.shadowBlur = 5 * u; block(c, x, 202, 4, 9.6, "#fb3914"); c.restore(); } for (let i = 0; i < 5; i++) block(c, 404, 199 + i * 3.1, 107, 1.3, "#4c4a50"); round(c, 408, 199, 99, 13.6, 1, "rgba(28,26,30,.75)"); engraved(c, "CHIPS", 422, 210.6, 70, 8.6);
    for (let i = 0; i < 8; i++) {
      const x = 366.4 + i % 4 * 46, y = 216 + (i >> 2) * 46, chip = chips[i], lit = chip && chip.id === on; if (lit) { c.save(); c.beginPath(); c.rect(x + .6, y, 44.6, 45.4); c.clip(); const h = c.createRadialGradient(x + 23, y + 24, 14, x + 23, y + 24, 32); h.addColorStop(0, "#8df0c8"); h.addColorStop(.45, "#0f9a9a"); h.addColorStop(1, "#062a50"); block(c, x, y, 46, 46, h); c.restore(); }
      c.strokeStyle = "#0d0f6a"; c.lineWidth = 2; if (!lit) { c.strokeRect(x + 1.6, y + 1.4, 43, 43); block(c, x + 12, y + .6, 22, 3.4, "#10128a"); } block(c, x + 18, y - .4, 10, 2, lit ? "#ff2a1a" : "#3a0a10"); c.strokeStyle = lit ? "#c0e01c" : "#5a3c1c"; c.lineWidth = lit ? 2 : 1.4; for (const s of [-1, 1]) for (const [a, b] of [[14, 3], [38, 45]]) { c.beginPath(); c.moveTo(x + 23 + s * 16, y + a); c.lineTo(x + 23 + s * 18, y + a); c.lineTo(x + 23 + s * 18, y + b); c.stroke(); } for (const s of [-1, 1]) for (const v of [20, 28]) { c.beginPath(); c.moveTo(x + 23 + s * 16, y + v); c.lineTo(x + 23 + s * 22, y + v); c.stroke(); }
      if (chip) bullet(c, x + 8, y + 6, chip, lit); else for (let k = 0; k < 7; k++) { const v = y + 10.6 + k * 3.95; block(c, x + 10.6, v, 25, 2.5, line(c, true, [[x + 10.6, "b8953a"], [x + 15, "8a6a24"], [x + 18, "3a240c"], [x + 23, "a6883c"], [x + 28, "3a240c"], [x + 32, "c0a048"], [x + 35.6, "7a5a20"]])); for (const s of [13, 20, 26, 33]) block(c, x + s, v + .5, 2, 1.4, (k + s) % 3 ? "#e0c468" : "#5a1c0c"); }
    }
    block(c, 367, 308.6, 182, 9.6, "#0a080c"); for (let i = 0; i < 30; i++) round(c, 368 + i * 6.05, 309.4, 4.4, 8, 1, line(c, true, [[368 + i * 6.05, "3a3038"], [370 + i * 6.05, "2a2028"], [372.4 + i * 6.05, "0c090c"]]));
    poly(c, [361, 319.6], [364, 317.6], [398, 317.6], [402, 319], [512, 319], [516, 317.6], [552, 317.6], [555, 319.6], [555, 327], [361, 327]); c.fillStyle = line(c, false, [[317.6, "eef2f2"], [320, "d6dcdc"], [323, "a09a98"], [327, "6a6462"]]); c.fill();
  }
  /* the card of the chip that is in, turned as in the frames; cell 95 x 95 at (365, 334) */
  function card(canvas, u, chip) {
    const c = begin(canvas, 365, 334, 95, 95, u), [, tone] = TONE[chip.id]; c.save(); c.transform(.84, .545, -.505, .97, 404.6, 337.6);
    /* 50 wide, 60 high, one corner cut */
    const shape = () => { c.beginPath(); c.moveTo(1, 1); c.lineTo(9, 0); c.lineTo(50, 3); c.lineTo(50, 60); c.lineTo(0, 60); c.lineTo(0, 2); c.closePath(); }; c.save(); c.translate(1.6, 2.4); shape(); c.fillStyle = "#06060c"; c.fill(); c.strokeStyle = "#3a3f8a"; c.lineWidth = .8; c.stroke(); c.restore();
    shape(); c.fillStyle = line(c, true, [[0, "a5a5a6"], [3, "6e6d6e"], [26, "565556"], [50, "4a494a"]]); c.fill(); c.save(); shape(); c.clip(); c.globalAlpha = .9; c.globalCompositeOperation = "overlay"; c.fillStyle = c.createPattern(noise(), "repeat"); c.fillRect(0, 0, 60, 64); c.restore(); c.strokeStyle = "#cfd0d2"; c.lineWidth = .9; c.beginPath(); c.moveTo(0, 60); c.lineTo(0, 2); c.lineTo(9, 0); c.stroke();
    block(c, 7, 5, 11, 10, "#2c1c18"); const g = c.createRadialGradient(12.4, 9.8, .5, 12.4, 9.8, 5.4); g.addColorStop(0, "#fff2e0"); g.addColorStop(.5, "#ffb08a"); g.addColorStop(1, "#9a3a20"); c.fillStyle = g; c.beginPath(); c.arc(12.4, 9.8, 4.6, 0, 7); c.fill(); for (let i = 0; i < 9; i++) { block(c, 6, 18 + i * 4.2, 12, 2.2, i % 3 ? "#6a3426" : "#83483a"); block(c, 6, 20.2 + i * 4.2, 12, 1, "#2a1712"); }
    block(c, 22, 19, 25, 34, "#17120e"); block(c, 23.4, 20.4, 22.2, 31.2, tone); const h = c.createRadialGradient(33, 40, 2, 34, 36, 22); h.addColorStop(0, "rgba(255,248,190,.5)"); h.addColorStop(1, "rgba(0,0,0,.34)"); c.fillStyle = h; c.fillRect(23.4, 20.4, 22.2, 31.2); block(c, 45.6, 20, 1, 32, "#d8d4c4"); word(c, chip.mark, 34.6, 41, 0, 13, { fill: "#f4f4f0", align: "center", bold: 1.4 }); for (let i = 0; i < 6; i++) block(c, 26 + i * 3, 46, 1.8, 2, "rgba(255,255,255,.6)"); c.restore();
  }
  return { TOP, metal, dials, rack, card, word, line, TONE, begin };
})();
