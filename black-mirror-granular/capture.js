"use strict";
/* Pictures of the states, the screens set as in the stills, and one real visit by keyboard in headless Chrome.
   node black-mirror-granular/capture.js <out-dir> [state ... | visit | phone] */
const fs = require("node:fs"), path = require("node:path");
const START = "SKEP.hold(); SKEP.close(); SKEP.U.t = 0;";
const BLUR = "document.activeElement.blur();";
const FOUND = `${START} SKEP.E.dusk(1); SKEP.E.choose(5);`;
/* frame_*: the size of the still and nothing chosen, for the comparisons. The others are the page as it is used. */
const STATES = {
  frame_waves: [`${START} SKEP.U.plain = true; SKEP.U.line = 2; SKEP.paint(); ${BLUR}`, 1],
  frame_bee: [`${START} SKEP.U.plain = true; SKEP.show("bee"); ${BLUR}`, 1],
  frame_yellow: [`${START} SKEP.U.bare = true; SKEP.U.layers = new Set(["hives"]); SKEP.U.cam = { x: 0, y: 6 }; SKEP.show("valley"); ${BLUR}`, 1],
  frame_red: [`${START} SKEP.U.bare = true; SKEP.U.layers = new Set(); SKEP.U.picture = "signal"; SKEP.show("valley"); ${BLUR}`, 1],
  start: ["SKEP.hold();"],
  hum: [`${START} SKEP.E.dusk(1); SKEP.pickGroup(5);`],
  bee: [`${FOUND} SKEP.show("bee"); SKEP.lookAt("baskets"); SKEP.advance(2000);`],
  valley: [`${FOUND} SKEP.show("valley"); SKEP.layer("bloom"); SKEP.goPlace("orchard"); SKEP.advance(1500);`],
  signal: [`${FOUND} SKEP.show("valley"); SKEP.goPlace("orchard"); SKEP.layer("signal");`],
  why: [`${FOUND} SKEP.E.go("orchard"); SKEP.E.look("baskets"); SKEP.E.because("lamp"); SKEP.open("why");`],
};
let bad = 0;
const ok = (pass, what, seen = "") => { console.log(`${pass ? "ok  " : "FAIL"} ${what} ${pass ? "" : JSON.stringify(seen)}`); if (!pass) bad += 1; };

async function main() {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"), [dir, ...wanted] = process.argv.slice(2); if (!dir) { console.error("usage: node black-mirror-granular/capture.js <out-dir> [state ... | visit | phone]"); process.exit(2); }
  const out = path.resolve(dir); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (w, h, { touch = false, reduce = false } = {}) => { await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch }); await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await open("/black-mirror-granular/"); await run("document.fonts.ready.then(() => 1)"); };
    const shoot = async (name, clip) => { const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: Boolean(clip), ...(clip && { clip: { ...clip, scale: 1 } }) }); fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(r.data, "base64")); };
    const tools = { send, run, sleep, page, shoot };
    if (wanted[0] === "visit") await visit(tools);
    else if (wanted[0] === "phone") await phone(tools);
    else for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [script, still] = STATES[name]; await page(1440, still ? 1000 : 900);
      /* The screen gets exactly the size of the still. */
      if (still) await run(`{ const s = document.querySelector("#screen").style; s.flex = "none"; s.width = "1440px"; s.height = "810px"; }`);
      await run(`{ ${script} }`); await sleep(300); await run("SKEP.paint()"); const cost = await run("Math.round(SKEP.U.cost)");
      await shoot(name, still ? await run(`(() => { const r = document.querySelector("#screen").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`) : null); console.log(name, cost, "ms a picture");
    }
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length || bad ? 1 : 0;
  });
}

