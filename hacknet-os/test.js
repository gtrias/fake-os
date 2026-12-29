"use strict";
/* BURROW: the rules, played from the first machine to the last one, and what must
   not be in the files. The page itself is used, by keyboard and by pointer, in
   capture.js (runs), which needs Chrome.
   Run: node hacknet-os/test.js */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert");
const CORE = require("./core.js"), ART = require("./art.js");
const { BENCH, BAKERY, FREIGHT, PRINT, VAULT, PROVIDER } = CORE.IP;

function game(seed = 7) {
  let x = seed;
  const os = CORE.create({ random: () => (x = (x * 16807) % 2147483647) / 2147483647 }), S = os.S;
  const wait = (s) => { for (let t = 0; t < s - 1e-9; t += .05) os.tick(.05); };
  const says = (re) => S.lines.some((l) => re.test(l.text));
  const go = (...lines) => lines.forEach((l) => os.run(l));
  const until = (cond, most = 60) => { let t = 0; while (!cond() && t < most) { os.tick(.05); t += .05; } assert.ok(cond(), `not in ${most} s: ${cond}`); return t; };
  return { os, S, wait, says, go, until, N: (ip) => S.nodes[ip] };
}
const wipe = ["cd /log", "rm *", "dc"];
const capitals = (S) => S.grid.map((row) => row.match(/[A-Z]/)[0]).join("");

function bench(g) {
  g.go(`connect ${BENCH}`); g.wait(1); g.go("probe"); g.wait(1); g.go("latchkey 22"); g.wait(10); g.go("skeleton"); g.wait(11);
  g.go("cd bin", "scp turnstile.exe", "cd ../home", "cat welcome.txt", "rm old-list.txt", ...wipe, "kill 133"); g.wait(2);
}
function bakery(g) {
  g.go("connect bakery"); g.wait(1); g.go("latchkey 22", "turnstile 21"); g.wait(10); g.go("skeleton"); g.wait(11);
  g.go("cd bin", "scp ripple.exe", "scp pigeonhole.exe", "cd ../home", "cat delivery.txt", "shell", ...wipe);
}
function freight(g) {
  g.go(`connect ${FREIGHT}`); g.wait(1); g.go("analyze"); g.wait(2); g.go(`solve ${capitals(g.S)}`, "pigeonhole 25", "ripple 80"); g.wait(16);
  g.go("latchkey 22"); g.wait(10); g.go("skeleton"); g.wait(11);
  g.go("cd bin", "scp cellar.exe", "scp sandglass.exe", "cd ../home", "cat waybill-311.txt", "shell", ...wipe);
}

/* ---- the first machine teaches ---- */
{
  const g = game(), { os, S, go, wait, says, until, N } = g;
  assert.strictEqual(os.memory(), 500, "the guide is open"); assert.strictEqual(S.mail.length, 1);
  go("probe"); assert.ok(says(/Not connected/));
  go("ls"); go("connect 10.9.9.9"); wait(1); assert.ok(says(/Nobody answers/)); go("connect constructor"); wait(1); assert.ok(!S.conn); go("constructor", "theme constructor", "__proto__");
  go("connect 192.0.2.7"); wait(1); assert.strictEqual(S.conn, BENCH); assert.strictEqual(S.view.name, "node"); assert.strictEqual(S.step, 1, "the guide follows");
  go("ls", "cd log", "cat x", "rm *", "scp x"); assert.ok(says(/not yours yet/), "closed to strangers"); assert.strictEqual(Object.keys(N(BENCH).fs.log).length, 1, "the visit is in the log");
  go("skeleton"); assert.ok(says(/0 of 1 ports open/)); assert.strictEqual(S.procs.length, 1);
  go("nmap"); wait(1); assert.strictEqual(S.view.name, "ports");
  go("latchkey 21"); assert.ok(says(/only fits port 22/)); go("cellar 1433"); assert.ok(says(/do not have cellar/)); assert.strictEqual(S.procs.length, 1);
  go("latchkey 22"); assert.strictEqual(os.memory(), 742); go("skeleton"); assert.ok(says(/0 of 1/)); go("latchkey 22"); assert.ok(says(/already running/));
  const t = until(() => N(BENCH).ports[22]); assert.ok(Math.abs(t - 8) < .11, `latchkey ${t}`); assert.strictEqual(S.step, 3);
  wait(1.500); assert.ok(os.memory() < 742 && os.memory() > 500, "the block folds and gives its memory back"); wait(1); assert.strictEqual(os.memory(), 500);
  go("skeleton"); const k = until(() => N(BENCH).admin); assert.ok(Math.abs(k - 6) < .11, `skeleton ${k}`);
  go("cat welcome.txt"); assert.ok(says(/No file/)); go("cd HOME", "cat Welcome.txt"); assert.strictEqual(S.view.name, "file"); assert.strictEqual(S.step, 5);
  go("cd nowhere", "cd ../../..", "cd bin", "rm *"); assert.ok(N(BENCH).fs.bin["turnstile.exe"], "what is needed cannot be lost"); go("scp turnstile.exe", "cd ..", "cd home", "rm old-list.txt"); assert.strictEqual(S.step, 6);
  go("dc"); assert.strictEqual(S.story, 0, "a dirty log does not finish the job"); assert.ok(says(/still in the log/));
  go("connect bench"); wait(1); go(...wipe); assert.strictEqual(S.story, 1); assert.strictEqual(S.mail.length, 2); assert.strictEqual(S.step, 8); assert.ok(N(BAKERY).known);
  go("ps"); assert.ok(says(/133 : 500 : guide/)); go("kill 999"); go("kill 133"); wait(5); assert.strictEqual(os.memory(), 0);
  S.lines = []; go("help"); for (const c of ["connect", "probe", "analyze", "solve", "shell", "overload", "skeleton", "login", "ls", "cat", "scp", "rm", "dc", "scan", "exe", "kill", "mail", "notes", "theme", "save"]) assert.ok(says(new RegExp(`\\b${c}\\b`)), `help lists ${c}`);
}

