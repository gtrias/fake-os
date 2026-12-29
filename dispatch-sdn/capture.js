"use strict";
/* Pictures of the states, the screen set as in the stills, and whole visits in headless Chrome as a visitor makes them.
   node dispatch-sdn/capture.js <out-dir> [state ... | visit] */
const fs = require("node:fs"), path = require("node:path");
const START = "CALLBOARD.hold(); CALLBOARD.begin(1);";
/* The crew as in the still: free, on call, resting, resting, walking back, on call, resting, free. */
const CREW = `{ const E = CALLBOARD.E, w = E.crew, way = CITY.walk("exchange", "tannery"), far = CITY.long(way); const put = (i, s, more) => Object.assign(w[i], { state: s, trips: 1 + i % 3 }, more);
  put(1, "out"); put(2, "rest", { rest: 2 }); put(3, "rest", { rest: 6 }); put(4, "back", { way: [...way].reverse(), far, gone: 60 }); put(5, "out"); put(6, "rest", { rest: 3 }); w[0].trips = 1; w[7].trips = 3;`;
const STATES = {
  start: ["CALLBOARD.hold();"],
  frame_map: [`${START} ${CREW} const go = (id, s, team, m) => { const c = E.call(id); c.way = CITY.walk("exchange", c.place); c.far = CITY.long(c.way); Object.assign(c, { state: s, team, gone: c.far * m, busy: 1 }); }; go("keys", "walk", ["bram", "nell"], .8); E.call("cat").left = 0; E.call("cat").state = "later"; for (const [id, l] of [["crabs", 40], ["dome", 45]]) Object.assign(E.call(id), { state: "rings", left: l }); E.t = 86; } CALLBOARD.U.phase = "x"; CALLBOARD.paint(); document.activeElement.blur(); document.querySelectorAll(".pin").forEach((e) => e.classList.remove("new"));`, 1],
  frame_call: [`${START} ${CREW} E.call("organ").state = "rings"; E.call("cat").state = "later"; w[4].state = "free"; w[3].state = "free"; w[3].trips = 1; E.t = 52; } CALLBOARD.openCall("organ"); CALLBOARD.choose("pru"); CALLBOARD.E.who("otto").state = "back"; CALLBOARD.E.who("otto").way ??= CITY.walk("tannery", "exchange"); CALLBOARD.paint(); document.activeElement.blur();`, 1],
  frame_result: [`${START} CALLBOARD.openCall("cat"); CALLBOARD.read(1); CALLBOARD.choose("ignace"); CALLBOARD.send(); CALLBOARD.advance(1300); while (CALLBOARD.E.call("cat").state !== "report") CALLBOARD.E.step(1); CALLBOARD.paint(); CALLBOARD.openCall("cat"); for (let i = 0; i < 6; i++) CALLBOARD.advance(450); document.activeElement.blur();`, 1],
  frame_send: [`${START} CALLBOARD.openCall("cat"); CALLBOARD.read(1); CALLBOARD.choose("dot"); CALLBOARD.send(); for (const a of document.getAnimations()) { a.pause(); a.currentTime = 760; }`, 1],
  frame_red: [`${START} CALLBOARD.openFault(); CALLBOARD.pull("ArrowRight"); { const g = CALLBOARD.U.line.gate(); CALLBOARD.pull(g.arrows[0]); CALLBOARD.pull(g.arrows[1]); }`, 1],
  map: [`${START} CALLBOARD.openCall("cat"); CALLBOARD.read(1); CALLBOARD.choose("dot"); CALLBOARD.send(); CALLBOARD.advance(1300); CALLBOARD.advance(12000); CALLBOARD.go(); CALLBOARD.hold();`],
};
let bad = 0;
const ok = (pass, what, seen = "") => { console.log(`${pass ? "ok  " : "FAIL"} ${what} ${pass ? "" : JSON.stringify(seen)}`); if (!pass) bad += 1; };

