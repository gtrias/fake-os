/* Captures and real visits in headless Chrome.
   node titanfall2-bt-cockpit/capture.js [folder] [state …]     the screens, one by one, 1920 × 1080
   node titanfall2-bt-cockpit/capture.js [folder] --compare     also next to the frames, in compare/ (needs refs/)
   node titanfall2-bt-cockpit/capture.js [folder] --visit       whole walks in real time: keyboard at 1440 px, touch at 360 px */
const fs = require("node:fs"), path = require("node:path");
const here = __dirname, args = process.argv.slice(2), plain = args.filter((a) => !a.startsWith("--")), out = path.resolve(plain[0] ?? path.join(process.env.TMPDIR ?? ".", "captures")), only = plain.slice(1);
const REFS = path.join(here, "..", "refs", "titanfall2-bt-cockpit");
const WALK = `G.go("walk"); const S = G.S; S.told = ["fear", "road", "house", "drop"]; S.t = 9; S.clock = 4;`, LINK = (t) => `G.go("link"); G.S.told = STORY.LINK_TALK.map((x) => x[0]); G.S.clock = 3; G.S.t = ${t};`, BROKEN = `G.go("broken"); const S = G.S; S.walking = false; S.clock = 5; S.broken = true; S.phase = "broken"; S.t = 3; S.at = 250;`;
const IIG = "interfaceingame.com still", MP = "Steam, multiplayer trailer", SP = "Steam, campaign trailer", WL = "World of Longplays recording";
/* state: script, frame, what the frame is */
const STATES = {
  s1_cabin: [`${WALK} S.at = 20; S.walking = true;`, "s1_hud_iig.jpg", `${IIG}: the cabin`],
  s1_clean: [`${WALK} S.at = 120;`, "s1_clean_sp_59.2.jpg", `${SP}, 59.2 s: the cabin without marks`],
  s2_plate: [`G.start(); G.press(); G.S.clock = 3; G.S.t = .3;`, "s2_dark_mp_86.6.jpg", `${MP}, 86.6 s: the plate, with the marks already on it`],
  s2_centre: [`${WALK} S.at = 141; S.answers = { door: "face" }; S.rider = true; S.phase = "house"; S.t = 4.78;`, "s2_center_mp_86.7.jpg", `${MP}, 86.7 s: the middle sheet is on`],
  s2_sides: [`${WALK} S.at = 141; S.answers = { door: "face" }; S.rider = true; S.phase = "house"; S.t = 4.93;`, "s2_panels_mp_86.9.jpg", `${MP}, 86.9 s: the right sheet starts`],
  s3_broken: [`${BROKEN} G.words();`, "s3_broken_mp_95.0.jpg", `${MP}, 95.0 s: breakdown`],
  s3_down: [`${BROKEN} S.phase = "down"; S.t = .4;`, "s3_leave_mp_95.7.jpg", `${MP}, 95.7 s: the open floor of the hatch`],
  s3_out: [`${BROKEN} S.phase = "out"; S.t = 1;`, "s3_out_iig.png", `${IIG}: leaving`],
  s4_sweep: [`${WALK} S.at = 52; G.ask("road"); G.tick(.32);`, "s4_sweep_wl_2107.jpg", `${WL}, 2107 s: the sweep`],
  s4_answers: [`${WALK} S.at = 52; G.ask("road"); G.tick(.5); G.tick(.6); document.activeElement.blur();`, "s4_answers_wl_2107.jpg", `${WL}, 2107.8 s: two answers and the ring`],
  s4_chosen: [`${WALK} S.at = 52; G.ask("road"); G.tick(.5); G.choose(1); G.tick(.8);`, "s4_chosen_wl_2110.jpg", `${WL}, 2110 s: the chosen answer`],
  s5_line1: [`${LINK(3)} G.say(STORY.LINK_TALK[0][1], 9);`, "s5_line1_wl_1998.jpg", `${WL}, 1998 s: first line`],
  s5_rain: [`${LINK(5.3)} G.say(STORY.LINK_TALK[1][1], 9);`, "s5_rain_wl_2001.jpg", `${WL}, 2001 s: the green lines`],
  s5_line3: [`${LINK(20.85)} G.say(STORY.LINK_TALK[5][1], 9);`, "s5_line3_wl_2029.jpg", `${WL}, 2029 s: third line`],
  s5_image: [`${LINK(21.7)} G.say(STORY.LINK_TALK[5][1], 9);`, "s5_image_wl_2030.jpg", `${WL}, 2030 s: the image comes, colour by colour`],
  own_open: [`G.start(); G.S.clock = 3;`], own_carry: [`${WALK} S.at = 200; S.rider = true; S.walking = true; S.tilt = .35; S.gust = { t: 3, dir: 1, power: 1, warn: 2 };`], own_house: [`${WALK} S.at = 140; G.ask("door"); G.tick(.5); G.tick(1); document.activeElement.blur();`], own_end: [`${BROKEN} S.answers.last = "back"; S.phase = "end"; S.t = 3;`]
};

