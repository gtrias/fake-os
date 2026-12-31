// Captures and real runs in headless Chrome:
//   node elite-dangerous-cockpit/capture.js <out-dir> [state …]   still states, the window at 1920 × 1080, and 360 px wide
//   node elite-dangerous-cockpit/capture.js --compare [montage …] frames next to the tribute, into compare/
//   node elite-dangerous-cockpit/capture.js --play <out-dir> [keys | mouse | touch]   both deliveries with real keys, then mouse and touch
// Fails on a console error, an exception or a request to another host.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sleep, withChrome } from "../tools/chrome.mjs";

const mode = process.argv[2]?.startsWith("--") ? process.argv[2] : null;
if (!process.argv[2]) { console.error("usage: capture.js <out-dir> [state …] | --compare [montage …] | --play <out-dir>"); process.exit(2); }
const out = mode === "--compare" ? join(import.meta.dirname, "compare") : process.argv[mode ? 3 : 2], wanted = process.argv.slice(3), REFS = join(import.meta.dirname, "../refs/elite-dangerous-cockpit");

const SECOND = "S.order = 1; S.crates = S.whole = 8;", JUMP = SECOND + "S.p = [-2570, 980, -9000]; F.DO.course(S, 'saltern'); F.DO.jump(S); S.log = S.log.slice(-1);", until = (phase) => `while (S.jump.phase !== '${phase}') G.later(.02);`;
const CINDER = `F.enter(S, 'saltern'); ${SECOND} S.log = [];`, HERE = "F.DO.ask(S); G.later(1.5);", STILL = "G.freeze();";
/* name: [script of the page, width of the window] */
const STATES = {
  start: [STILL],
  dashboard: [`${HERE} S.berth.left = 233; S.clock = 58874; S.throttle = 1; S.v = 238; S.p = [-2570, 980, -5118]; S.yaw = .49; S.pitch = -.225; S.heat = .29; S.log = []; ${STILL}`],
  chase: [`S.target = 'seagull'; S.throttle = .8; S.v = 190; S.p = [-1300, 260, -2700]; S.yaw = .55; S.pitch = .06; S.roll = -.12; S.t = 4; S.log = []; ${STILL}`],
  charging: [`${JUMP} ${until("charge")} G.later(1); S.clock = 64517; ${STILL}`], counting: [`${JUMP} ${until("count")} G.later(.35); ${STILL}`],
  tunnel: [`${JUMP} ${until("count")} G.later(2.2); ${STILL}`], burst: [`${JUMP} ${until("count")} G.later(4.8); ${STILL}`], arrival: [`${JUMP} ${until("exit")} S.p[1] = 1650; S.yaw = .5; S.pitch = .2; G.later(.4); ${STILL}`],
  places: [`${SECOND} F.DO.course(S, 'saltern'); S.p = [-2570, 980, -9000]; ${STILL} G.openAt('left', 'places'); await wait('on');`], orders: [`S.crates = 5; ${STILL} G.openAt('left', 'orders'); await wait('on');`],
  mosaic: [`${STILL} G.act('left'); G.ui.t = 0; await wait('tiles'); G.ui.t = .2 * .85 + .2; G.hand();`], ship: [`S.v = 160; ${STILL} G.openAt('right', 'home'); await wait('on');`], energy: [`${STILL} G.openAt('right', 'energy'); await wait('on');`],
  berth: [`${HERE} S.p = [104, -366, -1558]; S.legs = true; S.mode = 'hover'; S.yaw = -.12; S.pitch = -.6; S.roll = -.12; S.v = 18; S.berth.left = 192; S.log = []; ${STILL}`],
  approach: [`${HERE} S.p = [40, -330, -1790]; S.legs = true; S.mode = 'hover'; S.yaw = 0; S.pitch = -.3; S.v = 18; S.log = []; ${STILL}`],
  menu: [`${HERE} S.p = [80, -419.6, -1500]; S.legs = true; S.mode = 'hover'; S.yaw = S.pitch = 0; G.later(.6, { slow: 1 }); G.later(6); ${STILL}`],
  cinder: [`${CINDER} ${STILL}`], ground: [`${CINDER} ${HERE} S.p = [1, .4, 2]; S.legs = true; S.mode = 'hover'; S.yaw = S.pitch = 0; G.later(.6, { slow: 1 }); G.later(1); S.log = S.log.slice(-1); S.clock = 84044; ${STILL}`],
  liftoff: [`${CINDER} ${HERE} S.p = [6, 62, -40]; S.legs = true; S.mode = 'hover'; S.yaw = 0; S.pitch = -.12; S.v = 9; S.berth.left = 171; S.log = S.log.slice(-1); ${STILL}`],
  chart: [`${SECOND} F.DO.course(S, 'saltern'); S.clock = 64509; ${STILL} G.chart(true);`], end: [`S.done = [{ goods: 'LEMONS', crates: 12, whole: 12, time: 71 }, { goods: 'FIG SAPLINGS', crates: 8, whole: 7, time: 96 }]; ${CINDER} S.crates = 0; S.over = true; S.berth = { n: 1, left: 9 }; S.mode = 'down'; S.p = [0, 0, 0]; S.yaw = S.pitch = 0; ${STILL}`],
  "phone-start": ["", 360], "phone-berth": [`${HERE} S.p = [102, -396, -1512]; S.legs = true; S.mode = 'hover'; S.yaw = 0; S.pitch = -.16; ${STILL}`, 360], "phone-places": [`${STILL} G.openAt('left', 'places'); await wait('on');`, 360], "phone-ship": [`${STILL} G.openAt('right', 'home'); await wait('on');`, 360], "phone-energy": [`${STILL} G.openAt('right', 'energy'); await wait('on');`, 360], "phone-chart": [`${STILL} G.chart(true);`, 360], "phone-ground": [`${CINDER} ${HERE} S.p = [6, 62, -40]; S.legs = true; S.mode = 'hover'; S.yaw = 0; ${STILL}`, 360], "phone-menu": [`${HERE} S.p = [80, -419.6, -1500]; S.legs = true; S.mode = 'hover'; S.yaw = S.pitch = 0; G.later(.6, { slow: 1 }); G.later(6); ${STILL}`, 360], "phone-jump": [`${JUMP} ${until("count")} G.later(2.2); ${STILL}`, 360],
};
/* montage: [frame, state] */
const COMPARE = {
  "1_dashboard": ["steam_ss7_cockpit.jpg", "dashboard"], "2_charging": ["iig_cockpit-before-jump.jpg", "charging"], "3_berth": ["clip_landing-hud_3.0.jpg", "berth"], "4_mosaic": ["clip_navigation-menu_0.8.jpg", "mosaic"], "5_left_panel": ["iig_ship-screen-communications-and-navigation.jpg", "places"], "6_right_panel": ["iig_ship-screen-status.jpg", "ship"],
  "7_ground": ["iig_landed-on-planet.jpg", "ground"], "8_lift_off": ["clip_lift-off_5.3.jpg", "liftoff"], "9_tunnel": ["clip_hyperdrive-jump_3.0.jpg", "tunnel"], "10_burst": ["clip_hyperdrive-jump_5.6.jpg", "burst"], "11_arrival": ["clip_arriving-near-sun_3.0.jpg", "arrival"], "12_chart": ["iig_galaxy-map.jpg", "chart"], "13_berth_menu": ["iig_hangar.jpg", "menu"],
};
mkdirSync(out, { recursive: true });

