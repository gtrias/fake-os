// Captures and real runs in headless Chrome: node duskers-terminal/capture.js <out-dir> [state …]
//        node duskers-terminal/capture.js --play <out-dir>
// The still states stop the clock through window.GRAPNEL and use a window of 1600 × 945: the
// bar takes 45 px and the rest has the size of the reference frames. --play goes the whole
// way with real keys at 1280 px, then with real touches at 360 px.
// Fails on a console error, an exception, a request to another host or sideways scroll.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sleep, withChrome } from "../tools/chrome.mjs";

const playing = process.argv[2] === "--play";
const [out, ...wanted] = process.argv.slice(playing ? 3 : 2);
if (!out) { console.error("usage: capture.js <out-dir> [state …]"); process.exit(2); }

/* plays the orders one after the other, with time between them */
const DO = "const A = GRAPNEL, G = A.G, go = (...o) => { for (const [line, t] of o) { A.submit(line); for (let i = 0; i < t * 20; i++) A.step(.05); } }, run = (t) => { for (let i = 0; i < t * 20; i++) A.step(.05); };";
const START = "A.wreck(); go(['a1', .3], ['navigate 2 r2', 5], ['generator', 2], ['d1', .3], ['navigate 1 3 r3', 5], ['gather 1', 6]);";
const LATE = START + "go(['motion 3', 1], ['d4', 9], ['d4', .5], ['navigate 4 r2', 4], ['d2; navigate 1 r4; gather', 9], ['d3; navigate 1 r5; gather', 8]);";
const STATES = {
  "s1-plan": [LATE + "go(['d8; navigate 1 r9', 7], ['flag r6', 0], ['d99', 0], ['motion 3', 2]); G.fine = true; document.getElementById('console').classList.add('fine');"],
  "s1-start": ["A.wreck(); run(.2);"],
  "s1-max": [START + "document.getElementById('lines').replaceChildren(); go(['open d2', 0], ['navigate r4', .5]); A.toggleMax();"],
  "s1-typing": [START + "document.getElementById('lines').replaceChildren(); go(['open d2', 0]); A.toggleMax(); A.setLine('na');"],
  "s1-listen": [START + "go(['motion 3', 1.6]);"],
  "s1-space": [LATE + "go(['d3', 1], ['navigate 1 r5', 4], ['navigate 1 r3', 6], ['d3', 1], ['a2', .1], ['a2', 5], ['d4', 1]);"],
  "s2-lit": [START + "A.select(1); go(['navigate 1 r3', 4]); A.M.drones[0].dir = -.7; A.toggleEye();"],
  "s2-dark": ["A.wreck(); go(['a1', .3], ['navigate 1 2 r2', 6]); A.select(1); A.M.drones[0].dir = 2.4; A.toggleEye();"],
  "s2-lock": ["A.wreck(); go(['a1', .3], ['navigate 1 r2', 6]); A.select(1); A.M.walkTo(20.6, 33); run(2); A.M.drones[0].dir = 3.4; A.toggleEye();"],
  "s2-listen": [START + "A.select(1); A.M.walkTo(16.6, 25.4); run(3); go(['motion 3', 1.2]); A.M.drones[0].dir = 0; A.toggleEye();"],
  "s2-copies": ["A.wreck(); go(['a1', .3], ['navigate 1 4 r2', 6]); A.select(1); const d = A.M.drones[0]; d.dir = 2.4; d.q = .62; A.toggleEye();"],
  "s2-bite": [START + "go(['d3', 0], ['navigate 1 r5', 9]); A.select(1); A.M.drones[0].hitAt = A.M.t - .6; A.toggleEye();"],
  "s2-snow": [START + "go(['d3', 0], ['navigate 1 r5', 9]); A.select(1); A.M.drones[0].hitAt = A.M.t - .1; A.toggleEye();", { moving: true }],
  "s2-stopped": [START + "A.select(1); const d = A.M.drones[0]; d.hp = 0; d.dead = A.M.t - .4; A.M.rev++; A.toggleEye();", { moving: true }],
  "s2-lost": [START + "A.select(1); const d = A.M.drones[0]; d.hp = 0; d.dead = A.M.t - 1.02; A.M.rev++; A.toggleEye();", { moving: true }],
  "s3-system": ["G.fuel = 4; G.sel = 3; A.show('stars');"],
  "s3-galaxy": ["G.tab = 2; G.star = 0; A.show('stars');"],
  "s3-universe": ["G.tab = 1; A.show('stars');"],
  "s4-drones": ["G.pick.d = 2; G.pick.slot = 0; A.show('crew');"],
  "s5-start": ["A.hurry();"],
  "s5-dock": ["A.hurry(); A.dock(); document.getElementById('docking').children[1].style.transition = 'none'; document.getElementById('docking').children[1].style.width = '20%';"],
  "s5-report": [START + "Object.assign(A.M.drones[0].load, { fuel: 3 }); go(['navigate all r1', 9], ['a1', 0], ['exit', 2]); A.hurry();"],
  "window-1280": [START, { width: 1280, height: 800 }],
  "phone": [START + "go(['motion 3', 1]); A.select(1); A.fit();", { width: 360, height: 740 }],
  "phone-eye": [START + "A.select(1); A.toggleEye();", { width: 360, height: 740 }],
  "phone-stars": ["G.fuel = 4; G.sel = 3; A.show('stars');", { width: 360, height: 740, full: true }],
  "phone-drones": ["A.show('crew');", { width: 360, height: 740, full: true }],
  "phone-start": ["A.hurry();", { width: 360, height: 740 }],
};
mkdirSync(out, { recursive: true });

