/* SIXBAY — the charge and the binder as plain data: what the sides say, the five tables, the line that was changed,
   and what every key of a bay does. No DOM and no clock of its own. All of it is made from one number, the seed. */
"use strict";

const RULES = (() => {
  const MODULES = ["manifold", "drop", "tumbler", "flags", "tape"];
  const LAMPS = ["amber", "white", "blue", "out"], STAMPS = ["kettle", "oar", "wren", "key"];
  const LETTER = ["A to F", "G to L", "M to R", "S to Z"], FIGURE = ["0 to 2", "3 to 5", "6 or 7", "8 or 9"];
  const SPEED = [1, 1.25, 1.5]; // of the clock, by errors: 1.2 to 1.25 with one was measured on the trailer, the rest is ours
  const ERRORS = 3, MARKS = 12, FRAMES = 8, HOLES = 12; // a frame of the tape has three columns and four rows

  function dice(seed) {
    let s = seed >>> 0;
    const next = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const int = (a, b) => a + Math.floor(next() * (b - a + 1));
    const shuffle = (list) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = int(0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; };
    return { int, shuffle, pick: (l) => l[int(0, l.length - 1)] };
  }
  const sum = (l) => l.reduce((a, b) => a + b, 0), count = (bits) => { let n = 0; for (; bits; bits &= bits - 1) n++; return n; };
  /* What the open taps can add up to, with two open or more. */
  const sums = (taps) => { const s = new Set(); for (let m = 1; m < 16; m++) { const on = taps.filter((_, i) => m >> i & 1); if (on.length > 1) s.add(sum(on)); } return [...s]; };

  function make(seed, { first = false, bays = 5 } = {}) {
    const d = dice(seed), A = "ABCDEFGHJKLMNPRSTUVWXYZ";
    const facts = { cells: d.int(1, 4), lamp: d.pick(LAMPS), stamp: d.pick(STAMPS), serial: "" };
    facts.serial = `${d.pick("BHKRT")}${d.pick("AELNW")} ${d.int(100, 999)}${d.int(0, 9)} ${d.pick(A)}`;
    let taps; do taps = d.shuffle([1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 4).sort((a, b) => a - b); while (sum(taps) > 20 || sum(taps) < 14 || sums(taps).length < 9);
    const pressures = d.shuffle(sums(taps)), cups = d.shuffle([1, 2, 3, 4]);
    const stops = () => { const s = [d.int(0, 11)]; while (s.length < 3) { const n = d.int(0, 11); if (Math.abs(n - s.at(-1)) > 1) s.push(n); } return s; };
    const distinct = (n, make, key = String) => { const out = [], seen = new Set(); while (out.length < n) { const v = make(), k = key(v); if (!seen.has(k)) { seen.add(k); out.push(v); } } return out; };
    const holes = () => { let b = 0; while (count(b) < 5 + (b & 1)) b |= 1 << d.int(0, HOLES - 1); return b; };
    const patterns = distinct(4, holes);
    const tables = {
      manifold: [1, 2, 3, 4].map((n, i) => ({ when: `${n} ${n === 1 ? "cell" : "cells"}`, say: [pressures[i]] })),
      drop: LETTER.map((when, i) => ({ when, say: [cups[i]] })),
      tumbler: FIGURE.map((when) => ({ when, say: stops() })),
      flags: distinct(4, () => [0, 0, 0, 0].map(() => d.int(1, 3))).map((say, i) => ({ when: LAMPS[i], say })),
      tape: patterns.map((bits, i) => ({ when: STAMPS[i], say: [bits] })),
    };
    const pages = MODULES.filter((m, i) => i < bays), charge = { seed, facts, tables, taps, pages };
    for (const m of MODULES) tables[m].forEach((row, i) => { row.right = [...row.say]; row.margin = i + 1 + (m === "tape" ? count(row.say[0]) : sum(row.say)); });

    /* One line, always one that this case needs, was written over by a pupil. The margin still has the old sum. */
    const page = first ? "flags" : d.pick(pages), at = line(charge, page), row = tables[page][at], say = [...row.right];
    let spot = 0;
    if (page === "manifold") say[0] = pressures[4];
    else if (page === "drop") say[0] = d.pick([1, 2, 3, 4].filter((n) => n !== say[0]));
    else if (page === "tape") { const free = [...Array(HOLES).keys()].filter((b) => !(say[0] >> b & 1) && !patterns.includes(say[0] | 1 << b)); spot = d.pick(free); say[0] |= 1 << spot; }
    else { spot = d.int(0, say.length - 1); do say[spot] = page === "flags" ? d.int(1, 3) : (row.right[spot] + d.pick([-3, -2, 2, 3]) + MARKS) % MARKS; while (say[spot] === row.right[spot] || (page === "tumbler" && (say[0] === say[1] || say[1] === say[2]))); }
    row.say = say; charge.changed = { page, line: at, spot };

    const frames = new Set([...patterns, ...(page === "tape" ? say : [])]);
    while (frames.size < FRAMES) { const b = d.pick(patterns), on = d.int(0, 11), off = d.int(0, 11); if ((b >> on & 1) && !(b >> off & 1)) frames.add(b ^ 1 << on ^ 1 << off); }
    charge.frames = d.shuffle([...frames]); charge.cups = d.shuffle([1, 2, 3, 4]);
    const used = pages.concat(Array(5 - pages.length).fill("blank"));
    charge.layout = first ? ["clock", ...used] : d.shuffle(["clock", ...used]);
    charge.start = { gates: [0, 0, 0].map(() => d.int(0, 1)), dial: d.int(0, 11), arms: [2, 2, 2, 2], tape: d.int(0, 7) };
    return charge;
  }

  /* Which line of a table is the one of this case. */
  function line(charge, page) {
    const { cells, serial, lamp, stamp } = charge.facts, letter = serial.at(-1), figure = +serial.at(-3);
    return { manifold: () => cells - 1, drop: () => (letter <= "F" ? 0 : letter <= "L" ? 1 : letter <= "R" ? 2 : 3), tumbler: () => (figure < 3 ? 0 : figure < 6 ? 1 : figure < 8 ? 2 : 3), flags: () => LAMPS.indexOf(lamp), tape: () => STAMPS.indexOf(stamp) }[page]();
  }
  const right = (charge, page) => charge.tables[page][line(charge, page)].right;

  /* A lesson: the charge, its clock and the state of every bay. */
  function play(charge, { minutes = 8, calm = false, strict = false } = {}) {
    const { start } = charge;
    return { charge, calm, strict, phase: "ready", left: minutes * 60000, total: minutes * 60000, spent: 0, errors: 0, done: {}, wrong: {}, mark: null,
      bay: { manifold: { open: [0, 0, 0, 0] }, drop: { gates: [...start.gates] }, tumbler: { at: start.dial, stops: [] }, flags: { arms: [...start.arms] }, tape: { at: start.tape } } };
  }
  const limit = (p) => (p.calm ? Infinity : p.strict ? 1 : ERRORS);
  const speed = (p) => SPEED[Math.min(p.errors, SPEED.length - 1)];
  function tick(p, ms) {
    if (p.phase !== "running") return;
    p.spent += ms; if (p.calm) return;
    p.left = Math.max(0, p.left - ms * speed(p)); if (!p.left) p.phase = "spent";
  }
  const pressure = (p) => sum(p.charge.taps.filter((_, i) => p.bay.manifold.open[i]));
  /* The way of the ball: the gate at the top, the one it falls on, the cup (0 to 3 from the left). */
  const way = (p) => { const [a, b, c] = p.bay.drop.gates; return { gate: a ? 2 : 1, cup: a ? 2 + c : b }; };

  /* A bay's own key was pressed: what stands there, against what the works meant. */
  function judge(p, page) {
    const { charge, bay } = p, want = right(charge, page);
    const have = { manifold: () => [pressure(p)], drop: () => [charge.cups[way(p).cup]], tumbler: () => bay.tumbler.stops, flags: () => bay.flags.arms, tape: () => [charge.frames[bay.tape.at]] }[page]();
    const good = have.join() === want.join();
    if (good) { p.done[page] = true; if (charge.pages.every((m) => p.done[m])) p.phase = "safe"; }
    else { p.errors++; p.wrong[page] = { asWritten: charge.changed.page === page && have.join() === charge.tables[page][charge.changed.line].say.join() }; if (p.errors >= limit(p)) p.phase = "spent"; }
    return good;
  }
  /* One movement in a bay. Returns null, or true or false when it was judged. */
  function act(p, page, what, n = 0) {
    if (p.phase !== "running" || p.done[page]) return null;
    const b = p.bay[page], step = { left: -1, right: 1 }[what];
    if (what === "tap") b.open[n] ^= 1;
    else if (what === "gate") b.gates[n] ^= 1;
    else if (what === "arm") b.arms[n] = b.arms[n] % 3 + 1;
    else if (what === "raise" || what === "lower") b.arms[n] = Math.min(3, Math.max(1, b.arms[n] + (what === "raise" ? 1 : -1)));
    else if (step) b.at = (b.at + step + (page === "tape" ? FRAMES : MARKS)) % (page === "tape" ? FRAMES : MARKS);
    else if (what === "set") { b.stops.push(b.at); if (b.stops.length === 3) { const good = judge(p, page); if (!good) b.stops = []; return good; } }
    else if (["seal", "go", "show", "punch"].includes(what)) return judge(p, page);
    return null;
  }

  const clock = (p) => { if (p.calm) return "--:--"; const cs = Math.ceil(p.left / 10), s = Math.ceil(p.left / 1000), two = (n) => String(n).padStart(2, "0"); return p.left >= 60000 ? `${two(Math.floor(s / 60))}:${two(s % 60)}` : `${two(Math.min(59, Math.floor(cs / 100)))}.${two(cs >= 6000 ? 99 : cs % 100)}`; };
  const found = (p) => !!p.mark && p.mark.page === p.charge.changed.page && p.mark.line === p.charge.changed.line;
  return { MODULES, LAMPS, STAMPS, ERRORS, MARKS, FRAMES, make, line, right, play, act, tick, speed, limit, pressure, way, clock, found, count, sum };
})();
if (typeof module !== "undefined") module.exports = RULES;
