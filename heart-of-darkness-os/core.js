"use strict";
/* The machine without its picture: files, words, the ship and the flight. No page, no clock: all of it runs in node. */
(function (root) {
  /* Six needs, and two things for each: one that works and one that only seems to. */
  const NEEDS = [
    { id: "push", ask: "something that pushes", good: "fan" }, { id: "fall", ask: "something to come down slowly", good: "umbrella" },
    { id: "light", ask: "something to see with at night", good: "lantern" }, { id: "way", ask: "something that shows the way", good: "vane" },
    { id: "tie", ask: "something to tie fig with", good: "rope" }, { id: "call", ask: "something that makes fig come", good: "carrot" },
  ];
  const THINGS = {
    fan: { name: "fan", need: "push", note: "from the kitchen. very strong. mum thinks it is broken." },
    trumpet: { name: "trumpet", need: "push", note: "it blows a lot. but it is only noise.", no: "it blows. it does not push." },
    umbrella: { name: "umbrella", need: "fall", note: "i jumped off the shed with it. it works." },
    pillow: { name: "pillow", need: "fall", note: "soft. but only when you are already down.", no: "a pillow falls as fast as you." },
    lantern: { name: "lantern", need: "light", note: "for storms. the wind can not put it out." },
    candle: { name: "candle", need: "light", note: "it goes out when you sneeze.", no: "the wind will eat it." },
    vane: { name: "iron hen", need: "way", note: "from the church roof. she knows where north is. do not tell." },
    clock: { name: "clock", need: "way", note: "it knows when. it does not know where.", no: "it says when, not where." },
    rope: { name: "rope", need: "tie", note: "it tastes of boat. fig will not eat it." },
    wool: { name: "wool", need: "tie", note: "from granny. fig eats wool.", no: "fig has eaten it already." },
    carrot: { name: "carrot", need: "call", note: "fig would cross the sea for a carrot." },
    turnip: { name: "turnip", need: "call", note: "fig and turnips are not friends.", no: "she will fly the other way." },
  };
  const ORDER = ["clock", "fan", "candle", "rope", "umbrella", "turnip", "vane", "pillow", "lantern", "wool", "carrot", "trumpet"];
  const SLOTS = 6;

  const FILES = {
    "read me": "hello. i am quim. i am on the water tower.\nfig is my goat. she was eating the string of my kite when the wind came. now both are in the sky.\nsomebody must point the lamp at her. somebody must fly the ship. i can not be two.\nthe ship is not finished. will you do it?\nnow type   read ship",
    ship: "THE SHIP. what is missing, one of each:\n1 something that pushes\n2 something to come down slowly\n3 something to see with at night\n4 something that shows the way\n5 something to tie fig with\n6 something that makes fig come\nand the spark. it is in the cupboard.\nto choose, type   things",
    cupboard: "THE CUPBOARD knows my hand and no other hand. but it takes friends.\ntype   friend   and your name.\nthen go to the cupboard, put your hand on the glove and keep it there until the green lamp.\nthe spark is in the jar. i caught it on the 3rd of august, in the storm. do not shake it.",
    fig: "FIG. goat. 3 years old. brown, with one white ear.\nlikes: carrots, string, the washing.\ndoes not like: turnips, the postman.\neats wool. does not eat wet rope.\nthe last thing she ate here: the string.",
    diary: "monday. NIU 1 burned. NIU 2 was a shoe box. this is NIU 3.\ntuesday. hung the old bath from the branch. it is a ship now.\nthursday. first flight, as far as the hen house. sorry, hens.\nfriday. finished the kite. it is wider than the shed. fig helped.\nsaturday. no kite. no fig.",
    rules: "RULES OF THE TREE\n1 knock three times.\n2 grown-ups must ask first.\n3 no shoes on the ship.\n4 who breaks it mends it.\n5 fig may come in, but not near the wires.",
    machine: "HOW IT WORKS. the glass is granny's television. the keys are from a typewriter, from the dump.\nit remembers with 64 biscuit tins. three still have biscuits.\nif it smells of toast, turn it off.\nit only knows the words i taught it. you can teach it too:\nteach pirate = where is my parrot",
    map: { pic: "map" },
    secret: "it is locked. say the word like this:   secret ...\nthe word is the last thing fig ate here.",
  };
  const SECRET = "the secret is that i am a bit afraid of the dark.\nthat is why the machine is green. green is what is left on when you close your eyes.\ndo not tell the hens.";

  /* What the visitor can type. [word, what it does, other words] */
  const WORDS = [
    ["look", "the files", "dir ls files list catalog"], ["read", "read ship", "open cat type show more"], ["write", "write a file: write poem", "note new edit"], ["erase", "erase your own file", "delete del rm remove"],
    ["things", "choose for the ship", "choose select selection pick objects parts"], ["check", "is the ship ready", "test status system"], ["friend", "friend and your name", "hand login user name"],
    ["room", "look round the tree house", "house walk back exit leave out go"], ["cupboard", "go to it", "locker"], ["ship", "go to it", "launch fly start bath"], ["pictures", "my films", "films film movie projector cinema"], ["arm", "the robot arm", "robot"],
    ["settings", "controls, wind, sound", "options setup config"], ["say", "big letters: say hello", "print echo shout"], ["sum", "sum 12 * 3", "calc count maths math"], ["guess", "a game with a number", "game play games"],
    ["teach", "teach dog = woof", "learn"], ["time", "what time it is", "clock date day"], ["hint", "what to do now", "how what stuck next"], ["clear", "clean the glass", "cls wipe"], ["off", "turn it all off", "quit bye shutdown switch"], ["restart", "forget everything", "reset forget"], ["help", "this list", "? commands words menu man"],
  ];
  const ALIAS = {};
  for (const [w, , more] of WORDS) for (const a of [w, ...more.split(" ")]) ALIAS[a] ??= w;
  const TALK = [
    [/^(hello|hi|hey|hola|good (morning|evening|night)|bon dia)\b/, (s) => `hello${s.name ? " " + s.name : ""}. knock three times next time.`],
    [/^(knock)( knock)*/, (s, l) => ((l.match(/knock/g) || []).length === 3 ? "come in. you know the rules." : "three times. it is rule 1.")],
    [/\bwho are you\b|^who$|your name/, () => "i am NIU 3. quim made me. NIU is a nest, where he comes from."],
    [/\bwhere\b.*\bquim\b|^quim\b/, () => "on the water tower. he has a sandwich and the big lamp."],
    [/\bwhere\b.*\bfig\b|^(fig|goat)$/, (s) => (s.done ? "in the kitchen. she has found the washing." : "over the quarry, under a kite, still chewing.")],
    [/\b(thanks|thank you|gracies|merci)\b/, () => "you are welcome. quim taught me to say that."],
    [/^please\b/, () => "that is a nice word. now say what you want."],
    [/^sorry\b/, () => "it does not matter. nothing burned."],
    [/^(yes|ok|okay)$/, () => "good."], [/^no$/, () => "then no."],
    [/^(meh|beh|baa)\b/, () => "meh. that is goat. i know one word of goat."],
    [/^(sing|song|music)\b/, () => "la la la. my voice is in the settings, under sound."],
    [/\b(hate|stupid|idiot|dumb)\b/, () => "i am made of a television and biscuit tins. i do my best."],
    [/\b(love|like) you\b/, () => "i do not have a word for that. i will keep it in tin 12."],
    [/^biscuits?\b/, () => "tins 7, 31 and 40. one each."],
    [/^sudo\b|^root$|^admin/, () => "there are no bosses in the tree. rule 2."],
  ];

  const SETTINGS = {
    control: [["plain", "plain", "the arrows turn the ship"], ["kite", "like a kite", "you pull, so it all goes the other way"]],
    wind: [["calm", "calm", "a wind for paper boats"], ["breeze", "breeze", "a wind for kites"], ["gale", "gale", "a wind for goats"]],
    sound: [["off", "off", "shh"], ["quiet", "quiet", "for when mum is near"], ["loud", "loud", "mum is out"]],
  };
  const fresh = () => ({ v: 1, name: "", pack: [], loaded: [], spark: false, passed: false, done: false, trip: 0, secret: false, notes: {}, taught: {}, writing: null, game: null, set: { control: "plain", wind: "breeze", sound: "off" } });
  const turnSetting = (s, key, by = 1) => { const all = SETTINGS[key].map((x) => x[0]), i = all.indexOf(s.set[key]); s.set[key] = all[(i + by + all.length) % all.length]; return s.set[key]; };

  /* A saved state from the browser may be old or broken. Keep only what fits. */
  function restore(raw) {
    const s = fresh(); let o;
    try { o = JSON.parse(raw); } catch { return s; }
    if (!o || o.v !== 1) return s;
    const text = (v, n) => typeof v === "string" && v.length <= n, pack = (l) => (Array.isArray(l) && l.length <= SLOTS && l.every((id) => Object.hasOwn(THINGS, id)) ? [...new Set(l)] : []);
    if (text(o.name, 12)) s.name = o.name;
    s.pack = pack(o.pack); s.loaded = pack(o.loaded);
    for (const k of ["spark", "done", "secret"]) s[k] = o[k] === true;
    s.trip = Number.isFinite(o.trip) ? o.trip : 0;
    for (const k of ["notes", "taught"]) for (const [n, v] of Object.entries(o[k] ?? {}).slice(0, 12)) if (text(n, 14) && text(v, 600)) s[k][n] = v;
    for (const k in SETTINGS) if (SETTINGS[k].some((x) => x[0] === o.set?.[k])) s.set[k] = o.set[k];
    s.passed = o.passed === true && report(s).ok;
    return s;
  }

  /* The check of the ship: a line for each need, and the spark. */
  function report(s) {
    const rows = NEEDS.map((n) => {
      const has = s.loaded.find((id) => n.good === id), bad = s.loaded.find((id) => THINGS[id].need === n.id && n.good !== id);
      return has ? { k: n.ask, v: "OK", ok: true } : bad ? { k: n.ask, v: THINGS[bad].name + "?", ok: false, why: `${THINGS[bad].name}: ${THINGS[bad].no}` } : { k: n.ask, v: "NOTHING", ok: false };
    });
    rows.push(s.spark ? { k: "the spark", v: "OK", ok: true } : { k: "the spark", v: "NOTHING", ok: false, why: "the spark is in the cupboard." });
    return { rows, ok: rows.every((r) => r.ok) };
  }
  const whys = (r) => { const no = r.rows.find((x) => !x.ok && !x.why); return [...r.rows.filter((x) => x.why && x.k !== "the spark").slice(0, 2).map((x) => x.why), ...(no ? [`it still needs ${no.k}.`] : []), ...r.rows.filter((x) => x.why && x.k === "the spark").map((x) => x.why)].slice(0, 2); };
  const thingsRight = (s) => NEEDS.every((n) => s.loaded.includes(n.good));
  const steps = (s) => [["Give the ship six things", thingsRight(s)], ["Get the spark from the cupboard", s.spark], ["Pass the check", s.passed], ["Fly to Fig", s.done]];
  function hint(s) {
    if (s.done) return ["fig is home. now the machine is yours.", "try   write   or   teach   or   guess"];
    if (!s.loaded.length) return ["the ship needs six things. type   read ship", "then type   things"];
    const wrong = report(s).rows.find((r) => r.why && r.v !== "NOTHING");
    if (wrong) return [wrong.why, "change it with   things"];
    if (!thingsRight(s)) return ["the ship still needs " + NEEDS.find((n) => !s.loaded.includes(n.good)).ask + ".", "type   things"];
    if (!s.name) return ["the cupboard has to know you first.", "type   friend   and your name"];
    if (!s.spark) return ["the spark is in the cupboard.", "type   cupboard   and put your hand on the glove"];
    if (!s.passed) return ["it is all there. type   check"];
    return ["the ship is ready. type   ship"];
  }

  /* pick a thing up, or put the last one back */
  function pick(s, id) { if (!Object.hasOwn(THINGS, id) || s.pack.includes(id) || s.pack.length >= SLOTS) return false; s.pack.push(id); return true; }
  const putBack = (s, i = s.pack.length - 1) => s.pack.splice(i, 1)[0];
  function load(s) { s.loaded = [...s.pack]; s.passed = false; return s.loaded; }

  const nameOf = (t) => t.replace(/[^\p{L}\p{N} '-]/gu, "").trim().slice(0, 12).trim();
  /* how many letters are wrong between two words */
  function distance(a, b) {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i), prev = row;
    for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]), i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? prev[j - 2] + 1 : 99); prev = row; row = next; }
    return row[b.length];
  }
  function near(word, list) {
    let best = null, d = word.length > 5 ? 3 : word.length > 3 ? 2 : 1.5;
    for (const w of list) { const n = distance(word, w) - (w.startsWith(word) && word.length > 1 ? 1 : 0); if (n < d) { d = n; best = w; } }
    return best;
  }
  const files = (s) => [...Object.keys(FILES), ...(s.done ? ["log"] : []), ...Object.keys(s.notes)];
  const log = (s) => `LOG OF THE BATH, written by the machine.\npilot: ${s.name || "a friend"}. wind: ${s.set.wind}. ${s.trip} seconds.\nfound: one goat, one kite, no string.\nquim saw you land. he is running home.\nfig is in the kitchen. she has found the washing.`;

  /* A sum with + - * / and brackets, read by hand: nothing typed is ever run. */
  function sum(text) {
    const t = text.replace(/\s+/g, "").replace(/[x×]/g, "*").replace(/[÷:]/g, "/").replace(/=$/, ""); let i = 0;
    const atom = () => {
      if (t[i] === "-") { i++; return -atom(); }
      if (t[i] === "(") { i++; const v = add(); if (t[i++] !== ")") throw 0; return v; }
      const m = /^\d+(\.\d+)?/.exec(t.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0];
    };
    const times = () => { let v = atom(); while (t[i] === "*" || t[i] === "/") v = t[i++] === "*" ? v * atom() : v / atom(); return v; };
    const add = () => { let v = times(); while (t[i] === "+" || t[i] === "-") v = t[i++] === "+" ? v + times() : v - times(); return v; };
    try { const v = add(); return i === t.length && t ? v : null; } catch { return null; }
  }

  /* One line from the visitor. Answers { out: [line ...], act }.
     A line is text, or { k, v, ok } for the check, { big } for the big letters, { pic } for a drawing. */
  function enter(s, line, { random = Math.random, now = new Date() } = {}) {
    const said = line.trim().replace(/\s+/g, " ").slice(0, 60), typed = s.writing ? said : said.replace(/^(?:go|walk) (?:to )?(?:the )?(?=\S)/i, ""), low = typed.toLowerCase(), say = (...out) => ({ out: out.flat() });
    if (s.writing) {
      if (low === "." || low === "end") { const { name, lines } = s.writing; s.writing = null; if (!lines.length) return say("nothing written, nothing kept."); s.notes[name] = lines.join("\n"); return say(`kept as   ${name}`); }
      s.writing.lines.push(typed); if (s.writing.lines.length < 9) return say();
      s.notes[s.writing.name] = s.writing.lines.join("\n"); const n = s.writing.name; s.writing = null; return say(`the paper is full. kept as   ${n}`);
    }
    if (!low) return say();
    if (s.game && /^\d+$/.test(low)) {
      const n = +low; s.game.tries++;
      if (n === s.game.n) { const t = s.game.tries; s.game = null; return say(`yes! ${n}. it took you ${t}.`, t < 6 ? "fig needs nine." : "fig is faster. she needs nine and eats the paper."); }
      return say(n < s.game.n ? "more." : "less.");
    }
    if (Object.hasOwn(s.taught, low)) return say(s.taught[low]);
    for (const [re, answer] of TALK) if (re.test(low)) return say(answer(s, low));
    const [first] = low.split(" "), rest = typed.slice(first.length).trim(), arg = rest.toLowerCase();
    if (/^[\d(-][\d\s+\-*/x().]*=?$/.test(low)) { const v = sum(low); if (v !== null) return say(`${low.replace(/=$/, "").trim()} = ${number(v)}`); }
    const own = Object.hasOwn(ALIAS, first) ? ALIAS[first] : null;
    switch (own) {
      case "help": return { out: WORDS.filter(([w]) => w !== "help").map(([k, v]) => ({ k, v, plain: true })), columns: true };
      case "look": return { out: ["FILES", ...files(s).map((n) => ({ item: n, own: Object.hasOwn(s.notes, n) })), "type   read   and a name"] };
      case "read": {
        if (!arg) return say("read what? type   look   for the files.");
        const all = files(s), name = all.includes(arg) ? arg : arg === "me" || arg === "readme" ? "read me" : all.find((n) => arg.length > 1 && n.startsWith(arg)) ?? near(arg, all);
        if (!name) return say(`there is no file "${arg}". type   look   to see them.`);
        if (Object.hasOwn(s.notes, name)) return say(s.notes[name]);
        if (name === "log") return say(log(s));
        if (name === "secret" && s.secret) return say(SECRET);
        return FILES[name].pic ? { out: [FILES[name]] } : say(FILES[name]);
      }
      case "write": {
        const name = arg.replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 14).trim();
        if (!name) return say("write what? for example   write poem");
        if (Object.hasOwn(FILES, name) || name === "log") return say("that one is quim's. choose another name.");
        if (!Object.hasOwn(s.notes, name) && Object.keys(s.notes).length >= 8) return say("no more tins. erase something first.");
        s.writing = { name, lines: [] }; return say(`${name}. write, one line at a time.`, "a line with only a dot is the end.");
      }
      case "erase": if (Object.hasOwn(s.notes, arg)) { delete s.notes[arg]; return say(`${arg}: gone.`); } if (Object.hasOwn(s.taught, arg)) { delete s.taught[arg]; return say(`i forgot ${arg}.`); } return say(!arg ? "erase what?" : files(s).includes(arg) ? "that one is quim's. no." : `there is no "${arg}".`);
      case "things": return { out: ["things of the tree house"], act: "things" };
      case "arm": return { out: ["the arm brings what you choose."], act: "things" };
      case "check": {
        if (!s.loaded.length) return say("the ship is empty. type   things   to choose.");
        const r = report(s); s.passed = r.ok;
        return { out: [...r.rows, r.ok ? "the ship is READY. type   ship" : whys(r)].flat(), slow: true };
      }
      case "friend": {
        const n = nameOf(rest);
        if (!n) return say(s.name ? `i know you. you are ${s.name}.` : "friend who? for example   friend anna");
        s.name = n; return say({ big: n }, `hello ${n}. you are a friend now. the cupboard knows your hand.`, ...(s.spark ? [] : ["type   cupboard"]));
      }
      case "secret": break;
      case "ship": return s.passed || s.done ? { out: ["to the ship"], act: "ship" } : { out: s.loaded.length && s.spark ? ["first the check. type   check"] : ["it does not fly yet.", ...hint(s)] };
      case "room": return { out: [], act: "room" };
      case "cupboard": return { out: [], act: "cupboard" };
      case "pictures": return { out: [], act: "pictures" };
      case "settings": return { out: [], act: "settings" };
      case "off": return { out: ["good night."], act: "off" };
      case "clear": return { out: [], act: "clear" };
      case "restart": if (arg !== "yes") return say("this forgets your name, your files and the ship.", "if you are sure, type   restart yes"); return { out: [], act: "restart" };
      case "say": return arg ? { out: [{ big: rest.slice(0, 22) }] } : say("say what? for example   say fig");
      case "sum": { const v = sum(arg); return say(v === null ? "i can do   sum 12 * 3   and   sum (4 + 5) / 2" : `${arg.replace(/=$/, "").trim()} = ${number(v)}`); }
      case "guess": s.game = { n: 1 + Math.floor(random() * 100), tries: 0 }; return say("i have a number from 1 to 100 in tin 5.", "type a number.");
      case "teach": {
        const m = /^(.+?)\s*=\s*(.+)$/.exec(rest);
        if (!m) return say("teach me like this:", "teach pirate = where is my parrot");
        const w = m[1].toLowerCase().slice(0, 14).trim();
        if (Object.hasOwn(ALIAS, w)) return say(`${w} already means something to me.`);
        if (Object.keys(s.taught).length >= 12 && !Object.hasOwn(s.taught, w)) return say("my tins are full. erase a word first.");
        s.taught[w] = m[2]; return say(`${w}. i will remember.`);
      }
      case "time": return say(`${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}. ${now.getHours() < 7 || now.getHours() > 21 ? "you should be in bed." : "supper is at eight."}`);
      case "hint": return say(hint(s));
    }
    if (first === "secret") { if (arg.replace(/^the /, "") === "string") { s.secret = true; return say(SECRET); } return say(arg ? `not ${arg}. it is in the file about fig.` : FILES.secret); }
    if (low === "readme") return enter(s, "read me");
    if (files(s).includes(low)) return enter(s, "read " + low, { random, now });
    if (Object.hasOwn(THINGS, low)) return say(THINGS[low].note, "it is with the   things");
    const close = near(first, [...Object.keys(ALIAS).filter((w) => w.length > 2), "secret"]);
    return say(`i do not know "${typed.slice(0, 24)}".`, close ? `do you mean   ${close}   ?` : "quim did not teach me that. you can:", ...(close ? [] : [`teach ${first.slice(0, 12)} = ...`, "or type   help"]));
  }
  const number = (v) => (Number.isFinite(v) ? String(+v.toFixed(4)) : "too much for my tins");

  /* Ends the word that is being typed, if only one fits */
  function complete(s, text) {
    const m = /^(\S+) (.*)$/.exec(text.toLowerCase()), only = (list, w) => { const l = [...new Set(list.filter((x) => x.startsWith(w)))]; return l.length === 1 && l[0] !== w ? l[0] : null; };
    if (!text.trim()) return null;
    if (!m) return only(WORDS.map((w) => w[0]).concat("secret"), text.toLowerCase());
    if (!m[2] || !["read", "erase"].includes(ALIAS[m[1]])) return null;
    const f = only(ALIAS[m[1]] === "read" ? files(s) : Object.keys(s.notes), m[2]); return f && `${m[1]} ${f}`;
  }

  /* The flight. Fig is at (x, y) from the middle of the green ball, -1 to 1; far goes from 100 to 0 while she is near the cross. */
  const WIND = { calm: .12, breeze: .27, gale: .46 }, NEAR = .34;
  const flight = (set, seed = 0) => ({ t: 0, x: .62, y: .3, far: 100, tilt: 0, set: { ...set }, seed, on: false, there: false });
  function fly(f, dt, { dx = 0, dy = 0 } = {}) {
    if (f.there) return f;
    const w = WIND[f.set.wind], k = f.set.control === "kite" ? -1 : 1, t = f.t += dt, a = f.seed;
    f.x += (w * (Math.sin(t * .71 + a) + .6 * Math.sin(t * 1.7 + 2 * a)) - k * dx * .75) * dt;
    f.y += (w * .8 * (Math.sin(t * .53 + 1 + a) + .5 * Math.sin(t * 1.3 + a)) - k * dy * .75) * dt;
    const r = Math.hypot(f.x, f.y); if (r > 1) { f.x /= r; f.y /= r; }
    f.tilt += (k * dx * 16 + 5 * w * Math.sin(t * .9) - f.tilt) * Math.min(1, dt * 4);
    f.on = Math.hypot(f.x, f.y) < NEAR;
    f.far = Math.min(100, Math.max(0, f.far - (f.on ? 5.2 : -1.6) * dt));
    if (f.far === 0) f.there = true;
    return f;
  }
  function land(s, f) { s.done = true; s.trip = Math.round(f.t); return s; }

  const api = { NEEDS, THINGS, ORDER, SLOTS, FILES, WORDS, ALIAS, SETTINGS, NEAR, fresh, restore, enter, complete, report, thingsRight, steps, hint, pick, putBack, load, turnSetting, files, sum, near, flight, fly, land };
  if (typeof module !== "undefined") module.exports = api; else root.NIU_CORE = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
