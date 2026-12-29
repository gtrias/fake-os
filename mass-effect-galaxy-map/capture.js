// Captures and real runs in headless Chrome:
//   node mass-effect-galaxy-map/capture.js <out-dir> [state …]   still states, 1280 × 720 and 360 px wide
//   node mass-effect-galaxy-map/capture.js --compare             frames next to the tribute, into compare/
//   node mass-effect-galaxy-map/capture.js --play <out-dir>      the whole trip with real keys, mouse and touch
// Fails on a console error, an exception or a request to another host.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sleep, withChrome } from "../tools/chrome.mjs";

const mode = process.argv[2]?.startsWith("--") ? process.argv[2] : null;
const only = process.argv[2] === "--play" ? process.argv[4] : null; /* --play <out-dir> touch: only that part */
const [out = join(import.meta.dirname, "compare"), ...wanted] = process.argv.slice(mode ? 3 : 2);
if (!mode && !process.argv[2]) { console.error("usage: capture.js <out-dir> [state …] | --compare | --play <out-dir>"); process.exit(2); }
const REFS = join(import.meta.dirname, "../refs/mass-effect-galaxy-map");

/* name: [page script, width of the window]. The still camera is that of the frame named in COMPARE. */
const STATES = {
  bridge: ["G.pose('bridge'); document.getElementById('subs').textContent = '';"],
  galaxy: ["G.pose('galaxy', { cursor: [.259, -.81] });"],
  cluster: ["G.pose('cluster', { cluster: 'orchard' });"],
  "cluster-flag": ["G.pose('cluster', { cluster: 'orchard', hot: 'quince' });"],
  system: ["G.pose('system', { system: 'hearth', hot: 'vesper' });"],
  "system-near": ["G.pose('system', { system: 'landing', hot: 'banister' });"],
  world: ["G.pose('planet', { system: 'quince', world: 'peel' });"],
  port: ["G.pose('planet', { system: 'hearth', world: 'vesper' });"],
  "panel-in": ["G.pose('planet', { system: 'sorb', world: 'costard' }); const p = document.getElementById('panel'); p.className = 'opening'; p.getAnimations({ subtree: true }).forEach((a) => { a.pause(); a.currentTime = 330; });"],
  "zoom-in": ["G.pose('galaxy', { hot: 'salt' }); await new Promise((r) => setTimeout(r, 900)); const s = document.getElementById('scene'); s.style.transform = 'scale(1.7)'; s.style.filter = 'blur(4px)'; s.style.transformOrigin = '50% 53%';"],
  survey: ["G.pose('planet', { system: 'latch', world: 'hinge' }); G.act('a'); G.S.survey.x = G.S.survey.spot[0] + .08; G.S.survey.y = G.S.survey.spot[1] - .05; G.listen();"],
  wheel: ["G.S.trip.at = 'hearth'; G.talk('hello');"],
  "wheel-left": ["G.S.trip.at = 'hearth'; G.talk('ask');"],
  codex: ["G.codex(true); document.querySelector('[data-row=g1]').click(); document.querySelector('[data-row=giants]').click(); document.activeElement.blur();"],
  end: ["G.S.trip = { ...G.T.fresh(), at: 'latch', near: 'hinge', fuel: 3, spent: 13, jumps: 4, surveyed: ['farthing', 'tock', 'windfall', 'hinge'], notes: [0, 1, 2, 3], found: true }; G.finish('stay');"],
  "phone-start": ["", 360], "phone-galaxy": ["G.pose('galaxy', { hot: 'verdigris' });", 360], "phone-cluster": ["G.pose('cluster', { cluster: 'verdigris', hot: 'penny' });", 360], "phone-system": ["G.pose('system', { system: 'penny', hot: 'farthing' });", 360],
  "phone-world": ["G.pose('planet', { system: 'penny', world: 'farthing' });", 360], "phone-survey": ["G.pose('planet', { system: 'penny', world: 'farthing' }); G.act('a');", 360], "phone-codex": ["G.codex(true);", 360], "phone-end": ["G.finish('stay');", 360],
};
/* montage: [frame, second, state, what to look at] */
const COMPARE = {
  "1_galaxy": ["ns16-130.jpg", "galaxy"], "2_cluster": ["ns16-143.jpg", "cluster"], "3_cluster_flag": ["ns16-147.jpg", "cluster-flag"], "4_system": ["ns16-352.jpg", "system"], "5_system_near": ["ns16-345.jpg", "system-near"], "6_world": ["ns16-395.jpg", "world"],
  "7_station": ["ns16-45.jpg", "port"], "8_panel_in": ["le07-1205.jpg", "panel-in"], "9_zoom": ["ns16-141.jpg", "zoom-in"], "10_wheel": ["steam-6623.jpg", "wheel"], "11_wheel_left": ["ns15-1490.jpg", "wheel-left"], "12_codex": ["le03-855.jpg", "codex"], "13_bridge": ["le07-1305.jpg", "bridge"],
};
mkdirSync(out, { recursive: true });

