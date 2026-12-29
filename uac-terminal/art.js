"use strict";
/* Everything that is drawn: SVG text, no DOM. The shapes are the tribute's own; places and sizes follow the frames. */
(() => {
  const f = (n) => +n.toFixed(1), rad = (d) => d * Math.PI / 180;
  const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const svg = (w, h, inside, cls = "", more = "") => `<svg class="${cls}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false" ${more}>${inside}</svg>`;
  const polar = (cx, cy, r, a) => `${f(cx + r * Math.cos(rad(a)))} ${f(cy + r * Math.sin(rad(a)))}`;
  const arc = (cx, cy, r, a, b) => `M${polar(cx, cy, r, a)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${polar(cx, cy, r, b)}`;
  const line = (d, c, w = 1, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`;
  const box = (x, y, w, h, c, more = "") => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${c}" ${more}/>`;

  /* The mark of the station: two leaves of a sluice gate closed against the water. In a box of 40 x 40. */
  const LOGO = "M2 6H12L20 19V33L2 15ZM38 6H28L20 19V33L38 15ZM2 21L20 39L38 21V27L20 45L2 27Z";
  const logo = (cls = "") => svg(40, 46, `<path d="${LOGO}" fill="currentColor"/>`, cls);

  /* ---------- the relay, in the 1200 x 620 of the corrected frame ---------- */
  function relayBack() {
    const cx = 576, cy = 306; let s = `<defs><radialGradient id="rb" cx=".48" cy=".6" r=".7"><stop offset="0" stop-color="#0e1e22"/><stop offset=".6" stop-color="#081013"/><stop offset="1" stop-color="#050809"/></radialGradient><filter id="soft"><feGaussianBlur stdDeviation="7"/></filter></defs>${box(0, 0, 1200, 620, "url(#rb)")}`;
    let g = ""; for (let x = 24; x < 1200; x += 30) g += `M${x} 82V620`; for (let y = 96; y < 620; y += 30) g += `M56 ${y}H1200`; s += line(g, "#4a7474", 1, 'opacity=".13"');
    g = ""; for (let x = 84; x < 1200; x += 90) for (let y = 126; y < 620; y += 90) g += `M${x - 5} ${y}h10M${x} ${y - 5}v10`; s += line(g, "#70d8c8", 1, 'opacity=".4"');
    s += `<g opacity=".32"><g transform="translate(${cx - 245} 48) scale(12.2)"><path d="${LOGO}" fill="#35595f" opacity=".5"/></g><circle cx="${cx}" cy="${cy + 18}" r="102" fill="#4d8288" opacity=".55"/></g>`;
    s += `<g opacity=".62">${line(arc(cx, cy, 306, 28, 152), "#2c4f54", 24)}${line(arc(cx, cy, 306, 200, 334), "#2c4f54", 12, 'opacity=".6"')}${line(arc(cx, cy, 290, 0, 359.9), "#5d8f94", 2)}${line(arc(cx, cy, 322, 120, 215) + arc(cx, cy, 322, 325, 420), "#5d8f94", 2)}`;
    s += line(arc(cx, cy, 306, 32, 62) + arc(cx, cy, 306, 118, 148), "#6da3a6", 14, 'opacity=".75"') + line(arc(cx, cy, 306, 168, 184) + arc(cx, cy, 306, -4, 12), "#6da3a6", 10, 'opacity=".5"');
    for (const [a, b] of [[8, 26], [154, 172]]) s += line(arc(cx, cy, 282, a, b), "#b8dcdc", 16, 'stroke-dasharray="4 5"');
    s += line(arc(cx, cy, 392, 150, 210) + arc(cx, cy, 392, -30, 30), "#5d8f94", 2, 'opacity=".7"') + line(arc(cx, cy, 384, 172, 196) + arc(cx, cy, 384, -16, 8), "#8fbcbc", 9, 'stroke-dasharray="1.5 6"') + line(arc(cx, cy, 470, 160, 200) + arc(cx, cy, 470, -20, 20), "#5d8f94", 1.5, 'opacity=".5"') + line(arc(cx, cy, 480, 24, 32) + arc(cx, cy, 480, 148, 156), "#8fbcbc", 8, 'stroke-dasharray="2 9" opacity=".7"');
    s += line("M342 478L214 578M810 478L938 578M330 498l24 -28M822 498l-24 -28", "#a9cfd0", 1.6) + "</g>";
    for (const [x, y, r] of [[560, 530, 15], [386, 218, 24], [975, 215, 22], [868, 520, 16]]) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#c8c8a0" opacity=".2" filter="url(#soft)"/>`;
    s += `<path d="M0 0H482L451 35H0Z" fill="#2f6c74"/><path d="M0 0H482L451 35H0Z" fill="none" stroke="#4a8f94" stroke-width="1.5"/><path d="M336 14h24l-12 12ZM796 14h24l-12 12Z" fill="#7fb4b6"/>`;
    s += line("M47.500 35V620M55.500 35V620M0 81H1200", "#8fb4b8", 1.8) + box(4, 344, 38, 120, "#1f474e") ;
    for (let i = 0; i < 6; i++) { const y = 90 + i * 39.4; s += `<path d="M6 ${y}H42V${y + 14}L28 ${y + 34}H6Z" fill="#17343a"/>${line(`M8 ${y + 2}H42`, "#6fd0c4", 4)}<path d="M28 ${y + 16}h13v6h-9z" fill="#c8402c"/>`; }
    s += `<path d="M6 326H41V340H12Z" fill="#8ff0e0"/><path d="M14 342H38V347H16Z" fill="#c8402c"/><path d="M68 91H87V99H58ZM58 102H87V107H58Z" fill="#3f9c90"/><path d="M50 95h4" stroke="#6fd0c4" stroke-width="3"/>`;
    s += line("M976 68H1072", "#c4dcdc", 1.5) + line("M1080 68H1198", "#c4e8ee", 6) + `<path d="M1094 74h4v5h-4zM1102 74h4v5h-4zM1110 74h4v5h-4z" fill="#c4dcdc"/>`;
    return s;
  }
  /* The out-of-focus lamp behind the glass. */
  const lampBand = () => { let s = ""; for (const [x, w] of [[292, 208], [510, 222], [742, 248]]) s += `<rect x="${x}" y="88" width="${w}" height="37" rx="12" fill="#cc8644"/>`; return `<g filter="url(#soft)" opacity=".78">${s}</g>`; };

  function alertFrame() {
    const r = seeded(77); let s = `<defs><linearGradient id="ab" x1="0" x2="1"><stop offset="0" stop-color="#7a2408"/><stop offset=".5" stop-color="#b8480f"/><stop offset="1" stop-color="#7a2408"/></linearGradient></defs>` + `<path d="M176 128H1062L1046 156H192Z" fill="url(#ab)"/>`;
    for (let i = 0; i < 62; i++) { const x = 190 + r() * 850, w = 1 + r() * 5; s += box(x, 129, w, 26, r() < .3 ? "#f8d068" : "#f86424", `opacity="${f(.25 + r() * .6)}"`); }
    const side = (bars) => { let b = box(62, 128, 24, 204, "#4a2a22") + `<path d="M86 132H164L192 160V300L162 332H86Z" fill="#3a1c14"/>`;
      for (let i = 0; i < 5; i++) { const y = 133 + i * 40.4, in0 = i === 0 ? 162 : 188, in1 = i === 4 ? 160 : 188; b += `<path d="M86 ${f(y)}H${in0}L${i === 0 ? 188 : in1} ${f(y + (i === 0 ? 26 : 30))}V${f(y + 30)}H86Z" fill="#cf8a72"/>` + line(`M86 ${f(y + 15)}H${i === 0 || i === 4 ? 168 : 186}`, "#a86450", 30, 'stroke-dasharray="1 2.4" opacity=".55"'); for (const [x, w, c] of bars[i]) b += box(x, y, w, 30, c); }
      return b + `<path d="M162 134L192 163V172L150 142Z" fill="#c8482c"/><path d="M162 330L192 299V288L150 322Z" fill="#c8482c"/><path d="M149 163L188 196V268L149 300V284L172 262V202L149 180Z" fill="#f8a83c"/><path d="M178 202V260" stroke="#f86424" stroke-width="3"/>` + line("M66 140h5M66 164h5M66 188h5M66 212h5M66 236h5M66 260h5M66 284h5M66 308h5", "#c8a090", 1.2); };
    const L = [[[120, 7, "#f8a83c"]], [[118, 5, "#f86424"], [127, 3, "#e83c28"]], [[96, 6, "#e83c28"], [119, 8, "#f86424"]], [[115, 12, "#e83c28"]], [[118, 6, "#f86424"]]];
    const R = [[[120, 7, "#f8a83c"]], [[116, 5, "#f8a83c"], [124, 3, "#f86424"]], [[118, 6, "#f86424"], [98, 5, "#e83c28"]], [[117, 11, "#e83c28"]], [[118, 8, "#f8743c"]]];
    return s + side(L) + `<g transform="translate(1219 0) scale(-1 1)">${side(R)}</g>`;
  }
  const alertFoot = () => box(58, 346, 1142, 44, "#17292c", 'opacity=".75"') + `<path d="M84 348H132V384H84Z" fill="#1f5450"/>${line("M84 349H132", "#6fd0c4", 3)}${line("M122 358h8v18h-8zM86 356v24", "#a8e0d8", 1.6)}<path d="M138 348H151L147 362H138Z" fill="#4fc4b8"/>` + `<g opacity=".55"><path d="M1086 350H1136V382H1086Z" fill="#163a3a"/>${line("M1086 382H1136M1090 352h8v20h-8z", "#4a9c94", 2)}<path d="M1071 382V374L1081 370V382Z" fill="#4fc4b8"/></g>`
    + `<path d="M78 508H312L286 538H78Z" fill="#7fb0ac"/><path d="M78 508H440L425 512Q414 520 398 536L372 566H78ZM82 540H350L388 512H312L286 538H82ZM82 542V562H344L364 542Z" fill="#8fc0bc" fill-rule="evenodd"/>${box(82, 541, 264, 21, "#0c1718")}${line("M438 508H600", "#a8d8d4", 2.5)}${line("M616 494A14 14 0 1 0 616 522", "#a8d8d4", 4)}`;

  const meter = (n) => { const r = seeded(n * 91 + 7); let s = `<rect x=".5" y=".5" width="161" height="63" fill="#10282a" stroke="#4a7474"/>`; for (let x = 2; x < 158; x += 3) { const mid = x > 58 && x < 100; if (r() < (mid ? .22 : .85)) s += box(x, 2, r() < .3 ? 6 : 3, mid ? 58 : 14 + r() * 46, "#c8f4f0"); } return s; };

  /* ---------- the map: contour lines of an invented land, joined into paths ---------- */
  const W = 1048, H = 409, STEP = 4; let land = null;
  function height(x, y) {
    const hash = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7 + 9.2) * 43758.5453; return n - Math.floor(n); }, sm = (t) => t * t * (3 - 2 * t);
    const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
    let h = -.06 + .17 * Math.sin(x / 150 + 1.1) + (y - 230) / 640, a = .5, k = 1 / 120; for (let o = 0; o < 5; o++) { h += (noise(x * k + o * 17, y * k) - .5) * a; a *= .6; k *= 2.15; }
    for (const [cx, cy, r, up] of [[235, 215, 74, .55], [232, 210, 17, .8], [128, 122, 15, 1], [300, 250, 34, .5], [952, 112, 34, .5], [952, 112, 12, .6]]) { const d = Math.hypot(x - cx, y - cy) / r; h += up * Math.exp(-d * d); }
    h += .34 * Math.exp(-(((x - 790) / 120) ** 2) - ((y - 172) / 62) ** 2);   /* the headland where the west gallery lies */
    for (const [cx, cy, r] of [[748, 338, 82], [420, 372, 44]]) { const d = Math.hypot(x - cx, (y - cy) * 1.25) / r; h += .75 * Math.exp(-((d - .95) ** 2) * 9) - .35 * Math.exp(-d * d * 3); }   /* two craters: a rim and a floor */
    return h;
  }
  function contours() {
    if (land) return land;
    const nx = W / STEP + 1 | 0, ny = H / STEP + 1 | 0, grid = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) grid[j * nx + i] = height(i * STEP, j * STEP);
    const trace = (level) => {
      const next = new Map(), add = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) next.has(p) ? next.get(p).push(q) : next.set(p, [q]); }, at = new Map();
      const cut = (i, j, di, dj) => { const a = grid[j * nx + i], b = grid[(j + dj) * nx + i + di], t = (level - a) / (b - a), key = i * 4 + j * nx * 4 + dj; at.set(key, `${f((i + di * t) * STEP)} ${f((j + dj * t) * STEP)}`); return key; };
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = grid[j * nx + i] > level, b = grid[j * nx + i + 1] > level, c = grid[(j + 1) * nx + i + 1] > level, d = grid[(j + 1) * nx + i] > level, p = [];
        if (a !== b) p.push(cut(i, j, 1, 0)); if (b !== c) p.push(cut(i + 1, j, 0, 1)); if (c !== d) p.push(cut(i, j + 1, 1, 0)); if (d !== a) p.push(cut(i, j, 0, 1));
        for (let k = 0; k + 1 < p.length; k += 2) add(p[k], p[k + 1]);
      }
      let path = ""; const walk = (from) => { let p = from, n = 0, s = ""; while (p !== undefined) { s += (n++ ? "L" : "M") + at.get(p); const q = next.get(p)?.pop(); if (q !== undefined) { const back = next.get(q); back.splice(back.indexOf(p), 1); } p = q; } if (n > 1) path += s; };
      for (const [p, q] of next) if (q.length === 1) walk(p); for (const [p, q] of next) while (q.length) walk(p);
      return path;
    };
    return land = { coast: trace(.12), low: trace(-.14), high: [.56, .8, 1.04].map(trace) };
  }
  const MARK = { x: 781, y: 161 };   /* the dead post, in the box of the map */
  const map = () => { const c = contours(), p = (d, w, more = "") => `<path d="${d}" fill="none" stroke="#8fd4ff" stroke-width="${w}" vector-effect="non-scaling-stroke" ${more}/>`;
    return `<g class="glow">${p(c.coast, 6, 'opacity=".3"')}${p(c.coast, 2.6)}${p(c.low, 2.1, 'stroke-dasharray="7 5" opacity=".85"')}${c.high.map((d) => p(d, 3)).join("")}</g>`; };

  /* ---------- pictures of the outside cameras, own drawings ---------- */
  const sky = (id, a, b, c) => `<defs><linearGradient id="${id}" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>`;
  function yard() {
    const r = seeded(31); let s = sky("yk", "#c99a28", "#b0541c", "#5a1e0a") + box(0, 0, 1048, 409, "url(#yk)");
    let far = "M0 170"; for (let x = 0; x <= 1048; x += 38) far += `L${x} ${f(120 + r() * 70 + (x > 300 && x < 520 ? 30 : 0))}`; s += `<path d="${far}V409H0Z" fill="#9a4c1a" opacity=".6"/>`;
    s += `<g fill="#6b2a10"><path d="M168 60h12l7 150h-26zM172 40h4v22h-4zM560 96h40v120h-40zM552 90h56v10h-56z"/><rect x="380" y="150" width="96" height="70" rx="34"/><rect x="484" y="162" width="74" height="60" rx="30"/><path d="M640 84h250v24H640zM660 108l24 120h-14l-20-120zM860 108l-24 120h14l20-120zM700 60h90v26h-90zM730 30h10v32h-10zM910 120h138v16H910zM930 136h12v110h-12zM1000 136h12v110h-12z"/></g>`;
    s += `<g fill="none" stroke="#7a3414" stroke-width="7"><path d="M0 205C120 180 240 232 380 200M476 190H660M890 180C960 170 1000 200 1048 190"/></g><path d="M0 236L240 216L520 238L800 214L1048 238V409H0Z" fill="#5e210c"/><g fill="#431606"><path d="M330 250h210l30 46H300zM600 236h150v60H600zM780 260h200l20 60H760z"/></g>`;
    let girder = ""; for (let i = 0; i < 6; i++) girder += `M${i * 44} ${300 + i * 9}L${i * 44 + 22} ${362 + i * 4}L${i * 44 + 44} ${309 + i * 9}`; s += `<path d="M0 292L268 350V362L0 304ZM0 352L268 380V392L0 366Z" fill="#2a0f06"/>${line(girder, "#2a0f06", 7)}`;
    for (let i = 0; i < 26; i++) s += box(r() * 1000, 270 + r() * 120, 20 + r() * 70, 2 + r() * 5, r() < .5 ? "#8a3a14" : "#330f05", 'opacity=".7"');
    return s + `<circle cx="296" cy="346" r="24" fill="#ffd890" opacity=".35"/><circle cx="296" cy="346" r="9" fill="#fff4d0"/>` + box(0, 0, 1048, 409, "url(#yk)", 'opacity=".22"');
  }
  /* The west gallery in orange lines: a round pump well and the pipes that fan out of it. 323 x 313. */
  const galleryPlan = () => { const r = seeded(9); let d = "", e = ""; for (const k of [92, 84, 62, 55, 48]) { d += "M"; for (let i = 0; i <= 16; i++) d += (i ? "L" : "") + polar(228, 190, k + (i % 2 ? 3 : 0), i * 22.5); } for (let i = 0; i < 26; i++) { const a = 120 + r() * 130, n = 14 + r() * 34, m = n + 8 + r() * 34; e += `M${polar(72, 158, n, a - 90)}L${polar(72, 158, m, a - 90)}`; } return line(d, "#f88820", 2) + line(e, "#ffb020", 6) + line("M104 158H136M104 170H138M104 146H140", "#ffb020", 4) + line("M20 60v26M36 66v18M54 58v30", "#ffb020", 9); };
  function mastCam() {
    let lat = ""; for (let i = 0; i < 9; i++) lat += `M${150 + i * 2.4} ${188 - i * 18}L${198 - i * 2.4} ${170 - i * 18}M${198 - i * 2.4} ${188 - i * 18}L${150 + i * 2.4} ${170 - i * 18}`;
    return sky("mk", "#e8c070", "#e0ac68", "#a85c24") + box(0, 0, 346, 196, "url(#mk)") + `<path d="M0 160L90 140L190 158L346 128V196H0Z" fill="#7a3a16"/>${line(lat, "#3a1a0c", 4)}${line("M148 194L170 22M200 194L178 22", "#3a1a0c", 6)}<g fill="#3a1a0c"><path d="M120 18h108v10H120zM112 36l52-14v26z"/><path d="M226 30l60 20-8 8-56-18z"/><path d="M96 168h160v28H96z"/><path d="M262 110h84v86h-84z" opacity=".8"/></g>${line("M176 26C250 60 236 110 292 178M176 26C120 70 70 90 0 96", "#3a1a0c", 2.5)}<circle cx="292" cy="178" r="5" fill="#ff5038"/>`;
  }
  /* The mast in lines, with its broken feeder. In the place of the drawing at the left of the frame: 268 x 345. */
  const schematic = () => { let d = "M104 330H180V304H104ZM112 304V282H172V304M120 282L136 60H148L164 282M96 60H188M96 60V48H188V60M142 48V6M136 6H148"; for (let i = 0; i < 7; i++) { const y = 278 - i * 31, k = i * 2.25; d += `M${f(120 + k)} ${y}L${f(162 - k)} ${y - 31}M${f(164 - k)} ${y}L${f(122 + k)} ${y - 31}M${f(121 + k)} ${y - 15}H${f(163 - k)}`; }
    return line(d, "#c4ecf0", 1.8) + line("M188 54L250 26L262 54L250 82ZM96 54L34 34L12 62L34 78ZM142 252A22 22 0 1 1 141.900 252M142 262A12 12 0 1 1 141.900 262M142 274", "#c4ecf0", 1.8) + line("M164 240C210 236 226 262 224 300M224 316C224 330 236 332 262 332", "#c4ecf0", 1.8) + line("M212 300l24 16M236 300l-24 16", "#f85454", 3); };
  const gaugeMarks = ["M12 20h16M20 12v16", "M11 14h18M11 20h18M11 26h18", "M13 13h5v5h-5zM22 13h5v5h-5zM13 22h5v5h-5zM22 22h5v5h-5z", "M12 12h16v16h-16z"];

  /* ---------- the case of the relay and the wall behind it, 1600 x 900 ---------- */
  const caseShape = "M150 90L1524 98Q1588 104 1589 170L1583 780Q1582 842 1524 846L240 856Q190 854 186 804L180 634L132 598L124 128Q124 92 150 90Z";
  const relayCase = () => `<defs><linearGradient id="cw" x2="0" y2="1"><stop offset="0" stop-color="#1a0c06"/><stop offset=".5" stop-color="#0c0605"/><stop offset="1" stop-color="#1c0b05"/></linearGradient><linearGradient id="cc" x2=".25" y2="1"><stop offset="0" stop-color="#6a4028"/><stop offset=".3" stop-color="#8a4f2a"/><stop offset="1" stop-color="#7a3c1a"/></linearGradient></defs>${box(0, 0, 1600, 900, "url(#cw)")}`
    + `<g fill="#241008"><path d="M0 40H860V70H0ZM860 0H990V96H860ZM1090 0L1070 96H1110L1140 0ZM1150 20H1430V96H1130ZM0 210L120 330V480H0Z" opacity=".8"/><path d="M0 474H122V544H0Z" fill="#5a3a24"/></g><circle cx="1189" cy="74" r="5" fill="#ff4030"/><circle cx="1329" cy="74" r="5" fill="#ff4030"/>`
    + `<g class="case"><path d="${caseShape}" fill="url(#cc)" stroke="#2a130a" stroke-width="4"/><path class="tint" d="${caseShape}" fill="#e01410"/></g><path d="M134 136H194V592L186 602H140Q134 600 134 594Z" fill="#17100d" stroke="#050303" stroke-width="3"/><path d="M142 146h46v34h-46z" fill="#2a1c16"/><path d="M148 182h36v28h-36z" fill="#f0d8b0"/><path d="M156 182h8v28h-8z" fill="#7a4a28"/>${line("M145 380H188M145 396H188M145 412H188M145 428H188M145 444H188M145 460H188M145 476H188M145 492H188M145 508H188M145 524H188", "#2e211b", 7, 'stroke-dasharray="4 6"')}`
    + `<path d="M1266 98L1482 100V128L1264 126Z" fill="#7a4628" stroke="#3a1c0e" stroke-width="3"/>${line("M1286 112H1460", "#3a1c0e", 13, 'stroke-dasharray="14 5 4 5 9 5"')}<path d="M1266 820h210v28h-210z" fill="#3a1c0e"/><rect x="1306" y="826" width="96" height="18" rx="9" fill="none" stroke="#e08a40" stroke-width="3"/>${line("M1420 835H1456", "#1a0b05", 22, 'stroke-dasharray="4 3"')}${line("M1322 835H1386", "#e08a40", 6, 'stroke-dasharray="12 4 6 4"')}`
    + `<path d="M212 172Q218 120 268 119L1500 124Q1556 130 1558 180L1568 780Q1566 826 1516 826L280 830Q232 828 230 790Z" fill="#080606"/>`;

  /* ---------- the wall terminal, 1200 x 1019 around the case ---------- */
  const CASE2 = "M188 12L246 2L268 34L1146 30L1168 24L1200 52L1196 96L1176 140L1166 590L1160 700L1120 850L1060 920L980 940L300 1000L210 1014L198 960L236 920L232 820L150 800L126 700L46 690L30 660L34 240L4 210L10 176L60 160L160 70Z";
  const GLASS2 = "M283 206H1017V500L890 545L758 706H322L310 545L250 495L197 470V300Z";
  const terminalCase = () => `<defs><linearGradient id="t1" x2=".3" y2="1"><stop offset="0" stop-color="#b8a184"/><stop offset=".5" stop-color="#8f765a"/><stop offset="1" stop-color="#5e4a38"/></linearGradient><linearGradient id="t2" x2=".2" y2="1"><stop offset="0" stop-color="#4a8494"/><stop offset=".45" stop-color="#67a6b4"/><stop offset="1" stop-color="#3a6a72"/></linearGradient><filter id="tb"><feGaussianBlur stdDeviation="6"/></filter></defs>`
    + `<path d="${CASE2}" fill="none" stroke="#5078f0" stroke-width="12" filter="url(#tb)"/><path d="${CASE2}" fill="url(#t1)" stroke="#6088f8" stroke-width="4"/>${[[232, 46], [52, 238], [1164, 70], [244, 964]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="24" fill="#4a3a2c"/><circle cx="${x}" cy="${y}" r="13" fill="#2a2018"/>`).join("")}`
    + `<path d="M386 76L712 72V132L388 138Z" fill="#d83a20"/><circle cx="424" cy="106" r="19" fill="none" stroke="#5a140a" stroke-width="7"/>${line("M460 105H690", "#7a2010", 20, 'stroke-dasharray="26 8 10 8"')}<rect x="1106" y="166" width="34" height="168" rx="4" fill="#5e4e3e"/><rect x="1113" y="174" width="20" height="152" fill="#e8d8c4"/><path d="M80 402h34v300H80z" fill="#6a5644"/><rect x="72" y="400" width="50" height="46" rx="10" fill="#3a2c20"/><rect x="140" y="560" width="130" height="104" rx="26" fill="#4a3a2c"/><path d="M152 700q56-60 104 0v96h-104z" fill="#3e3126"/>`
    + `<path d="M272 180H1050V520L910 570L780 740H300L290 560L166 490V280Z" fill="#241c18"/><path d="${GLASS2}" fill="url(#t2)" stroke="#a0e8f0" stroke-width="3"/>`
    + `<circle cx="1000" cy="762" r="150" fill="#33281f"/><circle cx="984" cy="762" r="128" fill="#c01c14"/><circle cx="984" cy="762" r="93" fill="#1a1412"/><circle cx="984" cy="762" r="97" fill="none" stroke="#fff6f0" stroke-width="17"/><path d="M922 720L1046 792" stroke="#4a3a2c" stroke-width="26"/>`
    + `<path d="M376 832H720V950L380 960Z" fill="#33281f"/>${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${410 + c * 36}" y="${852 + r * 32}" width="28" height="23" rx="4" fill="#a8865a"/>`).join("")).join("")}<rect x="560" y="858" width="130" height="66" rx="6" fill="#6a2c1c"/>`;
  /* Five machines in lines for the recordings: boxes and cylinders, turned and flattened. */
  const cube = (x, y, z, a, b, c) => { const p = []; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) p.push([x + i * a, y + j * b, z + k * c]); return [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]].map(([i, j]) => [p[i], p[j]]); };
  const tube = (x, y, z, r, h, axis = "y", n = 10) => { const at = (i, e) => { const a = i / n * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r; return axis === "y" ? [x + u, y + e * h, z + v] : axis === "x" ? [x + e * h, y + u, z + v] : [x + u, y + v, z + e * h]; }, l = []; for (let i = 0; i < n; i++) l.push([at(i, -1), at(i + 1, -1)], [at(i, 1), at(i + 1, 1)], [at(i, -1), at(i, 1)]); return l; };
  const MACHINES = {
    BORE: [...cube(0, .8, 0, .7, .1, .7), ...tube(0, -.1, 0, .16, .9), ...tube(0, .95, 0, .34, .12), ...cube(0, -.9, 0, .34, .16, .34), [[-.6, .7, -.6], [0, -.8, 0]], [[.6, .7, -.6], [0, -.8, 0]], [[.6, .7, .6], [0, -.8, 0]], [[-.6, .7, .6], [0, -.8, 0]]],
    CRANE: [...cube(-.5, .9, 0, .35, .1, .35), ...cube(-.5, .1, 0, .12, .75, .12), ...cube(.15, -.72, 0, .95, .08, .1), [[.9, -.65, 0], [.9, .2, 0]], ...cube(.9, .3, 0, .1, .1, .1), [[-.5, -1, 0], [1.05, -.75, 0]], [[-.5, -1, 0], [-.75, -.7, 0]]],
    LAUNDRY: [...cube(0, 0, 0, .75, .9, .6), ...tube(0, .1, .62, .42, .04, "z"), [[-.75, -.6, .6], [.75, -.6, .6]], ...cube(-.45, -.75, .6, .14, .06, .02)],
    WORKSHOP: [...cube(0, .1, 0, 1, .06, .5), ...cube(-.85, .55, 0, .06, .4, .4), ...cube(.85, .55, 0, .06, .4, .4), ...cube(.35, -.15, 0, .3, .18, .2), ...tube(-.45, -.1, 0, .22, .12, "x"), ...tube(-.1, -.1, 0, .07, .3, "x", 6)],
    "YARD LAMPS": [...cube(0, .9, 0, .3, .08, .3), ...tube(0, .1, 0, .06, .75, "y", 6), ...cube(0, -.75, 0, .85, .06, .08), ...cube(-.6, -.6, .1, .2, .1, .12), ...cube(.6, -.6, .1, .2, .1, .12), ...cube(0, -.6, .1, .2, .1, .12)],
  };
  const machine = (name, turn) => { const c = Math.cos(turn), s = Math.sin(turn); let d = ""; for (const [a, b] of MACHINES[name]) for (const [k, [x, y, z]] of [a, b].entries()) { const X = x * c + z * s, Z = -x * s + z * c, m = 105 / (1 + Z * .16); d += `${k ? "L" : "M"}${f(150 + X * m)} ${f(140 + (y + Z * .16) * m)}`; } return d; };

  /* ---------- the power terminal, own parts around the 1200 x 603 of its glass ---------- */
  const powerBack = () => { let s = `<defs><clipPath id="pg"><rect width="1200" height="603" rx="34"/></clipPath></defs><g clip-path="url(#pg)">${box(0, 0, 1200, 603, "#2c1410")}${box(0, 0, 1200, 106, "#4a1410")}`; for (let x = -60; x < 1240; x += 76) s += `<path d="M${x} 106L${x + 84} 0H${x + 122}L${x + 38} 106Z" fill="#7a2018"/>`;
    s += `<g fill="none" stroke="#120806" opacity=".6"><circle cx="560" cy="330" r="190" stroke-width="3"/><circle cx="560" cy="330" r="330" stroke-width="12"/><circle cx="560" cy="330" r="420" stroke-width="2"/></g>${box(0, 108, 159, 88, "#c42c20")}${line("M0 110H1200M0 196H1200M680 110V196", "#c42c20", 4)}`;
    s += `<path d="M74 14L140 128H14Z" fill="none" stroke="#f86018" stroke-width="13" stroke-linejoin="round"/><path d="M74 44L112 110H40Z" fill="#7a1c10" stroke="#f86018" stroke-width="3"/><path d="M71 60h7l-2 26h-3zM71 92h7v7h-7z" fill="#f86018"/>`;
    s += box(912, 213, 279, 41, "#f86024") + `<g clip-path="url(#ps)">`; for (let x = 860; x < 1240; x += 43) s += `<path d="M${x} 382L${x + 76} 277H${x + 98}L${x + 22} 382Z" fill="#f86024"/>`; s += `</g><clipPath id="ps"><rect x="912" y="277" width="279" height="105"/></clipPath>`;
    s += line("M912 402H1044M912 432H1044M912 446H1044M912 466H974M912 480H1044M1054 446H1122M1054 464H1190M912 512H1044M912 546H1190M912 562H1190", "#f87830", 7); for (let x = 36; x < 1200; x += 208) s += `<path d="M${x} 603L${x + 8} 593H${x + 112}L${x + 104} 603Z" fill="#f8a030"/>`;
    return s + "</g>"; };
  const powerCase = () => `<defs><linearGradient id="pc" x2="0" y2="1"><stop offset="0" stop-color="#8fa078"/><stop offset="1" stop-color="#5a6a4c"/></linearGradient></defs>${box(0, 0, 1600, 900, "#0c0807")}<path d="M0 170H1600V900H0Z" fill="#6a785a"/>${line("M0 300H150M0 470H110V600M1460 330H1600M1470 760H1600M40 170V900M1540 170V900", "#3a4432", 5)}<path d="M20 0L110 0L240 170H150Z" fill="#6a2c08"/>`
    + `<path d="M410 142H1230V160H410Z" fill="#7a8a68"/><path d="M168 152H1420Q1448 154 1448 190V796Q1446 824 1414 826H250Q200 824 196 790L192 620L150 600V176Q152 152 168 152Z" fill="url(#pc)" stroke="#2c3626" stroke-width="4"/><path d="M230 210Q232 184 262 184H1388Q1418 186 1418 214V760Q1416 794 1384 796H270Q234 794 232 764Z" fill="#14180f"/><path d="M156 192H210V598H156Z" fill="#1c2416" stroke="#0a0d08" stroke-width="3"/>${line("M160 420H206M160 440H206M160 460H206M160 480H206M160 500H206M160 520H206", "#2e3a26", 9, 'stroke-dasharray="5 6"')}<path d="M1154 152H1354V180H1154Z" fill="#7c8c68" stroke="#4a5640" stroke-width="3"/>${line("M1176 166H1334", "#4a5640", 12, 'stroke-dasharray="14 5 4 5 9 5"')}`;

  /* ---------- the corridor, 1600 x 900: one wall seen from the front ---------- */
  function corridor() {
    let s = `<defs><linearGradient id="kw" x2="0" y2="1"><stop offset="0" stop-color="#1e0f0c"/><stop offset=".6" stop-color="#3a1a14"/><stop offset="1" stop-color="#1a0b08"/></linearGradient><linearGradient id="kf" x2="0" y2="1"><stop offset="0" stop-color="#2a1410"/><stop offset="1" stop-color="#090504"/></linearGradient><radialGradient id="kd"><stop offset="0" stop-color="#1c2c2c"/><stop offset="1" stop-color="#080b0b"/></radialGradient><linearGradient id="km" x2=".4" y2="1"><stop offset="0" stop-color="#6e3a2a"/><stop offset="1" stop-color="#38180f"/></linearGradient></defs>${box(0, 0, 1600, 900, "url(#kw)")}`;
    for (const y of [60, 118, 250, 372]) s += box(0, y, 620, 30, "#2a120d") + box(0, y + 4, 620, 5, "#5e2c20") + box(1090, y + 130, 510, 26, "#2a120d") + box(1090, y + 134, 510, 4, "#542a1e");
    s += box(0, 338, 420, 12, "#c42818", 'opacity=".55"') + `<path d="M0 700H1600V900H0Z" fill="url(#kf)"/>`; for (let i = -9; i < 10; i++) s += line(`M${800 + i * 74} 700L${800 + i * 190} 900`, "#120807", 3); s += line("M0 742H1600M0 806H1600", "#120807", 3);
    s += `<path d="M452 150L560 100H1040L1150 160L1160 704H440Z" fill="url(#km)" stroke="#140907" stroke-width="5"/><path d="M640 190L720 148H880L968 196L1064 212Q1084 300 1076 704H628Q612 300 640 190Z" fill="#8a4028" stroke="#2a110a" stroke-width="6"/><path d="M708 262L748 232H930L966 262L972 704H700Z" fill="url(#kd)"/>`;
    s += `<g fill="#4a2015"><path d="M728 152h84v50h-84zM880 160h60v44h-60z"/><circle cx="762" cy="176" r="10" fill="#1a0b07"/></g><g fill="#fff"><path d="M660 178l28 4v8l-28-4zM1048 214h20v7h-20zM506 482h30v7h-30zM1108 456h17v7h-17z"/></g>` + line("M470 250V470M470 520V660M1120 250V640", "#24100b", 6) + line("M640 420V640M1060 420V640", "#d88828", 7, 'stroke-dasharray="22 18" opacity=".6"');
    return s;
  }
  const doorLeaves = () => `<g class="leaf left"><path d="M708 262L748 232H836V704H700Z" fill="#59402f"/><path d="M716 280H822V690H714Z" fill="#6d5038"/><path d="M836 400L780 470L836 540Z" fill="#c88a28"/></g><g class="leaf right"><path d="M836 232H930L966 262L972 704H836Z" fill="#503828"/><path d="M850 280H956L960 690H850Z" fill="#644832"/><path d="M836 400L892 470L836 540Z" fill="#e0a030"/></g>`;
  const beyond = () => { let s = `<path d="M708 262L748 232H930L966 262L972 704H700Z" fill="#e8b868"/><path d="M700 704L770 560H900L972 704Z" fill="#8a5a2c"/>`; for (const [x, h] of [[748, 150], [784, 128], [812, 170], [846, 142], [880, 160], [914, 134]]) s += `<path d="M${x - 17} 700V${700 - h * .62}Q${x} ${700 - h * .8} ${x + 17} ${700 - h * .62}V700Z" fill="${["#7a4a28", "#2c4a50", "#5a3018"][x % 3]}" stroke="#f4cc88" stroke-width="2.5"/><circle cx="${x}" cy="${700 - h * .86}" r="12" fill="#5a3420" stroke="#f4cc88" stroke-width="2.5"/>`; return s; };

  /* The big screen of the wall, 3.3 : 1, and the sign of the corridor. */
  function wallScreen() { const r = seeded(5); let s = `<defs><linearGradient id="ws" x2="1" y2=".6"><stop offset="0" stop-color="#2f7c68"/><stop offset=".5" stop-color="#4a7c6c"/><stop offset="1" stop-color="#7c7a58"/></linearGradient></defs><rect x="4" y="4" width="492" height="144" rx="20" fill="url(#ws)" stroke="#9fe8d0" stroke-width="5"/><rect x="6" y="106" width="488" height="40" rx="14" fill="#5c8070" opacity=".6"/>`;
    for (let i = 0; i < 90; i++) { const right = i % 3; s += `<circle cx="${f(right ? 390 + r() * 96 : 14 + r() * 90)}" cy="${f(14 + r() * 120)}" r="${f(.8 + r() * 2.4)}" fill="${right ? "#ffd8a0" : "#c8ffe8"}" opacity="${f(.3 + r() * .7)}"/>`; }
    return s + `<path d="M330 6L262 146" stroke="#fff0d0" stroke-width="7" opacity=".5"/><g transform="translate(216 14) scale(1.9)"><path d="${LOGO}" fill="#caf3eb"/></g>`; }
  const hallSign = () => `<defs><linearGradient id="hs" x2="1"><stop offset="0" stop-color="#b8b89c"/><stop offset=".5" stop-color="#eef8e8"/><stop offset="1" stop-color="#c8c4a4"/></linearGradient></defs><path d="M24 4H476L496 24V104H4V24Z" fill="#2a1810" stroke="#fff4e4" stroke-width="5"/><path d="M28 12H472L486 40H14Z" fill="#7ab8c8"/><path d="M14 40H486V96H14Z" fill="url(#hs)"/><path d="M14 66H486V96H14Z" fill="#583828"/><path d="M42 81l14-9v18z" fill="#f0ece0"/><g fill="none" stroke="#f0ece0" stroke-width="2.5"><rect x="68" y="69" width="26" height="24" rx="4"/><rect x="100" y="69" width="26" height="24" rx="4"/><rect x="330" y="69" width="20" height="24" rx="4"/><path d="M76 73v7h5v-7M78.500 80v9M88 73v16M105 84h16M107 84q0-9 6-9t6 9M106 88h14"/></g><path d="M338.500 73h4v4h-4zM338.500 79h4v10h-4zM456 72l14 9-14 9z" fill="#f0ece0"/><g transform="translate(236 40) scale(.52)"><path d="${LOGO}" fill="#583828"/></g>`;
  const drone = () => `<g stroke="#0e1410" stroke-width="3"><path d="M20 60L60 34H140L180 60L164 104H36Z" fill="#4c5a40"/><path d="M60 34L74 14H126L140 34Z" fill="#6a7a58"/><path d="M36 104L20 140L44 128L60 104ZM164 104L180 140L156 128L140 104Z" fill="#38442e"/></g><circle cx="100" cy="68" r="22" fill="#141c14"/><circle class="eye" cx="100" cy="68" r="13" fill="#7af0a0"/><path d="M50 62l14 30M150 62l-14 30" stroke="#58a0ff" stroke-width="6"/>`;

  /* ---------- menus ---------- */
  const ICONS = {   /* 40 x 40, drawn dark on a light disc */
    map: "M18 8h5l-1 16h-3zM18 28h5v5h-5z", kit: "M10 13l4-4 17 17-4 4zM27 9l4 4-17 17-4-4z", cells: "M9 14h6v14H9zM17 10h6v20h-6zM25 14h6v14h-6z", log: "M11 8h14l5 5v19H11zM15 15h11v2H15zM15 20h11v2H15zM15 25h8v2h-8z",
    heat: "M20 7q9 10 9 17a9 9 0 0 1-18 0q0-5 4-9 1 5 4 5 3-5 1-13z", pumps: "M20 6q10 13 10 20a10 10 0 0 1-20 0q0-7 10-20z", sluice: "M8 9h9l3 5 3-5h9v22h-9l-3-6-3 6H8z", air: "M8 14h18q4 0 4-3t-4-3v3M8 20h22M8 26h16q4 0 4 3t-4 3v-3", drill: "M16 7h8v8h-8zM14 17h12l-3 5h-6zM17 24h6l-3 10z",
  };
  const disc = (name, cls = "") => svg(40, 40, `<circle cx="20" cy="20" r="19.500" fill="var(--disc)"/><path d="${ICONS[name]}" fill="var(--mark)" ${name === "air" ? 'stroke="var(--mark)" stroke-width="2.6" style="fill:none"' : ""}/>`, "disc " + cls);
  /* The suit: a work suit for ice water, with a round helmet and one square window. 800 x 760. */
  const suit = () => `<defs><linearGradient id="su" x1="0" x2="1"><stop offset="0" stop-color="#15201f"/><stop offset=".25" stop-color="#4c5a50"/><stop offset=".55" stop-color="#8a8a70"/><stop offset=".8" stop-color="#4a4c3c"/><stop offset="1" stop-color="#171510"/></linearGradient><linearGradient id="sv" x2="1" y2="1"><stop offset="0" stop-color="#21383c"/><stop offset=".4" stop-color="#0a1416"/><stop offset="1" stop-color="#3a2810"/></linearGradient><radialGradient id="sh" cx=".42" cy=".3" r=".75"><stop offset="0" stop-color="#a8a488"/><stop offset=".55" stop-color="#5c604c"/><stop offset="1" stop-color="#1a1e18"/></radialGradient></defs>`
    + `<g stroke="#0c0e0b" stroke-width="5" stroke-linejoin="round"><path d="M96 760L110 470Q124 372 246 344L300 330H500L554 344Q676 372 690 470L704 760Z" fill="url(#su)"/><path d="M110 470Q70 480 52 560L40 760H128L150 540ZM690 470Q730 480 748 560L760 760H672L650 540Z" fill="url(#su)"/><path d="M244 346Q170 352 120 430L170 520Q220 470 262 460ZM556 346Q630 352 680 430L630 520Q580 470 538 460Z" fill="#5a6050"/><ellipse cx="400" cy="372" rx="176" ry="44" fill="#2a2c24"/><ellipse cx="400" cy="362" rx="166" ry="36" fill="#7a7458"/><circle cx="400" cy="190" r="172" fill="url(#sh)"/></g>`
    + `<path d="M284 124Q400 88 516 124L528 236Q400 292 272 236Z" fill="#1a1c17" stroke="#0a0b09" stroke-width="6"/><path d="M300 138Q400 108 500 138L510 226Q400 270 290 226Z" fill="url(#sv)"/><path d="M314 146Q356 132 398 130L372 236Q330 230 306 218Z" fill="#8fc8d0" opacity=".16"/><path d="M356 30H444V52H356Z" fill="#c8b04c"/><circle cx="400" cy="41" r="8" fill="#ffe890"/><circle cx="238" cy="196" r="26" fill="#3a3c32" stroke="#0c0e0b" stroke-width="5"/><circle cx="562" cy="196" r="26" fill="#3a3c32" stroke="#0c0e0b" stroke-width="5"/>`
    + `<g fill="none" stroke="#15170f" stroke-width="16"><path d="M234 220C200 300 226 420 300 470M566 220C600 300 574 420 500 470"/></g><g fill="#2c2e26" stroke="#0c0e0b" stroke-width="4"><rect x="296" y="446" width="208" height="150" rx="16"/><circle cx="344" cy="500" r="24" fill="#b87c28"/><rect x="390" y="478" width="90" height="16" fill="#8a8a70"/><rect x="390" y="506" width="90" height="16" fill="#8a8a70"/><path d="M296 620H504V660H296Z" fill="#6a5a34"/></g><g transform="translate(414 536) scale(1)"><path d="${LOGO}" fill="#a8a488" opacity=".8"/></g>`;

  /* The plan of the base: [name, corners], seen from above and tipped back. Own plan. */
  const PLAN = { relay: [[0, 0], [5, 0], [5, 3], [0, 3]], walk: [[5, 1], [8, 1], [8, 6], [6.5, 6], [6.5, 2.4], [5, 2.4]], gallery: [[4, 6], [11, 6], [11, 10], [7.5, 10], [7.5, 8.6], [4, 8.6]], power: [[11, 4.5], [14, 4.5], [14, 7.5], [11, 7.5]], sluice: [[8, 10], [10, 10], [10, 14.500], [8, 14.500]], shelter: [[5, 14.500], [14, 14.500], [14, 20], [9, 20], [9, 18], [5, 18]], stores: [[-3, 9], [2.500, 9], [2.500, 13], [4, 13], [4, 7.4], [2.900, 7.4], [2.900, 5], [-3, 5]], yard: [[15.500, 0], [24, 0], [24, 3], [20, 3], [20, 9], [15.500, 9]], bore: [[17, 11], [23, 11], [24.500, 15], [21, 19], [16, 17]] };
  const flat = ([x, y]) => { const d = 1 + (20 - y) * .032; return [560 + (x - 9) * 38 / d, 80 + y * 28 / d + y * 4]; };
  function plan(kind, lift = 14) {   /* kind(name) gives a class: lit, goal or nothing */
    let s = `<defs><pattern id="hx" width="12" height="20.800" patternUnits="userSpaceOnUse"><path d="M0 3.500L6 0L12 3.500V10.400L6 13.900L0 10.400ZM6 13.900V20.800" fill="none" stroke="#fff" stroke-width=".7" opacity=".28"/></pattern></defs>`;
    for (const [name, c] of Object.entries(PLAN)) { const p = c.map(flat), d = p.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join("") + "Z"; let sides = ""; for (let i = 0; i < p.length; i++) { const [a, b] = [p[i], p[(i + 1) % p.length]]; sides += `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}V${f(b[1] + lift)}L${f(a[0])} ${f(a[1] + lift)}Z`; } s += `<g class="room ${kind(name)}"><path class="side" d="${sides}"/><path class="top" d="${d}"/><path d="${d}" fill="url(#hx)"/></g>`; }
    return s;
  }
  const middle = (name) => { const p = PLAN[name].map(flat); return [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length]; };

  globalThis.ART = { svg, logo, relayBack, lampBand, alertFrame, alertFoot, meter, map, MARK, yard, galleryPlan, mastCam, schematic, gaugeMarks, relayCase, terminalCase, machine, MACHINES, powerBack, powerCase, corridor, doorLeaves, beyond, wallScreen, hallSign, drone, disc, ICONS, suit, plan, middle, line, box, arc };
})();