/* A clean visit. Chrome drops a request when the network of the computer changes, so it tries again. */
async function visit({ run, open, problems }, tries = 4) {
  const before = problems.length; await run("window.old = true"); await open("/elite-dangerous-cockpit/");
  for (let i = 0; i < 100; i++) { if (await run("!window.old && Boolean(window.WHEELHOUSE)").catch(() => false)) { if (await run("Promise.all(['Wheelhouse', 'Wheelhouse Figures'].map((f) => document.fonts.load('20px \"' + f + '\"'))).then((l) => l.every((f) => f.length), () => false)")) return; break; } await sleep(50); }
  if (!tries) throw new Error("the page did not start: " + problems.slice(before).join("; "));
  console.log("  again: " + problems.splice(before).join("; ").slice(0, 160)); await visit({ run, open, problems }, tries - 1);
}
async function still(chrome, name) {
  const { send, run } = chrome, [script, width = 1920] = STATES[name], phone = width === 360;
  await send("Emulation.setDeviceMetricsOverride", { width, height: phone ? 740 : 1181, deviceScaleFactor: phone ? 2 : 1, mobile: phone }); await visit(chrome);
  await run(`(async () => { const G = WHEELHOUSE, F = G.F, S = G.S, wait = async (p) => { for (let i = 0; i < 400 && G.ui.phase !== p; i++) await new Promise((r) => setTimeout(r, 25)); }; ${script} })()`);
  if (name !== "mosaic") await run("new Promise((r) => { let n = 0; const f = () => (++n > 3 ? r() : requestAnimationFrame(f)); f(); })");
  const box = phone ? { x: 0, y: 0, width, height: 740 } : await run("(() => { const r = document.getElementById('view').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()");
  return Buffer.from((await send("Page.captureScreenshot", { format: "png", clip: { ...box, scale: 1 } })).data, "base64");
}

