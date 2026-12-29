"use strict";
/* The drawings of WANDERLARK, in the coordinates of the frames (1600 × 900).
   The curves of the three maps were traced on the frames: seeds by hand, each point moved to the darkest line beside it, then few cubic curves
   (compare/README.md). The bird, the wordmarks, the plan of the ship and the picture in the window are the tribute's own. */
const CURVES = {
  route: { // L_007
    a: "M84 163C125 178 155 190 185 201C215 212 247 220 277 231C307 243 337 256 366 269C395 283 424 297 453 312C481 328 509 344 536 362C563 379 589 398 615 417C641 436 667 456 691 477C716 498 740 520 763 542C786 565 807 589 829 613",
    b: "M798 179C784 209 764 238 755 270C746 302 742 337 745 370C748 402 759 436 774 465C789 495 811 522 834 546C856 571 884 590 910 612",
    c: "M84 390C121 405 152 417 183 428C215 439 246 450 278 460C310 469 343 477 375 485C407 492 440 499 473 504C506 509 539 513 572 516C605 519 639 521 672 522C705 523 739 522 772 521C805 519 839 517 872 513C905 509 938 504 970 498C1003 491 1036 484 1068 475C1100 466 1132 457 1163 445C1194 434 1225 421 1255 407C1286 393 1316 378 1345 362C1374 346 1402 328 1430 310C1458 292 1485 272 1516 250",
    ship: "M1372 521C1357 492 1344 463 1326 436C1309 409 1290 383 1268 360C1247 336 1222 314 1196 296C1170 278 1141 263 1111 251C1082 240 1050 232 1019 227C987 223 954 222 923 225C891 228 859 235 829 245C799 255 769 269 743 287C716 304 691 325 670 349C648 372 630 399 614 427C599 455 587 485 578 516C569 546 566 579 560 613",
    dots: [[447, 222, 2], [346, 268, 2], [556, 358, 3], [669, 389, 2], [670, 574, 5], [761, 255, 4], [800, 202, 2], [913, 247, 2], [855, 509, 3], [800, 541, 2], [958, 537, 5], [954, 544, 2], [1045, 441, 2], [1327, 393, 5], [1465, 381, 4], [1366, 211, 2]],
  },
  tour: { // L_0026
    e: "M410 175C448 196 477 212 505 229C533 246 560 264 587 283C614 301 640 321 666 341C691 361 717 381 741 403C766 424 790 447 813 470C836 492 859 516 881 540C902 565 923 590 944 615",
    ship: "M429 369C458 383 486 399 515 411C545 423 576 433 607 442C638 451 669 459 700 466C731 472 763 478 795 482C827 487 859 491 891 494C923 497 955 499 987 499C1019 500 1051 500 1083 499C1115 498 1147 496 1179 492C1211 489 1243 484 1274 477C1306 470 1336 460 1367 451",
    g: "M637 610C672 607 705 605 738 603C771 600 804 597 838 592C871 588 904 585 938 581C971 577 1004 573 1037 568C1071 564 1104 559 1137 553C1170 547 1230 534 1280 519C1316 509 1348 499 1380 485C1426 465 1468 441 1516 412",
    dots: [[457, 223, 2], [657, 234, 4], [694, 241, 2], [931, 300, 5], [957, 328, 2], [637, 386, 2], [911, 419, 2], [922, 429, 5], [1015, 446, 2], [886, 501, 4], [572, 543, 5], [563, 542, 2], [766, 538, 2], [1093, 541, 4], [1403, 357, 5]],
  },
  atlas: { // L_0029, from the narrower panel: drawn at .93 of its size round the middle
    h: "M766 357C780 328 785 290 808 270C830 250 868 240 900 237C932 233 968 239 999 248C1031 257 1062 273 1089 292C1116 310 1143 334 1160 361C1177 389 1192 425 1190 455C1188 485 1169 522 1147 541C1124 561 1085 570 1053 573C1021 577 986 570 955 561C923 552 894 533 864 520",
    i: "M727 380C716 410 688 444 695 469C703 495 742 526 772 535C801 544 852 541 872 524C892 507 886 462 893 432",
    j: "M573 181C562 215 547 249 540 284C533 318 530 355 530 390C531 426 536 462 545 497C554 531 567 565 585 596C602 627 627 654 648 683",
    k: "M538 182C546 214 552 246 562 278C572 309 584 340 598 370C611 400 626 429 643 457C660 486 679 513 699 539C719 565 740 590 763 614C786 638 811 659 835 682",
    l: "M1013 181L866 681", m: "M20 649L702 464M888 412L1590 222", n: "M1340 183L1170 681", p: "M1183 681C1207 654 1234 630 1255 601C1276 572 1291 539 1310 500C1330 460 1346 420 1362 370",
    points: "803,351,3.2 779,354,2.7 829,356,2.8 823,356,2.0 754,360,3.2 789,358,1.4 776,359,1.9 799,361,2.8 839,363,2.5 741,364,1.0 851,367,2.5 744,368,1.8 740,370,2.0 823,371,2.8 846,373,2.9 863,378,1.5 826,380,2.1 870,384,1.7 848,390,3.3 854,394,1.8 810,396,2.1 813,401,2.0 884,403,1.8 854,403,2.0 885,408,1.6 840,411,2.1 859,413,1.9 741,414,1.8 702,418,1.4 706,418,2.1 794,418,2.3 889,418,1.5 852,419,1.7 702,422,1.1 706,432,3.1 756,431,1.7 702,433,1.5 754,436,2.0 700,437,1.3 776,437,2.2 715,441,3.3 701,440,1.1 723,446,2.1 705,446,1.9 728,450,2.4 710,456,2.0 746,458,3.5 719,465,2.8 723,469,1.6 773,470,2.9 708,474,3.1 703,473,1.1 786,473,1.6 736,476,2.0 892,476,1.1 799,478,2.0 721,481,1.9 743,483,2.2 725,484,1.5 739,484,1.5 714,487,1.6 847,488,2.0 731,488,1.7 824,488,1.7 764,494,3.1 796,493,2.0 752,494,2.4 772,493,1.5 884,494,1.8 802,494,2.0 882,497,1.1 854,528,1.1 818,535,1.4 753,536,1.8",
  },
};

