// Captures and real runs in headless Chrome: node hypnospace-hypnos/capture.js <out-dir> [state …]
//        node hypnospace-hypnos/capture.js --play <out-dir>
// --play goes the whole way with real keys and real presses, at 1280 and at 360 px.
// The screen is 480 × 270 dots at four pixels each, the size of the reference frames.
// Reduced motion is on for the still states, so nothing is caught in the middle.
// Fails on a console error, an exception or a request to another host.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sleep, withChrome } from "../tools/chrome.mjs";

const play = process.argv[2] === "--play";
const [out, ...wanted] = process.argv.slice(play ? 3 : 2);
if (!out) { console.error("usage: capture.js <out-dir> [state …]"); process.exit(2); }
const B = "const B = BECAINA, S = B.S; S.toast = null;";
const READ = "S.mail[0].isNew = false;";
// name: [script, width of the window]
const STATES = {
  "s1-lavender": ["B.go('wilf'); S.scroll = 34;"],
  "s1-square": [""],
  "s1-marmalade": ["S.owned.push('marmalade'); S.theme = 'marmalade'; S.money = 10; B.go('desmond'); S.scroll = 92;"],
  "s1-rules": ["B.go('dj'); B.press('lamp');"],
  "s1-words": ["B.go('?whopper'); S.words = ['whopper', 'soup', 'duck']; S.panel = 'search';"],
  "s2-desk": ["S.stack = []; S.money = 40;"],
  "s3-letters": ["B.open('board'); S.letter = 'copy';"],
  "s3-rounds": ["S.mail.unshift({ id: 'bell', at: 131, isNew: false }, { id: 'flock', at: 139, isNew: false }); S.found.copy = true; S.round = 'copy'; S.tab = 'rounds'; B.open('board');"],
  "s4-check": ["S.owned.push('shrimp'); S.theme = 'shrimp'; B.go('desmond'); S.scroll = 80; B.chooseRule(0); B.draw(); B.press('b' + B.current().items.find((i) => i.b.bad).n); S.panel = 'rules'; S.aim = 0; B.step(1850);"],
  "s4-found": ["B.go('desmond'); S.scroll = 96; B.chooseRule(0); B.draw(); B.press('b' + B.current().items.find((i) => i.b.bad).n); B.step(1000); B.step(2500);"],
  "s5-install": ["S.stack = []; B.fetchFile('mothilda'); B.openFile(0); B.step(900);"],
  "s5-helper": ["S.stack = []; B.fetchFile('radio'); B.fetchFile('mothilda'); B.openFile(0); B.step(2700);"],
  "s5-virus": ["S.stack = []; S.owned.push('roller'); B.fetchFile('free_sheep'); B.openFile(0); B.step(2700);"],
  "s5-settings": ["S.stack = []; S.wall = 'gingham'; B.draw(); B.press('icon-settings');"],
  "s5-shop": ["B.go('shop'); S.money = 40; S.scroll = 90;"],
  "s5-radio": ["S.stack = []; S.owned.push('radio', 'roller'); B.open('radio'); S.radio.on = true;"],
  "s2-menu": ["S.stack = []; S.owned.push('mothilda'); S.menu = true;"],
  "who": ["B.go('desmond'); B.press('who');"],
  "tablet": ["B.go('wilf'); S.scroll = 260;", 768], "phone-side": ["B.go('desmond'); B.press('lamp');", 740],
  "phone": ["", 360], "phone-page": ["B.go('wilf'); S.scroll = 60;", 360], "phone-lamp": ["B.go('desmond'); B.press('lamp');", 360], "phone-check": ["B.go('desmond'); B.chooseRule(0); B.draw(); B.press('b' + B.current().items.find((i) => i.b.bad).n); B.step(1850);", 360],
  "phone-board": ["B.open('board');", 360], "phone-desk": ["S.stack = [];", 360], "phone-shop": ["B.go('shop');", 360], "phone-settings": ["S.stack = []; B.draw(); B.press('icon-settings');", 360], "phone-rounds": ["S.tab = 'rounds'; B.open('board');", 360],
};
const HEIGHT = { 360: 740, 768: 1024, 740: 360 };
mkdirSync(out, { recursive: true });

