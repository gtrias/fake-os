"use strict";
/* Captures of DOMEWARDEN in headless Chrome.   node capture.js <out-dir> [state ...]   the plane, 1920 x 802; "page-" and "small-": the whole page at 1280 and 360 px
   node capture.js --play <out-dir>   a visit played with real keys in real time. Fails on console errors and on requests to other places. */
const fs = require("node:fs"), path = require("node:path"), args = process.argv.slice(2), play = args[0] === "--play"; if (play) args.shift(); const [out, ...wanted] = args; if (!out) { console.error("capture.js [--play] <out-dir> [state ...]"); process.exit(2); }
const solve = "for (const r of g.rings) r.fill(0); S.turn.forEach((r) => r.fill(0)); S.fill.fill(1);", board = (k) => `does("take"); does("sit"); does("yes"); does("board:${k}");`, toScan = `${board(0)} ${solve} does("boards"); does("scan");`, surge = `${toScan} for (const k of [2, 0, 3, 1]) { does("show:" + k); does("next"); } does("judge:you");`;
const STATES = {
  tray: "", hall: `does("take");`, screen: `does("take"); does("sit");`, "boards": `does("take"); does("sit"); does("yes"); S.over = 1;`,
  "board-white": board(0), "board-amber": board(1), "board-cyan": board(2), "board-red": board(3), "whole-white": `${board(0)} ${solve}`, "whole-amber": `${board(1)} ${solve}`, "whole-cyan": `${board(2)} ${solve}`, "whole-red": `${board(3)} ${solve}`,
  "scan-red": toScan, "scan-green": `${toScan} does("show:2");`, "surge-a": `${surge} run(2.5);`, "surge-b": `${surge} run(5.7);`, "surge-flash": `${surge} run(8.35);`, open: `${surge} run(9.2);`, out: `${surge} run(9.2); does("door");`, left: `does("take"); does("no");`,
  "link-empty": `tab("link");`, "link-cloud": `tab("link"); does("call"); run(.7);`, "link-thin": `tab("link"); does("call"); run(2.5);`, "link-1": `tab("link"); does("caller:1"); does("call");`, "link-0": `tab("link"); does("call");`, "link-2": `tab("link"); g.caller = 2; does("call");`, "link-3": `tab("link"); g.caller = 3; does("call");`,
};
const HOLD = new Set(["surge-a", "surge-b", "surge-flash", "link-cloud", "link-thin"]);
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const shot = async (name, clip) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip })).data, "base64"));
    if (play) {
      await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open("/logans-run-computer/"); const t0 = Date.now();
      for (let i = 0; i < 140; i++) { await sleep(i % 3 ? 250 : 500); const s = await run(`({ at: DOMEWARDEN.g.at, act: document.activeElement.textContent, bar: !!document.activeElement.closest(".site-bar"), body: document.activeElement === document.body, right: DOMEWARDEN.R.CLAIMS[DOMEWARDEN.g.claim].board + 1, heard: DOMEWARDEN.g.heard })`); console.log(((Date.now() - t0) / 1000).toFixed(1), s.at, "|", s.act, s.bar || s.body ? "FOCUS LOST" : ""); if (s.bar || s.body) process.exitCode = 1; if (s.at === "out") break; if (s.at === "surge") continue;
        const k = s.at === "scan" && !s.heard ? String(s.right) : "Enter", code = k === "Enter" ? 13 : k.charCodeAt(0); await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, windowsVirtualKeyCode: code, text: k === "Enter" ? "\r" : k }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, windowsVirtualKeyCode: code }); }
      await sleep(2500); await shot("play-end", { x: 0, y: 0, width: 1280, height: 800, scale: 1 }); console.log("problems:", problems); return;
    }
    const all = Object.keys(STATES), names = wanted.length ? wanted : [...all, ...all.flatMap((k) => ["page-" + k, "small-" + k])];
    for (const name of names) {
      const id = name.replace(/^(page|small)-/, ""), small = name.startsWith("small-"), page = name.startsWith("page-"); await send("Emulation.setDeviceMetricsOverride", { width: small ? 360 : page ? 1280 : 1920, height: small ? 740 : page ? 768 : 1200, deviceScaleFactor: small ? 2 : 1, mobile: small });
      await open("/logans-run-computer/"); await run(`(async () => { const W = DOMEWARDEN, { g, S, does, tab } = W, run = (s) => W.run(s); W.hold(); for (let i = 0; i < 300 && !W.ready(); i++) await new Promise((r) => setTimeout(r, 40)); ${STATES[id]} ${HOLD.has(id) ? "" : "run(5);"} W.words(); W.draw(); if (${!small && !page}) document.activeElement.blur(); })()`);
      const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) { console.log(name, "sideways", over); process.exitCode = 1; }
      await shot(name, small || page ? { x: 0, y: 0, width: small ? 360 : 1280, height: small ? await run("document.documentElement.scrollHeight") : 768, scale: 1 } : await run(`(() => { const r = document.getElementById("stage").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, scale: 1 }; })()`));
      if (problems.length) { console.log(name, ...problems.splice(0)); process.exitCode = 1; }
    }
  });
  process.exit(process.exitCode ?? 0);
})().catch((e) => { console.error(e); process.exit(1); });
