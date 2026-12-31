"use strict";
/* Test for orwell-profiler. The case (case.js) is checked directly, the desk (app.js) on a small DOM stub,
   same approach as wopr/test.js: no jsdom, the page has no build step. Covers what each choice does to the
   conclusion, that every ending can be reached with what is open at that moment, sending with the pointer,
   the keyboard and a tap, two versions, the limit, the live chat, reduced motion, sound off by default, a
   new visit, and that no protected name reaches the interface. Run: node orwell-profiler/test.js */

const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), HTML = read("index.html"), CSS = read("style.css"), CODE = ["art.js", "case.js", "app.js"].map(read);

/* ---- the page on a stub, with a clock that the test moves ---- */
function visit({ reduced = false, stored = null } = {}) {
  let now = 0, id = 0; const timers = new Map(), heard = {}, made = new Map(), store = new Map(stored ? [["mirror", stored]] : []), oscillators = [];
  const element = (name = "") => {
    const e = { id: name, innerHTML: "", textContent: "", className: "", hidden: false, dataset: {}, attrs: {}, on: {}, scrollTop: 0, scrollHeight: 100, clientHeight: 100, offsetTop: 0, offsetHeight: 0, offsetWidth: 0, box: { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }, style: { setProperty() {} },
      classList: { set: new Set(), add(c) { this.set.add(c); }, remove(c) { this.set.delete(c); }, toggle(c, on) { if (on) this.set.add(c); else this.set.delete(c); } },
      setAttribute(k, v) { e.attrs[k] = v; }, addEventListener(t, f) { (e.on[t] ??= []).push(f); }, focus() { doc.activeElement = e; }, scrollIntoView() {}, setPointerCapture() {}, append(c) { made.set(c.id, c); }, remove() { made.delete(e.id); }, querySelector: (q) => (name === "page" && made.get("view").innerHTML.includes(q.slice(1, -1)) ? element() : null), getBoundingClientRect: () => e.box, getClientRects: () => [e.box], getContext: () => null };
    e.firstElementChild = name === "lines" ? element("path") : null; return e;
  };
  const doc = { body: element("body"), documentElement: element("html"), activeElement: null, createElement: () => element(), querySelector: () => null, getElementById: (n) => { if (n === "two") return made.get(n) || null; if (!made.has(n)) { assert.ok(HTML.includes(`id="${n}"`) || ["page", "end-title"].includes(n), "no such element: " + n); made.set(n, element(n)); } return made.get(n); }, addEventListener: (t, f) => (heard[t] ??= []).push(f) };
  const w = { document: doc, addEventListener() {}, scrollTo() {}, matchMedia: (q) => ({ matches: q.includes("reduce") && reduced }), AudioContext: class { constructor() { this.currentTime = 0; } createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; } createOscillator() { oscillators.push(1); return { frequency: {}, connect() {}, start() {}, stop() {} }; } } };
  const context = vm.createContext({ window: w, document: doc, console, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, getComputedStyle: () => ({ fontSize: "10px" }), setTimeout: (f, ms) => { timers.set(++id, [now + ms, f]); return id; }, clearTimeout: (n) => timers.delete(n), Date: { now: () => now } });
  vm.runInContext(CODE[0], context); w.ART.image = (n) => { assert.ok(n in w.ART.PEOPLE || n in w.ART.PICTURES, "no drawing: " + n); return "data:," + n; }; w.ART.mosaic = () => {};
  vm.runInContext(CODE[1], context); vm.runInContext(CODE[2], context);
  const target = (find) => ({ dataset: find, closest: (q) => (q === "[data-do]" ? (find.do ? { dataset: find } : null) : q.startsWith(".frag") && find.do === "pick" ? { dataset: find } : null), matches: (q) => q.startsWith(".frag") && find.do === "pick" });
  const fire = (type, e) => heard[type].forEach((f) => f({ preventDefault() {}, button: 0, pointerType: "mouse", type, ...e }));
  const p = { M: w.MIRROR, C: w.CASE, $: doc.getElementById, store, oscillators, doc,
    /* A press has to be on something that is really on the page. */
    click(act, arg) { const all = ["date", "line", "tools", "who", "card", "lower", "head", "view", "renn", "drop"].map((n) => p.$(n).innerHTML).join("") + HTML + (made.get("two")?.innerHTML || ""); assert.ok(all.includes(`data-do="${act}"${arg === undefined ? "" : ` data-arg="${arg}"`}`), `nothing to press: ${act} ${arg ?? ""}`); fire("click", { target: target({ do: act, arg }) }); },
    key: (key, find = {}) => fire("keydown", { key, target: target(find) }), fire, target,
    wait(ms) { const end = now + ms; for (;;) { const next = [...timers].filter(([, [t]]) => t <= end).sort((a, b) => a[1][0] - b[1][0])[0]; if (!next) break; now = next[1][0]; timers.delete(next[0]); next[1][1](); } now = end; },
    send(f) { const s = p.C.SOURCES[p.C.HOME[f]]; assert.ok(p.M.here(p.C.HOME[f]), `${f}: its source is not open yet`); if (p.M.S.at[s.tool] !== p.C.HOME[f] || p.M.S.tool !== s.tool) p.open(p.C.HOME[f]); p.click("pick", f); if (p.M.S.conflict) p.click("hold", f); p.click("drop"); p.wait(2000); },
    open(id) { const s = p.C.SOURCES[id]; p.click("tool", s.tool); if (p.M.S.at[s.tool] !== "list") { if (s.tool === "insider") { p.click("list"); } else p.click("list"); } p.click("open", id); if (s.live) p.wait(20000); },
    view: () => p.$("view").innerHTML };
  return p;
}
const { C } = visit(), IDS = Object.keys(C.FRAGMENTS);

