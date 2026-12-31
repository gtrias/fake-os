/* FOOTPATH — the rules: what is carried and where, how it swings, the route, the walk with its decisions, and the
   report. No DOM here, and nothing left to chance: the same route with the same load gives the same walk. */
"use strict";

const TRIP = ((R, T) => {
  const MOST = 45;                                   // kg one can carry
  const TALL = { S: 1, M: 1.6, L: 2.3 };             // height of a thing on the back
  const thing = (id) => T.things[id];
  const sum = (ids) => ids.reduce((a, id) => a + thing(id).kg, 0);

  /* ---- the load: { back: [bottom … top], left: [], right: [], hands: [], shelf: [] } ---- */
  function shelf(errand) {
    return { back: [], left: [], right: [], hands: [], shelf: [...errand.must, ...errand.extra, ...T.tools] };
  }
  const where = (load, id) => T.slots.find((s) => load[s.id].includes(id)).id;
  const carried = (load) => [...load.back, ...load.left, ...load.right, ...load.hands];
  const has = (load, id) => !load.shelf.includes(id);
  /* Why a thing cannot go somewhere, or "". */
  function refuse(load, id, slot) {
    const t = thing(id), now = where(load, id);
    if (slot === "shelf" || slot === now) return "";
    if (now === "shelf" && sum(carried(load)) + t.kg > MOST) return `More than ${MOST} kg`;
    if ((slot === "left" || slot === "right") && t.size !== "S") return "Too big for the side";
    if ((slot === "left" || slot === "right") && load[slot].length >= 2) return "The side is full";
    if (slot === "hands" && load.hands.length) return "The hands are full";
    if (slot === "back" && load.back.length >= 6) return "The back is full";
    return "";
  }
  function put(load, id, slot) {
    if (refuse(load, id, slot)) return false;
    const now = where(load, id);
    if (now === slot) return false;
    load[now].splice(load[now].indexOf(id), 1);
    if (slot === "shelf") { load.shelf.push(id); const all = [...Object.keys(T.things)]; load.shelf.sort((a, b) => all.indexOf(a) - all.indexOf(b)); } else load[slot].push(id);
    return true;
  }
  /* A thing on the back goes one place up (1) or down (-1). */
  function lift(load, id, by) {
    const i = load.back.indexOf(id), j = i + by;
    if (i < 0 || j < 0 || j >= load.back.length) return false;
    [load.back[i], load.back[j]] = [load.back[j], load.back[i]];
    return true;
  }
  /* Heavy things low, frail ones on top or in the hands, small ones shared between the sides. */
  function arrange(load) {
    const ids = carried(load).sort((a, b) => thing(b).kg - thing(a).kg);
    Object.assign(load, { back: [], left: [], right: [], hands: [] });
    const level = ids.find((id) => thing(id).level) || ids.find((id) => thing(id).frail && thing(id).size !== "S");
    for (const id of ids) {
      const light = sum(load.left) <= sum(load.right) ? "left" : "right";
      if (id === level) load.hands.push(id);
      else if (thing(id).size === "S" && !thing(id).frail && load[light].length < 2) load[light].push(id);
      else load.back.push(id);
    }
    load.back.sort((a, b) => !!thing(a).frail - !!thing(b).frail || thing(b).kg - thing(a).kg);
  }

  function weigh(load) {
    const ids = carried(load), kg = sum(ids), back = sum(load.back), lean = sum(load.right) - sum(load.left);
    let y = 0, moment = 0, crushed = [];
    load.back.forEach((id, i) => {
      const t = thing(id), above = sum(load.back.slice(i + 1));
      moment += t.kg * (y + TALL[t.size] / 2); y += TALL[t.size];
      if (t.frail && above > 2) crushed.push({ id, kg: above });
    });
    const middle = back ? moment / back : 0;
    const sway = Math.round(R.clamp(7 * Math.abs(lean) + 16 * Math.max(0, middle - 1.1) * Math.min(1, back / 14) + 5 * Math.max(0, y - 5) + 14 * (kg / MOST) + (load.hands.length ? 4 : 0), 0, 100));
    const tipping = ids.filter((id) => thing(id).level && where(load, id) !== "hands");
    return { kg, share: kg / MOST, lean, middle, sway, crushed, tipping, count: ids.length, word: sway < 26 ? "steady" : sway < 52 ? "swings" : "tips over" };
  }

  /* ---- the route: a list of points; the first is the house, the last may be the destination ---- */
  function route(relief, points, load) {
    const share = weigh(load).share, legs = [];
    for (let i = 1; i < points.length; i++) legs.push(R.leg(relief, points[i - 1], points[i], share));
    const all = { legs, samples: legs.flatMap((l) => l.samples), d: 0, up: 0, down: 0, min: 0, breath: 0, hard: 0, water: 0, steep: 0 };
    for (const l of legs) { for (const k of ["d", "up", "down", "min", "breath", "hard"]) all[k] += l[k]; all.water = Math.max(all.water, l.water); all.steep = Math.max(all.steep, l.steep); }
    return all;
  }

  /* Where the walk stops for a decision: at most two streams, two steep places, one gust and one cairn. */
  function ahead(relief, samples) {
    const found = [], runs = (test, gap) => {
      const out = []; let run = null, quiet = 0;
      samples.forEach((s, i) => { if (test(s)) { if (!run) out.push(run = { i, end: i }); run.end = i; quiet = 0; } else if (run && ++quiet > gap) run = null; });
      return out;
    };
    const wet = runs((s) => s.depth > .3, 5).map((r) => ({ kind: "ford", i: r.i, end: r.end, deep: Math.max(...samples.slice(r.i, r.end + 1).map((s) => s.depth)) }));
    found.push(...wet.sort((a, b) => b.deep - a.deep).slice(0, 2));
    const steep = runs((s) => Math.abs(s.slope) > .42 && s.depth < .3, 2).map((r) => {
      r.end = Math.min(r.end, r.i + 10); // a long face is taken in parts
      const part = samples.slice(r.i, r.end + 1), length = part.reduce((a, s) => a + s.d, 0), worst = part.reduce((a, s) => (Math.abs(s.slope) > Math.abs(a.slope) ? s : a));
      return { kind: "climb", i: r.i, end: r.end, length, steep: Math.abs(worst.slope), fall: worst.slope < 0 };
    }).filter((e) => e.length > 14 && e.i > 5 && e.i < samples.length - 6 && !found.some((f) => Math.abs(f.i - e.i) < 6));
    found.push(...steep.sort((a, b) => b.steep * b.length - a.steep * a.length).slice(0, 2));
    let crest = 0;
    samples.forEach((s, i) => { if (i > 5 && i < samples.length - 5 && s.z > samples[crest].z) crest = i; });
    crest ||= samples.length >> 1;
    while (found.some((f) => Math.abs(f.i - crest) < 4) && crest < samples.length - 3) crest++;
    found.push({ kind: "gust", i: crest, end: crest });
    for (const c of T.cairns) {
      let best = -1, near = 75;
      samples.forEach((s, i) => { const d = Math.hypot(s.x - c.x, s.y - c.y); if (d < near) { near = d; best = i; } });
      if (best >= 0) { found.push({ kind: "cairn", i: best, end: best, id: c.id }); break; }
    }
    return found.sort((a, b) => a.i - b.i);
  }

  function start(relief, errand, load, points, light) {
    const plan = route(relief, points, load), w = weigh(load);
    return {
      errand, load, w, light, plan, samples: plan.samples, events: ahead(relief, plan.samples),
      i: 0, part: 0, d: 0, min: 0, breath: 100, whole: 100, event: null, log: [], stones: 0, rested: 0, done: false, from: { x: points[0][0], y: points[0][1] }, pos: [...points[0]], turn: 0,
    };
  }

  /* What each answer costs: minutes, breath, and how much of the load stays whole. */
  function options(trip, e) {
    const { w, load } = trip, swing = .5 + w.sway / 45, heavy = .6 + w.share, frail = carried(load).some((id) => thing(id).frail) ? 1 : .35;
    const o = (id, min, breath, harm, tool) => ({ id, min: Math.round(min), breath: Math.round(breath), harm: Math.round(harm), tool: tool && !has(load, tool) ? tool : null });
    switch (e.kind) {
      case "ford": {
        const dry = has(load, "waders") ? .4 : 1;
        return [o("wade", 2, (7 + 15 * e.deep) * heavy * dry, e.deep * 11 * swing * frail * (dry < 1 ? .25 : 1)), o("shallows", 7, 7 * heavy, 2 * frail), o("span", 3, 3, 0, "ladder")];
      }
      case "climb": {
        const k = e.steep * Math.min(1.6, e.length / 40 + .5);
        return [o("straight", 1, 13 * k * heavy, (e.fall ? 13 : 9) * k * swing * frail), o("zigzag", 5, 9 * k * heavy, 2 * k * swing * frail), e.length < 45 ? o("steps", 3, 4, 0, "ladder") : o("rope", 3, 5 * heavy, 0, "rope")];
      }
      case "gust": return [o("grip", 0, 7 * heavy, 1.5 * swing * frail), o("kneel", 4, 0, 0), o("walk", 0, 1, 6 * swing * frail)];
      case "cairn": return [o("stone", 1, 0, 0), o("pass", 0, 0, 0)];
      default: return [o("rest", 10, -45, 0), o("on", 0, 0, 5 * swing * frail)];
    }
  }
  function answer(trip, id) {
    const e = trip.event, o = e && options(trip, e).find((x) => x.id === id);
    if (!o || o.tool) return false;
    trip.min += o.min; trip.breath = R.clamp(trip.breath - o.breath, 0, 100); trip.whole = R.clamp(trip.whole - o.harm, 5, 100);
    if (id === "stone") trip.stones++;
    if (e.kind === "tired") trip.rested = trip.i;
    trip.log.push({ kind: e.kind, id, i: trip.i }); e.done = true; e.quick = ["span", "rope", "steps", "shallows", "wade"].includes(id);
    trip.event = null;
    return true;
  }

  /* Go on for some metres, or until something asks for a decision. */
  function walk(trip, metres) {
    const { samples, w } = trip;
    while (metres > 0 && !trip.event && !trip.done) {
      const s = samples[trip.i], left = s.d - trip.part, go = Math.min(left, metres), k = go / s.d;
      if (!trip.part) {
        const e = trip.events.find((x) => !x.done && x.i <= trip.i);
        if (e) { trip.event = e; break; }
        if (trip.breath < 22 && trip.i - trip.rested > 12) { trip.event = { kind: "tired", i: trip.i, end: trip.i }; break; }
      }
      const eased = trip.events.some((x) => x.done && x.quick && trip.i >= x.i && trip.i <= x.end); // paid with the answer
      trip.min += eased ? k * s.d / 70 : k * s.min * (trip.breath < 10 ? 1.6 : 1);
      trip.breath = R.clamp(trip.breath - (eased ? 0 : k * s.breath), 0, 100);
      const rough = R.hard(s), frail = carried(trip.load).some((id) => thing(id).frail) ? 1 : .4;
      trip.whole = R.clamp(trip.whole - go * ((eased ? 0 : rough * .004 * (1 + w.sway / 30)) + w.crushed.length * .02 + w.tipping.length * .022) * frail, 5, 100);
      trip.part += go; trip.d += go; metres -= go;
      const u = trip.part / s.d, from = trip.i ? samples[trip.i - 1] : trip.from;
      trip.pos = [R.mix(from.x, s.x, u), R.mix(from.y, s.y, u)]; trip.turn = Math.atan2(s.y - from.y, s.x - from.x);
      if (trip.part >= s.d - 1e-6) { trip.part = 0; trip.i++; if (trip.i >= samples.length) trip.done = true; }
    }
    return trip;
  }

  /* ---- the report: only thanks, never a fine ---- */
  function report(trip) {
    const { errand, load } = trip, must = errand.must.filter((id) => has(load, id)), extra = errand.extra.filter((id) => has(load, id));
    const whole = Math.round(trip.whole), min = Math.round(trip.min), spare = R.clamp(1 - min / trip.light, 0, 1), goods = sum([...must, ...extra]);
    const rows = [
      { name: "Handed over", value: "", n: 20 },
      { name: "Pieces asked for", value: `${must.length}/${errand.must.length}`, n: 8 * must.length, good: must.length === errand.must.length },
      { name: "Load still whole", value: `${whole}%`, n: Math.round(whole * .4), good: whole >= 90 },
      { name: `Time, light until ${trip.light} min`, value: `${min} min`, n: Math.round(10 + 30 * spare), good: min <= trip.light },
    ];
    if (extra.length) rows.push({ name: extra.length > 1 ? "Two things nobody asked for" : `Not asked for: ${thing(extra[0]).name}`, value: `×${extra.length}`, n: 12 * extra.length, good: true, more: true });
    const n = rows.reduce((a, r) => a + r.n, 0);
    const score = Math.round(.6 * whole + 25 * R.clamp(.35 + spare * 1.6, min > trip.light ? 0 : .35, 1) + 7.5 * extra.length);
    return {
      errand, rows, n, score: Math.min(100, score), seal: T.seals.find(([s]) => score >= s)[1], whole, min, late: min > trip.light, metres: Math.round(trip.d), up: Math.round(trip.plan.up), kg: goods, pieces: must.length + extra.length, given: trip.stones,
      points: { care: whole >= 92 ? 3 : whole >= 75 ? 2 : 1, pace: spare > .3 ? 3 : spare > 0 ? 2 : 1, load: goods >= 20 ? 3 : goods >= 12 ? 2 : 1, way: trip.d > 1100 || trip.plan.up > 170 ? 3 : trip.d > 700 ? 2 : 1 },
    };
  }

  return { MOST, TALL, sum, shelf, where, carried, has, refuse, put, lift, arrange, weigh, route, ahead, start, options, answer, walk, report };
})(typeof RELIEF !== "undefined" ? RELIEF : require("./relief.js"), typeof TEXTS !== "undefined" ? TEXTS : require("./texts.js"));
if (typeof module !== "undefined") module.exports = TRIP;
