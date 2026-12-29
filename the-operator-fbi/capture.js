"use strict";
/* Captures of PLUMBLINE in the states of the frames, and a whole visit by keyboard.
     node the-operator-fbi/capture.js <out-dir> [state ...]
     node the-operator-fbi/capture.js <out-dir> --play [width]    real time; does only what the desk says next */
const fs = require("node:fs"), path = require("node:path"), [out = "captures", ...wanted] = process.argv.slice(2);
/* K: the case far enough, with nothing waiting. */
const K = `const P = PLUMBLINE, S = P.S, C = P.case; P.hold(); P.enter(); P.step(9e4); S.tip = false; C.landed = true; C.queue = []; S.ring = S.choice = S.typing = S.sending = null; S.met = new Set(["f", "t"]); S.on = "f"; const said = (f, t = []) => { S.said = { f, t }; }, m = (kind, text) => ({ kind, text }), done = (...w) => { for (const x of w) P.raise(x); P.show(S.view || "f"); P.draw(); };
  const card = (db, key) => { const w = P.open("db", db); P.find(w, key); P.step(1000); return w; };`;
const TALK = `[m("me", "What do you have, officer?"), m("f", "There is a van by the ferry slip. Engine running, door open."), m("f", "Nobody in it."), m("f", "The tea in the flask is still warm."), m("f", "Her reading glasses are on the seat, with her name in them."), m("me", "Dorothea VANCE?"), m("f", "The same. Is she all right?"), m("f", "I knocked at Kiln Lane on the way. The cat is in, she is not."), m("f", "The neighbour saw her leave before six, with a bag of papers under her arm."), m("f", "Ask ROLLCALL.")]`;
const STATES = {
  s0: `P.hold(); P.step(9000);`.replaceAll("P.", "PLUMBLINE."),
  boot: `PLUMBLINE.S; 1`,
  s1: `${K} said(${TALK}); S.typing = "f"; S.choice = { me: [["ROLLCALL says she is dead."]] }; const b = P.open("db", "people"), a = card("people", "Dorothea Vance"); const c = P.open("db", "people"); c.text = "DOROTHEA VANCE"; c.x = 76; c.y = 212; a.x = 832; a.y = 323; c.el.querySelector("input").value = c.text; done(c, a); S.choice = { me: [["ROLLCALL says she is dead."]] }; P.draw();`,
  s1_denied: `${K} C.goal = 0; said(${TALK}.slice(1).concat(m("me", "I will ask."), m("send", "Landing"))); const a = P.open("file", "Van"), b = P.open("file", "Pier"), c = card("people", "Amos Tredwell"); a.x = 168; a.y = 292; b.x = 618; b.y = 152; c.x = 832; c.y = 512; done(a, b, c);`,
  s1b: `${K} C.goal = 1; said(${TALK}); const a = P.open("file", "Van"), v = card("vans", "GL 4180"), c = card("people", "Dorothea Vance"); a.x = 60; a.y = 116; v.x = 258; v.y = 445; c.x = 814; c.y = 126; done(a, v, c); P.startLink(); S.link.pick = c.el.querySelector('[data-row="home"] .fact'); S.link.busy = true; S.link.pick.classList.add("picked"); P.wires(true);`,
  s2: `${K} S.met = new Set(["t"]); S.talk = false; const w = P.open("db", "vans"), f = P.open("folder", "Cases/Landing"), n = P.open("notepad"), k = P.open("calculator"), t = P.open("terminal"); w.x = 328; w.y = 484; f.x = 432; f.y = 61; n.x = 1406; n.y = 558; k.x = 1230; k.y = 112; for (const q of "612/7=") k.el.querySelector('[data-key="' + q + '"]').click(); t.el.querySelector("pre").textContent = "\\n\\n\\n"; const go = (l) => { t.el.querySelector("#cmd").value = l; t.el.querySelector("form").requestSubmit(); }; go("ls"); t.el.querySelector("#cmd").value = "cd ./Documents"; w.el.querySelector("input").value = "GL 4180"; [w, f, k, n, t].forEach(P.raise); S.talk = false; P.draw(); document.getElementById("programs").click();`,
  call: `PLUMBLINE.hold(); PLUMBLINE.enter(); PLUMBLINE.step(800);`,
  look: `${K} S.talk = false; const w = P.open("db", "people"); w.x = 500; w.y = 90; P.place(w); P.find(w, "Dorothea Vance"); P.step(200);`,
  files: `${K} C.goal = 2; S.talk = false; const a = P.open("file", "Letter"), b = P.open("file", "Pier"), f = P.open("folder", "Cases/Landing"); a.x = 171; a.y = 189; b.x = 1094; b.y = 148; f.x = 1181; f.y = 608; [a, b, f].forEach(P.raise); S.talk = false; P.draw(); [a, b, f].forEach(P.place);`,
  join: `${K} C.goal = 1; P.show("f"); const c = card("people", "Dorothea Vance"); S.talk = innerWidth > 900; P.draw(); P.startLink(); c.el.querySelector('[data-row="death"] .fact').click(); P.step(600);`,
  wrong: `${K} C.goal = 1; P.show("f"); const c = card("people", "Dorothea Vance"); S.talk = innerWidth > 900; P.draw(); P.startLink(); c.el.querySelector('.full').click(); P.step(600);`,
  page: `${K} C.goal = 4; S.talk = false; S.tip = true; P.open("file", "Letter");`,
  first: `${K.replace("P.step(9e4);", "")} 1`,
  end: `${K} C.links = [["Who owns the van?", "The van belongs to Dorothea VANCE."]]; C.over = true; S.done = true; P.open("end"); done();`,
};
async function play({ run, send, problems }, sleep, width) {
  const t0 = Date.now(); let keys = 0, last = "", shots = 0, tab = false;
  const key = async (k, code) => { keys++; const p = { key: k, code: k, windowsVirtualKeyCode: { Enter: 13, Tab: 9 }[k] || code || k.toUpperCase().charCodeAt(0), text: k === "Enter" ? "\r" : k.length === 1 ? k : undefined }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
  const see = () => run(`(() => { const g = PLUMBLINE.guide(), e = document.activeElement; return { text: g.text, idle: !!g.idle || !PLUMBLINE.idle(), there: g.el === e, input: g.el.tagName === "INPUT", at: (e.id || e.dataset.fact || e.textContent.trim().slice(0, 30) || e.tagName), done: PLUMBLINE.S.done, goal: PLUMBLINE.case.question?.ask || "", body: e === document.body }; })()`);
  for (let i = 0; i < 3000; i++) {
    const v = await see(); if (v.body && !tab) { /* Tab may leave the page after the last button */ console.log("FOCUS LOST at", v.text); process.exitCode = 1; }
    if (v.done) { console.log(`case closed: ${keys} keys, ${Math.round((Date.now() - t0) / 1000)} s`); break; }
    const line = `${v.goal} | ${v.text}`; if (line !== last) { last = line; console.log(line, "| focus:", v.at); fs.writeFileSync(path.join(out, `play${width}_${String(++shots).padStart(2, "0")}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64")); }
    if (v.idle) { tab = false; await sleep(150); continue; }
    if (v.there && v.input) { for (const c of /Write (.+?) and/.exec(v.text)[1]) await key(c); await key("Enter"); await sleep(150); continue; }
    tab = !v.there; await key(v.there ? "Enter" : "Tab"); await sleep(v.there ? 250 : 40);
  }
  console.log(...problems); if (problems.length) process.exitCode = 1;
}
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async (kit) => {
    const { send, run, open, problems } = kit, size = (width, height) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 });
    if (wanted[0] === "--play") { const w = +wanted[1] || 1440; await size(w, w < 700 ? 740 : 900); await open("/the-operator-fbi/"); return play(kit, sleep, w); }
    const narrow = wanted[0] === "--narrow" && wanted.shift(), bar = 45; await size(...(narrow ? [360, 740] : [1920, 1080 + bar]));
    for (const name of wanted.length ? wanted : Object.keys(STATES)) {
      await open("/the-operator-fbi/"); await run("document.fonts.ready.then(() => 1)"); if (name === "boot") await sleep(1300); await run(`(() => { ${STATES[name]} })()`); await run(`document.body.append(Object.assign(document.createElement("style"), { textContent: "* { animation-play-state: paused !important } #desk .next { box-shadow: none !important } :focus-visible { outline: 0 !important }" })); 1`); await sleep(150);
      const shot = await send("Page.captureScreenshot", { format: "png", ...(narrow ? {} : { clip: { x: 0, y: bar, width: 1920, height: 1080, scale: 1 } }) });
      fs.writeFileSync(path.join(out, name + ".png"), Buffer.from(shot.data, "base64")); console.log(name, ...problems.splice(0));
    }
  });
})().catch((e) => { console.error(e); process.exit(1); });
