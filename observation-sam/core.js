"use strict";
/* The rules: what the station knows, what can be connected, the flight of the probe, the clamp, the story. No page.
   step(dt) moves the time; the visitor's hand comes in through turn, zoom, move, act and the others.
   What happened for the page (words, sounds) waits in `events`. */
const Core = (() => {
  const node = typeof module === "object", { M, V } = node ? require("./solid.js") : Solid, S = node ? require("./station.js") : Station;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LINK = Object.fromEntries(S.LINKS.map((l) => [l.id, l]));
  const PLACES = [["NOD-04", "NOD"], ["WKS-02", "WKS"], ["DCK-09", "DCK"], ["EXT", "OUT"]];

  /* times measured on the trailer, in seconds */
  const T = { signal: 33 / 30, dot: .8, tape: 17 };
  /* provisional ones */
  const P = { cut: .28, look: .7, hatch: 1.6, clamp: 60, mark: 6, hook: .45, later: 2.6 };
  /* the signal, picture by picture at 30 a second: how far it leans over its own height, and how far the picture has rolled, in lines of 1080 */
  const LEAN = [2, 23, 27, 39, 29, 6, 62, 5, 28, 38, 23, 43, 21, 7, 6, 5, 4, 4, 5, 4, 5, 4, 6, 6, 5, 4, 4, 4, 4, 5, 4, 5, 5], ROLL = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 282, 308, 211, 183, 171, 136, 188, 249, 247, 202, 221, 0, 0, 0, 0, 0, 0, 0];
  const ORDER = [0, 4, 2, 6, 1, 5, 3, 7];

  const GOALS = [
    { id: "hatch1", text: "Nerea Pons does not answer. Find her.", hint: "HATCH 1 is shut. Connect to it." },
    { id: "laptop", text: "Nerea was in the workshop.", hint: "Her laptop is still on. Connect to it." },
    { id: "probe", text: "The dock has no cameras. Something has to fly there.", hint: "Connect to PEGTOP, the free probe." },
    { id: "hatch2", text: "Take PEGTOP to the dock.", hint: "HATCH 2 is in the way. Go near and connect." },
    { id: "found", text: "Look for Nerea in the dock.", hint: "Fly through HATCH 2." },
    { id: "headset", text: "There she is. Her headset has lost its link.", hint: "Go near and connect to the HEADSET." },
    { id: "bus", text: "Give the dock its cameras back.", hint: "Connect to the CAMERA LINE on her desk." },
    { id: "clamp", text: "The ferry hangs on the clamp. Look at it from outside.", hint: "Find the far end of the station, and connect to the CLAMP." },
    { id: "free", text: "Open the eight hooks.", hint: "When a mark lights up, choose its hook and open it." },
    { id: "end", text: "GULL is free, with Nerea on board.", hint: "The house is quiet. Look around, or start again." },
  ];
  const TAPE = [[1.2, "Is it on? The red light. Good."], [4.2, "CARETAKER, if you see this, the links are down on the dock side."], [8, "I am going there to free the ferry by hand."], [11.4, "The probe in the workshop still flies. Send me PEGTOP."], [15, "I will be the one in orange."]];

  function create({ calm = false } = {}) {
    const G = {
      calm, t: 0, scene: "cam", at: 0, out: 1, aim: S.CAMS.map((c, i) => ({ yaw: 0, pitch: i === 2 ? .16 : 0, zoom: i === 2 ? .06 : .25 })), outAim: S.OUT.map(() => ({ yaw: 0, pitch: 0, zoom: .1 })), cut: 1, glide: null,
      done: {}, hatch: { hatch1: 0, hatch2: 0 }, say: null, queue: [], events: [], signal: null, signals: 0, tape: 0, back: null, lamp: 1,
      probe: { p: S.inRoom("WKS", [-.38, .3, .15]), v: [0, 0, 0], yaw: -.5, pitch: 0, roll: 0, spin: [0, 0, 0], auto: null }, push: [0, 0, 0], spin: [0, 0, 0],
      her: { place: "desk", look: 0 }, hooks: null, ferry: 0, later: 0, black: 0,
    };
    const has = (k) => !!G.done[k], tell = (kind, more = {}) => G.events.push({ kind, ...more });
    const speak = (who, text, time = 2.2 + text.length * .055) => { G.queue.push({ who, text, time }); };
    const goal = () => GOALS.find((g) => !has(g.id)) ?? GOALS.at(-1);
    const inside = () => G.scene === "cam" || G.scene === "out", list = () => G.scene === "out" ? S.OUT : S.CAMS;
    const cam = () => G.scene === "out" ? S.OUT[G.out] : S.CAMS[G.at], aim = () => G.scene === "out" ? G.outAim[G.out] : G.aim[G.at];
    const live = (c) => c.id === "NOD-04" || (c.id === "WKS-02" ? has("hatch1") : c.id === "DCK-09" ? has("bus") : has("bus"));
    const known = (place) => place === "NOD" || (place === "WKS" ? has("hatch1") : has("bus"));
    const hasAngle = (k) => S.CAMS.some((c) => c.id === cam().id && c.letter === k && live(c)), roomName = () => PLACES.find((p) => p[1] === probeRoom())[0].split("-");
    const place = () => G.scene === "out" ? "OUT" : G.scene === "probe" ? probeRoom() : { "NOD-04": "NOD", "WKS-02": "WKS", "DCK-09": "DCK" }[S.CAMS[G.at].id];
    const probeRoom = () => { const z = G.probe.p[2]; return z > -S.STEP / 2 ? "NOD" : z > -1.5 * S.STEP ? "WKS" : "DCK"; };

    /* the eye of this moment: a matrix and the width of its view */
    function eye() {
      if (G.scene === "probe") { const p = G.probe; return { m: M.eye(p.p, p.yaw, p.pitch, p.roll), fov: 1.75 }; }
      const c = cam(), a = aim(); return { m: M.eye(c.p, c.yaw + a.yaw, c.pitch + a.pitch), fov: c.fov[0] + (c.fov[1] - c.fov[0]) * a.zoom };
    }
    const seen = (p) => { const e = eye(), q = M.at(M.back(e.m), p), t = Math.tan(e.fov / 2); return { x: q[0] / -q[2] / t, y: q[1] / -q[2] / t, far: -q[2] }; }; // x from −1 to 1; y in the same unit
    const spot = (l) => l.id === "probe" && !has("probe") ? G.probe.p : l.at;
    /* what can be connected from here: what is still useful and in this room */
    function links() {
      const here = place(); return S.LINKS.filter((l) => {
        if (l.room !== here) return false;
        if (l.id === "headset") return G.scene === "probe" && has("found") && !has("headset");
        if (l.id === "bus") return has("headset") && !has("bus") && G.scene === "probe"; if (l.id === "clamp") return !has("free");
        if (l.id === "probe") return G.scene === "cam"; if (l.id === "laptop") return G.scene === "cam" || true; if (l.id === "panel") return G.scene === "cam";
        return !has(l.id);
      });
    }
    const facing = (l) => { const s = seen(spot(l)), reach = G.scene === "probe" ? 2.3 : 99; return s.far > .3 && s.far < reach && Math.hypot(s.x, s.y * 1.5) < (G.scene === "probe" ? .4 : .27) ? s : null; };
    function focus() { // the one nearest to the cross
      if (G.scene !== "cam" && G.scene !== "out" && G.scene !== "probe" || G.black > 0) return null; let best = null, d = 9;
      for (const l of links()) { const s = facing(l); if (s && Math.hypot(s.x, s.y) < d) { d = Math.hypot(s.x, s.y); best = l; } } return best;
    }
    const wanted = () => { const all = links(), g = goal().id; return all.find((l) => l.id === g) ?? all.find((l) => !has(l.id)) ?? all[0]; };

    function cut(scene, index) { G.scene = scene; if (scene === "cam" && index !== undefined) G.at = index; if (scene === "out" && index !== undefined) G.out = index; G.cut = 0; G.glide = null; tell("cut", { scene }); }
    function go(name) { // a place, by its room
      if (!known(name)) { tell("no"); return false; }
      if (name === "OUT") cut("out", G.out); else cut("cam", S.CAMS.findIndex((c) => c.id === PLACES.find((p) => p[1] === name)[0])); return true;
    }
    function angle(letter) {
      if (!inside()) return false; const all = list(), id = cam().id.slice(0, 3), i = G.scene === "out" ? all.findIndex((c) => c.letter === letter) : all.findIndex((c) => c.id === cam().id && c.letter === letter);
      if (i < 0 || !live(all[i])) { tell("no"); return false; } if (i !== (G.scene === "out" ? G.out : G.at)) cut(G.scene, i); return !!id;
    }
    function next(d = 1) { if (!inside()) return; const all = list(), same = all.map((c, i) => i).filter((i) => G.scene === "out" || all[i].id === cam().id), now = same.indexOf(G.scene === "out" ? G.out : G.at); cut(G.scene, same[(now + d + same.length) % same.length]); }
    function turn(yaw, pitch) { G.glide = null; G.mine = true; if (G.scene === "probe") { G.probe.auto = null; G.probe.yaw += yaw; G.probe.pitch = clamp(G.probe.pitch + pitch, -1.3, 1.3); return; } if (!inside()) return; const a = aim(), c = cam(); a.yaw = clamp(a.yaw + yaw, -c.turn[0], c.turn[0]); a.pitch = clamp(a.pitch + pitch, -c.turn[1], c.turn[1]); }
    function zoom(d) { if (!inside()) return; G.glide = null; const a = aim(); a.zoom = clamp(a.zoom + d, 0, 1); }

    /* the camera of this moment, straight to a place */
    function aimAt(p, zoom) { const c = cam(), [y, x] = M.aim(c.p, p); Object.assign(aim(), { yaw: clamp(near(y - c.yaw), -c.turn[0], c.turn[0]), pitch: clamp(x - c.pitch, -c.turn[1], c.turn[1]), zoom }); }
    /* Enter: connect to what is in the frame, if it is the next thing to do or the visitor put it there; else turn, or fly, to the next thing */
    function act() {
      if (G.black > 0) return; if (G.scene === "tape") return G.tape > 1 ? leave() : undefined; if (G.scene === "clamp") return trigger();
      const l = focus(); if (l && (l.id === goal().id || G.mine)) return connect(l.id);
      G.mine = false;
      if (G.scene === "probe") { G.probe.auto = true; tell("seek"); return; }
      const g = goal(), w = wanted(), home = { hatch1: "NOD", laptop: "WKS", probe: "WKS", clamp: "OUT" }[g.id];
      if (home && home !== place()) return go(home); if (g.id === "hatch2" || g.id === "found" || g.id === "headset" || g.id === "bus") return cut("probe");
      if (g.id === "free") return cut("clamp"); if (!w) { next(); return; }
      if (!sight(w)) { const i = list().findIndex((c, i) => (G.scene === "out" || c.id === cam().id) && live(c) && sight(w, i)); if (i >= 0) cut(G.scene, i); }
      face(w, w.id === "clamp" ? .62 : .35); tell("seek");
    }
    /* turn to something that can be connected */
    function face(l, zoom = 0) {
      if (G.scene === "probe") { const p = G.probe, [y, x] = M.aim(p.p, spot(l)); p.auto = null; p.yaw += near(y - p.yaw); p.pitch = clamp(x, -1.3, 1.3); return; }
      const c = cam(), a = aim(), [y, x] = M.aim(c.p, spot(l)); G.glide = { id: l.id, t: 0, from: { ...a }, to: { yaw: clamp(near(y - c.yaw), -c.turn[0], c.turn[0]), pitch: clamp(x - c.pitch, -c.turn[1], c.turn[1]), zoom: Math.max(a.zoom, zoom) } };
    }
    const near = (a) => { a %= 2 * Math.PI; return a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a; };
    const sight = (l, i = G.scene === "out" ? G.out : G.at) => { const c = list()[i], [y, p] = M.aim(c.p, spot(l)); return Math.abs(near(y - c.yaw)) < c.turn[0] + .12 && Math.abs(p - c.pitch) < c.turn[1] + .1; };

    function reach(id) { if (has(id)) return false; G.done[id] = true; tell("goal", { id }); return true; }
    function connect(id) {
      tell("link", { id }); G.glide = null; G.mine = false; G.queue = []; G.probe.auto = null;
      if (id === "hatch1" && reach(id)) { signal(); speak("CARETAKER", "HATCH 1 opens. WKS-02 has two cameras."); G.after = { t: P.hatch + 1.3, run: () => go("WKS") }; }
      if (id === "panel") { G.lamp = G.lamp > .5 ? .25 : 1; speak("CARETAKER", G.lamp > .5 ? "Lamps of NOD-04 at full." : "Lamps of NOD-04 at a quarter. It saves 60 watts.", 2.6); }
      if (id === "laptop") { reach(id); G.back = G.scene; cut("tape"); G.tape = 0; }
      if (id === "probe") { if (!has("laptop")) speak("CARETAKER", "There was a recording on the laptop. It can wait."); reach("laptop"); reach(id); cut("probe"); speak("CARETAKER", "PEGTOP answers. Battery at 71 percent."); }
      if (id === "hatch2" && reach(id)) speak("CARETAKER", "HATCH 2 opens. It is dark on the other side.");
      if (id === "headset" && reach(id)) { signal(); speak("NEREA", "CARETAKER? At last. My suit kept calling and nobody was there."); speak("NEREA", "I am well. Only cold. Can you take the cameras? The line is here on my desk."); }
      if (id === "bus" && reach(id)) { speak("NEREA", "Good, now you have eyes. The ferry hangs on eight hooks and I can not turn them from here."); speak("NEREA", "Look at the clamp from outside, and open them for me."); G.after = { t: 1.4, run: () => { cut("cam", S.CAMS.findIndex((c) => c.id === "DCK-09")); } }; }
      if (id === "clamp") { reach(id); cut("clamp"); open(); }
    }
    function signal() { if (G.signals < 3) G.signals++; G.signal = 0; tell("signal"); }
    function leave() { if (G.scene === "tape") { G.say = null; tell("hush"); cut("cam", G.back === "cam" || !G.back ? G.at : 2); if (G.back === "probe") G.scene = "probe"; speak("CARETAKER", "She went to the dock. No camera answers there."); } else if (G.scene === "probe") cut("cam", 2); else if (G.scene === "clamp") cut("out", 1); }

    /* ---- the clamp ---- */
    function open() { G.hooks = { left: P.clamp, open: Array(8).fill(false), swing: Array(8).fill(0), pick: 2, mark: null, markAt: 0, wait: 1.2, turn: 0, note: "", over: false }; }
    const nextMark = () => { const h = G.hooks, rest = ORDER.filter((i) => !h.open[i]); h.mark = rest.length ? rest[h.turn % rest.length] : null; h.markAt = 0; if (rest.length) tell("mark", { hook: h.mark }); };
    function pick(i) { const h = G.hooks; if (G.scene !== "clamp" || !h || h.over) return; h.pick = (i + 8) % 8; tell("pick"); }
    function trigger() {
      const h = G.hooks; if (G.scene !== "clamp" || !h) return; if (h.over) { if (!has("free")) open(); return; }
      if (h.open[h.pick]) { h.note = "This hook is open."; tell("no"); return; }
      if (h.pick !== h.mark) { h.left = Math.max(.01, h.left - 3); h.note = h.mark === null ? "Wait for a mark. 3 seconds lost." : "No mark on this hook. 3 seconds lost."; tell("no"); return; }
      h.open[h.pick] = true; h.mark = null; h.wait = P.hook; h.turn = 0; h.note = `Hook ${h.pick + 1} is open.`; tell("hook", { hook: h.pick, count: h.open.filter(Boolean).length });
      if (h.open.every(Boolean)) { h.over = true; h.note = "All eight hooks are open."; reach("free"); speak("NEREA", "Eight of eight. I heard them go. I am going aboard."); G.after = { t: 4.4, run: () => { G.black = P.later; G.her.place = "ferry"; G.queue = []; G.say = null; tell("later"); } }; }
    }

    /* ---- the probe ---- */
    const R = [1.32, 1.0], ROOMS = Object.values(S.ROOM), free = (p) => {
      const [x, y, z] = p; for (const [id, gate] of [["hatch1", ROOMS[0]], ["hatch2", ROOMS[1]]]) if (G.hatch[id] < .8 && Math.abs(z - (gate - S.L / 2 - .36)) < .32) return false;
      if (Math.abs(x) < .34 && Math.abs(y) < .34 && z < ROOMS[0] + 2.4 && z > ROOMS[2] - 2.3) return solid(p);
      return ROOMS.some((c) => Math.abs(z - c) < S.L / 2 - .22) && Math.abs(x) < R[0] && Math.abs(y) < R[1] && Math.abs(x) + Math.abs(y) < 1.95 && solid(p);
    };
    const BLOCKS = [[S.inRoom("DCK", [-1.2, -.7, -.85]), [.66, .82, 1.1]], [S.inRoom("DCK", [1.1, -.75, -.9]), [.45, .65, 1.1]], [S.inRoom("WKS", [1.02, -.3, -2.3]), [.6, .6, .5]], [S.inRoom("WKS", [.4, -1.1, .4]), [1.1, .4, 1.4]], [S.inRoom("NOD", [.55, -1, -2.1]), [.6, .35, .5]], [S.inRoom("NOD", [-1.25, 0, -1.5]), [.5, 1.3, .6]]];
    const solid = (p) => !BLOCKS.some(([c, s]) => Math.abs(p[0] - c[0]) < s[0] && Math.abs(p[1] - c[1]) < s[1] && Math.abs(p[2] - c[2]) < s[2]) && (G.her.place !== "desk" || V.len(V.sub(p, HER)) > .8);
    const HER = S.inRoom("DCK", [-.42, -.1, -.78]), WAY = [S.inRoom("WKS", [-.2, .3, -.6]), S.inRoom("WKS", [0, 0, -1.75]), S.inRoom("WKS", [0, 0, -2.6]), S.inRoom("DCK", [0, 0, 2.5]), S.inRoom("DCK", [.42, .28, 1.0])];
    function autopilot(dt) {
      const p = G.probe, g = goal().id; let to, look;
      if (g === "hatch2") { to = WAY[1]; look = LINK.hatch2.at; } else if (g === "found") { const i = WAY.findIndex((w, k) => k > 0 && w[2] < p.p[2] - .25); to = i < 0 ? WAY[4] : WAY[i]; look = i < 0 || i === 4 && p.p[2] < WAY[3][2] ? LINK.headset.at : V.add(to, [0, 0, -.8]); if (p.p[2] > WAY[1][2] + .5) to = WAY[0][2] < p.p[2] - .3 ? WAY[0] : WAY[1]; }
      else if (g === "headset" || g === "bus") { to = g === "bus" ? S.inRoom("DCK", [.25, .55, -.1]) : S.inRoom("DCK", [.5, .4, .1]); look = LINK[g].at; } else { p.auto = null; return; }
      const d = V.sub(to, p.p), l = V.len(d), [y, x] = M.aim(p.p, look), k = 1 - Math.exp(-dt * 2.4); p.yaw += near(y - p.yaw) * k; p.pitch += (x - p.pitch) * k; p.roll *= 1 - k;
      const speed = Math.min(1.1, l * 1.5); p.v = V.mix(p.v, l > .02 ? V.mul(d, speed / l) : [0, 0, 0], k * 1.3 > 1 ? 1 : k * 1.3); if (l < .16 && focus()?.id === g) p.auto = null;
    }
    function fly(dt) {
      const p = G.probe, f = G.push, s = G.spin; if (f.some(Boolean) || s.some(Boolean)) { p.auto = null; G.mine = true; }
      if (p.auto) autopilot(dt); else {
        const m = M.eye([0, 0, 0], p.yaw, p.pitch, p.roll), a = M.way(m, [f[0], f[1], -f[2]]); p.v = V.add(V.mul(p.v, Math.exp(-dt * 1.7)), V.mul(a, 2.3 * dt));
        p.spin = p.spin.map((v, i) => v * Math.exp(-dt * 5) + s[i] * dt * 5.5); p.yaw += p.spin[0] * dt; p.pitch = clamp(p.pitch + p.spin[1] * dt, -1.3, 1.3); p.roll = near(p.roll + p.spin[2] * dt);
      }
      for (let k = 0; k < 3; k++) { const q = [...p.p]; q[k] += p.v[k] * dt; if (free(q)) p.p = q; else { if (Math.abs(p.v[k]) > .35) tell("bump"); p.v[k] *= -.25; } }
      if (has("hatch2") && !has("arrive") && p.p[2] < ROOMS[1] - S.L / 2 - 1.1) { G.done.arrive = true; signal(); }
      if (!has("found") && probeRoom() === "DCK") { const s1 = seen(LINK.headset.at); if (s1.far > 0 && s1.far < 3.4 && Math.abs(s1.x) < .75 && Math.abs(s1.y) < .4) { reach("found"); speak("CARETAKER", "One person. Pulse 74. It is Nerea."); } }
    }

    function step(dt) {
      G.t += dt; G.cut = Math.min(1, G.cut + dt / P.cut);
      if (G.signal !== null) { G.signal += dt; if (G.signal >= T.signal) G.signal = null; }
      if (!G.say || (G.say.time -= dt) <= 0) { const n = G.signal === null ? G.queue.shift() : null; if (n) { G.say = n; tell("say", n); } else if (G.say && G.say.time <= 0) { G.say = null; tell("hush"); } }
      for (const id of ["hatch1", "hatch2"]) if (has(id)) G.hatch[id] = Math.min(1, G.hatch[id] + dt / P.hatch);
      if (G.after && (G.after.t -= dt) <= 0) { const run = G.after.run; G.after = null; run(); }
      if (G.black > 0) { G.black -= dt; if (G.black <= 0) { G.black = 0; cut("out", 1); aimAt(S.far([S.CLAMP + 3.4, -.3, 0]), .7); G.ferry = .01; reach("end"); speak("NEREA", "I can see the whole house from here. All its windows."); speak("NEREA", "Keep the lights on, CARETAKER. I will be back in spring."); } }
      if (G.ferry > 0) G.ferry = Math.min(40, G.ferry + dt * Math.min(.5, .05 + G.ferry * .12));
      if (G.glide) { const g = G.glide; g.t = G.calm ? 1 : Math.min(1, g.t + dt / P.look); const k = g.t * g.t * (3 - 2 * g.t), a = aim(); for (const q of ["yaw", "pitch", "zoom"]) a[q] = g.from[q] + (g.to[q] - g.from[q]) * k; if (g.t >= 1) { G.glide = null; tell("aimed"); } }
      if (G.scene === "probe") fly(dt); G.her.look = clamp(G.her.look + (has("found") ? dt : 0) / 1.1, 0, 1);
      if (G.scene === "tape") { const was = G.tape; G.tape += dt; for (const [at, text] of TAPE) if (was < at && G.tape >= at) { G.queue = []; G.say = { who: "NEREA, ON THE TAPE", text, time: 3.1 }; tell("say", G.say); } if (G.tape >= T.tape) leave(); }
      const h = G.hooks; if (h) { h.swing = h.swing.map((v, i) => clamp(v + (h.open[i] ? dt : -dt) / .4, 0, 1)); if (G.scene === "clamp" && !h.over) { h.left -= dt; if (h.mark === null) { if ((h.wait -= dt) <= 0) nextMark(); } else if ((h.markAt += dt) > P.mark) { h.turn++; h.note = "The mark has moved on."; nextMark(); }
        if (h.left <= 0) { h.left = 0; h.over = true; h.mark = null; h.open.fill(false); h.note = "Out of time. The hooks have closed again."; tell("expired"); } } }
      return G;
    }
    /* a screen by its name, with all that comes before it done */
    function jump(name) {
      const upTo = (id) => { for (const g of GOALS) { if (g.id === id) break; G.done[g.id] = true; } if (id !== "hatch1" && id !== "hatch2") G.done.arrive = !["laptop", "probe", "hatch2", "found"].includes(id); G.hatch.hatch1 = +has("hatch1"); G.hatch.hatch2 = +has("hatch2"); };
      G.queue = []; G.say = null; G.after = null; G.black = 0; G.signal = null; if (!has("end")) { G.done = {}; G.ferry = 0; G.her.place = "desk"; G.her.look = 0; }
      if (name === "cam") { upTo("hatch1"); G.lamp = 1; go("NOD"); } if (name === "tape") { upTo("laptop"); G.at = 2; connect("laptop"); }
      if (name === "probe") { upTo("hatch2"); Object.assign(G.probe, { p: S.inRoom("WKS", [-.38, .3, .15]), v: [0, 0, 0], yaw: -.35, pitch: -.05, roll: 0, auto: null }); cut("probe"); } if (name === "signal") { upTo("bus"); Object.assign(G.probe, { p: S.inRoom("DCK", [.5, .4, .1]), v: [0, 0, 0], yaw: .85, pitch: -.1, roll: 0, auto: null }); G.her.look = 1; cut("probe"); signal(); }
      if (name === "out") { upTo("clamp"); cut("out", 0); } if (name === "clamp") { if (!has("end")) upTo("clamp"); G.done.clamp = true; cut("clamp"); open(); } tell("hush"); tell("goal", { id: name });
    }
    if (calm) P.cut = .01;
    return Object.assign(G, { step, act, turn, zoom, angle, next, go, pick, leave, jump, connect, focus, links, seen, spot, eye, cam, goal, place, known, live, has, probeRoom, facing, hasAngle, roomName, aimAt, face, stamp: "14.05.18.05.01" }); // the stamp spells her name, letter by letter
  }
  return { create, GOALS, T, P, LEAN, ROLL, ORDER, TAPE, PLACES, LINK };
})();
if (typeof module === "object") module.exports = Core;
