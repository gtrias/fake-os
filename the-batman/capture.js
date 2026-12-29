"use strict";
/* Captures with headless Chrome, one browser for all states. States come from window.PRECINCT (not part of the desktop).
   Usage: node the-batman/capture.js <out-dir> [state ...]   (default: every state; a console error makes it fail)
          node the-batman/capture.js <out-dir> --play        (a whole visit with real keys and in real time, without the hooks)
   The capture is the desktop alone at 1500 x 844, four times the size of the design; page- and small- take the whole window. */
const fs = require("node:fs"), path = require("node:path");
const [, , out, ...wanted] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

const go = (ms) => `C.advance(${ms});`, start = go(2600), say = (id, text) => `document.getElementById(${JSON.stringify(id)}).value = ${JSON.stringify(text)}; document.getElementById(${JSON.stringify(id)}).form.requestSubmit();`;
const one = start + say("word", "clock"), two = one + go(6000) + say("word", "pharmacy") + go(6000), three = two + say("word", "bell") + go(6000), four = three + say("word", "Wendell") + go(6000);
const locked = four + "document.querySelector('[data-k=main]').click(); document.querySelector('[data-k=clip-locked]').click();", film = locked + say("key", "ferry clock"), who = film + go(60000), compose = who + "document.querySelector('#ask [data-k=main]').click();";
const tick = "document.querySelectorAll('.write input:not(:disabled)').forEach((c) => c.click());", sent = compose + tick + "document.querySelector('[data-k=send]').click();", replies = sent + go(9000), end = replies + "document.querySelector('#ask [data-k=main]').click();" + go(9000);
const night = "document.getElementById('night').click();";
const STATES = {
  "stick": go(1300), "rise": go(1360 + 6 * 40), "locked": go(2150), "ask": start, "wrong": start + say("word", "the moon"), "unlock-a": one + go(240 + 280 + 280), "unlocking": one + go(240 + 280 + 700),
  "explorer": one + go(1420), "burst-a": one + go(2400), "burst": one + go(3900), "ask-2": one + go(6000), "tidy": one + go(6000) + "document.activeElement.blur(); P.tidy();", "ask-3": two, "found": two + "P.open.search('phone');", "report": two + "P.open.search('phone'); document.querySelector('[data-k=hit-2]').click();",
  "ask-4": three, "mail": three + "P.open.mail('inbox');", "junk": three + "P.open.mail('junk', 'j4');", "ask-5": four, "web": four + "document.querySelector('[data-k=main]').click();", "clip-locked": locked, "clip": film + go(8000), "who": who, "compose": compose + tick,
  "sent-a": sent + go(1500), "sent": sent + go(4100), "replies": replies, "replies-mail": replies + "document.querySelector('[data-k=answers]').click();", "end": end, "help": start + "P.open.help();", "menu": start + "document.getElementById('b-menu').click();",
  "night-locked": night + go(2150), "night-unlocking": night + one + go(1220), "night-burst": night + one + go(3900), "night-mail": night + three + "P.open.mail('inbox');",
};
for (const id of ["ask", "burst", "ask-2", "explorer", "found", "report", "junk", "web", "clip-locked", "clip", "compose", "sent", "end"]) { STATES[`small-${id}`] = STATES[id]; if (["ask", "ask-2"].includes(id)) STATES[`page-${id}`] = STATES[id]; }

