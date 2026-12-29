"use strict";
/* The flight. The film shows only figures (height 535, 500, 160, 130; speed 70,
   64, 55) and no rule, so this small model is the tribute's own: a glider only
   comes down, a dive makes it faster, raising the nose makes it slower. */
(function (root) {
  const RAD = Math.PI / 180, KNOT = 0.5144;
  const TRIM = -12, UP = 6, DOWN = -28, BANK = 34, STALL = 20.5;
  const PULL = 5.9, DRAG = 0.000946;
  const SAFE = { speed: 41, sink: 9, bank: 26 }; // m/s, m/s, degrees
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrap = (a) => a - 360 * Math.round(a / 360);

  function begin(city, index = 0) {
    const roof = city.ROOFS[index], s = roof.start;
    return { city, index, roof, x: s.x, y: s.y, z: s.z, yaw: s.yaw, pitch: s.pitch, bank: 0, speed: s.speed, time: 0,
      phase: "ready", brake: false, track: [[s.x, s.y, s.z]], warn: null, stall: false, result: null };
  }
  const course = (f) => {
    const y = f.yaw * RAD, p = f.pitch * RAD;
    return [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  };
  /* Where the marked roof is, seen from the glider: metres and degrees off the course. */
  function aim(f, up = 0) {
    const dx = f.roof.x - f.x, dz = f.roof.z - f.z, dy = f.roof.h + up - f.y, flat = Math.hypot(dx, dz);
    return { flat, up: -dy, side: wrap(Math.atan2(dx, dz) / RAD - f.yaw), rise: Math.atan2(dy, flat) / RAD - f.pitch };
  }
  const over = (f, r = f.roof, more = 0) => Math.abs(f.x - r.x) <= r.w / 2 + more && Math.abs(f.z - r.z) <= r.d / 2 + more;

  /* Hands on the stick: { turn, nose } from -1 to 1, brake, and who helps. */
  function pilot(f, hands) {
    const a = aim(f), auto = hands.auto, idle = !hands.turn && !hands.nose;
    const caught = Math.hypot(a.side, a.rise) < 5 && a.flat < 1500;
    let { turn = 0, nose = 0, brake = false } = hands;
    if (auto || (hands.help && idle && caught)) {
      if (a.flat > 40 || !over(f, f.roof, 8)) {
        turn = clamp(a.side * (auto ? 0.16 : 0.12), -1, 1);
        nose = clamp(a.rise * 0.5, -1, 1);
      }
    }
    if ((auto || hands.help) && a.flat < 330 && (auto || caught || over(f))) brake = true;
    const near = (auto || hands.help) && a.flat < 70 && a.up < 40;
    if (near) turn = 0; // wings level over the edge
    if (near && over(f, f.roof, 6) && a.up < 5) nose = f.pitch < -8 ? 1 : 0; // round out
    return { turn, nose, brake };
  }

  function step(f, dt, hands = {}) {
    if (f.phase !== "flying") return f;
    const { turn, nose, brake } = pilot(f, hands);
    f.time += dt; f.brake = brake;
    f.bank += (turn * BANK - f.bank) * Math.min(1, dt * 2.6);
    f.yaw = wrap(f.yaw + (9.81 * Math.tan(f.bank * RAD) / f.speed) * 1.25 / RAD * dt);
    f.stall = f.speed < STALL;
    f.pitch = clamp(f.pitch + (f.stall ? -11 : nose * 9) * dt, DOWN, UP);
    f.speed = Math.max(12, f.speed + (PULL * Math.sin(-f.pitch * RAD) - DRAG * (brake ? 2 : 1) * f.speed * f.speed) * dt);
    const d = course(f), from = [f.x, f.y, f.z], way = f.speed * dt;
    const hit = f.city.list ? f.city.firstHit(f.city.list, from, d, way, 2) : null;
    f.x += d[0] * way; f.y += d[1] * way; f.z += d[2] * way;
    const last = f.track[f.track.length - 1];
    if (Math.hypot(f.x - last[0], f.z - last[2]) > 26) f.track.push([f.x, f.y, f.z]);

    if (hit && hit.top) touch(f, hit);
    else if (hit) end(f, "crashed", "wall");
    else if (f.y <= 1) end(f, "crashed", f.city.inside(f.city.ISLAND, f.x, f.z) ? "street" : "water");
    else if (Math.abs(f.x) > 2600 || f.z > 5200 || f.z < -1600) end(f, "crashed", "lost");
    look(f);
    return f;
  }
  function touch(f, hit) {
    const sink = -f.speed * Math.sin(f.pitch * RAD), miss = Math.hypot(f.x - f.roof.x, f.z - f.roof.z);
    f.y = hit.box.h;
    const why = hit.box.face !== 8 || !over(f, f.roof, 3) ? "roof"
      : f.speed > SAFE.speed ? "fast" : sink > SAFE.sink ? "steep" : Math.abs(f.bank) > SAFE.bank ? "banked" : null;
    end(f, why ? "crashed" : "landed", why, { speed: Math.round(f.speed / KNOT), sink: Math.round(sink * 10) / 10, miss: Math.round(miss) });
  }
  function end(f, phase, why, figures = {}) {
    f.phase = phase; f.result = { why, ...figures }; f.warn = null; f.track.push([f.x, f.y, f.z]);
  }
  /* The warning: seconds and metres to the wall, street or water straight ahead. */
  function look(f) {
    f.warn = null;
    if (f.phase !== "flying") return;
    const d = course(f), reach = f.speed * 7, hit = f.city.list && f.city.firstHit(f.city.list, [f.x, f.y, f.z], d, reach, 4);
    const ground = d[1] < 0 ? f.y / -d[1] : Infinity;
    const metres = hit ? hit.t : ground < reach ? ground : null;
    if (metres === null || (hit && hit.top && hit.box.face === 8 && Math.abs(hit.box.x - f.roof.x) < 1)) return;
    f.warn = { seconds: metres / f.speed, metres };
  }
  const readings = (f) => ({
    height: Math.max(0, Math.round(f.y)), speed: Math.round(f.speed / KNOT), distance: Math.round(aim(f).flat),
    course: (Math.round(f.yaw) + 360) % 360, seconds: Math.floor(f.time), above: Math.max(0, Math.round(f.y - f.roof.h)),
  });
  const start = (f) => { if (f.phase === "ready") { f.phase = "flying"; look(f); } return f; };

  root.FLIGHT = { begin, start, step, aim, over, course, readings, look, SAFE, KNOT, TRIM, wrap };
})(typeof window === "undefined" ? module.exports : window);
