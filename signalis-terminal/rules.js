/* What the machines do, without a page: every number of a night comes from its seed. All of it is the tribute's own. */
const RULES = (() => {
  const dice = (seed) => { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const whole = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const shuffle = (r, list) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = whole(r, 0, i); [l[i], l[j]] = [l[j], l[i]]; } return l; };

  /* The board. Both rails start at 160 V and run from left to right. A column that is on does its work when the
     current gets there: a coil adds its volts, a resistor halves, and the round contacts make the rails change places.
     So the same switches give another result in another order, and a visitor can work backwards from the wanted values. */
  const START = 160, COLUMNS = 7;
  const act = (part, v) => part.kind === "coil" ? v + part.volts : v / 2;
  const run = (columns, on) => columns.reduce(([a, b], c, i) => !on[i] ? [a, b] : c.cross ? [b, a] : [act(c.a, a), act(c.b, b)], [START, START]);
  /* How a reader gets to a new value. Two readings of the same click on the trailer, a quarter of a second apart, are 90 %
     and 99.9 % of the way, on both rails: it closes in very fast, and the last volt or two take the longest. */
  const needle = (from, to, seconds) => { const v = to + (from - to) * Math.exp(-17 * seconds); return Math.abs(v - to) < .3 ? to : Math.round(v); };
  const ways = Array.from({ length: 1 << COLUMNS }, (_, n) => Array.from({ length: COLUMNS }, (_, i) => Boolean(n >> i & 1)));
  function board(r) {
    const coil = () => ({ kind: "coil", volts: 40 * whole(r, 1, 6) }), half = { kind: "half" };
    for (;;) {
      const columns = shuffle(r, [() => ({ a: coil(), b: coil() }), () => ({ a: coil(), b: coil() }), () => ({ a: coil(), b: coil() }), () => ({ a: coil(), b: half }), () => ({ a: half, b: coil() }), () => ({ a: coil(), b: half }), () => ({ cross: true })].map((f) => f()));
      const all = ways.map((on) => run(columns, on));
      if (all.flat().some((v) => v > 999)) continue;
      const cross = columns.findIndex((c) => c.cross);
      const good = ways.filter((on, n) => { const count = on.filter(Boolean).length, [a, b] = all[n]; return count >= 3 && count <= 4 && on[cross] && on.some((v, i) => v && (columns[i].a?.kind === "half" || columns[i].b?.kind === "half")) && a >= 200 && b >= 200 && a !== b && all.every(([p, q], m) => m === n || Math.abs(p - a) > 4 || Math.abs(q - b) > 4); });
      if (!good.length) continue;
      const answer = good[whole(r, 0, good.length - 1)];
      return { columns, answer, want: run(columns, answer) };
    }
  }

  /* The card. Three dots in a column are worth 4, 2 and 1. */
  const WORTH = [4, 2, 1];
  const figure = (column) => column.reduce((n, on, i) => n + (on ? WORTH[i] : 0), 0);
  const code = (r) => { for (;;) { const c = Array.from({ length: 5 }, () => whole(r, 1, 7)); if (new Set(c).size > 2) return c; } };

  /* The store: six shelves of twelve boxes, and boxes that stick out and stop the carriage. */
  const SHELVES = 6, BOXES = 12, WAYS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
  const cell = (row, col) => row * BOXES + col;
  const free = (store, row, col) => row >= 0 && col >= 0 && row < SHELVES && col < BOXES && !store.out.has(cell(row, col));
  /* Steps from every box to the wanted one: also the way for the help. */
  function far(store) {
    const steps = new Map([[cell(...store.goal), 0]]), line = [store.goal];
    for (const [row, col] of line) for (const [dy, dx] of Object.values(WAYS)) { const y = row + dy, x = col + dx, k = cell(y, x); if (free(store, y, x) && !steps.has(k)) { steps.set(k, steps.get(cell(row, col)) + 1); line.push([y, x]); } }
    return steps;
  }
  function store(r) {
    for (;;) {
      const s = { start: [3, BOXES - 1], goal: [whole(r, 0, SHELVES - 1), whole(r, 1, 5)], out: new Set() };
      for (let i = 0; i < 20; i++) s.out.add(whole(r, 0, SHELVES * BOXES - 1));
      s.out.delete(cell(...s.start)); s.out.delete(cell(...s.goal));
      const n = far(s).get(cell(...s.start)), straight = Math.abs(s.goal[0] - 3) + BOXES - 1 - s.goal[1];
      if (n && n >= straight + 2 && n <= 18) return s;
    }
  }

  /* The lock: each pin has a joint, and the joint must lie on the line. */
  const LOW = 0, HIGH = 8;
  const pins = (r) => { const goal = Array.from({ length: 4 }, () => whole(r, 1, 7)); return { goal, start: goal.map((g) => { for (;;) { const v = whole(r, LOW, HIGH); if (Math.abs(v - g) > 1) return v; } }) }; };

  /* The tractor: its wave must become the wave of the line. */
  const KNOBS = { speed: [1, 6], lift: [1, 6], shift: [0, 7] };
  const wave = (r) => { const pick = () => Object.fromEntries(Object.entries(KNOBS).map(([k, [a, b]]) => [k, whole(r, a, b)])), goal = pick(); for (;;) { const start = pick(); if (Object.keys(KNOBS).every((k) => start[k] !== goal[k])) return { goal, start }; } };
  const height = (w, u) => Math.sin((u * w.speed + w.shift / 8) * 2 * Math.PI) * w.lift / 6;

  const night = (seed) => { const r = dice(seed * 7919 + 11); return { seed, board: board(r), code: code(r), store: store(r), pins: pins(r), wave: wave(r) }; };
  return { START, COLUMNS, run, needle, ways, WORTH, figure, SHELVES, BOXES, WAYS, cell, free, far, LOW, HIGH, KNOBS, height, night };
})();
