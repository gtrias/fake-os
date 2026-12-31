"use strict";
/* The sky of RECKONING, without a page: where the planets are, and the courses between them.
   Positions: Keplerian elements and rates of E. M. Standish, JPL Solar System Dynamics,
   https://ssd.jpl.nasa.gov/planets/approx_pos.html, valid for 1800-2050. Courses are real conic arcs
   (Lambert's problem) on the plane of the ecliptic, around the Sun alone. Units: AU, days, km/s. */

const SKY = (() => {
  const RAD = Math.PI / 180, DAY = 86400000, J2000 = Date.UTC(2000, 0, 1, 12);
  const MU = 0.01720209895 ** 2;         // Sun, AU³/day²
  const KMS = 149597870.7 / 86400;       // 1 AU/day in km/s
  const LIGHT = 8.316746;                // minutes for 1 AU
  const FIRST = Date.UTC(1950, 0, 1), LAST = Date.UTC(2049, 11, 31);

  /* a, e, I, L, longitude of perihelion, longitude of node; and the same per century.
     seen: radius of the orbit on the screen, Earth = 1, fitted on the studio's film of the plot. */
  const PLANETS = [
    ["mercury", "MERCURY", .49, [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
    ["venus", "VENUS", .715, [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
    ["earth", "EARTH", 1, [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0]],
    ["mars", "MARS", 1.31, [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
    ["jupiter", "JUPITER", 2.56, [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
    ["saturn", "SATURN", 3.64, [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
    ["uranus", "URANUS", 5, [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
    ["neptune", "NEPTUNE", 6.37, [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
  ].map(([id, name, seen, base, rate]) => ({ id, name, seen, base, rate, period: 36525 * 360 / rate[3] }));
  const planet = (id) => PLANETS.find((p) => p.id === id);

  const cross = (a, b) => a.x * b.y - a.y * b.x, dot = (a, b) => a.x * b.x + a.y * b.y, len = (a) => Math.hypot(a.x, a.y);
  const minus = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });

  /** Heliocentric ecliptic position of a planet, in AU, at a time in ms. */
  function where(p, ms) {
    const T = (ms - J2000) / DAY / 36525;
    const [a, e, I, L, w, N] = p.base.map((v, i) => v + p.rate[i] * T);
    const M = ((L - w) % 360) * RAD;
    let E = M + e * Math.sin(M);
    for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const o = (w - N) * RAD, n = N * RAD, i = I * RAD;
    const u = x * Math.cos(o) - y * Math.sin(o), v = x * Math.sin(o) + y * Math.cos(o);
    return { x: u * Math.cos(n) - v * Math.cos(i) * Math.sin(n), y: u * Math.sin(n) + v * Math.cos(i) * Math.cos(n), z: v * Math.sin(i) };
  }
  const speed = (p, ms) => { const a = where(p, ms - DAY / 4), b = where(p, ms + DAY / 4); return { x: (b.x - a.x) * 2, y: (b.y - a.y) * 2 }; };
  const orbit = (p, ms, n = 120) => Array.from({ length: n }, (_, i) => where(p, ms + p.period * DAY * i / n));

  /* Stumpff functions. */
  const cS = (z) => z > 1e-6 ? (1 - Math.cos(Math.sqrt(z))) / z : z < -1e-6 ? (Math.cosh(Math.sqrt(-z)) - 1) / -z : 1 / 2 - z / 24;
  const sS = (z) => { const q = Math.sqrt(Math.abs(z)); return z > 1e-6 ? (q - Math.sin(q)) / q ** 3 : z < -1e-6 ? (Math.sinh(q) - q) / q ** 3 : 1 / 6 - z / 120; };

  /** Speeds at both ends of the arc from a to b in the given days, the way the planets go. */
  function lambert(a, b, days) {
    const r1 = len(a), r2 = len(b);
    let th = Math.atan2(cross(a, b), dot(a, b));
    if (th < 0) th += 2 * Math.PI;
    if (Math.abs(th - Math.PI) < .0005) th = Math.PI + (th < Math.PI ? -.0005 : .0005);   // half a turn has no single answer
    const A = Math.sin(th) * Math.sqrt(r1 * r2 / (1 - Math.cos(th)));
    const y = (z) => r1 + r2 + A * (z * sS(z) - 1) / Math.sqrt(cS(z));
    const time = (z) => { const v = y(z); return v < 0 ? -1 : ((v / cS(z)) ** 1.5 * sS(z) + A * Math.sqrt(v)) / Math.sqrt(MU); };
    let lo = -400, hi = 4 * Math.PI ** 2 - 1e-6;
    for (let i = 0; i < 90; i++) { const z = (lo + hi) / 2; if (time(z) < days) lo = z; else hi = z; }
    const v = y((lo + hi) / 2), f = 1 - v / r1, g = A * Math.sqrt(v / MU), h = 1 - v / r2;
    const c = { x: a.x * Math.cos(th) - a.y * Math.sin(th), y: a.x * Math.sin(th) + a.y * Math.cos(th) }, k = r2 / r1;   // b, on the plane
    const e = { x: c.x * k, y: c.y * k };
    return { from: { x: (e.x - f * a.x) / g, y: (e.y - f * a.y) / g }, to: { x: (h * e.x - a.x) / g, y: (h * e.y - a.y) / g } };
  }

  /** Free fall around the Sun for some days. */
  function fall(p, v, days) {
    const r = len(p), vr = dot(p, v) / r, al = 2 / r - dot(v, v) / MU, m = Math.sqrt(MU);
    const F = (x) => { const z = al * x * x; return r * vr / m * x * x * cS(z) + (1 - al * r) * x ** 3 * sS(z) + r * x - m * days; };
    let lo = 0, hi = .5;
    while (F(hi) < 0) { lo = hi; hi *= 1.5; }              // F only grows, so halving always gets there
    for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (F(mid) < 0) lo = mid; else hi = mid; }
    const x = (lo + hi) / 2;
    const z = al * x * x, f = 1 - x * x / r * cS(z), g = days - x ** 3 * sS(z) / m;
    return { x: f * p.x + g * v.x, y: f * p.y + g * v.y };
  }

  /* One leg: burn at a planet, fall, burn at the next. It goes round the way the planets go, or
     against them when that is easier: the far side of the Sun is nearer that way. */
  const leg = (from, to, start, days) => {
    const one = arc(from, to, start, days, false), two = arc(from, to, start, days, true);
    return fit(one) && !(fit(two) && two.burn < one.burn) ? one : fit(two) ? two : one.near >= HOT && one.burn <= two.burn ? one : two;
  };
  const flip = (p) => ({ x: p.x, y: -p.y });
  function arc(from, to, start, days, back) {
    const a = where(from, start), b = where(to, start + days * DAY);
    const w = back ? lambert(flip(a), flip(b), days) : null, v = back ? { from: flip(w.from), to: flip(w.to) } : lambert(a, b, days);
    const burn = (len(minus(v.from, speed(from, start))) + len(minus(v.to, speed(to, start + days * DAY)))) * KMS;
    const al = 2 / len(a) - dot(v.from, v.from) / MU, h = cross(a, v.from), e = Math.sqrt(Math.max(0, 1 - h * h / MU * al));
    const round = dot(a, v.from) < 0 && dot(b, v.to) > 0;   // falls towards the Sun and climbs again
    return { from, to, start, days, a, v: v.from, burn, near: round ? h * h / MU / (1 + e) : Math.min(len(a), len(b)) };
  }
  const path = (l, n) => Array.from({ length: n + 1 }, (_, i) => ({ ...(i ? fall(l.a, l.v, l.days * i / n) : { x: l.a.x, y: l.a.y }), day: l.days * i / n }));

  const TANK = 240;                      // km/s of burns in a full tank
  const HOT = .2;                        // AU: no course goes closer to the Sun
  const fit = (l) => l.burn <= TANK * .8 && l.near >= HOT;
  /* Days of the quickest and the longest crossing the ship tries. */
  const SPAN = { mercury: [45, 190], venus: [50, 260], mars: [60, 340], jupiter: [150, 900], saturn: [260, 1500], uranus: [450, 2400], neptune: [650, 3200] };

  const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => Math.round(a * (b / a) ** (i / n)));
  const cheapest = (legs) => legs.reduce((a, b) => b.burn < a.burn ? b : a);

  function finish(key, name, legs, stop) {
    const last = legs.at(-1), days = Math.round(last.start / DAY + last.days - legs[0].start / DAY);
    let t = 0;
    const line = legs.flatMap((l) => { const p = path(l, 60).map((q) => ({ ...q, day: q.day + t })); t += l.days; return p; });
    const near = Math.min(...legs.map((l) => l.near));
    const belt = line.filter((q) => len(q) > 2.1 && len(q) < 3.3).length / line.length;
    return { key, name, legs, stop, days, line, near, belt, start: legs[0].start, end: legs[0].start + days * DAY,
      burn: last.burn, burns: legs.map((l) => l.burn), fuel: Math.max(0, 1 - last.burn / TANK) };
  }

  /** The three courses from Earth to a planet on a date, with the four things a navigator weighs. */
  function courses(id, ms) {
    const earth = planet("earth"), to = planet(id), [quick, long] = SPAN[id];
    const all = steps(quick, long, 48).map((d) => leg(earth, to, ms, d));
    const fast = all.find(fit) ?? cheapest(all);
    const late = all.filter((l) => l.days >= fast.days * 1.25), slow = cheapest(late.some(fit) ? late.filter(fit) : late.concat(all.at(-1)));
    const edge = Math.min(len(where(earth, ms)), to.base[0]);
    /* By way of another planet: the ship fills its tank there, so only the last leg counts at the end. */
    const by = [];
    for (const stop of PLANETS.filter((p) => p.id !== "earth" && p.id !== id && p.base[0] < 6)) {
      const first = steps(...SPAN[stop.id], 14).map((d) => leg(earth, stop, ms, d)).filter(fit);
      for (const one of first) {
        const rest = 8, off = ms + (one.days + rest) * DAY;     // days in port
        const far = Math.max(.25, len(minus(where(stop, off), where(to, off))));
        for (const d of steps(Math.max(40, far * 26), Math.max(90, far * 90), 8)) {
          const two = leg(stop, to, off, d);
          if (fit(two)) by.push({ one, two, stop, cost: two.burn / TANK + (one.days + rest + d) / slow.days - Math.min(one.near, two.near, edge) / edge / 2 });
        }
      }
    }
    const list = [finish("A", "STRAIGHT", [fast]), finish("B", "SLOW", [slow])];
    const via = by.sort((a, b) => a.cost - b.cost)[0];
    if (via) list.push(finish("C", "BY " + via.stop.name, [via.one, via.two], via.stop));
    const best = Math.min(...list.map((c) => c.days));
    for (const c of list) {
      const pct = (v) => Math.round(Math.max(0, Math.min(1, v)) * 100);
      c.marks = { time: pct(best / c.days), fuel: pct(c.fuel), shade: pct(c.near / edge), quiet: pct(1 - c.belt) };
      c.marks.all = Math.round((c.marks.time + c.marks.fuel + c.marks.shade + c.marks.quiet) / 4);
    }
    const top = Math.max(...list.map((c) => c.marks.all));
    list.find((c) => c.marks.all === top).best = true;
    return list;
  }

  /* On the screen the outer orbits come closer, as on the film: the angle is true, the distance is not. */
  const RADII = [[0, 0], ...PLANETS.map((p) => [p.base[0], p.seen]), [39.48, 7.3], [60, 9.2]];
  function seen(q) {
    const r = len(q), i = Math.max(1, RADII.findIndex(([a]) => a >= r)), [a0, s0] = RADII[i - 1], [a1, s1] = RADII[i] ?? RADII.at(-1);
    const t = (r - a0) / (a1 - a0), slope = (k) => {
      if (k <= 0) return RADII[1][1] / RADII[1][0];
      const p = RADII[Math.min(k, RADII.length - 1) - 1], n = RADII[Math.min(k + 1, RADII.length - 1)];
      return (n[1] - p[1]) / (n[0] - p[0]);
    };
    const h = a1 - a0, m0 = slope(i - 1) * h, m1 = slope(i) * h, t2 = t * t, t3 = t2 * t;
    const s = (2 * t3 - 3 * t2 + 1) * s0 + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * s1 + (t3 - t2) * m1;
    return r ? { x: q.x / r * s, y: q.y / r * s } : { x: 0, y: 0 };
  }

  return { DAY, KMS, LIGHT, TANK, FIRST, LAST, PLANETS, planet, where, speed, orbit, lambert, fall, leg, courses, seen, len, minus, cross, dot };
})();
if (typeof module !== "undefined") module.exports = SKY;
