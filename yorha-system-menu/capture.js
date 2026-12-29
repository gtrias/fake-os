"use strict";
/* Captures with the headless Chrome of tools/chrome.mjs, one browser for all states.
   Usage: node capture.js <out-dir> [state ...]   (default: every state, and then the whole visit,
   with real keys at 1280 px and with real taps at 360 px; "play" does only the visits) */
const fs = require("node:fs"), path = require("node:path");
const [, , outDir, ...wanted] = process.argv; if (!outDir) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }
const all = "S.undone.push('sight','voice','memory');S.own.push('sight','voice','memory');S.inn=['op','gauge','map','wind','sight','voice','memory','hem'];S.shelf=64;S.stores.reel=0;S.read.push('last');";
const see = "S.undone.push('sight');S.own.push('sight');S.inn=['op','gauge','map','wind','quick','unpick','hem','sight'];";
const menu = (tab, row) => `X.openMenu('${tab}',${row ? `'${row}'` : null},false);`, run = (s) => `for(let i=0;i<${s}*60;i++)X.advance(1/60);`;
const board = (round, s, how) => `X.tie(${round},7);{const K=X.knot;${round ? "" : "K.nodes.forEach((n)=>n.lit=true);"}K.ship.x=${how[0]};K.ship.z=${how[1]};let i=0;while((K.phase!=='play'||K.since<${s})&&i++<4000){K.hold=100;K.safe=9;K.step(1/120,{sew:${how[2]}});}K.safe=0;K.events.length=0;}X.advance(0.001);`;
const STATES = {   /* script, width, reduced motion */
  "items": [menu("stores", "bent")], "use": [menu("stores", "wax") + "document.activeElement.click();"], "chips": [`S.fresh=[];S.undone.push('sight');S.own.push('sight');S.inn=['op','gauge','map','wind','quick','unpick','hem','hem2','rest'];` + menu("chips", "hem2")], "chips-over": ["S.undone.push('sight');S.own.push('sight');S.fresh=['sight'];" + menu("chips", "sight")],
  "field": [see + menu("field")], "duties": [menu("duties", "knot-sight")], "tools": [menu("tools", "shears")], "archive": ["S.read.push('last');" + menu("archive", "room")], "system": [menu("system", "easy")], "ask": [menu("chips", "op") + "document.activeElement.click();"],
  "torn": [menu("stores") + "X.tear(9);"],
  "open-1": [see + "X.goOut();X.openMenu('field');" + run(.2)], "open-2": [see + "X.goOut();X.openMenu('field');" + run(.45)], "open-3": [see + "X.goOut();X.openMenu('field');" + run(.7), 1280, false, 120], "close": [menu("stores") + "S.inn.push('sight');X.at.level='tabs';X.leave();" + run(.1)],
  "boot": ["X.bootUp();" + run(16.4)], "boot-part": ["X.bootUp();" + run(7.55)],
  "out-grey": ["X.goOut();" + run(.1)], "out": [see + "X.goOut();" + run(.1)], "talk": [all + "X.goOut();document.querySelector('[data-letter=T]').click();" + run(3)], "warn": [all + "X.goOut();document.querySelector('[data-letter=N]').click();" + run(.5)], "holes": [all + "S.gaps.push(0,3);X.goOut();document.querySelector('[data-letter=N]').click();" + run(2.5) + "document.getElementById('speech').click();document.getElementById('speech').click();" + run(.1)],
  "done": [all + "S.gaps.push(0,1,2,3,4);S.done=true;X.out.hail=1;X.goOut();" + run(.1)],
  "dark": ["X.tie(0,7);X.knot.ship.x=-1.6;X.knot.ship.z=5.8;X.knot.nodes[2].lit=true;X.advance(.02);"], "knot-1": [board(0, 6, [-3, 5.4, false])], "knot-1-sew": [board(0, 1.6, [-2.4, 3.6, true])], "knot-2": [board(1, 5, [3, 3, true])], "knot-3": [board(2, 5.6, [2.4, 2.6, true])],
  "sign": [board(0, 3, [-2, 3, true]) + "X.knot.core.hp=0.1;X.knot.safe=9;" + run(1.9)], "stop": [menu("chips", "op") + "document.activeElement.click();document.querySelector('#answers button').click();" + run(8)],
  "page": [menu("stores", "bent"), 1440], "calm-field": [menu("field"), 1280, true],
  "phone-field": [menu("field"), 360], "phone-items": [menu("stores", "wax"), 360], "phone-chips": ["S.undone.push('sight');S.own.push('sight');S.fresh=['sight'];" + menu("chips", "sight"), 360], "phone-archive": [menu("archive", "last"), 360], "phone-tools": [menu("tools"), 360], "phone-system": [menu("system"), 360], "phone-duties": [menu("duties"), 360],
  "phone-ask": [menu("duties") + "document.getElementById('to-knot').click();", 360], "phone-knot": [board(1, 4, [2, 3, true]), 360], "phone-out": [see + "X.goOut();" + run(.1), 360], "phone-boot": ["X.bootUp();" + run(16.4), 360], "phone-talk": [all + "X.goOut();document.querySelector('[data-letter=T]').click();" + run(3), 360], "phone-holes": [all + "X.goOut();document.querySelector('[data-letter=N]').click();" + run(2.5) + "document.getElementById('speech').click();document.getElementById('speech').click();" + run(.1), 360],
};
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(outDir, { recursive: true });
  await withChrome(async ({ send, run: page, open, problems }) => {
    await send("Emulation.setFocusEmulationEnabled", { enabled: true });
    const fresh = async (width, calm, height) => {
      const phone = width < 640; await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height: height || (phone ? 740 : Math.round(width * 9 / 16) + 45), deviceScaleFactor: phone ? 2 : 1.5, mobile: phone }); await send("Emulation.setTouchEmulationEnabled", { enabled: phone });
      await open("/yorha-system-menu/"); await page("localStorage.clear()"); await open("/yorha-system-menu/"); await sleep(250);
    };
    for (const name of wanted[0] === "play" ? [] : wanted.length ? wanted : Object.keys(STATES)) {
      const [script, width = 1280, calm = false, wait = 60] = STATES[name], phone = width < 640; await fresh(width, calm);
      await page(`{ const X = SARGIT, S = X.S; X.hold(true); ${script} }`); await sleep(wait);
      const over = await page("document.documentElement.scrollWidth - innerWidth"); if (over > 0) problems.push(`${name}: ${over} px of sideways scroll`);
      const whole = await page(phone && /field|items|chips|archive|tools|system|duties/.test(name) ? "document.documentElement.scrollHeight" : "innerHeight");
      if (phone && whole > 740) { await send("Emulation.setDeviceMetricsOverride", { width, height: whole, deviceScaleFactor: 2, mobile: true }); await sleep(150); }
      const b = await page(`(() => { const r = document.getElementById("stage").getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; })()`);
      const shot = await send("Page.captureScreenshot", { format: "png", clip: { ...(phone || name === "page" ? { x: 0, y: 0, width, height: whole } : b), scale: 1 } }); fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(shot.data, "base64"));
    }
    if (!wanted.length || wanted[0] === "play") for (const width of [1280, 360]) await play(width);
    async function play(width) {   /* the whole visit */
      const phone = width < 640, tag = `${width} px: `, want = (ok, what) => { if (!ok) problems.push(tag + what); };
      await fresh(width, phone);
      const VK = { Enter: 13, Tab: 9, Escape: 27, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, " ": 32 };
      const send1 = (type, key) => send("Input.dispatchKeyEvent", { type, key, code: key === " " ? "Space" : key.length === 1 ? "Key" + key.toUpperCase() : key, windowsVirtualKeyCode: VK[key] || key.toUpperCase().charCodeAt(0), text: type === "keyDown" ? (key === "Enter" ? "\r" : key.length === 1 ? key : undefined) : undefined });
      const key = async (k) => { await send1("keyDown", k); await send1("keyUp", k); await sleep(60); };
      const tap = async (sel) => { const [x, y] = await page(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error("nothing to tap: " + ${JSON.stringify(sel)}); e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`); await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(140); };
      const is = async (code, what, ms = 6000) => { for (let t = 0; t < ms; t += 60) { if (await page(code)) return true; await sleep(60); } want(false, what); return false; };
      /* the first keys of a fresh visit stay inside the tribute */
      const inside = () => page(`document.getElementById("stage").contains(document.activeElement) && !document.activeElement.closest(".site-bar")`);
      want(await inside(), "focus starts inside"); if (!phone) { await key("Tab"); want(await inside() && await page("document.activeElement.id") === "skip", "the first Tab goes to Skip"); await key("Enter"); } else await tap("#skip");
      await is("SARGIT.mode === 'menu'", "the menu opens"); await sleep(phone ? 100 : 1500); want(await page("document.activeElement.id") === "tab-field", "focus on the first tab");
      const act = async (sel, k) => { if (phone) await tap(sel); else { for (let i = 0; i < 20 && await page("SARGIT.at.level") === "rows"; i++) await key("ArrowUp"); for (let i = 0; i < 40 && !await page(`document.activeElement.matches(${JSON.stringify(sel)})`); i++) await key(k || "ArrowDown"); want(await page(`document.activeElement.matches(${JSON.stringify(sel)})`), `keys reach ${sel}`); await key("Enter"); } };
      const next = async () => { if (phone) { await tap("#tab-field"); await tap('[data-row="next"]'); } else { if (await page("SARGIT.at.level") === "rows") await key("Escape"); while (await page("SARGIT.at.tab") !== "field") await key("ArrowLeft"); await key("ArrowDown"); await key("Enter"); } await sleep(150); };
      await next(); want(await page("SARGIT.at.tab") === "archive", "the errand leads to the archive"); if (phone) await tap('[data-row="last"]'); else await key("Enter"); want(await page("SARGIT.S.read.includes('last')"), "the page is read");
      /* the pilot of the knots: looks a little ahead, and moves with real keys or a real finger */
      const plan = `(() => { const G = SARGIT.knot; if (!G || G.phase === "won" || G.phase === "lost") return null; const d = G.phase === "dark" && G.nodes.find((n) => !n.lit); if (d) return [d.x - G.ship.x, d.z - G.ship.z].map((v) => Math.abs(v) > .3 ? Math.sign(v) : 0);
        let best = [0, 0], top = -1e9; for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) { const n = Math.hypot(x, z) || 1; let s = 0; for (let t = .1; t < .9; t += .1) { const px = Math.max(-7.7, Math.min(7.7, G.ship.x + x / n * 6.6 * t)), pz = Math.max(.3, Math.min(12, G.ship.z + z / n * 6.6 * t)); for (const b of G.dots) { const q = Math.hypot(b.x + b.vx * t - px, b.z + b.vz * t - pz); if (q < .65) s -= 30 / t; else if (q < 1.1) s -= 3; } for (const b of G.beams) { const a = px - G.core.x, c = pz - G.core.z; if (a * Math.cos(b.a) + c * Math.sin(b.a) > 0 && Math.abs(c * Math.cos(b.a) - a * Math.sin(b.a)) < .6) s -= 25; } const c = Math.hypot(px - G.core.x, pz - G.core.z); s -= Math.abs(c - 5) * .3 + (c < 2 ? 40 : 0); } if (s > top) { top = s; best = [x, z]; } } return best; })()`;
      for (const [i, part] of ["sight", "voice", "memory"].entries()) {
        await next(); await is("!document.getElementById('dialog').hidden", `the window of knot ${i + 1}`);
        if (phone) await tap("#answers button:nth-child(2)"); else { if (await page("document.activeElement.textContent") !== "Begin") await key("ArrowLeft"); await key("Enter"); }
        await is("SARGIT.mode === 'knot'", `knot ${i + 1} opens`); const down = new Set(); let finger = null;
        if (phone) { const r = await page(`(() => { const r = document.getElementById("view").getBoundingClientRect(); return [r.x + r.width / 2, Math.min(innerHeight - 60, r.y + r.height * .7)]; })()`); finger = r; await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: r[0], y: r[1] }] }); } else await send1("keyDown", " ");
        for (let n = 0; n < 1500; n++) { const p = await page(plan); if (!p) break;
          if (phone) { finger = [Math.max(4, Math.min(356, finger[0] + p[0] * 9)), Math.max(60, Math.min(735, finger[1] - p[1] * 9))]; await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: finger[0], y: finger[1] }] }); if (finger[0] < 12 || finger[0] > 348 || finger[1] < 75 || finger[1] > 725) { await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); finger = [180, 400]; await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 180, y: 400 }] }); } }
          else for (const [k, on] of [["ArrowRight", p[0] > 0], ["ArrowLeft", p[0] < 0], ["ArrowUp", p[1] > 0], ["ArrowDown", p[1] < 0]]) if (on !== down.has(k)) { await send1(on ? "keyDown" : "keyUp", k); if (on) down.add(k); else down.delete(k); }
          await sleep(45); }
        for (const k of down) await send1("keyUp", k); if (phone) await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); else await send1("keyUp", " ");
        const result = await page("SARGIT.knot && SARGIT.knot.phase + ', hold ' + SARGIT.knot.hold + ', ' + SARGIT.knot.t.toFixed(1) + ' s'"); console.log(`${tag}knot ${i + 1}: ${result}`);
        await is("SARGIT.mode === 'menu'", "back in the menu"); await sleep(phone ? 200 : 1300); if (!await page(`SARGIT.S.undone.includes("${part}")`)) { want(false, `knot ${i + 1} was lost`); return; }
        /* make room, then plug the part in */
        if (part === "voice") { if (phone) { await tap("#tab-stores"); await tap('[data-row="reel"]'); await tap("#popup button"); await tap("#tab-chips"); } else { await key("Escape"); while (await page("SARGIT.at.tab") !== "stores") await key("ArrowLeft"); await act('[data-row="reel"]'); await key("Enter"); await key("Escape"); while (await page("SARGIT.at.tab") !== "chips") await key("ArrowRight"); } want(await page("SARGIT.S.shelf") === 64, "the reel opens places"); }
        const drop = { sight: ["calm"], voice: [], memory: ["wick", "rest", "unpick"] }[part]; for (const id of drop) await act(`[data-row="${id}"]`);
        await act(`[data-row="${part}"]`); want(await page(`SARGIT.G.has("${part}")`), `${part} is plugged in`);
      }
      await next(); await is("SARGIT.mode === 'out'", "outside"); await sleep(200);
      if (phone) await tap('[data-letter="N"]'); else await key("n"); await is("!document.getElementById('speech').hidden", "Tack speaks"); for (let i = 0; i < 4 && await page("document.getElementById('holes').hidden"); i++) if (phone) await tap("#speech"); else await key("Enter");
      for (let i = 1; i <= 5; i++) { await is(`!document.getElementById("holes").hidden && !!document.querySelector('[data-hole="${i - 1}"]')`, `hole ${i} is offered`); if (phone) await tap(`[data-hole="${i - 1}"]`); else await key(String(i)); await is(`SARGIT.S.gaps.length === ${i}`, `hole ${i} is closed`); }
      want(await page("SARGIT.S.done"), "the net is closed"); await is("!document.getElementById('speech').hidden", "Tack says so"); want(await page("document.documentElement.scrollWidth <= innerWidth"), "sideways scroll"); console.log(tag + "the whole visit done");
    }
    console.log(problems.length ? "PROBLEMS\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length ? 1 : 0;
  });
})();