async function journey({ send, run, open, problems }) {
  const want = (pass, what) => { if (pass) console.log("  ok " + what); else { problems.push(what); console.log("  NO " + what); } };
  const until = async (expression, what, max = 400) => { for (let i = 0; i < max; i++) { if (await run(expression)) return true; await sleep(100); } throw new Error(`never happened: ${what}. Console: ${await run("[...document.getElementById('lines').children].slice(-9).map((e) => e.textContent).join(' | ') + ' > ' + document.getElementById('line').value")}`); };
  const shot = async (name) => writeFileSync(join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  const CODE = { Enter: 13, Tab: 9, Escape: 27, " ": 32, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, F8: 119 };
  const key = async (name, text = name.length === 1 ? name : name === "Enter" ? "\r" : undefined) => { const windowsVirtualKeyCode = CODE[name] ?? name.toUpperCase().charCodeAt(0); await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", key: name, windowsVirtualKeyCode, ...(text ? { text } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, windowsVirtualKeyCode }); };
  const type = async (line) => { for (const c of line) await key(c); await key("Enter"); };
  const free = "GRAPNEL.M.drones.every((d) => !d.tasks.length)";

  console.log("keyboard, 1280 px");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await open("/duskers-terminal/"); await sleep(300);
  await key("x"); await key("y"); await until("GRAPNEL.G.screen === 'wreck'", "docking"); want(true, "docked with Y");
  await type("a1"); await key("n"); await key("Tab"); want(await run("document.getElementById('line').value") === "navigate ", "Tab ends the word");
  await type("2 r2"); await until(free, "Heron arrives"); await type("generator"); await until("GRAPNEL.M.on.has(0)", "power"); await type("d1; navigate 1 3 r3; gather 1; motion 3"); await until("GRAPNEL.M.used.has('motion') && " + free, "Dunlin listens");
  await type("d4"); await until("GRAPNEL.M.lodgers[0].room === 'r6'", "it goes into r6", 700); await type("d4"); want(await run("!GRAPNEL.M.get('d4').open"), "shut in r6"); await shot("play-shut");
  await key(" "); want(await run("GRAPNEL.G.eye"), "Space opens the eyes"); await sleep(400); await shot("play-eye");
  await type("d2; navigate 1 r4; gather 1"); await until("GRAPNEL.M.drones[0].load.fuel === 1 && " + free, "fuel in r4");
  await run("window.before = GRAPNEL.M.drones[0].x + GRAPNEL.M.drones[0].y"); await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "ArrowRight", windowsVirtualKeyCode: 39 }); await sleep(350); await send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowRight", windowsVirtualKeyCode: 39 }); want(await run("GRAPNEL.G.held.size === 0 && GRAPNEL.M.drones[0].x + GRAPNEL.M.drones[0].y > window.before + .5"), "an arrow drives the drone");
  await type("back"); await key(" ");
  want(await run("GRAPNEL.M.drones[0].tasks.length > 0"), "an alias moves them"); await until(free, "back home");
  await type("navigate 2 r2; generator 2"); await until("GRAPNEL.M.on.has(0)", "power again");
  await type("d3; d5; d7; navigate 1 r7; gather 1"); await until("GRAPNEL.M.drones[0].load.fuel === 2 && " + free, "fuel in r7"); await type("navigate 1 r8; gather 1"); await until("GRAPNEL.M.drones[0].load.fuel === 3 && " + free, "fuel in r8");
  await type("back"); await until(free, "all home"); await type("a1"); await type("exit"); await until("GRAPNEL.G.screen === 'text'", "the report"); await key("x"); await shot("play-report"); want(await run("GRAPNEL.G.sky.wrecks[0].done"), "the wreck is done");
  await key("Enter"); want(await run("GRAPNEL.G.screen") === "stars", "the stars"); await run("GRAPNEL.G.sel = GRAPNEL.G.sky.wrecks.findIndex((w) => !w.done)"); await key("ArrowRight"); await key("ArrowLeft");
  for (let i = 0; i < 8 && await run("GRAPNEL.G.act === null || GRAPNEL.G.act === undefined"); i++) await key("ArrowRight"); await key("t"); want(await run("GRAPNEL.G.screen") === "crew", "travelled"); await key("m"); await key(" "); await until("GRAPNEL.G.screen === 'wreck'", "the second wreck"); want(await run("!GRAPNEL.M.ship.first"), "a wreck from a seed"); await sleep(300); await shot("play-second");

  console.log("touch, 360 px");
  await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true }); await send("Emulation.setTouchEmulationEnabled", { enabled: true }); await open("/duskers-terminal/"); await sleep(300);
  /* a touch in the middle of something, where it is really on top */
  const tap = async (find, fx = .5, fy = .5) => {
    const p = await run(`(() => { const e = ${find}; if (!e) return null; e.scrollIntoView?.({ block: "nearest" }); const r = e.getBoundingClientRect(), x = r.x + r.width * ${fx}, y = r.y + r.height * ${fy}, top = document.elementFromPoint(x, y); return { x, y, ok: !!top && (e.contains(top) || top.contains(e) || (e.parentNode.getAttribute?.("role") === "button" && e.parentNode.contains(top))), top: top && (top.id || top.getAttribute("class")) }; })()`);
    if (!p) throw new Error("not there: " + find); if (!p.ok) throw new Error(`covered or off the screen: ${find} by ${p.top}`);
    await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(160);
  };
  const by = (text, where = "document") => `[...${where}.querySelectorAll("button, [role=button]")].find((b) => b.checkVisibility() && (b.getAttribute("aria-label") || b.textContent).startsWith(${JSON.stringify(text)}))`;
  /* a door in its middle; a room where there is most space around the finger, as a person would */
  const onPlan = async (id) => {
    await run("GRAPNEL.fit(true)"); await sleep(120); const e = by(id + ",", "document.getElementById('plan')"); if (id[0] !== "r") { await tap(`${e}.children[3]`); return; }
    const [x, y] = await run(`(() => { const g = ${e}, r = g.children[0].getBoundingClientRect(); let best = [.5, .5], most = -1; for (let i = 1; i < 10; i++) for (let j = 1; j < 10; j++) { const x = r.x + r.width * i / 10, y = r.y + r.height * j / 10; let free = 0; for (const d of [0, 4, 8, 12, 16]) { if (![[d, 0], [-d, 0], [0, d], [0, -d]].every(([a, b]) => g.contains(document.elementFromPoint(x + a, y + b)))) break; free = d + 1; } if (free > most) { most = free; best = [i / 10, j / 10]; } } return best; })()`);
    await tap(`${e}.children[0]`, x, y);
  };
  const card = (n) => tap(`document.getElementById("cards").children[${n - 1}].children[0]`), up = (n, i) => tap(`document.getElementById("cards").children[${n - 1}].children[${i}]`);
  await tap("document.getElementById('page')"); await tap(by("[Y]")); await until("GRAPNEL.G.screen === 'wreck'", "docking"); await sleep(200); await shot("play-touch-start");
  await onPlan("a1"); await card(2); await onPlan("r2"); await until(free, "Heron arrives"); await up(2, 1); await until("GRAPNEL.M.on.has(0)", "power"); want(true, "power, by touch");
  await onPlan("d1"); await card(1); await onPlan("r3"); await card(3); await onPlan("r3"); await until(free, "both in r3"); await up(3, 1); await card(1); await up(1, 1); await until(free, "gathered");
  await onPlan("d4"); await until("GRAPNEL.M.lodgers[0].room === 'r6'", "it goes into r6", 700); await shot("play-touch-listen"); await onPlan("d4"); want(await run("!GRAPNEL.M.get('d4').open"), "shut in r6, by touch");
  await tap(by("open", "document.getElementById('keys')")); await onPlan("d2"); await onPlan("d3"); await onPlan("d5"); await onPlan("d7"); await tap(by("Enter", "document.getElementById('keys')")); want(await run("['d2','d3','d5','d7'].every((d) => GRAPNEL.M.get(d).open)"), "one line made by pressing");
  for (const r of ["r4", "r7", "r8"]) { await card(1); await onPlan(r); await until(free, "Petrel arrives"); await up(1, 1); await until(free, "gathered"); }
  want(await run("GRAPNEL.M.drones[0].load.fuel") === 3, "three fuel, by touch"); await tap(by("navigate", "document.getElementById('keys')")); await tap(by("all", "document.getElementById('keys')")); await onPlan("r1"); await tap(by("Enter", "document.getElementById('keys')")); await until(free, "all home"); await onPlan("a1"); await tap(by("exit", "document.getElementById('keys')")); await until("GRAPNEL.G.screen === 'text'", "the report"); await tap("document.getElementById('page')"); await shot("play-touch-report"); want(await run("GRAPNEL.G.sky.wrecks[0].done"), "finished by touch alone");
}

