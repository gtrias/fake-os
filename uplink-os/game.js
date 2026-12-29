"use strict";
/* The rules of DETOUR, without a page: machines, route, programs, trace, errands. The state is plain data (S), so that it can be
   copied and put back. Time only moves in step(). What happens is told through hear(name, data). */
const GAME = (T, hear = () => {}) => {
  const M = T.machines, P = T.programs;
  /* Measured: the eight letters of a code lock at these seconds, one processor, nothing else running. */
  const LOCKS = [2.5, 4.75, 7, 9, 11, 13.25, 15.25, 17.5];
  const TIME = { comb: 20, sleeper: 9, broom: 3.5, fetch: 2, erase: 1.5, dial: 1.1 }, WEIGHTS = [.2, .5, 1, 2, 4];
  const S = {};
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const machine = (id) => { const m = M[id]; return { log: [], files: (m.files || []).map(([name, size]) => ({ name, size })), proxy: !!m.proxy, cypher: !!m.cypher, value: m.record?.value, balance: m.bank?.balance, opened: false }; };

  function begin(name) {
    Object.assign(S, { name: name || "guest", t: 0, speed: 1, money: 650, marks: 0, best: null, longest: 0, books: [["Errand House, to begin with", 650]], links: [...T.start], route: [], tired: {}, codes: {}, memory: [], parts: {}, jobs: {}, mail: [], mails: 0,
      machines: {}, conn: null, walk: null, tools: [], hand: null, chat: null, pick: null, code: "", user: "", field: "", form: {}, over: null, saved: null, seed: 7, count: 0 });
    for (const id in M) S.machines[id] = machine(id);
    for (const j of T.jobs) S.jobs[j.id] = { state: "open", pay: j.pay };
    put("prog", "spinner", P.spinner.size); put("prog", "fetcher", P.fetcher.size);
    S.codes.errand = { user: S.name, code: "passerby" };
    post(T.letters.welcome(S.name));
    S.saved = copy({ ...S, saved: null });
  }
  const put_ = (kind, id, size, at) => { S.memory.push({ kind, id, size, at }); S.memory.sort((a, b) => a.at - b.at); };
  function room(size, from = 0) { for (let at = from; at + size <= 24; at++) if (!S.memory.some((m) => at < m.at + m.size && m.at < at + size)) return at; return from ? room(size) : -1; }
  function put(kind, id, size, from) { const at = room(size, from); if (at < 0) return false; put_(kind, id, size, at); return true; }
  const drop = (id) => { S.memory = S.memory.filter((m) => m.id !== id); };
  const has = (id) => S.memory.some((m) => m.id === id) || !!S.parts[id];
  const free = () => 24 - S.memory.reduce((n, m) => n + m.size, 0);
  const spinner = () => has("spinner2") ? "spinner2" : "spinner";
  function post(letter) { S.mail.push({ id: ++S.mails, t: S.t, ...letter }); if (S.mail.length > 4) S.mail.shift(); hear("mail"); }
  function pay(what, sum) { S.money = Math.max(0, S.money + sum); S.books.push([what, sum]); if (S.books.length > 9) S.books.shift(); }

  const done = () => T.jobs.filter((j) => S.jobs[j.id].state === "done").length;
  const job = () => T.jobs.find((j) => S.jobs[j.id].state === "taken");
  const open = (j) => S.jobs[j.id].state === "open" && done() >= j.need;
  /* What is still missing before the errand can be answered; nothing when it is ready. */
  function missing(j = job()) {
    const m = S.machines[j.id], got = S.memory.some((x) => x.id === j.file), there = m.files.some((f) => f.name === j.file);
    if ((j.does === "copy" || j.does === "both") && !got) return there ? `The file ${j.file} is not in your memory yet.` : `The file ${j.file} is gone, and you have no copy. Abandon the errand and take it again.`;
    if ((j.does === "erase" || j.does === "both") && there) return `The file ${j.file} is still on their machine.`;
    if (j.does === "record" && m.value !== M[j.id].record.wanted) return `The record still says ${m.value}.`;
    if (j.does === "transfer" && !m.sent) return "The money has not moved yet.";
    return "";
  }
  function clean(id) { const seen = S.machines[id].opened; S.machines[id] = machine(id); S.machines[id].opened = seen; }
  function accept(id) {
    const j = T.jobs.find((x) => x.id === id); if (!open(j) || job()) return false;
    S.jobs[id].state = "taken"; clean(id); if (j.file) drop(j.file); S.route = []; S.links = S.links.filter((x) => x !== id && (M[x].kind !== "target" || S.walk?.id === x)); S.links.push(id);
    if (S.jobs[id].half) pay("Half of an errand", Math.round(S.jobs[id].pay / 2));
    S.chat = null; S.pick = null; S.saved = copy({ ...S, saved: null }); hear("accept"); return true;
  }
  function abandon() { const j = job(), r = S.jobs[j.id]; if (S.conn?.id === j.id) leave(); if (r.half) pay("Half of an errand, back", -Math.round(r.pay / 2)); S.jobs[j.id] = { state: "open", pay: j.pay }; if (j.file) drop(j.file); S.links = S.links.filter((x) => x !== j.id); S.route = S.route.filter((x) => x !== j.id); if (S.walk?.id === j.id) S.walk = null; clean(j.id); hear("abandon"); }
  function answer() {
    const j = job(); if (!j || missing(j)) return false;
    const r = S.jobs[j.id], sum = r.half ? r.pay - Math.round(r.pay / 2) : r.pay;
    r.state = "done"; if (j.file) drop(j.file); pay(j.title, sum); post(T.letters.paid(j.id, sum)); hear("paid");
    if (done() === T.jobs.length) S.over = "won"; return true;
  }
  function ask(q) {
    const j = T.jobs.find((x) => x.id === S.pick), r = S.jobs[j.id], c = S.chat; c.lines.push([S.name, T.chat.ask[q]]);
    if (q === "more") { c.lines.push(["Night desk", T.chat.more[r.more ? 1 : 0]]); if (!r.more) { r.more = true; r.pay = Math.round(r.pay * 1.15); } }
    else if (q === "half") { c.lines.push(["Night desk", T.chat.half[r.half ? 1 : 0]]); r.half = true; }
    else c.lines.push(["Night desk", j[q]]);
    while (c.lines.length > 11) c.lines.shift();
  }

  /* Shop. */
  function price(id) { return (P[id] || T.parts[id]).cost; }
  function buy(id) {
    const x = P[id] || T.parts[id]; if (has(id) || (id === "spinner" && has("spinner2"))) return "You have it.";
    if (S.money < x.cost) return `You need ${x.cost - S.money} credits more.`;
    if (P[id]) { if (free() + (id === "spinner2" ? P.spinner.size : 0) < x.size) return `Your memory is full: it needs ${x.size} blocks.`; if (id === "spinner2") drop("spinner"); if (!put("prog", id, x.size)) { pack(); put("prog", id, x.size); } } else S.parts[id] = true;
    pay(x.name, -x.cost); hear("buy"); return "It is yours.";
  }
  const pack = () => { let at = 0; for (const m of S.memory) { m.at = at; at += m.size; } };
  function giveBack(id) {
    const x = P[id] || T.parts[id]; if (!has(id) || !x.cost) return "";
    S.tools = S.tools.filter((t) => t.prog !== id); if (S.hand?.prog === id) S.hand = null;
    if (P[id]) { drop(id); if (id === "spinner2") put("prog", "spinner", P.spinner.size); } else { delete S.parts[id]; if (S.route.length > stops() + 1) S.route = []; }
    pay(`${x.name}, back`, x.cost); return "We took it back. Here is your money.";
  }

  /* Route: stops, then the destination. */
  const stops = () => S.parts.line ? 7 : 4;
  const hold = (id) => S.tired[id] === done() ? Math.round(M[id].hold / 2) : M[id].hold;
  const held = (route = S.route) => route.slice(0, -1).reduce((n, id) => n + hold(id), 0);
  function toggle(id) {
    const i = S.route.indexOf(id);
    if (i >= 0) S.route.splice(i, 1);
    else if (M[id].kind === "target" && M[S.route.at(-1)]?.kind === "target") S.route[S.route.length - 1] = id;
    /* An errand's machine is always the last one. A stop added later goes before it. */
    else { const last = S.route.at(-1), before = last && M[last].kind === "target" && M[id].kind !== "target"; if (S.route.length - (before ? 1 : 0) >= stops() + (before ? 0 : 1)) return false; S.route.splice(before ? S.route.length - 1 : S.route.length, 0, id); }
    return true;
  }
  function connect(route = S.route) {
    if (!route.length || S.conn) return false;
    const id = route.at(-1), m = M[id];
    S.conn = { id, route: [...route], dial: TIME.dial, screen: "dial", trace: null, admin: false }; S.longest = Math.max(S.longest, route.length - 1);
    S.code = ""; S.user = m.user || S.name; hear("dial"); return true;
  }
  function arrive() {
    const c = S.conn, k = M[c.id].kind; c.dial = 0;
    c.screen = k === "directory" ? "list" : k === "notice" ? "notice" : k === "target" && S.machines[c.id].cypher ? "cypher" : "login";
    if (k === "target") { S.machines[c.id].log.push(["Someone comes in", from()]); S.form = {}; } S.field = ""; hear("connected");
  }
  const from = () => M[S.conn.route.at(-2) || "home"].ip === "127.0.0.1" ? "your own address" : M[S.conn.route.at(-2)].ip;
  const note = (what) => S.machines[S.conn.id].log.push([what, from()]);
  function alarm() { const c = S.conn, m = M[c.id]; if (!m.monitor || c.trace) return; const total = m.base + held(c.route); c.trace = { left: total, total, beep: 1 }; for (const id of c.route.slice(0, -1)) S.tired[id] = done() + 1; hear("trace"); }
  function login() {
    const c = S.conn, m = M[c.id], want = m.code || S.codes[c.id]?.code;
    if (S.user.trim() !== (m.user || S.name) || S.code !== want) return "That name and that code do not belong together.";
    S.codes[c.id] = { user: S.user, code: S.code }; c.admin = true; c.screen = "menu";
    if (m.kind === "target") { note("Code accepted"); S.machines[c.id].opened = true; alarm(); } hear("in"); return "";
  }
  function leave(cut) {
    const c = S.conn; if (!c) return; const log = S.machines[c.id].log.length;
    if (c.trace && !cut) S.best = Math.min(S.best ?? 1e9, Math.floor(c.trace.left));
    S.conn = null; S.chat = null; S.hand = null; S.tools = S.tools.filter((t) => !P[t.prog].needs); S.memory = S.memory.filter((x) => !x.loading);
    if (cut) { S.machines[c.id].log = []; delete S.codes[c.id]; S.walk = null; fine(c.id); }
    else if (log && M[c.id].kind === "target") { if (S.walk?.id !== c.id) { const left = 40 + 15 * (c.route.length - 1); S.walk = { id: c.id, left }; post(T.letters.lines(M[c.id].name, log, left)); } }
    else if (S.walk?.id === c.id) S.walk = null;
    hear(cut ? "cut" : "left");
  }
  function fine(id) { const sum = Math.min(S.money, T.fine); pay("A fine", -sum); S.marks++; post(T.letters.fined(M[id].name, sum)); if (S.marks >= T.marks) S.over = "lost"; hear("fine"); }
  function again() { const s = copy(S.saved), saved = S.saved; Object.assign(S, s, { saved, marks: Math.min(s.marks, 1), over: null }); }

  /* Programs. One is in the hand until it is dropped on something. */
  const refused = () => S.machines[S.conn.id].proxy;
  function take(id) {
    if (!P[id].needs) { const on = S.tools.findIndex((t) => t.prog === id); if (on >= 0) S.tools.splice(on, 1); else S.tools.push({ prog: id, id: ++S.count, w: 0, share: 0 }); return; }
    S.hand = { prog: id, needs: P[id].needs }; hear("take");
  }
  const start = (prog, total, more) => { const t = { prog, id: ++S.count, w: 2, total, left: total, share: 0, ...more }; S.tools.push(t); hear("start"); return t; };
  const running = (prog, target) => S.tools.some((t) => t.prog === prog && t.total && (target == null || t.target === target));
  function use(kind, arg) {
    const h = S.hand, c = S.conn; if (!h || h.needs !== kind) return "";
    const p = h.prog, m = c && S.machines[c.id];
    if (kind === "file" && c?.screen === "files") {
      const f = m.files.find((x) => x.name === arg); if (!f) return "";
      if (refused()) return "The proxy says no. Put it to sleep first.";
      if (p === "eraser") { if (!running(p, arg)) start(p, f.size * TIME.erase, { target: arg }); return ""; }
      if (S.memory.some((x) => x.id === arg)) return "You have this file already.";
      if (room(f.size) < 0) return `There is no place for ${f.size} blocks. Delete something, or give a program back.`;
      S.hand = { prog: p, needs: "slot", file: arg, size: f.size }; hear("slot"); return "";
    }
    if (kind === "slot") { put_("file", h.file, h.size, room(h.size, +arg)); S.memory.find((x) => x.id === h.file).loading = true; start(p, h.size * TIME.fetch, { target: h.file }); S.hand = null; return ""; }
    if (kind === "file") { if (p === "eraser" && S.memory.some((x) => x.kind === "file" && x.id === arg && !x.loading)) { drop(arg); S.hand = null; } return ""; }
    if (kind === "code") { if (!running(p)) { const word = M[c.id].code; if (!word) return "This door only wants your own code."; alarm(); start(p, LOCKS[7] * word.length / 8 * (p === "spinner2" ? 2 / 3 : 1), { target: "code" }); } S.hand = null; return ""; }
    if (kind === "cypher") { if (!running(p)) { alarm(); start(p, TIME.comb, { target: "cypher" }); } S.hand = null; return ""; }
    if (kind === "proxy") { if (m.proxy && !running(p)) { alarm(); start(p, TIME.sleeper, { target: "proxy" }); } S.hand = null; return ""; }
    if (kind === "log") { if (!running(p)) start(p, TIME.broom, { target: "log", line: m.log[arg] }); return ""; }
    return "";
  }
  function finish(t) {
    const c = S.conn, m = c && S.machines[c.id];
    if (t.target === "code") S.code = M[c.id].code;
    else if (t.target === "cypher") { c.solved = true; m.cypher = false; }
    else if (t.target === "proxy") { m.proxy = false; note("The proxy goes quiet"); }
    else if (t.target === "log") { m.log = m.log.filter((l) => l !== t.line); if (!m.log.length) S.hand = null; }
    else if (t.prog === "eraser") { m.files = m.files.filter((f) => f.name !== t.target); note(`${t.target} is deleted`); S.hand = null; }
    else { delete S.memory.find((x) => x.id === t.target).loading; note(`${t.target} is copied`); }
    hear("done", t);
  }
  function stop(id) { const t = S.tools.find((x) => x.id === id); if (!t) return; S.tools = S.tools.filter((x) => x !== t); const f = S.memory.find((x) => x.id === t.target); if (f?.loading) drop(f.id); }
  const weigh = (id, by) => { const t = S.tools.find((x) => x.id === id); if (t) t.w = Math.max(0, Math.min(4, t.w + by)); share(); };
  function share() { const sum = S.tools.reduce((n, t) => n + WEIGHTS[t.w], 0); for (const t of S.tools) t.share = WEIGHTS[t.w] / sum; }
  const power = () => S.parts.processor ? 1.5 : 1;
  /* How many letters of a code are fixed. */
  const locked = (t) => { const n = M[S.conn.id].code.length, at = (1 - t.left / t.total) * n / 8 * LOCKS[7]; return t.left <= 0 ? n : LOCKS.filter((x) => at >= x - 1e-9).length; };
  const letters = (t) => { const word = M[S.conn.id].code, n = locked(t); return [...word].map((ch, i) => { if (i < n) return ch; const k = Math.floor((t.total - t.left) * 12) * 31 + i * 17 + t.id * 7; return String.fromCharCode(97 + (Math.imul(k + 11, 2654435761) >>> 9) % 26); }).join(""); };

  /* Record and bank. */
  function commit(value) { const r = M[S.conn.id].record, m = S.machines[S.conn.id]; if (refused()) return "The proxy says no. Put it to sleep first."; const v = value.trim(); if (!v) return "The field is empty."; m.value = v.toLowerCase() === r.wanted.toLowerCase() ? r.wanted : v; note("A record is changed"); return "The record is changed."; }
  function transfer(to, amount) { const b = M[S.conn.id].bank, m = S.machines[S.conn.id]; if (refused()) return "The proxy says no. Put it to sleep first."; if (to.trim() !== b.to) return "We do not know that account."; const n = Number(amount.trim()); if (String(n) !== b.amount) return "That is not the sum the court wrote down."; if (m.sent) return "It is sent already."; m.sent = true; m.balance -= n; note("Money is sent"); return `Sent: ${n} credits to account ${b.to}.`; }

  function step(real) {
    if (S.over) return; let dt = real * S.speed; if (!dt) return; S.t += dt;
    const c = S.conn;
    if (c?.dial) { c.dial = Math.max(0, c.dial - dt); if (!c.dial) arrive(); }
    share();
    for (const t of [...S.tools]) if (t.total) { t.left -= dt * t.share * power(); if (t.left <= 0) { t.left = 0; S.tools = S.tools.filter((x) => x !== t); finish(t); } }
    if (c?.trace && S.conn === c) { const r = c.trace; r.left -= dt; r.beep -= dt; if (r.beep <= 0) { r.beep = .15 + 1.35 * Math.max(0, r.left / r.total); if (S.tools.some((t) => t.prog === "watch")) hear("beep", r); } if (r.left <= 0) leave(true); }
    if (S.walk && S.conn?.id !== S.walk.id) { S.walk.left -= dt; if (S.walk.left <= 0) { const id = S.walk.id; S.walk = null; S.machines[id].log = []; fine(id); } }
  }
  const busy = () => !S.over && S.speed > 0 && !!(S.conn?.dial || S.conn?.trace || S.tools.some((t) => t.total));

  /* The next thing to do: [text, what to press]. */
  function next() {
    const j = job(), c = S.conn, m = c && S.machines[c.id], k = c && M[c.id].kind, h = S.hand, prog = (id, text) => h && h.prog === id ? null : [text, `programs ${id}`];
    if (S.over) return null;
    if (h?.needs === "slot") return [`Choose a place in your memory for ${h.file}.`, "slot"];
    if (!j && !T.jobs.some(open)) return null;
    const ready = j && !missing(j), dirty = S.walk || k === "target" && m.log.length;
    if (c?.dial) return ["Dialling.", ""];
    const lacking = (id) => !has(id) && !(id === "spinner" && has("spinner2"));
    const kit = done() ? [] : ["broom", "watch"], must = ["broom"];
    if (j) { const J = { photo: ["eraser"], nurses: ["sleeper"], bank: ["sleeper"], collector: ["comb", "sleeper", "eraser"], music: [] }[j.id]; must.push(...J); kit.unshift(...J); kit.push("broom"); }
    const shopping = kit.find((id) => lacking(id) && S.money >= price(id)) || must.find(lacking), dear = shopping && S.money < price(shopping), full = shopping && free() < P[shopping].size;
    /* Too dear, or no room: something that this errand does not need goes back to the shop. */
    const spare = (dear || full) && [...Object.keys(P), ...(dear ? Object.keys(T.parts) : [])].filter((id) => has(id) && price(id) && !must.includes(id)).sort((a, b) => price(b) - price(a))[0];
    if (c && k === "house") {
      if (c.screen === "login") return S.code ? ["Press Proceed.", "login"] : ["Click your known code, then Proceed.", "known"];
      if (spare) return S.pick === spare ? [`There is ${dear ? "not enough money" : "no room"} for ${P[shopping].name}. Give this back.`, "return"] : c.screen === (P[spare] ? "shop" : "parts") ? [`There is ${dear ? "not enough money" : "no room"} for ${P[shopping].name}. Choose ${(P[spare] || T.parts[spare]).name}.`, `item ${spare}`] : c.screen === "menu" ? ["You need something from the shop. First give something back.", `go ${P[spare] ? "shop" : "parts"}`] : ["Go back to the menu.", "back"];
      if (shopping) return c.screen === "shop" ? [S.pick === shopping ? `Buy ${P[shopping].name}.` : `Choose ${P[shopping].name}.`, S.pick === shopping ? "buy" : `item ${shopping}`] : c.screen === "menu" ? [`Go to Programs. You need ${P[shopping].name}.`, "go shop"] : ["Go back to the menu.", "back"];
      if (!j) return c.screen === "jobs" ? (S.pick ? ["Accept the errand, or ask about it first.", "accept"] : ["Choose an errand.", `job ${T.jobs.find(open).id}`]) : c.screen === "chat" ? ["Ask what you like, then agree.", "ask yes"] : c.screen === "menu" ? ["Go to Errands and take one.", "go jobs"] : ["Go back to the menu.", "back"];
      return ["Disconnect. Then plan your route.", "disconnect"];
    }
    if (c && k !== "target") return c.screen === "list" ? ["Press + to keep a machine in your list. Then disconnect.", "disconnect"] : ["You may use this machine as a stop. Disconnect.", "disconnect"];
    if (c) {
      if (c.trace && c.trace.left < 12) return ["The trace is close. Disconnect now!", "disconnect"];
      if (c.screen === "cypher") return c.solved ? ["The figures lie still. Press Proceed.", "cypher"] : running("comb") ? ["Wait until the figures lie still.", ""] : lacking("comb") ? ["You need Cypher_Comb for this door. Disconnect and buy it.", "disconnect"] : prog("comb", "Open the programs and take Cypher_Comb.") || ["Drop it on the figures.", "target cypher"];
      if (c.screen === "login") return S.code ? ["Press Proceed.", "login"] : S.codes[c.id] ? ["You know this code. Click it, then Proceed.", "known"] : running(spinner()) ? m.proxy && !running("sleeper") && !lacking("sleeper") ? prog("sleeper", "While it spins, take Proxy_Sleeper for the proxy.") || ["Drop it on the proxy, in the line analyser.", "target proxy"] : ["Wait for the last letter. Then press Proceed.", ""] : prog(spinner(), "Open the programs and take Code_Spinner. The trace starts when you drop it.") || ["Drop it on the Code field.", "target code"];
      if (!ready && j?.id === c.id) {
        if (m.proxy) return lacking("sleeper") ? ["The proxy is awake and you have no Proxy_Sleeper. Sweep the log and leave.", "go logs"] : running("sleeper") ? ["Wait until the proxy sleeps.", ""] : prog("sleeper", "Take Proxy_Sleeper from the programs.") || ["Drop it on the proxy, in the line analyser or under Security.", "target proxy"];
        const where = { copy: "files", erase: "files", both: "files", record: "record", transfer: "transfer" }[j.does];
        if (c.screen !== where) return c.screen === "menu" ? [{ files: "Open the file server.", record: "Open the record.", transfer: "Open Send money." }[where], `go ${where}`] : ["Go back to the menu.", "back"];
        if (where === "record") return (S.form.grade || "").trim().toLowerCase() === "passed" ? ["Press Commit.", "commit"] : ["Write Passed under Final examination.", "field grade"];
        if (where === "transfer") return (S.form.to || "").trim() !== M.bank.bank.to ? ["Write the account it goes to: 2093.", "field to"] : (S.form.amount || "").trim() !== M.bank.bank.amount ? ["Write the amount: 1200.", "field amount"] : ["Press Send.", "send"];
        const got = S.memory.find((x) => x.id === j.file), tool = j.does !== "erase" && !got ? "fetcher" : "eraser";
        if (got?.loading || running("eraser")) return ["Wait until it is done.", ""];
        if (missing(j).includes("gone")) return ["You deleted it before you had a copy. Leave, abandon the errand and take it again.", "disconnect"];
        return lacking(tool) ? [`You have no ${P[tool].name}. Sweep the log and leave.`, "back"] : prog(tool, `Take ${P[tool].name} from the programs.`) || [`Drop it on ${j.file}.`, `target file ${j.file}`];
      }
      if (m.log.length) { if (c.screen !== "logs") return c.screen === "menu" ? ["You are in their log. Open View logs.", "go logs"] : ["It is done. Now go back, and sweep the log.", "back"]; return lacking("broom") ? ["You have no Log_Broom. Leave, and hope.", "disconnect"] : running("broom") ? ["Wait until the line is gone.", ""] : prog("broom", "Take Log_Broom from the programs.") || ["Drop it on a line.", "target log"]; }
      return ["Nothing here speaks of you. Disconnect.", "disconnect"];
    }
    if (S.walk && has("broom")) return S.route.at(-1) === S.walk.id ? ["Somebody walks back along your route. Connect again, and sweep the log.", "connect"] : [`Go back to ${M[S.walk.id].name} and sweep the log.`, `map ${S.walk.id}`];
    if (ready) return ["It is done. Answer the errand to be paid.", "answer"];
    if (!j || shopping) return [shopping && j ? `You need ${P[shopping].name}. Connect to Errand House, in the list.` : "Connect to Errand House, in the list.", "link errand"];
    if (has("watch") && !S.tools.some((t) => t.prog === "watch")) return ["Start Trace_Watch from the programs, bottom left.", "programs watch"];
    if (S.route.at(-1) !== j.id) return [`Open the map. Click ${M[j.id].name}, and then the stops.`, `map ${j.id}`];
    const more = S.links.filter((id) => M[id].hold && !S.route.includes(id)).sort((a, b) => hold(b) - hold(a));
    if (S.route.length < stops() + 1 && more.length) return [more.some((id) => S.tired[id] !== done()) ? `Add stops: they hold a trace. You have ${S.route.length - 1} of ${stops()}.` : "The other stops are tired and hold half. Common Directory has new ones. Or add them, and be quick.", `map ${more[0]}`];
    return ["Your route is ready. Press Connect.", "connect"];
  }

  begin();
  return { S, M, P, LOCKS, begin, step, busy, next, job, open, missing, done, accept, abandon, answer, ask, buy, giveBack, has, free, price, stops, hold, held, toggle, connect, leave, login, take, use, stop, weigh, share, locked, letters, commit, transfer, again, spinner, running };
};
if (typeof module === "object") module.exports = GAME;
