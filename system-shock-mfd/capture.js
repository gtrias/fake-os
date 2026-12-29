"use strict";
/* Captures with headless Chrome, one browser for everything, plus real visits by keyboard, mouse and touch.
   The states come from window.CARLINGA (not game interface).
   Usage: node system-shock-mfd/capture.js <out-dir> [state ...]   default everything; "pages": whole pages; "visit": the visits */
const fs = require("node:fs"), path = require("node:path");
const [, , out, ...wanted] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }

const read = "G.reply = null; G.read.add('iria1'); G.read.add('ombra1'); G.line = ''; G.said = 0;", stand = (x, y, a) => `Object.assign(G.me, { x: ${x}, y: ${y}, a: ${a} });`;
const STATES = {
  s1: `${read} ${stand(3.1, 15.2, -.72)} G.health = 82; G.energy = 22; U.zoom = 4; run(3);`,
  "s1-start": "run(.5);",
  "s2-tool": `${read} G.bag.arc = 1; G.bag.brisk = 2; G.bag.flare = 2; G.tool = 'arc'; G.health = 90; G.energy = 88; G.power = true; ${stand(7.9, 14.6, -1.5)} for (const i of [...Array(24 * 18).keys()]) if (R.at(i % 24, i / 24 | 0)) G.seen.add(i); run(3);`,
  "s2-bus": `${read} G.gear.lamp = 'on'; ${stand(12.5, 12.3, -1.57)} G.act(); run(2.2);`,
  "s2-aim": `${read} G.power = G.released = true; G.bag.arc = 1; G.tool = 'arc'; G.tenders[0].x = 11.8; G.tenders[0].y = 5.5; ${stand(10.4, 5.5, 0)} G.faceIn = 99; run(.3); U.right = 'aim';`,
  "s3-main": `${read} G.bag = { hook: 1, arc: 1, flare: 2, balm: 3, brisk: 2, cell: 1 }; for (const g of ['vitals', 'lamp', 'shield']) G.gear[g] = 'on'; G.gear.compass = 'on'; G.health = 100; G.energy = 100; ${stand(7.6, 9.6, -1.25)} U.item = 'balm'; run(1);`,
  "s4-mail": `${read} ${stand(3.1, 15.2, -.72)} G.health = 80; G.energy = 22; run(2); G.openMail('iria1'); run(.1);`,
  "s4-list": `${read} ${stand(3.1, 15.2, -.72)} G.mail.push('ombra1', 'roe'); U.page = 'mail'; run(3);`,
  "s5-face": `${read} G.power = true; G.health = 35; G.energy = 62; ${stand(7.6, 9.6, -1.25)} run(2); G.face = { side: 'left', t: 9 }; run(.1);`,
  "s5-mail": `${read} ${stand(3.1, 15.2, -.72)} run(2); G.openMail('ombra1'); run(.1);`,
  "s6-net": "G.power = true; G.dive(); Object.assign(G.net, { s: 13, u: 1.5, v: .6, input: { u: 0, v: 0 } }); G.net.faster = true; run(.1); G.line = 'SICKLE v2 picked up.'; G.said = 3;",
  "s6-latch": "G.power = true; G.dive(); Object.assign(G.net, { s: 46.9 }); G.net.thorns.length = 0; run(.6);",
  "s6-late": "G.power = true; G.dive(); G.net.left = .05; run(.3);",
  "s7-wide": `${read} for (const g of ['vitals', 'lamp', 'shield']) G.gear[g] = 'off'; G.bag.arc = 1; G.tool = 'arc'; G.health = 100; G.power = true; ${stand(10.5, 9.1, -.5)} C.press('icons/wide'); U.left = 'item'; U.item = null; run(.2); G.energy = 100; G.line = 'Wide view.'; G.said = 3;`,
  "s8-static": `${read} G.power = true; ${stand(10.5, 5.6, .1)} G.tenders[0].x = 12.3; G.tenders[0].y = 5.4; G.tenders[0].zap = 9; C.press('icons/wide'); U.off.left = true; run(.4); G.hurt(34); run(.1);`,
  "s8-fall": `${read} run(1); G.hurt(200); run(1.2);`,
  "blinds": `${read} G.power = G.released = true; G.blinds = [4, 2, 1]; ${stand(21.2, 5.5, 0)} G.act(); G.faceIn = 99; run(.2);`,
  "light": `${read} G.power = G.released = true; G.blinds = [4, 4, 3]; ${stand(21.2, 5.5, 0)} G.panel = 'blinds'; G.raise(2); G.reply = null; ${stand(10.6, 8.9, -.45)} run(4);`,
};