/* ---- times measured on the recording, one program at a time ---- */
for (const [app, seconds] of Object.entries({ latchkey: 8, turnstile: 6, pigeonhole: 11, ripple: 14, cellar: 11, sandglass: 24, skeleton: 6 })) {
  const g = game(), { S, go, wait, until, N } = g, n = N(VAULT);
  Object.assign(S.nodes[S.home].fs.bin, Object.fromEntries(Object.keys(CORE.PROGRAMS).map((a) => [a + ".exe", "x"])));
  g.go("kill 133"); wait(1.200); Object.assign(n.ports, { 21: false, 25: false }); n.proxy.down = true; if (app === "skeleton") n.need = 0;
  go(`connect ${VAULT}`); wait(1); assert.ok(!S.trace, "looking is free"); go(app); assert.ok(S.trace, "the first move starts the clock"); assert.strictEqual(g.os.memory(), CORE.PROGRAMS[app].mem);
  const t = until(() => (app === "skeleton" ? n.admin : n.ports[CORE.PROGRAMS[app].port])); assert.ok(Math.abs(t - seconds) < .11, `${app}: ${t}`);
}

/* ---- the whole story ---- */
{
  const g = game(11), { os, S, go, wait, says, until, N } = g;
  bench(g); assert.strictEqual(S.story, 1);
  go("connect bakery"); wait(1); go("ripple 80"); assert.ok(says(/do not have ripple/)); go("dc");
  bakery(g); assert.strictEqual(S.story, 2); assert.ok(N(FREIGHT).known); assert.strictEqual(os.memory(), 40, "the shell stays when you leave");

  // the firewall: analysed and answered, never opened by a port program
  go(`connect ${FREIGHT}`); wait(1); go("analyze"); assert.ok(S.trace); go("analyze"); assert.ok(says(/still running/)); wait(2);
  assert.strictEqual(S.grid.length, 6); assert.ok(S.grid.every((r) => r.length === 16 && r.match(/[A-Z]/g).length === 1), "one capital in each row"); const zeros = () => S.grid.join("").split("0").length;
  const before = zeros(); go("analyze"); wait(2); assert.ok(zeros() > before, "each pass leaves more zeros"); assert.strictEqual(capitals(S), N(FREIGHT).firewall.key);
  go("solve AAAAAA"); wait(2); assert.ok(says(/Wrong answer: \d of 6/)); assert.ok(!N(FREIGHT).firewall.solved);
  Object.assign(N(FREIGHT).ports, { 22: true, 25: true, 80: true }); go("skeleton"); assert.ok(says(/firewall stands/));
  go("dc"); assert.ok(!S.trace, "leaving stops the clock"); assert.ok(!N(FREIGHT).ports[22] && !N(FREIGHT).firewall.pass, "the keeper closes the doors again");
  freight(g); assert.strictEqual(S.story, 3, "freight done, inside its clock"); assert.ok(N(VAULT).known && N(PRINT).known);

  go(`connect ${PRINT}`); wait(1); go("login clerk wrong"); assert.ok(!N(PRINT).admin); go("login clerk semolina"); assert.ok(N(PRINT).admin); go("shell", "shell"); assert.strictEqual(os.memory(), 120);

  // the proxy: flooded with shells, and nothing works before
  go(`connect ${VAULT}`); wait(1); go("latchkey 22", "skeleton"); assert.ok(says(/proxy swallows/)); assert.strictEqual(S.procs.length, 3); assert.ok(!S.trace);
  go("overload"); const t = until(() => N(VAULT).proxy.down); assert.ok(Math.abs(t - 20) < .11, `30 s x 2 among three shells: ${t}`);
  go("sandglass 104", "cellar 1433"); assert.ok(says(/Not enough memory: cellar takes 350 MB/)); assert.ok(S.noRoom > 0);
  S.procs.filter((p) => p.app === "shell").forEach((p) => go(`kill ${p.pid}`)); wait(1.200); go("cellar 1433"); assert.strictEqual(os.memory(), 750, "now both fit");
  wait(25); go("latchkey 22", "ripple 80"); wait(16); go("skeleton"); wait(7); assert.ok(N(VAULT).admin); assert.ok(S.trace.left > 40, "with time to spare");
  go("cd home", "rm remei.txt"); assert.ok(N(VAULT).fs.home["remei.txt"], "not before it is copied"); go("scp remei.txt", "rm remei.txt", ...wipe);
  assert.strictEqual(S.story, 4); assert.strictEqual(S.mail.length, 5); go("mail 5"); assert.strictEqual(S.view.name, "message"); assert.ok(!S.trace);
}

