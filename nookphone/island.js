// The island of SKERRY: places, people, things, small animals and the rules of the day. No DOM.
"use strict";
(function (out) {
  /* Six places with a name, and one without: the mouth of the west stream. at: place on the map (1280 x 720). */
  const PLACES = {
    jetty: { name: "The Jetty", at: [742, 584], things: [["jar", 1], ["rope", 2]], life: ["periwinkle", "sandhopper", "brittle", "prawn", "whelk", "sunstar", "noctule"] },
    pools: { name: "Tide Pools", at: [402, 262], things: [["driftwood", 2], ["shell", 2]], life: ["turnstone", "cushion", "limpet", "shrimp", "plover", "chiton", "bloody", "dunlin", "topshell", "ghost", "oystercatcher", "feather", "lugworm", "mysid"] },
    orchard: { name: "The Orchard", at: [826, 338], things: [["beeswax", 1], ["quince", 2]], life: ["wren", "hoverfly", "bank", "tit", "lacewing", "dormouse", "robin", "earthworm", "goldcrest", "pipistrelle", "longeared"] },
    spring: { name: "The Spring", at: [566, 318], things: [["reed", 2], ["reed", 2]], life: ["smooth", "mayfly", "leech", "palmate", "caddis", "crane", "shrew", "daubenton"] },
    lookout: { name: "The Lookout", at: [738, 182], things: [["stone", 2], ["stone", 2]], life: ["wall", "linnet", "slowworm", "sand", "sanderling", "viviparous", "serotine"] },
    commons: { name: "The Long Table", at: [736, 412], things: [["driftwood", 1], ["quince", 1]], life: ["wood", "robin", "harvest", "earthworm", "hoverfly", "tit", "pipistrelle"] },
    mouth: { name: "Where the stream ends", at: [482, 502], things: [["driftwood", 2], ["shell", 1]], life: ["ragworm", "sanderling", "sandhopper", "dunlin", "shrimp"] },
  };

  /* Everybody is grown up and invented. home: the house on the map. */
  const PEOPLE = {
    odile: { name: "Odile", full: "Odile Marsh", age: 61, at: "jetty", home: [812, 548], work: "runs the ferry" },
    bram: { name: "Bram", full: "Bram Tollan", age: 48, at: "commons", home: [828, 432], work: "keeps bees" },
    ines: { name: "Ines", full: "Ines Varga", age: 34, at: "lookout", home: [646, 232], work: "watches the weather" },
    hesper: { name: "Hesper", full: "Hesper Lund", age: 70, at: "orchard", home: [882, 292], work: "prunes the quinces" },
    ravi: { name: "Ravi", full: "Ravi Anstey", age: 39, at: "spring", home: [508, 252], work: "looks after the water" },
    nerys: { name: "Nerys", full: "Nerys Crook", age: 55, at: "pools", home: [452, 400], work: "counts limpets" },
  };
  const YOU = [592, 456];

  const THINGS = {
    driftwood: ["driftwood", "pools"], jar: ["washed-up jar", "jetty"], beeswax: ["beeswax", "orchard"], rope: ["old rope", "jetty"],
    reed: ["reeds", "spring"], shell: ["shells", "pools"], quince: ["quinces", "orchard"], stone: ["flat stones", "lookout"],
  };

  /* at: where the finished thing stays. hat: you wear it. */
  const RECIPES = {
    lantern: { name: "Jetty lantern", needs: { driftwood: 2, jar: 1, beeswax: 1 }, at: "jetty", size: "0.5 × 0.5", note: "For Odile" },
    whistle: { name: "Reed whistle", needs: { reed: 1 }, at: "spring", size: "0.1 × 0.1" },
    bench: { name: "Driftwood bench", needs: { driftwood: 4, rope: 1 }, at: "commons", size: "2.0 × 0.5" },
    chime: { name: "Shell chime", needs: { shell: 3, rope: 1 }, at: "orchard", size: "0.5 × 1.0" },
    kite: { name: "Paper kite", needs: { reed: 2, rope: 1 }, at: "lookout", size: "1.0 × 1.0" },
    hat: { name: "Reed hat", needs: { reed: 4 }, at: null, size: "0.5 × 0.5" },
    jam: { name: "Quince jam", needs: { quince: 2, jar: 1 }, at: "commons", size: "0.2 × 0.2" },
    boat: { name: "Reed boat", needs: { reed: 3, beeswax: 1 }, at: "spring", size: "0.5 × 0.2" },
    cairn: { name: "Stone cairn", needs: { stone: 4 }, at: "pools", size: "0.5 × 1.0" },
    mat: { name: "Rope mat", needs: { rope: 3 }, at: "jetty", size: "1.0 × 0.5" },
  };

  /* Ten families of five, one column each in the book. */
  const FAMILIES = [
    ["bird", { wren: "Wren", robin: "Robin", goldcrest: "Goldcrest", tit: "Blue tit", linnet: "Linnet" }],
    ["wader", { turnstone: "Turnstone", plover: "Ringed plover", dunlin: "Dunlin", sanderling: "Sanderling", oystercatcher: "Oystercatcher" }],
    ["mouse", { wood: "Wood mouse", bank: "Bank vole", dormouse: "Dormouse", shrew: "Water shrew", harvest: "Harvest mouse" }],
    ["lizard", { wall: "Wall lizard", smooth: "Smooth newt", sand: "Sand lizard", palmate: "Palmate newt", viviparous: "Common lizard" }],
    ["worm", { slowworm: "Slow-worm", earthworm: "Earthworm", leech: "Leech", ragworm: "Ragworm", lugworm: "Lugworm" }],
    ["fly", { hoverfly: "Hoverfly", lacewing: "Green lacewing", mayfly: "Mayfly", caddis: "Caddisfly", crane: "Crane fly" }],
    ["shrimp", { sandhopper: "Sandhopper", prawn: "Common prawn", shrimp: "Brown shrimp", ghost: "Ghost shrimp", mysid: "Opossum shrimp" }],
    ["star", { brittle: "Brittle star", cushion: "Cushion star", bloody: "Bloody henry", sunstar: "Sunstar", feather: "Feather star" }],
    ["shell", { limpet: "Limpet", periwinkle: "Periwinkle", topshell: "Topshell", whelk: "Dog whelk", chiton: "Chiton" }],
    ["bat", { pipistrelle: "Pipistrelle", noctule: "Noctule", daubenton: "Daubenton’s bat", longeared: "Long-eared bat", serotine: "Serotine" }],
  ];
  const LIFE = {};
  FAMILIES.forEach(([family, list], column) => Object.entries(list).forEach(([id, name], row) => {
    LIFE[id] = { id, name, family, row, column, where: Object.keys(PLACES).filter((p) => PLACES[p].life.includes(id)) };
  }));
  const WET = ["shrimp", "star", "shell"];

  /* The five circles of Today. The first, second and third are for a neighbour; the fifth is the way out. */
  const TODAY = [
    { id: "bram", who: "For Bram", title: "Who is singing in the hedge?", steps: 3, pay: 200 },
    { id: "ines", who: "For Ines", title: "A red scarf, gone with the wind", steps: 3, pay: 200 },
    { id: "odile", who: "For Odile", title: "A light for the jetty", steps: 3, pay: 200 },
    { id: "look", who: "For yourself", title: "Three small animals, looked at slowly", steps: 3, pay: 100 },
    { id: "sea", who: "For everybody", title: "Something to see without a phone", steps: 1, pay: 0 },
  ];
  const FAVOURS = ["bram", "ines", "odile"];

  /* The stamp cards. count: what is counted; marks: when each stamp comes. */
  const CARDS = [
    { id: "ashore", kind: "you", title: "Off the Early Boat", text: "You came ashore with one bag and no plan. That is all this card asks for. The rest of the island starts here.", marks: [1], count: () => 1 },
    { id: "wet", kind: "sea", title: "Wet Feet", text: "Look closely at whatever lives in the salt water. Bend down, take your time, and leave it where it was.", marks: [1, 2, 4, 7, 12], count: (g) => Object.keys(g.seen).filter((id) => WET.includes(LIFE[id].family)).length },
    { id: "rim", kind: "sea", title: "Round the Rim", text: "Six places have a name here, and one has none. A stamp for the first, and more for every two that follow.", marks: [1, 3, 5, 6, 7], count: (g) => Object.keys(g.been).length },
    { id: "morning", kind: "folk", title: "Good Mornings", text: "Say something to the people you meet. It need not be clever. They have all heard about the boat already.", marks: [1, 2, 3, 5, 6], count: (g) => Object.keys(g.met).length },
    { id: "wings", kind: "land", title: "Things With Wings", text: "Birds, bats and flies count the same. Wait a while if there are none: they will not come for being called.", marks: [1, 2, 4, 8, 15], count: (g) => Object.keys(g.seen).filter((id) => ["bird", "wader", "fly", "bat"].includes(LIFE[id].family)).length },
    { id: "legs", kind: "land", title: "Low in the Grass", text: "Four quick legs, or none at all. They were on the island before the first house, and they know the short ways.", marks: [1, 2, 4, 7, 12], count: (g) => Object.keys(g.seen).filter((id) => ["mouse", "lizard", "worm"].includes(LIFE[id].family)).length },
    { id: "splinter", kind: "wood", title: "First Splinter", text: "Make something out of what the sea and the hedges leave lying about. Crooked is allowed.", marks: [1, 2, 4, 7, 10], count: (g) => Object.keys(g.made).length },
    { id: "pockets", kind: "wood", title: "Heavy Bag", text: "Everything you pick up counts here, one by one, even when you have used it since.", marks: [2, 6, 12, 20, 30], count: (g) => g.picked },
    { id: "nothing", kind: "wood", title: "Doing Nothing", text: "Wait a while, on purpose. This is the only card that gets better the less you do.", marks: [1, 2, 4, 8, 12], count: (g) => g.waits },
  ];

  const STAGES = [432, 700, 980, 1263]; // 7:12 AM, 11:40 AM, 4:20 PM, 9:03 PM

  const IDLE = {
    odile: ["The next boat is tomorrow. I am the next boat, so I should know.", "Jars wash up here every morning. Nobody has ever found out who is making the jam."],
    bram: ["The bees are well. They asked nothing about you, which is a compliment.", "This table seats fourteen. We are seven. It keeps hoping."],
    ines: ["Wind from the west, clear by night. You will want to be outside at nine.", "From up here you can see that the island has two streams. One goes west, one goes to the bay."],
    hesper: ["Take the quinces on the ground. The ones on the tree are still thinking.", "There is wax by the hives. The bees leave it, and Bram pretends he planned it."],
    ravi: ["Cut the reeds low and they come back. It works with most things.", "Two streams start here. I look after both, but I have a favourite."],
    nerys: ["Four hundred and six limpets. Yesterday it was four hundred and seven. I am not sleeping well.", "Good wood comes in at this end. It has been to more places than any of us."],
  };
  const NIGHT = "Odile calls from the jetty: “Everybody is here. Now put that light away, and look at the water.”";

  function WORLD() {
    const G = {
      place: "commons", bag: Object.fromEntries(Object.keys(THINGS).map((k) => [k, 0])), picked: 0, taken: {}, turn: {},
      seen: {}, made: {}, met: {}, been: { commons: true }, waits: 0, asked: {}, done: {}, claimed: {}, scarf: false, given: 0,
      pebbles: 0, minutes: 0, stamps: {}, ended: false, tasted: false, said: {},
    };
    const stage = () => FAVOURS.filter((f) => G.done[f]).length;
    const now = () => Math.min(STAGES[stage()] + G.minutes, stage() < 3 ? STAGES[stage() + 1] - 1 : 1439);
    const clock = (m = now()) => `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(m % 60).padStart(2, "0")} ${m < 720 ? "AM" : "PM"}`;
    const pass = (m) => { G.minutes += m; };

    /* Stamps come by themselves, 20 pebbles each. Returns the new ones. */
    function stamp() {
      const fresh = [];
      for (const c of CARDS) {
        const have = G.stamps[c.id] ??= [], n = c.count(G);
        while (have.length < c.marks.length && n >= c.marks[have.length]) { have.push(clock()); G.pebbles += 20; fresh.push(c.title); }
      }
      return fresh;
    }
    stamp();

    /* What is there to pick up and to look at, here and now. */
    const things = () => PLACES[G.place].things.map(([id, n], i) => ({ id, n, i })).filter((t) => !G.taken[t.i]);
    function life() {
      const list = PLACES[G.place].life.filter((id) => stage() > 1 || LIFE[id].family !== "bat"), from = (G.turn[G.place] || 0) * 3;
      const here = [0, 1, 2].map((i) => list[(from + i) % list.length]);
      if (G.place === "orchard" && !G.seen.wren && !here.includes("wren")) here[0] = "wren";
      return here;
    }
    const people = () => Object.keys(PEOPLE).filter((p) => stage() < 3 && PEOPLE[p].at === G.place); // at night they are all on the jetty

    function go(place) {
      if (!PLACES[place]) return null;
      if (place !== G.place) { pass(8); G.taken = {}; }
      G.place = place; G.been[place] = true; return stamp();
    }
    function take(i) {
      const t = things().find((x) => x.i === i); if (!t) return null;
      G.taken[i] = true; G.bag[t.id] += t.n; G.picked += t.n; if (t.id === "quince") G.tasted = true; pass(1);
      stamp(); return t;
    }
    function look(id) { if (!life().includes(id)) return null; const first = !G.seen[id]; G.seen[id] ??= { place: G.place, at: clock() }; if (first) pass(2); check(); stamp(); return { first, ...LIFE[id] }; }
    function wait() { G.waits++; G.turn[G.place] = (G.turn[G.place] || 0) + 1; pass(15); return stamp(); }
    function check() { if (Object.keys(G.seen).length >= 3) G.done.look = true; }

    const lacks = (id) => Object.entries(RECIPES[id].needs).filter(([k, n]) => G.bag[k] < n).map(([k]) => k);
    function make(id) {
      if (G.made[id] || lacks(id).length) return false;
      for (const [k, n] of Object.entries(RECIPES[id].needs)) G.bag[k] -= n;
      G.made[id] = clock(); pass(12); stamp(); return true;
    }
    function finish(f) { G.done[f] = true; G.minutes = 0; stamp(); }

    /* One sentence at a time. more: there is another; show: the neighbour wants to see the book. */
    function talk(p) {
      if (!people().includes(p)) return null;
      G.met[p] = true; stamp();
      const first = !G.asked[p], line = (text, more) => ({ text, ...more });
      if (p === "odile" && !G.done.odile) {
        if (G.made.lantern) { finish("odile"); return line("That is a good light. I will hang it now, before you tell me it is crooked.", { done: "odile" }); }
        G.asked.odile = Math.min((G.asked.odile || 0) + 1, 2);
        return first ? line("So you came on my boat. My jetty has no light, and one night somebody will step where there are no planks.", { more: true }) : line("You make a lantern from driftwood, a jar and some wax. Your phone knows how. It is under Handmade.");
      }
      if (p === "bram" && !G.done.bram) {
        G.asked.bram = Math.min((G.asked.bram || 0) + 1, 2);
        if (first) return line("Something in the orchard hedge is louder than all my bees. It sings very fast, and stops as if a door had shut.", { more: true });
        return line("Small, round and brown, they say, with its tail straight up. If you see it, show it to me in your phone.", { show: Object.keys(G.seen).length > 0 });
      }
      if (p === "ines" && !G.done.ines) {
        if (G.scarf) { finish("ines"); return line("You went all that way for a scarf. Sit down. No, properly.", { done: "ines" }); }
        G.asked.ines = Math.min((G.asked.ines || 0) + 1, 2);
        return first ? line("The wind took my red scarf. It came down on a stream, on the one that runs west, and I lost sight of it.", { more: true }) : line("It will have stopped where that stream reaches the sand. Your map shows it better than I can.");
      }
      const n = G.said[p] = (G.said[p] ?? -1) + 1; return line(IDLE[p][n % IDLE[p].length]);
    }
    const canShow = () => G.place === "commons" && !!G.asked.bram && !G.done.bram;
    function show(id) {
      if (!canShow() || !G.seen[id]) return null;
      if (id !== "wren") return { text: `No. The ${LIFE[id].name.toLowerCase()} has never raised its voice in its life.` };
      finish("bram"); return { text: "That? It weighs less than a letter. And I have been apologising to the bees.", done: "bram" };
    }
    function findScarf() { if (G.place !== "mouth" || G.scarf) return false; G.scarf = true; pass(3); return true; }

    /* How far each circle is, and what comes next. go: place; app: application; card: recipe. */
    function progress(id) {
      if (G.done[id]) return TODAY.find((t) => t.id === id).steps;
      if (id === "odile") return (lacks("lantern").length ? 0 : 1) + (G.made.lantern ? 2 : 0);
      if (id === "bram") return (G.asked.bram ? 1 : 0) + (G.seen.wren ? 1 : 0);
      if (id === "ines") return (G.asked.ines ? 1 : 0) + (G.scarf ? 1 : 0);
      if (id === "look") return Math.min(3, Object.keys(G.seen).length);
      return 0;
    }
    function next(id) {
      const pay = TODAY.find((t) => t.id === id).pay;
      if (G.done[id] && pay && !G.claimed[id]) return { say: "Done. That is worth something.", act: "Take the pebbles", claim: true };
      if (G.done[id]) return { say: id === "sea" ? "Seen. It was there all evening." : "Done, and thanked for.", act: "" };
      const ask = (p, text, act) => G.place === PEOPLE[p].at ? { say: text, act: `Talk to ${PEOPLE[p].name}`, talk: p } : { say: text, act, map: p };
      if (id === "odile") return G.made.lantern ? ask("odile", "The lantern is ready. Odile is at the jetty.", "Show me the way") : { say: "She runs the ferry, and lands in the dark.", act: "See how it is made", card: "lantern" };
      if (id === "bram") return !G.asked.bram ? ask("bram", "He keeps bees, and has a question about a noise.", "Where is Bram?") : !G.seen.wren ? (G.place === "orchard" ? { say: "Listen. It is in this hedge.", act: "Put the phone away", away: true } : { say: "The noise comes from the hedge in the orchard.", act: "Show me the way", place: "orchard" }) : ask("bram", "You have seen it. Now show it to him.", "Where is Bram?");
      if (id === "ines") return !G.asked.ines ? ask("ines", "She watches the weather, and the weather took something.", "Where is Ines?") : !G.scarf ? { say: "Down the west stream, as far as the sand.", act: "Look at the map", app: "map" } : ask("ines", "You have the scarf. It is almost dry.", "Where is Ines?");
      if (id === "look") return { say: "They do not mind, if you are quiet.", act: "Put the phone away", away: true };
      return stage() === 3 ? { say: "It is dark enough now. This is the last thing the phone can tell you.", act: "Put the phone away", away: true } : { say: "Tonight, when the three neighbours have what they need.", act: "" };
    }
    function claim(id) { const t = TODAY.find((x) => x.id === id); if (!G.done[id] || G.claimed[id] || !t.pay) return 0; G.claimed[id] = true; G.pebbles += t.pay; return t.pay; }

    /* The phone goes into the pocket. After the three favours, that is the end of the day. */
    function away() { if (stage() < 3) return false; const first = !G.ended; G.ended = true; G.done.sea = true; G.place = "jetty"; return first ? "end" : "again"; }
    const titles = () => ["Just Off the Boat", G.done.bram && "Friend of the Wren", G.done.ines && "Bringer of Scarves", G.done.odile && "Maker of the Light", Object.keys(G.made).length >= 3 && "Owner of a Splinter", G.waits >= 2 && "Good at Waiting", G.ended && "Phone in Pocket"].filter(Boolean);

    return { G, stage, now, clock, things, life, people, go, take, look, wait, lacks, make, talk, canShow, show, findScarf, progress, next, claim, away, titles };
  }

  /* The map: outlines in frame pixels. Our own island; only the area it fills was measured. */
  const LAND = {
    sand: [[428, 196], [496, 152], [592, 168], [676, 138], [776, 150], [868, 188], [926, 262], [936, 352], [902, 430], [918, 506], [872, 580], [784, 616], [704, 594], [668, 540], [606, 526], [560, 572], [484, 616], [402, 578], [374, 494], [394, 402], [368, 322], [384, 244]],
    grass: [[462, 214], [512, 184], [596, 198], [680, 162], [776, 176], [846, 214], [888, 272], [896, 350], [866, 424], [872, 494], [836, 546], [778, 570], [724, 552], [696, 508], [606, 486], [544, 520], [488, 508], [440, 520], [416, 474], [434, 402], [412, 324], [428, 254]],
    upland: [[628, 192], [682, 164], [774, 178], [838, 214], [858, 262], [790, 284], [704, 262], [640, 254]],
    west: [[556, 326], [530, 372], [548, 412], [512, 448], [486, 476], [474, 512], [430, 548], [380, 556]],
    east: [[578, 326], [622, 344], [652, 392], [690, 428], [672, 474], [662, 540]],
    paths: [[[736, 412], [782, 372], [826, 338], [882, 306]], [[736, 412], [776, 470], [764, 530], [742, 584]], [[736, 412], [726, 330], [752, 262], [738, 190]], [[736, 412], [666, 372], [604, 300], [520, 268], [420, 262]], [[776, 470], [828, 446]], [[592, 470], [566, 400], [604, 300]], [[764, 530], [812, 560]]],
  };
  const COL = (x) => Math.floor((x - 354.6) / 85.4), ROW = (y) => Math.floor((y - 117.6) / 85.3);
  const inside = ([x, y], poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  /* A square of the map: the place in it, or what the ground is like. */
  function square(col, row) {
    const id = "ABCDEF"[row] + (col + 1), at = [354.6 + 85.4 * (col + .5), 117.6 + 85.3 * (row + .5)];
    const place = Object.keys(PLACES).find((p) => COL(PLACES[p].at[0]) === col && ROW(PLACES[p].at[1]) === row) || null;
    return { id, at, place, ground: place ? PLACES[place].name : inside(at, LAND.grass) ? "Heather and grass" : inside(at, LAND.sand) ? "Sand, and nothing on it" : "Too wet to walk" };
  }

  const all = { PLACES, PEOPLE, YOU, THINGS, RECIPES, FAMILIES, LIFE, TODAY, FAVOURS, NIGHT, CARDS, LAND, WORLD, square };
  if (typeof module === "object") module.exports = all; else out.ISLAND = all;
})(globalThis);
