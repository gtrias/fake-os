"use strict";
/* The page of WANDERLARK: screens, keys, pointer, clock and sound. The rules are in story.js, the drawings in shapes.js. */
const $ = (id) => document.getElementById(id), panel = $("panel"), content = $("content");
const calm = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 1099px), (max-height: 599px)");
const at = (x, y, w, h) => `style="--x:${x};--y:${y};--w:${w};--h:${h}"`;
let T, screen, from, noticed = "", heat = "", talk, line, seenLit = false, seenOut = false, mark = -1, record = "view", ship, year, told = 0, idle = 0, jobs = [], held = false, move = null;

/* ---------- time: everything waits on this clock, so that a test can move it on ---------- */
const after = (s, f) => jobs.push({ s, f });
function tick(dt) {
  const was = Math.floor(T.t); T.t += dt; idle += dt;
  if (move) move(dt);
  for (const j of jobs.slice()) if ((j.s -= dt) <= 0) { jobs.splice(jobs.indexOf(j), 1); j.f(); }
  if (told > 0 && (told -= dt) <= 0) $("told").textContent = "";
  panel.classList.toggle("rest", idle > 30 || told > 0);
  if (Math.floor(T.t) !== was) { trip(); if (screen === "tour") eta(); }
}
let last = performance.now(), frame = 0;
const run = (now) => { const dt = Math.min(.25, (now - last) / 1000); last = now; if (!held) tick(dt); };
setInterval(() => { if (!move) run(performance.now()); }, 200);
function glide(f) { move = f; if (held || frame) return; const step = (now) => { frame = 0; run(now); if (move && !held) frame = requestAnimationFrame(step); }; frame = requestAnimationFrame(step); }

/* ---------- sound: own synthesis, off by default ---------- */
let audio = null;
function sound(kind) {
  if (!audio) return;
  const notes = { key: [[620, 0, .05]], done: [[523, 0, .12], [784, .1, .22]], ring: [[440, 0, .18], [554, .02, .18], [440, .4, .18], [554, .42, .18]], out: [[300, 0, .1], [180, .09, .3]], on: [[180, 0, .1], [300, .09, .2]], scan: [[260, 0, .3], [390, .3, .3], [520, .6, .3]], star: [[659, 0, .5], [988, .16, .7], [1319, .34, 1.1]] }[kind];
  for (const [hz, t, len] of notes) { const o = audio.createOscillator(), g = audio.createGain(), s = audio.currentTime + t; o.type = kind === "star" ? "sine" : "triangle"; o.frequency.value = hz; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.09, s + .012); g.gain.exponentialRampToValueAtTime(.0008, s + len); o.connect(g).connect(audio.destination); o.start(s); o.stop(s + len + .02); }
}

