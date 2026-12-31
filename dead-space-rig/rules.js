"use strict";
/* WICK, the rules: a pack with ten places, four rooms in a row, three parts for one boiler.
   No page here: app.js draws this state, test.js plays it without a browser. */
(function (root) {
  const ROOMS = ["Lock Room", "Supply Corner", "Fan Passage", "Boiler Hall"];
  const KINDS = {
    warm1: { name: "Small warmer", icon: "heat", warm: 25, buy: 60, sell: 40, text: "One flask of slow lime. Gives back one length of the wick." },
    warm2: { name: "Pair of warmers", icon: "heat", warm: 50, buy: 110, sell: 75, text: "Two flasks on one tray. Gives back half of the wick." },
    warm3: { name: "Crate of warmers", icon: "heat", warm: 100, buy: 200, sell: 140, text: "Three flasks in a crate. Fills the whole wick." },
    solder: { name: "Solder bar", icon: "metal", count: 25, buy: 100, sell: 80, text: "Good tin, twenty-five joints. Nothing to solder tonight, but the supply window buys it." },
    hold: { name: "Hold cell", icon: "hold", hold: 50, buy: 90, sell: 60, text: "Fills half of the ring on the shoulder." },
    glass: { name: "Flame glass", icon: "part", part: true, text: "The sight glass of the boiler. It goes in the boiler, and nowhere else." },
    lead: { name: "Spark lead", icon: "part", part: true, buy: 320, text: "Carries the spark to the burner. The boiler does not start without it." },
    belt: { name: "Drive belt", icon: "part", part: true, text: "Turns the feed pump of the boiler." },
    lining: { name: "Second lining", icon: "coat", buy: 500, text: "Five more places in the pack, and a walk costs half the warmth." },
  };
  const PARTS = ["glass", "lead", "belt"], HOME = { glass: 0, lead: 1, belt: 2 }, HOLD_COST = 50, HOLD_TIME = 25;
  const SHOP = ["lead", "lining", "warm1", "warm2", "warm3", "hold", "solder"];

  const fresh = () => ({ at: 0, warm: 50, hold: 50, chits: 180, seals: 1, slots: 10, held: 0, lit: false, walks: 0, used: 0,
    pack: ["warm3", "warm2", "warm2", "warm1", "warm1", "warm1", "warm1", "warm1", "solder", "solder"], safe: [], fitted: [], got: [], journal: ["The hatch is shut behind me. Every pipe in here is white with frost."] });
  const has = (g, k) => g.pack.includes(k), items = (g) => g.pack.filter(Boolean), full = (g) => items(g).length >= g.slots;
  const cost = (g) => (g.slots > 10 ? 6 : 12), yes = (say) => ({ ok: true, say }), no = (say) => ({ ok: false, say });
  const note = (g, s) => { if (!g.journal.includes(s)) g.journal.push(s); };
  function put(g, k) { for (let i = 0; i < g.slots; i++) if (!g.pack[i]) { g.pack[i] = k; return i; } return -1; }

  const wealth = (g) => g.chits + [...items(g), ...g.safe].reduce((n, k) => n + (KINDS[k].sell || 0), 0);
  /* Whoever has nothing left to sell gets the lead for what is in the pocket, so that the shift can always be finished. */
  const price = (g, k) => (k === "lead" && wealth(g) < KINDS.lead.buy ? g.chits : KINDS[k].buy);

  /** What the room asks for now: { id, label, name, kind, room, full } */
  function next(g) {
    if (g.lit) return { id: "again", label: "Start again", name: "Low Tarn is warm", kind: null };
    const left = PARTS.filter((k) => !g.fitted.includes(k)), away = left.find((k) => !has(g, k));
    const target = away ? (g.safe.includes(away) ? 1 : HOME[away]) : 3;
    if (g.at === 3) {
      const k = left.find((p) => has(g, p));
      if (k) return { id: "fit", label: `Fit the ${KINDS[k].name.toLowerCase()}`, name: "Boiler", kind: k };
      if (!left.length) return { id: "light", label: "Light the boiler", name: "Boiler", kind: null };
    }
    for (const k of left) {
      if (has(g, k) || (g.safe.includes(k) ? 1 : HOME[k]) !== g.at) continue;
      if (g.at === 1) return { id: "supply", label: "Use the supply window", name: "Supply window", kind: k };
      if (k === "belt" && !g.held) return g.hold >= HOLD_COST ? { id: "still", label: "Hold the fan still", name: KINDS[k].name, kind: k, why: "The belt hangs behind the blades" } : { id: "charge", label: "Charge the hold ring", name: "Wall charger", kind: "hold" };
      if (full(g)) return { id: "open", label: "Make room in the pack", name: KINDS[k].name, kind: k, full: true };
      return { id: "take", label: "Pick up", name: KINDS[k].name, kind: k };
    }
    const to = g.at + Math.sign(target - g.at); return walkOr(g, to);
  }
  function walkOr(g, to) {
    if (g.warm >= cost(g)) return { id: "walk", to, label: `Walk to the ${ROOMS[to]}`, name: ROOMS[to], kind: null };
    if (items(g).some((k) => KINDS[k].warm)) return { id: "open", label: "Use a warmer", name: "Too cold to walk", kind: "warm1", cold: true };
    return { id: "stamp", label: "Stamp your feet", name: "Too cold to walk", kind: null, cold: true };
  }

  function walk(g, to) {
    if (g.lit) return no("The work is done here."); if (to < 0 || to > 3 || Math.abs(to - g.at) !== 1) return no("No door on that side.");
    if (g.warm < cost(g)) return no("Too cold to walk. Use a warmer from the pack.");
    g.warm -= cost(g); g.at = to; g.held = 0; g.walks++;
    note(g, ["Back at the hatch.", "The supply window still hums. It takes chits, and it buys what I do not need.", "The big fan runs by itself. The belt is right behind it.", "The boiler is as cold as a stone."][to]); return yes(ROOMS[to]);
  }
  function take(g) {
    const n = next(g); if (n.id !== "take") return no(n.full ? "The pack is full. Use something, or drop it." : "Nothing to pick up."); put(g, n.kind); if (!g.got.includes(n.kind)) g.got.push(n.kind);
    note(g, { glass: "Got the flame glass, wrapped in somebody's scarf.", belt: "Got the belt. My fingers did not like it." }[n.kind]); return yes(`${n.name}: in the pack.`);
  }
  function still(g) { if (g.at !== 2) return no("Nothing here to hold still."); if (g.hold < HOLD_COST) return no("The ring is too empty. Charge it at the wall."); g.held = HOLD_TIME; return yes("The fan hangs still. The ring runs down."); }
  function charge(g) { if (g.at !== 2) return no("The charger is in the Fan Passage."); g.hold = 100; return yes("The ring is full."); }
  function stamp(g) { g.warm = Math.min(100, g.warm + 25); return yes("That helps a little."); }
  function fit(g, k) { const i = g.pack.indexOf(k); if (g.at !== 3) return no("It goes in the boiler, in the Boiler Hall."); if (i < 0) return no("Not in the pack."); g.pack[i] = null; g.fitted.push(k); return yes(`${KINDS[k].name}: fitted.`); }
  function light(g) { if (g.at !== 3 || g.fitted.length < 3) return no("The boiler still lacks a part."); g.lit = true; g.warm = 100; note(g, "It caught at the first spark. I can hear the water move."); return yes("The boiler burns."); }
  /** The clock of the hold ring, the only one there is. */
  function tick(g, dt) { if (!g.held) return false; const d = Math.min(dt, g.held); g.held -= d; g.hold = Math.max(0, g.hold - d * HOLD_COST / HOLD_TIME); if (g.held < 1e-6) { g.held = 0; return "turns"; } return true; }

  /* ---- the pack ---- */
  function use(g, i) {
    const k = g.pack[i], K = KINDS[k]; if (!K) return no("This place is empty.");
    if (K.part) return g.at === 3 ? fit(g, k) : no("It goes in the boiler, in the Boiler Hall.");
    if (K.warm) { if (g.warm >= 100) return no("The wick is full already."); g.warm = Math.min(100, g.warm + K.warm); g.pack[i] = null; g.used++; return yes(`Warmth ${g.warm} percent.`); }
    if (K.hold) { if (g.hold >= 100) return no("The ring is full already."); g.hold = Math.min(100, g.hold + K.hold); g.pack[i] = null; return yes(`Hold ${Math.round(g.hold)} percent.`); }
    return no("Nothing to solder here. The supply window buys it.");
  }
  function drop(g, i) { const k = g.pack[i]; if (!k) return no("This place is empty."); if (KINDS[k].part) return no("The boiler needs it. It stays in the pack."); g.pack[i] = null; return yes(`${KINDS[k].name}: left behind.`); }

  /* ---- the supply window: shop, pack, safe ---- */
  function offer(g, k) {
    if (k === "lead" && (has(g, k) || g.safe.includes(k) || g.fitted.includes(k))) return { price: 0, can: false, why: "You have it." }; if (k === "lining" && g.slots > 10) return { price: 0, can: false, why: "You wear it." };
    const p = price(g, k); if (p > g.chits) return { price: p, can: false, why: `${p - g.chits} chits short. Sell something from the pack.` }; if (k !== "lining" && full(g)) return { price: p, can: false, why: "The pack is full. Sell something, or put it in the safe." }; return { price: p, can: true };
  }
  function buy(g, k) { const o = offer(g, k); if (!o.can) return no(o.why); g.chits -= o.price; if (k === "lining") g.slots = 15; else put(g, k); if (KINDS[k].part && !g.got.includes(k)) g.got.push(k); return yes(k === "lining" ? "Second lining: on. The pack has fifteen places." : `${KINDS[k].name}: in the pack.`); }
  function sell(g, k) { const i = g.pack.lastIndexOf(k); if (i < 0) return no("Not in the pack."); if (KINDS[k].part) return no("The boiler needs it. The window does not buy it."); g.pack[i] = null; g.chits += KINDS[k].sell; return yes(`${KINDS[k].name}: sold for ${KINDS[k].sell}.`); }
  function stow(g, k) { const i = g.pack.lastIndexOf(k); if (i < 0) return no("Not in the pack."); g.pack[i] = null; g.safe.push(k); return yes(`${KINDS[k].name}: in the safe.`); }
  function unpack(g, k) { const i = g.safe.lastIndexOf(k); if (i < 0) return no("Not in the safe."); if (full(g)) return no("The pack is full."); g.safe.splice(i, 1); put(g, k); return yes(`${KINDS[k].name}: back in the pack.`); }
  const stacks = (list) => [...new Set(list)].map((k) => ({ k, n: list.filter((x) => x === k).length }));

  const tasks = (g) => [["Pick up the flame glass", g.got.includes("glass")], ["Buy the spark lead", g.got.includes("lead")], ["Take the drive belt", g.got.includes("belt")], ["Light the boiler", g.lit]];
  const task = (g) => (tasks(g).find((t) => !t[1]) || ["Nothing. Sit down for a while."])[0];

  const api = { ROOMS, KINDS, PARTS, SHOP, HOLD_TIME, fresh, items, full, cost, next, walk, take, still, charge, stamp, fit, light, tick, use, drop, offer, buy, sell, stow, unpack, stacks, tasks, task };
  root.RULES = api; if (typeof module === "object") module.exports = api;
})(typeof window === "object" ? window : globalThis);