/* Both deliveries, only with what a visitor can do. */
async function play(chrome) {
  const { send, run, problems } = chrome, want = (pass, what) => { console.log((pass ? "  ok " : "  FAIL ") + what); if (!pass) problems.push(what); };
  const until = async (expression, what, tries = 1600) => { for (let i = 0; i < tries; i++) { if (await run(expression)) return; await sleep(50); } throw new Error("never happened: " + what + " " + await run("WHEELHOUSE.F.guide(WHEELHOUSE.S).say") + " " + problems.slice(0, 3).join("; ")); };
  const shot = async (name) => writeFileSync(join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  const codes = { Enter: 13, Tab: 9, Escape: 27, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 }, code = (k) => codes[k] ?? k.toUpperCase().charCodeAt(0);
  const down = (k, more = {}) => send("Input.dispatchKeyEvent", { type: k === "Enter" || k.length === 1 ? "keyDown" : "rawKeyDown", key: k, code: k, windowsVirtualKeyCode: code(k), ...(k === "Enter" ? { text: "\r" } : k.length === 1 ? { text: k } : {}), ...more }), up = (k, more = {}) => send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode: code(k), ...more });
  const key = async (k, more) => { await down(k, more); await up(k, more); await sleep(70); }, middle = (css) => run(`(() => { const r = document.querySelector(${JSON.stringify(css)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`), focus = () => run("document.activeElement.id || document.activeElement.textContent.trim()"), id = () => run("WHEELHOUSE.F.guide(WHEELHOUSE.S).id");
  /* What a pilot does over the berth: arrows until the rings are under the ship, then down. */
  const land = async (press, release) => {
    const on = new Set(), set = async (k, yes) => { if (yes && !on.has(k)) { on.add(k); await press(k); } else if (!yes && on.delete(k)) await release(k); };
    for (let i = 0; i < 2400; i++) { const [m, q, v] = await run("(() => { const S = WHEELHOUSE.S; return [S.mode, WHEELHOUSE.F.over(S), S.vel]; })()"); if (m !== "hover" || !q) break; const x = q[0] + v[0] * 1.1, z = q[2] + v[2] * 1.1, ok = Math.abs(q[0]) < 9 && Math.abs(q[2]) < 9; await set("ArrowRight", x < -4); await set("ArrowLeft", x > 4); await set("ArrowUp", z < -4); await set("ArrowDown", z > 4); await set("s", ok); await sleep(30); }
    for (const k of on) await release(k);
  };
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 768, deviceScaleFactor: 1, mobile: false }); await visit(chrome); const part = process.argv[4];
  if (!part || part === "keys") {
  console.log("keyboard, 1280 px");
  want(await focus() === "stage", "document.activeElement is the cockpit on load, without a click"); await key("Tab"); want(await focus() === "go", "the first Tab goes to the next step, inside the tribute"); await key("Tab", { modifiers: 8 }); await key("Tab", { modifiers: 8 }); want(await focus() === "sound", "Shift+Tab goes back to the bar"); await visit(chrome);
  want(await id() === "ask", "the first thing is to ask"); await key("Enter"); want(await id() === "wait" && await run("location.pathname") === "/elite-dangerous-cockpit/", "the first Enter asks for a berth"); await until("WHEELHOUSE.S.berth", "a berth"); await key("a"); await sleep(300); await until("!WHEELHOUSE.S.aim", "the ship turned"); await shot("play-1-berth"); await down("w"); await until("WHEELHOUSE.S.throttle >= 1", "full ahead"); await up("w");
  await key("q"); await until("WHEELHOUSE.ui.phase === 'on'", "the left panel"); want(await focus() === "PLACES", "the keys are in the panel"); await key("ArrowRight"); want(await focus() === "ORDERS", "the arrows go along the tabs"); await key("Enter"); await sleep(500); await shot("play-2-orders"); await key("Escape"); want(await focus() === "stage" && await run("document.getElementById('panel').hidden"), "Esc shuts it and gives the keys back");
  await until("WHEELHOUSE.S.mode === 'hover'", "over the berth"); await shot("play-3-hover"); await key("g"); want(await run("WHEELHOUSE.S.legs"), "G puts the legs out"); await land(down, up); await until("WHEELHOUSE.S.mode === 'down'", "the ship is down", 100); await until("WHEELHOUSE.S.done.length === 1", "delivered"); await sleep(300); await shot("play-4-delivered"); want(await run("WHEELHOUSE.S.done[0].whole") === 12, "twelve crates, all whole");
  await key("Enter"); want(await run("WHEELHOUSE.S.order") === 1, "Enter takes the next order"); await key("Enter"); want(await run("WHEELHOUSE.ui.chart"), "Enter opens the chart"); await sleep(300); await shot("play-5-chart"); await key("Enter"); want(await run("WHEELHOUSE.S.course") === "saltern", "Enter sets the course"); await key("Enter"); want(!await run("WHEELHOUSE.ui.chart") && await focus() === "stage", "and shuts the chart"); await key("Enter"); await until("WHEELHOUSE.S.mode === 'fly'", "flying"); await key("Enter"); await until("!WHEELHOUSE.F.tooNear(WHEELHOUSE.S)", "far enough"); await sleep(150);
  await key("j"); await until("WHEELHOUSE.S.jump && WHEELHOUSE.S.jump.phase === 'count'", "counting"); await key("Escape"); want(await run("WHEELHOUSE.S.mode") === "fly", "Esc calls the jump off"); await key("j"); await until("WHEELHOUSE.S.jump && WHEELHOUSE.S.jump.phase === 'count' && WHEELHOUSE.S.jump.t > 2.4", "the tunnel"); await shot("play-6-tunnel"); await until("WHEELHOUSE.S.system === 'saltern' && WHEELHOUSE.S.mode === 'fly'", "Saltern"); await shot("play-7-cinder");
  await key("Enter"); await until("WHEELHOUSE.S.berth", "a berth on Cinder"); for (let i = 0; i < 8 && await run("WHEELHOUSE.S.mode") === "fly"; i++) { if (!(await run("Boolean(WHEELHOUSE.F.guide(WHEELHOUSE.S).wait)"))) await key("Enter"); await sleep(1800); } await until("WHEELHOUSE.S.mode === 'hover'", "over the field"); await key("Enter"); await sleep(200); await shot("play-8-field"); await land(down, up); await until("WHEELHOUSE.S.done.length === 2", "the second delivery", 400); await sleep(200); await key("Enter"); await sleep(200); want(await id() === "over", "the day is done"); await shot("play-9-end");
  }
  if (!part || part === "mouse") {
  console.log("mouse, 1280 px"); await visit(chrome);
  const mouse = (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 }), click = async (css) => { const p = await middle(css); await mouse("mousePressed", ...p); await mouse("mouseReleased", ...p); await sleep(120); };
  const yaw = await run("WHEELHOUSE.S.yaw"); await mouse("mousePressed", 640, 260); await mouse("mouseMoved", 760, 260); await sleep(700); await mouse("mouseReleased", 760, 260); want(await run("WHEELHOUSE.S.yaw") > yaw + .02, "a drag to the right turns the ship to the right"); want(await focus() === "stage", "and the keys stay with the cockpit");
  const spot = (x, y) => run(`(() => { const r = document.getElementById('view').getBoundingClientRect(), p = WHEELHOUSE.W.spot('dash', ${x}, ${y}); return [p[0] + r.x, p[1] + r.y]; })()`), tap = async (x, y) => { const p = await spot(x, y); await mouse("mousePressed", ...p); await mouse("mouseReleased", ...p); await sleep(80); };
  await tap(1210, 900); want(Math.abs(await run("WHEELHOUSE.S.throttle") - .7) < .08, "a click on the speed gauge sets the speed"); await tap(1053, 1014); want(await run("WHEELHOUSE.S.range") === 16000, "a click on the ruler sets the range"); await tap(1486, 900); want(String(await run("WHEELHOUSE.S.shares")) === "4,2,3,3", "a click on a column moves energy"); const was = await run("WHEELHOUSE.S.target"); await tap(200, 830); want(await run("WHEELHOUSE.S.target") !== was, "a click on the target panel takes the next target");
  const press = await middle("[data-hold=slow]"); await mouse("mousePressed", ...press); await until("WHEELHOUSE.S.throttle < .1", "slower"); await mouse("mouseReleased", ...press); await sleep(200); want(!await run("WHEELHOUSE.hold().slow"), "Slower works while it is held, and no longer"); await click("[data-act=chart]"); const sun = await run("(() => { const r = document.getElementById('suns').getBoundingClientRect(), s = WHEELHOUSE.map.spots.find((q) => q[0] === 'tres' || q[0] === 'threepines'); return [s[1] + r.x, s[2] + r.y]; })()"); await mouse("mousePressed", ...sun); await mouse("mouseReleased", ...sun); await sleep(100); want(await run("WHEELHOUSE.map.pick") === "threepines", "a click on a sun chooses it"); await click("#column .foot button:last-child"); want(!await run("WHEELHOUSE.ui.chart"), "Close shuts the chart");
  }
  if (part && part !== "touch") return;
  console.log("touch, 360 px"); await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 2, mobile: true }); await send("Emulation.setTouchEmulationEnabled", { enabled: true }); await visit(chrome);
  const touch = (type, ...p) => send("Input.dispatchTouchEvent", { type, touchPoints: p.length ? [{ x: p[0], y: p[1] }] : [] }), poke = async (css) => { await touch("touchStart", ...await middle(css)); await touch("touchEnd"); await sleep(150); };
  want(await run("document.documentElement.scrollWidth") <= 360, "no sideways scroll"); await poke("#go"); await until("WHEELHOUSE.S.berth", "a berth, by touch"); await poke("#go"); await until("!WHEELHOUSE.S.aim", "turned"); await poke("#go"); await until("WHEELHOUSE.S.mode === 'hover'", "over the berth"); await poke("#go"); want(await run("WHEELHOUSE.S.legs"), "legs out, by touch"); await shot("play-10-phone-hover");
  let finger = false; const drag = {}; /* one finger slides the ship; when it stands over the rings, the finger goes to Down */
  for (let i = 0; i < 2400; i++) { const [m, q, v] = await run("(() => { const S = WHEELHOUSE.S; return [S.mode, WHEELHOUSE.F.over(S), S.vel]; })()"); if (m !== "hover") break; const c = (a) => Math.max(-1, Math.min(1, a)), ok = Math.hypot(q[0], q[2]) < 9 && Math.hypot(v[0], v[2]) < 3; if (ok) { if (finger) { await touch("touchEnd"); finger = false; } const p = await middle("[data-hold=slow]"); await touch("touchStart", ...p); await sleep(700); await touch("touchEnd"); continue; } if (!finger) { await touch("touchStart", 180, 200); finger = true; } drag.x = 180 + 90 * c(-(q[0] + v[0] * 1.2) / 25); drag.y = 200 - 90 * c(-(q[2] + v[2] * 1.2) / 25); await touch("touchMove", drag.x, drag.y); await sleep(40); }
  if (finger) await touch("touchEnd"); await until("WHEELHOUSE.S.done.length === 1", "delivered, by touch", 300); await sleep(200); await shot("play-11-phone-delivered"); want(true, "a delivery with one finger");
}

