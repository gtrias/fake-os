// Headless Chrome over CDP and a static server for the repo. Used by thumbs.mjs and pages.test.mjs.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFile, readlinkSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { constants, tmpdir } from "node:os";
import { extname, join, sep } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml" };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const PREFIX = "fiction-os-";
const SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP"];

// The lock of a profile is a link to "host-pid" of its Chrome.
function inUse(profile) {
  let pid;
  try { pid = Number(/\d+$/.exec(readlinkSync(join(profile, "SingletonLock")))[0]); } catch { return false; }
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; }
}

// Profiles (about 200 MB each) of runs that were killed before they could clean up.
function removeOldProfiles() {
  for (const name of readdirSync(tmpdir())) {
    if (!name.startsWith(PREFIX) || name.length !== PREFIX.length + 6) continue;
    const profile = join(tmpdir(), name);
    try {
      const ours = existsSync(join(profile, "Default")) || !readdirSync(profile).length;
      if (ours && Date.now() - statSync(profile).mtimeMs > 2 * 3600e3 && !inUse(profile)) rmSync(profile, { recursive: true, force: true });
    } catch { /* another run removed it, or it belongs to another user */ }
  }
}

export async function withChrome(work) {
  removeOldProfiles();
  const server = createServer((req, res) => {
    let file = join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if (file.endsWith(sep)) file += "index.html";
    readFile(file, (err, data) => {
      res.writeHead(err ? 404 : 200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
      res.end(err ? "" : data);
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const profile = mkdtempSync(join(tmpdir(), PREFIX));
  // A new profile gets the default extensions of Chrome some seconds after the start, and their installation cancels every
  // request that is open at that moment (ERR_ABORTED): the page is then complete, but without its scripts, styles or pictures.
  // Left to find out by itself what the graphics card can do, Chrome sometimes resets the graphics of the page once, soon after
  // the start, and every WebGL context is lost. So it draws in software from the beginning, as it ends up doing here anyway.
  const chrome = spawn("google-chrome-stable", ["--headless=new", "--remote-debugging-port=0", "--hide-scrollbars",
    "--no-first-run", "--disable-extensions", "--disable-gpu", "--enable-unsafe-swiftshader", `--user-data-dir=${profile}`, "about:blank"], {
    // Chrome leaves temporary files behind, so they go into the profile too. Relative: a socket path has 108 bytes at most.
    cwd: profile, env: { ...process.env, TMPDIR: "." }, stdio: ["ignore", "ignore", "pipe"],
    detached: true, // a process group of its own, see close()
  });
  const gone = new Promise((r) => { chrome.once("exit", r); chrome.once("error", r); });
  let closing;
  const close = () => closing ??= (async () => {
    chrome.kill("SIGTERM");
    const force = setTimeout(() => chrome.kill("SIGKILL"), 5000);
    await gone;
    clearTimeout(force);
    // Sometimes a helper of Chrome hangs and outlives it. It would keep the error output open, and this process would never end.
    if (chrome.pid) try { process.kill(-chrome.pid, "SIGKILL"); } catch { /* the usual case: none is left */ }
    chrome.stderr?.destroy();
    // Its child processes still write for a moment, and rmSync may then stop half way without an error.
    for (let i = 0; i < 100 && existsSync(profile); i++) {
      try { rmSync(profile, { recursive: true, force: true }); } catch { /* not empty yet */ }
      await sleep(50);
    }
  })();
  const stop = async (signal) => { await close(); process.exit(128 + constants.signals[signal]); };
  const fail = async (error) => { console.error(error); await close(); process.exit(1); };
  for (const signal of SIGNALS) process.on(signal, stop);
  process.on("uncaughtException", fail);
  try {
    const port = await new Promise((resolve, reject) => {
      let text = "";
      chrome.stderr.on("data", (d) => { const m = /127\.0\.0\.1:(\d+)/.exec(text += d); if (m) resolve(m[1]); });
      chrome.once("error", reject);
      chrome.once("exit", (code) => reject(new Error(`Chrome stopped at the start, code ${code}: ${text}`)));
      setTimeout(() => reject(new Error("Chrome did not start")), 20000).unref();
    });
    const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    const waiting = new Map();
    // No answer comes from a Chrome or a tab that has died: whoever waits, or asks later, gets the reason instead.
    let dead = null;
    const die = (why) => {
      if (dead || closing) return;
      dead = new Error(why);
      for (const [, reject] of waiting.values()) reject(dead);
      waiting.clear();
    };
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onclose = async () => {
        await Promise.race([gone, sleep(1000)]);
        const end = chrome.signalCode ?? chrome.exitCode;
        die(end === null ? "Chrome closed the connection" : `Chrome died during the work (${end})`);
        reject(dead);
      };
    });
    const problems = []; // console errors, exceptions and requests to other hosts
    let id = 0;
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) {
        if (!waiting.has(m.id)) return; // the tab died, and this one was told
        const [resolve, reject] = waiting.get(m.id);
        waiting.delete(m.id);
        if (m.error) reject(new Error(m.error.message)); else resolve(m.result);
      } else if (m.method === "Inspector.targetCrashed") die("The tab of Chrome crashed during the work");
      else if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") problems.push(JSON.stringify(m.params.args));
      else if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(`${m.params.entry.text} ${m.params.entry.url ?? ""}`);
      else if (m.method === "Network.requestWillBeSent" && !/^(data|about|blob):/.test(m.params.request.url) && !m.params.request.url.startsWith(origin)) problems.push(`request to ${m.params.request.url}`);
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      if (dead) { reject(dead); return; }
      waiting.set(++id, [resolve, reject]);
      ws.send(JSON.stringify({ id, method, params }));
    });
    const run = async (expression) => {
      const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    const open = async (path) => {
      await send("Page.navigate", { url: origin + path });
      for (let i = 0; i < 150; i++) {
        await sleep(50);
        if (await run(`document.readyState === "complete" && location.href !== "about:blank"`).catch(() => false)) return;
        if (dead) throw dead;
      }
      throw new Error(`${path} did not load`);
    };
    for (const domain of ["Inspector", "Page", "Runtime", "Log", "Network"]) await send(`${domain}.enable`);
    // A window without a screen can lose the focus for a moment by itself, and a page then rightly lets go of the held keys.
    await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    return await work({ send, run, open, problems, origin });
  } finally {
    await close();
    for (const signal of SIGNALS) process.off(signal, stop);
    process.off("uncaughtException", fail);
    server.closeAllConnections();
    server.close();
  }
}
