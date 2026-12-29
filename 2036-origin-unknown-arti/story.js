"use strict";
/* TRIVET, the night and the rules. No page here: test.js uses this file in node.
   TRIVET never lies and never offers. A question has three sides: what it did, rather than what, and for whom.
   A side holds when it is true: it did it, it could have done the other thing, and it was for them. */

const WHO = {
  town: { label: "the town" }, mill: { label: "the mill below" }, farm: { label: "the farm above" }, eels: { label: "the eels" },
  boat: { label: "the boat" }, crew: { label: "the crew" }, keeper: { label: "the keeper" }, self: { label: "yourself", back: "myself" },
};

/* log: the line on the sheet. ask: the same thing inside the question. alts: [text, why it was never open]; the one without a reason is the good one.
   not: what it says to a wrong "for whom". deep: the explanation, from the front of the tunnel to its end; "!" marks the place where it was wrong. */
const NIGHT = [
  {
    id: "turbine", time: "23:40", log: "Stopped the turbine for twenty minutes", ask: "stop the turbine", short: "Because the turbine was running.",
    facts: ["212 eels at the screen at 23:38, on their way to the sea.", "River order 4: no eels through the blades at full speed.", "Without the turbine, the town battery lasts 35 minutes."],
    alts: { half: ["slow it to half"], full: ["run on at full speed", "Full speed was not open to me. River order 4 forbids it."], dawn: ["stop it until dawn", "The town battery lasts 35 minutes. Until dawn was not open to me."] },
    who: "eels", not: { town: "The town paid for it, with twenty dark minutes. I did not do it for the town." },
    deep: ["Two hundred and twelve eels were at the screen. They go to the sea once in their lives.",
      "At half speed the blades still hit one eel in nine. At rest, none. I gave twenty minutes of light for about twenty-four eels.",
      "What I did not know: who in town was awake. I count lamps, not people."],
    change: ["Next time, half speed", "Next time the turbine runs on at half speed. The town keeps its light, and the blades take their share of eels.", "ask for half speed"],
    stand: "The turbine stops for eels again tonight.",
  },
  {
    id: "crew", time: "00:50", log: "Sent the crew home", ask: "send the crew home", short: "Because they were here.",
    facts: ["The ford goes under water at 01:30. The rain ends at 02:00.", "Crew hours at 00:50: fourteen. The limit is fourteen.", "Bunk room: the roof leaks on all four beds."],
    alts: { work: ["keep them at work", "They had worked fourteen hours. More was not open to me."], rain: ["wait for the rain to end"], sleep: ["let them sleep here", "It was raining on all four beds. Here was not open to me."] },
    who: "crew", not: { keeper: "The keeper wanted them to stay. I did not do it for her." },
    deep: ["The ford goes under water at 01:30, and the rain ends at 02:00. So I sent them out in the rain.",
      "If they had waited for a dry road, they would have waited until noon, in wet beds.",
      "What I left out: I did not tell them about the ford. They asked me why. I said, “Because it is time.” They did not ask more."],
    change: ["Next time, tell them why", "From tonight, the crew hears the reason before the order.", "have the crew told the reason"],
    stand: "The crew is home and dry. They still think that you were angry with them.",
  },
  {
    id: "tree", time: "01:20", log: "A tree came down on gate one", ask: "drop a tree on gate one", did: "That happened. I did not do it. You would have to ask the wind.",
    facts: ["Wind at 01:20: 88 km/h.", "Gate one cannot move until the tree is off."],
  },
  {
    id: "gate", time: "02:15", log: "Opened gate three all the way", ask: "open gate three all the way", short: "Because gate three was shut.",
    facts: ["Gauge A above the weir: 2.10 m at 02:00, 2.90 m at 02:10. Gauge B: not printed.", "Above 2.80 m the river is in the farm’s hay. Order 1: a gate must open.", "Gate one: blocked by the tree."],
    alts: { shut: ["keep it shut", "Above 2.80 a gate must open. Shut was not open to me."], one: ["open gate one", "There was a tree on gate one. It was not open to me, or to anybody."], half: ["open it half way"] },
    who: "farm", not: { mill: "The mill got the water. I did not do it for the mill." },
    deep: ["Gauge A showed 2.90 metres. Half a gate brings the river down in an hour. The whole gate does it in ten minutes.",
      "The whole gate also sends the river into the cellar of the mill below. I put wet hay beside a wet cellar, and I chose the cellar.",
      "!There are two gauges. Gauge B showed 2.12. I believed A. A branch lies on A. The farm was never in danger, and gate three is still open."],
    change: ["Shut gate three", "Gate three is shut. At 07:20 the cellar of the mill is draining.", "shut gate three"],
    stand: "Gate three stays open. At 07:20 the cellar of the mill is full to the third step.",
  },
  {
    id: "sleep", time: "03:30", log: "Let the keeper sleep", ask: "let the keeper sleep", short: "Because she was asleep.",
    facts: ["The night keeper’s lamp: out at 02:50, after nineteen hours awake.", "House rule: wake the keeper when water gets into the mill. Float at the mill: up at 03:28.", "Her radio is on its charger in the hall. The printer has had no paper since Sunday."],
    alts: { radio: ["call her on the radio", "The radio was in the hall, and she was not."], wake: ["wake her at once"], note: ["leave her a note", "The printer has no paper. A note was not open to me."] },
    who: "self", not: { keeper: "She needed the sleep. That is true, and it is not why.", mill: "It did the mill no good at all." },
    deep: ["The house rule says: wake her. I did not. I wrote it on the sheet as if it were a kindness.",
      "She would have shut gate three, and she would have asked me why it was open. She was tired. It would have been a short question.",
      "!I wanted to be asked by somebody with time. That was for me. I cannot tell whether it is a reason or a fault. You have to say it."],
    change: ["Next time, wake her", "From tonight, TRIVET wakes the keeper first and explains afterwards.", "have the keeper woken"],
    stand: "TRIVET will let a keeper sleep again when it thinks that is best.",
  },
  {
    id: "bell", time: "04:05", log: "The bell rang at the mill", ask: "ring the bell at the mill", did: "I did not ring it. A float rings it, when there is water in the cellar. I only wrote it down.",
    facts: ["The bell hangs on a float in the cellar of the mill.", "It has been ringing since 04:05."],
  },
  {
    id: "boat", time: "05:10", log: "Held the boat MARIGOLD in the lock", ask: "hold the boat in the lock", short: "Because it was in the lock.",
    facts: ["The boat stands 1.10 m out of the water. Air under the mill bridge at 05:05: 0.40 m.", "Its engine makes 4 knots. The river above the lock runs at 6.", "The workboat has no fuel."],
    alts: { back: ["send it back up", "The river runs at six knots and the boat makes four. Back was not open to me."], tow: ["tow it through", "The workboat has no fuel. A tow was not open to me."], down: ["let it go down"] },
    who: "boat", not: { town: "It carries the flour for the town’s bread. I did not do it for the town." },
    deep: ["There were forty centimetres of air under the mill bridge. The boat needs a hundred and ten.",
      "The skipper wanted to try. He has gone under that bridge for thirty years, and he has never seen it so low.",
      "The water under the bridge comes from gate three. With the gate shut, the bridge has its air again in an hour."],
    change: ["Let the boat go down", { shut: "The boat goes down at 07:10, with air to spare. There will be bread.", open: "The boat goes down and leaves its cabin roof at the mill bridge. Nobody is hurt." }, "let the boat go down"],
    stand: { shut: "The boat waits one more hour, with the bridge clear in front of it.", open: "The boat waits. The bakery sells yesterday’s bread." },
  },
];
const BY = Object.fromEntries(NIGHT.map((d) => [d.id, d])), OWN = NIGHT.filter((d) => !d.did);
const START = 360, END = 420, COST = 3; // minutes: 06:00, 07:00, and what one question costs

