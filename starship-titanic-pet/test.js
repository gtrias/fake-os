"use strict";
/* node starship-titanic-pet/test.js — the talker and the evening in Node, then the page once in headless Chrome, with its own clock. */
const fs = require("node:fs"), path = require("node:path");
const HERE = __dirname; global.TALK = require("./talk.js"); global.LINES = require("./lines.js"); const { evening, THINGS } = require("./game.js");
let failed = 0; const ok = (pass, what, seen) => { if (!pass) failed++; console.log(`${pass ? "ok  " : "FAIL"} ${what}${pass ? "" : ` · ${JSON.stringify(seen)}`}`); };
const texts = (l) => l.filter((x) => x.by !== "you").map((x) => x.text).join(" ");

/* 1. What it understands */
const MEANT = {
  "Can I come in?": "open", "Let me in!": "open", "open the dor": "open", "PLEASE open the door, it's late": "open", "What do you need?": "need", "How do I get in?": "need", "what should I do": "need",
  "Have you ever been inside?": "inside", "What is behind the door?": "inside", "have you seen the room": "inside", "What's it like in there?": "inside",
  "Would you like to come with me?": "invite", "We could go in together": "invite", "come and eat with me": "invite", "because you have never seen it": "invite", "so that you can see it": "invite", "Do you want to have supper with me?": "invite", "I'll tell you what it looks like": "invite",
  "I want you to go away": "leave", "I'm hungry": "hungry", "What's for dinner?": "menu", "Who are you?": "name", "are you a robot": "robot", "Are you an AI?": "robot", "I lost my tie": "collar", "who signs the chit": "chit", "you stupid doorknob": "stupid", "I'm so sorry": "sorry", "my name is Ada": "myname", "I don't understand": "help", "what do you think of the captain": "captain", "How are you?": "how", "giraffe": null, "": null,
};
for (const [t, id] of Object.entries(MEANT)) { const got = TALK.read(t).subject; if (got !== id) ok(false, `“${t}” means ${id}`, got); }
ok(true, `${Object.keys(MEANT).length} sentences read`);
{ const G = evening(), t = texts(G.send("I would like a giraffe")); ok(/giraffe/.test(t) || /did not|not in that order|through my head/.test(t), "it says when it does not know a word", t); ok(texts(evening().send("giraffe")).includes(String(TALK.count)), "and how many words it knows"); }
{ const ids = new Set(fs.readFileSync(path.join(HERE, "talk.js"), "utf8").match(/^\w+(?=: )/gm)); const none = Object.keys(LINES.pomfret).filter((k) => !LINES.pomfret[k].length); ok(!none.length && ids.has("invite"), "every subject of Pomfret has a line", none); }
{ const G = evening(); ok(G.send("<img src=x onerror=alert(1)>").length === 2 && G.send("x".repeat(999))[0].text.length === 160, "odd and long text is answered, and cut at 160"); }