/* A clean visit. The old page is marked, so that a slow computer does not take it for the new one. */
async function visit({ run, open }, clear = true, tries = 3) {
  for (const last of clear ? [false, true] : [true]) {
    await run("window.old = true"); await open("/mass-effect-galaxy-map/");
    for (let i = 0; i < 600 && !await run("!window.old && Boolean(window.SINGLADURA)").catch(() => false); i++) await sleep(50);
    await run("Promise.allSettled([...document.fonts].map((f) => f.load())).then(() => 1)"); /* a font cut off by the next visit would count as missing */
    if (!last) await run("localStorage.clear(); window.SINGLADURA.S.trip = TRIP.fresh();");
  }
  if (await run("[...document.fonts].every((f) => f.status === 'loaded')")) return;
  if (!tries) throw new Error("a typeface did not load");
  await visit({ run, open }, clear, tries - 1); /* Chrome drops a request when the network of the computer changes */
}
async function still({ send, run, open }, name) {
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: name === "panel-in" ? "no-preference" : "reduce" }] });
  const [script, width = 1280] = STATES[name], height = width === 360 ? 740 : 765;
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: width === 360 ? 2 : 1, mobile: width === 360 });
  await visit({ run, open });
  await run(`(async () => { const G = SINGLADURA; ${script} })()`); await run("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 400))))");
  const top = width === 360 ? 0 : await run("Math.round(document.getElementById('stage').getBoundingClientRect().top)");
  return Buffer.from((await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: top, width, height: height - top, scale: 1 } })).data, "base64");
}

