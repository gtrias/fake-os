/* node signalis-terminal/test.js — the page with a small stand-in for the browser: rules, a whole night by keyboard and by buttons. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), html = read("index.html"), FILES = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]), code = FILES.map(read).join("\n;\n");
const script = new vm.Script(`${code}\n;({ KIT, RULES, BOARD, BOOT, CARDS, STORE, LOCK, CAB, HOARFROST });`);

function boot({ reduced = false, narrow = false } = {}) {
  const on = {}, listen = (map) => (type, f) => { (map[type] ??= []).push(f); };
  const make = (tag, id = "") => {
    const e = {
      tag, id, kids: [], up: null, map: {}, attributes: {}, dataset: {}, hidden: false, disabled: false, textContent: "", className: "", clientWidth: 640, style: { setProperty(k, v) { this[k] = v; } },
      classList: { toggle(c, v) { e.bad = v; } }, append(...k) { for (const x of k) { x.up = e; e.kids.push(x); } }, replaceChildren(...k) { const at = document.activeElement; for (let p = at; p; p = p.up) if (e.kids.includes(p)) document.activeElement = document.body; e.kids = []; e.append(...k); },
      setAttribute(k, v) { e.attributes[k] = String(v); }, getAttribute: (k) => e.attributes[k] ?? null, closest(sel) { for (let p = e; p; p = p.up) if (`.${p.className}` === sel) return p; return null; },
      focus() { if (e.hidden || e.disabled) return; document.activeElement?.fire?.("blur"); document.activeElement = e; e.fire("focus"); }, fire(type, more = {}) { for (const f of e.map[type] ?? []) f({ type, target: e, preventDefault() {}, ...more }); }, click() { if (!e.disabled && !e.hidden) e.fire("click"); },
      getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {}, drawImage() { e.drawn = (e.drawn ?? 0) + 1; } })
    }; e.addEventListener = listen(e.map); return e;
  };
  const body = make("body"), ids = {}, document = { body, activeElement: body, createElement: (t) => make(t), getElementById: (id) => ids[id], addEventListener: listen(on) };
  /* The page's own elements, in the order of the file */
  const bar = make("nav"), main = make("main"); bar.className = "site-bar"; body.append(bar, main); bar.append(make("a", "collection"), make("a", "sheet"));
  for (const [, tag, id] of html.matchAll(/<(button|section|h1|p)[^>]*\bid="([^"]+)"/g)) { const e = ids[id] = make(tag, id); (/^tab-|^sound$/.test(id) ? bar : main).append(e); if (new RegExp(`id="${id}"[^>]*\\bdisabled`).test(html)) e.disabled = true; if (new RegExp(`id="${id}"[^>]*\\bhidden`).test(html)) e.hidden = true; const v = new RegExp(`id="${id}"[^>]*aria-pressed="(\\w+)"`).exec(html); if (v) e.attributes["aria-pressed"] = v[1]; }
  const media = (q) => ({ matches: q.includes("reduced") ? reduced : narrow, addEventListener() {} });
  const p = { document, ids, ...script.runInNewContext({ document, matchMedia: media, addEventListener() {}, requestAnimationFrame() {}, devicePixelRatio: 1, console, setTimeout, Math }) };
  const tree = (e = body) => [e, ...e.kids.flatMap(tree)], stops = () => tree().filter((e) => ["a", "button"].includes(e.tag) && !e.hidden && !e.disabled);
  p.G = p.HOARFROST; p.at = () => document.activeElement.dataset.id ?? document.activeElement.id; p.run = (s) => { for (let t = 0; t < s; t += .1) p.G.tick(.1); }; p.spot = (id) => tree().find((e) => e.dataset.id === id);
  p.key = (key) => { let stopped = false; for (const f of on.keydown) f({ key, preventDefault() { stopped = true; } }); if (stopped) return; if (key === "Enter") document.activeElement.click(); if (key === "Tab") { const l = stops(); l[(l.indexOf(document.activeElement) + 1) % l.length].focus(); } };
  p.said = () => ids.say.textContent; return p;
}
const answer = (p) => p.G.S.night.board.answer.forEach((v, i) => { if (v) p.key(String(i + 1)); });
const way = (p) => { const { RULES, G } = p, st = G.S.night.store, far = RULES.far(st), out = []; let [r, c] = G.S.store.at; while (far.get(RULES.cell(r, c))) for (const [k, [dy, dx]] of Object.entries(RULES.WAYS)) if (RULES.free(st, r + dy, c + dx) && far.get(RULES.cell(r + dy, c + dx)) === far.get(RULES.cell(r, c)) - 1) { out.push(k); r += dy; c += dx; break; } return out; };

