"use strict";
/* The drawings, as SVG text. Every picture uses the pixels of its frame as units, so the
   numbers here can be read against refs/colossus/. No DOM: app.js puts them on the page. */

/* ---------- lamp letters of the sign: 5 x 7, square, flat-topped A as in the frame ---------- */
const LAMP = Object.fromEntries(`A 1f11111f111111|B 1e11111e11111e|C 1f10101010101f|D 1e11111111111e|E 1f10101e10101f|F 1f10101e101010
G 1f10101711111f|H 1111111f111111|I 04040404040404|J 0101010101111f|K 11121418141211|L 1010101010101f|M 111b1515111111|N 11191915131311
O 1f11111111111f|P 1f11111f101010|Q 1f11111115121d|R 1f11111f141211|S 1f10101f01011f|T 1f040404040404|U 1111111111111f|V 11111111110a04
W 11111115151b11|X 11110a040a1111|Y 1111110a040404|Z 1f01020408101f|0 1f11131519111f|1 040c040404040e|2 1f01011f10101f|3 1f01010f01011f
4 1111111f010101|5 1f10101f01011f|6 1f10101f11111f|7 1f010102040404|8 1f11111f11111f|9 1f11111f01011f|. 00000000000606|, 00000000060604|? 1f01010f040004
' 04040000000000|- 0000001f000000|+ 0004041f040400|= 00001f001f0000|: 00060600060600|× 00110a040a1100|◊ 00040a110a0400|! 04040404040004`
  .split(/[|\n]/).map((s) => [s[0], s.slice(2).match(/../g).map((h) => parseInt(h, 16))]));
const COLS = 22, LINES = 2; /* 12 px a letter over the 265 px of the face */

/* Lit lamps of one line of text, as [column, row]; the text is centred, as in the frame. */
function lampDots(text, line = 0, shift = 0, cols = COLS) {
  const out = [], from = Math.round((cols * 6 - text.length * 6) / 2) + shift;
  [...text].forEach((ch, i) => (LAMP[ch] ?? []).forEach((bits, r) => {
    for (let c = 0; c < 5; c++) {
      const x = from + i * 6 + c;
      if (bits >> (4 - c) & 1 && x >= 0 && x < cols * 6) out.push([x, r + line * 8.6]);
    }
  }));
  return out;
}
/* Small flat letters (clocks, plates) with the same lamps. */
const lampPath = (text, x, y, s, fat = 1.1) => lampDots(text, 0, 0, text.length)
  .map(([c, r]) => `M${(x + c * s).toFixed(1)} ${(y + r * s).toFixed(1)}h${(s * fat).toFixed(2)}v${(s * fat).toFixed(2)}h${(-s * fat).toFixed(2)}z`).join("");

/* Front face of the sign in s1_sign_room: the four corners, seen a little from the left. */
const FACE = [[306, 189.5], [562, 197.5], [557.5, 236], [309, 228]];
function onFace(c, r) {
  const u = (c + .5) / (COLS * 6), v = (r + .8) / 17.2;
  const at = (i) => (1 - v) * ((1 - u) * FACE[0][i] + u * FACE[1][i]) + v * ((1 - u) * FACE[3][i] + u * FACE[2][i]);
  return [at(0), at(1)];
}
const signPath = (dots) => dots.map(([c, r]) => {
  const [x, y] = onFace(c, r);
  return `M${(x - 1.25).toFixed(1)} ${(y - 1.2).toFixed(1)}h2.5v2.4h-2.5z`;
}).join("");