{ /* the case hangs together */
  assert.deepStrictEqual(IDS.filter((f) => !C.HOME[f]), [], "every fragment is in a source"); assert.deepStrictEqual(Object.keys(C.HOME).filter((f) => !C.FRAGMENTS[f]), [], "every mark is a fragment");
  for (const f of IDS) { const F = C.FRAGMENTS[f]; assert.ok(F.field || C.CATEGORIES.some(([k]) => k === F.cat), f); assert.ok(C.PEOPLE[F.who] && F.text && F.renn, f); if (F.versus) assert.strictEqual(C.FRAGMENTS[F.versus].versus, f); }
  for (const [, , fs_] of C.LINKS) for (const f of fs_) assert.ok(C.FRAGMENTS[f], f);
}
{ /* every selection of up to seven fragments has one ending, and none contradicts itself */
  const count = {}; let all = 0;
  const walk = (i, sent) => {
    const v = C.judge(sent); count[v.end] = (count[v.end] || 0) + 1; all++; assert.ok(C.ENDINGS[v.end]);
    if (sent.length < 3) assert.strictEqual(v.end, "observer"); if (v.end === "cleared") assert.ok(v.cable && v.t < 3); if (v.end === "friend") assert.ok(!v.cable && v.j >= 4);
    if (sent.length < C.HOLDS) for (let k = i; k < IDS.length; k++) if (!sent.includes(C.FRAGMENTS[IDS[k]].versus)) walk(k + 1, [...sent, IDS[k]]);
  };
  walk(0, []); assert.ok(all > 50000, String(all)); assert.deepStrictEqual(Object.keys(count).sort(), Object.keys(C.ENDINGS).sort(), "all five can happen");
}
{ /* what is left out changes the conclusion */
  const end = (...s) => C.judge(s).end;
  assert.strictEqual(end("alone", "herself", "eleven"), "danger"); assert.strictEqual(end("alone", "herself", "live"), "cleared", "the same act, with its reason");
  assert.strictEqual(end("job", "dark", "ladder"), "friend"); assert.strictEqual(end("job", "dark", "ladder", "ninety"), "shrug", "a birthday saves Jory");
  const text = (sent, seen) => C.conclude(sent, seen).blocks.map(([, t]) => t).join(" ");
  assert.match(text(["alone", "pull", "job"], ["dark11", "cable"]), /You knew about the cable/); assert.match(text(["alone", "pull", "job"], ["dark11"]), /You never came across them/); assert.match(text(["alone", "pull", "onehand", "reports"], ["cable"]), /replaced on Friday/); assert.match(text(["alone", "pull", "tablets"], []), /told about the tablets/);
  const e = C.conclude(["alone"], ["dark11"]); assert.deepStrictEqual([...e.kept], ["nofault"]); assert.strictEqual(e.missed, IDS.length - 2);
}
{ /* the start: S1 as in the frames, and an adviser that says what to do */
  const p = visit(); assert.match(p.$("who").innerHTML, /Tamsin Orrel/); assert.match(p.$("lower").innerHTML, /Relationships/); assert.match(p.$("head").innerHTML, /Website/); assert.match(p.view(), /Eleven dark minutes/); assert.strictEqual(p.$("renn").hidden, false); assert.match(p.$("renn").innerHTML, /drag it to her profile, or press it/);
  for (const f of ["Date of Birth", "Address", "Occupation", "Relationship"]) assert.ok(p.$("card").innerHTML.includes(f)); assert.strictEqual((p.$("tools").innerHTML.match(/aria-disabled/g) || []).length, 2, "two tools are closed");
  p.click("tool", "listener"); assert.strictEqual(p.M.S.tool, "reader"); assert.match(p.$("renn").innerHTML, /one fragment first/);
}
{ /* with the pointer: drag, let go outside, let go on the profile */
  const p = visit(); p.key("Escape"); p.$("drop").box = { left: 0, top: 100, right: 500, bottom: 800 }; const at = p.target({ do: "pick", arg: "alone" });
  const drag = (x, y) => { p.fire("pointerdown", { target: at, clientX: 900, clientY: 400 }); p.fire("pointermove", { clientX: 903, clientY: 401 }); assert.strictEqual(p.M.S.phase, "", "a small move is not a drag"); p.fire("pointermove", { clientX: 800, clientY: 400 }); assert.strictEqual(p.M.S.phase, "hold"); assert.strictEqual(p.$("chip").hidden, false); assert.match(p.$("drop").innerHTML, /You cannot take it back/); p.fire("pointermove", { clientX: x, clientY: y }); p.fire("pointerup", { clientX: x, clientY: y }); };
  drag(900, 700); assert.strictEqual(p.M.S.phase, ""); assert.strictEqual(p.M.S.sent.length, 0, "outside: nothing is sent"); p.wait(5); drag(200, 300); assert.strictEqual(p.M.S.phase, "sending"); assert.match(p.$("drop").innerHTML, /Uploading/); p.key("Escape"); assert.strictEqual(p.M.S.phase, "sending", "too late to stop it");
  p.wait(950); assert.match(p.$("drop").innerHTML, /Upload complete/); p.wait(950); assert.strictEqual(p.$("dim").hidden, true); assert.strictEqual(p.M.S.sent.join(), "alone"); assert.match(p.$("lower").innerHTML, /class="new">was alone at the substation/); assert.ok(p.view().includes('class="frag sent"'));
  p.fire("pointerdown", { target: p.target({ do: "pick", arg: "pull" }), clientX: 1, clientY: 1, pointerType: "touch" }); p.fire("pointermove", { clientX: 90, clientY: 90 }); assert.strictEqual(p.M.S.phase, "", "a finger scrolls");
}
{ /* with the keyboard and with a tap */
  const p = visit(); p.key("Escape"); p.key("Enter", { do: "pick", arg: "alone" }); assert.strictEqual(p.doc.activeElement, p.$("drop")); p.key("Tab"); assert.strictEqual(p.doc.activeElement, p.$("keep")); p.key("Tab"); assert.strictEqual(p.doc.activeElement, p.$("drop")); p.key("Escape"); assert.strictEqual(p.M.S.phase, "");
  p.key(" ", { do: "pick", arg: "alone" }); p.click("cancel"); assert.strictEqual(p.M.S.phase, ""); p.click("pick", "alone"); p.click("drop"); p.wait(2000); assert.strictEqual(p.M.S.sent.join(), "alone"); p.M.hold("alone"); assert.strictEqual(p.M.S.phase, "", "once only");
}
{ /* two versions: the note, disabling one, sending one */
  const p = visit(); p.send("alone"); p.open("after"); p.click("pick", "herself"); assert.strictEqual(p.M.S.phase, "", "first the note"); assert.match(p.M.conflictHTML("herself"), /The call with Bram Tolley says something else/);
  p.M.DO.disable("herself"); assert.strictEqual(p.M.state("herself"), "off"); assert.strictEqual(p.M.state("itself"), "", "the other is free"); assert.ok(p.view().includes('class="frag off"'));
  const q = visit(); q.send("nofault"); assert.strictEqual(q.M.state("reports"), "off", "and it is lost before it was ever read"); assert.match(q.M.conflictHTML("reports"), /Two versions/); for (const f of ["job", "hum"]) q.send(f); q.open("cable"); assert.ok(q.view().includes('class="frag off"'));
}
{ /* all five endings by pressing only what is on the page */
  const ways = { danger: ["alone", "pull", "herself"], cleared: ["eleven", "ninety", "live"], friend: ["job", "dark", "ladder"], shrug: ["job", "hum", "eleven"], observer: ["job"] };
  for (const [end, way] of Object.entries(ways)) { const p = visit(); for (const f of way) p.send(f); p.click("close"); assert.match(p.$("renn").innerHTML, /Close the file/); p.click("finish"); assert.strictEqual(p.M.S.end.end, end); assert.ok(p.view().includes(C.ENDINGS[end].title)); assert.match(p.view(), /Conclusions seen: 1 of 5/); assert.strictEqual(p.store.get("mirror"), JSON.stringify([end])); p.click("who", "observer"); assert.match(p.$("who").innerHTML, /Observer 7/); assert.match(p.$("lower").innerHTML, /read the paper/); p.click("again"); assert.strictEqual(p.M.S.sent.length, 0); assert.strictEqual(p.M.S.end, null); }
  const p = visit({ stored: "not json" }); p.click("close"); p.click("finish"); assert.match(p.view(), /Conclusions seen: 1 of 5/); p.click("tool", "reader"); assert.match(p.view(), /Eleven dark/, "the sources can be read afterwards"); p.M.hold("alone"); assert.strictEqual(p.M.S.phase, "", "but nothing is sent");
}
{ /* seven, no more; the paper quotes; she writes while you look */
  const p = visit(); for (const f of ["alone", "hum", "pull"]) p.send(f); assert.match(p.$("renn").innerHTML, /warrant/); p.send("job"); assert.match(p.$("date").innerHTML, /Who put out the lamps/); p.click("open", "name"); assert.match(p.view(), /pull the plug/); assert.doesNotMatch(p.view(), /electrician, lamp crew/);
  p.send("eleven"); assert.match(p.$("renn").innerHTML, /she is typing/); p.click("tool", "listener"); assert.match(p.view(), /class="row hot"/); p.click("open", "live"); assert.match(p.view(), /<p>\.\.\.<\/p>/); assert.match(p.view(), /Session in progress/); p.wait(1050); assert.match(p.view(), /grey car/); p.wait(9000); assert.match(p.view(), /Session closed/);
  p.send("leaving"); p.send("counts"); assert.match(p.$("renn").innerHTML, /all that the file can hold/); p.click("hush"); p.open("unsent"); p.click("pick", "onehand"); assert.strictEqual(p.M.S.phase, ""); assert.strictEqual(p.M.S.sent.length, C.HOLDS);
  const q = visit({ reduced: true }); for (const f of ["alone", "hum", "pull", "job", "eleven"]) q.send(f); q.click("tool", "listener"); q.click("open", "live"); assert.match(q.view(), /Session closed/, "reduced motion: all at once");
}
{ /* a late timer of an old visit does nothing */
  const p = visit(); p.click("pick", "alone"); p.click("drop"); p.click("again"); p.wait(5000); assert.strictEqual(p.M.S.sent.length, 0); assert.strictEqual(p.M.S.phase, "");
}
{ /* sound */
  const p = visit(); p.send("alone"); assert.strictEqual(p.oscillators.length, 0, "off by default"); p.$("sound").on.click[0](); assert.strictEqual(p.$("sound").attrs["aria-pressed"], "true"); assert.ok(p.oscillators.length > 0);
}
{ /* nothing protected in what the visitor sees, and no requests outside */
  const shown = [HTML.replace(/\.\.\/docs\/[\w-]+\.html/, ""), ...CODE, CSS].join("\n");
  for (const word of ["orwell", "the nation", "bonton", "beholder", "freedom", "osmotic", "fellow traveller", "daedalic", "symes", "delacroix", "cassandra", "watergate", "juliet", "kerrington", "goldfels", "maternova", "langley", "initiate", "singular", "socialite", "port.folio", "timelines", "datachunk", "cannot be undone", "conflicting update", "drop here", "big brother", "hexagon"]) assert.ok(!shown.toLowerCase().includes(word), word);
  assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(shown), "no other hosts"); assert.match(CSS, /prefers-reduced-motion/); assert.match(read("UFL.txt"), /UBUNTU FONT LICENCE/);
}
console.log("orwell-profiler: all tests passed");