/* ---------- the frame: head, ribbons, strip, note ---------- */
const ADS = {
  main: "Two nights at the Hotel Perigee for the price of three -- The view is included in your ticket, looking twice is not!",
  shop: "Prints of the Lantern Veil at the shop, deck 2: every colour you saw. Speak to your tour guide, when you have one!",
  call: "Calls are billed to your cabin or to the one next door, whichever answers first -- Have a pleasant evening!",
};
const ribbon = (text) => `<i class="chev"></i><p class="run" aria-hidden="true"><span>${text}</span><span>${text}</span></p><i class="chev l"></i>`;
const second = () => `<div class="ribbon" id="ribbon2">${ribbon(ADS.shop)}</div>`;
const MODULE = { call: "FARCALL LINE MODULE V1.30", window: "WINDOW READER MODULE V2.2" };
function head() {
  const tools = [["air", 494, 31, "AIR", "Air", !T.air], ["lht", 528, 30, "LHT", "Cabin lights", !T.lights], ["set", 561, 32, "SET", "Screen effects", panel.classList.contains("plain")], ["mag", 596, 30, "MAG", "Larger text", panel.classList.contains("mag")]];
  const flight = { route: "FLIGHT VIEW", tour: "FLIGHT VIEW", atlas: "ATLAS VIEW" }[screen];
  const cells = (live) => `<div class="cell first" ${at(90, live ? 105 : 80, 250, live ? 31 : 22)}><span>Driftline Systems V7.02 0318.52</span></div><div class="cell d node" ${at(343, live ? 114 : 80, 148, 22)}>Access node: 14052-6</div>`
    + tools.map(([id, x, w, t, name, on]) => live ? `<button type="button" class="cell ${on ? "d" : ""}" id="${id}" aria-label="${name}" aria-pressed="${id === "air" || id === "lht" ? !on : id === "set" ? !on : on}" ${at(x, 114, w, 22)}>${t}</button>` : `<div class="cell ${on ? "d" : ""}" ${at(x, 80, w, 22)}>${t}</div>`).join("")
    + `<div class="cell mod" ${at(628, live ? 114 : 80, 268, 22)}>${MODULE[screen] || "CABIN ASSIST MODULE V4.07"}</div><div class="cell d way" ${at(899, live ? 114 : 80, 181, 22)}>Route KX12 – LN04</div>`
    + (live && screen !== "menu" && screen !== "welcome" ? `<button type="button" class="cell back" id="back-to-menu" ${at(1088, 114, 154, 22)}>&lt; Menu</button>` : `<div class="cell cab-no" ${at(1088, live ? 114 : 80, 154, 22)}>${flight || "Cabin C14"}</div>`)
    + `<div class="cell bars" ${at(1247, live ? 114 : 80, 238, 22)}></div>`;
  const focus = document.activeElement?.closest?.("#head") && document.activeElement.id;
  $("head").innerHTML = cells(true); $("ghost").innerHTML = screen === "call" ? "" : cells(false); if (focus) $(focus)?.focus({ preventScroll: true });
}
const clock = (s) => [s / 3600, s / 60 % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, "0"));
function strip() {
  const gauge = (x, icon, label, value) => `<div class="gauge" ${at(x, 691, 215, 58)}>${badge(icon, "")}<span>${label}</span><b>${value}</b></div>`;
  const pair = (id, label, lx, lw, x, w, y, h = 19) => `<div class="pair"><span class="lab" ${at(lx, y, lw, h)}>${label}</span><span class="val" id="v-${id}" ${at(x, y, w, h)}></span></div>`;
  let s = screen === "call" ? gauge(159, "signal", "Call signal", "61%") + gauge(405, "coin", "Call rate", "2 CR<small>/MIN</small>") : gauge(159, "comet", "Comet sighting", "34%") + gauge(405, "veil", "Veil sighting", "99%");
  if (screen === "window") s += [["port", "Port", 677], ["cabin", "Cabin", 702], ["power", "Window lamps", 726]].map(([id, l, y]) => pair(id, l, 640, 102, 750, 105, y)).join("")
    + [["view", "window", "Window", 1057], ["ship", "ship", "Ship", 1144], ["exits", "exit", "Exits", 1234], ["bulb", "bulb", "Lights", 1324], ["dial", "phone", "Call", 1419]].map(([id, icon, l, x]) => `<button type="button" class="tool" data-do="${id}" ${id === "dial" ? "" : `aria-pressed="${id === "bulb" ? T.lights : record === id}"`} ${at(x - 36, 684, 72, 64)}><svg viewBox="-14 -14 28 28" aria-hidden="true">${ICON[icon]}</svg>${l}</button>`).join("");
  else s += pair("time", "Journey time", 640, 132, 786, 111, 688) + pair("eta", "Est arrival time", 640, 132, 786, 111, 725) + pair("port", "Departing port", 905, 136, 1054, 110, 688) + pair("dest", "Destination", 905, 136, 1054, 110, 725) + pair("route", "Route", 1172, 136, 1321, 115, 688) + pair("dist", "Distance travelled", 1172, 136, 1321, 115, 725);
  const f = document.activeElement?.closest?.("#strip") && document.activeElement.dataset.do; $("strip").innerHTML = s; if (f) document.querySelector(`#strip [data-do="${f}"]`)?.focus({ preventScroll: true });
  trip();
}
const place = () => (T.name || "Lantern Veil");
function trip() {
  const set = (id, v) => { const e = $("v-" + id); if (e && e.textContent !== v) e.textContent = v; };
  set("time", clock(T.t).join(":")); set("eta", T.left ? "21:38" : "Arrived"); set("port", "Port 17"); set("dest", place()); set("route", "KX12-LN04"); set("dist", (screen === "route" ? Tour.away(ship) : T.distance).toFixed(1) + " PC"); set("cabin", "C14"); set("power", T.lights ? "3.0 KW" : "0.0 KW");
}
function note(fresh) {
  const n = $("note"); if (!T.called) { n.innerHTML = ""; return; }
  const ask = T.name ? `${T.name}, first light 2650. We saw it.` : T.guest ? "He has left it, and stands at your window." : T.answered ? "You have given Osgood an answer. You can still call C15." : "He asks: is the Veil as bright as it was, 52 years ago?";
  n.innerHTML = `<div><h2>Osgood Tarn, cabin C15, has no window.</h2><p>${ask}</p>${T.name || T.answered ? "" : "<p>Look around on this panel. Then call him.</p>"}</div><ul aria-label="What you have noticed">${Object.keys(FINDS).map((id) => T.found.has(id) ? `<li class="${id === fresh ? "new" : "yes"}">${FINDS[id]}</li>` : "<li>…</li>").join("")}</ul>`;
}
const tell = (text, s = 8) => { $("told").textContent = text; told = s; panel.classList.add("rest"); idle = 0; };
function find(id) { if (!T.find(id)) return; note(id); tell("Noted: " + FINDS[id]); sound(id === "star" ? "star" : "done"); }

