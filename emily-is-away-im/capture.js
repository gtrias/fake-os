/* Captures of CORDILL in headless Chrome. From the root of the repo:
     node emily-is-away-im/capture.js <out-dir>           every screen at 1920 × 1080, two at 360 px
     node emily-is-away-im/capture.js --play <out-dir>    five evenings with real keys, mouse and touch
     node emily-is-away-im/capture.js --compare           montages in compare/ (needs ffmpeg and refs/) */
const { execFileSync } = require("node:child_process");
const { mkdirSync, mkdtempSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const assert = require("node:assert");

const HERE = __dirname, REFS = join(HERE, "..", "refs", "emily-is-away-im");
const NAMES = `const C = CORDILL, $ = (i) => document.getElementById(i); $("nick").value = "paperboat"; $("name").value = "Alex"; $("nick").dispatchEvent(new Event("input"));`;
const CHAT = `${NAMES} $("sign").requestSubmit(); $("icon-ok").click(); C.line(); C.halt(); C.chat(); C.halt(); $("typing").textContent = ""; C.hint(""); document.activeElement.blur();`;
const SAY = (...lines) => lines.map((l) => (l[0] === ">" ? `C.put("paperboat", ${JSON.stringify(l.slice(1))});` : `C.put("tinkite", ${JSON.stringify(l)});`)).join("");
const ASK = (...l) => `C.choices(${JSON.stringify(l.map((x) => [x, x, ""]))}); C.hint("");`;
/* name: [script, frame, evening] */
const STATES = {
  "1_chat_empty": [CHAT + SAY("alex! youre here") + ASK("always", "not for long", "who is this?"), "e1-2.jpg"],
  "2_chat_colours": [CHAT + SAY("first: the admiral flew today", "forty metres. you should have seen it from the pier") + `C.S.paper = "#000000"; C.S.ink = "#00fc00"; $("reply").style.backgroundColor = "#000"; $("reply").style.color = "#00fc00";` + SAY(">told you so!", "wait, who painted your letters? its very you, i like it") + ASK("i got bored of black", "its for the kite", "you should see my shoes"), "e1-3.jpg"],
  "3_chat_written": [CHAT + SAY("the very same, i swear!", ">without me?", "the wind came and you were at work! dont be sore. i have a photo", "second. i got the place. at the school in brennhal. i leave in september") + ASK("thats nine hours by train. i looked it up") + `C.choose(0); C.write(Infinity); C.hint("");`, "e1-5.jpg"],
  "4_card": [CHAT + `C.card({ nick: "tinkite", state: 0 }); $("w-chat").hidden = $("w-list").hidden = true; document.activeElement.blur();`, "e1-4.jpg"],
  "5_sign": [`const $ = (i) => document.getElementById(i); $("nick").focus();`, "e1-1.jpg"],
  "6_sign_ready": [NAMES + `$("name").focus();`, "t1-7.5.jpg"],
  "7_pictures": [NAMES + `$("sign").requestSubmit(); $("grid").children[7].click(); document.activeElement.blur();`, "t1-9.5.jpg"],
  "8_line": [NAMES + `$("sign").requestSubmit(); $("icon-ok").click(); C.line(); C.halt(); document.activeElement.blur();`, "t1-13.5.jpg"],
  "9_typing": [CHAT + `$("typing").textContent = "tinkite is writing...";`, "t1-17.0.jpg"],
  "10_palette": [CHAT + SAY("alex! youre here", ">always. well, since dinner", "first: the admiral flew today. forty metres. forty!!", ">our admiral? the kite we made from your mums bedsheet?", "the very same") + `$("log").lastChild.scrollIntoView(false); C.hint("berta keeps that one", true); $("paper").click(); document.activeElement.blur();`, "t1-50.5.jpg"],
  "11_hung_up": [CHAT + SAY("my dad wants the phone. same time tomorrow?", ">same time all summer, please", "all summer. night!") + `C.put(null, "tinkite has hung up"); C.hint("");`, "t1-109.5.jpg"],
  "12_date": [NAMES + `$("sign").requestSubmit(); $("icon-ok").click(); C.halt();`],
  "13_end": [CHAT + `C.evening(4); C.halt(); C.S.near = 14; C.S.last = 0; C.S.f = { kite: "string" }; C.S.kept = ["one string, two halves", "you sent berta to the party"]; $("date").hidden = true; C.finish(); document.activeElement.blur();`],
};

async function captures(out) {
  const { sleep, withChrome } = await import("../tools/chrome.mjs");
  mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    const shot = async (name, script, width, height, mobile = false) => {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
      await open("/emily-is-away-im/"); await run("localStorage.clear()"); await open("/emily-is-away-im/"); await run("document.fonts.ready.then(() => 1)");
      const top = await run(`document.getElementById("stage").getBoundingClientRect().top`);
      if (!mobile) await send("Emulation.setDeviceMetricsOverride", { width, height: height + top, deviceScaleFactor: 1, mobile });
      await run(`(() => { ${script} })()`); await sleep(150);
      const { data } = await send("Page.captureScreenshot", { format: "png", clip: mobile ? { x: 0, y: 0, width, height, scale: 1 } : { x: 0, y: top, width, height, scale: 1 } });
      writeFileSync(join(out, name + ".png"), Buffer.from(data, "base64"));
      if (mobile) assert.ok(await run("document.documentElement.scrollWidth <= innerWidth"), name + " scrolls sideways");
    };
    for (const [name, [script]] of Object.entries(STATES)) await shot(name, script, 1920, 1080);
    for (const name of ["2_chat_colours", "3_chat_written", "4_card", "6_sign_ready", "7_pictures", "8_line", "10_palette", "13_end"]) await shot("phone_" + name, STATES[name][0], 360, 740, true);
    assert.deepEqual(problems, []);
  });
}