/* The six evenings as somebody plays them who reads, only by keyboard and in real time. A key is answered within half a second. */
async function visit({ send, run, sleep, page, shoot }) {
  const CODE = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }, slow = []; let lost = 0;
  const key = async (k) => { const t = Date.now(), e = { key: k, code: k, windowsVirtualKeyCode: CODE[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...e, text: k === "Enter" ? "\r" : CODE[k] ? undefined : k }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...e }); await run("new Promise((r) => requestAnimationFrame(() => r(1)))"); slow.push([Date.now() - t, k, await run("SKEP.U.view + ' ' + SKEP.U.card")]); if (await run("document.activeElement === document.body")) lost += 1; await sleep(50); };
  const J = (x) => run(`JSON.stringify(${x})`).then(JSON.parse), until = async (x, s = 40) => { for (let i = 0; i < s * 10; i++) { if (await run(`Boolean(${x})`)) return true; await sleep(100); } return false; };
  await page(1440, 900); const began = Date.now();
  for (let n = 1; n <= 6; n++) {
    const C = await J("(({ group, at, why }) => ({ group, at, why }))(SKEP.E.C)"); await key("Enter"); ok(await until("SKEP.E.fill >= 1", 90), `evening ${n}: dusk comes by itself`); if (n === 1) await shoot("visit_hum");
    while (await J("SKEP.U.pick") !== C.group) await key("ArrowRight"); await key("Enter"); await key("Enter"); ok(await J("SKEP.U.view") === "bee", "to the bee", await J("SKEP.U.view")); for (let i = 0; i < 6; i++) await key("ArrowRight"); await sleep(600); if (n === 1) await shoot("visit_bee");
    await key("Enter"); let guard = 0; while (await J("SKEP.U.place") !== C.at && guard++ < 9) await key("ArrowRight"); await sleep(800); if (n === 1) await shoot("visit_valley"); await key("Enter"); ok(await J("SKEP.E.stage") === "why", "found", await J("SKEP.E.said"));
    await key("Enter"); const i = await J(`NIGHT.REASONS.findIndex((r) => r.id === "${C.why}")`); await key(String(i + 1)); await key("Enter"); await sleep(3000); if (n === 1) await shoot("visit_flight"); ok(await until("SKEP.U.card === 'end'", 30), "they come home"); await key("Enter");
  }
  await shoot("visit_end"); ok(await J("SKEP.U.card") === "all", "six evenings end", await J("SKEP.U.card")); ok(lost === 0, "the focus is never lost", lost);
  slow.sort((a, b) => b[0] - a[0]); console.log(`     ${Math.round((Date.now() - began) / 1000)} s, ${slow.length} keys; median ${slow[slow.length >> 1][0]} ms, 19 of 20 under ${slow[Math.floor(slow.length / 20)][0]} ms, slowest ${slow.slice(0, 4).map((x) => x.join(" ")).join("; ")}`); ok(slow[0][0] < 500, "every key is answered within half a second", slow[0]);
  await key("Enter"); await key("Enter"); await key("F3"); await sleep(900); slow.length = 0; for (let i = 0; i < 20; i++) await key("x"); console.log(`     a key that does nothing, for comparison: ${slow.map((x) => x[0]).sort((a, b) => b - a).join(" ")}`); const still = await run(`new Promise((r) => { const c = CanvasRenderingContext2D.prototype, f = c.drawImage; let n = 0; c.drawImage = function (...a) { n += 1; return f.apply(this, a); }; setTimeout(() => { c.drawImage = f; r(n); }, 900); })`); ok(still === 0, "nothing is drawn when nothing moves", still);
}
async function phone({ run, page, shoot, sleep }) {
  await page(360, 740, { touch: true }); await sleep(200); await shoot("phone_start"); const tall = async (name) => { await sleep(250); await shoot(name, { x: 0, y: 0, width: 360, height: await run("document.documentElement.scrollHeight") }); };
  await run(`${FOUND} SKEP.show("hum"), 1`); await tall("phone_hum"); await run(`SKEP.show("bee"), SKEP.lookAt("baskets"), SKEP.advance(2000), 1`); await tall("phone_bee"); await run(`SKEP.show("valley"), SKEP.layer("bloom"), SKEP.goPlace("orchard"), SKEP.advance(1000), 1`); await tall("phone_valley"); await run(`SKEP.E.go("orchard"), SKEP.open("why"), 1`); await sleep(100); await shoot("phone_why");
}
main().catch((e) => { console.error(e); process.exit(1); });
