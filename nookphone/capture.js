// Captures of SKERRY in headless Chrome: node nookphone/capture.js <out-dir> [state …]
//   node nookphone/capture.js --play <out-dir>   plays the whole first day from a fresh visit with real keys, without the hooks
"use strict";
const fs = require("node:fs"), path = require("node:path");
const play = process.argv[2] === "--play", out = process.argv[play ? 3 : 2], wanted = process.argv.slice(play ? 4 : 3);
if (!out) { console.error("usage: node nookphone/capture.js [--play] <out-dir> [state …]"); process.exit(2); }

const some = `for (const p of ["jetty", "orchard", "pools", "spring", "lookout"]) { W.go(p); W.people().forEach((q) => W.talk(q)); W.life().forEach((l) => W.look(l)); W.wait(); W.life().forEach((l) => W.look(l)); W.things().forEach((t) => W.take(t.i)); }`;
const odile = `W.go("jetty"); W.take(0); W.go("pools"); W.take(0); W.go("orchard"); W.take(0); W.make("lantern"); W.go("jetty"); W.talk("odile");`;
const ines = `W.go("lookout"); W.talk("ines"); W.go("mouth"); W.findScarf(); W.go("lookout"); W.talk("ines");`, bram = `W.go("commons"); W.talk("bram"); W.go("orchard"); W.look("wren"); W.go("commons"); W.show("wren");`;
const day = odile + ines + bram;
const STATES = {
  start: "", night: `${day} W.go("lookout"); K.ACT.home(); K.note();`, lamp: `${day} K.ACT.home(); K.ACT.lamp();`,
  map: `${some} K.ACT.open("map"); K.focus("who:bram");`, stamps: `${some}${odile} K.ACT.open("stamps");`, card: `${some} K.ACT.open("stamps"); K.ACT.card(4);`,
  today: `W.look("wren"); K.ACT.open("today");`, claim: `${odile} K.ACT.open("today");`, gift: `${odile} K.ACT.open("today"); K.ACT.task("odile");`,
  papers: `${some}${ines}${bram} K.ACT.open("papers");`, handmade: `${some} K.ACT.open("handmade");`, recipe: `K.ACT.open("handmade"); K.ACT.recipe("lantern");`, ready: `${some} K.ACT.open("handmade"); K.ACT.recipe("kite");`,
  lives: `for (let i = 0; i < 4; i++) { ${some} } K.ACT.open("lives");`, animal: `W.go("orchard"); W.look("wren"); K.ACT.open("lives"); K.ACT.animal("wren");`,
  end: `${day} K.S.view = "home"; K.ACT.away(); K.ACT.ending(); K.ACT.ending();`,
};
for (const p of ["commons", "jetty", "orchard", "spring", "lookout", "pools", "mouth"]) STATES["at_" + p] = `K.ACT.walk("${p}");`;
STATES.at_jetty_late = `${odile}${ines} K.ACT.walk("jetty");`; STATES.talk = `K.ACT.walk("jetty"); K.ACT.talk("odile");`;
const NARROW = ["start", "map", "stamps", "card", "today", "gift", "papers", "handmade", "recipe", "lives", "animal", "at_orchard", "talk", "end"]; for (const s of NARROW) STATES["narrow_" + s] = STATES[s];

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const shot = async (name) => fs.writeFileSync(path.join(out, name + ".jpg"), Buffer.from((await send("Page.captureScreenshot", { format: "jpeg", quality: 90 })).data, "base64"));
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    if (play) return visit();
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      const began = Date.now(), narrow = name.startsWith("narrow_"); await size(narrow ? 360 : 1280, narrow ? 700 : 765); await open("/nookphone/");
      await run(`document.fonts.ready.then(() => { const K = SKERRY, W = K.W; ${STATES[name]} return 1; })`); await sleep(120);
      const over = await run("Math.max(document.documentElement.scrollWidth - innerWidth, document.getElementById('app').scrollWidth - innerWidth)"); await shot(name); console.log(name, `${Date.now() - began} ms`, over > 0 ? `sideways ${over}` : "", ...problems.splice(0));
    }

    /* The whole day by keys. It reads only what is on the page, and uses only Enter, Escape, arrows and W. */
    async function visit() {
      const VK = { Enter: 13, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }, t0 = Date.now(); let n = 0; await size(1280, 765); await open("/nookphone/"); await sleep(1500);
      const key = async (k, times = 1) => { for (let i = 0; i < times; i++) { n++; const p = { key: k, code: k, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await sleep(500); } };
      const at = () => run(`(() => { const a = document.activeElement; return (a.getAttribute("aria-label") || a.innerText || a.tagName).replace(/\\s+/g, " ").trim(); })()`), words = () => run(`["note", "said", "what", "hint", "todo"].map((i) => document.getElementById(i)).filter((e) => e && e.checkVisibility()).map((e) => e.innerText).join(" / ")`);
      const log = async (t) => console.log(`${String(Math.round((Date.now() - t0) / 1000)).padStart(3)} s  ${t}: [${await at()}] ${await words()}`);
      /* Moves with the arrows until the focus says what is wanted. */
      const reach = async (want) => { for (const k of ["", "ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "ArrowRight", "ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"]) for (let i = 0; i < (k ? 4 : 1); i++) { if (want.test(await at())) return; if (k) await key(k); } if (!want.test(await at())) throw new Error(`cannot reach ${want}: ${await at()}`); };
      const pick = async (want) => { await reach(want); await key("Enter"); await log("picked"); };
      const find = async (thing) => { await key("Enter"); await log("find"); await pick(thing); await key("Enter"); await pick(new RegExp("Pick up: " + thing.source)); await key("Escape"); await key("Enter"); await log("back in Today"); await key("Enter"); };
      await shot("play_start"); await log("start"); await key("Enter"); await log("Today"); await key("Enter"); await log("recipe");
      const go = async (place) => { await key("Enter"); await log("map"); await key("Enter"); await log("there"); };
      for (const what of [/driftwood/, /jar/, /beeswax/]) { await go(); await pick(new RegExp("Pick up: .*" + what.source)); await key("Escape"); await reach(/^Today/); await key("Enter"); await reach(/For Odile/); await key("Enter"); await log("recipe again"); }
      await key("Enter"); await log("made"); await shot("play_made"); await key("Enter"); await log("jetty"); await pick(/Talk to Odile/); await shot("play_odile"); await key("Enter"); await key("Enter"); await key("Enter"); await shot("play_gift"); await key("Enter"); await log("claimed");
      await reach(/For Bram/); await key("Enter"); await key("Enter"); await pick(/Talk to Bram/); await key("Enter"); await log("Bram"); await key("Enter"); await key("Escape"); await key("Enter"); await reach(/For Bram/); await key("Enter"); await log("map"); await key("Enter"); await log("orchard");
      for (let i = 0; i < 6; i++) { const w = await words(); if (/Wren/.test(w)) break; await reach(/small|Look at/); await key("Enter"); await log("look"); }
      await key("Escape"); await key("Enter"); await reach(/For Bram/); await key("Enter"); await key("Enter"); await pick(/Talk to Bram/); await pick(/book/); await pick(/^Wren/); await pick(/Show it/); await shot("play_bram"); await key("Enter");
      await key("Enter"); await log("Today"); if (/Take the pebbles/.test(await words())) { await key("Enter"); await key("Enter"); } if (/Take the pebbles/.test(await words())) { await key("Enter"); await key("Enter"); }
      await reach(/For Ines/); await key("Enter"); await key("Enter"); await pick(/Talk to Ines/); await key("Enter"); await log("Ines"); await key("Enter"); await key("Escape"); await key("Enter"); await reach(/For Ines/); await key("Enter"); await log("map"); await key("ArrowLeft", 2); await key("ArrowDown", 2); await pick(/Square E2/); await pick(/scarf/); await key("Escape"); await reach(/^Today/); await key("Enter"); await reach(/For Ines/); await key("Enter"); await key("Enter"); await pick(/Talk to Ines/); await key("Enter"); await log("night"); await shot("play_night");
      await key("Escape"); await sleep(2600); await shot("play_glow"); await log("end 1"); await key("Enter"); await log("end 2"); await key("Enter"); await log("end 3"); await shot("play_end"); console.log(`${n} keys`, ...problems); if (problems.length || !/quiet day on Fennel Holm is over/.test(await words())) process.exitCode = 1;
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
