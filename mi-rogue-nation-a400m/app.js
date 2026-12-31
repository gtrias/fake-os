/* LONGHAND: the page. It puts the rules of mission.js on the tablet, moves the camera, and draws only when something changes. */
"use strict";
(() => {
  const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 900px), (max-height: 420px)");
  const { NAMES, TABS, TAB_OF, FLOW_MARK, TOP, two } = MISSION, { MAIN, FRONT, AXIS, VIEWS } = SCENE;
  let M = MISSION.start(), S = M.S, above = false, last = "all", panel = "", held = false;
  const turn = { a: 0, b: 0 }, fly = { from: null, to: "", at: 0, t: 1 }, m = { t: 0, raf: 0, frames: 0, took: 0, full: false, front: false, detail: "", ringT: 0, ringFor: 0, swing: 1, scale: 1, seen: "", drawn: 0 };

  /* ---- which picture belongs to the moment ---- */
  const isRing = () => S.tab === "cargo";
  const lookOf = () => { const t = isRing() ? last : S.tab; if (t === "all") return S.stage === "down" ? "down" : "call"; return t === "hatch" ? (M.done("ramp") ? "door" : "ramp") : t; };
  const swing = () => 1 - (S.jacks[0] + S.jacks[1]) / 8;
  const FLIGHT = 700; // ms from one camera to the next; not measured in the film
  S.tab = "all";

  /* ---- controls ---- */
  const at = (x, y) => `--x:${x - 727};--y:${y - 380}`;
  const sq = (act, x, y, label, inside = "", more = "") => `<${act ? `button type="button" data-act="${act}"` : "div"} class="sq ${more}" data-key="${act || label}" style="${at(x, y)}"><i>${inside}</i><span>${label}</span></${act ? "button" : "div"}>`;
  const slide = (act, x, y, w, label, more = "") => `<label class="slide ${more}" style="${at(x, y)};--w:${w}">${label}<input type="range" min="0" max="${TOP}" step="1" data-act="${act}"></label>`;
  const GRID3 = [[901, 466], [986, 466], [1068, 466]], PINS_AT = [[962, 457], [1059, 457], [962, 497], [1059, 495], [962, 534], [1059, 533], [962, 573], [1059, 573]];
  const PANELS = {
    call: ["INCOMING CALL...ON THE CREW’S REQUEST", "HAYWAIN 62.../CALLING", () => `<div class="call" style="${at(742, 462)}"><dl><dt>FROM</dt><dd>CAPT. LENNOX ADDAIR, FLIGHT DECK</dd><dt>TROUBLE</dt><dd>REAR RAMP, HALF OPEN AND STUCK</dd><dt>LANDS AT</dt><dd>SALTERY POINT, IN TWELVE MINUTES</dd></dl><button type="button" class="go" data-act="answer">ANSWER</button></div>`],
    fuel: ["REMOTE CONTROL...LINK 22.11", "FUEL PUMPS.../ALLOWED", () => sq("", 752, 462, "ENGINE 3", "ENG 3<br>62%", "big") + sq("bypass", 752, 508, "BYPASS", "SHUT", "big") + sq("", 752, 557, "ON BOARD", "FUEL<br>7.4 T", "big") + slide("flow:0", 871, 463, 131, "FLOW CONTROL") + slide("flow:1", 871, 511, 131, "FLOW RATE") + slide("flow:2", 871, 562, 131, "BYPASS FLOW") + [0, 1, 2, 3, 4, 5].map((i) => sq("pump:" + i, i < 3 ? 1042 : 1106, [467, 518, 570][i % 3], `PUMP<br>#00${i + 1}`)).join("")],
    hyd: ["REMOTE CONTROL...LINK 233.25", "HYDRAULICS.../ENABLE", () => [0, 1, 2, 3].map((i) => sq("valve:" + i, [746, 834, 932, 1033][i], 455, `VALVE_${"ABCD"[i]}`)).join("") + [0, 1, 2].flatMap((i) => [0, 1].map((s) => slide(`line:${s}:${i}`, s ? 967 : 746, 490 + i * 36, 167, `${s ? "RIGHT" : "LEFT"} LINE ${i + 1}`, "right half"))).join("")],
    power: ["REMOTE CONTROL...LINK 33.190", "POWER BUS.../LOCKED", () => sq("ask", 752, 462, "ASK THE<small>CAPTAIN</small>", "", "big wide") + sq("", 752, 537, "POWER<small>TO RAMP</small>", "OFF", "big wide") + Array.from({ length: 12 }, (_, i) => sq("bus:" + i, GRID3[Math.floor(i / 4)][0], 466 + (i % 4) * 35.7, `BUS_${two(i + 1)}`)).join("")],
    ramp: ["REMOTE ACCESS RAMP.LINK 233.5", "", () => sq("jack:0", 750, 456, "LEFT JACK", "UP<br>0/4", "big") + sq("jack:1", 750, 520, "RIGHT JACK", "UP<br>0/4", "big") + Array.from({ length: 8 }, (_, i) => sq("", ...PINS_AT[i], `${i % 2 ? "R" : "L"}_STEP ${4 - (i >> 1)}`)).join("")],
    door: ["REMOTE ACCESS RAMP.LINK 233.5", "LATCH CONTROL.../ENABLE", () => sq("", 750, 456, "PINS HOME", "2/8", "big") + sq("", 750, 520, "RAMP", "UP", "big") + Array.from({ length: 8 }, (_, i) => sq("pin:" + i, ...PINS_AT[i], `PIN_${i + 1}`)).join("")],
    down: ["LINE CLOSED...BY THE CREW", "HAYWAIN 62.../DOWN SAFE", () => `<div class="call" style="${at(742, 462)}"><dl><dt>RAMP</dt><dd>SHUT, EIGHT PINS HOME</dd><dt>CARGO</dt><dd>MAGNET COLD, FOR THE SCANNER OF SALTERY POINT INFIRMARY</dd><dt>TIME</dt><dd id="took"></dd></dl><button type="button" class="go" data-act="again">AGAIN</button></div>`],
  };
  const tone = (key, t, inside, name) => { const e = $("keys").querySelector(`[data-key="${key}"]`); if (!e) return; if (e.dataset.tone !== t) e.dataset.tone = t; if (inside !== undefined && e.firstChild.innerHTML !== inside) e.firstChild.innerHTML = inside; if (name) e.setAttribute("aria-label", name); };
  const knob = (act, v, mark, text, off) => { const e = $("keys").querySelector(`input[data-act="${act}"]`); if (!e) return; if (+e.value !== v) e.value = v; e.style.setProperty("--m", mark); e.setAttribute("aria-valuetext", text); e.parentNode.classList.toggle("off", !!off); };
  const paint = (look) => {
    const fed = M.done("fuel"), pct = fed ? 100 : S.bypass ? 62 + Math.round(Math.max(0, S.flow[2] - 2) * 2.6) : S.pump3 ? 62 : 58;
    if (look === "fuel") {
      tone("ENGINE 3", fed ? "blue" : "red", `ENG 3<br>${pct}%`); tone("bypass", S.bypass ? "blue" : "", S.bypass ? "OPEN" : "SHUT", `Bypass, ${S.bypass ? "open" : "shut"}`); tone("ON BOARD", "", undefined);
      for (let i = 0; i < 6; i++) tone("pump:" + i, i === 2 ? (S.pump3 ? "red" : "") : i === 5 ? "blue" : "", undefined, `Pump ${i + 1}, ${i === 2 ? (S.pump3 ? "jammed" : "off") : "running"}`);
      S.flow.forEach((v, i) => knob("flow:" + i, v, FLOW_MARK[i], `${v}, mark at ${FLOW_MARK[i]}`, !fed && Math.abs(v - FLOW_MARK[i]) > 1));
    } else if (look === "hyd") {
      S.valves.forEach((v, i) => tone("valve:" + i, v ? "" : "red", undefined, `Valve ${"ABCD"[i]}, ${v ? "open" : "shut"}`)); S.lines.forEach((l, s) => l.forEach((v, i) => knob(`line:${s}:${i}`, v, s ? S.lines[0][i] : v, `${v}, the other side is at ${S.lines[1 - s][i]}`, v !== S.lines[1 - s][i] && s)));
    } else if (look === "power") {
      tone("ask", S.asked ? "blue" : "red", undefined, S.asked ? "Ask the captain again" : "Ask the captain"); const on = M.done("power"), p = $("keys").querySelectorAll(".sq.wide")[1]; p.dataset.tone = on ? "blue" : ""; p.firstChild.textContent = on ? "ON" : "OFF";
      S.bus.forEach((v, i) => { tone("bus:" + i, v ? (MISSION.CLOSE.includes(i) ? "blue" : "") : "red", undefined, `Breaker ${two(i + 1)}, ${v ? "closed" : "open"}`); });
    } else if (look === "ramp") {
      S.jacks.forEach((v, i) => tone("jack:" + i, M.done("power") ? "blue" : "", `UP<br>${v}/4`, `Raise the ${i ? "right" : "left"} jack, ${v} of 4`)); for (let i = 0; i < 8; i++) tone(`${i % 2 ? "R" : "L"}_STEP ${4 - (i >> 1)}`, S.jacks[i % 2] >= 4 - (i >> 1) ? "blue" : "");
    } else if (look === "door") {
      const n = S.pins.filter((p) => p === 2).length; tone("PINS HOME", n === 8 ? "cyan" : "grey", n + "/8"); tone("RAMP", "", n === 8 ? "SHUT" : "UP"); for (let i = 0; i < 8; i++) { const p = M.pin(i); tone("pin:" + i, ["", "grey", "cyan"][p], undefined, `Pin ${i + 1}, ${["waiting", "ready", "home"][p]}`); }
    } else if (look === "down") $("took").textContent = `${Math.floor(S.used / 60)} MIN ${two(Math.floor(S.used % 60))} S${S.rounds ? `, ${S.rounds} EXTRA ROUND${S.rounds > 1 ? "S" : ""}` : ""}`;
  };

  /* ---- windows, marks, steps ---- */
  const WIN = {
    call: ["HAYWAIN 62...<b>ASKS FOR HELP</b>", "plain", "WAITING FOR AN ANSWER"], down: ["HAYWAIN 62...<b>ON THE GROUND</b>", "plain", "ALL WELL"],
    fuel: ["<b>SYSTEM</b>...22.11: <b>FUEL PUMP 3</b>", "bar"], hyd: ["<b>HELD</b>...233.25: <b>RAMP LINES</b>", "alert", "NO PRESSURE: RAMP HELD"], power: ["<b>SYSTEM</b>.33.19: <b>POWER BUS</b>", "alert", "NOT WITHOUT A WORD: <em>ASK</em>"], ramp: ["SYSTEM/RAMP...233: BY INVITATION../", "bar"], door: ["SYSTEM/RAMP...233: BY INVITATION../", "plain", "LATCHING THE RAMP"],
  };
  const windows = (look) => {
    const [title, kind, words] = WIN[look], tab = look === "ramp" || look === "door" ? "hatch" : look, w = $("win1"), good = TABS.includes(tab) && (M.ready(tab) || look === "ramp"), bar = kind === "bar" || good || (look === "power" && S.asked); w.className = `win ${good ? "good" : bar ? "" : kind}`; w.querySelector("h3").innerHTML = title;
    const p = TABS.includes(tab) ? M.part(tab) : 0; w.querySelector(".body").innerHTML = bar && !(look === "door" && !good) ? `<span class="bar"><i style="transform:scaleX(${Math.max(.02, p)})"></i></span><span>STEP ${Math.round(p * 100)}%<b></b>CREW: YES<b></b>GROUND: READY</span><span>LINE 18 MS<b></b>CLEAR<b></b>${good && p === 1 ? "SYSTEM HANDED BACK" : "WORKING TOGETHER"}</span>` : `<strong>${words}</strong>`;
    $("log").innerHTML = ["LINE OPENED BY THE CREW", "HANDBOOK 62-B AT HAND", ...S.log].slice(-11).map((l) => `<li>${l}</li>`).join("");
    const d = { fuel: "HAYWAIN 62:<b>FUEL PUMP</b>...22", hyd: "HAYWAIN 62: <b>HYDRAULICS</b>", power: "HAYWAIN 62:<b>POWER BUS</b>" }[look]; $("win3").hidden = !d; if (d) { $("win3").querySelector("h3").innerHTML = d; $("detail").setAttribute("aria-label", { fuel: "A pump, and a plan of the left wing with its fuel lines", hyd: "A plan of both wings with the pressure lines", power: "A bench of switches" }[look]); }
    $("word").hidden = !(look === "power" && !S.asked); $("view-no").textContent = { call: "00", fuel: "01", hyd: "02", power: "03", ramp: "04", door: "05", down: "06" }[look] + "_(62)";
  };
  const wingAt = (x, u) => PLANE.wing(x, u, 1);
  const marksFor = (look) => {
    if (look === "fuel") return PLANE.ENGINES.map(([x, y, z], i) => ({ p: [x, y - .6, z - 3.2], to: i === 2 ? "pump:2" : "pump:" + i, name: `FEED: ENGINE ${i + 1}`, bad: i === 2 && !M.done("fuel"), status: i === 2 && !M.done("fuel") ? "STATUS LOW" : "STATUS OK" }));
    if (look === "hyd") return [[15.6, 2], [11.6, 1], [5.2, 0], [-6.4, 0], [-10.6, 1], [-14.6, 2]].map(([x, i]) => { const s = x > 0 ? 1 : 0, bad = !M.done("hyd") && S.lines[0][i] !== S.lines[1][i] && !!s; return { p: wingAt(x, x > 0 ? .93 : .97), to: `line:${s}:${i}`, name: `${s ? "RIGHT" : "LEFT"} LINE ${i + 1}`, bad, status: bad ? "STATUS UNEVEN" : "STATUS --/--" }; });
    if (look === "power") return [{ p: [1.3, -.5, 10.6], to: "ask", name: "POWER BUS", bad: !M.done("power"), status: M.done("power") ? "STATUS LIVE" : S.asked ? "STATUS ALLOWED" : "STATUS LOCKED" }];
    if (look === "ramp") return [{ p: [0, PLANE.body(-17)[2], -16.6], to: "jack:0", name: "REAR RAMP", bad: false, status: `STATUS ${S.jacks[0] + S.jacks[1]}/8` }];
    return [];
  };
  const HINT = { fuel: [[781, 184], [847, 180], [1062, 166], [1138, 167]], hyd: [[913, 104], [980, 104], [886, 145], [1045, 153], [1114, 159]], power: [[919, 201]], ramp: [[976, 188]], door: [[976, 188]] };
  const small = (x, y, c, r = 4) => `<path d="M${x - r - 3} ${y - r - 3}h${2 * r + 6}v${2 * r + 6}h${-2 * r - 6}ZM${x - r - 3} ${y}h3M${x + r} ${y}h3" fill="none" stroke="#b8c4ca" stroke-width=".6"/><path d="M${x - r} ${y - r}h${2 * r}v${2 * r}h${-2 * r}Z" fill="${c}"/>`;
  const dials = (look) => {
    const xs = [824, 868.5, 913.5, 957, 1005.5, 1046.5];
    $("dials").innerHTML = `<path d="M789 242 813 254.5H1073L1096 242" fill="none" stroke="#0a62a4" stroke-width="1.5"/>${xs.map((x, i) => `<path d="M${x - 1} 240.5v11" stroke="#0a62a4" stroke-width="1.6"/><path d="M${x + 4} 241.5h9v4h-9Z" fill="#0d3c60"/><path d="M${x + 14} 241h7v7h-7ZM${x + 14} 241l7 7m0-7-7 7" fill="none" stroke="#1d4a6c" stroke-width=".6"/><path d="M${x + 24} 242.5h4M${x + 24} 245.5h4" stroke="#ddd" stroke-width="1.2"/><circle cx="${x}" cy="277" r="12" fill="none" stroke="#0d3c60" stroke-width=".9"/><path d="M${x - 12} 265 ${x + 13} 289" stroke="#aaa" stroke-width=".7"/><path d="M${x + 1} 275 ${x + 7} 264" stroke="#777" stroke-width=".7" stroke-dasharray="1.6 1"/><path d="M${x + 6} 261h6M${x + (i % 2 ? 2 : 14)} ${i % 2 ? 289 : 275}h${i % 2 ? 7 : 2}" stroke="#ccc" stroke-width="1.3"/>`).join("")}${[786, 1093.5].map((x) => `<circle cx="${x}" cy="269" r="9.5" fill="none" stroke="#0d3c60" stroke-width=".9"/><path d="M${x - 9} 262 ${x + 9} 277M${x + 11} 265h2" stroke="#aaa" stroke-width=".7"/>`).join("")}${(HINT[look] || []).map(([x, y], i) => small(x, y, look === "fuel" && i === 1 && !M.done("fuel") ? "#f00010" : "#f8c000", 3.2)).join("")}`;
  };
  const steps = () => {
    const ok = TABS.map((t) => M.ready(t)), y = [440, 461, 510, 541, 564], b = ["#0a62a4", "#0a62a4"], n = ["FUEL", "HYDR", "POWR", "RAMP", "RING"];
    $("steps").setAttribute("aria-label", `${ok.filter(Boolean).length} of 5 systems done`);
    $("steps").innerHTML = `<path d="M71 432V607M71 443H91M71 457H91M104 460V511H78M113.5 460V541H78M93 566H113" fill="none" stroke="${b[0]}" stroke-width="1.1"/><path d="M113 556v20" stroke="#0a3a60" stroke-width="1" stroke-dasharray="4 2"/><path d="M91 438h43v23H91Z" fill="#000" stroke="#0a4a7a"/><path d="M93 440h39v19H93Z" fill="${ok.every(Boolean) ? "#0a8a9a" : "#0a62a4"}"/><g font-family="Hand" font-weight="700" fill="#fff" text-anchor="middle"><text x="112.5" y="448" font-size="7.6">CREW</text><text x="112.5" y="456" font-size="7.2">#62</text></g>${n.map((t, i) => { const now = TAB_OF[S.stage] === TABS[i], c = ok[i] ? "#90f0f0" : now ? "#fff" : "#8a8a8a"; return `<text x="38" y="${y[i] + 2}" font-family="Hand" font-weight="${now || ok[i] ? 700 : 400}" font-size="6.6" fill="${c}">${t}</text><text x="38" y="${y[i] + 8.4}" font-family="Hand" font-size="6" fill="${c}">${ok[i] ? "GOOD" : now ? "NOW" : "WAIT"}</text><path d="M59 ${y[i] - 2.5}h8.5v9h-8.5Z${ok[i] ? "" : `m0 0l8.5 9m0-9l-8.5 9`}" fill="${ok[i] ? "#90f0f0" : "none"}" stroke="#0d4f84" stroke-width=".9"/>`; }).join("")}${[510, 541].map((q) => `<path d="M78 ${q - 5}h17v10h-17Z" fill="#000" stroke="#0a4a7a"/><path d="M80 ${q - 3}h13v6h-13Z" fill="#0d3c60"/>`).join("")}<path d="M82 570l8-8M84.5 570.5l6-6M82 566l5-5" stroke="#5a5a5a" stroke-width="1.6"/>${[466, 479, 538, 557].map((q) => `<path d="M118 ${q - 1.5}h3v3h-3Z" fill="#fff"/><path d="M123 ${q}h6" stroke="#aaa" stroke-width="1.6"/>`).join("")}`;
  };

  /* ---- everything that is text ---- */
  const status = () => {
    $("said").className = S.no ? "no" : ""; $("said").firstChild.textContent = S.who; $("said").lastChild.textContent = S.said; $("now").textContent = M.now(); clock();
  };
  const clock = () => { const c = S.stage === "down" ? 0 : Math.ceil(S.clock); $("clock").textContent = `${two(Math.floor(c / 60))}:${two(c % 60)}`; $("rounds").textContent = S.stage === "down" ? "on the ground" : S.rounds ? `round ${S.rounds + 1}` : ""; };
  const tabs = () => {
    const box = $("tabs"), due = TAB_OF[S.stage], idle = S.stage === "call" || S.stage === "down";
    if (!box.firstChild) box.innerHTML = TABS.map((t, i) => `<button type="button" role="tab" data-act="tab:${t}" aria-controls="${t === "cargo" ? "ring" : "control"}"><span><small>${["22.11", "233.25", "33.190", "233.5", "4.2 K"][i]}</small>${NAMES[t].replace(" ", "<br>").replace("HYDRAULICS", "HYDRAULIC<br>LINES")}</span></button>`).join("");
    const on = isRing() ? "cargo" : S.tab; [...box.children].forEach((b, i) => { const t = TABS[i]; b.disabled = idle; b.setAttribute("aria-selected", t === on); b.tabIndex = t === on || (on === "all" && !i) ? 0 : -1; b.className = `${M.ready(t) ? "done" : ""} ${due === t && t !== on ? "due" : ""}`; b.setAttribute("aria-label", `${i + 1}. ${NAMES[t].toLowerCase()}${M.ready(t) ? ", done" : due === t ? ", needed now" : ""}`); });
  };
  const ring = () => {
    const V = above ? "top" : "side", T = above ? RING.TOP : RING.SIDE, c = narrow.matches ? T.crop : [0, 0, 1200, 675], box = $("gates"); $("ring").className = `tablet ${above ? "over" : ""}`; $("ring").style.setProperty("--u", narrow.matches ? `calc(100vw / ${c[2]})` : "");
    if (!box.firstChild) box.innerHTML = [0, 1, 2, 3, 4, 5].map((i) => `<button type="button" data-act="gate:${i}"><b aria-hidden="true">${i + 1}</b></button>`).join("");
    [...box.children].forEach((b, i) => { b.style.setProperty("--x", RING.GATES[V][i][0] - c[0]); b.style.setProperty("--y", RING.GATES[V][i][1] - c[1]); b.setAttribute("aria-label", `Valve ${i + 1}, ${S.gates.includes(i) ? "open" : "closed"}, across from valve ${M.across(i) + 1}`); });
    $("turn").firstChild.textContent = above ? "SEE IT FROM THE SIDE" : "SEE IT FROM ABOVE"; $("clear").hidden = !(S.stage === "ring" && S.gates.length === 6); $("hoop").setAttribute("aria-label", `The cold ring ${above ? "from above" : "from the side"}: ${S.gates.length} of 6 valves open`);
    $("rates").innerHTML = RING.RATE.map((r, i) => `<li>VALVE ${i + 1}<b>${S.gates.includes(i) ? r : "00"}</b>L/MIN</li>`).join("");
  };
  /* Everything again after an answer. The focus stays, or goes to the next action when its control is gone. */
  const show = (move) => {
    const had = document.activeElement, act = had?.dataset?.act, inside = $("room").contains(had), look = lookOf(), r = isRing(); $("craft").hidden = r; $("ring").hidden = !r; $("craft").dataset.look = look; $("tab-craft").setAttribute("aria-selected", !r); $("tab-ring").setAttribute("aria-selected", r);
    if (panel !== look) { panel = look; const [head, title, keys] = PANELS[look]; $("head").textContent = head; $("title").textContent = title; $("keys").innerHTML = keys(); cascade(); }
    if (look === "power") { $("title").textContent = M.done("power") ? "POWER BUS.../LIVE" : S.asked ? "POWER BUS.../ALLOWED" : "POWER BUS.../LOCKED"; $("title").className = S.asked ? "" : "alert"; } else $("title").className = "";
    tabs(); paint(look); windows(look); dials(look); steps(); if (r) ring(); status();
    if (move || (inside && (!had.isConnected || had.offsetParent === null) && had !== $("room"))) focus(M.next()); else if (act && !had.isConnected) focus(act);
    aim(look); draw();
  };
  const focus = (id) => { const e = [...document.querySelectorAll(`#room [data-act="${id}"]`)].find((x) => x.offsetParent !== null && !x.disabled) || $("room"); e.focus({ preventScroll: true }); if (e !== $("room")) e.scrollIntoView({ block: "nearest" }); };
  const cascade = () => { if (calm.matches) return; ["win1", "win2", "win3"].forEach((id, i) => { const w = $(id); w.classList.add("off"); setTimeout(() => w.classList.remove("off"), 60 + i * 150); }); };

  /* ---- answers ---- */
  const act = (id, v) => {
    if (id === "again") { M = MISSION.start(); S = M.S; S.tab = last = "all"; above = false; m.swing = 1; show(true); return true; }
    const before = S.stage, tab = S.tab, ok = M.act(id, v); if (S.tab !== "cargo") last = S.tab; if (id === "clear" && ok) S.tab = last = "all";
    if (id.startsWith("gate") && ok) m.ringFor = 2.4; // the cold runs for a while, then the picture rests
    sound(S.stage !== before ? "done" : ok ? "ok" : "no"); show(S.stage !== before || (id.startsWith("gate") && S.gates.length === 6 && ok)); if (tab !== S.tab && id.startsWith("tab:") && isRing()) focus(TAB_OF[S.stage] === "cargo" ? M.next() : "gate:0"); return ok;
  };
  const toTab = (t) => { if (S.stage === "call" || S.stage === "down") { S.tab = t === "cargo" ? t : last; show(); } else if (S.tab !== t) act("tab:" + t); };
  const toCraft = () => { if (!isRing()) return; S.tab = last; show(); if (document.activeElement === document.body) focus(M.next()); };

  /* ---- pictures ---- */
  const camera = () => { const to = VIEWS[fly.to], c = fly.t < 1 ? XRAY.between(fly.from, to, 1 - (1 - fly.t) ** 3) : to; return XRAY.orbit(c, turn.a, turn.b, fly.to === "door" || fly.to === "ramp" ? [0, 0, -12] : [0, 0, -4]); };
  const aim = (look) => { if (fly.to === look) return; const from = fly.to ? camera() : null; fly.from = from; fly.to = look; fly.t = !from || calm.matches ? 1 : 0; fly.at = performance.now(); turn.a = turn.b = 0; m.full = false; };
  const moving = () => fly.t < 1 || held || Math.abs(m.swing - swing()) > .002;
  const size = (c, w, h, dpr) => { const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr)); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; return true; } return false; };
  const large = (quick) => {
    const c = $("large"), r = $("view").getBoundingClientRect(); if (!r.width) return;
    /* The same picture is not drawn twice: most answers change only the panel. */
    const id = [fly.to, turn.a, turn.b, m.swing, fly.to === "door" && S.pins, r.width, r.height, devicePixelRatio, m.scale].join(); if (!quick && id === m.seen) { marks(XRAY.lens(camera(), AXIS, 1)); return; } m.seen = quick ? "" : id; m.drawn++;
    const dpr = Math.min(devicePixelRatio, 1500 / r.width) * (quick ? Math.min(m.scale, .8) : m.scale); size(c, r.width, r.height, dpr);
    const k = c.width / MAIN.w, cam = camera(), L = SCENE.main(c.getContext("2d"), { W: c.width, H: c.height, k, cam, look: fly.to, quick, swing: m.swing, pins: S.pins.map((p, i) => M.pin(i)) }); marks(XRAY.lens(cam, AXIS, 1), quick); return L;
  };
  let shown = "";
  const marks = (L, quick) => {
    const list = fly.t < 1 ? [] : marksFor(fly.to).map((q) => ({ ...q, at: L.point(q.p) })).filter((q) => q.at && q.at[0] > 14 && q.at[0] < MAIN.w - 14 && q.at[1] > 14 && q.at[1] < MAIN.h - 14).map((q) => ({ ...q, x: q.at[0] + MAIN.x, y: q.at[1] + MAIN.y }));
    const id = list.map((q) => [q.name, q.status, q.x.toFixed(1), q.y.toFixed(1)]).join(); if (id === shown) return; shown = id;
    $("marks").innerHTML = list.map((q) => `<button type="button" tabindex="-1" class="mark ${q.bad ? "bad" : ""} ${q.x > 480 ? "late" : ""}" data-to="${q.to}" style="left:calc(${q.x.toFixed(1)} * var(--u));top:calc(${q.y.toFixed(1)} * var(--u))" aria-label="${q.name}, ${q.status}"><svg viewBox="0 0 24 24"><path d="M.5 .5H23.5V23.5H.5ZM6 6H18V18H6ZM0 12H6M18 12H24M12 -4V6M12 18V24" fill="none" stroke="#e8eef2" stroke-width=".9"/><path d="M8 8h8v8H8Z" fill="${q.bad ? "#f00010" : "#f8c000"}"/></svg><span>${q.name}</span><small>${q.status}</small></button>`).join("");
    const wide = fly.to === "ramp", from = wide ? [265, 162] : [288, 156]; $("fan").innerHTML = quick ? "" : `<g fill="none" stroke="#a4a4a4" stroke-width="1" stroke-dasharray="9 6">${list.map((q) => { const d = Math.hypot(q.x - from[0], q.y - from[1]), t = 1 - 15 / d; return `<path d="M${from}L${(from[0] + (q.x - from[0]) * t).toFixed(1)} ${(from[1] + (q.y - from[1]) * t).toFixed(1)}"/>`; }).join("")}</g>`;
  };
  const side = () => {
    const c = $("ahead"), r = c.getBoundingClientRect(); if (r.width && size(c, r.width, r.height, Math.min(devicePixelRatio, 900 / r.width) * m.scale)) SCENE.front(c.getContext("2d"), { W: c.width, H: c.height, k: c.width / FRONT.w });
    const d = $("detail"), q = d.getBoundingClientRect(), shut = MISSION.CLOSE.filter((i) => S.bus[i]).length * 3; if (q.width) { const fresh = size(d, q.width, q.height, Math.min(devicePixelRatio, 900 / q.width) * m.scale), id = fly.to + shut; if (fresh || m.detail !== id) { m.detail = id; const g = d.getContext("2d"), W = d.width, H = d.height, k = W / 326; g.clearRect(0, 0, W, H); if (fly.to === "fuel") { SCENE.plan(g, { W, H, k, at: [271, 32], s: 10.75, kind: "fuel" }); SCENE.pump(g, { W, H, k, at: [52, 52], s: 24 }); } else if (fly.to === "hyd") SCENE.plan(g, { W, H, k, at: [162, 30], s: 7.4, kind: "hyd" }); else if (fly.to === "power") SCENE.bench(g, { W, H, k, shut }); } }
    const n = $("sums"), z = n.getBoundingClientRect(); if (z.width && size(n, z.width, z.height, devicePixelRatio)) { const g = n.getContext("2d"), k = n.width / 62; g.scale(k, k); g.font = "700 6px Hand"; g.textAlign = "right"; for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) { const v = Math.abs(Math.sin(i * 12.9 + j * 4.1) * 9000) | 0; g.fillStyle = j ? "#4c565c" : i % 4 === 2 ? "#6c767c" : "#e0e0e0"; g.fillText(String(v + 1000), 14 + j * 22, 8 + i * 8.4); } }
  };
  const hoop = () => { const c = $("hoop"), T = above ? RING.TOP : RING.SIDE, crop = narrow.matches ? T.crop : [0, 0, 1200, 675]; c.style.aspectRatio = `${crop[2]} / ${crop[3]}`; const r = c.getBoundingClientRect(); if (!r.width) return; size(c, r.width, r.width * crop[3] / crop[2], Math.min(devicePixelRatio, 1800 / r.width) * m.scale); RING.draw(c.getContext("2d"), { k: c.width / crop[2], view: above ? "top" : "side", gates: S.gates, t: m.ringT, x: crop[0], y: crop[1] }); };
  /* One picture. Quick ones while something moves, then a full one, then nothing. */
  let frozen = false, before = 0;
  const frame = (now) => {
    m.raf = 0; const dt = Math.min(.1, (now - before) / 1000 || 0); before = now; const t0 = performance.now(); m.frames++;
    if (isRing()) { if (m.ringFor > 0) { m.ringFor -= dt; m.ringT += dt; } hoop(); m.took = performance.now() - t0; adapt(); if (m.ringFor > 0 && !frozen && !calm.matches) draw(); return; }
    if (fly.t < 1) fly.t = Math.min(1, frozen ? 1 : (now - fly.at) / FLIGHT); const want = swing(); m.swing = calm.matches || frozen || Math.abs(want - m.swing) < .004 ? want : m.swing + (want - m.swing) * Math.min(1, dt * 7);
    if (moving()) { large(true); m.full = false; m.quick = performance.now() - t0; if (m.quick > 60 && m.scale > .5) m.scale *= .85; draw(); return; }
    large(false); m.took = performance.now() - t0; adapt(); m.full = true; side();
  };
  const adapt = () => { if (m.took > 400 && m.scale > .45) m.scale = Math.max(.45, m.scale * .6); };
  // Before the first show() there is no view to draw: the size of the room can be reported while the fonts still load.
  const draw = () => { if (!m.raf && fly.to) { if (!before || performance.now() - before > 200) before = performance.now(); m.raf = requestAnimationFrame(frame); } };

  /* ---- sound: a few own tones, off until asked for ---- */
  let audio = null; const TONES = { ok: [[880, 0, .05]], no: [[196, 0, .12], [174, .1, .16]], done: [[523, 0, .12], [659, .1, .12], [784, .2, .26]] };
  const sound = (kind) => { if (!audio) return; for (const [f, t, d] of TONES[kind]) { const o = audio.createOscillator(), g = audio.createGain(), s = audio.currentTime + t; o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.09, s + .008); g.gain.exponentialRampToValueAtTime(.0004, s + d); o.connect(g).connect(audio.destination); o.start(s); o.stop(s + d + .02); } };
  $("sound").onclick = () => { if (audio) { audio.close(); audio = null; } else audio = new AudioContext(); $("sound").setAttribute("aria-pressed", !!audio); sound("ok"); };

  /* ---- hands ---- */
  $("room").addEventListener("click", (e) => { const b = e.target.closest("[data-act], [data-to]"); if (!b || b.matches("input")) return; if (b.dataset.to) { focus(b.dataset.to); return; } act(b.dataset.act); });
  $("keys").addEventListener("change", (e) => { if (e.target.matches("input")) act(e.target.dataset.act, +e.target.value); });
  $("turn").onclick = () => { above = !above; show(); };
  $("tab-craft").onclick = toCraft; $("tab-ring").onclick = () => toTab("cargo");
  const spin = (a, b) => { turn.a = Math.max(-1.6, Math.min(1.6, turn.a + a)); turn.b = Math.max(-1, Math.min(1, turn.b + b)); m.full = false; draw(); };
  let drag = null; const view = $("view");
  view.addEventListener("pointerdown", (e) => { if (e.button) return; drag = [e.clientX, e.clientY]; view.setPointerCapture(e.pointerId); });
  view.addEventListener("pointermove", (e) => { if (!drag) return; const d = [e.clientX - drag[0], e.clientY - drag[1]]; if (!held && Math.hypot(...d) < 4) return; held = true; drag = [e.clientX, e.clientY]; spin(-d[0] * .005, -d[1] * .005); });
  for (const n of ["pointerup", "pointercancel"]) view.addEventListener(n, () => { drag = null; held = false; draw(); });
  view.addEventListener("dblclick", () => { turn.a = turn.b = 0; draw(); });
  view.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.1], ArrowDown: [0, .1] }[e.key]; if (d) { e.preventDefault(); spin(...d); } else if (e.key === "0") { turn.a = turn.b = 0; draw(); } });
  $("tabs").addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); if (e.repeat) return; const l = [...$("tabs").children]; l[(l.indexOf(document.activeElement) + d + l.length) % l.length].focus(); });
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const on = document.activeElement, idle = on === $("room") || on === document.body;
    if (e.key === "F1") { e.preventDefault(); toCraft(); } else if (e.key === "F2") { e.preventDefault(); toTab("cargo"); }
    else if (idle && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); focus(M.next()); if (S.stage === "call") act("answer"); }
    else if (idle && e.key === "Tab" && !e.shiftKey && on === document.body) { e.preventDefault(); focus(M.next()); }
    else if (/^[1-5]$/.test(e.key) && S.stage !== "call" && S.stage !== "down") { toTab(TABS[e.key - 1]); }
    else if (e.key.toLowerCase() === "v" && isRing()) $("turn").click();
  });

  /* ---- time ---- */
  const tick = (dt) => { const n = S.rounds; if (M.tick(dt)) { clock(); if (S.rounds !== n) { status(); windows(lookOf()); } } };
  let beat = performance.now(); setInterval(() => { const n = performance.now(), dt = Math.min(2, (n - beat) / 1000); beat = n; if (!frozen && !document.hidden) tick(dt); }, 250);
  new ResizeObserver(() => { m.detail = ""; m.full = false; if (isRing()) ring(); draw(); }).observe($("room"));
  calm.addEventListener("change", () => show()); narrow.addEventListener("change", () => { shown = ""; show(); });

  window.LONGHAND = {
    get M() { return M; }, get S() { return S; }, m, fly, turn, act, show, ready: false, moving, look: lookOf,
    freeze() { frozen = true; }, skip(s) { for (; s > 0; s -= .25) tick(Math.min(.25, s)); }, above(v) { above = v; show(); },
    /* Draw the last picture now, without the way to it. */
    settle() { cancelAnimationFrame(m.raf); m.raf = 0; fly.t = 1; m.swing = swing(); m.ringFor = 0; if (isRing()) hoop(); else { const t = performance.now(); large(false); m.took = performance.now() - t; side(); } $("craft").classList.add("still"); for (const w of document.querySelectorAll(".win")) w.classList.remove("off"); },
  };
  document.fonts.load("400 16px Hand").then(() => document.fonts.load("700 16px Hand")).catch(() => {}).finally(() => { show(); if (document.activeElement === document.body) $("room").focus({ preventScroll: true }); window.LONGHAND.ready = true; });
})();
