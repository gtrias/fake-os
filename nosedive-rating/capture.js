// Captures of FLATTERY in headless Chrome: node nosedive-rating/capture.js <out-dir> [state …]
//   node nosedive-rating/capture.js --play <out-dir>   plays one day from a fresh visit with real keys, without the hooks
"use strict";
const fs = require("node:fs"), path = require("node:path");
const play = process.argv[2] === "--play", out = process.argv[play ? 3 : 2], wanted = process.argv.slice(3);
if (!out) { console.error("usage: node nosedive-rating/capture.js [--play] <out-dir> [state …]"); process.exit(2); }

/* name: [script, width, height]. The clock stands still; the script moves it. */
const to = (id) => `while (A.day.now().id !== "${id}") A.day.next(); S.mode = "rate"; A.day.G.posted = true;`;
const STATES = {
  film: [`S.move = { kind: "film", t: .1 };`, 1568, 867],
  write: ["A.finish();"],
  posted: ["A.finish(); A.post(); A.run(3);"],
  rate: [`A.finish(); ${to("tobias")} A.render(); A.choose(4);`],
  cast: [`A.finish(); ${to("tobias")} A.render(); A.choose(5); A.give(); A.run(.3);`],
  result: [`A.finish(); ${to("tobias")} A.render(); A.choose(5); A.give(); A.run(3);`],
  colette: [`A.finish(); ${to("colette")}`], idris: [`A.finish(); ${to("idris")}`], sunil: [`A.finish(); ${to("sunil")}`], wilma: [`A.finish(); ${to("wilma")}`], petra: [`A.finish(); ${to("petra")}`],
  orla: [`A.finish(); ${to("orla")} S.mode = "visit";`],
  crane: [`A.finish(); ${to("crane")} S.mode = "visit";`],
  talk: [`A.finish(); ${to("wilma")} A.render(); A.putDown(); A.run(2);`],
  talk_orla: [`A.finish(); ${to("orla")} S.mode = "visit"; A.render(); A.putDown(); A.run(2);`],
  glass: [`A.finish(); A.post(); A.finish(); ${to("tobias")} A.render(); A.choose(5); A.give(); A.finish(); A.go("glass");`],
  people: [`A.finish(); A.post(); A.finish(); ${to("tobias")} A.render(); A.choose(2); A.give(); A.finish(); A.go("glass"); document.getElementById("g-people").click();`],
  pictures: [`A.finish(); A.go("glass"); document.getElementById("g-pictures").click();`],
  wall: [`A.finish(); A.go("wall");`],
  office: [`A.finish(); ${to("crane")} S.mode = "visit"; A.go("wall");`],
  curve: [`A.finish(); A.post(); A.finish(); for (const n of [5, 5, 2]) { A.next(); A.choose(n); A.give(); A.finish(); } while (A.day.now().id !== "seven") A.next(); document.getElementById("see").click();`],
  street: [`A.finish(); A.putDown(); while (A.day.now().id !== "seven") A.next();`],
  street_empty: [`A.finish(); A.post(); A.finish(); for (const n of [2, 5, 1]) { A.next(); A.choose(n); A.give(); A.finish(); } A.next(); A.putDown(); while (A.day.now().id !== "seven") A.next(); document.querySelector("[data-seat=tobias]").click();`],
  roof: [`A.finish(); A.day.G.me = 4412; while (A.day.now().id !== "seven") A.day.next();`],
  door: [`A.finish(); while (A.day.now().id !== "seven") A.day.next();`],
};
for (const s of ["write", "rate", "result", "orla", "talk", "glass", "wall", "street", "roof", "street_empty"]) STATES["narrow_" + s] = [STATES[s][0], 360, 740];

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const shot = async (name) => fs.writeFileSync(path.join(out, name + ".jpg"), Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 90 })).data, "base64"));
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    if (play) return visit();
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const [script, width = 1440, height = 900] = STATES[name], began = Date.now(); await size(width, height); await open("/nosedive-rating/");
      await run(`(async () => { const A = FLATTERY, S = A.S; S.frozen = true; await document.fonts.ready; document.getElementById("far").style.transition = "none"; ${script} A.render(); })()`); await sleep(150);
      const over = await run("document.documentElement.scrollWidth - innerWidth"); await shot(name); console.log(name, `${Date.now() - began} ms`, over > 0 ? `sideways ${over}` : "", ...problems.splice(0));
    }

    /* A whole day by keys. It only reads what is on the page. */
    async function visit() {
      const VK = { Enter: 13, Tab: 9, ArrowRight: 39 }, t0 = Date.now(); let n = 0; await size(1440, 900); await open("/nosedive-rating/"); await sleep(1800);
      const key = async (k) => { n++; const p = { key: k, code: k, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await sleep(350); };
      const text = (id) => run(`(() => { const e = document.getElementById("${id}"); return e.checkVisibility() ? e.innerText.trim().replace(/\\s+/g, " ") : ""; })()`), log = (t) => console.log(`${String(Math.round((Date.now() - t0) / 1000)).padStart(3)} s  ${t}`);
      await shot("play_1"); await key("Enter"); await sleep(2400); log(`posted: ${await text("after")}`); await key("Enter");
      for (const stars of ["5", "2", "4"]) { log(`${await text("clock")}: ${await text("line")}`); await key(stars); await key("Enter"); await sleep(2400); log(`  ${stars} stars: ${await text("after")}`); await shot("play_rate_" + stars); await key("Enter"); }
      log(`${await text("clock")}: ${await text("line")}`); await key("d"); await sleep(900); await shot("play_orla");
      for (let i = 0; i < 30 && !await text("etitle"); i++) { log(`  ${await text("said")}`); await key("Enter"); }
      log(`${await text("etitle")}. ${await text("etext")}`); await sleep(400); await shot("play_table");
      for (let i = 0; i < 9 && !/Everybody/.test(await text("etitle")); i++) { if (await run("document.activeElement.id === 'knock'") || await run("/^Empty/.test(document.activeElement.getAttribute('aria-label'))")) await key("Enter"); else await key("ArrowRight"); }
      log(`${await text("etitle")}. ${await text("esaid")}`); await shot("play_end"); console.log(`${n} keys`, ...problems); if (problems.length || !/Everybody/.test(await text("etitle"))) process.exitCode = 1;
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
