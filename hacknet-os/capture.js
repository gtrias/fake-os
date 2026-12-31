"use strict";
/* Captures in headless Chrome, and whole jobs done by keyboard and by pointer.
   States are set through window.BURROW, which is not part of the desktop.
   Usage: node hacknet-os/capture.js <out-dir> [state ... | runs | keyboard | pointer] */
const fs = require("node:fs"), path = require("node:path");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: node hacknet-os/capture.js <out-dir> [state ...]"); process.exit(2); }

// F.run types a line, F.step moves the clock. The desk is 1920 x 1080, as in the stills.
const BENCH = `F.run('connect 192.0.2.7'); F.step(1); F.run('probe'); F.step(1); F.run('latchkey 22'); F.step(11); F.run('skeleton');`;
const DONE = `F.S.step = 8; F.S.procs = []; `;
const OWN = `for (const [ip, n] of Object.entries(F.S.nodes)) { n.known = !n.provider; if (n.links.length < 9 && !n.provider && ip !== '192.0.2.201') n.admin = true; } Object.assign(F.S.nodes[F.S.home].fs.bin, F.S.nodes['192.0.2.7'].fs.bin, F.S.nodes['203.0.113.40'].fs.bin, F.S.nodes['203.0.113.96'].fs.bin); ${DONE}`;
const VAULT = `${OWN} F.run('shell'); F.run('connect vault'); F.step(1);`;
const STATES = {
  s1_yours: `${DONE} F.run('notes'); F.S.nodes['203.0.113.40'].known = F.S.nodes['203.0.113.96'].known = true; F.run('help'); ${BENCH} F.step(7); F.run('ls'); F.run('cd log'); F.run('ls'); F.run('cd ..'); F.run('ps'); F.run('scan'); F.step(1); F.run('dc'); F.run('connect 192.0.2.7'); F.step(1); F.S.procs[1].state='done'; F.S.procs[1].t = 0; F.step(.1)`,
  s1_first: `F.S.nodes['192.0.2.7'].links = ['198.51.100.12']; F.run('scan'); F.step(1); F.run('connect 192.0.2.7'); F.step(1)`,
  files: `${BENCH} F.step(12); F.run('dc'); F.run('connect bench'); F.step(1); F.run('cd home'); F.run('cat welcome.txt'); F.run('rm old-list.txt'); F.run('scp /'); F.run('cd ..'); F.run('cd log'); F.S.nodes['192.0.2.7'].admin = false; F.S.nodes['192.0.2.7'].ports[22] = true; F.run('skeleton'); F.step(4.4)`,
  ports_open: `${VAULT} F.run('probe'); F.step(1); F.S.nodes['192.0.2.201'].proxy.down = true; F.S.nodes['192.0.2.201'].firewall = { key: 'QWERTY', pass: 4, solved: true }; for (const p of [22, 104, 1433]) F.S.nodes['192.0.2.201'].ports[p] = true; F.run('ripple 80'); F.step(7.3); F.S.trace.left = 30.51; F.step(.05); F.S.trace.left = 30.51; F.S.theme = 'plum'; F.S.dirty.add('theme').add('view').add('net'); F.frame(0)`,
  ports_guarded: `${VAULT} F.S.nodes['192.0.2.201'].firewall = { key: 'QWERTY', pass: 0, solved: false }; F.run('theme slate'); F.run('probe'); F.step(1); F.S.nodes['192.0.2.201'].proxy.down = true; F.run('cellar 1433'); F.step(6.2); F.run('latchkey 22'); F.step(4.2); F.S.trace.left = 95.87; F.S.dirty.add('view'); F.frame(0)`,
  sql_web: `${VAULT} F.run('theme slate'); F.S.nodes['192.0.2.201'].proxy.down = true; F.run('ripple 80'); F.step(1); F.run('cellar 1433'); F.step(5); F.S.trace.left = 95.9; F.frame(0)`,
  firewall: `${DONE} ${OWN} F.S.nodes['203.0.113.96'].admin = false; F.run('connect freight'); F.step(1); F.run('probe'); F.step(1); for (let i = 0; i < 3; i++) { F.run('analyze'); F.step(1.7); }`,
  moss: `${OWN} F.run('connect bench'); F.step(1); F.run('shell'); F.run('connect bakery'); F.step(1); F.run('shell'); F.run('ls'); F.run('cat /'); F.run('cd home'); F.run('cat orders.txt'); F.run('theme moss'); F.step(1)`,
  honey: `${OWN} F.run('connect print'); F.step(1); F.run('theme honey'); F.run('mail'); F.step(1)`,
  chalk: `${OWN} F.run('connect vault'); F.step(1); F.S.nodes['192.0.2.201'].proxy.down = true; F.run('probe'); F.step(1); F.run('turnstile 21'); F.run('sandglass 104'); F.step(12); F.run('theme chalk'); F.step(.1)`,
  alarm: `${VAULT} F.run('theme rust'); F.S.nodes['192.0.2.201'].proxy.down = true; F.run('ripple 80'); F.S.trace.left = .01; F.step(3); F.run('connect provider'); F.run('connect 198.51.100.1'); F.step(1); F.run('probe'); F.step(1); F.run('latchkey 22'); F.run('turnstile 21'); F.step(11); F.run('skeleton'); F.step(8.5); F.S.alarm.left = 46; F.frame(0)`,
  no_room: `${VAULT} F.S.nodes['192.0.2.201'].proxy.down = true; F.run('probe'); F.step(1); F.run('latchkey 22'); F.run('ripple 80'); F.step(5); F.run('cellar 1433'); F.step(.2)`,
  pictures: `${VAULT} F.S.nodes['192.0.2.201'].ports[25] = F.S.nodes['192.0.2.201'].ports[21] = false; F.S.nodes['192.0.2.201'].proxy.down = true; F.run('turnstile 21'); F.run('pigeonhole 25'); F.step(4)`,
  sandglass: `${VAULT} F.S.nodes['192.0.2.201'].proxy.down = true; F.run('sandglass 104'); F.step(9)`,
  message: `${DONE} F.run('mail 1'); F.step(.1)`,
  boot: `F.frame(2.3)`,
  over: `F.S.mode = 'alarm'; F.S.alarm = { left: .01, total: 1, ip: '198.51.100.1' }; F.S.dirty.add('mode'); F.step(.1)`,
};

