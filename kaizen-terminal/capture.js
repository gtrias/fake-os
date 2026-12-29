"use strict";
/* Captures of every screen, and two whole visits by keyboard and by touch, in headless Chrome.
   node kaizen-terminal/capture.js <out-dir> [state ...]     no state: all of them, then the visits
   node kaizen-terminal/capture.js <out-dir> visits          only the visits
   States are set through window.ARNA, which is not game interface. */
const fs = require("node:fs"), path = require("node:path");
const [, , out, ...wanted] = process.argv;
if (!out) { console.error("usage: capture.js <out-dir> [state ...]"); process.exit(2); }
const on = "A.camera('near');", said = (list) => `A.talk(${JSON.stringify(list)});`;
/* Same shape as the reference frame: two lines, then three turns of one line each, a half written answer in the box. */
const TALK = said([["turn"], ["her", "Oh. A light came on, and here you are. I am ARNA."], ["her", "I look after the Filomena. Who is typing?"], ["turn"], ["you", "Ada"], ["her", "I will keep that somewhere dry."], ["turn"], ["you", "who are you?"], ["her", "I keep the lights and the manners here."], ["turn"], ["you", "you're a moth?"], ["her", "It seemed kind at the time."]]);
const type = (t) => `document.getElementById('line').value=${JSON.stringify(t)};document.getElementById('line').focus();document.getElementById('line').dispatchEvent(new Event('input'));`;
const STATES = {
  off: "", wide: on + TALK + "A.camera('wide');", talk: on + TALK + "document.querySelectorAll('.old').forEach((t)=>t.classList.remove('old'));" + type("a kind one. may i see the lamp ro"),
  runs: on + "setTimeout(()=>document.querySelectorAll('.old').forEach((t)=>t.classList.remove('old')));" + said([["turn"], ["you", "please open it"], ["her", "All right."], ["turn"], ["run", "> bolt 3 ......... drawn"], ["run", "> hinge heaters .. on"], ["run", "> lamp room ...... open"], ["turn"], ["her", "There. The door is open, and I am still here to say it."], ["turn"], ["you", "thank you"], ["her", "You are welcome."]]) + type("how are you doi"),
  line: on + "document.getElementById('stage').dataset.power='line';", empty: on + "document.getElementById('stage').dataset.power='empty';",
  lock: on + said([]) + "A.openLock();", lock3: on + said([]) + "A.openLock();'719'.split('').forEach(A.digit);", wrong: on + said([]) + "A.openLock();'1938'.split('').forEach(A.digit);",
  mosaic: on + said([]) + "A.broken(0);", mosaic2: on + said([]) + "A.broken(1);", bars: on + said([]) + "A.broken(3);", torn: on + said([]) + "A.broken(4);",
  grid: on + said([]) + "A.startGrid();const g=A.s.grid;g.pick(g.words[0].at[0]);g.pick(g.words[2].at[0]);g.pick(g.words[3].at[0]);g.pick(g.words[4].at[0]);for(let i=0;i<4000&&g.percent()<76;i++)g.step(.05);A.drawGrid();", grid25: on + said([]) + "A.startGrid();const g=A.s.grid;for(let i=0;i<400&&g.percent()<25;i++)g.step(.1);A.drawGrid();",
  lamp: "A.press();A.step(1);document.getElementById('stage').dataset.door='open';document.getElementById('stage').dataset.room='lit';A.camera('wide');document.getElementById('stage').dataset.power='off';",
};
const failures = [], want = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) failures.push(what); };

(async () => {
  const { withChrome, sleep } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const load = async (width, height, scale, reduce) => {
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reduce ? "reduce" : "no-preference" }] });
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: width < 640 }); await open("/kaizen-terminal/");
      for (let i = 0; i < 60 && !await run("!!window.ARNA"); i++) await sleep(100); await run("document.fonts.ready.then(() => 1)"); await sleep(250);
    };
    const shot = async (name, whole) => {
      const r = await run(whole ? "[0,0,innerWidth,document.documentElement.scrollHeight]" : "(()=>{const r=document.getElementById('stage').getBoundingClientRect();return [r.x+scrollX,r.y+scrollY,r.width,r.height]})()");
      const s = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: r[0], y: r[1], width: r[2], height: r[3], scale: 1 } }); fs.writeFileSync(path.join(out, `cap_${name}.png`), Buffer.from(s.data, "base64")); console.log(name);
    };
    const pose = (code) => run(`(()=>{const A=ARNA;A.freeze();let n=7;const random=()=>(n=n*16807%2147483647)/2147483647;A.start({year:'71',cabin:'26',random});${code}})()`);
    for (const name of wanted.length ? wanted.filter((w) => w in STATES) : Object.keys(STATES)) { await load(1500, 1190, 1, true); await run("document.getElementById('stage').style.height='980px'"); await sleep(80); await pose(STATES[name]); await sleep(150); await shot(name); }
    if (!wanted.length || wanted.includes("phone")) for (const name of ["off", "talk", "wrong", "grid", "mosaic", "bars", "torn"]) { await load(360, 740, 2, true); await pose(STATES[name]); await sleep(150); await shot(`phone_${name}`, true); want(await run("document.documentElement.scrollWidth <= innerWidth"), `360 px, ${name}: no sideways scroll`); }
    if (!wanted.length || wanted.includes("page")) for (const [w, h] of [[1440, 900], [1280, 720], [768, 1024]]) { await load(w, h, 1, true); await pose(STATES.talk); await sleep(150); await shot(`page_${w}`, true); }
    if (!wanted.length || wanted.includes("visits")) await visits({ send, run, load, shot, sleep });
    want(!problems.length, "no console errors and no requests to other hosts" + (problems.length ? ": " + problems.join(" | ") : ""));
  });
  if (failures.length) { console.error(`${failures.length} failed`); process.exit(1); }
})();