async function play(out) {
  const { sleep, withChrome } = await import("../tools/chrome.mjs");
  mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const key = async (k) => {
      const code = { Enter: 13, Tab: 9, Escape: 27, Backspace: 8, ArrowDown: 40 }[k], text = k === "Enter" ? "\r" : k.length === 1 ? k : undefined;
      await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, windowsVirtualKeyCode: code ?? k.toUpperCase().charCodeAt(0), text });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, windowsVirtualKeyCode: code ?? k.toUpperCase().charCodeAt(0) });
    };
    const point = async (q, touch) => {
      const [x, y, hit] = await run(`(() => { const e = document.querySelector(${JSON.stringify(q)}), r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, h = document.elementFromPoint(x, y); return [x, y, h === e || e.contains(h)]; })()`);
      assert.ok(hit, q + " is covered");
      if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
      else for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
    };
    const until = async (test) => { for (let i = 0; i < 400; i++) { if (await run(test)) return; await sleep(25); } throw new Error("waited for " + test); };
    const phase = (p) => until(`CORDILL.phase === "${p}"`);

    for (const how of ["keyboard", "mouse", "touch"]) {
      const touch = how === "touch";
      await send("Emulation.setDeviceMetricsOverride", { width: touch ? 360 : 1280, height: touch ? 740 : 800, deviceScaleFactor: 1, mobile: touch });
      await send("Emulation.setTouchEmulationEnabled", { enabled: touch });
      await open("/emily-is-away-im/"); await run("localStorage.clear()"); await open("/emily-is-away-im/"); await run("CORDILL.scale = .04");
      if (how === "keyboard") { for (const c of "kestrel") await key(c); await key("Tab"); await key("Tab"); for (const c of "Noa") await key(c); await key("Enter"); await key("Enter"); await key("Enter"); }
      else { for (const q of ["#any-nick", "#any-name", "#enter", "#grid button:nth-child(5)", "#icon-ok", "#date-go"]) { await point(q, touch); await sleep(60); } }
      for (let evening = 0; evening < 5; evening++) {
        if (evening) { await until("CORDILL.S.evening === " + evening); }
        for (;;) {
          await until(`["choose", "over"].includes(CORDILL.phase)`);
          if (await run(`CORDILL.phase === "over"`)) break;
          if (how === "keyboard") { await key("1"); while (await run(`CORDILL.phase === "write"`)) await key("f"); await key("Enter"); }
          else { await point("#reply button:nth-child(2)", touch); while (await run(`CORDILL.phase === "write"`)) await point("#reply", touch); await phase("full"); await point("#send", touch); }
        }
        if (how === "keyboard") await key("Enter"); else await point("#reply button", touch);
      }
      await until(`CORDILL.front === "w-end"`); await sleep(100);
      console.log(how, "→", await run(`document.getElementById("end-name").textContent`));
      writeFileSync(join(out, `play_${how}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
      await point("#again-last", touch); await until(`CORDILL.phase === "choose"`);
    }
    assert.deepEqual(problems, []);
    console.log("no console errors, no outside requests");
  });
}

async function compare() {
  const dir = mkdtempSync(join(tmpdir(), "cordill-")), to = join(HERE, "compare");
  await captures(dir); mkdirSync(to, { recursive: true });
  const ff = (...a) => execFileSync("ffmpeg", ["-v", "error", "-y", ...a]);
  for (const [name, [, frame]] of Object.entries(STATES)) if (frame) ff("-i", join(REFS, frame), "-i", join(dir, name + ".png"), "-filter_complex", "[0]scale=1280:720[a];[1]scale=1280:720[b];[a][b]hstack", "-q:v", "3", join(to, `compare_${name}.jpg`));
  const phones = ["2_chat_colours", "3_chat_written", "4_card", "6_sign_ready", "7_pictures", "8_line", "10_palette", "13_end"];
  ff(...phones.flatMap((n) => ["-i", join(dir, `phone_${n}.png`)]), "-filter_complex", `hstack=inputs=${phones.length}`, "-q:v", "3", join(to, "cap_phone_360.jpg"));
}

const [mode, dir] = process.argv.slice(2);
const work = mode === "--play" && dir ? () => play(dir) : mode === "--compare" ? compare : mode && !mode.startsWith("--") ? () => captures(mode) : null;
if (!work) { console.error("usage: node emily-is-away-im/capture.js <out-dir> | --play <out-dir> | --compare"); process.exit(2); }
work().catch((e) => { console.error(e); process.exit(1); });
