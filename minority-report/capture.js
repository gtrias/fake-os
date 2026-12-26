"use strict";
/* Captures deterministes amb Chrome headless via CDP (WebSocket natiu de
   Node). Patró del repo (her/capture.js): viewport 1280x960,
   deviceScaleFactor 1.25 → PNG 1600x1200, prefers-reduced-motion per
   congelar la deriva provisionada; els estats es salten amb els hooks
   window.VIDRE.* (chrome de fake-os, no UI del sistema).
   Ús: node capture.js <out.png> <estat> [port]
   estats: v1, v2, v2-drag, v3, collection */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const PORT = 9300 + Math.floor(Math.random() * 300);
const [,, outPath, state, portArg] = process.argv;
if (!outPath || !state) { console.error("usage: capture.js <out.png> <state> [port]"); process.exit(2); }
const HTTP_PORT = Number(portArg) || 8743;

const chrome = spawn("google-chrome-stable", [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  "--window-size=1280,960",
  "--force-device-scale-factor=1.25",
  "--hide-scrollbars",
  "--disable-gpu",
  "--no-first-run",
  "--user-data-dir=/tmp/capture-vidre-" + PORT,
  "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  /* espera el endpoint CDP */
  let page = null;
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch("http://127.0.0.1:" + PORT + "/json");
      const list = await res.json();
      page = list.find((t) => t.type === "page");
      if (page) break;
    } catch { /* el chrome encara arrenca */ }
    await sleep(250);
  }
  if (!page) throw new Error("CDP endpoint no respon");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const i = ++id;
    pending.set(i, resolve);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  await new Promise((r) => { ws.onopen = r; });

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride",
    { width: 1280, height: 960, deviceScaleFactor: 1.25, mobile: false });
  await send("Emulation.setEmulatedMedia",
    { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

  const url = "http://127.0.0.1:" + HTTP_PORT + "/" + (state === "collection" ? "" : "minority-report/");
  await send("Page.navigate", { url });
  await sleep(900); /* càrrega */

  const evalJs = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr });
    return r.result?.result?.value;
  };

  if (state === "v2" || state === "v2-drag" || state === "v3") {
    await evalJs(`window.VIDRE.setView('${state === "v3" ? "v3" : "v2"}'); window.VIDRE.halt();`);
    if (state === "v2-drag") {
      /* gestos simulats amb els hooks: agafa, mou, roda i amplia (I) */
      await evalJs(`window.VIDRE.gest.down(0.30, 0.38); window.VIDRE.gest.move(0.42, 0.46); window.VIDRE.gest.move(0.50, 0.50); window.VIDRE.gest.up(0.50, 0.50);`);
      await evalJs(`window.VIDRE.gest.wheel(0.50, 0.50, -240);`);
      await evalJs("window.VIDRE.step(0);");
    }
    await sleep(250);
  }

  const shot = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(outPath, Buffer.from(shot.result.data, "base64"));
  ws.close();
  chrome.kill("SIGTERM");
  console.log("wrote " + outPath);
}

main().catch((e) => { console.error(e); chrome.kill("SIGTERM"); process.exit(1); });