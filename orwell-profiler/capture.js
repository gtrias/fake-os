// Captures and real runs in headless Chrome: node orwell-profiler/capture.js <out-dir> [state …]
//        node orwell-profiler/capture.js --play <out-dir>
// --play goes the whole way with real mouse, keys and touch, at 1440 and at 360 px.
// Fails on a console error, an exception, sideways scroll or a request to another host.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sleep, withChrome } from "../tools/chrome.mjs";

const playing = process.argv[2] === "--play", [out, ...wanted] = process.argv.slice(playing ? 3 : 2);
if (!out) { console.error("usage: capture.js [--play] <out-dir> [state …]"); process.exit(2); }
mkdirSync(out, { recursive: true });
const DO = "const M = MIRALL, D = M.DO, add = (...f) => { f.forEach(M.add); M.S.talk = null; }, go = (id) => { D.open(id); M.S.talk = null; M.draw(); }, top = (y) => { document.getElementById('view').scrollTop = y; }, find = (f) => document.querySelector(`#page [data-arg=${f}]`); D.hush();";
// name: [script, width, height]. 1920 × 1125 is the size of the frames and the bar.
const STATES = {
  "s1-desk": ["go('theatre'); go('plan'); go('clinic'); M.S.opened.push('chief', 'nan', 'club'); add('job', 'ladder', 'nofault', 'nan'); M.S.lower = 'relations'; M.S.who = 'tamsin'; go('pinwall'); top(805);"],
  "s1-start": [""],
  "s1-paper": ["add('eleven'); M.S.sent = ['eleven']; go('dark11'); top(150);"],
  "s2-marks": ["add('hum', 'pull'); M.S.off = []; go('pinwall'); top(0); M.S.sent = ['eleven', 'pull', 'hum']; M.S.last = 'hum'; M.S.cat = 'personality'; M.S.lower = 'profile'; M.draw(); M.S.sent = ['pull', 'hum']; M.draw(); top(0);"],
  "s2-hold": ["go('pinwall'); M.S.lower = 'profile'; top(900); M.hold('hum', true); const c = document.getElementById('chip'); c.innerHTML = ART.icon('list'); c.hidden = false; c.style.transform = 'translate(1326px,607px)';"],
  "s2-sending": ["go('pinwall'); M.S.lower = 'profile'; top(900); M.hold('hum', true); M.S.phase = 'sending'; M.draw();"],
  "s2-done": ["go('pinwall'); M.S.lower = 'profile'; top(900); M.hold('hum', true); M.S.phase = 'done'; M.draw();"],
  "s3-two": ["add('job', 'hum', 'eleven'); go('dark11'); find('nofault').scrollIntoView({ block: 'start' }); D.pick('nofault');"],
  "s4-contacts": ["add('job', 'school', 'nan', 'told'); M.S.cat = 'contact'; M.S.lower = 'profile'; D.tool('insider');"],
  "s5-lines": ["go('theatre'); add('job', 'ladder', 'nofault'); M.S.opened.push('clinic', 'nan', 'club'); M.S.lower = 'relations'; M.S.who = 'jory'; go('dark11');"],
  "s6-list": ["add('job', 'ladder', 'nofault', 'nan', 'hum'); M.S.opened.push('plan', 'nan'); M.S.who = 'tamsin'; M.S.lower = 'relations'; D.tool('listener');"],
  "s6-chat": ["add('job'); M.S.lower = 'relations'; go('plan');"],
  "s6-call": ["add('job', 'school', 'nan', 'told'); M.S.cat = 'contact'; M.S.lower = 'profile'; go('clinic');"],
  "s6-live": ["add('job', 'ladder', 'nofault', 'nan', 'hum'); go('live'); M.S.shown = 1; M.draw(); top(0);"],
  "s6-mail": ["add('job'); go('nan');"],
  "s7-devices": ["add('job', 'hum', 'eleven'); M.S.opened.push('lamps'); D.tool('insider'); D.list(); M.draw();"],
  "s7-photo": ["add('job', 'hum', 'eleven'); go('lamps');"],
  "s7-text": ["add('job', 'hum', 'eleven'); go('cable');"],
  "s8-marks": ["add('job', 'hum', 'eleven', 'alone'); D.list(); M.draw();"],
  "s9-adviser": ["D.again();"],
  "end-danger": ["go('plan'); go('clinic'); add('alone', 'pull', 'ladder', 'tablets'); D.finish();"],
  "end-observer": ["go('plan'); add('job'); D.finish(); D.who('observer');"],
  "phone-start": ["D.again();", 360, 740], "phone-paper": ["go('dark11');", 360, 740], "phone-wall": ["go('pinwall');", 360, 740], "phone-hold": ["go('pinwall'); M.hold('hum');", 360, 740], "phone-two": ["go('dark11'); D.pick('nofault');", 360, 740], "phone-list": ["add('job', 'hum', 'eleven', 'alone', 'nofault'); D.tool('listener');", 360, 740], "phone-chat": ["add('job'); go('plan');", 360, 740], "phone-pc": ["add('job', 'hum', 'eleven'); D.tool('insider');", 360, 740], "phone-lines": ["add('job', 'hum', 'eleven'); go('plan'); M.S.lower = 'relations'; M.draw(); document.getElementById('lower').scrollIntoView();", 360, 740], "phone-end": ["add('alone', 'pull', 'hum', 'eleven'); D.finish();", 360, 740],
  "tablet": ["go('pinwall');", 768, 1024], "laptop": ["D.again();", 1280, 720],
};