async function main() {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"), [dir, ...wanted] = process.argv.slice(2); if (!dir) { console.error("usage: node dispatch-sdn/capture.js <out-dir> [state ... | visit]"); process.exit(2); }
  const out = path.resolve(dir); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (w, h, { touch = false, reduce = false } = {}) => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch }); await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await open("/dispatch-sdn/"); await run("document.fonts.ready.then(() => 1)"); };
    const shoot = async (name, clip) => { const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: Boolean(clip), ...(clip && { clip: { ...clip, scale: 1 } }) }); fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(r.data, "base64")); };
    try {
      if (wanted.includes("visit")) await visit({ send, run, sleep, page, shoot, problems });
      else for (const name of wanted.length ? wanted : Object.keys(STATES)) {
        const [script, still] = STATES[name], [w, h] = still ? [1944, 1149] : [1440, 900]; await page(w, h); await run(`{ ${script} }`); await sleep(350);
        await shoot(name, still ? { x: 12, y: 57, width: 1920, height: 1080 } : null); console.log(name);
      }
    } catch (e) { console.error(String(e.stack)); problems.push("stopped"); }
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length || bad ? 1 : 0;
  });
}
/* A visitor in real time. The times are printed; a key must be answered within half a second. */
async function visit({ send, run, sleep, page, shoot, problems }) {
  const CODE = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }, slow = [];
  const key = async (k) => { const t = Date.now(), e = { key: k, code: k, windowsVirtualKeyCode: CODE[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...e, text: k === "Enter" ? "\r" : CODE[k] ? undefined : k }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...e }); await run("new Promise((r) => requestAnimationFrame(() => r(1)))"); slow.push([Date.now() - t, k, await run('[CALLBOARD.U.open, CALLBOARD.U.sheet, Boolean(CALLBOARD.U.line)].join()')]); await sleep(60); };
  const J = (x) => run(`JSON.stringify(${x})`).then(JSON.parse), focused = () => run("document.activeElement.id || document.activeElement.tagName");
  await page(1440, 900); ok(await focused() === "ok", "the focus is on the first action", await focused()); await key("Enter"); const began = Date.now(); let calls = 0, reports = 0, lost = 0, shot = false;
  while (await J("CALLBOARD.U.sheet") !== "end" && Date.now() - began < 400e3) {
    if (await focused() === "BODY") lost += 1;
    if (await J("Boolean(CALLBOARD.U.line)")) { await shoot("visit_red"); const plan = await J("[CALLBOARD.U.line.gates.d.arrows, CALLBOARD.U.line.gates.h.arrows]"); for (const k of ["ArrowRight", ...plan[0], "ArrowUp", "ArrowRight", "ArrowRight", "ArrowDown", ...plan[1], "ArrowRight", "ArrowRight"]) await key(k); ok(await J("CALLBOARD.U.line.end") === "held", "the line holds"); await key("Enter"); continue; }
    const w = await J("(CALLBOARD.E.waiting().map((c) => [c.id, c.state, c.truth, c.slots])[0] ?? null)"); if (!w) { if (!shot && reports === 1) { shot = true; await shoot("visit_map"); } await sleep(250); continue; }
    await key("c"); if (w[1] === "report") { await sleep(1900); if (reports === 1) await shoot("visit_report"); reports += 1; await key("Escape"); continue; }
    await key("ArrowRight"); await key("ArrowRight"); for (let i = 0; i <= w[2]; i++) await key("ArrowDown"); if (w[2] === 0) await key("Enter");
    const team = await J(`(() => { const E = CALLBOARD.E, c = E.call("${w[0]}"), f = E.crew.map((p, i) => [p, i]).filter(([p]) => p.state === "free"); let best = [-1, []]; const go = (t, k) => { if (t.length) { const o = DESK.chance(E.need(c), DESK.together(t.map((i) => E.crew[i].id), c.read[c.reading].fits)) - t.length * .02; if (o > best[0]) best = [o, t]; } if (t.length < c.slots) f.slice(k).forEach(([, i], n) => go([...t, i], k + n + 1)); }; go([], 0); return best[1]; })()`);
    if (!team.length) { await key("Escape"); await sleep(1500); continue; } for (const i of team) await key(String(i + 1)); if (calls === 2) await shoot("visit_call"); await key("s"); calls += 1; for (let i = 0; i < 30 && await J("Boolean(CALLBOARD.U.open)"); i++) await sleep(100);
  }
  console.log(`     ${Math.round((Date.now() - began) / 1000)} s, ${calls} calls, ${reports} reports, helped ${await J("CALLBOARD.E.helped")}; slowest keys ${slow.sort((a, b) => b[0] - a[0]).slice(0, 5).map((x) => x.join(' ')).join('; ')}`); await shoot("visit_end");
  ok(await J("CALLBOARD.U.sheet") === "end", "the evening ends"); ok(lost === 0, "the focus is never lost", lost); ok(slow[0][0] < 500, "every key is answered within half a second", slow[0]);
  const still = await run("new Promise((r) => { const n = CALLBOARD.U.now; setTimeout(() => r(CALLBOARD.U.now === n), 600); })"); ok(still, "nothing is drawn when nothing moves");
  await page(360, 740, { touch: true }); await run("CALLBOARD.begin(1), 1"); await sleep(900); await shoot("phone_map"); await run("CALLBOARD.openCall('cat'), CALLBOARD.read(1), CALLBOARD.choose('dot'), 1"); await sleep(300); const high = await run("document.documentElement.scrollHeight"); await shoot("phone_call", { x: 0, y: 0, width: 360, height: high });
  await run("CALLBOARD.closeCall(), CALLBOARD.openFault(), 1"); await sleep(300); await shoot("phone_red", { x: 0, y: 0, width: 360, height: await run("document.documentElement.scrollHeight") });
}
main().catch((e) => { console.error(e); process.exit(1); });
