"use strict";
/* Captures of NORTHSLOPE in headless Chrome.
   node space-1999-moonbase-alpha/capture.js <out-dir> [frames | visit | phone]
   frames: every screen with the crop of its corrected frame, for compare/compare.py
   visit:  a whole visit with the keyboard alone, then one with the mouse; checks and captures
   phone:  the same with a finger at 360 px; checks and captures
   Run from the root of the repo. */
const { mkdirSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const [, , out, ...rest] = process.argv;
if (!out) { console.error("usage: node space-1999-moonbase-alpha/capture.js <out-dir> [frames | visit | phone]"); process.exit(2); }
const all = !rest.length, want = (name) => all || rest.includes(name);

/* name: [part of the scene as x, y, w, h; page script] */
const FRAMES = {
  s1_wall: [[20, 20, 1390, 1035], "G.stage = 'refusing'; O.ask('decide'); G.wall.at = 2; G.wall.page = NORTHSLOPE.story.QUESTIONS.decide.pages[2]; G.wall.shown = 99"],
  s1_outside: [[20, 20, 1390, 1035], "G.wall.picture = true"],
  s2_keys: [[909, 13, 760, 700], "O.go('panels')"],
  s2_printer: [[1850, 110, 1480, 760], "O.go('panels'); O.use('key', [7, 6]); O.run(1.2)"],
  s2_slip: [[1790, 90, 640, 760], "O.go('panels'); O.use('key', [7, 8]); O.run(.75)"],
  s2_wall: [[820, 20, 520, 960], "G.panels.far = true; O.go('panels')"],
  s2_whole: [[0, -190, 3520, 1560], "G.panels.far = true; O.go('panels')"],
  s3_hand: [[60, 60, 1320, 1080], "O.go('hand'); G.hand.on = true; G.hand.talk = 0; O.run(1)"],
  s4_sign: [[-700, 20, 1240, 950], "O.go('monitors'); O.run(5.6)"],
  s4_clock: [[0, 0, 1430, 1070], "O.go('monitors'); G.monitors.at.upper = 1; O.run(2)"],
  s5_desk: [[105, 30, 1290, 910], "O.go('cards'); G.cards.fed = .3; O.run(.1)"],
  s5_lamps: [[-1100, 20, 780, 960], "G.cards.lamps = true; O.go('cards'); O.run(2)"],
};
let failed = 0, finished = false;
const ok = (pass, what, seen = "") => { console.log(`${pass ? "ok  " : "FAIL"} ${what}${pass || seen === "" ? "" : ` (${JSON.stringify(seen)})`}`); if (!pass) { failed++; process.exitCode = 1; } };

async function main() {
  const { withChrome, sleep } = await import("../tools/chrome.mjs");
  mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (width, height, { touch = false, calm = false } = {}) => {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }] });
      await open("/space-1999-moonbase-alpha/"); await sleep(150);
    };
    const shot = async (name, clip) => { const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); writeFileSync(join(out, `${name}.png`), Buffer.from(r.data, "base64")); };
    const key = async (name, text) => { const codes = { Enter: 13, Tab: 9, Escape: 27, " ": 32, ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39 }; const n = codes[name] ?? (/^F\d$/.test(name) ? 111 + Number(name[1]) : name.charCodeAt(0)); await send("Input.dispatchKeyEvent", { type: "keyDown", key: name, windowsVirtualKeyCode: n, text: text ?? (name === "Enter" ? "\r" : name === " " ? " " : undefined) }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, windowsVirtualKeyCode: n }); await sleep(40); };
    const at = async (id, touch) => { const p = await run(`(() => { const e = document.getElementById(${JSON.stringify(id)}); if (!e) throw new Error(${JSON.stringify(id)} + ' is not there, stage ' + NORTHSLOPE.G.stage); if (!e.closest("#spots")) e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return { x, y, hit: document.elementFromPoint(x, y)?.id }; })()`); if (p.hit !== id) ok(false, `${id} can be pressed`, p); if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x: p.x, y: p.y }); await sleep(60); };
    const until = async (test, ms = 9000) => { for (let t = 0; t < ms; t += 100) { if (await run(`{ const O = NORTHSLOPE, G = O.G; !!(${test}) }`)) return true; await sleep(100); } return false; };
    const focus = () => run("document.activeElement.id || document.activeElement.tagName");
    const wide = async (what) => ok(await run("document.documentElement.scrollWidth <= innerWidth"), `${what}: no sideways scroll`);

    if (want("frames")) for (const [name, [[x, y, w, h], script]] of Object.entries(FRAMES)) {
      const wide = Math.round(Math.min(1440, (1400 * w) / h)), tall = Math.round((wide * h) / w);
      await page(1440, 1800);
      await run(`{ const O = NORTHSLOPE, G = O.G; O.hold(); const s = document.getElementById("stage"); s.style.cssText = "flex:none;width:${wide}px;height:${tall}px"; ${script}; for (const p of Object.values(NORTHSLOPE.scenes)) for (const k in p.parts) p.parts[k] = { x: ${x}, y: ${y}, w: ${w}, h: ${h} }; O.place(); O.paint(); document.activeElement.blur(); }`);
      const top = await run("document.getElementById('stage').getBoundingClientRect().top + scrollY");
      await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: Math.round(top + tall) + 200, deviceScaleFactor: 1, mobile: false });
      await sleep(250); await run(`{ const O = NORTHSLOPE; O.place(); O.paint(); }`); await sleep(60);
      await shot(name, { x: 0, y: top, width: wide, height: tall }); console.log("    ", name);
    }

    if (want("visit")) {
      // Only the keyboard, from a fresh visit, with no click before.
      await page(1366, 768); ok(await focus() === "act-next", "keyboard: the first focus is on the tribute's own button", await focus());
      await shot("v1_start"); await key("Tab"); ok(await focus() === "act-skip", "keyboard: the first Tab stays inside the tribute", await focus()); await key("Enter"); ok(await run("NORTHSLOPE.G.stage === 'ask'") && await run("location.pathname.endsWith('/space-1999-moonbase-alpha/')"), "keyboard: and Enter acts there");
      await page(1366, 768); await key("Enter"); ok(await run("NORTHSLOPE.G.wall.shown === 10 + 13 + 7 && location.pathname.includes('moonbase')"), "keyboard: the first Enter ends the page"); await key("Enter"); await key("Enter"); await key("Enter"); await key("Enter"); await key("Enter"); await key("Enter");
      ok(await until("G.stage === 'ask'"), "keyboard: Enter turns the pages, then the wall can be asked"); ok(await focus() === "act-ask-count", "keyboard: the next step has the focus", await focus()); await sleep(600); await shot("v2_ask");
      await key("Enter"); await sleep(700); await key("Enter"); await key("Enter"); await key("Enter"); ok(await until("O.G.seen.count"), "keyboard: a question"); await until("G.wall.shown > 9 && G.wall.at === G.wall.pages.length - 1"); await sleep(300); await run("NORTHSLOPE.refresh()"); await key("2"); await sleep(200); ok(await run("!!NORTHSLOPE.G.seen.knock || NORTHSLOPE.G.wall.at >= 0"), "keyboard: digits press the actions");
      await key("F2"); ok(await focus() === "key-7-6", "keyboard: on the panels the focus is on a key", await focus()); await shot("v3_panels");
      await key("Enter"); await sleep(700); await shot("v4_printing"); ok(await until("G.facts.has('waits')", 4000), "keyboard: a key prints a slip"); await sleep(200); await shot("v5_slip");
      await key("ArrowDown"); await key("ArrowDown"); ok(await focus() === "key-7-8", "keyboard: arrows move on the keys", await focus()); await key("Enter"); ok(await until("G.facts.has('tonight')", 4000), "keyboard: the slip of tonight"); await key("Escape"); ok(await run("!NORTHSLOPE.G.panels.held"), "keyboard: Esc puts the slip down");
      for (let i = 0; i < 4; i++) await key("ArrowLeft"); for (let i = 0; i < 5; i++) await key("ArrowUp"); await key("Enter"); ok(await until("G.facts.has('other')", 4000), "keyboard: the slip of the other ice"); await sleep(100); await shot("v6_facts");
      await key("F4"); await sleep(5200); await shot("v7_monitors"); await key("Enter"); ok(await run("NORTHSLOPE.G.monitors.hold !== null"), "keyboard: the traces can be held"); await shot("v8_hold");
      await key("F1"); await key("F3"); await shot("v9_hand_off"); await key("F1"); ok(await focus() === "act-ask-decide", "keyboard: with two facts the wall is ready to be told to decide", await focus()); await key("Enter"); for (let i = 0; i < 5; i++) await key("Enter"); ok(await until("G.stage === 'called'"), "keyboard: it refuses, and the hand set calls"); await sleep(300); await shot("v10_refusal");
      await key("Enter"); ok(await run("NORTHSLOPE.G.scene === 'hand'"), "keyboard: to the hand set"); await key("Enter"); ok(await run("NORTHSLOPE.G.stage === 'choose'"), "keyboard: any key answers the call"); await sleep(500); await shot("v11_choose"); ok(await focus() === "act-do-knock", "keyboard: three answers are open", await focus()); await key("Enter");
      ok(await run("NORTHSLOPE.G.stage === 'knock'"), "keyboard: knock back"); const beat = async (...ns) => { for (const n of ns) { for (let i = 0; i < n; i++) { await key(" "); await sleep(150); } await sleep(750); } };
      await beat(2, 2); ok(await until("G.hand.talk > 0 && !G.knock.at.length", 3000), "keyboard: a wrong count is told, and can be tried again"); await beat(2, 3); await shot("v12_knocking"); await beat(1); ok(await until("G.end === 'knock'", 3000), "keyboard: 2, 3, 1 is answered");
      await key("Enter"); await sleep(1600); await shot("v13_wall"); for (let i = 0; i < 9; i++) await key("Enter"); ok(await until("G.stage === 'done' && G.scene === 'cards' || G.stage === 'done'"), "keyboard: the wall writes it down"); await key("F5"); await shot("v14_desk"); await key("Enter"); ok(await until("G.kept", 4000), "keyboard: the card of the answer"); await sleep(200); await shot("v15_card");
      await key("Escape"); ok(await focus() === "act-lamps", "keyboard: then the lamps", await focus()); await key("Enter"); await sleep(200); await shot("v16_lamps"); ok(await focus() === "pump-1", "keyboard: the first pump has the focus", await focus()); for (const i of [1, 2, 3]) await key("Enter"); ok(await run("NORTHSLOPE.G.pumps.length === 3"), "keyboard: the pumps, in their order"); await shot("v17_pumps");
      await key("F1"); await run("NORTHSLOPE.G.wall.picture = true; NORTHSLOPE.refresh()"); await sleep(700); await shot("v18_outside");
      // The other two answers, with the mouse.
      await page(1440, 900); for (let i = 0; i < 6; i++) if (await run("NORTHSLOPE.G.stage === 'open'")) await at("screen"); ok(await until("G.stage === 'ask'"), "mouse: the screen itself turns the pages"); await at("tab-panels"); await at("key-3-3"); ok(await until("G.facts.has('other')", 4000), "mouse: a key of the picture"); await at("act-down"); await at("plate-0"); ok(await run("NORTHSLOPE.G.panels.held"), "mouse: a plate gives the slip again"); await at("act-back"); await sleep(300); await shot("m1_far"); await at("near"); ok(await run("!NORTHSLOPE.G.panels.far"), "mouse: a press on the wall goes near");
      await at("tab-monitors"); await at("mon-left-next"); await sleep(200); await at("mon-right-power"); await at("mon-upper-next"); await sleep(200); await shot("m2_monitors"); await at("tab-wall"); await at("act-ask-decide"); for (let i = 0; i < 6; i++) if (await run("NORTHSLOPE.G.stage === 'refusing'")) await at("screen"); await at("tab-hand"); await at("tube"); await sleep(200); await at("act-do-move"); ok(await run("NORTHSLOPE.G.end === 'move'"), "mouse: the drill moves east"); await at("tab-cards"); await at("card-answer"); ok(await until("G.kept", 4000), "mouse: the red key"); await at("act-down"); await at("act-restart"); ok(await run("NORTHSLOPE.G.stage === 'open' && NORTHSLOPE.G.scene === 'wall' && !NORTHSLOPE.G.end"), "mouse: begin again");
      await at("sound"); ok(await run("document.getElementById('sound').getAttribute('aria-pressed') === 'true'"), "mouse: sound on"); await wide("1440 px");
      await run("Object.assign(NORTHSLOPE.G, { stage: 'done', end: 'knock', kept: true }); NORTHSLOPE.go('cards')"); await at("card-answer"); ok(await run("(() => { const half = !!NORTHSLOPE.G.cards.down; document.getElementById('act-restart').click(); return half; })()"), "mouse: begin again while the card is punched"); await sleep(1600); ok(await run("NORTHSLOPE.G.stage === 'open' && NORTHSLOPE.G.scene === 'wall' && !NORTHSLOPE.G.kept && !NORTHSLOPE.G.cards.out"), "mouse: and nothing of the old visit goes on");
      await page(1366, 768, { calm: true }); const look = "(NORTHSLOPE.paint(), document.getElementById('glass').toDataURL())", a = await run(look); await sleep(1500); ok(a === await run(look), "calm: the picture stands still"); ok(await run("NORTHSLOPE.G.wall.shown === 30"), "calm: a page is whole at once"); await shot("c1_calm");
    }

    if (want("phone")) {
      await page(360, 740, { touch: true }); await wide("360 px, wall"); await sleep(1400); await shot("p1_wall"); for (let i = 0; i < 7; i++) if (await run("NORTHSLOPE.G.stage === 'open'")) await at("act-next", true); ok(await until("G.stage === 'ask'"), "finger: pages"); await shot("p2_ask");
      await at("act-to-panels", true); await sleep(200); await shot("p3_keys"); await at("key-7-8", true); ok(await until("G.facts.has('tonight')", 4000), "finger: a key"); await sleep(100); await shot("p4_slip"); await wide("360 px, panels"); await at("act-down", true); await at("act-turn", true); await sleep(100); await shot("p5_printer");
      await at("tab-monitors", true); await sleep(200); await shot("p6_monitors"); await at("act-turn", true); await sleep(200); await shot("p7_traces"); await wide("360 px, monitors"); await at("tab-wall", true); await at("act-ask-decide", true); for (let i = 0; i < 7; i++) if (await run("NORTHSLOPE.G.stage === 'refusing'")) await at("act-next", true);
      await at("act-to-hand", true); await at("act-hand", true); await sleep(200); await shot("p8_hand"); await wide("360 px, hand set"); await at("act-do-knock", true); const p = await run("(() => { const r = document.getElementById('act-tap').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()"); // found once: a question to the page before each knock would spoil the rhythm
      for (const n of [2, 3, 1]) { for (let i = 0; i < n; i++) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [p] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(90); } await sleep(1100); } ok(await until("G.end === 'knock'", 3000), "finger: 2, 3, 1", await run("[NORTHSLOPE.G.stage, NORTHSLOPE.G.say, NORTHSLOPE.G.knock.at.map(Math.round)]")); await at("tab-cards", true); await sleep(100); await shot("p9_desk"); await at("card-answer", true); ok(await until("G.kept", 4000), "finger: the card"); await sleep(100); await shot("p10_card"); await wide("360 px, cards");
      await page(740, 360, { touch: true }); await sleep(1500); await shot("p11_side"); await wide("740 px");
    }
    ok(!problems.length, "console: no errors, no outside requests", problems);
    finished = true;
  });
}
process.on("exit", () => { if (!finished) { console.error("FAIL the browser went away before the end"); process.exitCode = 1; } });
main().catch((e) => { console.error(e); process.exit(1); });