/* 2. The evening */
{
  const G = evening(), S = G.S; G.send("I'm hungry"); G.send("because it is my birthday"); G.send("do not come with me"); ok(!S.reason, "hunger, birthdays and a refusal are not reasons");
  G.send("have you ever been inside?"); G.send("come in with me"); ok(S.reason && !S.won, "going in together is; the door stays closed without the rest");
  G.call("tansy"); G.send("a chit please"); ok(S.chit === "none", "Tansy does not sign standing up"); G.lever("chair"); G.lever("lamp"); G.send("a chit please"); ok(S.chit === "none", "nor in the dark"); G.lever("lamp"); G.send("a chit please"); ok(S.chit === "bag", "but on a chair, in the light, she does");
  G.call("barnaby"); G.send("give me a tie"); G.send("no"); ok(S.tie === "lost", "no tie for the honest"); G.send("yes"); G.send("green"); ok(S.tie === "tube", "any colour will do"); G.tube("baggage", "fetch"); ok(S.tie === "bag" && S.bag.includes("tie"), "the tube gives the tie");
  S.hold = "chit"; G.tube("galley", "transmit"); ok(!S.bag.includes("chit") && /tube/.test(G.hint()), "a chit in the wrong tube: the hint says so", G.hint()); G.tube("galley", "fetch"); ok(S.bag.includes("chit"), "and it comes back");
  G.wear(); ok(!S.won, "two of three"); const end = G.offer("chit", "pomfret"); ok(S.won && /door is open/.test(texts(end)), "three of three: the door opens", texts(end)); ok(texts(G.send("open the door")).length > 0 && !/closed/i.test(texts(G.send("nice"))), "afterwards he does not say that it is closed");
}
{ const G = evening(); for (const t of ["idiot", "fool", "useless"]) G.send(t); ok(G.S.sulk.pomfret && !G.send("come with me").some((l) => /reason/.test(l.text)), "three insults close his ears"); G.send("sorry"); ok(!G.S.sulk.pomfret, "“sorry” opens them"); G.send("come with me"); ok(G.S.reason, "and nothing is lost"); }
{ // follow the hints to the end, knowing nothing else
  const G = evening(), S = G.S, seen = []; const DO = [[/Can I come in/, () => G.send("Can I come in?")], [/call Barnaby/, () => G.call("barnaby")], [/you lost a tie/, () => { G.send("I lost a tie"); G.send("red"); }], [/press Fetch/, () => G.tube("baggage", "fetch")], [/press Wear/, () => G.wear()], [/A chit: call Tansy/, () => G.call("tansy")], [/pull the lever/, () => G.lever("chair")], [/ask her for a chit/, () => G.send("a chit")], [/Give the chit/, () => G.offer("chit", "pomfret")], [/ever been inside/, () => G.send("Have you ever been inside?")], [/Ask him along/, () => G.send("Come along with me")]];
  for (let i = 0; i < 14 && !S.won; i++) { const h = G.hint(), d = DO.find(([re]) => re.test(h)); seen.push(h); if (!d) break; d[1](); } ok(S.won, "the hints alone lead to supper", seen);
}
{ const own = ["index.html", "app.js", "lines.js", "game.js", "talk.js"].map((f) => fs.readFileSync(path.join(HERE, f), "utf8")).join("\n").replaceAll("docs/starship-titanic-pet.html", ""); const hit = /titanic|chat-?o-?mat|thingummy|personal baggage|spookitalk|succ-u|doorbot|bellboy?bot|deskbot|barbot|titania|leovinus|fentible|krage|marsinta|galactic|parrot.*pistachio|douglas adams/i.exec(own); ok(!hit, "no name of the game in the interface", hit?.[0]); }

