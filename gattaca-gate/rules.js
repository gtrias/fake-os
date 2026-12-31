"use strict";
/* The rules of STRANDLINE: one day at Corrin Reach, without a page. The visitor is Wren Adair, whose own samples are refused.
   Tobias Lunde has lent his. Times in seconds; where a time was measured on the film the comment says so. */
(function (root) {
  const PEOPLE = {
    tobias: { name: "LUNDE, TOBIAS", id: "SR-0110-4471", index: "9.4117", ok: true, traits: ["BEARD:FULL", "HANDS:STEADY", "EYES:GREY", "VOICE:LOW"] },
    wren: { name: "", id: "SR-1001-2063", index: "3.0249", ok: false, traits: ["WAKES LATE:", "SINGS FLAT:", "COLD HANDS:", "CURLS:"] },
    jonas: { name: "HART, JONAS", id: "SR-0101-8820", index: "9.0261", ok: true, traits: ["EYES:PALE", "HANDS:LARGE"] },
    ada: { name: "OKORO, ADA", id: "SR-1100-3157", index: "9.7734", ok: true, traits: ["HAIR:DARK", "THUMB:STRAIGHT"] },
    mei: { name: "SOLBERG, MEI", id: "SR-0011-6902", index: "8.9408", ok: true, traits: ["EYES:BROWN", "VOICE:HIGH"] },
    rafiq: { name: "SEGAL, RAFIQ", id: "SR-0111-2746", index: "9.3390", ok: true, traits: ["BROWS:FULL", "EARS:LONG"] }
  };
  const PASSING = ["jonas", "ada", "mei", "rafiq"], STATIONS = ["gate", "assay", "desk", "wand", "registry"];
  const FPS = 24;
  /* gate: the hand takes .9 s, the light comes about 2 s after it rests and stays 1 s (measured); the needle in between is a shot of its own, shortened.
     drip 4 s, camera up 1.8 s, arrival of the card 48 frames (measured); the others are ours */
  const TIME = { press: 3.9, drip: 4, analyse: .6 + 1.8 + 48 / FPS, sweep: 2.4, leave: 1.4, read: .8 + 48 / FPS, ask: .5 + 22 / FPS, search: 22 / FPS };
  const LIGHT = 2.9, NEEDLE = [.95, 2.05];
  const TEXT = {
    start: "You plot orbits better than anyone at Corrin Reach. The doors do not ask about that. They taste blood, and yours is below the line. Tobias Lunde is above it, and he has lent you his.",
    gateOk: "Green. The gate has met Tobias Lunde. You are the one who walks in.",
    gateNo: "Red. One drop, one light. It did not ask what you can do. Try the fingertip that Tobias gave you.",
    assay: "The morning sample. Tobias filled a cup last night and wrote his name on it.",
    dripped: "The funnel is full. Now the button.",
    assayOk: "CLEARED. The card shows a man with a beard. The clerk reads the word, looks at you, and writes it down.",
    assayNo: "REFUSED. The card has a number and no name: the registry keeps no names below the line. Rinse, and use the cup from Tobias.",
    desk: "Eleven orbits before lunch, none of them wrong. But your own hairs are between the keys, and an inspector is on this floor.",
    swept: "Clean. A desk with no hairs at all looks odd, though.",
    leftLent: "One grey hair, nicely placed. Tobias has been working hard.",
    leftOwn: "That one is yours. The reader will know.",
    wand: "The inspector finds a hair on the keys and opens the reader.",
    wandOk: "CLEARED. The inspector looks at the reader and not at you. “Good work, Mr Lunde.”",
    wandNo: "REFUSED. The orbits on your screen are still right. Nobody looks at them. Take the hour back, and sweep the desk.",
    registry: "Evening. The archive terminal is free. It had three good words for Tobias today. What does it have for you?",
    end: "REFUSED. The same day, the same desk, the same eleven orbits, none of them wrong. The card has no line for that."
  };
  const fresh = () => ({ at: "gate", sample: "lent", ready: false, busy: null, card: null, light: null, swept: false, hair: "own", says: null, note: TEXT.start, done: [], refusals: 0, over: false });
  const who = (s) => s === "lent" ? "tobias" : "wren", own = (g) => g.sample === "own";
  const uses = (g) => !g.busy && ((g.at === "gate" && !g.ready) || (g.at === "assay" && !g.ready && !g.card) || (g.at === "desk" && g.swept && !g.ready));

  /* the one thing that the big button does now */
  function offer(g) {
    if (g.over) return { id: "again", label: "Start the day again" };
    if (g.at === "gate") return g.ready ? { id: "go", label: "Walk in" } : { id: "press", label: own(g) ? "Press your own finger" : "Press Tobias’s fingertip" };
    if (g.at === "assay") return g.card ? (PEOPLE[g.card].ok ? { id: "go", label: "Go to your desk" } : { id: "rinse", label: "Rinse the funnel" }) : g.ready ? { id: "analyse", label: "Press ANALYSE" } : { id: "drip", label: own(g) ? "Pour in your own sample" : "Pour in Tobias’s sample" };
    if (g.at === "desk") return !g.swept ? { id: "sweep", label: "Sweep your hairs away" } : !g.ready ? { id: "leave", label: own(g) ? "Leave a hair of your own" : "Leave a hair of Tobias’s" } : { id: "go", label: "Let the inspector in" };
    if (g.at === "wand") return g.card ? { id: "go", label: "Stay until evening" } : { id: "read", label: "Watch the reader" };
    return g.card ? { id: "back", label: "Go back one hour" } : { id: "ask", label: "Put in a hair of your own" };
  }
  /* on the desk one can also do too little */
  const other = (g) => g.at === "desk" && !g.busy && !g.ready ? { id: "early", label: "Let the inspector in now" } : null;

  function pick(g, sample) { if (!uses(g) || g.sample === sample) return false; g.sample = sample; return true; }
  function start(g, what) { g.busy = { what, t: 0, all: TIME[what] }; return what; }
  function enter(g, at) { Object.assign(g, { at, ready: false, card: null, light: null, busy: null, sample: "lent" }); g.note = TEXT[at] || TEXT.start; if (at === "desk") { g.swept = false; g.hair = "own"; } return "go"; }
  function act(g, id = offer(g).id) {
    const can = offer(g).id === id || (other(g) || {}).id === id;
    if (g.busy || !can) return "no";
    if (id === "again") { Object.assign(g, fresh()); return "again"; }
    if (id === "early") return enter(g, "wand");
    if (id === "rinse") { Object.assign(g, { card: null, ready: false, sample: "lent", note: TEXT.assay }); return "rinse"; }
    if (id === "back") return enter(g, "desk");
    if (id === "go") { g.done.push(g.at); return enter(g, STATIONS[STATIONS.indexOf(g.at) + 1]); }
    if (id === "press") g.light = null;
    if (id === "ask") g.hair = "own";
    return start(g, id);
  }
  function verdict(g, k, yes, no) { g.card = k; g.says = k; if (!PEOPLE[k].ok) g.refusals++; g.note = TEXT[PEOPLE[k].ok ? yes : no]; }
  function finish(g, what) {
    g.busy = null;
    if (what === "press") { const ok = !own(g); g.light = null; g.ready = ok; g.says = who(g.sample); if (!ok) g.refusals++; g.note = ok ? TEXT.gateOk : TEXT.gateNo; if (!ok) g.sample = "lent"; }
    if (what === "drip") { g.ready = true; g.note = TEXT.dripped; }
    if (what === "analyse") verdict(g, who(g.sample), "assayOk", "assayNo");
    if (what === "sweep") { g.swept = true; g.hair = null; g.note = TEXT.swept; }
    if (what === "leave") { g.hair = g.sample; g.ready = true; g.note = own(g) ? TEXT.leftOwn : TEXT.leftLent; }
    /* a refused hair goes on to the big screen, as in the trailer: reader, search, card */
    if (what === "read") { if (g.hair === "lent") verdict(g, "tobias", "wandOk"); else { g.at = "registry"; start(g, "search"); g.note = TEXT.wand; } }
    if (what === "search") verdict(g, "wren", "", "wandNo");
    if (what === "ask") { verdict(g, "wren", "", "end"); g.over = true; g.done.push("registry"); }
    return what;
  }
  /* returns what ended in this step */
  function tick(g, s) {
    if (!g.busy) return null;
    const b = g.busy; b.t += s;
    if (b.what === "press") g.light = b.t >= LIGHT ? (own(g) ? "red" : "green") : null;
    return b.t >= b.all - 1e-9 ? finish(g, b.what) : null;
  }
  const goal = (g) => g.over ? "The orbits were right. The machine was not." : "Get through one day at Corrin Reach";
  const says = (g) => { const p = PEOPLE[g.says]; return !p ? "Nobody yet" : p.ok ? "Tobias Lunde, cleared" : p.id + ", refused"; };
  const RULES = { PEOPLE, PASSING, STATIONS, TIME, LIGHT, NEEDLE, FPS, TEXT, fresh, offer, other, uses, pick, act, tick, goal, says, who };
  if (typeof module === "object") module.exports = RULES; else root.RULES = RULES;
})(this);
