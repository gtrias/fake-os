"use strict";
/* Everything drawn: the figures, icons and pictures of the tribute, all its own. Sizes of the
   figures come from the frames; their shapes do not. */
(() => {
  const mirror = (width, inner) => `<g transform="matrix(-1 0 0 1 ${width} 0)">${inner}</g>`;
  const smooth = (points) => {       /* a closed curve through the points */
    let d = `M${points[0]}`;
    points.forEach((p, i) => { const n = points.length, a = points[(i + n - 1) % n], b = points[(i + 1) % n], c = points[(i + 2) % n]; d += `C${[p[0] + (b[0] - a[0]) / 6, p[1] + (b[1] - a[1]) / 6, b[0] - (c[0] - p[0]) / 6, b[1] - (c[1] - p[1]) / 6, ...b].map((v) => +v.toFixed(1))}`; });
    return d + "Z";
  };

  /* ---- the small figure of the display, 34 x 68 ---- */
  const ARM = "M11 12.6L7.6 14.2L6 19L3.6 26.5L1.3 33L1.2 36.6L2.8 38L4.6 35.4L6.6 29.4L9 22.6L10 18Z", LEG = "M10.8 34L16.4 37.6L15.9 47L14.9 57L14.8 63.4L15 66.6L9.4 66.8L9.8 64.6L11.4 61.8L10.5 52L10.2 45Z";
  const BODY = { head: "M17 .8C19.9.8 21 3 20.8 5.6C20.6 8.4 19.2 10.6 17 10.6C14.8 10.6 13.4 8.4 13.2 5.6C13 3 14.1.8 17 .8Z", torso: "M14.6 10.8L19.4 10.8L23 12.6L24 18.4L22.6 25L23.2 33L17 36.8L10.8 33L11.4 25L10 18.4L11 12.6Z", rightArm: ARM, rightLeg: LEG, leftArm: ARM, leftLeg: LEG };
  const SEAMS = "M17 12V34M11.6 19.4Q14 21.4 17 19.6Q20 21.4 22.4 19.4M12.2 25.4H21.8M12.6 29.2H21.4M13 16.4L17 14.6L21 16.4M14.6 5.4H19.4M17 .9V4";
  const LIMB = "M7.8 19.6L9.4 20.4M4.6 26.8L7 27.6M2.2 33.4L4.6 34.2M10.4 46.6L15.6 47.6M10.9 53.4L15.2 54M13 37L13.2 45.6M13 55L12.8 62";
  const part = (id) => { const p = `<path data-part="${id}" d="${BODY[id]}"/>`; return id.startsWith("left") ? mirror(34, p) : p; };
  const halo = Object.keys(BODY).map((id) => (id.startsWith("left") ? mirror(34, `<path d="${BODY[id]}"/>`) : `<path d="${BODY[id]}"/>`)).join("");
  let grid = ""; for (let x = -1; x <= 36; x += 7.2) grid += `M${x} 0V67`; for (let y = 0; y <= 67; y += 6.7) grid += `M-1 ${y}H35`;
  const figure = `<svg class="figure" viewBox="0 0 34 68" aria-hidden="true"><path class="grid" d="${grid}"/><g class="halo">${halo}</g><g class="parts">${Object.keys(BODY).map(part).join("")}</g><path class="seams" d="${SEAMS}${LIMB}"/>${mirror(34, `<path class="seams" d="${LIMB}"/>`)}</svg>`;

  /* ---- the large figure, 164 x 339, from its right half ---- */
  const HALF = [[82, 0], [94, 3], [100, 14], [99, 27], [93, 40], [91, 50], [104, 57], [119, 62], [128, 74], [131, 96], [137, 122], [146, 148], [153, 172], [160, 188], [157, 206], [149, 209], [146, 190], [138, 172], [127, 146], [118, 122], [112, 104], [108, 128], [106, 148], [111, 172], [112, 200], [107, 236], [106, 262], [101, 300], [101, 318], [112, 332], [96, 337], [90, 326], [89, 300], [88, 262], [87, 226], [82, 184]];
  const outline = smooth(HALF.slice(0, -1).concat([[82, 182]], HALF.slice(1, -1).reverse().map(([x, y]) => [164 - x, y])));
  const bone = (x1, y1, x2, y2, w, a = 1.7, b = 1.5) => {     /* shaft and two heads */
    const at = `M${x1} ${y1}L${x2} ${y2}`, knob = (x, y, k) => `<circle cx="${x}" cy="${y}" r="${w * k / 2}"/>`;
    return `<g class="bone"><path stroke-width="${w + 1.6}" stroke="#2a2314" d="${at}"/><path stroke-width="${w}" d="${at}"/>${knob(x1, y1, a)}${knob(x2, y2, b)}<path stroke-width="${w * .35}" stroke="#fff8dc" d="M${x1 - w * .2} ${y1}L${x2 - w * .2} ${y2}"/></g>`;
  };
  const line = (d, w, c = "#d9cda4") => `<path fill="none" stroke-linecap="round" stroke="#2a2314" stroke-width="${w + 1.4}" d="${d}"/><path fill="none" stroke-linecap="round" stroke="${c}" stroke-width="${w}" d="${d}"/>`;
  function bones() {
    let s = "";
    for (let i = 0; i < 8; i++) { const y = 66 + i * 8.6, r = [15, 21, 24, 25, 25, 23, 19, 13][i]; s += line(`M84 ${y}Q${84 + r * 1.2} ${y - 5} ${84 + r} ${y + 9}Q${84 + r * .7} ${y + 13} ${86 + i} ${y + 10}`, 2.5); }
    for (let i = 0; i < 17; i++) s += `<rect x="82" y="${50 + i * 7.1}" width="${5 + i * .14}" height="5.3" rx="1.6" fill="#d9cda4" stroke="#2a2314" stroke-width=".7"/>`;
    s += line("M84 60Q98 55 117 63", 3) + line("M106 66L116 88L110 92Z", 3);
    s += `<path class="flat" d="M82 168Q99 160 110 168Q112 182 101 188Q95 194 97 201L88 204L82 190Z"/><circle cx="97" cy="191" r="3.6" fill="#17130b"/>`;
    s += bone(119, 68, 131, 118, 5.4) + bone(132, 124, 144, 164, 3.4) + bone(136, 122, 148, 163, 2.4);
    for (let i = 0; i < 4; i++) s += line(`M${147 + i * 2.6} ${170 - i}L${151 + i * 2.4} ${184 - i * .6}L${151 + i * 2.6} ${203 - i * 2.6}`, 1.5);
    s += bone(107, 184, 98, 252, 6.6, 1.6, 1.8) + `<circle cx="97.5" cy="257" r="4.4" fill="#e9dfba" stroke="#2a2314" stroke-width=".8"/>` + bone(96, 264, 95, 318, 5.2, 1.8, 1.3) + bone(102, 266, 100, 316, 2.2);
    for (let i = 0; i < 4; i++) s += line(`M${94 + i * 2} 322L${94 + i * 4.4} ${334 - i * .8}`, 1.8);
    s += `<path class="flat" d="M82 1Q97 1 99 15Q100 24 95 27L95 33Q93 43 82 44Z"/><path fill="#17130b" d="M87 17Q93 15 95 19Q94 25 89 24.4Q86 22 87 17ZM82 26L85 31L82 32Z"/><path stroke="#2a2314" stroke-width=".9" d="M82 35.6H92M85 33V39M88 33V39M91 33V38"/>`;
    return s;
  }
  /* The other half is not the game's circulation but the wiring: branches grown from the spine. */
  function wiring() {
    let seed = 5, out = ["", ""]; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const grow = (x, y, angle, length, w, depth, c) => {
      if (depth < 0 || w < .3) return; const bend = angle + (rnd() - .5) * .6, x2 = x + Math.cos(bend) * length, y2 = y + Math.sin(bend) * length;
      out[c] += `<path stroke-width="${w.toFixed(1)}" d="M${x.toFixed(1)} ${y.toFixed(1)}Q${(x + Math.cos(angle) * length * .5).toFixed(1)} ${(y + Math.sin(angle) * length * .5).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
      grow(x2, y2, bend + (rnd() - .5) * .3, length * .9, w * .84, depth - 1, c); if (rnd() < .85) grow(x2, y2, bend + (rnd() < .5 ? 1 : -1) * (.5 + rnd() * .5), length * .62, w * .6, depth - 2, c);
    };
    const along = (points, w, c) => { for (let i = 0; i + 1 < points.length; i++) { const [x, y] = points[i], [u, v] = points[i + 1], a = Math.atan2(v - y, u - x), l = Math.hypot(u - x, v - y); out[c] += `<path stroke-width="${w}" d="M${x} ${y}L${u} ${v}"/>`; for (let k = 0; k < l; k += 7) for (const s of [-1, 1]) grow(x + Math.cos(a) * k, y + Math.sin(a) * k, a + s * (.6 + rnd() * .5), 7, w * .55, 3, rnd() < .7 ? c : 1 - c); w *= .85; } };
    along([[80, 46], [79, 90], [80, 130], [74, 176], [64, 226], [62, 262], [67, 318], [62, 332]], 2.8, 0); along([[76, 56], [52, 66], [38, 100], [28, 130], [15, 168], [8, 200]], 2.4, 0);
    along([[78, 60], [74, 110], [68, 170], [58, 210], [66, 262], [64, 310]], 2, 1); along([[72, 62], [44, 72], [34, 116], [20, 156], [11, 194]], 1.7, 1); along([[80, 44], [74, 24], [78, 6]], 1.8, 0); along([[80, 40], [68, 28], [72, 10]], 1.3, 1);
    return `<g fill="none" stroke-linecap="round" stroke="#c8281e">${out[0]}</g><g fill="none" stroke-linecap="round" stroke="#5a62c8">${out[1]}</g>`;
  }
  const inside = `<svg viewBox="0 0 164 339" aria-hidden="true"><defs><clipPath id="skin"><path d="${outline}"/></clipPath><clipPath id="half"><rect width="82" height="339"/></clipPath></defs><path d="${outline}" fill="#050505" stroke="#000" stroke-width="3"/><g clip-path="url(#skin)"><g clip-path="url(#half)">${wiring()}</g></g>${bones()}</svg>`;

  /* muscles: a lobe is a spindle with fibres; half a body, mirrored */
  function muscle() {
    const lobe = (x1, y1, x2, y2, w, c = "url(#red)") => {
      const a = Math.atan2(y2 - y1, x2 - x1), l = Math.hypot(x2 - x1, y2 - y1), t = `translate(${x1} ${y1}) rotate(${(a * 57.2958).toFixed(1)})`, q = w * 1.33;
      const d = (k) => `M0 0C${l * .28} ${-q * k} ${l * .72} ${-q * k} ${l} 0`;
      return `<g transform="${t}"><path fill="${c}" stroke="#2c0508" stroke-width="1" d="M0 0C${l * .28} ${-q} ${l * .72} ${-q} ${l} 0C${l * .72} ${q} ${l * .28} ${q} 0 0Z"/><path fill="none" stroke="#fff" stroke-opacity=".24" stroke-width=".8" d="${d(.62)}${d(.25)}"/><path fill="none" stroke="#2c0508" stroke-opacity=".5" stroke-width=".8" d="${d(-.2)}${d(-.6)}"/></g>`;
    };
    const cord = (d, w = 3) => `<path fill="none" stroke-linecap="round" stroke="#4c5560" stroke-width="${w + 1.4}" d="${d}"/><path fill="none" stroke-linecap="round" stroke="#dfe6ea" stroke-width="${w}" d="${d}"/>`;
    const half = lobe(88, 46, 116, 64, 5) + lobe(106, 62, 128, 88, 10) + lobe(83, 70, 121, 74, 12) + lobe(84, 82, 112, 96, 9) + lobe(106, 92, 107, 150, 7) + cord("M146 172L152 190M149 170L156 188M152 192L154 206M157 190L157 203", 1.6)
      + lobe(121, 82, 133, 124, 7) + lobe(128, 88, 138, 128, 5) + lobe(131, 118, 147, 170, 6) + lobe(138, 122, 149, 168, 4) + cord("M130 120L136 128", 2.6)
      + lobe(105, 158, 97, 248, 9.5) + lobe(110, 166, 106, 248, 6) + lobe(86, 184, 93, 244, 6.5) + cord("M98 244L98 262M103 246L102 262", 3) + `<ellipse cx="99" cy="255" rx="6" ry="6.6" fill="#dfe6ea" stroke="#4c5560"/>` + lobe(103, 260, 100, 314, 6) + lobe(93, 262, 94, 312, 5) + cord("M97 268L97 318M97 318L104 332M95 320L98 334M93 320L92 334", 2);
    const belly = [96, 110, 124].map((y) => `<rect x="70" y="${y}" width="11.4" height="12.6" rx="4"/><rect x="82.6" y="${y}" width="11.4" height="12.6" rx="4"/>`).join("");
    const face = `<path fill="url(#red)" stroke="#2c0508" d="M82 1C95 1 99 11 98 23C97 35 91 45 82 45C73 45 67 35 66 23C65 11 69 1 82 1Z"/>` + [0, 1].map((k) => { const g = lobe(70, 25, 75, 41, 3) + lobe(69, 10, 79, 14, 4) + `<ellipse cx="75" cy="21" rx="4.6" ry="3" fill="#120304" stroke="#f0b0a8" stroke-width=".9"/><circle cx="75.4" cy="21" r="1.3" fill="#fff"/>`; return k ? mirror(164, g) : g; }).join("") + cord("M79 36.4H85", 1.6) + cord("M82 3V13M82 24V30", 1.8);
    return `<svg viewBox="0 0 164 339" aria-hidden="true"><defs><linearGradient id="red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f03a3e"/><stop offset=".5" stop-color="#b41420"/><stop offset="1" stop-color="#540810"/></linearGradient></defs><path d="${outline}" fill="#3a060b" stroke="#000" stroke-width="2.4"/><g fill="#cdd4d8" stroke="#4c5560"><path d="M70 92H94L96 140L82 178L68 140Z"/><g fill="#eef2f4">${belly}</g></g>${half}${mirror(164, half)}${face}</svg>`;
  }

  /* ---- icons ---- */
  const glyph = (inner) => `<svg viewBox="0 0 34 34" aria-hidden="true">${inner}</svg>`;
  const IMPLANT = {
    lamp: glyph('<path d="M6 20H15V28H6Z"/><path d="M15 19L20 16V32L15 29Z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M23 24H31M22.6 18L29.5 13M22.6 30L28 32.6M19 12.4L21 6"/><path d="M8 17.6H13V19H8Z"/>'),
    mica: glyph('<path d="M4 10L17 4L30 10L17 16Z"/><path d="M4 14.4L17 20.4L30 14.4V18L17 24L4 18Z"/><path d="M4 22L17 28L30 22V25.6L17 31.6L4 25.6Z"/>'),
    hush: glyph('<path d="M17 5C24 5 27 10 27 15C27 21 22 21 21.4 26C21 30 14 30.6 13 26L16 25C17 27 18.4 26.6 18.6 25C19 20 23.6 19.6 23.6 15C23.6 11 21 8.4 17 8.4C13 8.4 10.6 11 10.6 15H7C7 9 11 5 17 5Z"/><path d="M13.6 15C13.6 10 20.4 10 20.4 15C20.4 18 17 18.4 17 21H14.6C14.6 17.4 18 17.6 18 15C18 13 16 13 16 15Z"/><path stroke="currentColor" stroke-width="2.4" d="M4 30L30 5"/>'),
    stride: glyph('<path d="M20 3L26 5L21 14L25 19L16 27L19 30H8L8.6 27L18 18.6L14.6 13.6Z"/><path fill="none" stroke="currentColor" stroke-width="1.8" d="M4 8H13M2.6 13H11M4.4 18H12.6"/>'),
    course: glyph('<circle cx="17" cy="17" r="12.6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M17 7L21 17L17 27L13 17Z"/><path fill="#0c140c" d="M17 17H20L17 25Z"/>'),
    line: glyph('<path d="M15.6 14H18.4L21 31H13Z"/><circle cx="17" cy="11" r="2.8"/><path fill="none" stroke="currentColor" stroke-width="2" d="M11.6 16.4A7.6 7.6 0 1 1 22.4 16.4M8 20A12.6 12.6 0 1 1 26 20"/>'),
  };
  const shade = (id, a, b, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  const defs = `<svg width="0" height="0" class="defs" aria-hidden="true"><defs>${shade("steel", "#dfe6f2", "#7d8596", "#2b303a")}${shade("gold", "#ffe06a", "#c89418", "#4e3406")}${shade("rust", "#e0603a", "#96281a", "#340a08")}${shade("blue", "#a9d0f0", "#3f6f98", "#142838")}${shade("green", "#9ce0a0", "#2f8a52", "#0d2c1c")}${shade("bone", "#fff6da", "#c9b88a", "#5c4c28")}${shade("coal", "#6c7078", "#33363c", "#0c0d10")}</defs></svg>`;
  const pic = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" stroke-linejoin="round">${inner}</svg>`;
  const ITEM = {
    splicer: pic(44, 44, '<g transform="rotate(18 22 22)" stroke="#120c02"><rect x="13" y="13" width="18" height="26" rx="3" fill="url(#coal)"/><rect x="15.6" y="16" width="12.8" height="8" fill="url(#gold)"/><path d="M17 20H20L21.4 17.6L23.4 22.4L24.6 20H27" fill="none" stroke="#1c1402" stroke-width="1.2"/><g fill="url(#gold)" stroke="none"><circle cx="18" cy="29" r="1.7"/><circle cx="22" cy="29" r="1.7"/><circle cx="26" cy="29" r="1.7"/><circle cx="18" cy="34" r="1.7"/><circle cx="22" cy="34" r="1.7"/><circle cx="26" cy="34" r="1.7"/></g><path d="M16 13V6L20 3V9ZM28 13V6L24 3V9Z" fill="url(#gold)"/></g>'),
    ration: pic(44, 44, '<g stroke="#20140a"><path d="M8 16L30 8L38 26L15 35Z" fill="url(#rust)"/><path d="M8 16L15 35L12 38L5 18Z" fill="#4a130c"/><path d="M14 17L27 12.4L31 22L18 27Z" fill="url(#bone)"/><path d="M17 19.6L25 16.8M19 23.4L27 20.4" stroke="#7a4a1c" stroke-width="1.6"/></g>'),
    prybar: pic(98, 44, '<path d="M8 15Q9 6 17 8L84 31L93 35L82 35L15 13Q12 13 12.6 20Z" fill="url(#blue)" stroke="#0a1218"/><path d="M26 11.6L60 23.2L58.6 27L24.6 15.4Z" fill="url(#rust)" stroke="#200604"/><path d="M28 13L58 23.4" stroke="#ff9a7a" stroke-width=".9"/>'),
    scope: pic(44, 44, '<g stroke="#0a0e12"><path d="M7 27L29 9L36 17L14 36Z" fill="url(#blue)"/><path d="M27 8L33 4L41 13L36 19Z" fill="url(#coal)"/><path d="M4 28L9 24L17 34L12 39Z" fill="url(#steel)"/><ellipse cx="8.2" cy="33.6" rx="2.6" ry="5" transform="rotate(-40 8.2 33.6)" fill="#9ae6ff"/><path d="M19 17L26 25" stroke="#dff" stroke-width="1"/></g>'),
    mender: pic(44, 44, '<g stroke="#101410"><rect x="7" y="11" width="30" height="25" rx="4" fill="url(#bone)"/><path d="M15 11Q15 5 22 5Q29 5 29 11" fill="none" stroke="url(#steel)" stroke-width="3"/><circle cx="22" cy="23.6" r="8.6" fill="url(#green)"/><path d="M17 24L20.6 28L27.6 19.6" fill="none" stroke="#f4fff0" stroke-width="2.6"/></g>'),
    cell: pic(44, 44, '<g stroke="#070a14"><path d="M6 25V31Q22 42 38 31V25Z" fill="url(#coal)"/><ellipse cx="22" cy="24" rx="16" ry="9.6" fill="url(#steel)"/><ellipse cx="22" cy="23" rx="10.6" ry="6.2" fill="#10204e"/><path d="M23.6 18L17 24H21.6L19.6 28.4L27 22.2H22.4Z" fill="#7ee0ff" stroke="none"/></g>'),
    jack: pic(204, 98, '<g stroke="#080a0e"><path d="M14 74H176L190 86H6Z" fill="url(#coal)"/><path d="M22 74L98 22L108 30L42 74Z" fill="url(#steel)"/><path d="M176 74L104 22L94 30L156 74Z" fill="url(#blue)"/><path d="M70 14H134L140 26H64Z" fill="url(#coal)"/><path d="M76 8H128V14H76Z" fill="url(#steel)"/><rect x="28" y="52" width="140" height="7" fill="url(#steel)"/><path d="M34 52V59M42 52V59M50 52V59M58 52V59M66 52V59M130 52V59M138 52V59M146 52V59M154 52V59" stroke-width="1.6"/><circle cx="100" cy="28" r="6" fill="url(#gold)"/><circle cx="34" cy="74" r="7" fill="url(#gold)"/><circle cx="164" cy="74" r="7" fill="url(#gold)"/><path d="M168 55L196 42L198 48L170 60Z" fill="url(#rust)"/><path d="M40 78H160" stroke="#c8d0dc" stroke-width="1"/></g>'),
    passes: pic(44, 44, '<g stroke="#140d02"><circle cx="16" cy="15" r="9" fill="none" stroke="#1a1204" stroke-width="5"/><circle cx="16" cy="15" r="9" fill="none" stroke="url(#gold)" stroke-width="3"/><path d="M18 22L30 20L37 36L25 39Z" fill="url(#blue)"/><path d="M10 23L18 24L17 40L8 38Z" fill="url(#rust)"/><circle cx="25" cy="24.6" r="1.6" fill="#0a0a0a"/><path d="M24.4 30L31.4 28.6M26 34L33 32.4" stroke="#e8f4ff" stroke-width="1.3"/></g>'),
    tuner: pic(44, 44, '<g stroke="#04100e"><path d="M15 6H29L32 16H12Z" fill="url(#green)"/><rect x="13" y="16" width="18" height="22" rx="2" fill="url(#coal)"/><rect x="16" y="20" width="12" height="9" fill="#0a2a4c"/><path d="M17 26L20 22L23 27L27 21.6" fill="none" stroke="#7ee0ff" stroke-width="1.2"/></g>'),
    capsule: pic(24, 44, '<g stroke="#0a0e14"><path d="M5 6H19L20 12H4Z" fill="url(#steel)"/><rect x="5" y="12" width="14" height="20" fill="#2f4fa0"/><path d="M8 14V30" stroke="#b8d4ff" stroke-width="2.4"/><path d="M4 32H20L19 39H5Z" fill="url(#steel)"/></g>'),
    tokens: pic(44, 44, '<g stroke="#2a1c04"><ellipse cx="16" cy="31" rx="11" ry="6" fill="url(#gold)"/><ellipse cx="16" cy="26" rx="11" ry="6" fill="url(#gold)"/><ellipse cx="29" cy="20" rx="11" ry="6" fill="url(#gold)"/><ellipse cx="29" cy="15" rx="11" ry="6" fill="url(#gold)"/><path d="M25 15H33M29 13V17.4" stroke-width="1.6"/></g>'),
  };
  /* a punched ticket: the sign of a message */
  const ticket = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="2" fill="#042c18" stroke="#6ef0ae" stroke-width="2"/><path d="M6 9H26V13A3 3 0 0 0 26 19V23H6V19A3 3 0 0 0 6 13Z" fill="#1fae6c" stroke="#a8ffd2" stroke-width="1.2"/><path d="M11 12V20M14 12V20M17 12V20" stroke="#d8ffea" stroke-width="1.4"/><circle cx="22" cy="16" r="1.6" fill="#042c18"/></svg>';
  const wave = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="1" y="1" width="30" height="30" rx="3" fill="#0a38d8" stroke="#e8f0ff" stroke-width="2"/><path fill="none" stroke="#e8f0ff" stroke-width="2" stroke-linecap="round" d="M5 16H9L11 9L15 24L18 6L21 22L23 16H27"/></svg>';
  const bell = '<svg viewBox="0 0 14 14" aria-hidden="true"><path fill="#a8b4ff" d="M7 1C10 1 10.6 4 10.8 7L12.6 10H1.4L3.2 7C3.4 4 4 1 7 1ZM5.4 11H8.6L7 13Z"/><path stroke="#4c58d8" d="M5.4 3V8"/></svg>';
  const crest = '<svg viewBox="0 0 63 63" aria-hidden="true"><rect width="63" height="63" fill="#1f6b58"/><path d="M0 45Q8 39 16 45T32 45T48 45T64 45V63H0Z" fill="#134538"/><path d="M0 52Q8 46 16 52T32 52T48 52T64 52" fill="none" stroke="#e8dcae" stroke-width="1.4"/><path d="M14 17H49L53 24V43H10V24Z" fill="#e8dcae"/><path d="M15 26H27V34H15ZM36 26H48V34H36ZM29.4 26H33.6V41H29.4Z" fill="#1f6b58"/><circle cx="17.6" cy="38.6" r="2" fill="#c23a28"/><circle cx="45.4" cy="38.6" r="2" fill="#c23a28"/><path d="M31.5 17V8M23 8H40" stroke="#e8dcae" stroke-width="2"/><path d="M12 46H51" stroke="#e8dcae" stroke-width="2"/></svg>';

  /* ---- pictures on the walls of the place; alpha under 255 shines by itself ---- */
  const cache = {};
  function picture(name) {
    if (cache[name] !== undefined) return cache[name];
    const sizes = { tramFront: [240, 270], tramSide: [430, 270], kiosk: [90, 175], panel: [80, 65], cash: [80, 100], desk: [60, 50], drawers: [96, 108], books: [180, 190], map: [120, 96], lockers: [150, 195], arc: [40, 40], keypad: [50, 80], shelves: [320, 170], sign: [180, 100], notice: [280, 40], slate: [35, 25], paper: [40, 60], book: [35, 40], capsule: [20, 30], cell: [20, 20], mender: [35, 28], key: [56, 60], door: [140, 220], eye: [44, 40] };
    if (!sizes[name]) return (cache[name] = null);
    const [w, h] = sizes[name], c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true });
    const r = (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(x, y, a, b); }, shine = [];
    const lamp = (x, y, a, b, f) => { r(x, y, a, b, f); shine.push([x, y, a, b]); };
    const word = (t, x, y, size, f, align = "center") => { g.fillStyle = f; g.font = `700 ${size}px "Liberation Sans", Arial, sans-serif`; g.textAlign = align; g.textBaseline = "middle"; g.fillText(t, x, y); };
    const bolts = (f) => { for (const [x, y] of [[4, 4], [w - 6, 4], [4, h - 6], [w - 6, h - 6]]) r(x, y, 2, 2, f); };
    if (name === "tramFront" || name === "tramSide") {
      r(0, 0, w, h, "#7c221c"); r(0, 150, w, 14, "#d8cda4"); r(0, 0, w, 18, "#d8cda4"); r(0, h - 24, w, 24, "#241010");
      if (name === "tramFront") { lamp(24, 40, 82, 92, "#5a4a26"); lamp(134, 40, 82, 92, "#5a4a26"); r(112, 40, 16, 200, "#54140f"); lamp(92, 2, 56, 30, "#e8d9a0"); word("9", 120, 18, 26, "#2a1408"); for (const x of [40, 200]) { g.fillStyle = "#f6e6b0"; g.beginPath(); g.arc(x, 196, 13, 0, 7); g.fill(); } shine.push([27, 183, 26, 26], [187, 183, 26, 26]); word("HARBOUR LINE", 120, 226, 14, "#d8cda4"); }
      else { for (let i = 0; i < 5; i++) lamp(16 + i * 82, 40, 68, 92, i % 2 ? "#4a3d20" : "#5a4a26"); word("SALOBRE TRAMWAYS", 215, 200, 24, "#d8cda4"); }
    } else if (name === "kiosk") { r(0, 0, w, h, "#4c5a58"); r(6, 6, w - 12, 84, "#1c2424"); lamp(12, 24, w - 24, 60, "#0e6d5c"); word("NEWS", 45, 15, 13, "#d8ffe8"); for (let i = 0; i < 6; i++) lamp(18, 32 + i * 8, 30 + (i * 17) % 26, 3, "#8effd4"); r(16, 104, 58, 6, "#121616"); r(10, 124, 70, 40, "#3a4644"); for (let i = 0; i < 6; i++) r(16, 130 + i * 5, 58, 2, "#222a2a"); bolts("#a8b4b0"); }
    else if (name === "panel") { r(0, 0, w, h, "#565c66"); r(5, 5, 70, 42, "#14181e"); lamp(8, 8, 20, 36, "#2a4a7c"); lamp(30, 8, 20, 36, "#33527e"); lamp(52, 8, 20, 36, "#23406c"); for (let i = 0; i < 6; i++) r(8 + i * 10, 52, 7, 7, "#20242a"); lamp(68, 53, 5, 5, "#ff4a30"); }
    else if (name === "cash") { r(0, 0, w, h, "#6a6248"); r(6, 6, 68, 44, "#181810"); lamp(10, 20, 60, 26, "#3c6a2a"); word("FARE BANK", 40, 13, 10, "#f0e4b0"); word("TOKENS", 40, 33, 11, "#d8ffb0"); for (let i = 0; i < 12; i++) r(12 + i % 3 * 9, 56 + (i / 3 | 0) * 9, 7, 7, "#d8d0b4"); r(46, 60, 26, 5, "#0c0c08"); r(46, 74, 26, 14, "#28261a"); bolts("#d8d0b4"); }
    else if (name === "desk") { r(0, 0, w, h, "#6c7074"); r(4, 4, 52, 36, "#0c1014"); lamp(7, 7, 46, 30, "#143c6c"); for (let i = 0; i < 5; i++) lamp(10, 11 + i * 5, 14 + (i * 13) % 24, 2, "#a8d8ff"); lamp(50, 43, 4, 3, "#70ff70"); }
    else if (name === "drawers") { r(0, 0, w, h, "#5a625c"); for (let i = 0; i < 6; i++) { const x = 4 + i % 2 * 46, y = 4 + (i / 2 | 0) * 34; r(x, y, 42, 31, "#48504a"); r(x + 1, y + 1, 40, 2, "#7c867e"); r(x + 14, y + 13, 14, 4, "#c8c8b8"); } }
    else if (name === "books" || name === "shelves") { const deep = name === "books" ? "#1c120a" : "#14181c"; r(0, 0, w, h, deep); let s = 9; const q = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let row = 0; row < 4; row++) { const y = row * h / 4; for (let x = 4; x < w - 8;) { const a = name === "books" ? 4 + q() * 7 : 16 + q() * 30, b = h / 4 * (.5 + q() * .35); if (q() < .82) { r(x, y + h / 4 - 4 - b, a, b, `hsl(${name === "books" ? q() * 60 + (q() < .4 ? 180 : 0) : 200 + q() * 30} ${name === "books" ? 40 : 14}% ${22 + q() * 22}%)`); r(x, y + h / 4 - 4 - b, 1, b, "#ffffff30"); } x += a + 1; } r(0, y + h / 4 - 4, w, 4, name === "books" ? "#6a4626" : "#5a626c"); } }
    else if (name === "map") { r(0, 0, w, h, "#c8bc94"); r(4, 4, w - 8, h - 8, "#dcd2ac"); g.strokeStyle = "#5a8aa0"; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 74); g.quadraticCurveTo(40, 60, 66, 78); g.quadraticCurveTo(90, 92, 120, 70); g.stroke(); [["#b03a28", [[10, 20], [44, 30], [70, 24], [108, 48]]], ["#2f7a52", [[20, 60], [44, 30], [60, 10]]], ["#3a4a8a", [[12, 44], [70, 24], [80, 60], [110, 66]]]].forEach(([k, p]) => { g.strokeStyle = k; g.lineWidth = 2.4; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); p.forEach((q) => r(q[0] - 2, q[1] - 2, 4, 4, "#201c10")); }); }
    else if (name === "lockers") { r(0, 0, w, h, "#46525e"); for (let i = 0; i < 3; i++) { r(i * 50 + 2, 3, 46, h - 8, "#54626e"); r(i * 50 + 2, 3, 2, h - 8, "#8896a4"); for (let k = 0; k < 4; k++) r(i * 50 + 14, 18 + k * 6, 22, 2, "#20282e"); r(i * 50 + 38, 92, 5, 14, "#b8c0c8"); } }
    else if (name === "arc") { r(0, 0, w, h, "#23262b"); g.fillStyle = "#c8a24a"; g.beginPath(); g.arc(20, 20, 12, 0, 7); g.fill(); g.fillStyle = "#14161a"; g.beginPath(); g.arc(20, 20, 8, 0, 7); g.fill(); lamp(17, 17, 6, 6, "#9ad8ff"); }
    else if (name === "keypad") { r(0, 0, w, h, "#70757c"); r(5, 5, 40, 14, "#0c100c"); lamp(9, 10, 20, 4, "#3cff6a"); for (let i = 0; i < 12; i++) r(6 + i % 3 * 14, 24 + (i / 3 | 0) * 13, 10, 9, "#16181c"); for (let i = 0; i < 12; i++) r(9 + i % 3 * 14, 27 + (i / 3 | 0) * 13, 4, 3, "#d8dce0"); }
    else if (name === "sign") { r(0, 0, w, h, "#2c3a36"); r(4, 4, w - 8, h - 8, "#c9b96a"); r(8, 8, w - 16, h - 16, "#22302c"); word("ROUTE KEYS", 90, 36, 22, "#e8dcae"); word("one tram, one key", 90, 66, 14, "#e8dcae"); }
    else if (name === "notice") { r(0, 0, w, h, "#16181a"); g.fillStyle = "#c8a520"; for (let x = -20; x < w; x += 22) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 11, h); g.lineTo(x + 21, 0); g.lineTo(x + 10, 0); g.fill(); } r(36, 3, 208, 34, "#101214"); word("STRONGROOM", 140, 21, 27, "#f0e4b0"); }
    else if (name === "slate") { r(0, 0, w, h, "#23282e"); lamp(3, 3, 29, 17, "#2a86b0"); for (let i = 0; i < 4; i++) lamp(5, 5 + i * 4, 10 + i * 13 % 15, 1, "#d8f6ff"); }
    else if (name === "paper") { r(0, 0, w, h, "#cfcabb"); word("THE LAMP", 20, 7, 8, "#1c1c1c"); r(3, 13, 34, 1, "#444"); r(4, 17, 16, 16, "#77756c"); for (let i = 0; i < 9; i++) r(i < 4 ? 23 : 4, i < 4 ? 18 + i * 4 : 38 + (i - 4) * 4, i < 4 ? 13 : 32, 1, "#6a6860"); }
    else if (name === "book") { r(0, 0, w, h, "#1e4a44"); r(3, 3, w - 6, h - 6, "#26605a"); word("NIGHT", 17, 14, 8, "#e8dcae"); word("CLERK", 17, 23, 8, "#e8dcae"); }
    else if (name === "capsule") { r(0, 0, w, h, "#98a4b4"); lamp(4, 6, 12, 18, "#3a62d0"); lamp(6, 8, 3, 14, "#c0d8ff"); }
    else if (name === "cell") { r(0, 0, w, h, "#68707c"); lamp(5, 5, 10, 10, "#4ac8ff"); }
    else if (name === "mender") { r(0, 0, w, h, "#d8ccaa"); r(11, 6, 13, 16, "#2f8a52"); r(15, 9, 5, 10, "#e8ffe8"); }
    else if (name === "key") { r(0, 0, w, h, "#d8a93c"); r(3, 3, w - 6, h - 6, "#a87818"); word("9", 28, 24, 30, "#fff0b0"); r(10, 46, 8, 6, "#fff0b0"); r(24, 44, 8, 8, "#fff0b0"); r(38, 48, 8, 4, "#fff0b0"); }
    else if (name === "door") { r(0, 0, w, h, "#59606a"); r(6, 6, w - 12, h - 12, "#474e58"); for (let i = 0; i < 4; i++) { r(14, 18 + i * 50, w - 28, 38, "#525a66"); r(14, 18 + i * 50, w - 28, 2, "#8a94a2"); r(14, 54 + i * 50, w - 28, 2, "#23272e"); } g.fillStyle = "#c8a520"; for (let x = -20; x < w; x += 24) { g.beginPath(); g.moveTo(x, 122); g.lineTo(x + 12, 122); g.lineTo(x + 24, 100); g.lineTo(x + 12, 100); g.fill(); } r(0, 98, w, 2, "#1a1c20"); r(0, 122, w, 2, "#1a1c20"); word("STAFF", 70, 111, 15, "#101214"); }
    else if (name === "eye") { r(0, 0, w, h, "#7c828c"); g.fillStyle = "#101216"; g.beginPath(); g.arc(22, 20, 14, 0, 7); g.fill(); g.fillStyle = "#3a4a66"; g.beginPath(); g.arc(22, 20, 8, 0, 7); g.fill(); lamp(36, 4, 5, 5, "#ff3020"); }
    const image = g.getImageData(0, 0, w, h);
    for (const [x, y, a, b] of shine) for (let j = Math.max(0, y); j < Math.min(h, y + b); j++) for (let i = Math.max(0, x); i < Math.min(w, x + a); i++) image.data[(j * w + i) * 4 + 3] = 140;
    return (cache[name] = image);
  }
  /* The voice on the line: a grey face, poor signal. */
  function portrait(canvas, tick = 0) {
    const g = canvas.getContext("2d", { willReadFrequently: true }), e = (x, y, a, b, f, r = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); };
    canvas.width = canvas.height = 64; g.fillStyle = "#26282a"; g.fillRect(0, 0, 64, 64);
    e(32, 28, 21, 22, "#15161a"); e(14, 38, 6, 12, "#15161a"); e(50, 38, 6, 12, "#15161a"); e(32, 72, 32, 18, "#4c545c"); g.fillStyle = "#c8ccd0"; g.beginPath(); g.moveTo(22, 54); g.lineTo(32, 64); g.lineTo(42, 54); g.lineTo(46, 60); g.lineTo(38, 64); g.lineTo(26, 64); g.lineTo(18, 60); g.fill();
    g.fillStyle = "#8a7a70"; g.fillRect(26, 44, 12, 14); e(32, 32, 14, 18, "#a69488"); e(39, 34, 7, 15, "#8a7a70"); e(32, 14, 15, 8, "#15161a"); e(22, 19, 7, 7, "#15161a", .5); e(43, 19, 6, 7, "#15161a", -.5);
    e(26, 30, 3.4, 1.7, "#e8e0d8"); e(38, 30, 3.4, 1.7, "#d8d0c8"); e(26.4, 30, 1.5, 1.7, "#201c1c"); e(38.4, 30, 1.5, 1.7, "#201c1c"); g.fillStyle = "#2c2624"; g.fillRect(22, 26, 8, 1.6); g.fillRect(34, 26, 8, 1.6); g.strokeStyle = "#d8dce0"; g.strokeRect(20.5, 27.5, 10, 6); g.strokeRect(33.5, 27.5, 10, 6); e(32, 38, 2, 1, "#70625a"); e(32, 43.6, 4.6, tick % 2 ? 1.8 : 1, "#5c3c3a");
    const im = g.getImageData(0, 0, 64, 64); let s = 77 + tick * 131; for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const k = .8 + (s % 100) / 260, v = im.data[i] * .4 + im.data[i + 1] * .4 + im.data[i + 2] * .2, j = s % 97 < 4 ? 40 : 0; im.data[i] = v * k + j; im.data[i + 1] = v * k * .97 + j; im.data[i + 2] = v * k * .94 + j; } g.putImageData(im, 0, 0);
  }

  /* ---- metal around a panel: a bar, two feet, a pipe and studs ---- */
  function metal(w, h, { left = 16, bar = 46, pipe = true, studs = "" } = {}) {
    const stud = (x, y, d) => `<path fill="url(#stud)" d="M${x} ${y - 7}L${x + 5 * d} ${y}L${x} ${y + 7}Z"/>`;
    let s = `<rect x="${left - 13}" y="-8" width="${bar}" height="4.6" rx="1" fill="url(#rod)"/><path d="M${left + bar - 13} -6H${Math.min(w - 20, left + bar + 40)}"/>`;
    s += `<rect x="${w * .7}" y="${h + 1.6}" width="12" height="3" fill="url(#rod)" stroke="none"/><rect x="${left}" y="${h + 1.6}" width="5" height="3" fill="url(#rod)" stroke="none"/>`;
    if (pipe) s += `<path d="M${w + 4} ${h - 30}V${h - 4}Q${w + 4} ${h + 4} ${w - 4} ${h + 4}H${w - 40}"/><rect x="${w - 38}" y="${h + 2.4}" width="26" height="3.6" rx="1" fill="url(#rod)" stroke="none"/>`;
    if (studs.includes("l")) s += stud(-1, h * .2, -1) + stud(-1, h * .42, -1); if (studs.includes("r")) s += stud(w + 1, h * .24, 1) + stud(w + 1, h * .5, 1);
    if (studs.includes("w")) s += `<path d="M${w - 6} -6H${w + 9}V${h * .2}M${w + 9} ${h * .54}V${h * .8}H${w + 3}M-8 -4V${h * .22}M-8 ${h * .62}V${h * .9}M6 ${h + 1}V${h + 16}H-9"/>`;
    return `<svg class="metal" aria-hidden="true" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${s}</svg>`;
  }
  const metals = '<svg width="0" height="0" class="defs" aria-hidden="true"><defs><linearGradient id="rod" x2="0" y2="1"><stop offset="0" stop-color="#4a4744"/><stop offset=".35" stop-color="#c4c0ba"/><stop offset="1" stop-color="#2a2826"/></linearGradient><linearGradient id="stud"><stop offset="0" stop-color="#b8b4ae"/><stop offset="1" stop-color="#3a3836"/></linearGradient></defs></svg>';

  window.ART = { figure, inside, muscle: muscle(), IMPLANT, ITEM, ticket, wave, bell, crest, defs: defs + metals, picture, portrait, metal };
})();
