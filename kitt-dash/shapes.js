"use strict";
/* GARNET — tribute to the dashboard of Knight Rider, seasons 3-4.
   Everything drawn: lettering, panels and monitor pictures, as SVG text.
   Labels as in the dossier: A- = measured on a frame, I = inference.

   A panel unit is about 2.1 to 2.6 per pixel of the 640 x 480 stills; each still
   is corrected for perspective and laid over the drawing to check it:
     voice   ok_s4_voice_normal, _pursuit, _cruise     left   ok_s4_speed_289, _004
     aux     ok_s4_aux_on, _off                        monitor ok_s4_monitor_*, ok_s3_monitor_car */
const SHAPES = (() => {
  const n = (v) => Math.round(v * 100) / 100;

  /* ---- lettering ----
     Own condensed capitals of one stroke, in a box 20 high. The film uses a
     condensed gothic that nobody has identified. */
  const CAPS = {
    A: [10, "M0 20L5 0L10 20M1.8 13.6H8.2"], B: [10, "M5 9.6H0M0 0V20H5Q10 20 10 15.3V14Q10 9.6 5 9.6Q9.6 9.6 9.6 5.5V4.4Q9.6 0 5 0H0"],
    C: [10, "M10 6V4.5Q10 0 5 0T0 4.5V15.5Q0 20 5 20T10 15.5V14"], D: [10, "M0 0V20H5Q10 20 10 15V5Q10 0 5 0Z"],
    E: [8.6, "M8.6 0H0V20H8.6M0 9.6H7.4"], F: [8.6, "M8.6 0H0V20M0 9.6H7.4"],
    G: [10, "M10 6V4.5Q10 0 5 0T0 4.5V15.5Q0 20 5 20T10 15.5V11H5.6"], H: [10, "M0 0V20M10 0V20M0 9.6H10"], I: [0, "M0 0V20"],
    J: [8, "M8 0V15.5Q8 20 4 20T0 15.5V14"], K: [10, "M0 0V20M10 0L0 12.5M3.6 8.2L10 20"], L: [8.4, "M0 0V20H8.4"],
    M: [12, "M0 20V0L6 13L12 0V20"], N: [10, "M0 20V0L10 20V0"], O: [10, "M5 0Q10 0 10 4.5V15.5Q10 20 5 20T0 15.5V4.5Q0 0 5 0Z"],
    P: [10, "M0 20V0H5Q10 0 10 4.5V6.5Q10 11 5 11H0"], Q: [10, "M5 0Q10 0 10 4.5V15.5Q10 20 5 20T0 15.5V4.5Q0 0 5 0ZM6 14L10.5 21"], R: [10, "M0 20V0H5Q10 0 10 4.4V6Q10 10.2 5 10.2H0M5 10.2Q9.8 10.2 9.8 14V20"],
    S: [10, "M10 5.4V4.5Q10 0 5 0T0 4.5Q0 8 5 9.8T10 15.4Q10 20 5 20T0 15.5V14.4"], T: [10, "M0 0H10M5 0V20"],
    U: [10, "M0 0V15.5Q0 20 5 20T10 15.5V0"], V: [10, "M0 0L5 20L10 0"], W: [14, "M0 0L3.5 20L7 3L10.5 20L14 0"],
    X: [10, "M0 0L10 20M10 0L0 20"], Y: [10, "M0 0L5 10.5L10 0M5 10.5V20"], Z: [10, "M0 0H10L0 20H10"],
    0: [10, "M5 0Q10 0 10 4.5V15.5Q10 20 5 20T0 15.5V4.5Q0 0 5 0Z"], 1: [4, "M0 3.5L4 0V20"],
    2: [10, "M0 5.4V4.5Q0 0 5 0T10 4.5Q10 8 6.4 12L0 20H10"], 3: [10, "M0 4.5Q0 0 5 0T10 4.6Q10 9.4 4.4 9.4Q10 9.4 10 15Q10 20 5 20T0 15.5"],
  };
  /* Text centred on x, y. `h` is the height of the capitals with their stroke. */
  function text(str, x, y, h, { width, bold = 4.2, gap = bold + 2.8, cls = "" } = {}) {
    let at = 0, d = "";
    for (const c of str) {
      if (c === " ") { at += 7; continue; }
      const [w, path] = CAPS[c];
      d += `<path transform="translate(${n(at)})" d="${path}"/>`;
      at += w + gap;
    }
    const wide = at - gap, sy = h / (20 + bold), sx = width ? width / (wide + bold) : sy;
    return `<g class="ink ${cls}" stroke-width="${bold}" transform="translate(${n(x - wide * sx / 2)} ${n(y - 10 * sy)}) scale(${n(sx)} ${n(sy)})">${d}</g>`;
  }

  /* Fourteen-segment letters for the monitor, drawn as segments with gaps. */
  const SEG = { a: "M1.2 0H8.8", b: "M10 1.4V9.1", c: "M10 10.9V18.6", d: "M1.2 20H8.8", e: "M0 10.9V18.6", f: "M0 1.4V9.1", g: "M1.2 10H4.8", G: "M5.2 10H8.8",
    h: "M1.4 2L4.4 8.4", i: "M5 1.6V9.1", j: "M8.6 2L5.6 8.4", k: "M1.4 18L4.4 11.6", l: "M5 10.9V18.4", m: "M8.6 18L5.6 11.6",
    p: "M2.4 0H8.8", q: "M2.4 20H8.8", r: "M2.4 1.4V9.1", s: "M2.4 10.9V18.6", t: "M0.2 10.9L4.4 19", u: "M9.8 10.9L5.6 19" };
  const FOURTEEN = { A: "abcefgG", B: "pbcqrsG", C: "adef", D: "pbcqrs", E: "adefgG", F: "aefgG", G: "acdefG", H: "bcefgG", I: "il", J: "bcde", K: "efgjm",
    L: "def", M: "abcefi", N: "abcef", O: "abcdef", P: "abefgG", Q: "abcdefm", R: "abefgGm", S: "acdfgG", T: "ail", U: "bcdef", V: "bftu", W: "bcdefl",
    X: "hjkm", Y: "hjl", Z: "adjk", " ": "" };
  function segText(str, x, y, h, { width, slant = 0, bold = 2.6 } = {}) {
    const pitch = 15, wide = str.length * pitch - 5, sy = h / 20, sx = width ? width / wide : sy;
    const d = [...str].map((c, k) => [...FOURTEEN[c]].map((s) => SEG[s].replace(/^M([\d.]+)/, (_, v) => "M" + n(+v + k * pitch))
      .replace(/H([\d.]+)/, (_, v) => "H" + n(+v + k * pitch)).replace(/L([\d.]+)/, (_, v) => "L" + n(+v + k * pitch))).join("")).join("");
    return `<path class="ink" stroke-width="${bold}" transform="translate(${n(x - wide * sx / 2)} ${n(y - h / 2)}) skewX(${-slant}) scale(${n(sx)} ${n(sy)})" d="${d}"/>`;
  }

  /* ---- seven-segment figures ---- */
  const SEVEN = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "fgedc", "abc", "abcdefg", "abcfg"];
  /* x, y: top left of the figure; sh: how far the top leans to the right (A-). */
  function figure(id, x, y, w, h, sh, thick) {
    const p = (u, v) => `${n(x + u * w - v * sh)} ${n(y + v * h)}`;
    const e = thick / w * 0.5, f = thick / h * 0.5;
    const lines = { a: [e, 0, 1 - e, 0], b: [1, f, 1, .5 - f], c: [1, .5 + f, 1, 1 - f], d: [e, 1, 1 - e, 1], e: [0, .5 + f, 0, 1 - f], f: [0, f, 0, .5 - f], g: [e, .5, 1 - e, .5] };
    return Object.entries(lines).map(([s, [a, b, c, d]]) => `<path id="${id}${s}" class="seg" stroke-width="${thick}" d="M${p(a, b)}L${p(c, d)}"/>`).join("");
  }

  const rect = (x, y, w, h, cls = "", extra = "") => `<rect class="${cls}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" ${extra}/>`;
  const range = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join("");

  /* ================= voice module (A-: ok_s4_voice_*, ok_s3_voice) ================= */
  const VOICE = {
    segments: 18, columns: [626, 715, 806], widths: [47, 49, 47], middle: 452, pitch: 23.2, height: 15,
    keyX: [480, 994], keyY: [295, 448, 601, 753, 906], key: { w: 112, h: 75 },
    lampX: 700, lampW: 173, lamps: [[689, 84], [780, 86], [871, 84]], sideX: 606, sideW: 36,
  };
  const KEYS = [
    ["ALT", "OIL PRESS", "OIL TEMP", "EGT", "FUEL"],
    ["AUX", "SAT LINK", "ACC", "RADAR", "MAP"],
  ];
  const segmentY = (i) => VOICE.middle + (i - 9) * VOICE.pitch + (VOICE.pitch - VOICE.height) / 2;

  function voice() {
    const V = VOICE;
    const label = (str, x, y, h, gap, cls) => {
      const words = str.split(" ");
      return words.length === 1 ? text(str, x, y + 2, h, { cls }) : text(words[0], x, y - gap / 2, h, { cls }) + text(words[1], x, y + gap / 2, h, { cls });
    };
    const keys = KEYS.map((side, s) => side.map((name, i) => {
      const x = V.keyX[s], y = V.keyY[i], l = x - V.key.w / 2, t = y - V.key.h / 2;
      return `<g id="key${s}${i}" class="key ${i < 2 ? "amber" : "red"}">
        ${rect(l - 14, t - 10, V.key.w + 27, V.key.h + 23, "well", 'rx="17"')}
        ${rect(l, t, V.key.w, V.key.h, "face", 'rx="12"')}${rect(l + 6, t + 6, V.key.w - 12, V.key.h - 12, "sheen", 'rx="9"')}
        ${label(name, x + 1, y + 2, 26, 30)}</g>`;
    }).join("")).join("");
    const bars = V.columns.map((x, c) => range(V.segments, (i) => rect(x, segmentY(i), V.widths[c], V.height, "bar", `id="bar${c}_${i}" rx="1.5"`))).join("");
    const names = ["NORMAL", "AUTO CRUISE", "PURSUIT"], kinds = ["green", "amber", "red"];
    const lamps = names.map((name, i) => `<g id="lamp${i}" class="lamp ${kinds[i]}">${rect(V.lampX, V.lamps[i][0], V.lampW, V.lamps[i][1], "face")}
      ${rect(V.sideX, V.lamps[i][0], V.sideW, V.lamps[i][1], "side")}${label(name, V.lampX + V.lampW / 2, V.lamps[i][0] + V.lamps[i][1] / 2 - 2, 30, 42)}</g>`).join("");
    return `<defs>
      <linearGradient id="vL" x1="300" x2="572" gradientUnits="userSpaceOnUse"><stop offset=".08" stop-color="#2a3036"/><stop offset=".2" stop-color="#121216"/><stop offset=".55" stop-color="#0c0b0e"/><stop offset="1" stop-color="#09090b"/></linearGradient>
      <linearGradient id="vR" x1="902" x2="1165" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0a0a0c"/><stop offset=".5" stop-color="#121317"/><stop offset=".78" stop-color="#22272e"/><stop offset=".9" stop-color="#3d4a57"/><stop offset="1" stop-color="#46525e"/></linearGradient>
      <linearGradient id="vTop" y1="0" y2="1" x2="0"><stop offset="0" stop-color="#040405"/><stop offset="1" stop-color="#040405" stop-opacity="0"/></linearGradient>
      <radialGradient id="vRed"><stop offset="0" stop-color="#8c0004"/><stop offset="1" stop-color="#8c0004" stop-opacity="0"/></radialGradient>
      <radialGradient id="vSpot"><stop offset="0" stop-color="#b9d2e4" stop-opacity=".75"/><stop offset="1" stop-color="#5f707c" stop-opacity="0"/></radialGradient><linearGradient id="vFoot" x2="0" y2="1"><stop offset="0" stop-color="#020203" stop-opacity="0"/><stop offset="1" stop-color="#020203" stop-opacity=".55"/></linearGradient>
      <linearGradient id="vEdge" y1="270" y2="1030" x2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9ab4c2"/><stop offset=".75" stop-color="#7f98a8"/><stop offset="1" stop-color="#c9dfec"/></linearGradient>
      </defs>
      <rect width="1452" height="1080" fill="#020102"/>
      <ellipse cx="318" cy="680" rx="26" ry="60" fill="url(#vRed)"/><ellipse cx="292" cy="920" rx="50" ry="70" fill="url(#vRed)" opacity=".6"/>
      <path fill="url(#vL)" d="M0 0H552C553 70 562 150 568 260L572 500L566 1030H336C350 985 350 900 350 860V430C350 330 341 300 337 272C325 215 290 175 215 170H0Z"/>
      <path fill="url(#vR)" d="M920 0H1452V72C1260 76 1200 108 1170 170C1150 215 1148 300 1146 340L1138 700L1128 1012H904L902 860L908 300C910 200 918 100 920 0Z"/>
      <rect width="1452" height="190" fill="url(#vTop)"/>
      <path class="rim" stroke="url(#vEdge)" stroke-width="2.6" d="M326 232C334 260 340 285 341 296M343 300C349 350 351 420 351 520V860C351 930 348 985 337 1026"/>
      <path class="rim" stroke="#56636c" stroke-width="2.5" d="M554 40C554 110 563 160 568 262L572 500M918 40C916 120 909 200 908 300L903 860L904 1012"/>
      <path class="rim" stroke="#22262b" stroke-width="2" d="M572 500L566 1026"/>
      <ellipse cx="1122" cy="950" rx="11" ry="62" fill="url(#vSpot)" opacity=".6"/><path fill="url(#vFoot)" d="M336 930H568V1032H336ZM902 930H1140V1014H902Z"/>
      <path class="rim" stroke="#171313" stroke-width="9" d="M586 122Q745 102 904 112"/>
      <rect x="668" y="80" width="158" height="24" rx="10" fill="#1d0203"/>
      ${bars}${lamps}${keys}`;
  }

  /* ================= left instruments (A-: ok_s4_speed_289; compass, ok_s4_speed_004) ================= */
  const LEFT = {
    strip: { x: 214, y: 246, pitch: 75.9, w: 69.5, h: 29, count: 14, green: 6, amber: 1 },
    bands: ["LO", "HI", "VHF", "UHF", "AM", "FM", "CB"], bandX: [600, 699, 799, 898, 996, 1096, 1197],
    arrows: { N: "M-382 528L-312 602H-457Z", S: "M-384 908L-316 837H-452Z", W: "M-573 720L-509 658V781Z", E: "M-203 711L-264 647V776Z" },
  };
  const grey = { cls: "grey", bold: 3.7 };
  function gauge(id, x, y, count) {
    return rect(x, y, count * 19.05, 74 * (count === 10 ? .64 : 1), "tray") +
      range(count, (i) => rect(x + 2 + i * 19.05, y + (count === 10 ? 3 : 16), 14, count === 10 ? 42 : 42, "tick", `id="${id}${i}" rx="2"`));
  }
  function left() {
    const L = LEFT, s = L.strip;
    return `<defs><linearGradient id="lTop" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#2b2725"/><stop offset="1" stop-color="#171514"/></linearGradient></defs>
      <rect x="-700" y="-60" width="2150" height="1200" fill="#040405"/>
      <path fill="url(#lTop)" d="M-700 382L100 88Q160 62 260 60L1450 20V-60H-700Z"/>
      <path class="rim" stroke="#16181c" stroke-width="5" d="M-700 520L60 262V960"/>
      <path class="rim" stroke="#1d2023" stroke-width="3" d="M80 236Q160 214 230 211L1010 176Q1320 170 1330 240V900Q1330 938 1290 938H80Z"/>
      <path class="rim" stroke="#14361a" stroke-width="3" d="M230 211L735 188"/><path class="rim" stroke="#3d0a0c" stroke-width="4" d="M735 188L1010 176"/>
      ${range(s.count, (i) => rect(s.x + i * s.pitch, s.y, s.w, s.h, "strip " + (i < s.green ? "green" : i < s.green + s.amber ? "amber" : "red"), `id="strip${i}"`))}
      ${text("0", 225, 296, 21, grey)}${text("100", 757, 300, 22, grey)}${text("200", 1019, 300, 22, grey)}${text("300", 1266, 300, 22, grey)}
      ${rect(137, 303, 72, 32, "amb")}${rect(142, 597, 73, 32, "amb")}${rect(142, 765, 74, 33, "amb")}${rect(-98, 422, 74, 38, "amb")}
      ${text("MI", 250, 337, 22, grey)}${text("TRIP", 327, 337, 22, grey)}${text("RANGE", 405, 337, 22, grey)}
      ${rect(214, 358, 71, 32, "amb")}${rect(290, 358, 71, 32, "dull")}${rect(366, 358, 73, 32, "dull")}
      ${range(4, (i) => figure("mile" + i, 166 + i * 77, 452, 34, 56, 8, 8))}${text("MILES", 500, 544, 23, grey)}
      ${rect(675, 330, 438, 206, "window")}${range(3, (i) => figure("mph" + i, 727 + i * 150, 352, 76, 146, 21, 14))}
      ${rect(1118, 462, 154, 75, "mph")}${text("MPH", 1199, 498, 24, { width: 78, bold: 2.8, cls: "dark" })}
      ${text("SIGNAL", 480, 630, 23, grey)}${gauge("sig", 142, 657, 20)}${text("TUNING", 485, 803, 23, grey)}${gauge("tun", 142, 828, 20)}
      ${L.bands.map((b, i) => rect(L.bandX[i], 588, 73, 37, "band up", `id="up${i}"`) + rect(L.bandX[i], 628, 73, 34, "band down", `id="down${i}"`) + text(b, L.bandX[i] + 37, 685, 21, grey)).join("")}
      ${text("SEARCH", 669, 722, 22, grey)}${range(9, (i) => figure("freq" + i, 614 + i * 76.2, 799, 36, 55, 8, 8))}
      ${Object.entries(L.arrows).map(([k, d]) => `<path id="go${k}" class="arrow" d="${d}"/>`).join("")}
      ${text("N", -386, 625, 23, grey)}${text("S", -383, 817, 23, grey)}${text("W", -484, 719, 23, grey)}${text("E", -288, 712, 23, grey)}
      ${["N", "S", "E", "W"].map((k, i) => text(k, 22, 616 + i * 77.6, 21, grey) + gauge("way" + k, -157, 632 + i * 77.6, 10)).join("")}`;
  }

  /* ================= auxiliary panel (A-: ok_s4_aux_on, ok_s4_aux_off) ================= */
  function aux() {
    const side = (id, x, words, short, kind) => `<g id="${id}" class="unit ${kind}">
      ${rect(x + 12, 241, 217, 113, "metal")}${rect(x + 31, 261, 178, 76, "slot", 'rx="14"')}
      ${range(9, (i) => rect(x + 43 + i * 18.2, 281, 13, 40, "led", `id="${id}Led${i}"`))}
      ${rect(x, 388, 246, 203, "metal")}${rect(x + 19, 407, 208, 164, "face", 'rx="13"')}
      ${words.map((w, i) => text(w, x + 122, 460 + i * 28.6, 24)).join("")}
      ${rect(x + 38, 615, 174, 177, "metal")}${rect(x + 57, 635, 137, 136, "collar", 'rx="8"')}
      ${rect(x + 66, 644, 119, 118, "gem", 'rx="4"')}${rect(x + 76, 655, 100, 99, "push")}${text(short, x + 125, 705, 26)}</g>`;
    return `<defs>
      <linearGradient id="aS" x1="0" x2="1"><stop offset="0" stop-color="#4c4b48"/><stop offset=".55" stop-color="#8b8a88"/><stop offset="1" stop-color="#6a6966"/></linearGradient>
      <linearGradient id="aT" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#83817c"/><stop offset="1" stop-color="#5a5955"/></linearGradient>
      <linearGradient id="aB" x1="0" x2="1"><stop offset="0" stop-color="#5c5b58"/><stop offset=".6" stop-color="#65645f"/><stop offset=".93" stop-color="#75746f"/><stop offset="1" stop-color="#aaa9a4"/></linearGradient>
      <linearGradient id="aW" x1="0" x2="1"><stop offset=".1" stop-color="#020303"/><stop offset="1" stop-color="#575350"/></linearGradient>
      <clipPath id="aC"><rect x="264" y="80" width="940" height="890" rx="76"/></clipPath></defs>
      <rect width="1452" height="1080" fill="url(#aW)"/><rect x="256" y="74" width="956" height="902" rx="82" fill="#030506"/>
      <g clip-path="url(#aC)"><path fill="url(#aT)" d="M264 80H1204L1133 150H336Z"/><path fill="url(#aS)" d="M264 80L336 150V886L264 970Z"/>
      <path fill="url(#aS)" d="M1204 80L1133 150V886L1204 970Z"/><path fill="url(#aB)" d="M264 970L336 886H1133L1204 970Z"/>
      <path class="rim" stroke="#1a1615" stroke-width="2.5" d="M264 80L336 150M1204 80L1133 150M264 970L336 886M1204 970L1133 886"/></g>
      <rect x="336" y="150" width="797" height="736" fill="#0b0a09"/><rect x="336" y="150" width="797" height="736" fill="none" stroke="#000" stroke-width="3"/>
      ${side("boost", 449, ["HIGH", "SPEED", "MODE"], "HSM", "green")}${side("brake", 775, ["RAPID", "BRAKING", "SYSTEM"], "RBS", "red")}`;
  }

  /* ================= monitor (A-: ok_s4_monitor_*, ok_s3_monitor_car) ================= */
  const GLASS = "M334 182Q420 155 735 154Q1050 155 1136 180Q1172 190 1183 224Q1200 380 1200 520Q1199 680 1184 786Q1177 822 1138 834Q1010 860 735 862Q440 860 330 834Q294 826 285 792Q266 660 266 520Q267 360 284 228Q292 194 334 182Z";

  /* Scan of a house, traced on ok_s4_monitor_scan in pixels of that still; SCAN_AT
     lays it on the glass. The figure is the tribute's own. */
  const SCAN_AT = "translate(-51.7 -40) scale(2.407 2.337)";
  const SCAN = [
    "M166 235.4L169.6 207.3L173.3 233.5L304 232.4M169.6 207.3L360.4 208.3L340.5 234.2M173 235H340M304 232.4L361.6 194.5L425.4 193.1L489 238.1M304 232.4L360.4 208.3",
    "M361.6 194.5L418 229.6L489 235.5M425.4 193.1L357 238.1M424.7 196.8L364 235.8M424.7 196.8L480 236M340 234.2L418 234M357 238.1H489M357 241.6H489M357 238.1L367.3 250.3H502.8L489 238.1M489 241.6L502.8 254.9H367.3L357 241.6M367.3 250.3V254.9M502.8 250.3V254.9",
    "M172.2 234.2L172.9 302.6L182 321.9L180.7 240L173.3 233.5M182 321.9L308.8 316.2M172.9 302.6L419 297.8L489 321.9M356.6 238V324.2L489 321.9V241M341.4 316.9L356.6 324.2M418 230V297.8M339.8 234V311",
    "M176 240H220M176 244H220M177 248.7H220M220.4 233V238.8H339.8M176 252V273L181 275V256Z",
    "M220.4 240V290.5L307.5 288.2V240ZM222.6 242V288M304.7 242V286.5M246 242V287.5M248.8 242V287.5M279.4 242V287M282.2 242V287M220.4 267.5L307.5 266.4",
    "M311 311V248.7H338V311M309.3 311.1H341.4V316.9H309.3ZM343.2 241V288.2L352.9 292.3V243.4ZM343.2 267.5L352.9 269.8",
    "M358 254V293.9H414.9V254M358 260.6H414.9M358 282.4H414.9M367.3 255V293.9M379.5 255V293.9M401.8 255V293.9M412.1 255V293.9",
    "M443.1 255V293.4H471.4V255M443.1 260.6H471.4M443.1 281.6H471.4M453 255V293.4",
  ].join("");
  const FIGURE = "M236 257a5.4 5.4 0 1 1-.1 0ZM230 270Q236 267 242 270L246 290L242 291L240 281L241 314H237.4L236 294L234.6 314H231L232 281L230 291L226 290Z";

  /* Street map, traced on ok_s4_monitor_map in pixels of that still. The names
     and the numbers are the tribute's own. */
  const MAP_AT = "translate(-13.1 -26.7) scale(2.326 2.317)";
  const DOUBLE = "M192 74V380M192 113H355M116 192.5H192M240 151H356M254 151V191M272.5 151V191M314 151V191M254 191H317M192 233.5H526M356 274H526M440 318.5H526M356 361H526M440 234V384";
  const STREETS = "M357 74V388M245 234V388M301 234V388M192 321.5H357";
  const CONTOURS = [
    [137, 94, 143, 118, 142, 131, 153, 136, 152, 140, 170, 140, 190, 132, 205, 133, 218, 146, 222, 162, 218, 175, 205, 188, 197, 204, 197, 215, 204, 221, 218, 220, 238, 214, 247, 217, 240, 226, 233, 235, 232, 255, 235, 272, 231, 281, 215, 279, 199, 280, 195, 286, 200, 296, 210, 304, 219, 318, 220, 326, 205, 333, 190, 341, 172, 345, 163, 358, 161, 380],
    [244, 74, 256, 92, 260, 97, 252, 100, 266, 102, 279, 110, 287, 128, 295, 143, 293, 152, 289, 160, 296, 170, 295, 190, 291, 203, 300, 213, 303, 225, 302, 250, 308, 268, 311, 288, 308, 304, 298, 318, 283, 337, 275, 358, 263, 386],
    [362, 74, 380, 110, 390, 130, 393, 148, 382, 155, 377, 146, 374, 146, 376, 160, 373, 172, 361, 170, 370, 188, 370, 194, 360, 197, 372, 214, 381, 232, 382, 262, 377, 320, 367, 388],
    [472, 158, 480, 166, 480, 180, 472, 200, 468, 213, 459, 217, 470, 219, 466, 240, 455, 275, 450, 310, 447, 340, 447, 386],
    [380, 86, 394, 108], [405, 115, 415, 115, 424, 130], [440, 141, 455, 150], [471, 159, 526, 168], [488, 160, 486, 140, 495, 146, 505, 147]];
  /* Rounds a list of points: a curve through the middle of each side. */
  const round = (p) => { let d = `M${p[0]} ${p[1]}`; for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`; return d + `L${p[p.length - 2]} ${p[p.length - 1]}`; };
  /* The dotted field: dots on a shaken grid, not traced. */
  const FIELD = Array.from({ length: 260 }, (_, i) => `M${n(122 + (i % 20) * 3.5 + (i * 7 % 5) * .5)} ${n(240 + Math.floor(i / 20) * 6.2 + (i * 11 % 7) * .7)}h.1`).join("");

  const BARS = [[419, 56, 0], [561, 52, 1], [707, 50, 2], [849, 52, 3], [976, 55, 4]];
  const GAUGES = [["BUS", "VOLTS"], ["TURBO", "SPOOL"], ["COOLANT", "LEVEL"], ["BRAKE", "CHARGE"], ["VOICE", "CIRCUIT"]];
  function monitor() {
    const bar = ([x, w, i]) => `<g id="gauge${i}">${[["red", 615, 121], ["amber", 556, 59], ["green", 412, 144]].map(([c, y, h], k) =>
      `<g id="gauge${i}_${k}" class="stack ${c}">${rect(x, y, w, h, "edge")}${rect(x + 7, y, w - 14, h, "core")}</g>`).join("")}</g>`;
    return `<defs>
      <clipPath id="mC"><path d="${GLASS}"/></clipPath>
      <linearGradient id="mB" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2b2e33"/><stop offset=".1" stop-color="#1d1f22"/><stop offset="1" stop-color="#1a1b1d"/></linearGradient>
      <linearGradient id="mR" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#050506"/><stop offset=".12" stop-color="#1b1d20"/><stop offset=".9" stop-color="#0e0f11"/><stop offset="1" stop-color="#2d3036"/></linearGradient>
      <radialGradient id="mShine"><stop offset="0" stop-color="#d9dde6"/><stop offset=".35" stop-color="#7d828d" stop-opacity=".55"/><stop offset="1" stop-color="#4c515a" stop-opacity="0"/></radialGradient>
      <radialGradient id="mSpot"><stop offset="0" stop-color="#ff1f1c"/><stop offset=".45" stop-color="#ee1518" stop-opacity=".92"/><stop offset="1" stop-color="#a00810" stop-opacity="0"/></radialGradient>
      <filter id="mGlow" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="16"/></filter><filter id="mSoft"><feGaussianBlur stdDeviation="5"/></filter></defs>
      <rect width="1452" height="1080" fill="#040405"/>
      <path fill="url(#mB)" d="M150 36H1318Q1336 36 1336 54L1330 985H150Z"/><path class="rim" stroke="#4d545d" stroke-width="3" d="M150 37H1322"/>
      <rect x="238" y="122" width="1010" height="760" rx="34" fill="url(#mR)"/>
      <path class="rim" stroke="#6d7480" stroke-width="4" d="M240 160V840Q242 880 282 881H1190Q1226 880 1240 842" opacity=".8"/>
      <ellipse cx="272" cy="840" rx="40" ry="50" fill="url(#mShine)" opacity=".7"/><ellipse cx="1198" cy="842" rx="44" ry="36" fill="url(#mShine)" opacity=".7"/>
      <path d="${GLASS}" class="tube"/><g clip-path="url(#mC)">
      <g id="scrStatus" class="scr"><rect width="1452" height="1080" fill="#37342a"/>
        <path class="line blue" stroke-width="13" opacity=".4" d="M343 241H1113V786H343Z"/><path class="line blue" d="M338 235H1119V792H338ZM349 246H1108V781H349Z"/>
        <g class="cyan"><g filter="url(#mSoft)" opacity=".55">${segText("VEHICLE", 598, 291, 36, { width: 152, slant: 12, bold: 5 })}${segText("CONDITION", 864, 291, 36, { width: 218, slant: 12, bold: 5 })}</g>
        ${segText("VEHICLE", 598, 291, 36, { width: 152, slant: 12, bold: 2.9 })}${segText("CONDITION", 864, 291, 36, { width: 218, slant: 12, bold: 2.9 })}</g>
        <g class="sky">${GAUGES.map((w, i) => w.map((s, k) => segText(s, [454, 602, 746, 878, 1016][i], 346 + k * 29, 20, { width: s.length * 13.4, slant: 12, bold: 3 })).join("")).join("")}</g>
        <g filter="url(#mGlow)" opacity=".7">${BARS.map(([x, w, i]) => rect(x - 14, 404, w + 28, 158, "halo", `id="halo${i}"`)).join("")}</g>${BARS.map(bar).join("")}</g>
      <g id="scrScan" class="scr"><rect width="1452" height="1080" fill="#1e1919"/><g transform="${SCAN_AT}">
        <path class="line green" d="${SCAN}"/><path id="spot" class="figure" d="${FIGURE}"/></g></g>
      <g id="scrWire" class="scr"><rect width="1452" height="1080" fill="#201a1a"/><path id="wire" class="line wireblue" d=""/></g>
      <g id="scrMessage" class="scr"><rect width="1452" height="1080" fill="#0d1110"/><g id="message" class="ember"></g></g>
      <g id="scrFault" class="scr"><rect width="1452" height="1080" fill="#05040f"/><rect x="346" y="232" width="778" height="580" fill="#45262b"/>
        <path class="line" stroke="#33406f" stroke-width="7" d="M346 808L1140 802"/><path class="line" stroke="#26484a" stroke-width="4" d="M790 236H1124M900 246H1124"/>
        <g class="pale"><g filter="url(#mSoft)" opacity=".5">${text("SIGNAL", 733, 492, 58, { width: 318, bold: 6, gap: 7.6 })}${text("INTERRUPTED", 738, 569, 58, { width: 564, bold: 6, gap: 7.6 })}</g>
        ${text("SIGNAL", 733, 492, 58, { width: 318, bold: 6, gap: 7.6 })}${text("INTERRUPTED", 738, 569, 58, { width: 564, bold: 6, gap: 7.6 })}</g></g>
      <g id="scrMap" class="scr"><rect width="1452" height="1080" fill="#a5a3a1"/><g transform="${MAP_AT}" class="map">
        <rect x="116" y="238" width="76" height="83" fill="#a3aca0"/><path class="field" d="${FIELD}"/>
        <path class="double" d="${DOUBLE}"/><path class="gap" d="${DOUBLE}"/><path class="street" d="${STREETS}"/><path class="middle" d="${STREETS}"/>
        ${CONTOURS.map((c, i) => `<path class="contour${i ? "" : " dark"}" d="${round(c)}"/>`).join("")}
        <g transform="rotate(-88 349 178)">${text("EMBER", 349, 178, 7.5, { width: 36, bold: 2.6 })}</g><g transform="rotate(-88 351 362)">${text("LANE", 351, 362, 7.5, { width: 30, bold: 2.6 })}</g>
        ${text("1130", 337, 81, 7, { width: 26, bold: 2.4 })}${text("12", 512, 145, 7, { width: 11, bold: 2.4 })}
        <path id="marker" class="here" d="M357 226l7 15l-7 -4l-7 4Z"/></g></g>
      </g>`;
  }
  const message = (lines) => lines.map((s, i) => segText(s, 737, 474 + i * 71, 51, { width: (s.length * 15 - 5) * 2.12, bold: 2.4 })).join("");

  /* ---- wire car: the tribute's own shape, seen from the front side like ok_s3_monitor_car ---- */
  const HULL = [ /* z, half width, floor, belt, roof, half width of the roof */
    [-2.25, .88, .3, .94, .97, .76], [-2.05, .95, .24, 1.02, 1.38, .64], [-1.1, .96, .24, 1.05, 1.45, .6], [-.1, .96, .24, 1.04, 1.4, .58],
    [.8, .96, .24, .98, 1.02, .74], [1.7, .94, .26, .82, .85, .74], [2.25, .86, .36, .62, .64, .68]];
  /* Lines on one face carry its normal, so they hide when it turns away. */
  const CAR = (() => {
    const lines = [], face = (nx, nz, line) => lines.push(Object.assign(line, { nx, nz })), ring = ([z, w, lo, belt, roof, rw]) => [[-w, lo, z], [-w, belt, z], [-rw, roof, z], [rw, roof, z], [w, belt, z], [w, lo, z]];
    const rings = HULL.map(ring);
    rings.forEach((r) => lines.push([...r, r[0]]));
    for (let k = 0; k < 6; k++) lines.push(rings.map((r) => r[k]));
    for (const t of [.25, .5, .75]) lines.push(rings.map((r) => r[2].map((v, i) => v + (r[3][i] - v) * t)));
    for (const s of [-1, 1]) {
      for (const z of [-1.4, 1.35]) for (const r of [.36, .3, .16]) lines.push(Array.from({ length: 17 }, (_, i) => { const a = i / 8 * Math.PI; return [s * .97, .36 + r * Math.sin(a), z + r * Math.cos(a)]; }));
      face(s, 0, [[s * .88, 1.1, -1.6], [s * .7, 1.36, -1.5], [s * .68, 1.34, -.15], [s * .88, 1.08, .5], [s * .88, 1.1, -1.6]]);
      face(s, 0, [[s * .96, .3, -.75], [s * .96, 1.0, -.7], [s * .96, 1.0, .6], [s * .96, .3, .7]]);
    }
    for (const [w, a, b, z1, z2] of [[.76, .6, .84, -2.26, -2.26], [.3, .64, .8, -2.27, -2.27], [.74, 1.03, 1.3, -2.18, -2.08], [.66, 1.08, 1.25, -2.17, -2.1]])
      face(0, -1, [[-w, a, z1], [-w * .93, b, z2], [w * .93, b, z2], [w, a, z1], [-w, a, z1]]);
    face(0, -1, [[-.76, .72, -2.26], [.76, .72, -2.26]]);
    return lines;
  })();
  function wire(yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return CAR.filter((l) => l.nx === undefined || l.nx * s - l.nz * c > .05).map((line) => "M" + line.map(([x, y, z]) => {
      const u = x * c + z * s, depth = 7 - x * s + z * c, k = 930 / depth;
      return `${n(667 + u * k)} ${n(623 - (y - .24) * k * 1.14 + (depth - 7) * -7)}`;
    }).join("L")).join("");
  }

  return { VOICE, KEYS, LEFT, SEVEN, FOURTEEN, CAPS, segmentY, text, segText, voice, left, aux, monitor, message, wire };
})();
