"use strict";
/* What is round the face: the monitor, the blue ring, the bridge, the console, the window and the far-away places.
   Each drawing uses the coordinates of the still it was measured on:
     monitor 300 × 245   ring 500 × 400   bridge 1080 × 720 (the still, four times larger)   window 300 × 219
     console: seven times the still, traced on the slant and put straight by one transform */
(function (root) {
  const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
  const box = (x, y, w, h, fill, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
  const poly = (points, fill, more = "") => `<polygon points="${points}" fill="${fill}" ${more}/>`;
  const ring = (x, y, r, c, w = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;

  /* ---- embossed label tape, with our own capitals on a 4 × 6 grid ---- */
  const CAPS = { A: "M0 6V2L2 0L4 2V6M0 4H4", B: "M0 0V6H3L4 5V4L3 3H0H3L4 2V1L3 0H0", C: "M4 1L3 0H1L0 1V5L1 6H3L4 5", D: "M0 0V6H2L4 4V2L2 0H0", E: "M4 0H0V6H4M0 3H3", F: "M4 0H0V6M0 3H3", G: "M4 1L3 0H1L0 1V5L1 6H4V3H2", H: "M0 0V6M4 0V6M0 3H4", I: "M2 0V6", K: "M0 0V6M4 0L0 3L4 6", L: "M0 0V6H4", M: "M0 6V0L2 3L4 0V6", N: "M0 6V0L4 6V0", O: "M1 0H3L4 1V5L3 6H1L0 5V1Z", P: "M0 6V0H3L4 1V2L3 3H0", R: "M0 6V0H3L4 1V2L3 3H0M2 3L4 6", S: "M4 1L3 0H1L0 1V2L1 3H3L4 4V5L3 6H1L0 5", T: "M0 0H4M2 0V6", U: "M0 0V5L1 6H3L4 5V0", V: "M0 0L2 6L4 0", W: "M0 0V6L2 3L4 6V0", X: "M0 0L4 6M4 0L0 6", Y: "M0 0L2 3L4 0M2 3V6", Z: "M0 0H4L0 6H4", "-": "M1 3H3", "?": "M0 1L1 0H3L4 1V2L2 3V4M2 5.6V6", " ": "" };
  function tape(text, x, y, s = 2, colour = "#15171c") { // s = size of one step of the grid
    const w = text.length * 6 * s + 4 * s; return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${10 * s}" rx="${s * .4}" fill="${colour}"/><rect width="${w}" height="${s}" fill="#fff" opacity=".12"/><g fill="none" stroke="#eceae2" stroke-width="${s * .95}" stroke-linecap="round" stroke-linejoin="round">${[...text].map((c, i) => `<path transform="translate(${(3 + i * 6) * s} ${2 * s})" d="${(CAPS[c] ?? "").replace(/[\d.]+/g, (n) => +(n * s).toFixed(2))}"/>`).join("")}</g></g>`;
  }
  const svg = (w, h, body, more = "") => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false" ${more}>${body}</svg>`;

  /* ---- S1: a dark green box in the wall; the glass goes from 37, 24 to 255, 218 ---- */
  function monitor() {
    const g = (id, stops, dir = "x2='1' y2='0'") => `<linearGradient id="${id}" ${dir}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`, down = "x2='0' y2='1'";
    const defs = `<defs>${g("m-l", [[0, "#1c2b1c"], [.06, "#0d1f10"], [.12, "#2f4035"], [.24, "#273830"], [.5, "#1c2d20"], [.62, "#0c1f0d"], [.93, "#071c08"], [1, "#010a01"]])}${g("m-r", [[0, "#0a160d"], [.1, "#102518"], [.36, "#152c1c"], [.45, "#21362a"], [.68, "#1c3021"], [.8, "#243520"], [1, "#4a5134"]])}${g("m-t", [[0, "#142412"], [.2, "#081a09"], [.33, "#011403"], [.45, "#122210"], [.62, "#223529"], [.85, "#1c3329"], [.93, "#061a0e"], [1, "#000800"]], down)}${g("m-b", [[0, "#000900"], [.1, "#051b0c"], [.35, "#031d0d"], [.62, "#072112"], [1, "#0d2718"]], down)}${g("m-w", [[0, "#1d2512"], [.5, "#141a0f"], [1, "#0c110b"]], down)}<filter id="m-s" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation=".9"/></filter><filter id="m-n" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".9 .5" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .6  0 0 0 0 .48  0 0 0 .5 -.2"/></filter></defs>`;
    let wall = box(-700, -200, 1700, 700, "url(#m-w)"); // wall panels at both sides: ours, the still ends here
    for (const x of [-560, -430, -300, -170, -52, 354, 470, 600, 730]) wall += box(x, -200, 2, 700, "#070a06") + box(x + 2, -200, 1, 700, "#3a4229", 'opacity=".5"');
    for (const y of [-60, 96, 262]) wall += box(-700, y, 660, 1.6, "#080b07") + box(344, y, 660, 1.6, "#080b07");
    for (const [x, y] of [[-44, 104], [-44, 254], [347, 104], [347, 254], [-162, 104], [462, 104]]) wall += dot(x, y, 2.2, "#0a0d08") + dot(x - .5, y - .6, 1.4, "#4b5236");
    const frame = box(2, -10, 296, 265, "#0f1c0f") + poly("4,-6 278,-6 255,24 37,24", "url(#m-t)") + poly("4,250 282,250 255,218 37,218", "url(#m-b)") + poly("4,-6 37,24 37,218 4,250", "url(#m-l)") + poly("282,-6 255,24 255,218 282,250", "url(#m-r)")
      + box(28, 16, 8.5, 210, "#061a08", 'opacity=".75"') + box(255.5, 18, 8, 207, "#0f2517", 'opacity=".8"') + box(37, 24, 218, 194, "#000") + `<rect x="36.4" y="23.4" width="219.2" height="195.2" fill="none" stroke="#010601" stroke-width="1.4"/>`
      + box(12, 59, 13, 3.4, "#5a6a58", 'opacity=".55"') + box(26, 151, 10, 1.6, "#7f8f6c", 'opacity=".6"') + box(88, -4, 1.2, 26, "#6a7a5e", 'opacity=".5"') + box(137, 8, 1.2, 9, "#6a7a5e", 'opacity=".4"');
    const wire = "M283 -6C284 40 281 96 279 130C277 162 273 184 273 200C272 214 285 212 284 203C283 194 272 197 274 207C276 218 282 221 281 229C279 238 270 229 274 226C279 223 286 236 281 246";
    return svg(300, 245, `${defs}${wall}<g filter="url(#m-s)">${frame}</g><path d="${wire}" fill="none" stroke="#0a1008" stroke-width="3.4" transform="translate(1.6 1.4)" opacity=".7"/><path d="${wire}" fill="none" stroke="#8c8658" stroke-width="1.7"/><path d="${wire}" fill="none" stroke="#cfc793" stroke-width=".6" transform="translate(-.3 -.2)"/><rect x="2" y="-10" width="296" height="265" filter="url(#m-n)" opacity=".32"/>${box(37, 24, 218, 194, "#000")}`, 'overflow="visible"');
  }

  /* ---- the face inside a lens: ellipses measured across and down the still ---- */
  function lens() {
    const e = (rx, ry, c, w, more = "") => `<ellipse cx="254" cy="194" rx="${rx}" ry="${ry}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`;
    return svg(500, 400, `<defs><filter id="r-s" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="1.1"/></filter><linearGradient id="r-a" x1=".1" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#e8d2c4"/><stop offset=".2" stop-color="#8d92d8"/><stop offset=".5" stop-color="#35308a"/><stop offset=".78" stop-color="#262b55"/><stop offset="1" stop-color="#4f4a66"/></linearGradient><linearGradient id="r-b"><stop offset="0" stop-color="#4a55a8"/><stop offset=".5" stop-color="#141c48"/><stop offset="1" stop-color="#3b437c"/></linearGradient><radialGradient id="r-c"><stop offset=".62" stop-color="#000"/><stop offset=".8" stop-color="#040c18"/><stop offset="1" stop-color="#0c1a36"/></radialGradient></defs>
      ${box(-900, -300, 2300, 1000, "#0b0f13")}<ellipse cx="254" cy="196" rx="236" ry="196" fill="#07090c"/><ellipse cx="250" cy="196" rx="230" ry="192" fill="none" stroke="#5a5f62" stroke-width="1.6" stroke-dasharray="300 1200" stroke-dashoffset="-640"/><path d="M78 52L96 44L118 46" fill="none" stroke="#8b8f90" stroke-width="5"/>
      <g filter="url(#r-s)">${e(204, 171, "url(#r-a)", 7)}${e(197, 164, "#3d3388", 5, 'opacity=".7"')}${e(189, 156, "#0c0e22", 11)}${e(186, 153, "#262c5c", 1.6)}${e(177, 143, "url(#r-b)", 12)}${e(173, 139, "#5c68b4", 1.4, 'opacity=".6"')}${e(166, 132, "#0b1534", 9)}</g><ellipse cx="254" cy="194" rx="163" ry="130" fill="url(#r-c)"/>${e(156, 122, "#1b2c5e", 2.4, 'opacity=".8"')}${e(148, 116, "#101c3c", 3)}<path d="M66 118C84 70 124 38 178 27" fill="none" stroke="#f6ece6" stroke-width="5" stroke-linecap="round" opacity=".85"/><path d="M60 150C54 190 60 240 84 282" fill="none" stroke="#c7d4ff" stroke-width="2.4" opacity=".7"/>`, 'overflow="visible"');
  }

  /* ---- S3: the bridge. The people of the still are not here, so the desk and its screen are drawn whole. ---- */
  function bridge() {
    let b = `<defs><linearGradient id="b-w" x2="0" y2="1"><stop offset="0" stop-color="#090a12"/><stop offset="1" stop-color="#15121c"/></linearGradient><linearGradient id="b-l" x2=".4" y2="1"><stop offset="0" stop-color="#a08a8f"/><stop offset=".45" stop-color="#70515f"/><stop offset="1" stop-color="#3a2a33"/></linearGradient><linearGradient id="b-r" x2=".2" y2="1"><stop offset="0" stop-color="#fdf6f4"/><stop offset="1" stop-color="#cdbcc2"/></linearGradient><linearGradient id="b-c" x2="1" y2="1"><stop offset="0" stop-color="#8d6d78"/><stop offset="1" stop-color="#4a3440"/></linearGradient><linearGradient id="b-x" x2="1" y2="1"><stop offset="0" stop-color="#1e8a84"/><stop offset="1" stop-color="#0f5a5c"/></linearGradient><linearGradient id="b-y" x2="0" y2="1"><stop offset="0" stop-color="#63bdb3"/><stop offset="1" stop-color="#2f8f88"/></linearGradient><radialGradient id="b-g"><stop offset="0" stop-color="#4c78c8"/><stop offset="1" stop-color="#16234a"/></radialGradient></defs>`;
    b += box(-500, -300, 2200, 1300, "#0a0a11") + box(0, 0, 1080, 720, "url(#b-w)") + poly("84,122 650,130 650,290 84,290", "#17131d") + poly("640,0 662,0 662,280 640,280", "#24202f") + box(660, 0, 142, 276, "#0e0f17") + box(800, 0, 232, 276, "#05060a") + box(1032, 0, 20, 300, "#2a2340") + box(1052, 0, 28, 300, "#120f1a") + box(660, 206, 372, 2, "#1c1c28");
    b += `<g transform="rotate(-5 90 14)">${tape("NIGHT WATCH ONLY", 12, 8, 1.5, "#0d0d13")}</g>`;
    /* lit cards on the slanted part of the wall */
    const line = 'stroke="#d9b48c" stroke-width="2.4" stroke-linejoin="round"';
    b += poly("118,108 163,61 228,65 181,111", "#1b1012", line) + poly("138,92 156,72 178,74 158,96", "none", 'stroke="#efe0c4" stroke-width="2.6"') + poly("190,74 212,76 200,90 178,88", "#efe0c4") + poly("207,2 239,5 208,59 172,55", "#e7c3b0") + poly("240,8 296,0 243,62 210,60", "#7c1a1c") + dot(206, 30, 9, "#b3241f") + dot(262, 25, 8, "#ffe9d2") + poly("217,92 247,66 283,69 256,107", "#2456b4") + poly("230,88 250,73 268,76 250,96", "#4f8be4");
    b += `<path d="M322 116L403 36Q410 32 414 42L451 118Z" fill="#120d12" ${line}/>` + poly("376,92 382,68 404,62 412,92", "#a5211d") + dot(394, 78, 7, "#e2543a") + ring(362, 83, 10, "#f0d6ae", 3.4) + ring(424, 84, 9, "#d8402f", 3.4) + `<path d="M338 110Q350 92 362 104Q374 90 386 104Q398 90 410 104Q424 92 436 110Z" fill="#ffe7b0"/>`;
    b += poly("444,64 575,61 611,127 507,130", "#f4ead0") + `<path d="M494 84Q512 74 528 82L520 94Q540 88 552 104M506 96L524 110L548 112M512 80L508 104M530 92Q526 112 544 118" fill="none" stroke="#1b1a18" stroke-width="5" stroke-linecap="round"/>` + poly("543,64 569,63 578,78 562,78", "#2f7f92") + poly("558,82 574,82 598,120 582,122", "#e88a4c") + dot(596, 118, 6, "#fff6e0");
    /* the row of upright panels */
    b += box(90, 146, 192, 130, "#1a1119") + box(98, 154, 52, 112, "#35212f") + box(158, 154, 60, 60, "#6b4159") + box(226, 154, 48, 112, "#4d2f48") + `<path d="M104 164h40M104 174h40M104 184h40M104 194h40M104 204h26" stroke="#8a5f86" stroke-width="4"/><path d="M166 256L188 222L210 256Z" fill="#c22f2f"/>` + dot(188, 184, 18, "#a87792") + dot(250, 180, 13, "#7d6ac0") + dot(250, 214, 9, "#4b7fd0") + poly("234,238 268,232 268,258 234,258", "#b85a5a");
    const panel = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#120d10" ${line}/>`;
    b += panel(287, 157, 45, 113) + box(293, 166, 32, 66, "#9b80c8") + `<path d="M299 172v54M306 172v54M313 172v54M320 172v54" stroke="#2b2040" stroke-width="2.6" stroke-dasharray="5 3 9 4"/>` + dot(308, 252, 13, "#5fa7b8");
    b += panel(341, 157, 79, 109) + Array.from({ length: 9 }, (_, i) => `<path d="M350 262Q${356 + i * 5} ${232 - i * 3} ${352 + i * 7} ${204 - Math.sin(i / 2.6) * 26}" stroke="#f3e8d2" stroke-width="4.4" fill="none" stroke-linecap="round"/>`).join("") + [[354, 170, 7], [372, 166, 5], [394, 172, 8], [410, 166, 5], [404, 190, 7], [388, 200, 6], [410, 212, 8]].map(([x, y, r]) => dot(x, y, r, "#f7ecd8")).join("") + ring(402, 236, 11, "#f3d8c0", 4) + dot(352, 186, 7, "#c4483a") + dot(372, 236, 5, "#5fa7b8");
    b += panel(427, 157, 48, 109) + box(433, 164, 36, 54, "#d79a70") + dot(455, 201, 6, "#a02a20") + box(433, 228, 36, 32, "#f6ead2");
    b += box(517, 160, 113, 104, "#0a0c16") + box(526, 170, 98, 82, "url(#b-g)") + box(546, 184, 34, 28, "#0e1c44") + `<path d="M550 190h26M550 198h26M550 206h26M558 186v24M568 186v24" stroke="#9fc4f4" stroke-width="2.4"/>` + poly("590,176 622,170 624,196 594,200", "#6d9ae0", 'opacity=".8"') + dot(620, 170, 6, "#f4faff") + box(526, 232, 98, 2, "#8fb2ea", 'opacity=".6"') + poly("1044,0 1080,0 1080,114 1068,113", "#1a0f10", line) + poly("1058,12 1080,12 1080,40 1066,40", "#d8703a") + poly("1068,52 1080,52 1080,98 1076,98", "#a5311f");
    /* desk */
    b += poly("324,269 1040,275 1044,290 326,282", "#8f7480") + poly("324,269 1040,275 1040,279 324,273", "#c9aebc") + poly("326,282 1044,290 1070,720 280,720", "#0d0c13") + poly("356,300 1010,302 1030,486 340,486", "#17141f") + poly("362,308 744,310 752,482 352,482", "#06060c") + poly("776,320 1002,322 1012,430 784,428", "#100e18", 'stroke="#241f30" stroke-width="3"') + [0, 1, 2, 3, 4, 5, 6].map((i) => box(800 + i * 28, 346, 16, 9, i % 3 ? "#3a3350" : "#b8483c") + box(800 + i * 28, 372, 16, 9, i % 2 ? "#3a3350" : "#5b86c8")).join("");
    /* console on the left */
    b += poly("0,415 226,440 292,462 416,600 416,720 0,720", "url(#b-l)");
    for (let r = 0; r < 9; r++) { const y = 436 + r * 33; b += poly(`0,${y} ${212 - r * 6},${y + 24 - r} ${208 - r * 6},${y + 36 - r} 0,${y + 14}`, r % 2 ? "#2a1e24" : "#c8b0b4", 'opacity=".55"'); for (let i = 0; i < 9; i++) if ((i + r) % 3) b += box(8 + i * 22 - r, y + 4 + i * 2.4, 10, 5, (i * r) % 5 ? "#efe2e0" : "#3a2830", 'opacity=".8"'); }
    b += poly("180,720 232,452 292,462 416,600 416,720", "#5a4350") + `<path d="M150 726C168 560 196 470 246 472C288 474 296 540 300 602" fill="none" stroke="#08070a" stroke-width="15"/>` + box(287, 586, 27, 24, "#1a1613") + box(287, 594, 27, 6, "#d8a63a") + box(284, 610, 34, 6, "#0c0a0c") + box(277, 656, 60, 64, "#a3888c") + `<path d="M292 612C280 636 262 640 252 660" fill="none" stroke="#0b0a0d" stroke-width="7"/>`;
    /* console on the right */
    b += poly("640,720 672,596 748,468 872,720", "url(#b-c)") + poly("746,466 792,444 836,566 828,592", "#4a3c4c") + poly("746,466 754,462 884,720 868,720", "#ddc8cc") + poly("790,442 1080,428 1080,544 832,560", "url(#b-r)");
    for (const [x, y, r] of [[854, 494, 12], [919, 494, 12], [992, 487, 15], [1058, 484, 15], [852, 542, 9], [880, 541, 9], [938, 532, 13], [1008, 526, 13], [1066, 522, 12]]) b += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.15}" fill="#29212b"/>` + dot(x - r * .3, y - r * .4, r * .25, "#d9ccd4");
    b += `<path d="M960 440L978 552M1030 436L1046 548" stroke="#c5b1ba" stroke-width="4"/>` + poly("832,560 1080,544 1080,582 822,592", "#101014") + poly("824,602 1080,586 1080,626 842,642", "#efe4ec") + Array.from({ length: 12 }, (_, i) => box(838 + i * 21, 606 - i * 1.3, 9, 9, "#2c2430") + box(836 + i * 21, 626 - i * 1.3, 13, 8, i % 4 ? "#b89c8c" : "#57404c")).join("") + poly("842,642 1080,626 1080,720 884,720", "#1d1822");
    const r = seeded(11); for (let i = 0; i < 96; i++) { const v = r(), y = 646 + v * 72, x = 862 + v * 26 + r() * (215 - v * 26), c = r(); b += box(x.toFixed(0), (y - (x - 860) * .05).toFixed(0), 6, 5, c > .93 ? "#ffe680" : c > .55 ? "#5a55c4" : c > .3 ? "#38304a" : "#806a78"); }
    b += poly("250,720 300,688 760,688 800,720", "#5a3a44");
    /* the far-away box: a teal tin, ours. The still has another box here, which is not copied. */
    b += `<ellipse cx="530" cy="704" rx="150" ry="16" fill="#000" opacity=".45"/><path d="M446 462H606L642 516H416Z" fill="url(#b-y)"/><path d="M456 466H598L620 508H438Z" fill="#cfe6de"/><path d="M416 514H642V690Q642 704 628 704H430Q416 704 416 690Z" fill="url(#b-x)"/>` + box(416, 514, 226, 5, "#8fd8cd", 'opacity=".8"') + [[428, 530], [630, 530], [428, 692], [630, 692]].map(([x, y]) => dot(x, y, 3.4, "#0b4446") + dot(x - .8, y - .8, 1.6, "#9fdcd2")).join("") + `<circle cx="529" cy="600" r="39" fill="#e9e3cf" stroke="#0c4a4c" stroke-width="5"/>` + Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1.15 - i * .13); return `<path d="M${(529 + 30 * Math.cos(a)).toFixed(1)} ${(612 - 30 * Math.sin(a)).toFixed(1)}L${(529 + 36 * Math.cos(a)).toFixed(1)} ${(612 - 36 * Math.sin(a)).toFixed(1)}" stroke="#2b2a26" stroke-width="2"/>`; }).join("") + `<g id="needle"><path d="M529 616L529 578" stroke="#b5341f" stroke-width="3.4" stroke-linecap="round"/></g>` + dot(529, 616, 5, "#2b2a26") + tape("FAR-AWAY BOX", 441, 531, 2.05) + tape("NOT HERE", 432, 668, 1.5) + tape("NOT A TOY", 536, 668, 1.5, "#8a2720");
    return svg(1080, 720, b, 'overflow="visible"');
  }

  /* ---- S4: the lights of the console, traced on the still ---- */
  const RED = 'class="red"', GREEN = 'class="green"', STRAIGHT = "matrix(1 0 -.2 1.5 0 0)";
  function fan() {
    const s = `<g ${GREEN}><path d="M100 222L346 258L344 288L98 252Z"/><path d="M228 148L472 232L464 260L222 174Z"/><path d="M190 366L620 304L640 312L560 326L380 352Z"/><path d="M560 322L640 312L500 442H428Z"/><path d="M606 330H652L692 466H640Z"/><path d="M664 320L722 318L886 500L800 478L700 372Z"/></g><g ${RED}><path class="far" d="M372 142L446 120L540 160L560 214L474 232Z"/><path d="M350 264L480 262L560 224L612 286L480 300L384 312Z"/><path d="M220 338L370 302L372 316L240 346Z"/><path d="M386 446L470 452L474 472L388 470Z"/></g><ellipse class="lamp" cx="607" cy="246" rx="62" ry="23" transform="rotate(31 607 246)"/>`;
    return svg(860, 640, `<g transform="translate(30 -120) ${STRAIGHT}">${s}</g>`);
  }
  function block() {
    const cols = Array.from({ length: 8 }, (_, i) => `<path d="M${880 + i * 48} 150h42l5 135h-42Z"/>`).join(""), dots = Array.from({ length: 18 }, (_, i) => `<rect x="${716 + (i % 3) * 38 + Math.floor(i / 3) * 5}" y="${104 + Math.floor(i / 3) * 34}" width="26" height="20"/>`).join("");
    return svg(700, 640, `<g transform="translate(-700 -120) ${STRAIGHT}"><g ${GREEN}><path d="M836 100H1214L1222 140H830Z"/><path d="M1262 98H1318L1372 300L1346 318Z"/><path d="M920 318H1284L1292 352H930Z"/><path d="M944 396H1000L1016 470H960Z"/><path d="M1006 352H1052L1078 468H1034Z"/><path d="M1108 352H1146L1168 440H1132Z"/><path d="M1212 352H1254L1282 452H1244Z"/></g><g ${RED}>${cols}<g class="far">${dots}</g></g></g>`);
  }

  /* ---- the window: stars as in the still, a few bright and most of them faint ---- */
  const STARS = (() => { const r = seeded(77), s = [[58, 23, 1], [73, 30, .8], [124, 30, .8], [244, 54, 1], [174, 78, 1], [79, 121, 1], [19, 128, 1], [207, 98, .6], [51, 148, .6], [155, 131, .7], [107, 130, .5], [255, 202, 1]]; while (s.length < 86) s.push([r() * 300, r() * 219, .12 + r() * .3]); return s; })();
  function stars(ctx, w, h, shift = 0) {
    const k = w / 300; ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h);
    for (const [x, y, a] of STARS) { const at = (((x + shift) % 300) + 300) % 300; ctx.fillStyle = `rgba(235,235,240,${a})`; ctx.fillRect(at * k, y * k, (a > .7 ? 1.8 : 1.2) * k, (a > .7 ? 1.6 : .9) * k); }
  }

  /* ---- a place on the lavender screen, dark blue letters under it as in the still ---- */
  const label = (p) => `${p.suns === 2 ? "TWO SUNS" : "ONE SUN"} · ${p.world.toUpperCase()} · ${p.ring ? "RING" : "NO RING"}`;
  function place(ctx, w, h, p, slide = 0, n = 0) {
    ctx.fillStyle = "#cbb8f6"; ctx.fillRect(0, 0, w, h); ctx.fillStyle = "rgba(255,255,255,.22)"; ctx.fillRect(0, 0, w, h * .16);
    const ink = "#232a6c"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${Math.round(h * .15)}px Teletext, monospace`;
    if (!p) { ctx.fillStyle = ink; ctx.fillText("NOWHERE IN PARTICULAR", w / 2, h * .5); return; }
    const x = w * (.5 + slide), y = h * .43, r = h * .235, circle = (cx, cy, cr, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 7); ctx.fill(); };
    const loop = (from, to) => { ctx.strokeStyle = "#7a4f9c"; ctx.lineWidth = h * .035; ctx.beginPath(); ctx.ellipse(x, y, r * 1.75, r * .42, -.22, from, to); ctx.stroke(); };
    if (p.ring) loop(Math.PI, Math.PI * 2);
    circle(x, y, r, p.world === "green" ? "#1f8f57" : "#e07a22"); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip(); ctx.fillStyle = p.world === "green" ? "#57c48a" : "#f7b25a"; for (let i = 0; i < 3; i++) ctx.fillRect(x - r, y - r * (.7 - i * .55) + (n % 3) * 3, r * (1.1 + ((n + i) % 3) * .4), r * .2); ctx.restore();
    if (p.ring) loop(0, Math.PI);
    circle(x - w * .27, h * .26, h * .1, "#fff7c8"); if (p.suns === 2) circle(x + w * .27, h * .32, h * .075, "#fff7c8");
    ctx.fillStyle = "rgba(203,184,246,.0)"; ctx.fillStyle = ink; ctx.fillText(label(p), w / 2, h * .86);
  }

  /* colour bars of the wall monitor (S1, a set photo of a later year); six stripes, own words on them */
  const BARS = ["#4d6424", "#2b6a5c", "#33693a", "#431c47", "#480c0e", "#0e1268"];
  function bars(ctx, w, h) { BARS.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(Math.floor(i * w / 6), 0, Math.ceil(w / 6) + 1, h); }); ctx.fillStyle = "#0b0b10"; ctx.fillRect(w * .1, h * .27, w * .8, h * .16); ctx.fillStyle = "#dfe2da"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${Math.round(h * .072)}px Teletext, monospace`; ctx.fillText("BACK WHEN I AM CALM", w / 2, h * .355); }

  root.SHIP = { monitor, lens, bridge, fan, block, tape, svg, stars, place, bars, label, STARS };
})(typeof window === "undefined" ? globalThis : window);
