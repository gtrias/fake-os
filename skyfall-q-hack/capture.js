"use strict";
/* Captures, comparisons and real runs by keyboard and by touch, in one headless Chrome.
   node skyfall-q-hack/capture.js <out-dir> [state ... | --compare | --run] */
const fs = require("node:fs"), path = require("node:path");
const [, , out, ...wanted] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [state ... | --compare | --run]"); process.exit(2); }

/* state: [script, element that is captured, frame, part of the frame, caption] */
const M = "const M = MADEIXA; M.freeze(12);", wall = "#screen", REFS = path.join(__dirname, "../refs/skyfall-q-hack");
const STATES = {
  "1_red_net": [`${M} M.camera('wall', false); M.pose({ level: 2, phase: 'solve', t: 6, form: 8, picks: 'all' });`, wall, "sy_wall_red.jpg", [447, 37, 1171, 617], "the wall, red net"],
  "2_room": [`${M} M.camera('room', false); M.pose({ level: 2, phase: 'solve', t: 6, form: 8 });`, "#stage", "sy_wall_red.jpg", [0, 0, 1920, 800], "the wall and the side monitors"],
  "3_room_rings": [`${M} M.camera('room', false); M.pose({ phase: 'rings' });`, "#stage", "pp_q-bond.jpg", [0, 0, 1440, 608], "the room, file closed"],
  "4_rings": [`${M} M.camera('wall', false); M.pose({ phase: 'rings' });`, wall, "pp_walls-2015.jpg", [720, 6, 713, 297], "rings"],
  "5_white_ball": [`${M} M.camera('wall', false); M.pose({ form: 0 });`, wall, "pp_obfuscation.jpg", [60, 310, 400, 270], "white net, ball"],
  "6_white_bloom": [`${M} M.camera('wall', false); M.pose({ form: 1 });`, wall, "pp_obfuscation.jpg", [60, 10, 400, 290], "white net, bloom"],
  "7_white_comb": [`${M} M.camera('wall', false); M.pose({ form: 7 });`, wall, "pp_obfuscation.jpg", [480, 620, 450, 220], "white net, wide form"],
  "8_triangles": [`${M} M.camera('wall', false); M.pose({ level: 1, phase: 'solve', t: 11, form: 8 });`, wall, "pp_boards1.jpg", [40, 318, 358, 203], "transport lines and triangles; storyboard"],
  "9_city": [`${M} M.camera('wall', false); M.pose({ level: 1, phase: 'map', t: 13.4, form: 8 });`, wall, "pp_boards1.jpg", [40, 776, 358, 203], "city; storyboard"],
  "10_laptop": [`${M} M.open('laptop'); M.paint();`, "#laptop .fit", "pp_maps.jpg", [68, 0, 595, 299], "the laptop"],
  "11_laptop_near": [`${M} for (const [, n] of TRACE.CHAIN.slice(1)) M.trace.choose(n); M.open('laptop'); M.paint();`, "#laptop .fit", "pp_maps.jpg", [720, 300, 720, 300], "the laptop, near"],
  "12_tunnels": [`${M} M.open('tunnels'); Object.assign(M.tunnels.S, { x: -20, z: 40 }); M.paint();`, "#tunnels .fit", "pp_maps.jpg", [0, 300, 720, 300], "tunnels"],
  "13_coast": [`${M} for (let i = 0; i < 3; i++) M.coast.watch(M.coast.right()); M.open('coast'); M.paint();`, "#coast .fit", "pp_maps.jpg", [720, 0, 720, 299], "the coast"],
  "14_monitor_above": [`${M} M.pose({ level: 2, phase: 'solve', t: 6, form: 8 }); M.camera('above', false); M.paint();`, '[data-mon="above"] canvas', "sy_wall_red.jpg", [0, 18, 378, 276], "side monitor, from above"],
  "15_monitor_pieces": [`${M} M.pose({}); M.camera('pieces', false); M.paint();`, '[data-mon="pieces"] canvas', "pp_q-bond.jpg", [38, 218, 284, 168], "side monitor, pieces"],
  "16_monitor_side": [`${M} M.pose({ level: 2, phase: 'solve', t: 6, form: 8 }); M.camera('side', false); M.paint();`, '[data-mon="side"] canvas', "sy_wall_red.jpg", [1690, 20, 230, 274], "side monitor, from the side"],
  "17_monitor_control": [`${M} M.pose({}); M.camera('control', false); M.paint();`, '[data-mon="control"] canvas', "pp_q-bond.jpg", [1106, 218, 288, 168], "side monitor, control"],
  "18_end": [`${M} M.camera('wall', false); M.pose({ level: 2, phase: 'end', t: 16.4, form: 8 });`, wall],
};
const TITLES = { sy: "Skyfall (2012), image of Shaun Yue", pp: "Skyfall (2012), image from Pushing Pixels" };

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs");
  fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    let failed = 0; const ok = (good, what) => { console.log((good ? "ok   " : "FAIL ") + what); if (!good) failed++; };
    const blank = async () => { await send("Page.navigate", { url: "about:blank" }); for (let i = 0; i < 100 && await run("location.href !== 'about:blank'").catch(() => true); i++) await sleep(50); };
    const page = async (width, height, reduce = false) => { await blank(); await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 700 }); await send("Emulation.setTouchEmulationEnabled", { enabled: width < 700 }); await open("/skyfall-q-hack/"); for (let i = 0; i < 200 && !(await run("!!window.MADEIXA").catch(() => false)); i++) await sleep(50); await run("document.fonts.ready.then(() => 1)"); await sleep(300); };
    const save = async (file, clip) => { const s = await send("Page.captureScreenshot", { format: "png", ...(clip && { captureBeyondViewport: true, clip: { ...clip, scale: 1 } }) }); fs.writeFileSync(path.join(out, file), Buffer.from(s.data, "base64")); };
    const box = (s) => run(`(() => { const r = document.querySelector(${JSON.stringify(s)}).getBoundingClientRect(); return { x: Math.max(0, r.x), y: Math.max(0, r.y + scrollY), width: Math.min(innerWidth, r.width), height: r.height }; })()`);
    const compare = wanted.includes("--compare"), list = wanted.filter((w) => !w.startsWith("--"));
    for (const [name, [script, element, frame, part, caption]] of Object.entries(STATES)) {
      if (!(list.includes(name) || (!list.length && (compare || !wanted.length)))) continue; if (compare && !frame) continue;
      await page(1440, 900); await run(`{ ${script} document.activeElement.blur(); }`); await sleep(150); await run("MADEIXA.paint(0); new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))).then(() => 1)"); await sleep(250); await save(`cap_${name}.png`, await box(element)); console.log(name);
      if (compare) {
        const data = (file, type) => `data:image/${type};base64,${fs.readFileSync(file).toString("base64")}`, [x, y, w, h] = part, W = 900, H = Math.round(W * h / w), size = /2015|q-bond|bond/.test(frame) ? 1440 : frame.startsWith("sy") ? 1920 : 1440;
        const html = `<body style="margin:0;background:#15181b;color:#dfe5e8;font:16px sans-serif;display:flex;align-items:flex-start;gap:16px;padding:16px;width:1816px"><figure style="margin:0"><div style="width:${W}px;height:${H}px;overflow:hidden;position:relative"><img style="position:absolute;width:${size * W / w}px;left:${-x * W / w}px;top:${-y * W / w}px" src="${data(path.join(REFS, frame), "jpeg")}"></div><figcaption style="padding-top:8px">${TITLES[frame.slice(0, 2)]}: ${caption}</figcaption></figure><figure style="margin:0"><img style="width:${W}px;display:block" src="${data(path.join(out, `cap_${name}.png`), "png")}"><figcaption style="padding-top:8px">MADEIXA, 1440 x 900</figcaption></figure></body>`;
        await blank(); await send("Emulation.setDeviceMetricsOverride", { width: 1848, height: 300, deviceScaleFactor: 1, mobile: false }); await run(`document.open(); document.write(${JSON.stringify(html)}); document.close(); Promise.all([...document.images].map((i) => i.decode())).then(() => 1)`);
        const high = await run("Math.ceil(Math.max(...[...document.querySelectorAll('figcaption')].map((f) => f.getBoundingClientRect().bottom))) + 16"), s = await send("Page.captureScreenshot", { format: "jpeg", quality: 84, captureBeyondViewport: true, clip: { x: 0, y: 0, width: 1848, height: high, scale: 1 } }); fs.writeFileSync(path.join(__dirname, "compare", `compare_${name}.jpg`), Buffer.from(s.data, "base64")); fs.unlinkSync(path.join(out, `cap_${name}.png`));
      }
    }
    if (wanted.includes("--run")) {
      const CODES = { Tab: 9, Enter: 13, Escape: 27, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
      const key = async (k, modifiers = 0) => { const p = { key: k, code: k.length === 1 ? (/\d/.test(k) ? "Digit" : "Key") + k.toUpperCase() : k, windowsVirtualKeyCode: CODES[k] ?? k.toUpperCase().charCodeAt(0), modifiers, ...(k.length === 1 || k === "Enter" ? { text: k === "Enter" ? "\r" : k } : {}) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
      const tap = async (s) => { const p = await run(`(() => { const e = document.querySelector(${JSON.stringify(s)}); if (!e) return null; let r = e.getBoundingClientRect(); e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); return { x, y, w: r.width, h: r.height, free: !!top && (e.contains(top) || top.contains(e)) }; })()`); if (!p?.free) { ok(false, `reachable: ${s} ${JSON.stringify(p)}`); return p; } if (await run("innerWidth < 700")) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x: p.x, y: p.y }); await sleep(60); return p; };
      const until = async (e, ms = 40000) => { for (let t = 0; t < ms; t += 100) { if (await run(e)) return true; await sleep(100); } return false; }, phase = (p) => `MADEIXA.S.phase === '${p}'`, focus = () => run("document.activeElement.id || document.activeElement.dataset.at || document.activeElement.textContent"), wide = async (tag) => ok(await run("document.documentElement.scrollWidth <= innerWidth"), `${tag}: no sideways scroll`);
      /* from a fresh visit, without a click */
      await page(1440, 900); ok(await run("document.activeElement.id === 'touch'"), "fresh visit: the net has the focus"); await key("Tab"); ok(await run("!!document.activeElement.closest('#stage')"), `first Tab stays in the tribute (${(await run("document.activeElement.className")) || await focus()})`);
      await page(1440, 900); await save("run_1_room.png"); await key("Enter"); ok(await run(`${phase("white")} && location.pathname === '/skyfall-q-hack/' && document.activeElement.id === 'touch'`), "first Enter opens the file"); await sleep(1600); await save("run_2_white.png");
      const before = await run("[MADEIXA.S.form, JSON.stringify(MADEIXA.S.sheet.grid)].join()"); await key("Enter"); ok(before !== await run("[MADEIXA.S.form, JSON.stringify(MADEIXA.S.sheet.grid)].join()"), "Enter on the net changes its form and the pairs"); await sleep(700); await save("run_3_turning.png");
      /* what a visitor can see is enough: letters after F, the tracker table, the order of the columns */
      const read = `(() => { const shut = new Set([...document.querySelectorAll('#tracks tbody tr')].filter((t) => t.cells[2].textContent === 'SHUT').map((t) => +t.dataset.row)); return [...document.querySelectorAll('#pairs button')].filter((b) => /[G-Z]/.test(b.textContent)).map((b) => b.dataset.at.split(',').map(Number)).filter(([r]) => shut.has(r)).sort((a, b) => MADEIXA.S.level === 2 ? a[1] - b[1] : 0); })()`;
      for (let level = 0; level < 3; level++) {
        if (level) { await key("Enter"); await sleep(1200); } await key("Tab"); if (await run("document.activeElement.id") === "key") await key("Tab"); if (await run("document.activeElement.id") === "try") await key("Tab"); ok(await run("!!document.activeElement.closest('#pairs')"), `file ${level + 1}: Tab reaches the pairs`);
        for (const [r, c] of await run(read)) { for (let i = 0; i < 40; i++) { const [y, x] = (await run("document.activeElement.dataset.at")).split(",").map(Number); if (y === r && x === c) break; await key(y < r ? "ArrowDown" : y > r ? "ArrowUp" : x < c ? "ArrowRight" : "ArrowLeft"); } await key("Enter"); }
        await sleep(200); await save(`run_4_picked_${level + 1}.png`); await key("Tab", 8); await key("Enter"); ok(await until(phase("solve"), 1500), `file ${level + 1}: the key read from the screen fits (${await run("MADEIXA.S.found.at(-1)")})`);
        if (!level) for (const [t, n] of [[1.6, "red"], [3.6, "flat"], [6.2, "still"], [8.4, "tubes"]]) { await until(`MADEIXA.S.t > ${t}`); await save(`run_5_${n}.png`); }
        ok(await until(phase(level < 2 ? "map" : "end")), `file ${level + 1}: the net becomes the city`); await sleep(200); await save(`run_6_map_${level + 1}.png`); if (level < 2) { await tap("#act"); ok(await run(`${phase("rings")} && document.activeElement.id === 'touch'`), `file ${level + 2} waits, the net has the focus`); }
      }
      await key("Escape"); await sleep(1100); ok(await run("MADEIXA.at === 'room'"), "Esc steps back into the room"); await tap('[data-mon="control"]'); await sleep(1100); await save("run_7_control.png"); await key("Escape"); await sleep(1000);
      /* a wrong key, an open station, typing, hints */
      await page(1440, 900); await key("Enter"); await sleep(1100); for (const k of "wool") await key(k); ok(await run("document.querySelector('#key').value.toUpperCase() === 'WOOL'"), "letters go into the key from anywhere"); await key("Enter"); ok(await run(`${phase("white")} && /not the key/.test(document.querySelector('#say').textContent)`), "a wrong key turns the net and says so");
      for (let i = 0; i < 3; i++) await tap("#hint"); ok(await run("document.querySelectorAll('#pairs .lit').length === 4"), "the third hint lights the pairs");
      /* the other screens by keyboard */
      await key("2"); ok(await run("MADEIXA.view === 'laptop' && !!document.activeElement.closest('#rows')"), "2 opens the laptop"); await sleep(300); await save("run_8_laptop.png");
      for (let n = 0; n < 4; n++) { const asked = await run("/N ([\\d.]+)$/.exec(document.querySelector('#console pre').lastElementChild.textContent)[1]"), row = await run(`[...document.querySelectorAll('#rows button')].findIndex((b) => b.children[2].textContent === '${asked}')`); for (let i = 0; i < 40 && await run("[...document.querySelectorAll('#rows button')].indexOf(document.activeElement)") !== row; i++) await key(await run("[...document.querySelectorAll('#rows button')].indexOf(document.activeElement)") < row ? "ArrowDown" : "ArrowUp"); await key("Enter"); }
      ok(await run("MADEIXA.trace.S.done"), "laptop: the N values of the console lead to the room"); await sleep(2500); await save("run_9_laptop_near.png");
      await key("3"); await save("run_10_tunnels.png"); for (let i = 0; i < 90; i++) { const h = await run("MADEIXA.tunnels.hint()"); if (!/Go/.test(h)) break; for (const [w, k] of [["down", "ArrowDown"], ["up", "ArrowUp"], ["left", "ArrowLeft"], ["right", "ArrowRight"]]) if (h.includes(w)) { await key(k); break; } } await key("Enter"); ok(await run("MADEIXA.tunnels.S.done"), "tunnels: arrows and Enter open door 3"); await sleep(200); await save("run_11_tunnels_done.png");
      await key("4"); for (let n = 0; n < 5; n++) { const goal = await run("MADEIXA.coast.right()"); for (let i = 0; i < 12; i++) { const at = await run("[...document.querySelectorAll('#cells button')].indexOf(document.activeElement)"); if (at === goal) break; await key(at % 7 < goal % 7 ? "ArrowRight" : at % 7 > goal % 7 ? "ArrowLeft" : at < goal ? "ArrowDown" : "ArrowUp"); } await key("Enter"); } ok(await run("MADEIXA.coast.S.done"), "coast: the van is followed to the end"); await sleep(1600); await save("run_12_coast.png"); await tap("#sound"); ok(await run("document.querySelector('#sound').getAttribute('aria-pressed') === 'true'"), "sound turns on");
      /* 360 px, touch, reduced motion */
      await page(360, 740, true); await wide("wall 360"); await save("phone_1_rings.png"); await tap("#touch"); await sleep(300); ok(await run(phase("white")), "touch: the net opens"); await save("phone_2_white.png");
      for (const [r, c] of await run(`(() => { const s = [...document.querySelectorAll('#pairs .row:not(.top)')]; return s.flatMap((e, r) => e.querySelector('.state').textContent === 'SHUT' ? [...e.querySelectorAll('button')].filter((b) => /[G-Z]/.test(b.textContent)).map((b) => b.dataset.at.split(',').map(Number)) : []); })()`)) { const p = await tap(`#pairs [data-at="${r},${c}"]`); if (p.h < 30 || p.w < 30) ok(false, `pair is large enough: ${p.w} x ${p.h}`); } await save("phone_3_picked.png"); await tap("#try"); ok(await until(phase("map"), 6000), "touch, reduced motion: the key fits and the map comes"); await sleep(300); await save("phone_4_map.png");
      for (const v of ["laptop", "tunnels", "coast"]) { await tap("#tab-" + v); await sleep(400); await wide(v + " 360"); await run("scrollTo(0, 0)"); await save(`phone_5_${v}.png`, { x: 0, y: 0, width: 360, height: Math.min(1600, await run("document.documentElement.scrollHeight")) }); }
      await tap("#tab-wall"); await save("phone_6_whole.png", { x: 0, y: 0, width: 360, height: await run("document.documentElement.scrollHeight") });
    }
    console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "console: no errors, no outside requests"); if (problems.length || failed) process.exitCode = 1;
  });
})();
