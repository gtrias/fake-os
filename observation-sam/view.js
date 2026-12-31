"use strict";
/* What each moment looks like: which solids stand where, the lights, how she holds herself, and the kind of tape. No page. */
const View = (() => {
  const node = typeof module === "object", { M, V } = node ? require("./solid.js") : Solid, S = node ? require("./station.js") : Station, B = node ? require("./body.js") : Body, C = node ? require("./core.js") : Core;
  const mix = (a, b, t) => a + (b - a) * t, soft = (t) => t * t * (3 - 2 * t), nod = (p) => S.inRoom("NOD", p), wks = (p) => S.inRoom("WKS", p), dck = (p) => S.inRoom("DCK", p);

  /* poses: turns of the bones, in radians. x bends forward, y turns, z leans to a side */
  const POSE = {
    desk: { chest: [.38, .12, 0], hips: [.12, 0, 0], head: [.42, -.05, 0], armL: [-.95, 0, -.38], foreL: [-.92, 0, -.30], handL: [.35, 0, 0], armR: [-.95, 0, .38], foreR: [-.92, 0, .30], handR: [.35, 0, 0], thighL: [-.55, 0, .04], shinL: [.75, 0, 0], footL: [.3, 0, 0], thighR: [-.3, 0, -.04], shinR: [.55, 0, 0], footR: [.4, 0, 0] },
    look: { chest: [.06, .30, 0], hips: [.05, .1, 0], head: [-.12, .42, .06], armL: [-.75, 0, -.36], foreL: [-.75, 0, -.25], handL: [.3, 0, 0], armR: [-.3, 0, .1], foreR: [-.6, 0, .2], thighL: [-.5, 0, .04], shinL: [.7, 0, 0], footL: [.3, 0, 0], thighR: [-.3, 0, -.04], shinR: [.55, 0, 0], footR: [.4, 0, 0] },
    float: { chest: [.12, 0, .06], head: [-.5, .1, 0], armL: [-1.25, 0, -.25], foreL: [-.55, 0, -.15], handL: [.2, 0, 0], armR: [-1.05, 0, .1], foreR: [-.25, 0, .1], thighL: [-.18, 0, .06], shinL: [.75, 0, 0], footL: [.6, 0, 0], thighR: [.1, 0, -.08], shinR: [.45, 0, 0], footR: [.7, 0, 0] },
    hold: { chest: [0, 0, 0], head: [.05, 0, 0], armL: [0, 0, .92], foreL: [-.12, 0, .12], handL: [0, 0, .1], armR: [0, 0, -.92], foreR: [-.12, 0, -.12], thighL: [-.42, 0, -.08], shinL: [.7, 0, 0], footL: [.5, 0, 0], thighR: [-.18, 0, .06], shinR: [.35, 0, 0], footR: [.55, 0, 0] },
  };
  function her(G) {
    const t = G.calm ? 0 : G.t, sway = Math.sin(t * .7) * .012, w = G.her.wave ?? 0; if (G.her.place === "ferry") return null;
    if (G.her.place === "node") return B.pose(POSE.float, M.mul(M.move(-.34, .10 + sway, S.ROOM.NOD - 1.95), M.rz(-.80), M.ry(2.75), M.rx(.62), M.move(0, -1.05, 0)));
    if (G.her.place === "hold") return B.pose(POSE.hold, M.mul(M.move(-.02, -1.12, S.ROOM.WKS - S.L / 2 + .12), M.ry(0)));
    if (G.scene === "tape") { const k = G.tape; return B.pose(B.blend(B.blend(POSE.hold, POSE.look, .75), {}, 0), M.mul(M.move(S.LIVING[0] - .35 + Math.sin(k * .5) * .05, -.95 + Math.sin(k * .8) * .03, S.LIVING[2] - 1.75), M.rz(-.35), M.ry(.25), M.rx(-.15))); }
    const k = soft(G.her.look), p = B.blend(POSE.desk, POSE.look, k), type = Math.sin(t * 9) * .05 * (1 - k); p.foreL = V.add(p.foreL, [type, 0, 0]); p.foreR = V.add(p.foreR, [Math.sin(t * 7.3 + 1) * .05 * (1 - k), 0, 0]);
    if (k > .3 && G.t < (G.her.until ?? 0)) { const h = soft(Math.min(1, w)); p.armR = V.mix(p.armR, [-.3, 0, -1.75], h); p.foreR = V.mix(p.foreR, [0, 0, -.75 + Math.sin(t * 6) * .3], h); }
    return B.pose(p, M.mul(M.move(...dck([-.52, -1.2 + sway, -.62])), M.ry(-Math.PI / 2 - .12 + sway), M.rx(.12)));
  }

  /* the lights of each place: p place, c strength and colour, r reach, dir, cos and shade for a beam */
  const beam = (p, to, c, angle, r, more = {}) => ({ p, dir: V.sub(to, p), c, cos: Math.cos(angle), r, shade: true, ...more }), bulb = (p, c, r = 6) => ({ p, c, r });
  function lights(place, G) {
    const lit = G.lamp * (G.lampAt ?? 1);
    if (place === "NOD") return { low: V.mul([.034, .035, .042], lit), high: V.mul([.075, .078, .09], lit), list: [beam(nod([-.35, 1.28, .35]), nod([.2, -.35, -2.6]), V.mul([10.5, 10.3, 10], lit), .82, 9, { soft: .9 }), ...[[-1.15, 1.0, -.6], [1.15, 1.0, -1.4]].map((p) => bulb(nod(p), V.mul([.62, .63, .66], lit), 5)), bulb(nod([.2, .9, 1.9]), V.mul([.26, .26, .28], lit), 5), bulb(nod([-.95, .55, -2.6]), [.05, .3, .04], 1)] };
    if (place === "WKS") return { low: [.010, .011, .014], high: [.013, .013, .017], list: [bulb(wks([-1.05, .95, 1.5]), [1.7, .16, .07], 4.2), beam(wks([1.35, 1.2, .9]), wks([-1.5, .1, -1.1]), [7.5, 4.3, 2.3], .5, 7, { shade: false, soft: .9 }), bulb(wks([-.62, .62, -2.3]), [.25, .16, .10], 1.6), bulb(wks([-.95, .3, -2.4]), [.35, .02, .01], 1.6), beam(wks([1.4, .4, -2.2]), wks([1.0, -1.2, 1.6]), [5, 5.2, 5.8], .32, 6, { shade: false, soft: .3 })] };
    if (place === "DCK") { const on = G.done.bus ? 1 : 0; return { low: V.add([.007, .008, .012], V.mul([.010, .012, .020], on)), high: V.add([.010, .011, .016], V.mul([.018, .020, .032], on)), list: [bulb(dck([-1.0, .02, -.62]), [.32, .52, .95], 2.2), bulb(dck([-1.05, .3, -1.4]), V.mul([.7, .85, 1.1], mix(.25, 1, on)), 2.6), ...(on ? [beam(dck([.75, 1.25, .9]), dck([-.42, -.55, -1.15]), [13, 12.7, 13], .60, 8, { soft: .95 }), bulb(dck([.5, 1.0, -1.9]), [.22, .24, .30], 4)] : []), bulb(dck([-.95, .55, -2.6]), [.5, .03, .02], 1.6)] }; }
    if (place === "LIVING") { const q = (p) => V.add(S.LIVING, p); return { low: [.014, .014, .016], high: [.030, .029, .033], list: [beam(q([1.6, 1.1, 1.9]), q([-.6, -.6, -2.2]), [1.9, 1.9, 2.1], .75, 9, { soft: .8 }), bulb(q([-1.9, 1.0, -1.6]), [.6, .6, .65], 3.6), bulb(q([1.9, 1.0, -1.6]), [.8, .85, .95], 3.6), bulb(q([0, .75, .3]), [.42, .22, .36], 3)] }; }
    return { low: [.040, .024, .017], high: [.010, .009, .012], list: [beam(S.far(V.add([4, 0, 0], V.mul([-.18, .80, .52], 60))), S.far([4, 0, 0]), [9000, 8300, 8000], .42, 120, { near: 30, soft: .2 }), { p: S.far([-30, 14, -40]), c: [420, 290, 210], r: 200 }] };
  }
  const seat = S.OUT[0], front = M.eye(seat.p, seat.yaw, seat.pitch), toward = (x, y) => V.unit(M.way(front, [x * .684, y * .684, -1]));
  const SKY = { ball: V.add(seat.p, V.mul(toward(-.18, -.34), 330)), r: 136, sun: toward(-.75, .20), day: V.sub(V.mul(toward(-.35, 1.6), 1), V.mul(toward(0, 0), .75)) };
  const lampOf = (p) => { const m = M.eye(p.p, p.yaw, p.pitch, p.roll); return beam(M.at(m, [0, -.055, -.17]), M.at(m, [0, -.08, -2]), [11.5, 12.2, 13.4], .62, 9, { near: .05, soft: .85, size: 2.2 }); };

  /* the hooks of the clamp, and the ferry on them */
  function dock(G) {
    const out = [["ferry", M.mul(M.move(...S.far([S.CLAMP + G.ferry, 0, 0])), M.rx(G.ferry * .01))]];
    for (let i = 0; i < 8; i++) { const open = G.done.free && !G.hooks ? 1 : soft(G.hooks?.swing[i] ?? 0), a = i / 8 * 2 * Math.PI; out.push(["hook", M.mul(M.move(...S.far([S.CLAMP - .05, 0, 0])), M.rx(a), M.move(-.18, 1.36, 0), M.rz(open * 1.35), M.move(.18, 0, 0))]); }
    return out;
  }
  const inside = (G) => { const w = (id, z) => ["hatch", M.move(-1.38 * soft(G.hatch[id]), 0, z - S.L / 2 - .36)], p = G.probe; const kit = [["nod"], ["wks"], ["dck"], w("hatch1", S.ROOM.NOD), w("hatch2", S.ROOM.WKS)]; if (G.scene !== "probe") kit.push(["probe", M.eye([p.p[0], p.p[1] + (G.calm ? 0 : Math.sin(G.t * .9) * .02), p.p[2]], p.yaw, p.pitch, p.roll)]); return kit; };
  const wear = (sets, body) => body ? [...sets, ["headset", body[B.NAMES.head]], ["pack", body[B.NAMES.chest]]] : sets;

  function see(G) {
    const tape = { time: G.calm ? 0 : G.t, still: G.calm, slip: 2, grain: .055, edge: .55, lens: .035, expo: 1 }, e = G.eye();
    const cut = G.cut < 1 && !G.calm ? (1 - G.cut) : 0;
    if (G.black > 0) return { views: [], post: { ...tape, expo: 0, grain: .02 } };
    if (G.scene === "tape") {
      const l = lights("LIVING", G), k = G.tape, shake = G.calm ? 0 : 1, m = M.eye(V.add(S.LIVING, [-.25 + shake * Math.sin(k * .9) * .05, .12 + shake * Math.sin(k * 1.3) * .03, 2.45]), .05 + shake * Math.sin(k * .55) * .05, -.03 + shake * Math.sin(k * .8) * .02, .035 + shake * Math.sin(k * .6) * .02), body = her(G);
      return { views: [{ eye: m, fov: 1.72, sets: wear([["living"]], body), body, lights: l.list, low: l.low, high: l.high }], post: { ...tape, slip: 3, tube: 1, lens: .10, bend: 0, grain: .05, edge: .35, expo: 1.05, tint: [1, .985, .99] } };
    }
    if (G.scene === "clamp") {
      const body = her(G) , l = lights("DCK", G), o = lights("OUT", G), c = S.CAMS.find((x) => x.id === "DCK-09" && x.letter === "B"), views = [];
      views.push({ eye: M.eye(c.p, c.yaw, c.pitch), fov: 1.35, sets: wear(inside(G), body), body, lights: l.list, low: l.low, high: l.high, box: G.narrow ? [0, .0, .5, .30] : [.4922, .5126, .5078, .4874] });
      const q = S.CLAMPCAM; views.push({ eye: M.eye(q.p, q.yaw, q.pitch, -.32), fov: q.fov[0], sets: [["out"], ...dock(G)], lights: [beam(S.far([S.CLAMP + 14, -9, 26]), S.far([S.CLAMP, 0, 0]), [1050, 930, 1040], .35, 90, { near: 12, soft: .5 })], low: [.020, .016, .024], high: [.02, .016, .024], box: G.narrow ? [.5, 0, .5, .30] : [.3932, .0, .6068, .506] });
      return { views, post: { ...tape, slip: 2.6, lens: 0, edge: .1, expo: .95, rough: G.narrow ? [.5, 0, .5, .30] : [.3932, 0, .6068, .506] } };
    }
    if (G.scene === "out") { const l = lights("OUT", G); return { views: [{ eye: e.m, fov: e.fov, sets: [["out"], ...dock(G)], lights: l.list, low: l.low, high: l.high, sky: SKY }], post: { ...tape, slip: 3.4 + cut * 9, edge: .4, expo: 1.05, grain: .045 + cut * .16 } }; }
    const probe = G.scene === "probe", place = probe ? G.probeRoom() : G.place(), l = lights(place, G), body = her(G), list = [...l.list];
    if (probe) list.unshift({ ...lampOf(G.probe) }); else if (place === "WKS") list.unshift(lampOf(G.probe));
    const sig = G.signal !== null, i = sig ? Math.min(C.LEAN.length - 1, Math.floor(G.signal * 30)) : 0;
    return { views: [{ eye: e.m, fov: e.fov, sets: wear(inside(G), body), body, lights: list, low: l.low, high: l.high }],
      post: { ...tape, slip: (probe ? 3.2 : 2) + cut * 9 + (sig ? 3 : 0), lens: probe ? .16 : .035, edge: probe ? .92 : place === "NOD" ? .55 : .85, net: probe ? .10 : 0, grain: (probe ? .06 : .055) + cut * .16 + (sig ? .03 : 0), expo: (place === "NOD" ? 1.1 : 1.12) * (sig ? .55 : 1), bend: sig ? 0 : 1,
        ...(sig && !G.calm ? { slant: C.LEAN[i] / 130 * 876 / 1920, roll: C.ROLL[i] / 876, torn: .002 } : sig ? { torn: .0001 } : {}) } };
  }
  /* where a place on the solid ends in the picture, −1 to 1 on both sides, with the bend of the lens */
  function onGlass(G, s, ratio, lens) { let x = s.x, y = s.y * ratio; const k = 1 + lens * 1.05; let a = x, b = y; for (let i = 0; i < 6; i++) { const f = k / (1 + lens * (a * a + .5 * b * b)); a = x * f; b = y * f; } return [a, b]; }
  return { see, her, POSE, onGlass, lights };
})();
if (typeof module === "object") module.exports = View;
