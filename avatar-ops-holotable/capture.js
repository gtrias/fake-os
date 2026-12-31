"use strict";
/* Captures with the headless Chrome of tools/chrome.mjs, one browser for all states.
   Usage: node capture.js <out-dir> [state ...]   (default: every state,
   and then the whole way twice, with real keys and with real taps) */
const fs = require("node:fs"), path = require("node:path");
const [, , outDir, ...wanted] = process.argv; if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }
const lit = "S.lit.fill(true);", there = lit + "Object.assign(S,{phase:'there',t:9,lid:0,sync:.93,link:13.2,way:1.2,pulse:61,beats:47.3,rate:63,lag:-14});";
const lost = there + "S.phase='lie';S.t=4;S.way=2.95;G.game.off();Object.assign(S,{phase:'search',t:5,lid:1,sync:0,link:47.6,pass:[1,1]});";
const STATES = {   /* [part of the page, script, width, reduced motion] */
  "glass": ["#glass", there + "S.phase='areas';S.lit[3]=false;S.order=[0,1,2,4,3];G.show('glass');"],
  "scan": ["#glass", "Object.assign(S,{phase:'scan',t:3,ring:.52,lid:0});G.show('glass');"],
  "areas": ["#glass", "Object.assign(S,{phase:'areas',t:3,ring:1,lid:0});S.lit[2]=S.lit[0]=true;S.order=[0,2,1,3,4];G.show('glass');"],
  "pod-before": ["#pod", "G.show('pod');"], "pod-asleep": ["#pod", "Object.assign(S,{phase:'areas',lid:0,t:2});S.lit[0]=true;G.show('pod');"],
  "pod-tune": ["#pod", lit + "Object.assign(S,{phase:'tune',t:3,lid:0,rate:70,lag:0});G.game.tune(70,0);S.sync=G.game.match();G.show('pod');"],
  "pod-there": ["#pod", there + "G.show('pod');G.wide(false);"],
  "eyes": ["#stage", there + "G.show('pod');G.wide(true);"], "eyes-end": ["#stage", there + "S.way=2.4;G.show('pod');G.wide(true);"],
  "table": ["#table", "G.show('table');"],
  "table-search": ["#table", lost + "G.show('table');G.turnTo.pitch=.52;Object.assign(S.flag,{u:S.body.u,v:S.body.v});"],
  "log": ["#log", "G.show('log');"], "log-found": ["#log", lost + "S.phase='found';G.show('log');"],
  "page": [null, "Object.assign(S,{phase:'areas',t:3,ring:1,lid:0});S.lit[2]=true;S.order=[2,0,1,3,4];G.show('glass');", 1440],
  "page-table": [null, lost + "G.show('table');G.turnTo.pitch=.52;", 1440],
  "phone-glass": [null, "Object.assign(S,{phase:'areas',t:3,ring:1,lid:0});S.lit[2]=true;S.order=[2,0,1,3,4];G.show('glass');", 360],
  "phone-pod": [null, lit + "Object.assign(S,{phase:'tune',t:3,lid:0,rate:70,lag:0});G.show('pod');", 360],
  "phone-eyes": [null, there + "G.show('pod');G.wide(true);", 360],
  "phone-table": [null, lost + "G.show('table');G.turnTo.pitch=.52;", 360], "phone-log": [null, lost + "S.phase='found';G.show('log');", 360],
};
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(outDir, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    for (const name of wanted[0] === "play" ? [] : wanted.length ? wanted : Object.keys(STATES)) {
      const [part, script, width = 1280, calm] = STATES[name], phone = width < 640;
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height: phone ? 760 : 900, deviceScaleFactor: phone ? 2 : 1.5, mobile: phone });
      await open("/avatar-ops-holotable/"); await sleep(1200);
      await run(`{ const G = window.THRESHOLD, S = G.S; G.hold(true); ${script} G.hold(true); }`); await sleep(120);
      const box = await run(`(() => { const e = document.documentElement, r = ${part ? `document.querySelector('${part}').getBoundingClientRect()` : "{ x: 0, y: 0, width: innerWidth, height: e.scrollHeight }"}; return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height, over: e.scrollWidth - innerWidth }; })()`), { over, ...clip } = box;
      if (over > 0) problems.push(`${name}: ${over} px of sideways scroll`);
      if (phone) { await send("Emulation.setDeviceMetricsOverride", { width, height: Math.ceil(clip.height), deviceScaleFactor: 2, mobile: true }); await sleep(150); }
      const shot = await send("Page.captureScreenshot", { format: "png", clip: { ...clip, scale: 1 } }); fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(shot.data, "base64"));
    }
    if (!wanted.length || wanted[0] === "play") for (const [width, calm] of [[1280, false], [360, true]]) await play(width, calm);
    async function play(width, calm) {   /* the whole way with real keys (wide) or real taps (narrow, reduced motion) */
      const phone = width < 640, tag = `${width} px: `, want = (ok, what) => { if (!ok) problems.push(tag + what); };
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }] }); await send("Emulation.setDeviceMetricsOverride", { width, height: 760, deviceScaleFactor: 1, mobile: phone }); await open("/avatar-ops-holotable/"); await sleep(1500);
      const VK = { Enter: 13, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }, key = async (k) => { const p = { key: k, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0), ...(k === "Enter" ? { text: "\r" } : k.length === 1 ? { text: k } : {}) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await sleep(80); };
      const tap = async (x, y) => { for (const t of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type: t, x, y, button: "left", clickCount: 1 }); await sleep(120); }, press = async (q) => { const p = await run(`(() => { const e = document.querySelector(${JSON.stringify(q)}); if (!e || e.disabled) return null; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`); want(p, "no control " + q); if (p) await tap(...p); };
      const phase = () => run("THRESHOLD.S.phase"), pass = (t) => run(`THRESHOLD.advance(${t})`), act = (id, k) => phone ? press(`[data-act="${id}"]`) : key(k), is = async (p) => want(await phase() === p, `expected ${p}, found ${await phase()}`);
      await act("lid", "Enter"); await pass(2); await is("scan"); await act("scan", "Enter"); await pass(6.2); await is("areas");
      const first = await run("THRESHOLD.game.wanted()"); if (phone) await press(`#hits button:nth-child(${(first + 1) % 5 + 1})`); else await key(String((first + 1) % 5 + 1)); want(await run("THRESHOLD.S.misses") === 1, "a wrong area is told");
      for (let i = 0; i < 5; i++) { const n = await run("THRESHOLD.game.wanted()") + 1; if (phone) await press(`#hits button:nth-child(${n})`); else await key(String(n)); } await is("tune");
      if (phone) { const to = await run("THRESHOLD.S.goal"); for (const id of ["rate", "lag"]) await run(`{ const i = document.querySelector('[data-act="${id}"]'); i.value = ${to[id]}; i.dispatchEvent(new Event("input", { bubbles: true })); }`); }
      else for (const id of ["rate", "lag"]) { await run(`document.querySelector('[data-act="${id}"]').focus()`); for (let i = 0; i < 90; i++) { const d = await run(`THRESHOLD.S.goal.${id} - THRESHOLD.S.${id}`); if (!d) break; await key(d > 0 ? "ArrowRight" : "ArrowLeft"); } }
      await pass(2.3); await is("there"); await pass(12); await act("steady", "s"); await act("lie", "l"); await is("lie"); await pass(3.2); await act("off", "b"); await is("leaving"); await pass(4.2); await is("back"); await pass(2); await act("up", "Enter"); await is("search");
      await act("p0", "1"); await pass(4.2); await act("p1", "2"); await pass(4.2); want(await run("THRESHOLD.S.pass.join()") === "1,1", "both passes end"); await sleep(1200);
      if (phone) { const p = await run(`(() => { const c = document.getElementById("isle"); c.scrollIntoView({ block: "center" }); const r = c.getBoundingClientRect(), b = THRESHOLD.S.body, q = THRESHOLD.cam().to(b.u, b.v, b.h); return [r.x + q[0] / 1280 * r.width, r.y + q[1] / 716 * r.height]; })()`); await tap(...p); }
      else { await run("document.getElementById('isle').focus()"); for (let i = 0; i < 200; i++) { const [u, v] = await run("[THRESHOLD.S.body.u - THRESHOLD.S.flag.u, THRESHOLD.S.body.v - THRESHOLD.S.flag.v]"); if (Math.abs(u) < .02 && Math.abs(v) < .02) break; await key(Math.abs(u) > Math.abs(v) ? u > 0 ? "ArrowRight" : "ArrowLeft" : v > 0 ? "ArrowDown" : "ArrowUp"); } }
      await act("plant", "Enter"); await is("found"); await act("tolog", "Enter"); await act("keep", "Enter"); want(await run("THRESHOLD.S.saved"), "the entry is kept"); want(await run("document.documentElement.scrollWidth <= innerWidth"), "sideways scroll"); console.log(tag + "the whole way done");
      await press("#sound"); want(await run("document.getElementById('sound').getAttribute('aria-pressed')") === "true", "sound turns on");
    }
    console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length ? 1 : 0;
  });
})();
