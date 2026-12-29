"use strict";
/* Captures of every screen and one whole visit by keyboard and by touch, in headless Chrome.
   node alien-isolation-terminals/capture.js <out-dir> [state ... | flat | phone | page | visits [touch]]     none: everything
   States are set through window.FRESSA, which is not game interface. */
const fs = require("node:fs"), path = require("node:path");
const [, , out, ...wanted] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }
const deck = "F.begin();F.s.up=9;const w=F.s.world,t=w.thing;document.getElementById('note').textContent='';";
const put = (x, y, a, tx, ty) => `Object.assign(w.me,{x:${x},y:${y},a:${a}});Object.assign(t,{x:${tx},y:${ty},moving:true});F.drawDeck(0);`;
const desk = (n, code = "") => `F.begin();const w=F.s.world;w.lockers=[47,19];w.code='4719';F.sit('${n}');F.s.boot=9;F.phase();const d=F.s.desk;${code}F.drawDesk();document.getElementById('text').classList.remove('blank');F.focusHere();`;
const board = (code = "", t = 9) => `F.begin();F.sit('R');F.s.board.t=${t};${code}F.drawBoard();F.boardPhase(0);`;
const STATES = {
  tape_noise: "document.getElementById('card').hidden=true;F.s.tape=.8;F.tape(.8)", tape_ghost: "document.getElementById('card').hidden=true;F.tape(1.4)", tape_mark: "document.getElementById('card').hidden=true;F.tape(3)", tape_band: "document.getElementById('card').hidden=true;F.tape(4.85)", tape_strips: "document.getElementById('card').hidden=true;F.tape(5.7)", tape_still: "document.getElementById('card').hidden=true;F.tape(9)", tape_title: "F.finishTape()",
  deck_start: deck + "F.drawDeck(0)", deck_hall: deck + put(4.5, 9.5, -.05, 14.5, 7.5), deck_back: deck + put(12.5, 9.8, -1.57, 12.6, 15), deck_desk: deck + put(2.6, 2.5, 3.14, 6, 7), deck_board: deck + "w.switchDoor=true;" + put(22.3, 15.4, .02, 12, 8), deck_lobby: deck + "w.power.door=true;w.power.lift=true;w.switchDoor=true;" + put(12.5, 3.2, -1.57, 12.6, 9), deck_door: deck + put(20.5, 9.8, 1.57, 12.6, 9),
  tracker: deck + "F.raise(true);F.redraw(1);F.tracker({dot:{angle:.28,at:.785},side:null,near:.59,goal:-1.45,togo:1})", tracker_back: deck + "F.redraw(1);F.tracker({dot:{angle:.55,at:.8},side:'back',near:.47,goal:1.9,togo:1})", tracker_idle: deck + "F.redraw(1);F.tracker({dot:null,side:null,near:null,goal:.55,togo:.369415})", tracker_dark: deck + "F.redraw(1);F.tracker({dot:null,side:null,near:null,goal:-2.55,togo:1},1,false)",
  desk_boot: desk(1, "F.s.boot=1.32;F.phase();"), desk_blocks: desk(1, "F.s.boot=2.3;F.phase();"), desk_letter: desk(1), desk_tab: desk(1, "d.level='tab';"), desk_refused: desk(1, "F.D.pick(w,d,1);F.D.openRow(w,d,0);"), desk_voice: desk(1, "F.D.pick(w,d,2);F.D.openRow(w,d,0);d.playing=17.5;") + "F.s.view='desk';F.step(.03);", desk_sealed: desk(1, "F.D.pick(w,d,3);"),
  desk_code: desk(2, "d.level='keypad';F.s.key='8';"), desk_door: desk(2, "w.store=true;F.D.openRow(w,d,0);F.D.select(w,d);"),
  board_boot: board("", 1.1), board_start: board("", 3.5), board_menu: board("F.s.world.power.siren=true;F.s.board.item=2;"), board_lift: board("const p=F.s.world.power;p.siren=p.heaters=false;p.lift=true;F.s.board.place=1;F.s.board.item=1;"), board_off: board() + "document.getElementById('console').dataset.phase='off';",
  end: "F.s.world.clock=252;F.openTape(true)",
};
const failures = [], want = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) failures.push(what); };
(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const load = async (width, height, reduce, touch = false, scale = width < 640 ? 2 : 1) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] }); await send("Emulation.setTouchEmulationEnabled", { enabled: touch });
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: width < 640 }); await run("window.before=1"); await open("/alien-isolation-terminals/"); for (let i = 0; i < 100 && await run("!!window.before || !window.FRESSA").catch(() => true); i++) await sleep(50); /* not the page of the last visit */ await run("document.fonts.ready.then(()=>1)"); await sleep(250);
    };
    const shot = async (name) => { const s = await send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(path.join(out, `cap_${name}.png`), Buffer.from(s.data, "base64")); console.log(name); };
    const pose = (code) => run(`(()=>{const F=FRESSA;F.s.frozen=true;${code}})()`);
    /* The tracker of the comparisons: from the front, without its tilt. */
    const flat = "Object.assign(document.getElementById('tracker').style,{transform:'none',left:0,top:0,bottom:'auto',height:'1033px'});document.getElementById('goal').textContent='';document.getElementById('use').hidden=true;const c=document.getElementById('deck');c.style.visibility='hidden';";
    for (const n of ["tracker", "tracker_back", "tracker_idle", "tracker_dark"]) if (!wanted.length || wanted.includes("flat")) { await load(1560, 1221, true); await pose(STATES[n] + ";" + flat); await sleep(120); await shot(`flat_${n}`); }
    const names = wanted.length ? wanted.filter((n) => STATES[n]) : Object.keys(STATES);
    for (const n of names) { await load(1560, 1221, !n.startsWith("board_") && !n.startsWith("desk_b"), false, n.startsWith("board_") ? 2 : 1); await pose(STATES[n]); await sleep(120); await shot(n); }
    if (!wanted.length || wanted.includes("phone")) for (const n of ["tape_title", "deck_hall", "desk_letter", "desk_code", "desk_boot", "board_menu"]) { await load(360, 740, true, true); await pose(STATES[n]); await sleep(120); await shot(`phone_${n}`); want(await run("document.documentElement.scrollWidth <= innerWidth"), `360 px, ${n}: no sideways scroll`); }
    if (!wanted.length || wanted.includes("page")) for (const n of ["deck_hall", "desk_letter", "board_menu"]) { await load(1440, 900, true); await pose(STATES[n]); await sleep(120); await shot(`page_${n}`); }
    if (!wanted.length || wanted.includes("visits")) for (const way of ["keyboard", "touch"]) {
      if (wanted.length && wanted.includes("touch") !== (way === "touch") && wanted.includes("touch")) continue;
      const phone = way === "touch"; await load(phone ? 360 : 1280, phone ? 740 : 800, true, phone);
      const CODES = { Enter: 13, Escape: 27, " ": 32, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
      const raw = (type, key) => send("Input.dispatchKeyEvent", { type, key, code: key.length === 1 && /[a-z]/.test(key) ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: CODES[key] ?? key.toUpperCase().charCodeAt(0), ...(type === "keyDown" && (key.length === 1 || key === "Enter") ? { text: key === "Enter" ? "\r" : key } : {}) });
      const press = async (key) => { await raw("keyDown", key); await raw("keyUp", key); await sleep(60); };
      const point = async (sel) => { const p = await run(`(()=>{const e=${sel.startsWith("(") ? sel : `document.querySelector(${JSON.stringify(sel)})`};if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`); if (!p) throw new Error("nothing at " + sel); return { x: p[0], y: p[1] }; };
      const tap = async (sel) => { const p = await point(sel); await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [p] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(80); };
      let holding = null;
      const hold = async (what) => { if (what === holding) return; if (phone) { if (holding) await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); if (what) await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [await point(`[data-hold="${what}"]`)] }); } else { const K = { "go:1": "w", "turn:-1": "a", "turn:1": "d" }; if (holding) await raw("keyUp", K[holding]); if (what) await raw("keyDown", K[what]); } holding = what; };
      /* walks as a visitor would: where the pale bar points */
      const walk = async (target) => {
        for (let i = 0; i < 900; i++) {
          const [rel, at, dark, me] = await run("(()=>{const F=FRESSA,w=F.s.world;return [F.W.bearing(w),F.W.reach(w),F.s.dark,[w.me.x,w.me.y]]})()");
          if (at === target) { await hold(null); await sleep(120); if (await run("FRESSA.W.reach(FRESSA.s.world)") === target) return true; continue; } /* still there after stopping */ if (dark) { await hold(null); await sleep(200); continue; }
          await hold(null);
          if (Math.abs(rel) > .2) { const x = rel > 0 ? 330 : 30, by = Math.max(-250, Math.min(250, -rel / .0065)); if (phone) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y: 160 }] }); await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + by, y: 160 }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(60); } else { await hold(rel > 0 ? "turn:1" : "turn:-1"); await sleep(Math.abs(rel) / 1.9 * 900); await hold(null); } }
          else { await hold("go:1"); await sleep(220); }
        }
        console.log("lost on the way to", target); await hold(null); return false;
      };
      const label = (box, text) => `([...document.querySelectorAll('#${box} button')].find((b)=>b.textContent.startsWith(${JSON.stringify(text)})))`;
      const start = Date.now();
      /* one press, and then only waiting: a loaded machine is slow to answer */
      const sit = async () => { if (phone) await tap("#touch"); else await press("e"); for (let i = 0; i < 40 && !await run("FRESSA.s.world.seated"); i++) await sleep(100); await sleep(100); };
      if (phone) await tap("#begin"); else await press("Enter");
      want(await run("FRESSA.s.view") === "deck", `${way}: in`);
      want(await walk("1"), `${way}: at the first desk`); await sit();
      want(/Mine is \d\d/.test(await run("document.getElementById('text').textContent")), `${way}: first locker read`); const a = (await run("document.getElementById('text').textContent")).match(/Mine is (\d\d)/)[1];
      if (phone) { await tap('[data-do="back"]'); await tap('[data-do="back"]'); } else { await press("Escape"); await press("Escape"); }
      want(await walk("2"), `${way}: at the office desk`); await sit();
      if (phone) await tap(label("tabs", "VOICES")); else { await press("ArrowLeft"); await press("ArrowDown"); await press("ArrowDown"); }
      if (phone) await tap(label("rows", "NOTE")); else await press("Enter");
      const b = (await run("document.getElementById('text').textContent")).match(/\. (\d\d)\. Say/)[1];
      if (phone) { await tap(label("tabs", "STORES")); for (const d of a + b) await tap(`[data-key="${d}"]`); await tap(label("rows", "SWITCH")); } else { await press("ArrowLeft"); await press("ArrowUp"); await press("ArrowUp"); for (const d of a + b) await press(d); await press("Enter"); }
      want(await run("FRESSA.s.world.switchDoor"), `${way}: ${a}${b} opens the box, and the door is released`);
      if (phone) { await tap('[data-do="back"]'); await tap('[data-do="back"]'); } else { await press("Escape"); await press("Escape"); }
      want(await walk("R"), `${way}: at the board`); await sit();
      if (phone) { await tap(label("systems", "HEATERS")); await tap(label("systems", "SIREN")); await tap(label("places", "LIFT")); await tap(label("systems", "LIFT")); await tap(label("systems", "LOBBY DOOR")); await tap('[data-do="back"]:not(#desk *)'); } else { await press("Enter"); await press("ArrowRight"); await press("Enter"); await press("q"); await press("Enter"); await press("ArrowDown"); await press("Enter"); await press("Escape"); }
      want(await run("FRESSA.s.world.power.lift && FRESSA.s.world.power.door"), `${way}: power to the lift and the door`);
      want(await walk("L"), `${way}: at the lift`); if (phone) await tap("#touch"); else await press("e");
      if (phone) await tap("#raise"); else await press(" ");
      want(!await run("FRESSA.s.world.tracker"), `${way}: tracker down`);
      for (let i = 0; i < 400 && await run("FRESSA.s.world.lift > 0"); i++) await sleep(100);
      if (!await run("FRESSA.W.reach(FRESSA.s.world)==='L'")) await walk("L");
      if (phone) await tap("#touch"); else await press("e");
      for (let i = 0; i < 40 && !await run("FRESSA.s.ended"); i++) await sleep(100);
      want(await run("FRESSA.s.ended") === true, `${way}: up. ${(await run("document.getElementById('card-text').textContent")).split("\n").pop()} (${Math.round((Date.now() - start) / 1000)} s)`); await shot(`visit_${way}`);
    }
    want(!problems.length, "console without errors" + problems.join(" | "));
  });
  if (failures.length) { console.error(`${failures.length} failed`); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(1); });
