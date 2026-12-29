"use strict";
/* TELER: the language, the machine, every card from the first to the last, and what
   must not be in the files. The page itself is used, by keyboard and by pointer, in
   capture.js (runs), which needs Chrome.
   Run: node tis-100/test.js */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert");
const CORE = require("./core.js"), LETTERS = require("./letters.js"), { CARDS, LAST_NOTE } = require("./cards.js"), SOLVED = require("./capture.solutions.js");
const { parse, fits, trial, Machine, Bench } = CORE;

const twelve = (codes = {}) => Array.from({ length: 12 }, (_, i) => codes[i] ?? "");
/** A card of one column: IN over node 1, OUT under node 9. */
const card = (input, output, more = {}) => ({ id: "t", name: ["T"], after: 0, grid: "............", in: [{ name: "IN", col: 1 }], out: [{ name: "OUT", col: 1 }], make: () => ({ in: { IN: input }, out: { OUT: output } }), ...more });
const D = " PASS UP, DOWN";
/** What node 1 makes of a list, with two nodes that carry it down. */
const makes = (code, input, count, more, codes) => { const m = new Machine(card(input, Array(count).fill(NaN), more), twelve({ 1: code, 5: D, 9: D, ...codes })); for (let i = 0; i < 2000 && m.outputs[0].got.length < count; i++) m.step(); return m.outputs[0].got; };

/* ---- the language ---- */
{
  const fault = (t) => parse(t).errors.map((e) => [e.line, t.split("\n")[e.line].slice(e.from, e.to).toUpperCase(), e.text]);
  assert.deepStrictEqual(parse("top: pass up, down # to the next\n\n! plus 3\n go top").orders.map((o) => [o.op, o.args, o.line, o.stop]), [["PASS", ["UP", "DOWN"], 0, false], ["PLUS", [3], 2, true], ["GO", ["TOP"], 3, false]]);
  assert.deepStrictEqual(parse(" PASS UP DOWN").errors, [], "the comma is not needed");
  assert.deepStrictEqual(fault(" MOVE UP, DOWN"), [[0, "MOVE", "UNKNOWN WORD"]]);
  assert.deepStrictEqual(fault("\n IFZ NOWHERE"), [[1, "NOWHERE", "NO SUCH LABEL"]]);
  assert.deepStrictEqual(fault("A:\nA: WAIT"), [[1, "A:", "LABEL USED TWICE"]]);
  assert.deepStrictEqual(fault(" PASS UP"), [[0, "PASS", "SOMETHING IS MISSING"]]);
  assert.deepStrictEqual(fault(" KEEP 3"), [[0, "3", "ONE WORD TOO MANY"]]);
  assert.deepStrictEqual(fault(" PASS UP, 3"), [[0, "3", "NOT A PLACE"]]);
  assert.deepStrictEqual(fault(" PLUS SHELF"), [[0, "SHELF", "NOT A VALUE"]]);
  assert.deepStrictEqual(fault(" PLUS 1000\n PLUS -999"), [[0, "1000", "FROM -999 TO 999"]]);
  for (const word of ["constructor", "__proto__", "toString"]) assert.strictEqual(parse(` ${word}`).errors.length, 1, word);
  assert.ok(fits(Array(15).fill("X".repeat(19)).join("\n")) && !fits("X".repeat(20)) && !fits("\n".repeat(15)));
}

/* ---- every word does what the handbook says ---- */
assert.deepStrictEqual(makes(" PASS UP, HAND\n PLUS 5\n LESS 2\n FLIP\n PASS HAND, DOWN", [10, -4], 2), [-13, 1]);
assert.deepStrictEqual(makes(" PASS UP, HAND\n KEEP\n PASS 7, HAND\n TRADE\n PASS HAND, DOWN\n TRADE\n PASS HAND, DOWN", [3], 2), [3, 7]);
assert.deepStrictEqual(makes(" PASS UP, HAND\n PLUS HAND\n PLUS HAND\n PASS HAND, DOWN", [999, -400], 2), [999, -999], "numbers stop at 999");
assert.deepStrictEqual(makes(" PASS UP, VOID\n PASS VOID, DOWN\n PASS UP, DOWN", [8, 9], 2), [0, 9]);
for (const [op, want] of [["IFZ", [0, 1, 1]], ["IFN", [1, 0, 0]], ["IFP", [1, 0, 1]], ["IFM", [1, 1, 0]], ["GO", [0, 0, 0]]]) // 0 is "went there"
  assert.deepStrictEqual(makes(` PASS UP, HAND\n ${op} THERE\n PASS 1, DOWN\n GO END\nTHERE: PASS 0, DOWN\nEND:`, [0, 5, -5], 3), want, op);