/* ---------- small makers ---------- */
const el = (tag, at, inner = "") => `<${tag}${Object.entries(at).map(([k, v]) => ` ${k}="${v}"`).join("")}>${inner}</${tag}>`;
const dot = ([cx, cy, r]) => el("circle", { cx, cy, r });

/* The company's bird, in dots. Pitch and sizes of the dots are those of L_0027; the shape is ours. */
const BIRD = [[1, .46], [.92, .36], [.84, .35], [.77, .42], [.68, .44], [.6, .3], [.47, .12], [.28, 0], [.33, .16], [.35, .3], [.42, .46], [.3, .54], [.15, .56], [0, .5], [.05, .62], [0, .74], [.16, .7], [.32, .78], [.5, .86], [.66, .82], [.8, .7], [.89, .54]];
function bird(cx, cy, w, h, pitch, big) {
  const inside = (x, y) => { let c = false; for (let i = 0, j = BIRD.length - 1; i < BIRD.length; j = i++) { const [xi, yi] = BIRD[i], [xj, yj] = BIRD[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  let out = ""; const row = pitch * .87;
  for (let r = 0; r * row <= h; r++) for (let k = -1; k * pitch <= w; k++) {
    const x = k * pitch + (r % 2) * pitch / 2, y = r * row; if (!inside(x / w, y / h)) continue;
    const v = Math.min(1, Math.max(0, (y / h - .46) / .4)); out += dot([(cx - w / 2 + x).toFixed(1), (cy - h / 2 + y).toFixed(1), (big * (1 - .68 * v)).toFixed(2)]);
  }
  return out;
}

/* Two wordmarks, drawn with one pen. */
const PEN = { a: ["M18-10A8 10 0 1 0 2-10A8 10 0 1 0 18-10M18-20V0", 25], c: ["M17-17A8.5 10 0 1 0 17-3", 21], d: ["M18-10A8 10 0 1 0 2-10A8 10 0 1 0 18-10M18-34V0", 25], e: ["M2-10H18A8 10 0 1 0 16-3", 23], f: ["M14-33Q6-35 6-26V0M0-20H12", 16], i: ["M3-20V0M3-29V-28", 9], l: ["M3-34V0", 9], n: ["M3 0V-20M3-11Q5-20 11-20Q18-20 18-11V0", 24], r: ["M3 0V-20M3-10Q5-20 13-19", 15], t: ["M6-31V-7Q6 0 13-1M0-20H12", 16] };
const pen = (word) => { let x = 0; const d = [...word].map((c) => { const g = el("path", { d: PEN[c][0], transform: `translate(${x} 0)` }); x += PEN[c][1]; return g; }).join(""); return [d, x]; };
function wordmark(word, x, y, k, extra = "") {
  const [d] = pen(word), g = (c, dx) => el("g", { transform: `translate(${x + dx} ${y + dx}) scale(${k})`, fill: "none", stroke: c, "stroke-width": 5, "stroke-linecap": "round", "stroke-linejoin": "round" }, d + extra);
  return g("var(--shade)", 4 * k / 2) + g("var(--mark)", 0);
}

/* Icons, 24 × 24 round the middle. */
const ICON = {
  heat: '<path d="M-7-7A10 10 0 1 1-10 1" fill="none" stroke="var(--cut)" stroke-width="2.6"/><path d="M0-5V3" stroke="var(--cut)" stroke-width="2.4"/><circle cy="5" r="3" fill="var(--cut)"/>',
  lamp: '<path d="M0-12V-7M-5-7H5L8 5H-8Z" fill="var(--cut)" stroke="var(--cut)" stroke-width="1.6" stroke-linejoin="round"/><path d="M-3 8.5H3" stroke="var(--cut)" stroke-width="2.4"/>',
  help: '<path d="M-7-5A8 8 0 0 1 7-5ZM-7 5A8 8 0 0 0 7 5Z" fill="var(--cut)"/><circle r="1.8" fill="var(--cut)"/>',
  call: '<g transform="rotate(45)"><rect x="-4.4" y="-11" width="8.8" height="22" rx="4.4" fill="var(--cut)"/><circle r="3.2" fill="var(--on)"/></g>',
  comet: '<g fill="none" stroke="var(--on)" stroke-width="2.2" stroke-linecap="round">' + [0, 60, 120, 180, 240, 300].map((a) => `<path d="M0-4C5-6 9-3 10 3" transform="rotate(${a})"/>`).join("") + "</g>",
  veil: '<g stroke="var(--on)" stroke-width="3" stroke-linecap="round"><path d="M-9 4L-2-5M-6 9L7-8M1 8L9-3"/></g>',
  signal: '<g fill="none" stroke="var(--on)" stroke-width="2.4" stroke-linecap="round"><path d="M-10-3A14 14 0 0 1 10-3M-6.5 1.5A9 9 0 0 1 6.5 1.5"/></g><circle cy="6.5" r="2.4" fill="var(--on)"/>',
  coin: '<circle r="8" fill="none" stroke="var(--on)" stroke-width="2.4"/><path d="M4-3.5A5 5 0 1 0 4 3.5" fill="none" stroke="var(--on)" stroke-width="2.4"/>',
  window: '<circle r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M-8 2Q-3-4 1 1T8-1" fill="none" stroke="currentColor" stroke-width="2"/>',
  ship: '<path d="M-10 4L-3-7L10 0L-3 7Z M-3-7V7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  exit: '<path d="M-2-9H8V9H-2M-10 0H3M-1-4L3 0L-1 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
  bulb: '<path d="M-3 5C-3 2-6 1-6-3A6 6 0 0 1 6-3C6 1 3 2 3 5ZM-2.5 8.5H2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>',
  phone: '<g transform="rotate(45)"><rect x="-4" y="-10" width="8" height="20" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M-1.5-6H1.5M-1.5 6H1.5" stroke="currentColor" stroke-width="2"/></g>',
};
const badge = (id, cls) => `<svg class="${cls}" viewBox="-14 -14 28 28" aria-hidden="true"><circle r="13.4" fill="var(--disc)"/>${ICON[id]}</svg>`;

/* The plan of the ship: windows outside, two rows of cabins, nobody asked the inner one. Round (1084, 392) like the window. */
function plan(exits) {
  const C = [1052, 378], K = .76, at = (r, a) => `${(C[0] + r * K * 1.12 * Math.cos(a)).toFixed(1)} ${(C[1] + r * K * .98 * Math.sin(a)).toFixed(1)}`, D = Math.PI / 180, cell = (r1, r2, a, b, cls) => `<path class="${cls}" d="M${at(r1, a)}L${at(r2, a)}L${at(r2, b)}L${at(r1, b)}Z"/>`;
  let s = `<path class="hull" d="M${at(172, -48 * D)}L1272 378L${at(172, 48 * D)}M${at(150, -36 * D)}L1220 378L${at(150, 36 * D)}"/>`;
  for (let i = 0; i < 24; i++) { const a = (56 + i * 10.4) * D, b = (56 + (i + 1) * 10.4 - 1.4) * D; s += cell(140, 172, a, b, i === 13 ? "cab you" : "cab") + (exits ? "" : `<circle class="lamp" cx="${at(181, (a + b) / 2).split(" ")[0]}" cy="${at(181, (a + b) / 2).split(" ")[1]}" r="2.2"/>`); }
  for (let i = 0; i < 16; i++) { const a = (56 + i * 15.6) * D, b = (56 + (i + 1) * 15.6 - 2) * D; s += cell(98, 130, a, b, i === 8 ? "cab him" : "cab in"); }
  s += `<path class="hull" d="M${at(82, 56 * D)}L${at(82, 120 * D)}L${at(82, 180 * D)}L${at(82, 240 * D)}L${at(82, 304 * D)}"/>`;
  if (exits) for (const [n, a] of [["A", 118], ["B", 166], ["C", 242]]) { const [x, y] = at(190, a * D).split(" "); s += `<g class="door"><circle cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${+y + 5}">${n}</text></g>`; }
  return s + `<text class="tag" x="1048" y="370">VIEW DECK</text><text class="tag" x="1048" y="388">AND SHOP</text><text class="tag" x="1176" y="382">CREW</text>`;
}

/* ---------- pictures ---------- */
function rng(seed) { let s = seed; return () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, (s >>> 0) / 4294967296); }
function noise(seed) {
  const r = rng(seed), g = Float32Array.from({ length: 4096 }, r), at = (x, y) => g[(y & 63) * 64 + (x & 63)];
  const one = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  return (x, y, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * one(x, y); x = x * 2 + 17; y = y * 2 + 9; a /= 2; } return s; };
}
function pixels(w, h, f) { const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), x = c.getContext("2d"), d = x.createImageData(w, h); for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) { const [r, g, b, a = 255] = f(k, j); d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; d.data[i + 3] = a; } x.putImageData(d, 0, 0); return c; }
/* The pale ground of the panel: brighter at the left of the middle, dark at the edges, with old stains. Values sampled on L_0013. */
function ground(canvas) {
  const n = noise(5), w = canvas.width, h = canvas.height, r = rng(8), grain = Float32Array.from({ length: 997 }, r); let q = 0;
  const c = pixels(w, h, (x, y) => {
    const u = x / w, v = y / h, left = Math.exp(-((u - .27) ** 2 / .035 + (v - .5) ** 2 / .3)), edge = Math.max(0, Math.abs(u - .5) - .3) / .2, end = Math.max(0, Math.abs(v - .5) - .36) / .14;
    const k = (1 - .2 * edge ** 1.6 - .1 * end * end * (.4 + edge)) * (.93 + .16 * n(u * 9, v * 4)) + (grain[q++ % 997] - .5) * .035;
    return [(122 + 30 * left) * k, (200 + 16 * left) * k, (211 + 13 * left) * k];
  });
  canvas.getContext("2d").drawImage(c, 0, 0);
}
/* What is outside window C14: a small grey-brown cloud, far stars, and at the left a very young one. */
const YOUNG = [.253, .468];
function outside(canvas) {
  const w = canvas.width, n = noise(21), g = canvas.getContext("2d"), r = rng(3);
  g.drawImage(pixels(160, 160, (x, y) => { const u = x / 160, v = y / 160, d = n(u * 3 + 4, v * 3), k = Math.max(0, n(u * 5 + d * 3, v * 5 + d * 2, 5) - .34) * Math.exp(-((u - .42) ** 2 / .11 + (v - .5) ** 2 / .075)); return [9 + k * 230, 11 + k * 205, 24 + k * 170]; }), 0, 0, w, w);
  for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(214,226,236,${.15 + r() * .6})`; const s = .5 + r() ** 5 * 2; g.beginPath(); g.arc(r() * w, r() * w, s, 0, 7); g.fill(); }
  const [x, y] = [YOUNG[0] * w, YOUNG[1] * w], glow = g.createRadialGradient(x, y, 0, x, y, w * .13); glow.addColorStop(0, "rgba(255,226,170,.75)"); glow.addColorStop(.18, "rgba(255,186,120,.28)"); glow.addColorStop(1, "rgba(200,120,90,0)");
  g.fillStyle = glow; g.fillRect(0, 0, w, w); g.fillStyle = "#fff6e0"; g.beginPath(); g.arc(x, y, w * .009, 0, 7); g.fill();
}
/* What the window shows with the cabin lights on: curtains of colour, from lamps in the frame. */
function curtains(canvas) {
  const w = canvas.width, n = noise(77), m = noise(12), N = 170;
  const sheets = [[.3, .16, 255, 60, 170], [.46, .12, 40, 240, 190], [.64, .14, 80, 120, 255], [.74, .1, 255, 110, 200]].map(([at, amp, ...c]) => ({ at, amp, c, foot: Array.from({ length: N }, (_, x) => at + .16 * (n(x / N * 3 + at * 9, at * 7) - .47) * 3 + .12) }));
  canvas.getContext("2d").drawImage(pixels(N, N, (x, y) => {
    const u = x / N, v = y / N; let r = 26, g = 14, b = 78;
    for (const { at, amp, c, foot } of sheets) {
      const d = foot[x] - v, k = .8 * (d > 0 ? Math.exp(-d / amp / 1.6) * (.35 + 1.1 * m(u * 34 + at * 50, 1 + v * .6, 2)) : Math.exp(d * 46) * .8);
      if (k > .01) { r += c[0] * k; g += c[1] * k; b += c[2] * k; }
    }
    return [Math.min(255, r), Math.min(255, g), Math.min(255, b)];
  }), 0, 0, w, w);
}
if (typeof module !== "undefined") module.exports = { CURVES, BIRD };
