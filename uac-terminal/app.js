"use strict";
/* Screens, buttons, keys, clock and sound. rules.js knows what can happen; art.js draws; texts.js speaks. */
(() => {
  const A = ART, X = TEXTS, R = RULES, { RELAY, CALIBRATION, LAMP, TIMES, RACKS, SYSTEMS } = R;
  const $ = (s, from = document) => from.querySelector(s), $$ = (s, from = document) => [...from.querySelectorAll(s)];
  const stage = $("#stage"), next = $("#next"), skip = $("#skip"), back = $("#back"), menu = $("#menu");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let base, ui, frozen = false;

  /* ---------- places: numbers are units of the measured frame ---------- */
  const FONT = { t: [.848, .688], w: [.945, .75] };   /* baseline and capital height of the two faces, in em */
  const at = (x, y, w, h) => `--x:${x};--y:${y};` + (w ? `--w:${w};` : "") + (h ? `--h:${h};` : "");
  /** A line of text by its baseline and the height of its capitals. x is the left, the middle or the right edge. */
  const T = (x, y, cap, text, cls = "", { face = "t", align = "", w = 0, id = "", tag = "p" } = {}) => { const size = cap / FONT[face][1]; return `<${tag} class="p tx ${face} ${align} ${cls}" ${id && `data-id="${id}"`} style="${at(x, +(y - size * FONT[face][0]).toFixed(1), w)}--f:${size.toFixed(1)}">${text}</${tag}>`; };
  const P = (x, y, w, h, inside = "", cls = "", more = "") => `<div class="p ${cls}" style="${at(x, y, w, h)}" ${more}>${inside}</div>`;
  const B = (x, y, w, h, inside, act, cls = "", more = "") => `<button type="button" class="p ${cls}" style="${at(x, y, w, h)}" data-do="${act}" ${more}>${inside}</button>`;
  const fill = (inside, w = 1600, h = 900, cls = "") => A.svg(w, h, inside, "fill " + cls, 'preserveAspectRatio="xMidYMid slice"');
  const wide = { face: "w" }, mid = { align: "mid" }, right = { align: "end" };

  /* ---------- S1: the relay ---------- */
  function relay(end = false) {
    const x = X.relay, L = (name, inside) => `<div class="layer l-${name}" data-l="${name}">${inside}</div>`;
    const lines = end ? [...x.endLines, `TIME ${clock(base.clock)}`] : x.lines;
    return `<div class="scene relay ${end ? "calm" : ""}">${fill(A.relayCase(), 1600, 900, "case-art")}<div class="p glass" style="${at(220, 125, 1331, 688)}">${fill(A.relayBack(), 1200, 620)}${fill(A.lampBand(), 1200, 620, "band-art")}<div class="in">`
      + T(87, 71, 23, x.name, "head") + T(1059, 49, 16.500, x.code[0], "code", right) + T(1059, 63, 9.200, x.code[1], "code tiny", right) + P(1090, 30, 36, 34, A.logo(), "mark")
      + L("alert", P(62, 120, 1095, 215, A.svg(1095, 215, `<g transform="translate(-62 -120)">${A.alertFrame()}</g>`, "", 'preserveAspectRatio="none"'), "frame")
        + `<h2 class="big">${T(598, 221, 41, (end ? x.end : x.alert)[0], "warn", { ...wide, ...mid, tag: "span" })} ${T(610, 291, 41, (end ? x.end : x.alert)[1], "warn", { ...wide, ...mid, tag: "span" })}</h2>`
        + P(0, 340, 1200, 235, A.svg(1200, 235, `<g transform="translate(0 -340)">${A.alertFoot()}</g>`), "foot") + T(157, 361, 14.500, x.section, "teal sect", wide)
        + `<div class="lines">${T(81, 424, 20, lines[0], "", { id: "l0" })}${T(81, 458, 20, lines[1], "", { id: "l1" })}${T(81, 498, 20, lines[2], "", { id: "l2" })}</div>${T(83, 533, 20, end ? "09: 09/0.00: 1" : x.strip[0], "ghost strip")}${T(87, 556, 12.500, x.strip[1], "pale strip")}`
        + `<div class="keys">${B(620, 400, 515, 95, `<i></i>${T(33, 61, 25, end ? "START AGAIN" : "FULL REPORT", "", wide)}<b>01</b><s></s>`, end ? "again" : "report", "key main", 'data-first')}`
        + (end ? "" : B(620, 519, 249, 51, `<i></i>${T(27, 22, 14.500, "EARLIER", "", wide)}<b>02</b><s></s>`, "earlier", "key") + B(883, 519, 249, 51, `<i></i>${T(27, 22, 14.500, "LAMP OFF", "", wide)}<b>02</b><s></s>`, "lamp", "key", 'aria-pressed="false"')) + "</div>")
      + (end ? "" : L("scan", P(56, 281, 1144, 68, "", "band") + P(52, 283, 162, 64, A.svg(162, 64, "", "", 'data-id="m0" preserveAspectRatio="none"'), "meter") + P(1025, 283, 162, 64, A.svg(162, 64, "", "", 'data-id="m1" preserveAspectRatio="none"'), "meter") + T(592, 334, 36, x.scan, "", { ...wide, ...mid, id: "scan" }))
        + L("title", P(56, 119, 1144, 82, "", "band top") + T(598, 178, 32, x.gaps, "soft", { ...wide, ...mid }))
        + L("missing", T(598, 260, 27, x.missing, "", { ...wide, ...mid }))
        + L("list", P(108, 227, 963, 191, "", "frame-box") + `<div class="rows">${x.rows.map(([a, b], i) => T(605, 281 + i * 39, 20, a, "soft", { ...right, id: "a" + i }) + T(626, 281 + i * 39, 20, b, "val", { id: "b" + i })).join("")}</div>`)
        + L("mast", P(880, 465, 293, 88, "", "red-bar") + T(130, 471, 13.500, x.tracing, "track") + T(109, 512, 25, x.mast, "", { ...wide, id: "mast" }) + `<div class="quiet">${T(757, 512, 25, x.silent, "", wide)}${T(757, 539, 14, x.carrier, "red")}</div>`)
        + L("corner", T(74, 142, 27, x.silent, "", { ...wide, id: "corner" }) + T(74, 169, 15, x.carrier, "red", { id: "under" }))
        + L("map", P(72, 188, 1048, 409, A.svg(1048, 409, `<g data-id="land">${A.map()}</g><g data-id="sight">${A.line("M0 0V409", "#fff", 2, 'data-id="sx"')}${A.line("M0 0H1048", "#fff", 2, 'data-id="sy"')}</g><g data-id="dead"><path d="M-19 -26H19L0 4Z" fill="#f04848"/><path d="M-9 -21H9L0 -6Z" fill="#fff" opacity=".8"/></g>`, "", 'preserveAspectRatio="xMidYMid slice"')
          + `<div class="p camera" data-id="camera" style="${at(360, 58, 323, 313)}">${A.svg(1048, 409, A.yard(), "", 'preserveAspectRatio="xMidYMid slice"')}<u></u>${A.svg(323, 313, A.galleryPlan(), "sketch")}<span>${x.place}</span></div>`, "frame-box chart", 'data-id="chart"')
          + `<div class="notes">${T(82, 215, 14, x.sweep, "", { id: "sweep" })}${T(84, 254, 14, x.route, "", { id: "route" })}${x.posts.map((p, i) => T(84, 279 + i * 25, 14, p, i === 2 ? "red" : "dim", { id: "p" + i })).join("")}${T(1104, 215, 14, x.cams[0], "dim camname", { ...right, id: "camname" })}</div>`)
        + L("comms", T(74, 141, 27, x.comms, "", wide) + T(74, 168, 15, x.place, "red") + P(82, 210, 268, 345, A.svg(268, 345, A.schematic()), "wire") + P(333, 187, 445, 117, "", "red-bar full")
          + `<div class="faults">${T(337, 232, 29, x.fault[0], "")}${T(337, 291, 29, x.fault[1], "")}${T(337, 346, 17, x.down[0], "red")}${T(337, 375, 17, x.down[1], "red")}</div>`
          + `<div class="gauges">${x.gauges.map(([n, v], i) => P(395, 403 + i * 51, 322, 40, `<em>${n}</em><q>${v}</q>${A.gaugeMarks.map((d) => A.svg(40, 40, `<rect x="2" y="2" width="36" height="36" rx="6"/><path d="${d}"/>`)).join("")}`, "gauge" + (i === 2 ? " bad" : ""))).join("")}</div>`)
        + L("cams", P(780, 186, 346, 196, A.svg(346, 196, A.mastCam() + `<g data-id="wire">${A.line("M150 188L171 26L198 188M156 150H193M160 116H188M165 80H183M118 18h108v10H118zM226 30l60 20-8 8-56-18z", "#f83030", 3)}</g>`, "", 'preserveAspectRatio="xMidYMid slice"') + `<span>${x.cams[1]}</span>`, "frame-box shot") + P(780, 398, 346, 192, A.svg(1048, 409, A.yard(), "", 'preserveAspectRatio="xMidYMid slice"') + `<span>${x.cams[0]}</span>`, "frame-box shot"))
        + L("call", P(0, 181, 1200, 266, "", "call-band") + `<div class="caller">${P(338, 193, 42, 38, A.logo(), "mark")}${T(391, 224, 18, x.call, "", {})}${T(535, 272, 19, x.who, "", mid)}${T(535, 295, 13.500, x.role, "teal", mid)}</div>` + P(188, 276, 705, 144, A.svg(705, 144, A.line("M28 1H1V116L36 143H669L704 116V1H677", "#a9cfd0", 2) + '<path data-id="wave" fill="none" stroke="#d0a860" stroke-width="2.200"/><path data-id="wave2" fill="none" stroke="#f0e0b0" stroke-width="1.500"/><path data-id="wave3" fill="none" stroke="#c8f0f8" stroke-width="2"/>', "", 'preserveAspectRatio="none"'), "wave") + T(600, 530, 13, "", "said", { ...mid, id: "said" })))
      + "</div></div></div>";
  }
  const layer = (name, on) => $(`[data-l="${name}"]`, stage)?.classList.toggle("on", on), el = (id) => $(`[data-id="${id}"]`, stage);
  const typed = (id, text, t, rate = 28) => { const e = el(id), s = t < 0 ? "" : text.slice(0, Math.ceil(t * rate)); if (e.textContent !== s) e.textContent = s; };
  const put = (id, text) => { const e = el(id); if (e.textContent !== text) e.textContent = text; };
  const flag = (id, name, on) => el(id).classList.toggle(name, on);
  const within = (t, a, b) => t >= a && t < b;
  const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);

  /** The whole report as a function of the seconds since the touch; null before it. */
  function relayAt(t) {
    const x = X.relay, r = RELAY, run = t !== null; t ??= -1;
    layer("alert", t < r.fade); $(".key.main", stage)?.classList.toggle("hit", run && t < r.fade); $(".relay", stage).classList.toggle("running", run && t >= r.fade);
    for (const b of $$(".l-alert button", stage)) b.disabled = run;
    if (!run) return;
    layer("scan", within(t, r.scan, r.rise)); put("scan", t < r.gaps ? x.scan : x.gaps);
    if (within(t, r.scan, r.gaps)) { const n = still.matches ? 1 : Math.floor(t * 10); if (ui.meter !== n) { ui.meter = n; el("m0").innerHTML = A.meter(n + 1); el("m1").innerHTML = A.meter(n + 40); } } for (const m of ["m0", "m1"]) flag(m, "off", t >= r.gaps);
    layer("title", within(t, r.rise, r.clear)); layer("missing", within(t, r.report, r.tracing)); $(".l-missing", stage).classList.toggle("red", t >= r.reportRed);
    layer("list", within(t, r.box, r.clear)); x.rows.forEach(([a, b], i) => { const s = t - r.rows[i]; typed("a" + i, a, s, 40); put("b" + i, s > .4 ? b : ""); flag("b" + i, "red", s < .8); });
    layer("mast", within(t, r.tracing, r.clear + .4)); $(".l-mast", stage).classList.toggle("lost", t >= r.silent); flag("mast", "off", t < r.mast || t >= r.clear);
    layer("corner", within(t, r.corner, r.comms)); put("corner", t < r.narrow ? x.silent : x.narrow); put("under", t < r.found ? x.carrier : x.found);
    layer("map", within(t, r.map, r.two)); flag("chart", "small", t < r.map + .02);
    put("sweep", t < r.camera ? x.sweep : x.place); flag("land", "off", t < r.land); flag("route", "off", t < r.posts[0] - .3 || t >= r.camera); r.posts.forEach((p, i) => flag("p" + i, "off", t < p || t >= r.camera));
    const s = still.matches ? +(t >= r.sight[1]) : ease((t - r.sight[0]) / (r.sight[1] - r.sight[0])), sx = 180 + (A.MARK.x - 180) * s, sy = 300 + (A.MARK.y - 300) * s + Math.sin(s * Math.PI) * 60;
    flag("sight", "off", t < r.sight[0] || t >= r.zoom[0] + .3); el("sx").setAttribute("transform", `translate(${sx} 0)`); el("sy").setAttribute("transform", `translate(0 ${sy})`);
    const z = still.matches ? +(t >= r.zoom[0]) : ease((t - r.zoom[0]) / (r.zoom[1] - r.zoom[0])), k = 1 + z * .9, mx = A.MARK.x + (522 - A.MARK.x) * z, my = A.MARK.y + (214 - A.MARK.y) * z;
    el("land").setAttribute("transform", `translate(${mx} ${my}) scale(${k}) translate(${-A.MARK.x} ${-A.MARK.y})`); el("dead").setAttribute("transform", `translate(${mx} ${my})`); flag("dead", "off", t < r.mark || t >= r.frame);
    flag("camera", "off", t < r.frame); flag("camera", "open", t >= r.found - .2); flag("camera", "full", t >= r.camera); flag("camname", "off", t < r.narrow);
    layer("cams", within(t, r.two, r.end)); flag("wire", "off", t >= r.comms); layer("comms", within(t, r.comms, r.end)); $(".relay", stage).classList.toggle("dimmed", t >= r.call); $(".relay", stage).classList.toggle("pair", within(t, r.two, r.comms));
    layer("call", t >= r.call); const said = x.speech.filter(([from]) => t >= from).pop()?.[1] ?? ""; const line = said && `<b>${x.who}:</b> ${said}`; if (ui.said !== line) { ui.said = line; el("said").innerHTML = line; if (said) next.textContent = `${x.who}: ${said}`; }
    if (t >= r.call) voice(t, !!said);
  }
  function voice(t, on) {
    const n = still.matches ? 1 : Math.floor(t * 12); if (ui.wave === n) return; ui.wave = n; let a = "", b = "", c = "M50 126";
    for (let i = 0; i < 260; i++) { const x = 54 + i * 2.3, w = Math.abs(Math.sin(i * 12.9898 + n * 7.23) * 43758.5) % 1, env = .55 + .45 * Math.sin(i / 21 + n * .7), h = on ? 9 + w * w * 88 * env : 4; (i % 3 ? a += `M${x.toFixed(1)} 138v${(-h).toFixed(1)}` : b += `M${x.toFixed(1)} 138v${(-h * .5).toFixed(1)}`); if (i % 10 === 0) c += `L${x.toFixed(1)} ${(124 - (on ? w * 22 : 0)).toFixed(1)}`; }
    el("wave").setAttribute("d", a); el("wave2").setAttribute("d", b); el("wave3").setAttribute("d", c);
  }

  /* ---------- S3: the visor, in its calibration and in the corridor (S5) ---------- */
  const calibration = () => `<div class="scene visor">${fill(A.corridor(), 1600, 900, "far")}${fill(
    `<g data-id="lines">${A.line("M770 110V268H812V110ZM770 236H812M700 250C700 180 740 130 770 118M882 250C882 180 842 130 812 118M560 430H1040", "#7ac8d8", 2)}<rect x="776" y="248" width="30" height="16" fill="#c8f4f8"/><path d="M130 470L340 760L470 774M1470 470L1260 760L1130 774" fill="none" stroke="#5cc8dc" stroke-width="9" opacity=".7"/></g>`
    + `<g data-id="red"><circle cx="1100" cy="270" r="78" fill="#c02018" opacity=".45"/>${A.line(A.arc(1100, 270, 78, 0, 359.9) + A.arc(1100, 270, 62, 20, 300) + A.arc(1100, 270, 42, 90, 340) + A.arc(1100, 270, 20, 0, 359.9), "#f86050", 4)}<path d="M104 552l84 104M1496 552l-84 104" stroke="#a0f0f8" stroke-width="13" stroke-linecap="round"/>${A.line(A.arc(800, 430, 44, 0, 359.9), "#e85040", 4)}</g>`
    + `<g data-id="aim">${A.line(A.arc(800, 440, 150, 0, 359.9) + A.arc(800, 440, 58, 0, 359.9) + "M620 260V620M980 260V620M620 260h16M620 620h16M980 260h-16M980 620h-16M680 320l34 34M920 320l-34 34M680 560l34 -34M920 560l-34 -34", "#8ad8e4", 2.5)}${A.line(A.arc(800, 440, 44, 0, 359.9), "#c86838", 3)}</g>`)}${T(800, 400, 13, "MARKS FOUND", "amber", { ...mid, id: "found" })}</div>`;
  function calibrationAt(t) { const c = CALIBRATION; flag("lines", "off", !within(t, c.lines, c.fade)); flag("red", "off", !within(t, c.red, c.sight + .3)); flag("aim", "off", !within(t, c.sight, c.fade)); flag("found", "off", t < c.done); }

  const PLACES = { relay: [62, 306, 262, 138], terminal: [360, 398, 150, 128], power: [1160, 386, 220, 116], feed: [1420, 390, 128, 96], drone: [486, 560, 170, 126], door: [636, 186, 400, 520] };
  const small = { relay: () => `<rect x="2" y="2" width="258" height="134" rx="14" fill="#7a4428"/><rect x="18" y="12" width="230" height="112" rx="8" fill="#0a1416"/><path d="M18 12h90l-8 8H18z" fill="#2f6c74"/><circle cx="130" cy="70" r="44" fill="none" stroke="#4a7c80" stroke-width="6"/><path d="M44 42h178v26H44z" fill="none" stroke="${base.open ? "#70d8c8" : "#f86424"}" stroke-width="5"/><path d="M140 88h86v20h-86z" fill="#5c7c80"/>`,
    terminal: () => `<path d="M22 2L148 4L144 100L112 126L30 124L2 84V26Z" fill="#9a8264" stroke="#6088f8" stroke-width="3"/><path d="M32 22H122V62L92 88H38L24 58V34Z" fill="#67a6b4"/><path d="M40 34h40v7H40zM40 45h40v7H40z" fill="#f8ac5c"/><circle cx="118" cy="96" r="15" fill="#1a1412" stroke="#f03828" stroke-width="6"/>`,
    power: () => `<rect x="2" y="2" width="216" height="112" rx="12" fill="#7a8a68"/><rect x="16" y="12" width="188" height="92" rx="8" fill="#5a1c10"/><path d="M34 18l14 24H20z" fill="#f86024"/><path d="M58 22h90v12H58z" fill="#f8b030"/><path d="M16 50h140v26H16z" fill="${base.power ? "#70c890" : "#a8c8cc"}"/><path d="M164 50h40v44h-40zM40 86h108v8H40z" fill="#f86024"/>`,
    feed: () => `<rect x="2" y="2" width="124" height="92" rx="8" fill="#38302a" stroke="#141010" stroke-width="3"/><rect x="12" y="12" width="104" height="70" rx="4" fill="${base.power ? "#1c5a60" : "#b0689c"}"/><path d="M14 30h100M14 46h100M14 63h100" stroke="#fff" opacity=".25"/>`,
    drone: () => A.drone() };
  function room() {
    const spots = Object.entries(PLACES).map(([k, [x, y, w, h]]) => B(x, y, w, h, (small[k] ? A.svg(k === "drone" ? 200 : w, k === "drone" ? 150 : h, small[k]()) : "") + `<span>${X.spots[k]}</span>`, "go:" + k, "spot s-" + k + (goal() === k && !inMenus() ? " goal" : ""), goal() === k && !inMenus() ? "data-first" : "")).join("");
    return `<div class="scene room ${base.power ? "lit" : ""}"><div class="view">${fill(A.corridor())}${fill(A.beyond() + A.doorLeaves(), 1600, 900, "door-art")}`
      + P(1142, 26, 420, 128, A.svg(500, 152, A.wallScreen()) + "<span>CREW HALL / STORES</span>", "screen") + P(1152, 216, 380, 82, A.svg(500, 108, A.hallSign()) + "<span>STORES</span>", "sign") + spots + '<div class="red-light"></div></div>' + hud()
      + `<nav class="golist" aria-label="Go to">${Object.entries(X.spots).map(([k, n]) => `<button type="button" data-do="go:${k}" class="${goal() === k && !inMenus() ? "goal" : ""}">${n}</button>`).join("")}</nav></div>`;
  }
  const GOALS = { find: "terminal", wrong: "terminal", reset: "power", rack: "drone", door: "door", done: "relay" };
  const goal = () => GOALS[base.step] ?? "door", inMenus = () => ["pumps", "sluice"].includes(base.step);   /* these two steps happen in the suit menus */
  const TASKS = { find: ["FIND THE LEAK", "Play the five records", "Cut one system off"], wrong: ["FIND THE LEAK", "Look before 03:14:19", "Cut another system off"], reset: ["BRING POWER BACK", "Reset at the board"], rack: ["FEED THE STATION", "Take a rack of cells"], pumps: ["DRY THE GALLERY", "Pumps: 4 cells", "Heating: 2 cells"], wait: ["DRY THE GALLERY", "Wait for 0.0 m"], sluice: ["OPEN SLUICE NINE", "Motor: 5 cells", "Heating: 2 cells"], door: ["OPEN SLUICE NINE", "Touch the door"], done: ["STATION BACK", "Everyone is out"] };
  const hud = () => `<div class="hud"><div class="p task" style="${at(70, 150)}">${A.svg(40, 34, A.line("M10 2l8 8-8 8-8-8zM30 2l8 8-8 8-8-8zM20 14l8 8-8 8-8-8z", "#fff", 2.5))}<h2 data-id="task"></h2><ul data-id="subs"></ul></div>`
    + `<div class="p notice" style="${at(82, 488)}"><h3 data-id="nhead"></h3><p data-id="ntext"></p></div>`
    + `<div class="p compass" style="${at(566, 58, 470, 26)}">${A.svg(470, 26, A.line("M16 6L6 13L16 20M454 6L464 13L454 20", "#cfe0e0", 2) + A.line("M40 14H430", "#cfe0e0", 9, 'stroke-dasharray="1.5 11" opacity=".55"') + '<path data-id="needle" d="M0 4l7 9-7 9-7-9z" fill="none" stroke="#fff" stroke-width="2"/>')}</div>`
    + `<div class="p body" style="${at(128, 762, 254, 78)}"><p><span class="sr-only">Warmth </span><b data-id="warm"></b></p><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1q5 6 5 10a5 5 0 0 1-10 0q0-4 5-10z" fill="currentColor"/></svg><i class="air"><s data-id="air"></s></i><i class="bar"><s data-id="warmbar"></s></i></div>`
    + `<div class="p pack" style="${at(1220, 762, 250, 78)}"><h3 data-id="rack"></h3><i class="bar"><s data-id="sparebar"></s></i><p><span class="sr-only">Cells to share </span><b data-id="spare"></b></p>${A.svg(70, 40, '<path d="M2 12h10V4h40v8h10v6h6v10h-6v6H12v-6H2z" fill="#fff"/><path d="M18 11h6v16h-6zM28 11h6v16h-6zM38 11h6v16h-6z" fill="#33464e"/>')}<em data-id="segs">${"<u></u>".repeat(5)}</em></div>${T(800, 748, 21, "LOW WARMTH", "low", { ...mid, id: "low" })}</div>`;
  function hudNow() {
    const [head, ...subs] = TASKS[base.step]; put("task", head); const list = subs.map((s) => `<li>${s}</li>`).join(""); if (ui.subs !== list || !el("subs").innerHTML) { ui.subs = list; el("subs").innerHTML = list; }
    const w = Math.round(base.warmth); put("warm", String(w)); el("warmbar").style.width = w + "%"; el("air").style.width = base.power ? "100%" : "46%"; $(".hud", stage).classList.toggle("cold", w <= 25); flag("low", "off", w > 25);
    put("rack", base.rack ? RACKS[base.rack].name : "No cells"); put("spare", base.rack ? String(base.spare) : "0"); el("sparebar").style.width = (base.total ? base.spare / base.total * 100 : 0) + "%"; $$("[data-id=segs] u", stage).forEach((u, i) => u.classList.toggle("on", i < base.cells.sluice));
    el("needle").setAttribute("transform", `translate(${40 + (PLACES[goal()][0] + PLACES[goal()][2] / 2) / 1600 * 390} 0)`);
    const n = ui.notice, s = ui.now - (n?.from ?? 0); if (n && s < 7) { put("nhead", n.head); const text = n.text.slice(0, still.matches ? 99 : Math.ceil(s * 24)); put("ntext", text); flag("ntext", "typing", text.length < n.text.length); $(".notice", stage).classList.toggle("on", true); } else $(".notice", stage).classList.remove("on");
  }
  const tell = (head, text) => { ui.notice = { head, text, from: ui.now }; };

  /* ---------- S2: the wall terminal ---------- */
  function terminal() {
    const r = base.records[ui.record], heard = base.heard.has(r.name), cut = base.isolated === r.name;
    const list = base.records.map((q, i) => B(812, 311 + i * 33.6, 188, 30, q.name + (base.heard.has(q.name) ? " ·" : ""), "record:" + i, "row", `aria-pressed="${i === ui.record}"`)).join("");
    return `<div class="scene wall">${fill(A.box(0, 0, 1600, 900, "#1a0d0a") + '<path d="M0 0H1600V60H0ZM0 830H1600V900H0Z" fill="#26120d"/><path d="M0 0H1150V900H0Z" fill="#6a4a38"/><path d="M20 0H1120V900H20Z" fill="#7a5844"/>')}<div class="p shell" style="${at(90, 12, 1032, 876)}">${A.svg(1200, 1019, A.terminalCase(), "case-art")}<div class="in panel">`
      + P(290, 212, 500, 480, "", "sheetbox") + P(219, 380, 34, 38, A.logo(), "mark") + T(326, 238, 16, "STATION", "", {}) + T(786, 238, 14, "-HAND OVERRIDE", "", right) + P(296, 250, 490, 45, "", "dark") + T(300, 286, 24, "FAULT RECORDS", "ttl")
      + P(293, 303, 320, 44, `<span>${cut ? "CUT OFF" : "RECORD"}</span>`, "obar") + P(293, 360, 320, 44, `<span>${r.name}</span>`, "obar") + T(296, 432, 15, "MAIN BUS TRIPPED AT 03:14:19", "") + T(296, 457, 13.500, cut ? "This system is off the line" : heard ? "Record played" : "Not played yet", "")
      + `<div class="act">${T(546, 545, 20, ui.play ? "RECORD" : "PLAY", "peach", right)}${T(546, 579, 20, ui.play ? "RUNNING" : "RECORD", "peach", right)}${B(566, 474, 152, 152, A.svg(152, 152, `${A.line(A.arc(76, 76, 70, 0, 359.9), "#b0f8f8", 7, 'stroke-dasharray="14 4 5 4"')}${A.line(A.arc(76, 76, 58, 0, 359.9), "#b0f8f8", 2)}<path d="M76 34L112 55V97L76 118L40 97V55Z" fill="none" stroke="#e85a48" stroke-width="6"/><path d="M66 58l26 18-26 18z" fill="#e8ffff"/>`), "play", "play", `aria-label="Play the record of ${r.name}" data-first`)}</div>`
      + T(330, 700, 12.500, "USER: NIGHT TECH", "", {}) + P(600, 686, 130, 10, `<s data-id="prog"></s>`, "prog") + T(818, 236, 16, "SYSTEM", "") + P(812, 250, 190, 28, "5 RECORDS", "field") + `<div class="list">${list}</div>`
      + `<div class="cutter">${heard && !base.power ? B(812, 482, 188, 30, cut ? "IS CUT OFF" : "CUT OFF", "isolate", "row cut", cut ? "disabled" : "") : ""}</div></div></div>`
      + `<div class="p holo" data-id="holo" style="${at(1130, 90, 440, 700)}">${A.svg(300, 300, '<path data-id="beam" d="M-10 300L60 60H240L290 210Z" fill="#7ae8f8" opacity=".09"/><path data-id="ghost" fill="none" stroke="#a8f4ff" stroke-width="1.800" stroke-linejoin="round"/>')}<h3>${r.name}</h3><p data-id="h0"></p><p data-id="h1"></p><p data-id="h2"></p></div></div>`;
  }
  const recordLines = (r) => [`Stopped ${r.stopped}, by ${r.by}`, r.leak ? `Leak to ground: ${r.leak} A` : "Leak to ground: none", r.leak ? `Leak began ${r.leakAt}` : "Insulation good"];
  function terminalNow() {
    const p = ui.play, r = base.records[ui.record], heard = base.heard.has(r.name); el("prog").style.width = (p ? Math.min(100, p.t / 5 * 100) : heard ? 100 : 0) + "%";
    flag("holo", "on", p ? p.t > .5 : heard); if (p || heard) { const t = p ? p.t - 1.25 : 99; recordLines(r).forEach((s, i) => { typed("h" + i, s, t - i * 1.1); flag("h" + i, "leak", !!r.leak && i > 0); }); el("ghost").setAttribute("d", A.machine(r.name, still.matches ? .6 : ui.now * .5)); }
  }

  /* ---------- S6: power board, camera, drone ---------- */
  function power() {
    const on = base.power, sw = (x, name, live) => `<div class="p switch" style="${at(x, 118, 500, 78)}"><h3 class="${live ? "white" : ""}">${name}</h3><span class="${live ? "lit" : ""}">ON</span><span class="${live ? "" : "lit"}">OFF</span></div>`;
    return `<div class="scene board ${on ? "alive" : ""}">${fill(A.powerCase(), 1600, 900, "case-art")}<div class="p glass" style="${at(258, 201, 1133, 569)}">${fill(A.powerBack(), 1200, 603)}<div class="in">${T(170, 84, 61, "POWER BOARD", "amber ttl")}${sw(164, "MAIN POWER", on)}${sw(690, "RESERVE POWER", true)}`
      + B(0, 213, 897, 155, `${A.svg(897, 155, '<path d="M0 3H532L542 12H894V143H542L532 152H0" fill="none" stroke="#a8c8cc" stroke-width="7"/>', "", 'preserveAspectRatio="none"')}<span>${on ? "POWER HOLDS" : "RESET POWER"}</span>`, "reset", "reset", on ? "" : "data-first")
      + `<div class="bars">${T(151, 435, 19, "RESERVE", "amber2", right)}${P(186, 408, 700, 45, '<u style="left:26%;width:52%"></u><b style="left:96%"></b>', "gaugebar")}${T(151, 539, 19, "MAIN", "amber2", right)}${P(186, 512, 700, 45, '<u data-id="main"></u><b style="left:26%"></b>', "gaugebar")}</div><div class="figures">${T(1158, 415, 14, "TRIPS", "amber", right)}${T(1190, 450, 20, String(base.trips + 1).padStart(3, "0"), "amber2", right)}${T(1190, 494, 17, "0417/ 03-14", "amber2", right)}${T(1190, 536, 17, "31-09.0002", "amber2", right)}</div>${T(300, 583, 12.5, "", "msg", { id: "msg" })}</div></div></div>`;
  }
  const powerNow = () => { const t = ui.resetT; let w = base.power ? 100 : 3, m = base.power ? "Main power holds. The drone is awake." : base.isolated ? `${base.isolated} is off the line.` : "A system still leaks. Cut it off at the wall terminal first."; if (t !== undefined) { w = ui.result === "on" ? Math.min(100, t * 70) : t < .8 ? t * 60 : Math.max(3, 48 - (t - .8) * 160); m = ui.result === "on" ? (t < 1.4 ? "Starting" : m) : t < .8 ? "Starting" : "Tripped. The leak is still on the line."; } el("main").style.width = w + "%"; put("msg", m); };

  const feed = () => `<div class="scene feed">${fill(A.box(0, 0, 1600, 900, "#0c0805") + '<path d="M0 90H1600V130H0ZM0 780H1600V830H0Z" fill="#1c120a"/><path d="M180 0H230V900H180ZM1400 0H1440V900H1400Z" fill="#241609"/><path d="M296 118L1290 100L1330 150V740L1290 796L320 770L272 720V170Z" fill="#40362c" stroke="#5868c8" stroke-width="5"/><path d="M322 150H1282V752H322Z" fill="#0c0908"/>', 1600, 900, "case-art")}<div class="p glass" style="${at(340, 168, 924, 566)}">${base.power
    ? A.svg(924, 566, `<rect width="924" height="566" fill="#0c2a2e"/><path d="M0 0L300 180H624L924 0ZM0 566L300 400H624L924 566Z" fill="#123c40"/><path d="M300 180H624V400H300Z" fill="#0a1a1c" stroke="#58a8a8" stroke-width="3"/><path d="M362 200H562V400H362Z" fill="#6d5038"/><path d="M462 200V400M462 270L420 300L462 330L504 300Z" stroke="#d89838" stroke-width="5" fill="none"/><g stroke="#58a8a8" stroke-width="2" opacity=".6"><path d="M0 0L300 180M924 0L624 180M0 566L300 400M924 566L624 400M150 90V484M774 90V484"/></g><path data-id="pool" fill="#48b8c8" opacity=".6"/><g stroke="#e0f8f8" stroke-width="3"><path d="M820 130V500M806 130h28M806 253h28M806 376h28M806 500h28"/></g><path data-id="gauge" d="M838 0l20-11v22z" fill="#f8ac5c"/>`, "", 'preserveAspectRatio="xMidYMid slice"') + `<p class="cap">GALLERY WEST <b data-id="depth"></b></p>`
    : `<canvas data-id="noise" width="231" height="142"></canvas><p class="cap lost">PICTURE LOST</p>`}</div></div>`;
  function feedNow() {
    if (base.power) { const y = 500 - base.water / 3 * 370; el("pool").setAttribute("d", `M0 566V${y + 60}L300 ${y * .55 + 125}H624L924 ${y + 60}V566Z`); el("gauge").setAttribute("transform", `translate(0 ${y})`); el("pool").classList.toggle("off", base.water <= 0); put("depth", base.water.toFixed(1) + " m"); return; }
    const n = still.matches ? 1 : Math.floor(ui.now * 12); if (ui.noise === n && !ui.fresh) return; ui.noise = n; ui.fresh = false; const c = el("noise").getContext("2d"), im = c.createImageData(231, 142); let s = n * 7919 + 1;
    for (let y = 0; y < 142; y++) { s = s * 16807 % 2147483647; const row = s % 60 < 5 ? 60 : s % 14; for (let x = 0; x < 231; x++) { s = s * 16807 % 2147483647; const v = s % 40 - 20 + row, i = (y * 231 + x) * 4, star = s % 900 === 0 ? 110 : 0; im.data[i] = 161 + v + star; im.data[i + 1] = 100 + v + star; im.data[i + 2] = 132 + v + star; im.data[i + 3] = 255; } } c.putImageData(im, 0, 0);
  }

  function droneView() {
    const k = ui.rack, r = RACKS[k];
    return `<div class="scene drone">${fill(`${A.corridor()}<rect width="1600" height="900" fill="#1a0a06" opacity=".55"/><g transform="translate(400 -70) scale(4)">${A.drone()}</g>`, 1600, 900, "far")}<div class="p sheet2" style="${at(252, 90, 1096, 640)}"></div>${fill(A.line("M314 98L326 90H1150M314 98L300 110M278 142L252 168V732M1340 154L1348 170V732", "#c8f4f8", 5), 1600, 900, "edge")}<div class="in">`
      + T(295, 128, 20, "STATION SERVICE DRONE", "", wide) + T(324, 156, 16, "ENERGY CELLS", "teal", wide) + P(1190, 84, 100, 70, A.logo(), "mark") + P(281, 175, 1066, 27, `<span>${base.power ? "CARRIER EMPTY - SHOWING RACKS ON BOARD" : "ASLEEP - NO MAIN POWER"}</span>`, "strip2")
      + P(367, 240, 170, 66, A.svg(170, 66, cellPack(5, "#a8e0e4")), "thing") + `<div class="racks">${Object.entries(RACKS).map(([id, q], i) => B(575 + i * 123, 234, 117, 79, A.svg(40, 26, `<path d="${i ? "M16 2h8l-3 8h7L16 25l3-11h-7z" : "M6 6h6v14H6zM17 6h6v14h-6zM28 6h6v14h-6z"}" fill="currentColor"/>`) + `<span>${q.name}</span>`, "rack:" + id, "card", `aria-pressed="${k === id}" ${k === id ? "data-first" : ""} ${base.power ? "" : "disabled"}`)).join("")}</div>`
      + T(871, 260, 22, r.name, "") + T(871, 287, 13.500, `${r.cells} cells`, "teal") + P(900, 330, 345, 96, A.svg(345, 96, `<g transform="scale(2) translate(0 0)">${cellPack(r.cells, "#8ad0dc")}</g>`), "thing large") + P(870, 450, 420, 70, r.text, "body-text") + `<div class="take">${base.power ? B(870, 540, 300, 58, base.rack === k ? "ON YOUR BACK" : "TAKE THIS RACK", "take", "takebtn", base.rack === k ? "disabled" : "") : ""}</div>` + P(0, 722, 1600, 178, `<h3>Energy cells</h3><p>The <em>cells</em> feed three loads: <em>heating</em>, <em>pumps</em> and the <em>sluice motor</em>. Share them out in the <em>suit menus</em>, and move them again when the work changes.</p>`, "tip") + "</div></div>";
  }
  const cellPack = (n, c) => { let s = `<path d="M4 14H16V6H${n * 18 + 30}V14H${n * 18 + 40}V40H${n * 18 + 30}V46H16V40H4Z" fill="${c}" opacity=".3" stroke="${c}" stroke-width="1.500"/>`; for (let i = 0; i < n; i++) s += `<rect x="${24 + i * 18}" y="11" width="12" height="30" rx="2" fill="${c}" opacity=".85"/><path d="M${27 + i * 18} 16h6" stroke="#0c2024" stroke-width="2"/>`; return s; };

  /* ---------- S4: the menus of the suit ---------- */
  const TABS = { map: "MAP", kit: "KIT", cells: "CELLS", log: "LOG" };
  function menus() {
    const k = ui.tab;
    return `<div class="scene menus m-${k}">${fill(A.box(0, 0, 1600, 900, "#020202") + `<g opacity=".1">${A.line([60, 84, 110, 140, 168].map((r) => A.arc(104, 120, r, 0, 359.9)).join(""), "#9ab", 2)}</g>${embers()}`)}<div class="in">`
      + (k === "cells" ? P(352, 66, 880, 836, A.svg(800, 760, A.suit()), "figure") : "") + `<div class="top">${P(84, 98, 35, 35, A.disc(k), "tdisc")}${T(128, 131, 33, TABS[k], "mtitle", { ...wide, tag: "h2" })}</div>` + P(0, 146, 1470, 0, "", "rule") + P(88, 145, 248, 0, "", "rule thick")
      + `<div class="tabs" role="tablist" aria-label="Suit menus">${Object.keys(TABS).map((t, i) => B(716 + i * 61 - 23, 47, 46, 46, A.disc(t), "tab:" + t, "tab", `role="tab" aria-selected="${t === k}" aria-label="${TABS[t]}" ${t === k ? "data-first" : ""}`)).join("")}</div>` + P(1357, 0, 243, 118, `<span title="Water">${base.water.toFixed(1)} m</span><span title="Cells">${base.spare}</span>`, "count", 'data-id="count"')
      + ({ cells: cellsMenu, map: mapMenu, kit: kitMenu, log: logMenu })[k]() + T(90, 846, 11.500, "[ESC] BACK &nbsp;&nbsp; [←] [→] MOVE &nbsp;&nbsp; [ENTER] CHOOSE", "foothint") + "</div></div>";
  }
  const embers = () => { let s = "", r = 11; const n = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 60; i++) { const x = 250 + n() * 900, y = 560 + n() * 330; s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l${(n() * 10 - 5).toFixed(1)} ${(-3 - n() * 9).toFixed(1)}" stroke="${n() < .5 ? "#e84820" : "#ffc890"}" stroke-width="1.600" opacity="${(.2 + n() * .6).toFixed(2)}"/>`; } return s; };
  const LOADS = ["heat", "pumps", "sluice", "air", "drill"];
  const loadState = (k) => k === "air" ? "ok" : k === "drill" ? "off" : base.cells[k] >= { heat: TIMES.heatNeeds, pumps: TIMES.pumpsNeed, sluice: TIMES.sluiceNeeds }[k] ? "ok" : "low";
  function cellsMenu() {
    const cards = LOADS.map((k, i) => { const on = ui.load === k, name = k === "drill" ? base.isolated ?? "Nothing cut off" : X.loads[k][0], x = 425 + (i - 1) * 275, sel = LOADS.indexOf(ui.load), left = i === 0 ? 85 : x;
      return B(left, on ? 426 : 474, on ? (i ? 262 : 332) : 203, on ? 260 : 136, `${A.disc(k)}<div><h3>${name}</h3>${on ? `<p>${X.loads[k][1]}</p><small>${{ ok: "Running", low: "Too few cells", off: "Off" }[loadState(k)]}</small>` : ""}</div>`, "load:" + k, "load is-" + loadState(k) + (on ? " on" : ""), `aria-pressed="${on}"`); }).join("");
    const row = ["heat", "pumps", "sluice"].map((k, i) => { const x = 367 + i * 289, n = base.cells[k], name = ["HEATING", "PUMPS", "SLUICE"][i];
      return `<div class="p route" style="${at(x, 755, 289, 56)}" role="group" aria-label="${name}: ${n} of 5 cells"><b>${name}</b>${A.disc(k, "line")}<span>${[1, 2, 3, 4, 5].map((j) => `<i class="${j <= n ? "on" : ""}"></i>`).join("")}</span><button type="button" data-do="cell:${k}:-1" aria-label="${name}: one cell less" ${n > 0 && !base.open ? "" : "disabled"}>−</button><button type="button" data-do="cell:${k}:1" aria-label="${name}: one cell more" ${n < 5 && base.spare > 0 && !base.open ? "" : "disabled"}>+</button></div>`; }).join("");
    return `<div class="loads">${cards}</div>` + P(1380, 160, 160, 60, `<i></i><b>${base.spare}</b><small>${base.rack ? "to share" : "no rack"}</small>`, "spare") + T(800, 745, 18, "CELL ROUTING", "", mid) + `<div class="routes">${P(367, 755, 867, 56, "", "routebox")}${row}</div>`;
  }
  function mapMenu() {
    const [head, ...subs] = TASKS[base.step], seen = new Set(["relay", "walk", ...(base.power ? ["power"] : []), ...(base.water <= 0 ? ["gallery"] : []), ...(base.open ? ["sluice", "shelter"] : [])]), aim = { find: "walk", wrong: "walk", reset: "power", rack: "walk", door: "sluice", sluice: "sluice" }[base.step] ?? "gallery", [mx, my] = A.middle(aim);
    const check = (x, name, text, done) => P(1046, 318 + x * 75, 470, 65, `${A.disc(["log", "drill", "cells"][x], "check")}<div><h4>${name}</h4><p>${text}</p></div>`, "check-row" + (done ? " done" : ""));
    return P(77, 172, 48, 40, A.svg(40, 34, A.line("M10 2l8 8-8 8-8-8zM30 2l8 8-8 8-8-8zM20 14l8 8-8 8-8-8z", "#fff", 2.5)), "aimicon") + `<div class="aims">${T(127, 201, 18, head, "blue")}${T(146, 230, 13, subs[0], "")}</div>` + P(330, 200, 900, 640, A.svg(1120, 800, A.plan((n) => n === aim ? "goal" : seen.has(n) ? "lit" : "") + `<path d="M${mx - 16} ${my - 34}h32l-16 26z" fill="#e8d800"/>`), "plan")
      + P(84, 439, 235, 356, [["map", "Objective"], ["heat", "Heating"], ["pumps", "Pumps"], ["cells", "Cells"], ["sluice", "Sluice"], ["air", "Air"], ["log", "Record"]].map(([i, n]) => `<p>${A.disc(i)}${n}</p>`).join(""), "legend")
      + `<div class="side">${T(1060, 301, 18, "CHECKS", "blue")}${check(0, "All ears", `Play the five records. ${base.heard.size}/5`, base.heard.size === 5)}${check(1, "First time right", base.trips ? "The bus tripped again." : "Reset the power without a new trip.", base.power && !base.trips)}${check(2, "Dry feet", "Empty the west gallery.", base.water <= 0)}${T(1060, 592, 18, "STATION", "blue")}${P(1046, 614, 470, 181, `<p>MAIN POWER <b>${base.power ? "ON" : "OFF"}</b></p><p>GALLERY WATER <b data-id="mwater">${base.water.toFixed(1)} m</b></p><p>SPARE CELLS <b>${base.spare}</b></p><p>SHELTER <b>${base.open ? "EMPTY" : "31 INSIDE"}</b></p>`, "facts")}</div>`;
  }
  const TOOLS = [() => `<g transform="scale(1.300) translate(8 4)">${cellPack(5, "#e8b050")}</g>`, () => '<path d="M20 22h70v24H20zM90 14l40-8v56l-40-8z" fill="#8a8a78"/><path d="M130 10l20-4v52l-20-4z" fill="#ffe8a0"/>', () => '<rect x="30" y="8" width="54" height="54" rx="6" fill="#6a6a58"/><path d="M38 16h38v18H38z" fill="#a8f0d0"/><path d="M84 40q40 4 60-24M84 50q40 10 70 0" stroke="#c84028" stroke-width="4" fill="none"/>', () => '<path d="M20 30h100v10H20zM120 18h24v34h-24zM14 20h14v30H14z" fill="#8a7a58"/>', () => '<rect x="50" y="12" width="60" height="52" rx="6" fill="#5c6450"/><path d="M58 20h28v36H58z" fill="#30342a"/><path d="M98 12V-6" stroke="#8a8a78" stroke-width="5"/><circle cx="98" cy="30" r="6" fill="#f0a030"/>'];
  function kitMenu() {
    const [name, text] = X.kit[ui.tool], rack = (k, big) => { const q = RACKS[k], on = base.rack === k; return big ? "" : B(949, 247, 565, 151, `${A.disc("cells")}<div><h3>${q.name}</h3><p>${q.text}</p><small>${on ? "ON YOUR BACK" : "Change to this rack. The cells come back to the carrier."}</small></div>`, "swap:" + k, "alt", base.rack && !on && !base.open ? "" : "disabled"); };
    const mine = base.rack ?? "steady", other = mine === "steady" ? "strong" : "steady", q = RACKS[mine];
    const inner = ui.tool === 0 ? [["Cells", `${q.cells} on this rack`], ["Push", q.pump === 2 ? "Pumps work twice as fast" : "Pumps work at their usual pace"], ["Reach", "Every load of the station"]] : [["State", "Ready"], ["Place", "On the suit"]];
    return `<div class="tools">${X.kit.map(([n], i) => B(86, 162 + i * 82.5, 269, 70, A.svg(170, 70, TOOLS[i]()) + `<span class="sr-only">${n}</span>`, "tool:" + i, "tool" + (i === ui.tool ? " on" : ""), `aria-pressed="${i === ui.tool}"`)).join("")}</div>`
      + P(369, 247, 563, 525, `<h3>${A.disc("kit")}${name}</h3>${inner.map(([a, b], i) => `<div>${A.disc(["cells", "drill", "map"][i], "gold")}<p><b>${a}</b>${b}</p></div>`).join("")}<p class="about">${text}${ui.tool === 0 && !base.rack ? " It is empty: the service drone has two racks." : ""}</p>`, "kitcard") + (ui.tool === 0 ? rack(other) : "") + P(960, 430, 560, 330, A.svg(170, 76, TOOLS[ui.tool]()), "bigtool") + P(1340, 162, 176, 60, `<i></i><b>${base.total}</b>`, "spare");
  }
  function logMenu() {
    const [cat, n] = ui.entry, e = X.log[cat][n]; let y = 189, list = "";
    for (const [c, items] of Object.entries(X.log)) { list += B(92, y, 220, 30, c, "entry:" + c + ":0", "cat" + (c === cat ? " on" : "")); y += 34; if (c === cat) { items.forEach(([name], i) => { list += B(107, y, 220, 27, name, `entry:${c}:${i}`, "sub", `aria-pressed="${i === n}"`); y += 28; }); y += 10; } }
    const art = { plan: () => A.svg(1120, 800, A.plan(() => "lit")), logo: () => A.logo(), suit: () => A.svg(800, 760, A.suit()), mast: () => A.svg(268, 345, A.schematic()), drone: () => A.svg(200, 150, A.drone()) }[e[7]]();
    return `<div class="cats">${list}</div><div class="entry">` + P(349, 177, 200, 41, `ENTRY ${String(n + 1).padStart(3, "0")}/00${X.log[cat].length}`, "etab") + `<div class="p ehead" style="${at(349, 230, 601, 84)}">${A.disc("log", "plain")}<div><h3>${e[0]}</h3><p>${cat}, ENTRY 00${n + 1}</p></div><div class="file"><p>STATION FILE</p><b>${e[1]}</b></div></div>` + P(349, 314, 601, 139, `<div><b>${e[2]}</b>${e[3]}</div><div><b>${e[4]}</b>${e[5]}</div>`, "enums") + P(364, 466, 545, 200, e[6], "etext") + "</div>" + P(1000, 190, 470, 620, art, "epic " + e[7]);
  }

  /* ---------- scenes and clock ---------- */
  const SCENES = { relay: () => relay(), end: () => relay(true), calibrate: calibration, room, terminal, power, feed, drone: droneView, menus };
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  function show(scene, { keep = false } = {}) {
    const old = keep ? document.activeElement?.closest?.("#stage [data-do]")?.dataset.do : null, list = keep && $$("#stage [data-do]"), place = list ? list.findIndex((e) => e.dataset.do === old) : -1;
    ui.scene = scene; ui.fresh = true; ui.subs = null; ui.meter = null; ui.wave = null; stage.innerHTML = SCENES[scene](); stage.dataset.scene = scene;
    now();
    if (keep && place < 0) return;
    let target = keep ? $$("#stage [data-do]").find((e) => e.dataset.do === old && !e.disabled) : null;
    if (keep && !target) { const all = $$("#stage [data-do]"); target = [...all.slice(Math.max(0, place - 1), place + 2)].find((e) => !e.disabled && e.checkVisibility()); }
    focus(target);
  }
  function focus(target) { const usable = (e) => e && !e.disabled && e.checkVisibility(); (usable(target) ? target : ui.scene === "room" && usable(menu) && menu.matches(".goal") ? menu : [$("[data-first]", stage), ...$$("#stage button"), skip, back].find(usable))?.focus({ preventScroll: true }); }
  /** Everything that follows the clock. */
  function now() {
    const s = ui.scene, suited = !["relay", "calibrate", "end"].includes(s);
    if (s === "relay") relayAt(ui.t); if (s === "end") layer("alert", true); if (s === "calibrate") calibrationAt(ui.t); if (s === "room") hudNow(); if (s === "terminal") terminalNow(); if (s === "power") powerNow(); if (s === "feed") feedNow();
    if (s === "menus") { const w = `${base.water.toFixed(1)} m`; const c = $("[data-id=count] span", stage); if (c.textContent !== w) c.textContent = w; const m = el("mwater"); if (m) m.textContent = w; }
    const watching = (s === "relay" && ui.t !== null) || s === "calibrate"; skip.hidden = !watching; back.hidden = !suited || s === "room"; menu.hidden = !suited || s === "menus" || ui.opening !== undefined; menu.classList.toggle("goal", inMenus());
    const key = s === "relay" ? (ui.t === null ? "alert" : "run") : s === "calibrate" ? "calibrate" : base.step; let text = X.next[key]; if (key === "wait") text += ` Now ${base.water.toFixed(1)} m.`;
    if (key !== ui.key) { ui.key = key; ui.said = null; next.textContent = text; } else if (key === "wait" && Math.floor(ui.now) !== ui.beat) { ui.beat = Math.floor(ui.now); next.textContent = text; }
    stage.classList.toggle("lamp", !ui.lampOff && !base.power && !still.matches && (ui.now + LAMP.every - .25) % LAMP.every < LAMP.long && ["relay", "room", "calibrate"].includes(s));
  }
  function step(dt) {
    ui.now += dt; const before = base.step;
    if (ui.scene === "relay" && ui.t !== null) { const a = ui.t; ui.t += dt; for (const m of MOMENTS) if (a < m && ui.t >= m) beep(m === RELAY.silent || m === RELAY.found ? 190 : m === RELAY.call ? 520 : 880, .06); if (ui.t >= RELAY.end) return calibrate(); }
    else if (ui.scene === "calibrate") { ui.t += dt; if (ui.t >= CALIBRATION.end) return arrive(); }
    else if (!["relay", "end"].includes(ui.scene)) {
      base.tick(dt);
      if (ui.play) { ui.play.t += dt; if (ui.play.t >= 5) { base.heard.add(base.records[ui.record].name); ui.play = null; beep(660, .08); return show("terminal", { keep: true }); } }
      if (ui.resetT !== undefined) { ui.resetT += dt; if (ui.resetT > 2.6) { ui.resetT = undefined; if (ui.scene === "power") return show("power", { keep: true }); } }
      if (ui.opening !== undefined) { ui.opening += dt; if (ui.opening > 4.5) { ui.opening = undefined; return show("end"); } }
      if (before !== base.step) { if (ui.scene === "room") { tell("GALLERY WEST", "Dry: 0.0 m"); return show("room", { keep: true }); } if (ui.scene === "menus") return show("menus", { keep: true }); }
    }
    now();
  }
  const MOMENTS = [RELAY.scan, RELAY.gaps, RELAY.report, ...RELAY.rows, RELAY.silent, RELAY.map, ...RELAY.posts, RELAY.found, RELAY.camera, RELAY.two, RELAY.comms, RELAY.call];
  const calibrate = () => { ui.t = 0; show("calibrate"); focus(skip); };
  const arrive = () => { ui.t = null; tell("MAP UPDATED", "Corridor C2"); show("room"); };
  /** The next moment of the report that is worth stopping at. */
  function ahead() { if (ui.scene === "calibrate") return arrive(); const stops = [RELAY.scan, RELAY.rows[3] + .9, RELAY.silent, RELAY.zoom[0] - .5, RELAY.narrow, RELAY.comms, ...X.relay.speech.map(([t]) => t), RELAY.end], to = stops.find((s) => s > ui.t + .05); if (to >= RELAY.end) return calibrate(); ui.t = to; now(); }

  /* ---------- what the buttons do ---------- */
  const ACTIONS = {
    report() { ui.t = 0; beep(440, .1); now(); focus(skip); },
    earlier() { ui.page = (ui.page + 1) % 3; X.relay.earlier[ui.page].forEach((s, i) => put("l" + i, s)); },
    lamp(b) { ui.lampOff = !ui.lampOff; b.setAttribute("aria-pressed", ui.lampOff); $("p", b).textContent = ui.lampOff ? "LAMP ON" : "LAMP OFF"; },
    again() { begin(); },
    go(k) {
      if (ui.opening !== undefined) return;
      if (k === "door") { const why = base.door(); if (why) { tell("SLUICE NINE", X.blocked[why]); beep(170, .2); now(); next.textContent = `Sluice Nine stays shut: ${X.blocked[why].toLowerCase()}. ${X.next[base.step]}`; } else { ui.opening = 0; beep(120, 1.2); show("room"); $(".room", stage).classList.add("opening"); tell("SLUICE NINE", "Opening"); } return; }
      if (k === "relay") return tell("STATUS RELAY", base.power ? "Survey has no gaps" : "Main power lost"), now();
      ui.play = null; ui.resetT = undefined; show(k);
    },
    record(i) { ui.record = +i; ui.play = null; show("terminal", { keep: true }); },
    play() { ui.play = { t: 0 }; beep(740, .08); show("terminal", { keep: true }); },
    isolate() { const r = base.records[ui.record]; if (base.isolate(r.name)) { beep(300, .15); show("terminal", { keep: true }); focus(back); } },
    reset() { if (base.power || (ui.resetT ?? 9) < 1.6) return; ui.result = base.reset(); ui.resetT = 0; beep(ui.result === "on" ? 330 : 140, .5); show("power", { keep: true }); },
    rack(k) { ui.rack = k; show("drone", { keep: true }); },
    take() { if (base.take(ui.rack)) { beep(520, .12); ui.tab = "cells"; show("menus"); focus($('[data-do="cell:pumps:1"]', stage)); } },
    swap(k) { if (base.take(k)) { ui.rack = k; show("menus", { keep: true }); } },
    tab(k) { ui.tab = k; show("menus", { keep: true }); }, load(k) { ui.load = k; show("menus", { keep: true }); }, tool(i) { ui.tool = +i; show("menus", { keep: true }); }, entry(c, n) { ui.entry = [c, +n]; show("menus", { keep: true }); },
    cell(k, by) { if (base.move(k, +by)) { ui.load = k; beep(by > 0 ? 620 : 420, .05); } show("menus", { keep: true }); },
  };
  const leave = () => { if (back.hidden) return; ui.play = null; ui.resetT = undefined; show(ui.scene === "menus" && ui.from !== "menus" && ui.from ? ui.from : "room"); ui.from = null; };
  const openMenus = () => { if (menu.hidden) return; ui.from = ui.scene === "room" ? null : ui.scene; ui.play = null; ui.resetT = undefined; show("menus"); };

  stage.addEventListener("click", (e) => { const b = e.target.closest("[data-do]"); if (!b || b.disabled) return; const [name, ...args] = b.dataset.do.split(":"); ACTIONS[name](...args, b); });
  skip.addEventListener("click", ahead); back.addEventListener("click", leave); menu.addEventListener("click", openMenus);
  $("#sound").addEventListener("click", () => sound());
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const here = document.activeElement, lost = !here || here === document.body;
    if (e.key === "Escape") return leave();
    if (/^m$/i.test(e.key)) return ui.scene === "menus" ? leave() : openMenus();
    if (/^n$/i.test(e.key)) return sound();
    if (lost && (e.key === "Tab" || e.key === "Enter")) { e.preventDefault(); focus(); if (e.key === "Enter") document.activeElement.click(); return; }   /* never the bar by surprise */
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!by || here?.closest?.(".site-bar")) return;
    const all = [...$$("#stage button"), skip, back, menu].filter((b) => !b.disabled && b.checkVisibility()); if (!all.length) return; e.preventDefault(); all[(all.indexOf(here) + by + all.length) % all.length].focus();
  });

  /* ---------- sound: own synthesis, off until asked for ---------- */
  let audio = null;
  function sound() { const b = $("#sound"), on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); if (on) { audio ??= new AudioContext(); audio.resume(); beep(660, .08); } }
  function beep(f, long) { if (!audio || $("#sound").getAttribute("aria-pressed") !== "true") return; const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.type = "triangle"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .8, t + long); g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.0001, t + long + .05); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + long + .06); }

  function begin(seed) { base = new R.Base(seed); ui = { scene: "relay", t: null, now: 0, page: 2, record: 0, rack: "steady", tab: "cells", load: "pumps", tool: 0, entry: ["SYSTEMS", 0], lampOff: false }; show("relay"); }
  let last = null; const loop = (ms) => { if (!frozen && last !== null) step(Math.min(.1, (ms - last) / 1000)); last = ms; requestAnimationFrame(loop); };
  begin(); requestAnimationFrame(loop);
  /* For tests and captures; not part of the station. */
  globalThis.RESCLOSA = { begin, show, step, freeze(on = true) { frozen = on; }, get base() { return base; }, get ui() { return ui; }, actions: ACTIONS };
})();
