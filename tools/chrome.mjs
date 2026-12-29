// Headless Chrome over CDP and a static server for the repo. Used by thumbs.mjs and pages.test.mjs.
import { spawn } from "node:child_process";
import { mkdtempSync, readFile, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, sep } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".svg": "image/svg+xml" };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function withChrome(work) {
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
  const profile = mkdtempSync(join(tmpdir(), "fiction-os-"));
  const chrome = spawn("google-chrome-stable", ["--headless=new", "--remote-debugging-port=0", "--hide-scrollbars",
    "--no-first-run", `--user-data-dir=${profile}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  try {
    const port = await new Promise((resolve, reject) => {
      let text = "";
      chrome.stderr.on("data", (d) => { const m = /127\.0\.0\.1:(\d+)/.exec(text += d); if (m) resolve(m[1]); });
      chrome.once("error", reject);
      setTimeout(() => reject(new Error("Chrome did not start")), 20000).unref();
    });
    const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r) => { ws.onopen = r; });
    const waiting = new Map();
    const problems = []; // console errors, exceptions and requests to other hosts
    let id = 0;
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      if (m.id) {
        const [resolve, reject] = waiting.get(m.id);
        waiting.delete(m.id);
        if (m.error) reject(new Error(m.error.message)); else resolve(m.result);
      } else if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") problems.push(JSON.stringify(m.params.args));
      else if (m.method === "Log.entryAdded" && m.params.entry.level === "error") problems.push(`${m.params.entry.text} ${m.params.entry.url ?? ""}`);
      else if (m.method === "Network.requestWillBeSent" && !/^(data|about|blob):/.test(m.params.request.url) && !m.params.request.url.startsWith(origin)) problems.push(`request to ${m.params.request.url}`);
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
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
      }
      throw new Error(`${path} did not load`);
    };
    for (const domain of ["Page", "Runtime", "Log", "Network"]) await send(`${domain}.enable`);
    return await work({ send, run, open, problems, origin });
  } finally {
    const gone = new Promise((r) => chrome.once("exit", r));
    chrome.kill("SIGTERM");
    await gone;
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    server.closeAllConnections();
    server.close();
  }
}
