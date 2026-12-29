"use strict";
/* Captures with headless Chrome, one browser for everything. States come from
   window.FILAT.* (not film UI).
   Usage: node capture.js <out-dir> [state ... | real]   (default: every state, and the real runs) */
const fs = require("node:fs");
const path = require("node:path");

const scan = "const F = FILAT, q = F.screens.scan, S = q.S; F.freeze(); F.open('scan'); q.begin(0); ";
const net = scan + "S.at = S.pan = 1; S.state = 'mesh'; S.shown = 999; S.seen = 4; S.net = 1; ";
const taxi = "const F = FILAT, q = F.screens.taxi, S = q.S; F.freeze(); F.open('taxi'); q.begin(); S.heard = 999; ";
const lab = "const F = FILAT, q = F.screens.lab, S = q.S; F.freeze(); F.open('lab'); S.at = 0; q.reset(); ";
const ship = "const F = FILAT, q = F.screens.ship, S = q.S; F.freeze(); F.open('ship'); q.begin(); ";
const STATES = {   /* [part of the page, script, width] */
  "scan-camera": [".scan", scan + "F.run(1);"],
  "scan-pick": [".scan", scan + "q.shoot(); F.run(3);"],
  "scan-house": [".scan", scan + "q.shoot(); q.look('house'); F.run(3);"],
  "scan-net": [".scan", net + "S.est = -3.478; F.step(0);"],
  "scan-boxes": [".scan", net + "S.est = -2.612; S.box = { hair: 19, eyes: 21, mouth: 25 }; S.state = 'fit'; S.at = S.pan = 0; F.step(0);"],
  "scan-noname": [".scan", net + "S.box = { hair: 18, eyes: 22, mouth: 25 }; S.state = 'search'; S.est = -1.15; F.step(.01);"],
  "scan-found": [".scan", net + "S.at = 0; S.box = { hair: 19, eyes: 21, mouth: 25 }; S.state = 'search'; S.est = -1.15; F.step(.01);"],
  "taxi-licence": [".taxi", taxi],
  "taxi-street": [".case canvas", taxi + "q.card(); q.start(); q.steer('ahead'); S.pos = .22; S.at = [1, 0]; S.turn = 'right'; F.step(0);"],
  "taxi-tunnel": [".case canvas", taxi + "q.card(); q.start(); S.at = [1, 0]; S.dir = 1; S.angle = Math.PI / 2; S.pos = .24; S.turn = 'left'; F.step(0);"],
  "taxi-sign": [".case canvas", taxi + "q.card(); q.start(); S.at = [0, 1]; S.pos = .1; S.warned = true; S.t = 0; F.step(0);"],
  "page-taxi": [null, taxi + "q.card(); q.start(); S.at = [2, 1]; S.pos = .2; F.run(3);"],
  "phone-taxi": [null, taxi + "q.card(); F.run(3);", 360],
  "lab-0": [".lab", lab + "S.state = 'draw'; S.part = .55; F.run(.01);"],
  "lab-0-grow": [".lab", lab + "S.state = 'grow'; S.part = 1; S.flesh = .49; S.knew = .6; F.run(.01);"],
  "lab-1": [".lab", lab + "S.at = 1; S.state = 'grow'; S.part = 1; S.flesh = .49; S.knew = .6; F.run(.01);"],
  "lab-2": [".lab", lab + "S.at = 2; S.state = 'grow'; S.part = 1; S.flesh = .49; S.knew = .6; F.run(.01);"],
  "ship-3": [".ship canvas", ship + "q.launch(3); S.x = .3; F.run(.01);"],
  "ship-9": [".ship canvas", ship + "q.launch(9); S.lit = 4; S.x = .6; F.run(.01);"],
  "page-lab": [null, lab + "q.begin(); F.run(5);"],
  "page-ship": [null, ship + "F.run(1);"],
  "phone-lab": [null, lab + "q.begin(); F.run(5);", 360],
  "phone-ship": [null, ship + "q.launch(6); F.run(2);", 360],
  "page-camera": [null, scan + "F.run(1);"],
  "page-fit": [null, net + "S.est = -2.612; S.box = { hair: 19, eyes: 24, mouth: 23 }; S.state = 'fit'; q.choose('eyes'); F.step(0);"],
  "phone-camera": [null, scan + "F.run(1);", 360],
  "phone-house": [null, scan + "q.shoot(); q.look('house'); F.run(3);", 360],
  "phone-fit": [null, net + "S.est = -2.612; S.box = { hair: 19, eyes: 24, mouth: 23 }; S.state = 'fit'; q.choose('eyes'); F.step(0);", 360],
  "phone-found": [null, net + "S.at = 0; S.box = { hair: 19, eyes: 21, mouth: 25 }; S.state = 'search'; S.est = -1.15; F.step(.01);", 360],
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* The real page, by keyboard and by pointer, with its own clock. */
async function real({ send, run, page, problems }) {
  const want = (ok, what, seen = "") => { console.log((ok ? "ok   " : "FAIL ") + what, ok ? "" : JSON.stringify(seen)); if (!ok) problems.push(what); };
  const key = async (k) => { const code = { Enter: 13, Tab: 9, Escape: 27, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, F2: 113 }[k] ?? k.charCodeAt(0), text = k === "Enter" ? "\r" : k.length === 1 ? k : undefined; for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code, text: type === "keyDown" ? text : undefined }); await sleep(40); };
  const at = (sel, fx = .5, fy = .5) => run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [r.x + r.width * ${fx}, r.y + r.height * ${fy}]; })()`);
  const click = async (sel, fx, fy) => { const [x, y] = await at(sel, fx, fy); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x, y }); await sleep(60); };
  const until = async (test, ms = 40000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(60)) if (await run(test)) return true; return false; };
  const S = "FILAT.screens.scan.S", focus = "[document.activeElement.dataset.key ?? document.activeElement.id, !!document.activeElement.closest('main'), !!document.activeElement.closest('.site-bar')]";
  for (const [width, reduce] of [[1440, false], [360, true]]) {
    const tag = `${width} px${reduce ? ", reduced motion" : ""}: `;
    await page(width, reduce); let f = await run(focus); want(f[0] === "take" && f[1] && !f[2], tag + "a fresh page has the focus on Take the picture", f);
    await key("Tab"); f = await run(focus); want(f[1] && !f[2], tag + "the first Tab stays in the tribute", f);
    await page(width, reduce); await key("Enter"); f = await run(focus); want(await run(S + ".state") === "pick" && f[0] === "cat-face", tag + "the first Enter takes the picture", f);
    await key("ArrowRight"); await key("Enter"); want(await run(S + ".view") === "house" && /glasses/.test(await run("document.querySelector('#text').textContent")), tag + "HOUSE gives a clue");
    await key("Escape"); await key("ArrowLeft"); await key("Enter"); await key("Enter"); want(await until(S + ".state === 'fit'"), tag + "the net is drawn and the boxes wait");
    for (const part of ["hair", "eyes", "mouth"]) { for (let i = 0; i < 9 && !await run(`${S}.box.${part} === FILAT.screens.scan.who().${part}`); i++) await key(await run(`${S}.box.${part} > FILAT.screens.scan.who().${part}`) ? "ArrowUp" : "ArrowDown"); await key("ArrowRight"); }
    await key("Enter"); want(await until(S + ".state === 'result'") && await run(S + ".found?.id") === "berta", tag + "by keyboard, the owner is found");
    await key("Enter"); want(await run(S + ".state") === "given" && await run(S + ".back") === 1, tag + "and gets the umbrella");
    await key("Enter"); await click('[data-key="left"]'); if (!reduce) await sleep(500); await click("#camera"); await click("#cat-face"); await until(S + ".state === 'fit'");
    for (const [part, y0] of [["hair", 0], ["eyes", 0], ["mouth", 0]]) { await click(`[data-key="box-${part}"]`); const n = await run(`FILAT.screens.scan.who().${part}`); const [x, y] = await at("#photo", .95, (5 + 50.2 * (n - 17)) / 536); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x, y }); await sleep(60); }
    await click('[data-key="compare"]'); want(await until(S + ".state === 'result'") && await run(S + ".found?.id") === "iris", tag + "by pointer, the second owner is found", await run(`JSON.stringify([${S}.box, ${S}.found?.id])`));
    await key("F2"); await key("Enter"); await key("Enter"); want(await run("FILAT.screens.taxi.S.state") === "ride", tag + "the taxi reads the licence and starts"); await key("ArrowUp"); await key("ArrowUp"); want(await until("FILAT.screens.taxi.S.warned"), tag + "the low bridge is announced"); await key("ArrowDown"); want(await until("FILAT.screens.taxi.S.at[1] === 2") && await run("FILAT.screens.taxi.S.points") === 4, tag + "ducking keeps the points");
    await click("#sound"); want(await run("FILAT.loud") === true, tag + "sound turns on when asked");
    const over = await run("document.documentElement.scrollWidth - innerWidth"); want(over <= 0, tag + "no sideways scroll", over);
  }
}

async function main() {
  const { withChrome } = await import("../tools/chrome.mjs");
  const [, , out, ...wanted] = process.argv;
  if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }
  fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (width, reduce = false) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height: width < 700 ? 740 : 900, deviceScaleFactor: width < 700 ? 2 : 1, mobile: width < 700 });
      await run("window.gone = true"); await open("/fifth-element-screens/");
      while (!await run("!window.gone && document.readyState === 'complete' && !!window.FILAT?.now && !!document.querySelector('#keys button')").catch(() => false)) await sleep(50);   // open() can still see the page before
      await run("document.fonts.ready.then(() => 0)"); await sleep(150);
    };
    for (const name of wanted.length ? wanted.filter((w) => w !== "real") : Object.keys(STATES)) {
      const [part, script, width = 1440] = STATES[name];
      await page(width); await run(`(async () => { ${script} })()`); await sleep(/taxi/.test(name) ? 700 : 120);
      const box = await run(`(() => { const e = document.documentElement, r = ${part ? `document.querySelector("${part}").getBoundingClientRect()` : "{ x: 0, y: 0, width: innerWidth, height: e.scrollHeight }"}; return { x: r.x, y: r.y, width: r.width, height: r.height, over: e.scrollWidth - innerWidth }; })()`);
      if (box.over > 0) problems.push(`${name}: ${box.over} px of sideways scroll`);
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: 1 } });
      fs.writeFileSync(path.join(out, `cap_${name}.png`), Buffer.from(shot.data, "base64")); console.log(name, Math.round(box.width) + "x" + Math.round(box.height));
    }
    if (!wanted.length || wanted.includes("real")) await real({ send, run, page, problems });
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length ? 1 : 0;
  });
}
main();
