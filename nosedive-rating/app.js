// FLATTERY: the phone, the profile and the wall. The rules are in story.js, the drawings in art.js.
// Nothing is drawn while nothing moves. All movement runs on one clock, S.t, moved by tick().
(function () {
  "use strict";
  const { PEOPLE, ROW, ME, STEPS, parts } = STORY;
  const $ = (id) => document.getElementById(id), stage = $("stage");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.6 15.2 8.6 22.8 9.4 17.1 14.5 18.7 22 12 18.1 5.3 22 6.9 14.5 1.2 9.4 8.8 8.6Z"/></svg>';
  const GREET = { desk: "breakfast", orla: "visit", crane: "visit" };

  let day = STORY.DAY();
  /* view: day, glass, wall, end. mode of the phone: write, rate, visit, result. */
  const S = { view: "day", mode: "write", stars: 0, res: null, t: 0, move: null, slide: 0, tab: "today", filter: "", node: null, curve: false, seat: null, talked: 0, sound: false, frozen: false, tried: false };
  const G = () => day.G, here = () => day.now().id, who = () => PEOPLE[here()];
  const first = (id) => PEOPLE[id].name.split(" ")[0];
  const calm = () => still.matches;
  const say = (text) => { $("live").textContent = text; };
  const digits = (el, score) => { const [a, b] = score == null ? ["–", ""] : parts(score); el.children[0].textContent = a; el.children[1].textContent = b; };
  const words = (n) => `${n} star${n === 1 ? "" : "s"}`;

  /* ---- pictures, drawn once ---- */
  function face(canvas, id, mood) { const c = canvas.getContext("2d"); c.clearRect(0, 0, canvas.width, canvas.height); ART.avatar(c, canvas.width, ART.LOOKS[id === "me" ? "ines" : id], mood || "wide"); }
  function small(id, size = 120) { const e = document.createElement("canvas"); e.width = e.height = size; e.setAttribute("aria-hidden", "true"); face(e, id); return e; }
  function shot(name, w, h) { const e = document.createElement("canvas"); e.width = w; e.height = h; e.setAttribute("aria-hidden", "true"); ART.photo(e.getContext("2d"), w, h, name); return e; }

  const size = () => { const r = stage.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };
  const wide = () => { const [w, h] = size(); return w > h; };
  let drawn = "";
  function scene() {
    const [W, H] = size(), step = day.now(), look = ART.LOOKS[step.id], key = [step.scene, step.id, W, H].join();
    if (key === drawn || !W) return; drawn = key;
    const k = Math.min(1.5, devicePixelRatio || 1, 1600 / W), near = $("near"), far = $("far");
    near.width = W * k; near.height = H * k; ART.place(near.getContext("2d"), W * k, H * k, step.scene, look, "true");
    /* Out of focus: drawn small, softened, and stretched by the browser. */
    const f = 420 / Math.max(W, H), c = (far.width = W * f, far.height = H * f, far.getContext("2d")), sharp = document.createElement("canvas");
    sharp.width = far.width * 2; sharp.height = far.height * 2; ART.place(sharp.getContext("2d"), sharp.width, sharp.height, step.scene, look, "wide");
    c.filter = `blur(${step.scene === "table" ? 1.5 : 3}px)`; c.drawImage(sharp, -3, -3, far.width + 6, far.height + 6); c.filter = "none";
  }

  /* ---- where the phone is ---- */
  /* The corners of the phone in the first frame, as parts of its width and height. */
  const FILM = [[.3493, .0381], [.5155, .2139], [.3662, .89], [.213, .6931]];
  let hold = { x: 0, y: 0, w: 300, W: 0, H: 0 };
  function measure() {
    const [W, H] = size(), short = !wide() && S.mode !== "write", tall = short ? 1.24 : 1.914;
    let w, x, y;
    if (wide()) { w = Math.min((H - 40) / 2.018, W * .28); x = Math.max(W * .3 - w * .552, W > 1100 ? 246 : 172); y = (H - w * 2.018) / 2; }
    else { const top = short ? H * .385 : 58, room = H - top - 54; w = Math.min((W - 24) / 1.104, room / (tall + .104)); x = (W - w * 1.104) / 2; y = top + (room - w * (tall + .104)) / 2; }
    hold = { x, y, w, W, H, h: w * (tall + .104) };
    const p = $("phone"); p.classList.toggle("short", short); p.style.setProperty("--w", `${w}px`); p.style.height = `${hold.h}px`; $("day").style.setProperty("--pr", `${x + w * 1.104 + 22}px`);
    const glass = Math.min(W * .94, H * .92 * 1.51); $("glass").style.setProperty("--gw", `${glass}px`); $("glass").style.setProperty("--gt", `${Math.max(H * .022, (H - glass * .74) / 2)}px`);
    $("wall").style.setProperty("--bw", `${Math.max(W < 700 ? 660 : 0, Math.min(W - 34, (H - 150) * 1.81))}px`);
  }
  const upright = () => { const { x, y, w, h } = hold, W = w * 1.104; return [[x, y], [x + W, y], [x + W, y + h], [x, y + h]]; };
  function lying() { const { W, H } = hold, u = Math.min(W, H) * .01, x = wide() ? W * .09 : W * .78, y = H - (wide() ? 4 : 3) * u; return [[x, y - 15 * u], [x + 15 * u, y - 13 * u], [x + 13 * u, y + 2 * u], [x - 7 * u, y - 1 * u]]; }
  function matrix(q, w, h) {
    /* The square to quadrilateral projection, written as a CSS matrix. */
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, ax = x1 - x2, ay = y1 - y2, bx = x3 - x2, by = y3 - y2, d = ax * by - bx * ay;
    const g = (sx * by - bx * sy) / d, k = (ax * sy - sx * ay) / d;
    return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].join()})`;
  }
  const ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const between = (a, b, t) => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]);
  function pose() {
    const p = $("phone"), up = upright(), { W, H, w, h } = hold; let q = null, back = G().down;
    if (S.move?.kind === "film") q = between(FILM.map(([x, y]) => [x * W, y * H]), up, ease((S.move.t - .7) / .9));
    else if (S.move?.kind === "down" || S.move?.kind === "up") { const t = ease(S.move.t / .55), k = S.move.kind === "down" ? t : 1 - t; q = between(up, lying(), k); back = k > .5; }
    else if (G().down) q = lying();
    else if (S.slide || S.move?.kind === "cast") {
      /* Thrown: the top edge goes away from the hand, towards the person. */
      const t = S.slide ? Math.min(1, S.slide / 160) : S.move.t < .45 ? 1 - ease(S.move.t / .45) * 1 : 0;
      if (t) { const dy = t * h * .09, in_ = t * w * .09; q = [[up[0][0] + in_, up[0][1] - dy], [up[1][0] - in_, up[1][1] - dy], [up[2][0], up[2][1] - dy * .35], [up[3][0], up[3][1] - dy * .35]]; }
    }
    p.classList.toggle("back", back); p.style.transform = q ? matrix(q, w * 1.104, h) : `translate(${hold.x}px, ${hold.y}px)`;
  }

  /* ---- the phone ---- */
  const LETTERS = [["QWERTYUIOP", 10.6, 9.4], ["ASDFGHJKL", 14.6, 22], ["ZXCVBNM", 23, 34.5]];
  function buildKeys() {
    /* Places of the letters as in the frame; the end of the lower rows is behind a hand there. */
    const add = (key, label, x, y, wide_) => { const b = document.createElement("button"); b.type = "button"; b.tabIndex = -1; b.textContent = label; b.dataset.key = key; if (wide_) b.className = "wide"; b.setAttribute("aria-label", { " ": "Space", back: "Delete", post: "Post" }[key] || label); b.style.left = `${x - 5.3}cqw`; b.style.top = `${y}cqw`; $("keys").append(b); };
    for (const [row, x, y] of LETTERS) [...row].forEach((l, i) => add(l.toLowerCase(), l, x + i * 8.47, y));
    add("back", "←", 84.5, 34.5); add(" ", "SPACE", 50, 46.4, true); add("post", "POST", 80, 46.4, true);
    $("keys").lastChild.tabIndex = 0;
  }
  function type(key) {
    const t = $("text"); if (key === "post") return post(); const [a, b] = [t.selectionStart, t.selectionEnd];
    if (key === "back") t.setRangeText("", a === b ? Math.max(0, a - 1) : a, b, "end"); else if (t.value.length - (b - a) < t.maxLength) { const start = !t.value.slice(0, a).trim() || /[.!?] $/.test(t.value.slice(0, a)); t.setRangeText(start ? key.toUpperCase() : key, a, b, "end"); }
    sound("key"); ghost(); t.focus({ preventScroll: true });
  }
  function ghost() { const v = $("text").value; $("ghost").children[0].textContent = v + (v && !/\s$/.test(v) ? " " : ""); $("ghost").children[1].textContent = ME.last; }

  let shown = "";
  function phone() {
    const id = here(), p = who(), rating = S.mode !== "write", mineOnly = S.mode === "write" || (S.mode === "result" && id === "desk"), person = mineOnly ? "me" : id;
    $("screen").dataset.mode = S.mode; $("screen").dataset.who = id;
    if (shown !== person) { shown = person; face($("face"), person); $("name").textContent = person === "me" ? ME.name : p.name; const c = $("photo"); c.width = 700; c.height = 564; ART.photo(c.getContext("2d"), 700, 564, person === "me" ? ME.photo : p.photo); }
    digits($("score"), person === "me" ? value("me") : id in G().row ? value(id) : null);
    if (rating && p) {
      $("caption").textContent = id === "orla" ? "No account. No posts." : id === "crane" ? "14:00, about your number." : p.post; $("ask").textContent = id === "orla" ? "Rate … nobody?" : `How was ${first(id)}?`;
      [...$("stars").children].forEach((b, i) => { b.classList.toggle("on", i < S.stars); b.setAttribute("aria-checked", String(i + 1 === S.stars)); b.tabIndex = i + 1 === (S.stars || 1) ? 0 : -1; });
      $("give").textContent = S.stars ? "Slide up to give" : id === "orla" ? "Walk on" : "Choose 1 to 5"; $("give").disabled = !S.stars && id !== "orla"; $("visit").textContent = "Look at the wall";
    }
    if (S.mode === "result") result();
  }
  /* The number shown now: it rolls while a rating travels. */
  function value(id) {
    const m = S.res?.moves.find((x) => x.id === id), now = id === "me" ? G().me : G().row[id];
    if (!m || S.move?.kind !== "cast") return now;
    const at = id === "me" ? (S.res.stars ? 1.5 : .3) : .5; return Math.round(m.from + (m.to - m.from) * ease((S.move.t - at) / .6));
  }
  function result() {
    const r = S.res, list = $("moves");
    $("after").textContent = r.after;
    if (list.dataset.key !== r.key) {
      list.dataset.key = r.key; list.replaceChildren(...r.moves.map(({ id, from, to }) => {
        const li = document.createElement("li"), p = document.createElement("p"), n = document.createElement("strong"); li.className = to > from ? "upward" : "downward";
        p.innerHTML = "<b></b><span></span>"; p.children[0].textContent = id === "me" ? "You" : PEOPLE[id].name; p.children[1].textContent = id === "me" && r.stars ? `${words(r.back)} back` : id === r.id && r.stars ? `${words(r.stars)} from you` : id === "me" ? "for the picture" : to < from ? "pays for it" : "gains by it";
        n.innerHTML = "<span></span><small></small>"; li.append(small(id), p, n); return li;
      }));
    }
    [...list.children].forEach((li, i) => digits(li.lastChild, value(r.moves[i].id)));
  }

  function shell() {
    const step = day.now(), down = G().down;
    $("clock").innerHTML = "<b></b> <span></span>"; $("clock").children[0].textContent = step.time; $("clock").children[1].textContent = step.place;
    $("card").innerHTML = '<span class="long">Supper on the roof, seven o’clock.</span> <b>The door opens at 4.4.</b> <span id="have"></span>'; $("have").textContent = `You have ${parts(G().me).join(" ")}.`;
    $("day").dataset.down = String(down); $("line").textContent = S.mode === "rate" || S.mode === "visit" ? (S.tried ? "“Nobody to give them to. Keep them, dear.”" : `“${who().says}”`) : S.mode === "write" ? "Post your breakfast, and the stars begin." : "";
    $("down").innerHTML = here() === "orla" ? "Put the phone down, sit a minute <kbd>D</kbd>" : "Put the phone down <kbd>D</kbd>"; $("down").classList.toggle("call", here() === "orla");
    if (down) {
      const id = here(), van = id === "sunil" && !day.van();
      $("who").textContent = id === "desk" ? "Your kitchen, without the phone" : `${who().name}, ${who().job[0].toLowerCase()}${who().job.slice(1)}`;
      $("said").textContent = id === "desk" ? "The coffee is still hot. The peach is very good." : S.talked ? `“${who().truth[S.talked - 1]}”${van && S.talked === 1 ? " He has come on foot today." : ""}` : `You say hello. ${first(id)} stops smiling, and looks at you.`;
      $("stay").hidden = id === "desk" || S.talked >= 2; $("stay").textContent = S.talked ? "Stay a little" : "Listen"; $("stay").className = "first"; $("leave").className = $("stay").hidden ? "first" : "";
    }
  }

  /* ---- the profile ---- */
  const TABS = { today: "Today", pictures: "Pictures", given: "Given", taken: "Taken", people: "People" };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function rowOf(on, cls) { const d = el("div", cls); d.innerHTML = [1, 2, 3, 4, 5].map((i) => STAR.replace("<svg", `<svg class="${i <= on ? "on" : "off"}"`)).join(""); d.setAttribute("role", "img"); d.setAttribute("aria-label", words(on)); return d; }
  function taps(id) {
    const d = el("div", "taps"), n = G().taps[id] || 0; d.setAttribute("role", "group"); d.setAttribute("aria-label", `Rate the picture of ${PEOPLE[id].name}`);
    for (let i = 1; i <= 5; i++) { const b = el("button", i <= n ? "on" : ""); b.type = "button"; b.innerHTML = STAR; b.dataset.tap = `${id}:${i}`; b.disabled = !!n || G().down; b.setAttribute("aria-label", words(i)); d.append(b); } return d;
  }
  function replies(p) { const d = el("p", "replies"); d.append(el("i", "", `Comments (${p.replies.length})`)); for (const [who_, text] of p.replies) { const s = el("span"); s.append(el("b", "", PEOPLE[who_].name), " " + text); d.append(s); } return d; }
  function postOf(id) {
    const p = PEOPLE[id], a = el("article", "post"), b = el("div"), by = el("p", "by", `${p.name} `); by.append(el("b", "", parts(G().row[id])[0])); const pair = el("div", "pair"), g = G().given[id];
    pair.append(el("p", "sub", g ? `★ ${words(g.stars)} from you, ${g.time}` : `★ ${30 + ROW.indexOf(id) * 7} people gave it stars`), replies(p), taps(id)); b.append(by, el("p", "what", p.post), pair); a.append(small(id), b); return a;
  }
  const others = () => ROW.concat("me").sort((a, b) => score(b) - score(a)), score = (id) => id === "me" ? G().me : G().row[id], name = (id) => id === "me" ? ME.name : PEOPLE[id].name;
  function listOf(items) { const ul = el("ul", "list"); for (const [id, title, under, n] of items) { const li = el("li"), d = el("div"), s = el("strong"); d.append(el("b", "", title), el("span", "", under)); if (n != null) { s.innerHTML = "<span></span><small></small>"; s.children[0].style.display = "inline"; s.children[0].style.fontSize = "1em"; digits(s, n); } li.append(small(id), d, s); ul.append(li); } return ul; }
  function glass() {
    const g = G(), body = $("gbody"); face($("big"), "me"); $("gname").textContent = ME.name; [$("gone").textContent, $("gtwo").textContent] = parts(g.me); $("gjob").textContent = `${ME.job}\n${ME.at}`;
    if (!$("gtabs").children.length) for (const [id, label] of Object.entries(TABS)) { const b = el("button", "", label); b.type = "button"; b.id = "g-" + id; b.setAttribute("role", "tab"); $("gtabs").append(b); }
    for (const b of $("gtabs").children) { const on = b.id === "g-" + S.tab; b.setAttribute("aria-selected", String(on)); b.tabIndex = on || (S.tab === "keeps" && b.id === "g-today") ? 0 : -1; }
    body.replaceChildren(); const met = g.log.map((l) => l.id).reverse();
    if (S.tab === "today") {
      const a = el("article", "post"), b = el("div"), by = el("p", "by", `${ME.name} `); by.append(el("b", "", parts(g.me)[0])); b.append(by, el("p", "what", g.posted ? `${g.text} ${ME.last}` : "Breakfast. Still on the phone, not yet posted.")); a.append(small("me"), b); body.append(a);
      const s = el("div", "shot"), r = el("div"); s.append(shot(ME.photo, 900, 420), r); const last = g.log.at(-1);
      const line = el("p", "rate-line"); line.append(el("em", "", `★ ${g.posted ? 11 + met.length : 0} people`), " gave your picture stars"); r.append(line);
      if (last) { const d = el("div", "rater"), t = el("div"); t.append(el("b", "", PEOPLE[last.id].name), el("i", "", parts(g.row[last.id])[0])); d.append(small(last.id), t, rowOf(last.stars, "pink")); r.append(d); }
      if (g.posted) { const c = met.concat(ROW.filter((id) => !met.includes(id))).slice(0, 2); r.append(el("p", "by", `Comments (${c.length})`)); for (const id of c) { const q = el("p", "said"); q.append(el("b", "", PEOPLE[id].name), el("span", "", PEOPLE[id].comment)); r.append(q); } }
      body.append(s); for (const id of met.concat(ROW.filter((x) => !met.includes(x))).slice(0, 2)) body.append(postOf(id));
    } else if (S.tab === "pictures") { const d = el("div", "grid"); for (const id of ROW) { const f = el("div"); f.append(shot(PEOPLE[id].photo, 480, 320), el("b", "", PEOPLE[id].name), el("p", "", PEOPLE[id].post), taps(id)); d.append(f); } body.append(d); }
    else if (S.tab === "given") body.append(g.log.length ? listOf(g.log.map((l) => [l.id, `${PEOPLE[l.id].name}: ${words(l.stars)}`, g.given[l.id].after])) : el("p", "", "You have not given a single star today."));
    else if (S.tab === "taken") body.append(g.log.length ? listOf(g.log.map((l) => [l.id, `${words(l.stars)} from ${PEOPLE[l.id].name}`, `${l.time}. What you give is what you get.`])) : el("p", "", "Nobody has given you a star today."));
    else if (S.tab === "people") { const f = S.filter.trim().toLowerCase(), all = others().filter((id) => `${name(id)} ${id === "me" ? ME.job : PEOPLE[id].job}`.toLowerCase().includes(f)); body.append(all.length ? listOf(all.map((id) => { const d = score(id) - (id === "me" ? ME.score : g.start[id]); return [id, name(id), `${id === "me" ? ME.job : PEOPLE[id].job}. ${d ? `${d > 0 ? "Up" : "Down"} ${(Math.abs(d) / 1000).toFixed(3)} since this morning.` : "No change today."}`, score(id)]; })) : el("p", "", "Nobody of that name on the Row."), el("p", "", "The average of the Row never moves. Whatever one gains, another pays.")); }
    else body.append(el("p", "", "This page keeps your words and your stars while it is open, to tell the story. It stores nothing, sends nothing, and knows nothing else about you."), el("p", "", "Everybody on it is invented and drawn, and everybody with a number is an adult."));
    const rank = (id, extra) => { const d = el("div", "rank"); d.append(el("b", "", name(id)), el("span", "", id === "me" ? (g.posted ? g.text : ME.job) : PEOPLE[id].post), el("i", "", extra)); return d; };
    const up = others().map((id) => [id, score(id) - (id === "me" ? ME.score : g.start[id])]).filter(([, d]) => d > 0).sort((a, b) => b[1] - a[1]).slice(0, 2);
    $("rising").replaceChildren(...(up.length ? up.map(([id, d]) => rank(id, `up ${(d / 1000).toFixed(3)} today`)) : [el("p", "rank", "Nobody yet.")])); $("highest").replaceChildren(...others().slice(0, 5).map((id) => rank(id, `${parts(score(id)).join(" ")} on the row`)));
  }

  /* ---- the wall ---- */
  const NODE = { tobias: 1, colette: 3, idris: 13, sunil: 11, wilma: 8, petra: 12 };
  const meeting = () => here() === "crane" && !G().down;
  let crowd = null;
  function net() {
    const board = $("board"), r = board.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1, 2400 / r.width), cv = $("net"), g = G(); if (!r.width) return;
    cv.width = r.width * k; cv.height = r.height * k; const c = cv.getContext("2d"), z = cv.width / WALL.W; c.scale(z, z); c.lineCap = "round";
    const seg = (x1, y1, x2, y2, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }, ring = (x, y, q, col, w, dash = []) => { c.setLineDash(dash); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, q, 0, 7); c.stroke(); c.setLineDash([]); };
    if (S.curve) return curve(c, seg);
    /* The outer ring leaves the picture at both sides; the middle rings are complete. */
    ring(1010, 524, 991, "#b46c6c", 3); ring(1010, 524, 1002, "rgba(120,130,140,.5)", 1.4); ring(1010, 524, 1016, "#8d979f", 1.6, [12, 14]); ring(973, 524, 307, "rgba(200,140,140,.55)", 2.4); ring(973, 524, 313, "rgba(200,140,140,.35)", 5, [1.4, 6]); ring(962, 524, 128, "rgba(200,140,140,.4)", 1.6);
    const { DISCS, LINES, HUBS } = WALL, faint = "rgba(110,130,140,.22)";
    for (const [hx, hy] of HUBS) { const near = DISCS.slice(1).map((d) => [Math.hypot(d[0] - hx, d[1] - hy), d]).filter(([q]) => q > 24 && q < 330).sort((a, b) => a[0] - b[0]); for (let i = 0; i < near.length && i < 40; i += 5) seg(hx, hy, near[i][1][0], near[i][1][1], faint, 1.3); for (const [ax, ay] of HUBS) if (ax > hx && Math.hypot(ax - hx, ay - hy) < 420) seg(hx, hy, ax, ay, faint, 1.3); }
    for (const l of LINES) seg(...l, "rgba(84,100,110,.5)", 1.5);
    const mine = (id) => { const d = DISCS[NODE[id]]; return [d[0], d[1]]; };
    if (S.node) { seg(138, 151, ...mine(S.node), g.cuts.includes(S.node) ? "rgba(180,70,80,.35)" : "#20404a", 3); }
    for (const id of g.cuts) { const [x, y] = mine(id); c.setLineDash([4, 16]); seg(138, 151, x, y, "rgba(180,70,80,.6)", 2); c.setLineDash([]); }
    if (!crowd) crowd = Array.from({ length: 28 }, (_, i) => { const e = document.createElement("canvas"); e.width = e.height = 72; ART.avatar(e.getContext("2d"), 72, ART.stranger(i + 1), i % 3 ? "wide" : "true"); return e; });
    const own = new Map(Object.entries(NODE).map(([id, i]) => [i, id]));
    DISCS.forEach(([x, y, q], i) => { if (!i) return; const id = own.get(i); if (id) { const e = small(id, 160); c.globalAlpha = g.cuts.includes(id) ? .3 : 1; c.drawImage(e, x - q, y - q, 2 * q, 2 * q); c.globalAlpha = 1; } else c.drawImage(crowd[i * 11 % 28], x - q, y - q, 2 * q, 2 * q); if (q > 15) ring(x, y, q, "rgba(60,90,96,.75)", 2); });
    c.fillStyle = "#8b959d"; c.font = "300 14px Flattery"; c.fillText("MIDDLE RING", 1194, 520);
    marks(c, seg);
  }
  function marks(c, seg) {
    const col = "rgba(90,100,110,.55)"; seg(172, 274, 172, 388, col, 1.6); seg(172, 274, 218, 274, col, 1.4); c.setLineDash([9, 9]); seg(90, 278, 90, 428, col, 1.6); c.setLineDash([2, 6]); seg(118, 278, 118, 880, col, 1.4); seg(94, 431, 234, 431, col, 1.4); seg(1868, 60, 1868, 1000, col, 1.4); c.setLineDash([]);
    seg(118, 890, 118, 911, "#7d868e", 2); seg(118, 911, 140, 911, "#7d868e", 2); seg(36, 1016, 36, 1040, "#7d868e", 1.6); seg(36, 1040, 56, 1040, "#7d868e", 1.6); seg(118, 1040, 166, 1040, "#7d868e", 2); seg(1786, 1024, 1880, 1024, "#7d868e", 2); seg(166, 1042, 1500, 1042, "rgba(150,160,168,.35)", 1.2); seg(298, 24, 298, 88, col, 1.4);
  }
  /* The number through the day: the other picture of the same wall. */
  function curve(c, seg) {
    const g = G(), X0 = 400, X1 = 1540, Y0 = 900, Y1 = 260, t0 = 435, t1 = 1140, x = (t) => X0 + (t - t0) / (t1 - t0) * (X1 - X0), y = (s) => Y0 - (Math.max(3800, Math.min(4600, s)) - 3800) / 800 * (Y0 - Y1), col = "#4d5a66";
    marks(c, seg); seg(X0, 210, X0, Y0, "rgba(90,100,110,.6)", 1.6); seg(X1, 210, X1, Y0, "rgba(90,100,110,.6)", 1.6); c.font = "300 22px Flattery"; c.fillStyle = "#6f7880"; c.textAlign = "center";
    for (let h = 8; h <= 19; h++) { const px = x(h * 60); seg(px, Y0 + 14, px, Y0 + 22, col, 1.4); c.fillText(String(h), px, Y0 + 52); }
    c.setLineDash([10, 10]); seg(X0, y(4400), X1, y(4400), "#b46c6c", 2); c.setLineDash([]); c.textAlign = "left"; c.fillText("the door", X1 + 14, y(4400) + 7);
    const line = g.line, end = line.at(-1), last = g.down ? end[0] : STORY.minutes(day.now().time);
    for (let t = 442; t < last; t += 13) { const i = Math.max(1, line.findIndex(([q]) => q > t)), [ta, sa] = line[i - 1] || end, [tb, sb] = line.findIndex(([q]) => q > t) < 0 ? end : line[i], s = t >= end[0] ? end[1] : sa + (sb - sa) * (t - ta) / (tb - ta || 1); seg(x(t), y(s) + 6, x(t), Y0 - 60, "rgba(77,90,102,.13)", 1.6); } c.strokeStyle = col; c.lineWidth = 3.4; c.lineJoin = "round"; c.beginPath(); line.forEach(([t, s], i) => i ? c.lineTo(x(t), y(s)) : c.moveTo(x(t), y(s))); if (last > end[0]) c.lineTo(x(last), y(end[1])); c.stroke();
    line.forEach(([t, s]) => { seg(x(t), y(s) + 8, x(t), Y0, "rgba(77,90,102,.4)", 1.8); c.fillStyle = col; c.beginPath(); c.arc(x(t), y(s), 5.5, 0, 7); c.fill(); });
    if (g.down) { c.fillStyle = "#6f7880"; c.font = "200 34px Flattery"; const right = x(end[0]) > 1050; c.textAlign = right ? "right" : "left"; c.fillText("Here the line ends. The day went on.", x(end[0]) + (right ? 0 : 20), y(end[1]) - 34); }
  }
  function wall() {
    const g = G(); face($("mine"), "me"); $("wname").textContent = ME.name; [$("wone").textContent, $("wtwo").textContent] = parts(g.me); $("outer").hidden = $("nodes").hidden = S.curve;
    if (!$("nodes").children.length) for (const id of ROW) { const [x, y, r] = WALL.DISCS[NODE[id]], b = el("button"); b.type = "button"; b.dataset.node = id; const q = Math.max(r * 2 + 8, 84); b.style.cssText = `left:${x / 19.2}cqw;top:${y / 19.2}cqw;width:${q / 19.2}cqw;height:${q / 19.2}cqw`; $("nodes").append(b); }
    for (const b of $("nodes").children) { const id = b.dataset.node; b.classList.toggle("on", S.node === id); b.setAttribute("aria-label", `${PEOPLE[id].name}, ${parts(g.row[id]).join(" ")}${g.cuts.includes(id) ? ", cut" : ""}`); b.setAttribute("aria-pressed", String(S.node === id)); }
    const left = day.advice(), id = S.node, cut = $("cut"), out = $("out"); cut.hidden = S.curve || !meeting() || !id || !left.includes(id);
    if (S.curve) $("wsay").textContent = g.down ? "Your number, as long as you looked at it." : "Your number through the day. The dotted line is the door.";
    else if (S.cutMoves) $("wsay").textContent = `The line to ${first(S.cutMoves)} is gone. You gain .015, and ${first(S.cutMoves)} pays it.`;
    else if (id) { const n = g.given[id]; $("wsay").textContent = `${PEOPLE[id].name}, ${PEOPLE[id].job.toLowerCase()}, ${parts(g.row[id]).join(" ")}. ${g.cuts.includes(id) ? "Cut." : n ? `You gave ${words(n.stars)}.` : meeting() ? "Holds you down, says Lisle Crane." : "Nothing from you today."}`; }
    else $("wsay").textContent = meeting() ? `“${PEOPLE.crane.says}” He points at ${left.map(first).join(", ")}.` : "Everyone you have met, and everyone they have met. Choose somebody you know.";
    if (!cut.hidden) cut.textContent = `Cut ${first(id)}`; $("curve").textContent = S.curve ? "Everyone" : "Your day"; out.textContent = meeting() ? "Leave the office" : here() === "seven" ? "Back to the table" : "Back to the phone"; out.className = "first"; net();
  }

  /* ---- seven o'clock ---- */
  const order = ["tobias", "colette", "crane", "idris", "orla", "sunil", "wilma", "petra"];
  function end() {
    const kind = day.ending(), [W, H] = size(), k = Math.min(1.5, devicePixelRatio || 1, 1600 / W), cv = $("supper"), c = (cv.width = W * k, cv.height = H * k, cv.getContext("2d")), guests = day.guests(), missing = guests.filter((q) => !q.here).length, street = kind === "street"; let at = [];
    const list = street ? order.map((id) => ({ id, here: guests.find((q) => q.id === id).here })) : Array.from({ length: 8 }, (_, i) => i === 3 ? { id: "petra", here: true } : { look: ART.stranger(i * 5 + 3), here: true });
    if (kind === "door") ART.place(c, W * k, H * k, "shut"); else at = ART.supper(c, W * k, H * k, street ? "street" : "roof", list);
    $("seats").hidden = !street; if (street) { if (!$("seats").children.length) for (const id of order) { const b = el("button"); b.type = "button"; b.dataset.seat = id; $("seats").append(b); }
      [...$("seats").children].forEach((b, i) => { const p = at[i], id = b.dataset.seat; b.style.cssText = `left:${(p.x - p.s * .55) / k}px;top:${(p.y - p.s * .66) / k}px;width:${p.s * 1.1 / k}px;height:${p.s * 1.7 / k}px`; b.setAttribute("aria-label", list[i].here ? PEOPLE[id].name : `Empty chair of ${PEOPLE[id].name}`); }); }
    const paid = ROW.map((id) => [id, G().row[id] - G().start[id]]).filter(([, d]) => d < -10).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([id]) => first(id));
    $("etitle").textContent = street ? (missing ? "The long table" : "Everybody sat down") : kind === "roof" ? "The door opens" : "The door stays shut";
    $("etext").textContent = street ? (missing ? `Nobody here asks for a number. ${missing === 1 ? "One chair is" : `${["Two", "Three", "Four", "Five", "Six"][missing - 2]} chairs are`} empty, and kept.` : "Nobody here asks for a number. You could not say what yours is.") : kind === "roof" ? `Eight chairs, one moon, eight phones. Everybody gives everybody five.${paid.length ? ` ${paid.join(", ").replace(/, ([^,]*)$/, " and $1")} paid for it.` : ""} Down in the street somebody laughs, and you cannot see who.` : `It opens at 4.4, and you have ${parts(G().me).join(" ")}. On the stairs people pass you, going down. They are carrying chairs.`;
    const id = S.seat, empty = id && !guests.find((q) => q.id === id).here; $("esaid").textContent = !street ? "" : S.knocked && S.knocked === id ? `You knock, with nothing in your hand. “${PEOPLE[id].truth[0]}” Then ${first(id)} takes a coat, and comes.` : empty ? `${first(id)}’s chair. ${G().cuts.includes(id) ? "You cut that line this afternoon." : `You gave ${words(G().given[id].stars)} this morning.`.replace("this morning", "today")}` : id ? PEOPLE[id].table : missing ? "Go to an empty chair to see whose it is." : "Choose anybody at the table.";
    $("knock").hidden = !empty; if (empty) $("knock").textContent = `Go and knock at ${first(id)}’s door`; $("godown").hidden = street; $("knock").className = $("godown").className = "first"; $("again").className = street && !missing ? "first" : "";
  }

  /* ---- everything on the page follows from the state ---- */
  function render() {
    const seven = here() === "seven"; if (S.view === "day" && seven) S.view = "end"; stage.dataset.view = S.view;
    for (const v of ["day", "glass", "wall", "end"]) $(v).hidden = S.view !== v;
    for (const v of ["day", "glass", "wall"]) { $("tab-" + v).setAttribute("aria-selected", String(S.view === v || (v === "day" && S.view === "end"))); }
    measure();
    if (S.view === "day") { scene(); shell(); phone(); pose(); } if (S.view === "glass") glass(); if (S.view === "wall") wall(); if (S.view === "end") end();
  }
  /* The next thing to do, for the focus. */
  function main() {
    if (S.view === "glass") return $("g-" + (S.tab in TABS ? S.tab : "today")); if (S.view === "wall") return !$("cut").hidden ? $("cut") : S.curve ? $("out") : $("nodes").querySelector(`[data-node="${S.node || ROW[0]}"]`);
    if (S.view === "end") return !$("knock").hidden ? $("knock") : !$("godown").hidden ? $("godown") : $("seats").querySelector(`[data-seat="${S.seat || firstEmpty() || "tobias"}"]`);
    if (G().down) return $("stay").hidden ? $("leave") : $("stay"); return S.mode === "write" ? $("text") : S.mode === "result" ? $("on") : here() === "crane" ? $("visit") : $("stars").children[(S.stars || 1) - 1];
  }
  const firstEmpty = () => day.guests().find((q) => !q.here)?.id;
  const focus = () => main().focus({ preventScroll: S.view !== "wall" });
  function settle(always) { render(); const a = document.activeElement; if (always || !a || a === document.body || !a.checkVisibility() || a.disabled) focus(); wake(); }

  /* ---- what the visitor does ---- */
  function go(view) { finish(); S.view = view === "day" && here() === "seven" ? "end" : view; if (view === "wall") { S.node = null; S.cutMoves = null; if (meeting()) S.node = day.advice()[0] || null; } if (S.view !== "wall") S.curve = false; settle(true); }
  function start(kind, t = 0) { S.move = { kind, t }; if (calm()) finish(); }
  const LAST = { film: 1.6, down: .55, up: .55, cast: 2.15 };
  function finish() { if (!S.move) return; S.move = null; $("fly").replaceChildren(); }
  function post() {
    if (S.mode !== "write" || G().down) return; const moves = day.post($("text").value); if (!moves) return;
    S.res = { id: "desk", key: "post" + Math.random(), stars: 0, after: "Eleven people love it. Nobody asks who had the other half of the peach.", moves }; S.mode = "result"; finish(); start("cast"); sound("up"); say(`Posted. ${S.res.after}`); settle(true);
  }
  function choose(n) { if (S.mode !== "rate" && !(S.mode === "visit" && here() === "orla")) return; if (n !== S.stars) sound("star", n); S.stars = Math.max(1, Math.min(5, n)); render(); if ($("screen").contains(document.activeElement) || document.activeElement === document.body) $("stars").children[S.stars - 1].focus({ preventScroll: true }); }
  function give() {
    if (S.mode === "visit" && here() === "orla" && !S.stars) return next();
    if (!S.stars || G().down) return; const id = here(), n = S.stars;
    if (S.mode === "visit") { S.stars = 0; S.tried = true; sound("down"); say("Nobody to give them to. The stars come back."); return settle(); }
    if (S.mode !== "rate") return; const r = day.rate(id, n); if (!r) return; S.res = { ...r, id, key: id }; S.mode = "result"; S.slide = 0; finish(); start("cast"); fly(); sound("throw"); say(`${words(n)} for ${first(id)}, and ${words(n)} back. ${r.after}`); settle(true);
  }
  function next() {
    if (S.move?.kind === "cast") { finish(); render(); return; } const step = day.next(); Object.assign(S, { stars: 0, res: null, slide: 0, tried: false, talked: 0, seat: null, knocked: null, node: null, cutMoves: null, curve: false }); S.mode = GREET[step.id] ? "visit" : "rate";
    if (step.id === "seven") S.view = "end"; else S.view = "day"; if (G().down && step.id !== "seven" && PEOPLE[step.id]) { S.talked = 0; } settle(true); say(step.id === "seven" ? `${step.time}. ${$("etitle").textContent}. ${$("etext").textContent}` : `${step.time}, ${step.place}. ${G().down ? $("said").textContent : who().says}`);
  }
  function putDown() { if (G().down) return; finish(); day.putDown(); S.stars = 0; if (S.mode === "result") return next(); if (here() === "seven") { S.view = "end"; S.seat = null; } else if (S.view === "day") { start("down"); if (here() !== "desk") listen(); } sound("quiet"); settle(true); say(here() === "seven" ? $("etext").textContent : $("said").textContent); }
  function pickUp() { if (!G().down || here() === "seven") return; day.pickUp(); S.mode = here() === "desk" ? (G().posted ? "rate" : "write") : GREET[here()] ? "visit" : G().given[here()] ? "result" : "rate"; if (S.mode === "result" && !S.res) return next(); start("up"); settle(true); }
  function listen() { if (S.talked >= 2) return; S.talked++; day.talk(here()); settle(); if ($("stay").hidden) $("leave").focus({ preventScroll: true }); say($("said").textContent); }
  function tap(id, n) { const m = day.tap(id, n); if (!m) return; sound(n > 3 ? "up" : "down"); render(); say(`${words(n)} for the picture. ${PEOPLE[id].name} now has ${parts(G().row[id]).join(" ")}.`); $("g-" + S.tab).focus({ preventScroll: true }); }
  function cut() { const id = S.node; if (!day.cut(id)) return; S.cutMoves = id; S.node = null; sound("down"); render(); ($("nodes").querySelector(`[data-node="${day.advice()[0] || id}"]`)).focus(); }
  function knock() { const id = S.seat; if (!day.knock(id)) return; S.knocked = id; sound("quiet"); render(); $("seats").querySelector(`[data-seat="${id}"]`).focus({ preventScroll: true }); }
  function again() { day = STORY.DAY(); Object.assign(S, { view: "day", mode: "write", stars: 0, res: null, move: null, slide: 0, tab: "today", filter: "", node: null, curve: false, seat: null, talked: 0, tried: false, knocked: null, cutMoves: null }); $("text").value = ME.text; $("find").value = ""; shown = drawn = ""; ghost(); settle(true); }

  /* ---- stars in the air ---- */
  function fly() { if (calm()) return; $("fly").innerHTML = STAR.repeat(S.res.stars); }
  function air() {
    const box = $("fly"), t = S.move?.kind === "cast" ? S.move.t : 9; if (!box.children.length) return; const [W, H] = size(), p = ART.stand(W, H), from = [hold.x + hold.w * .55, hold.y + hold.h * .3], n = box.children.length, back = t > 1.05;
    [...box.children].forEach((e, i) => { const q = back ? 1 - ease((t - 1.08 - i * .05) / .42) : ease((t - i * .05) / .42), show = back ? q > 0 && t > 1.08 + i * .05 : q > 0 && q < 1, dx = (i - (n - 1) / 2) * 26 * (1 - q * .5); e.style.opacity = show ? 1 : 0; e.style.transform = `translate(${from[0] + (p.x - from[0]) * q + dx}px, ${from[1] + (p.y - from[1]) * q - Math.sin(q * Math.PI) * H * .12}px) scale(${1.2 - q * .6}) rotate(${q * 140 + i * 20}deg)`; });
  }

  /* ---- the clock ---- */
  let before = 0, asked = false;
  function tick(dt) {
    S.t += dt; const m = S.move; if (!m) return; const old = m.t; m.t += dt;
    if (m.kind === "cast" && S.res) { const mine = S.res.moves.find((x) => x.id === "me"); if (S.res.stars && old < 1.5 && m.t >= 1.5 && mine) sound(mine.to > mine.from ? "up" : "down"); }
    if (m.t >= LAST[m.kind]) finish(); if (S.view !== "day") return; if (m.kind === "cast") { phone(); air(); } pose();
  }
  function wake() { if (asked || S.frozen || !S.move) return; asked = true; before = 0; requestAnimationFrame(frame); }
  function frame(t) { asked = false; if (S.frozen) return; tick(before ? Math.min(.1, (t - before) / 1000) : 0); before = t; if (S.move) { asked = true; requestAnimationFrame(frame); } }

  /* ---- sound: our own, off until asked for ---- */
  let audio = null;
  function sound(kind, n = 0) {
    if (!S.sound || !audio) return; const t = audio.currentTime, note = (f, at, len, vol = .12, wave = "sine", to) => { const o = audio.createOscillator(), g = audio.createGain(); o.type = wave; o.frequency.setValueAtTime(f, t + at); if (to) o.frequency.exponentialRampToValueAtTime(to, t + at + len); g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(vol, t + at + .012); g.gain.exponentialRampToValueAtTime(.0004, t + at + len); o.connect(g).connect(audio.destination); o.start(t + at); o.stop(t + at + len + .02); };
    if (kind === "key") note(1900, 0, .04, .03, "triangle"); if (kind === "star") note(520 * 2 ** ([0, 2, 4, 7, 9][n - 1] / 12), 0, .22, .08); if (kind === "throw") note(300, 0, .4, .05, "triangle", 1300);
    if (kind === "up") [659, 831, 988].forEach((f, i) => note(f, i * .08, .5, .09)); if (kind === "down") [494, 392].forEach((f, i) => note(f, i * .13, .5, .1, "triangle", f * .94)); if (kind === "quiet") note(196, 0, 1.2, .1, "sine", 192);
  }

  /* ---- pointer ---- */
  let grip = null; const screen_ = $("screen");
  const under = (x) => { const r = $("stars").getBoundingClientRect(), f = (x - r.x - r.width / 2) / $("stars").children[0].getBoundingClientRect().width; return Math.max(1, Math.min(5, Math.ceil(f + 2.5))); };
  screen_.addEventListener("pointerdown", (e) => { if (S.mode !== "rate" && !(S.mode === "visit" && here() === "orla")) return; const star = !!e.target.closest("#stars"); grip = { x: e.clientX, y: e.clientY, star, slide: false }; if (star) choose(under(e.clientX)); });
  addEventListener("pointermove", (e) => { if (!grip) return; const dx = e.clientX - grip.x, dy = grip.y - e.clientY; if (!grip.slide && dy > 14 && dy > Math.abs(dx)) grip.slide = true; if (grip.slide && !S.stars) S.stars = 0; if (grip.slide) { S.slide = Math.max(0, dy); pose(); } else if (grip.star) choose(under(e.clientX)); });
  const drop = (e) => { if (!grip) return; const far = grip.slide && S.slide > 60 && e.type === "pointerup"; grip = null; S.slide = 0; if (far && S.stars) give(); else pose(); };
  addEventListener("pointerup", drop); addEventListener("pointercancel", drop);

  const on = (id, f) => $(id).addEventListener("click", f);
  $("stars").innerHTML = [1, 2, 3, 4, 5].map((i) => `<button type="button" role="radio" aria-checked="false" aria-label="${words(i)}">${STAR}</button>`).join("");
  [...$("stars").children].forEach((b, i) => b.addEventListener("click", (e) => { if (e.detail) return; if (S.stars === i + 1) give(); else choose(i + 1); }));
  on("give", give); on("on", next); on("visit", () => go("wall")); on("down", putDown); on("up", pickUp); on("stay", listen); on("leave", next); on("knock", knock); on("godown", putDown); on("again", again); on("cut", cut);
  $("phone").addEventListener("click", () => { if (G().down) pickUp(); });
  on("see", () => { go("wall"); S.curve = true; settle(true); }); on("curve", () => { S.curve = !S.curve; S.node = null; settle(); $("curve").focus(); }); on("out", () => meeting() ? next() : go("day"));
  on("tab-day", () => go("day")); on("tab-glass", () => go("glass")); on("tab-wall", () => go("wall")); on("mphone", () => go("day")); on("mwall", () => go("wall")); on("mkeeps", () => { S.tab = "keeps"; render(); });
  on("sound", () => { S.sound = !S.sound; if (S.sound) { audio ||= new AudioContext(); audio.resume(); } $("sound").setAttribute("aria-pressed", String(S.sound)); sound("star", 3); });
  $("keys").addEventListener("pointerdown", (e) => e.preventDefault()); $("keys").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { finish(); pose(); type(b.dataset.key); } });
  $("text").addEventListener("input", () => { finish(); pose(); ghost(); sound("key"); });
  $("find").addEventListener("input", () => { S.filter = $("find").value; S.tab = "people"; glass(); });
  $("gtabs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { S.tab = b.id.slice(2); glass(); } });
  $("gbody").addEventListener("click", (e) => { const b = e.target.closest("[data-tap]"); if (b) { const [id, n] = b.dataset.tap.split(":"); tap(id, +n); } });
  $("nodes").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { S.node = b.dataset.node; S.cutMoves = null; render(); } });
  $("seats").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { S.seat = b.dataset.seat; S.knocked = null; render(); if (!$("knock").hidden) focus(); } });

  /* ---- keyboard ---- */
  const along = (box, e) => { const list = [...box.children], i = list.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (i < 0 || !d) return null; e.preventDefault(); const b = list[(i + d + list.length) % list.length]; b.focus(); return b; };
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const view = { F1: "day", F2: "glass", F3: "wall" }[e.key]; if (view) { e.preventDefault(); return go(view); }
    const a = document.activeElement, bar = a?.closest?.(".site-bar"); if (bar) return;
    if (a === $("text")) { if (e.key === "Enter") { e.preventDefault(); post(); } return; }
    if (e.key === "Escape" && S.view !== "day" && S.view !== "end") { e.preventDefault(); return meeting() && S.view === "wall" ? next() : go("day"); } if (a === $("find")) return;
    if (S.view === "glass") { const b = along($("gtabs"), e); if (b) { S.tab = b.id.slice(2); glass(); } return; }
    if (S.view === "wall") { const b = along($("nodes"), e); if (b) { S.node = b.dataset.node; S.cutMoves = null; render(); } return; }
    if (S.view === "end") { const b = along($("seats"), e); if (b) { S.seat = b.dataset.seat; S.knocked = null; render(); } else if (/^d$/i.test(e.key)) putDown(); return; }
    if (/^d$/i.test(e.key)) { e.preventDefault(); return putDown(); } if (G().down) return;
    if (S.mode === "rate" || (S.mode === "visit" && here() === "orla")) {
      if (/^[1-5]$/.test(e.key)) return choose(+e.key); if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); return choose(S.stars + (e.key === "ArrowRight" ? 1 : -1)); }
      if (e.key === "ArrowUp" && S.stars) { e.preventDefault(); return give(); }
      if (e.key === "Enter" && a?.closest?.("#stars")) { e.preventDefault(); const n = [...$("stars").children].indexOf(a) + 1; return S.stars === n ? give() : choose(n); } if (e.key === "Enter" && a === document.body) { e.preventDefault(); return S.stars ? give() : choose(1); }
    }
  });
  addEventListener("resize", () => { drawn = ""; render(); });
  document.fonts.ready.then(() => { if (S.view === "wall") net(); });

  buildKeys(); $("text").value = ME.text; ghost(); if (wide() && !calm()) S.move = { kind: "film", t: 0 }; render(); $("text").focus({ preventScroll: true }); $("text").setSelectionRange(99, 99); wake();

  /* Hooks for tests and captures, not part of the screens. */
  window.FLATTERY = { S, get day() { return day; }, go, post, choose, give, next, putDown, pickUp, listen, tap, cut, knock, again, render, tick, finish, FILM, hold: () => hold, run(s, dt = 1 / 30) { for (let i = 0, n = Math.round(s / dt); i < n; i++) tick(dt); } };
})();
