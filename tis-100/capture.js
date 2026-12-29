"use strict";
/* Captures in headless Chrome, and whole cards done by keyboard and by pointer.
   States are set through window.TELER, which is not part of the machine.
   Usage: node tis-100/capture.js <out-dir> [state ... | runs | keyboard | pointer] */
const fs = require("node:fs"), path = require("node:path");
const SOLVED = require("./capture.solutions.js"), { CARDS } = require("./cards.js"), CORE = require("./core.js");
const [, , outDir, ...wanted] = process.argv;
if (!outDir) { console.error("usage: node tis-100/capture.js <out-dir> [state ... | runs | keyboard | pointer]"); process.exit(2); }

// All the cards open, then one of them with a program. T is window.TELER, B its bench.
const ALL = `for (const c of T.CARDS) B.of(T.CARDS.indexOf(c)).mended = true;`;
const put = (id, codes = SOLVED[id]) => `${ALL} T.openCard(${CARDS.findIndex((c) => c.id === id)}, 0); const codes = ${JSON.stringify(codes)}; for (let i = 0; i < 12; i++) if (B.card.grid[i] === "." && codes[i] !== undefined) B.write(i, codes[i]); document.activeElement.blur();`;
const RESULTS = `const add = (id, runs, best) => { const s = B.of(T.CARDS.findIndex((c) => c.id === id)); s.mended = !!best; s.runs = runs.map(([steps, nodes, lines]) => ({ steps, nodes, lines })); if (s.slots[0]) s.slots[0].best = best; };`;
const FREE = Object.fromEntries(Object.entries(CARDS.at(-1).pre));
const STATES = {
  bench_edit: `${put("wide-one")}`,
  bench_run: `${put("free", FREE)} B.play(); for (let i = 0; i < 2407; i++) B.advance(); B.mode = "fast";`,
  bench_error: `${put("free", { ...FREE, 11: "TOP:\n PASS UP, HAND\n PASS HAND, LEFT\n IFZ LOWER\n TRADE\n PASS HAND, RIGHT\n K" })} T.focus(11, 6, 2);`,
  bench_note: `${put("long-and-short", {})} B.codes.fill(""); document.querySelector(".cut .btn").click();`,
  cards: `B.saved.cards = {}; B.open(0, 0); T.freeze(); ${RESULTS} add("one-thread", [[80, 3, 3], [80, 3, 3], [80, 3, 3], [80, 3, 3], [95, 4, 5]], 0); T.show("cards");`,
  start: `T.show("start"); T.clock = 7.5;`,
  mended: `${put("two-into-one")} B.play(); while (B.running) B.advance();`,
  picture: `${put("cross-stitch")} B.play(); for (let i = 0; i < 260; i++) B.advance();`,
  wrong: `${put("doubled", { ...SOLVED.doubled, 1: " PASS UP, DOWN" })} B.play(); while (B.running) B.advance();`,
  spool: `${put("back-to-front")} B.play(); for (let i = 0; i < 1075; i++) B.advance();`,
  book: `T.show("book");`,
};