/* The whole trip, only with what a visitor can do. */
async function journey({ send, run, open, problems }) {
  const want = (pass, what) => { console.log((pass ? "  ok " : "  FAIL ") + what); if (!pass) problems.push(what); };
  const until = async (expression, what) => { for (let i = 0; i < 1200; i++) { if (await run(expression)) return; await sleep(50); } throw new Error("never happened: " + what); };
  const idle = () => until("!SINGLADURA.busy()", "the map is ready");
  const shot = async (name) => writeFileSync(join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  const codes = { Enter: 13, Tab: 9, Escape: 27, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 };
  const down = (name) => send("Input.dispatchKeyEvent", { type: name === "Enter" || name.length === 1 ? "keyDown" : "rawKeyDown", key: name, code: name, windowsVirtualKeyCode: codes[name] ?? name.toUpperCase().charCodeAt(0), ...(name === "Enter" ? { text: "\r" } : name.length === 1 ? { text: name } : {}) });
  const up = (name) => send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code: name, windowsVirtualKeyCode: codes[name] ?? name.toUpperCase().charCodeAt(0) });
  const key = async (name) => { await down(name); await up(name); await sleep(60); };
  const shiftTab = async () => { for (const type of ["rawKeyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9, modifiers: 8 }); await sleep(60); };
  /* where the keys go: "stage", a place, an id, or the words of the element */
  const focus = () => run("(() => { const e = document.activeElement; return e.dataset.place ? 'place ' + [...e.parentNode.children].indexOf(e) : e.closest('#wheel') ? 'answer' : e.closest('#entries') ? 'entry' : e.id || (e === document.body ? 'body' : e.textContent); })()");
  const at = async (where, what) => { const f = await focus(); want(f === where, `focus: ${what}${f === where ? "" : ", not " + f}`); };
  const page = () => run("SINGLADURA.S.page + ' ' + ({ cluster: SINGLADURA.S.cluster, system: SINGLADURA.S.system, planet: SINGLADURA.S.world }[SINGLADURA.S.page] || '')");
  const fresh = async (width, height, touch) => { await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch }); await visit({ run, open }); await sleep(400); };

  if (!only) {
  console.log("keyboard, 1280 px, with motion");
  await fresh(1280, 765, false);
  await at("stage", "in the map on load, without a click"); await key("Enter"); await idle(); await at("stage", "on the world"); await key("Tab"); await at("text", "the first Tab on a world");
  await key("Tab"); await at("b-x", "then its buttons"); await fresh(1280, 765, false);
  await key("Enter"); await idle(); for (const level of ["system", "cluster", "galaxy"]) { await key("x"); await idle(); await at("stage", "after the zoom out to the " + level); }
  for (const level of ["cluster", "system", "planet"]) { await key("Tab"); await at("place 0", "the first Tab goes to the first place"); await key("Enter"); await idle(); want((await page()).startsWith(level), "Enter goes in: " + level); await at("stage", "after the zoom in"); }
  await key("x"); await idle(); await key("Tab"); await shiftTab(); await at("sound", "Shift+Tab goes back to the bar"); let steps = 0, seen = ""; while (seen !== "← collection" && steps++ < 14) { await key("Tab"); seen = await focus(); } want(seen === "← collection", `Tab gets out of the map, to the bar, after ${steps} steps`);
  await fresh(1280, 765, false); await key("Tab"); await at("answer", "the first Tab with the pilot"); await key("F3"); await at("stage", "in the codex"); await key("Tab"); await at("entry", "the first Tab in the codex"); await fresh(1280, 765, false);
  want(await run("document.getElementById('subs').textContent.startsWith('Bruna: Morning')"), "the pilot speaks first");
  await key("ArrowUp"); want(await run("SINGLADURA.S.talk.pick") === "r0", "the arrows turn the wheel"); await key("ArrowDown");
  const t0 = Date.now(); await key("Enter"); want(await run("SINGLADURA.busy()"), "the camera goes to the hologram"); await idle(); want(await page() === "planet vesper", `the map opens where the ship is, after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await key("x"); await idle(); await key("x"); await idle(); await key("x"); await idle(); want(await page() === "galaxy ", "X three times: the galaxy");
  const tabTo = async (name) => { for (let i = 0; i < 40; i++) { if (await run("document.activeElement.textContent") === name) return; await key("Tab"); } throw new Error("Tab never reaches " + name); };
  await tabTo("Verdigris"); await key("Enter"); await idle(); want(await page() === "cluster verdigris", "Tab and Enter: a cluster");
  await down("ArrowLeft"); await until("SINGLADURA.S.hot === 'penny'", "the cross reaches Old Penny with the arrow keys"); await up("ArrowLeft"); want(true, "held arrows move the cross onto a place");
  await key("Enter"); await sleep(300); want(await run("SINGLADURA.S.trip.fuel") === 4, "the jump costs three cells"); await key("Enter"); await idle(); want(await page() === "system penny", "a key skips the jump");
  await key("Escape"); await idle(); await key("Escape"); await idle(); await key("Escape"); await idle(); want(await page() === "bridge ", "Esc goes out, up to the bridge");
  await key("c"); want(await page() === "codex ", "C opens the codex"); await key("ArrowDown"); want(await run("document.activeElement.textContent.startsWith('Her notes')"), "the arrows move in it"); await key("Escape");

  }

  for (const touch of only ? [only === "touch"] : [false, true]) {
    console.log(touch ? "touch, 360 px" : "mouse, 1280 px");
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] }); await fresh(touch ? 360 : 1280, touch ? 740 : 765, touch);
    const point = async (x, y) => { if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y }); await sleep(120); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x, y }); } await sleep(160); };
    const press = async (selector) => { const p = await run(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, hit = document.elementFromPoint(x, y); return { x, y, ok: e.contains(hit) && !e.disabled, hit: hit && (hit.id || hit.className) }; })()`); if (!p || !p.ok) throw new Error(`${selector} cannot be pressed: ${p && p.hit}`); await point(p.x, p.y); };
    /* a place on the map: the mouse follows it while the camera turns, as a hand does */
    const where = (id) => run(`(() => { const G = SINGLADURA, p = G.places().find((q) => q.id === ${JSON.stringify(id)}), s = G.project(p.x, p.y), r = document.getElementById('stage').getBoundingClientRect(); return { x: s.x + r.x, y: s.y + r.y }; })()`);
    const go = async (id) => {
      if (touch) { /* drag the map until the place is on the screen, then tap it */
        for (let i = 0; i < 12; i++) { const p = await where(id), dx = Math.max(-130, Math.min(130, 180 - p.x)), dy = Math.max(-110, Math.min(110, 370 - p.y)); if (p.x > 40 && p.x < 320 && p.y > 200 && p.y < 610) break; await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 180, y: 370 }] }); for (let k = 1; k <= 5; k++) { await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 180 + dx * k / 5, y: 370 + dy * k / 5 }] }); await sleep(30); } await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(120); }
        const p = await where(id); await point(p.x, p.y); want(await run("SINGLADURA.S.hot") === id, "a tap points at " + id); await press("#b-a"); return; }
      for (let i = 0; i < 60; i++) { const p = await where(id); await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x, y: p.y }); await sleep(70); const q = await where(id); if (Math.hypot(p.x - q.x, p.y - q.y) < 1.5 && await run("SINGLADURA.S.hot") === id) break; } const p = await where(id); await point(p.x, p.y);
    };
    const survey = async (id) => {
      await press("#b-a"); want(await run("SINGLADURA.S.survey !== null"), "the survey of " + id + " begins");
      const p = await run("(() => { const G = SINGLADURA, r = document.getElementById('stage').getBoundingClientRect(), v = G.S.survey; return [r.x + v.spot[0] * r.width, r.y + v.spot[1] * r.height]; })()");
      if (id === "hinge") await shot(touch ? "play-survey-360" : "play-survey");
      if (touch) { await point(p[0], p[1] + 34); await press("#b-a"); } else await point(p[0], p[1]);
      want(await run(`SINGLADURA.S.trip.surveyed.includes(${JSON.stringify(id)})`), id + " is surveyed");
    };
    await press("#wheel [data-seat=r1]"); await idle();
    for (const [cluster, system, stops] of [["verdigris", "penny", ["tuppence", "farthing"]], ["orchard", "medlar", ["windfall", "perry"]], ["ladder", "metronome", ["tock"]], ["salt", "latch", ["hinge"]]]) {
      while (!(await page()).startsWith("galaxy")) await press("#b-x");
      await go(cluster); await go(system); want(await page() === "system " + system, "arrived at " + system);
      for (const w of stops) { await go(w); if (await run(`TRIP.world(${JSON.stringify(w)}).type`) === "gas") { const before = await run("SINGLADURA.S.trip.fuel"); await press("#b-a"); want(await run("SINGLADURA.S.trip.fuel") > before, w + " fills the tank"); } else await survey(w); if (w !== "hinge") await press("#b-x"); }
    }
    await until("SINGLADURA.S.talk && SINGLADURA.S.talk.node === 'found'", "the pilot asks what to do"); await shot(touch ? "play-found-360" : "play-found");
    await press("#wheel [data-seat=r0]"); want((await run("document.getElementById('closing').textContent")).includes("4 of 4 notes"), "the trip ends with the four notes"); await shot(touch ? "play-end-360" : "play-end");
    want(await run("document.documentElement.scrollWidth <= innerWidth"), "no sideways scroll");
    await visit({ run, open }, false); want(await run("SINGLADURA.S.trip.end") === "stay", "the visit is kept after a reload");
  }
}

