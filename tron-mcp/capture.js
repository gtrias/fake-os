"use strict";
/* Captures with headless Chrome and prefers-reduced-motion, so that nothing
   is caught between two moments. Screens come out 1920 px wide, in the shape
   of their frame.
   node tron-mcp/capture.js <out-dir> [state ...]
   node tron-mcp/capture.js <out-dir> phone    every state at 360 px
   Fails if the page logs an error or asks another host for something. */

const fs = require("node:fs");
const path = require("node:path");

const ASK = "TURNKEY.show('desk'); Object.assign(TURNKEY.s1, {stage:'rest', voice:null, glass:null}); TURNKEY.openKeys(); [...'A DIRECT LINE TO'].forEach(TURNKEY.typeKey);";
const insert = (id, pic, more = "") => `TURNKEY.s1.stage='open'; TURNKEY.speak('${id}'); TURNKEY.s1.voice.pic=${pic ? `'${pic}'` : null}; ${more} TURNKEY.show('voice')`;
const type = (text) => `(() => { const i = document.getElementById('s2Input'); i.value = '${text}'; i.dispatchEvent(new Event('input')); })();`;
const enter = "document.getElementById('s2Input').dispatchEvent(new KeyboardEvent('keydown', {key:'Enter'}));";
const STATES = {
  desk: ASK + "TURNKEY.show('desk')",
  keys: ASK,
  door: "Object.assign(TURNKEY.s1, {stage:'rest', voice:null, glass:null}); TURNKEY.openDoor()",
  voice_flow: insert("firms", "flow"),
  voice_paper: insert("reeve", "paper"),
  voice_squares: insert("firms", "squares"),
  voice_harbour: insert("want", "harbour"),
  voice_beam: insert("beam", "beam"),
  voice_key: insert("who", "key"),
  terminal_ask: "TURNKEY.setView('s2');" + type("ACCESS CODE 9") + enter + type("PASSWORD HERO"),
  terminal_request: "TURNKEY.setView('s2'); TURNKEY.s2.lines = ['FIND THE NIGHT PORTER', 'RELEASE LANTERN CM 40419'];" + type("I HAVE THE BRASS KEY 7"),
  terminal_withdrawn: "TURNKEY.setView('s2');" + type("RELEASE LANTERN") + enter,
  terminal_reply: "TURNKEY.setView('s2'); if (TURNKEY.s2.mode !== 'ask') " + enter + type("FIND LANTERN") + enter,
  laser_scan: "TURNKEY.setView('s3'); TURNKEY.scan()",
  laser_lock: "TURNKEY.setView('s3'); TURNKEY.scan(); TURNKEY.lock()",
  laser_fire: "TURNKEY.setView('s3'); TURNKEY.scan(); TURNKEY.lock(); TURNKEY.s3.mode='fire'; TURNKEY.setCut(0.45)",
};


async function main() {
  const [dir, ...wanted] = process.argv.slice(2);
  if (!dir) { console.error("usage: node tron-mcp/capture.js <out-dir> [state ... | phone]"); process.exit(2); }
  const { withChrome, sleep } = await import("../tools/chrome.mjs");
  const phone = wanted[0] === "phone", names = phone || !wanted.length ? Object.keys(STATES) : wanted;
  fs.mkdirSync(dir, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await send("Emulation.setDeviceMetricsOverride", phone
      ? { width: 360, height: 740, deviceScaleFactor: 2, mobile: true }
      : { width: 1920, height: 1300, deviceScaleFactor: 1, mobile: false });
    await open("/tron-mcp/");
    if (!phone) await run("document.querySelectorAll('.screen').forEach((n) => { n.style.width = '1920px'; })");
    for (const name of names) {
      await run(`TURNKEY.setView('s1'); ${STATES[name]}`);
      await sleep(150);
      const wide = await run("document.documentElement.scrollWidth - innerWidth");
      if (wide > 0) problems.push(`${name}: ${wide} px too wide`);
      const clip = await run("(() => { const r = [...document.querySelectorAll('.screen')].find((n) => n.offsetParent).getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height, scale: 1 }; })()");
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !phone, ...(!phone && { clip }) });
      fs.writeFileSync(path.join(dir, name + ".png"), Buffer.from(shot.data, "base64"));
    }
    console.log(problems.length ? "problems:\n" + problems.join("\n") : `${names.length} captures in ${dir}, console clean`);
    if (problems.length) process.exitCode = 1;
  });
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