await withChrome(async (chrome) => {
  const { send, run, problems } = chrome;
  if (mode === "--play") await play(chrome);
  else if (mode === "--compare") for (const [name, [frame, state]] of Object.entries(COMPARE)) {
    if (wanted.length && !wanted.includes(name)) continue; const own = await still(chrome, state), data = (b, type) => `data:image/${type};base64,${b.toString("base64")}`;
    const both = await run(`(async () => { const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; }, a = await load(${JSON.stringify(data(readFileSync(join(REFS, frame)), "jpeg"))}), b = await load(${JSON.stringify(data(own, "png"))}), c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 1920; c.height = 564; g.fillStyle = "#181818"; g.fillRect(0, 0, 1920, 564); g.imageSmoothingQuality = "high"; g.drawImage(a, 0, 24, 958, 539); g.drawImage(b, 962, 24, 958, 539); g.font = "14px monospace"; g.fillStyle = "#e0e0e0"; g.fillText(${JSON.stringify("frame: " + frame)}, 6, 16); g.fillText(${JSON.stringify("tribute: " + state)}, 968, 16); return c.toDataURL("image/jpeg", .88); })()`);
    writeFileSync(join(out, `compare_${name}.jpg`), Buffer.from(both.split(",")[1], "base64")); console.log("compare_" + name);
  } else for (const name of wanted.length ? wanted : Object.keys(STATES)) { writeFileSync(join(out, name + ".png"), await still(chrome, name)); console.log(name); }
  await send("Emulation.setTouchEmulationEnabled", { enabled: false }); if (problems.length) { console.error(problems); process.exitCode = 1; }
});