/* A visit as a stranger would make it: keys only, real time, no hooks. */
async function play({ send, run, open, problems }, sleep) {
  const VK = { Enter: 13, Tab: 9, Escape: 27, " ": 32, ArrowLeft: 37, ArrowRight: 39, ArrowDown: 40 }; let keys = 0; const t0 = Date.now();
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `Object.defineProperty(window, "PRECINCT", { set() {}, get() { throw new Error("no hook here"); } });` });
  await send("Emulation.setFocusEmulationEnabled", { enabled: true }); await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open("/the-batman/");
  const key = async (k, modifiers = 0) => { keys++; const p = { key: k, code: k, modifiers, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await sleep(40); };
  const type = async (t) => { for (const c of t) await key(c); await key("Enter"); }, at = () => run("document.activeElement.dataset.k || document.activeElement.id"), told = (what) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s  ${what}`);
  const until = async (test, what) => { for (let i = 0; i < 1400; i++) { if (await run(test)) return; await sleep(50); } throw new Error(`never came: ${what} (focus on ${await at()})`); };
  const shot = async (n) => fs.writeFileSync(path.join(out, `play_${n}.jpg`), Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 85 })).data, "base64"));
  const tabTo = async (k) => { for (let i = 0; i < 60; i++) { if (await at() === k) return; await key("Tab"); } throw new Error(`Tab does not reach ${k}`); }, arrowTo = async (k) => { for (let i = 0; i < 20; i++) { if (await at() === k) return; await key("ArrowDown"); } throw new Error(`arrows do not reach ${k}`); }, riddle = () => run(`document.querySelector("#ask .riddle").textContent`);
  const word = (n) => until(`document.activeElement.id === "word" && document.getElementById("which").textContent === "PART ${n} OF 4"`, `part ${n}`);
  await word(1); told(await riddle()); await shot("1"); await type("clock"); await word(2); told(await riddle()); await shot("2"); await type("the pharmacy");
  await word(3); told(await riddle()); await tabTo("hint"); await key("Enter"); told(await run(`document.querySelector("#ask .say").textContent`)); await key("/"); await type("phone"); told(`the search ends on: ${await run("document.activeElement.innerText.replace(/\\s+/g, ' ')")}`); await key("Enter"); await shot("3"); await key("Escape"); await key("s"); await type("the bell");
  await word(4); told(await riddle()); await tabTo("letter"); await key("m"); await key("ArrowLeft"); await arrowTo("box-junk"); await key("Enter"); await key("ArrowRight"); await arrowTo("mail-j4"); await key("Enter"); await shot("4"); await key("s"); await type("oake");
  await until(`document.activeElement.dataset.k === "main"`, "the last part"); told(await riddle()); await key("Enter"); await key("Enter"); await until(`document.activeElement.id === "key"`, "the dialog"); await type("ferry clock"); await shot("5"); for (let i = 0; i < 6; i++) { told(`clip: ${await run(`document.querySelector(".says")?.textContent`)}`); await key("Enter"); }
  await until(`document.activeElement.dataset.k === "main"`, "who should know"); await key("Enter"); await until(`document.activeElement.type === "checkbox"`, "the list"); for (let i = 0; i < 7; i++) { await key(" "); await key("Tab"); } await key("Enter"); await until(`document.querySelectorAll(".toast").length > 5`, "sent mail"); await shot("6");
  await until(`document.activeElement.dataset.k === "main" && document.querySelector("#nhead").textContent === "MAIL SENT"`, "the answers"); await key("Enter"); await until(`document.activeElement.textContent === "ANOTHER NIGHT"`, "the morning"); told(await riddle()); await shot("7"); await key("Enter"); await word(1); told("again"); console.log(`${keys} keys`, ...problems); if (problems.length) process.exitCode = 1;
}

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async (kit) => {
    if (wanted[0] === "--play") return play(kit, sleep);
    const { send, run, open, problems } = kit; await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    for (const id of wanted.length ? wanted : Object.keys(STATES)) {
      const small = id.startsWith("small-"), whole = small || id.startsWith("page-");
      await send("Emulation.setDeviceMetricsOverride", small ? { width: 360, height: 740, deviceScaleFactor: 2, mobile: true } : { width: whole ? 1440 : 1500, height: whole ? 900 : 889, deviceScaleFactor: 1, mobile: false });
      await open("/the-batman/"); await run(`(async () => { await document.fonts.ready; const P = PRECINCT, C = P.clock; C.freeze(); P.again(); ${STATES[id]} })()`); await sleep(250);
      const top = whole ? 0 : await run("document.getElementById('desk').getBoundingClientRect().top"), over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) console.log(id, "sideways", over);
      const shot = await send("Page.captureScreenshot", { format: "png", ...(whole ? {} : { clip: { x: 0, y: top, width: 1500, height: 844, scale: 1 } }) });
      fs.writeFileSync(path.join(out, `${id}.png`), Buffer.from(shot.data, "base64")); if (problems.length) { console.log(id, ...problems.splice(0)); process.exitCode = 1; }
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
