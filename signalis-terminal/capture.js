/* Captures and a real visit in headless Chrome.
   node signalis-terminal/capture.js [folder]             the machines, one by one
   node signalis-terminal/capture.js [folder] --compare   also next to the stills, in compare/ (needs refs/)
   node signalis-terminal/capture.js [folder] --visit     keyboard, mouse and touch, from the first Tab to the end */
const fs = require("node:fs"), path = require("node:path");
const here = __dirname, args = process.argv.slice(2), out = path.resolve(args.find((a) => !a.startsWith("--")) ?? path.join(process.env.TMPDIR ?? ".", "captures"));
const REFS = path.join(here, "..", "refs", "signalis-terminal"), SEED = 3;
const at = (name, more = "") => `S.open = 6; G.go("${name}"); G.tick(.3); ${more}`;
/* state: script, still, what the still is */
const STATES = {
  board: [`S.board.on = [false, true, false, true, true, false, false]; S.board.show = [870, 200];`, "s1_fusebox_press.png", "press kit of rose-engine: three switches on"],
  board_off: [``, "s1_off_go_21.00.jpg", "Gameplay Overview trailer, 21.0 s: all off"],
  board_two: [`S.board.on = [false, true, false, true, false, false, false]; S.board.show = [790, 390];`, "s1_two_go_22.25.jpg", "Gameplay Overview trailer, 22.25 s: two switches on"],
  board_done: [`G.S.night.board.answer.forEach((v, i) => { if (v) G.press("sw" + i); }); G.press("main"); G.tick(3)`],
  boot: [at("boot", "G.tick(5.6)"), "s5_boot_ps_4.50.jpg", "Press Showcase trailer, about 5.7 s: the start-up"],
  cards_empty: [at("cards"), "s3a_message_rd_28.50.jpg", "Release Date trailer, about 28.5 s: the card printer asks for a card"],
  cards: [at("cards", `Object.assign(S.cards, { phase: "dots", slide: 1, dots: [0, 1, 2, 3, 4].map((c) => [c < 4, c < 4, c < 4]) }); G.layout();`), "s3a_pattern_rd_29.75.jpg", "Release Date trailer, about 29.75 s: the dots"],
  store: [at("store"), "s3b_rack_lt_42.00.jpg", "Launch Trailer, 42.0 s: the carriage, blocked at both sides"],
  store_up: [at("store", "S.store.at = [1, 11];"), "s3b_rack_lt_42.50.jpg", "Launch Trailer, 42.5 s: two shelves higher"],
  lock: [at("lock", "S.lock.set = [6, 5, 4, 3]; S.lock.seen = [6, 5, 4, 3]; G.tick(.3)"), "s4_pins_press.png", "press kit of rose-engine: the pin reader"],
  lock_open: [at("lock", `S.lock.set = [...S.night.pins.goal]; G.press("look")`)],
  cab: [at("cab", "G.tick(1)"), "s2_cockpit_steam.jpg", "Steam page: the cockpit, lit"],
  cab_dark: [at("cab", "S.cab.awake = .15;"), "s2_dark_rd_43.75.jpg", "Release Date trailer, about 43.75 s: the cockpit in the dark"],
  cab_joined: [at("cab", `S.cab.set = { ...S.night.wave.goal }; G.press("join"); for (let i = 0; i < 20; i++) G.tick(.25)`)]
};

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (width, height, { touch = false, reduce = false } = {}) => {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await send("Emulation.setFocusEmulationEnabled", { enabled: true });
      await open("/signalis-terminal/"); await sleep(400);
    };
    const save = async (file, clip, more = { format: "png" }) => { const s = await send("Page.captureScreenshot", { ...more, ...(clip && { captureBeyondViewport: true, clip: { ...clip, scale: 1 } }) }); fs.writeFileSync(file, Buffer.from(s.data, "base64")); };
    const full = async (name) => save(path.join(out, name), { x: 0, y: 0, width: await run("innerWidth"), height: await run("document.documentElement.scrollHeight") });
    if (!args.includes("--visit")) for (const [name, [script, still, what]] of Object.entries(STATES)) {
      /* The clock of the page stands still: only the script moves it. */
      await page(1920, 1320); await run("{ window.requestAnimationFrame = () => 0; } new Promise((r) => setTimeout(r, 80))");
      const file = path.join(out, `cap_${name}.png`), shot = await run(`(() => { const G = HOARFROST; G.start(${SEED}); const S = G.S; ${script}; G.paint(); return G.panes[0].canvas.toDataURL("image/png"); })()`); fs.writeFileSync(file, Buffer.from(shot.split(",")[1], "base64")); console.log(name);
      if (!args.includes("--compare") || !still) continue;
      const data = (f) => `data:image/${f.endsWith("png") ? "png" : "jpeg"};base64,${fs.readFileSync(f).toString("base64")}`, fig = (src, text) => `<figure style="margin:0"><img style="display:block;width:1160px;height:652.5px" src="${src}"><figcaption style="padding:6px 0 12px">${text}</figcaption></figure>`;
      const html = `<body style="margin:0;padding:16px;width:1160px;background:#15181b;color:#dfe5e8;font:16px sans-serif">${fig(data(path.join(REFS, still)), `Signalis (2022), ${what}`)}${fig(data(file), "HOARFROST, with its own names, texts and rules")}</body>`;
      await send("Page.navigate", { url: "about:blank" }); await sleep(200); await send("Emulation.setDeviceMetricsOverride", { width: 1192, height: 400, deviceScaleFactor: 1, mobile: false });
      await run(`document.open(); document.write(${JSON.stringify(html)}); document.close(); Promise.all([...document.images].map((i) => i.decode())).then(() => 1)`); const height = await run("document.body.scrollHeight");
      fs.mkdirSync(path.join(here, "compare"), { recursive: true }); await save(path.join(here, "compare", `compare_${name}.jpg`), { x: 0, y: 0, width: 1192, height }, { format: "jpeg", quality: 88 });
    }
    else {
      let bad = 0; const want = (ok, what, seen = "") => { console.log(`${ok ? "ok  " : "FAIL"} ${what} ${ok ? "" : JSON.stringify(seen)}`); if (!ok) bad++; };
      const key = async (k, wait = 40) => { const code = { Enter: 13, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }[k] ?? k.toUpperCase().charCodeAt(0), text = k === "Enter" ? "\r" : k.length === 1 ? k : undefined; for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: k, code: k, windowsVirtualKeyCode: code, ...(type === "keyDown" && { text }) }); await sleep(wait); };
      const focus = () => run("[document.activeElement.dataset.id || document.activeElement.id, Boolean(document.activeElement.closest('.site-bar'))].join()"), S = (x) => run(`JSON.stringify(HOARFROST.S.${x})`).then((v) => v && JSON.parse(v));
      const tap = async (id, touch) => {
        const [x, y, hit, w, h] = await run(`(() => { const e = document.querySelector('[data-id="${id}"]') ?? document.getElementById('${id}'); e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return [x, y, e.contains(document.elementFromPoint(x, y)), r.width, r.height]; })()`);
        if (!hit || touch && Math.min(w, h) < 28) want(false, `${id} can be pressed`, [x, y, hit, w, h]);
        if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); } else for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x, y }); await sleep(60);
      };
      const steps = () => run("(() => { const { S } = HOARFROST, st = S.night.store, far = RULES.far(st); let [r, c] = S.store.at; const way = []; while (far.get(RULES.cell(r, c))) for (const [k, [dy, dx]] of Object.entries(RULES.WAYS)) if (RULES.free(st, r + dy, c + dx) && far.get(RULES.cell(r + dy, c + dx)) === far.get(RULES.cell(r, c)) - 1) { way.push(k); r += dy; c += dx; break; } return way; })()");

      /* 1440 px, only the keyboard, no click before */
      await page(1440, 900); await full("page_1440.png"); want(await focus() === "sw0,false", "a fresh page has the focus on the first switch", await focus()); await key("Enter"); want((await S("board.on"))[0], "the first Enter puts switch 1 on"); await key("Enter");
      await page(1440, 900); await key("Tab"); want(await focus() === "sw1,false", "the first Tab goes to switch 2", await focus()); await key("Enter"); want((await S("board.on"))[1] && await run("location.pathname") === "/signalis-terminal/", "Enter works there, on the same page"); await key("Enter");
      await run("HOARFROST.start(3)"); await sleep(60); for (const [i, on] of (await S("night.board.answer")).entries()) if (on) await key(String(i + 1)); await sleep(600); want((await S("board.show")).join() === (await S("night.board.want")).join(), "the readers show the wanted volts"); await full("page_board.png"); for (let i = 0; i < 8; i++) await key("ArrowRight"); want(await focus() === "main,false", "arrows reach the lever", await focus()); await key("Enter", 200); want(await focus() === "next,false", "the way on has the focus", await focus());
      await key("Enter", 1500); want(await S("at") === "boot", "the computer starts"); await sleep(6300); want(await S("done.boot"), "after seven seconds it is awake"); const seen = await run(`(() => { const c = document.querySelector(".pane canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 90) n++; return [n, getComputedStyle(document.documentElement).getPropertyValue("--brand-color-fg")]; })()`); want(seen[0] > 5000 && seen[1], "its text is on the glass, and the bar has its colours", seen); await full("page_boot.png"); await key("Enter", 500);
      await key("Enter", 900); want(await S("cards.phase") === "dots" && await focus() === "dot00,false", "the card is in, focus on the first dot", await focus()); const code = await S("night.code"); for (let c = 0; c < 5; c++) { for (let r = 0; r < 3; r++) { if (code[c] & [4, 2, 1][r]) await key("Enter"); if (r < 2) await key("ArrowDown"); } if (c < 4) { await key("ArrowRight"); await key("ArrowUp"); await key("ArrowUp"); } } await full("page_cards.png"); await key("ArrowDown"); await key("Enter", 200); want(await S("done.cards"), "the card is printed"); await key("Enter", 500);
      const names = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" }; await full("page_store.png"); for (const w of await steps()) await key(names[w]); await key("Enter", 200); want(await S("done.store"), "the box is taken"); await key("Enter", 500);
      const pins = await S("night.pins"); await key("ArrowRight"); for (let i = 0; i < 4; i++) { const n = pins.goal[i] - pins.start[i]; for (let k = 0; k < Math.abs(n); k++) await key(n > 0 ? "ArrowUp" : "ArrowDown"); await key("ArrowRight"); } await key("e", 700); want(await S("done.lock"), "the lock is open"); await full("page_lock.png"); await key("Enter", 1100);
      const { goal, start } = await S("night.wave"); for (const k of ["speed", "lift", "shift"]) { const n = goal[k] - start[k]; for (let i = 0; i < Math.abs(n); i++) await key(n > 0 ? "ArrowRight" : "ArrowLeft"); await key("ArrowDown"); } want(await focus() === "join,false", "below the knobs is JOIN", await focus()); await full("page_cab.png"); await key("Enter", 300); want(await S("cab.joined"), "the tractor feeds the line"); await sleep(4500); want(await S("cab.lamps") && await focus() === "next,false", "the night ends well", await focus()); await full("page_end.png"); await key("Enter", 300); want(await S("at") === "board" && Object.keys(await S("done")).length === 0, "another night");

      /* 360 px, touch, less motion */
      await page(360, 740, { touch: true, reduce: true }); await run("HOARFROST.start(8)"); await sleep(100); await full("phone_board.png"); const fits = async (n) => want(await run("document.documentElement.scrollWidth") <= 360, `360 px, ${n}: no sideways scroll`); await fits("board");
      for (const [i, on] of (await S("night.board.answer")).entries()) if (on) await tap(`sw${i}`, true); await tap("main", true); want(await S("done.board"), "360 px: board solved by touch"); await tap("next", true); want(await S("done.boot") || (await sleep(200), await S("done.boot")), "360 px, less motion: the text is there at once"); await full("phone_boot.png"); await fits("boot"); await tap("next", true);
      await tap("slot", true); const c2 = await S("night.code"); for (let c = 0; c < 5; c++) for (let r = 0; r < 3; r++) if (c2[c] & [4, 2, 1][r]) await tap(`dot${c}${r}`, true); await full("phone_cards.png"); await fits("cards"); await tap("print", true); want(await S("done.cards"), "360 px: card printed by touch"); await tap("next", true); await full("phone_store.png"); await fits("store"); for (const w of await steps()) await tap(w, true); await tap("take", true); want(await S("done.store"), "360 px: box taken by touch"); await tap("next", true);
      const p2 = await S("night.pins"); for (let i = 0; i < 4; i++) { const n = p2.goal[i] - p2.start[i]; for (let k = 0; k < Math.abs(n); k++) await tap(`${n > 0 ? "up" : "down"}${i}`, true); } await tap("look", true); want(await S("done.lock"), "360 px: lock opened by touch"); await full("phone_lock.png"); await fits("lock"); await tap("next", true); await full("phone_cab.png"); await fits("cab");
      const w2 = await S("night.wave"); for (const k of ["speed", "lift", "shift"]) { const n = w2.goal[k] - w2.start[k]; for (let i = 0; i < Math.abs(n); i++) await tap(`${k}${n > 0 ? "+" : "-"}`, true); } await tap("join", true); await sleep(200); want(await S("cab.lamps"), "360 px: the end by touch"); await full("phone_end.png");
      await page(1440, 900); await tap("sw3", false); want((await S("board.on"))[3], "the mouse works a switch"); await tap("sound", false); want(await run("document.getElementById('sound').getAttribute('aria-pressed')") === "true", "sound on when asked"); const ms = await run("(() => { const t = performance.now(); for (let i = 0; i < 10; i++) HOARFROST.paint(); return (performance.now() - t) / 10; })()"); console.log(`one picture: ${ms.toFixed(1)} ms`); if (bad) process.exitCode = 1;
    }
    if (problems.length) { console.log(problems); process.exitCode = 1; } else console.log("no console errors, no requests to other hosts");
  });
})();