/* ---------- screens ---------- */
const FULL = "84 180 1432 473", CUT = "84 180 1432 433";
const map = (x, box, inner, small, label) => `<svg class="map" viewBox="${narrow.matches ? small : box}" ${at(84, 180, 1432, +box.split(" ")[3])} role="group" aria-label="${label}">${inner}</svg>`;
const curve = (d, cls = "line") => `<path class="${cls}" d="${d}"/>`;
const ring = (id, x, y, r, inner, name, tx, ty, anchor = "start") => `<g class="ring" role="button" tabindex="0" data-spot="${id}" aria-label="${name}"><circle class="hit" cx="${x}" cy="${y}" r="${Math.max(r + 5, 24)}"/>${inner}<text x="${tx}" y="${ty}" style="text-anchor:${anchor}">${name}</text></g>`;
const rings = (x, y, r) => `<circle class="o" cx="${x}" cy="${y}" r="${r}"/><circle class="o" cx="${x}" cy="${y}" r="${r * .68}" stroke-width="2.6"/>`;
const SPOTS = {
  veil: "Lantern Veil: 412 PC from Port 17. Seen by nine passengers out of nine.", tallow: "Tallow Cloud: 21.3 PC from Port 17. Nothing to see. Please stay at your window for the Lantern Veil.",
  buoy: "Buoy 9: 6.0 PC from Port 17. Unmanned. It waves.", shoal: "Sister Shoals: 11.2 PC from Port 17. Passed at 14:05, during bingo.", port: "Port 17: you left it this morning, and it is still there.",
};
const STOPS = {
  duty: "10:15 Duty free. The shop opens, and does not close.", photo: "17:40 Photo stop. The crew takes your photo. 6 CR.", colours: "21:26 Colours begin. The crew switches the evening on.", tallow: "21:38 Tallow Cloud. The ship turns round. Nothing to see.", veil: "21:38 Lantern Veil*. The colours stay on until 22:18. * View assisted.", port: "09:38 Port 17. All aboard, or nearly.",
};
const SCREENS = {
  welcome: () => `<svg class="map" viewBox="${narrow.matches ? "560 225 480 350" : FULL}" ${at(84, 180, 1432, 473)} aria-hidden="true"><g class="birds">${bird(800, 402, 430, 292, 20.7, 6)}</g></svg>
    <p class="hello" ${at(400, 586, 800, 22)}>Welcome aboard Driftline flight 318</p><button type="button" class="low" data-main data-go="menu" ${at(700, 614, 200, 32)}>Touch to begin</button>`,
  menu: () => {
    const key = (id, label, x, y, icon) => `<button type="button" class="key ${icon ? "big" : ""} ${id === "call" && !T.called ? "rings" : ""}" id="k-${id}" data-do="${id}" ${icon ? at(x, y, 310, 92) : at(x, y, 203, 64)}>${icon ? badge(icon, "") : ""}<span>${label}</span></button>`;
    return key("heat", "Temperature", 467, 211, "heat") + key("lights", "Lights", 823, 211, "lamp") + key("help", "Assistance", 467, 340, "help") + key("call", "Make call", 823, 340, "call")
      + key("route", "Route information", 467, 465) + key("planet", "Planet information", 699, 465) + key("ship", "Ship information", 930, 465) + key("exits", "Emergency exits", 467, 554) + key("tour", "Tour itinerary", 699, 554) + key("map", "View map", 930, 554)
      + `<div id="notice" role="status" ${at(122, 340, 310, 175)}></div>`;
  },
  route: () => map(0, CUT, curve(CURVES.route.a) + curve(CURVES.route.b) + curve(CURVES.route.c) + curve(CURVES.route.ship).replace("<path", '<path id="way"') + `<g class="dots">${CURVES.route.dots.map(dot).join("")}</g><g id="ticks"></g>`
      + ring("veil", 870, 334, 70, `<circle class="o" cx="870" cy="334" r="70"/><circle cx="870" cy="334" r="59" fill="none" stroke="#1a2540" stroke-width="8"/>`, "Lantern Veil", 870, 338, "middle") + ring("tallow", 949, 457, 16, rings(949, 457, 16), "Tallow Cloud", 974, 461) + ring("shoal", 551, 240, 16, rings(551, 240, 16), "Sister Shoals", 576, 244) + ring("buoy", 1354, 283, 16, rings(1354, 283, 16), "Buoy 9", 1379, 287)
      + ring("port", 1385, 552, 29, `<circle cx="1385" cy="552" r="29" fill="#b5e4ea" stroke="#1a2540" stroke-width="7"/>`, "17", 1385, 556, "middle")
      + `<g id="ship" role="slider" tabindex="0" aria-label="The ship on its route" aria-valuemin="0" aria-valuemax="100"><circle class="hit" r="26"/><path class="body" d="M12-9V9L-9 0Z"/></g>`, "500 186 990 420", "Route map. Drag the ship along its route.")
    + `<div class="t" id="info" ${at(138, 229, 330, 170)}></div><div class="t nb" ${at(966, 283, 330, 90)}>— Destination —\n${place()}\n----\n412 PC from Port 17.\nMap not to scale.</div><div class="t nb" ${at(1131, 530, 160, 60)}>— Departing port —\nPort 17\n----</div>
    <button type="button" class="low" data-main data-do="fly" ${at(131, 536, 168, 51)}>Fly the route</button>` + second(),
  tour: () => `<div class="pan">` + map(0, CUT, curve(CURVES.tour.e) + curve(CURVES.tour.g) + curve(CURVES.tour.ship).replace("<path", '<path id="way"') + `<g id="ticks"></g><g class="dots">${CURVES.tour.dots.map(dot).join("")}</g>`
      + ring("photo", 193, 221, 20, `<circle cx="192" cy="219" r="23" fill="#eaa0b4"/>${rings(195, 222, 15)}`, "Photo stop", 222, 226) + `<circle cx="299" cy="273" r="6" fill="#1c3050"/>`
      + ring("veil", 368, 324, 70, `<circle cx="368" cy="324" r="70" fill="#f6e08a" stroke="#2c4a70" stroke-width="2"/><circle cx="368" cy="324" r="62" fill="#c98a34"/><path d="M368 262A62 62 0 0 0 326 370L340 354A40 40 0 0 1 368 278Z" fill="#e8502a"/><path d="M352 264L392 268 384 282 356 278ZM322 366L346 382 354 370 334 354Z" fill="#241c22"/><circle cx="368" cy="324" r="56" fill="#f8cc30"/><circle cx="364" cy="320" r="44" fill="var(--sand)"/>`, "Lantern Veil*", 366, 324, "middle")
      + ring("tallow", 487, 366, 22, `<circle cx="485" cy="364" r="23" fill="#f0e6a0"/>${rings(489, 367, 15)}`, "Tallow Cloud", 514, 370) + ring("colours", 555, 399, 22, `<circle cx="554" cy="396" r="23" fill="#f28098"/>${rings(557, 400, 15)}`, "Colours begin", 582, 404) + `<circle cx="578" cy="432" r="5" fill="#17222e" stroke="#a5dbe2" stroke-width="2"/>`
      + ring("duty", 1210, 463, 22, `<circle cx="1209" cy="461" r="23" fill="#ee5c78"/>${rings(1210, 463, 15)}`, "Duty free", 1237, 470) + ring("port", 1398, 437, 30, `<circle cx="1398" cy="437" r="33" fill="#f0e070"/><circle cx="1398" cy="437" r="30" fill="#4c3c28"/><circle cx="1398" cy="437" r="24" fill="#f4dc60"/>`, "17", 1398, 441, "middle"), "130 185 1370 350", "Tour map. Press a stop.")
    + `</div><svg class="mark" viewBox="0 0 280 90" ${at(1228, 188, 280, 90)} role="img" aria-label="Driftline">${wordmark("driftline", 62, 56, 1.18, '<path d="M-44-10Q-36-18-28-10T-12-10M-34 0Q-26-8-18 0T-4 0"/>')}</svg>
    <div class="t" id="info" ${at(976, 238, 360, 170)}></div><div class="t nb" ${at(148, 315, 130, 60)}>— Destination —\n${place()}\n----</div><div class="t nb" ${at(1355, 526, 150, 60)}>— Departing port —\nPort 17\n----</div>
    <div class="bluebox eta" id="eta" ${at(130, 425, 398, 164)}></div>` + second(),
  atlas: () => map(0, FULL, `<g transform="translate(800 180) scale(.93) translate(-797 -180)">${curve(CURVES.atlas.j)}${curve(CURVES.atlas.k, "line thin")}${curve(CURVES.atlas.l, "line thin")}${curve(CURVES.atlas.m, "line thin")}${curve(CURVES.atlas.n, "line thick")}${curve(CURVES.atlas.p, "line thin")}<g>${curve(CURVES.atlas.h)}${curve(CURVES.atlas.i)}</g><g class="points">${CURVES.atlas.points.split(" ").map((p) => dot(p.split(",").map((v, i) => i < 2 ? v : Math.max(1.6, v)))).join("")}</g></g>
      <g id="young" style="display:none"><circle cx="431" cy="520" r="4" fill="#1c2f86"/><circle class="o" cx="431" cy="520" r="13"/><text x="452" y="524" style="text-anchor:start">${T.name || (T.found.has("star") ? "New star" : "?")}</text></g>`, "330 190 900 440", "Star atlas")
    + `<div class="t" id="info" ${at(138, 212, 330, 190)}></div><button type="button" class="low" data-main data-do="turn" ${at(131, 587, 168, 46)}>Turn the years</button><div class="years" ${at(330, 588, 1120, 46)}><label for="year">2590</label><input type="range" id="year" min="2590" max="2652" step="1" aria-label="Year of the atlas"><span>2652</span><output id="now" for="year"></output></div>`,
  window: () => {
    const eyes = [[1037, 335], [966, 351], [1006, 382], [1071, 421], [1077, 459]], live = record === "view";
    const ticks = Array.from({ length: 23 }, (_, i) => `<path class="tick" d="M${i === 11 ? 768 : 769} ${267 + i * 14.7}h${i === 11 ? 14 : 9}"/>`).join(""), rim = [18, 52, 128, 160, 200, 232, 308, 340].map((a) => { const r = a * Math.PI / 180; return dot([(1084 + 172 * Math.cos(r)).toFixed(1), (392 + 172 * Math.sin(r)).toFixed(1), 5]); }).join("");
    return `<div class="paper under" aria-hidden="true" ${at(107, 204, 653, 410)}></div><div class="paper" aria-hidden="true" ${at(107, 204, 653, 410)}></div>
    <svg class="mark ink" viewBox="0 0 250 52" ${at(424, 218, 170, 46)} role="img" aria-label="Driftline">${wordmark("driftline", 40, 42, 1.05, '<path d="M-34-10Q-26-18-18-10T-4-10"/>')}</svg><div class="bar" id="title" ${at(384, 269, 267, 25)}></div>
    <div class="t" id="left" ${at(174, 328, 330, 270)}></div><div class="t" id="right" ${at(527, 328, 178, 270)}></div>
    <div class="viewer" aria-hidden="true" ${at(720, 187, 785, 455)}></div>
    <div class="port"><svg class="around" viewBox="720 187 785 455" aria-hidden="true" ${at(720, 187, 785, 455)}>${ticks}${live ? `<circle class="far" cx="1082" cy="408" r="224"/><circle class="rimring" cx="1084" cy="392" r="160"/><circle class="rimring" cx="1084" cy="392" r="184"/><g class="bulbs">${rim}</g>` : plan(record === "exits")}</svg>
    ${live ? `<div class="glass" role="img" aria-label="The window of cabin C14" id="glass" ${at(926, 234, 316, 316)}><canvas id="true" width="632" height="632"></canvas><canvas id="lit" class="lit" width="632" height="632"></canvas></div>` + eyes.map(([x, y], i) => `<button type="button" class="eye" data-eye="${i}" aria-label="Ring ${i + 1} of 5" aria-pressed="${mark === i}" ${at(x - 21, y - 21, 42, 42)}></button>`).join("") : ""}</div>
    <div class="tagline" ${at(731, 215, 221, 24)}>Window C14/ ${live ? "live" : "plan"}</div><div class="name" ${at(980, 217, 210, 20)}>${live ? "Window reader" : "Deck plan"}</div><div class="cap" id="cap" role="status" ${at(893, 515, 388, 82)}></div>`;
  },
  call: () => `<div class="cardbox" ${at(561, 158, 478, 477)}><svg class="disc" viewBox="0 0 460 459" aria-hidden="true"><rect width="460" height="459" fill="#0d2236"/><circle cx="262" cy="150" r="262" fill="none" stroke="#c8f0f0" stroke-width="7"/><circle cx="278" cy="146" r="250" fill="var(--card)"/><circle class="moon" cx="84" cy="314" r="56" fill="#1c6c86"/><g style="--mark:#f8ec2c;--shade:#0b2c44"><g transform="skewX(-8)">${wordmark("farcall", 92, 104, 2.05)}</g><g fill="none" stroke="#f8ec2c" stroke-width="7" stroke-linecap="round"><path d="M392 40a34 34 0 0 1 26 26M396 18a56 56 0 0 1 44 44"/></g></g></svg>
    <div class="talk" id="talk" role="status"></div><button type="button" class="box" id="box" data-main></button><p class="foot" id="foot"></p></div><div class="side" id="side-l" ${at(130, 158, 394, 477)}></div><div class="side" id="side-r" ${at(1078, 158, 394, 477)}></div>`,
  end: () => `<svg class="map" viewBox="${narrow.matches ? "215 250 340 250" : FULL}" ${at(84, 180, 1432, 473)} aria-hidden="true"><g class="birds">${bird(385, 372, 320, 218, 15.4, 4.5)}</g></svg>
    <div class="t bye" ${at(690, 250, 640, 240)}><h2 tabindex="-1" id="end-title">${T.ended.title}</h2>${T.ended.text.map((p) => `<p>${p}</p>`).join("")}<p>Thank you for looking with Driftline.</p></div>
    <button type="button" class="low" data-main data-do="again" ${at(690, 520, 210, 51)}>Fly again</button><button type="button" class="low" data-go="menu" ${at(925, 520, 250, 51)}>Back to the panel</button>`,
};

