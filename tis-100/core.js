"use strict";
/* TELER: the language, the machine and the bench. No page here: test.js plays the
   whole thing without a browser, and app.js only draws what this file says.
   The language, its words and its rules are the tribute's own. */
const CORE = (() => {
  const COLS = 4, ROWS = 3, LINES = 15, WIDTH = 19, LIMIT = 999, SPOOL = 15;
  const PIC = { W: 30, H: 18 }, WIDE = { W: 36, H: 22 }, WHITE = 3, COLOURS = 5;
  const SIDES = { UP: [0, -1], LEFT: [-1, 0], RIGHT: [1, 0], DOWN: [0, 1] };
  const BACK = { UP: "DOWN", DOWN: "UP", LEFT: "RIGHT", RIGHT: "LEFT" };
  const clamp = (v) => Math.max(-LIMIT, Math.min(LIMIT, v));

  /* ---- the language ---- */

  // What each word wants after it: a value to read, a place to leave it, or a label.
  const WORDS = {
    PASS: ["from", "to"], PLUS: ["from"], LESS: ["from"], FLIP: [], KEEP: [], TRADE: [], WAIT: [],
    GO: ["label"], IFZ: ["label"], IFN: ["label"], IFP: ["label"], IFM: ["label"], HOP: ["from"],
  };
  const JUMPS = { GO: () => true, IFZ: (h) => h === 0, IFN: (h) => h !== 0, IFP: (h) => h > 0, IFM: (h) => h < 0 };
  const PLACES = ["HAND", "VOID", "UP", "DOWN", "LEFT", "RIGHT", "SOME", "SAME"];
  const isSide = (a) => a in SIDES || a === "SOME" || a === "SAME";

  /** Reads the text of a node. Errors carry the place of the wrong word. */
  function parse(text) {
    const orders = [], errors = [], labels = new Map(), used = [];
    text.toUpperCase().split("\n").forEach((raw, line) => {
      const wrong = (word, note) => { if (!errors.some((e) => e.line === line)) errors.push({ line, from: word.at, to: word.at + Math.max(1, word.text.length), text: note }); };
      const body = raw.replace(/#.*/, "");
      const words = [...body.matchAll(/!|[^\s,:!]+:?|:/g)].map((m) => ({ text: m[0], at: m.index }));
      let stop = false;
      if (words[0]?.text === "!") { stop = true; words.shift(); }
      while (words[0]?.text.endsWith(":")) {
        const w = words.shift(), name = w.text.slice(0, -1);
        if (!/^[A-Z][A-Z0-9_-]*$/.test(name)) wrong(w, "BAD LABEL");
        else if (labels.has(name)) wrong(w, "LABEL USED TWICE");
        else labels.set(name, orders.length);
      }
      if (!words.length) return;
      const [op, ...args] = words;
      if (!Object.hasOwn(WORDS, op.text)) return wrong(op, "UNKNOWN WORD");
      const want = WORDS[op.text], values = [];
      if (args.length < want.length) return wrong(op, "SOMETHING IS MISSING");
      if (args.length > want.length) return wrong(args[want.length], "ONE WORD TOO MANY");
      want.forEach((kind, i) => {
        const a = args[i], n = /^[+-]?\d+$/.test(a.text) ? Number(a.text) : null;
        if (kind === "label") { used.push({ ...a, line, wrong }); values.push(a.text); return; }
        if (n !== null) {
          if (kind === "to") wrong(a, "NOT A PLACE");
          else if (Math.abs(n) > LIMIT) wrong(a, "FROM -999 TO 999");
          values.push(n);
        } else if (!PLACES.includes(a.text)) wrong(a, kind === "to" ? "NOT A PLACE" : "NOT A VALUE");
        else values.push(a.text);
      });
      orders.push({ op: op.text, args: values, line, stop });
    });
    for (const u of used) if (!labels.has(u.text)) u.wrong(u, "NO SUCH LABEL");
    for (const o of orders) if (o.op in JUMPS) o.goal = (labels.get(o.args[0]) ?? 0) % orders.length;
    return { orders, errors: errors.sort((a, b) => a.line - b.line) };
  }

  /** Would this text fit in a node? */
  const fits = (text) => { const l = text.split("\n"); return l.length <= LINES && l.every((x) => x.length <= WIDTH); };

  /* ---- the machine ---- */

  /** Twelve nodes in step. On each step a node does one line or waits for a neighbour; what it offers can be taken from the next step on. */
  class Machine {
    constructor(card, codes, seed = 1) {
      const load = card.make ? card.make(random(seed)) : {};
      this.steps = 0; this.wrong = []; this.halt = false; this.moved = true;
      this.free = !!card.free;
      this.nodes = [...card.grid].map((k, i) => {
        const at = { i, x: i % COLS, y: Math.floor(i / COLS) };
        if (k === "X") return { ...at, kind: "cut" };
        if (k === "S") return { ...at, kind: "spool", values: [], popped: 0, coming: [] };
        return { ...at, kind: "node", orders: parse(codes[i] ?? "").orders, pc: 0, hand: 0, shelf: 0, same: null, out: null, next: null, state: "REST", line: null, waits: null };
      });
      this.inputs = card.in.map((f) => ({ ...f, kind: "feed", values: [...(load.in?.[f.name] ?? [])], i: 0, taken: false }));
      this.outputs = card.out.map((f) => ({ ...f, want: load.out?.[f.name] ?? null, got: [] }));
      const pic = this.outputs.find((o) => o.picture);
      if (pic) {
        const size = card.free ? WIDE : PIC;
        this.picture = { ...size, cells: new Uint8Array(size.W * size.H), want: card.paint ? drawn(card.paint, size) : null, x: 0, y: 0, n: 0, version: 0 };
        this.picture.off = this.picture.want ? this.picture.want.reduce((n, v) => n + (v !== 0), 0) : Infinity;
      }
      // The sides each node writes to and reads from, for the arrows.
      for (const n of this.nodes) if (n.kind === "node") {
        const sides = (list) => new Set(list.flatMap((a) => (a === "SOME" || a === "SAME" ? Object.keys(SIDES) : a in SIDES ? [a] : [])));
        n.writes = sides(n.orders.flatMap((o) => (o.op === "PASS" ? [o.args[1]] : [])));
        n.reads = sides(n.orders.flatMap((o) => (typeof o.args[0] === "string" && !(o.op in JUMPS) ? [o.args[0]] : [])));
      }
    }
    beside(n, side) {
      const [dx, dy] = SIDES[side], x = n.x + dx, y = n.y + dy;
      if (y < 0) return this.inputs.find((f) => f.col === x) ?? null;
      return x < 0 || x >= COLS || y >= ROWS ? null : this.nodes[y * COLS + x];
    }
    /** Takes what the neighbour on that side was offering when the step began, or null. */
    take(n, side) {
      const from = this.beside(n, side);
      if (!from) return null;
      if (from.kind === "feed") {
        if (from.taken || from.i >= from.values.length) return null;
        from.taken = true;
        return from.values[from.i];
      }
      if (from.kind === "spool") return from.popped < from.values.length ? from.values[from.values.length - 1 - from.popped++] : null;
      if (from.kind !== "node" || !from.out || from.out.taken || (from.out.side !== "SOME" && from.out.side !== BACK[side])) return null;
      from.out.taken = BACK[side];
      return from.out.value;
    }
    read(n, a) {
      if (typeof a === "number") return a;
      if (a === "HAND") return n.hand;
      if (a === "VOID" || (a === "SAME" && !n.same)) return 0;
      for (const side of a === "SOME" ? Object.keys(SIDES) : [a === "SAME" ? n.same : a]) {
        const v = this.take(n, side);
        if (v !== null) { if (a === "SOME") n.same = side; return v; }
      }
      return null;
    }
    step() {
      this.steps++;
      this.halt = false;
      let moved = false;
      for (const n of this.nodes) {
        if (n.kind !== "node" || !n.orders.length) continue;
        const o = n.orders[n.pc];
        n.line = o.line; n.waits = null;
        if (n.out) { n.state = "GIVE"; continue; }
        let v = 0;
        if (o.args.length && !(o.op in JUMPS)) {
          v = this.read(n, o.args[0]);
          if (v === null) { n.state = "TAKE"; n.waits = o.args[0] === "SAME" ? n.same : o.args[0]; continue; }
        }
        n.state = "WORK"; moved = true;
        let to = n.pc + 1;
        if (o.op === "PASS") {
          let side = o.args[1];
          if (side === "SAME") side = n.same ?? "VOID";
          if (side === "HAND") n.hand = v;
          else if (isSide(side)) { n.next = { value: v, side, taken: null }; to = n.pc; }
        } else if (o.op === "PLUS") n.hand = clamp(n.hand + v);
        else if (o.op === "LESS") n.hand = clamp(n.hand - v);
        else if (o.op === "FLIP") n.hand = -n.hand;
        else if (o.op === "KEEP") n.shelf = n.hand;
        else if (o.op === "TRADE") [n.hand, n.shelf] = [n.shelf, n.hand];
        else if (o.op === "HOP") to = Math.max(0, Math.min(n.orders.length - 1, n.pc + v));
        else if (o.op in JUMPS && JUMPS[o.op](n.hand)) to = o.goal;
        this.goTo(n, to);
      }
      for (const n of this.nodes) if (n.kind === "spool") for (const side of Object.keys(SIDES)) {
        const from = this.beside(n, side);
        if (from?.kind !== "node" || n.values.length + n.coming.length >= SPOOL) continue;
        const v = this.take(n, side);
        if (v !== null) n.coming.push(v);
      }
      for (const o of this.outputs) {
        const n = this.nodes[(ROWS - 1) * COLS + o.col];
        if (n.kind !== "node" || !n.out || n.out.taken || (n.out.side !== "DOWN" && n.out.side !== "SOME")) continue;
        if (o.want && o.got.length >= o.want.length) continue;
        n.out.taken = "DOWN";
        if (o.picture) this.paint(n.out.value);
        else {
          o.got.push(n.out.value);
          const at = o.got.length - 1;
          if (o.want && o.want[at] !== o.got[at]) this.wrong.push({ out: o.name, at, want: o.want[at], got: o.got[at] });
        }
      }
      // Everything changes hands at once, when all have done their part.
      for (const n of this.nodes) {
        if (n.kind === "spool") { if (n.popped) n.values.splice(n.values.length - n.popped); n.values.push(...n.coming); moved ||= n.popped + n.coming.length > 0; n.popped = 0; n.coming = []; }
        if (n.kind !== "node") continue;
        if (n.out?.taken) { if (n.out.side === "SOME") n.same = n.out.taken; n.shown = n.out; n.out = null; moved = true; this.goTo(n, n.pc + 1); } else n.shown = n.out;
        if (n.next) { n.out = n.next; n.next = null; }
      }
      for (const f of this.inputs) if (f.taken) { f.taken = false; f.i++; }
      this.moved = moved;
    }
    goTo(n, to) {
      const pc = to % n.orders.length;
      if (pc !== n.pc && n.orders[pc].stop) this.halt = true;
      n.pc = pc;
    }
    /** The picture reads X, Y, colours to the right, and any number under zero to end. */
    paint(v) {
      const p = this.picture;
      if (v < 0) { p.n = 0; return; }
      if (p.n++ === 0) { p.x = v; return; }
      if (p.n === 2) { p.y = v; return; }
      if (p.x < p.W && p.y < p.H) {
        const at = p.y * p.W + p.x, c = Math.min(v, COLOURS - 1);
        if (p.want) p.off += (c !== p.want[at]) - (p.cells[at] !== p.want[at]);
        p.cells[at] = c; p.version++;
      }
      p.x++;
    }
    get done() {
      if (this.free) return false;
      return this.outputs.every((o) => (o.picture ? this.picture.off === 0 : o.got.length === o.want.length)) && !this.wrong.length;
    }
    /** What an arrow shows. From a node to the side `side` of it: "none", "empty", or { value }. */
    arrow(n, side) {
      const to = n.kind === "feed" ? this.nodes[n.col] : side === "DOWN" && n.y === ROWS - 1 ? this.outputs.find((o) => o.col === n.x) : this.beside(n, side);
      if (n.kind === "node" && n.state === "GIVE" && n.shown && (n.shown.side === side || n.shown.side === "SOME")) return { value: n.shown.value };
      if (to?.kind === "node" && to.state === "TAKE" && (to.waits === BACK[side] || to.waits === "SOME")) return { value: "?" };
      if (n.kind === "feed") return n.i < n.values.length ? { value: n.values[n.i] } : "empty";
      if (n.kind === "spool") return to?.kind === "node" && to.reads.has(BACK[side]) ? "empty" : "none";
      return n.kind === "node" && (n.writes.has(side) || (to && !to.kind)) ? "empty" : "none";
    }
  }

  /** Same seed, same numbers. */
  function random(seed) {
    let s = seed * 7919 + 17;
    return (from, to) => { s = (s * 1103515245 + 12345) % 2147483648; return from + Math.floor(s / 65536) % (to - from + 1); };
  }
  const drawn = (paint, { W, H }) => Uint8Array.from({ length: W * H }, (_, i) => paint(i % W, Math.floor(i / W)));

  /** Runs a program to its end in one go. */
  function trial(card, codes, seed, most = 30000) {
    const m = new Machine(card, codes, seed);
    while (!m.done && !m.wrong.length && m.moved && m.steps < most) m.step();
    return { ok: m.done, steps: m.steps };
  }
  const size = (codes) => { const all = codes.map((c) => parse(c ?? "").orders.length); return { nodes: all.filter(Boolean).length, lines: all.reduce((a, b) => a + b, 0) }; };

  /* ---- the bench: cards, programs, results ---- */

  const PACE = { play: 12, fast: 1600 }, SLOTS = 3, SEEDS = [1, 2, 3], MOST = 30000;

  class Bench {
    /** `store` has getItem and setItem; `tell` hears what happens. */
    constructor(cards, { store = null, tell = () => {} } = {}) {
      this.cards = cards; this.store = store; this.tell = tell;
      this.saved = { seen: false, card: 0, slot: 0, cards: {}, read: [] };
      try { const s = JSON.parse(store?.getItem("teler") ?? "null"); if (s?.cards) Object.assign(this.saved, s); } catch { /* nothing kept, or not ours */ }
      this.open(cards[this.saved.card] && this.waits(this.saved.card) === 0 ? this.saved.card : 0, this.saved.slot);
    }
    save() { try { this.store?.setItem("teler", JSON.stringify(this.saved)); } catch { /* a full or closed store is no reason to stop */ } }
    of(i) { return this.saved.cards[this.cards[i].id] ??= { slots: [], runs: [], mended: false }; }
    get mended() { return this.cards.filter((c) => this.saved.cards[c.id]?.mended).length; }
    /** How many cards are left to mend before this one opens. */
    waits(i) { return Math.max(0, this.cards[i].after - this.mended); }

    open(i, slot = 0) {
      if (this.waits(i) > 0) return false;
      this.index = i; this.card = this.cards[i]; this.slot = Math.max(0, Math.min(SLOTS - 1, slot)); this.seed = SEEDS[0];
      const mine = this.of(i);
      for (let k = 0; k <= this.slot; k++) mine.slots[k] ??= { codes: [...this.card.grid].map((_, n) => (k === 0 || !this.card.free ? this.card.pre?.[n] ?? "" : "")), best: null };
      this.codes = mine.slots[this.slot].codes;
      this.saved.card = i; this.saved.slot = this.slot;
      this.save(); this.reset();
      return true;
    }
    reset() { this.mode = "stop"; this.debt = 0; this.warned = false; this.machine = new Machine(this.card, this.codes, this.seed); }
    get running() { return this.mode === "play" || this.mode === "fast"; }

    write(i, text) {
      if (this.mode !== "stop" || this.card.grid[i] !== "." || !fits(text)) return false;
      this.codes[i] = text;
      this.save(); this.reset();
      return true;
    }
    get faults() { return this.codes.flatMap((c, i) => (this.card.grid[i] === "." ? parse(c).errors.map((e) => ({ node: i, ...e })) : [])); }

    stop() { this.reset(); this.tell({ type: "stop" }); }
    pause() { if (this.running) { this.mode = "pause"; this.tell({ type: "pause" }); } }
    /** Leaves the editing state; refuses while a node has a fault. */
    start(mode) {
      if (this.mode === "stop") {
        if (this.faults.length) { this.tell({ type: "fault", ...this.faults[0] }); return false; }
        if (!this.codes.some((c) => parse(c).orders.length)) { this.tell({ type: "empty" }); return false; }
        this.reset();
      } else if (this.machine.done) this.reset();
      this.mode = mode; this.debt = 0;
      return true;
    }
    play() { return this.start("play"); }
    fast() { return this.start("fast"); }
    step() { if (this.start("pause")) this.advance(); }
    key(value) { const f = this.machine.inputs[0]; if (this.card.free && f && f.values.length - f.i < 40) f.values.push(clamp(value)); }

    /** Moves the clock. */
    tick(seconds) {
      if (!this.running) return;
      this.debt = Math.min(this.debt + seconds * PACE[this.mode], PACE[this.mode] / 4 + 1);
      while (this.running && this.debt >= 1) { this.debt--; this.advance(); }
    }
    advance() {
      const m = this.machine, before = m.wrong.length;
      m.step();
      if (m.done) return this.finish();
      if (m.wrong.length > before && !this.warned) { this.warned = true; this.mode = "pause"; return this.tell({ type: "wrong", ...m.wrong[0] }); }
      if (m.halt) { this.mode = "pause"; return this.tell({ type: "halt" }); }
      if (this.card.free) return;
      if (!m.moved) { this.mode = "pause"; return this.tell({ type: "stuck" }); }
      if (m.steps >= MOST) { this.mode = "pause"; this.tell({ type: "long" }); }
    }
    /** The card is right with these numbers; now with two more lists. The slowest of the three counts. */
    finish() {
      let steps = this.machine.steps;
      for (const seed of this.card.in.length && !this.card.once ? SEEDS : []) {
        const t = trial(this.card, this.codes, seed);
        if (!t.ok) { this.seed = seed; this.reset(); return this.tell({ type: "other" }); }
        steps = Math.max(steps, t.steps);
      }
      this.mode = "pause";
      const mine = this.of(this.index), run = { steps, ...size(this.codes) }, first = !mine.mended, slot = mine.slots[this.slot];
      mine.mended = true; mine.runs.push(run); mine.runs.splice(0, mine.runs.length - 200);
      const best = Object.fromEntries(["steps", "nodes", "lines"].map((k) => [k, Math.min(...mine.runs.map((r) => r[k]))]));
      if (!slot.best || run.steps < slot.best) slot.best = run.steps;
      this.save();
      this.tell({ type: "mended", ...run, best, first, all: first && this.mended === this.cards.filter((c) => !c.free).length });
    }
  }

  /** The bars of a list of results: a round top for the scale, and how many fall in each bar. */
  function chart(values, bars = 34) {
    const top = Math.max(1, ...values), quarter = [1, 2, 3, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000].find((q) => q * 4 >= top * 1.1) ?? top;
    const count = Array(bars).fill(0);
    for (const v of values) count[Math.min(bars - 1, Math.floor(v / (quarter * 4) * bars))]++;
    return { marks: [0, 1, 2, 3, 4].map((k) => k * quarter), count };
  }
  return { COLS, ROWS, LINES, WIDTH, SPOOL, SLOTS, SIDES, BACK, WORDS, PACE, WHITE, parse, fits, trial, size, random, chart, Machine, Bench };
})();
if (typeof module !== "undefined") module.exports = CORE;