assert.deepStrictEqual(makes(" HOP UP\n PASS 1, DOWN\n PASS 2, DOWN\n PASS 3, DOWN", [3, 1], 4), [3, 1, 2, 3], "HOP goes down");
assert.deepStrictEqual(makes(" PASS UP, DOWN\n HOP -1", [4, 5, 6], 3), [4, 5, 6], "and up");
assert.deepStrictEqual(makes(" PASS UP, HAND\n HOP 50\n PASS 0, DOWN\n PASS HAND, DOWN", [4], 1), [4], "but not out of the node");
assert.deepStrictEqual(makes(" PASS SOME, DOWN\n PASS 9, SAME", [], 1, {}, { 0: " PASS 5, RIGHT\n PASS RIGHT, HAND" }), [5], "SOME takes from whoever has one");
{
  const m = new Machine(card([], [NaN]), twelve({ 1: " PASS SOME, DOWN\n PASS 9, SAME", 5: D, 9: D, 0: " PASS 5, RIGHT\n PASS RIGHT, HAND" }));
  for (let i = 0; i < 12; i++) m.step();
  assert.strictEqual(m.nodes[1].same, "LEFT"); assert.strictEqual(m.nodes[0].hand, 9, "SAME goes back to that side");
}

/* ---- in step: who waits, what is lit and what the arrows show ---- */
{
  const m = new Machine(card([42], [42]), twelve({ 1: D, 5: " WAIT\n WAIT\n WAIT\n PASS UP, DOWN", 9: D })), [a, b, c] = [1, 5, 9].map((i) => m.nodes[i]);
  assert.deepStrictEqual(m.arrow(m.inputs[0], "DOWN"), { value: 42 });
  m.step(); assert.deepStrictEqual([a.state, b.state, c.state], ["WORK", "WORK", "TAKE"]); assert.strictEqual(m.arrow(a, "DOWN"), "empty", "what is offered can be taken from the next step on"); assert.deepStrictEqual(m.arrow(b, "DOWN"), { value: "?" }); assert.strictEqual(m.arrow(a, "UP"), "none");
  m.step(); assert.deepStrictEqual([a.state, a.line], ["GIVE", 0]); assert.deepStrictEqual(m.arrow(a, "DOWN"), { value: 42 }); assert.strictEqual(m.arrow(m.inputs[0], "DOWN"), "empty", "the list is over");
  m.step(); m.step(); assert.strictEqual(b.state, "WORK"); assert.strictEqual(a.state, "GIVE", "the giver waits until it is taken");
  m.step(); assert.strictEqual(a.state, "TAKE"); assert.deepStrictEqual(m.arrow(m.inputs[0], "DOWN"), { value: "?" });
  m.step(); assert.ok(m.done); assert.strictEqual(m.steps, 7 - 1);
}
{ // Two that give to each other never move, and the machine knows.
  const m = new Machine(card([], [1]), twelve({ 0: " PASS 1, RIGHT", 1: " PASS 1, LEFT" })); m.step(); assert.ok(m.moved); m.step(); assert.ok(!m.moved);
  const t = trial(card([1], [1]), twelve({ 0: " PASS 1, RIGHT" }), 1); assert.ok(!t.ok && t.steps < 5);
}
{ // One number is never taken twice.
  const m = new Machine(card([], [NaN]), twelve({ 1: " PASS 7, SOME\n PASS UP, HAND", 0: " PASS RIGHT, HAND\n PASS UP, HAND", 2: " PASS LEFT, HAND\n PASS UP, HAND" })); for (let i = 0; i < 6; i++) m.step();
  assert.deepStrictEqual([m.nodes[0].hand, m.nodes[2].hand].sort(), [0, 7]);
}

