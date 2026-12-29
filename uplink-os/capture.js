"use strict";
/* Captures of DETOUR for the comparisons, in states that match the frames, and a whole visit by keyboard.
     node uplink-os/capture.js <out-dir> [name …]
     node uplink-os/capture.js <out-dir> --play       real time; follows only what the desktop says next */
const fs = require("node:fs"), path = require("node:path");
const [out = "captures", ...wanted] = process.argv.slice(2);
/* A visitor on the way through the evening: links, programs and errands done. */
const LATE = `M.ready("ada"); S.links = Object.keys(M.G.M).filter((k) => !["home", "photo", "nurses", "bank", "music"].includes(k)); for (const j of ["music", "photo", "nurses", "bank"]) S.jobs[j].state = "done"; S.money = 9000; S.t = 3120; S.mail = S.mail.slice(0, 1); for (const p of ["watch", "broom", "eraser", "sleeper", "comb"]) G.buy(p);`;
const TO = (id, route) => `S.jobs.${id}.state = "open"; S.jobs.collector.state = "open"; G.accept("${id}"); G.connect([${route.map((r) => `"${r}"`).join(", ")}, "${id}"]); G.step(1.2); ui.panel = "analyser";`;
const STATES = {
  s1: `${LATE} ${TO("collector", ["lighthouse", "tides", "radio", "seeds"])} S.mail = []; G.take("watch"); G.take("comb"); G.use("cypher"); G.take("sleeper"); G.use("proxy"); S.tools = S.tools.filter((t) => t.prog !== "sleeper"); for (const t of S.tools) t.w = 2; while (S.conn.trace.left > 47.5) G.step(.05 * (S.tools[1]?.left > 6 ? 1 : 0) || .05), S.tools[1] && S.tools[1].left < 6 && (S.tools[1].left = 6); M.draw(); const node = document.querySelector(".node"); node.classList.add("hot");`,
  s1_record: `${LATE} ${TO("nurses", ["trams"])} S.machines.nurses.proxy = false; S.conn.screen = "record"; M.draw();`,
  s2: `M.ready("ada"); S.jobs.music.state = "open"; S.mail = []; G.accept("music"); S.route = ["trams", "seeds", "harbour", "directory", "music"]; ui.map = true; ui.tip = "Connect to the last machine of the route"; ui.tipAt = -9; M.draw();`,
  s3_line: `ui.boot.t = 3.75; M.paint();`,
  s3_wait: `ui.boot.t = 5.6; M.paint();`,
  s3_door: `${LATE} ${TO("bank", ["lighthouse", "radio", "seeds", "tides"])} S.mail = []; G.take("spinner"); G.use("code"); G.take("sleeper"); G.use("proxy"); G.weigh(S.tools[0].id, 1); for (let i = 0; i < 260 && G.locked(S.tools[0]) < 4; i++) G.step(.05); M.draw();`,
  s3_dial: `M.ready("ada"); S.mail = []; ui.panel = ""; G.connect(["radio"]); S.conn.dial = .62; M.draw();`,
  s4_list: `M.ready("ada"); S.links.push("tides", "bees"); G.connect(["directory"]); G.step(1.2); S.mail = []; ui.panel = ""; M.draw();`,
  s4_files: `${LATE} S.jobs.photo.state = "open"; ${TO("photo", ["lighthouse", "radio", "seeds"])} S.conn.screen = "files"; G.take("fetcher"); G.use("file", "rui-and-ana.roll"); G.use("slot", 17); G.step(2); ui.panel = "memory"; M.draw();`,
  s4_logs: `${LATE} ${TO("nurses", ["seeds"])} S.code = "bandages"; G.login(); S.conn.screen = "logs"; S.machines.nurses.log.push(["The proxy goes quiet", "198.51.100.33"], ["A record is changed", "198.51.100.33"]); S.mail = []; G.take("broom"); G.use("log", 1); G.step(2); ui.panel = ""; M.draw();`,
  s4_menu: `${LATE} S.mail = []; G.connect(["errand"]); G.step(1.2); S.conn.screen = "menu"; ui.panel = ""; M.draw();`,
  s4_bank: `${LATE} ${TO("bank", ["lighthouse", "radio", "seeds", "tides"])} S.mail = []; S.machines.bank.proxy = false; S.conn.screen = "transfer"; S.form = { to: "2093" }; ui.panel = "money"; M.draw();`,
  s4_security: `${LATE} ${TO("bank", ["lighthouse", "radio"])} S.conn.screen = "security"; M.draw();`,
  s5_errand: `${LATE} S.jobs.photo.state = "open"; ${TO("photo", ["lighthouse", "radio", "seeds"])} S.conn.screen = "files"; G.take("eraser"); ui.panel = "errand"; M.draw();`,
  s5_chat: `M.ready("ada"); S.mail = []; G.connect(["errand"]); G.step(1.2); S.conn.screen = "jobs"; S.pick = "music"; M.act({ dataset: { do: "contact" } }); G.ask("who"); G.ask("why"); G.ask("more"); ui.panel = "money"; M.draw();`,
  s5_shop: `${LATE} S.mail = []; G.connect(["errand"]); G.step(1.2); S.conn.screen = "shop"; S.pick = "shadow"; ui.panel = ""; M.draw();`,
  s6_name: `ui.boot = { at: "form", t: 0 }; M.draw();`, s6_load: `ui.boot = { at: "load", t: 2.6 }; M.draw(); M.paint();`, s6_checks: `ui.boot = { at: "checks", t: 3.6 }; M.draw(); M.paint();`,
  menu: `${LATE} S.mail = []; ui.menu = "Locks"; ui.panel = ""; M.draw();`,
};
async function play({ run, send, problems }, sleep) {
  const dir = out, t0 = Date.now(); let keys = 0, last = "", n = 0;
  const key = async (k) => { keys++; const p = { key: k, code: k, windowsVirtualKeyCode: { Enter: 13, Tab: 9 }[k] || k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
  const see = () => run(`(() => { const M = DETOUR, h = M.hinted(), e = document.activeElement; return { over: M.S.over, next: document.getElementById("next").textContent, there: h === e, can: !!h, field: e.dataset.form || "", at: (e.dataset.do || e.dataset.target || e.id || e.tagName), t: Math.round(M.S.t), trace: M.S.conn?.trace ? Math.round(M.S.conn.trace.left) : "", over2: M.S.marks }; })()`);
  for (let i = 0; i < 4000; i++) {
    const v = await see(); if (v.over) { console.log(v.over, `${v.t} s of the evening, ${keys} keys, ${Math.round((Date.now() - t0) / 1000)} s`); break; }
    if (v.next !== last) { last = v.next; console.log(String(v.t).padStart(5), String(v.trace).padStart(4), v.next, "|", v.at); if (++n % 6 === 0) fs.writeFileSync(path.join(dir, `play_${String(n).padStart(3, "0")}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64")); }
    if (!v.can || /^(Wait|Dialling)/.test(v.next)) { await sleep(400); continue; }
    if (v.there && /^(grade|to|amount)$/.test(v.field)) { for (const k of { grade: "Passed", to: "2093", amount: "1200" }[v.field]) await key(k); continue; }
    await key(v.there || v.at === "desk" ? "Enter" : "Tab"); await sleep(v.there ? 700 : 60);
  }
  console.log(...problems); if (problems.length) process.exitCode = 1;
}
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async (kit) => {
    const { send, run, open, problems } = kit; await send("Emulation.setDeviceMetricsOverride", { width: 1024, height: 814, deviceScaleFactor: 1, mobile: false }); await open("/uplink-os/"); await run("document.fonts.ready.then(() => 1)");
    if (wanted[0] === "--play") return play(kit, sleep);
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      await open("/uplink-os/"); await run(`document.fonts.ready.then(() => { const M = DETOUR, { G, S, ui } = M; M.hold(); ${STATES[name]} })`); await run(`document.body.append(Object.assign(document.createElement("style"), { textContent: ".guide { display: none !important } .hint { box-shadow: none !important } * { animation: none !important }" })); 1`); await sleep(120);
      const box = await run("(() => { const r = document.getElementById('desk').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()"), shot = await send("Page.captureScreenshot", { format: "png", clip: { ...box, scale: 1 } });
      fs.writeFileSync(path.join(out, name + ".png"), Buffer.from(shot.data, "base64")); console.log(name, ...problems.splice(0));
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
