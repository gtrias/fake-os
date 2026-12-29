"use strict";
/* The evening: rooms, moments, who is where, and the rules of the console. No page, no pictures.
   Everything is a function of the clock of the party, so that any second can be drawn again for the album. */
(function (root) {
  const ROOMS = ["BOOT ROOM", "KITCHEN", "STAIRS", "LOUNGE", "LAUNDRY", "STUDY", "LANDING", "GARDEN"];
  const [BOOT, KITCHEN, STAIRS, LOUNGE, LAUNDRY, STUDY, LANDING, GARDEN] = ROOMS.keys();

  /* Colours of the paper lamps, and of the filter in front of the flash: tones measured on the reference, names of our own. */
  const LAMPS = [["honey", "#ffff0f"], ["plum", "#a500f5"], ["mint", "#15ff0a"], ["cherry", "#e00808"], ["ink", "#1a1aff"]];
  const CHANGES = [[0, 0], [80, 1], [120, 2], [160, 3], [206, 4]];

  const LEAD = 8, OPEN = 3, LOAD = 5, ASK = 252, LOST = [196, 206], SNOW = 1.6, SWEEP = 1.5;

  /* at: when it happens. trail: it moves the cake. lead: what the room shows before; now; after. */
  const MOMENTS = [
    { at: 12, room: BOOT, name: "Hugo meets the coats", lead: "Hugo, at the coat hooks: “One more will fit.”", now: "It does not fit. The coats come down.", after: "The heap says: “I’m fine. Is there food?”" },
    { at: 32, room: KITCHEN, trail: true, name: "Hugo saves the cake", lead: "Biscuit, the dog, has seen the cake. So has Hugo.", now: "Hugo lifts the cake away from the dog’s nose.", after: "Hugo, to the cake: “I’ll put you where no dog goes. The laundry.”" },
    { at: 32, room: LOUNGE, name: "Len finds a seat", lead: "Len: “Ah, a soft seat.” It is not a seat.", now: "Len sits down on the accordion. One long chord.", after: "Mags: “And in tune, too.”" },
    { at: 52, room: LAUNDRY, trail: true, name: "A safe place", lead: "Hugo looks for a shelf that no dog can reach.", now: "Hugo leaves the cake on the washing machine, with a bow.", after: "Behind him, the washing machine begins to spin." },
    { at: 52, room: STAIRS, name: "Otis takes the short way", lead: "Otis, at the top: “Seventy. And nobody is looking.”", now: "Otis comes down by the banister.", after: "Otis: “Good evening. I took the stairs.”" },
    { at: 72, room: GARDEN, name: "The right plug", lead: "Bea has five plugs and one socket.", now: "Bea finds the right plug. The garden lights up.", after: "Bea: “And that one was for the house.”" },
    { at: 92, room: LAUNDRY, trail: true, name: "The cake can fly", lead: "The machine shakes. The cake walks to the edge.", now: "Prue catches the cake in the air.", after: "Prue: “Who does this to a cake? You’re coming up to the study.”" },
    { at: 92, room: LOUNGE, name: "Everybody jumps", lead: "Mags: “On four, and mind the lamp.”", now: "Everybody jumps at the same time.", after: "Ida: “My hip says thank you.”" },
    { at: 112, room: STUDY, trail: true, name: "Nobody looks in a hat box", lead: "Prue opens one hat box after the other.", now: "Prue puts the cake into the yellow hat box.", after: "Prue looks at the ceiling. She has seen nothing." },
    { at: 112, room: LANDING, name: "A dog with a hat", lead: "Len: “Has anybody seen my hat?”", now: "Biscuit walks past, in Len’s hat.", after: "Len: “I need another one. The study is full of hats.”" },
    { at: 132, room: KITCHEN, name: "An empty plate", lead: "Bea comes for the cake.", now: "Bea lifts the cover. No cake.", after: "Bea: “HUGO!”" },
    { at: 132, room: STAIRS, name: "Twenty plates", lead: "Hugo carries twenty plates and sees only plates.", now: "The plates lean to the left. Hugo leans too.", after: "Not one broken. Nobody will ever believe him." },
    { at: 152, room: STUDY, trail: true, name: "A heavy hat", lead: "Len chooses a hat box. The yellow one.", now: "Len lifts it. This is a very heavy hat.", after: "Len: “I’ll try it on outside. The garden has a table.”" },
    { at: 152, room: LOUNGE, name: "The conga", lead: "Mags: “Hands on the shoulders in front of you!”", now: "The conga goes round the lounge.", after: "Otis: “Left! The other left!”" },
    { at: 172, room: GARDEN, trail: true, name: "Not a hat", lead: "Len puts the yellow box on the garden table.", now: "Len opens the box, and shuts it again at once.", after: "Len leaves on tiptoe. He was never here." },
    { at: 172, room: LANDING, name: "Two detectives", lead: "Bea comes with a torch, backwards. So does Hugo.", now: "Back to back. Both jump.", after: "Bea: “Did you take it?” Hugo: “I saved it!”" },
    { at: 192, room: GARDEN, trail: true, name: "The hat stays dry", lead: "It starts to rain. Mags has seen the yellow box.", now: "Mags holds the umbrella over the box, not over herself.", after: "Mags: “In with you. The boot room is the nearest.”" },
    { at: 192, room: LAUNDRY, name: "One box of soap", lead: "Prue: “One spoon of soap? Or one box?”", now: "It was one spoon. The laundry fills with foam.", after: "The foam has found the fuse box." },
    { at: 216, room: BOOT, trail: true, name: "Under the coats", lead: "Mags comes in from the rain with a yellow box.", now: "Mags hides the box under the coats, and pats it.", after: "Mags: “Good night, hat.”" },
    { at: 216, room: LOUNGE, name: "Otis asks for a dance", lead: "Otis bows to the standing lamp.", now: "Otis dances with the lamp. It lets him lead.", after: "Ivo: “A lovely couple.”" },
    { at: 236, room: BOOT, trail: true, name: "The guard", lead: "Biscuit follows his nose.", now: "Biscuit sits down in front of the yellow box. Nobody passes.", after: "He has not touched it. He is very proud." },
    { at: 236, room: KITCHEN, name: "Plan B", lead: "Bea looks at the vegetables for a long time.", now: "Bea puts candles on a cabbage.", after: "Hugo: “If we keep the light off, who will know?”" },
    { at: ASK, room: LOUNGE, last: true, name: "Seventy candles", lead: "Everybody stands round the cake.", now: "Nobody moves. For once.", after: "" },
  ];
  const REACH = new Set(MOMENTS.map((m) => m.at)).size;   // two at a time, and one pair of eyes

  const WRONG = ["", "In the kitchen: a cabbage with candles. It was not meant to be found.", "On the stairs: one plate. Number twenty-one.", "In the lounge, under the sofa: Len’s other shoe.", "In the laundry: foam, up to the lamp.", "In the study: hat boxes, with hats in them.", "On the landing: Len’s hat, a little chewed.", "In the garden: a wet table."];
  const LIST = [["0:10", "Coats", "boot room"], ["0:30", "Music", "lounge"], ["1:10", "Lights", "garden"], ["1:30", "Dancing", "lounge"], ["2:30", "Conga", "lounge"], ["4:10", "CAKE", "a surprise!"]];

  /* Who is where. A key: second, place across the picture, pose from then on, what the hands hold, which way (1 right, -1 left).
     Between two keys with different places the figure walks. */
  const T = (who, room, ...keys) => ({ who, room, keys });
  const TRACKS = [
    T("hugo", BOOT, [1, -60], [6, 270, "stand", "coat"], [8, 300, "reach", "coat"], [12, 300, "buried"], [17, 300, "stand"], [21, -60]),
    T("mags", BOOT, [207, -60, "carry", "box"], [213, 250, "carry", "box"], [215.4, 262, "bend", ""], [219.5, 262, "stand", "", 1], [221, 262, "stand"], [226, -60]),
    T("dog", BOOT, [227, -60], [234, 190, "sniff"], [236, 196, "sit"], [400, 196, "sit"]),

    T("bea", KITCHEN, [-5, 230, "bend", "", 1], [14, 230, "stand"], [20, -60]),
    T("dog", KITCHEN, [20, -60], [26, 105, "beg", "", 1], [35, 105, "sniff"], [38, 105, "stand"], [43, -60]),
    T("hugo", KITCHEN, [22, 630], [29, 430, "stand", "", -1], [30.6, 420, "bend", "", -1], [32, 420, "lift", "cake", -1], [36, 420, "carry", "cake"], [40, 630]),
    T("bea", KITCHEN, [120, -60], [128, 215, "stand", "", 1], [130.5, 222, "bend", "", 1], [132, 222, "shock", "cover", 1], [137, 222, "shout", "", 1], [142, 222, "stand"], [147, -60]),
    T("bea", KITCHEN, [221, -60], [227, 205, "think", "", 1], [234, 215, "bend", "candle", 1], [251, 215, "stand", "", 1]),
    T("hugo", KITCHEN, [236, 630], [241, 440, "think", "", -1], [251, 440, "think"]),

    T("ida", STAIRS, [1, 640], [6, 420, "stand", "", -1], [8, 420, "stand"], [15, -60]),
    T("ivo", STAIRS, [2, 690], [7, 480, "stand", "", -1], [9, 480, "stand"], [16, -60]),
    T("otis", STAIRS, [37, 560, "sneak", "", -1, "up"], [47, 380, "sneak", "", -1, "up"], [51, 380, "slide", "", -1, "rail"], [54.4, 160, "cheer", "", -1], [58, 160, "bowed", "", 1], [60, 160, "stand"], [65, -60]),
    T("hugo", STAIRS, [119, 650, "carry", "plates"], [131, 330, "carry", "plates", -1], [132, 330, "teeter", "plates", -1], [136, 330, "carry", "plates"], [145, -80]),

    T("mags", LOUNGE, [14, 630], [21, 392, "stand", "", -1], [33, 392, "shock", "", -1], [36, 392, "stand", "", -1], [42, 392, "play", "accordion", -1], [92, 392, "jump", "accordion", -1], [95.2, 392, "play", "accordion", -1], [146, 392, "play", "accordion", -1], [176, 392, "stand"], [182, 630]),
    T("len", LOUNGE, [17, -60], [27, 285, "stand", "", 1], [31.3, 285, "sit", "", 1], [37, 285, "stand", "", 1], [40, 250, "stand", "", 1], [84, 250, "dance", "", 1], [92, 250, "jump"], [95.2, 250, "stand"], [100, -60]),
    T("ida", LOUNGE, [17, -60], [23, 70, "stand", "", 1], [84, 70, "dance", "", 1], [92, 70, "jump", "", 1], [95.2, 70, "dance", "", 1], [146, 70, "stand", "", 1], [166, 70, "stand", "", 1], [214, 70, "clap", "", 1], [252, 70, "stand", "", 1]),
    T("ivo", LOUNGE, [18, -80], [24, 118, "stand", "", 1], [84, 118, "dance", "", -1], [92, 118, "jump", "", 1], [95.2, 118, "dance", "", -1], [146, 118, "stand", "", 1], [166, 118, "stand", "", 1], [214, 118, "clap", "", 1], [252, 118, "stand", "", 1]),
    T("otis", LOUNGE, [67, -60], [74, 178, "stand", "", 1], [84, 178, "dance", "", 1], [92, 178, "jump", "", 1], [95.2, 178, "dance", "", 1], [146, 178, "stand", "", 1], [166, 178, "stand", "", 1], [204, 178, "stand"], [208, 400, "bowed", "", 1], [213, 340, "waltz", "lamp", 1], [226, 400, "bowed", "", 1], [229, 400, "stand"], [233, 250, "stand", "", 1], [252, 250, "stand"]),
    T("prue", LOUNGE, [138, -60], [145, 230, "stand", "", 1], [146, 230, "stand"], [166, 230, "stand"], [172, -60]),

    T("hugo", LAUNDRY, [42, -60, "carry", "cake"], [49, 235, "carry", "cake", 1], [50.6, 255, "bend", "", 1], [52, 255, "bowed", "", 1], [56, 255, "stand"], [62, -60]),
    T("prue", LAUNDRY, [82, -60], [88, 225, "think", "", 1], [90, 262, "bend", "", 1], [91, 262, "catch", "cake", 1], [96, 262, "carry", "cake"], [102, -60]),
    T("prue", LAUNDRY, [177, -60], [183, 235, "bend", "soap", 1], [189, 215, "think", "", 1], [192, 205, "shock", "", 1], [206, 205, "stand"], [212, -60]),

    T("prue", STUDY, [104, -60, "carry", "cake"], [109, 262, "carry", "cake", 1], [111, 280, "bend", "", 1], [113.6, 280, "innocent", "", -1], [119, 280, "stand"], [124, -60]),
    T("len", STUDY, [139, -60], [146, 270, "think", "", 1], [150.4, 282, "bend", "", 1], [152, 282, "heave", "box", 1], [156, 282, "carry", "box"], [163, -60]),

    T("len", LANDING, [102, -60], [107, 330, "think", "", 1], [110, 330, "think", "", -1], [112, 330, "shock", "", -1], [116, 330, "shout", "", 1], [120, 330, "stand"], [125, 630]),
    T("dog", LANDING, [109.6, -70, "stand", "hat"], [116.6, 630, "stand", "hat"]),
    T("bea", LANDING, [159, -60, "torch", "torch", -1, "back"], [171.4, 238, "torch", "torch", -1], [172, 236, "start", "torch", -1], [175, 236, "shout", "", 1], [181, 236, "stand"], [187, -60]),
    T("hugo", LANDING, [159, 630, "torch", "torch", 1, "back"], [171.4, 322, "torch", "torch", 1], [172, 326, "start", "torch", 1], [175, 326, "think", "", -1], [181, 326, "stand"], [187, 630]),

    T("bea", GARDEN, [57, -60], [64, 170, "bend", "plug", -1], [72, 170, "cheer", "plug", -1], [78, 170, "stand", "", 1], [84, 170, "stand"], [90, -60]),
    T("len", GARDEN, [164, -60, "carry", "box"], [168, 262, "carry", "box", 1], [170, 272, "bend", "", 1], [172, 262, "shock", "", 1], [176, 262, "sneak"], [186, -60]),
    T("mags", GARDEN, [183, 630, "torch", "umbrella"], [190, 440, "torch", "umbrella", -1], [191.6, 420, "shelter", "umbrella", -1], [197, 420, "carry", "box"], [203, 630]),
  ];
  /* The last picture. */
  const GROUP = [["ida", 52, "cheer", 1], ["hugo", 118, "clap", 1], ["bea", 196, "cheer", 1], ["otis", 285, "blow", 1], ["prue", 372, "clap", -1], ["len", 430, "cheer", -1], ["mags", 488, "cheer", -1], ["ivo", 540, "clap", -1], ["dog", 160, "sit", 1]];
  /* The conga, from its first dancer to the last. */
  const LINE = ["otis", "ida", "prue", "ivo"], CONGA = [147, 166];

  /* Where the cake is at a second, and what it stands in. */
  const TRAIL = [[0, KITCHEN], [40, null], [42, LAUNDRY], [102, null], [104, STUDY], [163, null], [164, GARDEN], [203, null], [207, BOOT]];
  const cakeAt = (t) => { let r = null; for (const [at, room] of TRAIL) if (t >= at) r = room; return r; };

  const lamp = (G) => { if (G.phase === "last" || G.phase === "end") return 0; let c = 0; for (const [at, k] of CHANGES) if (G.t >= at) c = k; return c; };
  const lampAt = (t) => { if (t >= ASK) return 0; let c = 0; for (const [at, k] of CHANGES) if (t >= at) c = k; return c; };
  const fresh = () => ({ phase: "wait", t: 0, room: BOOT, filter: 0, charge: 1, flash: 9, kept: new Map(), seat: new Map(), tries: 0, wasted: 0, hold: false, news: [] });
  const say = (G, what, text) => { G.news.push({ what, text }); return what; };

  /* The moment of a room that is about to happen (soon) or happening (on). */
  const on = (G, room = G.room) => G.phase === "last" ? (room === LOUNGE ? MOMENTS.at(-1) : undefined) : G.phase === "run" ? MOMENTS.find((m) => !m.last && m.room === room && G.t >= m.at && G.t < m.at + OPEN) : undefined;
  const soon = (G, room = G.room) => G.phase === "run" ? MOMENTS.find((m) => !m.last && m.room === room && G.t >= m.at - LEAD && G.t < m.at) : undefined;
  const begun = (G) => G.phase === "wait" ? 0 : MOMENTS.filter((m) => m.last ? G.phase === "last" || G.phase === "end" : G.t >= m.at).length;
  const lost = (G) => G.phase === "run" && G.t >= LOST[0] && G.t < LOST[1];
  const snow = (G) => lost(G) && G.t < LOST[0] + SNOW;

  /* What the room says to somebody who looks into it now. */
  function overheard(G, room = G.room) {
    if (G.phase !== "run") return "";
    const a = on(G, room) || soon(G, room); if (a) return G.t >= a.at ? a.now : a.lead;
    const past = MOMENTS.find((m) => !m.last && m.room === room && G.t >= m.at + OPEN && G.t < m.at + OPEN + 4.5);
    return past ? past.after : "";
  }

  function begin(G, room = BOOT) { if (G.phase !== "wait") return; G.phase = "run"; G.room = room; return say(G, "begin", (room === BOOT ? "" : `You begin in the ${ROOMS[room].toLowerCase()}. `) + "The first guests are at the door. Watch the small pictures."); }

  function step(G, dt) {
    if (G.hold) return;
    G.flash += dt; if (G.charge < 1) { G.charge = Math.min(1, G.charge + dt / LOAD); if (G.charge === 1) say(G, "loaded", ""); }
    if (G.phase !== "run") return;
    const a = G.t, b = G.t = Math.min(ASK, a + dt), past = (at) => a < at && b >= at;
    for (const [at, k] of CHANGES) if (at && past(at)) say(G, "lamps", `All the lamps in the house turn ${LAMPS[k][0]}. The filter is still ${LAMPS[G.filter][0]}.`);
    for (const m of MOMENTS) if (!m.last) {
      if (past(m.at)) { G.seat.set(m, G.room); say(G, "moment", ""); }
      if (m.room === G.room) { if (past(m.at - LEAD)) say(G, "lead", m.lead); else if (past(m.at)) say(G, "now", m.now); else if (past(m.at + OPEN)) say(G, "after", m.after); }
    }
    if (past(LOST[0])) say(G, "lost", "Foam in the fuse box. The small pictures are gone; the cameras still turn.");
    if (past(LOST[1])) say(G, "back", `Prue has found a dry fuse. The pictures are back, and the lamps are ${LAMPS[4][0]} now.`);
    if (b >= ASK) { G.phase = "ask"; G.charge = 1; say(G, "ask", "Otis: “So. Is there a cake?” Everybody looks at the camera. You have seen the whole house: open the room where the cake is."); }
  }

  function look(G, room) {
    if (G.hold || G.phase === "wait" || G.phase === "end" || !(room in ROOMS)) return;
    if (G.phase === "last") return say(G, "stay", "Not now. Everybody is in the lounge, and they are holding their breath.");
    const same = G.room === room; G.room = room;
    if (G.phase === "ask") {
      if (room !== BOOT) { G.tries++; return say(G, "wrong", WRONG[room] + " Try another room."); }
      G.phase = "last"; G.room = LOUNGE; G.t = ASK; return say(G, "found", "Under the coats, in a yellow hat box! Biscuit lets you pass. The lamps go back to honey, and everybody runs to the lounge. One last picture.");
    }
    if (same) return say(G, "same", overheard(G) || `You are looking at the ${ROOMS[room].toLowerCase()} already.`);
    return say(G, "room", overheard(G));
  }

  const turn = (G, k = (G.filter + 1) % LAMPS.length) => { if (G.hold || G.phase === "wait" || G.phase === "end") return; G.filter = k; return say(G, "filter", `Filter: ${LAMPS[k][0]}.` + (k === lamp(G) ? " Like the lamps." : "")); };

  function shoot(G) {
    if (G.hold || G.phase === "wait" || G.phase === "end") return;
    if (G.phase === "ask") return say(G, "ask", "No picture now. Open the room where the cake is.");
    if (G.charge < 1) return say(G, "empty", "The flash is still loading.");
    const m = on(G);
    if (m && G.filter !== lamp(G)) return say(G, "dark", `Too dark: the lamps are ${LAMPS[lamp(G)][0]}, the filter is ${LAMPS[G.filter][0]}. Change the filter and press again.`);
    if (m && G.kept.has(m)) return say(G, "twice", "You have that one already.");
    G.charge = 0; G.flash = 0;
    if (!m) { G.wasted++; return say(G, "nothing", soon(G) ? "Too early. Wait until the whole bar lights up." : `A nice picture of nobody in particular, in the ${ROOMS[G.room].toLowerCase()}.`); }
    G.kept.set(m, G.t + (m.last ? 6 : Math.min(.4, m.at + OPEN - G.t)));
    if (m.last) { G.phase = "end"; return say(G, "end", `“${m.name}.” That was the last page.`); }
    return say(G, "kept", `Kept for the album: “${m.name}.”`);
  }

  const hold = (G, v = !G.hold) => { if (!["run", "ask", "last"].includes(G.phase) || G.hold === v) return; G.hold = v; return say(G, v ? "hold" : "resume", v ? "On hold. The party waits for you." : "On we go."); };

  /* The next sensible thing to do; the hint says it, and the test follows it. */
  function advice(G) {
    if (G.phase === "wait") return { do: "begin" }; if (G.phase === "end") return { do: "again" }; if (G.hold) return { do: "resume" };
    if (G.phase === "ask") return { do: "look", room: BOOT, why: "ask" };
    if (G.filter !== lamp(G)) return { do: "turn", to: lamp(G) };
    const here = on(G); if (here && !G.kept.has(here)) return G.charge < 1 ? { do: "wait" } : { do: "shoot" };
    if (G.phase === "last") return { do: "shoot" };
    const next = MOMENTS.filter((m) => !m.last && m.at + OPEN > G.t && !G.kept.has(m)).sort((a, b) => a.at - b.at || !!b.trail - !!a.trail)[0];
    if (next && next.at === here?.at) return { do: "wait" };
    if (next && next.room !== G.room && next.at - LEAD <= G.t + 4) return { do: "look", room: next.room, why: "soon", m: next };
    return { do: "wait", m: next };
  }
  function hint(G) {
    const a = advice(G);
    if (a.do === "begin") return "Press Begin. The party starts with the coats."; if (a.do === "again") return "The album is full. There is always another evening."; if (a.do === "resume") return "The party is on hold. Continue when you are ready.";
    if (a.why === "ask") return "Think of the yellow hat box. It was in the garden, then it rained. Who sits in front of it now?";
    if (a.do === "turn") return `The lamps in the pictures are ${LAMPS[a.to][0]}. Give the flash the same filter.`;
    if (a.do === "shoot") return "Now! Keep this picture.";
    if (a.do === "look") return `Look into the ${ROOMS[a.room].toLowerCase()}. Something is about to happen there.`;
    return a.m && a.m.room === G.room ? "You are in a good room. Wait until the whole bar lights up." : "A quiet moment. Watch the small pictures for somebody who walks.";
  }

  /* The bar: nine places, a light that runs from left to right. The bell is the one of the frames. */
  function bar(G, calm) {
    const level = (p, k = 1) => Array.from({ length: 9 }, (_, i) => { const d = Math.abs(i - p); return d < 5 ? k * Math.cos(d * Math.PI / 10) ** 2 : 0; });
    if (G.phase === "last" || on(G)) return level(6, 1).map((v, i) => Math.max(v, i > 1 ? .62 : .3)).map((v, i) => i === 8 ? 1 : v);
    if (G.phase !== "run") return level(20);
    const m = soon(G), k = m ? .45 + .5 * (1 - (m.at - G.t) / LEAD) : .16; if (calm) return level(m ? 8 - (m.at - G.t) : 0, k);
    return level(((G.t % SWEEP) / SWEEP) * 15 - 3, k);
  }

  const verdict = (G) => { const n = G.kept.size; return n >= REACH ? "Nobody could have kept more." : n > 9 ? "Otis will show it to everybody, twice." : n > 5 ? "A good evening, and a good album." : n > 2 ? "A short album, but a true one." : "You had a lovely time and forgot the pictures."; };
  const api = { ROOMS, LAMPS, CHANGES, MOMENTS, REACH, WRONG, LIST, TRACKS, GROUP, LINE, CONGA, TRAIL, LEAD, OPEN, LOAD, ASK, LOST, SWEEP, cakeAt, lamp, lampAt, fresh, on, soon, begun, lost, snow, overheard, begin, step, look, turn, shoot, hold, advice, hint, bar, verdict };
  root.PARTY = api; if (typeof module !== "undefined") module.exports = api;
})(globalThis);