// The whole way: letter, links, word, lamp, pay, shop, installer. Only what a visitor can do.
async function journey({ send, run, open, problems }) {
  const S = (expression) => run(`BECAINA.S.${expression}`);
  const until = async (expression, what) => { for (let i = 0; i < 300; i++) { if (await run(expression)) return; await sleep(100); } throw new Error("never happened: " + what); };
  const want = (pass, what) => { if (pass) console.log("  ok " + what); else problems.push(what); };
  const key = async (name, text) => { const code = { Enter: 13, Tab: 9, Escape: 27 }[name] ?? 0; await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key: name, windowsVirtualKeyCode: code, ...(text ? { text } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, windowsVirtualKeyCode: code }); await sleep(40); };
  // Tab until the wanted button has the focus, as a visitor would, then Enter.
  const tabTo = async (label) => { for (let i = 0; i < 90; i++) { if (await run(`document.activeElement.textContent.startsWith(${JSON.stringify(label)})`)) { await key("Enter", "\r"); await sleep(120); return; } await key("Tab"); } throw new Error(`Tab never reaches "${label}"; focus is on ${await run("document.activeElement.textContent")}`); };
  // Press where the button is drawn; scroll by the wheel or by a drag until it is there.
  const at = (id) => run(`(() => { BECAINA.draw(); const [,, k] = BECAINA.size, r = document.getElementById("stage").getBoundingClientRect(), h = BECAINA.hits.find((q) => q.id === ${JSON.stringify(id)}); if (!h) return null; const y = h.y + Math.min(h.h / 2, 8); return { x: r.x + (h.x + h.w / 2) * k, y: r.y + y * k, off: y < h.clip[1] + 2 ? -1 : y > h.clip[3] - 26 && h.page !== undefined ? 1 : 0 }; })()`);
  const point = (touch) => async (id) => {
    for (let i = 0; i < 40; i++) {
      const p = await at(id); if (!p) throw new Error("not on the screen: " + id);
      const [x, y] = touch ? [180, 420] : [640, 300];
      if (p.off && touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - 60 * p.off }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(60); continue; }
      if (p.off) { await send("Input.dispatchMouseEvent", { type: "mouseWheel", x, y, deltaX: 0, deltaY: 60 * p.off }); await sleep(60); continue; }
      if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
      else { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: p.x, y: p.y }); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x: p.x, y: p.y }); }
      await sleep(120); return;
    }
    throw new Error("cannot scroll to " + id);
  };
  const link = (to) => run(`"b" + BECAINA.current().items.find((i) => i.b.to === ${JSON.stringify(to)} && i.b.k === "link").n`);
  const bad = (id) => run(`"b" + BECAINA.current().items.find((i) => i.b.bad && i.b.bad[1] === ${JSON.stringify(id)}).n`);
  const shot = async (name) => writeFileSync(join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));

  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 768, deviceScaleFactor: 1, mobile: false }); await open("/hypnospace-hypnos/");
  console.log("keyboard, 1280 px");
  await tabTo("A letter from"); want(await S("letter") === "copy" && await S("stack.at(-1)") === "board", "the letter opens");
  await tabTo("Go to Lantern Square"); await tabTo("The Allotment"); await tabTo("Wilf's Whoppers"); want(await S("page") === "wilf", "links lead to Wilf");
  await key("/", "/"); await send("Input.insertText", { text: "whopper" }); await key("Enter", "\r"); await tabTo("GRAND MARROW 1999"); await key("l", "l"); await key("1", "1");
  await tabTo("Shine the lamp on: A striped marrow"); await until("BECAINA.S.result", "the answer"); await shot("play-found"); await tabTo("TAKE 40 WINKS"); await until("BECAINA.S.money === 40", "the pay"); want(true, "marked, checked and paid");
  await tabTo("Home"); await tabTo("The Night Shop"); await tabTo("MARMALADE: BUY"); await tabTo("marmalade.skin"); await until("BECAINA.S.install?.done", "the installer"); await tabTo("Installed!"); want(await S("theme") === "marmalade" && await S("money") === 10, "bought, installed, put on"); await shot("play-marmalade");

  for (const touch of [false, true]) {
    console.log(touch ? "touch, 360 px" : "mouse, 1280 px"); const press = point(touch);
    await send("Emulation.setDeviceMetricsOverride", touch ? { width: 360, height: 740, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 768, deviceScaleFactor: 1, mobile: false }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch }); await open("/hypnospace-hypnos/");
    await press("toast"); await press("letter-go"); await press(await link("allotment")); await press(await link("wilf")); await press("search"); await send("Input.insertText", { text: "whopper" }); await key("Enter", "\r"); await press(await link("desmond"));
    await press("lamp"); await press("rule0"); await press(await bad("copy")); await until("BECAINA.S.result", "the answer"); await press("pay"); await until("BECAINA.S.money === 40", "the pay"); want(true, "marked, checked and paid");
    await press("home"); await press(await link("lost")); await press(await link("sheep")); await press(await bad("flock")); await press("file0"); await until("BECAINA.S.sheep.length", "the flock"); await sleep(1500); await shot(touch ? "play-flock-360" : "play-flock");
    for (let i = 0; i < 10; i++) await press(await run(`(BECAINA.draw(), BECAINA.hits.filter((h) => h.id && h.id.startsWith("sheep") && h.x + h.w / 2 > 4 && h.x + h.w / 2 < BECAINA.size[0] - 4).pop().id)`)); want(await S("sheep.length") === 0, "the flock came, was counted and left");
  }
}
await withChrome(async ({ send, run, open, problems }) => {
  if (play) await journey({ send, run, open, problems });
  const list = play ? [] : Object.entries(STATES).filter(([n]) => !wanted.length || wanted.includes(n));
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  let size = 0;
  for (const [name, [script, width = 1920]] of list) {
    if (width !== size) await send("Emulation.setDeviceMetricsOverride", width === 1920 ? { width, height: 1160, deviceScaleFactor: 1, mobile: false } : { width, height: HEIGHT[width], deviceScaleFactor: 2, mobile: true });
    if (width !== size) await open("/hypnospace-hypnos/");   // one page per size: the pictures are computed once
    size = width;
    await run(`(() => { BECAINA.hold(true); BECAINA.restart(); ${B} ${name.startsWith("s3-letters") || name.includes("desk") ? "" : READ} ${script} BECAINA.draw(); })()`);
    for (let i = 0; i < 600; i++) { await sleep(100); if (await run("BECAINA.draw(), BECAINA.ready()")) break; }
    await sleep(120);
    const clip = await run("(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
    const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) problems.push(`${name}: ${over} px too wide`);
    const shot = await send("Page.captureScreenshot", { format: "png", clip: { ...(width === 1920 ? clip : { x: 0, y: 0, width, height: HEIGHT[width] }), scale: 1 } });
    writeFileSync(join(out, name + ".png"), Buffer.from(shot.data, "base64"));
  }
  if (!play) console.log(`${list.length} captures`);
  if (problems.length) { console.error("problems:\n" + problems.join("\n")); process.exitCode = 1; } else console.log("console clean, no requests to other hosts, no sideways scroll");
});