/* ---- the clock reaches zero ---- */
for (const escape of [true, false]) {
  const g = game(5), { os, S, go, wait, until, N } = g;
  bench(g); bakery(g); go(`connect ${FREIGHT}`); wait(1); go("ripple 80");
  const t = until(() => S.mode === "dark", 130); assert.ok(Math.abs(t - 120) < .11); assert.ok(!S.conn && !S.trace); go("help"); assert.ok(!S.lines.length, "nothing answers in the dark");
  wait(3); assert.strictEqual(S.mode, "alarm"); assert.ok(N(PROVIDER).known); go("newip"); assert.strictEqual(S.mode, "alarm");
  if (escape) {
    const old = S.home; go(`connect ${PROVIDER}`); wait(1); go("latchkey 22", "turnstile 21"); wait(10); go("skeleton"); wait(7); assert.strictEqual(S.view.name, "provider"); go("newip");
    assert.strictEqual(S.mode, "ok"); assert.notStrictEqual(S.home, old); assert.ok(!S.nodes[old]); assert.strictEqual(S.story, 2);
    freight(g); assert.strictEqual(S.story, 3, "the work goes on from the new address");
  } else {
    until(() => S.mode === "over", 101); go("help"); assert.ok(!S.lines.some((l) => /help/.test(l.text))); go("restart");
    assert.strictEqual(S.mode, "ok"); assert.strictEqual(S.story, 2, "back at the last finished job"); assert.ok(N(BAKERY).admin); go("connect bakery"); wait(1); assert.strictEqual(S.conn, BAKERY);
  }
}

/* ---- a kept session, a fresh one ---- */
{
  const g = game(); bench(g); const h = game(); h.os.unpack(g.S.check); assert.strictEqual(h.S.story, 1); assert.ok(h.N(BENCH).admin); assert.strictEqual(h.S.procs.length, 0);
  h.go("theme moss"); assert.strictEqual(h.S.theme, "moss"); h.go("reset"); assert.strictEqual(h.S.story, 0); assert.strictEqual(h.os.memory(), 500); assert.strictEqual(h.S.sound, false, "sound is off by default");
}

/* ---- drawings: a glyph for each letter used, a wall for each theme, a picture for each program ---- */
for (const t of ["TRACE :", "THEY FOUND THE ATTIC", "0123456789."]) for (const c of t) assert.ok(ART.GLYPHS[c], `glyph ${c}`);
for (const rows of Object.values(ART.GLYPHS)) { const r = rows.split(" "); assert.ok(r.length === 5 && r.every((x) => x.length === r[0].length)); }
assert.deepStrictEqual(Object.keys(ART.WALLS).sort(), Object.keys(CORE.THEMES).sort());
for (const a of Object.keys(CORE.PROGRAMS)) assert.ok(ART.PICTURES[a], a);

/* ---- nothing of the game in the interface, no outside requests ---- */
const css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8"), html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const shown = ["index.html", "core.js", "app.js", "art.js", "style.css"].map((f) => fs.readFileSync(path.join(__dirname, f), "utf8")).join("\n").replaceAll(/docs\/hacknet-os\.(md|html)/g, "");
for (const word of [/hacknet/i, /porthack/i, /netmap/i, /ssh ?crack/i, /ftp(bounce|sprint)/i, /smtp ?overflow/i, /web ?server ?worm/i, /sql_?mem/i, /kbt/i, /tracekill/i, /entropy/i, /entech/i, /csec/i, /viper/i, /\bbit\b/i, /password found/i, /administrator of this/i, /emergency trace/i, /required for crack/i, /https?:\/\/(?!www\.w3\.org)/, /url\(/, /@import/]) assert.ok(!word.test(shown), `${word} is in the files`);
assert.match(css, /prefers-reduced-motion/); assert.match(html, /<nav class="site-bar"/); assert.match(html, /width=device-width/);

console.log("hacknet-os/test.js: all assertions passed");
