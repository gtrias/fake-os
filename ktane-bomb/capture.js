"use strict";
/* Pictures of the states, and whole visits in headless Chrome as a visitor makes them: keyboard, mouse, touch.
   node ktane-bomb/capture.js <out-dir> [state ... | visit] */
const fs = require("node:fs"), path = require("node:path");
const HOLD = "SIXBAY.hold();", RUN = `${HOLD} SIXBAY.begin();`, SEE = "SIXBAY.step(1600);";
const bay = (m, more = "") => `${RUN} SIXBAY.enter(SIXBAY.P.charge.layout.indexOf('${m}')); ${more} ${SEE}`;
const STATES = {
  ready: [`${HOLD} ${SEE}`, [1440, 855]], front: [`${RUN} SIXBAY.P.left = 180000; ${SEE}`, [1440, 855]],
  manifold: [bay("manifold", "SIXBAY.use('tap-0'); SIXBAY.use('tap-2');")], drop: [bay("drop")], tumbler: [bay("tumbler", "SIXBAY.use('right'); SIXBAY.use('set');")], flags: [bay("flags", "SIXBAY.use('arm-0'); SIXBAY.use('lower-1');")], tape: [bay("tape")], clock: [bay("clock")],
  left: [`${RUN} SIXBAY.side('left'); ${SEE}`], right: [`${RUN} SIXBAY.side('right'); ${SEE}`], top: [`${RUN} SIXBAY.side('top'); ${SEE}`], base: [`${RUN} SIXBAY.side('base'); ${SEE}`], back: [`${RUN} SIXBAY.side('back'); ${SEE}`],
  error: [`${RUN} SIXBAY.enter(1); SIXBAY.use('seal'); SIXBAY.back(); SIXBAY.P.done.drop = SIXBAY.P.done.tape = true; ${SEE}`],
  setup: ["SIXBAY.show('setup');"], blown: [`${RUN} SIXBAY.P.left = 10; SIXBAY.step(700);`], page0: [`${RUN} ${SEE}`],
};
/* The case alone, 1920 by 1080, held as in a frame: turns, place and distance solved from its four corners. */
const FRAMES = { frame_0300: [{ yaw: -.3642, pitch: .0012, roll: 0, sx: -6.6, sy: 6.2, dist: 1794.7 }, "P.left = 180000; S.mark = 1;"], frame_red: [{ yaw: -.2314, pitch: -.1147, roll: 0, sx: 21, sy: -26.2, dist: 1743.7 }, "P.left = 58600; P.done.drop = P.done.tape = true; V.set('red', { now: 1, to: 1 }); S.mark = null;"], frame_0433: [{ yaw: .0061, pitch: -.1159, roll: 0, sx: 24.5, sy: -25.5, dist: 1620.7 }, "P.left = 273000; S.mark = 3;"], frame_side: [{ yaw: -1.1572, pitch: -.1131, roll: .003, sx: 43.7, sy: -41.3, dist: 1820.3 }, "P.done.manifold = P.done.drop = true; S.mark = 1;"], frame_near: [{ yaw: 0, pitch: 0, roll: 0, x: 0, y: 225, z: 193, sx: -8, sy: 12, dist: 480 }, "P.bay.manifold.open[0] = 1; V.set('needle', { now: 1, to: 1 }); V.set('tap-0', { now: 1, to: 1 });"] };
const HELD = ([pose, more]) => `${RUN} document.head.insertAdjacentHTML("beforeend", "<style>#lesson{grid-template-columns:1fr 0}#binder,#strip,#hands{display:none!important}</style>"); dispatchEvent(new Event("resize")); { const { S, P, V, scene } = SIXBAY; ${more} scene.view = { w: 1920, h: 1080, f: 935.3 }; S.free = { x: 0, y: 0, z: 0, ...${JSON.stringify(pose)} }; } SIXBAY.step(0);`;
for (const [n, f] of Object.entries(FRAMES)) STATES[n] = [HELD(f), [1920, 1080]];
/* The keys of a right answer, read from the data: what a visitor finds with the case and the binder. */
const MOVES = (m) => `(() => { const R = RULES, P = SIXBAY.P, c = P.charge, want = R.right(c, "${m}"), b = P.bay["${m}"]; return {
  manifold: () => { for (let k = 1; k < 16; k++) if (R.sum(c.taps.filter((_, i) => k >> i & 1)) === want[0]) return [0, 1, 2, 3].filter((i) => (k >> i & 1) !== b.open[i]).map((i) => "tap-" + i).concat("seal"); },
  drop: () => { const cup = c.cups.indexOf(want[0]), g = [cup > 1 ? 1 : 0, b.gates[1], b.gates[2]]; g[cup > 1 ? 2 : 1] = cup % 2; return [0, 1, 2].filter((i) => g[i] !== b.gates[i]).map((i) => "gate-" + i).concat("go"); },
  tumbler: () => { let at = b.at; return want.flatMap((n) => { const d = ((n - at) % 12 + 18) % 12 - 6; at = n; return Array(Math.abs(d)).fill(d < 0 ? "left" : "right").concat("set"); }); },
  flags: () => want.flatMap((n, i) => Array((n - b.arms[i] + 3) % 3).fill("arm-" + i)).concat("show"),
  tape: () => { const d = ((c.frames.indexOf(want[0]) - b.at) % 8 + 12) % 8 - 4; return Array(Math.abs(d)).fill(d < 0 ? "left" : "right").concat("punch"); } }["${m}"](); })()`;