async function main() {
  const { sleep, withChrome } = await import("../tools/chrome.mjs");
  fs.mkdirSync(outDir, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (w, h, calm = true) => {
      await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }] });
      await open("/hacknet-os/");
      await run("localStorage.clear()");
      await open("/hacknet-os/");
      await sleep(150);
    };
    const shot = async (name, clip) => {
      const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 }, captureBeyondViewport: true } : {}) });
      fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(r.data, "base64")); console.log(`cap_${name}.png`);
    };
    const picked = wanted.filter((w) => STATES[w]), runs = wanted.filter((w) => !STATES[w]);
    for (const name of picked.length || runs.length ? picked : Object.keys(STATES)) {
      await page(1920, 1125, name !== "boot");
      await run(`{ const F = BURROW; F.freeze(); ${STATES[name]} }`);
      await sleep(120); await run("BURROW.S.dirty.add('net').add('ram'); BURROW.frame(0)");
      await shot(name, { x: 0, y: 45, width: 1920, height: 1080 });
    }
    const all = !wanted.length || runs.includes("runs");
    const ok = (v, what) => { console.log(`${v ? "ok  " : "FAIL"} ${what}`); if (!v) process.exitCode = 1; };
    const until = async (cond, ms = 40000) => { for (let t = 0; t < ms; t += 50) { if (await run(`(() => { const S = BURROW.S, N = S.nodes; return !!(${cond}); })()`)) return true; await sleep(50); } return false; };
    const key = async (k, code = k, text) => { const c = { Enter: 13, Escape: 27, Tab: 9, ArrowUp: 38 }[k]; await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: c, ...(k === "Enter" ? { text: "\r" } : text ? { text } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: c }); };
    const type = async (line) => { await send("Input.insertText", { text: line }); await key("Enter"); };
    const press = async (selector) => { // a real press at the middle of the thing, only if nothing covers it
      for (let i = 0; i < 60; i++) {
        const q = await run(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(selector)})].find((x) => x.getClientRects().length); if (!e) return null; e.scrollIntoView({ block: 'center' }); let b = (e.querySelector?.('.hit') ?? e).getBoundingClientRect(); const x = b.x + b.width / 2, y = b.y + Math.min(b.height / 2, 60), top = document.elementFromPoint(x, y); return { x, y, free: !!top && (e.contains(top) || top.closest('[data-run]') === e) }; })()`);
        if (q?.free) { for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: q.x, y: q.y, button: "left", clickCount: 1 }); return true; }
        await sleep(50);
      }
      await shot("stuck"); throw new Error("not reachable: " + selector);
    };
    const B = "N['192.0.2.7']", K = "N['203.0.113.40']", L = "N['203.0.113.96']", V = "N['192.0.2.201']", go = (line) => press(`.view [data-run="${line}"]`);

    if (all || runs.includes("keyboard")) {
      await page(1366, 768, false);
      ok(await run("!document.getElementById('dark').hidden"), "keyboard: it starts with its own lines"); await key("a", "KeyA");
      ok(await run("document.activeElement.id === 'line'"), "keyboard: any key passes, and the terminal has the focus");
      await type("connect 192.0.2.7"); await until("S.conn"); await type("probe"); ok(await until(`${B}.probed`), "keyboard: probe");
      const t0 = Date.now(); await type("latchkey 22"); ok(await run("BURROW.os.memory() === 742"), "keyboard: guide and latchkey take 742 MB"); ok(await until(`${B}.ports[22]`), "keyboard: port 22 opens"); const s = (Date.now() - t0) / 1000; ok(s > 7.5 && s < 9.5, `keyboard: in ${s.toFixed(1)} s`);
      await until("S.procs.length === 1"); await type("skeleton"); ok(await until(`${B}.admin`), "keyboard: inside");
      for (const l of ["cd bin", "scp turnstile.exe", "cd ../home", "cat welcome.txt", "rm old-list.txt", "cd /log", "rm *", "dc"]) await type(l);
      ok(await run("BURROW.S.story === 1 && BURROW.S.step === 8"), "keyboard: file deleted, log wiped, out: first job done"); await type("ps"); await type("kill 133"); ok(await until("S.procs.length === 0"), "keyboard: the guide closes");
      await send("Input.insertText", { text: "conn" }); await key("Tab"); ok(await run("document.getElementById('line').value === 'connect '"), "keyboard: Tab completes"); await run("document.getElementById('line').value = ''"); await key("ArrowUp"); ok(await run("document.getElementById('line').value === 'kill 133'"), "keyboard: the arrow brings back the last line"); await shot("run_1366");
      await run("document.getElementById('line').value = ''"); await type("save"); await open("/hacknet-os/"); await key("a", "KeyA"); ok(await run("BURROW.S.story === 1 && !!BURROW.S.nodes['198.51.100.12'].fs.bin['turnstile.exe']"), "keyboard: save keeps the session after a reload");
    }
    for (const [w, h] of all || runs.includes("pointer") ? [[360, 740], [1280, 768]] : []) {
      const tag = `pointer ${w}: `; await page(w, h);
      ok(await run("document.documentElement.scrollWidth <= innerWidth"), tag + "no sideways scroll");
      const enter = async (ip, ports, own) => { await press(`#map [data-run="connect ${ip}"]`); ok(await until(`S.conn === '${ip}'`), tag + `the dot connects to ${ip}`); await go("probe"); await until("S.view.name === 'ports'"); if (own) await own(); for (const group of ports) { for (const p of group) { await go(p); } ok(await until(`${JSON.stringify(group)}.every((g) => S.nodes[S.conn].ports[g.split(' ')[1]])`), tag + group.join(" and ")); await until("S.procs.every((p) => !p.port)"); } await go("skeleton"); ok(await until("S.nodes[S.conn].admin", 12000), tag + "inside"); };
      const wipe = async () => { await go("cd /log"); await until("S.path[0] === 'log'"); await press(await run(`!!document.querySelector('.view [data-run="rm *"]')`) ? '.view [data-run="rm *"]' : '.view [data-run^="rm "]'); await until("!Object.keys(S.nodes[S.conn].fs.log).length"); await press(".view [data-show]"); await go("dc"); await until("!S.conn"); };
      const file = async (dir, name, verb = "cat") => { await go(`cd /${dir}`); await go(`${verb} ${name}`); if (verb === "cat") { await until("S.view.name === 'file'"); await go("ls"); } };
      await enter("192.0.2.7", [["latchkey 22"]]); await until("S.view.name === 'node'"); await go("ls"); await file("bin", "turnstile.exe", "scp"); await file("home", "welcome.txt"); await file("home", "old-list.txt", "rm");
      if (w === 360) await shot("phone_files"); await press(".view [data-show]"); await wipe(); ok(await run("BURROW.S.story === 1"), tag + "first job done"); await press('.guide [data-run="kill 133"]'); await until("!S.procs.length");
      await press("#post"); await go("mail 2"); await go("connect 203.0.113.40"); await until("S.conn"); await go("dc"); await until("!S.conn");
      await enter("203.0.113.40", [["turnstile 21", "latchkey 22"]]); await until("S.view.name === 'node'"); await go("ls"); await file("bin", "ripple.exe", "scp"); await file("bin", "pigeonhole.exe", "scp"); await file("home", "delivery.txt"); await press(".view [data-show]"); await go("shell"); await wipe(); ok(await until("S.story === 2 && BURROW.os.memory() === 40", 6000), tag + "second job done, one shell left behind");
      await enter("203.0.113.96", [["pigeonhole 25", "ripple 80"], ["latchkey 22"]], async () => {
        for (let i = 1; i < 4; i++) { await go("analyze"); await until(`${L}.firewall.pass === ${i}`); } const grid = await run("BURROW.S.grid"); if (w === 360) await shot("phone_firewall");
        for (const [r, row] of grid.entries()) await press(`[data-pick="${r},${[...row].findIndex((c) => c >= "A" && c <= "Z")}"]`); await press("[data-answer]"); ok(await until(`${L}.firewall.solved`), tag + "the capitals answer the firewall");
      });
      ok(await run("BURROW.S.trace.left < 118 && BURROW.S.trace.left > 40"), tag + "the trace runs"); if (w === 360) await shot("phone_trace");
      await until("S.view.name === 'node'"); await go("ls"); await file("bin", "cellar.exe", "scp"); await file("bin", "sandglass.exe", "scp"); await file("home", "waybill-311.txt"); await press(".view [data-show]"); await go("shell"); await wipe(); ok(await run("BURROW.S.story === 3 && !BURROW.S.trace"), tag + "third job done, the trace stops");
      await press('#map [data-run="connect 192.0.2.180"]'); await until("S.conn"); await go("login"); await press("#login button"); ok(await until("N['192.0.2.180'].admin"), tag + "login with the clerk's name"); await go("shell"); await go("dc"); await until("!S.conn");
      await enter("192.0.2.201", [["latchkey 22", "ripple 80"], ["sandglass 104"], ["cellar 1433"]], async () => { await go("overload"); ok(await until(`${V}.proxy.down`, 30000), tag + "three shells flood the proxy"); for (let n = 3; n--;) { await press('.block:not(.closing) .ctl [data-run^="kill"]'); await until(`S.procs.filter((p) => p.state === 'run').length === ${n}`); } await until("!S.procs.length"); });
      await until("S.view.name === 'node'"); await go("ls"); await file("home", "remei.txt", "scp"); await go("rm remei.txt"); await press(".view [data-show]"); await wipe(); ok(await run("BURROW.S.story === 4 && BURROW.S.mail.length === 5"), tag + "the notebook is home");
      await press("#sound"); ok(await run("BURROW.S.sound"), tag + "sound turns on"); await press("#next-theme"); ok(await run("BURROW.S.theme === 'plum'"), tag + "the gear changes the theme");
      if (w === 360) { await run("scrollTo(0, 0)"); const box = await run("({ x: 0, y: 0, width: 360, height: document.documentElement.scrollHeight })"); await shot("phone_page", box); }
    }
    console.log(problems.length ? "PROBLEMS:\n" + problems.join("\n") : "console: no errors, no outside requests"); if (problems.length) process.exitCode = 1;
  });
}
main().catch((e) => { console.error(e); process.exit(1); });