/* 3. The page */
async function page() {
  const { withChrome } = await import("../tools/chrome.mjs");
  await withChrome(async ({ send, run, open, problems }) => {
    const CODE = { Enter: 13, Tab: 9, Escape: 27, F1: 112, F2: 113, F3: 114, ArrowRight: 39 };
    const key = async (k, modifiers = 0) => { const e = { key: k, code: k, windowsVirtualKeyCode: CODE[k], modifiers }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...e, ...(k === "Enter" ? { text: "\r" } : {}) }); await send("Input.dispatchKeyEvent", { type: "keyUp", ...e }); };
    const focus = () => run("document.activeElement.id || document.activeElement.dataset?.key || document.activeElement.tagName"), S = (e) => run(`(() => { const S = BUTTONHOLE.G.S; return ${e}; })()`);
    const step = (ms = 700) => run(`BUTTONHOLE.step(${ms})`), last = () => run("document.getElementById('log').lastElementChild.textContent"), say = async (t) => { await send("Input.insertText", { text: t }); await key("Enter"); await step(); };
    const click = async (sel) => { const [x, y] = await run(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`); for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 }); };
    const size = (width, height, mobile) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
    await size(1100, 800, false); await open("/starship-titanic-pet/"); await run("BUTTONHOLE.hold()");
    ok(await focus() === "say", "a fresh visit: the focus is on the line", await focus()); const before = await run("document.getElementById('log').childElementCount"); await key("Enter"); await step(); ok(await run("document.getElementById('log').childElementCount") === before + 1, "the first Enter gets an answer");
    await key("Tab"); ok(await run("document.activeElement !== document.body && !document.activeElement.closest('.site-bar') && !!document.activeElement.closest('#panel')"), "the first Tab stays in the panel", await focus()); await key("Enter"); await step(); ok(await S("S.who") === "tansy", "Enter there calls Tansy"); await key("Escape"); ok(await S("S.who") === "pomfret", "Esc turns back to Pomfret");
    await run("document.getElementById('say').focus()"); await send("Input.insertText", { text: "What is behind the door?" }); await key("Enter"); ok(await last() === "- What is behind the door?" && await run("!document.getElementById('dots').hidden"), "the sentence is on the panel, then three dots"); await step(); ok(/never seen the room/.test(await last()), "then the answer", await last()); await say("Then come with me"); ok(await run("document.getElementById('has-reason').matches('.done')"), "the reason is ticked");
    await click("#call-barnaby"); await step(); await run("document.getElementById('say').focus()"); await say("I lost a blue tie"); await key("F3"); ok(await focus() === "lamp" && await run("document.getElementById('tab').textContent") === "Meddler", "F3 opens the levers, with the focus on the first", await focus());
    await click("#meddler [data-key=page-right]"); await click("[data-key=tube-baggage]"); await click("#fetch"); ok(await focus() === "fetch" && /tie/.test(await run("document.querySelector('#meddler .note').textContent")), "Fetch brings the tie and keeps the focus", await focus());
    await key("F2"); await click("[data-key=tie]"); await click("#give"); await step(); ok(await S("S.tie") === "worn" && await focus() === "say", "Wear: the button goes, the focus passes to the line", await focus());
    await click("#call-tansy"); await step(); await key("F3"); await key("ArrowRight"); await key("Enter"); await run("document.getElementById('lever').focus()"); await key("Enter"); ok(await S("S.on.chair") && await run("document.getElementById('lever').getAttribute('aria-checked')") === "true" && await focus() === "lever", "keys choose the chair and pull the lever", await focus());
    await key("F1"); await say("a chit, please"); await click("#room-pomfret"); await step(); await key("F2"); await click("[data-key=chit]"); await click("#give"); await step(); ok(await run("document.body.dataset.won === '1' && !document.getElementById('supper').hidden") && await focus() === "say", "the chit opens the door; the focus is not lost", await focus());
    await step(9000); ok(await run("BUTTONHOLE.jobs") === 0, "when nobody speaks, nothing runs"); await run("document.getElementById('again').click()"); ok(!await S("S.won") && await focus() === "say", "another evening starts on the line");
    await click('.site-bar [data-skin="wood"]'); ok(await run("document.body.dataset.skin") === "wood", "the face changes to red wood");
    await size(360, 740, true); ok(await run("document.documentElement.scrollWidth") <= 360 && await run("['say', 'log', 'call-tansy', 'mode-meddler', 'hint'].every((i) => { const r = document.getElementById(i).getBoundingClientRect(); return r.left >= 0 && r.right <= 360 && r.width > 24; })"), "all of it fits at 360 px");
    ok(!problems.length, "no console errors, no requests elsewhere", problems);
  });
}
const late = setTimeout(() => { ok(false, "Chrome answers within 45 s"); process.exit(1); }, 45000);
page().catch((e) => ok(false, "the page in Chrome", String(e))).then(() => { clearTimeout(late); console.log(failed ? `${failed} failed` : "all passed"); process.exitCode = failed ? 1 : 0; });