const CODES = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, PageDown: 34, PageUp: 33 };
/* Whole visits, by keyboard, by mouse and by touch at 360 px with less motion. */
async function visit({ send, run, sleep, page, shoot }) {
  const want = (ok, what, got) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : ` · ${JSON.stringify(got)}`}`); };
  const key = async (k) => { const e = { key: k, code: k.length === 1 ? `Key${k.toUpperCase()}` : k, windowsVirtualKeyCode: CODES[k] || k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...e, ...(k === "Enter" ? { text: "\r" } : k.length === 1 ? { text: k } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...e }); };
  const S = (e) => run(`(() => { const T = SIXBAY, S = T.S, P = T.P; return ${e}; })()`), focus = () => run("document.activeElement.dataset?.key ?? document.activeElement.tagName");
  const until = async (e, ms = 60000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(60)) if (await S(e)) return true; return false; };
  const at = async (x, y, touch) => { if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x, y }); };
  const still = "![...SIXBAY.V.values()].some((v) => v.now !== v.to) && !S.busy && document.getAnimations().every((a) => a.playState !== 'running')";
  const press = async (k, touch) => {
    await until(still);
    const r = await run(`(() => { const e = SIXBAY.find("${k}"); if (!e) return null; const place = () => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, mine = (x, y) => { const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t)); };
      let [x, y] = place(); if (!mine(x, y)) { e.scrollIntoView({ block: "end" }); [x, y] = place(); } return [x, y, mine(x, y), [[-18, 0], [18, 0], [0, -18], [0, 18]].every(([a, b]) => mine(x + a, y + b)), document.elementFromPoint(x, y)?.outerHTML.slice(0, 90)]; })()`);
    if (!r || !r[2]) return want(false, `${k} can be pressed`, r); if (touch && !r[3]) want(false, `${k} is big enough for a finger`, r); await at(r[0], r[1], touch); await sleep(30);
  };

  await page(1440, 900); want(await focus() === "start", "a fresh page has the focus on the first action", await focus());
  await key("Tab"); want(await focus() === "calm", "the first Tab stays in the tribute", await focus());
  await page(1440, 900); const t0 = Date.now(); await key("Enter"); want(await S("P.phase === 'running'") && await focus() === "bay-1", "the first Enter starts the clock and goes to the first bay", await focus()); console.log(`     answered in ${Date.now() - t0} ms`);
  await key("ArrowLeft"); await key("ArrowLeft"); want(await S("S.at") === "left" && await S("S.seen.cells"), "past the edge the case turns", await S("S.at")); await until(still); await shoot("visit_left"); await key("Escape"); want(await focus() === "bay-0", "Esc comes back", await focus());
  for (const m of ["manifold", "drop", "tumbler", "flags", "tape"]) {
    const i = await S(`P.charge.layout.indexOf("${m}")`); for (let n = 0; n < 6 && await focus() !== `bay-${i}`; n++) { const f = +(await focus()).slice(4); await key(f / 3 < 1 !== i / 3 < 1 ? (i > 2 ? "ArrowDown" : "ArrowUp") : f < i ? "ArrowRight" : "ArrowLeft"); }
    await key("Enter"); want(await S("S.bay") === i, `${m}: Enter comes closer`, await S("S.bay")); await key("l"); want(await S("S.at") !== "front" && await focus() === "back", `${m}: L looks at its side`, [await S("S.at"), await focus()]); await key("Enter");
    if (m === "flags") { /* first as it is written: the page was changed */ await until(still); const as = await S("P.charge.tables.flags[P.charge.changed.line].say"); for (let n = 0; n < 4; n++) { for (let k = 0; k < 6 && await focus() !== `hand-arm-${n}`; k++) await key("ArrowRight"); for (let k = 0; k < 3 && await S(`P.bay.flags.arms[${n}]`) !== as[n]; k++) await key(await S(`P.bay.flags.arms[${n}]`) < as[n] ? "ArrowUp" : "ArrowDown"); } await key("ArrowRight"); await key("Enter"); want(await S("P.errors") === 1 && /never read the binder/.test(await run("document.getElementById('said').textContent")), "flags: the line as written is an error, and the text says why", await run("document.getElementById('said').textContent")); await sleep(900); await shoot("visit_error"); for (let k = 0; k < 6; k++) await key("ArrowLeft"); }
    for (const move of await run(MOVES(m))) { if (m === "tumbler" || m === "tape") { if (move === "left" || move === "right") { await key(move === "left" ? "ArrowLeft" : "ArrowRight"); continue; } } for (let k = 0; k < 9 && await focus() !== `hand-${move}`; k++) await key(m === "tumbler" || m === "tape" ? "Tab" : await run(`(() => { const l = [...document.querySelectorAll("#hands .hand")].map((e) => e.dataset.key); return l.indexOf("hand-${move}") > l.indexOf(document.activeElement.dataset.key); })()`) ? "ArrowRight" : "ArrowLeft"); await key("Enter"); }
    want(await until(`P.done["${m}"]`, 20000), `${m} is safe`, await S("JSON.stringify(P.bay)")); want(await focus() !== "BODY", "the focus is on something", await focus());
  }
  want(await S("P.phase") === "safe", "the case is safe"); await until("S.report"); await sleep(700); await shoot("visit_report"); want(await focus() === "look", "the report offers to look for the line", await focus());
  await key("Enter"); want(await focus() === "row-0", "and leads to the binder", await focus()); for (let i = 0; i < 6 && await S("P.charge.pages[S.page - 1]") !== "flags"; i++) await key("PageDown"); await key("b"); await key("b"); for (let i = await S("P.charge.changed.line"); i > 0; i--) await key("ArrowDown"); await key("Enter"); await sleep(100); await shoot("visit_mark"); await key("b"); want(await focus() === "hand-in", "B leaves the binder", await focus()); await key("Enter"); want(/You checked the page/.test(await run("document.querySelector('#report .grade').textContent")), "with the right line marked the lesson is passed", await run("document.querySelector('#report').textContent")); await sleep(700); await shoot("visit_passed"); await key("Enter"); want(await S("P.phase") === "ready" && await focus() === "start", "Enter winds up another one", await focus());

  for (const [w, h, touch, reduce] of [[1440, 900, false, false], [360, 740, true, true]]) {
    const tag = `${w} px${touch ? ", touch, less motion" : ", mouse"}: `, over = () => run("document.documentElement.scrollWidth - innerWidth"); await page(w, h, { touch, reduce }); await sleep(300); await shoot(`page_${w}`); want(await over() <= 0, `${tag}no sideways scroll`, await over());
    await press("start", touch); await until(still); await shoot(`page_${w}_front`);
    for (const m of ["manifold", "drop", "tumbler", "flags", "tape"]) { await press(`bay-${await S(`P.charge.layout.indexOf("${m}")`)}`, touch); await until(still); if (touch) await shoot(`page_${w}_${m}`); if (m === "manifold") { await press("fact-cells", touch); want(await S("S.at") === "left", `${tag}the slip turns the case`, await S("S.at")); await press("back", touch); } for (const move of await run(MOVES(m))) await press(`hand-${move}`, touch); want(await until(`P.done["${m}"]`, 20000), `${tag}${m} is safe`); want(await over() <= 0, `${tag}no sideways scroll at ${m}`, await over()); }
    await until("S.report"); await sleep(600); await shoot(`page_${w}_report`); await press("look", touch); await press(`page-${await S("P.charge.pages.indexOf('flags') + 1")}`, touch); await press(`row-${await S("P.charge.changed.line")}`, touch); await shoot(`page_${w}_mark`); await press("hand-in", touch); want(await S("RULES.found(P)"), `${tag}the line is found`); await press("again", touch); want(await S("P.phase") === "ready", `${tag}wound up again`);
    await run("document.getElementById('tab-setup').click()"); await sleep(100); await shoot(`page_${w}_setup`); want(await over() <= 0, `${tag}no sideways scroll in the set-up case`, await over()); await press("bays-less", touch); await press("calm", touch); await press("start", touch); want(await S("P.calm && P.charge.pages.length === 4 && S.screen === 'lesson'"), `${tag}the set-up case makes a new charge`, await S("[P.calm, P.charge.pages.length]"));
    if (!touch) { await press("start"); await until(still); await send("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, x: 640, y: 500 }); for (let x = 640; x >= 400; x -= 40) await send("Input.dispatchMouseEvent", { type: "mouseMoved", button: "left", buttons: 1, x, y: 500 }); await shoot("visit_drag"); await send("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", clickCount: 1, x: 400, y: 500 }); want(await S("S.at") === "right" && await S("S.bay") === null, `${tag}a drag turns the case, and opens nothing`, await S("[S.at, S.bay]")); }
  }
}
let bad = 0;
async function main() {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"), [dir, ...wanted] = process.argv.slice(2); if (!dir) { console.error("usage: node ktane-bomb/capture.js <out-dir> [state ... | visit]"); process.exit(2); }
  const out = path.resolve(dir); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (w, h, { touch = false, reduce = false } = {}) => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch }); await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await open("/ktane-bomb/"); };
    const shoot = async (name, clip) => { const r = await send("Page.captureScreenshot", { format: "png", ...(clip && { clip: { ...clip, scale: 1 } }) }); fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(r.data, "base64")); };
    try {
    if (wanted.includes("visit")) await visit({ send, run, sleep, page, shoot }); else for (const name of wanted.length ? wanted : Object.keys(STATES)) { const [script, [w, h] = [1440, 855]] = STATES[name]; await page(w, h + 45); const t = Date.now(); await run(`{ ${script} }`); await sleep(150); await shoot(name, { x: 0, y: 45, width: w, height: h }); console.log(name, Date.now() - t, "ms", await run("JSON.stringify([SIXBAY.scene?.cost, SIXBAY.scene?.scale])")); }
    } catch (e) { console.error(String(e.message)); problems.push("stopped"); }
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length || bad ? 1 : 0;
  });
}
main().catch((e) => { console.error(e); process.exit(1); });