const first = () => content.querySelector("[data-main]") || content.querySelector("button, [data-spot]"); // the next useful thing
function go(to, focus = true) {
  if (screen === "menu" && document.activeElement?.id.startsWith("k-")) from = document.activeElement.id;
  screen = to; move = null; jobs = []; idle = 0; told = 0; $("told").textContent = "";
  for (const c of [...panel.classList]) if (c.startsWith("s-")) panel.classList.remove(c);
  panel.classList.add("s-" + to);
  content.innerHTML = SCREENS[to](); content.classList.remove("enter"); void content.offsetWidth; content.classList.add("enter");
  $("ribbon").querySelectorAll("span").forEach((s) => s.textContent = to === "call" ? ADS.call : ADS.main); back();
  ({ menu: board, route: () => sail(Math.min(T.t, ARRIVE) / ARRIVE / 2), tour() { eta(); arrows([.07, .16, .26, .35, .45, .54, .64, .74, .83, .93], "go", -1); }, atlas: () => turn(OLD_CHART), window: reader, call: dial })[to]?.();
  if (to === "route" || to === "tour") info(); head(); strip(); note();
  if (focus) { const e = to === "menu" ? $(!T.called ? "k-call" : from || "k-heat") : to === "end" ? $("end-title") : first(); e?.focus({ preventScroll: true }); if (narrow.matches) scrollTo(0, 0); }
}
/* the dark parts and the lines behind the texts */
function back() {
  const call = screen === "call", dark = screen === "window", two = screen === "route" || screen === "tour";
  $("back").innerHTML = `<path d="M70 40H1530V172Q1400 180 1240 180H360Q200 180 70 172Z" fill="#101626"/>`
    + (call ? `<path d="M70 140H1530V655Q1400 653 1240 653H360Q200 653 70 655Z" fill="#07081a"/>` : `<path d="M70 144Q200 142 360 142H1240Q1400 142 1530 144V167Q1400 176 1240 176H360Q200 176 70 167Z" fill="#23334b"/><path d="M70 172Q200 180 360 180H1240Q1400 180 1530 172" fill="none" stroke="#1c38a8" stroke-width="2.4"/>`)
    + `<path d="M70 104Q200 112 360 112H1240Q1400 112 1530 104M70 134Q200 139 360 139H1240Q1400 139 1530 134" fill="none" stroke="#5d7f58" stroke-width="1.2"/><path d="M70 60Q400 68 800 68T1530 60" fill="none" stroke="#3a5a2c" stroke-width="2"/>`
    + (dark ? `<path d="M70 172Q200 180 360 180H1240Q1400 180 1530 172V648H70Z" fill="#0b0c1d"/>` : "") + (two ? `<path d="M70 611H1530V655H70Z" fill="#17202f"/><path d="M70 612H1530M70 654H1530" stroke="#1c2f98" stroke-width="2.4"/>` : "")
    + `<path d="M70 ${dark ? 648 : 656}Q200 653 360 653H1240Q1400 653 1530 ${dark ? 648 : 656}V800H70Z" fill="${dark ? "rgb(120 200 215 / .3)" : "rgb(48 140 190 / .34)"}"/><path d="M70 656Q200 653 360 653H1240Q1400 653 1530 656" fill="none" stroke="#1c3f9c" stroke-width="2"/>`;
}
$("tube").innerHTML = `<defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="#07081b"/><stop offset=".05" stop-color="#0c152d"/><stop offset=".25" stop-color="#1c2836"/><stop offset=".9" stop-color="#1f2b3a"/><stop offset=".905" stop-color="#080714"/></linearGradient></defs>
  <path class="rim" fill="url(#g)" fill-rule="evenodd" d="M40 30H1560V895H40ZM76 64C90 300 90 560 77 770Q75 788 92 786C350 774 1250 774 1508 786Q1526 788 1524 770C1510 560 1510 300 1527 64Q1528 50 1512 52C1200 66 400 66 92 52Q76 50 76 64Z"/>
  <g fill="none" stroke="#1a1fc4"><path stroke-width="7" opacity=".4" d="M76 100C90 320 90 560 77 770Q75 788 92 786C350 774 1250 774 1508 786Q1526 788 1524 770C1510 560 1510 320 1524 100"/><path stroke-width="2.6" d="M76 100C90 320 90 560 77 770Q75 788 92 786C350 774 1250 774 1508 786Q1526 788 1524 770C1510 560 1510 320 1524 100"/></g><g fill="#7d9aa0" opacity=".75">${bird(800, 830, 104, 62, 5, 1.5)}</g>`;

