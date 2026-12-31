"use strict";
/* Captures with headless Chrome, one browser for all states. States come from window.FOOTPRINT (not part of the screen).
   Usage: node the-net-praetorian/capture.js <out-dir> [state ...]   (default: every state; they fail on a console error)
          node the-net-praetorian/capture.js <out-dir> --play         (a whole visit by keys alone, with nothing known but the words on the page)
   The capture is the desk alone, 640 x 480, at twice its size; names that begin with page- or small- take the whole window. */
const fs = require("node:fs"), path = require("node:path");
const [, , out, ...wanted] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

const row = (at) => `[...document.querySelectorAll('.row')].find((r) => r.firstChild.textContent === '${at}').click();`;
const line = "P.go('desk B402');" + row("31:40"), hand = "P.go('desk B403');" + row("24:40"), name = "P.go('desk B406');" + row("20:30"), three = "P.go('desk B401');" + line + hand + name;
const word = "P.go('card'); document.getElementById('w').value = 'samphire'; document.querySelector('#word button').click();";
const letters = (n) => `document.getElementById("write").click(); { const p = document.getElementById("pen"); for (let i = 0; i < ${n}; i++) { p.value = "x"; p.dispatchEvent(new Event("input")); } }`;
const written = three + word + letters(12) + "document.getElementById('keep').click();", saved = written + "P.later(9);";
const STATES = {
  "menu": "document.getElementById('b-menu').click();", "plan": "", "plan-hour": "const h = document.getElementById('hour'); h.value = 1900; h.dispatchEvent(new Event('input'));", "transcript": "P.go('desk B402');", "transcript-long": "P.go('desk B403');",
  "search-a": "P.search('192.0.2.47'); P.later(.11 * 18);", "search-b": "P.search('192.0.2.47'); P.later(9);", "search-face": "P.search('sollow'); P.later(9);", "search-none": "P.search('unicorn'); P.later(9);", "shell": "P.show('shell'); P.command('whois sollow');",
  "door": "P.go('card');", "wrong": "P.go('card'); document.querySelector('#word button').click(); { const w = document.getElementById('w2'); w.value = 'seaweed'; w.dispatchEvent(new Event('input')); }",
  "card": word, "card-write": three + word + letters(6), "spots-1": written + "P.later(.3);", "spots-2": written + "P.later(.5);", "spots-3": written + "P.later(1);", "spots-4": written + "P.later(2.8);", "card-back": saved,
  "list": three + "P.go('list');", "boat": saved + "P.go('ferry');", "boat-ask": saved + "P.go('ferry'); document.querySelector('[data-seat=\"7E\"]').click(); document.getElementById('yes').click();",
  "off": saved + "P.go('off');", "off-2": saved + "P.go('off'); document.getElementById('switch').click(); P.later(1.5);", "dark": saved + "P.go('off'); document.getElementById('switch').click(); P.later(9);", "mine": three + word + "P.go('desk B409');",
  "page-plan": "", "page-script": "P.go('desk B402');", "page-square": "", "small-plan": "", "small-script": "P.go('desk B402');", "small-search": "P.search('192.0.2.47'); P.later(9);", "small-door": "P.go('card');", "small-wrong": "P.go('card'); document.querySelector('#word button').click();", "small-card": three + word + letters(4), "small-boat": saved + "P.go('ferry'); document.querySelector('[data-seat=\"7E\"]').click();", "small-off": saved + "P.go('off');", "small-list": "P.go('list');", "small-shell": "P.show('shell'); P.command('help');",
};

