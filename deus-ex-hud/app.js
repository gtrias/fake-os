"use strict";
/* The display, the menus and the terminals of NERVI, over the rules (rules.js) and the place (world.js).
   Places are pixels of the 640 x 480 frames; at(x, y, w, h) writes them. */
(() => {
  const { WORLD: W, RULES: R, TEXTS: X, ART: A } = window, { KINDS, IMPLANTS, PARTS, colour, T } = R;
  const $ = (id) => document.getElementById(id), stage = $("stage"), scene = $("scene"), win = $("win"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  const at = (x, y, w, h) => `style="--x:${x};--y:${y};--w:${w};--h:${h}"`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const under = (label, k) => { const i = label.toLowerCase().indexOf(k); return `${label.slice(0, i)}<u>${label[i]}</u>${label.slice(i + 1)}`; };
  const btn = (label, k, act, place, { off = false, more = "", cls = "btn" } = {}) => `<button type="button" class="${cls} at" ${place} data-do="${act}" data-key="${k}" ${off ? 'aria-disabled="true"' : ""} ${more}><span>${under(label, k)}</span></button>`;
  const model = W.build(A.picture);
  const THEMES = ["grey", "teal", "violet", "cyan"];
  let G, menu = null, chosen = null, slot = null, option = "hush", noted = 0, sel = 0, call = null, talks = [], clock = 0, target = null, goTo = null, theme = 0, frozen = false;
  let cams = [];

  /* ---- sound: own synthesis, off until asked for ---- */
  let audio = null, sound = false;
  function tone(list, type = "square", volume = .035) {
    if (!sound) return; audio ||= new AudioContext(); let t = audio.currentTime + .01;
    for (const [f, d, to = f] of list) { if (f) { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d); } t += d * .8; }
  }
  const SOUNDS = { message: () => tone([[1240, .05]], "sine"), open: () => tone([[420, .04], [640, .05]], "triangle"), close: () => tone([[640, .04], [420, .05]], "triangle"), right: () => tone([[660, .08], [990, .14]], "triangle"), wrong: () => tone([[190, .16], [150, .22]]), hurt: () => tone([[1800, .05, 300], [90, .25, 50]], "sawtooth", .06), alarm: () => tone([[880, .12], [660, .12], [880, .12], [660, .12]]), implant: (on) => tone([on ? [300, .14, 900] : [900, .14, 300]], "sine", .06), heal: () => tone([[520, .1], [780, .16]], "sine"), door: () => tone([[70, .9, 130]], "sawtooth", .05), thaw: () => tone([[240, .3, 1400]], "sine"), switch: () => tone([[340, .05]]), done: () => tone([[1175, .5], [880, .7]], "sine", .06), tone: (k) => { const i = "123456789*0#".indexOf(k); tone([[[697, 770, 852, 941][i / 3 | 0], .09]], "sine"); } };

  /* ---- the display ---- */
  const ticks = (() => { let d = "", l = ""; for (let i = 0; i <= 240; i++) { const x = i * 3, k = i % 10; d += `M${x + .5} 0V${k ? (k === 5 ? 6 : 4) : 8}`; if (!k) l += `<text x="${x + .5}" y="16">${["N", "NE", "E", "SE", "S", "SW", "W", "NW"][i / 10 % 8]}</text>`; } return `<svg viewBox="0 0 720 22"><path d="${d}"/>${l}</svg>`; })();
  $("vital").innerHTML = `${A.metal(63, 79, { studs: "rw" })}<div class="charge at" ${at(5.5, 10.5, 5, 55)}><i></i></div><span class="bio at" ${at(3.5, 67.5, 14, 6)}>BIO</span><div class="at" ${at(15, 6, 34, 68)}>${A.figure}</div>`;
  $("compass").innerHTML = `${A.metal(63, 22, { bar: 38, pipe: false, left: 22 })}<div class="strip at" ${at(4, 3, 54, 17)}>${ticks}</div><i class="needle at" ${at(31, 3, 2, 9)}></i>`;
  document.body.insertAdjacentHTML("afterbegin", A.defs); document.body.insertBefore(document.querySelector(".site-bar"), document.body.firstChild);
  const memo = {};                   /* touch the page only when something changed */
  const put = (key, value, f) => { if (memo[key] !== value) { memo[key] = value; f(value); } };
  const html = (id, value) => put(id, value, (v) => { $(id).innerHTML = v; });
  const strip = $("compass").querySelector(".strip svg"), charge = $("vital").querySelector(".charge i"), bio = $("vital").querySelector(".bio"), limbs = [...$("vital").querySelectorAll("[data-part]")];

  function display() {
    const deg = ((G.me.yaw * 180 / Math.PI) % 360 + 360) % 360, e = G.energy / 100;
    put("yaw", (deg * 2 / 3 + 240 - 27).toFixed(1), (v) => { strip.style.transform = `translateX(calc(${-v} * var(--u)))`; });
    put("charge", G.energy.toFixed(1), () => { charge.style.height = `${e * 100}%`; charge.style.background = bio.style.color = colour(e); $("vital").setAttribute("aria-label", `Charge ${Math.round(G.energy)} percent`); });
    for (const p of limbs) { const k = p.dataset.part; put(`part-${k}`, G.hit[k] ? "hit" : colour(G.health[k] / 100), (v) => { p.style.fill = v === "hit" ? "#fff" : v; p.classList.toggle("hit", v === "hit"); }); }
    const own = Object.keys(IMPLANTS).filter((k) => G.implants[k]);
    html("column", A.metal(37, own.length * 36 + 2, { bar: 20, left: 24 }) + own.map((k) => `<button type="button" class="implant" data-do="implant:${k}" aria-pressed="${G.implants[k].on}" aria-label="${IMPLANTS[k].name}">${A.IMPLANT[k]}<b>${IMPLANTS[k].key}</b></button>`).join(""));
    put("column-n", own.length, (n) => $("column").style.setProperty("--h", n * 36 + 2));
    belt(); notices(); reading(); keypad(); corners();
  }
  function belt() {
    html("belt", A.metal(524, 56, { bar: 95, left: 18, studs: "" }) + G.belt.map((id, i) => {
      if (!i) return ""; const it = G.item(id), k = it && KINDS[it.kind];
      return `<button type="button" class="cell" data-do="belt:${i}" aria-label="${i}: ${k ? k.name : "empty"}" ${it && G.held === id ? 'aria-pressed="true"' : ""}>${k ? A.ITEM[it.kind] : ""}<b>${i}</b>${k?.unit ? `<em>${k.unit}: ${it.count}</em>` : ""}<span>${k ? k.belt : ""}</span></button>`;
    }).join("") + `<button type="button" class="cell" data-do="belt:0" aria-label="0: pass ring">${A.ITEM.passes}<b>0</b><span>PASS RING</span></button>`);
  }
  function notices() {
    const busy = !!call;
    put("notice-on", !busy && G.messages.length > 0, (v) => { $("notice").hidden = !v; });
    if (!busy && G.messages.length) html("notice", A.metal(399, 57, { bar: 48, pipe: false }) + `<span class="sign at" ${at(14, 10, 32, 32)}>${A.ticket}</span><div class="lines">${G.messages.map((m) => `<p>${esc(m.text)}</p>`).join("")}</div>`);
    put("call-on", busy, (v) => { $("call").hidden = !v; });
    if (!busy) return;
    const shown = call.phase === "ring" ? "" : call.text.slice(0, Math.floor(call.n));
    if (call.phase === "ring") html("call", `${A.metal(401, 98, { bar: 48, studs: "lr" })}<span class="sign at" ${at(24, 14, 32, 32)}>${A.wave}</span><h2 class="who at" ${at(82, 5, 293, 12)}>A CALL FOR YOU...</h2>`);
    else {
      if (memo.call !== call.who) { html("call", call.who); $("call").innerHTML = `${A.metal(401, 98, { bar: 48, studs: "lr" })}<canvas class="face at" ${at(7, 14, 64, 64)} width="64" height="64" aria-hidden="true"></canvas><h2 class="who at" ${at(82, 5, 293, 12)}>${call.who}</h2><p class="speech at" ${at(82, 25, 296, 70)}></p>`; A.portrait($("call").querySelector("canvas")); memo.speech = ""; }
      put("speech", shown, (v) => { $("call").querySelector(".speech").textContent = v; });
      if (!calm.matches) put("face", Math.floor(call.n / 5), (k) => A.portrait($("call").querySelector("canvas"), k % 7));
    }
  }
  function reading() {
    const id = G.done && !call && !menu ? "end" : G.read;
    put("read-on", id, (v) => {
      $("read").hidden = !v; if (!v) return;
      const m = Math.floor(G.time / 60), s = String(Math.floor(G.time % 60)).padStart(2, "0");
      $("read").innerHTML = A.metal(464, 129, { bar: 50, pipe: false }) + (id === "end" ? `<h2>The route key is in your hand</h2><p>${m}:${s} in the depot. ${G.hurts ? `Hurt ${G.hurts} time${G.hurts > 1 ? "s" : ""}.` : "Not a scratch."} ${G.camera.on ? "The camera never slept." : "The camera slept through it."}</p><p>Tram nine leaves at last.</p><p><button type="button" class="btn" data-do="again" data-key="p"><span><u>P</u>lay again</span></button></p>`
        : `<p>${esc(id === "slate" ? X.slate(G.code) : X[id])}</p><button type="button" class="shut" data-do="unread" aria-label="Close">×</button>`);
      if (id === "end") $("read").querySelector("button").focus({ preventScroll: true });
    });
  }
  function keypad() {
    put("pad-on", !!G.pad, (v) => {
      stage.toggleAttribute("data-pad", v);
      $("pad").hidden = !v; if (!v) { memo.led = undefined; if ($("pad").contains(document.activeElement)) scene.focus({ preventScroll: true }); return; }
      $("pad").innerHTML = `${A.metal(97, 148, { bar: 46, pipe: false })}<output class="led at" ${at(10, 11, 77, 14)}></output>` + [..."123456789*0#"].map((k, i) => `<button type="button" class="digit at" ${at(10 + i % 3 * 26, 28 + (i / 3 | 0) * 28, 25, 27)} data-do="digit:${k}" aria-label="${{ "*": "clear", "#": "enter" }[k] || k}">${k}</button>`).join("");
      $("pad").querySelector(".digit").focus({ preventScroll: true });
    });
    if (G.pad) put("led", G.pad.result || "*".repeat(G.pad.typed.length) || "- - - -", (v) => { const o = $("pad").querySelector("output"); o.textContent = G.pad.result ? `~~${v}~~` : v; o.dataset.tone = G.pad.result || (G.pad.typed ? "typed" : ""); });
  }
  function corners() {
    const c = $("corners"), box = target && !G.pad && !G.read && !menu && !G.term && !G.done && !document.hidden ? W.bounds(G.me, target.box, scene.width, scene.height, frame.f) : null;
    put("corners-on", !!box, (v) => { c.hidden = !v; }); if (!box) return;
    const w = scene.width, h = scene.height, k = 100 / w, q = 100 / h, pad = 7, low = h * (stage.clientWidth < 560 ? .72 : .85), size = w * .11;
    /* what is out of the picture, such as a slate on a desk below, is held at its edge */
    const x0 = Math.max(4, Math.min(w - 4 - size, box.x0 - pad)), y0 = Math.max(4, Math.min(low - size * .7, box.y0 - pad)), x1 = Math.max(x0 + Math.min(size, box.x1 - box.x0 + pad * 2), Math.min(w - 4, box.x1 + pad)), y1 = Math.max(y0 + Math.min(size * .7, box.y1 - box.y0 + pad * 2), Math.min(low, box.y1 + pad));
    c.style.cssText = `left:${x0 * k}%;top:${y0 * q}%;width:${(x1 - x0) * k}%;height:${(y1 - y0) * q}%`;
    let label = target.label; if (target.id === "door") label += "\nLocked"; if (target.id === "locker") label += "\nJammed"; if (G.splice && target.id === "keypad") label += `\nSplicing ${Math.ceil(G.splice)}`;
    put("label", label, (v) => { c.lastElementChild.textContent = v; });
  }

  /* ---- menus: they stop the clock ---- */
  const TABS = [["bag", "Inventory", "i"], ["health", "Health", "h"], ["implants", "Implants", "m"], ["goals", "Goals/Notes", "g"], ["talks", "Talks", "t"], ["logs", "Logs", "l"]];
  const plate = (place, inner, cls = "", m = {}) => { const [, w, h] = /--w:([\d.]+);--h:([\d.]+)/.exec(place); return `<section class="panel at ${cls}" ${place}>${A.metal(+w, +h, m)}${inner}</section>`; };
  const title = (text, w = 120) => `<h2 class="title at" ${at(5, 3, w, 17)}><span>${text}</span></h2>`;
  const about = (head, body, foot = "", h = 256, w = 258) => `<h3 class="well at" ${at(9, 8, w - 18, 18)}>${head}</h3><div class="well text at" ${at(9, 28, w - 18, h - 59)} tabindex="0">${body}</div><p class="well at" ${at(9, h - 28, w - 18, 17)}>${foot}</p>`;
  const copy = (s) => esc(s).split("\n\n").map((p) => `<p>${p}</p>`).join("");
  const bar = (p, text, place) => `<span class="gauge at" ${place}><i style="width:${p * 100}%;background:${p > .6 ? "#107113" : `color-mix(in srgb, ${colour(p)} 55%, #000)`}"></i><b>${text}</b></span>`;
  const MENUS = {
    bag() {
      const it = G.item(chosen), k = it && KINDS[it.kind], belted = (id) => { const n = G.belt.indexOf(id); return n > 0 ? `<b>${n}</b>` : ""; };
      const cells = G.bag.map((o) => { const q = KINDS[o.kind]; return `<button type="button" class="thing at" ${at(o.x * 53, o.y * 53, q.w * 53 + 1, q.h * 53 + 1)} data-do="choose:${o.id}" data-item="${o.id}" aria-pressed="${o.id === chosen}" aria-label="${q.name}${q.unit ? `, ${o.count}` : ""}">${A.ITEM[o.kind]}${belted(o.id)}${q.unit ? `<em>${q.unit}: ${o.count}</em>` : ""}</button>`; }).join("");
      return plate(at(31, 41, 309, 362), `${title("Inventory")}<span class="h at" ${at(140, 5, 68, 14)} data-align="right">Tokens</span><span class="well h at" ${at(223, 4, 54, 16)} data-align="right">${G.tokens}</span>
        <div class="grid at" ${at(12, 21, 266, 319)} id="grid">${cells}</div>${btn(it && G.held === it.id ? "Put away" : "Equip", it && G.held === it.id ? "p" : "e", "equip", at(11, 342, 60, 16), { off: !it })}${btn("Use", "u", "use", at(72, 342, 47, 16), { off: !it || it.kind === "jack" })}${btn("Drop", "d", "drop", at(120, 342, 53, 16), { off: !it })}${btn("To belt", "b", "tobelt", at(174, 342, 103, 16), { off: !it })}`, "bag", { studs: "r" })
        + plate(at(360, 49, 258, 261), about(k ? k.name : "", k ? copy(k.text) : "", "", 261), "info", { studs: "l" })
        + plate(at(360, 321, 258, 70), `<div class="well at duo" ${at(9, 6, 240, 58)}><span class="big">${A.ITEM.passes}<em>Passes: ${G.passes.length}</em></span><p>${G.passes.length ? esc(G.passes.join(", ")) : "The ring is empty."}</p><span class="big">${A.ITEM.tokens}<em>Tokens</em></span><p>Two buy an evening paper.</p></div>`, "extra");
    },
    health() {
      const place = { head: [221, 34], torso: [31, 48], rightArm: [21, 250], leftArm: [233, 250], rightLeg: [27, 351], leftLeg: [225, 351] }, m = G.has("mender");
      const lines = "M100 72H124V104H140M221 60H176M90 271H112V206M233 271H212V206M96 372H122V300M225 372H204V300";
      return plate(at(24, 34, 323, 432), `${title("Health", 126)}<div class="deep at" ${at(16, 22, 294, 386)}></div><svg class="wires at" ${at(0, 0, 323, 432)} viewBox="0 0 323 432" aria-hidden="true"><path d="${lines}"/></svg><div class="at" ${at(81, 46, 164, 339)}>${A.muscle}</div>
        ${Object.keys(PARTS).map((p) => { const [x, y] = place[p], v = Math.round(G.health[p]), key = { head: "h", torso: "t", rightArm: "r", leftArm: "l", rightLeg: "i", leftLeg: "e" }[p]; return `<div class="part at" ${at(x, y, 70, 38)}><span class="t">${PARTS[p]}</span>${bar(v / 100, `${v} / 100`, at(0, 11, 69, 12))}<button type="button" class="btn at" ${at(0, 24, 68, 14)} data-do="mend:${p}" aria-label="Mend ${PARTS[p]}" ${!m || v >= 100 ? 'aria-disabled="true"' : ""} data-key="${key}x"><span>Mend</span></button></div>`; }).join("")}${btn("Mend all", "a", "mendall", at(16, 411, 72, 16), { off: !m || Object.values(G.health).every((v) => v >= 100) })}`, "body", { studs: "l" })
        + plate(at(362, 47, 260, 280), about("", "", "", 280, 260), "info", { studs: "l" })
        + plate(at(362, 335, 260, 71), `<div class="well at duo one" ${at(9, 6, 242, 59)}><span class="big">${A.ITEM.mender}<em>Count: ${m ? m.count : 0}</em></span><p>Press Mend under the part that hurts. One mender gives it back 30.</p></div>`, "extra");
    },
    implants() {
      const places = { cranial: [58, 27, "Brain"], eyes: [212, 27, "Eyes"], arms: [19, 103, "Arms"], under: [19, 187, "Skin"], under2: [19, 258, ""], torso: [248, 109, "Torso"], torso2: [248, 181, ""], torso3: [248, 252, ""], legs: [248, 325, "Legs"] };
      const spots = "M112 40H140V52H150M212 40H176V52H166M73 116H110M110 98H136V132H110ZM73 200H92M84 188H106V216H84ZM73 270H104V224H112M248 122H190M164 88H190V138H164ZM248 194H200M200 168H218V204H200ZM248 338H208M170 204H200V300H170Z";
      const mini = (id, act) => { const a = G.implants[id], i = IMPLANTS[id]; return `<button type="button" class="slotted" data-do="${act}:${id}" aria-pressed="${slot === id}" data-on="${!!a?.on}" aria-label="${i.name}, ${i.key}">${A.IMPLANT[id]}<b>${i.key}</b></button>`; };
      const box = Object.entries(places).map(([k, [x, y, name]]) => { const id = Object.keys(IMPLANTS).find((q) => IMPLANTS[q].slot === k && G.implants[q]); return `<div class="slot at" ${at(x, y, 54, 72)}><span class="t">${name}</span>${id ? mini(id, "slot") : '<i class="slotted"></i>'}<i class="step">${id ? `<b></b>${G.implants[id].step > 1 ? "<b></b>" : ""}` : ""}</i></div>`; }).join("");
      const s = slot && G.implants[slot] ? slot : null, c = G.has("cell"), i = IMPLANTS[G.capsule ? option : s];
      const right = G.capsule
        ? plate(at(363, 41, 258, 256), `<h3 class="well at" ${at(9, 8, 240, 18)}>Implants to choose from</h3><div class="well at choice" ${at(9, 27, 240, 38)}><span class="pill">${A.ITEM.capsule}</span><p>In the capsule:<br>${IMPLANTS.hush.name}<br>${IMPLANTS.stride.name}</p>${["hush", "stride"].map((id) => `<button type="button" class="slotted" data-do="option:${id}" aria-pressed="${option === id}" aria-label="${IMPLANTS[id].name}">${A.IMPLANT[id]}</button>`).join("")}</div><div class="well text at" ${at(9, 67, 240, 162)} tabindex="0"><h3>${i.name}</h3>${copy(i.text)}</div>${btn("Fit it", "f", "install", at(9, 233, 80, 16))}`, "info", { studs: "l" })
        : plate(at(363, 41, 258, 256), about(i ? i.name : "", i ? copy(i.text) : "", i ? `${G.implants[s].on ? "On" : "Off"}. Step ${G.implants[s].step === 1 ? "one" : "two"}.` : ""), "info", { studs: "l" });
      return plate(at(24, 36, 321, 429), `${title("Implants", 150)}<div class="deep at" ${at(10, 21, 301, 386)}></div><div class="at" ${at(80, 44, 164, 339)}>${A.inside}</div><svg class="wires at" ${at(0, 0, 321, 429)} viewBox="0 0 321 429" aria-hidden="true"><path d="${spots}"/></svg>${box}
        <div class="slot basic at" ${at(19, 328, 160, 72)}><span class="t">Always there</span><i class="slotted" data-on="green">${A.IMPLANT.course}</i>${mini("lamp", "slot")}<i class="slotted" data-on="green">${A.IMPLANT.line}</i><i class="step"><b></b><b></b><b></b></i></div>
        ${btn(s && G.implants[s].on ? "Switch off" : "Activate", s && G.implants[s].on ? "w" : "a", "activate", at(17, 410, 82, 15), { off: !s })}${btn("Upgrade", "u", "upgrade", at(101, 410, 66, 15), { off: !s || !G.tuner || G.implants[s].step > 1 })}`, "body", { studs: "l" })
        + right + plate(at(363, 303, 258, 144), `<div class="well at duo one" ${at(8, 7, 242, 53)}><span class="big">${A.ITEM.tuner}<em>Count: ${G.tuner}</em></span><p>A tuner takes the chosen implant to step two.</p></div><div class="well at duo one" ${at(8, 62, 242, 53)}><span class="big">${A.ITEM.cell}<em>Count: ${c ? c.count : 0}</em></span><p>A cell gives back 25 of charge. A lamp left on uses it up.</p></div>${btn("Use cell", "c", "charge", at(8, 121, 72, 16), { off: !c || G.energy >= 100 })}${bar(G.energy / 100, `${Math.round(G.energy)}%`, at(107, 121, 142, 15))}`, "extra");
    },
    goals() {
      const list = (side) => { const g = G.goals.filter((q) => !!q.side === side); return g.length ? g.map((q) => `<li data-state="${q.done ? "done" : q.failed ? "failed" : ""}">${esc(q.text)}${q.done ? " <b>Done.</b>" : q.failed ? " <b>Not this time.</b>" : ""}</li>`).join("") : "<li>None</li>"; };
      return plate(at(15, 37, 603, 201), `${title("Goals", 110)}<div class="well at goals" ${at(14, 22, 576, 158)} tabindex="0"><h3>Main Goals</h3><ul>${list(false)}</ul><h3>Side Goals</h3><ul>${list(true)}</ul></div>`, "wide")
        + plate(at(15, 242, 603, 231), `${title("Notes", 110)}<div class="well at notes" ${at(14, 22, 576, 200)} tabindex="0">${G.notes.length ? G.notes.map((n) => `<article>${esc(n.id === "slate" ? X.slate(G.code) : X[n.id])}</article>`).join("") : "<p>Slates and handbooks you open are copied here.</p>"}</div>`, "wide");
    },
    talks: () => plate(at(15, 37, 603, 430), `${title("Talks", 110)}<div class="well at notes" ${at(14, 22, 576, 398)} tabindex="0">${talks.map((t) => `<article><b>${t.who}</b>\n${esc(t.text)}</article>`).join("") || "<p>Nobody has called yet.</p>"}</div>`, "wide"),
    logs: () => plate(at(15, 37, 603, 430), `${title("Logs", 110)}<div class="well at notes plain" ${at(14, 22, 576, 398)} tabindex="0">${G.log.map((t) => `<p>${esc(t)}</p>`).join("")}</div>`, "wide"),
  };

  /* ---- terminals ---- */
  const field = (name, place, type = "text", label = name) => `<input class="field at" ${place} name="${name}" type="${type}" aria-label="${label}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="16">`;
  const gray = (label, k, act, place, o = {}) => btn(label, k, act, place, { ...o, cls: "gray" });
  const terminal = (name, x, y, w, h, lines, inner, wide = 188, cls = "") => `<section class="term at ${cls}" ${at(x, y, w, h)}><h2 class="tab at" ${at(-10, -23, wide + 45, 23)}><span style="--w:${wide}">${A.bell}${esc(name)}</span></h2><i class="flange at" ${at(-10, -4, 12, 56)}></i><div class="case at" ${at(0, 0, w, h)}><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${lines}"/></svg></div>${inner}</section>`;
  const path = (place) => `<p class="path at" ${place}>${X.path(G.term.id, G.term.screen)}</p>`;
  const SCREENS = {
    login() {
      const s = `<p class="state at" ${at(5, 95, 331, 28)} role="alert">${G.term.status}</p>`;
      if (G.term.id === "cash") return terminal("Salobre Fare Bank", 172, 139, 304, 232, "M6 6H42V2M6 6V60H272V6H42M272 60H6V100H272V60M6 100H90L95 96H280V166M6 166V160M40 166V160H6", `<form data-form="login"><p class="big-note at" ${at(8, 18, 262, 40)}>Every token here was somebody's ride</p><p class="big-note at" ${at(8, 72, 262, 16)}>Your account and pin, please</p><label class="h at" ${at(9, 111, 100, 14)}>Account:</label>${field("user", at(130, 107, 144, 20), "text", "Account")}<label class="h at" ${at(9, 141, 100, 14)}>Pin:</label>${field("pass", at(130, 137, 144, 20), "text", "Pin")}<p class="state at" ${at(5, 170, 291, 29)} role="alert">${G.term.status}</p>${path(at(5, 203, 291, 17))}<button class="gray at" ${at(136, 233, 82, 18)}><span>Log in</span></button>${gray("Cancel", "c", "leave", at(221, 233, 82, 18))}</form>`, 220, "cash");
      return terminal(`Welcome to ${X.owner[G.term.id]}`, 153, 165, 343, 151, "M0 8H72V0M78 0V11H98V85M78 11H57L52 16H4V73H36L38 76H84V85M99 0V15H343M200 0V8H343M0 85H294L307 72H340V56H343M119 85V95M121 85V95M0 120H4M0 134H4M53 146V151M160 146V151M162 150H320", `<form data-form="login"><label class="h at" ${at(9, 23, 80, 14)}>User Name</label>${field("user", at(105, 19, 144, 20), "text", "User name")}<label class="h at" ${at(9, 56, 80, 14)}>Password</label>${field("pass", at(105, 53, 144, 20), "text", "Password")}<span class="crest at" ${at(275, 4, 63, 63)}>${A.crest}</span>${s}${path(at(5, 129, 331, 17))}<button class="gray at" ${at(177, 152, 80, 19)}><span>Log in</span></button>${gray("Cancel", "c", "leave", at(262, 152, 80, 19))}</form>`, G.term.id === "desk" ? 224 : 200);
    },
    desk() {
      const m = X.mail[sel];
      return terminal("Mail", 127, 35, 394, 411, "M9 100H385M9 377H385", `<span class="col at" ${at(9, 4, 121, 16)}>From</span><span class="col at" ${at(131, 4, 188, 16)}>Subject</span><div class="list at" ${at(9, 21, 376, 76)}>${X.mail.map((q, i) => `<button type="button" data-do="sel:${i}" aria-pressed="${i === sel}"><span>${q.from}</span><span>${q.subject}</span></button>`).join("")}</div><div class="sheet at" ${at(9, 102, 376, 32)}><p><b>From:</b> ${m.from}<b class="to">To:</b> ${m.to}</p><p><b>Subj:</b> ${m.subject}</p></div><div class="sheet text at" ${at(9, 135, 376, 242)} tabindex="0">${copy(m.body)}</div>${path(at(9, 380, 376, 17))}${gray("Log out", "l", "leave", at(313, 412, 81, 19))}`, 168, "tall");
    },
    news() {
      const m = X.news[sel];
      return terminal("News Post", 126, 36, 395, 411, "M8 137H386M8 377H386", `<p class="h at" ${at(10, 5, 300, 12)}>Choose a story to read it:</p><div class="list one at" ${at(8, 19, 378, 117)}>${X.news.map((q, i) => `<button type="button" data-do="sel:${i}" aria-pressed="${i === sel}"><span>${q.title}</span></button>`).join("")}</div><div class="sheet text at" ${at(8, 140, 378, 236)} tabindex="0"><p>${m.title}</p>${copy(m.body)}</div>${path(at(8, 379, 378, 17))}${gray("Log out", "l", "leave", at(313, 412, 81, 19))}`, 168, "tall");
    },
    panel() {
      const c = G.camera, on = sel === 0, rows = [["Camera Status", "c", "cam", c.on ? "On" : "Asleep", on], ["Door Access", "a", "", "By keypad", false], ["Door Status", "d", "", G.door.open ? "Open" : "Locked", false], ["Arc Status", "r", "arc", c.arc ? "Strangers" : "Nobody", on]];
      const names = ["Passage", "Hall", "Strongroom"];
      return terminal("Watch", 14, 23, 621, 435, "M0 8H282V0M297 0V186H290V8H297M297 173H410V95H440M440 95V174H410M440 128H621M560 100V148H621M0 174H300M0 398H621M40 427H158V435M330 427V435M410 422V435", `<span class="h at" ${at(12, 9, 200, 14)}>What this camera does</span>${rows.map(([l, k, act, v, ok], i) => gray(l, k, act, at(12, 30 + i * 34, 146, 20), { off: !ok, more: 'data-side="left"' }) + `<output class="field at" ${at(166, 31 + i * 34, 114, 20)} data-off="${!ok}">${v}</output>`).join("")}
        <span class="h at" ${at(298, 9, 110, 14)}>Where it looks</span>${[["+", "in", 323, 30, "Nearer"], ["–", "out", 350, 30, "Farther"], ["▲", "up", 336, 57, "Up"], ["◀", "left", 309, 77, "Left"], ["▶", "right", 362, 77, "Right"], ["▼", "down", 336, 98, "Down"]].map(([t, a, x, y, n]) => `<button type="button" class="gray tiny at" ${at(x, y, 24, 20)} data-do="look:${a}" aria-label="${n}"><span>${t}</span></button>`).join("")}<span class="h at" ${at(301, 130, 110, 12)}>Moves by itself</span><output class="field at" ${at(309, 146, 77, 20)}>${c.on ? "Every 8 s" : "Asleep"}</output>`, 168, "watch")
        + names.map((n, i) => `<section class="cam at" ${at(15 + i * 207, 197, 202, 215)}><button type="button" data-do="cams:${i}" aria-pressed="${sel === i}" aria-label="Camera ${i + 1}, ${n}"><h3>Camera <u>${i + 1}</u> : ${n}</h3><canvas width="202" height="152"></canvas><p>Camera: ${i || c.on ? "On" : "Asleep"}</p><p>${i ? "" : `Arc: ${c.arc ? "Strangers" : "Nobody"}`}</p></button></section>`).join("")
        + `<div class="foot at" ${at(19, 420, 610, 28)}><p>Choose a camera by its picture, then change what it does.</p></div>${gray("Log out", "l", "leave", at(553, 459, 82, 19))}`;
    },
    cash: () => terminal("Salobre Fare Bank", 123, 150, 402, 211, "M6 6H44V2M6 6V62H382V6H44M6 62V84H90L95 80H382V146M382 112H402M6 146H40V142H6", `<form data-form="cash"><p class="big-note at" ${at(8, 12, 374, 44)}>Petty cash of Marrow Lane.<br>How many tokens?</p><span class="h at" ${at(20, 91, 170, 14)}>In the account:</span><output class="field at" ${at(231, 87, 144, 20)}>${G.bank}</output><label class="h at" ${at(20, 122, 170, 14)} for="much">To take out:</label><input id="much" class="field at" ${at(231, 118, 144, 20)} name="much" inputmode="numeric" autocomplete="off" maxlength="6"><p class="state at" ${at(5, 151, 391, 28)} role="alert">${G.term.status}</p>${path(at(5, 185, 391, 17))}${gray("Close", "c", "leave", at(236, 212, 82, 19))}<button class="gray at" ${at(321, 212, 82, 19)}><span>Take out</span></button></form>`, 230, "cash"),
  };

  function show() {                  /* writes the open window, keeping the place of the keyboard */
    const kind = menu ? "menu" : G.term ? "term" : "", keep = win.contains(document.activeElement) ? document.activeElement.dataset.do || document.activeElement.name : null, scroll = win.scrollTop;
    win.hidden = !kind; win.className = kind; win.dataset.name = menu || G.term?.screen || ""; stage.dataset.open = kind ? (menu === "bag" ? "bag" : kind) : "";
    $("hud").inert = !!kind; $("belt").inert = !!kind && menu !== "bag"; memo.thaw = undefined;
    if (!kind) { win.innerHTML = ""; return; }
    if (menu) {
      win.innerHTML = `<nav class="tabs plate at" ${at(16, 4, 547, 24)} aria-label="Menu">${TABS.map(([id, name, k]) => `<button type="button" class="btn" data-do="open:${id}" data-key="${k}" ${id === menu ? 'aria-current="page"' : ""}><span>${under(name, k)}</span></button>`).join("")}</nav><div class="tabs plate at out" ${at(566, 4, 57, 24)}><button type="button" class="btn" data-do="shut" data-key="x"><span>E<u>x</u>it</span></button></div>` + MENUS[menu]();
    } else {
      win.innerHTML = SCREENS[G.term.screen]() + (G.thaw ? `<section class="panel at thaw" ${at(437, 11, 190, 97)}>${A.metal(190, 97, { bar: 46, studs: "lrw" })}<div class="well at" ${at(8, 6, 173, 51)}><pre aria-hidden="true"></pre><p></p></div><span class="well at" ${at(8, 58, 173, 16)}><i></i></span>${btn("Thaw", "t", "thaw", at(8, 75, 45, 16))}</section>` : "");
      cams = [...win.querySelectorAll(".cam canvas")]; cameras();
    }
    win.scrollTop = scroll;
    const e = keep && [...win.querySelectorAll("[data-do],[name]")].find((q) => (q.dataset.do || q.name) === keep);
    (e || win.querySelector(menu ? '[aria-current="page"]' : "input,.list button,button")).focus({ preventScroll: true });
    if (G.term) thaw();
  }
  const GLYPHS = "ABCDEFGHJKLMNPRSTUVWXYZabcdefghikmnopqrstuvwxyz0123456789#%&*+-/<>=~^";
  let rows = [], last = 0;
  function thaw() {                  /* the box that opens a terminal without its password */
    const h = G.thaw, box = win.querySelector(".thaw"); if (!h || !box) return;
    const left = Math.max(0, 1 - h.t / T.line), fill = box.querySelector("i"), words = { ready: "Thaw is ready", run: "Thawing the lock", in: "Thawed.\nThe line is open", traced: "LINE TRACED\nLET GO OF THE KEYS" }[h.phase];
    fill.style.width = `${left * 100}%`; fill.style.background = colour(left);
    if (memo.thaw !== h.phase) { memo.thaw = h.phase; box.dataset.phase = h.phase; box.querySelector("p").textContent = words; box.querySelector("button").setAttribute("aria-disabled", h.phase !== "ready"); $("live").textContent = words.replace("\n", ". "); rows = []; }
    const pre = box.querySelector("pre"); if (h.phase !== "run") { if (pre.textContent) pre.textContent = ""; return; }
    if (h.t - last < (calm.matches ? 1.6 : .05) && h.t > last && rows.length) return; last = h.t;
    const bare = h.t / T.thaw; do { let s = ""; for (let i = 0; i < 23; i++) s += Math.random() < bare ** 1.2 ? " " : GLYPHS[Math.random() * GLYPHS.length | 0]; rows.push(s); } while (rows.length < 4); rows = rows.slice(-4); pre.textContent = rows.join("\n");
  }

  /* ---- what the watch cameras see ---- */
  const EYES = [{ x: 7, y: 2.55, z: 17.3, yaw: Math.PI, pitch: -.42 }, { x: .5, y: 3.2, z: .5, yaw: .8, pitch: -.26 }, { x: 4.4, y: 2.8, z: 18.7, yaw: .7, pitch: -.4 }].map((e) => ({ ...e, home: e.yaw, zoom: 1 }));
  const small = { img: null, frame: null };
  function cameras() {
    if (!cams.length) return; if (!small.img) { small.img = new ImageData(202, 152); small.frame = W.target(202, 152, new Uint32Array(small.img.data.buffer)); }
    cams.forEach((c, i) => { const e = EYES[i], g = c.getContext("2d"); if (!i && !G.camera.on) { g.fillStyle = "#0c0c0c"; g.fillRect(0, 0, 202, 152); const n = g.getImageData(0, 0, 202, 152); for (let k = 0; k < n.data.length; k += 4) n.data[k] = n.data[k + 1] = n.data[k + 2] = (k * 7919 % 251) * .35; g.putImageData(n, 0, 0); g.fillStyle = "#e8e8e8"; g.font = "10px 'Nervi Head'"; g.textAlign = "center"; g.fillText("ASLEEP", 101, 80); return; } W.draw(small.frame, { ...e, yaw: e.yaw + (i ? 0 : G.camera.yaw - Math.PI) }, model, { ...state(), camera: G.camera.yaw - Math.PI, lamp: false, zoom: e.zoom * .8 }); g.putImageData(small.img, 0, 0); });
  }

  /* ---- the picture ---- */
  let frame = null, image = null, quality = 1, slow = 0;
  const state = () => ({ camera: G.camera.yaw - Math.PI, door: G.door.t, gone: G.gone, lamp: G.implants.lamp.on, zoom: G.zoom ? 3 : 1 });
  function size() {
    const r = stage.getBoundingClientRect(); if (!r.width) return; const wide = r.width >= 560, w = Math.round((wide ? 640 : 360) * quality), h = Math.round(w * r.height / r.width);
    if (frame && scene.width === w && scene.height === h) return;
    scene.width = w; scene.height = h; image = new ImageData(w, h); frame = W.target(w, h, new Uint32Array(image.data.buffer));
  }
  function paint() { size(); if (!frame) return; W.draw(frame, G.me, model, state()); scene.getContext("2d").putImageData(image, 0, 0); }

  /* ---- calls ---- */
  function ring({ who, lines }) { call = { who, lines, i: 0, text: lines[0], phase: "ring", t: 2.2, n: 0 }; talks.push({ who, text: lines.join("\n\n") }); $("live").textContent = `${who}: ${lines.join(" ")}`; }
  function talk(dt) {
    if (!call) return;
    if (call.phase === "ring") { if ((call.t -= dt) <= 0) { call.phase = "talk"; call.t = 0; call.n = calm.matches ? 9999 : 0; } return; }
    if (call.n < call.text.length) { call.n += dt * 45; return; }
    if ((call.t += dt) > 1.6 + call.text.length * .03) { if (++call.i < call.lines.length) { call.text = call.lines[call.i]; call.n = calm.matches ? 9999 : 0; call.t = 0; } else call = null; }
  }

  /* ---- time ---- */
  function events() {
    for (const [name, data] of G.events.splice(0)) {
      SOUNDS[name]?.(data); if (name === "message") $("live").textContent = data;
      if (name === "wake" || name === "hurt") goTo = null; if (name === "done") { ring(X.end); }
    }
  }
  let screenWas = "";
  function step(dt) {
    G.paused = !!menu; if (goTo) lead(dt);
    G.step(dt); if (!menu && !G.term) { talk(dt); clock += dt; }
    events(); target = menu || G.term ? null : G.looked();
    const now = menu || (G.term ? `${G.term.id}/${G.term.screen}` : ""); if (now !== screenWas) { if (!menu) sel = 0; screenWas = now; show(); if (!now) scene.focus({ preventScroll: true }); }
    if (G.thaw) thaw(); display(); status();
  }
  function status() {
    const t = target, next = G.done ? "The route key is yours." : !G.goals[0].done ? "Goal: find the code. There is a slate in the office, on the east side of the hall." : !G.door.open ? "Goal: open the strongroom, at the end of the passage. Its camera sleeps from the watch panel." : "Goal: take the route key.";
    html("status", `${next}${t && !menu && !G.term && !G.pad && !G.read && !G.done ? ` <b>${t.label}: press E or tap it.</b>` : ""}`);
  }
  let then = 0;
  function loop(now) {
    requestAnimationFrame(loop); const dt = Math.min(.1, (now - then) / 1000); then = now; if (frozen || document.hidden) return;
    step(dt); if (menu || G.term) return;
    const t = performance.now(); paint(); slow = slow * .9 + (performance.now() - t) * .1; if (slow > 26 && quality > .5) { quality -= .25; slow = 0; }
  }

  /* ---- walking to what was tapped ---- */
  function lead(dt) {
    const dx = goTo.x - G.me.x, dz = goTo.z - G.me.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - G.me.yaw, turn = Math.atan2(Math.sin(a), Math.cos(a));
    goTo.t += dt; const near = goTo.thing ? G.away(goTo.thing) < 1.7 && G.seen(goTo.thing) : d < .3;
    G.me.yaw += Math.sign(turn) * Math.min(Math.abs(turn), dt * 3.4); if (goTo.thing) G.me.pitch += (goTo.pitch() - G.me.pitch) * Math.min(1, dt * 5);
    G.input.ahead = !near && Math.abs(turn) < .5 ? 1 : 0;
    if (Math.hypot(G.me.x - goTo.px, G.me.z - goTo.pz) > .02) { goTo.px = G.me.x; goTo.pz = G.me.z; goTo.stuck = 0; } else goTo.stuck += dt;
    if (near && Math.abs(turn) < .12 || goTo.stuck > .9 || goTo.t > 9) { const g = goTo; halt(); if (near && g.thing) G.act(g.thing); }
  }
  function halt() { if (goTo) G.input.ahead = 0; goTo = null; }
  function tap(px, py) {
    if (G.done) return; const x = px * scene.width, y = py * scene.height; let best = null, least = Infinity;
    for (const t of W.THINGS) { if (G.gone.has(t.id) || (t.id === "door" && G.door.open)) continue; const b = W.bounds(G.me, t.box, scene.width, scene.height, frame.f), d = G.away(t); if (b && d < 12 && d < least && x > b.x0 - 6 && x < b.x1 + 6 && y > b.y0 - 6 && y < b.y1 + 6 && G.seen(t)) { best = t; least = d; } }
    const base = { t: 0, stuck: 0, px: G.me.x, pz: G.me.z };
    if (best) { const [bx, by, bz] = G.middle(best); goTo = { ...base, x: bx, z: bz, thing: best, pitch: () => Math.atan2(by - G.me.y, Math.max(.4, G.away(best))) * .7 }; return; }
    const { F, R: right, U } = W.view(G.me), a = (x - scene.width / 2) / frame.f, b = (scene.height / 2 - y) / frame.f, d = [0, 1, 2].map((i) => F[i] + right[i] * a + U[i] * b);
    if (d[1] < -.04) { const k = -G.me.y / d[1]; goTo = { ...base, x: G.me.x + d[0] * k, z: G.me.z + d[2] * k }; }
  }

  /* ---- what the buttons do ---- */
  const open = (id) => { if (G.term) return; halt(); menu = menu === id ? null : id; if (menu) SOUNDS.open(); else SOUNDS.close(); };
  const DO = {
    act: () => { if (!menu && !G.term && !G.pad && !G.done) { halt(); if (!G.act(target)) G.say("Nothing within reach"); } }, open, shut: () => { menu = null; SOUNDS.close(); }, unread: () => { G.read = null; },
    theme: () => { theme = (theme + 1) % THEMES.length; stage.dataset.theme = $("theme-name").textContent = THEMES[theme]; }, sound: () => { sound = !sound; $("sound").setAttribute("aria-pressed", sound); if (sound) SOUNDS.right(); },
    implant: (id) => G.toggle(id), belt: (n) => { if (menu === "bag" && +n && G.item(chosen)) G.onBelt(chosen, +n); else if (!menu) G.pick(+n); }, digit: (k) => G.press(k),
    choose: (id) => { chosen = chosen === +id ? null : +id; }, equip: () => G.equip(chosen), use: () => { const it = G.item(chosen); if (it?.kind === "scope") menu = null; G.use(chosen); if (!G.item(chosen)) chosen = null; }, drop: () => { G.drop(chosen); chosen = null; },
    tobelt: () => { const n = G.belt.findIndex((b, i) => i && !b); if (G.belt.includes(chosen)) return; G.onBelt(chosen, n > 0 ? n : 9); }, mend: (p) => G.mend(p), mendall: () => G.mendAll(),
    slot: (id) => { slot = slot === id ? null : id; }, option: (id) => { option = id; }, install: () => { if (G.install(option)) slot = option; }, activate: () => G.toggle(slot), upgrade: () => G.upgrade(slot), charge: () => G.charge(),
    leave: () => { G.leave(); SOUNDS.close(); }, sel: (i) => { sel = +i; }, cams: (i) => { sel = +i; }, thaw: () => G.startThaw(), cam: () => G.sleepCamera(), arc: () => { G.camera.arc = !G.camera.arc; G.events.push(["switch"]); },
    look: (d) => { const e = EYES[sel]; if (d === "left" || d === "right") e.yaw = Math.max(e.home - .8, Math.min(e.home + .8, e.yaw + (d === "left" ? -.15 : .15))); if (d === "up" || d === "down") e.pitch = Math.max(-1, Math.min(.2, e.pitch + (d === "up" ? .1 : -.1))); if (d === "in" || d === "out") e.zoom = Math.max(1, Math.min(3, e.zoom * (d === "in" ? 1.25 : .8))); },
    again: () => start(),
  };
  const QUIET = new Set(["act", "theme", "sound", "implant", "belt", "digit", "thaw", "again", "unread"]);
  function run(command) {
    const i = command.indexOf(":"), name = i < 0 ? command : command.slice(0, i); if (!DO[name]) return;
    const before = screenWas; DO[name](i < 0 ? undefined : command.slice(i + 1));
    if ((menu || G.term) && before && (!QUIET.has(name) || menu === "bag")) show(); step(0); if (!menu && !G.term) paint();
  }
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-do]"); if (!b || b.getAttribute("aria-disabled") === "true" || !b.dataset.do) return;
    if (b.dataset.item && moved) { moved = false; return; } run(b.dataset.do);
    if (b.closest(".deck") && ev.detail && !menu) scene.focus({ preventScroll: true });
  });
  win.addEventListener("submit", (ev) => {
    ev.preventDefault(); const f = new FormData(ev.target);
    if (ev.target.dataset.form === "login") { if (!G.login(f.get("user"), f.get("pass"))) { show(); win.querySelector("input").focus({ preventScroll: true }); } else step(0); }
    else { const n = Number(f.get("much")); G.term.status = G.withdraw(n) ? `${n} TOKENS. MIND THE STEP` : "THERE IS NOT THAT MUCH TO GIVE"; show(); }
  });

  /* dragging a thing in the bag, or tapping an empty cell for the chosen one */
  let grab = null, moved = false;
  const cellOf = (ev) => { const g = $("grid").getBoundingClientRect(); return [(ev.clientX - g.left) / g.width * 5, (ev.clientY - g.top) / g.height * 6]; };
  win.addEventListener("pointerdown", (ev) => {
    moved = false; const b = ev.target.closest(".thing"); if (b) { const [x, y] = cellOf(ev), it = G.item(+b.dataset.item); grab = { b, it, dx: x - it.x, dy: y - it.y, x: ev.clientX, y: ev.clientY }; return; }
    if (ev.target.id === "grid" && G.item(chosen)) { const [x, y] = cellOf(ev); if (G.move(chosen, Math.floor(x), Math.floor(y))) { show(); display(); } }
  });
  addEventListener("pointermove", (ev) => {
    if (grab) { const dx = ev.clientX - grab.x, dy = ev.clientY - grab.y; if (moved || Math.hypot(dx, dy) > 6) { moved = true; grab.b.classList.add("grabbed"); grab.b.style.transform = `translate(${dx}px,${dy}px)`; } }
    if (drag) { const k = 1.15 / stage.clientHeight * (G.zoom ? .4 : 1), dx = ev.clientX - drag.x, dy = ev.clientY - drag.y; if (drag.far || Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) > 7) { if (!drag.far) halt(); drag.far = true; G.me.yaw -= dx * k * 1.6; G.me.pitch = Math.max(-1, Math.min(1, G.me.pitch + dy * k)); drag.x = ev.clientX; drag.y = ev.clientY; } }
  });
  addEventListener("pointerup", (ev) => {
    if (grab) {
      const over = document.elementsFromPoint(ev.clientX, ev.clientY).find((e) => e.matches("#belt .cell"));
      if (moved && over) G.onBelt(grab.it.id, +over.dataset.do.split(":")[1]); else if (moved) { const [x, y] = cellOf(ev); G.move(grab.it.id, Math.round(x - grab.dx), Math.round(y - grab.dy)); }
      if (moved) { chosen = grab.it.id; show(); display(); setTimeout(() => { moved = false; }); } grab = null;
    }
    if (drag) { const r = scene.getBoundingClientRect(), d = drag; drag = null; if (!d.far) tap((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height); }
  });
  addEventListener("pointercancel", () => { grab = drag = null; release(); });
  let drag = null;
  scene.addEventListener("pointerdown", (ev) => { if (ev.button) return; drag = { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, far: false }; scene.focus({ preventScroll: true }); if (G.pad) { G.pad = null; drag = null; } });

  /* held keys and held buttons */
  const HOLD = { ahead: ["ahead", 1], back: ["ahead", -1], stepLeft: ["side", -1], stepRight: ["side", 1], left: ["turn", -1], right: ["turn", 1], up: ["look", 1], down: ["look", -1] }, held = new Set();
  const KEYS = { w: "ahead", s: "back", a: "stepLeft", d: "stepRight", arrowup: "ahead", arrowdown: "back", arrowleft: "left", arrowright: "right", pageup: "up", pagedown: "down" };
  const steer = () => { halt(); Object.assign(G.input, { ahead: 0, side: 0, turn: 0, look: 0 }); for (const h of held) { const [k, v] = HOLD[h]; G.input[k] += v; } };
  function release() { held.clear(); steer(); document.querySelectorAll("[data-hold].held").forEach((b) => b.classList.remove("held")); }
  for (const b of document.querySelectorAll("[data-hold]")) {
    const on = (ev) => { if (ev.button) return; ev.preventDefault(); if (ev.pointerId !== undefined) b.setPointerCapture(ev.pointerId); held.add(b.dataset.hold); b.classList.add("held"); steer(); }, stop = () => { if (held.delete(b.dataset.hold)) { b.classList.remove("held"); steer(); } };
    b.addEventListener("pointerdown", on); b.addEventListener("pointerup", stop); b.addEventListener("pointercancel", stop); b.addEventListener("lostpointercapture", stop); b.addEventListener("contextmenu", (e) => e.preventDefault());
    b.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) on(e); } }); b.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") stop(); }); b.addEventListener("blur", stop);
  }
  addEventListener("keydown", (ev) => {
    if (ev.ctrlKey || ev.altKey || ev.metaKey) return; const k = ev.key.toLowerCase(), typing = ev.target.matches?.("input"), outside = ev.target.closest?.(".site-bar, details, .deck");
    if (k === "escape") { if (menu) run("shut"); else if (G.term) run("leave"); else if (G.pad) G.pad = null; else if (G.read) G.read = null; else if (call) call = null; else return; ev.preventDefault(); return; }
    if (typing) return;
    const implant = Object.keys(IMPLANTS).find((q) => IMPLANTS[q].key === ev.key); if (implant) { if (G.implants[implant]) { ev.preventDefault(); if (!G.term && !ev.repeat) { G.toggle(implant); if (menu) show(); step(0); } } return; }
    if (G.pad) { if (/^[\d*#]$/.test(k)) { G.press(k); ev.preventDefault(); } else if (k === "backspace") G.press("*"); return; }
    if (menu || G.term) {
      if (menu === "bag" && G.item(chosen)) { const it = G.item(chosen), d = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (d && ev.shiftKey) { ev.preventDefault(); if (G.move(chosen, it.x + d[0], it.y + d[1])) { show(); display(); } return; } if (/^[1-9]$/.test(k)) { G.onBelt(chosen, +k); show(); display(); return; } }
      if (G.term?.screen === "panel" && /^[123]$/.test(k)) { run(`cams:${k - 1}`); return; }
      if (/^[a-z]$/.test(k) && !ev.repeat) { const all = [...win.querySelectorAll(`[data-key="${k}"]`)], b = all.find((q) => !q.closest(".tabs")) || all[0]; if (b) { ev.preventDefault(); b.click(); } } return;
    }
    if (outside && (k === "enter" || k === " ")) return; if (outside && ev.target.closest("details") && /^(arrow|page)/.test(k)) return;
    if (G.done && !call) { if (k === "p") run("again"); return; }
    if (KEYS[k]) { ev.preventDefault(); if (!ev.repeat) { held.add(KEYS[k]); steer(); } return; }
    if (ev.repeat) return;
    if (/^\d$/.test(k)) run(`belt:${k}`); else if (k === "e" || (k === "enter" && ev.target === scene)) run("act"); else if (k === "c") run("theme"); else if (k === "n") run("sound");
    else { const t = TABS.find((q) => q[2] === k); if (t) { ev.preventDefault(); run(`open:${t[0]}`); } }
  });
  addEventListener("keyup", (ev) => { const h = KEYS[ev.key.toLowerCase()]; if (h && held.delete(h)) steer(); });
  addEventListener("blur", release); document.addEventListener("visibilitychange", release);
  addEventListener("resize", () => { if (!menu && !G.term) paint(); });

  function start(options) {
    G = R.create(options); menu = null; chosen = null; slot = null; call = null; talks = []; goTo = null; sel = 0; clock = 0; screenWas = ""; held.clear(); for (const k in memo) delete memo[k];
    show(); ring(X.call); step(0); if (options === undefined) scene.focus({ preventScroll: true });
  }
  start({}); requestAnimationFrame((t) => { then = t; loop(t); });
  /* for tests and captures, not game interface */
  window.NERVI = { get G() { return G; }, run, step, paint, start, show, freeze: (v = true) => { frozen = v; }, calls: (v) => { call = v; }, ring, set: (o) => { if ("menu" in o) menu = o.menu; if ("chosen" in o) chosen = o.chosen; if ("sel" in o) sel = o.sel; if ("slot" in o) slot = o.slot; }, get target() { return target; }, get goTo() { return goTo; }, get frame() { return frame; }, get quality() { return quality; } };
})();
