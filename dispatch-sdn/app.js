"use strict";
/* The picture and the hands of CALLBOARD. The evening itself is in desk.js, the town in city.js. */

(() => {
  const $ = (id) => document.getElementById(id), desk = $("desk"), screen = $("screen");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const U = { E: DESK.evening(1), phase: "start", open: null, sheet: null, numbers: false, fast: false, wide: true, scale: 1, now: 0, queue: [], held: false, sound: false, info: null, fall: null };
  const mate = (id) => PEOPLE.find((p) => p.id === id);
  const at = (id, dx = 0) => { const [x, y] = CITY.pin(id); return [x + dx, y]; };

  /* ------------------------------------------------------------------ small drawings, all ours */
  const ICON = {
    HANDS: "M7 21V12L4.5 9.5 6 8l3 2.5V4.5h2V10h1V3h2v7h1V4h2v7h1V6h2v9l-3 6z", CALM: "M4 9h13v2h3v6h-4a6 6 0 0 1-12-2zM17 13v2h1.5v-2zM7 3h1.5v4H7zM10.5 2H12v5h-1.5zM14 3h1.5v4H14z", LEGS: "M7 3h7v8l6 3.5a3 3 0 0 1 1 2.5v1H7zM6 19.5h15v2H6z",
    WORDS: "M4 6h7v7l-4 5H4.5L7 13H4zM13 6h7v7l-4 5h-2.5L16 13h-3z", WITS: "M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2zM8.5 18.5h7V20h-7zM10 21h4v1.5h-4z",
    paw: "M12 11c3 0 6 4 6 7 0 3-3 3-6 2.5C9 21 6 21 6 18c0-3 3-7 6-7zM5 8a2 2.7 0 1 0 .1 0zM9.2 3.5a2 2.8 0 1 0 .1 0zM14.8 3.5a2 2.8 0 1 0 .1 0zM19 8a2 2.7 0 1 0 .1 0z", key: "M8 6a5 5 0 1 0 4.6 7H15v3h3v-3h3v-3h-8.4A5 5 0 0 0 8 6zM8 9.2a1.8 1.8 0 1 1-.1 0z", note: "M9 4l11-2v13.5a3.2 2.7 0 1 1-2-2.5V6.5l-7 1.3v9.7a3.2 2.7 0 1 1-2-2.5z",
    crab: "M12 10c5 0 7 3 7 5s-3 4-7 4-7-2-7-4 2-5 7-5zM3 10C1 6 4 3 7 3L6 6l3-1c0 3-2 5-4 5zM21 10c2-4-1-7-4-7l1 3-3-1c0 3 2 5 4 5zM4 18l-2 3h2l2-2zM20 18l2 3h-2l-2-2z", star: "M12 2l2.7 6.7 7.3.5-5.6 4.6 1.8 7L12 17l-6.2 3.8 1.8-7L2 9.2l7.3-.5z", boat: "M11 2h2v3l6 7h-6v2h9l-3 6H5l-3-6h9zM10 6v6H5z",
    ring: "M12 8a7 7 0 1 0 .1 0zM12 10.5a4.5 4.5 0 1 1-.1 0zM9 2h6l2 2.5L12 9 7 4.5z", smoke: "M4 21h16v-2H4zM8 17c-3-3 3-5 0-8s1-5 2-7c0 4 5 5 3 9-1 2 0 4-1 6zM15 17c-2-3 3-4 1-8 4 2 4 6 1 8z", lift: "M5 3h14v18H5zM7 5v14h4.2V5zM12.8 5v14H17V5zM9 8l1.5 3h-3zM15 16l-1.5-3h3z", bell: "M12 2a1.5 1.5 0 0 1 1.5 1.7C17 4.5 18 7 18 11v4l2 3H4l2-3v-4c0-4 1-6.5 4.5-7.3A1.5 1.5 0 0 1 12 2zM9.5 19.5h5a2.5 2.5 0 0 1-5 0z",
    clover: "M12 11c-5-3-4-8-1.5-8C12 3 12 5 12 5s0-2 1.5-2C16 3 17 8 12 11zM11 12c-3 5-8 4-8 1.5C3 12 5 12 5 12s-2 0-2-1.5C3 8 8 7 11 12zM13 12c3 5 8 4 8 1.5 0-1.5-2-1.5-2-1.5s2 0 2-1.5C21 8 16 7 13 12zM11.3 13h1.5c0 4 1 6 3 8h-2c-2-2-2.5-5-2.5-8z",
    terminal: "M4 3h16v12H4zM6 5v8h12V5zM3 17h18v4H3z", walker: "M13 2.5a2 2 0 1 0 .1 0zM10 7h4l2 4 3 1-1 2-4-1.5-1-2-1 4 3 3v5h-2v-4l-4-3-2 4-4 3-1-2 3-2 2-5 1-4-2 1v3H4v-4z", house: "M12 3l10 9h-3v9h-5v-6h-4v6H5v-9H2z",
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${ICON[n]}"/></svg>`;
  const YES = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2f9a5c" stroke="#fff" stroke-width="1.5"/><path d="M6.5 12.5l4 4 7-8" fill="none" stroke="#fff" stroke-width="3"/></svg>`, NO = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#c8443c" stroke="#fff" stroke-width="1.5"/><path d="M7.5 7.5l9 9M16.5 7.5l-9 9" fill="none" stroke="#fff" stroke-width="3"/></svg>`;
  /* Our own sign: a cord board with five holes and one cable, and the word in square letters. */
  const LOGO = `<svg id="logo" viewBox="0 0 150 32" role="img" aria-label="Callboard"><path d="M2 4h24v24H2z" fill="none" stroke="#f8f4e8" stroke-width="3"/><path d="M8 11h3v3H8zM17 11h3v3h-3zM8 19h3v3H8z" fill="#f8f4e8"/><path d="M18.5 20.5Q18 31 34 29" fill="none" stroke="#e8a038" stroke-width="3"/><circle cx="18.5" cy="20.5" r="2.5" fill="#e8a038"/><text x="33" y="23" fill="#f8f4e8" font-family="Heading" font-weight="600" font-size="18" textLength="114" lengthAdjust="spacingAndGlyphs">callboard</text></svg>`;
  const portrait = (id, box = "16 12 138 168") => `<svg viewBox="${box}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${mate(id).art}</svg>`;
  const spoke = (k, v) => [Math.sin(k * 2 * Math.PI / 5) * v, -Math.cos(k * 2 * Math.PI / 5) * v];
  const poly = (s, unit) => s.map((v, k) => spoke(k, v * unit).map((n) => n.toFixed(1)).join()).join(" ");
  const orange = (t) => t.replace(/\[(.+?)\]/g, "<b>$1</b>"), plain = (t) => t.replace(/[[\]]/g, "");

  /* ------------------------------------------------------------------ the glass */
  /* The matrix that lays a flat rectangle on the four bent places of its corners. */
  function lay(e, x, y, w, h) {
    e.style.width = w + "px"; e.style.height = h + "px"; if (!U.wide) { e.style.transform = ""; return; }
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map((p) => GLASS.bend(...p));
    const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, det = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / det, k = (dx1 * sy - sx * dy1) / det;
    e.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map((n) => +n.toFixed(9)).join()})`;
  }
  const rim = (x, y, w, h, n = 24) => { const p = []; for (let i = 0; i <= n; i++) p.push([x + w * i / n, y]); for (let i = 1; i <= n; i++) p.push([x + w, y + h * i / n]); for (let i = 1; i <= n; i++) p.push([x + w - w * i / n, y + h]); for (let i = 1; i < n; i++) p.push([x, y + h - h * i / n]); return "M" + p.map((q) => GLASS.bend(...q).map((v) => v.toFixed(1)).join(" ")).join("L") + "Z"; };
  const M = GLASS.MAP, RIM = rim(M.x, M.y, M.w, M.h);

  function fit() {
    const w = desk.clientWidth, h = window.innerHeight - desk.offsetTop, scale = Math.min((w - 24) / 1920, (h - 24) / 1080), wide = scale >= .5;
    const turned = wide !== U.wide || !U.ready; U.wide = wide; U.ready = true; U.scale = scale; desk.classList.toggle("flow", !wide);
    screen.style.transform = wide ? `scale(${scale})` : "";
    const town = $("town");
    if (wide) { town.style.transform = ""; $("map").style.clipPath = `path("${RIM}")`; $("map").style.removeProperty("--big"); }
    else { const width = w - 20, high = Math.round(Math.min(width * .5, 420)), z = high / M.h; $("map").style.setProperty("--map-h", high + 4 + "px"); $("map").style.setProperty("--big", Math.min(2.2, .47 / z)); $("map").style.clipPath = "none"; town.style.transform = `translate(${(width - 1920 * z) / 2}px, ${-(M.y - 2) * z}px) scale(${z})`; U.zoom = z; }
    if (turned) places();
    paintTown(); if (U.open || U.sheet) dusk(U.sheet === "start" ? .38 : .66, U.sheet !== "start");
  }
  function places() {
    if (U.line) paintFault();
    for (const [i, e] of [...$("top").children].entries()) lay(e, ...[[94, 32, 480, 32], [590, 32, 420, 32]][i]);
    for (const [i, e] of [...$("weather").children].entries()) lay(e, ...[[1374, 104, 226, 40], [1608, 104, 213, 40]][i]);
    lay($("said"), 98, 713, 1000, 40);
    [...$("crew").children].forEach((e, i) => lay(e, 156.5 + i * 203.9, 797, 183, 221));
    lay($("tape"), 181, 246, 448, 398); lay($("needs"), 1298, 246, 448, 398); lay($("call"), 676, 110, 572, 635); lay($("send"), 660, 450, 604, 236); sheetPlace();
    lay($("log"), 1798, 325, 60, 94); lay($("fast"), 1798, 424, 60, 94);
    for (const [i, e] of [...$("foot").children].entries()) lay(e, ...[[186, 1029, 160, 26], [360, 1028, 1200, 26], [1574, 1029, 174, 26]][i]);
  }
  const sheetPlace = () => (U.sheet === "start" ? lay($("sheet"), 676, 135, 572, 575) : lay($("sheet"), 480, 100, 960, 655));

  /* ------------------------------------------------------------------ the town */
  const LOOK = { rings: "call", walk: "call", work: "call", report: "call" };
  let drawn = 0;
  function paintTown() {
    const k = (U.wide ? U.scale : U.zoom) * Math.min(2, window.devicePixelRatio || 1), w = Math.round(1920 * k);
    for (const c of [$("city"), $("lit")]) if (c.width !== w) { c.width = w; c.height = Math.round(1080 * k); c.fresh = true; }
    if ($("city").fresh) { const x = $("city").getContext("2d"); x.setTransform(k, 0, 0, k, 0, 0); CITY.draw(x); $("city").fresh = false; drawn += 1; }
    $("lit").k = k; paintLights(true);
  }
  let lights = "";
  function paintLights(again) {
    const how = {}; for (const c of U.E.calls) if (c.state !== "later") how[c.place] = LOOK[c.state] ?? (c.good ? "safe" : "gone");
    const now = JSON.stringify(how); if (now === lights && !again) return; lights = now;
    const c = $("lit"), x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(c.k, 0, 0, c.k, 0, 0);
    for (const [id, h] of Object.entries(how).sort((a, b) => CITY.pin(a[0])[1] - CITY.pin(b[0])[1])) CITY.light(x, id, h);
  }
  /* Under a card the town goes out of focus and dark: a small copy, drawn large. */
  function dusk(dark, soft) { const c = $("dusk"), x = c.getContext("2d"), [w, h] = soft ? [384, 216] : [1920 * $("lit").k, 1080 * $("lit").k].map(Math.round); c.width = w; c.height = h; if (soft) { x.imageSmoothingQuality = "medium"; for (const id of ["city", "lit"]) x.drawImage($(id), 0, 0, w, h); } x.fillStyle = `rgba(0, 10, 13, ${dark})`; x.fillRect(0, 0, w, h); }

  /* Clouds: lumps with a hard edge, as in the still; ours are other lumps. */
  const CLOUDS = [[80, 60, 1.150, 3], [320, 330, .7, 8], [150, 560, .9, 5], [1190, 80, .8, 12], [1560, 560, .75, 21], [760, 620, .55, 34]].map(([x, y, s, seed]) => {
    let r = seed; const d = () => (r = (r * 16807) % 2147483647) / 2147483647, lumps = "<path d='" + Array.from({ length: 5 }, (_, i) => { const a = [70 + i * 48, 125 + (d() - .5) * 70], R = 44 + d() * 30, w = [2, 3, 5, 9, 14].map((n) => [n, d() * 7, .7 / n * (.6 + d())]); return "M" + Array.from({ length: 72 }, (_, k) => { const t = k / 36 * Math.PI, m = R * (1 + w.reduce((q, [n, f, g]) => q + g * Math.sin(n * t + f), 0)); return `${(a[0] + m * Math.cos(t)).toFixed(1)} ${(a[1] + m * .72 * Math.sin(t)).toFixed(1)}`; }).join("L") + "Z"; }).join("") + "'/>";
    return { x, y, s, svg: `<svg width="${340 * s}" height="${250 * s}" viewBox="0 0 340 250"><g fill="#93b2aa" opacity=".52">${lumps}</g></svg>` };
  });
  function moveClouds() { const t = still.matches ? 0 : U.E.t; CLOUDS.forEach((c, i) => { const x = (c.x + t * (2.2 + i * .3) + 300) % 2200 - 300; c.e.style.transform = `translate(${x.toFixed(1)}px, ${c.y}px)`; }); }

  /* ------------------------------------------------------------------ pins and people on the map */
  const pins = new Map(), walkers = new Map();
  const PLACE_SAYS = { rings: "is ringing", walk: "neighbours on their way", work: "neighbours at work", report: "has rung back" };
  function paintPins() {
    for (const c of U.E.calls) {
      const live = c.state in PLACE_SAYS; let e = pins.get(c.id);
      if (!live) { if (e) { const had = e === document.activeElement; e.remove(); pins.delete(c.id); if (had && !U.open) next(); } continue; }
      if (!e) { e = document.createElement("button"); e.type = "button"; e.className = "pin new"; e.id = "pin-" + c.id; e.onclick = () => openCall(c.id); $("pins").append(e); pins.set(c.id, e); const [x, y] = at(c.place, c.id === "speech" ? 0 : 0); e.style.left = x + "px"; e.style.top = y - 34 + "px"; }
      if (e.dataset.state !== c.state) { e.dataset.state = c.state; e.innerHTML = `<span>${c.state === "report" ? `<svg viewBox="0 0 24 24"><path d="M5 12.5l5 5 9-10" fill="none" stroke="#fff" stroke-width="3.6"/></svg>` : icon(c.icon)}</span><em>${c.state === "report" ? "REPORT" : c.state === "rings" ? "CALL" : c.state === "work" ? "AT WORK" : "ON THE WAY"}</em>`; e.setAttribute("aria-label", `${c.title}, ${CITY.PLACES[c.place].name}: ${PLACE_SAYS[c.state]}`); }
      const left = c.state === "rings" ? c.left / c.ring : c.state === "work" ? c.busy / c.work : c.state === "report" ? 1 : 0, r = left.toFixed(2);
      if (e.left !== r) { e.left = r; e.style.setProperty("--left", r); }
    }
  }
  function paintWalkers() {
    const want = new Map();
    for (const c of U.E.calls) if (["walk", "work", "report"].includes(c.state)) c.team.forEach((p, i) => want.set(p, { way: c.way, m: c.gone - i * 9, i, how: "out", stay: c.state !== "walk", place: c.place }));
    for (const p of U.E.crew) if (p.state === "back") { const team = U.E.crew.filter((q) => q.state === "back" && q.way === p.way); want.set(p.id, { way: p.way, m: p.gone - Math.max(0, team.indexOf(p)) * 9, i: 0, how: "back" }); }
    let paths = "";
    for (const [id, e] of walkers) if (!want.has(id)) { e.remove(); walkers.delete(id); }
    for (const [id, w] of want) {
      let e = walkers.get(id); if (!e) { e = document.createElement("div"); e.className = "walker"; e.innerHTML = portrait(id, "40 26 92 92"); $("pins").prepend(e); walkers.set(id, e); }
      let x, y;
      if (w.stay) { [x, y] = at(w.place); x += 66 + w.i * 44; y += 14; } else { const far = CITY.long(w.way), m = still.matches ? Math.round(w.m / 60) * 60 : w.m, t = CITY.trail(w.way, Math.min(far, Math.max(0, m))); [x, y] = t.at(-1); if (w.i === 0 || w.how === "back") paths += `<path class="${w.how}" d="M${t.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L")}"/>`; }
      e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
    if ($("ways").now !== paths) { $("ways").now = paths; $("ways").innerHTML = paths; }
  }

  /* ------------------------------------------------------------------ the crew */
  const STATE = { out: "ON CALL", back: "WALKING BACK", rest: "TEA BREAK", free: "", slot: "" }, TOLD = { out: "on a call", back: "walking back", rest: "on a tea break", free: "free", slot: "on this call" };
  function makeCrew() {
    $("crew").innerHTML = PEOPLE.map((p, i) => `<button type="button" class="mate" id="mate-${p.id}" data-id="${p.id}"><span class="art">${portrait(p.id)}<svg class="shape" viewBox="-24 -24 48 48"><polygon points="${poly([1, 1, 1, 1, 1], 21)}" fill="#383028" stroke="#d8ccb8" stroke-width="2"/><polygon points="${poly(p.skill, 4)}" fill="#e8a038"/></svg><span class="no">${i + 1}</span><span class="state"></span></span><span class="name">${p.name}</span><span class="job">${p.job}</span><span class="talent">${p.talent}</span><span class="tag">JUST THE ONE</span></button>`).join("");
    for (const e of $("crew").children) {
      const id = e.dataset.id;
      e.onclick = () => { if (U.dragged) { U.dragged = false; return; } choose(id); };
      e.onpointerenter = e.onfocus = () => { U.info = id; paintFoot(); }; e.onpointerleave = e.onblur = () => { U.info = null; paintFoot(); };
      e.onpointerdown = (v) => drag(v, id);
    }
  }
  function paintCrew() {
    const c = U.open && U.E.call(U.open), fits = c && c.state === "rings" && c.reading !== null ? c.read[c.reading].fits : null;
    for (const p of U.E.crew) {
      const e = $("mate-" + p.id); if (e.dataset.state !== p.state) { e.dataset.state = p.state; e.querySelector(".state").textContent = STATE[p.state]; }
      if (p.state === "rest") { const r = (p.rest / DESK.REST).toFixed(2); if (e.r !== r) { e.r = r; e.style.setProperty("--rested", r); } }
      if (e.trips !== p.trips) { e.trips = p.trips; e.style.setProperty("--trips", p.trips); }
      e.classList.toggle("fits", Boolean(fits === p.id && c.team.includes(p.id)));
      const m = mate(p.id), label = `${m.name}, ${m.job}, ${TOLD[p.state]}. ${m.talent}. ${SKILLS.map((s, i) => `${s.toLowerCase()} ${m.skill[i]}`).join(", ")}.`; if (e.label !== label) { e.label = label; e.setAttribute("aria-label", label); if (c) e.setAttribute("aria-pressed", c.team.includes(p.id)); }
      if (c && c.state === "rings") e.setAttribute("aria-pressed", c.team.includes(p.id)); else e.removeAttribute("aria-pressed");
    }
  }
  function choose(id) {
    const c = U.open && U.E.call(U.open), m = mate(id);
    if (!c || c.state !== "rings") { say(`${m.name}, ${m.job}. ${m.talent}.`); return; }
    const no = U.E.pick(c.id, id); play(no ? "no" : "tick");
    if (no) hint({ full: `Only ${c.slots === 1 ? "one goes" : c.slots + " go"}. Take somebody off first.`, out: `${m.name} is on a call.`, back: `${m.name} is walking back.`, rest: `${m.name} is on a tea break.` }[no] ?? "");
    else paintCard();
    paintCrew();
  }
  /* As in the trailer, a card can be pulled into the open call. */
  function drag(v, id) {
    U.dragged = false; if (v.button || !U.open || U.E.who(id).state !== "free" || v.pointerType === "touch") return; let ghost = null; const [x, y] = [v.clientX, v.clientY];
    const move = (w) => { if (!ghost && Math.hypot(w.clientX - x, w.clientY - y) > 9) { ghost = document.createElement("div"); ghost.className = "ghost"; ghost.innerHTML = portrait(id); document.body.append(ghost); } if (ghost) { ghost.style.left = w.clientX - 60 + "px"; ghost.style.top = w.clientY - 60 + "px"; } };
    const up = (w) => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); if (!ghost) return; ghost.remove(); U.dragged = document.elementFromPoint(w.clientX, w.clientY)?.closest(".mate")?.dataset.id === id; if (w.type === "pointerup" && document.elementFromPoint(w.clientX, w.clientY)?.closest("#call")) choose(id); };
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
  }

  /* ------------------------------------------------------------------ an open call */
  const UNIT = 22.2;
  const FIGURE = () => {
    const ring = (v) => `<polygon points="${poly(Array(5).fill(v), UNIT)}" fill="none" stroke="#6a5636" stroke-width="1.5"/>`, seat = [[0, -138, 0, -160], [135, -36, 134, -4], [82, 118, 124, 124], [-82, 118, -134, 124], [-135, -36, -134, -4]];
    return `<svg class="figure" viewBox="-190 -171 380 330" role="img"><polygon points="${poly(Array(5).fill(5), UNIT)}" fill="#383028" stroke="#26201a" stroke-width="6"/><polygon points="${poly(Array(5).fill(5), UNIT)}" fill="none" stroke="#f8f4e8" stroke-width="2"/>${[1, 2, 3, 4].map(ring).join("")}${[0, 1, 2, 3, 4].map((k) => `<path stroke="#6a5636" stroke-width="1.5" d="M0 0L${spoke(k, 111)}"/>`).join("")}
      <g class="shapes"></g>${seat.map(([x, y, tx, ty], k) => `<g transform="translate(${x} ${y})"><circle r="21" fill="#383028" stroke="#26201a" stroke-width="3"/><circle r="18.5" fill="none" stroke="#f0e4cc" stroke-width="1.6"/><svg x="-13" y="-13" width="26" height="26" viewBox="0 0 24 24" fill="#fff"><path fill-rule="evenodd" d="${ICON[SKILLS[k]]}"/></svg></g><text x="${k === 0 ? 48 : tx}" y="${k === 0 ? -133 : ty + (k === 1 || k === 4 ? 4 : 0)}">${SKILLS[k]}</text>`).join("")}<g class="counts"></g><g class="mark"></g></svg>`;
  };
  function openCall(id) {
    const c = U.E.call(id); if (!(c.state in PLACE_SAYS) || U.sheet === "end") return; if (U.sheet) closeSheet(true);
    U.open = id; U.fall = null; say(`${c.title}. ${c.who.toLowerCase().replace(/(^|\s)\w/g, (l) => l.toUpperCase())}, ${CITY.PLACES[c.place].name}.`); play("click");
    const told = c.state === "report"; if (told) U.fall = { c, r: U.E.result(id), hop: 0 };
    $("tape").innerHTML = `<h3><span>CALLER TAPE</span></h3><div class="voice"><svg viewBox="0 0 150 150" aria-hidden="true">${CALLERS[c.face]}</svg><canvas width="268" height="92" aria-hidden="true"></canvas></div><p class="who">${c.who} <small>/ ${c.job}</small></p><div class="words"><button type="button" class="turn" id="earlier" aria-label="Earlier on the tape">&lt;</button><p id="line" aria-live="polite"></p><button type="button" class="turn" id="later" aria-label="Later on the tape">&gt;</button><span class="dots"></span></div>`;
    $("needs").innerHTML = `<h3><span>${told ? "WHAT WAS NEEDED" : "WHAT IS NEEDED?"}</span></h3><div class="reads" role="radiogroup" aria-label="What is needed">${c.read.map((r, k) => `<button type="button" role="radio" id="read-${k}">${orange(r.say)}</button>`).join("")}</div><p class="hint" id="hint" role="status"></p>`;
    $("call").innerHTML = `<h2 class="${c.title.length > 22 ? "long" : ""}">${c.title}</h2><div class="body"><button type="button" class="switch" id="numbers" aria-pressed="${U.numbers}"><span class="cap">N</span>NUMBERS<i></i></button>${FIGURE()}<div class="odds" id="odds"></div>${told ? `<div class="flag" id="flag" hidden></div><p class="after" id="after"></p>` : `<div class="slots"></div><button type="button" class="clear" id="clear"><span class="cap">X</span>CLEAR</button>`}</div>
      <div class="acts"><button type="button" id="close"><span class="cap">ESC</span>${told ? "BACK TO THE MAP" : "CLOSE"}</button>${told ? "" : `<button type="button" id="go"><span class="cap">S</span>SEND</button>`}</div>`;
    $("earlier").onclick = () => turn(-1); $("later").onclick = () => turn(1); $("numbers").onclick = numbers; $("close").onclick = closeCall;
    c.read.forEach((_, k) => { $("read-" + k).onclick = () => read(k); }); if (!told) { $("clear").onclick = clear; $("go").onclick = send; }
    for (const p of ["tape", "needs", "call"]) $(p).hidden = false; dusk(.66, true); screen.classList.add("dim");
    cover(); paintCard(); paintCrew(); paintPins(); if (told) fall(); else murmur(); (told ? $("close") : $("later")).focus({ preventScroll: true });
    if (!U.wide) (told ? $("call") : $("tape")).scrollIntoView({ block: told ? "end" : "start" });
  }
  function paintCard() {
    const c = U.E.call(U.open), told = Boolean(U.fall), done = told && U.fall.hop > 3, mine = c.state === "rings", k = c.reading;
    $("line").textContent = done ? c.end : `“${c.tape[c.page]}”`; document.querySelector(".dots").textContent = done ? "" : `${c.page + 1}/3`;
    $("earlier").setAttribute("aria-disabled", done || c.page === 0); $("later").setAttribute("aria-disabled", done || c.page === 2);
    c.read.forEach((r, i) => { const e = $("read-" + i); e.setAttribute("aria-checked", i === k); e.tabIndex = mine ? (i === (k ?? 0) ? 0 : -1) : -1; e.setAttribute("aria-disabled", !mine); if (told) { e.classList.toggle("was", i === c.truth); e.classList.toggle("not", i !== c.truth); if (!e.querySelector(".note") && (i === c.truth || i === k)) e.insertAdjacentHTML("beforeend", `<span class="note">${i === c.truth ? (i === k ? "YOU READ IT RIGHT" : "THIS WAS IT") : "YOU READ THIS"}</span>`); } });
    /* the figure */
    const fits = k === null ? null : c.read[k].fits, team = told ? U.fall.r.team : DESK.together(c.team, fits), need = told ? U.fall.r.want : k === null ? null : U.E.need(c), some = c.team.length > 0, both = need && some ? need.map((v, i) => [v, team[i]]) : null;
    document.querySelector(".shapes").innerHTML = (need ? `<polygon class="need" points="${poly(need, UNIT)}"/>${dots(need, "#f8f4e4")}` : "") + (some ? `<polygon class="team" points="${poly(team, UNIT)}"/>${dots(team, "#f0b040")}` : "") + (both ? `<polygon class="both ${done ? (U.fall.r.good ? "good" : "bad") : ""}" points="${overlap(need, team)}"/>` : "");
    document.querySelector(".counts").innerHTML = U.numbers ? [0, 1, 2, 3, 4].map((i) => { const [x, y] = spoke(i, 86); return `<text class="count" x="${x.toFixed(1)}" y="${(y + 6).toFixed(1)}">${some ? team[i] : "–"}/${need ? need[i] : "?"}</text>`; }).join("") : "";
    document.querySelector(".figure").setAttribute("aria-label", SKILLS.map((s, i) => `${s.toLowerCase()}: sent ${some ? team[i] : 0}, needed ${need ? need[i] : "not known"}`).join("; "));
    const o = told ? U.fall.r.odds : some && need ? U.E.odds(c.id) : null, pc = o === null ? null : Math.round(o * 100), e = $("odds"); e.innerHTML = `${icon("clover")}${pc === null ? "—" : pc + "%"}`; e.className = "odds" + (pc === null ? "" : pc < 60 ? " low" : pc >= 90 ? " high" : ""); e.title = "The chance: how much of the pale figure your neighbours cover";
    if (told) return;
    const slots = document.querySelector(".slots"), had = document.activeElement?.classList.contains("slot");
    slots.innerHTML = Array.from({ length: c.slots }, (_, i) => { const p = c.team[i]; return p ? `<button type="button" class="slot" data-id="${p}" aria-label="Take ${mate(p).name} off" ${mine ? "" : "disabled"}>${portrait(p, "20 14 130 152")}<span>${mate(p).name}</span></button>` : `<div class="slot" aria-hidden="true"></div>`; }).join("");
    for (const b of slots.querySelectorAll("button")) b.onclick = () => { const id = b.dataset.id; choose(id); (slots.querySelector("button") ?? $("mate-" + id)).focus({ preventScroll: true }); }; if (had && !document.activeElement?.classList.contains("slot")) slots.querySelector("button")?.focus({ preventScroll: true });
    const off = !mine || !some; if (off && document.activeElement === $("clear")) $("mate-" + PEOPLE[0].id).focus({ preventScroll: true }); $("clear").disabled = off;
    $("go").setAttribute("aria-disabled", !(mine && U.E.ready(c.id)));
    hint(!mine ? (c.state === "work" ? "They are at work." : "They are on their way.") : k === null ? (some ? "Now: what is needed?" : c.heard < 3 ? `Listen: ${3 - c.heard} more on the tape.` : "What is needed? Choose one.") : some ? `${pc}%, if you read it right.` : `Now choose who goes: ${c.slots === 1 ? "one" : "one to " + (c.slots === 2 ? "two" : "three")}.`);
  }
  const dots = (s, c) => s.map((v, i) => { const [x, y] = spoke(i, v * UNIT); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="${c}"/>`; }).join("");
  /* The shape that both figures cover: the nearer edge, spoke by spoke, with the crossings. */
  function overlap(p, q) {
    const out = []; for (let i = 0; i < 5; i++) { const j = (i + 1) % 5, [a, b, c, d] = [p[i], p[j], q[i], q[j]]; out.push(spoke(i, Math.min(a, c))); if ((a - c) * (b - d) < 0) { const det = 1 / (a * d) - 1 / (b * c), x = (1 / d - 1 / b) / det, y = (1 / a - 1 / c) / det, [ux, uy] = spoke(i, x), [vx, vy] = spoke(i + 1, y); out.push([ux + vx, uy + vy]); } }
    return out.map(([x, y]) => (x * UNIT).toFixed(1) + "," + (y * UNIT).toFixed(1)).join(" ");
  }
  const hint = (t) => { if ($("hint")) $("hint").textContent = t; };
  function turn(d) { const c = U.E.call(U.open); if (U.fall && U.fall.hop > 3) return; const p = c.page + d; if (p < 0 || p > 2) return; c.page = p; c.heard = Math.max(c.heard, p + 1); play("click"); murmur(); paintCard(); }
  function read(k) { const c = U.E.call(U.open); if (c.state !== "rings") return; U.E.read(c.id, k); play("tick"); paintCard(); paintCrew(); }
  function numbers() { U.numbers = !U.numbers; $("numbers")?.setAttribute("aria-pressed", U.numbers); if (U.open) paintCard(); }
  function clear() { const c = U.E.call(U.open); if (c.state !== "rings") return; U.E.clear(c.id); play("tick"); paintCard(); paintCrew(); }
  function closeCall() {
    if (!U.open) return; const c = U.E.call(U.open); if (c.state === "rings") U.E.clear(c.id); if (U.fall && U.fall.hop <= 3) { U.queue = []; settle(); }
    U.open = null; U.fall = null; for (const p of ["tape", "needs", "call"]) { $(p).hidden = true; $(p).innerHTML = ""; } screen.classList.remove("dim"); play("click"); paint(); next(); wake();
  }
  function send() {
    const c = U.E.call(U.open); if (U.sending) return; if (!U.E.ready(c.id)) { play("no"); hint(c.team.length ? "First: what is needed?" : "First: who goes?"); return; }
    U.sending = true; play("send"); const names = c.team.length === 1 ? "NEIGHBOUR ON THE WAY . . ." : "NEIGHBOURS ON THE WAY . . .";
    $("send").innerHTML = `<h4>CALLBOARD LINE</h4><div class="go">${icon("terminal").replace("<svg", '<svg class="a"')}${icon("walker").replace("<svg", '<svg class="m"')}${icon("house").replace("<svg", '<svg class="z"')}</div><strong>${names}</strong><div class="bar"><i></i></div>`; $("send").hidden = false;
    after(still.matches ? 350 : 1150, () => { U.sending = false; $("send").hidden = true; $("send").innerHTML = ""; U.E.send(c.id); tell(); closeCall(); });
  }
  /* The marker falls into the pale figure, as in the trailer: three hops, then it stays. */
  function fall() {
    const f = U.fall, mark = document.querySelector(".mark"), place = ([x, y], up) => { mark.style.transform = `translate(${(x * UNIT).toFixed(1)}px, ${(y * UNIT - up).toFixed(1)}px)`; };
    mark.innerHTML = `<path d="M0 0l-9 -9a13 13 0 1 1 18 0z" fill="#e8e0cc" stroke="#26201a" stroke-width="2"/>`; if (still.matches) { settle(); return; }
    mark.style.transition = "transform .3s cubic-bezier(.3, 0, .6, 1)"; place(f.r.hops[0], 40);
    const hop = () => { if (U.fall !== f) return; f.hop += 1; if (f.hop > 3) { settle(); return; } place(f.hop < 3 ? f.r.hops[f.hop] : f.r.at, 0); play("hop"); after(420, hop); }; after(420, hop);
  }
  function settle() {
    const f = U.fall, { r, c } = f; f.hop = 4; const mark = document.querySelector(".mark"); mark.innerHTML = `<g transform="translate(-15 -34) scale(1.250)">${r.good ? YES : NO}</g>`.replace("<svg", '<svg width="24" height="24"'); mark.style.transform = `translate(${r.at[0] * UNIT}px, ${r.at[1] * UNIT}px)`;
    $("flag").hidden = false; $("flag").innerHTML = `${r.good ? YES : NO}<span>${r.good ? c.won : "It did not work out"}</span>`; $("after").textContent = r.good ? (r.read ? "You read it right." : "You misread it, but they saw what was needed.") : r.read ? "You read it right. The marker fell outside your figure." : "Something else was needed."; play(r.good ? "good" : "bad");
    paintCard(); tell(); paintTop(); paintCrew(); paintLights(); say(`${c.title}: ${c.end}`);
  }

  /* ------------------------------------------------------------------ the red screen */
  const KX = (k) => GLASS.bend(214 + LINE.KNOTS[k][0] * 214 + (LINE.KNOTS[k][1] - 1) * -18, 300 + LINE.KNOTS[k][1] * 194), RED = rim(78, 71.5, 1764, 938);
  function openFault() {
    U.line = LINE.start(U.E.number); U.info = null; screen.classList.add("red"); play("bad"); let r = 5; const d = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const rain = Array.from({ length: 26 }, (_, i) => { const x = i % 2 ? 100 + d() * 260 : 1560 + d() * 250, n = 3 + Math.floor(d() * 7), y = 110 + d() * 600; return `<text x="${x.toFixed()}" y="${y.toFixed()}" opacity="${(.25 + d() * .5).toFixed(2)}">${Array.from({ length: n }, (_, k) => `<tspan x="${x.toFixed()}" dy="${k ? 26 : 0}">${d() < .5 ? "-" : "."}</tspan>`).join("")}</text>`; }).join("");
    $("fault").innerHTML = `<svg id="net" viewBox="${U.wide ? "0 0 1920 1080" : "70 64 1780 960"}"><defs><radialGradient id="heat" gradientUnits="userSpaceOnUse" cx="900" cy="600" r="1060" gradientTransform="translate(0 150) scale(1 .75)"><stop offset="0" stop-color="#c02550"/><stop offset=".22" stop-color="#8c1a42"/><stop offset=".46" stop-color="#360f30"/><stop offset=".66" stop-color="#0e0616"/><stop offset=".82" stop-color="#4c0810"/><stop offset=".97" stop-color="#d81810"/><stop offset="1" stop-color="#f02414"/></radialGradient><radialGradient id="ball" cx=".4" cy=".35"><stop offset="0" stop-color="#ff5a40"/><stop offset="1" stop-color="#98101c"/></radialGradient><radialGradient id="glow"><stop offset="0" stop-color="#d8f0ff"/><stop offset=".45" stop-color="#70a8f0" stop-opacity=".55"/><stop offset="1" stop-color="#4060d0" stop-opacity="0"/></radialGradient></defs><path d="${RED}" fill="url(#heat)"/><g class="rain">${rain}</g><g id="wires"></g><path d="${RED}" fill="none" stroke="#d83844" stroke-width="6"/>
      <g transform="translate(140 118)"><g id="fuses"></g></g><g class="corner"><text x="250" y="962">PELLWORTH 80</text><text x="1500" y="962">TRUNK LINE 4</text><path d="M116 940h124M116 950h124M116 960h124M1680 940h124M1680 950h124M1680 960h124"/></g></svg>
      <div id="alarm"><p>LINE GUARD <i></i></p><strong><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l11 20H1z" fill="#ff5a28"/><path d="M11 9h2v7h-2zM11 17.5h2v2h-2z" fill="#400"/></svg>SURGE ON THE LINE</strong></div>
      <div id="gate"><h3><span>${icon("key")}</span><b id="gate-name"></b></h3><div id="arrows"></div><div class="pad">${["ArrowLeft", "ArrowUp", "ArrowDown", "ArrowRight"].map((k) => `<button type="button" data-key="${k}" aria-label="${k.slice(5)}">${LINE.SIGN[k]}</button>`).join("")}</div><p id="surge-said" role="status"></p></div><button type="button" id="let"><span class="cap">ESC</span><span>LET IT BURN</span></button>`;
    $("fault").hidden = false; for (const b of $("fault").querySelectorAll(".pad button")) b.onclick = () => pull(b.dataset.key); $("let").onclick = () => leaveFault(); lay($("alarm"), 810, 82, 300, 96); lay($("let"), 832, 936, 256, 44); paintFault(); $("fault").querySelector("[data-key=ArrowRight]").focus({ preventScroll: true }); if (!U.wide) $("fault").scrollIntoView({ block: "start" });
  }
  function paintFault() {
    const L = U.line, line = (p, q) => `M${KX(p).map((n) => n.toFixed(1))}L${KX(q).map((n) => n.toFixed(1))}`, [hx, hy] = KX(L.here), [sx, sy] = KX(L.surge()), open = L.open(), g = L.gate(), hex = (r, turn = 0) => Array.from({ length: 6 }, (_, i) => `${(Math.cos(i * Math.PI / 3 + turn) * r).toFixed(1)},${(Math.sin(i * Math.PI / 3 + turn) * r).toFixed(1)}`).join(" ");
    const n = L.trail.length, burnt = L.trail.slice(0, Math.max(1, n - L.behind)), prev = L.trail[Math.max(0, n - 2 - L.behind)], [px, py] = KX(prev), a = Math.atan2(sy - py, sx - px) * 180 / Math.PI;
    $("wires").innerHTML = LINE.WIRES.map((w) => `<path class="${L.shut(w) ? "shut" : burnt.includes(w[0]) && burnt.includes(w[1]) ? "hot" : ""}" d="${line(w[0], w[1])}"/>`).join("")
      + Object.keys(LINE.KNOTS).map((k) => { const [x, y] = KX(k), can = open.includes(k) && !L.end; return `<g class="knot ${can ? "can" : ""}" data-k="${k}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="84" class="tap"/>${k === "z" ? `<polygon points="${hex(44)}" fill="#1c7a48" stroke="#90f0b0" stroke-width="5"/>` : `<ellipse rx="34" ry="31" transform="rotate(-20)"/>`}</g>`; }).join("")
      + `<g transform="translate(${sx.toFixed(1)} ${sy.toFixed(1)}) rotate(${a.toFixed(0)})">${prev !== L.surge() ? `<g fill="none" stroke-linecap="round"><path stroke="#ff3818" stroke-width="13" d="M-30 -22Q-100 -52 -190 -26M-30 22Q-110 46 -210 30"/><path stroke="#ffc030" stroke-width="10" d="M-40 0Q-110 -14 -170 -2"/></g>` : ""}<circle r="54" fill="url(#ball)" stroke="#ffb030" stroke-width="2.5"/></g>`
      + `<g transform="translate(${hx.toFixed(1)} ${hy.toFixed(1)})"><circle r="104" fill="url(#glow)"/><polygon points="${hex(52, .52)}" fill="#e8f6ff" opacity=".9"/><polygon points="${hex(42)}" fill="#18409a" stroke="#a8d8ff" stroke-width="3"/><path d="M-12 -22v14h24v-14M0 -8v32" stroke="#e8f6ff" stroke-width="6" fill="none"/></g>`;
    for (const e of $("wires").querySelectorAll(".can")) e.onclick = () => { L.go(e.dataset.k); play("tick"); told(); };
    $("fuses").innerHTML = [0, 1, 2].map((i) => `<rect x="${i * 42}" width="34" height="22" fill="${i < L.behind ? "#ff4020" : "none"}" stroke="#ffe0d0" stroke-width="2.5"/>`).join("");
    const at = L.gates[L.here]; $("gate-name").textContent = g ? "GATE: SET THE ARROWS" : at ? "GATE: OPEN" : "WALK THE WIRE"; $("arrows").innerHTML = at ? at.arrows.map((k, i) => `<i class="${i < at.set ? "set" : i === at.set ? "now" : ""}">${LINE.SIGN[k]}</i>`).join("") : ""; $("arrows").hidden = !at; $("surge-said").textContent = L.said;
    const [gx, gy] = [Math.min(1360, Math.max(110, hx - 226)), hy > 420 ? hy - 302 : hy + 84]; lay($("gate"), gx, gy, 452, 240);
  }
  function pull(key) { const L = U.line; if (!L || L.end) return; play(L.press(key) ? "tick" : "no"); told(); }
  function told() { paintFault(); if (U.line.end) { play(U.line.end === "held" ? "good" : "bad"); for (const b of $("fault").querySelectorAll(".pad button")) b.setAttribute("aria-disabled", "true"); $("let").lastElementChild.textContent = "BACK TO THE MAP"; $("let").focus({ preventScroll: true }); } }
  function leaveFault() { const held = U.line.end === "held"; U.line = null; $("fault").hidden = true; $("fault").innerHTML = ""; screen.classList.remove("red"); U.E.weathered(held); tell(); if (U.E.stormy === "burnt") say(U.E.news.findLast((n) => n.kind === "storm").text); play("click"); paint(); next(); wake(); }

  /* ------------------------------------------------------------------ start, log, end */
  function openSheet(kind) {
    if (U.open || U.sending || U.line) return; U.sheet = kind; const e = $("sheet"), rows = U.E.calls.filter((c) => c.state === "done").map((c) => `<tr><td>${stamp(c.at)}</td><td>${c.good ? YES : NO}</td><td><b>${c.title}</b>${c.end}</td></tr>`).join("");
    e.setAttribute("aria-label", { start: "The evening desk", log: "Night log", end: "The night shift is over" }[kind]);
    e.innerHTML = kind === "start" ? `<h2>The Evening Desk</h2><div class="text"><p>Tonight you answer the telephone of Halcyon Bay. Eight neighbours are at the desk, each with an odd talent. No heroes.</p><ol><li><b>Listen</b> to the whole tape.</li><li><b>Decide</b> what the caller really needs.</li><li><b>Choose</b> who goes. The more of the pale figure they cover, the better the chance.</li><li><b>Send</b> them, and live with it until the night shift comes.</li></ol><p>The clock waits while a call is open.</p></div>`
      : `<h2>${kind === "log" ? "Night Log" : "Night Log, " + U.E.clock()}</h2><div class="text" tabindex="0" role="region" aria-label="Calls of tonight">${kind === "end" ? `<p><strong>${U.E.helped} of ${U.E.calls.length} helped.</strong> ${ENDINGS.find(([n]) => U.E.helped >= n)[1]}</p>` : ""}${rows ? `<table>${rows}</table>` : "<p>Nothing yet.</p>"}</div>`;
    e.innerHTML += `<div class="acts"><button type="button" id="ok">${kind === "start" ? `<span class="cap">ENTER</span>ANSWER THE TELEPHONE` : kind === "log" ? `<span class="cap">ESC</span>BACK TO THE MAP` : "ANOTHER EVENING"}</button></div>`;
    $("ok").onclick = () => (kind === "log" ? closeSheet() : begin(kind === "end" ? U.E.number + 1 : U.E.number)); sheetPlace(); e.hidden = false; if (kind === "start") dusk(.38, false); else dusk(.66, true); screen.classList.add(kind === "start" ? "half" : "dim"); $("log").setAttribute("aria-expanded", kind === "log"); paint(); $("ok").focus({ preventScroll: true });
    if (!U.wide && kind !== "start") e.scrollIntoView({ block: "start" });
  }
  function closeSheet(quiet) { if (!U.sheet) return; U.sheet = null; $("sheet").hidden = true; $("sheet").innerHTML = ""; screen.classList.remove("dim", "half"); $("log").setAttribute("aria-expanded", "false"); paint(); if (!quiet) next(); wake(); }
  function begin(n) { if (U.phase !== "start") { U.E = DESK.evening(n); U.told = 0; for (const e of pins.values()) e.remove(); pins.clear(); } U.phase = "run"; play("click"); closeSheet(true); advance(1); next(); }
  const stamp = (t) => { const m = DESK.START + t; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };

  /* ------------------------------------------------------------------ bars and words */
  const say = (t) => { $("said").firstElementChild.textContent = t; };
  U.told = 0;
  function tell() { for (; U.told < U.E.news.length; U.told++) { const n = U.E.news[U.told]; say(`${U.E.clock()}  ${n.text}`); if (n.kind === "rings") play("ring"); else if (n.kind === "report") play("report"); else if (n.kind === "missed") play("bad"); } }
  function paintTop() {
    const wait = U.E.waiting().length, t = `${U.E.clock()}|${wait}|${U.E.helped}|${U.E.calls.filter((c) => c.state === "done").length}|${U.E.number}|${quick()}`; if ($("top").now === t) return; $("top").now = t;
    if (!$("top").children.length) $("top").innerHTML = `<div class="strip">${LOGO}<b id="clock"></b><i>|</i><span id="count"></span><i>|</i></div><div class="strip"><span id="helped"></span><i>|</i><span id="speed"></span><span class="dash">- - - - - - - - - - - - v ^ x</span></div>`;
    $("clock").textContent = U.E.clock(); $("count").textContent = `${wait} waiting`; $("count").className = wait ? "on" : ""; $("helped").textContent = `${U.E.helped} helped`; $("speed").textContent = quick() ? "quick clock" : `evening ${U.E.number}`;
    const m = U.E.t / DESK.END, w = $("weather"); if (!w.children.length) w.innerHTML = `<div class="strip"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3h4v11a5 5 0 1 1-4 0z"/></svg><span id="warm"></span><i>|</i><span id="damp"></span></div><div class="strip"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11L21 3l-8 18-2-8z"/></svg><span id="wind"></span><i>|</i><span>NW</span></div>`;
    $("warm").textContent = `${Math.round(13 - m * 5)}°`; $("damp").textContent = `damp ${Math.round(61 + m * 38)}%`; $("wind").textContent = `${Math.round(14 - m * 12)} knots`;
  }
  function paintFoot() {
    if (!$("foot").children.length) $("foot").innerHTML = `<div class="strip side">+ = = = = = = = =</div><div class="strip mid"></div><div class="strip side">= = = = = = = = +</div>`;
    const e = $("foot").children[1], m = U.info && mate(U.info), free = U.E.crew.filter((p) => p.state === "free").length, t = m ? `<span><b>${m.name}</b>, ${m.job}. ${m.talent}.</span>` : `<span>${free} of 8 at the desk</span><i>|</i><span>line: clear</span><i>|</i><span>kettle: ${U.E.crew.some((p) => p.state === "rest") ? "on" : "warm"}</span><i>|</i><span>biscuits: ${Math.max(3, 40 - U.E.crew.reduce((n, p) => n + p.trips * 2, 0))}</span>`;
    e.classList.toggle("on", Boolean(m)); if (e.now !== t) { e.now = t; e.innerHTML = t; }
  }
  /* Behind a card nothing can be reached. The crew stays in reach where it answers: at the start, and while a call can still take somebody. */
  function cover() {
    const over = Boolean(U.sheet || U.open || U.line); $("side").inert = over; $("pins").inert = over;
    $("crew").inert = Boolean(U.line) || (over && U.sheet !== "start" && !(U.open && U.E.call(U.open).state === "rings")); return over;
  }
  function paint() { cover(); paintTop(); paintPins(); paintWalkers(); paintCrew(); paintLights(); paintFoot(); moveClouds(); $("fast").setAttribute("aria-pressed", U.fast); }
  /* Where the hand goes next: a call that waits, else the clock. */
  function next() { const w = U.E.waiting()[0], e = U.sheet ? $("ok") : w ? pins.get(w.id) : $("fast"); e?.focus({ preventScroll: true }); }

  /* ------------------------------------------------------------------ time */
  const flows = () => U.phase === "run" && !U.open && !U.sheet && !U.line && !U.E.over, quick = () => flows() && (U.fast || !U.E.waiting().length);
  const after = (ms, fn) => { U.queue.push({ at: U.now + ms, fn }); wake(); };
  function advance(ms) {
    U.now += ms; for (let q; (q = U.queue.find((x) => x.at <= U.now));) { U.queue.splice(U.queue.indexOf(q), 1); q.fn(); }
    if (flows()) {
      for (let left = ms / 1000 * (U.fast ? 6 : quick() ? 3 : 1); left > 0 && !U.E.over; left -= .5) U.E.step(Math.min(.5, left));
      tell(); paint(); if (U.E.storm()) { openFault(); return; } if (U.E.over) { U.phase = "over"; openSheet("end"); }
    }
    voice();
  }
  let asked = 0, last = 0;
  const busy = () => (flows() || U.queue.length || U.talk) && !document.hidden && !U.held;
  function frame(t) { asked = 0; const ms = last ? Math.min(250, t - last) : 16; last = t; advance(ms); if (busy()) wake(); else last = 0; }
  function wake() { if (!asked && busy()) asked = requestAnimationFrame(frame); }

  /* ------------------------------------------------------------------ the voice on the tape, and sounds: all made here, off at the start */
  function murmur() { const c = U.E.call(U.open); U.talk = still.matches ? null : { from: U.now, long: c.tape[c.page].length * 38, seed: c.page * 7 + c.tape[c.page].length }; if (still.matches) wave(0); if (U.sound) babble(c); voice(); wake(); }
  function wave(f) { const e = document.querySelector(".voice canvas"); if (!e) return; const x = e.getContext("2d"), s = U.talk?.seed ?? 3; x.clearRect(0, 0, 268, 92); x.fillStyle = "#e8f0f0"; for (let i = 0; i < 54; i++) { const h = f ? 3 + Math.abs(Math.sin(i * 1.7 + s + f * 9) * Math.sin(i * .37 + f * 3)) * 70 : 3 + Math.abs(Math.sin(i * 1.7 + s) * Math.sin(i * .37)) * 26; x.fillRect(i * 5, 46 - h / 2, 3, h); } }
  function voice() { if (!U.talk) return; if (!U.open || U.now > U.talk.from + U.talk.long) { U.talk = null; wave(0); return; } wave(Math.floor((U.now - U.talk.from) / 70) * .07 + .01); }
  let audio = null;
  function tone(f, at, long, vol = .06, type = "square", to = f) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.setTargetAtTime(0, t + long * .7, long * .16); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + long + .1); }
  const TUNE = { click: () => tone(900, 0, .03, .03), tick: () => tone(1300, 0, .04, .03), no: () => tone(190, 0, .14, .05), ring: () => { for (let i = 0; i < 6; i++) { tone(1080, i * .09, .05, .04, "sine"); tone(1320, i * .09 + .045, .05, .04, "sine"); } }, report: () => { tone(660, 0, .1, .05, "sine"); tone(880, .12, .16, .05, "sine"); }, send: () => { for (let i = 0; i < 8; i++) tone(420 + i * 55, i * .12, .06, .025); }, hop: () => tone(520, 0, .06, .05, "triangle", 380), good: () => [523, 659, 784].forEach((f, i) => tone(f, i * .11, .28, .05, "triangle")), bad: () => { tone(230, 0, .3, .05, "triangle", 180); tone(170, .22, .4, .05, "triangle", 130); } };
  function play(n) { if (U.sound) TUNE[n]?.(); }
  function babble(c) { const low = { cap: 130, hat: 115, bun: 205, curls: 165 }[c.face], n = Math.min(46, Math.round(c.tape[c.page].length / 2.5)); for (let i = 0; i < n; i++) if (i % 7 !== 6) { const f = low * (1 + .22 * Math.sin(i * 2.1 + c.page)); tone(f, i * .085, .07, .03, "sawtooth", f * (i % 3 ? 1.080 : .9)); } }
  function sound() { U.sound = !U.sound; if (U.sound) { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); play("report"); } else if (audio) audio.suspend(); $("sound").setAttribute("aria-pressed", U.sound); }

  /* ------------------------------------------------------------------ hands */
  function fast() { U.fast = !U.fast; play("tick"); paint(); wake(); }
  function help(on = $("keys").hidden) { $("keys").hidden = !on; $("help").setAttribute("aria-pressed", on); }
  function step(list, by) { const l = list.filter((e) => !e.disabled), i = l.indexOf(document.activeElement); l[(i + by + l.length) % l.length]?.focus({ preventScroll: U.wide }); }
  addEventListener("keydown", (v) => {
    if (v.ctrlKey || v.metaKey || v.altKey) return; const k = v.key.length === 1 ? v.key.toLowerCase() : v.key, here = document.activeElement, inBar = here?.closest(".site-bar"), done = () => v.preventDefault();
    if (k === "Escape") { if (!$("keys").hidden) help(false); else if (U.sending) return; else if (U.line) leaveFault(); else if (U.open) closeCall(); else if (U.sheet === "log") closeSheet(); else return; return done(); }
    /* Tab goes round inside the open card. Shift+Tab from its first control still leads to the bar. */
    if (k === "Tab" && !v.shiftKey && !inBar && cover()) { const l = [...desk.querySelectorAll("button, [tabindex]")].filter((e) => e.tabIndex >= 0 && !e.disabled && !e.closest("[inert]") && e.checkVisibility({ visibilityProperty: true })); if (here === l.at(-1) || !desk.contains(here)) { l[0].focus({ preventScroll: U.wide }); done(); } return; }
    if (k === "h") return help(); if (k === "m") return sound(); if (inBar || U.sending) return;
    if (U.line) { if (/^Arrow/.test(k)) { pull(k); done(); } return; }
    const c = U.open && U.E.call(U.open), crew = [...$("crew").children], marks = [...pins.values()];
    if (/^[1-8]$/.test(k)) { if (!$("crew").inert) choose(PEOPLE[k - 1].id); return done(); }
    if (k === "n") return numbers();
    if (c) {
      if (k === "s" && $("go")) return send(); if (k === "x") return $("clear") && !$("clear").disabled ? clear() : undefined;
      if (here?.getAttribute("role") === "radio" && /^Arrow/.test(k)) { const d = k === "ArrowDown" || k === "ArrowRight" ? 1 : -1, i = (Number(here.id.slice(5)) + d + 3) % 3; read(i); $("read-" + i).focus({ preventScroll: U.wide }); return done(); }
      if (crew.includes(here) && (k === "ArrowLeft" || k === "ArrowRight")) { step(crew, k === "ArrowRight" ? 1 : -1); return done(); }
      if (k === "ArrowLeft" || k === "ArrowRight") { turn(k === "ArrowRight" ? 1 : -1); return done(); }
      if (U.wide && c.state === "rings" && (k === "ArrowDown" || k === "ArrowUp")) { if (crew.includes(here)) $("read-" + (c.reading ?? 0)).focus({ preventScroll: true }); else if (k === "ArrowDown" && !here?.closest("#call")) $("read-" + (c.reading ?? 0)).focus({ preventScroll: true }); else crew[0].focus({ preventScroll: true }); return done(); }
      return;
    }
    if (k === "l" && U.phase !== "start") { if (U.sheet === "log") closeSheet(); else if (!U.sheet) openSheet("log"); return; } if (U.sheet) return;
    if (k === "f") return fast(); if (k === "c") { const w = U.E.waiting()[0]; if (w) openCall(w.id); else say("Nobody is waiting."); return; }
    const row = crew.includes(here) ? crew : marks.includes(here) ? marks : null;
    if (k === "ArrowLeft" || k === "ArrowRight") { if (row) step(row, k === "ArrowRight" ? 1 : -1); else (marks[0] ?? crew[0]).focus({ preventScroll: U.wide }); return done(); }
    if (U.wide && k === "ArrowDown") { crew[0].focus({ preventScroll: true }); return done(); } if (U.wide && k === "ArrowUp") { (marks[0] ?? $("fast")).focus({ preventScroll: true }); return done(); }
  });
  $("help").onclick = () => help(); $("sound").onclick = sound; $("fast").onclick = fast;
  $("log").onclick = () => { if (U.sheet === "log") closeSheet(); else if (!U.sheet && !U.open) openSheet("log"); };
  /* Under a card the map is only scenery. */
  addEventListener("resize", fit); document.addEventListener("visibilitychange", () => { last = 0; wake(); });

  /* ------------------------------------------------------------------ begin */
  $("glass").innerHTML = `<defs><linearGradient id="tube" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07191c"/><stop offset=".5" stop-color="#0b2427"/><stop offset=".78" stop-color="#112b2d"/><stop offset="1" stop-color="#08191c"/></linearGradient></defs><path d="${rim(48, 27, 1824, 1025)}" fill="url(#tube)" stroke="#06100f" stroke-width="5" stroke-linejoin="round"/>`;
  $("edge").innerHTML = `<g fill="none" stroke-width="5"><path d="${RIM}" stroke="#d83c38" opacity=".55" transform="translate(-2.5 -.5)"/><path d="${RIM}" stroke="#38d0c0" opacity=".45" transform="translate(2.5 .5)"/><path d="${RIM}" stroke="#c4ab90"/></g>`;
  $("clouds").innerHTML = CLOUDS.map((c) => c.svg).join(""); CLOUDS.forEach((c, i) => { c.e = $("clouds").children[i]; });
  makeCrew(); paintTop(); paintFoot(); fit(); say("18:00  Halcyon Bay is having supper."); openSheet("start");
  document.fonts?.ready.then(() => paint());

  window.CALLBOARD = { U, get E() { return U.E; }, hold() { U.held = true; }, go() { U.held = false; wake(); }, advance, openCall, closeCall, choose, read, turn, send, begin, openSheet, closeSheet, openFault, pull, numbers, fit, paint, get drawn() { return drawn; } };
})();