/* ---- spools and broken nodes ---- */
{
  const S = { grid: "....S......." }, up = "UP: PASS UP, HAND\n IFZ BACK\n PASS HAND, LEFT\n GO UP\nBACK: PASS LEFT, DOWN\n GO BACK";
  assert.deepStrictEqual(makes(D, [1, 2, 3, 0], 3, S, { 5: up }), [3, 2, 1], "the last one on is the first one off");
  const m = new Machine(card([], [NaN], S), twelve({ 0: " PASS 1, DOWN\n PLUS 1" })); for (let i = 0; i < 100; i++) m.step();
  assert.strictEqual(m.nodes[4].values.length, CORE.SPOOL, "full at fifteen"); assert.strictEqual(m.nodes[0].hand, 15); assert.strictEqual(m.nodes[0].state, "GIVE"); assert.ok(!m.moved);
  const cut = new Machine(card([5], [5], { grid: ".....X......" }), twelve({ 1: D, 9: D })); for (let i = 0; i < 20; i++) cut.step();
  assert.deepStrictEqual(cut.outputs[0].got, [], "nothing goes through a broken node");
}

/* ---- every card has a program that mends it, and the empty bench does not ---- */
assert.ok(CARDS.filter((c) => !c.free).length >= 6 && CARDS.some((c) => c.free) && CARDS.some((c) => c.grid.includes("S") && !c.free));
assert.strictEqual(new Set(CARDS.map((c) => c.id)).size, CARDS.length);
for (const c of CARDS) {
  assert.strictEqual(c.grid.length, 12); assert.ok(c.name.every((n) => n.length <= 19));
  for (const l of [...c.goal.map((g) => `> ${g}`), ...(c.tip ?? [])]) assert.ok(l.length <= 35, `too wide for the box: ${l}`);
  for (const l of c.note ?? []) assert.ok(l.length <= 56, l);
  assert.strictEqual(!!c.note, c.grid.includes("X"), `${c.id}: a broken node has a note`);
  for (const code of Object.values(c.pre ?? {})) { assert.ok(fits(code)); assert.deepStrictEqual(parse(code).errors, []); }
  if (c.free) continue;
  const codes = twelve(SOLVED[c.id]);
  assert.ok(codes.every((t, i) => fits(t) && !parse(t).errors.length && (!t || c.grid[i] === ".")), c.id);
  for (const seed of [1, 2, 3, 4, 5]) {
    assert.ok(trial(c, codes, seed).ok, `${c.id}, list ${seed}`);
    if (!c.make) continue;
    const { in: from, out } = c.make(CORE.random(seed));
    if (!c.once) for (const list of [...Object.values(from), ...Object.values(out)]) assert.ok(list.length <= 39 && list.every((v) => Math.abs(v) <= 999), `${c.id}: the list fits in its column`);
  }
  assert.ok(!trial(c, twelve(c.pre), 1).ok, `${c.id} is not mended already`);
}
assert.strictEqual(CORE.size(twelve(SOLVED["one-thread"])).lines - CORE.size(twelve(CARDS[0].pre)).lines, 1, "the first card needs one line");

