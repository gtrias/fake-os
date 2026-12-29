// Captures of CUTAWAY in headless Chrome:
//   node not-for-broadcast-desk/capture.js <out-dir> [state …]   the page in each state, 1440 x 900, or narrow_<state> at 360 x 740
//   node not-for-broadcast-desk/capture.js <out-dir> --compare   each frame beside the tribute, 16:9
//   node not-for-broadcast-desk/capture.js <out-dir> --play      a whole first visit with real keys and real time
"use strict";
const fs = require("node:fs"), path = require("node:path");
const [out, ...rest] = process.argv.slice(2); if (!out) { console.error("usage: node not-for-broadcast-desk/capture.js <out-dir> [state …] [--compare] [--play]"); process.exit(2); }
const at = (part, s) => `T.act("go"); T.until((G, w) => { const m = w.moment(G.t); const l = w.light(G.cam); if (l !== "green" && G.phase !== "dark" && m.part) { const n = [1, 2, 3, 4].find((k) => w.light(k) === "green"); if (n) w.cut(n); } if (G.wave.ok < 0) w.lever(G.wave.to); if (G.phase === "break" && G.tape == null) w.play(0); if (G.phase === "dark" && "${part}" === "three") { w.flip("urn"); w.flip("main"); } const v = w.voice(G.t - 2); w.hush(v.bad || w.voice(G.t - 1.9).bad); return m.part === "${part}" && m.s >= ${s}; }, 260); w.hush(false);`;
const STATES = {
  start: "", first: at("one", 3), secret: at("one", 11.5), slip: `${at("one", 26.2)} w.hush(true); T.skip(.4);`, wave: `${at("one", 19)} G.wave.sig = G.wave.to = .62; G.wave.lever = -.62; G.wave.ok = -1; G.wave.bad = 1; T.draw();`, music: at("one", 38), goat: at("one", 47.5), fall: at("one", 54), mud: at("one", 63),
  break: at("one", 74), lamp: at("two", 4), cake: at("two", 29), nod: at("two", 20.5), dark: `${at("two", 47)} T.skip(3.2);`, door: at("three", 2.5), surprise: at("three", 7.4), sit: at("three", 17), party: at("three", 25), end: `${at("three", 32)} T.skip(3);`,
  tapes: `T.show("tapes");`, power: `T.show("power");`, out: `${at("two", 47)} T.skip(4); T.show("power"); T.draw();`,
  /* For the comparisons: the same moments as the frames. */
  like00: `${at("one", 23.5)} G.viewers = 34; G.wave.sig = G.wave.to = .78; G.wave.lever = -.78; G.wave.ok = -1; G.wave.bad = .1; G.trend = 1; T.draw();`, like02: `${at("one", 26.4)} w.hush(true); G.viewers = 25; G.trend = 0; T.draw();`, like74: `${at("two", 47)} T.skip(1.2);`, like01: `T.show("tapes"); G.slots = [0, null, null]; T.draw();`, like70: `${at("two", 47)} T.skip(2); T.show("power"); T.draw();`,
};
const SHOTS = [["s1_desk", "steam_ss00.jpg", "like00"], ["s1_hush", "steam_ss02.jpg", "like02"], ["s1_no_feed", "trailer2_074.5_no_signal.jpg", "like74"], ["s2_tapes", "steam_ss01_tapes.jpg", "like01"], ["s3_power", "steam_ss04_power.jpg", "power"], ["s3_dark", "trailer2_070.5_power_dark.jpg", "like70"]];

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open: go, problems }) => {
    const size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    const shot = async (name, full) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!full })).data, "base64"));
    const to = async (state) => { await go("/not-for-broadcast-desk/"); await run(`(() => { const T = CUTAWAY; T.freeze(); const G = T.G, w = T.w; ${STATES[state]} T.sharp(1); T.draw(); return 1; })()`); };
    if (rest.includes("--play")) return play();
    if (rest.includes("--compare")) {
      await size(1920, 1195); const only = rest.filter((r) => !r.startsWith("--"));
      for (const [name, frame, state] of SHOTS) {
        if (only.length && !only.includes(name)) continue; await to(state);
        const data = await run(`(async () => { const image = new Image(); image.src = "../refs/not-for-broadcast-desk/${frame}"; await image.decode(); const w = 1120, h = 630, c = document.createElement("canvas"); c.width = w * 2 + 12; c.height = h; const x = c.getContext("2d"); x.fillStyle = "#777"; x.fillRect(0, 0, c.width, h); x.drawImage(image, 0, 0, w, h); x.drawImage(document.getElementById("view"), w + 12, 0, w, h); return c.toDataURL("image/webp", .88); })()`);
        fs.writeFileSync(path.join(out, `compare_${name}.webp`), Buffer.from(data.split(",")[1], "base64")); console.log(name, ...problems.splice(0));
      }
      return;
    }
    for (const name of rest.length ? rest : Object.keys(STATES)) { const small = name.startsWith("narrow_"); await size(small ? 360 : 1440, small ? 740 : 900); await to(name.replace("narrow_", "")); await sleep(60); await shot(name); console.log(name, "sideways", await run("document.documentElement.scrollWidth - innerWidth"), "tall", await run("document.documentElement.scrollHeight - innerHeight"), ...problems.splice(0)); }

    /* A first visit: it reads only the sentence in the page and presses real keys, a little late, like a person. */
    async function play() {
      const VK = { ArrowUp: 38, ArrowDown: 40, Enter: 13, Tab: 9, F3: 114, " ": 32 }, t0 = Date.now(); let keys = 0, was = "", heard = "", since = 0, slowest = 0, held = false; await size(1440, 900); await go("/not-for-broadcast-desk/");
      const send1 = (type, k) => send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: VK[k] || k.toUpperCase().charCodeAt(0), text: type === "keyUp" ? undefined : k === "Enter" ? "\r" : k.length === 1 ? k : undefined }), key = async (k, long = 40) => { keys++; const a = Date.now(); await send1("keyDown", k); slowest = Math.max(slowest, Date.now() - a); await sleep(long); await send1("keyUp", k); };
      const see = () => run(`({ now: document.getElementById("now").textContent, said: document.getElementById("said").textContent, go: document.getElementById("go").hidden ? "" : document.getElementById("go").textContent, phase: CUTAWAY.G.phase, look: CUTAWAY.look, leaks: CUTAWAY.G.leaks, frames: CUTAWAY.frames, off: CUTAWAY.G.wave.sig - CUTAWAY.G.wave.lever, focus: document.activeElement.id || document.activeElement.tagName })`), log = (...a) => console.log(String(((Date.now() - t0) / 1000).toFixed(1)).padStart(6), ...a);
      for (; Date.now() - t0 < 420e3; await sleep(140)) {
        const s = await see(), plain = s.now.replace(/\d/g, "#"); if (s.now !== was) { if (plain !== was.replace(/\d/g, "#")) log(`[${s.phase}]`, s.now); was = s.now; since = Date.now(); } if (s.said && s.said !== heard) { heard = s.said; log("   ", heard); } const late = Date.now() - since;
        const wants = /Hold HUSH/.test(s.now); if (held && !wants) { await send1("keyUp", " "); held = false; }
        if (s.phase === "end") break; if (late < 450) continue;
        if (s.go) { await sleep(1200); await key("Enter"); if (s.go.includes("air")) await shot("play_start"); continue; }
        if (wants) { if (!held && await run(`CUTAWAY.w.voice(CUTAWAY.G.t - 1.8).bad`)) { await send1("keyDown", " "); held = true; } continue; }
        const leave = /Leave camera (\d)/.exec(s.now), green = /Green light: camera (\d)/.exec(s.now), sound = /: ([QWER])\.$/.exec(s.now);
        if (/Bad signal/.test(s.now)) await key(/Lever up/.test(s.now) ? "ArrowUp" : "ArrowDown", Math.max(30, Math.abs(s.off) * 800)); else if (leave) await key(leave[1] === "1" ? "2" : "1"); else if (green) await key(green[1]); else if (sound) await key(sound[1].toLowerCase()); else if (/Play a tape/.test(s.now)) { await shot("play_break"); await key("b"); } else if (s.look === "power" && s.phase === "dark") { await shot("play_power"); log("    focus", (await see()).focus); await key("Enter"); await sleep(900); await key("Tab"); log("    focus", (await see()).focus); await key("Enter"); await sleep(1500); }
      }
      await sleep(500); await shot("play_end"); const s = await see(); log(s.phase, "keys", keys, "slowest key", slowest, "ms, pictures a second", (s.frames / ((Date.now() - t0) / 1000)).toFixed(1), "leaks", s.leaks, ...problems); console.log((await run("CUTAWAY.w.report()")).map((r) => r.join(": ")).join("\n")); if (s.phase !== "end" || problems.length) process.exitCode = 1;
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