/* the menu */
function board() {
  const n = $("notice"), waiting = !T.called ? ["Call waiting", "Cabin C15 would like a word with you."] : null, m = noticed === "heat" ? ["Temperature", `Set ${T.set}° · Cabin ${T.warmth}°\n${T.lights ? "Your window is warm." : "Your window is cool."}`] : noticed === "lights" ? [T.lights ? "Lights on" : "Lights out", T.lights ? "Enjoy the colours at your window." : "The colours at your window need the cabin lights."] : noticed === "help" ? ["Assistance", T.hint] : waiting;
  n.className = m ? "bluebox notice" : ""; n.innerHTML = m ? `<h2>${m[0]}</h2><p style="white-space:pre-line">${m[1]}</p>` : "";
}
function lights() {
  T.lights = !T.lights; panel.classList.toggle("out", !T.lights); sound(T.lights ? "on" : "out"); head(); strip();
  if (screen === "menu") { noticed = "lights"; board(); } else if (screen === "window") { mark = -1; reader(); if (narrow.matches) scrollTo(0, 0); } else tell(T.lights ? "Lights on." : "Lights out. So is your window.");
}

/* the route: the ship can be moved ahead of itself */
let way, long;
function sail(s, moved) {
  ship = Math.min(1, Math.max(0, s)); way = $("way"); long = way.getTotalLength(); const p = way.getPointAtLength(ship * long), q = way.getPointAtLength(Math.min(long, ship * long + 2)), o = way.getPointAtLength(Math.max(0, ship * long - 2)), a = Math.atan2(q.y - o.y, q.x - o.x) * 180 / Math.PI + 180;
  const g = $("ship"), d = Tour.away(ship); g.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${a})`); g.setAttribute("aria-valuenow", Math.round(ship * 100)); g.setAttribute("aria-valuetext", `${d.toFixed(1)} parsecs from Port 17${ship > .5 ? ", on the way back" : ""}`);
  if (!$("ticks").firstChild) arrows([.13, .24, .33, .43, .56, .66, .75, .85, .95], "line", 1);
  if (moved) { info(); if (ship > .56) find("far"); } trip();
}
function arrows(list, cls, way1) {
  const w = $("way"), l = w.getTotalLength();
  $("ticks").innerHTML = list.map((f) => { const p = w.getPointAtLength(f * l), q = w.getPointAtLength(f * l + 2 * way1), a = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI; return `<path class="${cls}" d="M-8-6L0 0L-8 6" transform="translate(${p.x} ${p.y}) rotate(${a})"/>`; }).join("");
}
function info(id) {
  const e = $("info"), top = `<span class="i">In-flight mode active</span>— Route KX12 – LN04\n\n`;
  if (screen === "tour") e.innerHTML = top + (id ? `— ${STOPS[id].slice(0, 5)} —\n${STOPS[id].slice(6)}` : "— Your tour —\nPress a stop to read about it.") + "\n–";
  else { const now = Math.abs(ship - T.t / ARRIVE / 2) < .004; e.innerHTML = top + (id ? `— Chart —\n${SPOTS[id]}` : `— The ship${now ? ", now" : ship > .5 ? ", on the way back" : ship > T.t / ARRIVE / 2 ? ", later" : ", earlier"} —\n${Tour.away(ship).toFixed(1)} PC from Port 17${ship > .56 ? "\n\nFurthest point: 21.3 PC, near Tallow Cloud. Then home." : ""}`) + "\n–"; }
}
function fly() {
  const start = T.t / ARRIVE / 2, b = content.querySelector("[data-do=fly]"), stop = () => { move = null; b.textContent = "Fly the route"; };
  if (move) return stop(); if (calm.matches) return sail(.8, true);
  if (ship > .97 || ship < start) sail(start, true); b.textContent = "Stop"; glide((dt) => { sail(ship + dt * .09, true); if (ship >= 1) stop(); });
}

/* the tour */
function eta() { const [h, m] = clock(T.left + 59), k = "style"; $("eta").innerHTML = `<b ${k}="top:27%">${T.left ? "Now approaching:" : "Now at:"}</b><b ${k}="top:42.5%">${place()}*</b><span class="e" ${k}="left:9%;top:60%">ETA</span><dl>${[["Days", "00", 41], ["Hours", h, 62], ["Minutes", m, 82.5]].map(([a, v, x]) => `<dt ${k}="left:${x}%;top:58%">${a}</dt><dd ${k}="left:${x}%;top:75.5%">${v}</dd>`).join("")}</dl>`; }

/* the atlas */
function turn(y) {
  year = y; const n = Tour.lit(y), dots = content.querySelectorAll(".points circle"), i = $("year"); i.value = y; $("now").textContent = "Year " + y; const key = (k) => (k * 37) % STARS;
  dots.forEach((d, k) => d.style.display = key(k) < n ? "" : "none"); $("young").style.display = y >= FIRST_LIGHT ? "" : "none";
  const word = y === OLD_CHART ? "This is the chart in the shop." : y >= FIRST_LIGHT ? `Last light 2611.\nOne new point, near Tallow Cloud.\nNot checked.` : y >= LAST_LIGHT ? `Last light ${LAST_LIGHT}.\nThe chart in the shop was not changed.` : y === 2600 ? "A mail boat reports: very bright." : n < STARS ? "Stars are going out." : "As in the chart.";
  $("info").innerHTML = `Reading the atlas\n<span class="i">Lantern Veil</span>  Seen from Port 17\n<span class="i">Year ${y}</span>  Stars lit: ${n} of ${STARS}\n\n${word}\n–`;
  if (y >= LAST_LIGHT) find("out");
}
function years() {
  const b = content.querySelector("[data-do=turn]"), stop = () => { move = null; b.textContent = "Turn the years"; }; if (move) return stop(); if (calm.matches) return turn(YEAR);
  let y = year >= YEAR ? OLD_CHART : year; b.textContent = "Stop"; glide((dt) => { y = Math.min(YEAR, y + dt * 11); if (Math.floor(y) !== year) turn(Math.floor(y)); if (y >= YEAR) stop(); });
}

/* the window, and the papers beside it. Its two pictures are painted once, at rest after the page has opened, so that no key waits for them */
const skies = new Map();
function sky(paint) { if (!skies.has(paint)) { const c = Object.assign(document.createElement("canvas"), { width: 632, height: 632 }); paint(c); skies.set(paint, c); } return skies.get(paint); }
[outside, curtains].forEach((paint, i) => setTimeout(() => sky(paint), 500 + 400 * i));
const SHOP = [["Pink: 48% of the view", "Postcard, 4 CR"], ["Green: 21% of the view", "Tea towel, 9 CR"], ["Pink again", "You have good taste. 4 CR"], ["Blue: 31% of the view", "Mug, 11 CR"], ["Violet, by arrangement", "Ask at the shop"]];
const REAL = [["Dust", "Grey, and very old"], ["Tallow Cloud", "Ice and dust, nobody’s postcard"], ["A star. First light 2650.", "It has no name yet"], ["Dust", "But nice dust"], ["A far galaxy, perhaps", "Or a scratch on the glass"]];
function reader() {
  const table = (rows) => `<table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("")}</table>`, live = record === "view", dark = !T.lights;
  if (live) {
    $("true").getContext("2d").drawImage(sky(outside), 0, 0); $("lit").getContext("2d").drawImage(sky(curtains), 0, 0);
    if (dark) seenOut = true; else seenLit = true; if (seenLit && seenOut) find("lamps");
  }
  const guest = T.guest && dark && live && !T.name;
  $("title").textContent = T.name && live ? T.name : { view: "Lantern Veil", ship: "The Wanderlark", exits: "Emergency exits" }[record];
  $("left").innerHTML = T.name && live ? `— Atlas, new entry —\n${T.name}\n----\nFirst light 2650\n\nSeen by O. Tarn, cabin C15,\nfrom the window of C14,\nwith the lights out.\n\n<button type="button" class="low" data-main data-do="stay" style="width:max(190px,calc(210*var(--u)));height:max(34px,calc(40*var(--u)))">Stay until the turn</button>`
    : guest ? `— Osgood Tarn —\n“There. Small, and nobody’s\npostcard. I never found\na new one before.\nWhat do we call it?”\n\n<div class="names">${NAMES.map((n, i) => `<button type="button" class="low" ${i ? "" : "data-main"} data-name="${n}">${n}</button>`).join("")}</div>`
    : live && T.guest ? "— Osgood Tarn —\n“Very pretty. That one is loose.\nPut your lights out, C14,\nand let us look.”"
    : live ? `— Window C14 —\nLive picture\n----\n\nColours tonight:\n${table(dark ? [["Pink", "0%"], ["Blue", "0%"], ["Green", "0%"]] : [["Pink", "48%"], ["Blue", "31%"], ["Green", "21%"]])}\n– Reader’s remarks:\nPower to the window ${dark ? "0.0" : "3.0"} KW.\n${dark ? "No colours without power." : "Not a fault."}`
    : record === "ship" ? `— Tour ship, 24 windows —\nBuilt 2631, painted 2650\n----\n\n${table([["Cabins with a window", "24"], ["Cabins without", "16"], ["Lamps in each window", "8"], ["Lamps in each cabin", "1"]])}\n– Reader’s remarks:\nThe window lamps are on\nthe cabin light circuit.`
    : `— In an emergency —\nPlease do not shop\n----\n\n${table([["Door A", "38 steps"], ["Door B", "12 steps"], ["Door C", "31 steps"]])}\n– Reader’s remarks:\nTake C15 with you. It is\nthe yellow cabin, and it\nhas no window.`;
  $("right").innerHTML = live ? table([["Kind", "Veil"], ["Width", "3 PC"], ["Distance", "412 PC"], ["Found", "2188"], ["Last chart", "2590"], ["Visitors", "All"], ["Refunds", "None"]]) : record === "ship" ? table([["Crew", "5"], ["Guides", "0"], ["Shops", "2"], ["Decks", "3"], ["Speed", "Tour"]]) : table([["Deck", "2"], ["Drills", "1"], ["Lifeboats", "4"], ["Snacks", "Yes"]]);
  const cap = !live ? (record === "ship" ? ["White: C14, yours. Yellow: C15.", "Pink dots: lamps in the window frames"] : ["Your door is B", "Follow the floor, not the crowd"]) : T.name ? [T.name, "First light 2650", "Two people have seen it"] : T.guest && T.lights ? ["Your guest is looking at the lamps", "The star is behind them"] : guest ? ["Low, at the left of the cloud", "The light with the soft edge"] : mark >= 0 ? (dark ? REAL : SHOP)[mark] : dark ? ["Lights out, colours out", "This is what is there", "Press a ring to look closer"] : ["The Lantern Veil", "Live from your window", "Press a ring to buy that colour"];
  $("cap").innerHTML = cap.map((c) => `<span>${c}</span>`).join("");
  content.querySelectorAll(".eye").forEach((e, i) => { e.setAttribute("aria-pressed", mark === i); e.classList.toggle("seen", dark && i === 2 && T.found.has("star")); });
}

/* the line to cabin C15 */
function dial() {
  line = "idle"; $("talk").className = "talk"; $("talk").innerHTML = "Any cabin. Any port.<br>Your line to the neighbours.<br>–"; $("box").textContent = "Scan palm to login"; $("foot").textContent = T.called ? "Cabin C15 is in" : "Cabin C15 is waiting";
  for (const id of ["side-l", "side-r"]) { $(id).className = "side"; $(id).innerHTML = `<button type="button" class="offer" data-do="buy"><span>Farcall card: ten calls, one of them free!</span><span class="buy">Buy now</span></button>`; }
}
function connect() {
  if (line !== "idle") return; line = "scan"; $("talk").innerHTML = "Hold still.<br>You are holding still beautifully."; $("box").textContent = "Logging in..."; $("foot").textContent = "Palm accepted"; sound("scan");
  after(1.3, () => { line = "on"; sound("ring"); hear(T.call()); note(); });
}
function hear(text) {
  $("talk").className = "talk" + (text.length > 110 ? " long" : ""); $("talk").textContent = "“" + text + "”"; $("foot").textContent = "Cabin C15 · Osgood Tarn"; $("box").textContent = T.bye;
  const list = T.options, half = [[], []]; list.forEach((id, i) => half[i % 2].push(id));
  ["side-l", "side-r"].forEach((s, i) => { $(s).className = "side" + (half[i].length > 2 ? " many" : ""); $(s).innerHTML = half[i].map((id) => `<button type="button" class="offer" data-say="${id}"><span>“${SAY[id][0]}”</span><span class="buy">${id === "how" ? "Ask him" : "Tell him"}</span></button>`).join(""); });
  if (T.guest && !T.name) { $("side-l").innerHTML = $("side-r").innerHTML = ""; } // he has left his cabin
  (content.querySelector("[data-say]") || $("box")).focus({ preventScroll: true }); if (narrow.matches) scrollTo(0, 0);
}
function hangup() { if (T.guest && !T.name) { record = "view"; mark = -1; return go("window"); } if (T.answered && !T.name) { T.close(); return go("end"); } noticed = ""; from = "k-planet"; go("menu"); }

/* ---------- hands ---------- */
const DO = {
  heat() { T.set = T.set >= 23 ? 19 : T.set + 2; noticed = "heat"; board(); }, lights, bulb: lights, help() { noticed = "help"; board(); }, call() { go("call"); }, dial() { go("call"); },
  route() { go("route"); }, tour() { go("tour"); }, map() { go("atlas"); }, planet() { record = "view"; mark = -1; go("window"); }, fly, turn: years, stay() { T.close(); sound("done"); go("end"); }, again: start,
  buy(b) { b.querySelector("span").textContent = "Thank you! Cabin C41 has been billed."; b.querySelector(".buy").textContent = "Bought"; },
};
for (const id of ["view", "ship", "exits"]) DO[id] = () => { record = id; mark = -1; const strip = document.activeElement?.closest?.("#strip"); go("window", !strip); if (strip) document.querySelector(`#strip [data-do="${id}"]`).focus({ preventScroll: true }); };
function press(b) {
  if (b.id === "box") { sound("key"); return line === "on" ? hangup() : connect(); } if (b.id === "back-to-menu") { sound("key"); return go("menu"); }
  if (b.id === "lht") return lights(); if (b.id === "air") { T.air = !T.air; head(); tell(`Air ${T.air ? "on" : "off"}. Cabin ${T.warmth}°.${T.lights ? " Your window is warm." : ""}`); if (noticed === "heat" && screen === "menu") board(); return sound("key"); }
  if (b.id === "set" || b.id === "mag") { panel.classList.toggle(b.id === "set" ? "plain" : "mag"); head(); return sound("key"); }
  const d = b.dataset; if (d.go) { sound("key"); return go(d.go); }
  if (d.say) { sound("key"); return void (hear(T.say(d.say)), note()); }
  if (d.name) { T.name = d.name; T.find("star"); sound("star"); reader(); strip(); note("star"); return content.querySelector("[data-do=stay]").focus({ preventScroll: true }); }
  if (d.spot) { sound("key"); return info(d.spot); } if (d.eye) { mark = +d.eye; sound("key"); reader(); if (!T.lights && mark === 2) find("star"); return; }
  if (d.do) { if (d.do !== "lights" && d.do !== "bulb") sound("key"); return DO[d.do](b); }
}
panel.addEventListener("click", (e) => { idle = 0; const b = e.target.closest("button, [data-spot]"); if (b) press(b); else if (screen === "welcome") go("menu"); });
panel.addEventListener("input", (e) => { if (e.target.id === "year") { if (move) years(); turn(+e.target.value); } });
panel.addEventListener("keydown", (e) => {
  idle = 0; const t = e.target, k = e.key; if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === "Enter" && t === panel) { e.preventDefault(); return press(screen === "menu" ? $("k-call") : first()); }
  if ((k === "Enter" || k === " ") && t.dataset?.spot) { e.preventDefault(); return press(t); }
  if (k === "Escape" && screen !== "menu" && screen !== "welcome") { e.preventDefault(); return go("menu"); }
  if (t.id === "ship") { const step = { ArrowLeft: .02, ArrowUp: .02, ArrowRight: -.02, ArrowDown: -.02, PageUp: .1, PageDown: -.1 }[k]; if (step || k === "Home" || k === "End") { e.preventDefault(); if (move) fly(); sail(k === "Home" ? 0 : k === "End" ? 1 : ship + step, true); } return; }
  if (t.id === "year" || !k.startsWith("Arrow")) return;
  /* arrows go to the nearest button in that direction */
  const all = [...panel.querySelectorAll("#content button, #content [data-spot], #strip button")], c = (el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  if (!all.includes(t)) return; const [x, y] = c(t); let best = null, score = 1e9;
  for (const el of all) { if (el === t) continue; const [a, b] = c(el), f = (a - x) * dx + (b - y) * dy, s = Math.abs((a - x) * dy + (b - y) * dx); if (f > 4 && f + 2.2 * s < score) { score = f + 2.2 * s; best = el; } }
  if (best) { e.preventDefault(); best.focus(); }
});
/* the ship under the finger: the nearest point of its line */
let drag = null;
panel.addEventListener("pointerdown", (e) => { const g = e.target.closest("#ship"); if (!g) return; if (move) fly(); drag = e.pointerId; g.setPointerCapture(drag); idle = 0; });
panel.addEventListener("pointermove", (e) => {
  if (drag !== e.pointerId || screen !== "route") return; const svg = $("ship").ownerSVGElement, p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); let best = ship, d = 1e9;
  for (let s = Math.max(0, ship - .2); s <= Math.min(1, ship + .2); s += .004) { const q = way.getPointAtLength(s * long), l = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (l < d) { d = l; best = s; } } sail(best, true);
});
for (const type of ["pointerup", "pointercancel"]) panel.addEventListener(type, () => drag = null);
$("sound").addEventListener("click", (e) => { const on = !audio; if (on) audio = new AudioContext(); else { audio.close(); audio = null; } e.currentTarget.setAttribute("aria-pressed", on); if (on) sound("done"); });
$("again").addEventListener("click", () => start());
narrow.addEventListener("change", () => { const f = document.activeElement, inside = content.contains(f); if (line === "on" && screen === "call") return; go(screen, inside); });

function start() {
  T = new Tour(); noticed = ""; from = null; record = "view"; mark = -1; seenLit = seenOut = false; panel.classList.remove("out"); go("welcome", false); panel.focus({ preventScroll: true }); scrollTo(0, 0);
}
ground($("ground"));
{ const c = pixels(48, 48, (x, y) => { const m = (x % 4 === 0 || y % 4 === 0) ? 26 : 0; return [6, 24, 40, m]; }); $("mesh").style.backgroundImage = `url(${c.toDataURL()})`; }
start();

/* for tests and captures, not part of the panel */
window.WANDERLARK = { get tour() { return T; }, get screen() { return screen; }, get ship() { return ship; }, get year() { return year; }, go, sail, turn, lights, hold(on = true) { held = on; }, advance(s) { for (let i = 0; i < s * 20; i++) tick(.05); } };
