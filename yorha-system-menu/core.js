"use strict";
/* SARGIT: the machine that is looked after, without a page. Chips and their budget, stores, archive, duties. */
(function (root) {
  const KINDS = ["system", "stitch", "hem", "help", "part"];
  const KIND_NAMES = { system: "System", stitch: "Stitch", hem: "Hem", help: "Help", part: "Part" };
  const CHIPS = [
    { id: "op", name: "Operating thread", size: 2, kind: "system", text: "Everything else hangs from this. Do not take it out." },
    { id: "gauge", name: "Hold gauge", size: 2, kind: "system", text: "Shows on the display how much hold is left." },
    { id: "map", name: "Small map", size: 3, kind: "system", text: "Shows the terrace in the corner of the display." },
    { id: "wind", name: "Wind meter", size: 2, kind: "system", text: "Draws the wind at the top of the display." },
    { id: "quick", name: "Quick hand", size: 6, kind: "stitch", text: "Stitches 25% faster in a knot." },
    { id: "quick2", name: "Quick hand +1", size: 11, kind: "stitch", text: "Stitches 50% faster in a knot." },
    { id: "unpick", name: "Unpicker", size: 8, kind: "stitch", text: "Stitches weigh 30% more in a knot." },
    { id: "hem", name: "Thick hem", size: 6, kind: "hem", text: "A hit costs 15 hold instead of 20." },
    { id: "hem2", name: "Thick hem +1", size: 10, kind: "hem", text: "A hit costs 10 hold instead of 20." },
    { id: "seam", name: "Narrow seam", size: 7, kind: "hem", text: "Makes a smaller target in a knot." },
    { id: "wick", name: "Long wick", size: 5, kind: "help", text: "15 more seconds on the clock of a knot." },
    { id: "calm", name: "Slow weather", size: 9, kind: "help", text: "What a knot throws flies 15% slower." },
    { id: "rest", name: "Short rest", size: 4, kind: "help", text: "Gives back 20 hold after each knot." },
    { id: "sight", name: "Sight", size: 9, kind: "part", text: "Tack can see the orchard again." },
    { id: "voice", name: "Voice", size: 8, kind: "part", text: "Tack can answer when you talk." },
    { id: "memory", name: "Memory", size: 12, kind: "part", text: "Tack knows again why it held the pole." },
  ];
  const PARTS = ["sight", "voice", "memory"];
  const PART_NAMES = { sight: "Sight", voice: "Voice", memory: "Memory" };
  const SHELF = 48, REEL = 16;

  const ITEMS = [
    { id: "wax", name: "Waxed thread", held: 3, max: 9, use: "hold", text: "Beeswax and patience. Gives back 40 hold." },
    { id: "spool", name: "Full spool", held: 1, max: 3, use: "full", text: "A whole evening of quiet work. Gives back all the hold." },
    { id: "reel", name: "Empty reel", held: 1, max: 1, use: "shelf", text: "Something to wind more on. Opens 16 more places for chips." },
    { id: "clip", name: "Net clip", held: 21, max: 99, text: "It holds one corner of one square. The net has 9,400 squares." },
    { id: "bent", name: "Bent needle", held: 6, max: 99, text: "Too bent to sew with. Tack has not thrown one away." },
    { id: "button", name: "Blue button", held: 1, max: 1, text: "From a coat. Nobody here has a coat." },
    { id: "glass", name: "Green glass", held: 2, max: 9, text: "The hail broke the frames. These two pieces fit together." },
    { id: "glove", name: "Left glove", held: 1, max: 1, text: "A person’s glove, darned at the thumb. The darning is very good." },
    { id: "jar", name: "Pear jam", held: 1, max: 1, text: "The label says: for the machine, to look at." },
    { id: "key", name: "Gate key", held: 1, max: 1, text: "The gate has not been locked for three years." },
  ];

  const TOOLS = [
    { id: "needle", name: "Darning needle", every: 1, weight: 1, fan: 1, text: "One straight stitch after another. It was the first thing Tack was given.", note: "Quick and straight" },
    { id: "shears", name: "Shears", every: 1.1, weight: .62, fan: 2, text: "They cut two lines at once, a little apart. Good for whatever moves.", note: "Two lines, lighter" },
    { id: "awl", name: "Awl", every: 2.1, weight: 2.3, fan: 1, text: "Made for leather. It is slow, and it goes right in.", note: "Slow and heavy" },
  ];

  const ARCHIVE = [
    { group: "Work log" },
    { id: "last", name: "The last day", art: "pole", text: ["Day 1,204. Hail from the west, large. The net broke in five places before noon.", "The middle pole began to lean. I held it. I held it for nine hours.", "Lightning found the pole at 21:40. After that I could not see, and could not speak, and did not remember why I was holding it.", "I did not let go."] },
    { id: "knots", name: "How to undo a knot", art: "knot", text: ["Nell showed me with wool. Never pull. Go round it, find the middle, and put small stitches there until it gives.", "The dark dots hurt, and nothing stops them. The orange ones stop at one stitch of mine.", "On easy mending there is no clock, everything flies slowly, and my hand stitches by itself."] },
    { id: "room", name: "What fits", art: "tack", text: ["I have room for so much and no more. Each chip takes its own length of the column. When a part comes back, something else has to leave.", "Nell says that people are the same.", "The first chip is the operating thread. Without it there is nobody here to put it back."] },
    { group: "From Nell" },
    { id: "go", name: "Before I go", art: "gate", text: ["Tack: I am going down to the coast until my sister is well. The pears are yours to look after. Keep the net up.", "There is jam on the shelf. I know. It is to look at.", "See you at the picking. Nell"] },
    { id: "pay", name: "Your wages", art: "reel", text: ["You asked what a machine would do with wages. I thought about it all week.", "So I pay you in thread, one reel a month, blue when I can find it. Do not save it. Thread that is saved goes brittle. Nell"] },
    { group: "Kept apart" },
    { id: "saw", name: "What it saw", art: "fox", needs: "sight", text: ["Three springs of blossom. A fox with one white foot, every night but two. The road, empty, 1,204 times.", "I looked at the road more often than at the trees. The log does not say why."] },
    { id: "said", name: "What it said", art: "tack", needs: "voice", text: ["I talk to the trees while I work. The log has 8,112 sentences. Most of them are: good morning, hold still, nearly done.", "One is different. On day 400 I said: she is late."] },
    { id: "kept", name: "What it kept", art: "tree", needs: "memory", text: ["There are nine rows of pears, and one small tree beside the middle pole. It has never given fruit.", "Nell planted it on the day she switched me on. She said: that one is yours, it is the same age as you.", "So that is what I was holding the pole for."] },
    { id: "note", name: "On the gate", art: "gate", needs: "done", text: ["A note, tied on with blue thread:", "I saw the net from the road, and every hole is closed. I am slower than I was, so give me until Thursday.", "See you at the picking. Nell"] },
  ];

  function create(saved) {
    const S = {
      hold: 60, shelf: SHELF, easy: false, tool: "needle", inn: ["op", "gauge", "map", "wind", "quick", "unpick", "hem", "wick", "calm", "rest"],
      own: CHIPS.filter((c) => c.kind !== "part").map((c) => c.id), fresh: [], read: [], undone: [], gaps: [], done: false, stopped: false,
      stores: Object.fromEntries(ITEMS.map((i) => [i.id, i.held])),
    };
    if (saved && typeof saved === "object") for (const k of Object.keys(S)) if (typeof saved[k] === typeof S[k] && Array.isArray(saved[k]) === Array.isArray(S[k])) S[k] = saved[k];
    const chip = (id) => CHIPS.find((c) => c.id === id);
    const has = (id) => S.inn.includes(id);
    const used = () => S.inn.reduce((n, id) => n + chip(id).size, 0);
    /** In the order of the column: by kind, and inside a kind as they are listed. */
    const column = () => CHIPS.filter((c) => has(c.id)).sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind));

    /** "in", "out", "full" (does not fit) or "warn" (the operating thread asks first). */
    function toggle(id, sure) {
      if (!S.own.includes(id)) return null;
      S.fresh = S.fresh.filter((x) => x !== id);
      if (has(id)) {
        if (id === "op" && !sure) return "warn";
        S.inn = S.inn.filter((x) => x !== id);
        if (id === "op") S.stopped = true;
        return "out";
      }
      if (used() + chip(id).size > S.shelf) return "full";
      S.inn.push(id);
      if (id === "op") S.stopped = false;
      return "in";
    }
    /** What an item did, in words, or null when it did nothing. */
    function use(id) {
      const item = ITEMS.find((i) => i.id === id);
      if (!item.use || !S.stores[id]) return null;
      if (item.use !== "shelf" && S.hold >= 100) return null;
      S.stores[id]--;
      if (item.use === "shelf") { S.shelf += REEL; return `${REEL} more places in the column.`; }
      S.hold = item.use === "full" ? 100 : Math.min(100, S.hold + 40);
      return `Hold: ${S.hold} of 100.`;
    }
    const open = (e) => !e.needs || (e.needs === "done" ? S.done : has(e.needs));
    function read(id) {
      const e = ARCHIVE.find((x) => x.id === id);
      if (!e || !open(e)) return false;
      if (!S.read.includes(id)) S.read.push(id);
      return true;
    }
    /** What the chips and the tool change in a knot. */
    function stats() {
      const tool = TOOLS.find((t) => t.id === S.tool), quick = has("quick2") ? .5 : has("quick") ? .25 : 0, cost = has("hem2") ? 10 : has("hem") ? 15 : 20;
      return { every: .15 * tool.every / (1 + quick), weight: tool.weight * (has("unpick") ? 1.3 : 1), fan: tool.fan, cost, slim: has("seam"), clock: 60 + (has("wick") ? 15 : 0), slow: has("calm") ? .85 : 1,
        base: { rate: 1 / (.15 * tool.every), cost: 20, clock: 60, speed: 100 } };
    }
    /** After a knot. A lost one leaves a little hold, so that there is always a way on. */
    function after(round, won, hold) {
      S.hold = Math.round(won ? Math.min(100, Math.max(5, hold) + (has("rest") ? 20 : 0)) : 20);
      const part = PARTS[round];
      if (won && !S.undone.includes(part)) { S.undone.push(part); S.own.push(part); S.fresh.push(part); }
    }
    const knots = () => PARTS.length - S.undone.length;
    const ready = () => PARTS.every(has);

    /** The whole errand; `go` says where the visitor does it. */
    function duties() {
      const list = [{ id: "read", name: "Read the last day", done: S.read.includes("last"), go: { tab: "archive", row: "last" }, verb: "Read", text: "Something happened to Tack. The work log ends on that day." }];
      const why = { sight: "The picture is grey and the edges come apart. Go into the knot and find its middle. Then the part comes back as a chip.", voice: "Tack moves its lamp when you talk, but says nothing. Four burrs guard this knot. They go first.", memory: "Tack is still holding the pole and does not know why. This knot has blocks, and beams that show where they will burn." };
      const back = { sight: "The part is among the chips. Make room for it in the column.", voice: "It takes 8 places. Something else has to leave.", memory: "It takes 12 places, and Tack needs all three parts at once. The empty reel in the stores gives more room." };
      PARTS.forEach((p, i) => {
        list.push({ id: "knot-" + p, name: `Undo the knot: ${PART_NAMES[p]}`, done: S.undone.includes(p), off: i > 0 && !S.undone.includes(PARTS[i - 1]), go: { knot: i }, verb: "Begin", text: why[p] });
        list.push({ id: "plug-" + p, name: `Plug in: ${PART_NAMES[p]}`, done: has(p), off: !S.undone.includes(p), go: { tab: "chips", row: p }, verb: "Go there", text: back[p] });
      });
      list.push({ id: "net", name: "Close the net", done: S.done, off: !ready() && !S.done, go: { out: true }, verb: "Go outside", text: "The net still has five holes, and there is hail in the west. With its three parts plugged in, Tack can sew again." });
      return list;
    }
    const next = () => duties().find((d) => !d.done && !d.off) || null;
    /** One hole of the net. Returns how many are left, or -1 when Tack cannot sew yet or the hole is closed. */
    function sew(i) {
      if (!ready() || S.gaps.includes(i) || i < 0 || i > 4) return -1;
      S.gaps.push(i);
      if (S.gaps.length === 5) S.done = true;
      return 5 - S.gaps.length;
    }
    /** What Tack says outside, as [name, text] pairs. */
    function talk() {
      if (!has("voice")) return [["Tack", "…"], ["", "The lamp turns towards you. No sound comes out."]];
      if (S.done) return [["Tack", "Every hole is closed. Now we can wait, and waiting is different when you know what for."]];
      if (has("memory")) return [["Tack", "I remember. Nine rows, and one small tree that is mine."], ["Tack", "The net has five holes. Shall we?"]];
      return [["Tack", "Good morning. Oh. I can hear myself."], ["Tack", "I have been holding this pole for 213 days. I do not remember why, but it seemed important."]];
    }
    const boot = () => {
      const part = (p) => (has(p) ? "clear" : S.undone.includes(p) ? "mended, not plugged in" : "knotted");
      return ["Waking up", "Lamp: lit", "Counting legs: three", "Winding the main spring", "Reading the work log", `Hold: ${S.hold} of 100`, "Column of chips: found", `Places in use: ${used()} of ${S.shelf}`, `Sight: ${part("sight")}`, `Voice: ${part("voice")}`, `Memory: ${part("memory")}`, "Threading the needle", "Listening for wind", "Looking for Nell: no answer", `Holes in the net: ${5 - S.gaps.length}`, S.done ? "Pole: standing" : "Pole: leaning, held", knots() ? `Knots left: ${["none", "one", "two", "three"][knots()]}` : "Knots left: none", "Good morning"];
    };
    return { S, chip, has, used, column, toggle, use, open, read, stats, after, knots, ready, duties, next, sew, talk, boot };
  }
  const api = { create, CHIPS, KINDS, KIND_NAMES, PARTS, PART_NAMES, ITEMS, TOOLS, ARCHIVE, SHELF, REEL };
  if (typeof module === "object") module.exports = api; else root.CORE = api;
})(typeof window === "object" ? window : globalThis);