/* A repeatable shuffle, so that the pictures are always the same. */
const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const poly = (pts, fill, more = "") => `<polygon points="${pts.map((p) => p.join(",")).join(" ")}" fill="${fill}" ${more}/>`;
const at = (curve, x) => {
  let i = curve.findIndex((p) => p[0] >= x); i = i < 0 ? curve.length - 1 : Math.max(1, i);
  const [a, b] = [curve[i - 1], curve[i]];
  return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
};
const smooth = (pts) => {
  let d = `M${pts[0]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p, a, b, q] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    d += `C${(a[0] + (b[0] - p[0]) / 6).toFixed(1)},${(a[1] + (b[1] - p[1]) / 6).toFixed(1)} ${(b[0] - (q[0] - a[0]) / 6).toFixed(1)},${(b[1] - (q[1] - a[1]) / 6).toFixed(1)} ${b}`;
  }
  return d;
};
const louvres = (x, y, w, h, n, dark = "#0d0d10", light = "#8c8478") => Array.from({ length: n }, (_, i) =>
  `<rect x="${x}" y="${(y + h * i / n).toFixed(1)}" width="${w}" height="${(h / n * .62).toFixed(1)}" fill="${dark}"/><rect x="${x}" y="${(y + h * (i + .62) / n).toFixed(1)}" width="${w}" height="${(h / n * .3).toFixed(1)}" fill="${light}"/>`).join("");

/* ---------- S1. The room, after s1_sign_room ---------- */
function drawRoom() {
  const r = rng(77);
  const top = [[-5, 78], [60, 62], [100, 75], [170, 99], [260, 117], [370, 127], [480, 129], [560, 127], [650, 121], [740, 108], [790, 96], [900, 60]];
  const bot = [[-5, 108], [60, 134], [120, 154], [220, 175], [290, 186], [430, 191], [570, 189], [640, 183], [750, 171], [800, 160], [900, 128]];
  const cuts = [[8, "l", .2], [35, "l", .5], [75, "d"], [112, "d"], [148, "l", .5], [186, "l", .1], [224, "l", .7], [263, "d"], [304, "d"], [342, "l", 0], [380, "l", .6], [420, "l", .3], [462, "l", .7], [505, "l", .5], [540, "d"], [576, "d"], [616, "l", .6], [657, "l", .6], [696, "l", 1], [735, "d"], [775, "d"], [810, "l", .5], [850, "d"], [890, ""]];
  let cabinets = "", lights = "";
  cuts.slice(0, -1).forEach(([x, kind, lit], i) => {
    const X = cuts[i + 1][0], t = [at(top, x), at(top, X)], b = [at(bot, x), at(bot, X)];
    cabinets += poly([[x, t[0]], [X, t[1]], [X, b[1] + 3], [x, b[0] + 3]], kind === "d" ? "#0b090b" : "#1b1a20");
    if (kind === "l") for (let k = 1; k < 11; k++) {
      const y0 = t[0] + (b[0] - t[0]) * k / 11, y1 = t[1] + (b[1] - t[1]) * k / 11;
      cabinets += `<line x1="${x}" y1="${y0.toFixed(1)}" x2="${X}" y2="${y1.toFixed(1)}" stroke="#6d6a76" stroke-width="1.5"/>`;
      for (let c = 0; c < 9; c++) if (r() < lit * .55 && k > 3) {
        const u = (c + r() * .8) / 9.2;
        lights += `<rect x="${(x + 3 + (X - x - 6) * u).toFixed(1)}" y="${(y0 + (y1 - y0) * u - 3.4 + r() * 2).toFixed(1)}" width="${(1.4 + r() * 2.6).toFixed(1)}" height="1.9" fill="${r() < .75 ? "#ecc67c" : "#fff0c0"}" class="k${Math.floor(r() * 4)}"/>`;
      }
    }
    cabinets += `<line x1="${x}" y1="${t[0].toFixed(1)}" x2="${x}" y2="${(b[0] + 3).toFixed(1)}" stroke="#77727e" stroke-width="2.6"/>`;
  });
  const down = [[120, 66], [240, 97], [364, 113], [495, 118], [623, 110], [747, 89]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="8.5" ry="3.6" fill="#fff6e2"/><ellipse cx="${x}" cy="${y}" rx="13" ry="6" fill="#ffe9c8" opacity=".22"/>`).join("");
  /* dome: glass ribs run to a point above the picture */
  const lip = [[70, 25], [105, 33], [130, 46], [200, 71], [300, 91], [420, 104], [520, 105], [640, 97], [730, 80], [788, 57], [815, 30]];
  const glass = [[128, 12], [155, 22], [215, 46], [300, 64], [400, 74], [520, 76], [620, 71], [700, 58], [745, 42], [770, 28]];
  const ribs = [190, 245, 308, 373, 440, 503, 568, 630, 690].map((x) => `M${x},${at(glass, x).toFixed(0)}Q${(x + (440 - x) * .1).toFixed(0)},${(at(glass, x) * .5).toFixed(0)} ${(x + (440 - x) * .3).toFixed(0)},-6`).join("");
  const ring = "M175,14Q300,46 445,48T715,22M240,4Q340,24 445,25T650,8";
  const roof = "M-5,64C60,50 100,32 160,24C225,15 265,8 330,7C430,3 560,12 680,28C740,37 790,52 830,69C870,86 900,104 925,134L1021,150V-5H-5Z";
  const slots = [[334, 262, 388, 271], [400, 264, 450, 273], [462, 267, 514, 275], [530, 264, 578, 272], [590, 263, 640, 271], [652, 261, 700, 270]].map(([x, y, X, Y]) => poly([[x, y], [X, y], [X - 7, Y], [x + 7, Y]], "#d9bf92")).join("");
  const reel = (x, s) => `<ellipse cx="${x}" cy="146" rx="${s}" ry="25" fill="#b9b2b8" opacity=".55"/><ellipse cx="${x}" cy="146" rx="${s * .6}" ry="17" fill="none" stroke="#efe6ea" stroke-width="1.4" opacity=".7"/>`;
  return `<svg id="room-svg" viewBox="0 0 1021 434" role="group" aria-label="The control room: a black sign with two lines of amber lamps hangs from a column under a glass dome, over a beige output station">
  <defs>
    <linearGradient id="g-roof" x2="1"><stop stop-color="#5a5246"/><stop offset=".55" stop-color="#6a5d4c"/><stop offset="1" stop-color="#4f3f2e"/></linearGradient>
    <linearGradient id="g-lip" x2="1"><stop stop-color="#8d7b74"/><stop offset=".4" stop-color="#c9b2ad"/><stop offset="1" stop-color="#a38f86"/></linearGradient>
    <radialGradient id="g-glass" cx=".45" cy=".2" r=".7"><stop stop-color="#fff0ee"/><stop offset=".7" stop-color="#e2cbcb"/><stop offset="1" stop-color="#c3a9a8"/></radialGradient>
    <linearGradient id="g-col" x2="1"><stop stop-color="#232028"/><stop offset=".45" stop-color="#5b5260"/><stop offset="1" stop-color="#1b181f"/></linearGradient>
    <linearGradient id="g-wall" y2="1" x2="0"><stop stop-color="#6d5b43"/><stop offset=".3" stop-color="#a48e6c"/><stop offset="1" stop-color="#927d5e"/></linearGradient>
    <linearGradient id="g-face" y2="1" x2="0"><stop stop-color="#1a1417"/><stop offset="1" stop-color="#251a1d"/></linearGradient>
    <linearGradient id="g-under" y2="1" x2="0"><stop stop-color="#30241f"/><stop offset="1" stop-color="#4a3a31"/></linearGradient>
    <linearGradient id="g-left" x2="1"><stop stop-color="#6b6248"/><stop offset="1" stop-color="#7b6f55"/></linearGradient>
    <linearGradient id="g-right" x2="1"><stop stop-color="#7d684c"/><stop offset=".5" stop-color="#98835f"/><stop offset="1" stop-color="#a08c6c"/></linearGradient>
    <linearGradient id="g-para" x2="1"><stop stop-color="#5f5148"/><stop offset=".35" stop-color="#9a877c"/><stop offset=".7" stop-color="#b0a294"/><stop offset="1" stop-color="#7a695b"/></linearGradient>
    <radialGradient id="g-pool"><stop stop-color="#fff7e6" stop-opacity=".45"/><stop offset="1" stop-color="#fff7e6" stop-opacity="0"/></radialGradient>
    <filter id="f-soft"><feGaussianBlur stdDeviation=".55"/></filter>
    <filter id="f-lamp" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="2.2"/></filter>
    <clipPath id="c-glass"><path d="${smooth(glass)}V-5H128Z"/></clipPath>
  </defs>
  <g filter="url(#f-soft)">
    <rect width="1021" height="434" fill="#5a4c3e"/>
    <path d="${smooth(top)}V-5H-5Z" fill="#574b49"/>
    <path d="${smooth(top)}" fill="none" stroke="#7a6a62" stroke-width="3"/>
    <path d="${smooth(lip)}V-5H70Z" fill="url(#g-lip)"/><path d="${smooth(lip)}" fill="none" stroke="#6f5f5a" stroke-width="1.5"/>
    <path d="${smooth(glass)}V-5H128Z" fill="url(#g-glass)"/>
    <g clip-path="url(#c-glass)" fill="none" stroke="#94797a" stroke-width="2.4"><path d="${ribs}"/><path d="${ring}" stroke-width="1.6"/></g>
    <path d="${smooth(glass)}" fill="none" stroke="#7a6463" stroke-width="2"/>
    ${down}${cabinets}<g id="room-lights">${lights}</g>
    <!-- parapet of the balcony, and the ceiling of the floor below -->
    <path d="M-5,104${smooth(bot).slice(smooth(bot).indexOf("C"))}V256Q560,266 320,262L-5,262Z" fill="url(#g-para)"/>
    <path d="M300,258Q520,264 716,238V272Q520,280 300,274Z" fill="#54433a"/><path d="M196,250H320V272H196Z" fill="#54433a"/>${slots}
    <!-- back wall -->
    <rect x="196" y="271" width="524" height="71" fill="url(#g-wall)"/>
    <path d="M345,272V390M492,272V340M498,274V340M590,276V332M676,274V332" stroke="#6f5d45" stroke-width="1.3"/>
    <rect x="196" y="330" width="524" height="6" fill="#33292a"/><rect x="196" y="336" width="524" height="64" fill="#9b927c"/><rect x="196" y="398" width="110" height="36" fill="#6b4a30"/>
    <rect x="578" y="340" width="54" height="42" fill="#1a1512"/><rect x="560" y="336" width="3" height="50" fill="#4a4140"/><rect x="640" y="340" width="50" height="40" fill="#26201f"/>
    ${Array.from({ length: 70 }, () => `<rect x="${(580 + r() * 104).toFixed(0)}" y="${(342 + r() * 34).toFixed(0)}" width="3" height="2" fill="#d8a860" opacity="${(.4 + r() * .6).toFixed(1)}"/>`).join("")}
    <!-- the blind and the machine hall behind the glass -->
    <rect x="363" y="271" width="116" height="42" fill="#8e8079"/><rect x="361" y="311" width="118" height="4" fill="#dcd6da"/>
    <rect x="361" y="315" width="118" height="62" fill="#14141c"/>${Array.from({ length: 15 }, (_, i) => `<rect x="363" y="${317 + i * 4}" width="112" height="1.4" fill="#4c5064"/>`).join("")}
    <rect x="409" y="314" width="7" height="64" fill="#a7a1ac"/><rect x="358" y="377" width="122" height="7" fill="#a39b88"/>
    <!-- desks at both sides -->
    <rect x="306" y="384" width="64" height="12" fill="#857b9a"/><rect x="304" y="394" width="64" height="40" fill="#9b9079"/>${louvres(311, 402, 50, 32, 5)}
    <rect x="480" y="388" width="50" height="12" fill="#7785a2"/><rect x="478" y="399" width="118" height="35" fill="#9b9079"/>${louvres(485, 407, 40, 27, 4)}
    <rect x="574" y="372" width="142" height="12" fill="#b8ad98"/><rect x="574" y="384" width="142" height="50" fill="#8e8069"/>${louvres(640, 392, 64, 40, 6)}
    <!-- side map, where the frame has it -->
    <g id="hot-map" class="hot" role="button" tabindex="0" aria-label="Go to the wall map">${poly([[288, 252], [322, 258], [320, 330], [292, 322]], "#0b1210")}<path d="M297,268l8,4 6-6 5,7-3,9 4,8-10,3-7-6z" fill="none" stroke="#4f836a" stroke-width="1.6"/><path d="M296,300q12,6 22,3" fill="none" stroke="#648da5" stroke-width="1.8"/></g>
    <!-- foreground furniture; the people of the frame are left out -->
    ${reel(14, 15)}${reel(105, 16)}<g fill="#8f8288">${[36, 45, 54, 63, 72, 81].map((x) => `<rect x="${x}" y="143" width="5" height="26"/>`).join("")}</g>
    ${poly([[-5, 168], [118, 170], [208, 206], [120, 178], [-5, 180]], "#2a2218")}
    ${poly([[-5, 176], [118, 178], [100, 434], [-5, 434]], "url(#g-left)")}${poly([[118, 176], [209, 208], [197, 434], [100, 434]], "#8a7d62")}
    ${poly([[118, 176], [209, 208], [197, 434], [160, 434], [172, 250]], "#6e634d", 'opacity=".55"')}
    ${poly([[712, 270], [764, 256], [764, 434], [712, 434]], "#a39a92")}
    ${poly([[764, 222], [846, 200], [1021, 214], [1021, 434], [764, 434]], "url(#g-right)")}${poly([[764, 222], [846, 200], [1021, 214], [1021, 221], [848, 207], [764, 230]], "#57452f")}
    <g fill="#5e4c34"><rect x="918" y="250" width="84" height="8" rx="3" transform="rotate(5 918 250)"/><rect x="922" y="352" width="84" height="7" rx="3"/></g>
    <g fill="#c9b48e"><rect x="920" y="252" width="80" height="2" transform="rotate(5 918 250)"/><rect x="924" y="354" width="80" height="2"/></g>
    ${[[882, 176], [894, 178], [906, 180], [918, 182], [930, 185]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="18" fill="#6e6350" stroke="#2f2820" stroke-width="2"/>`).join("")}
    <path d="${roof}" fill="url(#g-roof)"/><path d="M-5,64C60,50 100,32 160,24C225,15 265,8 330,7C430,3 560,12 680,28C740,37 790,52 830,69C870,86 900,104 925,134" fill="none" stroke="#3a3128" stroke-width="2"/>
    ${[[920, 116], [945, 136], [961, 157]].map(([x, y]) => `<path d="M${x - 14},${y - 12}l14,2 8,16-12,8z" fill="#17120f"/><ellipse cx="${x + 3}" cy="${y + 3}" rx="8" ry="10" fill="#f6efdf" transform="rotate(-20 ${x} ${y})"/>`).join("")}
    <!-- column and sign -->
    ${poly([[430, 6], [452, 6], [449, 186], [424, 186]], "url(#g-col)")}
    ${poly([[273, 185], [297, 181], [301, 231], [320, 262], [312, 250]], "#3a2f31")}${poly([[569, 189], [591, 194], [556, 253], [565, 242]], "#4b4142")}
    ${poly([[300, 229], [566, 241], [554, 254], [545, 268], [430, 269], [318, 259]], "url(#g-under)")}
    ${poly([[296, 181], [566, 187], [572, 193], [566, 242], [301, 231]], "#3c3336")}${poly([[300, 184], [566, 192], [561, 239], [305, 229]], "url(#g-face)")}
    <path d="M297,181.5L566,188" stroke="#8a7f88" stroke-width="1.6"/><path d="M571,193L566,241" stroke="#94888c" stroke-width="2.2"/>
    <ellipse cx="430.500" cy="252" rx="68" ry="11.500" fill="#17100d" transform="rotate(1.700 430 252)"/>
  </g>
  <ellipse cx="430" cy="252.500" rx="63" ry="8.800" fill="#fbfcf8" transform="rotate(1.700 430 252)"/>
  <ellipse cx="430" cy="300" rx="150" ry="70" fill="url(#g-pool)" pointer-events="none"/>
  <g id="hot-sign" class="hot" role="button" tabindex="0" aria-label="Read the sign again">
    ${poly(FACE, "#0000")}<path id="sign-glow" fill="#ff8a2a" opacity=".5" filter="url(#f-lamp)"/><path id="sign-lit" fill="#f28a35"/>
  </g>
  <!-- output station -->
  <g id="hot-station" class="hot" role="button" tabindex="0" aria-label="Go to the output station">
    <g filter="url(#f-soft)">${poly([[380, 353], [417, 351], [413, 434], [377, 434]], "#a49a80")}${poly([[380, 353], [417, 351], [484, 354], [448, 353]], "#c9bfa4")}
    ${poly([[417, 352], [484, 355], [469, 434], [412, 434]], "#141213")}${poly([[419, 362], [471, 363], [467, 406], [416, 405]], "#77727a")}${poly([[423, 366], [467, 367], [464, 402], [420, 401]], "#0d0b0a")}
    ${poly([[414, 409], [467, 410], [464, 424], [412, 424]], "#3a3638")}${poly([[424, 427], [462, 428], [464, 434], [421, 434]], "#e9e4e0")}
    <path d="M388,379l5,-9 4,5 5,-10 5,14z" fill="none" stroke="#6c6452" stroke-width="2"/></g>
    <g id="room-glass" fill="#c5613c"></g>
  </g>
</svg>`;
}

/* ---------- S1. Output station, after s1_terminal_text (origin at x = 180) and s1_room_terminal ---------- */
function drawStation(id, name) {
  return `<svg id="${id}" class="station" viewBox="0 0 790 640" role="img" aria-label="Output station of ${name}">
  <defs>
    <linearGradient id="${id}-edge" x2="1"><stop stop-color="#3c3d44"/><stop offset=".5" stop-color="#b9bcc9"/><stop offset="1" stop-color="#55575f"/></linearGradient>
    <linearGradient id="${id}-trim" y2="1" x2="0"><stop stop-color="#d2d4c4"/><stop offset="1" stop-color="#a5b19f"/></linearGradient>
    <radialGradient id="${id}-tube" cx=".5" cy=".45" r=".62"><stop stop-color="#201b17"/><stop offset=".75" stop-color="#161311"/><stop offset="1" stop-color="#0c0a08"/></radialGradient>
    <linearGradient id="${id}-corner" x2="1" y2="1"><stop stop-color="#17181c"/><stop offset=".5" stop-color="#8f94a4"/><stop offset="1" stop-color="#23242a"/></linearGradient>
    <filter id="${id}-soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation=".8"/></filter>
    <clipPath id="${id}-clip"><path d="M172,265C172,150 205,120 362,120S552,150 552,265S520,412 362,412S172,380 172,265Z"/></clipPath>
  </defs>
  <path d="M26,8H760Q783,10 778,34L690,640H52L8,34Q6,9 26,8Z" fill="url(#${id}-trim)"/>
  <path d="M34,18H752Q770,20 767,38L680,640H62L19,38Q19,19 34,18Z" fill="#4b4e58"/>
  <path d="M44,20H712L706,300L664,640H76L40,300Z" fill="#0b0b0a"/>
  <path d="M56,30H700L694,100H60Z" fill="#100f0d"/>
  <!-- grips -->
  ${[[97, 250], [659, 246]].map(([x, y]) => `<rect x="${x - 4}" y="${y}" width="9" height="97" rx="4" fill="#26272c"/><rect x="${x - 2}" y="${y + 2}" width="4" height="92" rx="2" fill="#d6dbe4"/><path d="M${x - 50},${y - 4}h42M${x - 50},${y + 98}h42" stroke="#1d1e20" stroke-width="2"/>`).join("")}
  <!-- frame of the tube -->
  <path d="M138,107H617V462H138Z" fill="#24262d"/><path d="M138,107H617" stroke="#4d5060" stroke-width="5"/><rect x="138" y="110" width="12" height="350" fill="url(#${id}-edge)"/><rect x="149" y="118" width="3.500" height="330" fill="#eef1f8"/><rect x="600" y="112" width="15" height="348" fill="url(#${id}-edge)"/><path d="M138,460H617" stroke="#686b78" stroke-width="6"/>
  <path d="M158,120H596V440Q596,450 586,450H168Q158,450 158,440Z" fill="#060505"/>
  <path d="M160,316C166,372 196,410 236,440H172Q160,440 160,428Z" fill="url(#${id}-corner)"/><path d="M572,280C566,350 530,400 492,440H560Q572,440 572,428Z" fill="url(#${id}-corner)"/>
  <path d="M172,265C172,150 205,120 362,120S552,150 552,265S520,412 362,412S172,380 172,265Z" fill="url(#${id}-tube)"/>
  <g clip-path="url(#${id}-clip)"><g id="${id}-text" class="glass-text" filter="url(#${id}-soft)"></g></g>
  <!-- printer: the shape of s1_room_terminal and s1_stations, under the glass -->
  <path d="M128,486H626L650,520L640,566H110L104,520Z" fill="#1d1e21"/><path d="M130,488H624L632,500H122Z" fill="#53555c"/><rect x="150" y="500" width="454" height="13" rx="6" fill="#0a0a0b"/>
  <g><path d="M206,506H552L566,640H190Z" fill="#e8e9ea"/><path d="M206,506H552L554,522H204Z" fill="#aeb1b8"/>
  ${Array.from({ length: 6 }, (_, i) => `<path d="M${203 - i * 2.2},${534 + i * 20}H${555 + i * 2}" stroke="#cfd8d3" stroke-width="7"/>`).join("")}
  <g id="${id}-paper" class="paper"></g></g>
  <rect x="92" y="404" width="12" height="96" rx="4" fill="#9ea3ae"/><rect x="89" y="400" width="18" height="16" rx="3" fill="#d8dbe2"/><circle cx="98" cy="502" r="11" fill="#c4c8d0"/><circle cx="98" cy="502" r="5" fill="#33353b"/>
</svg>`;
}

/* ---------- S2. Wall map ---------- */
const PLACES = { A: ["CRAG", 742, 778, -112, 6], B: ["R1", 1040, 658, 14, 30], H: ["R2", 397, 583, -46, 8], I: ["R3", 975, 386, 16, -12], Z: ["R4", 1443, 533, 12, 28], X: ["SHOAL", 973, 178, -112, 6], L: ["SHOAL W", 641, 227, -60, -16] };
const ROCK = [1235, 584];
function drawMap() {
  const grid = MAP.rings.map((r) => `<circle cx="780" cy="400" r="${r}"/>`).join("") + Array.from({ length: 24 }, (_, k) => {
    const c = Math.cos(k * Math.PI / 12), s = Math.sin(k * Math.PI / 12);
    return `<path d="M${(780 + 18 * c).toFixed(1)},${(400 + 18 * s).toFixed(1)}L${(780 + 1000 * c).toFixed(0)},${(400 + 1000 * s).toFixed(0)}"/>`;
  }).join("");
  const missiles = MAP.missiles.map(([x, y]) => `<path d="M${x - 6},${y + 9}l3,-7v-6l3,-6 3,6v6l3,7h-4v-4h-4v4z"/>`).join("");
  const dots = MAP.dots.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4"/><rect x="${i % 3 ? x + 9 : x - 33}" y="${y - 1.5}" width="24" height="3" opacity=".55"/>`).join("");
  const tube = Object.entries(MAP.tubes).map(([k, d]) => `<path id="tube-${k}" class="tube" d="${d}"/>`).join("");
  const label = Object.values(PLACES).map(([n, x, y, dx, dy]) => `<text x="${x + dx}" y="${y + dy}">${n}</text>`).join("");
  const relay = ["I", "Z", "H"].map((k) => {
    const [n, x, y] = PLACES[k];
    return `<g id="relay-${k}" class="relay" role="button" tabindex="0" aria-pressed="false" aria-label="Relay ${n}"><circle cx="${x}" cy="${y}" r="36" fill="#0000"/><circle class="halo" cx="${x}" cy="${y}" r="13"/><path class="shut" d="M${x - 9},${y - 9}l18,18m0,-18l-18,18"/></g>`;
  }).join("");
  const clock = [168, 366, 567, 777, 987, 1191, 1395].map((x, i) => `<path id="clock-${i}" data-x="${x}" transform="translate(${x - 31} ${[54, 46, 43, 40, 42, 46, 54][i]})"/>`).join("");
  return `<svg id="map-svg" viewBox="0 0 1560 880" role="group" aria-label="Wall map seen from the pole, with the roads between the two machines as blue tubes">
  <defs><filter id="f-neon" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter><filter id="f-map"><feGaussianBlur stdDeviation=".7"/></filter>
  <radialGradient id="g-haze" cx="1240" cy="150" r="230" gradientUnits="userSpaceOnUse"><stop stop-color="#6b665e" stop-opacity=".42"/><stop offset="1" stop-color="#6b665e" stop-opacity="0"/></radialGradient></defs>
  <rect width="1560" height="880" fill="#030505"/><rect width="1560" height="880" fill="url(#g-haze)"/>
  <g filter="url(#f-map)"><g fill="none" stroke="#6d6b6b" stroke-width="2.8">${grid}</g>
  <path d="${MAP.coast}" fill="none" stroke="#4f836a" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>
  <g fill="#a8331f">${missiles}</g><g fill="#e9e4d8">${dots}</g></g>
  <circle cx="780" cy="400" r="18" fill="#050505" stroke="#77747a" stroke-width="4"/>
  <g filter="url(#f-neon)" class="neon-halo" id="tubes-halo">${tube.replace(/id="tube-/g, 'id="halo-')}</g><g class="neon" id="tubes">${tube}</g>
  <g class="places">${label}</g>
  <g id="strike" hidden><path d="M742,778Q900,560 ${ROCK}" /><path d="M973,178Q1190,300 ${ROCK}"/><circle cx="${ROCK[0]}" cy="${ROCK[1]}" r="26"/><text x="${ROCK[0] - 74}" y="${ROCK[1] + 58}">EMPTY ROCK</text></g>
  ${relay}
  <rect y="0" width="1560" height="30" fill="#0c0808"/><g fill="#e0b058">${clock}</g><path id="clock-z" fill="#dcdcdc" transform="translate(742 68)"/>
  <path d="M0,0H34L18,880H0Z" fill="#33343f"/><path d="M0,0H18L8,880H0Z" fill="#4a4b5a"/>
</svg>`;
}

/* ---------- S3. What the camera sees, after s3_view_room and s3_view_circle ---------- */
/* Own letters in the spirit of the figures on cheques: thin strokes with one heavy part. */
const CHEQUE = {
  0: "M1,1H8V14H1ZM6,9h1.4v5H6z", 1: "M2,1H5V14M1,14H9M4,8h1.4v6H4z", 2: "M1,1H8V7H1V14H8M0,8h1.4v6H0z", 4: "M1,1V8H8M6,1V14M5,8h1.4v6H5z", 9: "M8,8H1V1H8V14M6,8h1.4v6H6z",
  C: "M8,1H1V14H8M0,7h1.4v7H0z", E: "M8,1H1V14H8M1,7H6M0,7h1.4v7H0z", K: "M1,1V14M8,1L2,7L8,14M0,1h1.4v6H0z", L: "M1,1V14H8M0,8h1.4v6H0z", M: "M1,14V1H8V14M4.500,1V9M0,1h1.4v6H0z", N: "M1,14V1H8V14M6,7h1.4v7H6z",
  O: "M1,1H8V14H1ZM0,7h1.4v7H0z", Y: "M1,1L4.500,8L8,1M4.500,8V14M0,1h1.4v5H0z", P: "M1,14V1H8V7H1M6,1h1.4v6H6z", S: "M8,1H1V7H8V14H1M6,8h1.4v6H6z", U: "M1,1V14H8V1M6,1h1.4v7H6z", V: "M1,1V10L4.500,14L8,10V1M0,1h1.4v7H0z",
  a: "M1,5H8V14H1V9H8", c: "M8,5H1V14H8", i: "M4,5V14M4,1V2", l: "M3,1V14H6", n: "M1,14V5H8V14", o: "M1,5H8V14H1Z", r: "M1,14V5H7", s: "M8,5H1V9H8V14H1", t: "M3,1V14H8M0,5H7", x: "M1,5L8,14M8,5L1,14",
  "(": "M6,0Q1,7 6,16", ")": "M2,0Q7,7 2,16", "[": "M7,0H2V16H7", "]": "M1,0H6V16H1", ":": "M3,5h2v2H3zM3,11h2v2H3z", " ": "",
};
const cheque = (text, x, y, s = 1.18) => `<g transform="translate(${x} ${y}) scale(${s})">${[...text].map((ch, i) => `<path transform="translate(${i * 11.4} 0)" d="${CHEQUE[ch]}"/>`).join("")}</g>`;
/* Things under the eye: [x, y, radius of the circle that frames it]. */
const SPOTS = { notebook: [232, 158, 62], chair: [468, 220, 74], phone: [905, 196, 62], stations: [520, 330, 150], floor: [240, 360, 110] };
function drawEye() {
  const desk = (pts, panel, more = "") => poly(pts, "#8f8174") + poly(panel, "#a29383", 'stroke="#2a221c" stroke-width="2.5"') + more;
  const vents = (a, b, c, d, n) => { /* slats inside a leaning quad a-b-c-d */
    let s = poly([a, b, c, d], "#15161a");
    for (let i = 0; i < n; i++) { const v = (i + .7) / n, p = (m, q) => [(m[0] + (q[0] - m[0]) * v).toFixed(1), (m[1] + (q[1] - m[1]) * v).toFixed(1)]; s += `<path d="M${p(a, d)}L${p(b, c)}" stroke="#5a5a62" stroke-width="2.4"/>`; }
    return s;
  };
  const keys = (x, y, w, h, tilt) => `<g transform="translate(${x} ${y}) skewY(${tilt})"><rect width="${w}" height="${h}" fill="#4d5a70"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${3 + i * w / 5}" y="3" width="${w / 5 - 6}" height="${h - 9}" fill="#26334a"/><rect x="${7 + i * w / 5}" y="${7 + i % 2 * 5}" width="4" height="3" fill="#ffd9a0"/>`).join("")}<rect y="${h - 4}" width="${w}" height="4" fill="#e6dfe0"/></g>`;
  const station = (o) => o;
  const scene = `
    <rect width="1021" height="434" fill="#4a3c31"/><ellipse cx="510" cy="330" rx="420" ry="170" fill="#574639"/>
    <!-- back of the room -->
    <rect width="1021" height="104" fill="#231c18"/>${vents([0, 60], [62, 38], [72, 130], [0, 150], 7)}<path d="M64,34L176,22L186,118L74,130Z" fill="#15110f"/>
    ${Array.from({ length: 34 }, (_, i) => `<rect x="${78 + (i * 37) % 100}" y="${40 + (i * 23) % 76}" width="${5 + i % 4 * 3}" height="3" fill="${["#c4562c", "#dd8a3c", "#8fa0b8"][i % 3]}"/>`).join("")}
    ${vents([184, 24], [244, 40], [306, 110], [196, 124], 9)}<rect x="306" y="94" width="122" height="24" fill="#a69a88" stroke="#2c2420" stroke-width="2"/><path d="M368,94v24" stroke="#2c2420" stroke-width="2"/>
    ${poly([[430, 94], [614, 94], [606, 232], [436, 232]], "#6b5d58")}<path d="M519,96V230M434,180Q520,190 606,180M434,196Q520,206 606,196M434,214Q520,224 606,214" stroke="#43372f" stroke-width="3" fill="none"/><ellipse cx="520" cy="130" rx="70" ry="36" fill="#9c8d84" opacity=".5"/>
    <rect x="614" y="96" width="126" height="22" fill="#a69a88" stroke="#2c2420" stroke-width="2"/><rect x="742" y="100" width="54" height="36" fill="#14100c"/>${Array.from({ length: 40 }, (_, i) => `<circle cx="${745 + (i * 17) % 49}" cy="${103 + (i * 11) % 31}" r="1.500" fill="#e8bd74"/>`).join("")}
    ${poly([[796, 100], [1021, 160], [1021, 210], [796, 150]], "#94877a")}${poly([[893, 54], [926, 66], [924, 122], [890, 110]], "#b1a59c")}${poly([[932, 66], [984, 88], [980, 142], [928, 124]], "#b1a59c")}<circle cx="908" cy="80" r="7" fill="#1c2a3c"/><circle cx="956" cy="96" r="8" fill="#1c2a3c"/>
    ${poly([[222, 8], [850, 8], [842, 60], [796, 96], [290, 94], [238, 56]], "#0b0c0b")}<path d="M224,12H850" stroke="#6a666e" stroke-width="5"/>
    <!-- the ring of desks -->
    ${desk([[0, 238], [96, 190], [150, 206], [160, 306], [84, 362], [0, 320]], [[2, 250], [70, 268], [80, 354], [2, 316]])}${vents([84, 272], [146, 246], [154, 302], [92, 352], 9)}${keys(56, 236, 76, 32, -20)}
    ${desk([[96, 188], [340, 126], [344, 156], [342, 252], [160, 314], [152, 208]], [[154, 210], [338, 156], [342, 246], [164, 308]])}<rect x="162" y="211" width="18" height="6" fill="#1c1613" transform="rotate(-17 162 211)"/>
    ${desk([[334, 130], [430, 118], [434, 160], [434, 240], [346, 252]], [[340, 170], [432, 158], [432, 236], [346, 248]])}${vents([348, 176], [430, 170], [430, 234], [350, 244], 8)}${keys(340, 146, 92, 22, -4)}
    ${desk([[614, 122], [712, 130], [700, 166], [688, 258], [604, 236]], [[606, 172], [694, 182], [686, 254], [606, 234]])}${vents([608, 178], [692, 188], [684, 254], [606, 234], 8)}${keys(610, 142, 88, 24, 5)}
    ${desk([[712, 130], [960, 200], [890, 232], [866, 336], [688, 262], [700, 166]], [[702, 168], [882, 232], [864, 328], [690, 260]])}<rect x="706" y="178" width="18" height="6" fill="#1c1613" transform="rotate(16 706 178)"/>
    ${desk([[900, 230], [1021, 262], [1021, 380], [936, 400], [868, 340]], [[960, 296], [1021, 282], [1021, 376], [940, 396]])}${vents([884, 264], [950, 300], [934, 392], [872, 336], 9)}${keys(896, 230, 78, 32, 24)}
    <!-- things: papers, notebook, telephone, a chair -->
    ${poly([[184, 168], [262, 148], [310, 146], [200, 180]], "#d8d0c8")}<g><path d="M206,160L236,151L258,157L228,168Z" fill="#f4efe2"/><path d="M232,152.500L243,162.500" stroke="#7d7264" stroke-width="1.500"/><path d="M214,160l12,-4M217,163l12,-4M241,157l9,-2M239,161l9,-2.500" stroke="#544a80" stroke-width="1.200"/></g>
    <g fill="#d9cfc4"><rect x="886" y="192" width="36" height="12" rx="4"/><path d="M880,190q22,-14 48,2l-4,5q-20,-10 -40,-2z"/></g><path d="M922,200q18,10 26,-2" stroke="#d9cfc4" stroke-width="2" fill="none"/>
    <path d="M438,214q26,-22 58,0l4,30q-34,16 -66,0z" fill="#5c5a63"/><path d="M432,238q34,18 72,0l-4,22q-32,12 -64,0z" fill="#46444c"/><path d="M468,262v16M446,280h44" stroke="#2a282c" stroke-width="5"/>
    ${poly([[762, 124], [790, 134], [780, 158], [744, 150]], "#6d6f78")}${poly([[650, 118], [690, 122], [684, 138], [648, 134]], "#cdc4ba")}<path d="M412,112v14M768,146v14" stroke="#1a1616" stroke-width="3"/>
    <!-- the two stations, from behind and above -->
    ${station(poly([[354, 292], [466, 272], [546, 330], [430, 360]], "#a98c74") + poly([[354, 292], [430, 360], [424, 434], [358, 434]], "#93856f") + poly([[430, 360], [546, 330], [528, 434], [424, 434]], "#17191d") + poly([[440, 366], [512, 346], [504, 400], [434, 414]], "#6f6a78") + `<path d="M446,374L500,360M445,384L499,370M443,394L498,380" stroke="#a3614c" stroke-width="4"/>`)}
    ${station(poly([[508, 262], [592, 230], [682, 288], [584, 316]], "#b2937f") + poly([[508, 262], [584, 316], [566, 434], [530, 434], [546, 330]], "#8d7f6a") + poly([[584, 316], [682, 288], [660, 350], [648, 434], [566, 434]], "#17191d") + poly([[590, 318], [648, 302], [644, 344], [582, 360]], "#4c4a56") + poly([[590, 402], [636, 384], [644, 400], [640, 434], [600, 434]], "#dfe0e2"))}
    <path d="M438,342L508,320L512,326L442,349ZM598,294L656,274L660,280L602,301Z" fill="#17120f"/>`;
  const lines = `<g fill="none" stroke-width="4.200"><path d="M518,17V75M522,345V405M522,426V434"/><circle cx="518" cy="7" r="9"/><circle cx="522" cy="416" r="9"/>
    <path d="M73,0V62M97,0V100M120,0V133" stroke-width="3.400"/><path d="M73,6H120M73,16H120M0,105H28M0,173H26M0,341H28M1007,62H1021M970,369H1021M962,216H1010" stroke-width="2.800"/><path d="M0,209H115M960,211H1021" stroke-width="4.200"/><path d="M104,197V221M110,199V219" stroke-width="2.600"/>
    <path d="M231,0V32M783,368V434" stroke-width="4"/><path d="M230,381V434" stroke-width="6"/><path d="M200,434V399L222,434V399" stroke-width="5"/><path d="M36,399V434M43,399V434M88,399V434M97,399V434M112,399V434" stroke-width="3"/><path d="M48,399V434M105,399V434M162,399V434" stroke-width="5"/><path d="M0,396H18V434M1021,2H1015V24M0,24H12V2" stroke-width="4"/></g>
    <circle cx="231" cy="34" r="4.500" stroke="none"/><circle cx="783" cy="366" r="5" stroke="none"/>
    <g fill="none" stroke-width="2.600">${cheque("PNL:4", 141, 1)}${cheque("U:09", 246, 1)}${cheque("coast", 537, -4)}${cheque("[EYE]004", 811, 3)}<g transform="translate(101 64) rotate(-90)">${cheque("xo", 0, 0, 1)}</g>${cheque("(rain)", 30, 96, 1)}${cheque("SEC :1010", 33, 371, 1.13)}${cheque("SPK:OK:", 926, 407)}${cheque("a", 2, 412, .9)}</g>`;
  const spots = Object.entries(SPOTS).map(([k, [x, y, r]]) => `<circle id="spot-${k}" class="spot" cx="${x}" cy="${y}" r="${Math.min(r, 70)}" role="button" tabindex="0" aria-label="Look at: ${THINGS[k].name}"/>`).join("");
  return `<svg id="eye-svg" viewBox="0 0 1021 434" role="group" aria-label="The room through the machine's camera: white marks over the picture, and a blue veil with one clear circle">
  <defs><mask id="m-veil"><rect width="1021" height="434" fill="#fff"/><ellipse id="eye-hole" cx="515" cy="217" rx="214" ry="192" fill="#000"/></mask>
  <filter id="f-eye"><feGaussianBlur stdDeviation=".6"/></filter><filter id="f-ink" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.6"/></filter></defs>
  <g filter="url(#f-eye)">${scene}</g>
  <g mask="url(#m-veil)" class="veil"><rect width="1021" height="434" fill="#6277e6"/><rect width="1021" height="434" fill="#1c2c84" class="wash"/></g>
  <g stroke="#7fd8c0" fill="#7fd8c0" opacity=".55" filter="url(#f-ink)">${lines}</g><g stroke="#f2fdf6" fill="#f2fdf6" stroke-linecap="square">${lines}</g>
  ${spots}</svg>`;
}

/* ---------- S4. Loudspeaker, after s4_speaker ---------- */
function drawVoice() {
  const s = (d) => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${(230 + x / 3).toFixed(1)},${(90 + y / 3).toFixed(1)}`); /* measured on a crop at 3x */
  const G1 = s("M150,300C240,280 330,300 420,325C480,342 560,360 598,372C626,382 632,410 622,440C600,540 520,680 440,755C420,775 395,782 370,778C250,730 135,600 136,420C137,370 140,330 150,300Z");
  const G2 = s("M888,350C840,358 790,372 755,385C735,392 728,405 731,430C738,520 730,640 690,752C800,700 890,580 892,430C892,400 890,370 888,350Z");
  return `<svg id="voice-svg" viewBox="0 0 1021 434" role="img" aria-label="A steel sphere with two perforated grilles on a thin post, in the control room">
  <defs>
    <radialGradient id="g-ball" cx=".5" cy=".42" r=".62"><stop stop-color="#7d767b"/><stop offset=".5" stop-color="#625b60"/><stop offset=".84" stop-color="#3c3539"/><stop offset="1" stop-color="#9a8772"/></radialGradient>
    <radialGradient id="g-hi"><stop stop-color="#fffeff"/><stop offset=".35" stop-color="#eee8f2"/><stop offset="1" stop-color="#b2a7b8" stop-opacity="0"/></radialGradient>
    <radialGradient id="g-hi2"><stop stop-color="#e9d7bd"/><stop offset="1" stop-color="#b9a48c" stop-opacity="0"/></radialGradient>
    <linearGradient id="g-band" y2="1" x2="0"><stop stop-color="#c9b6a0" stop-opacity="0"/><stop offset="1" stop-color="#c5ab85" stop-opacity=".8"/></linearGradient>
    <linearGradient id="g-post" x2="1"><stop stop-color="#554d58"/><stop offset=".3" stop-color="#a79fae"/><stop offset=".55" stop-color="#3b343a"/><stop offset=".8" stop-color="#d9d0d8"/><stop offset="1" stop-color="#5a5158"/></linearGradient>
    <linearGradient id="g-hall" y2="1" x2="0"><stop stop-color="#54432f"/><stop offset="1" stop-color="#6a573f"/></linearGradient>
    <pattern id="p-hex" width="5.8" height="7.6" patternUnits="userSpaceOnUse" patternTransform="rotate(6)"><rect width="5.8" height="7.6" fill="#8b8490"/><ellipse cx="1.450" cy="1.900" rx="2.250" ry="1.650" fill="#0a0809"/><ellipse cx="4.350" cy="5.700" rx="2.250" ry="1.650" fill="#0a0809"/><ellipse cx="7.250" cy="1.900" rx="2.250" ry="1.650" fill="#0a0809"/><ellipse cx="-1.450" cy="5.700" rx="2.250" ry="1.650" fill="#0a0809"/></pattern>
    <radialGradient id="g-grille" cx=".62" cy=".4" r=".75"><stop stop-color="#000" stop-opacity=".25"/><stop offset=".6" stop-color="#000" stop-opacity=".1"/><stop offset="1" stop-color="#cfc6d4" stop-opacity=".35"/></radialGradient>
    <filter id="f-far"><feGaussianBlur stdDeviation="3"/></filter>
  </defs>
  <g filter="url(#f-far)"><rect width="1021" height="434" fill="#2b201b"/>
    <path d="M0,70Q280,150 560,120T1021,20V160Q700,215 400,205T0,160Z" fill="#493d3f"/><path d="M0,0H1010L990,52L560,116L270,126L0,40Z" fill="#050506"/><path d="M130,-6Q360,72 640,-6Z" fill="#f2cfa8"/>
    <path d="M0,166Q400,214 1021,150V186Q400,250 0,206Z" fill="#2a1e19"/>${[[-20, 200, 60], [100, 212, 90], [580, 213, 100], [700, 208, 110], [820, 200, 110], [940, 188, 90]].map(([x, y, w]) => poly([[x, y], [x + w, y - 3], [x + w - 6, y + 22], [x + 6, y + 28]], "#927d6b")).join("")}
    <rect y="240" width="752" height="120" fill="url(#g-hall)"/><path d="M175,240V360M625,246V356" stroke="#3a2d20" stroke-width="4"/><path d="M752,240H1021V434H752Z" fill="#3b2d24"/>${[772, 800, 826, 850].map((x) => `<rect x="${x}" y="262" width="11" height="172" fill="#6b5a4b"/>`).join("")}
    ${[[898, 246, 38], [916, 272, 30], [930, 296, 24], [940, 314, 20]].map(([x, y, w]) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="9" fill="#ffe9cf"/>`).join("")}<rect x="900" y="330" width="121" height="84" fill="#b4c0e6"/><path d="M944,330v84M986,330v84M900,372h121" stroke="#4a4358" stroke-width="5"/>
    <rect y="352" width="720" height="82" fill="#191b28"/><rect x="528" y="376" width="180" height="58" fill="#77695d"/>${Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 71) % 330 + 200}" cy="${372 + (i * 29) % 56}" r="4" fill="#d9a066" opacity=".55"/>`).join("")}<circle cx="1006" cy="256" r="5" fill="#e0301c"/>
  </g>
  <g><path d="M84,352L348,376V434H80Z" fill="#0b0909" stroke="#4d453d" stroke-width="3"/><path id="plate" fill="#a89a88" transform="translate(108 372) rotate(5) scale(1 1.150)" d="${lampPath("CRAG", 0, 0, 6)}"/></g>
  <rect x="377" y="352" width="41" height="82" fill="url(#g-post)"/><path d="M380,352q18,10 38,0v8q-20,8 -40,0z" fill="#c9bfca"/>
  <ellipse cx="401" cy="232" rx="126" ry="125" fill="url(#g-ball)"/><ellipse cx="341" cy="172" rx="52" ry="36" fill="url(#g-hi)"/><ellipse cx="466" cy="178" rx="36" ry="34" fill="url(#g-hi2)"/><ellipse cx="456" cy="212" rx="30" ry="36" fill="url(#g-hi2)" opacity=".7"/>
  <path d="M438,230Q440,270 424,304T392,352Q420,362 450,346Q472,300 470,232Z" fill="url(#g-band)"/>
  <g id="grille"><path d="${G1}" fill="url(#p-hex)"/><path d="${G2}" fill="url(#p-hex)"/></g><path d="${G1}" fill="url(#g-grille)" stroke="#c0b7bf" stroke-width="2"/><path d="${G2}" fill="url(#g-grille)" stroke="#c0b7bf" stroke-width="2"/>
  </svg>`;
}

/* ---------- S5. Lamp panel, after s5_lamps (origin at 270,70) ---------- */
const CAPS = ["w", "w", "r", "r", "g", "y", "y", "", "y", "r", "", "o", ""];
const HUE = { w: "#f2c79c", r: "#ee4a14", g: "#0c7a5c", y: "#ffdf9c", o: "#f4731c", "": "#97877a" };
const HUE_OFF = { w: "#7b6a59", r: "#6a2c1a", g: "#173c31", y: "#82745a", o: "#6e3c1c", "": "#80746a" };
function drawLamps() {
  const row = (n, y) => {
    let s = `<g id="switch-${n}" class="switch" role="switch" tabindex="0" aria-checked="false" aria-label="${n ? "Line back" : "Line out"}"><rect x="38" y="${y + 14}" width="36" height="50" fill="#0000"/><path d="M34,${y + 24}l14,-6v36l-14,10z" fill="#6b5c50" opacity=".5"/><rect x="47" y="${y + 21}" width="18.500" height="35" fill="#8f2f1c"/><rect x="50" y="${y + 24}" width="12.500" height="29" fill="#3a0f0a"/><rect class="flip" x="50.500" y="${y + 33}" width="11.500" height="10" fill="#f0dcd8"/></g>`;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) s += `<ellipse class="white w${(r * 5 + c * 3 + n) % 4}" cx="${77 + c * 13}" cy="${y + 14.500 + r * 9.700}" rx="3.300" ry="2.900"/>`;
    for (let i = 0; i < 7; i++) s += `<path d="M${74 + i * 13},${y + 53}l-34,24" stroke="#6f6054" stroke-width="3" opacity=".45"/><circle cx="${74 + i * 13}" cy="${y + 52}" r="3.600" fill="#5b5148"/><circle cx="${73.500 + i * 13}" cy="${y + 50.800}" r="1.800" fill="#93877b"/>`;
    s += [140, 153].map((x) => `<path d="M${x},${y + 28}l-26,16" stroke="#6f6054" stroke-width="3" opacity=".45"/><path d="M${x - 3},${y + 30}l3,-13 3,13z" fill="#2b2521"/>`).join("");
    s += `<path d="M86,${y + 5}h46M140,${y + 5}h16M140,${y + 8}h16" stroke="#7b6d62" stroke-width="1.500" stroke-dasharray="4 2"/>`;
    s += `<rect x="177" y="${y + 17}" width="231" height="22" fill="#d6c8bb"/><rect x="177" y="${y + 38}" width="231" height="19" fill="#ddd5cd"/><path d="M177,${y + 18}h231M177,${y + 37}h231" stroke="#201a17" stroke-width="1.600"/>`;
    CAPS.forEach((c, i) => { s += `<rect id="cap-${n}-${i}" class="cap" data-hue="${c}" x="${180 + i * 17.400}" y="${y + 20}" width="15.600" height="14.500" fill="${HUE[c]}"/><rect id="key-${n}-${i}" class="key" x="${180 + i * 17.400}" y="${y + 41}" width="15.600" height="13" fill="#0a0a0c"/>`; });
    return s;
  };
  return `<svg id="lamps-svg" viewBox="0 0 440 250" role="group" aria-label="Lamp panel of the line: two red switches, white lamps and two rows of coloured lamps">
  <defs><linearGradient id="g-metal" x2="1" y2="1"><stop stop-color="#b8a597"/><stop offset="1" stop-color="#a89584"/></linearGradient><filter id="f-cap" x="-5%" y="-60%" width="110%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>
  <rect width="440" height="250" fill="url(#g-metal)"/><path d="M0,0H16L14,190L6,250H0Z" fill="#6f645e"/><path d="M230,0V67" stroke="#8d7c6f" stroke-width="1.500"/><path d="M14,67H440M14,143H440" stroke="#8a796c" stroke-width="1.600"/><path d="M15,68V221H440" fill="none" stroke="#4e4139" stroke-width="2.400"/>
  <path d="M440,8L336,82H440ZM336,82L262,138L160,228L96,250H440V82Z" fill="#6a5745" opacity=".42"/>
  <rect x="77" y="21" width="59" height="14" fill="#191614"/><path fill="#e8e0d6" d="${lampPath("CRAG LINE", 81, 25, .78)}"/>
  <g filter="url(#f-cap)" opacity=".5"><rect id="cap-glow-0" x="180" y="88" width="226" height="13" fill="#ffb060"/><rect id="cap-glow-1" x="180" y="164" width="226" height="13" fill="#ffb060"/></g>
  ${row(0, 67)}${row(1, 143.500)}
  <circle cx="20" cy="72" r="3" fill="#cfc2b6" stroke="#5a4d44"/><circle cx="19" cy="216" r="3" fill="#cfc2b6" stroke="#5a4d44"/>
  </svg>`;
}

if (typeof module !== "undefined") module.exports = { LAMP, COLS, lampDots, signPath, FACE };