const tests = []; const test = (n, f) => tests.push([n, f]);
test("a fresh visit, no click before: the first Enter and the first Tab work the board, not the bar", () => {
  let p = boot(); assert.equal(p.at(), "sw0"); assert.equal(p.document.activeElement.closest(".site-bar"), null); p.key("Enter"); assert.equal(p.G.S.board.on[0], true);
  p = boot(); p.key("Tab"); assert.equal(p.at(), "sw1"); assert.equal(p.document.activeElement.closest(".site-bar"), null); p.key("Enter"); assert.deepEqual([...p.G.S.board.on], [false, true, false, false, false, false, false]);
  for (let i = 0; i < 6; i++) p.key("Tab"); assert.equal(p.at(), "main"); p.key("Tab"); assert.equal(p.at(), "help");
});
test("a whole night by keyboard, each machine opening the next", () => {
  const p = boot(), { G, ids } = p; G.start(3); const S = G.S, night = S.night;
  for (const n of ["boot", "cards", "store", "lock", "cab"]) { assert.equal(ids[`tab-${n}`].disabled, true); G.go(n); assert.equal(S.at, "board", `${n} is not reached yet`); }
  answer(p); p.run(1); assert.deepEqual([...S.board.show], [...night.board.want]); while (p.at() !== "main") p.key("ArrowRight"); p.key("Enter"); assert.equal(S.board.up, true); assert.equal(p.at(), "next"); assert.equal(ids["tab-boot"].disabled, false); assert.equal(ids["tab-cards"].disabled, true);
  p.key("Enter"); assert.equal(S.at, "boot"); p.run(3); assert.equal(Boolean(S.done.boot), false); p.run(5); assert.equal(S.done.boot, true); assert.ok(p.said().includes(night.code.join(" ")));
  p.key("Enter"); assert.equal(p.at(), "slot"); p.key("Enter"); p.run(1); assert.equal(p.at(), "dot00"); night.code.forEach((n, c) => { for (let r = 0; r < 3; r++) { if (n & [4, 2, 1][r]) p.key("Enter"); if (r < 2) p.key("ArrowDown"); } if (c < 4) { p.key("ArrowRight"); p.key("ArrowUp"); p.key("ArrowUp"); } }); p.key("ArrowDown"); assert.equal(p.at(), "print"); p.key("Enter"); assert.equal(S.done.cards, true); assert.match(ids.bag.textContent, /the card for shelf/);
  p.key("Enter"); assert.equal(p.at(), "take"); for (const w of way(p)) p.key(`Arrow${w[0].toUpperCase()}${w.slice(1)}`); p.key("Enter"); assert.equal(S.store.took, true); assert.match(ids.bag.textContent, /yellow key, not cut/);
  p.key("Enter"); assert.equal(p.at(), "look"); p.key("ArrowRight"); night.pins.goal.forEach((g, i) => { const n = g - night.pins.start[i]; for (let k = 0; k < Math.abs(n); k++) p.key(n > 0 ? "ArrowUp" : "ArrowDown"); p.key("ArrowRight"); }); assert.equal(Boolean(S.done.lock), false, "a pin in its place does nothing before LISTEN"); p.key("e"); assert.equal(S.done.lock, true);
  p.key("Enter"); p.run(1); assert.equal(p.at(), "speed-"); for (const k of ["speed", "lift", "shift"]) { const n = night.wave.goal[k] - night.wave.start[k]; for (let i = 0; i < Math.abs(n); i++) p.key(n > 0 ? "ArrowRight" : "ArrowLeft"); p.key("ArrowDown"); } assert.equal(p.at(), "join"); p.key("Enter"); assert.equal(S.cab.joined, true); assert.equal(ids.next.hidden, true); p.run(4); assert.equal(S.cab.lamps, true); assert.equal(S.cab.rooms, 5); assert.match(p.said(), /has power again.*without help/); assert.equal(p.at(), "next");
  p.key("Enter"); assert.equal(G.S.at, "board"); assert.equal(Object.keys(G.S.done).length, 0); assert.equal(p.at(), "sw0"); assert.equal(ids["tab-cab"].disabled, true);
});
test("wrong answers say what is wrong and break nothing", () => {
  const p = boot(), { G } = p; G.start(5); const S = G.S; p.spot("main").click(); assert.match(p.said(), /jumps back/); p.run(1); assert.equal(S.board.up, false); assert.equal(S.done.board, undefined);
  answer(p); p.spot("main").click(); p.ids.next.click(); p.ids.next.click(); assert.equal(S.done.boot, true, "the text can be shown at once"); p.ids.next.click(); p.spot("slot").click(); p.run(1); p.spot("print").click(); assert.match(p.said(), /does not know 0 0 0 0 0/); assert.equal(S.cards.wrong, true); p.run(2); assert.equal(S.cards.wrong, false);
  S.night.code.forEach((n, c) => [4, 2, 1].forEach((w, r) => n & w && p.spot(`dot${c}${r}`).click())); p.spot("print").click(); p.ids.next.click(); p.spot("take").click(); assert.match(p.said(), /Not this one/); const at = S.store.at.join(); p.spot("right").click(); assert.match(p.said(), /in the way/); assert.equal(S.store.at.join(), at);
  for (const w of way(p)) p.spot(w).click(); p.spot("take").click(); p.ids.next.click(); p.spot("look").click(); assert.match(p.said(), /Pin 1: joint (above|below) the line/); for (let i = 0; i < 12; i++) p.spot("up0").click(); assert.equal(S.lock.set[0], p.RULES.HIGH); assert.match(p.said(), /no further/); S.lock.set = [...S.night.pins.goal]; p.spot("look").click(); p.ids.next.click(); p.spot("join").click(); assert.match(p.said(), /breaker opens again/); assert.equal(S.done.cab, undefined);
});
test("help alone leads to the end", () => {
  const p = boot(), { G, ids } = p; G.start(12); const S = G.S; for (let i = 0; i < 12 && !/Pull the red/.test(p.said()); i++) { ids.help.click(); const m = /Switch (\d) must be/.exec(p.said()); if (m) p.spot(`sw${m[1] - 1}`).click(); } p.spot("main").click(); assert.equal(S.done.board, true); ids.next.click(); ids.next.click(); ids.next.click(); p.spot("slot").click(); p.run(1);
  for (let i = 0; i < 7; i++) { ids.help.click(); const m = /Figure (\d) is (\d)/.exec(p.said()); if (!m) break; [4, 2, 1].forEach((w, r) => m[2] & w && p.spot(`dot${m[1] - 1}${r}`).click()); } p.spot("print").click(); assert.equal(S.done.cards, true); ids.next.click();
  for (let i = 0; i < 30; i++) { ids.help.click(); const m = /Next: (\w+)/.exec(p.said()); if (!m) break; p.spot(m[1]).click(); } p.spot("take").click(); assert.equal(S.done.store, true); ids.next.click(); for (let i = 0; i < 6; i++) { ids.help.click(); const m = /Pin (\d): (up|down) (\d)/.exec(p.said()); if (!m) break; for (let k = 0; k < m[3]; k++) p.spot(`${m[2]}${m[1] - 1}`).click(); } p.spot("look").click(); assert.equal(S.done.lock, true); ids.next.click();
  for (let i = 0; i < 40; i++) { ids.help.click(); const m = /(Speed|Lift|Place) must be (\d)\. It is (\d)/.exec(p.said()); if (/Press JOIN/.test(p.said())) break; if (m) p.spot(`${{ Speed: "speed", Lift: "lift", Place: "shift" }[m[1]]}${m[2] > m[3] ? "+" : "-"}`).click(); } p.spot("join").click(); p.run(4); assert.match(p.said(), /asked for help \d+ times/);
});
test("the board: one answer only, new in each night, order matters, and not the rule read on the trailers", () => {
  const { RULES } = boot(), seen = new Set();
  for (let n = 0; n < 150; n++) { const { board, code, store, pins, wave } = RULES.night(n), all = RULES.ways.map((on) => RULES.run(board.columns, on)); assert.equal(all.filter(([a, b]) => a === board.want[0] && b === board.want[1]).length, 1); assert.ok(all.flat().every((v) => Number.isInteger(v) && v >= 0 && v <= 999)); seen.add(JSON.stringify(board)); assert.ok(code.every((c) => c > 0 && c < 8)); assert.ok(RULES.far(store).get(RULES.cell(...store.start)) > 5); assert.ok(pins.goal.every((g, i) => g !== pins.start[i])); assert.notDeepEqual({ ...wave.goal }, { ...wave.start }); }
  assert.equal(seen.size, 150); const coil = { a: { kind: "coil", volts: 80 }, b: { kind: "half" } }, cross = { cross: true }; assert.deepEqual([...RULES.run([coil, cross], [true, true])], [80, 240]); assert.deepEqual([...RULES.run([cross, coil], [true, true])], [240, 80]); assert.deepEqual([...RULES.run([{ a: { kind: "coil", volts: 40 }, b: { kind: "half" } }, { a: { kind: "half" }, b: { kind: "coil", volts: 40 } }], [true, true])], [100, 120]);
});
test("the readers move as read on the trailer, are quiet within half a second, and drift by one volt", () => {
  const p = boot(), { G, RULES } = p; /* one click: 120/120, then 765/335, then 839/360, a quarter of a second later */
  for (const [t, a, b] of [[.133, 765, 335], [.383, 839, 360]]) { assert.ok(Math.abs(RULES.needle(120, 840, t) - a) <= 1); assert.ok(Math.abs(RULES.needle(120, 360, t) - b) <= 1); }
  const i = G.S.night.board.columns.findIndex((c) => c.a?.kind === "coil"); p.key(String(i + 1)); const now = RULES.run(G.S.night.board.columns, G.S.board.on); G.tick(1 / 30); assert.ok(G.S.board.show[0] > RULES.START, "it moves with the first picture"); for (let k = 0; k < 15; k++) G.tick(1 / 30); assert.deepEqual([...G.S.board.show], [...now]);
  let most = 0; for (let k = 0; k < 160; k++) { G.tick(.05); most = Math.max(most, ...G.S.board.show.map((v, n) => Math.abs(v - now[n]))); } assert.equal(most, 1);
});
test("less motion: no drift, no wait, and the same end; narrow screen: every control has its place", () => {
  const p = boot({ reduced: true, narrow: true }), { G, ids } = p; G.start(9); const S = G.S, all = (ids_) => { for (const id of ids_) assert.ok(p.spot(id), id); }; assert.ok(G.panes.length > 1); all(["sw0", "sw6", "main"]); p.key("1"); assert.deepEqual([...S.board.show], [...p.RULES.run(S.night.board.columns, S.board.on)]); const show = [...S.board.show]; for (let i = 0; i < 100; i++) { G.tick(.05); assert.deepEqual([...S.board.show], show); }
  p.key("1"); answer(p); p.key("ArrowRight"); p.spot("main").click(); ids.next.click(); G.tick(.05); assert.equal(S.done.boot, true); ids.next.click(); p.spot("slot").click(); assert.equal(S.cards.phase, "dots"); all(["dot00", "dot42", "print"]); assert.equal(S.fuzz, 0);
  G.open(6); for (const [n, l] of [["store", ["up", "left", "take", "right", "down"]], ["lock", ["up0", "down3", "look"]], ["cab", ["speed-", "shift+", "join"]]]) { G.go(n); G.tick(.05); all(l); for (const q of G.panes) for (const b of q.spots) for (const k of ["left", "top"]) assert.ok(parseFloat(b.style[k]) > -8 && parseFloat(b.style[k]) < 100, `${b.dataset.id} ${k}`); } S.cab.set = { ...S.night.wave.goal }; p.spot("join").click(); assert.equal(S.cab.lamps, true);
});
test("the pictures: places and colours measured on the stills", () => {
  const { KIT, RULES, BOARD, LOCK, CAB, G } = boot(), night = RULES.night(3), b = BOARD.back(night), hex = (x, y) => KIT.get(b, x, y); assert.deepEqual([KIT.W, KIT.H], [640, 360]); BOARD.draw(b, { on: [false, true, false, false, false, false, false], up: false, show: [888, 160] });
  assert.equal(hex(BOARD.headX(1) + 16, 226), 0x00f088, "lamp of switch 2"); assert.notEqual(hex(BOARD.headX(2) + 16, 226), 0x00f088); assert.ok((hex(516, 94) >> 8 & 255) > 200, "the reader is green"); assert.equal(hex(400, 340), 0xffffff, "the white lip of the box"); assert.ok(BOARD.spots().length === 8 && LOCK.spots().length === 9 && CAB.spots().length === 7);
  const flat = KIT.make(10, 10); KIT.rect(flat, 0, 0, 10, 10, 0); KIT.rect(flat, 0, 0, 5, 5, 0xff0000); KIT.warp(b, flat, [[100, 100], [140, 110], [130, 150], [95, 140]]); assert.equal(hex(104, 105), 0xff0000); assert.equal(hex(126, 144), 0);
});
test("sound is off until asked for; no protected name; no address of another host", () => {
  const p = boot(); assert.equal(p.ids.sound.getAttribute("aria-pressed"), "false"); const words = html.replace(/href="\.\.\/docs\/[^"]*"/, "") + code; assert.doesNotMatch(words, /signalis|rose.?engine|humble|playism|balor|elster|ariane|falke|\badler\b|kolibri|lstr|klbr|replika|gestalt|penrose|sierpinski|\bleng\b|eusan|argus|ultrauge|kasasagi|szkds|s-23|\bsoll\b|\berde\b|hochspannung|vorsicht|gefahr|haupt|funktion|auswahl|autorisierung/i); assert.doesNotMatch(words + read("style.css"), /https?:\/\//); assert.doesNotMatch(words, /[\u3000-\u9fff]/);
});
let bad = 0; for (const [n, f] of tests) try { f(); console.log("ok   " + n); } catch (e) { bad++; console.log("FAIL " + n + "\n" + e.stack.split("\n").slice(0, 8).join("\n")); } process.exitCode = bad ? 1 : 0;