/* ---- a whole visit ---- */
{
  const kept = new Map(), store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }, heard = [];
  const b = new Bench(CARDS, { store, tell: (e) => heard.push(e) }), last = () => heard.at(-1);
  const until = (most = 200) => { for (let t = 0; b.running && t < most; t += .1) b.tick(.1); assert.ok(!b.running, "it ends"); };
  assert.strictEqual(b.card.id, "one-thread"); assert.deepStrictEqual(CARDS.map((_, i) => b.waits(i)), CARDS.map((c) => c.after)); assert.ok(!b.open(1), "a closed card stays closed");
  b.play(); until(); assert.strictEqual(last().type, "stuck", "the lesson without its line stops and says so"); b.stop();
  assert.ok(b.write(5, " PASS UP, DWN")); assert.ok(!b.play()); assert.deepStrictEqual([last().type, last().node, last().line], ["fault", 5, 0]); assert.strictEqual(b.mode, "stop");
  assert.ok(!b.write(5, "X".repeat(20))); assert.ok(b.write(5, D));
  b.step(); b.step(); assert.strictEqual(b.machine.steps, 2); assert.strictEqual(b.mode, "pause"); assert.ok(!b.write(5, ""), "no writing while it runs");
  b.play(); b.tick(.25); b.tick(.25); assert.strictEqual(b.machine.steps, 2 + CORE.PACE.play / 2, "play keeps its pace"); b.pause(); b.tick(1); assert.strictEqual(b.machine.steps, 8);
  b.fast(); until(); assert.deepStrictEqual(last(), { type: "mended", steps: 80, nodes: 3, lines: 3, best: { steps: 80, nodes: 3, lines: 3 }, first: true, all: false });
  assert.strictEqual(b.mended, 1); assert.strictEqual(b.waits(1), 0);
  b.play(); assert.strictEqual(b.machine.steps, 0, "play again starts again"); b.stop();
  b.write(5, " PASS UP, HAND\n PASS HAND, DOWN"); b.fast(); until(); assert.strictEqual(last().lines, 4); assert.ok(last().steps > 80 && !last().first); assert.strictEqual(last().best.steps, 80); assert.strictEqual(b.of(0).runs.length, 2, "each result goes to the chart");

  assert.ok(b.open(1)); for (const [i, t] of Object.entries({ 1: D, 5: D, 9: D })) b.write(+i, t); assert.ok(!b.write(3, D), "a broken node takes no code");
  b.fast(); until(); assert.strictEqual(last().type, "wrong"); assert.strictEqual(last().at, 0); assert.strictEqual(last().want, last().got * 2); b.fast(); until(); assert.strictEqual(last().type, "stuck", "a wrong list never mends a card"); assert.strictEqual(b.mended, 1); b.stop();
  b.write(1, " PASS UP, HAND\n!PLUS HAND\n PASS HAND, DOWN"); b.fast(); until(); assert.strictEqual(last().type, "halt"); assert.strictEqual(b.machine.nodes[1].pc, 1, "it stops before the line with !"); b.stop();

  for (const [i, c] of CARDS.entries()) {
    if (c.free || i === 0) continue;
    assert.ok(b.open(i), `${c.id} is open when its turn comes`);
    for (const [n, t] of Object.entries(SOLVED[c.id])) assert.ok(b.write(+n, t));
    b.fast(); until(); assert.strictEqual(last().type, "mended", c.id); assert.strictEqual(last().all, i === CARDS.length - 2);
  }
  assert.strictEqual(b.mended, CARDS.length - 1);
  const again = new Bench(CARDS, { store }); assert.strictEqual(again.mended, b.mended); assert.strictEqual(again.card.id, b.card.id); assert.strictEqual(again.codes[1], b.codes[1], "all is there the next day");
  assert.ok(again.open(0, 1)); assert.strictEqual(again.codes[1], CARDS[0].pre[1]); again.write(5, " WAIT"); again.open(0, 0); assert.notStrictEqual(again.codes[5], " WAIT", "each program is its own");
  kept.set("teler", "{broken"); assert.strictEqual(new Bench(CARDS, { store }).mended, 0);
  new Bench(CARDS, { store: { getItem() { throw new Error("closed"); }, setItem() { throw new Error("closed"); } } }).open(0);
}
{ // A program that only knows the first list by heart.
  const c = { ...card(), make: (r) => { const v = r(1, 900); return { in: { IN: [v] }, out: { OUT: [v] } }; } }, heard = [], b = new Bench([c], { tell: (e) => heard.push(e) });
  b.write(9, ` PASS ${c.make(CORE.random(1)).in.IN[0]}, DOWN`); b.fast(); b.tick(.1);
  assert.strictEqual(heard.at(-1).type, "other"); assert.strictEqual(b.mode, "stop"); assert.notStrictEqual(b.seed, 1, "the list it fails is on the bench"); assert.ok(!b.of(0).mended); b.play(); b.tick(1); assert.strictEqual(heard.at(-1).type, "wrong");
}