await withChrome(async ({ send, run, open, problems }) => {
  if (playing) await journey({ send, run, open, problems });
  const list = playing ? [] : Object.entries(STATES).filter(([n]) => !wanted.length || wanted.some((w) => n.startsWith(w)));
  for (const [name, [script, { width = 1600, height = 945, moving = false, full = false } = {}]] of list) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: width < 700 ? 2 : 1, mobile: width < 700 });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: moving ? "no-preference" : "reduce" }] });
    await open("/duskers-terminal/"); await run("document.fonts.ready.then(() => 0)");
    await run(`(() => { ${DO} A.hold(true); ${script} if (A.M && G.screen === "wreck") A.draw(); })()`); await sleep(350);
    const over = await run("document.documentElement.scrollWidth - innerWidth"); if (over > 0) problems.push(`${name}: ${over} px too wide`);
    const tall = full ? await run("document.documentElement.scrollHeight") : height, top = width === 1600 ? 45 : 0;
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: full, clip: { x: 0, y: top, width, height: tall - top, scale: 1 } });
    writeFileSync(join(out, name + ".png"), Buffer.from(shot.data, "base64"));
  }
  if (!playing) console.log(`${list.length} captures`);
  if (problems.length) { console.error("problems:\n" + problems.join("\n")); process.exitCode = 1; } else console.log("console clean, no requests to other hosts, no sideways scroll");
});