/* A visit as a stranger would make it: real keys, real time, no hooks. It reads the note, asks for a hint when it does not know, and does what is said. */
async function play({ send, run, open, problems }, sleep) {
  const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }; let keys = 0; const t0 = Date.now();
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `Object.defineProperty(window, "FOOTPRINT", { set() {}, get() { throw new Error("no hook here"); } });` });
  await send("Emulation.setFocusEmulationEnabled", { enabled: true }); await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open("/the-net-praetorian/");
  const key = async (k) => { keys++; const p = { key: k, code: k, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await sleep(40); };
  const see = () => run(`(() => { const t = (i) => document.getElementById(i).innerText.trim(), a = document.activeElement; return { goal: t("goal"), say: t("say"), at: a.innerText || a.getAttribute("aria-label") || a.id, id: a.id, desk: t("whose"), view: [...document.querySelectorAll(".win, .page")].find((e) => !e.hidden).id }; })()`);
  const tell = async (what) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s  ${what}`), until = async (test, what) => { for (let i = 0; i < 400; i++) { const v = await see(); if (test(v)) return v; await sleep(50); } throw new Error("never came: " + what); };
  const shot = async (n) => fs.writeFileSync(path.join(out, `play_${n}.jpg`), Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 85 })).data, "base64"));
  const down = async (at) => { for (let i = 0; i < 14; i++) { const v = await see(); if (v.at.includes(at)) return; await key(i === 0 && v.view === "script" ? "ArrowUp" : "ArrowDown"); } for (let i = 0; i < 14; i++) { if ((await see()).at.includes(at)) return; await key("ArrowUp"); } throw new Error("no line " + at); };
  const desk = async (id) => { for (let i = 0; i < 10; i++) { if ((await see()).desk.includes(id)) return; await key("ArrowRight"); } throw new Error("no desk " + id); };
  let v = await see(); await tell("note: " + v.goal); await key("Enter"); v = await see(); await tell("desk: " + v.desk + " / line: " + v.at.replace(/\s+/g, " ")); await key("Enter");
  v = await until((x) => /Read B402/.test(x.at), "the search"); await tell("the search ends on: " + v.at); await shot("1_search"); await key("Enter"); await down("31:40"); await key("Enter"); v = await see(); await tell(v.say);
  await tell("note: " + v.goal); await key("?"); await key("?"); await tell("hint: " + (await see()).say); await desk("B403"); await down("24:40"); await key("Enter"); v = await see(); await tell(v.say); await tell("note: " + v.goal);
  await key("?"); await key("?"); await tell("hint: " + (await see()).say); await desk("B406"); await down("20:30"); await key("Enter"); v = await see(); await tell(v.say); await tell("note: " + v.goal);
  await key("Enter"); await key("x"); await key("Enter"); await shot("2_wrong"); for (const c of "samphire") await key(c); await key("Enter"); v = await until((x) => x.view === "card", "the card"); await tell("note: " + v.goal); await key("Enter"); for (let i = 0; i < 12; i++) await key("k"); await tell((await see()).say); await key("Enter"); await sleep(1200); await shot("3_spots");
  v = await until((x) => x.id === "boat", "the card again"); await tell(v.say); await shot("4_card"); await key("Enter"); v = await until((x) => x.view === "ferry", "the boat"); await tell("seat: " + v.at + (await run("document.activeElement.getAttribute('aria-label')"))); await key("Enter"); await tell(await run("document.getElementById('ctext').textContent")); await key("Enter"); await shot("5_boat"); await key("Enter"); v = await see(); await tell("note: " + v.goal + " / on: " + v.at); await key("Enter"); v = await until((x) => /Another visit/.test(x.at), "the end"); await tell("note: " + v.goal); await shot("6_end");
  await key("Enter"); await tell("again: " + (await see()).goal.slice(0, 40)); console.log(`${keys} keys`, ...problems); if (problems.length) process.exitCode = 1;
}

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async (kit) => {
    if (wanted[0] === "--play") return play(kit, sleep);
    const { send, run, open, problems } = kit; await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    for (const id of wanted.length ? wanted : Object.keys(STATES)) {
      const whole = /^(page|small)-/.test(id), small = id.startsWith("small-");
      await send("Emulation.setDeviceMetricsOverride", { width: small ? 360 : id === "page-square" ? 1024 : whole ? 1440 : 1800, height: small ? 760 : id === "page-square" ? 900 : whole ? 900 : 1049, deviceScaleFactor: 1, mobile: small });
      await open("/the-net-praetorian/"); await run(`(async () => { await document.fonts.ready; const P = FOOTPRINT; P.freeze(); ${STATES[id]} })()`); await sleep(350);
      const box = whole ? null : await run("(() => { const r = document.getElementById('desk').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()"), over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) console.log(id, "sideways", over);
      const tall = small ? await run("document.documentElement.scrollHeight") : 0;
      const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: small, ...(box ? { clip: { ...box, scale: 1280 / box.width } } : small ? { clip: { x: 0, y: 0, width: 360, height: tall, scale: 1 } } : {}) });
      fs.writeFileSync(path.join(out, id + ".png"), Buffer.from(shot.data, "base64")); if (problems.length) { console.log(id, ...problems.splice(0)); process.exitCode = 1; }
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