/* ---- the free bench ---- */
{
  const b = new Bench(CARDS), i = CARDS.findIndex((c) => c.free); assert.ok(b.open(i));
  b.fast(); for (let t = 0; t < 12; t += .1) b.tick(.1);
  const p = b.machine.picture; assert.strictEqual(p.cells.length, 36 * 22); for (let y = 0; y < 22; y++) for (let x = 0; x < 29; x++) assert.strictEqual(p.cells[y * 36 + x], p.cells[y * 36 + x + 7], "the example weaves bands"); assert.strictEqual(new Set(p.cells).size, 5);
  b.stop(); b.open(i, 1); assert.ok(b.codes.every((t) => !t), "the second program is empty"); b.write(1, D); b.write(5, " PASS UP, RIGHT"); b.write(6, " PASS LEFT, DOWN"); b.write(10, D);
  b.play(); b.tick(.25); for (const v of [35, 21, 4, 2, -1, 0, 0, 9]) b.key(v); for (let t = 0; t < 10; t += .1) b.tick(.1);
  assert.strictEqual(b.machine.picture.cells.at(-1), 4, "keys draw a stitch"); assert.strictEqual(b.machine.picture.cells[0], 4, "a colour over 4 is 4"); assert.strictEqual(b.machine.picture.cells.reduce((n, v) => n + (v > 0), 0), 2, "nothing falls outside"); assert.ok(b.running, "and it waits for more");
}

/* ---- the charts have nothing but the visitor's results ---- */
{
  assert.ok(CORE.chart([]).count.every((n) => n === 0));
  const c = CORE.chart([80, 80, 95]); assert.deepStrictEqual(c.marks, [0, 50, 100, 150, 200]); assert.strictEqual(c.count.reduce((a, b) => a + b), 3); assert.strictEqual(c.count[Math.floor(80 / 200 * 34)], 2);
  for (const v of [1, 30000, 45000]) assert.strictEqual(CORE.chart([v]).count.reduce((a, b) => a + b), 1, v);
}

/* ---- the alphabet ---- */
{
  for (const [ch, d] of Object.entries(LETTERS.DRAWN)) { const rows = LETTERS.rows(ch); assert.ok(!d || (rows.length >= 9 && rows.length <= 11 && rows.every((r) => r.length === 7)), ch); assert.strictEqual(LETTERS.blocks(ch).reduce((n, [, , w, h]) => n + w * h, 0), [...d].filter((c) => c === "#").length, `${ch} loses no dot`); }
  const drawn = Object.entries(LETTERS.DRAWN).filter(([, d]) => d).map(([, d]) => d); assert.strictEqual(new Set(drawn).size, drawn.length, "no two letters are the same");
  const font = LETTERS.font("Teler"), view = new DataView(font.buffer); let sum = 0; for (let i = 0; i < font.length; i += 4) sum = (sum + view.getUint32(i)) >>> 0; assert.strictEqual(sum, 0xb1b0afba, "the font file adds up");
  const said = [...CARDS.flatMap((c) => [...c.name, ...c.goal, ...(c.tip ?? []), ...(c.note ?? [])]), ...LAST_NOTE, ...Object.values(SOLVED).flatMap((s) => Object.values(s))].join("").replace(/\n/g, "");
  for (const ch of said) assert.ok(ch in LETTERS.DRAWN, `no drawing for ${ch}`);
}

/* ---- what must not be here ---- */
{
  const files = Object.fromEntries(["index.html", "style.css", "app.js", "core.js", "cards.js", "letters.js"].map((f) => [f, fs.readFileSync(path.join(__dirname, f), "utf8").replaceAll("docs/tis-100.", "")]));
  for (const [f, text] of Object.entries(files)) {
    for (const name of [/\bTIS\b/i, /zachtronics/i, /tessellated/i, /\brandy\b/i, /communication failure/i, /stack memory/i, /self-?test/i, /sequence counter/i, /image console/i, /\brepair \d/i, /\b(MOV|SAV|SWP|JRO|JEZ|JNZ|JGZ|JLZ|BAK|ACC|WRTE|NIL|T2[01]|T3[01])\b/, /execution node/i, /microcode/i, /corrupted/i]) assert.ok(!name.test(text), `${f}: ${name}`);
    assert.ok(!/https?:|@import|url\(|fetch\(|XMLHttp|WebSocket/i.test(text), `${f} asks for nothing outside`);
  }
  assert.ok(files["index.html"].includes("../site/bar.css") && files["index.html"].includes('<nav class="site-bar"'));
  assert.ok(files["app.js"].includes("sound = false"), "sound is off at the start"); assert.ok(files["style.css"].includes("prefers-reduced-motion"));
}
console.log("tis-100: ok");