async function main() {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (width, height, { reduce = false, touch = false } = {}) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch });
      await open("/system-shock-mfd/"); await sleep(500);
    };
    const shoot = async (name, clip) => { const s = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 }, captureBeyondViewport: true } : {}) }); fs.writeFileSync(path.join(out, name + ".png"), Buffer.from(s.data, "base64")); console.log(name); };
    const rect = (sel) => run(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; })()`);
    const set = (script) => run(`(() => { const C = CARLINGA, R = WORLD; C.press = (k) => { C.paint(); document.querySelector('[data-part="' + k.split('/')[0] + '"] [data-key="' + k.split('/')[1] + '"]').click(); }; C.freeze(); C.begin(1); const G = C.G, U = C.ui, run = (s) => { for (let t = 0; t < s; t += 1 / 60) C.step(1 / 60); }; ${script} C.paint(); })()`);
    const states = wanted.filter((w) => !["visit", "pages"].includes(w)), list = states.length ? states : wanted.length ? [] : Object.keys(STATES);
    if (list.length) { await page(1400, 1140); await run("document.getElementById('stage').style.width = '1280px'"); for (const name of list) { await set(STATES[name]); await shoot(name, await rect("#stage")); } }
    if (!wanted.length || wanted.includes("pages")) {
      await page(1440, 900); await sleep(700); await shoot("page-1440"); await page(360, 740, { touch: true }); await sleep(500); const h = await run("document.documentElement.scrollHeight"); await shoot("page-360", { x: 0, y: 0, width: 360, height: h });
      for (const name of ["s4-mail", "s6-latch", "s2-bus", "s7-wide"]) { await set(STATES[name]); await shoot("page-360-" + name, { x: 0, y: 0, width: 360, height: await run("document.documentElement.scrollHeight") }); }
    }

    if (!wanted.length || wanted.includes("visit")) {
      const want = (ok, what, seen = "") => { console.log((ok ? "ok   " : "FAIL ") + what + (ok ? "" : " " + JSON.stringify(seen))); if (!ok) problems.push(what); };
      const VK = { Enter: 13, Tab: 9, Escape: 27, " ": 32, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
      const down = (key, text) => send("Input.dispatchKeyEvent", { type: "keyDown", key, windowsVirtualKeyCode: VK[key] ?? key.toUpperCase().charCodeAt(0), text: text ?? (key === "Enter" ? "\r" : key.length === 1 ? key : undefined) }), up = (key) => send("Input.dispatchKeyEvent", { type: "keyUp", key, windowsVirtualKeyCode: VK[key] ?? key.toUpperCase().charCodeAt(0) });
      const frame = async (n = 2) => { const from = await run("CARLINGA.painted"); for (let i = 0; i < 400 && await run("CARLINGA.painted") < from + n; i++) await sleep(20); };   /* the machine may be slow: wait for pictures, not for time */
      const key = async (k) => { await down(k); await up(k); await frame(); }, G = (x) => run(`(() => { const G = CARLINGA.G, U = CARLINGA.ui; return ${x}; })()`);
      const active = () => run("({ inMain: document.getElementById('main').contains(document.activeElement), inBar: !!document.activeElement.closest('.site-bar'), id: document.activeElement.id, name: document.activeElement.textContent })");
      const until = async (cond, ms = 60000) => { for (let t = 0; t < ms; t += 60) { if (await G(cond)) return true; await sleep(60); } return false; };
      const hold = async (k, cond, ms) => { await down(k); const ok = await until(cond, ms); await up(k); return ok; };
      const face = async (a) => { const d = await G(`Math.atan2(Math.sin(${a} - G.me.a), Math.cos(${a} - G.me.a))`); await hold(d > 0 ? "ArrowRight" : "ArrowLeft", `Math.abs(Math.atan2(Math.sin(${a} - G.me.a), Math.cos(${a} - G.me.a))) < .12`); };
      const go = async (x, y, near = .45) => { for (let i = 0; i < 14 && !await G(`Math.hypot(${x} - G.me.x, ${y} - G.me.y) < ${near}`); i++) { await face(await G(`Math.atan2(${y} - G.me.y, ${x} - G.me.x)`)); await hold("ArrowUp", `Math.hypot(${x} - G.me.x, ${y} - G.me.y) < ${near} || Math.cos(Math.atan2(${y} - G.me.y, ${x} - G.me.x) - G.me.a) < .8`, 20000); } want(await G(`Math.hypot(${x} - G.me.x, ${y} - G.me.y) < ${near + .3}`), `walked to ${x}, ${y}`, await G("G.me")); };
      const click = async (x, y, touch) => { if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x, y }); await sleep(110); };
      const press = async (part, k, touch) => { const p = await run(`(() => { const e = document.querySelector('[data-part="${part}"] [data-key="${k}"]'); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]; })()`); await click(p[0], p[1], touch); await frame(); return p; };

      /* A fresh visit, only with keys, nothing clicked before: the first keys act in the tribute. */
      await page(1440, 900); let a = await active(); want(a.id === "view" && a.inMain, "a fresh page has the focus on the window of the tribute", a);
      await key("Tab"); a = await active(); want(a.inMain && !a.inBar, "the first Tab goes to a control of the tribute, not to the bar", a);
      await key("Enter"); want(await run("location.pathname") === "/system-shock-mfd/" && await G("G.line") !== "", "the first Enter after it acts there", await G("G.line"));
      await page(1440, 900); await key("Enter"); want(await G("G.reading") === "iria1", "the first Enter reads the message");
      for (let i = 0; i < 9 && await G("G.reading"); i++) await key("Enter"); want(await G("G.read.has('ombra1') && !G.reading"), "Enter goes on through both messages, OMBRA's comes by itself");
      await go(3.6, 13.3); await face(-1.57); await key("Enter"); want(await G("G.gear.lamp") === "off", "the lamp comes from the locker"); await go(5.3, 13.5); await face(0); await key("Enter"); await until("Object.values(G.doors).every((d) => !d.moving || d.open === 1)"); await go(7.6, 13.5); await go(8.3, 13.5); await face(0); await key("Enter"); await until("Object.values(G.doors).every((d) => !d.moving || d.open === 1)"); await go(10.6, 13.5); await key("l"); want(await G("G.gear.lamp") === "on", "L lights the lamp");
      await go(12.5, 12.5); await face(-1.57); await key("Enter"); await until("!!document.activeElement.dataset.key"); want(await run("document.activeElement.dataset.key") === "tile-4", "the bus opens on the left display and takes the keyboard");
      /* Solve it with the arrows and Enter alone. */
      const turns = await run(`(() => { const G = CARLINGA.G, R = WORLD, n = [G.bus.slice()]; const paths = [[4,5,1,2,6,7],[4,0,1,5,6,7],[4,5,9,10,6,7]]; for (const p of paths) { const t = G.bus.slice(), k = []; for (const c of p) { const i = p.indexOf(c), side = (d) => d === c - 4 ? 1 : d === c + 4 ? 4 : d === c + 1 ? 2 : 8, need = (i ? side(p[i - 1]) : 8) | (i < p.length - 1 ? side(p[i + 1]) : 2); let m = 0; while (m < 4 && (t[c] & need) !== need) { t[c] = R.turnBits(t[c]); m++; } k.push([c, m]); } if (R.busLit(t).done && k.every(([, m]) => m < 4)) return k; } })()`);
      let at = 4; for (const [c, m] of turns) { while (at % 4 !== c % 4) { await key(at % 4 < c % 4 ? "ArrowRight" : "ArrowLeft"); at += at % 4 < c % 4 ? 1 : -1; } while (at !== c) { await key(at < c ? "ArrowDown" : "ArrowUp"); at += at < c ? 4 : -4; } for (let i = 0; i < m; i++) await key("Enter"); } want(await G("G.power"), "the current crosses"); await shoot("visit-power");
      want(await until("G.reading === 'ombra2'"), "OMBRA answers by herself"); for (let i = 0; i < 9 && await G("G.reading"); i++) await key("Enter"); want(await G("G.read.has('iria2')"), "then Iria"); a = await active(); want(a.id === "view", "the keyboard is back at the window", a);
      await go(10.5, 13.5); await go(8.3, 13.5); await go(7.5, 8.5); await face(Math.PI); await key("Enter"); await until("Object.values(G.doors).every((d) => !d.moving || d.open === 1)"); await go(5, 8.5); await go(3.5, 7.7, .3); want(await G("G.bag.arc") === 1 || (await key("Enter"), await G("G.bag.arc") === 1), "the arc is picked up"); await face(-1.57); await key("c"); await hold("ArrowUp", "G.me.y < 5.4"); want(await G("G.room()") === "booth", "crouching goes through the hatch", await G("G.me")); await key("c"); await key("c"); await go(2.7, 4.5); await face(Math.PI); await key("Enter"); want(await G("!!G.net"), "the socket opens the net");
      /* In the net, keys and Space only. */
      for (let i = 0; i < 2600 && await G("!!G.net && !G.net.over"); i++) { const s = await G("(() => { const n = G.net, l = n.latches.find((q) => !q.open), k = l && l.s - n.s < 16 ? WORLD.knot(l, n.still ? 0 : n.t) : null, h = n.thorns.find((q) => !q.dead && q.s > n.s && q.s - n.s < 9), r = n.roll ?? 0; const [u, v] = k ? [k[0] - n.u, k[1] - n.v] : h ? [h.u - n.u, h.v - n.v] : [0, 0]; return { x: u * Math.cos(r) - v * Math.sin(r), y: u * Math.sin(r) + v * Math.cos(r), any: !!(k || h) }; })()").catch(() => null); if (!s) break; const kx = Math.abs(s.x) > .5 ? (s.x > 0 ? "ArrowRight" : "ArrowLeft") : null, ky = Math.abs(s.y) > .5 ? (s.y > 0 ? "ArrowDown" : "ArrowUp") : null; for (const k of [kx, ky]) if (k) { await down(k); await sleep(35); await up(k); } if (s.any && !kx && !ky) { await down(" "); await up(" "); } if (i === 40) await shoot("visit-net"); }
      want(await until("G.released && !G.net"), "three latches are cut and the net lets go", await G("G.net && { s: G.net.s, left: G.net.left, over: G.net.over }")); want(await until("G.unread().includes('iria3')"), "Iria's next message comes in"); await key("m"); for (let i = 0; i < 6 && await G("G.reading"); i++) await key("Enter");
      await go(5.2, 4.5); await face(0); await key("Enter"); await until("Object.values(G.doors).every((d) => !d.moving || d.open === 1)"); await go(7.5, 4.6); await go(8.4, 5.5, .3); await face(0); await key("Enter"); await until("Object.values(G.doors).every((d) => !d.moving || d.open === 1)"); await key("g"); await go(15.5, 5.5); await go(21, 5.5); await face(Math.PI); await key("g"); await face(0); for (let i = 0; i < 4 && await G("G.panel !== 'blinds'"); i++) { await key("Enter"); await sleep(200); } want(await G("G.panel") === "blinds", "the blind console opens", await G("[G.line, G.me, G.health]"));
      for (let i = 0; i < 60 && !await G("G.done"); i++) { await run("document.querySelector('[data-key=\"blind-' + CARLINGA.G.blinds.findIndex((b) => b < 4) + '\"]')?.focus()"); await key("Enter"); } want(await G("G.done"), "three blinds up: the garden has light", await G("[G.blinds, G.panel, G.health, G.falls, G.me]")); await until("G.light === 1"); await frame(); await shoot("visit-light"); want(await until("G.reading === 'iria4'"), "the last message"); for (let i = 0; i < 9 && await G("G.reading"); i++) await key("Enter"); want(await run("!document.getElementById('again').hidden"), "one can start again"); console.log("     time in the station: " + await G("Math.round(G.clock)") + " s, falls: " + await G("G.falls"));

      /* By mouse, then by touch in a narrow window with less motion. */
      for (const [w, h, touch, reduce] of [[1440, 900, false, false], [360, 740, true, true]]) {
        const tag = `${w} px${touch ? ", touch, reduced motion" : ", mouse"}: `; await page(w, h, { touch, reduce }); want(await run("document.documentElement.scrollWidth") <= w, tag + "no sideways scroll"); let v = await rect("#view"); await click(v.x + v.width / 2, v.y + v.height * .2, touch); await press("icons", "reader", touch); want(await G("G.reading") === "iria1", tag + "the reader icon opens the message"); const m = await press("mid", "more", touch); want(m[3] >= 24 && await G("U.leaf") === 1, tag + "the text turns the page"); for (let i = 0; i < 5 && await G("G.reading"); i++) await press("mid", "more", touch); want(!await G("G.reading"), tag + "and closes");
        const x0 = await G("G.me.x + G.me.y"); v = await run("(() => { const r = document.getElementById('view').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height * .1]; })()"); if (touch) { await run("document.querySelector('.pad').scrollIntoView({ block: 'center' })"); const p = await run("(() => { const r = document.querySelector('[data-hold=\"ahead 1\"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.height]; })()"); want(p[2] >= 44, tag + "the pad is big enough"); await click(p[0], p[1], true); await click(p[0], p[1], true); } else { await send("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, x: v[0], y: v[1] }); await sleep(500); await send("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", clickCount: 1, x: v[0], y: v[1] }); } want(Math.abs(await G("G.me.x + G.me.y") - x0) > .1 || await G("Math.hypot(G.me.x - 2.75, G.me.y - 15.3)") > .3, tag + "one can walk", await G("G.me"));
        await press("icons", "wide", touch); want(await G("G.wide") && await run("document.getElementById('stage').classList.contains('full')"), tag + "the wide view"); await press("icons", "wide", touch); await press("fnR", "rightitem", touch); want(await G("U.right") === "item", tag + "the buttons change a display"); await press("mid", "tab-hardware", touch); want(await G("U.page") === "hardware", tag + "the tabs change the page"); await press("top", "pose", touch); want(await G("G.me.pose") === "crouch", tag + "the small figure crouches"); await run("document.getElementById('sound').click()"); want(await run("document.getElementById('sound').getAttribute('aria-pressed')") === "true", tag + "sound turns on");
      }
    }
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests"); process.exitCode = problems.length ? 1 : 0;
  });
}
main().catch((e) => { console.error(e); process.exit(1); });
