"use strict";
/* One voyage of the post boat Sparrow, without a page: what a port asks, the rock on the line, the ground to
   land on, and what the news says at the end. Everything here belongs to the tribute; none of it is in the film. */

const VOYAGE = (() => {
  const PARCELS = 6;
  /* port, its cargo, the six parcels, what the port needs, and what it says when the boat has been. */
  const PORTS = {
    mercury: { port: "SHADOW QUAY", cargo: "MIRRORS", parcels: ["MIRRORS", "FELT", "SCREWS", "TEA", "POST", "FANS"], wants: "B", why: "The quay is in no hurry, but it runs its fans on what you leave in the tank.", after: "The new mirrors are up. For the first time in a year there is light in the kitchen." },
    venus: { port: "MAXWELL GARAGE", cargo: "WHEELS", parcels: ["WHEELS", "BELTS", "GREASE", "LAMPS", "POST", "BOOKS"], wants: "C", why: "Two diggers stand still, and the garage also needs fuel for the winch.", after: "Both diggers are out again, and somebody has painted eyes on them." },
    mars: { port: "REDWICK", cargo: "LIVE YEAST", parcels: ["YEAST", "FLOUR", "TINS", "SALT", "POST", "SEEDS"], wants: "A", why: "Yeast does not keep. The bakery would rather have it early than cheap.", after: "The bakery opened at six. The queue went round the dome twice." },
    jupiter: { port: "CALLISTO HALT", cargo: "SEED POTATOES", parcels: ["SEED", "TWINE", "SPADES", "MUGS", "POST", "CARDS"], wants: "C", why: "Planting starts soon, and the halt heats its beds with what you leave in the tank.", after: "The potatoes are in the ground. Everyone at the halt has chosen one and given it a name." },
    saturn: { port: "TITAN PIER", cargo: "A PIANO", parcels: ["KEYS", "FRAME", "STRINGS", "STOOL", "POST", "SCORES"], wants: "B", why: "The pier has waited nine years for a piano. It can wait, but it is short of fuel.", after: "The piano is in one piece, and slightly out of tune. Nobody minds." },
    uranus: { port: "TITANIA REST", cargo: "LAMP OIL", parcels: ["OIL", "WICKS", "WOOL", "JAM", "POST", "FILMS"], wants: "C", why: "The long night begins, and the lamps burn from the same tank as you do.", after: "The lamps are lit. The first film was shown twice, because it was the only one unpacked." },
    neptune: { port: "TRITON END", cargo: "SPECTACLES", parcels: ["LENSES", "SOCKS", "SOAP", "PENS", "POST", "CLOCKS"], wants: "A", why: "Eleven people there cannot read their own instruments. Please hurry.", after: "Eleven people read the paper today, down to the small print." },
  };

  /** What the port asks: a day to be there, and what must be left in the tank. One course gives both. */
  function ask(id, courses) {
    const { wants } = PORTS[id];
    const terms = (w) => {
      const rest = courses.filter((c) => c !== w), slower = rest.filter((c) => c.fuel >= w.fuel), dry = rest.filter((c) => c.fuel < w.fuel);
      const later = Math.min(w.days * 1.3, ...slower.map((c) => c.days)), under = Math.max(w.fuel - .24, 0, ...dry.map((c) => c.fuel));
      return { course: w, gap: Math.min((later / w.days - 1) / 2, (w.fuel - under) / 2), days: Math.round((w.days + later) / 2), fuel: Math.round((w.fuel + under) * 50) };
    };
    const order = [wants, "C", "A", "B"].map((k) => courses.find((c) => c.key === k)).filter(Boolean).map(terms);
    const { course, days, fuel } = order.find((t) => t.gap >= .04) ?? order.sort((a, b) => b.gap - a.gap)[0];
    return { course, days, fuel };
  }

  /* ---------- the rock ---------- */
  const TIME = 60, CLOSING = 16, SIDE = 11, SAFE = 50, LIMIT = 6;   // s, km/s, km/s, km, degrees
  const random = (seed) => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /** off: how far to the right of the bow it would pass, in km, if nothing is done. */
  const rock = (seed) => { const r = random(seed); return { off: (r() < .5 ? -1 : 1) * Math.round(12 + r() * 9), size: 9 + r() * 5, spin: r() * 6 }; };
  /** Where it passes after a turn (degrees, right is positive) with some seconds left. */
  const pass = (k, turn, left) => k.off - SIDE * left * Math.sin(turn * Math.PI / 180);
  const cost = (turn) => ({ fuel: Math.abs(turn) * .9, days: Math.abs(turn) * .004 });   // points of tank, share of the voyage
  /** What the one burn does. Without a burn in time the boat jumps aside by itself. */
  function burn(k, turn, left) {
    if (left <= 0) return { kind: "late", km: 8, turn: 0, lost: 2, fuel: 14, days: .06 };
    const km = Math.abs(pass(k, turn, left)), c = cost(turn), far = Math.abs(turn) > LIMIT;
    return { kind: km < SAFE ? "close" : far ? "far" : "clean", km: Math.round(km), turn, lost: km < 20 ? 2 : km < SAFE ? 1 : 0, fuel: c.fuel + (far ? 8 : 0), days: c.days + (far ? .05 : 0) };
  }

  /* ---------- the ground ---------- */
  const COLS = 12, ROWS = 8;
  function ground(seed) {
    const r = random(seed ^ 0x51ED), waves = Array.from({ length: 9 }, (_, i) => { const a = r() * 6.283, f = .35 + i * .16; return [Math.cos(a) * f, Math.sin(a) * f, r() * 6.283, 1 / (1 + i * .55)]; });
    const height = (x, y) => waves.reduce((h, [a, b, p, k]) => h + k * Math.sin(a * x + b * y + p), 0) / 3;
    const slope = (x, y) => { let m = 0; for (const [a, b] of [[.4, 0], [-.4, 0], [0, .4], [0, -.4]]) m += Math.abs(height(x + a, y + b) - height(x, y)); return m; };
    const steep = Array.from({ length: ROWS }, (_, j) => Array.from({ length: COLS }, (_, i) => slope(i, j)));
    const order = steep.flat().sort((a, b) => a - b), top = order.at(-1), low = order[0];
    const flat = (i, j) => Math.round((97 - 72 * (steep[j][i] - low) / (top - low)) * 10) / 10;
    return { height, flat, slope: (i, j) => Math.round(steep[j][i] * 34) };
  }
  const landing = (flat) => flat >= 80 ? 0 : flat >= 60 ? 1 : 2;   // parcels that roll away

  /** The end of the voyage: numbers, and one sentence that says how it went. */
  function settle(v) {
    const days = Math.round(v.course.days * (1 + (v.burn?.days ?? 0))), fuel = Math.max(0, Math.round(v.course.fuel * 100 - (v.burn?.fuel ?? 0)));
    const lost = (v.burn?.lost ?? 0) + landing(v.flat ?? 100), down = PARCELS - lost, soon = days <= v.ask.days, full = fuel >= v.ask.fuel;
    const said = [soon ? `on time, in ${days} days` : `${days - v.ask.days} days late`, full ? `with ${fuel}% in the tank` : `with the tank at ${fuel}%, less than the port needs`, down === PARCELS ? "and nothing broken" : `and ${lost} ${lost === 1 ? "parcel" : "parcels"} short`];
    return { days, fuel, down, soon, full, good: soon && full && down === PARCELS, text: `The Sparrow came in ${said.join(", ")}.` };
  }

  return { PARCELS, PORTS, ask, TIME, CLOSING, SAFE, LIMIT, rock, pass, cost, burn, COLS, ROWS, ground, landing, settle, random };
})();
if (typeof module !== "undefined") module.exports = VOYAGE;
