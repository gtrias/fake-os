"use strict";
/* The evening without a picture: the clock, the calls, who is where, and the chance. No DOM here; test.js plays it.
   One minute of the evening is one second at the desk. The clock stands still while a card is open. */

const DESK = (() => {
  const { CITY: town, CALLS: list, PEOPLE: crew } = typeof require === "function" ? { ...require("./city.js"), ...require("./calls.js"), ...require("./people.js") } : { CITY, CALLS, PEOPLE };
  const HOME = "exchange", WALK = 30 /* metres a minute */, REST = 22, START = 18 * 60, END = 330, STORM = 178, DEAD = 15;

  /* ---- the figure ---- */
  const SECTOR = Math.sin(2 * Math.PI / 5) / 2;
  const area = (s) => s.reduce((n, v, i) => n + SECTOR * v * s[(i + 1) % 5], 0);
  /* The part of one figure that another covers, sector by sector: both are straight between two spokes. */
  function shared(p, q) {
    let sum = 0;
    for (let i = 0; i < 5; i++) {
      const a = p[i], b = p[(i + 1) % 5], c = q[i], d = q[(i + 1) % 5];
      if (a <= c && b <= d) sum += a * b; else if (c <= a && d <= b) sum += c * d;
      else {
        /* The edges cross: x/a + y/b = 1 and x/c + y/d = 1. The kernel goes from the inner spoke to the crossing to the other inner spoke. */
        const det = 1 / (a * d) - 1 / (b * c), x = (1 / d - 1 / b) / det, y = (1 / a - 1 / c) / det;
        sum += a < c ? a * y + x * d : c * y + x * b;
      }
    }
    return sum * SECTOR;
  }
  const chance = (need, team) => area(need) ? shared(need, team) / area(need) : 1;
  /* A team is as good as the best of them in each skill. The one with the right odd talent lifts every skill by one. */
  function together(ids, fits) { return [0, 1, 2, 3, 4].map((k) => Math.min(5, ids.reduce((n, id) => Math.max(n, crew.find((p) => p.id === id).skill[k]), 0) + (ids.includes(fits) ? 1 : 0))); }
  /* A point of the figure at x, y (one unit is one step of a skill, y down): is it inside? */
  function inside(s, x, y) {
    const w = (Math.atan2(x, -y) / (2 * Math.PI) * 5 + 5) % 5, i = Math.floor(w) % 5, spoke = (k, v) => [Math.sin(k * 2 * Math.PI / 5) * v, -Math.cos(k * 2 * Math.PI / 5) * v], [ax, ay] = spoke(i, s[i]), [bx, by] = spoke(i + 1, s[(i + 1) % 5]);
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= -1e-9;
  }

  function evening(number = 1) {
    /* The first evening is always the same one; later ones mean other things and fall another way. */
    let seed = number * 7919 + 17; const dice = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }; for (let i = 0; i < 5; i++) dice();
    const E = {
      number, t: 0, over: false, quicker: 1, news: [], helped: 0,
      calls: list.map((c) => { const o = number > 1 && c.other && dice() < .5 ? c.other : {}; const d = { ...c, ...o }; return { ...d, texts: { good: d.good, bad: d.bad, miss: d.miss }, good: null, tape: [...d.tape], ease: 0, state: "later", heard: 1, page: 0, reading: null, team: [], left: c.ring }; }),
      crew: crew.map((p) => ({ id: p.id, state: "free", trips: 0, rest: 0 })),
    };
    const call = (id) => E.calls.find((c) => c.id === id), who = (id) => E.crew.find((p) => p.id === id), say = (kind, c, text) => E.news.push({ t: E.t, kind, id: c?.id ?? null, text });
    const need = (c, k = c.reading) => c.read[k].need.map((v) => Math.max(1, Math.min(5, v - (k === c.truth ? c.ease : 0))));

    /* What an earlier answer changed is settled when the telephone rings. */
    function rings(c) {
      for (const [id, how] of Object.entries(c.if ?? {})) { const e = call(id).state === "done" ? how[call(id).good ? "good" : "bad"] : null; if (e) { c.tape[e.line] = e.say; c.ease = e.ease; c.because = id; } }
      c.state = "rings"; say("rings", c, `${town.PLACES[c.place].name} is on the line.`);
    }
    function closes(c, good, text) {
      c.state = "done"; c.good = good; c.end = text; if (good) E.helped += 1;
      if (c.id === "cat" && good) { E.quicker = 1.3; say("news", c, "Mr. Ablett rings back: thirty years of post, and he knows every short cut. Everybody walks quicker tonight."); }
    }

    /* One step of the evening, in minutes. */
    function step(m) {
      if (E.over) return; E.t += m;
      for (const c of E.calls) {
        if (c.state === "later" && E.t >= c.at) rings(c);
        else if (c.state === "rings" && (c.left -= m) <= 0) { c.team = []; closes(c, false, c.texts.miss); c.missed = true; say("missed", c, `${c.title}: nobody came.`); }
        else if (c.state === "walk" && (c.gone += m * WALK * E.quicker) >= c.far) { c.gone = c.far; c.state = "work"; c.busy = 0; }
        else if (c.state === "work" && (c.busy += m) >= c.work) { c.state = "report"; say("report", c, `${c.title}: they ring back. See how it went.`); }
      }
      for (const p of E.crew) {
        if (p.state === "back" && (p.gone += m * WALK * E.quicker) >= p.far) { p.state = "rest"; p.rest = 0; }
        else if (p.state === "rest" && (p.rest += m) >= REST) { p.state = "free"; say("free", null, `${crew.find((x) => x.id === p.id).name} is back at the desk.`); }
      }
      if (E.t >= END || (E.calls.every((c) => c.state === "done") && E.crew.every((p) => p.state !== "back"))) if (!E.calls.some((c) => ["walk", "work", "report", "rings"].includes(c.state))) { E.over = true; say("over", null, "The night shift is over."); }
    }

    return Object.assign(E, {
      call, who, need, step,
      clock: () => { const m = Math.floor(START + E.t); return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; },
      waiting: () => E.calls.filter((c) => c.state === "rings" || c.state === "report"),
      /* Puts somebody on a call or takes them off. Says what stands in the way, or nothing. */
      pick(id, p) {
        const c = call(id), w = who(p); if (c.state !== "rings") return "closed";
        if (c.team.includes(p)) { c.team = c.team.filter((x) => x !== p); w.state = "free"; return ""; }
        if (w.state !== "free") return w.state; if (c.team.length >= c.slots) return "full";
        c.team.push(p); w.state = "slot"; return "";
      },
      clear(id) { const c = call(id); for (const p of c.team) who(p).state = "free"; c.team = []; },
      read(id, k) { call(id).reading = k; },
      odds(id, k = call(id).reading) { const c = call(id); return k === null ? null : chance(need(c, k), together(c.team, c.read[k].fits)); },
      ready: (id) => call(id).team.length > 0 && call(id).reading !== null,
      send(id) {
        const c = call(id); if (!E.ready(id) || c.state !== "rings") return false;
        c.way = town.walk(HOME, c.place); c.far = town.long(c.way); c.gone = 0; c.state = "walk"; c.sent = E.t;
        for (const p of c.team) who(p).state = "out"; say("sent", c, `${c.team.map((p) => crew.find((x) => x.id === p).name).join(" and ")} to ${town.PLACES[c.place].name}.`); return true;
      },
      /* Lightning in the wires, once an evening. If the line burns, the telephone is dead for a while and the clock runs on. */
      storm: () => !E.stormy && E.t >= STORM && !E.over,
      weathered(held) { E.stormy = held ? "held" : "burnt"; say("storm", null, held ? "The line holds. Nobody at the other end has noticed." : `The line burnt out. The telephone was dead for ${DEAD} minutes.`); if (!held) for (let i = 0; i < DEAD; i++) E.step(1); },
      /* The marker falls on a point of what was needed. If the team covers that point, it went well: the chance is the covered share. */
      result(id) {
        const c = call(id); if (c.state !== "report") return c.fell ?? null;
        const want = need(c, c.truth), team = together(c.team, c.read[c.truth].fits), out = () => { for (;;) { const x = dice() * 10 - 5, y = dice() * 10 - 5; if (inside(want, x, y)) return [x, y]; } };
        const hops = [out(), out(), out()], at = out(), good = inside(team, at[0], at[1]);
        c.fell = { want, team, hops, at, good, odds: chance(want, team), read: c.reading === c.truth }; closes(c, good, c.texts[good ? "good" : "bad"]);
        for (const p of c.team) { const w = who(p); w.state = "back"; w.trips += 1; w.way = [...c.way].reverse(); w.far = c.far; w.gone = 0; }
        return c.fell;
      },
    });
  }
  return { evening, chance, area, shared, together, inside, HOME, REST, END, START };
})();
if (typeof module === "object") module.exports = { DESK };