(async () => {
  process.exitCode = 1; /* until the end is reached: Chrome can go away without an error */
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); let failed = false; fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (width, height, { touch = false, reduce = false } = {}) => { await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: touch ? 2 : 1, mobile: touch }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch }); await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await send("Emulation.setFocusEmulationEnabled", { enabled: true }); await open("/titanfall2-bt-cockpit/"); await sleep(300); };
    const save = async (file, clip, more = { format: "png" }) => { const s = await send("Page.captureScreenshot", { ...more, ...(clip && { captureBeyondViewport: true, clip: { ...clip, scale: 1 } }) }); fs.writeFileSync(file, Buffer.from(s.data, "base64")); };
    const full = async (name) => save(path.join(out, name), { x: 0, y: 0, width: await run("innerWidth"), height: await run("Math.max(innerHeight, document.documentElement.scrollHeight)") });
    if (!args.includes("--visit")) {
      const names = Object.keys(STATES).filter((n) => !only.length || only.includes(n)); await page(1920, 1080 + 45 + 92); const clip = await run(`(() => { const r = document.getElementById("picture").getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
      for (const name of names) { await run(`(() => { const G = BASTAIX; G.hold(); ${STATES[name][0]}; G.words(); G.paint(); })()`); await sleep(120); await save(path.join(out, `cap_${name}.png`), clip); console.log(name, clip.width, clip.height); }
      if (args.includes("--compare")) for (const name of names) {
        const [, frame, what] = STATES[name]; if (!frame) continue; const data = (f) => `data:image/${f.endsWith("png") ? "png" : "jpeg"};base64,${fs.readFileSync(f).toString("base64")}`, fig = (src, text) => `<figure style="margin:0"><img style="display:block;width:1160px;height:652.5px" src="${src}"><figcaption style="padding:6px 0 12px">${text}</figcaption></figure>`;
        const html = `<body style="margin:0;padding:16px;width:1160px;background:#121616;color:#dfe7e5;font:16px sans-serif">${fig(data(path.join(REFS, frame)), `Titanfall 2 (2016), ${what}`)}${fig(data(path.join(out, `cap_${name}.png`)), "BASTAIX, with its own outside, hand, names and texts")}</body>`;
        await send("Page.navigate", { url: "about:blank" }); await sleep(150); await send("Emulation.setDeviceMetricsOverride", { width: 1192, height: 400, deviceScaleFactor: 1, mobile: false }); await run(`document.open(); document.write(${JSON.stringify(html)}); document.close(); Promise.all([...document.images].map((i) => i.decode())).then(() => 1)`); await save(path.join(here, "compare", `compare_${name}.jpg`), { x: 0, y: 0, width: 1192, height: await run("document.body.scrollHeight") }, { format: "jpeg", quality: 86 });
      }
    } else {
      let bad = 0; const want = (ok, what, seen = "") => { console.log(`${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : ` ${JSON.stringify(seen)}`}`); if (!ok) bad++; };
      const code = { Enter: 13, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }, key = async (k, type) => { for (const t of type ? [type] : ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type: t, key: k, code: k, windowsVirtualKeyCode: code[k], ...(t === "keyDown" && k === "Enter" && { text: "\r" }) }); };
      const touch = async (type, points = []) => send("Input.dispatchTouchEvent", { type, touchPoints: points }), spot = (id) => run(`(() => { const e = document.getElementById("${id}"); e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return { x, y, hit: e.contains(document.elementFromPoint(x, y)), h: r.height, w: r.width }; })()`), tap = async (id) => { const p = await spot(id); if (!p.hit || p.h < 40) want(false, `${id} can be touched`, p); await touch("touchStart", [{ x: p.x, y: p.y }]); await touch("touchEnd"); };
      /* walks until the end like a careful person: answers, leans against the wind, pulls the handle */
      const visit = async (name, act, answers) => {
        let n = 0, holding = 0, shot = new Set(); const t0 = Date.now(); for (;;) {
          const s = await run(`(() => { const S = BASTAIX.S; return { phase: S.phase, ask: S.ask && S.ask.step, walking: S.walking, tilt: S.tilt, wind: STORY.wind(S.gust), at: S.at, hull: S.hull, falls: S.falls, t: S.t, focus: document.activeElement.id }; })()`); const mark = s.ask === "open" ? `ask${n}` : s.phase; if (!shot.has(mark)) { shot.add(mark); await sleep(250); if (/^(ask|walk|broken|out|link|open)/.test(mark)) await full(`${name}_${mark}.png`); }
          if (s.phase === "end" && s.t > 2) { await full(`${name}_end.png`); want(true, `${name}: finished in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${s.falls} falls, hull ${s.hull}`); break; } if (Date.now() - t0 > 700000) { want(false, `${name}: finished`, s); break; }
          const lean = s.phase === "walk" && !s.ask ? s.tilt > .22 ? -1 : s.tilt < -.22 ? 1 : 0 : 0; if (lean !== holding) { await act.lean(lean, holding); holding = lean; }
          const free = async () => { if (holding) await act.lean(0, holding); holding = 0; }; if (s.ask === "open") { await free(); await act.answer(answers[n++ % answers.length]); await sleep(200); } else if (!s.ask && (s.phase === "walk" && !s.walking && s.t > 2 || ["open", "broken"].includes(s.phase) || s.phase === "link" && name === "phone" || s.phase === "out" && s.t > 1)) { await free(); await act.next(); await sleep(s.phase === "link" ? 700 : 260); } await sleep(60);
        } };
      await page(1440, 900); want(await run("document.activeElement.id") === "do", "a fresh page has the focus on the main button"); await visit("desk", { next: () => key("Enter"), answer: (i) => key(i ? "ArrowDown" : "ArrowUp"), lean: async (to, was) => { if (was) await key(was < 0 ? "ArrowLeft" : "ArrowRight", "keyUp"); if (to) await key(to < 0 ? "ArrowLeft" : "ArrowRight", "keyDown"); } }, [0, 1, 0, 0, 1]);
      await page(360, 740, { touch: true }); await visit("phone", { next: () => tap("do"), answer: (i) => tap(`answer-${i}`), lean: async (to, was) => { if (was) await touch("touchEnd"); if (to) { const p = await spot(to < 0 ? "left" : "right"); await touch("touchStart", [{ x: p.x, y: p.y }]); } } }, [1, 0, 1, 1, 0]); want(await run("document.documentElement.scrollWidth") <= 360, "no sideways scroll at 360 px");
      const ms = await run("(() => { BASTAIX.hold(); BASTAIX.go('walk'); const t = performance.now(); for (let i = 0; i < 10; i++) BASTAIX.paint(); return (performance.now() - t) / 10; })()"); console.log(`one picture: ${ms.toFixed(1)} ms`); failed = bad > 0;
    }
    if (problems.length) { console.log(problems); failed = true; } else console.log("no console errors, no requests to other hosts"); process.exitCode = failed ? 1 : 0;
  });
})();
