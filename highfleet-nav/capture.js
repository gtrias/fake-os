// Captures of DUNEGLASS in headless Chrome:
//   node highfleet-nav/capture.js <out-dir> [state …]      the page in each state, 1440 x 900; narrow_<state> is 360 x 740
//   node highfleet-nav/capture.js <out-dir> --compare      each frame beside the console alone, both 16:9
//   node highfleet-nav/capture.js <out-dir> --play [n]     a whole first visit with real keys and real time
"use strict";
const fs = require("node:fs"), path = require("node:path");
const [out, ...rest] = process.argv.slice(2); if (!out) { console.error("usage: node highfleet-nav/capture.js <out-dir> [state …] [--compare] [--play [n]]"); process.exit(2); }
const hear = `T.until((g) => g.ring); T.act("lift"); W.band(G.radio.call.band); G.radio.f = G.radio.call.f; G.radio.loop = Math.round(G.radio.call.brg);`;
const once = `${hear} T.act("keep"); T.act("lift"); T.act("ruler"); T.ui.tool.to = S.ahead(G.kept[0], G.kept[0].brg, 260); T.act("put"); T.skip(1);`;
const twice = `${once} T.act("side"); T.until((g) => g.ring, 200); ${hear} T.act("keep"); T.act("lift"); T.act("ruler"); T.ui.tool.to = S.ahead(G.kept[1], G.kept[1].brg, 230); T.act("put"); T.skip(1);`;
const found = `${twice} T.act("pencil"); T.act("put"); T.act("tomark"); T.until((g) => g.seen, 300);`;
const quiet = `G.heard = null; G.slip = -1;`;
const STATES = {
  start: `T.skip(2);`, radio: `T.until((g) => g.ring); T.act("lift"); T.skip(2);`, tuned: `${hear} T.skip(6);`, slip: `${hear} T.act("keep"); T.skip(1);`, ruler: `${hear} T.act("keep"); T.act("lift"); T.act("ruler"); T.skip(1);`, side: once, flying: `${once} T.act("side"); T.skip(6);`, mark: `${twice} T.act("pencil"); T.skip(.2);`, going: `${twice} T.act("pencil"); T.act("put"); T.act("tomark"); T.act("deck"); T.act("pip"); T.skip(4);`,
  look: `${twice} T.act("radar"); G.ship = { x: G.person.x - 60, y: G.person.y - 25 }; G.next = Infinity; T.skip(5);`, seen: `${found} T.skip(2);`, ladder: `${found} T.act("toperson"); T.until((g, w) => w.step() === "ladder", 90); T.skip(2);`, page: `T.skip(2); T.act("page1");`, flare: `${once} T.act("flare"); T.skip(1);`, held: `${once} T.act("hold");`,
  /* the four frames */
  f10: `${quiet} G.next = Infinity; G.kept = []; G.t = 660; T.act("deck"); G.ship = { x: 0, y: 0 }; G.gliders[0] = { out: true, x: -128, y: -2, to: { x: -300, y: -4 }, back: false }; G.gliders[1] = { out: true, x: -158, y: -2, to: { x: -300, y: -4 }, back: false }; G.held = false; T.skip(.8); G.gliders[0].x = -128; G.gliders[1].x = -158; T.ui.snow = .305;`,
  f01: `G.fuel = 66; G.t = 380; ${hear} T.skip(33); G.fuel = 66; G.course = { x: -178, y: -118 }; G.lever = 2; G.radio.call.left = G.radio.call.all * .27; T.skip(1.5); T.ui.snow = 2;`,
  f20: `${quiet} G.next = Infinity; T.act("radar"); G.t = 420; T.skip(4.9); G.kept.push({ x: 0, y: 0, brg: 127, text: G.person.lines[0], t: 412, rough: false }); G.slip = 0; G.held = true; T.skip(.1); T.ui.snow = .72;`,
  f26: `${quiet} G.next = Infinity; G.t = 1175; T.act("deck"); G.ship = { x: 12, y: -30 }; G.fuel = 70; T.v.z = 7.4; T.v.x = 8; T.v.y = -33; G.marks = [{ x: 24, y: -58, t: 1133 }, { x: 3, y: -36, t: 1121 }]; G.lines = []; G.held = true; T.skip(1);`,
};
STATES.end = `${STATES.ladder} T.act("ladder"); T.skip(5);`;
const SHOTS = [["s1_deck", "steam_ss10_module_closed.jpg", "f10"], ["s1_s2_radio", "steam_ss01_radio_open.jpg", "f01"], ["s1_s3_radar", "steam_ss20_radar_open.jpg", "f20"], ["s1_zoom", "steam_ss26_map_zoom.jpg", "f26"]];
const PARTS = [["detail_receiver", 1, [0, 0, 700, 530]], ["detail_bearings", 1, [0, 530, 700, 550]], ["detail_radar", 2, [0, 0, 600, 540]], ["detail_covers", 3, [0, 0, 820, 540]], ["detail_right", 3, [1090, 0, 830, 1080]], ["detail_foot", 3, [0, 540, 1100, 540]]];

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    const png = async (clip) => (await send("Page.captureScreenshot", { format: "png", ...(clip && { clip: { ...clip, scale: 1 } }) })).data, save = (name, data) => fs.writeFileSync(path.join(out, name), Buffer.from(data, "base64"));
    const to = async (state) => { await open("/highfleet-nav/"); await run(`(() => { const T = DUNEGLASS, S = Search, W = T.W, G = T.G; T.freeze(); ${STATES[state]} T.draw(); return 1; })()`); await sleep(520); };
    if (rest.includes("--play")) return play(+rest[rest.indexOf("--play") + 1] || 0);
    if (rest.includes("--compare")) {
      await size(1920, 1240);
      for (const [i, [name, frame, state]] of SHOTS.entries()) {
        await to(state); const box = await run(`(() => { const r = document.getElementById("console").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`), data = await png(box);
        for (const [part, of, [x, y, w, h]] of [[name, i, [0, 0, 1920, 1080]], ...PARTS.filter((p) => p[1] === i)]) {
          const two = await run(`(async () => { const load = async (s) => createImageBitmap(new Blob([await (await fetch(s)).arrayBuffer()], { type: s.startsWith("data") ? "image/png" : "image/jpeg" })), a = await load("../refs/highfleet-nav/${frame}"), b = await load("data:image/png;base64,${data}"), k = b.width / 1920, W = ${w === 1920 ? 1100 : w}, H = W * ${h} / ${w}, c = document.createElement("canvas"); c.width = W * 2 + 12; c.height = H; const q = c.getContext("2d"); q.fillStyle = "#888"; q.fillRect(0, 0, c.width, H); q.drawImage(a, ${x}, ${y}, ${w}, ${h}, 0, 0, W, H); q.drawImage(b, ${x} * k, ${y} * k, ${w} * k, ${h} * k, W + 12, 0, W, H); return c.toDataURL("image/webp", .88); })()`);
          save(`compare_${part}.webp`, two.split(",")[1]);
        }
        console.log(name, ...problems.splice(0));
      }
      return;
    }
    for (const name of rest.length ? rest : Object.keys(STATES)) { const small = name.startsWith("narrow_"); await size(small ? 360 : 1440, small ? 740 : 900); await to(name.replace("narrow_", "")); save(name + ".png", await png()); console.log(name, "sideways", await run("document.documentElement.scrollWidth - innerWidth"), "tall", await run("document.documentElement.scrollHeight - innerHeight"), ...problems.splice(0)); }

    /* A first visit: it reads the sentence and presses real keys. */
    async function play(which) {
      const VK = { ArrowLeft: 37, ArrowRight: 39, Enter: 13, Tab: 9 }, t0 = Date.now(); let keys = 0, worst = 0; await size(1440, 900); await open("/highfleet-nav/"); if (which) await run(`DUNEGLASS.begin(${which})`);
      const key = async (k) => { keys++; const p = { key: k, code: k, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0) }, a = Date.now(); await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await run("1"); worst = Math.max(worst, Date.now() - a); };
      const see = () => run(`(() => { const T = DUNEGLASS, r = T.G.radio, t = T.ui.tool; return { step: T.W.step(), now: document.getElementById("now").textContent, heard: document.getElementById("heard").textContent, clear: T.W.strength(), way: T.W.needle(), f: r.f, want: r.call && r.call.f, band: r.call && r.call.band, loop: r.loop, kept: T.G.kept.at(-1)?.brg, tool: t && Search.bearing(t.from, t.to), frames: T.frames, first: document.querySelector("#do button")?.dataset.do }; })()`);
      let was = "", heard = "", way = -1, dir = 1; const say = (...a) => console.log(String(((Date.now() - t0) / 1000).toFixed(1)).padStart(6), ...a);
      for (; Date.now() - t0 < 600e3; await sleep(60)) {
        const s = await see(); if (s.now !== was) { was = s.now; say("[" + s.step + "]", s.now); await sleep(900); await sleep(s.now.length * 22); save(`play_${which}_${String(keys).padStart(4, "0")}_${s.step}.png`, await png()); } if (s.heard !== heard) { heard = s.heard; say("    ", heard); } if (s.step === "end") break;
        if (s.step === "phone" || s.step === "hang") await key("p"); else if (s.step === "band") await key(String(s.band + 1)); else if (s.step === "tune") await key(s.f < s.want ? "ArrowRight" : "ArrowLeft");
        else if (s.step === "loop") { if (s.way < way - .001) dir = -dir; if (s.way > .97 && s.way <= way) { await key("k"); way = -1; } else { way = s.way; await key(dir > 0 ? "ArrowRight" : "ArrowLeft"); await sleep(30); } }
        else if (s.step === "rule") await key("r"); else if (s.step === "ruling") { const d = ((s.kept - s.tool + 540) % 360) - 180; await key(Math.abs(d) < .6 ? "Enter" : d > 0 ? "ArrowRight" : "ArrowLeft"); } else if (s.step === "mark") await key("x"); else if (s.step === "marking") await key("Enter"); else if (s.step === "ladder") await key("l"); else if (["side", "go", "come"].includes(s.step)) { await run(`document.querySelector("#do button").focus()`); await key("Enter"); }
      }
      await sleep(3500); save(`play_${which}_end.png`, await png()); const s = await see(); say(s.step, "keys", keys, "slowest key", worst, "ms, pictures a second", (s.frames / ((Date.now() - t0) / 1000)).toFixed(1), ...problems); console.log((await run("DUNEGLASS.W.report()")).join("\n")); if (s.step !== "end" || problems.length) process.exitCode = 1;
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
