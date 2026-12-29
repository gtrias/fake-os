"use strict";
/* The flight, without a screen: a course that only the real deck can change, and guests that only the show deck can calm.
   Course in hundredths of a degree: above zero, the ship is too far to starboard. */
const RULES = (() => {
  const RATE = 6, NEAR = 3, WINDOW = 300000, SCAN = 14000, COMPOSE = 1400, SECOND = 400, SHAKE = 38;
  const FOUND = ["DUVET IN SENSOR 4", "CELLO IN SENSOR 4", "FONDUE IN SENSOR 4"];
  const COVERS = { toast: "TOAST", waltz: "WALTZ", flares: "FLARES" }, LASTS = [26000, 15000, 8000];
  function make(seed = 1) {
    let s = seed % 2147483646 + 1; const next = () => (s = s * 16807 % 2147483647) / 2147483647; next();
    return { phase: "ready", calm: 64, left: WINDOW, err: (next() < .5 ? -1 : 1) * (58 + Math.floor(next() * 9)), found: FOUND[Math.floor(next() * FOUND.length)], side: "starboard", len: 6, burn: null, burns: 0, shaken: 0, cover: null, compose: null, used: {}, seen: {}, sensor: "ok", scan: 0, closed: 0, why: "", events: [] };
  }
  const tell = (P, name, more = {}) => { P.events.push({ name, ...more }); return true; };
  const degrees = (n) => `${(Math.abs(n) / 100).toFixed(2)}°`, where = (n) => n > 0 ? "starboard" : "port";
  /* What the ship knows of its own course: nothing while the sensor is wrong. */
  const reading = (P) => P.sensor === "ok" ? `${degrees(P.err)} ${Math.abs(P.err) <= NEAR ? "on course" : where(P.err)}` : "no reading";
  const covered = (P) => !!P.cover && P.cover.left > 0;
  const flying = (P) => P.phase === "flying";
  function start(P) { if (P.phase !== "ready") return false; P.phase = "flying"; return tell(P, "start"); }
  /* A splendid thing on the show deck: worth less each time it is seen. */
  function dazzle(P, id) { if (!flying(P)) return false; const n = P.seen[id] = (P.seen[id] || 0) + 1, gain = [8, 4, 2][n - 1] ?? 1; P.calm = Math.min(100, P.calm + gain); return tell(P, "dazzle", { id, gain, again: n > 1 }); }
  function announce(P, id) { if (!flying(P) || P.compose || !COVERS[id]) return false; P.compose = { id, left: COMPOSE }; return tell(P, "compose", { id }); }
  function steer(P, side) { if (!flying(P) || P.burn) return false; P.side = side; return tell(P, "set"); }
  function length(P, by) { if (!flying(P) || P.burn) return false; P.len = Math.max(1, Math.min(9, P.len + by)); return tell(P, "set"); }
  function burn(P) {
    if (!flying(P) || P.burn) return false;
    const hidden = covered(P); P.burn = { side: P.side, len: P.len, from: P.err, past: 0 }; P.burns++;
    if (!hidden) { P.shaken++; P.calm = Math.max(0, P.calm - SHAKE); }
    return tell(P, "burn", { hidden });
  }
  function shut(P) { if (!flying(P) || P.sensor !== "lost") return false; P.closed++; return tell(P, "shut", { n: P.closed }); }
  function scan(P) { if (!flying(P) || P.sensor !== "lost") return false; P.sensor = "scan"; P.scan = 0; return tell(P, "scan"); }
  function pull(P) { if (!flying(P) || P.sensor !== "found") return false; P.sensor = "ok"; tell(P, "pull"); arrive(P); return true; }
  function arrive(P) { if (flying(P) && P.sensor === "ok" && !P.burn && Math.abs(P.err) <= NEAR) { P.phase = "won"; tell(P, "won"); } }
  function lose(P, why) { P.phase = "lost"; P.why = why; tell(P, "lost"); }
  function tick(P, ms, deck) {
    if (!flying(P)) return;
    P.left = Math.max(0, P.left - ms);
    if (P.compose && (P.compose.left -= ms) <= 0) { const { id } = P.compose, n = P.used[id] = (P.used[id] || 0) + 1; P.compose = null; P.cover = { id, left: LASTS[n - 1] ?? 5000 }; P.calm = Math.min(100, P.calm + 4); tell(P, "cover", { id, n }); }
    if (P.cover && (P.cover.left -= ms) <= 0) { P.cover = null; tell(P, "over"); }
    if (!covered(P)) P.calm = Math.max(0, P.calm - ms / 1000 * (deck === "real" ? .8 : .25));
    if (P.sensor === "scan" && (P.scan += ms) >= SCAN) { P.scan = SCAN; P.sensor = "found"; tell(P, "found"); }
    if (P.burn) {
      const b = P.burn; b.past = Math.min(b.len, b.past + ms / SECOND); P.err = b.from - (b.side === "port" ? 1 : -1) * RATE * Math.floor(b.past + 1e-6);
      if (b.past >= b.len) { P.burn = null; if (P.burns === 1) { P.sensor = "lost"; tell(P, "lost-sensor"); } else tell(P, "burnt"); arrive(P); }
    }
    if (flying(P) && P.calm <= 0) lose(P, "guests"); else if (flying(P) && P.left <= 0) lose(P, "window");
  }
  /* The one next thing to do, for whoever comes for the first time. */
  function hint(P, deck) {
    if (P.phase === "ready") return "Take the bridge. The guests are watching.";
    if (!flying(P)) return "";
    if (P.burn) return "Hold on to something.";
    if (P.sensor === "scan") return deck === "real" ? "The scan runs by itself. Go up and keep the guests happy." : "Press anything that shines while the scan runs.";
    if (P.sensor === "lost") return deck === "real" ? "Scan the hull to find what blocks the sensor." : "The course sensor is lost. Go down to the real deck.";
    if (P.sensor === "found") return deck === "real" ? "Pull it out of the sensor." : "The scan found something. Go down to the real deck.";
    if (P.calm < 22 && deck === "real") return "The guests are about to look for the captain. Go up, press things.";
    if (P.compose) return "Smile while it thinks.";
    if (!covered(P)) return deck === "real" ? "A burn shakes the soup. Go up and announce something first." : "Open Bulletin and announce a toast, a waltz or flares.";
    return deck === "real" ? `Too far to ${where(P.err)}: burn to ${P.err > 0 ? "port" : "starboard"}. ${P.len} s turn ${degrees(P.len * RATE)}. Within ${degrees(NEAR)} is good.` : "They are busy. Go down to the real deck and burn.";
  }
  return { RATE, NEAR, WINDOW, SCAN, SHAKE, COVERS, make, start, dazzle, announce, steer, length, burn, shut, scan, pull, tick, hint, reading, degrees, where, covered, clock: (ms) => `${Math.floor(Math.ceil(ms / 1000) / 60)}:${String(Math.ceil(ms / 1000) % 60).padStart(2, "0")}` };
})();
if (typeof globalThis !== "undefined") globalThis.RULES = RULES;
