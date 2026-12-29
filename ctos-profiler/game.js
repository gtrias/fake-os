/* LAMPLIGHTER — the evening: what the visitor has done, who goes where because of it, and what the city writes down. No DOM. */
"use strict";
function GAME(SQUARE, TEXTS) {
  const byId = Object.fromEntries(TEXTS.people.map((p) => [p.id, p])), walks = new Map([...TEXTS.people, ...TEXTS.children].map((p) => [p, SQUARE.walk(p)]));
  const G = {
    t: 0, seen: new Set(), read: {}, asked: new Set(), used: {}, cams: new Set(), jumps: 0, hints: 0, turns: SQUARE.NET.pieces.map((p) => p.turn || 0), quarter: 0,
    open: false, trips: {}, met: false,
  };
  const things = { sign: 0, fountain: 1, radio: 0, lamp: 0, letters: 0 };

  /* A trip that ends: the points, metres a second, when it began and where one looks at the end. */
  function trip(points, v, yaw) {
    const legs = []; let t = 0;
    for (let i = 0; i + 1 < points.length; i++) { const [x, y] = points[i], [x2, y2] = points[i + 1], d = Math.hypot(x2 - x, y2 - y); if (d < .01) continue; legs.push({ t, dur: d / v, x, y, x2, y2, yaw: Math.atan2(x2 - x, y2 - y) }); t += d / v; }
    return { legs, time: t, from: G.t, v, end: { x: points.at(-1)[0], y: points.at(-1)[1], yaw } };
  }
  function along(w, t) {
    if (t >= w.time) return { ...w.end, go: 0, up: 1 };
    let i = w.legs.length - 1; while (i && w.legs[i].t > t) i--; const l = w.legs[i], u = (t - l.t) / l.dur, prev = w.legs[i - 1], s = t - l.t;
    return { x: SQUARE.mix(l.x, l.x2, u), y: SQUARE.mix(l.y, l.y2, u), yaw: prev && s < .3 ? prev.yaw + SQUARE.near(l.yaw - prev.yaw) * s / .3 : l.yaw, go: 1, up: 1, phase: t * w.v * 3.2 };
  }
  const where = (p) => G.trips[p.id] ? along(G.trips[p.id], G.t - G.trips[p.id].from) : SQUARE.place(walks.get(p), G.t + (p.at || 0));
  /* From the round of somebody to one of its corners, the shorter way, and from there on. */
  function leave(p, corner, rest, v, yaw) {
    const w = walks.get(p), r = p.route, now = where(p), t = (((G.t + (p.at || 0)) % w.time) + w.time) % w.time; let k = 0;
    for (const l of w.legs) if (l.t <= t) k = r.findIndex(([x, y]) => x === l.x && y === l.y);
    const n = r.length, ways = [[], []]; for (let i = (k + 1) % n, c = 0; c < n; i = (i + 1) % n, c++) { ways[0].push(r[i]); if (i === corner) break; } for (let i = k, c = 0; c < n; i = (i + n - 1) % n, c++) { ways[1].push(r[i]); if (i === corner) break; }
    const long = (w) => w.reduce((s, q, i) => s + Math.hypot(q[0] - (i ? w[i - 1][0] : now.x), q[1] - (i ? w[i - 1][1] : now.y)), 0);
    G.trips[p.id] = trip([[now.x, now.y], ...(long(ways[0]) < long(ways[1]) ? ways[0] : ways[1]), ...rest], v, yaw);
  }
  const there = (id) => !!G.trips[id] && G.t - G.trips[id].from >= G.trips[id].time;

  function look(id) { if (byId[id]) G.seen.add(id); }
  function read(id) { const p = byId[id]; if (!p?.open.length) return null; const n = G.read[id] || 0; G.read[id] = n + 1; return p.open[n % p.open.length]; }
  function ask(id) { G.asked.add(id); return id === "wray" ? "“Sorry, I cannot stop, I am at work.” There is no telephone in his hands." : byId[id].note; }
  function shut(id) { return !!TEXTS.things[id].east && !G.open; }
  function act(id) {
    if (shut(id)) return "shut"; G.used[id] = (G.used[id] || 0) + 1;
    if (id === "cabinet") return G.open ? "done" : "net";
    if (id === "phone") { if (!G.trips.wray) leave(byId.wray, 1, [[12, 10.6], [20, 12.2], [24.4, 12.4], [26.9, 14.5]], 1.75, .1); return "call"; }
    if (id === "lamp") { things.lamp = G.t; if (!G.trips.edda) leave(byId.edda, 1, [[-16, 10], [-6, 12.2], [4, 12], [13, 12.3], [20, 11.9], [26, 12.6], [28.6, 14.8]], 3.4, -1.6); return "blink"; }
    if (id === "sign") things.sign = (things.sign + 1) % (TEXTS.signs.length - 1); else if (id === "radio") things.radio = (things.radio + 1) % 3; else things[id] = 1 - things[id];
    return id;
  }
  const beside = () => ["wray", "edda"].filter(there).map((id) => byId[id].name.split(", ").reverse().join(" ")).join(", ") || "nobody";
  function small(id) {
    const T = TEXTS.things[id];
    return T.small + ({ sign: TEXTS.signs[things.sign], fountain: things.fountain ? "running" : "holding its breath", radio: ["a voice, very low", "a slow waltz", "the weather at sea"][things.radio], cabinet: "", phone: beside(), lamp: beside(), letters: things.letters ? "HOTEL" : "HOT" }[id]);
  }
  function turn(i) { if (G.open || SQUARE.NET.pieces[i].turn == null) return false; G.turns[i] = (G.turns[i] + 1) % 4; G.quarter++; return true; }
  function unlock() { if (SQUARE.flow(G.turns).open) G.open = true; return G.open; }

  /* What the box at the top asks for: a line, and three hints, each plainer than the one before. */
  function task() {
    const w = !!G.trips.wray, e = !!G.trips.edda, knows = (G.read.edda || 0) > 0;
    if (G.met) return { id: "end", text: "They are going home.", hints: [] };
    if (w && e) return { id: "wait", text: there("wray") && there("edda") ? "There they are." : "They are on their way. Watch.", hints: ["Camera 5 looks at the telephone."] };
    if (w) return { id: "light", text: there("wray") ? "He is on the line. Now bring Edda to him." : "It rings, and he hears it. Now bring Edda there.", hints: ["Read her phone twice: what did he teach her?", "If you are lost, wait under a light. There is a lamp beside the telephone.", "Camera 5, Street lamp 9, Blink."] };
    if (e) return { id: "ring", text: "Edda waits under the lamp. Bring her father.", hints: ["What was his work?", "He never lets a telephone ring.", "Camera 5, Public telephone, Call."] };
    if (G.open) return { id: "bring", text: "The east side is open. Bring the two together.", hints: ["He was a telephone operator. She looks for a light.", "There is a telephone in the east, and a lamp beside it.", "Camera 5: choose the telephone and Call, then the lamp beside it and Blink."] };
    if (knows && G.seen.has("wray")) return { id: "wires", text: "Anselm is lost, and Edda is looking for him. Bring them together. The east side would help, but it is shut.", hints: ["He was a telephone operator, and the telephone is on the east side.", "The wires of the east side end in a grey cabinet, beside the tram stop.", "Camera 6: choose the grey cabinet, then Follow. The map shows it too."] };
    if (knows) return { id: "father", text: "Edda is looking for her father. He has a blue scarf on.", hints: ["Two people wear a blue scarf. One is going home from a game.", "He walks in circles.", "Camera 1: look beside the fountain."] };
    if (G.seen.has("wray")) return { id: "who", text: "Somebody here needs help tonight. Find out who.", hints: ["Some facts are funny. One is not: eleven times round the fountain.", "Who is looking for him? Somebody who runs.", "West side, camera 2: a woman in a red coat. Read her phone."] };
    return { id: "who", text: "Somebody here needs help tonight. Find out who.", hints: ["Look at everybody: point at them, or use the arrow keys. Cameras 1 to 6 see other corners.", "Who runs? Who walks in circles?", "West side, camera 2: a woman in a red coat. Read her phone."] };
  }

  /* The card about the visitor: counts of this visit and one fact that follows from them. */
  function card() {
    const seen = G.seen.size, read = Object.keys(G.read).length, asked = G.asked.size, m = Math.max(1, Math.round(G.t / 60));
    const fact = asked >= 6 ? "Offers help to whoever stands still" : asked === 0 && read <= 1 ? "Helped two people, disturbed nobody" : things.letters ? "Could not leave two letters dark" : read >= 8 ? `Read ${read} phones to be of use to two people` : !things.fountain ? "Told a fountain to hold its breath" : things.sign ? "Moved a tram stop to say something kind" : asked ? "Asked first, helped later" : `Looked at ${seen} ${seen === 1 ? "person" : "people"} to find two`;
    return { name: "Passer-by, One", fact, lines: [`Looked at: ${seen} of ${TEXTS.people.length}`, `Phones read: ${read}   Asked: ${asked}`, `Cameras: ${G.cams.size}   Jumps: ${G.jumps}`, `Seen by: ${asked || "nobody"}   Stayed: ${m} min`] };
  }
  return { G, things, byId, where, there, look, read, ask, act, shut, small, turn, unlock, task, card };
}
if (typeof module !== "undefined") module.exports = GAME;