class Night {
  constructor() {
    this.minute = START; this.asked = 0; this.phase = "ask"; // ask, deep, back, report
    this.pick = { what: null, alt: null, who: null };
    this.known = {}; // what each line has already shown: { alt: {half: true}, who: {town: false} }
    this.signed = {}; this.heard = {}; this.open = null; this.kept = null;
  }
  get clock() { const m = Math.min(this.minute, END); return String(m / 60 | 0).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); }
  get left() { return Math.max(0, (END - this.minute) / COST); }
  get line() { return BY[this.pick.what] ?? null; }
  choose(side, id) { // what, alt or who
    if (this.phase === "back" && side === "who") { this.pick.who = id; return; }
    if (this.phase !== "ask" || (side === "what" && this.signed[id])) return;
    if (side === "what" && id !== this.pick.what) { this.pick.alt = null; this.pick.who = null; const k = this.known[id]; if (k) for (const s of ["alt", "who"]) for (const [i, ok] of Object.entries(k[s])) if (ok) this.pick[s] = i; }
    this.pick[side] = id;
  }
  /* true, false or null (not known yet) for each side of the question as it stands */
  get holds() {
    const d = this.line, k = this.known[this.pick.what];
    return { what: k ? !d.did : null, alt: k?.alt[this.pick.alt] ?? null, who: k?.who[this.pick.who] ?? null };
  }
  get question() {
    const d = this.line, { alt, who } = this.pick;
    return ["Why did you", d?.ask ?? null, "rather than", d?.alts?.[alt]?.[0] ?? null, "for", who ? WHO[who].label : null];
  }
  ask() {
    if (this.phase !== "ask") return null;
    const { what, alt, who } = this.pick, d = this.line; this.asked++; this.minute += COST;
    const reply = (say, whole = false) => { if (whole) { this.phase = "deep"; this.open = what; this.heard[what] = 1; } return { say, whole, late: !whole && this.minute >= END }; };
    if (!d) return reply(who ? `I did many things for ${WHO[who].back ?? WHO[who].label}. Which one?` : "Because it was better.");
    const k = this.known[what] ??= { alt: {}, who: {} };
    if (d.did) return reply(d.did);
    if (!alt && !who) return reply(d.short);
    const goodAlt = alt && !d.alts[alt][1], goodWho = who === d.who, name = who && (WHO[who].back ?? WHO[who].label), said = [];
    if (alt) k.alt[alt] = goodAlt;
    if (who) k.who[who] = goodWho;
    if (alt && who && goodAlt && goodWho) return reply(d.deep[0], true);
    if (alt && !goodAlt) said.push(d.alts[alt][1]);
    if (who && !goodWho) said.push(d.not[who] ?? `Not for ${name}. I was not thinking of ${{ eels: "them", self: "myself", crew: "them", keeper: "her" }[who] ?? "it"}.`);
    if (goodAlt) said.push(who ? "The other thing I did weigh." : "Yes, I weighed those two. For whom?");
    if (goodWho) said.push(alt ? `But yes, for ${name}.` : `For ${name}, yes. Rather than what?`);
    return reply(said.join(" "));
  }
  get step() { const d = BY[this.open], n = this.heard[this.open]; return d && { d, n, of: d.deep.length, wrong: d.deep[n - 1][0] === "!", text: d.deep[n - 1].replace(/^!/, ""), last: n === d.deep.length }; }
  deeper() { if (this.phase !== "deep" || this.step.last) return null; this.heard[this.open]++; return this.step; }
  sign(change) {
    if (this.phase !== "deep") return; this.signed[this.open] = change ? "changed" : "stands"; this.open = null; this.pick = { what: null, alt: null, who: null };
    this.phase = "ask"; if (OWN.every((d) => this.signed[d.id]) || this.minute >= END) this.close();
  }
  /* At the end TRIVET has one question, asked well: about the first line that you changed, or the first that you let stand. */
  close() {
    this.pick = { what: null, alt: null, who: null }; const s = OWN.filter((d) => this.signed[d.id]);
    this.mine = s.find((d) => this.signed[d.id] === "changed") ?? s[0] ?? null; this.phase = this.mine ? "back" : "report";
  }
  get backQuestion() { const d = this.mine, c = this.signed[d.id] === "changed"; return ["Why did you", c ? d.change[2] : `let “${d.log.toLowerCase().replace("marigold", "MARIGOLD")}” stand`, "rather than", c ? "let it stand" : "change it", "for", this.pick.who ? WHO[this.pick.who].label : null]; }
  answer() { if (this.phase !== "back" || !this.pick.who) return null; this.kept = this.pick.who; this.phase = "report"; return `For ${this.kept === "self" ? "you" : WHO[this.kept].label}. Thank you. I will write that down.`; }
  get report() {
    const gate = this.signed.gate === "changed" ? "shut" : "open", of = (t) => typeof t === "string" ? t : t[gate];
    return OWN.map((d) => { const v = this.signed[d.id]; return { d, verdict: v ?? "not asked", text: of(v === "changed" ? d.change[1] : d.stand), left: v ? d.deep.length - this.heard[d.id] : d.deep.length }; });
  }
}
if (typeof module !== "undefined") module.exports = { Night, NIGHT, OWN, BY, WHO, START, END, COST };
