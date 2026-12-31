// SKERRY: the phone, its applications and the island behind it. The rules are in island.js, the drawings in art.js.
"use strict";
const SKERRY = (() => {
  const { PLACES, PEOPLE, YOU, THINGS, RECIPES, FAMILIES, LIFE, TODAY, NIGHT, CARDS, LAND, square } = ISLAND, A = ART;
  const $ = (id) => document.getElementById(id), stage = $("stage"), keys = Object.keys;
  let W, S;

  /* ---- small helpers ---- */
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const at = (x, y, w, h) => `--x:${x};--y:${y}${w ? `;--w:${w}` : ""}${h ? `;--h:${h}` : ""}`;
  /* Everything one can choose: k is its name for the focus, act what it does. */
  const nav = (k, act, label, inner, { cls = "", style = "", more = "" } = {}) => `<button type="button" class="nav ${cls}" data-k="${k}" data-act="${act}"${label ? ` aria-label="${esc(label)}"` : ""}${style ? ` style="${style}"` : ""} ${more}>${inner}</button>`;
  const text = (x, y, size, s, fill = A.INK, more = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="middle" ${more}>${esc(s)}</text>`;
  const button = (k, act, label, cls = "") => nav(k, act, "", label, { cls: "go " + cls });
  const pack = (list) => list.length ? `New stamp: ${list.join(", ")}.` : "";

  /* ---- sound: our own, off by default ---- */
  let audio;
  function ping(...notes) {
    if (!S?.sound) return; audio ??= new AudioContext();
    notes.forEach((f, i) => { const t = audio.currentTime + i * .09, o = audio.createOscillator(), v = audio.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(f, t); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.09, t + .008); v.gain.exponentialRampToValueAtTime(.0005, t + .28); o.connect(v).connect(audio.destination); o.start(t); o.stop(t + .3); });
  }
  function bell(on = !S.sound) { S.sound = on; $("sound").setAttribute("aria-pressed", on); ping(660, 880); }

  /* ---- S1: the phone ---- */
  const HOME = [
    ["today", "Today", "linear-gradient(160deg,#ec89ff,#b276e8)", "open:today"], ["stamps", "Stamps", "#889cf0", "open:stamps"], ["lives", "Small Lives", "#f4cc64", "open:lives"],
    ["handmade", "Handmade", "#e49064", "open:handmade"], ["lamp", "Lamp", "#988058", "lamp"], ["bell", "Bell", "#f8a4b0", "bell"],
    ["map", "Island", "#80d4bc", "open:map"], ["wait", "Wait a While", "#d0dc4c", "wait"], ["papers", "Papers", "#88c488", "open:papers"],
  ];
  function drawHome() {
    const due = TODAY.some((t) => W.next(t.id).claim);
    $("clock").textContent = W.clock();
    $("grid").innerHTML = HOME.map(([id, name, colour, act]) => nav(id, act, name + (id === "today" && due ? ", something is waiting" : ""), `<span class="tile" style="background:${colour}">${A.svg(A.ICONS[id])}</span>${id === "today" && due ? "<i></i>" : ""}`, id === "lamp" || id === "bell" ? { more: `aria-pressed="${id === "lamp" ? S.lamp : S.sound}"` } : {})).join("");
  }

  /* ---- the island ---- */
  const LOW = [[830, 612], [962, 646], [742, 660]], HIGH = [[642, 436], [828, 424], [1046, 420]], LIE = [[642, 612], [1062, 612]];
  function drawPlace() {
    const G = W.G, night = W.stage(), look = [G.place, night, keys(G.made).join(), G.ended, S.view === "home", !!G.scarf].join("|");
    if (look !== S.drawn) {
      S.drawn = look;
      const you = { back: true, hat: !!G.made.hat, phone: S.view === "home" };
      $("land").innerHTML = A.scene(G.place, night, G.ended ? { ...G.made, lantern: false } : G.made) + (G.ended ? `<g id="glow">${A.glow()}</g>` : "") + A.g(A.person("you", you), "translate(690 262)");
    }
    if (night === 3) { $("things").innerHTML = ""; return; }
    const here = [];
    for (const p of W.people()) here.push(nav("p:" + p, "talk:" + p, `Talk to ${PEOPLE[p].name}, who ${PEOPLE[p].work}`, A.svg(A.person(p, { scarf: !!G.done.ines }), "0 0 124 300") + `<span>${PEOPLE[p].name}</span>`, { cls: "folk", style: at(868, 262, 124, 300) }));
    if (G.place === "mouth" && !G.scarf) here.push(nav("scarf", "scarf", "Pick up the red scarf", A.svg(A.line("M14 60q18-22 34-4t38-10", "#c93a34", 15) + A.line("M20 64l-10 16M30 62l-4 18", "#c93a34", 6) + A.line("M26 52l8 10M60 60l4-11", "#f0a090", 3)) + "<span>A red scarf</span>", { style: at(968, 520, 96, 96) }));
    for (const t of W.things()) here.push(nav("m:" + t.i, "take:" + t.i, `Pick up: ${THINGS[t.id][0]}`, A.svg(A.MATS[t.id]) + `<span>${THINGS[t.id][0]}</span>`, { style: at(...LIE[t.i].map((v) => v - 34), 68, 68) }));
    W.life().forEach((id, i) => { const up = ["fly", "bat"].includes(LIFE[id].family) || G.place === "orchard" && LIFE[id].family === "bird", [x, y] = (up ? HIGH : LOW)[i]; here.push(nav("a:" + id, "look:" + id, W.G.seen[id] ? `Look at the ${LIFE[id].name.toLowerCase()} again` : "Look closely at something small", A.svg(A.animal(id)) + `<span>${W.G.seen[id] ? LIFE[id].name : "?"}</span>`, { cls: "life", style: at(x - 32, y - 32, 64, 64) })); });
    $("things").innerHTML = here.join("");
  }
  const note = (s = "") => { $("note").textContent = s; };
  function say(who, words, acts) {
    $("say").hidden = !words; $("things").inert = !!words; S.saying = !!words; if (!words) return;
    $("who").textContent = who; $("said").textContent = words; $("acts").innerHTML = acts.map(([k, act, label]) => button(k, act, label)).join(""); note();
  }

  /* ---- S2: the map ---- */
  const pct = ([x, y]) => `left:${((x - 340) / 6.300).toFixed(2)}%;top:${((y - 110) / 5.700).toFixed(2)}%`;
  function island() {
    const { rough, p, line, c } = A, house = ([x, y], f = "#f4b830") => p(`M${x - 13} ${y}l13-12 13 12h-4v11h-18V${y}z`, f);
    let s = p(rough(LAND.sand, 5), "#ece4a0") + p(rough(LAND.grass, 9, 4), "#40783c") + p(rough(LAND.upland, 13, 4), "#48ac41");
    const roll = A.dice(23); for (let i = 0; i < 80; i++) { const x = 420 + roll() * 460, y = 190 + roll() * 350; if (/grass/.test(square(Math.floor((x - 354.6) / 85.4), Math.floor((y - 117.6) / 85.3)).ground)) s += p(`M${x.toFixed(0)} ${y.toFixed(0)}l7 3-5 5z`, "#ffffff", 'opacity=".09"'); }
    for (const w of LAND.paths) s += line(rough(w, 31, 2.500, false), "#b2a96f", 13);
    s += line(rough(LAND.west, 17, 3, false), "#78d4c0", 17) + line(rough(LAND.east, 19, 3, false), "#78d4c0", 17) + c(566, 318, 20, "#78d4c0") + line("M742 580v36", "#a98460", 10);
    for (const [x, y] of [[384, 236], [396, 286], [412, 226], [908, 508], [368, 408]]) s += p(rough([[x - 14, y + 8], [x - 8, y - 10], [x + 8, y - 11], [x + 15, y + 6]], x), "#7d828c");
    s += keys(PEOPLE).map((q) => house(PEOPLE[q].home)).join("") + house(YOU, "#f08ab0");
    for (const id of keys(PLACES)) if (id !== "mouth") { const [x, y] = PLACES[id].at; s += c(x, y, 19, "#3f3930") + A.g(MARK[id], `translate(${x - 13} ${y - 13}) scale(.26)`); }
    for (let i = 0; i < 6; i++) s += line(`M${440 + i * 85.400} 116V640`, "#ffffff", 1.500, 'opacity=".38" stroke-dasharray="6 7"') + (i < 5 ? line(`M352 ${203 + i * 85.300}H966`, "#ffffff", 1.500, 'opacity=".38" stroke-dasharray="6 7"') : "");
    for (let i = 0; i < 7; i++) s += text(396 + i * 85.400, 653, 18, i + 1, "#3f9c92"); for (let i = 0; i < 6; i++) s += text(348, 169 + i * 85.300, 18, "ABCDEF"[i], "#3f9c92");
    return s;
  }
  const W_ = "#f7f4e4", MARK = {
    jetty: A.line("M50 14v62M28 34h44M18 58q6 26 32 26t32-26", W_, 10), pools: A.line("M12 38q12-14 25 0t25 0 25 0M12 64q12-14 25 0t25 0 25 0", W_, 10), orchard: A.c(50, 58, 28, W_) + A.line("M50 32q0-14 12-18", W_, 8),
    spring: A.p("M50 10q34 40 26 58-10 20-26 20t-26-20q-8-18 26-58z", W_), lookout: A.line("M30 90V12", W_, 9) + A.p("M36 14l48 17-48 18z", W_), commons: A.r(10, 36, 80, 14, W_, 4) + A.line("M24 54v30M76 54v30", W_, 10),
  };
  const sprig = (x, y) => A.line(`M${x} ${y}l6-7 6 7M${x + 16} ${y}l6-7 6 7M${x + 32} ${y}l6-7 6 7`, "#5cbfae", 3);
  function drawMap() {
    const G = W.G, gone = W.stage() === 3, tile = (id, i) => { const p = PEOPLE[id]; return nav("who:" + id, "walk:" + (gone ? "jetty" : p.at), `${p.full}, who ${p.work}. ${gone ? "At the jetty" : PLACES[p.at].name}`, A.svg(A.p("M50 1 99 38H88v61H12V38H1z", "var(--wall)") + `<svg x="14" y="16" width="72" height="83" viewBox="6 0 88 101">${A.head(id, { scarf: !!G.done.ines })}</svg>`), { cls: "face at", style: at(74 + i % 2 * 105, 133 + (i >> 1) * 88, 82, 82) }); };
    const bag = keys(THINGS).filter((k) => G.bag[k]);
    let cells = ""; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) { const q = square(c, r), name = q.place && q.place !== "mouth" ? q.ground : ""; cells += nav("sq:" + q.id, "square:" + c + "," + r, `Square ${q.id}: ${name || (q.place ? "the stream reaches the sand" : q.ground.toLowerCase())}`, "", { cls: "cell", style: `left:${((354.6 + c * 85.4 - 340) / 6.3).toFixed(2)}%;top:${((117.6 + r * 85.3 - 110) / 5.7).toFixed(2)}%`, more: 'tabindex="-1"' }); }
    let sea = ""; const roll = A.dice(3); for (let i = 0; i < 130; i++) sea += sprig((roll() * 2300 - 500).toFixed(0), (roll() * 1100 - 180).toFixed(0));
    const here = PLACES[G.place].at;
    return `<svg class="full" viewBox="0 0 1280 720" aria-hidden="true">${sea}</svg>
      <div class="panel at" style="${at(12, 88, 316, 608)}"></div><h3 class="tab at" style="${at(81, 51, 211, 62)}">Neighbours</h3>
      <h2 class="banner at" style="${at(513, 43, 281, 78)}">${A.svg(A.p("M36 22 0 24l18 24-14 26 62 2V60zM246 22l35 2-18 24 14 26-62 2V60z", "#c5a23a") + A.p("M20 3q120-6 242 0l-3 60q-118-5-236 0z", "#ffea4a"), "0 0 281 78")}<span>Fennel Holm</span></h2>
      <div class="isle at" style="${at(340, 110, 630, 570)}">${A.svg(island(), "340 110 630 570")}${cells}
        <i class="pin" style="${pct([here[0], here[1] - 16])}">${A.svg(A.p("M50 96Q16 56 16 36a34 34 0 0 1 68 0q0 20-34 60z", "#f0603c", 'stroke="#fff" stroke-width="6"') + A.c(50, 36, 13, "#fff"))}</i><p class="flag" id="flag"></p></div>
      <div class="faces">${keys(PEOPLE).map(tile).join("")}</div>
      <div class="bag at" style="${at(40, 424, 262, 232)}"><h3>In your bag</h3>${bag.length ? `<ul>${bag.map((k) => `<li>${A.svg(A.MATS[k])}<b>${G.bag[k]}</b><span class="sr-only">${THINGS[k][0]}</span></li>`).join("")}</ul>` : "<p>Nothing yet. Things lie about in every place.</p>"}</div>
      <div class="views">${["commons", "jetty", "orchard", "spring", "lookout", "pools"].map((id, i) => nav("to:" + id, "walk:" + id, PLACES[id].name + (G.place === id ? ", you are here" : ""), A.svg(A.foam + A.VIEW[id], "0 0 120 90"), { cls: "view at", style: at(1000 + i % 2 * 53, 37 + i * 102, 174, 130) })).join("")}</div>`;
  }
  function pickMap(k) {
    const [kind, id] = k.split(":"); let p, words;
    if (kind === "who") { p = W.stage() === 3 ? PLACES.jetty.at : PLACES[PEOPLE[id].at].at; words = PEOPLE[id].name; }
    else if (kind === "to") { p = PLACES[id].at; words = PLACES[id].name; }
    else if (kind === "sq") { const q = square(id[1] - 1, "ABCDEF".indexOf(id[0])); p = q.place ? PLACES[q.place].at : q.at; words = q.place ? q.place === "mouth" ? "Stream and sand" : q.ground : q.ground; }
    const f = $("flag"); f.hidden = !p; if (p) { f.textContent = words; f.style.cssText = pct([Math.max(430, Math.min(880, p[0])), p[1] - 24]); f.classList.toggle("under", p[1] < 215); if (p[1] < 215) f.style.top = pct([0, p[1] + 26]).match(/top:([^;]+)/)[1]; }
  }

  /* ---- S3: the stamp cards ---- */
  const KIND = { you: ["#fbe4d3", "#fbd3c0", "#4d65bd"], sea: ["#bfeae1", "#9adcd6", "#2f8fae"], folk: ["#fbeeb4", "#f9dd94", "#d86a28"], land: ["#f5f9b2", "#dfeb94", "#6d962c"], wood: ["#f7f0c3", "#eddb9c", "#8a5038"] };
  /* One stamp, in a circle of 74. Its picture belongs to the kind of card. */
  const SIGN = { you: A.p("M14 56q36 12 72 0-6 20-20 20H32q-14 0-18-20z", "#fff") + A.line("M50 52V22", "#fff", 5) + A.p("M54 22l22 24H54z", "#fbd36a"), sea: A.line("M16 40q9-10 17 0t17 0 17 0 17 0M16 58q9-10 17 0t17 0 17 0 17 0", "#fff", 7), folk: A.c(36, 44, 12, "#fff") + A.c(64, 44, 12, "#fff") + A.p("M18 74q2-16 18-16t18 16zM46 74q2-16 18-16t18 16z", "#fff"), land: A.line("M50 80V34M50 60Q30 58 26 38M50 50q20-2 24-22", "#fff", 7) + A.c(50, 26, 8, "#fbe36a"), wood: A.r(18, 34, 64, 13, "#fff", 3) + A.r(24, 54, 52, 13, "#fbd36a", 3) };
  const stampArt = (kind, when, size, i) => { const ink = KIND[kind][2], wavy = kind === "sea" ? A.p("M6 12l8-6 9 6 9-6 9 6 9-6 9 6 9-6 9 6 9-6 8 6v78l-8 6-9-6-9 6-9-6-9 6-9-6-9 6-9-6-9 6-8-6z", ink) : kind === "land" ? A.p("M50 1 88 18 99 52 82 88 50 99 18 88 1 52 12 18z", ink) : kind === "wood" ? A.p("M4 14 96 8l-3 24 5 20-4 20 3 18-94 4 3-22-5-18 5-20z", ink) : A.c(50, 50, 49, ink); return `<svg x="${-size}" y="${-size}" width="${size * 2}" height="${size * 2}" viewBox="0 0 100 100"><g transform="rotate(${[-7, 5, -3, 8, -5][i]} 50 50)">${wavy}<svg x="17" y="4" width="66" height="66" viewBox="0 0 100 100">${SIGN[kind]}</svg>${text(50, 84, 17, when, "#fff", 'font-weight="700"')}</g></svg>`; };
  function cardArt(c, w, h, detail) {
    const [top, low, ink] = KIND[c.kind], have = W.G.stamps[c.id], one = c.marks.length === 1, roll = A.dice(c.id.length * 97 + 5), y0 = detail ? 100 : 68; let s = A.r(0, 0, w, h, "#fdfdf0") + A.r(detail ? 19 : 10, detail ? 19 : 10, w - (detail ? 38 : 20), h - (detail ? 38 : 20), top);
    const m = detail ? 19 : 10; let d = `M${m} ${h - m}V${y0}`; for (let x = m; x < w - m; x += 22) d += { you: "q5.500 6 11 0t11 0", sea: "q5.500-9 11 0t11 0", folk: "l11-7 11 7", land: "l5 3 4-11 3 10 5-7 5 5", wood: "l12 2 10-5v3" }[c.kind]; s += `<svg x="0" y="0" width="${w - m}" height="${h}">${A.p(d + `V${h - m}z`, low)}</svg>`;
    for (let i = 0; i < (detail ? 46 : 16); i++) { const x = m + 14 + roll() * (w - m * 2 - 40), y = y0 + 16 + roll() * (h - y0 - m - 30); s += c.kind === "wood" ? A.line(`M${x.toFixed(0)} ${y.toFixed(0)}q14-6 26 0`, top, 3, 'opacity=".7"') : c.kind === "sea" ? A.line(`M${x.toFixed(0)} ${y.toFixed(0)}l5-5 5 5`, top, 2.500, 'opacity=".8"') : A.c(x.toFixed(0), y.toFixed(0), 3, top, 'opacity=".8"'); }
    const spots = one ? [[w / 2, detail ? h - 118 : 146]] : c.marks.map((_, i) => detail ? [205 + i * 147, h - 112] : [58 + i * 62, i % 2 ? 112 : 160]), k = one ? (detail ? 74 : 58) : detail ? 66 : 37;
    if (!one) s += A.line("M" + spots.map((q) => q.join(" ")).join("L"), "#fdfdf0", detail ? 22 : 13);
    s += text(w / 2, detail ? 74 : 48, detail ? 34 : 26, c.title, detail ? "#584224" : "#6a5424");
    spots.forEach(([x, y], i) => { s += A.c(x, y, k, "#fdfdf0") + (have[i] ? A.g(stampArt(c.kind, have[i], k * .960, i), `translate(${x} ${y})`) : "") + (detail && !one ? text(x, y + 90, 23, c.marks[i], "#a8842a") : ""); });
    if (detail && have.length < c.marks.length) { const [x, y] = spots[have.length]; s += A.c(x, y, 33, "none", 'stroke="#c49c26" stroke-width="5"') + A.line(`M${x - 24} ${y - 24}L${x - 90} ${y - 78}`, "#c49c26", 5, 'stroke-dasharray="9 7"') + A.r(x - 215, y - 118, 170, 46, "#c49c26", 22) + text(x - 130, y - 86, 27, `${c.count(W.G)} / ${c.marks[have.length]}`, "#fff"); }
    return A.svg(s, `0 0 ${w} ${h}`);
  }
  const purse = () => `<p class="purse at" style="${at(1097, 12, 160, 104)}">${A.svg(A.p("M30 34Q78 24 130 34q30 10 29 38-2 26-34 30-46 4-92 0Q1 96 1 68q1-26 29-34z", "#b4d6fb") + A.p("M34 38q46-8 92 0 26 8 27 32-2 22-30 26-44 4-86 0Q8 92 7 68q1-22 27-30z", "#597bd5"), "0 0 160 104")}<i>${A.svg(A.pebble, "6 6 66 56")}</i><b>${W.G.pebbles.toLocaleString("en")}</b><span class="sr-only">pebbles</span></p>`;
  const ROUND = { you: "Arriving", sea: "Salt water", folk: "People", land: "Grass and air", wood: "Hands and pockets" };
  function drawStamps() {
    if (S.card != null) {
      const c = CARDS[S.card];
      return `<h2 class="sr-only">${c.title}</h2>${purse()}<div class="paper at" style="${at(148, 62, 984, 596)}">${cardArt(c, 984, 596, true)}<p>${c.text}</p></div>${nav("back1", "card:" + (S.card + 8) % 9, "The card before", A.svg(A.line("M80 8 22 90v0L18 100 22 110 80 192", "#fdf6dc", 6), "0 0 100 200"), { cls: "arrow at", style: at(30, 262, 88, 196) })}${nav("next1", "card:" + (S.card + 1) % 9, "The next card", A.svg(A.line("M20 8 78 90v0L82 100 78 110 20 192", "#fdf6dc", 6), "0 0 100 200"), { cls: "arrow at", style: at(1162, 262, 88, 196) })}`;
    }
    return `<h2 class="sr-only">Stamps</h2><div class="scallop"></div>${purse()}<div class="rounds">${keys(KIND).map((k, i) => nav("round:" + k, "kind:" + k, ROUND[k], A.svg(A.c(50, 50, 50, "#ebe4cc") + A.c(50, 50, 39, KIND[k][2]) + A.g(SIGN[k], "translate(22 22) scale(.56)")), { cls: "at", style: at(120 + i * 119.500, 13, 84, 84) })).join("")}${nav("totoday", "open:today", "", "Today", { cls: "chip at", style: at(700, 47, 176, 41) })}</div>
      <div class="cards">${CARDS.map((c, i) => nav("card:" + i, "card:" + i, `${c.title}: ${W.G.stamps[c.id].length} of ${c.marks.length} stamps`, cardArt(c, 363, 215))).join("")}</div>`;
  }

  /* ---- S4: today ---- */
  const BLOB = "M110 0C178 0 219 42 218 100C217 136 199 150 203 184C209 226 172 246 112 246C52 246 14 228 20 188C24 152 1 138 1 98C1 40 44 0 110 0Z";
  const SCENE = {
    bram: ["#f3f5c4", "#b8d058", A.g(A.animal("wren"), "translate(66 112) scale(.92)") + A.line("M140 128q8-8 4-16M150 134q14-12 8-28", "#7a5a3c", 4)],
    ines: ["#e2ecfa", "#78d4c0", A.line("M72 168q20-24 38-6t40-12", "#c93a34", 13) + A.line("M78 172l-10 14M88 170l-4 16", "#c93a34", 5)],
    odile: ["#cfe0f4", "#7a92cc", A.g(A.MADE.lantern, "translate(66 98) scale(.9)")],
    look: ["#fbf0d8", "#e8c060", A.line("M126 160l22 20", A.INK, 11) + A.c(108, 142, 27, A.INK) + A.c(108, 142, 20, "#fdf6da") + A.g(A.animal("wall"), "translate(90 124) scale(.36)")],
    sea: ["#1c2a6a", "#1f8f9a", A.line("M50 150q10-10 20 0t20 0 20 0 20 0 20 0M62 170q10-10 20 0t20 0 20 0 20 0", "#7ff0e0", 4) + A.c(84, 84, 2, "#fff") + A.c(142, 96, 2, "#fff") + A.c(66, 108, 2, "#fff")],
  };
  function drawToday() {
    const sky = (() => { const roll = A.dice(29); let s = ""; for (let i = 0; i < 26; i++) { const x = roll() * 2400 - 560, y = 30 + roll() * 430, z = .4 + roll() * .700; s += A.g(A.e(0, 0, 34, 12, "#fff") + A.e(26, -11, 24, 11, "#fff"), `translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${z.toFixed(2)})`); } return `<g opacity=".32">${s}</g>`; })();
    const hill = (x) => 516 + ((x - 640) / 640) ** 2 * 50, trees = [[40, 1], [152, .9], [252, 1.300], [308, 1], [418, 1], [520, 1], [786, 1.200], [840, 1], [952, 1], [1052, 1.300], [1106, 1], [1218, 1], [-90, 1.200], [1370, 1.100]].map(([x, z]) => A.g(A.r(-3, -8, 6, 12, "#6aa07c") + A.c(0, -20, 12, "#90c2a3") + A.c(-9, -13, 8, "#90c2a3") + A.c(9, -13, 8, "#90c2a3"), `translate(${x} ${hill(x) + 4}) scale(${z})`)).join("");
    let land = "M-700 1200"; for (let x = -700; x <= 1980; x += 20) land += `L${x} ${hill(x).toFixed(1)}`;
    const place = [[45, 178, -5], [287, 152, -3], [525, 130, 0], [775, 152, 3], [1016, 178, 5]];
    return `<h2 class="sr-only">Today</h2><svg class="full" viewBox="0 0 1280 720" aria-hidden="true"><clipPath id="disc"><circle cx="110" cy="108" r="73"/></clipPath>${sky}${trees}${A.p(land + "L1980 1200Z", "#d7e79e")}</svg>${purse()}
      <div class="blobs">${TODAY.map((t, i) => { const n = W.progress(t.id), [top, low, art] = SCENE[t.id], ring = 2 * Math.PI * 80, dark = t.id === "sea"; return nav("t:" + t.id, "task:" + t.id, `${t.who}: ${t.title}${/\?$/.test(t.title) ? "" : "."} ${n} of ${t.steps}`, A.svg(A.p("M88 232h48q18 10 4 26-28 12-52 0-14-14 0-26z", "var(--blob)", 'class="tail"') + A.c(124, 276, 6, "var(--blob)", 'class="tail"') + A.p(BLOB, "var(--blob)") + A.g(A.c(110, 108, 88, "var(--rim)") + `<g clip-path="url(#disc)">${A.r(37, 35, 146, 146, top) + A.e(110, 196, 120, 62, low)}${art}</g>` + (n ? A.c(110, 108, 80.500, "none", `stroke="#4c62c8" stroke-width="14" stroke-dasharray="${(ring * n / t.steps).toFixed(1)} 999" transform="rotate(-90 110 108)"`) : "")) + text(100, 80, 38, n, dark ? "#fff" : "#574b44", 'font-weight="700"') + text(128, 92, 22, "/" + t.steps, dark ? "#cfe0ff" : "#8a7c6c") + `<g color="var(--pay)">${t.pay ? A.g(A.pebble, "translate(48 190) scale(.62)") + text(136, 228, 32, W.G.claimed[t.id] ? "✓" : t.pay, "var(--pay)", 'font-weight="700"') : text(110, 226, 22, "no pebbles", "var(--pay)")}</g>`, "0 0 220 284"), { cls: "blob at", style: at(...place[i].slice(0, 2), 218, 281) + `;--tilt:${place[i][2]}deg` }); }).join("")}</div>
      <p class="ribbon at" style="${at(490, 474, 300, 86)}">${A.svg(A.p("M26 36 4 42l16 20-15 22q28-6 52-8V52zM274 36l22 6-16 20 15 22q-28-6-52-8V52z", "#3a48b4") + A.p("M18 16q132-24 264 0l-4 54Q150 48 22 70z", "#4f60e0"), "0 0 300 86")}<span id="rib"></span></p>
      <div class="tell at" style="${at(240, 575, 800, 110)}"><h3 id="what"></h3><p id="hint"></p><p id="todo"></p></div>`;
  }
  function pickToday(k) {
    const id = k.split(":")[1], t = TODAY.find((x) => x.id === id); if (!t) return; const n = W.next(id); S.task = id;
    for (const b of $("app").querySelectorAll(".blob")) b.classList.toggle("on", b.dataset.k === k);
    $("rib").textContent = t.who; $("what").textContent = t.title; $("hint").textContent = n.say; $("todo").innerHTML = n.act ? `<kbd>↵</kbd>${esc(n.act)}` : "";
  }

  /* ---- S5: papers ---- */
  const HELLO = () => ["Hello, island", "Here until the next boat", "Will sweep for quinces", "Not lost, only early", ...(W.G.seen.wren ? ["It was the wren"] : [])], NAMES = ["Newcomer", "Marin", "Rowan", "Sasha", "Imke"];
  function drawPapers() {
    const G = W.G, done = ["bram", "ines", "odile"].filter((f) => G.done[f]), titles = W.titles();
    let pat = ""; for (let r = 0; r < 6; r++) for (let q = 0; q < 14; q++) pat += A.g(A.line("M4 40q18-30 36 0t36 0M14 62q13-20 26 0t26 0M40 20q0-14 8-18M40 20q0-12-8-14", "#eef8dd", 3), `translate(${q * 84 + (r % 2) * 42 - 30} ${r * 76 - 6})`);
    const emboss = A.e(118, 214, 118, 30, "#f7f6da") + A.p("M8 206q20-60 78-66 60-12 92 28 40 4 50 40z", "#f7f6da") + A.line("M26 196q40-30 84-18t92-8M44 176q36-24 72-14t66 0", "#dcebc8", 4) + A.line("M120 146Q112 96 90 60", "#f7f6da", 14) + [[90, 50, 34], [56, 66, 26], [122, 60, 28], [84, 26, 24], [40, 48, 16]].map(([x, y, r]) => A.c(x, y, r, "#f7f6da")).join("") + A.line("M70 56q14-10 30-4M46 70q8-8 18-4M112 62q8-6 18-2", "#dcebc8", 4);
    const mark = (id, i) => A.g(A.c(0, 0, 41, "none", `stroke="${["#a8503c", "#4a6fa8", "#5d8a3c"][i]}" stroke-width="4"`) + A.c(0, 0, 34, "none", `stroke="${["#a8503c", "#4a6fa8", "#5d8a3c"][i]}" stroke-width="2"`) + text(0, -2, 19, PEOPLE[id].name, ["#a8503c", "#4a6fa8", "#5d8a3c"][i], 'font-weight="700"') + text(0, 17, 14, "thanks", ["#a8503c", "#4a6fa8", "#5d8a3c"][i]), `translate(${[60, 156, 120][i]} ${[60, 44, 130][i]}) rotate(${[-14, 9, -4][i]})`);
    return `<div class="booklet at" style="${at(58, -30, 1164, 688)}"></div><h2 class="papers at" style="${at(401, 40, 478, 44)}"><span>ISLAND PAPERS</span></h2>
      <div class="band at" style="${at(72, 96, 1136, 438)}">${A.svg(pat, "0 0 1136 438", 'preserveAspectRatio="xMidYMid slice"')}</div>
      <div class="face0 at" style="${at(147, 163, 288, 284)}">${A.svg(`<clipPath id="oval"><rect x="8" y="8" width="272" height="268" rx="64"/></clipPath><g clip-path="url(#oval)"><svg x="14" y="14" width="260" height="256" viewBox="640 140 420 414" preserveAspectRatio="xMidYMid slice">${A.scene(G.place, 1, {}).replaceAll("url(#sky)", "#a8d8ec").replaceAll('id="sky"', "")}</svg>` + `<svg x="14" y="14" width="260" height="256" viewBox="0 0 260 256">${A.g(A.head("you", { hat: !!G.made.hat }), "translate(-8 10) scale(2.76)")}</svg></g>` + A.p("M88 0Q0 0 0 86v112q0 86 88 86h112q88 0 88-86V86Q288 0 200 0zM74 14q-60 0-60 60v136q0 60 60 60h140q60 0 60-60V74q0-60-60-60z", "#faf9e0", 'fill-rule="evenodd"'), "0 0 288 284")}</div>
      <p class="rank at" style="${at(124, 448, 246, 62)}"><span>${done.length === 3 ? "One of Us" : "Island Guest"}</span></p>
      ${nav("hello", "turn:hello", `Your greeting: ${S.hello}. Change it`, S.hello, { cls: "bubble at", style: at(485, 110, 0, 68) })}
      <p class="row at" style="${at(490, 188, 566, 76)}">${A.svg(A.p("M4 74q46-34 92 0z", "#4f9a5c") + A.line("M50 60V24M50 26q-18-12-28 4M50 26q18-12 28 4", "#4f9a5c", 8))}<b>Fennel Holm</b>${A.svg(A.MATS.quince)}<span>${G.tasted ? "Quinces" : "No fruit yet"}</span></p>
      ${nav("title", "turn:title", `Your title: ${S.title}. Change it`, S.title, { cls: "row at", style: at(490, 266, 566, 78) })}
      ${nav("name", "turn:name", `Your name here: ${S.name}. Change it`, S.name, { cls: "row big at", style: at(490, 346, 566, 98) })}
      <p class="row last at" style="${at(490, 450, 566, 72)}">${A.svg(A.pebble, "6 6 66 56")}<span>${W.G.pebbles} pebbles, ${titles.length === 1 ? "one title" : titles.length + " titles"}</span></p>
      <div class="palm at" style="${at(945, 296, 246, 240)}">${A.svg(emboss + done.map(mark).join(""), "0 0 246 240")}</div>
      <p class="reg at" style="${at(140, 606, 520, 38)}">Came ashore at ${G.stamps.ashore[0]}</p><p class="arrows at" aria-hidden="true" style="${at(676, 606, 456, 38)}">${"<i></i>".repeat(20)}</p>`;
  }

  /* ---- S6: handmade ---- */
  const TABS = [["all", "Everything", A.p([20, 44, 68].map((y) => [20, 44, 68].map((x) => `M${x - 8} ${y - 8}h20v20h-20z`).join("")).join(""), "currentColor")], ...keys(THINGS).map((k) => [k, `With ${THINGS[k][0].replace("washed-up ", "a ")}`, A.MATS[k]]), ["ready", "Ready to make", A.line("M20 52l20 22 40-46", "currentColor", 13)], ["made", "Made", A.p("M50 10l12 26 28 3-21 19 6 29-25-15-25 15 6-29-21-19 28-3z", "currentColor")]];
  const inTab = () => keys(RECIPES).filter((id) => S.tab === "all" || (S.tab === "ready" ? !W.G.made[id] && !W.lacks(id).length : S.tab === "made" ? W.G.made[id] : S.tab in RECIPES[id].needs));
  const needs = (id) => `<ul class="needs">${Object.entries(RECIPES[id].needs).map(([k, n]) => `<li>${A.svg(A.MATS[k])}<span>${THINGS[k][0]}</span><i></i><b class="${W.G.bag[k] < n && !W.G.made[id] ? "few" : ""}">${W.G.bag[k]}</b><em>/ ${n}</em></li>`).join("")}</ul>`;
  const heading = (id) => `<h3>${A.svg(A.r(0, 0, 100, 100, "#845c28", 20) + A.g(A.ICONS.handmade.replaceAll(A.INK, "#fff").replaceAll("#fbe2c4", "#d8b888"), "translate(2 2) scale(.96)"))}<span>${RECIPES[id].name}</span></h3><p class="size">${A.svg(A.r(6, 6, 88, 88, "none", 20, 'stroke="#845c28" stroke-width="8"') + A.r(16, 56, 30, 30, "#f0982c", 8) + [30, 52, 74].map((x) => [28, 50].map((y) => A.c(x, y, 4, "#845c28")).join("")).join(""))}<span>${RECIPES[id].size}</span><em>${W.G.made[id] ? `Made at ${W.G.made[id]}` : RECIPES[id].note || "For whoever likes it"}</em></p>`;
  const cardBack = (() => { const roll = A.dice(51); let s = A.r(0, 0, 122, 180, "#fbf9e6", 7) + A.r(6, 6, 110, 168, "#e4daaa", 2); for (let i = 0; i < 15; i++) s += A.g(A.line("M0 14Q-9 0 0-14 9 0 0 14zM0 14v7", ["#e6e06c", "#f0cf86", "#efe48e"][i % 3], 4) + A.p("M0 14Q-9 0 0-14 9 0 0 14z", ["#e6e06c", "#f0cf86", "#efe48e"][i % 3]), `translate(${(20 + i % 4 * 27 + roll() * 6).toFixed(0)} ${(26 + Math.floor(i / 4) * 42 + roll() * 8).toFixed(0)}) rotate(${(roll() * 80 - 40).toFixed(0)})`); return s; })();
  function drawHandmade() {
    if (S.recipe) {
      const id = S.recipe, made = W.G.made[id], few = W.lacks(id), where = RECIPES[id].at;
      return `<div class="desk"></div><div class="board at" style="${at(23, 20, 1232, 680)}"></div><div class="left at" style="${at(88, 62, 534, 100)}">${heading(id)}</div>
        <div class="photo at" style="${at(90, 176, 530, 450)}">${A.svg(A.g(A.MADE[id], "translate(-8 -8) scale(1.16)"), "-14 -8 128 116")}</div>
        <h4 class="at" style="${at(676, 86, 520, 40)}">What it takes</h4><div class="list at" style="${at(664, 128, 557, 438)}">${needs(id)}</div>
        ${made ? nav("make", where ? "walk:" + where : "open:papers", "", where ? "Go and see it" : "You are wearing it", { cls: "make at", style: at(791, 580, 303, 62) }) : few.length ? nav("make", "find:" + few[0], "", `Find ${THINGS[few[0]][0].replace("washed-up", "a")}`, { cls: "make few at", style: at(791, 580, 303, 62) }) : nav("make", "make:" + id, "", "Make it", { cls: "make at", style: at(791, 580, 303, 62) })}
        <p class="was at" style="${at(90, 642, 530, 34)}">${made ? where ? `Made. It stands at ${PLACES[where].name}. ✓` : "Made. It is on your head. ✓" : few.length ? `Missing: ${few.map((k) => THINGS[k][0]).join(", ")}` : "You have everything."}</p>`;
    }
    const list = inTab();
    return `<h2 class="sr-only">Handmade</h2><div class="strip at" style="${at(249, 6, 782, 104)}">${A.svg(A.p("M24 62a40 40 0 0 1 63-32 40 34 0 0 1 65-4 40 34 0 0 1 65-2 40 34 0 0 1 65-1 40 34 0 0 1 65 0 40 34 0 0 1 65 0 40 34 0 0 1 65 0 40 34 0 0 1 65 1 40 34 0 0 1 65 2 40 34 0 0 1 65 4 40 40 0 0 1 63 32 40 40 0 0 1-63 32 40 34 0 0 1-65 4 40 34 0 0 1-65 2 40 34 0 0 1-65 1 40 34 0 0 1-65 0 40 34 0 0 1-65 0 40 34 0 0 1-65 0 40 34 0 0 1-65-1 40 34 0 0 1-65-2 40 34 0 0 1-65-4 40 40 0 0 1-63-32z", "#f4f7e1"), "0 0 782 104", 'preserveAspectRatio="none"')}<span class="tabname" id="tabname"></span><kbd class="l">Q</kbd><kbd class="r">E</kbd>${TABS.map(([id, name, art], i) => nav("tab:" + id, "tab:" + id, name, A.svg(art), { cls: "tab1" + (S.tab === id ? " on" : ""), style: `--i:${i}`, more: `aria-pressed="${S.tab === id}"` })).join("")}</div>
      <div class="sheets">${list.map((id) => nav("r:" + id, "recipe:" + id, `${RECIPES[id].name}, ${W.G.made[id] ? "made" : W.lacks(id).length ? "something is missing" : "ready to make"}`, A.svg(cardBack + `<svg x="17" y="42" width="88" height="96" viewBox="0 0 100 100">${A.MADE[id]}</svg>` + (RECIPES[id].note ? A.g(A.p("M50 86Q8 56 14 32q14-24 36 0 22-24 36 0 6 24-36 54z", "#f0982c", 'stroke="#fff" stroke-width="8"'), "translate(84 10) scale(.28)") : "") + (W.G.made[id] ? A.line("M88 158l8 8 14-18", "#6d4c24", 5) : W.lacks(id).length ? "" : A.c(100, 158, 7, "#4fa552")), "0 0 122 180"))).join("") || `<p class="none">Nothing under this one yet.</p>`}</div><div class="side at" style="${at(738, 124, 518, 538)}" id="side"></div>`;
  }
  function pickHandmade(k) { const [kind, id] = k.split(":"); if (S.recipe) return; if (kind === "r") $("side").innerHTML = heading(id) + `<div class="list">${needs(id)}</div>`; const t = TABS.findIndex((x) => x[0] === (kind === "tab" ? id : S.tab)); $("tabname").textContent = TABS[t][1]; $("tabname").style.setProperty("--i", t); }

  /* ---- S7: small lives ---- */
  const SHADOW = "#ded3a4";
  const ghost = keys(BODY1()).reduce((o, f) => { o[f] = A.animal(BODY1()[f]).replace(/#[0-9a-f]{3,8}\b/gi, SHADOW); return o; }, {});
  function BODY1() { return Object.fromEntries(FAMILIES.map(([f, l]) => [f, keys(l)[0]])); }
  function drawLives() {
    const seen = W.G.seen, near = PLACES[W.G.place].life, only = S.near;
    const cells = []; for (let row = 0; row < 5; row++) FAMILIES.forEach(([f, l]) => { const id = keys(l)[row], hide = only && !near.includes(id); cells.push(nav("l:" + id, "animal:" + id, seen[id] ? LIFE[id].name : `Not met yet. ${LIFE[id].where.map((p) => PLACES[p].name).join(", ")}`, A.svg(seen[id] ? A.animal(id) : ghost[f]), { cls: (seen[id] ? "seen" : "") + (hide ? " away" : "") })); });
    const pop = S.animal && (() => { const l = LIFE[S.animal], q = seen[l.id]; return `<div class="pop" role="dialog" aria-label="${q ? l.name : "Not met yet"}"><div class="plate">${A.svg(q ? A.animal(l.id) : ghost[l.family])}</div><div><h3>${q ? l.name : "Not met yet"}</h3><p>${q ? `First looked at ${q.at}, at ${PLACES[q.place].name.toLowerCase().replace(/^where/, "the place where")}.` : `Somebody small lives ${l.where.map((p) => "at " + PLACES[p].name.toLowerCase().replace(/^where/, "the place where")).join(", or ")}.${l.family === "bat" ? " It comes out late in the day." : ""}`}</p>${W.canShow() && q ? button("show", "show:" + l.id, "Show it to Bram") : q ? "" : button("find", "find:" + l.where[0], "Look at the map")}${button("shut", "shut", "Close the page", "plain")}</div></div>`; })();
    return `<div class="under"${pop ? " inert" : ""}><h2 class="sr-only">Small Lives</h2><i class="rule" style="--y:93"></i><i class="rule" style="--y:661"></i>
      <div class="duo at" style="${at(57, 36, 148, 78)}"><span class="tabname" id="tabname"></span><kbd class="l">Q</kbd><kbd class="r">E</kbd>${nav("near:0", "near:0", "Everybody", A.svg(A.ICONS.lives.replaceAll(A.INK, "currentColor")), { cls: only ? "" : "on", more: `aria-pressed="${!only}"` })}${nav("near:1", "near:1", "Only who lives here", A.svg(A.p("M50 92Q18 56 18 38a32 32 0 0 1 64 0q0 18-32 54z", "currentColor") + A.c(50, 38, 12, "#f4f7e1")), { cls: only ? "on" : "", more: `aria-pressed="${only}"` })}</div>
      <p class="slip at" style="${at(22, 106, 300, 52)}"><span id="slip">${S.animal ? (seen[S.animal] ? LIFE[S.animal].name : "Not met yet") : ""}</span></p><div class="book">${cells.join("")}</div></div>${pop || ""}`;
  }
  function pickLives(k) { const [kind, id] = k.split(":"); if (kind === "l") $("slip").textContent = W.G.seen[id] ? LIFE[id].name : "Not met yet"; if ($("tabname")) $("tabname").textContent = (kind === "near" ? id === "1" : S.near) ? "Around here" : "Everybody"; }

  const VIEWS = {
    map: { draw: drawMap, pick: pickMap, enter: "Walk there" }, stamps: { draw: drawStamps, enter: "Look closer" }, today: { draw: drawToday, pick: pickToday },
    papers: { draw: drawPapers, enter: "Change" }, handmade: { draw: drawHandmade, pick: pickHandmade, enter: "Look closer" }, lives: { draw: drawLives, pick: pickLives, enter: "Turn the page" },
  };

  /* ---- what is on the screen ---- */
  function render(k) {
    const v = S.view, app = $("app"), open = v in VIEWS; stage.dataset.view = v; stage.classList.toggle("lamp", S.lamp); stage.classList.toggle("shining", v === "end"); stage.dataset.stage = W.stage();
    drawPlace(); $("things").inert = v !== "scene" || S.saying; $("home").inert = v !== "home"; $("home").classList.toggle("out", v === "home"); $("note").hidden = open;
    if (v === "home") drawHome();
    app.hidden = !open; if (open) { const scroll = app.scrollTop; app.className = v + (S.recipe && v === "handmade" ? " one" : "") + (S.card != null && v === "stamps" ? " one" : ""); app.innerHTML = VIEWS[v].draw() + (S.gift ? `<div class="gift" role="dialog" aria-label="Pebbles">${A.svg(A.p("M40 30Q380-26 730 30q50 30 40 130-6 70-30 100 10 90-60 112-300 40-590 0-66-30-54-110Q-4 210 0 130 4 50 40 30z", "#fffae4") + `<svg x="150" y="256" width="474" height="130" viewBox="0 0 474 130">${A.c(237, 260, 250, "#aab9fd") + A.p("M120 60q50-40 90-20 10 30-40 60-60 0-50-40zM280 50q60-20 90 30-10 40-50 20-50-10-40-50z", "#58c090") + A.p("M214 34q22 8 46 0-4 14-12 14h-22q-10 0-12-14z", "#c8504c") + A.line("M237 34V6", A.INK, 3) + A.p("M240 8l16 20h-16z", "#fff")}</svg>`, "0 0 774 394", 'preserveAspectRatio="none"')}<h3>Pebbles for you</h3>${nav("thanks", "thanks", `${S.gift} pebbles. Go on`, `<i>${A.svg(A.pebble, "6 6 66 56")}</i>${S.gift}`)}</div>` : ""); app.scrollTop = scroll; if (S.gift) for (const x of [...app.children].slice(0, -1)) x.inert = true; }
    pills(); if (k !== null) focus(k);
  }
  function focus(k) { const e = (k && stage.querySelector(`[data-k="${CSS.escape(k)}"]`)) || [...stage.querySelectorAll(".nav")].find(usable); if (e) { e.focus({ focusVisible: true }); picked(e); } }
  const usable = (e) => !e.closest("[inert],[hidden]") && e.checkVisibility();

  /* The hand stands beside whatever is chosen, and the name of it is written large. */
  function picked(e) {
    if (!e?.classList.contains("nav")) return; const k = e.dataset.k; if (S.k !== k) { S.k = k; ping(520); }
    for (const o of stage.querySelectorAll(".nav.sel")) o.classList.remove("sel"); e.classList.add("sel");
    if (S.view === "home") $("title").textContent = HOME.find((h) => h[0] === k)?.[1] ?? $("title").textContent;
    else VIEWS[S.view]?.pick?.(k); pills(); hand();
  }
  function hand() {
    const e = stage.querySelector(".nav.sel"), h = $("hand"), on = e && usable(e) && (S.view !== "scene" && S.view !== "end"); h.classList.toggle("on", !!on); if (!on) return;
    const a = stage.getBoundingClientRect(), b = e.getBoundingClientRect(), rem = parseFloat(getComputedStyle(document.documentElement).fontSize); let x = b.right - a.left - 1.300 * rem, y = b.bottom - a.top - 1.100 * rem;
    if (S.view === "map" && e.classList.contains("cell")) { x -= b.width / 2 - rem; y -= b.height / 2 - rem; } if (S.view === "today" && e.classList.contains("blob")) y -= b.height * .180; if (S.view === "papers" && e.classList.contains("row")) x = Math.min(x, a.width - 5 * rem);
    if (S.view === "home") { const p = $("phone"); y -= p.getBoundingClientRect().top - a.top - p.offsetTop; } // where it will be when the phone has arrived
    h.style.transform = `translate(${Math.min(x, a.width - 4.800 * rem).toFixed(1)}px,${Math.min(y, a.height - 5 * rem).toFixed(1)}px) rotate(-8deg)`;
  }
  /* The two lines at the bottom right say what Esc and Enter do now. They are buttons too. */
  function pills() {
    const v = S.view, e = stage.querySelector(".nav.sel"), kind = e?.dataset.act?.split(":")[0]; let list = [];
    if (S.gift || S.saying) list = [];
    else if (v === "home") list = [["Esc", "Pocket it", "away"], ["↵", { lamp: S.lamp ? "Lamp off" : "Lamp on", bell: S.sound ? "Bell off" : "Bell on", wait: "Wait" }[kind] || "Open", "enter"]];
    else if (v === "scene") list = [["W", "Wait", "wait"], ["P", "Phone", "home"]];
    else if (v === "end") list = [];
    else { const back = S.animal || S.recipe || S.card != null ? "Back" : "Close"; list = [["Esc", back, "back"]]; if (!S.animal && !(S.recipe && v === "handmade") && S.card == null && VIEWS[v].enter && !["tab", "near", "kind", "open"].includes(kind)) list.push(["↵", VIEWS[v].enter, "enter"]); }
    const html = list.map(([key, label, act]) => `<button type="button" class="pill" data-act="${act}"><kbd>${key}</kbd>${label}</button>`).join(""); if (S.pills !== html) { const had = $("pills").contains(document.activeElement) && document.activeElement.dataset.act; $("pills").innerHTML = S.pills = html; if (had) ($("pills").querySelector(`[data-act="${had}"]`) || stage.querySelector(".nav.sel"))?.focus(); }
  }

  /* ---- what one can do ---- */
  function view(v, k) { S.view = v; S.animal = S.recipe = S.gift = null; S.card = null; say(); render(k); }
  function toScene(k, words) {
    const end = W.away(); S.lamp = false;
    if (end) { S.view = "end"; S.drawn = ""; note(); S.step = end === "end" ? 0 : ENDING.length - 1; ending(); return; }
    view("scene", k ?? (W.people()[0] ? "p:" + W.people()[0] : undefined)); note(words ?? PLACES[W.G.place].name);
  }
  const ENDING = ["The phone goes dark. A moment later the sea does not. Every wave that touches the planks lights up, and goes out.", "It has done this every night, but the phone was brighter. Odile holds her hat over the lantern. Ines shares the scarf. Bram says nothing.", "The first quiet day on Fennel Holm is over. Nothing here needs you until the boat comes. Stay as long as you like."];
  function ending() { const last = S.step === ENDING.length - 1; say("The Jetty, " + W.clock(), ENDING[S.step], last ? [["again", "again", "Another first day"], ["phone", "home", "Take the phone out"]] : [["more", "ending", "Stay"]]); render(last ? "again" : "more"); ping(...(last ? [392, 494, 587, 784] : [392, 587])); }

  const ACT = {
    open(id) { S.tab = "all"; view(id, { map: "to:" + W.G.place, today: "t:" + (TODAY.find((t) => W.next(t.id).claim) || ["odile", "bram", "ines", "look", "sea"].map((x) => TODAY.find((t) => t.id === x)).find((t) => !W.G.done[t.id]) || TODAY[4]).id, stamps: "card:0", papers: "title", handmade: "r:lantern", lives: "l:" + (keys(W.G.seen).at(-1) || "wren") }[id]); ping(523, 784); },
    home() { const lit = S.view === "end"; view("home", S.from || "today"); note(lit ? "The water went dark as soon as you lit the screen." : W.stage() === 3 && !W.G.ended ? NIGHT : ""); ping(440, 660); },
    away() { S.from = S.k; toScene(); ping(660, 440); },
    back() { if (S.gift) return ACT.thanks(); if (S.animal) return ACT.shut(); if (S.recipe) { const id = S.recipe; S.recipe = null; return render(inTab().includes(id) ? "r:" + id : "tab:" + S.tab); } if (S.card != null) { const i = S.card; S.card = null; return render("card:" + i); } S.from = S.view; ACT.home(); },
    enter() { stage.querySelector(".nav.sel")?.click(); },
    lamp() { S.lamp = !S.lamp; render("lamp"); note(S.lamp ? "The lamp is on. It reaches as far as your boots." : ""); ping(S.lamp ? 880 : 440); },
    bell() { bell(); render("bell"); },
    wait() { const fresh = W.wait(), inHome = S.view === "home"; render(inHome ? "wait" : S.k); note(`You wait a while. It is ${W.clock()}${W.stage() < 3 ? ", and others have come out" : ""}. ${pack(fresh)}`); ping(392, 440, 494); },
    walk(id) { const same = W.G.place === id, fresh = W.go(id); S.from = "today"; toScene(undefined, `${PLACES[id].name}, ${W.clock()}. ${same ? "" : pack(fresh)}`); ping(330, 392); },
    square(q) { const s = square(...q.split(",").map(Number)); if (s.place) return ACT.walk(s.place); $("flag").textContent = s.ground === "Too wet to walk" ? "Too wet to walk" : "Nobody and nothing"; },
    task(id) { S.task = id; const n = W.next(id); if (n.claim) { S.gift = W.claim(id); render("thanks"); return ping(523, 659, 784, 1047); } if (n.map) { ACT.open("map"); return focus("who:" + n.map); } if (n.place) { ACT.open("map"); return focus("to:" + n.place); } if (n.card) { ACT.open("handmade"); return ACT.recipe(n.card); } if (n.app) { ACT.open(n.app); return focus(W.next(id).app === "map" ? "sq:C4" : null); } if (n.away) return ACT.away(); if (n.talk) { toScene("p:" + n.talk); return ACT.talk(n.talk); } },
    thanks() { S.gift = null; ACT.open("today"); },
    kind(k) { focus("card:" + CARDS.findIndex((c) => c.kind === k)); }, card(i) { const from = S.card != null; S.card = +i; render(from ? S.k : "next1"); },
    tab(id) { S.tab = id; render("tab:" + id); }, recipe(id) { S.recipe = id; render("make"); },
    make(id) { if (W.make(id)) { render("make"); ping(392, 523, 659); } },
    find(what) { ACT.open("map"); focus("to:" + (THINGS[what]?.[1] ?? what)); },
    near(n) { S.near = n === "1"; render("near:" + n); }, animal(id) { S.animal = id; render(W.canShow() && W.G.seen[id] ? "show" : W.G.seen[id] ? "shut" : "find"); }, shut() { const id = S.animal; S.animal = null; render("l:" + id); },
    turn(what) { const list = { hello: HELLO(), title: W.titles(), name: NAMES }[what]; S[what] = list[(list.indexOf(S[what]) + 1) % list.length]; render(what); ping(587); },
    take(i) { const t = W.take(+i); if (!t) return; const left = W.things()[0]; render(left ? "m:" + left.i : W.people()[0] ? "p:" + W.people()[0] : undefined); note(`${t.n > 1 ? t.n + " " : "One "}${THINGS[t.id][0]}. ${W.G.bag[t.id]} in the bag.`); ping(494, 740); },
    look(id) { const l = W.look(id); if (!l) return; const more = W.life().find((x) => !W.G.seen[x]); render(more ? "a:" + more : "a:" + id); note(l.first ? `${l.name}. You look at it. It looks at you. It is in the book now.` : `The ${l.name.toLowerCase()} is still there.`); ping(l.first ? 784 : 587, 988); },
    scarf() { if (W.findScarf()) { S.from = "map"; render(); note("The scarf, wet at one end. Ines is still at the lookout."); ping(494, 740, 988); } },
    talk(p) { const t = W.talk(p); if (!t) return; if (t.done) S.from = "today"; speak(p, t); },
    show(id) { const t = W.show(id); if (!t) return; if (t.done) S.from = "today"; view("scene", null); speak("bram", t); },
    bye(p) { say(); render("p:" + p); note(); },
    ending() { S.step++; ending(); },
    again() { start(); },
  };
  function speak(p, t) {
    const acts = t.done ? [["phone", "home", "Take the phone out"]] : t.more ? [["more", "talk:" + p, "Go on"]] : [...(t.show ? [["book", "open:lives", "Show him the book"]] : []), ["bye", "bye:" + p, t.show ? "Not yet" : "I will see"]];
    say(PEOPLE[p].name, t.text, acts); render(acts[0][0]); ping(...(t.done ? [523, 659, 784] : [440 + p.charCodeAt(0) % 7 * 30]));
  }

  /* ---- keys and pointer ---- */
  function step(dx, dy) {
    const from = stage.querySelector(".nav.sel"), all = [...stage.querySelectorAll(".nav")].filter(usable); if (!all.length) return; if (!from || !all.includes(from)) return focus();
    const mid = (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r]; }, [x, y, a] = mid(from); let best = null, least = 1e9;
    for (const e of all) { if (e === from) continue; const [u, v, b] = mid(e), along = (u - x) * dx + (v - y) * dy, off = Math.abs((u - x) * dy + (v - y) * dx), lap = dx ? Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) : Math.min(a.right, b.right) - Math.max(a.left, b.left); if (along < 4) continue; const cost = along + off * 2.200 + (lap > 4 ? 0 : 300); if (cost < least) { least = cost; best = e; } }
    if (best) { best.focus({ focusVisible: true }); picked(best); }
  }
  const outside = () => { const a = document.activeElement; return a && a !== document.body && !stage.contains(a); };
  document.addEventListener("keydown", (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || outside()) return; const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key, v = S.view;
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    if (arrow) { ev.preventDefault(); return step(...arrow); }
    if (k === "Enter" && document.activeElement === document.body) { ev.preventDefault(); return ACT.enter(); }
    if (ev.repeat) return;
    if (k === "Escape") { if (S.saying) return S.view === "end" ? undefined : stage.querySelector("#acts .nav:last-child")?.click(); if (v === "home") return ACT.away(); if (v === "scene") return ACT.home(); return ACT.back(); }
    if (k === "p" && !S.gift) { if (v === "home") ACT.away(); else if (v === "scene" && !S.saying) ACT.home(); }
    if (k === "w" && !S.saying && (v === "scene" || v === "home")) { if (v === "home") focus("wait"); ACT.wait(); }
    if ((k === "q" || k === "e") && !S.animal && !S.recipe) { if (v === "handmade") { const i = TABS.findIndex((t) => t[0] === S.tab); ACT.tab(TABS[(i + (k === "e" ? 1 : TABS.length - 1)) % TABS.length][0]); } else if (v === "lives") ACT.near(S.near ? "0" : "1"); }
  });
  stage.addEventListener("click", (ev) => { const b = ev.target.closest("[data-act]"); if (!b || b.closest("[inert]")) return; if (b.classList.contains("nav")) picked(b); const [act, ...rest] = b.dataset.act.split(":"); ACT[act](rest.join(":")); });
  stage.addEventListener("focusin", (ev) => { if (ev.target.classList.contains("nav") && !ev.target.classList.contains("sel")) picked(ev.target); });
  /* A click beside the buttons does not take the focus away. */
  stage.addEventListener("mousedown", (ev) => { if (!ev.target.closest("button")) ev.preventDefault(); });
  let last = ""; stage.addEventListener("pointermove", (ev) => { const p = ev.clientX + "," + ev.clientY; if (ev.pointerType !== "mouse" || p === last || ev.buttons) return; last = p; const b = ev.target.closest(".nav"); if (b && !b.classList.contains("sel") && usable(b)) { b.focus({ preventScroll: true }); picked(b); } });
  $("app").addEventListener("scroll", () => hand(), { capture: true, passive: true }); addEventListener("resize", () => hand()); $("app").addEventListener("animationend", () => hand());
  $("sound").addEventListener("click", () => { bell(); if (S.view === "home") { drawHome(); picked(stage.querySelector(`[data-k="${S.k}"]`)); } });

  /* ---- start ---- */
  function grain() { const c = document.createElement("canvas"); c.width = c.height = 96; const x = c.getContext("2d"), d = x.createImageData(96, 96), roll = A.dice(8); for (let i = 0; i < d.data.length; i += 4) { const v = roll() < .500 ? 0 : 255; d.data.set([v, v, v, roll() * 10], i); } x.putImageData(d, 0, 0); document.documentElement.style.setProperty("--grain", `url(${c.toDataURL()})`); }
  function start() {
    W = ISLAND.WORLD(); S = { view: "home", k: "", tab: "all", near: false, lamp: false, sound: S?.sound || false, name: NAMES[0], title: W.titles()[0], hello: HELLO0, card: null, drawn: "" };
    say(); render("today"); note(`${W.clock()}. The boat has gone back. Three people on this island could use a hand, and the phone knows who.`);
  }
  const HELLO0 = "Hello, island";
  $("shell").innerHTML = A.p(A.phone(), "#f5f3e4"); $("hand").innerHTML = A.hand; $("dots").innerHTML = `<i></i><button type="button" data-act="away" aria-label="Put the phone away" title="Put the phone away"></button>`;
  $("sig").innerHTML = A.line("M2 19q3-5 6 0M12 19q3-5 6 0M22 19q3-5 6 0M12 12q3-5 6 0M22 12q3-5 6 0M22 5q3-5 6 0", "currentColor", 3) + A.p("M34 20q0-13 9-15 9 2 9 15z", "currentColor"); $("gps").innerHTML = A.c(12, 12, 10.500, "none", 'stroke="currentColor" stroke-width="2.200"') + A.p("M12 19q-5.500-6-5.500-9a5.500 5.500 0 0 1 11 0q0 3-5.500 9z", "currentColor") + A.c(12, 10, 2, "#f5f3e4");
  grain(); start(); document.fonts?.ready.then(() => hand());

  return { get S() { return S; }, get W() { return W; }, ACT, render, focus, start, note };
})();
