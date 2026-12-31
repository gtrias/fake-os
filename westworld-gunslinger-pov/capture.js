"use strict";
/* Captures, comparisons with the stills, and real visits in headless Chrome.
   node westworld-gunslinger-pov/capture.js <out-dir> [state … | --compare | --visit]   one browser at a time */
const fs = require("node:fs"), path = require("node:path"), here = __dirname, REFS = path.join(here, "../refs/westworld-gunslinger-pov");
const [, , out, ...wanted] = process.argv; if (!out) { console.error("usage: node westworld-gunslinger-pov/capture.js <out-dir> [state … | --compare | --visit]"); process.exit(2); }
/* A state: script, element, the still it is put beside, and what the still shows. */
const PUT = "const C = EMBER, S = C.S, R = C.R; ", AT = (x, z, head, pitch, zoom, more = "") => `${PUT} R.free(S); S.path = null; Object.assign(S, { x: ${x}, z: ${z}, head: ${head}, pitch: ${pitch}, zoom: ${zoom} }); ${more} C.paint(); C.write();`;
const STATES = {
  "1_colour": [AT(2, 20.5, .06, .015, 1), "#eye", "fg_Western_48.jpg", "the picture in full colour"],
  "2_infrared": [AT(29.4, -33.7, -.02, -.2, 1, "S.sight = 'heat'; S.clock = 1290; C.tick(4); Object.assign(S.by.berta, { state: 'greet', until: 1e9, seed: 121, x: 30, z: -30, yaw: 3 });"), "#eye", "fg_Western_58.jpg", "the infrared picture"],
  "3_desk": [`${PUT} C.look("roundabout"); C.show("desk"); document.getElementById("near").click();`, "#desk", "fg_Western_32.jpg", "the control room"],
  hill_heat: [AT(2, 20.5, .06, .015, 1, "S.sight = 'heat';"), "#eye"],
  roundabout: [AT(1, -9.5, 0, .02, 1), "#eye"], roundabout_heat: [AT(1, -9.5, 0, .02, 1, "S.sight = 'heat';"), "#eye"],
  theatre: [AT(23.4, 4, -1.57, -.06, 1), "#eye"], theatre_heat: [AT(23.4, 4, -1.57, -.06, 1, "S.sight = 'heat';"), "#eye"],
  glass: [AT(-21.8, -1.4, 0, -.05, 1, "S.clock = 1290;"), "#eye"], glass_heat: [AT(-21.8, -1.4, 0, -.05, 1, "S.sight = 'heat';"), "#eye"],
  fire: [AT(17.4, -17.2, 2.25, -.06, 1, "S.clock = 1290;"), "#eye"], fire_heat: [AT(17.4, -17.2, 2.25, -.06, 1, "S.clock = 1290; S.sight = 'heat';"), "#eye"],
  stove: [AT(8.2, -9.6, 2.65, -.06, 1), "#eye"], stove_heat: [AT(8.2, -9.6, 2.65, -.06, 1, "S.sight = 'heat';"), "#eye"], ponies: [AT(-17, -10.4, 3.1, -.08, 1), "#eye"], ponies_heat: [AT(-17, -10.4, 3.1, -.08, 1, "S.sight = 'heat';"), "#eye"],
  gate: [AT(0, -27.5, 3.14, 0, 1, "S.clock = 1300;"), "#eye"], park: [AT(0, -34, 0, .03, 1), "#eye"], near: [`${PUT} C.show("desk"); C.look("theatre");`, "#stage"],
};

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (width, height, { touch = false, reduce = false } = {}) => {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await send("Emulation.setFocusEmulationEnabled", { enabled: true });
      await open("/westworld-gunslinger-pov/"); await sleep(500);
    };
    const save = async (file, clip, more = { format: "png" }) => { const s = await send("Page.captureScreenshot", { ...more, ...(clip && { captureBeyondViewport: true, clip: { ...clip, scale: 1 } }) }); fs.writeFileSync(file, Buffer.from(s.data, "base64")); };
    const compare = wanted.includes("--compare"), names = wanted.filter((w) => !w.startsWith("--"));
    if (!wanted.includes("--visit")) for (const [name, [script, element, still, what]] of Object.entries(STATES)) {
      if (names.length ? !names.includes(name) : compare && !still) continue;
      /* The page's own time stands still: the picture is the one of the state. */
      await page(Number(process.env.WIDE) || 1920, 1080); await run(`{ window.requestAnimationFrame = () => 0; } new Promise((r) => setTimeout(r, 80))`); await run(`{ ${script} }`); await sleep(name.includes("desk") || name === "near" ? 1200 : 150);
      if (element !== "#eye") await run("for (let i = 0; i < 6; i++) EMBER.monitors(i)");
      const box = await run(`(() => { const r = document.querySelector(${JSON.stringify(element)}).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`), file = path.join(out, `cap_${name}.png`);
      if (element === "#eye") fs.writeFileSync(file, Buffer.from((await run("EMBER.paint(), document.getElementById('eye').toDataURL('image/png')")).split(",")[1], "base64")); else await save(file, box); console.log(name);
      if (!compare) continue;
      const data = (f, type) => `data:image/${type};base64,${fs.readFileSync(f).toString("base64")}`, fig = (src, text) => `<figure style="margin:0"><img style="display:block;width:1160px" src="${src}"><figcaption style="padding:6px 0 12px">${text}</figcaption></figure>`;
      const html = `<body style="margin:0;padding:16px;width:1160px;background:#15181b;color:#dfe5e8;font:16px sans-serif">${fig(data(path.join(REFS, still), "jpeg"), `Westworld (1973), still from film-grab.com: ${what}`)}${fig(data(file, "png"), "EMBER, a place and people of its own")}</body>`;
      await send("Page.navigate", { url: "about:blank" }); await sleep(200); await send("Emulation.setDeviceMetricsOverride", { width: 1192, height: 400, deviceScaleFactor: 1, mobile: false });
      await run(`document.open(); document.write(${JSON.stringify(html)}); document.close(); Promise.all([...document.images].map((i) => i.decode())).then(() => 1)`); const height = await run("document.body.scrollHeight");
      fs.mkdirSync(path.join(here, "compare"), { recursive: true }); await save(path.join(here, "compare", `compare_${name}.jpg`), { x: 0, y: 0, width: 1192, height }, { format: "jpeg", quality: 88 });
    }
    if (wanted.includes("--visit")) {
      let bad = 0; const want = (ok, what, seen = "") => { console.log(`${ok ? "ok  " : "FAIL"} ${what} ${ok ? "" : JSON.stringify(seen)}`); if (!ok) bad++; };
      const key = async (k) => { const code = { Enter: 13, Tab: 9, Escape: 27, F1: 112, F2: 113 }[k] ?? k.toUpperCase().charCodeAt(0), text = k === "Enter" ? "\r" : k.length === 1 ? k : undefined; for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, windowsVirtualKeyCode: code, ...(type === "keyDown" && { text }) }); await sleep(120); };
      const focus = () => run("[document.activeElement.id || document.activeElement.dataset.name || '', !!document.activeElement.closest('.site-bar')].join()"), settle = () => run("(() => { for (let i = 0; i < 900 && (EMBER.S.path || EMBER.S.looking !== null || EMBER.S.phase === 'wait'); i++) EMBER.tick(.1); })()");
      const tap = async (sel, touch) => { const [x, y, hit, h] = await run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y); return [x, y, e === t || e.contains(t), r.height]; })()`); want(hit && h >= 40, `${sel} can be pressed`, [x, y, hit, h]); if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x, y }); await sleep(200); };
      await page(1440, 900); await sleep(1500); await save(path.join(out, "page_1440.png")); want(await focus() === "act,false", "a fresh page has the focus on the big key", await focus()); await key("Tab"); want(await focus() === "visitor,false", "the first Tab stays in the tribute", await focus());
      await page(1440, 900); await key("Enter"); want(await run("EMBER.S.target") === "remei", "the first Enter looks for someone"); const b = await run("(() => { EMBER.paint(); const b = EMBER.eye.blocks(); return [b.wide, b.tall]; })()"); want(b.join() === "93,33", "93 by 33 blocks", b);
      for (let i = 0; i < 90 && await run("EMBER.S.phase") === "round"; i++) { await key("Enter"); await settle(); const n = await run("(() => { const T = EMBER.R.target(EMBER.S); return T && Object.keys(EMBER.S.book[T.id].looks).length ? 1 + EMBER.R.KINDS.indexOf(T.kind) : 0; })()"); if (n) await key(String(n)); }
      want(await run("EMBER.S.found.length") === 5, "all five found by keyboard"); await key("Enter"); await settle(); for (let i = 0; i < 9; i++) await run("EMBER.tick(10)"); await sleep(300); await key("Enter"); want(await run("!document.getElementById('book').hidden"), "the round ends with the book"); await save(path.join(out, "page_book.png"));
      await page(360, 740, { touch: true, reduce: true }); await sleep(900); await save(path.join(out, "page_360.png")); want(await run("document.documentElement.scrollWidth") <= 360, "360 px: no sideways scroll"); await tap("#act", true); await tap("#act", true); await settle(); await tap('[data-sight="heat"]', true); await tap("#act", true); await settle(); await sleep(700); await run("scrollTo(0, 0)"); await save(path.join(out, "page_360_heat.png")); await tap('[data-name="visitor"]', true); want(await run("EMBER.S.found.length") === 1, "360 px, touch, less motion: the first visitor is found"); await tap("#tab-desk", true); await sleep(1800); await save(path.join(out, "page_360_desk.png")); want(await run("document.documentElement.scrollWidth") <= 360, "360 px desk: no sideways scroll"); if (bad) process.exitCode = 1;
    }
    if (problems.length) { console.log(problems); process.exitCode = 1; } else console.log("no console errors, no requests to other hosts");
  });
})();