async function main() {
  const { sleep, withChrome } = await import("../tools/chrome.mjs");
  fs.mkdirSync(outDir, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const page = async (w, h, calm = true, clear = true) => {
      await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 500 });
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: calm ? "reduce" : "no-preference" }] });
      await open("/tis-100/");
      if (clear) { await run("localStorage.clear()"); await open("/tis-100/"); }
      await sleep(150);
    };
    const shot = async (name, clip) => {
      const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 }, captureBeyondViewport: true } : {}) });
      fs.writeFileSync(path.join(outDir, `cap_${name}.png`), Buffer.from(r.data, "base64")); console.log(`cap_${name}.png`);
    };
    const picked = wanted.filter((w) => STATES[w]), runs = wanted.filter((w) => !STATES[w]);
    for (const name of picked.length || runs.length ? picked : Object.keys(STATES)) {
      await page(1366, 813, name !== "start");
      await run(`{ const T = TELER, B = T.bench; T.freeze(); T.show("bench"); ${STATES[name]} T.draw(); }`);
      await sleep(name === "start" ? 1700 : 120); await run("TELER.draw()");
      await shot(name, { x: 0, y: 45, width: 1366, height: 768 });
    }
    const all = !wanted.length || runs.includes("runs");
    const ok = (v, what) => { console.log(`${v ? "ok  " : "FAIL"} ${what}`); if (!v) process.exitCode = 1; };
    const until = async (cond, ms = 20000) => { for (let t = 0; t < ms; t += 50) { if (await run(`(() => { const T = TELER, B = T.bench; return !!(${cond}); })()`)) return true; await sleep(50); } return false; };
    const CODES = { Enter: 13, Escape: 27, Tab: 9, Backspace: 8, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, F1: 112, F2: 113, F4: 115, F7: 118, F8: 119, F9: 120 };
    const key = async (k, modifiers = 0) => { await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode: CODES[k], modifiers, ...(k === "Enter" ? { text: "\r" } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k, windowsVirtualKeyCode: CODES[k], modifiers }); await sleep(30); };
    const type = async (text) => { for (const [i, line] of text.split("\n").entries()) { if (i) await key("Enter"); for (const c of line) await send("Input.dispatchKeyEvent", { type: "char", text: c }); } };
    const press = async (selector, touch) => { // a real press at the middle of the thing, only if nothing covers it
      for (let i = 0; i < 40; i++) {
        const q = await run(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(selector)})].find((x) => x.checkVisibility()); if (!e) return null; e.scrollIntoView({ block: "center" }); const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, top = document.elementFromPoint(x, y); return { x, y, free: !!top && (e.contains(top) || top.contains(e) && top === e) }; })()`);
        if (q?.free) {
          if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: q.x, y: q.y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
          else for (const t of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type: t, x: q.x, y: q.y, button: "left", clickCount: 1 });
          await sleep(60); return;
        }
        await sleep(50);
      }
      await shot("stuck"); throw new Error(`not reachable: ${selector}`);
    };
    const word = (w) => `.sheet .words button:nth-child(${[...Object.keys(CORE.WORDS), "UP", "DOWN", "LEFT", "RIGHT", "HAND", ..."0123456789-:", "NEW LINE", "ERASE"].indexOf(w) + 1})`;

    if (all || runs.includes("keyboard")) {
      await page(1366, 768, false);
      ok(await run("TELER.view === 'start'"), "keyboard: it starts with its own lines"); await key("Enter");
      ok(await run("TELER.view === 'bench' && TELER.active === 5 && document.activeElement.tagName === 'TEXTAREA'"), "keyboard: any key goes to the first card, in the empty node");
      await type("pass up, dwn"); await key("Enter"); ok(await until("document.querySelector('.node[data-i=\"5\"] .tag:not([hidden])')?.textContent === 'NOT A PLACE'"), "keyboard: a wrong word is marked when the line is left"); await shot("run_error");
      await key("F8"); ok(await run("TELER.bench.mode === 'stop'"), "keyboard: it does not run with a fault");
      for (let i = 0; i < 4; i++) await key("Backspace"); await type("down"); await key("F7"); ok(await run("TELER.bench.machine.steps === 1 && TELER.bench.mode === 'pause'"), "keyboard: F7 is one step"); await key("F7");
      ok(await until("document.querySelector('.node[data-i=\"1\"].exec .now') && document.querySelector('.arrow.full')"), "keyboard: the line at work and a full arrow"); await key("F8"); ok(await until("B.machine.steps > 20"), "keyboard: F8 plays"); await shot("run_play");
      await key("F9"); ok(await until("B.saved.cards['one-thread'].mended && !document.querySelector('#window').hidden"), "keyboard: F9 ends it, the card is mended"); await shot("run_mended");
      await key("Enter"); ok(await run("TELER.bench.card.id === 'doubled'"), "keyboard: Enter goes to the next card");
      await type(" pass up, hand\n plus hand\n pass hand, down"); await key("ArrowDown", 2); await type(" pass up, down"); await key("ArrowDown", 2); await type(" pass up, down"); ok(await run("TELER.active === 9"), "keyboard: Ctrl and an arrow change of node"); await key("F9"); ok(await until("B.saved.cards.doubled.mended"), "keyboard: second card mended"); await key("Escape"); await key("Escape"); await key("Escape");
      ok(await until("T.view === 'cards'"), "keyboard: Esc goes back to the cards"); await shot("run_cards"); await key("F4"); await key("Escape"); ok(await run("TELER.view === 'cards'"), "keyboard: F4 opens the handbook and Esc leaves it");
      await page(1366, 768, false, false); await key("Enter"); ok(await run("TELER.view === 'cards' && TELER.bench.mended === 2 && TELER.bench.saved.cards.doubled.runs.length === 1"), "keyboard: programs and results are still there after a reload");
      // The rest of the cards by hand would be long; test.js does them all.
      await run(`{ const B = TELER.bench; for (const c of TELER.CARDS.slice(0, 13)) B.of(TELER.CARDS.indexOf(c)).mended = true; TELER.openCard(13, 0); const s = ${JSON.stringify(SOLVED["share-out"])}; for (const i in s) B.write(+i, s[i]); }`); await key("F9");
      ok(await until("B.mended === 14 && !document.querySelector('#window').hidden"), "keyboard: the last card"); await key("Enter"); ok(await until("document.querySelector('#window.red h2')?.textContent.includes('IN THE CLOTH')"), "keyboard: the last note opens"); await shot("run_last");
    }
    for (const [w, h] of all || runs.includes("pointer") ? [[1440, 789], [360, 740]] : []) {
      const touch = w === 360, tag = `pointer ${w}: `, go = (s) => press(s, touch);
      await page(w, h, false);
      const wide = async () => ok(await run("document.documentElement.scrollWidth <= innerWidth"), `${tag}no sideways scroll (${await run("TELER.view")})`);
      await wide(); if (touch) await shot("phone_start"); await go("#skip"); ok(await run("TELER.view === 'bench'"), tag + "a press goes to the first card"); await wide();
      if (touch) {
        await shot("phone_bench"); await go('.grid .node[data-i="5"] .open'); ok(await run("TELER.opened === 5"), tag + "a node opens large");
        const r = await run("(() => { const b = document.querySelector('.sheet .node').getBoundingClientRect(); return [b.x, b.right, b.width]; })()"); ok(r[0] >= 0 && r[1] <= 360 && r[2] > 320, `${tag}it fills the width: ${r.map(Math.round)}`);
        for (const k of ["PASS", "UP", "DOWN"]) await go(word(k)); ok(await run("TELER.bench.codes[5] === ' PASS UP, DOWN'"), tag + "three keys write a whole line"); await shot("phone_node");
        await go('.sheet [data-side="UP"]'); ok(await run("TELER.opened === 1"), tag + "UP opens the node above"); await go(".sheet .done");
      } else {
        await go('.node[data-i="6"] textarea'); ok(await run("TELER.active === 6"), tag + "a press chooses a node"); await go('.node[data-i="5"] textarea'); await type(" PASS UP, DOWN");
      }
      await go("#run-step"); await go("#run-step"); ok(await run("TELER.bench.machine.steps === 2"), tag + "STEP"); await go("#run-play"); await until("B.machine.steps > 12"); if (touch) { await run("scrollTo(0, 0)"); await shot("phone_run"); } await go("#run-step"); ok(await run("TELER.bench.mode === 'pause'"), tag + "PAUSE");
      await go("#run-stop"); ok(await run("TELER.bench.mode === 'stop' && TELER.bench.machine.steps === 0"), tag + "STOP"); await go("#run-fast"); ok(await until("B.saved.cards['one-thread'].mended && !document.querySelector('#window').hidden"), tag + "FAST mends the card"); if (touch) await shot("phone_mended");
      await go("#window .btn:last-child"); ok(await run("TELER.bench.card.id === 'doubled'"), tag + "NEXT CARD"); await go(".cut .btn"); ok(await run("!document.querySelector('#window.red').hidden"), tag + "the broken node opens its note"); if (touch) await shot("phone_note"); await go("#window .btn");
      await go("#tab-cards"); await wide(); if (touch) await shot("phone_cards", { x: 0, y: 0, width: 360, height: 1500 }); await go('.tile[data-i="2"] .plate'); await go(".programs .btn"); ok(await run("TELER.bench.card.id === 'two-into-one'"), tag + "another card opens");
      await go("#tab-cards"); await go('.tile[data-i="14"] .plate'); await go('.tile[data-i="14"] .plate'); ok(await run("TELER.bench.card.free"), tag + "the free bench opens"); await go(".keys .btn:nth-child(3)"); await go(".keys .btn:nth-child(10)"); await go(".keys .btn:nth-child(11)"); ok(await run("TELER.bench.machine.inputs[0].values.join() === '90'"), tag + "the keys send 90"); await go("#run-fast"); ok(await until("B.machine.picture.version >= 792"), tag + "the example weaves a cloth"); await go("#run-step"); await wide(); if (touch) await shot("phone_free", { x: 0, y: 0, width: 360, height: 1400 });
      await go("#tab-book"); await wide(); if (touch) await shot("phone_book", { x: 0, y: 0, width: 360, height: 1600 }); await go("#sound"); ok(await run("document.querySelector('#sound').ariaPressed === 'true'"), tag + "sound turns on");
    }
    console.log(problems.length ? `PROBLEMS:\n${problems.join("\n")}` : "console: no errors, no outside requests"); if (problems.length) process.exitCode = 1;
  });
}
main().catch((e) => { console.error(e); process.exit(1); });
