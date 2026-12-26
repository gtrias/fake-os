"use strict";
/* Captures deterministes amb Chrome headless via CDP (WebSocket natiu de
   Node). Patró del repo: viewport 1280x960, deviceScaleFactor 1.25 →
   PNG 1600x1200, prefers-reduced-motion per congelar animacions
   provisionals; els estats es salten amb els hooks window.MOTHER.*.
   Ús: node capture.js <out.png> <estat>   (estats: s1-boot, s1-answer,
   s2, s3, s4-stopped, s4-counting, collection) */

const { spawn } = require("node:child_process");
const fs = require("node:fs");

const PORT = 9222 + Math.floor(Math.random() * 400);
const [,, outPath, state] = process.argv;
if (!outPath || !state) { console.error("usage: capture.js <out.png> <state>"); process.exit(2); }

const chrome = spawn("google-chrome-stable", [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  "--window-size=1280,960",
  "--force-device-scale-factor=1.25",
  "--hide-scrollbars",
  "--disable-gpu",
  "--no-first-run",
  "--user-data-dir=/tmp/capture-alien-" + PORT,
  "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  /* espera el endpoint CDP */
  let page = null;
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json`);
      page = (await res.json()).find((t) => t.type === "page");
      if (page) break;
    } catch { /* no llest encara */ }
    await sleep(250);
  }
  if (!page) throw new Error("CDP endpoint no respon");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  await new Promise((r) => { ws.onopen = r; });

  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride",
    { width: 1280, height: 960, deviceScaleFactor: 1.25, mobile: false });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

  const url = "http://127.0.0.1:8731/" + (state === "collection" ? "" : "alien/");
  await send("Page.navigate", { url });
  await sleep(1200); /* càrrega + fonts */

  const evalJs = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true });
    return r.result && r.result.result ? r.result.result.value : undefined;
  };

  if (state === "s1-boot") {
    /* deixa córrer la seqüència fins a la matriu (segons provisionals) */
    await sleep(600); /* total ~1.8 s des de la càrrega: mig de la matriu */
  } else if (state === "s1-answer") {
    await evalJs("window.MOTHER.skipBoot(); window.MOTHER.ask('AVALUACIO DE CURS')");
    await sleep(5500); /* resposta acabada de tipar, abans del reset (A-) */
  } else if (state === "s2") {
    await evalJs("window.MOTHER.setView('s2')");
    await sleep(2600);
  } else if (state === "s3") {
    await evalJs("window.MOTHER.setView('s3')");
    await sleep(800);
  } else if (state === "s4-stopped") {
    await evalJs("window.MOTHER.setView('s4')");
    await sleep(400);
  } else if (state === "s4-counting") {
    await evalJs("window.MOTHER.setView('s4')");
    await sleep(2200);
  }

  const shot = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(outPath, Buffer.from(shot.result.data, "base64"));
  ws.close();
  chrome.kill("SIGTERM");
  console.log("wrote " + outPath);
}

main().catch((e) => { console.error(e.message); chrome.kill("SIGTERM"); process.exit(1); });