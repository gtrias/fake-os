"use strict";
/* Pictures of the states, and one whole evening as a visitor makes it, in headless Chrome.
   node starship-titanic-pet/capture.js <out-dir> [state ... | visit] */
const fs = require("node:fs"), path = require("node:path");
const HOLD = "const B = BUTTONHOLE, G = B.G, $ = (id) => document.getElementById(id); B.hold(); $('say').placeholder = ''; const only = (...l) => $('log').replaceChildren(...l.map(([c, t]) => Object.assign(document.createElement('p'), { className: c, textContent: t }))); const skin = (n) => document.querySelector(`.site-bar [data-skin=${n}]`).click();";
const LONG = "That’s right! I have been at this door for twenty-two years, and I can tell when somebody wants supper. It is in the elbows. The room is over there, and you are over here. I call that an arrangement.";
const STATES = {
  "talk-stone": `only(['robot-line', ${JSON.stringify(LONG)}]);`,
  "talk-silver": `skin('silver'); only(['robot-line', 'Nobody has ever asked me that.'], ['system', 'The door considers it, and stays as it is.'], ['robot-line', ${JSON.stringify(LONG.slice(0, 122))}]); $('dots').hidden = false;`,
  "talk-wood": `skin('wood'); G.call('tansy'); B.update(); only(['head', 'Chatting with Tansy'], ['robot-line', 'Hello, dear. You look like somebody who hasn’t had supper.'], ['you', '- can you sign my chit'], ['robot-line', 'A chit? I don’t sign standing up, dear.']);`,
  "pockets-stone": "B.open('pockets');",
  "pockets-wood": "skin('wood'); G.S.bag.push('spoon', 'napkin', 'tie', 'chit'); B.open('pockets');",
  "meddler-stone": "B.open('meddler'); document.querySelector('[data-key=chair]').click();",
  "meddler-silver": "skin('silver'); G.S.tubes.baggage.push('tie'); G.S.tie = 'tube'; B.open('meddler'); document.querySelector('[data-key=page-right]').click(); document.querySelector('[data-key=\"tube-baggage\"]').click();",
  won: "G.call('tansy'); G.lever('chair'); G.S.tie = 'bag'; G.S.bag.push('tie'); G.send('a chit please'); G.call('pomfret'); G.wear(); G.offer('chit'); const l = G.send('Would you like to come with me?'); only(...l.slice(1).map((x) => [x.by === 'system' ? 'system' : 'robot-line', x.text])); B.update();",
  barnaby: "G.call('barnaby'); G.lever('lamp'); B.update();",
};
async function visit({ send, run, open, problems, sleep, shoot }) {
  let bad = 0; const want = (ok, what, got) => { if (!ok) bad++; console.log(`${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : ` · ${JSON.stringify(got)}`}`); };
  const CODE = { Enter: 13, Tab: 9, Escape: 27, F1: 112, F2: 113, F3: 114, ArrowRight: 39 };
  const key = async (k, modifiers = 0) => { const e = { key: k, code: k, windowsVirtualKeyCode: CODE[k], modifiers }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...e, ...(k === "Enter" ? { text: "\r" } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...e }); };
  const until = async (e, ms = 60000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(100)) if (await run(e)) return true; return false; };
  const say = async (t) => { await send("Input.insertText", { text: t }); await key("Enter"); await until("document.getElementById('dots').hidden && !document.getElementById('say').value"); };
  const at = (sel) => run(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
  const mouse = (type, [x, y]) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
  const click = async (sel) => { const p = await at(sel); await mouse("mousePressed", p); await mouse("mouseReleased", p); await sleep(60); };
  const tap = async (sel) => { const [x, y] = await at(sel); await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(400); }; // two quick taps are one gesture
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await open("/starship-titanic-pet/"); await shoot("page-1440");
  await say("Can I come in?"); await say("Have you ever been inside?"); await say("Would you like to come with me?"); want(await run("BUTTONHOLE.G.S.reason"), "the reason, by keyboard");
  await click("#call-barnaby"); await sleep(600); await say("I lost a tie"); await say("blue"); await key("F3"); await click("#meddler [data-key=page-right]"); await click("[data-key=tube-baggage]"); await click("#fetch"); await key("F2"); await click("[data-key=tie]"); await click("#give"); want(await run("BUTTONHOLE.G.S.tie === 'worn'"), "the tie, by mouse");
  await click("#call-tansy"); await sleep(600); await key("F3"); await click("[data-key=chair]"); await click("#lever"); await shoot("page-chair"); await key("Escape"); await say("a chit, please"); await key("F2");
  const from = await at("[data-key=chit]"), to = await at("#room-pomfret"); await mouse("mousePressed", from); for (let i = 1; i <= 6; i++) await mouse("mouseMoved", [from[0] + (to[0] - from[0]) * i / 6, from[1] + (to[1] - from[1]) * i / 6]); await shoot("page-drag"); await mouse("mouseReleased", to);
  want(await until("!!document.body.dataset.won"), "the chit is dragged to him, and the door opens"); await sleep(1800); await shoot("page-won");
  const slow = await run("(async () => { const t = performance.now(); document.getElementById('say').value = 'hello'; document.getElementById('ask').requestSubmit(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r))); return Math.round(performance.now() - t); })()"); console.log(`     a line is on the panel in ${slow} ms`);
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true }); await send("Emulation.setTouchEmulationEnabled", { enabled: true }); await open("/starship-titanic-pet/"); await sleep(500); await shoot("phone-natter"); await say("What do you need?"); await tap("#call-tansy"); await sleep(900); await shoot("phone-tansy"); await tap("#mode-pockets"); await tap("[data-key=sweet]"); await shoot("phone-pockets"); await tap("#mode-meddler"); await tap("[data-key=chair]"); await tap("#lever"); await shoot("phone-meddler"); want(await run("BUTTONHOLE.G.S.on.chair"), "touch pulls the lever"); await tap("#meddler [data-key=page-right]"); want(await until("!!document.getElementById('transmit')"), "touch turns the page"); await shoot("phone-tubes");
  want(await run("document.documentElement.scrollWidth <= 360"), "no sideways scroll at 360"); const small = await run("[...document.querySelectorAll('main button')].filter((b) => b.checkVisibility() && Math.min(b.getBoundingClientRect().height, b.getBoundingClientRect().width) < 24).map((b) => b.id || b.className)"); want(!small.length, "no small buttons", small);
  want(!problems.length, "no errors, no requests elsewhere", problems); return bad;
}
(async () => {
  const [out, ...names] = process.argv.slice(2); if (!out) throw new Error("capture.js <out-dir> [state ... | visit]"); fs.mkdirSync(out, { recursive: true });
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); let bad = 0;
  await withChrome(async (b) => {
    const shoot = async (n, clip) => { const r = await b.send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 } } : {}) }); fs.writeFileSync(path.join(out, `${n}.png`), Buffer.from(r.data, "base64")); };
    if (names.includes("visit")) { bad = await visit({ ...b, sleep, shoot }); return; }
    // Twice the size of the frames.
    await b.send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 1060, deviceScaleFactor: 1, mobile: false }); await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    for (const n of names.length ? names : Object.keys(STATES)) {
      await b.open("/starship-titanic-pet/"); await b.run(`document.documentElement.style.setProperty("--w", "1200px"); (() => { ${HOLD} ${STATES[n]} document.activeElement?.blur(); })(); Promise.all([...document.images].filter((i) => i.src).map((i) => i.decode().catch(() => 0)))`); await sleep(200);
      await shoot(n, await b.run(`(() => { const r = document.getElementById("stage").getBoundingClientRect(); return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height }; })()`)); console.log(n);
    }
    if (b.problems.length) { console.error(b.problems); bad = 1; }
  });
  process.exitCode = bad ? 1 : 0;
})();
