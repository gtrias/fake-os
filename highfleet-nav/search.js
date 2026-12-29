// The day of DUNEGLASS: the ship, the callers, the radio and what is on the chart. No drawing here, so test.js can run it alone.
// One unit is one kilometre; x grows to the east and y to the south. Every person here is a grown-up and wants to be found.
"use strict";
(function (root) {
  const R = Math.PI / 180, turnOf = (b) => (b % 360 + 360) % 360, off = (a, b) => turnOf(a - b + 180) - 180;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), bearing = (a, b) => turnOf(Math.atan2(b.x - a.x, a.y - b.y) / R);
  const ahead = (p, b, d) => ({ x: p.x + Math.sin(b * R) * d, y: p.y - Math.cos(b * R) * d });
  const three = (n) => String(Math.round(turnOf(n)) % 360).padStart(3, "0");
  // Where two rays meet, or null.
  function meet(a, b) {
    const s = Math.sin((b.brg - a.brg) * R); if (Math.abs(s) < .2) return null;
    const dx = b.x - a.x, dy = b.y - a.y, cross = (p, q, g) => p * -Math.cos(g * R) - q * Math.sin(g * R), d = Math.sin(a.brg * R) * -Math.cos(b.brg * R) + Math.cos(a.brg * R) * Math.sin(b.brg * R);
    const u = cross(dx, dy, b.brg) / d, v = cross(dx, dy, a.brg) / d; return u > 5 && v > 5 ? ahead(a, a.brg, u) : null;
  }

  const SIGHT = 40, FULL = 1016, PACE = 5;
  const SPEEDS = [0, 60, 110], BANDS = [[30, 49], [50, 79], [80, 109]];
  const PLACES = [
    ["COLD KETTLE", -14, 52, "bed"], ["THIRD PUMP", -196, -128, "drop"], ["NO BOATS", 14, -236, "horn"], ["P31", 118, -356, "mast"], ["SALT GATE", 322, -138, "tool"], ["P44", 172, -72, "mast"],
    ["LOW CHAIR", 246, 82, "drop"], ["MERRIN", -152, 74, "bed"], ["HOLLOW WELL", -288, 158, "drop"], ["ANVIL REST", 62, 226, "tool"], ["P27", 178, 330, "mast"], ["OLD QUAY", -96, 342, "bed"], ["P52", -360, -36, "mast"], ["FAR LANTERN", 402, 228, "horn"], ["TURNSTILE", 404, -318, "horn"], ["P63", -118, -330, "mast"],
  ].map(([name, x, y, icon]) => ({ name, x, y, icon }));
  const ROADS = [[0, 5], [0, 7], [0, 9], [0, 2], [0, 6], [0, 1], [1, 2], [1, 7], [1, 12], [1, 15], [2, 3], [2, 5], [2, 15], [3, 4], [3, 14], [4, 5], [4, 6], [4, 14], [5, 6], [6, 9], [6, 13], [7, 8], [7, 9], [8, 11], [8, 12], [9, 10], [9, 11], [10, 13], [4, 13]];
  // Things a caller can see from the ground. They are on the chart too, so a good listener needs fewer lines.
  const SIGHTS = [{ kind: "ferry", name: "DRY FERRY", x: 268, y: 186 }, { kind: "hills", name: "TWO SPOONS", x: 226, y: -232 }, { kind: "poles", name: "DEAD LINE", x: -196, y: 252, to: { x: -330, y: 330 } }, { kind: "lake", name: "THE PLATE", x: -224, y: -204 }];

  const CALLERS = [
    { name: "WREN", she: true, who: "WREN ABELARD, 52, MENDS PUMPS", x: 256, y: 198, tag: ["WREN A.", "TRUCK", "+ GOAT"], thing: "truck",
      lines: ["HELLO? THIS IS WREN ABELARD, PUMPS AND PIPES. MY TRUCK HAS STOPPED. THERE ARE TWO OF US HERE. THE OTHER ONE IS A GOAT.", "WE SIT IN THE SHADE OF A FERRY. THERE IS NO SEA. THERE IS ONLY THE FERRY. SOMEBODY PAINTED IT LAST YEAR.", "DEPUTY ATE THE MAP. TO BE FAIR, IT WAS A BAD MAP.", "I HAVE FIXED THE RADIO WITH A SPOON. I NOW HAVE NO SPOON."],
      light: "I SAW A LIGHT! DEPUTY SAW IT FIRST AND WANTS THAT WRITTEN DOWN.", horn: "WAS THAT A HORN? DEPUTY ANSWERED. YOU DID NOT MISS MUCH.", seen: "A truck, a woman, and a goat standing on the truck.", end: ["THE GOAT WENT UP THE LADDER FIRST.", "WREN ASKS IF THERE IS TEA. THERE IS."] },
    { name: "AMBROSE", who: "AMBROSE PELL, 67, TUNES PIANOS", x: 208, y: -222, tag: ["AMBROSE P.", "CART", "+ PIANO"], thing: "cart",
      lines: ["GOOD DAY. AMBROSE PELL. I TUNE PIANOS. I HAVE ONE WITH ME, ON A CART. THE HORSE HAS GONE HOME WITHOUT US.", "THERE ARE TWO ROUND HILLS, SIDE BY SIDE. THE SUN CAME UP BETWEEN THEM. PRETTY, AND NO USE AT ALL.", "I AM PLAYING THE LOW NOTES NOW. THEY TRAVEL FURTHER.", "THE SALT HAS GOT INTO THE B FLAT. I TELL YOU THIS IN CONFIDENCE."],
      light: "THERE WAS A LIGHT IN THE SKY! I PLAYED IT A CHORD.", horn: "THAT HORN IS AN E. NEARLY.", seen: "A cart, a piano, and a man who takes a bow.", end: ["THE PIANO CAME UP IN THE CARGO NET.", "IT IS NOW THE HEAVIEST LETTER ON BOARD."] },
    { name: "IDA", she: true, who: "IDA CORK, 38, COUNTS PEOPLE", x: -214, y: 256, tag: ["IDA C.", "BICYCLE", "+ BOOKS"], thing: "bicycle",
      lines: ["IDA CORK, CENSUS OFFICE. PEOPLE IN THIS DISTRICT: ONE. IT IS ME. MY BICYCLE IS IN TWO PARTS.", "I AM AT A LINE OF POLES WITH NO WIRE. I HAVE COUNTED THE POLES. NOBODY ASKED ME TO.", "CORRECTION. PEOPLE IN THIS DISTRICT: ONE. LIZARDS: ELEVEN.", "IF YOU ARE THREE OR MORE ON BOARD, PLEASE HAVE YOUR NAMES READY."],
      light: "ONE LIGHT, WHITE, IN THE SKY. I HAVE WRITTEN IT UNDER VISITORS.", horn: "ONE HORN. FRIENDLY. NOTED.", seen: "A bicycle in two parts, and somebody who counts us.", end: ["SHE COUNTED THE CREW ON THE WAY UP.", "THE DISTRICT IS NOW EMPTY. SHE IS VERY PLEASED."] },
    { name: "BRAM", who: "BRAM ODUYA, 45, RIVAL POST", x: -240, y: -196, tag: ["BRAM O.", "MOTORBIKE", "+ PRIDE"], thing: "motorbike",
      lines: ["BRAM ODUYA, SWIFT AND SONS POST. I AM NOT LOST. I AM RESTING, IN A PLACE I DO NOT KNOW.", "IT IS WHITE HERE, AND FLAT AS A PLATE, AND ROUND. I WALKED ALL THE WAY ROUND IT TO MY OWN BOOTS.", "I HAVE A LETTER FOR YOUR CAPTAIN. IT IS NINE YEARS LATE. THAT IS QUICK, FOR US.", "PLEASE DO NOT TELL MY OFFICE. OR MY MOTHER. SHE IS MY OFFICE."],
      light: "I SAW YOUR LIGHT. SHOWY. PLEASE DO IT AGAIN.", horn: "WE HAVE A HORN LIKE THAT. OURS IS LOUDER.", seen: "A motorbike, and a man in the wrong uniform who waves with both arms.", end: ["HE CARRIED HIS OWN BAG. HE INSISTED.", "THE CAPTAIN HAS READ HIS LETTER TWICE."] },
  ];
  const VOICES = [[34.2, "...AND THAT WAS THE PRICE OF ONIONS."], [44.6, "A MAN PLAYS THE MOUTH ORGAN. HE KNOWS ONE SONG."], [55.1, "SALT GATE TO LOW CHAIR. YOUR MOVE. I TOOK YOUR BISHOP."], [73.5, "WIND 240, FOURTEEN. HAZE LOW. BRING A HAT."], [84.3, "LESSON NINE. WHERE IS THE STATION? THERE IS NO STATION."], [101.7, "LOST, ONE UMBRELLA, BETWEEN MERRIN AND THIRD PUMP. OF GREAT PERSONAL VALUE."]];
  const TUNES = [63.4, 38.9, 95.2, 68.3, 90.6, 41.3];

  /* What the crew says. The first list that fits the moment is used, one line after the other. */
  const CREW = {
    BAIRD: { any: ["A mail ship carries letters. Today it carries somebody home.", "I have been lost twice. Both times I was married to the navigator."], side: ["One line says which way, not how far. Go and stand somewhere else.", "Two ears, two places, one cross. That is the whole trade."], mark: ["Where the lines cross, put a cross. I did not invent it."], ladder: ["Gently now. We are landing a ladder, not a point."] },
    TOLLER: { any: ["The salt hums. After a year you start to hum back.", "I can hear a man in Low Chair losing at chess."], phone: ["That is the telephone. It does not answer itself. I have tried."] },
    NIM: { any: ["Salt. Salt. A pole. Salt.", "From up here everything looks forgiven."], look: ["Nothing yet. I would try the radar, or let Pip have a look."], going: ["I have the good glasses out."] },
    FITCH: { any: ["Port propeller is singing. It is not a good song.", "If you hear a bang, that was me and I meant it."], low: ["The tanks are low. There is a spare. Press SPARE and say nothing to the captain."], side: ["Full ahead costs more oil. So does being late."] },
    PRUE: { any: ["There is soup. There was always soup.", "Whoever it is, they will be hungry. I have cut the bread thick."], come: ["I am putting out one more bowl. Do they eat? Does the goat eat?"] },
    HOLT: { any: ["Four hundred letters and a cheese. The cheese is addressed to nobody.", "Late is a word people use about letters. The letters do not mind."] },
    QUILL: { any: ["I am on my way to a wedding. No, not mine. I am the aunt.", "Do take your time, dear. They cannot start without the ring, and I have the ring."], ladder: ["Oh, do let me hold the lamp."] },
  };
  const CHATTER = [["NIM", "Wind from the side. I am steering a little into it."], ["QUILL", "Is this the part where we are lost as well?"], ["BAIRD", "No, Mrs Quill. This is the part where we go round."], ["FITCH", "Everything that turns is turning."], ["TOLLER", "Quiet on all bands. Good. That means a battery is resting."], ["PRUE", "Soup in ten minutes. Hold on to your spoons."], ["HOLT", "I have sorted the letters by smell. It works better than you think."], ["QUILL", "I had a tent once. I mention it only because of the view."], ["NIM", "I can see our own shadow. It looks well fed."], ["BAIRD", "Listen twice, draw once."]];

  function start(which = 0) {
    const P = CALLERS[which % CALLERS.length], S = { x: P.x, y: P.y };
    const G = { which: which % CALLERS.length, person: P, t: 380, real: 0, held: false, fast: false, ship: { x: 0, y: 0 }, course: null, lever: 0, flown: 0, fuel: 63, spare: true, reserve: 63, warned: false,
      ring: false, next: 1.4, calls: 0, radio: { open: false, band: -1, f: 0, loop: 0, call: null, voice: "" }, kept: [], slip: -1, tool: null, lines: [], marks: [], circles: [],
      seen: false, aboard: false, special: null, radar: { open: false, land: false, on: false, once: 0, sector: false, brg: 90, a: 0, echoes: [] }, flares: 6, flare: null, gliders: [0, 1].map(() => ({ out: false, x: 0, y: 0, to: null, back: false })), filter: false, talk: 0, said: {}, heard: null, news: [] };
    const say = (who, text) => { G.heard = { who, text, at: G.real }; G.news.push("say"); }, tell = (e) => G.news.push(e), cycle = (k, list) => list[(G.said[k] = (G.said[k] ?? -1) + 1) % list.length];

    /* ---- radio ---- */
    const strength = (f = G.radio.f) => { const c = G.radio.call; if (!c || G.radio.band !== c.band) return 0; const d = f - c.f; return .84 * Math.exp(-((d / .55) ** 2)) + .16 * Math.exp(-((d / 7) ** 2)); };
    const facing = () => { const c = G.radio.call; return c ? Math.max(0, 1 - Math.abs(off(G.radio.loop, c.brg)) / 95) ** 1.6 : 0; };
    const clear = () => strength() > .86, needle = () => clear() ? .06 + .94 * facing() : strength() * .12;
    function lift() {
      const r = G.radio; if (r.open) return hang(); r.open = true; G.tool = null; G.radar.open = false; G.held = false;
      if (G.ring) { G.ring = false; G.calls++; const f = TUNES[(G.calls + G.which * 2) % TUNES.length]; r.call = { n: G.calls, f, band: BANDS.findIndex(([a, b]) => f >= a && f < b + 1), brg: bearing(G.ship, S), left: G.calls === 1 ? 150 : 100, all: G.calls === 1 ? 150 : 100, special: G.special }; G.special = null; r.band = -1; r.f = 0; r.voice = ""; }
      tell("click");
    }
    function hang() { const r = G.radio; r.open = false; if (r.call) { r.call = null; G.next = 6; say("TOLLER", `You put it down on ${P.name}. ${P.she ? "She" : "He"} will try again.`); } tell("click"); }
    function band(i) { const r = G.radio; if (!r.open) return; r.band = i; r.f = BANDS[i][0] + 5; tune(0); tell("click"); if (r.call && i !== r.call.band) say("TOLLER", "Nobody on that band. Look for the lamp that blinks."); }
    function tune(d) {
      const r = G.radio; if (r.band < 0) return; const [a, b] = BANDS[r.band]; r.f = Math.round(Math.min(b + .95, Math.max(a, r.f + d)) * 100) / 100;
      const v = VOICES.find(([f]) => Math.abs(f - r.f) < .3), was = r.voice; r.voice = v ? v[1] : ""; if (r.voice && r.voice !== was) { G.heard = { who: "RADIO", text: r.voice, at: G.real }; tell("say"); }
    }
    const loop = (d) => { G.radio.loop = turnOf(G.radio.loop + d); };
    const gaps = (s) => s.split(" ").map((w, i) => (i * 7 + 3) % 5 < 2 ? "-".repeat(Math.min(4, w.length)) : w).join(" ");
    function store(brg, rough) {
      const c = G.radio.call, text = c.special ?? P.lines[(c.n - 1) % P.lines.length]; G.kept.push({ x: G.ship.x, y: G.ship.y, brg: Math.round(turnOf(brg)) % 360, text: rough ? gaps(text) : text, t: G.t, rough, error: off(brg, c.brg) });
      G.slip = G.kept.length - 1; G.radio.call = null; G.next = Infinity; say(P.name, G.kept.at(-1).text); tell("keep");
    }
    function keep() {
      const c = G.radio.call; if (!c) return false; if (!clear()) { say("TOLLER", "Only hiss. Turn the big knob first."); return false; }
      const d = Math.abs(off(G.radio.loop, c.brg)); if (d > 25) { say("TOLLER", "The needle is low. Turn the wheel until it stands up."); return false; }
      store(G.radio.loop, d > 6); return true;
    }
    function rough() { const c = G.radio.call; if (!c) return false; store(c.brg + (c.n % 2 ? 11 : -12), true); say("TOLLER", "Half the words, and a rough direction. It will do for a start."); return true; }

    /* ---- the chart ---- */
    // The kept bearing a line belongs to: it starts where the ship listened and goes the same way.
    const belongs = (l) => G.kept.findLastIndex((k) => dist(k, l) < 9 && Math.abs(off(l.brg, k.brg)) <= 4);
    function draw(a, b) { const l = { x: a.x, y: a.y, brg: bearing(a, b), long: dist(a, b), t: G.t }; if (l.long < 6) return null; l.of = belongs(l); G.lines.push(l); tell("pencil"); if (l.of >= 0) G.slip = -1; else { const k = G.kept.at(-1); if (k && dist(k, l) < 9) say("BAIRD", `That line says ${three(l.brg)}. The wheel said ${three(k.brg)}. Rub it out, or draw another.`); } return l; }
    function mark(p) { const m = { x: p.x, y: p.y, t: G.t }; G.marks.push(m); tell("pencil"); return m; }
    const good = () => G.lines.filter((l) => l.of >= 0);
    // Where the good lines cross. Of all pairs, the one where a small mistake costs least: near, and with a wide angle.
    function cross() { const g = good(); let best = null, cost = 1e4; for (let i = 0; i < g.length; i++) for (let j = 0; j < i; j++) { const s = Math.abs(Math.sin((g[i].brg - g[j].brg) * R)), p = meet(g[i], g[j]); if (!p || s < .3 || Math.hypot(p.x, p.y) > 520) continue; const k = (dist(p, g[i]) + dist(p, g[j])) / s; if (k < cost) { cost = k; best = p; } } return best; }
    function rub(p, near = 14) {
      const far = (l) => { const u = Math.max(0, Math.min(l.long, (p.x - l.x) * Math.sin(l.brg * R) - (p.y - l.y) * Math.cos(l.brg * R))); return dist(p, ahead(l, l.brg, u)); }; let best = null, d = near;
      for (const [list, f] of [[G.marks, (m) => dist(m, p)], [G.lines, far], [G.circles, (k) => Math.min(Math.abs(dist(k, p) - k.r), dist(k, p))]]) for (const it of list) if (f(it) < d) { d = f(it); best = [list, it]; }
      if (best) { best[0].splice(best[0].indexOf(best[1]), 1); tell("rub"); } return !!best;
    }

    /* ---- the ship ---- */
    const limit = (p) => ({ x: Math.max(-560, Math.min(560, p.x)), y: Math.max(-480, Math.min(480, p.y)) });
    function sail(p) { if (G.aboard) return; if (G.radio.open) lift(); p = limit(p); if (dist(p, G.ship) < 2) return; G.course = p; if (!G.lever) G.lever = 2; G.held = false; tell("engine"); }
    const along = () => { const l = G.kept.at(-1); if (l) sail(ahead(l, l.brg, 60)); };
    function lever(n) { G.lever = Math.max(0, Math.min(2, n)); if (!G.lever) G.fast = false; tell("engine"); }
    const speed = () => !G.course || G.radio.open || G.held ? 0 : G.fuel > 0 ? SPEEDS[G.lever] : Math.min(35, SPEEDS[G.lever]);
    function pour() { if (!G.spare) { say("FITCH", "That was the spare. There is no spare spare."); return; } G.spare = false; G.fuel = Math.min(100, G.fuel + 30); G.warned = false; say("FITCH", "Spare tank is in. I heard nothing, I saw nothing."); tell("click"); }
    const reach = () => G.fuel / 100 * FULL;
    function fire(colour = 0, n = 1) { if (G.flare || G.aboard) return; if (!G.flares) { say("NIM", "No flares left. We could wave."); return; } G.flares = Math.max(0, G.flares - n); G.flare = { x: G.ship.x, y: G.ship.y, at: G.real, colour }; tell("flare"); answer("light", 330, "Lovely. Nobody saw it but us."); }
    function horn() { tell("horn"); answer("horn", 70, "Nice and loud. Nobody near enough to be annoyed."); }
    function answer(kind, far, none) { if (G.seen || G.ring || G.radio.open) return; const last = G.kept.at(-1); if (dist(G.ship, S) < far && !(last && dist(last, G.ship) < 40)) { G.next = 1.5; G.special = P[kind]; } else say("NIM", last && dist(last, G.ship) < 40 ? "We have a line from here. Fire it from another place." : none); }
    function send(i) { const g = G.gliders[i], m = G.marks.at(-1), to = m ?? G.course; if (g.out) return; if (!to || dist(to, G.ship) < 4) { say("NIM", "Pip goes to the last mark on the chart. Put one there first."); return; } Object.assign(g, { out: true, back: false, x: G.ship.x, y: G.ship.y, to: { x: to.x, y: to.y } }); say("NIM", `${i ? "Squeak" : "Pip"} is away. Small glider, large opinions.`); tell("engine"); }
    function ladder() { if (G.aboard) return false; if (!G.seen || dist(G.ship, S) > 8 || speed()) { say("BAIRD", G.seen ? "Closer first. The ladder is long, not magic." : "There is nobody under us. Leave the ladder up."); return false; } G.aboard = true; G.tool = null; G.course = null; G.lever = 0; G.fast = false; G.radio.open = G.radar.open = false; G.slip = -1; tell("ladder"); return true; }
    function sighted(who, from) { if (G.seen) return; G.seen = true; G.ring = false; G.next = Infinity; G.special = null; G.fast = false; say(who, `${from}${P.seen}`); tell("seen"); }

    /* ---- radar: an echo comes back when the beam passes ---- */
    const far = () => G.radar.sector ? 140 : 90;
    const targets = () => [...PLACES.filter((p) => p.icon === "mast").map((p) => ({ x: p.x, y: p.y, kind: "mast" })), ...SIGHTS.filter((s) => s.kind === "ferry").map((s) => ({ x: s.x, y: s.y, kind: "ferry" })), ...(G.radar.land && !G.aboard ? [{ ...S, kind: "person" }] : [])];
    function sweep(dt) {
      const r = G.radar; if (!r.open || !r.on) return; const was = r.a, d = dt * 60; let a = was + d; if (r.sector) { const half = 30, rel = (r.s ??= 0) + d; r.s = rel % 120; a = r.brg - half + (r.s < 60 ? r.s : 120 - r.s); } r.a = turnOf(a);
      for (const t of targets()) { const k = dist(G.ship, t), b = bearing(G.ship, t); if (k > far() || k < 1) continue; const x = off(b, was), y = off(b, a); if (Math.sign(x) !== Math.sign(y) && Math.abs(x) < 40) { r.echoes = r.echoes.filter((e) => e.kind !== t.kind || Math.abs(off(e.b, b)) > 1); r.echoes.push({ b, k, at: G.real, kind: t.kind }); tell("echo"); } }
      r.echoes = r.echoes.filter((e) => G.real - e.at < 7); if (r.once) { r.once -= d; if (r.once <= 0) { r.once = 0; r.on = false; } }
    }

    /* ---- time ---- */
    function pass(dt) { // dt in seconds of the visitor
      if (G.aboard) { G.real += dt; return; } if (G.held) return; G.real += dt; sweep(dt); const r = G.radio;
      if (r.open) { G.t += dt * .4; if (r.call && (r.call.left -= dt) <= 0) { r.call = null; G.next = 7; say("TOLLER", "Gone. The battery is tired. We will get another call."); tell("lost"); } return; }
      const min = dt * PACE * (G.fast ? 3 : 1), v = speed(); G.t += min;
      if (v) {
        const go = Math.min(v * min / 60, dist(G.ship, G.course)), p = ahead(G.ship, bearing(G.ship, G.course), go), empty = G.fuel <= 0; G.ship = p; G.flown += go; if (!empty) G.fuel = Math.max(0, G.fuel - go * 100 / FULL * (G.lever === 1 ? .75 : 1));
        if (G.fuel < 25 && !G.warned) { G.warned = true; say("FITCH", G.spare ? "Tanks are low. There is a spare. Press SPARE." : "Tanks are low. After this we fly on wind."); } if (!empty && !G.fuel) say("FITCH", "That was the last of it. The wind is free, and slow.");
        if (dist(p, G.course) < .5) { G.course = null; G.fast = false; tell("arrive"); }
        if ((G.talk += dt) > 7.5 && !(G.heard && G.real - G.heard.at < 6)) { G.talk = 0; const c = CHATTER[G.said.chat = (G.said.chat ?? -1) + 1]; if (c) say(...c); }
      }
      if (!G.seen && dist(G.ship, S) < SIGHT) sighted("NIM", "There! ");
      for (const [i, g] of G.gliders.entries()) if (g.out) {
        const to = g.back ? G.ship : g.to, go = Math.min(380 * min / 60, dist(g, to)); Object.assign(g, ahead(g, bearing(g, to), go)); if (!G.seen && dist(g, S) < 25) sighted(i ? "SQUEAK" : "PIP", "Found! ");
        if (dist(g, to) < 1) { if (g.back) g.out = false; else { g.back = true; if (!G.seen) say(i ? "SQUEAK" : "PIP", "Only salt here. Coming home."); } }
      }
      if (G.flare && G.real - G.flare.at > 5) G.flare = null;
      if (!G.seen && !G.ring) {
        if (G.next < Infinity) { if ((G.next -= dt) <= 0) { G.ring = true; G.fast = false; tell("ring"); } }
        else if (G.kept.length && good().some((l) => l.of === G.kept.length - 1)) { const d = Math.min(...G.kept.map((k) => dist(k, G.ship))); if (cross() ? step() === "look" && dist(G.kept.at(-1), G.ship) > 20 : d > 62 && !G.course || d > 270) G.next = cross() ? 5 : .8; }
      }
    }

    /* ---- what to do now: one sentence and up to three buttons ---- */
    // A place at one side of the last line, not too far, from where a second line crosses it well.
    function side() {
      const l = good().at(-1); if (!l) return null; const guess = ahead(l, l.brg, 290); let best = null, most = .1;
      for (const p of PLACES) { const d = dist(p, G.ship); if (d < 66 || d > 270 || G.kept.some((k) => dist(k, p) < 66)) continue; const wide = Math.abs(Math.sin((bearing(p, guess) - l.brg) * R)) - d / 900; if (wide > most) { most = wide; best = p; } } return best;
    }
    function step() {
      const r = G.radio, k = G.kept, x = cross(), m = G.marks.at(-1), n = P.name;
      if (G.aboard) return "end"; if (r.open) { if (!r.call) return "hang"; if (r.band !== r.call.band) return "band"; return clear() ? "loop" : "tune"; }
      if (G.seen) return dist(G.ship, S) < 8 && !speed() ? "ladder" : G.course && dist(G.course, S) < 8 && speed() ? "coming" : "come";
      if (G.ring) return "phone"; if (!k.length) return "early"; if (!good().some((l) => l.of === k.length - 1)) return G.tool === "ruler" ? "ruling" : "rule";
      if (!x) return G.course && speed() ? "flying" : G.next < 3 ? "wait" : "side"; if (!m || k.at(-1).t > m.t && dist(m, x) > (k.length > 2 ? 10 : 30)) return G.tool === "pencil" ? "marking" : "mark";
      if (G.course && speed()) return dist(G.course, m) < 12 ? "going" : "flying"; const l = k.at(-1); if (l.t > m.t && dist(l, G.ship) < 20) return "along"; return dist(G.ship, m) < 12 || l.t > m.t ? "look" : "go";
    }
    const SAY = {
      early: () => "Morning on the mail ship Slow Margaret. The radio is quiet.", phone: () => G.calls ? "The telephone is blinking again. Lift it." : "The telephone is blinking. Somebody out there is calling. Lift it.",
      band: () => "A lamp blinks under one of the three band keys. Press that key.", tune: () => "Turn the big knob until HOW CLEAR stands highest.", loop: () => "Now the wheel below: turn it until the white meter stands highest. Then press KEEP.",
      hang: () => G.kept.length ? `You have the words and a bearing: ${three(G.kept.at(-1).brg)}. Put the telephone back.` : "Nobody on the air. Put the telephone back.",
      rule: () => `${G.person.name} is somewhere along ${three(G.kept.at(-1).brg)} degrees. Take the ruler.`, ruling: () => `Turn the line to ${three(G.kept.at(-1).brg)} and put it down.`,
      wait: () => "Engines off. Everybody listens.",
      side: () => good().length > 1 ? "The lines run side by side. Fly further to one side, and listen again." : "One line says which way, not how far. Fly to one side and listen again. Click the chart to set a course.", flying: () => "Flying. The telephone will blink when there is something to hear.",
      mark: () => "The lines cross. Take the pencil and put an X there.", marking: () => "Put the X where the lines cross.", go: () => "Fly to your X. Click it, or use the button.", going: () => "Flying to your X. Keep an eye on the yellow ring: that is as far as Nim can see.",
      along: () => `The voice is strong here: ${G.person.name} is close. Follow the new line.`,
      look: () => "Nobody here yet. Look with the radar, send a glider to the X, or fire a flare and wait for the telephone.", come: () => `There! ${P.name} is on the chart. Fly over.`, coming: () => `Flying to ${P.name}.`, ladder: () => `${P.name} is right below. Lower the ladder.`, end: () => `${P.name} is aboard. Well listened.`,
    };
    // The crew: help for the moment when there is some, and otherwise company.
    function ask(name) {
      const c = CREW[name], s = step(), r = G.radio;
      if (name === "TOLLER" && r.call) { if (r.band !== r.call.band) return say(name, `Try the ${["first", "middle", "last"][r.call.band]} band.`); if (!clear()) return say(name, r.call.f > r.f ? "Higher up the dial." : "Lower down the dial."); const d = off(r.call.brg, r.loop); return say(name, Math.abs(d) < 3 ? "That is the one. Press KEEP." : `${Math.abs(d) > 40 ? "A long way" : "A little"} to the ${d > 0 ? "right" : "left"}.`); }
      const moment = name === "FITCH" && G.fuel < 25 && G.spare ? "low" : { side: "side", flying: "going", going: "going", mark: "mark", marking: "mark", come: "come", coming: "come", ladder: "ladder", phone: "phone", look: "look" }[s]; const list = c[moment] ?? c.any; say(name, cycle(name + (c[moment] ? moment : ""), list));
    }
    const clock = (t = G.t) => `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
    function report() {
      const x = cross(), miss = x ? Math.max(1, Math.round(dist(x, S))) : null, late = G.t > 380 + 14 * 60;
      return [`${clock()}. ${P.name} IS ABOARD.`, ...P.end, miss ? `YOUR LINES CROSSED ${miss} KM FROM ${P.she ? "HER" : "HIS"} BOOTS.` : "YOU FOUND THE PLACE WITHOUT A CROSS. NIM CALLS THAT LUCK.", `${G.kept.length} ${G.kept.length === 1 ? "CALL" : "CALLS"} HEARD. ${Math.round(G.flown)} KM FLOWN.${late ? " THE SOUP IS COLD." : " THE SOUP IS STILL WARM."}`];
    }
    return { G, S, lift, band, tune, loop, keep, rough, strength, facing, clear, needle, draw, mark, rub, cross, good, sail, along, lever, speed, pour, reach, fire, horn, send, ladder, far, pass, side, step, sentence: () => SAY[step()](), ask, clock, report, say, take: () => G.news.splice(0) };
  }
  const api = { start, dist, bearing, ahead, off, three, meet, PLACES, ROADS, SIGHTS, CALLERS, VOICES, CREW, CHATTER, BANDS, TUNES, SIGHT, FULL };
  if (typeof module === "object") module.exports = api; else root.Search = api;
})(globalThis);
