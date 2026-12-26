"use strict";
/* Captures deterministes amb Chrome headless via CDP (WebSocket natiu de
   Node). Patró del repo (hackers/capture.js): viewport 1280x960,
   deviceScaleFactor 1.25 → PNG 1600x1200, prefers-reduced-motion per
   congelar les animacions provisionals; els estats es salten amb els
   hooks window.MATRIX.* (chrome de fake-os, no UI de la pel·lícula).
   Ús: node capture.js <out.png> <estat> [port]
   estats: s1, s1-title, s2, s3, s4-scan, s4-granted, s4-schema, collection */

const { spawn } = require("node:child_process");
const fs = require("node:fs");
const PORT = 9222 + Math.floor(Math.random() * 400);
const [,, outPath, state, portArg] = process.argv;
if (!outPath || !state) { console.error("usage: capture.js <out.png> <state> [port]"); process.exit(2); }
const HTTP_PORT = Number(portArg) || 8741;

const chrome = spawn("google-chrome-stable", [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  "--window-size=1280,960",
  "--force-device-scale-factor=1.25",
  "--hide-scrollbars",
  "--disable-gpu",
  "--no-first-run",
  "--user-data-dir=/tmp/capture-matrix-" + PORT,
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

  const url = "http://127.0.0.1:" + HTTP_PORT + "/" + (state === "collection" ? "" : "matrix/");
  await send("Page.navigate", { url });
  await sleep(900); /* càrrega */

  const evalJs = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr });
    return r.result?.result?.value;
  };

  if (state === "s1-title") {
    await evalJs("window.MATRIX.jumpTitle()");
    await sleep(200);
  } else if (state === "s2") {
    await evalJs("window.MATRIX.setView('s2')");
    await sleep(700); /* mig de l'escriptura automàtica */
  } else if (state === "s3") {
    await evalJs("window.MATRIX.setView('s3')");
    await sleep(400);
  } else if (state === "s4-scan") {
    await evalJs("window.MATRIX.setView('s4'); window.MATRIX.submit('nmap -sT 10.7.0.0/24'); window.MATRIX.submit('rootreset -h 10.7.0.4')");
    await sleep(300);
  } else if (state === "s4-granted") {
    await evalJs("window.MATRIX.setView('s4'); window.MATRIX.submit('nmap -sT 10.7.0.0/24'); window.MATRIX.submit('rootreset -h 10.7.0.4'); window.MATRIX.submit('ssh root@10.7.0.4'); window.MATRIX.press('a'); window.MATRIX.press('b'); window.MATRIX.press('Enter')");
    await sleep(400); /* la finestra de «access granted» encara oberta */
  } else if (state === "s4-schema") {
    await evalJs("window.MATRIX.setView('s4'); window.MATRIX.submit('nmap -sT 10.7.0.0/24'); window.MATRIX.submit('rootreset -h 10.7.0.4'); window.MATRIX.submit('ssh root@10.7.0.4'); window.MATRIX.press('a'); window.MATRIX.press('b'); window.MATRIX.press('Enter')");
    await sleep(1400);
    await evalJs("window.MATRIX.submit('nodectl --grid t3 --range 21-40'); window.MATRIX.press('y')");
    await sleep(300);
  }

  const shot = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(outPath, Buffer.from(shot.result.data, "base64"));
  ws.close();
  chrome.kill("SIGTERM");
  console.log("wrote " + outPath);
}

main().catch((e) => { console.error(e); chrome.kill("SIGTERM"); process.exit(1); });