async function journey({ send, run, open, problems }) {
  const want = (pass, what) => { console.log(`  ${pass ? "ok" : "FAIL"} ${what}`); if (!pass) problems.push(what); };
  const until = async (expression, what) => { for (let i = 0; i < 300; i++) { if (await run(expression)) return; await sleep(40); } throw new Error("never happened: " + what); };
  const shot = async (name) => writeFileSync(join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  const mouse = (type, x, y, buttons = 0) => send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: type === "mouseMoved" ? 0 : 1 });
  /* the middle of the first line of an element, scrolled into view, and only if it is really on top there */
  const middle = async (find) => {
    const p = await run(`(() => { const e = ${find}; if (!e) return null; e.scrollIntoView({ block: "center" }); const r = e.getClientRects()[0], x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y); return { x, y, ok: !!t && (e.contains(t) || t.contains(e) && t.dataset.do === e.dataset.do), top: t && (t.id || t.className) }; })()`);
    if (!p) throw new Error("not there: " + find); if (!p.ok) throw new Error(`covered: ${find} by ${JSON.stringify(p.top)}`); return p;
  };
  const by = (act, arg) => `[...document.querySelectorAll('[data-do="${act}"]${arg === undefined ? "" : `[data-arg="${arg}"]`}')].find((e) => e.checkVisibility())`;
  const click = async (act, arg) => { if (act !== "hush" && act !== "finish") await quiet(); const { x, y } = await middle(by(act, arg)); await mouse("mouseMoved", x, y); await mouse("mousePressed", x, y, 1); await mouse("mouseReleased", x, y); await sleep(60); };
  const quiet = async () => { if (await run("!!MIRALL.S.talk")) await click("hush"); };
  const tap = async (act, arg) => { const { x, y } = await middle(by(act, arg)); await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(120); };
  const drag = async (f, home = true) => {
    await quiet();
    const a = await middle(`document.querySelector('#page .frag[data-arg="${f}"]')`); await mouse("mouseMoved", a.x, a.y); await mouse("mousePressed", a.x, a.y, 1); for (let i = 1; i <= 8; i++) await mouse("mouseMoved", a.x + ((home ? 430 : a.x + 60) - a.x) * i / 8, a.y + (500 - a.y) * i / 8, 1);
    const seen = await run("MIRALL.S.phase === 'hold' && !document.getElementById('chip').hidden"); if (home) await shot("play-drag"); await mouse("mouseReleased", home ? 430 : a.x + 60, 500); return seen;
  };
  const key = async (name, text) => { const code = { Enter: 13, Tab: 9, Escape: 27, " ": 32 }[name]; await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key: name, code: name, windowsVirtualKeyCode: code, ...(text ? { text } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code: name, windowsVirtualKeyCode: code }); await sleep(50); };
  const sent = (n) => until(`MIRALL.S.sent.length === ${n} && !MIRALL.S.phase`, `${n} sent`);
  const fresh = async (width, height, touch) => { await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch }); await open("/orwell-profiler/"); await run("localStorage.clear()"); await open("/orwell-profiler/"); await run("document.fonts.ready.then(() => 0)"); await sleep(150); };

  console.log("mouse, 1440 px: she is cleared");
  await fresh(1440, 855, false); want(await run("!document.getElementById('renn').hidden"), "the adviser speaks first");
  await click("hush"); want(await run("MIRALL.S.talk === null"), "her message closes"); await click("tool", "listener"); want(await run("MIRALL.S.tool === 'reader' && /one fragment/.test(MIRALL.S.talk.text)"), "Listener is not open yet");
  want(await drag("alone", false), "a fragment is dragged"); want(await run("MIRALL.S.sent.length === 0 && !MIRALL.S.phase"), "let go outside: nothing is sent");
  await click("list"); await click("open", "pinwall"); await drag("eleven"); await sent(1); want(await run("MIRALL.lineHTML().includes('<b>1</b>') && !document.querySelector('#tools [data-arg=listener]').ariaDisabled"), "sent; Listener opens"); await shot("play-sent");
  await click("tool", "listener"); await click("open", "plan"); await drag("ninety"); await sent(2); await click("list"); await click("open", "after");
  await click("pick", "herself"); want(await run("!!document.getElementById('two') && MIRALL.S.sent.length === 2"), "two versions"); await click("other", "itself"); want(await run("MIRALL.S.at.listener === 'chief'"), "the other version is shown"); await click("pick", "itself"); await click("disable", "itself"); want(await run("MIRALL.state('itself') === 'off' && MIRALL.state('herself') === ''"), "one version is disabled, the other is free");
  await drag("told"); await sent(3); await click("tool", "insider"); await click("folder", "Depot"); await click("open", "cable"); await click("pick", "reports"); await click("hold", "reports"); await click("drop"); await sent(4); want(await run("MIRALL.state('nofault') === 'off'"), "sending one loses the other");
  want(await run("/Slate/.test(document.getElementById('date').textContent)"), "the paper has a name"); await click("open", "name"); want(await run("/eleven years on the lamps/.test(document.getElementById('page').textContent)"), "it quotes what was sent"); await shot("play-paper");
  await click("close"); await click("finish"); want(await run("MIRALL.S.end.end") === "cleared", "cleared"); await sleep(100); await shot("play-cleared"); await click("who", "observer"); want(await run("MIRALL.S.who === 'observer'"), "the file on the visitor");

  console.log("keyboard, 1440 px: she is detained");
  await fresh(1440, 855, false); await key("Escape"); want(await run("MIRALL.S.talk === null"), "Esc closes the message");
  const tabTo = async (find) => { for (let i = 0; i < 60; i++) { if (await run(`document.activeElement === ${find}`)) return; await key("Tab"); } throw new Error("Tab never reaches " + find); };
  await tabTo(by("pick", "alone")); await key("Enter", "\r"); want(await run("MIRALL.S.phase === 'hold' && document.activeElement.id === 'drop'"), "Enter takes it"); await key("Tab"); want(await run("document.activeElement.id === 'keep'"), "Tab stays inside"); await key("Escape"); want(await run("!MIRALL.S.phase && document.activeElement.dataset.arg === 'alone'"), "Esc puts it back"); await key("Enter", "\r"); await key("Enter", "\r"); await sent(1);
  await key("Escape"); await tabTo(by("tool", "listener")); await key("Enter", "\r"); await tabTo(by("open", "plan")); await key("Enter", "\r"); await tabTo(by("pick", "ladder")); await key(" ", " "); await key("Enter", "\r"); await sent(2); want(await run("MIRALL.S.who === 'jory'"), "the profile of Jory Pell opens");
  await tabTo(by("list")); await key("Enter", "\r"); await tabTo(by("open", "after")); await key("Enter", "\r"); await tabTo(by("pick", "herself")); await key("Enter", "\r"); want(await run("document.activeElement.classList.contains('send')"), "the note takes the focus"); await key("Enter", "\r"); await key("Enter", "\r"); await sent(3);
  await tabTo(by("close")); await key("Enter", "\r"); await key("Enter", "\r"); want(await run("MIRALL.S.end.end") === "danger", "detained"); want(await run("document.activeElement.id === 'end-title'"), "the conclusion takes the focus"); await sleep(100); await shot("play-danger");

  console.log("touch, 360 px: all seven, and a new visit");
  await fresh(360, 740, true); await shot("play-touch-start"); await tap("hush"); await tap("pick", "alone"); want(await run("MIRALL.S.phase === 'hold'"), "a tap takes it"); await sleep(300); await shot("play-touch-hold"); await tap("cancel"); want(await run("!MIRALL.S.phase"), "Keep it here"); await tap("pick", "alone"); await tap("drop"); await sent(1); await tap("hush");
  await tap("list"); await tap("open", "pinwall"); for (const [i, f] of ["job", "hum", "pull"].entries()) { await tap("pick", f); await tap("drop"); await sent(i + 2); await tap("hush"); }
  await tap("tool", "listener"); await tap("open", "clinic"); await tap("pick", "tablets"); await tap("drop"); await sent(5); await tap("hush"); await tap("list"); await tap("open", "live"); await until("MIRALL.S.shown === 7", "the live chat ends"); await tap("pick", "leaving"); await tap("drop"); await sent(6); await tap("hush");
  await tap("tool", "insider"); await tap("folder", "Bin"); await tap("open", "unsent"); await tap("pick", "onehand"); await tap("drop"); await sent(7); want(await run("/all that the file can hold/.test(MIRALL.S.talk.text)"), "seven, full"); await tap("hush"); await tap("list"); await tap("open", "club"); await tap("pick", "counts"); want(await run("!MIRALL.S.phase && MIRALL.S.sent.length === 7"), "an eighth is refused");
  await tap("finish"); want(await run("MIRALL.S.end.end === 'danger' && MIRALL.S.end.own.length === 2"), "detained"); await shot("play-touch-end"); await tap("again"); want(await run("!MIRALL.S.end && !MIRALL.S.sent.length"), "a new visit");
}