async function visits({ send, run, load, shot, sleep }) {
  const get = (e) => run(`(()=>{const A=ARNA,s=A.s,$=(i)=>document.getElementById(i);return ${e}})()`);
  const until = async (e, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await get(e)) return true; await sleep(40); } return false; };
  const VK = { Enter: 13, Escape: 27, Tab: 9, F2: 113, Backspace: 8 };
  const hit = async (k) => { const p = { key: k, windowsVirtualKeyCode: VK[k] ?? k.toUpperCase().charCodeAt(0) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p, ...(k.length === 1 ? { text: k } : k === "Enter" ? { text: "\r" } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
  const words = async (t) => { for (const c of t) await hit(c); };
  const quiet = () => until("!s.busy");

  /* by keyboard, at full speed */
  await load(1440, 900, 1, false); await run("ARNA.start({year:'71',cabin:'26'})");
  await hit("Enter"); await sleep(120); want(await until("s.power==='on'"), "keyboard: Enter switches the terminal on"); want(await until("document.activeElement.id==='line'"), "keyboard: the box has the focus");
  await quiet();
  const tell = async (t) => { await words(t); await hit("Enter"); await quiet(); };
  await tell("hi, i'm Ada"); want(await get("s.mind.s.name==='Ada'"), "keyboard: she keeps the name");
  await tell("please open the lamp room"); await tell("why?"); await tell("I promise to wake you up"); want(await get("s.mind.s.promised"), "keyboard: she takes the promise");
  const cps = await run("new Promise((done)=>{ARNA.send('who is nil');const t=performance.now(),look=()=>{if(ARNA.s.busy)return requestAnimationFrame(look);done([...document.querySelectorAll('.turn:last-child .her')].map((p)=>p.textContent).join('').length/(performance.now()-t)*1000)};look()})"); want(cps > 17 && cps < 22, `her answer runs at ${cps.toFixed(1)} letters a second`); await tell("how old is the ship"); want((await get("$('notes').textContent")).includes("1971"), "keyboard: the facts are noted");
  await words("open the door"); await hit("Enter"); want(await until("s.view==='lock'"), "keyboard: she opens the lock");
  await words("1234"); want(await until("$('digits').dataset.tone==='red'", 2000), "keyboard: a wrong code goes red"); want(await until("s.lock.digits==='' && s.lock.state==='ready'", 2000), "keyboard: the boxes empty again");
  await words("71"); await hit("Backspace"); await words("126"); want(await until("s.view==='talk'"), "keyboard: the right code goes on"); want(await until("s.view==='broken'"), "the pictures break"); want(await until("s.view==='grid'"), "the letters come");
  want((await get("s.grid.type('?')")) === null, "a sign is no letter"); for (const w of ["goodnight", "alone", "sleep", "dark", "stay"]) await words(w); want(await get("s.grid.left()===0"), "keyboard: five typed words are held");
  want(await until("s.mind.s.stage==='open' && s.view==='talk'"), "the bolt is drawn"); await quiet(); await tell("light the lamp"); want(await until("s.asleep && s.power==='off' && s.cam==='wide'"), "the lamp is lit and she is dark"); await sleep(2500); await shot("end_1440", true);
  want(await get("document.activeElement.textContent==='Press the blue button'"), "keyboard: the focus is on the blue button's line"); await hit("Enter"); want(await until("s.mind.s.after && s.power==='on'"), "keyboard: the promise is kept"); await quiet(); await tell("how did you sleep?"); want((await get("$('log').textContent")).includes("then there was you"), "she slept, and says so");

  /* by touch, on a phone, with reduced motion */
  await load(360, 740, 2, true); await send("Emulation.setTouchEmulationEnabled", { enabled: true }); await run("ARNA.start({year:'71',cabin:'26'})");
  const tap = async (e) => { await run(`(${e}).scrollIntoView({block:'center'})`); const [x, y] = await run(`(()=>{const r=(${e}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`); await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(120); };
  const chip = async (t) => { await tap(`[...document.querySelectorAll('.chips button')].find(b=>b.textContent===${JSON.stringify(t)})`); await quiet(); };
  await tap("document.getElementById('whole')"); want(await until("s.power==='on' && s.cam==='near'"), "touch: a tap on the terminal switches it on"); await quiet();
  for (const t of ["Good evening. My name is Ada.", "Please open the lamp room.", "Why is the lamp room shut?", "I promise to wake you.", "What is the code?", "Who is Nil?", "How old is the ship?"]) await chip(t);
  await shot("phone_visit", true); await chip("Open the lamp room, please."); want(await until("s.view==='lock'"), "touch: the buttons alone reach the lock");
  for (const d of "7126") await tap(`[...document.querySelectorAll('.keypad button')].find(b=>b.textContent==='${d}')`); want(await until("s.view==='grid'"), "touch: the keypad opens the motor");
  for (let i = 0; i < 5; i++) await tap(`document.querySelectorAll('.letters button')[ARNA.s.grid.words[${i}].at[1]]`); want(await get("s.grid.left()===0 && s.grid.alert<6"), "touch: five words picked"); want(await until("s.mind.s.stage==='open' && s.view==='talk'"), "touch: the door opens"); await quiet();
  await chip("Light the lamp."); want(await until("s.asleep && s.power==='off'"), "touch: the lamp is lit"); await shot("phone_end", true); await chip("Press the blue button"); want(await until("s.mind.s.after"), "touch: she wakes");
  await quiet(); await chip("Start over"); want(await get("s.power==='off' && !s.mind.s.name"), "touch: it starts over");
}
