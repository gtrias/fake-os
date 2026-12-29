"use strict";
/* Captures with the headless Chrome of tools/chrome.mjs, one browser for all states.
   Usage: node ex-machina-bluebook/capture.js <out-dir> [state ...]     (default: every state)
   "visit" is a real visit in real time with real keys; it prints how long each key takes to be answered. */
const fs = require("node:fs"), path = require("node:path");
const [, , out, ...wanted] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

/* The frames are 16:9, so for them only the desktop is taken, without the bar and the line below. */
const css = (text) => `document.head.append(Object.assign(document.createElement('style'), { textContent: '${text}' }));`;
const STILL = css("* { transition: none !important }"), BARE = css(".site-bar, .strip { display: none !important }");
const TALK = "G.prompt('Mara'); for (let i = 0; i < 5; i++) { G.finish(); G.prompt('1'); } G.finish();";
const MARKS = "for (const [id, from] of [['milk', 'people'], ['memory', 'people'], ['looking', 'planted'], ['missing', 'people'], ['four', 'own']]) { G.visit.seen.add(id); G.visit.mark(id, from); } G.refresh();";
const SENT = TALK + MARKS + "G.visit.report(); G.refresh(); G.go('falls'); G.raise('prompt');";
const STATES = {   /* [width, height, script, whole page] */
  home: [1800, 1012, ""],
  falls: [1800, 1012, "G.go('falls'); G.prompt('Mara'); G.finish(); G.prompt('1'); G.finish(); G.prompt('2'); G.finish();"],
  mail: [1800, 1012, "G.raise('postbox'); G.read('week');"],
  report: [1800, 1012, TALK + MARKS + "G.follow();"],
  page: [1440, 900, "", true],
  "page-results": [1440, 900, TALK + "G.lookUp('memory');", true],
  "page-own": [1440, 900, TALK + "G.lookUp('four');", true],
  "page-falls": [1440, 900, TALK + "G.go('falls');", true],
  "page-door": [1440, 900, SENT + "G.follow();", true],
  "page-end": [1440, 900, SENT + "G.end('open');", true],
  "page-map": [1440, 900, "G.open({ kind: 'page', id: 'door4' });", true],
  "page-small": [1024, 700, "", true],
  phone: [360, 740, "", true],
  "phone-talk": [360, 740, "G.go('falls'); G.prompt('Mara'); G.finish();", true],
  "phone-results": [360, 740, TALK + "G.lookUp('memory');", true],
  "phone-report": [360, 740, TALK + MARKS + "G.follow();", true],
  "phone-door": [360, 740, SENT + "G.follow();", true],
  "phone-end": [360, 740, SENT + "G.end('shut');", true],
  "phone-editor": [360, 740, "G.raise('reader');", true],
};

async function visit({ send, run, open }, sleep) {
  const CODES = { Enter: 13, F2: 113 };
  const press = async (key, done) => {
    const t = performance.now(), code = CODES[key] ?? key.toUpperCase().charCodeAt(0);
    await send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key, windowsVirtualKeyCode: code, text: key === "Enter" ? "\r" : key.length === 1 ? key : undefined });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key, windowsVirtualKeyCode: code });
    if (!done) return;
    while (!await run(done)) await sleep(4);
    await run("new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))");
    console.log(`key ${key}: seen after ${Math.round(performance.now() - t)} ms`);
  };
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await open("/ex-machina-bluebook/");
  for (const letter of "milk") await press(letter);
  await press("Enter", "document.getElementById('web').dataset.view === 'search'");
  await press("F2", "GLASSHOUSE.desk === 'falls'");
  for (const letter of "Mara") await press(letter);
  await press("Enter", "GLASSHOUSE.visit.name === 'Mara'");
  for (let i = 1; i <= 5; i++) {
    const t = performance.now();
    while (await run("GLASSHOUSE.typing")) await sleep(30);
    console.log(`LINNET typed for ${((performance.now() - t) / 1000).toFixed(1)} s`);
    await press("1");
    await press("Enter", i < 5 ? `GLASSHOUSE.visit.asked === ${i + 1}` : "GLASSHOUSE.visit.talked");
  }
}

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs");
  fs.mkdirSync(out, { recursive: true });
  await withChrome(async (chrome) => {
    const { send, run, open, problems } = chrome;
    if (wanted[0] === "visit") await visit(chrome, sleep);
    else for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [width, height, script, page] = STATES[name];
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 640 });
      await open("/ex-machina-bluebook/");
      await run(`${STILL} ${page ? "" : BARE} (async () => { await document.fonts.ready; const G = window.GLASSHOUSE; ${script} document.activeElement.blur(); await Promise.all([...document.images].map((i) => i.decode())); await new Promise((ok) => setTimeout(ok, 150)); })()`);
      const shot = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(out, name + ".png"), Buffer.from(shot.data, "base64"));
      console.log(name);
    }
    console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "console: no errors, no outside requests");
    process.exitCode = problems.length ? 1 : 0;
  });
})().catch((e) => { console.error(e); process.exit(1); });
