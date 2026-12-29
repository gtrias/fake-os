"use strict";
/* The screens away from the ship: diary frame, habitat, rover, base. Same shape as ship.js. */
(function (root) {
  const { esc, n, E, M, B, T, L, F, O, C, D, P, arc, ticks, G, rnd, ship } = typeof module !== "undefined" ? require("./draw.js") : root.DRAW;
  const pad = (v, k = 2) => String(Math.floor(v)).padStart(k, "0");
  const wob = (t, i, a) => a * Math.sin(t * .7 + i * 2.3) * Math.cos(t * .31 + i);
  const poly = (pts, fill, o = "") => `<path d="M${pts.map((p) => p.map(n).join(" ")).join("L")}Z" fill="${fill}"${o}/>`;

  /* ---------------- fields and contours, for the maps ---------------- */
  const smooth = (seed, w, h) => {                    /* value noise on a w x h lattice */
    const r = rnd(seed), v = Array.from({ length: w * h }, r), f = (t) => t * t * (3 - 2 * t);
    return (x, y) => { const i = Math.max(0, Math.min(w - 2, Math.floor(x))), j = Math.max(0, Math.min(h - 2, Math.floor(y))), a = f(Math.min(1, x - i)), b = f(Math.min(1, y - j)), q = (p, k) => v[k * w + p]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  };
  const contour = (f, x0, y0, w, h, s, level) => {     /* marching squares */
    let d = ""; const nx = Math.round(w / s), ny = Math.round(h / s);
    const v = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(f(i * s, j * s) - level);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = v[j * (nx + 1) + i], b = v[j * (nx + 1) + i + 1], c = v[(j + 1) * (nx + 1) + i + 1], e = v[(j + 1) * (nx + 1) + i], p = [];
      if ((a < 0) !== (b < 0)) p.push([i + a / (a - b), j]); if ((b < 0) !== (c < 0)) p.push([i + 1, j + b / (b - c)]);
      if ((c < 0) !== (e < 0)) p.push([i + e / (e - c), j + 1]); if ((e < 0) !== (a < 0)) p.push([i, j + a / (a - e)]);
      for (let k = 0; k + 1 < p.length; k += 2) d += `M${n(x0 + p[k][0] * s)} ${n(y0 + p[k][1] * s)}L${n(x0 + p[k + 1][0] * s)} ${n(y0 + p[k + 1][1] * s)}`;
    }
    return d;
  };

  /* ---------------- S2: the frame of the diary cameras ---------------- */
  const CAMS = [
    { a: "DEN", b: "BUNKS", sep: "  ", sol: 212, time: [6, 53], air: [12.48, 20.79, 21.15] },
    { a: "DEN", b: "GARDEN", sep: ">", sol: 212, time: [11, 4], air: [12.49, 20.81, 22.93] },
    { a: "MOLE 2", b: "DASHCAM", sep: ">", sol: 212, time: [15, 27], air: [12.47, 20.97, 17.68] },
  ];
  const grad = (id, a, b, c, v = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v}"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  const rooms = [
    () => {                                            /* bunks: a dim round room, a lit door behind, a desk in front */
      let s = `<defs>${grad("wall", "#141a18", "#2b3431", "#101513")}${grad("floor", "#1d2422", "#0d1110", "#060807")}<radialGradient id="door"><stop offset=".55" stop-color="#e9efe6"/><stop offset=".8" stop-color="#8fa09a"/><stop offset="1" stop-color="#26302d"/></radialGradient><radialGradient id="lamp"><stop offset="0" stop-color="#f3efcf" stop-opacity=".8"/><stop offset="1" stop-color="#f3efcf" stop-opacity="0"/></radialGradient></defs>` + F(0, 0, 1280, 546, "url(#wall)");
      for (let i = 0; i < 9; i++) s += L(`M${-80 + i * 30} ${-10 - i * 4}Q640 ${150 - i * 26} ${1360 - i * 30} ${-10 - i * 4}`, i % 2 ? "#3a4541" : "#0c100f", 14 - i);
      s += poly([[0, 420], [330, 350], [950, 350], [1280, 420], [1280, 546], [0, 546]], "url(#floor)");
      for (const x of [330, 455, 830, 950]) s += F(x, 82, 10, 272, "#0c100f") + F(x + 2, 82, 3, 272, "#4b5753");
      /* bunks on the left */
      for (let k = 0; k < 3; k++) { const y = 128 + k * 74; s += poly([[90, y], [326, y + 12], [326, y + 28], [90, y + 26]], "#525d58") + poly([[90, y - 14], [300, y], [326, y + 12], [90, y]], "#8a948d") + poly([[96, y - 22], [150, y - 18], [150, y - 5], [96, y - 8]], "#b9c0b6") + F(340, y - 30, 105, 58, "#1a211f") + F(344, y - 26, 97, 50, "#232c29"); }
      /* door */
      s += C(640, 205, 122, "#0a0d0c", 26) + `<circle cx="640" cy="205" r="112" fill="url(#door)"/>` + C(640, 205, 122, "#69756f", 4) + C(640, 205, 100, "#4a5550", 5) + L("M640 95V315M530 205H750", "#59645f", 9) + ticks2(640, 205, 134) + F(560, 322, 160, 30, "#141918");
      /* lockers on the right */
      for (let k = 0; k < 2; k++) s += poly([[985 + k * 118, 62 - k * 14], [1095 + k * 122, 44 - k * 18], [1095 + k * 122, 372 + k * 22], [985 + k * 118, 352 + k * 18]], "#47524d") + L(`M${1085 + k * 118} ${190}v40`, "#aeb8b2", 5) + L(`M${995 + k * 118} ${84 - k * 14}l0 250`, "#5c6862", 2);
      /* desk, lamp, cup, sheets, an empty chair */
      s += poly([[500, 372], [610, 362], [615, 505], [490, 510]], "#1b2220") + L("M505 372Q556 352 606 363", "#6e7a74", 5) + poly([[0, 486], [1280, 470], [1280, 546], [0, 546]], "#6e7468") + poly([[720, 476], [990, 470], [1040, 516], [700, 524]], "#a9ad98") + L("M740 484l236 -4M738 492l246 -5M734 500l262 -6M730 508l274 -7", "#7d8272", 1.5) + poly([[180, 494], [380, 488], [420, 530], [160, 538]], "#b7baa4");
      s += L("M250 520q40 -22 90 -8t60 -8M230 506q50 10 110 -4", "#7a7f6c", 1.5) + poly([[1080, 470], [1140, 468], [1134, 416], [1086, 418]], "#c9cfc6") + L("M1140 430q22 2 18 18t-20 10", "#c9cfc6", 5) + L("M1215 476V330L1130 262", "#121614", 9) + poly([[1080, 262], [1150, 226], [1168, 262], [1112, 296]], "#d4d2b2") + `<ellipse cx="1080" cy="440" rx="220" ry="130" fill="url(#lamp)"/>`;
      return s;
    },
    () => {                                            /* garden: rows of leaves under foil */
      const r = rnd(12); let s = `<defs>${grad("foil", "#3c4140", "#8d9391", "#6d6a64")}${grad("soil", "#8a4a34", "#6e3424", "#3a1a12")}</defs>` + F(0, 0, 1280, 546, "url(#foil)");
      for (let i = 0; i < 46; i++) { const x = i * 29 + r() * 14, w = 6 + r() * 18; s += poly([[x, 0], [x + w, 0], [x + w * .6 + (x - 640) * -.05, 300], [x + (x - 640) * -.05, 300]], r() > .5 ? "#e6ebe9" : "#59605f", ` opacity="${n(.1 + r() * .25)}"`); }
      s += `<path d="M0 270Q640 130 1280 270V546H0Z" fill="url(#soil)"/>`;
      s += F(650, 0, 12, 260, "#454b49") + F(760, 0, 12, 262, "#454b49") + F(640, 60, 146, 12, "#5b6260") + F(652, 100, 118, 160, "#8f9694") + F(662, 112, 98, 60, "#c9cfcc") + F(662, 182, 98, 66, "#6c7371") + L("M700 0V60M722 0V60", "#d7dcd9", 4);
      const rows = []; for (let k = 0; k < 8; k++) { const t = k / 7, y = 230 + 290 * t * t, c = 4 + k; for (let i = -9; i <= 9; i++) rows.push([625 + i * (66 + 96 * t) + r() * 12, y + Math.abs(i) * (7 - 3 * t) + r() * 8, .42 + 1.1 * t]); }
      for (const [x, y, q] of rows) { if (x < -40 || x > 1320) continue; s += `<ellipse cx="${n(x)}" cy="${n(y + 4 * q)}" rx="${n(24 * q)}" ry="${n(6 * q)}" fill="#1f0d08" opacity=".55"/>`; let leaf = ["", "", ""]; for (let i = 0; i < 34; i++) { const up = r(), d = (r() - .5) * 46 * q * (1.1 - .75 * up), cx = x + d, cy = y - (3 + 48 * up) * q, w = (2.2 + r() * 3.6) * q; leaf[i % 3] += `M${n(cx - w)} ${n(cy)}q${n(w)} ${n(-w * 1.1)} ${n(2 * w)} 0q${n(-w)} ${n(w * .9)} ${n(-2 * w)} 0z`; } s += `<path d="${leaf[0]}" fill="#16280f"/><path d="${leaf[1]}" fill="#2c4a20"/><path d="${leaf[2]}" fill="#557838"/>`; }
      return s;
    },
    () => {                                            /* rover: windscreen, plain, empty seat */
      let s = `<defs>${grad("sky", "#c79a78", "#e2b48d", "#d69a70")}${grad("plain", "#b5663f", "#8e4629", "#5c2b19")}${grad("cab", "#2a2724", "#3f3a35", "#171513")}</defs>` + F(0, 0, 1280, 546, "url(#cab)");
      const view = [[470, 96], [1090, 70], [1215, 250], [1160, 330], [500, 318]], small = [[96, 120], [392, 100], [414, 306], [70, 330]];
      s += `<clipPath id="glass"><path d="M${view.map((p) => p.join(" ")).join("L")}ZM${small.map((p) => p.join(" ")).join("L")}Z"/></clipPath><g clip-path="url(#glass)">` + F(0, 0, 1280, 250, "url(#sky)") + `<path d="M0 232L120 214L210 176L300 204L420 226L560 214L700 170L770 136L850 182L960 204L1070 168L1180 210L1280 220V400H0Z" fill="#a4684a"/><path d="M0 250L300 238L640 244L900 232L1280 246V400H0Z" fill="url(#plain)"/>`;
      const r = rnd(5); for (let i = 0; i < 70; i++) { const y = 250 + r() * 90, w = (y - 240) * .22 * (0.4 + r()); s += `<ellipse cx="${n(r() * 1280)}" cy="${n(y)}" rx="${n(w)}" ry="${n(w * .4)}" fill="${r() > .4 ? "#5d2f1d" : "#d08a62"}"/>`; }
      s += L("M640 400L742 236M860 400L764 236", "#6d3822", 9, ' opacity=".6"') + "</g>";
      for (const w of [view, small]) s += `<path d="M${w.map((p) => p.join(" ")).join("L")}Z" fill="none" stroke="#0e0c0b" stroke-width="22" stroke-linejoin="round"/><path d="M${w.map((p) => p.join(" ")).join("L")}Z" fill="none" stroke="#6a625a" stroke-width="3" stroke-linejoin="round"/>`;
      s += L("M430 0L442 340M1130 0L1240 230", "#55504a", 20) + poly([[0, 392], [1280, 356], [1280, 546], [0, 546]], "#211e1b") + L("M0 392L1280 356", "#6a625a", 4);
      for (const [x, y] of [[560, 392], [730, 386], [900, 380]]) { s += `<g transform="translate(${x} ${y}) rotate(-1.6)">` + F(0, 0, 146, 104, "#0c0b0a") + F(9, 9, 128, 86, "#032a0d") + O(28, 22, 90, 58, "#c07c22", 1.5) + L("M34 66q20 -30 40 -16t36 -22", "#8fb79a", 1.5) + [0, 1, 2, 3].map((i) => F(12, 20 + i * 16, 12, 9, i ? "#c07c22" : "#f0962c") + F(122, 20 + i * 16, 12, 9, "#c07c22")).join("") + "</g>"; }
      s += `<g transform="translate(236 0)"><path d="M120 546V300Q124 236 190 230H270Q330 236 338 300L356 546Z" fill="#8d867a"/><path d="M152 546V312Q156 268 200 262H262Q304 268 310 312L322 546Z" fill="#b1a99a"/><path d="M196 232V190Q232 174 268 190V232Z" fill="#9d9587"/>` + L("M176 300L246 420L236 546M298 300L246 420", "#d4702a", 13) + F(232, 408, 28, 26, "#26231f") + "</g>";
      return s;
    },
  ];
  function ticks2(x, y, r) { let s = ""; for (let i = 0; i < 16; i++) { const [a, b] = P(x, y, r, i * 22.5 + 11); s += D(a, b, 5, "#7c8882"); } return s; }
  const LAV = "#c8d0e8";
  const diary = {
    size: [1280, 546], tall: [520, 760],
    draw: (S, tall) => { const s = `<g>${rooms[S.cam]()}</g>`; return `<g class="room">${tall ? `<g transform="translate(-${[700, 560, 640][S.cam]} 0) scale(1.392)">${s}</g>` : s}</g>` + (S.grain ? F(0, 0, 1280, 760, "url(#grain)", ' opacity=".2"') : "") + F(0, 0, tall ? 520 : 1280, tall ? 760 : 546, "url(#edge)") + F(0, 0, 1280, 760, "url(#lines)") + `<defs>${S.grain ? `<pattern id="grain" width="160" height="160" patternUnits="userSpaceOnUse"><image href="${S.grain}" width="160" height="160"/></pattern>` : ""}<radialGradient id="edge" cx=".5" cy=".48" r=".72"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".72"/></radialGradient><pattern id="lines" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3L3 0" stroke="#000" stroke-width=".7" opacity=".22"/></pattern></defs>`; },
    live(S, tall) {
      const c = CAMS[S.cam], [W, H] = tall ? diary.tall : diary.size, t = S.slow, k = tall ? 1.25 : 1, now = c.time[0] * 60 + c.time[1] + t / 60, x = 78, right = W - 66;
      const X = tall ? 30 : 78, R0 = tall ? W - 30 : W - 57;
      let s = L(`M${X - 11} ${36}V${H - 28}`, LAV, 1.6) + L(`M${R0} 36V${H - 28}M${X - 17} 273h6M${R0} 273h6`, LAV, 1.6) + L(`M${W / 2 - 33} 28h66M${W / 2} 28v9M${W / 2 - 33} ${H - 28}h66M${W / 2} ${H - 28}v-9`, LAV, 1.4, ' opacity=".8"');
      s += T(X, 43 * (tall ? 1.02 : 1), "MISSION DAY", 20 * k, LAV, ' font-weight="500" letter-spacing=".15em"') + F(X - 1, 59, 150 * k, 41 * k, LAV, ' opacity=".9"') + T(X + 6, 59 + 32 * k, "SOL", 32 * k, "#343a4a", ' font-weight="700" letter-spacing=".04em"') + T(X + 142 * k, 59 + 32 * k, c.sol + S.days, 32 * k, "#343a4a", ' text-anchor="end" font-weight="500"');
      const read = (px, py, label, value, unit) => T(px, py, label, 14.5 * k, LAV, ' font-weight="500"') + T(px, py + 32 * k, value, 31 * k, LAV, ' font-weight="300"') + `<circle cx="${n(px + 124 * k)}" cy="${n(py + 13 * k)}" r="${24 * k}" fill="#8a94b0" opacity=".28"/>` + L(arc(px + 124 * k, py + 13 * k, 23 * k, -60, 250), LAV, 3.6 * k) + T(px + 124 * k, py + 18.5 * k, unit, 16.5 * k, LAV, M + ' font-weight="700"');
      const y0 = tall ? 190 : 179, dy = 69 * k;
      s += read(X, y0, "PRESSURE", (c.air[0] + wob(t, 1, .02)).toFixed(2), "PSI") + read(X, y0 + dy, "OXYGEN", (c.air[1] + wob(t, 2, .03)).toFixed(2), "%") + read(X, y0 + 2 * dy, "TEMP", (c.air[2] + wob(t, 3, .06)).toFixed(2), "C") + T(X, y0 + 3 * dy, "ENVIRONMENT", 14.5 * k, LAV, ' font-weight="500" letter-spacing=".04em"');
      s += T(R0 - 12, 43 + (tall ? 90 : 0), `TIME ${pad(now / 60 % 24)} ${pad(now % 60)}`, 16 * k, LAV, E + ' font-weight="700" letter-spacing=".07em"');
      if (S.rec || S.entry) s += T(R0 - 12, 70 + (tall ? 98 : 0), `LOG ENTRY > ROURE #${pad(S.entries.length + 1, 3)}`, 16 * k, LAV, E + ' font-weight="700" letter-spacing=".07em"');
      if (S.rec) s += (Math.floor(t * 1.4) % 2 || S.still ? D(R0 - 20, 92 + (tall ? 108 : 0), 6 * k, "#e2483a") : "") + T(R0 - 34, 97 + (tall ? 108 : 0), "REC", 14 * k, LAV, E + ' font-weight="700"');
      if (S.cam === 2) { const q = R0 - 152 * k, yy = tall ? 420 : 296; s += read(q, yy, "CELL", (96.78 - t / 900).toFixed(2), "%") + read(q, yy + dy, "CAB PRES.", (12.46 + wob(t, 5, .02)).toFixed(2), "PSI") + read(q, yy + 2 * dy, "MODE", S.driving ? "DRV" : "PRK", S.driving ? "D" : "P") + (tall ? "" : T(q, H - 24, "ROVER STATUS", 14, LAV, ' font-weight="500"')); }
      const by = H - 60 * k + (tall ? 6 : 0);
      s += `<text x="${X}" y="${by}" font-size="${(tall ? 34 : 40) * k}" fill="${LAV}" letter-spacing=".075em"><tspan font-weight="700">${esc(c.a)}</tspan><tspan font-weight="700">${c.sep === ">" ? " &gt; " : "&#160;&#160;"}</tspan><tspan font-weight="300">${c.b}</tspan></text>` + T(X, H - (tall ? 40 : 32), `CONNECTED:0022${S.cam}0202RVLL-2-41020${40 + S.cam}-23-3`, 11 * k, LAV, ' font-weight="700" letter-spacing=".045em"');
      if (S.entry) s += T(tall ? W / 2 : W / 2 + 60, tall ? H - 160 : H - 92, `“${S.entry.slice(-(tall ? 34 : 64))}”`, 22, "#fff", M + ' font-weight="500"');
      return s;
    },
    hits: [], crops: null,
  };

  /* ---------------- S3: the habitat ---------------- */
  const INK = "#262626", CYAN = "#27e6e6", AQ = "#2fa59f";
  const MAP = [312, 66, 657, 574];
  const NAMES = [["acidalia", "planitia", 706, 168, 23], ["temple", "terra", 486, 236, 23], ["chryse", "planitia", 647, 287, 23], ["luna", "planum", 518, 380, 15], ["syria", "planum", 336, 503, 16], ["arabia", "terra", 905, 300, 16]];
  const DEN = [669, 230], POD = [860, 420];
  /* Wind, km/h: a front in the north that comes down, a hollow in the south-east and a warm cell in the west. Our own. */
  const wind = (hour) => (x, y) => {
    const u = x / 657, v = y / 574, h = hour / 24, bump = (a, b, p, q) => Math.exp(-(((u - a) / p) ** 2) - ((v - b) / q) ** 2);
    const top = v - (.17 + .16 * bump(.42, v, .13, 1) - .07 * bump(.68, v, .16, 1) - .12 * bump(0, v, .12, 1) + .32 * h), side = .83 - .17 * bump(u, .78, 1, .12) + .10 * bump(u, .3, 1, .2) - .30 * h - u;
    const raw = -Math.log(Math.exp(-top * 14) + Math.exp(-side * 14)), inside = raw < 0 ? raw * 2.6 : raw;      /* above 0 behind the front */
    return 46 + 128 / (1 + Math.exp(inside * .8 + .4)) + 44 * bump(.02, .74, .24, .2) - 40 * bump(.85, .84, .13, .12) * (1 - h);
  };
  const at = (hour, [x, y]) => Math.round(Math.max(4, wind(hour)(x - MAP[0], y - MAP[1])));
  const coast = (() => { const a = smooth(17, 24, 21), b = smooth(23, 70, 60), f = (x, y) => a(x / 74 + 1, y / 74 + 1) + .17 * b(x / 15, y / 15); return contour(f, 312, 66, 657, 574, 6, .62) + contour(f, 312, 66, 657, 574, 6, .84) + contour((x, y) => a(x / 130 + 9, y / 130 + 4), 312, 66, 657, 574, 9, .5); })();
  const cache = {};
  const front = (hour) => cache[hour] ??= (() => { const f = wind(hour); let s = ""; for (let i = 0; i < 18; i++) s += L(contour(f, 312, 66, 657, 574, 8, 53 + i * 6.3), "url(#front)", 1.2, ` opacity="${i > 9 ? .95 : .7}"`); return `<g filter="url(#glow)" opacity=".62">${L(contour(f, 312, 66, 657, 574, 14, 128), "url(#front)", 30)}</g>` + s; })();
  const frame = (word, sub, top) => { let s = F(0, 0, 1200, 675, INK); for (let y = 3; y < (top ? 88 : 26); y += 4) s += L(`M0 ${y}H1200`, "#2f2f2f", 1); const ty = top ? 112 : 46; return s + L(`M0 ${top ? 72 : 26}H1200`, "#4a4a4a", 1) + L(`M0 ${ty}H1200M0 ${top ? 580 : 656}H1200${top ? "M0 623H1200" : ""}`, "#686868", 1.4) + L(`M${top ? 149 : 83} ${ty}V${top ? 580 : 656}`, "#5a5a5a", 1.2) + L(`M${top ? 99 : 47.5} 0V${top ? 350 : 210}`, "#fff", 1.6) + `<text transform="translate(${top ? 86 : 40} ${top ? 350 : 209}) rotate(-90)" font-size="${top ? 58 : 31}" fill="#fff" font-weight="400">${word}</text><text transform="translate(${top ? 126 : 61} ${top ? 350 : 209}) rotate(-90)" font-size="${top ? 20 : 12}" fill="#4e4e4e">${sub}</text>` + F(top ? 137 : 65.5, top ? 328 : 199, 2.4, top ? 22 : 11, "#999") + F(16, top ? 90 : 35.5, 5, 5, "#4c4c4c") + F(29, top ? 90 : 35.5, 5, 5, "#4c4c4c"); };
  const tag = (x, y, w, s, z) => F(x, y, w, z * 1.55, "#fff") + T(x + 4, y + z * 1.13, s, z, "#222");
  const column = (x, right) => {
    const r = rnd(right ? 8 : 4), row = (y) => Array.from({ length: 5 }, (_, i) => T(x, y + i * 9.85, (170 + r() * 600).toFixed(6), 8, "#e4e4e4") + T(x + 55, y + i * 9.85, "00" + (1 + Math.floor(r() * 8)), 7.5, "#777") + T(x + 81, y + i * 9.85, ["RS", "FH", "MR", "DH", "SH"][i], 7.5, "#2a6f6b")).join("") + F(x, y + 48, 66, 9.5, "#234a49") + T(x + 4, y + 55, "module section 01", 7, "#7fb9b4") + T(x, y + 72.5, "100.203.209", 7, "#7a7a7a");
    let s = row(230) + row(547); for (let i = 0; i < 16; i++) { const y = 330 + i * 12.35; if (i === 4) s += F(x - 1, y - 7.5, 82, 9.5, "#24403f"); const a = r() * 100; s += T(x + 2, y, i === 10 ? "- - -" : `${a.toFixed(a < 12 ? 1 : 0)} - ${(a * 1.4 + 1).toFixed(a < 12 ? 1 : 0)}`, 7.5, CYAN, B) + T(x + 48, y, "PVHS - HC", 7, "#a8a8a8"); } return s;
  };
  const weather = {
    size: [1200, 675],
    draw() {
      let s = `<defs><radialGradient id="front" gradientUnits="userSpaceOnUse" cx="320" cy="500" r="560"><stop offset=".1" stop-color="#b0247f"/><stop offset=".34" stop-color="#4a2f9e"/><stop offset=".55" stop-color="#2b72c4"/><stop offset=".78" stop-color="#2fc4d0"/><stop offset="1" stop-color="#2fd6d0"/></radialGradient><filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="16"/></filter><radialGradient id="warm" gradientUnits="userSpaceOnUse" cx="330" cy="480" r="260"><stop offset="0" stop-color="#5a0f44" stop-opacity=".75"/><stop offset=".6" stop-color="#2a1050" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><clipPath id="map"><rect x="312" y="66" width="657" height="574"/></clipPath></defs>` + frame("weather", "wind over the den, next sol");
      s += T(107, 38, "actual location", 7.5, "#8a8a8a") + T(1000, 38, "actual destination", 7.5, "#8a8a8a") + T(119, 115.5, "den", 66, CYAN, ' font-weight="200"') + T(1013, 115.5, "pod", 66, CYAN, ' font-weight="200"') + tag(122, 132, 70, "mast 2 readings", 7) + tag(1016, 132, 70, "mast 5 readings", 7);
      for (const x of [123, 1017]) { s += F(x + 27, 164, 4.4, 14, AQ) + F(x + 27, 182, 4.4, 14, AQ) + T(x + 43, 175, "EXPECTED SPEED", 10.8) + T(x + 43, 193, "ABORT SPEED", 10.8) + T(x + 136, 175, "kph", 11.5, CYAN) + T(x + 136, 193, "kph", 11.5, CYAN) + T(x + 19, 193, "150", 11.5, "#fff", E + B); }
      return s + column(124) + column(1018, true) + F(312, 66, 657, 574, "#000") + F(312, 66, 657, 574, "url(#warm)");
    },
    live(S) {
      let s = `<g clip-path="url(#map)">${front(S.hour)}${L(coast, "#d6e4ea", .8, ' opacity=".5"')}`;
      let g = ""; for (let x = 332; x < 969; x += 53.2) g += `M${n(x)} 66V640`; for (let y = 131; y < 640; y += 63.3) g += `M312 ${n(y)}H969`; s += L(g, "#8a8a8a", .8, ' opacity=".7"');
      let t = ""; for (let x = 312; x < 969; x += 5.3) t += `M${n(x)} 203v3M${n(x)} 434v3`; s += L("M312 205H969M312 436H969" + t, "#bbb", 1);
      s += "</g>" + NAMES.map(([a, b, x, y, z]) => T(x, y, a, z, "#cfd6d8", M) + T(x, y + z, b, z, "#cfd6d8", M)).join("") + O(312, 66, 657, 574, AQ, 1.4);
      const pin = ([x, y], name) => `<path d="M${x - 5.5} ${y - 2}a5.5 5.5 0 1 1 11 0q0 4 -5.5 10q-5.5 -6 -5.5 -10z" fill="none" stroke="#ddd" stroke-width="1.5"/>` + D(x, y - 2, 1.8, "#ddd") + F(x + 10, y - 8, 36, 17, "#c9d6da", ' opacity=".9"') + T(x + 28, y + 5, name, 12, "#28434d", M + B);
      s += pin(DEN, "DEN") + pin(POD, "POD");
      if (S.probe) { const v = at(S.hour, S.probe), [x, y] = S.probe; s += C(x, y, 9, CYAN, 1.5) + L(`M${x - 14} ${y}h28M${x} ${y - 14}v28`, CYAN, 1) + F(Math.min(x + 14, 905), y - 24, 62, 17, "#0c2a2c") + T(Math.min(x + 18, 909), y - 11.5, `${v} kph`, 12, v >= 150 ? "#ff6fb8" : "#fff", B); }
      for (const [x, p] of [[123, DEN], [1017, POD]]) { const v = at(S.hour, p); s += T(x + 19, 175, v, 11.5, v >= 150 ? "#ff6fb8" : "#9a9a9a", E + B); }
      return s + T(960, 82, `SOL ${212 + (S.hour ? "" : "")} + ${pad(S.hour)} H`, 10, "#ccc", E);
    },
    hits: [[312, 66, 657, 574, "probe", "Wind map: press a place to read its wind"]],
    crops: [[312, 66, 657, 574], [96, 60, 206, 145], [990, 60, 206, 145]],
  };
  /* Soil: a turning core of grains and three curves */
  const grains = (() => { const r = rnd(77), out = []; for (let i = 0; i < 6400; i++) { const low = i % 3 === 0, y = low ? .77 + .23 * r() : .02 + .75 * r(), q = low ? .9 + .1 * r() : Math.sqrt(.15 + .85 * r()); out.push([r() * 6.283, q, y, low ? (r() > .25 ? 2 : 3) : y < .1 && r() > .4 ? 4 : r() > .12 ? (r() > .5 ? 0 : 1) : 3]); } return out; })();
  const TINT = ["#d8206f", "#9a1c5e", "#3fb6e2", "#4a68d0", "#b9b9b9"];
  const curve = (seed, y, f) => { const r = rnd(seed); let d = ""; for (let x = 0; x <= 306; x += 3) d += `${d ? "L" : "M"}${870 + x} ${n(y - f(x / 306, r))}`; return d; };
  const BANDS = [["top crust", "11.4", "0.12"], ["clay and salt", "6.8", "0.61"], ["frost line", "38.2", "0.94"]];
  const soil = {
    size: [1200, 675],
    draw() {
      let s = frame("sample", "core taken by the mole", true) + T(185, 95, "soil core sample", 10.5, "#8a8a8a") + T(183, 245, "soil", 131, CYAN, ' font-weight="200"') + tag(186, 278.5, 141, "drawn from the sieve", 12.5) + F(397, 113, 803, 467, "#181818") + L("M397 112V580", "#4a4a4a", 1);
      s += T(192, 330, "S", 12) + T(214, 330, "294", 12, CYAN) + T(256, 330, "100.984", 12, "#8a8a8a") + T(192, 349, "G", 12) + T(214, 349, "020", 12, CYAN) + T(256, 349, "102.302", 12, "#8a8a8a");
      for (const y of [149, 550]) { let d = `M443 ${y}H797M443 ${y - 8}v16M797 ${y - 8}v16`; for (let x = 449; x < 797; x += 5.7) d += `M${n(x)} ${y}v${y < 300 ? 4 : -4}`; s += L(d, "#b5b5b5", 1.2); } let g = ""; for (let y = 172; y < 545; y += 11) g += `M443 ${y}H797`; s += L(g, "#262626", 1);
      const box = [[168, "a", "A"], [304, "b", "B"], [440, "c", "C"]];
      for (const [y, a, b] of box) s += F(837, y, 340, 114, "#101010") + O(837, y, 340, 114, "#6a6a6a", 1.2) + T(1168, y + 17, `[${a}]`, 11, "#ddd", E) + T(821, y + 53, b, 11, AQ, M) + ["10⁴", "10³", "10²"].map((_, i) => T(845, y + 19 + i * 34, "10" + "432"[i], 9.5, "#6a6a6a")).join("");
      s += L(curve(2, 254, (x, r) => 6 + 11 * r() * r() + 34 * Math.exp(-(((x - .28) / .012) ** 2)) + 30 * Math.exp(-(((x - .06) / .01) ** 2)) + 22 * Math.exp(-(((x - .43) / .01) ** 2)) + 26 * Math.exp(-(((x - .72) / .008) ** 2))), AQ, 1.6) + L(curve(5, 372, (x, r) => 13 * r() + 12 * Math.sin(x * 7) + 9 * Math.sin(x * 19) + 10), AQ, 1.6) + L(curve(9, 516, (x) => 8 + 26 * Math.exp(-(((x - .2) / .1) ** 2)) + 30 * Math.exp(-(((x - .72) / .16) ** 2)) + 3 * Math.sin(x * 50) * (x < .2 ? 1 : 0)), AQ, 1.6);
      return s + O(950, 204, 13, 13, "#ddd", 1) + O(975, 362, 13, 13, "#ddd", 1) + O(927, 478, 13, 13, "#ddd", 1);
    },
    live(S) {
      const d = ["", "", "", "", ""], back = ["", "", "", "", ""], k = S.band;
      for (const [a, q, y, c] of grains) { const b = a + S.turn, x = 628 + Math.sin(b) * q * 101, z = Math.cos(b) * q, yy = 196 + y * 304 + z * 19; (z < -.2 ? back : d)[c] += `M${n(x)} ${n(yy)}h${z > .3 ? 3.2 : 2.2}`; }
      let s = back.map((p, i) => L(p, TINT[i], 2.2, ' opacity=".4"')).join("") + d.map((p, i) => L(p, TINT[i], 2.8)).join("") + `<ellipse cx="628" cy="430" rx="102" ry="19" fill="none" stroke="#49c4ea" stroke-width="1" opacity=".6"/>`;
      const y = [200, 300, 470][k]; s += L(`M500 ${y}H524M732 ${y}H797`, CYAN, 1.5) + O(524, y - [10, 90, 38][k], 208, [34, 190, 72][k], CYAN, 1, ' opacity=".55"') + T(797, y - 5, BANDS[k][0], 11, "#fff", E);
      s += T(194, 403, BANDS[k][0], 13, CYAN) + T(194, 424, "salt:", 12) + T(327, 424, BANDS[k][1] + " %", 12, "#8a8a8a", E) + T(194, 440, "water:", 12) + T(327, 440, BANDS[k][2], 12, "#8a8a8a", E) + T(194, 499, "core 31", 13, CYAN) + T(194, 520, "latitude:", 12) + T(327, 520, "31.9274", 12, "#8a8a8a", E) + T(194, 536, "depth:", 12) + T(327, 536, "0.42 m", 12, "#8a8a8a", E);
      return s + [["(02) 6.82 kJ", 980, 196], ["-74.87 kJ", 1000, 394], ["6.155 J K", 975, 468]].map(([t, x, yy], i) => T(x, yy, t, 13, i === k ? "#fff" : "#8f8f8f", i === 2 ? M : "")).join("");
    },
    hits: [[520, 190, 216, 34, "band:0", "Top crust"], [520, 226, 216, 180, "band:1", "Clay and salt"], [520, 410, 216, 110, "band:2", "Frost line"]],
    crops: [[440, 135, 414, 425], [176, 120, 216, 430], [812, 155, 376, 410]],
  };

  /* ---------------- S4: the rover, four tablets ---------------- */
  const OR = "#ed9028", LINE = "#a66d1e", GN = "#011e07", PALE = "#5b7a64";
  const LEFT = ["NAVIGATION", "CAMERAS", "POR", "EVA", "SYSTEM", "QUICK ATT.", "DOCKING", "RATES"], RIGHT = ["NOM HGT", "ACTIVE SUSP", "CASTOR", "CAR MODE", "AUTO LEVEL"], ROWS = [62, 107.3, 152.5, 197.6, 242.7, 287.9, 333, 378];
  const TAB = [[0, 0, "ROVER GPS", 111], [590, 0, "ROVER AIRLOCK", 146], [0, 462, "ROVER VIDEO", 127], [590, 462, "ROVER DRIVE", 127]];
  const POINTS = [["P01", 174, 170], ["P02", 323, 301], ["P03", 420, 146], ["FAR 2", 259, 219]];
  const START = [330, 196];
  const btn = (x, y, w, s, on, white) => (on ? F(x, y, w, 25, OR) : "") + O(x, y, w, 25, on ? "#fff" : white ? "#ddd" : LINE, on ? 1.8 : 1.2) + T(x + w / 2, y + 16.2, s, 8.8, on ? "#1a1000" : "#fff", M + ' letter-spacing=".05em"');
  const shell = ([dx, dy, name, w]) => F(dx + 18, dy + 20, w, 26, "#4d4d4d") + F(dx + 557, dy + 20, 30, 26, "#4d4d4d") + L(`M${dx + 18} ${dy + 45}H${dx + 587}`, "#5a5a5a", 1.5) + L(`M${dx + 18} ${dy + 54.5}H${dx + 587}`, "#8a8a8a", 1.5) + F(dx + 18, dy + 56, 569, 364, GN) + L(`M${dx + 18} ${dy + 420.5}H${dx + 587}`, "#9aa79c", 1.5)
    + T(dx + 18 + w / 2, dy + 38, name, 14, "#fff", M) + F(dx + w + 31, dy + 30, 6, 6, "#777") + T(dx + w + 45, dy + 37.5, "IP: 10.030.212", 13.5, OR) + T(dx + 572, dy + 37.5, "M2", 13, "#fff", M) + F(dx + 153, dy + 428, 128, 10, "#5a3b0d") + F(dx + 288, dy + 428, 298, 10, "#5a3b0d")
    + T(dx + 18, dy + 450.5, "12.0", 9.2) + T(dx + 153, dy + 450.5, "80.2 TECH", 9.2) + T(dx + 291, dy + 450.5, "LOCATION: MARS", 9.2) + T(dx + 586, dy + 450.5, "V.212", 9.2, "#39c23f", E)
    + ROWS.map((y, i) => dy && !dx ? "" : btn(dx + 25, dy + y, 79, LEFT[i], false)).join("") + ROWS.slice(0, 5).map((y, i) => dy && !dx ? "" : btn(dx + 501, dy + y, 79, RIGHT[i], false)).join("") + (dy && !dx ? "" : O(dx + 501, dy + 288, 79, 70, LINE, 1.2) + `<path d="M${dx + 540.5} ${dy + 297}l8 7.500h-16zM${dx + 540.5} ${dy + 349}l8 -7.500h-16z" fill="#fff"/>` + F(dx + 507.5, dy + 312.5, 66, 21, "#000") + O(dx + 507.5, dy + 312.5, 66, 21, "#d4682a", 1.2))
    + btn(dx + 501, dy + 378, 79, dy && !dx ? "CONFER" : "CRUISE", false) + btn(dx + 123, dy + 378, 79, dy && !dx ? "REMOTE" : "TIMELINE", false) + btn(dx + 403, dy + 378, 79, "NAV CAM", false) + O(dx + 221, dy + 378, 161, 25, "#ddd", 1.3);
  const land = (() => { const a = smooth(31, 18, 14), b = smooth(37, 52, 40), f = (x, y) => a(x / 62 + 1, y / 62 + 1) + .2 * b(x / 13, y / 13); let fill = ""; for (let y = 0; y < 264; y += 4) for (let x = 0, from = -1; x <= 376; x += 4) { const on = x < 376 && f(x + 2, y + 2) > .83; if (on && from < 0) from = x; if (!on && from >= 0) { fill += `M${116 + from} ${95 + y}h${x - from}v4h${from - x}z`; from = -1; } } return `<path d="${fill}" fill="#1c3522"/>` + L(contour(f, 116, 95, 376, 264, 4, .83), PALE, 1.2) + L(contour(f, 116, 95, 376, 264, 4, .52), PALE, .9); })();
  const CAMXY = { C1: [318, 122], C2: [257, 146], C3: [379, 146], C4: [184, 128], C5: [452, 128], C6: [212, 214], C7: [424, 214], C8: [290, 282], C9: [346, 292] };
  const buggy = (() => {                               /* our own rover from the front: a round cabin between two tall wheels */
    const r = rnd(9); let bright = "", mid = "";
    for (const s of [-1, 1]) { const x = 318 + s * 96; bright += `M${x - 19} 236h38v82h-38zM${x - 19} 236l5 -6h28l5 6M${318 + s * 52} 232L${x - s * 19} 262M${318 + s * 50} 246L${x - s * 19} 282M${318 + s * 60} 220L${x} 230`; for (let y = 240; y < 318; y += 4.5) mid += `M${x - 19} ${y}l19 3l19 -3`; }
    bright += "M262 180Q268 150 300 146H336Q368 150 374 180L382 226Q380 248 356 252H280Q256 248 254 226ZM274 182Q278 160 302 157H334Q358 160 362 182L366 206H270ZM318 157V206M300 146L294 134H342L336 146M284 252L292 268H344L352 252M268 216H368M276 224h84v14h-84z";
    for (let i = 0; i < 14; i++) { mid += `M${262 + i * 8.6} ${186 + 6 * Math.sin(i)}L${256 + i * 9.5} 250`; } for (let y = 212; y < 252; y += 6) mid += `M256 ${y}H380`;
    for (let i = 0; i < 230; i++) { const y = 150 + r() * 112, q = y < 208 ? 44 : 60, x = 318 + (r() * 2 - 1) * q; mid += `M${n(x)} ${n(y)}h${n(1 + r() * 4)}v${n(.5 + r() * 2.5)}h${n(-1 - r() * 3)}z`; } bright += "M276 210h20v12h-20zM340 210h20v12h-20zM300 212h36v8h-36zM306 170h24v30h-24zM290 262h56M302 246v22M334 246v22";
    return L(mid, "#cfd8d0", .6, ' opacity=".55"') + L(bright, "#e8eee8", 1);
  })();
  const above = (() => {                               /* the same rover from above */
    const r = rnd(19), dx = 590, dy = 462; let s = "", mid = "", b = "";
    for (const y of [148, 214, 281]) for (const x of [257, 327]) { b += `M${dx + x} ${dy + y}h14v30h-14z`; for (let k = 3; k < 30; k += 3) mid += `M${dx + x} ${dy + y + k}h14`; }
    b += `M${dx + 276} ${dy + 130}Q${dx + 280} ${dy + 112} ${dx + 299} ${dy + 111}Q${dx + 318} ${dy + 112} ${dx + 322} ${dy + 130}V${dy + 168}H${dx + 276}ZM${dx + 283} ${dy + 172}H${dx + 315}V${dy + 238}H${dx + 283}ZM${dx + 299} ${dy + 238}V${dy + 262}M${dx + 280} ${dy + 262}H${dx + 318}L${dx + 330} ${dy + 310}L${dx + 312} ${dy + 326}H${dx + 286}L${dx + 268} ${dy + 310}Z`;
    for (let i = 0; i < 80; i++) mid += `M${n(dx + 280 + r() * 34)} ${n(dy + 118 + r() * 204)}h${n(2 + r() * 8)}v${n(r() * 5)}`;
    return L(mid, "#cfd8d0", .7, ' opacity=".5"') + L(b, "#aebbb0", 1);
  })();
  const hatch = (() => {                               /* our own airlock door, front view: rounded square, wheel with six bolts */
    const x = 590 + 299, y = 225; let s = `<rect x="${x - 84}" y="${y - 86}" width="168" height="172" rx="26" fill="#1c4427" opacity=".75"/><rect x="${x - 84}" y="${y - 86}" width="168" height="172" rx="26" fill="none" stroke="#cfe0d2" stroke-width="1.2"/><rect x="${x - 75}" y="${y - 77}" width="150" height="154" rx="21" fill="#0c2f15" stroke="#7fa088" stroke-width="3"/>`;
    s += `<rect x="${x - 26}" y="${y - 65}" width="52" height="28" rx="12" fill="${GN}" stroke="#dfe9e0" stroke-width="3" stroke-dasharray="1 1"/>`;
    for (let i = 0; i < 6; i++) { const [a, b] = P(x, y + 8, 22, i * 60 + 30), [c, d] = P(x, y + 8, 44, i * 60 + 30); s += L(`M${a} ${b}L${c} ${d}`, "#dfe9e0", 4, ' stroke-dasharray="1.5 1"'); }
    return s + C(x, y + 8, 9, "#fff", 2) + C(x, y + 8, 54, "#7fa088", 1) + F(x - 88, y - 32, 10, 64, "#04200a") + O(x - 88, y - 32, 10, 64, "#7fa088", 1);
  })();
  const flag = (x, y, s, c = "#fff") => { const w = s.length * 6.5 + 5; return `<path d="M${n(x - w - 9)} ${y - 5}h${n(w)}l5 5l-5 5h${n(-w)}z" fill="${c}"/>` + T(x - w - 6, y + 3.5, s, 9, "#111"); };
  const rover = {
    size: [1200, 932],
    draw() {
      let s = F(0, 0, 1200, 932, "#000") + TAB.map(shell).join(""), g = "";
      /* GPS */
      for (let x = 128; x < 492; x += 23.4) g += `M${n(x)} 95V359`; for (let y = 95; y < 359; y += 22) g += `M116 ${y}H492`; s += L(g, "#3a4a1c", 1) + L("M256 95V359M396 95V359M116 140H492M116 184H492M116 228H492M116 272H492M116 316H492", "#6a5a1e", 1) + `<g>${land}</g>` + O(116, 95, 376, 264, LINE, 1.2) + T(300, 74.5, "DRIVE", 9.5, "#8aa08e", M) + L("M129 95V359", "#8aa08e", 1.2, ' stroke-dasharray="5 4"') + T(213, 147, "CHRYSE", 10.5, OR, M) + T(213, 157.5, "PLANITIA", 10.5, OR, M) + [["ARES VALLIS", 285, 252], ["MASURSKY", 246, 124], ["SAGAN", 384, 194], ["GALILAEI", 294, 268], ["TIU", 150, 272]].map(([t, x, y]) => T(x, y, t === "ARES VALLIS" ? "TIU VALLES" : t, 5.5, "#a8803a", M)).join("");
      s += ["N", "S", "E", "W"].map((t, i) => T(244 + i * 37.5, 394, t, 9.5, "#fff", M) + T(834 + i * 37.5, 394, t, 9.5, "#fff", M)).join("");
      /* airlock */
      g = ""; for (let x = 706; x < 1080; x += 9) g += `M${x} 95V359`; for (let y = 95; y < 359; y += 9) g += `M698 ${y}H1072`; s += L(g, "#0a3414", 1) + hatch + O(698, 95, 374, 264, LINE, 1.2) + T(890, 75.5, "AIRLOCK CHECK", 9.5, "#8aa08e", M) + flag(815, 224, "P01");
      ["LAT 31.927", "LON -36", "ALT -3820.", "35 KM [DIST", "13208.079", "", "MARS AXES", "0/00:08:", "30.000", "TIME STEP", "30.00 SEC"].forEach((t, i) => { s += T(709, 114.5 + i * 9.7, t, 8, i === 3 || i === 6 || i === 9 ? "#fff" : "#a9bfae"); });
      /* video */
      s += T(318, 536.5, "CAMERAS", 9.5, "#8aa08e", M) + O(122, 557, 358, 266, LINE, 1.2) + O(130, 565, 342, 250, "#4b6b52", .8) + `<g transform="translate(0 462)">${buggy}</g>` + T(302, 832, "QUAD PRESETS", 9.5, "#8aa08e", M) + ["Q1", "Q2", "Q3", "Q4"].map((t, i) => T(244 + i * 37.5, 856, t, 9.5, "#fff", M)).join("");
      /* drive */
      s += L(ticks(889, 673, 131, 8, 0, 359, 4), "#4f6f56", 1.2) + above + T(718, 537, "LEFT", 9.5, "#6a806e", M) + T(1060, 537, "RIGHT", 9.5, "#6a806e", M) + T(889, 537, "DRIVE", 9.5, "#8aa08e", M) + T(889, 830, "GEAR SELECTION", 9.5, "#8aa08e", M);
      for (const [x, k] of [[715, 1], [1070, -1]]) { let d = ""; for (let i = 0; i < 45; i++) d += `M${x} ${560 + i * 5}h${(i % 9 ? 7 : 20) * k}`; s += L(d, LINE, 1.4) + F(k > 0 ? x : x - 20, 553, 20, 5, LINE); }
      return s + F(704, 807, 78, 17, "#33513a") + F(984, 807, 78, 29, "#33513a");
    },
    live(S) {
      const R = S.rover, t = S.slow, wp = POINTS[R.goal]; let s = "";
      s += btn(25, 62, 79, "NAVIGATION", true) + TAB.map(([dx, dy], i) => F(dx + 18, dy + 428, 128, 10, "#5a3b0d") + F(dx + 18, dy + 428, 128 * [R.driving ? .6 + .4 * Math.abs(Math.sin(t)) : 1, R.air, .9, R.gear ? 1 : .2][i], 10, OR)).join("");
      s += [[507.5, 312.5], [1097.5, 312.5], [1097.5, 774.5]].map(([x, y]) => T(x + 30, y + 14.5, S.power, 9.5, "#fff", E) + T(x + 37, y + 14.5, "%", 9.5, OR)).join("");
      s += L(`M${R.x} ${R.y}L${wp[1]} ${wp[2]}`, OR, 1.2, ' stroke-dasharray="3 3"') + POINTS.map(([name, x, y], i) => flag(x, y, name, i === R.goal ? OR : "#fff") + (i === R.goal ? L(`M${x - 4} ${y - 4}l8 8m0 -8l-8 8`, OR, 1.6) : `<path d="M${x} ${y - 4}l4 4l-4 4l-4 -4z" fill="#000" stroke="#fff" stroke-width="1.2"/>`)).join("") + `<circle cx="${n(R.x)}" cy="${n(R.y)}" r="10.5" fill="#021507" stroke="#ddd" stroke-width="1.2"/>` + L(`M${n(R.x - 5)} ${n(R.y - 5)}l10 10m0 -10l-10 10`, OR, 1.7);
      if (R.driving) s += btn(501, 378, 79, "CRUISE", true) + btn(1091, 840, 79, "CRUISE", true);
      const word = R.air >= 1 ? "PRESSURIZED" : R.pump ? "PRESSURIZING" : "PRESSURE LOW";
      s += T(889, 124, word, 19, "#c8882e", M) + T(970, 340, word.slice(4), 16, "#6a4a18", M) + F(706, 282, 168, 68, "#021f09", ' opacity=".92"') + O(706, 282, 168, 68, "#6f8a75", 1) + T(718, 299, "PRESSURE (psi)", 9.5, OR) + T(718, 315.5, "AIRLOCK:", 9) + T(773, 315.5, (.5 + 11.98 * R.air).toFixed(2), 9, "#39c23f") + T(718, 328.5, "CABIN:", 9) + T(761, 328.5, "12.46", 9, "#39c23f") + T(794, 328.5, "TIMER:", 9) + T(838, 328.5, (9.04 * (1 - R.air)).toFixed(2), 9, "#39c23f") + T(718, 341, "HATCH STATUS:", 9) + T(860, 341, R.air >= 1 ? "FREE" : "ON HOLD", 9, "#39c23f", E);
      const r = rnd(5); for (let i = 0; i < 20; i++) s += T(1058, 116 + i * 9.7, (r() * 160 - 70 + (i === 13 ? wob(t, 1, 9) : 0)).toFixed(3), 8, i === 13 ? "#dfe9e0" : "#7d5a20", E); s += T(1053, 336, (7.3 + R.air * 5.18).toFixed(1), 14, "#c8882e", E) + F(1022, 341, 32, 4, LINE);
      ["DRIVE", "NAV", "C1", "C2", "C3", "C4", "C5"].forEach((c, i) => { s += btn(25, 462 + ROWS[i], 79, c, S.eye === c); }); s += btn(25, 840, 79, "RATES"); ["HD MODE", "ZERO PTZ", "C6", "C7", "C8", "C9", "---"].forEach((c, i) => { s += btn(501, 462 + ROWS[i], 79, c, S.eye === c); });
      for (const [c, [x, y]] of Object.entries(CAMXY)) { const on = S.eye === c; s += F(x - 8, y + 462 - 8, 16, 17, on ? OR : GN) + O(x - 8, y + 462 - 8, 16, 17, OR, 1.2) + T(x, y + 462 + 4, c, 7.5, on ? "#111" : OR, M) + D(x, y + 462 - 13, 1.8, OR); if (on) s += `<path d="M${x} ${y + 462 - 10}L${x - 34} ${y + 462 - 70 < 566 ? 566 : y + 392}H${x + 34}Z" fill="${OR}" opacity=".22"/>`; }
      const v = R.speed, val = (y, a, b, w = 42) => F(889 - w / 2, 462 + y, w, 29, OR) + T(889, 462 + y + 10.5, a, 9, "#1a1000", M) + F(889 - w / 2 + 3, 462 + y + 13.5, w - 6, 12, "#000") + T(889, 462 + y + 23, b, 9, "#fff", M);
      s += val(130, "MAX %", S.power) + val(172, "GOAL (m)", Math.round(Math.hypot(wp[1] - R.x, wp[2] - R.y) * 22), 88) + val(214, "VEL KH", v.toFixed(1)) + val(281, "YAW DS", R.yaw.toFixed(1)) + `<path d="M889 542l4 11h-8z" fill="#fff" transform="rotate(${n(R.yaw)} 889 673)"/>`;
      s += ["P", "N", "L", "H"].map((g, i) => (R.gear === i ? F(834 + i * 37.5 - 8, 844, 16, 17, "#fff") : "") + T(834 + i * 37.5, 856, g, 9.5, R.gear === i ? "#111" : "#fff", M)).join("") + T(708, 819, "POR:", 9) + T(732, 819, R.driving ? "ON COURSE" : "UNKNOWN", 8.5, "#a9bfae") + T(989, 818, "ROLL:", 9) + T(1057, 818, (.6 + wob(t, 2, v / 12)).toFixed(1), 9, "#fff", E) + T(989, 831, "PITCH:", 9) + T(1057, 831, (-1.4 + wob(t, 4, v / 9)).toFixed(1), 9, "#fff", E);
      return s;
    },
    hits: [...POINTS.map(([name, x, y], i) => [x - 52, y - 14, 66, 28, `goal:${i}`, `Drive to ${name}`]), [498, 374, 85, 33, "cruise", "Cruise, start or stop"], [698, 95, 374, 264, "pump", "Airlock, pressurize"], ...["C1", "C2", "C3", "C4", "C5"].map((c, i) => [22, 462 + ROWS[i + 2] - 4, 85, 33, `eye:${c}`, `Camera ${c}`]), ...["C6", "C7", "C8", "C9"].map((c, i) => [498, 462 + ROWS[i + 2] - 4, 85, 33, `eye:${c}`, `Camera ${c}`]), ...["Park", "Neutral", "Low", "High"].map((g, i) => [816 + i * 37.5, 838, 36, 28, `gear:${i}`, `Gear ${g}`])],
    crops: [[108, 58, 392, 310], [698, 58, 380, 310], [704, 520, 366, 348], [115, 520, 372, 310]],
  };

  /* ---------------- S5: the wall of the base ---------------- */
  const SKY = "#78a0c8", PALEB = "#a0b8e0", RED = "#d02030", DB = "#142c48";
  const card = (x, y, w, h, s, id) => F(x, y, w, h, "#080a17") + `<rect x="${x + 6}" y="${y + 13}" width="${w - 12}" height="${h - 18}" fill="url(#panel)"/>` + F(x, y, w, 2.2, "#686c6f") + O(x + .5, y + .5, w - 1, h - 1, "#3c4048", 1) + T(x + 11, y + 10, s, 5, "#fff", B) + F(x + 14 + s.length * 3.3, y + 6.5, 26, 3, "#4a0f1c") + T(x + w - 6, y + 10, id, 4.2, "#5a6a80", E);
  const PANELS = [[8, 7, 396, 297, "ORBITS", "A.1.2"], [8, 307, 396, 82, "STATIONS", "A.1.3"], [408, 7, 391, 177, "SCHEMATIC VIEW", "B.02.1"], [408, 188, 129, 201, "ASCENT PLAN", "B.03.0"], [540, 188, 193, 111, "SCHEDULE", "B.04.4"], [540, 303, 193, 86, "NUMBERS", "B.05.2"], [736, 188, 63, 201, "ROOM", "B.06.1"], [803, 7, 390, 188, "TRANSFER", "C.01.6"], [803, 198, 390, 87, "TELEMETRY CONTROL", "C.02.2"], [803, 289, 128, 100, "TELEMETRY", "C.03.1"], [934, 289, 128, 100, "TELEMETRY", "C.03.2"], [1065, 289, 128, 100, "TELEMETRY", "C.03.3"]];
  const globe = (() => { const r = rnd(33); let s = `<circle cx="201" cy="164" r="93" fill="url(#mars)"/><g clip-path="url(#ball)">`; for (let i = 0; i < 520; i++) { const x = 108 + r() * 186, y = 71 + r() * 186, w = 1.5 + r() * r() * 24, dark = Math.sin(x / 31 + 1) + Math.cos(y / 23 + x / 60) > .3; s += `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(w)}" ry="${n(w * (.3 + r() * .5))}" fill="${dark ? ["#6e2a12", "#541d0c", "#8a3a18"][i % 3] : ["#e59a48", "#c86a2a", "#f2b566"][i % 3]}" opacity="${n(.12 + r() * .24)}" transform="rotate(${n(r() * 50 - 25)} ${n(x)} ${n(y)})"/>`; } for (let i = 0; i < 26; i++) { const q = 1.5 + r() * 6; s += C(118 + r() * 166, 82 + r() * 166, q, i % 2 ? "#5c200e" : "#f0b060", .9, ' opacity=".4"'); } return s + `<ellipse cx="196" cy="76" rx="26" ry="6" fill="#f4dfc0" opacity=".75"/><circle cx="201" cy="164" r="93" fill="url(#night)"/></g>`; })();
  const arcAt = (u) => { const a = (-34 + 68 * u) * Math.PI / 180; return [1011 + 306 * Math.sin(a) * 1.08, 346 - 306 * Math.cos(a)]; };
  const wall = {
    size: [1200, 396],
    draw() {
      let s = `<defs><linearGradient id="panel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2946"/><stop offset=".4" stop-color="#071a30"/><stop offset="1" stop-color="#050812"/></linearGradient><radialGradient id="mars" cx=".42" cy=".4" r=".65"><stop offset="0" stop-color="#e08a3c"/><stop offset=".6" stop-color="#b0541f"/><stop offset="1" stop-color="#5a220e"/></radialGradient><radialGradient id="night" cx=".4" cy=".4" r=".62"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#0a0208" stop-opacity=".75"/></radialGradient><clipPath id="ball"><circle cx="201" cy="164" r="93"/></clipPath><clipPath id="arc"><rect x="815" y="21" width="368" height="168"/></clipPath></defs>` + F(0, 0, 1200, 396, "#000") + PANELS.map((p) => card(...p)).join("");
      /* orbits */
      let d = ""; for (let y = 52; y < 294; y += 4.5) d += `M22 ${y}H${300}`; s += L(d, "#0d2238", .6) + globe + F(24, 34, 8, 8, RED) + T(28, 40.5, "1", 6.5, "#fff", M + B) + T(35, 40, "SATELLITE POINTING", 6.5, "#d5e2f2") + T(177, 40, "31° 55' N      36° 20' W", 6.2) + T(391, 40, "ACIDALIA PLANITIA", 6.5, "#fff", E + B) + T(330, 40, "LOCATION", 5.5, "#5a7090", E);
      ["SAT-31  70300  ON", "SAT-32  70300", "SAT-40  70080", "MOLE 2  70010  ON", "DEN     70001  ON", "FAR 2   69940"].forEach((t, i) => { s += T(33, 171 + i * 7.2, t, 5, i % 3 ? "#5f7896" : "#fff"); });
      s += F(320, 50, 72, 132, "#0c3355", ' opacity=".75"') + T(325, 62, "KM  212", 5.5, "#fff") + T(388, 62, "ON", 5.5, "#fff", E + B) + F(355, 69, 33, 11, "#7d8da0") + T(371.5, 77, "CHANGE", 5.5, "#fff", M + B) + ["1/4", "2/4", "3/4", "4/4"].map((t, i) => T(325, 98 + i * 13, t, 5, "#cfe0f2") + L(`M342 ${96 + i * 13}h44`, "#2a5a86", 1)).join("");
      /* stations */
      for (let i = 0; i < 6; i++) { const x = 28 + i * 60; for (let k = 0; k < 3; k++) s += T(x, 363 + k * 6.5, `SN ${100 + i * 171 + k * 9}`, 5, "#7c93ad") + T(x + 48, 363 + k * 6.5, (30 + i * 9 + k * 4.2).toFixed(1), 5, k === 2 && i % 2 ? RED : "#5a7090", E); }
      /* ship */
      d = ""; for (let i = 0; i < 9; i++) d += `M${450 + i * 39} 38V166`; s += L(d, "#123a5c", .7) + `<g transform="translate(449 103) scale(.612)">${ship}</g>` + T(784, 36, "ROVELL 1:20", 8, "#fff", E + B) + ["SECURE VAL.", "AIRLOCK 1", "AIRLOCK 2", "AIRLOCK 3", "FLIGHT DECK", "CREW CABINS", "WHEEL", "SUIT MODULE"].map((t, i) => C(431 + Math.floor(i / 2) * 86, 170.5 + (i % 2) * 6, 1.3, "#a0b8e0", .6) + T(435 + Math.floor(i / 2) * 86, 172.5 + (i % 2) * 6, t, 4.8, "#9db4cc")).join("") + O(690, 88, 90, 30, "#2f78b0", 1) + L("M690 83H780", RED, 1) + T(693, 81, "ANALYSIS", 5, RED) + T(692, 127, "OPTR.FM NORMAL:  3.4", 5.5, "#a9bed4") + T(692, 134, "OPTR.FM NORMAL:  2.01", 5.5, "#a9bed4") + T(692, 143, "LOWEST:  2 ON 1", 5.5, "#a9bed4");
      /* ascent */
      s += L("M420 340H532", "#ddd", 1) + F(436, 341, 96, 7, "url(#none)") + L(Array.from({ length: 24 }, (_, i) => `M${436 + i * 4} 348l4 -7`).join(""), "#8a9ab0", .7) + ["UPPER ATMOSPHERE", "MIDDLE ATMOSPHERE", "LOWER ATMOSPHERE"].map((t, i) => F(420, 211 + i * 33, 3.5, 3.5, RED) + T(420, 220 + i * 33, t, 4, SKY)).join("") + L("M420 217H532M420 250H532M420 283H532", "#1f4a70", .6) + ["Climb 1", "Turn", "Climb 2"].map((t, i) => T(488, 262 + i * 11, t, 4.5, "#cfe0f2")).join("") + O(482, 252, 26, 57, "#8a9ab0", .7, ' stroke-dasharray="2 1.5"') + ["Payload 480 kg", "Wind 62 km/h", "Fuel 97 %", "Ceiling 96 km"].map((t, i) => T(420, 360 + i * 6.5, t, 4.8, "#9db4cc")).join("");
      /* schedule, numbers, room */
      ["TALK", "COMMS", "UPLINK", "WALK", "BURN", "DELIVERY"].forEach((t, i) => { s += T(553, 215 + i * 8.4, t, 4.8, "#9db4cc") + L(`M550 ${218 + i * 8.4}H725`, "#173a5a", .6) + F(592 + (i * 37) % 80, 211 + i * 8.4, 12 + (i * 23) % 30, 4, i === 3 ? "#e0e6ee" : "#1f5a86"); }); s += L("M590 206V262M625 206V262M660 206V262M695 206V262", "#173a5a", .6) + T(553, 276, "4 SENSORS", 4.8, SKY) + T(553, 284, "WIND.A   WIND.B   DUST.PT", 4.8, "#7c93ad");
      for (let i = 0; i < 9; i++) s += (i < 2 ? F(553, 321 + i * 7, 46, 5.6, "#1f6a96") : "") + T(556, 325.5 + i * 7, (43.0908 - i * 1.07).toFixed(4), 5, i < 2 ? "#fff" : "#8aa2bc") + T(622, 325.5 + i * 7, (23.8 - i * 1.7).toFixed(2), 5, "#fff", E) + T(672, 325.5 + i * 7, `${(3.2 - i * .4).toFixed(2)} %`, 5, "#cfe0f2", E) + T(722, 325.5 + i * 7, `${(90 - i * 3.3).toFixed(1)} %`, 5, "#7c93ad", E); s += O(550, 368, 176, 15, "#7a1626", .8);
      ["LEAD", "FLIGHT", "DOWNLINK", "ACTIVITY", "TELECOM", "RELAY", "SYSTEMS", "MAST", "MECHANISMS", "POWER", "PUMPS", "CHEMISTRY", "ORBITS", "MOLE"].forEach((t, i) => { s += T(747, 215 + i * 12, t, 5, i % 5 ? "#8aa2bc" : "#fff") + L(`M745 ${218 + i * 12}H793`, "#173a5a", .6); });
      /* transfer */
      s += `<g clip-path="url(#arc)">` + L("M820 150H1180M820 110H1180M820 70H1180M880 24V186M940 24V186M1000 24V186M1060 24V186M1120 24V186", "#0f3556", .6) + L("M880 192A170 170 0 0 1 1130 192", "#fff", 1.6) + L("M874 192A177 177 0 0 1 1136 192", "#8a9ab0", .7) + L("M862 192A190 190 0 0 1 1148 192", "#a0b8e0", .7, ' stroke-dasharray="4 3"') + L("M824 192A234 234 0 0 1 1176 192", "#c5d2e4", .9, ' stroke-dasharray="5 4"') + L("M800 160A300 300 0 0 1 1040 41", "#4fb4d8", 1, ' stroke-dasharray="4 3"') + L(`M${[...Array(41)].map((_, i) => arcAt(i / 40).map(n).join(" ")).join("L")}`, "#dbe6f4", 1.2) + L("M891 146C886 60 968 40 1003 130", RED, 1.1, ' stroke-dasharray="3 3"') + "</g>";
      for (let v = 60; v <= 170; v += 10) { const a = (v - 114) * .82, [x, y] = P(1005, 314, 210, a), [u, w] = P(1005, 314, 202, a), [p, q] = P(1005, 314, 194, a); if (y < 190) s += L(`M${x} ${y}L${u} ${w}`, "#e8eef6", 1.2) + `<text x="${p}" y="${q}" font-size="4.5" fill="#b9c8da" text-anchor="middle" transform="rotate(${n(a)} ${p} ${q})">${v}</text>`; }
      s += T(1175, 30, "PROPOSED", 5.2, "#fff", E + B) + T(1175, 36, "PICK-UP", 5.2, "#fff", E + B) + T(1017, 76, "LOWER ORBIT", 5, "#6cc4e4") + T(1010, 93, "E/m = -3.41 MJ/kg", 5.5, "#fff") + T(1070, 95, "FIGURE 31", 4.8, "#6cc4e4") + T(1070, 100.5, "THREE BURNS FROM THE PARKING", 4.8, "#a9bed4") + T(1070, 106, "ORBIT DOWN TO THE POD", 4.8, "#a9bed4") + T(947, 161, "PAYLOAD: 480 KG", 5, "#cfe0f2") + T(947, 167, "FUEL: 97 %", 5, "#cfe0f2") + T(947, 173, "CLIMB: 14 M/S", 5, "#cfe0f2") + T(1043, 189, "MARS   E/m = 2.93", 5, "#cfe0f2");
      let e = ""; for (let y = 32; y < 190; y += 5) e += `M815 ${y}h${y % 20 === 12 ? 6 : 3}M1183 ${y}h${y % 20 === 12 ? -6 : -3}`; s += L(e, "#a0b8e0", .7);
      /* telemetry control */
      for (let i = 0; i < 6; i++) { const x = i < 3 ? 816 + i * 50 : 1038 + (i - 3) * 49; s += T(x, 239, ["LENGTH", "WIDTH", "DEPTH"][i % 3], 4.2, "#8aa2bc") + ["1/4", "2/4", "3/4"].map((t, k) => T(x, 247 + k * 9.5, t, 4.5, "#fff") + L(`M${x + 11} ${245.5 + k * 9.5}h34`, "#1f4a70", .8)).join(""); }
      for (let i = 0; i < 16; i++) s += T(975 + (i % 4) * 16, 224 + Math.floor(i / 4) * 17, (85 + i * 37) % 90 + 10, 7.5, "#b9c8da", M) + L(`M${972 + (i % 4) * 16} ${228 + Math.floor(i / 4) * 17}h6`, "#fff", 1.2);
      /* three dials */
      for (const [x, k] of [[869, 0], [1000, 1], [1132, 2]]) s += C(x, 343, 32, "#dbe6f4", 1) + C(x, 343, 27, "#54708e", .7) + [T(x - 50, 306, ["SPEED  PRIMARY", "COURSE", "TARGET"][k], 4.2, SKY), k === 1 ? "" : C(x, 343, 14, "#8aa2bc", .7)].join("") + D(x, 343, 1.8, "#fff");
      return s + L("M838 343A32 32 0 0 0 890 367", RED, 1.5) + `<ellipse cx="1138" cy="349" rx="25" ry="16" transform="rotate(48 1138 349)" fill="none" stroke="#a0b8e0" stroke-width=".8" stroke-dasharray="3 2"/>`;
    },
    live(S) {
      const u = S.when / 100, G = S.game, t = S.slow; let s = "";
      const loop = (k, rx, ry, rot, c) => `<ellipse cx="201" cy="164" rx="${rx}" ry="${ry}" transform="rotate(${rot} 201 164)" fill="none" stroke="${c}" stroke-width="1.3" opacity="${S.orbit === k ? 1 : .5}"/>`;
      s += loop(0, 108, 22, 33, "#ffd9c0") + loop(1, 106, 14, 54, "#ffd9c0") + loop(2, 104, 26, -40, "#e9b9a4") + loop(2, 101, 22, -40, "#e9b9a4");
      const o = [[108, 22, 33], [106, 14, 54], [104, 26, -40]][S.orbit], a = u * 6.283 + 2.4, q = o[2] * Math.PI / 180, ex = Math.cos(a) * o[0], ey = Math.sin(a) * o[1], x = 201 + ex * Math.cos(q) - ey * Math.sin(q), y = 164 + ex * Math.sin(q) + ey * Math.cos(q);
      s += D(x, y, 3, "#fff") + C(x, y, 7, "#6cc4e4", 1.2) + T(x + 10, y - 5, "ROVELL", 6, "#fff", B) + ["POLAR", "STEEP", "LOW"].map((w, i) => F(320 + i * 25, 190, 23, 10, S.orbit === i ? "#1f6a96" : "#12283c") + T(331.5 + i * 25, 197, w, 5, "#fff", M)).join("") + [0, 1, 2, 3].map((i) => D(346 + (i * 11 + S.orbit * 13 + u * 20) % 38, 96 + i * 13, 1.7, "#6cc4e4")).join("");
      for (let i = 0; i < 6; i++) { const cx = 28 + i * 60, on = S.dish[i]; s += T(cx, 340, pad(i + 1), 7.5, "#fff") + T(cx + 13, 339, "CLOSE", 6.2, "#5a7090") + T(cx + 13, 346, "OPEN", 6.2, on ? "#fff" : "#5a7090") + (on ? C(cx + 41, 337, 1.9, "#8aa2bc", .8) + D(cx + 41, 344, 2.2, "#6cc4e4") : D(cx + 41, 337, 2.2, RED) + C(cx + 41, 344, 1.9, "#8aa2bc", .8)); }
      const [sx, sy] = arcAt(u); s += F(sx - 5, sy - 5, 10, 10, "#061528") + O(sx - 5, sy - 5, 10, 10, "#fff", 1.2) + F(sx - 2, sy - 2, 4, 4, "#fff") + T(sx + 9, sy + 2, "ROVELL", 5.5, "#fff", B);
      const away = Math.round(Math.abs(u - .5) * 6200), up = G.phase === "spell" ? 0 : G.phase === "climb" ? 1 - G.lift / 4 : 1, py = 133 - up * 58;
      s += L("M1005 134V77", "#a0b8e0", .9) + D(1005, py, 3, "#fff") + C(1005, py, 6, RED, 1.2) + C(1005, py, 8.5, RED, .7) + T(992, py + 17, "POD", 5.5, "#fff", B) + L(`M1005 ${n(py)}L${n(sx)} ${n(sy)}`, "#6cc4e4", .7, ' stroke-dasharray="2 2"') + T(820, 30, `ROVELL TO POD ${away} KM`, 6, "#fff", B) + T(820, 37.5, away < 130 ? "WINDOW OPEN" : u < .5 ? `WINDOW IN ${Math.round((.5 - u) * 96)} MIN` : "WINDOW PASSED", 6, away < 130 ? "#6cc4e4" : RED, B);
      s += L(`M476 340C476 300 474 250 ${460 - up * 4} 206`, RED, 1, ' stroke-dasharray="3 2"') + D(476 - up * 19, 338 - up * 130, 2.6, "#fff") + O(480 - up * 14, 327 - up * 126, 18, 9, "#6cc4e4", .8) + T(489 - up * 14, 333.5 - up * 126, "POD", 5, "#fff", M);
      for (let i = 0; i < 12; i++) { const bx = i < 6 ? 815 + i * 25 : 1036 + (i - 6) * 24.5, on = S.keys[i]; s += F(bx, 211, 23, 8, on ? "#1f6a96" : "#12283c") + T(bx + 11.5, 217, on ? "ON" : "OFF", 4.8, on ? "#fff" : "#7c93ad", M + B) + F(bx, 221, 23, 8, i % 2 ? "#7d8da0" : "#0f2c46") + T(bx + 11.5, 227, i % 2 ? "CHANGE" : "GRAPH", 4.2, "#fff", M); }
      for (let i = 0; i < 18; i++) { const bx = (Math.floor(i / 3) < 3 ? 816 + Math.floor(i / 3) * 50 : 1038 + (Math.floor(i / 3) - 3) * 49) + 11; s += D(bx + (S.keys[Math.floor(i / 3) * 2] ? 17 + wob(t, i, 15) : 3), 245.5 + (i % 3) * 9.5, 1.2, "#6cc4e4"); }
      for (const [cx, k] of [[869, 1], [1000, .62], [1132, .4]]) { const [p, w] = P(cx, 343, 32, 140 + u * 360 * k); s += L(`M${cx} 343L${p} ${w}`, "#fff", 1) + D(p, w, 2, "#fff") + T(p + 4, w + 2, k === 1 ? "MARS" : k === .4 ? "FAR 2" : "ROVELL", 4.2, SKY); }
      return s + L(`M${600 + u * 120} 204V262`, "#fff", 1) + T(600 + u * 120, 202, `T ${u < .5 ? "-" : "+"}${pad(Math.abs(u - .5) * 96)}:00`, 5, "#fff", M);
    },
    hits: PANELS.map(([x, y, w, h, s], i) => [x, y, w, h, `zoom:${i}`, `${s[0] + s.slice(1).toLowerCase()} ${PANELS[i][5]}: open large or close`]).concat(["Polar", "Steep", "Low"].map((w, i) => [320 + i * 25, 186, 24, 18, `orbit:${i}`, `${w} orbit`]), [0, 1, 2, 3, 4, 5].map((i) => [26 + i * 60, 328, 54, 24, `dish:${i}`, `Station ${i + 1}, open or close`]), Array.from({ length: 12 }, (_, i) => [i < 6 ? 815 + i * 25 : 1036 + (i - 6) * 24.5, 209, 23, 22, `key:${i}`, `Telemetry switch ${i + 1}`])),
    crops: [[803, 7, 390, 188], [100, 25, 304, 279], [408, 7, 391, 177], [8, 307, 396, 82], [408, 188, 129, 201], [803, 198, 390, 87]],
    panels: PANELS,
  };

  const FIELD = { diary, weather, soil, rover, wall, CAMS, POINTS, START, BANDS, at, DEN, POD };
  if (typeof module !== "undefined") module.exports = FIELD; else root.FIELD = FIELD;
})(globalThis);