await withChrome(async (tools) => {
  const { send, run, open, problems } = tools;
  if (mode === "--play") await journey(tools);
  else {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    const url = (data, type) => `data:image/${type};base64,${data.toString("base64")}`;
    if (mode === "--compare") for (const [name, [ref, state]] of Object.entries(COMPARE)) {
      if (wanted.length && !wanted.includes(name)) continue;
      const ours = await still(tools, state); await open("/index.html");
      await send("Emulation.setDeviceMetricsOverride", { width: 1928, height: 540, deviceScaleFactor: 1, mobile: false });
      await run(`(async () => { document.documentElement.innerHTML = '<head><link rel="icon" href="data:,"></head><body style="margin:0;background:#888;display:flex;gap:8px"></body>'; for (const src of ${JSON.stringify([url(readFileSync(join(REFS, ref)), "jpeg"), url(ours, "png")])}) { const i = new Image(960, 540); i.src = src; await i.decode(); document.body.append(i); } })()`);
      writeFileSync(join(out, `compare_${name}.jpg`), Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 84 })).data, "base64")); console.log(name);
    }
    else for (const name of Object.keys(STATES)) { if (wanted.length && !wanted.includes(name)) continue; writeFileSync(join(out, name + ".png"), await still(tools, name)); console.log(name); }
  }
  if (problems.length) { console.error("PROBLEMS\n" + problems.join("\n")); process.exitCode = 1; }
});
