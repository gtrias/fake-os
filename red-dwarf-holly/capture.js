"use strict";
/* Captures, comparisons with the stills, the sheet of ready poses, and real runs by keyboard and touch.
   node red-dwarf-holly/capture.js <out-dir> [state ... | --compare | --cells | --run]   one headless Chrome at a time */
const fs = require("node:fs"), path = require("node:path");
const [, , out, ...wanted] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [state ... | --compare | --cells | --run]"); process.exit(2); }
const REFS = path.join(__dirname, "../refs/red-dwarf-holly"), C = "const C = CAPARRUT; C.freeze(3); C.finish();", settle = "for (let i = 0; i < 40; i++) C.step(.1);";
const WWW = "Red Dwarf, still from reddwarf.co.uk", FACE_POSE = "{ yaw: .06, open: .3, wide: .8, smile: .9, y: -.04 }";

/* state: [script, element, still, its part [x, y, w, h], credit, straighten] */
const STATES = {
  "1_monitor": [`${C} C.pose_(${FACE_POSE}, 'flat');`, "#set", "of_hunting_3.jpg", [0, 0, 300, 245], `${WWW}: the face in the monitor of the set`],
  "2_plain": [`${C} C.pose_({ yaw: .04, open: .25, wide: .6, smile: .5, browL: .5, browR: .5, y: -.02 }, 'plain');`, "#glass", "wp_face.jpg", [0, 0, 150, 134], "Red Dwarf, still from Wikipedia: the face on black"],
  "3_grey_edge": [`${C} C.pose_({ yaw: .1, open: .4, y: -.04 }, 'edge');`, "#glass", "of_hunting_1.jpg", [0, 0, 176, 134], `${WWW}: soft grey edge`],
  "4_ring": [`${C} C.pose_({ near: .85, roll: -.22, yaw: -.12, gazeX: -.2 }, 'ring');`, "#set", "of_ring.jpg", [0, 0, 500, 400], `${WWW}: the face in a lens; corners and lines were added by that site`],
  "5_window": [`${C} C.open('window'); C.step(.04);`, "#sky", "of_hunting_4.jpg", [0, 0, 300, 219], `${WWW}: blue head over stars`],
  "6_bridge": [`${C} C.open('bridge'); ${settle}`, "#deck", "of_sets_2.jpg", [0, 0, 270, 180], `${WWW}: the bridge set`],
  "7_console": [`${C} C.open('console');`, "#keys", "stc_console.jpg", [0, 62, 215, 72], "Red Dwarf, still from starringthecomputer.com: console, put straight below", true],
  "8_bars": [`${C} for (let i = 0; i < 3; i++) { C.send('you idiot'); C.finish(); } C.step(.04);`, "#glass", "of_sets_4_bunks.jpg", [143, 55, 30, 22], `${WWW}: wall monitor on the set`],
  "9_blue": [`${C} C.pose_({ yaw: .1, open: .3, y: -.04 }, 'blue');`, "#set"],
  "10_window_end": [`${C} for (const q of ['describe it', 'turn', 'wink']) { C.send(q); C.finish(); } C.open('window'); ${settle}`, "#window"],
};

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs");
  fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    let failed = 0; const ok = (good, what) => { console.log((good ? "ok   " : "FAIL ") + what); if (!good) failed++; };
    const page = async (width, height, { reduce = false, plain = false } = {}) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 }); await send("Emulation.setTouchEmulationEnabled", { enabled: width < 700 });
      const hook = plain && (await send("Page.addScriptToEvaluateOnNewDocument", { source: "{ const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k === 'webgl' ? null : g.call(this, k, ...a); }; }" })).identifier;
      await open("/red-dwarf-holly/"); await run("document.fonts.load('20px Teletext').then(() => 1)"); await sleep(250); if (hook) await send("Page.removeScriptToEvaluateOnNewDocument", { identifier: hook });
    };
    const save = async (file, clip) => { const s = await send("Page.captureScreenshot", { format: "png", ...(clip && { captureBeyondViewport: true, clip: { ...clip, scale: 1 } }) }); fs.writeFileSync(path.join(out, file), Buffer.from(s.data, "base64")); };
    const box = (s) => run(`(() => { const r = document.querySelector(${JSON.stringify(s)}).getBoundingClientRect(); return { x: Math.max(0, r.x), y: r.y + scrollY, width: Math.min(innerWidth, r.width), height: r.height }; })()`);

    const compare = wanted.includes("--compare"), list = wanted.filter((w) => !w.startsWith("--"));
    for (const [name, [script, element, still, part, credit, straight]] of Object.entries(STATES)) {
      if (wanted.length && !compare && !list.includes(name)) continue; if (compare && (!still || (list.length && !list.includes(name)))) continue;
      await page(element === "#sky" ? 900 : 1440, element === "#sky" ? 1052 : 1100); await run(`{ document.activeElement.blur(); ${script} }`); await sleep(400); const b = await box(element); if (straight) b.width = b.width / 2; await save(`cap_${name}.png`, b); console.log(name);
      if (!compare) continue;
      const data = (file, type) => `data:image/${type};base64,${fs.readFileSync(file).toString("base64")}`, [x, y, w, h] = part, W = 760, k = W / w, H = Math.round(h * k), img = `<img style="position:absolute;transform-origin:0 0;transform:translate(${-x * k}px,${-y * k}px) scale(${k})" src="${data(path.join(REFS, still), "jpeg")}">`;
      const frame = `<div style="width:${W}px;height:${H}px;overflow:hidden;position:relative">${img}</div>${straight ? `<div style="width:${W}px;height:${Math.round(H * 1.5)}px;overflow:hidden;position:relative;margin-top:10px"><div style="position:absolute;transform-origin:0 0;transform:matrix(1,0,-.2,1.5,30,0)"><div style="width:${W}px;height:${H}px;overflow:hidden;position:relative">${img}</div></div></div>` : ""}`;
      const html = `<body style="margin:0;background:#15181b;color:#dfe5e8;font:16px sans-serif;display:flex;align-items:flex-start;gap:16px;padding:16px;width:1536px"><figure style="margin:0">${frame}<figcaption style="padding-top:8px;width:${W}px">${credit}</figcaption></figure><figure style="margin:0"><img style="width:${W}px;display:block" src="${data(path.join(out, `cap_${name}.png`), "png")}"><figcaption style="padding-top:8px">CAPARRUT, an invented face</figcaption></figure></body>`;
      await send("Page.navigate", { url: "about:blank" }); await sleep(200); await send("Emulation.setDeviceMetricsOverride", { width: 1568, height: 300, deviceScaleFactor: 1, mobile: false });
      await run(`document.open(); document.write(${JSON.stringify(html)}); document.close(); Promise.all([...document.images].map((i) => i.decode())).then(() => 1)`);
      const high = await run("Math.ceil(Math.max(...[...document.querySelectorAll('figcaption')].map((f) => f.getBoundingClientRect().bottom))) + 16"), s = await send("Page.captureScreenshot", { format: "jpeg", quality: 86, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1568, height: high, scale: 1 } });
      fs.mkdirSync(path.join(__dirname, "compare"), { recursive: true }); fs.writeFileSync(path.join(__dirname, "compare", `compare_${name}.jpg`), Buffer.from(s.data, "base64")); fs.unlinkSync(path.join(out, `cap_${name}.png`));
    }

    if (wanted.includes("--cells")) { // the ready poses, for a browser without WebGL
      await page(1440, 900); const url = await run("(() => { CAPARRUT.freeze(); const [w, h] = FACE.CELL, n = FACE.ACROSS, c = document.createElement('canvas'), f = FACE.create(); c.width = w * n; c.height = h * Math.ceil(FACE.CELLS.length / n); const g = c.getContext('2d'); FACE.CELLS.forEach((p, i) => g.drawImage(f.draw({ y: p.moon ? 0 : -.04, ...p }, p.moon ? 'moon' : 'plain', w, h), (i % n) * w, Math.floor(i / n) * h)); return c.toDataURL('image/webp', .72); })()");
      fs.writeFileSync(path.join(__dirname, "face.webp"), Buffer.from(url.split(",")[1], "base64")); console.log("face.webp");
    }

    if (wanted.includes("--run")) {
      const CODES = { Tab: 9, Enter: 13, Escape: 27, F1: 112, F2: 113, F3: 114, F4: 115 };
      const key = async (k, modifiers = 0) => { const p = { key: k, code: k, windowsVirtualKeyCode: CODES[k] ?? k.toUpperCase().charCodeAt(0), modifiers, ...(k === "Enter" ? { text: "\r" } : k.length === 1 ? { text: k } : {}) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); await sleep(60); };
      const type = async (t) => { await send("Input.insertText", { text: t }); await key("Enter"); };
      const tap = async (s) => { const p = await run(`(() => { const e = ${s.startsWith("text=") ? `[...document.querySelectorAll('button')].find((b) => b.checkVisibility() && b.textContent === ${JSON.stringify(s.slice(5))})` : `document.querySelector(${JSON.stringify(s)})`}; if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); return { x, y, w: r.width, h: r.height, free: e.contains(top) }; })()`); if (!p?.free || p.w < 44 || p.h < 43.5) ok(false, `can be touched: ${s} ${JSON.stringify(p)}`); if (!p) return; await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(120); };
      const until = async (e, ms = 60000) => { for (let t = 0; t < ms; t += 100) { if (await run(e)) return true; await sleep(100); } return false; }, done = () => until("CAPARRUT.done"), focus = () => run("document.activeElement.id || document.activeElement.textContent"), said = () => run("document.querySelector('#caption').textContent"), act = (a) => run(`CAPARRUT.mind.S.act === '${a}'`), narrow = async (t) => ok(await run("document.documentElement.scrollWidth <= innerWidth"), `${t}: no sideways scroll`);
      const home = "(() => { const m = CAPARRUT.mind; return m.passing() === m.S.home; })()";
      /* a fresh visit, no click */
      await page(1440, 900); ok(await focus() === "line", "fresh visit: the line has the focus"); await key("Tab"); ok(await run("!!document.activeElement.closest('main')"), `first Tab stays in the tribute (${await focus()})`);
      await page(1440, 900); ok(!await run("CAPARRUT.done"), "it speaks by itself"); await key("Enter"); ok(await run("CAPARRUT.done && location.pathname === '/red-dwarf-holly/'") && /comfortable/.test(await said()), "first Enter shows the rest of the greeting"); await key("Enter"); ok(await run("document.querySelector('#you').textContent") === "You: What moon?", "second Enter says the grey words");
      /* by keyboard, in real time for the first answer */
      ok(await done(), "an answer is spoken to its end"); await key("F2"); ok(await run("CAPARRUT.view === 'window'"), "F2 shows the window"); await save("run_1_window.png");
      for (const q of ["Turn the ship", "close your eyes", "wink"]) { await type(q); await key("Enter"); } ok(await run("CAPARRUT.mind.S.clues.length === 3"), "three orders, three clues"); await sleep(900); await save("run_2_window_glasses.png");
      await type("that is your reflection"); await sleep(1500); await save("run_3_silence.png"); await key("Enter"); ok(await act("lost"), "the accusation is accepted"); await type("what does home look like"); await key("Enter"); await key("F4");
      for (const k of ["moon", "suns", "world", "ring"]) { await run(`document.querySelector('[data-key="${k}"]').focus()`); await key("Enter"); await run("CAPARRUT.finish()"); } await save("run_4_console.png"); ok(await run("CAPARRUT.mind.S.checked.length === 3"), "the console answers by keyboard");
      await key("F3"); await run("document.querySelector('#start').focus()"); await key("Enter"); ok(await focus() === "stop", "START passes the focus to STOP"); await sleep(400); await save("run_5_bridge.png"); ok(await until(home), "home comes round"); await key("Enter"); await run("CAPARRUT.finish()"); ok(await act("log"), "Enter on STOP lands at home"); await save("run_6_log.png"); await type("the truth"); await run("CAPARRUT.finish()"); ok(await run("!document.querySelector('#report').hidden"), "the log is written"); await save("run_7_end.png");
      /* sound: a real voice is made, and it can be switched off */
      await run("document.querySelector('#sound').click()"); await type("sing me a song"); await sleep(700); ok(await run("document.querySelector('#sound').getAttribute('aria-pressed') === 'true'"), "sound on, with speech"); await run("document.querySelector('#sound').click()");
      /* a phone, by touch, with less motion */
      await page(360, 740, { reduce: true }); await narrow("phone"); await until("CAPARRUT.done"); await save("phone_1.png"); const still = await run("document.querySelector('#glass').toDataURL()"); await sleep(600); ok(still === await run("document.querySelector('#glass').toDataURL()"), "less motion: the face is still at rest");
      for (const q of ["What moon?", "Describe it.", "Turn the ship.", "Wink.", "That is your reflection.", "What does home look like?", "Show me the console."]) { ok(await until(`CAPARRUT.done && [...document.querySelectorAll('#chips button')].some((b) => b.textContent === ${JSON.stringify(q)})`, 20000), `phone: "${q}" is offered`); await tap(`text=${q}`); }
      await done(); for (const k of ["suns", "world", "ring"]) { await tap(`[data-key="${k}"]`); await done(); } await narrow("phone console"); await run("scrollTo(0, 0)"); await save("phone_2_console.png"); await tap("text=Take me to the bridge."); await done(); await tap("#start"); await run("scrollTo(0, 0)"); await sleep(300); await save("phone_3_bridge.png"); await until(home); await tap("#stop"); ok(await until("CAPARRUT.mind.S.act === 'log'", 5000), "phone: STOP lands at home"); await done(); await tap("text=Nothing happened."); await done(); await tap("#again"); ok(await act("moon"), "another watch"); await narrow("phone end");
      for (const [v, n] of [["window", "phone_4_window.png"]]) { await run(`CAPARRUT.finish(); CAPARRUT.open('${v}')`); await sleep(300); await run("scrollTo(0, 0)"); await save(n); }
      /* no WebGL */
      await page(1440, 900, { plain: true }); await sleep(500); await run("CAPARRUT.finish()"); await run("CAPARRUT.send('close your eyes')"); await sleep(700); await save("plain_1.png"); ok(await run("(() => { const c = document.querySelector('#glass'), d = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data; return d[0] > 40; })()"), "without WebGL there is a face too"); await run("CAPARRUT.finish(); CAPARRUT.open('window')"); await sleep(300); await save("plain_2.png");
      ok(!problems.length, `no console errors ${problems.join(" | ")}`); console.log(failed ? `${failed} failed` : "all passed"); process.exitCode = failed ? 1 : 0;
    }
  });
})();