await withChrome(async ({ send, run, open, problems }) => {
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: playing ? "no-preference" : "reduce" }] });
  if (playing) await journey({ send, run, open, problems });
  const list = playing ? [] : Object.entries(STATES).filter(([n]) => !wanted.length || wanted.some((w) => n.startsWith(w)));
  for (const [name, [script, width = 1920, height = 1125]] of list) {
    const phone = width < 700; await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: phone ? 2 : 1, mobile: phone });
    await open("/orwell-profiler/"); await run("Promise.all([300, 400, 700].map((w) => document.fonts.load(w + ' 20px \"Ubuntu derivative MIRALL\"'))).then(() => 0)"); await run(`(() => { ${DO} ${script} })()`); await sleep(200);
    const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) problems.push(`${name}: ${over} px too wide`);
    const shot = await send("Page.captureScreenshot", { format: "png", ...(width === 1920 ? { clip: { x: 0, y: 45, width, height: 1080, scale: 1 } } : {}) }); writeFileSync(join(out, name + ".png"), Buffer.from(shot.data, "base64"));
  }
  if (!playing) console.log(`${list.length} captures`);
  if (problems.length) { console.error("problems:\n" + problems.join("\n")); process.exitCode = 1; } else console.log("console clean, no requests to other hosts, no sideways scroll");
});
