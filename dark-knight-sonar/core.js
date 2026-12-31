"use strict";
/* The search without a page: the wall as a map, echoes, voices, the tide and the two keys.
   One screen of the wall is one place of the town, and the next screen is the next place. */
(function () {
  const ROWS = 8, COLS = 48, N = ROWS * COLS;                       // 8 rows and about 48 columns, BUF 005 (A-)
  const ROW = .572;                                                 // height of a row in columns, fitted on BUF 005 (A-)
  const LIMIT = 420, SPEED = 26, WALK = 3.6, BURN = 9, REACH = 2.4; // seconds, screens per second, seconds, seconds, metres (provisional)
  const PLACE = { L: 12, D: 20, RISE: 3.2 };                        // one place of the town, in metres
  const STREETS = ["Fig Terrace", "Lantern Row", "Miller's Rise", "Rope Street", "Cooper Lane", "Salt Street", "Net Lane", "The Quay"];
  const DIRS = { left: [0, -1], right: [0, 1], up: [-1, 0], down: [1, 0] };
  const CALL = "I don't know this street. The lamps are out and the water is behind me.";
  const SEEK = "Hello? I keep to the wall. It is all houses and nobody opens. Can you hear me?";
  /* What the others say. Nobody of them has called the observatory. */
  const LINES = ["I told him it was the flu. It isn't.", "Don't tell your mother that I sold the boat.", "It's benign. Say it again. Benign.", "Two loaves, and put them on the slate.", "I still have your key. I walk past, that's all.",
    "She thinks I'm at work.", "Sing it once more and then you sleep.", "I counted it twice. There are forty missing.", "Of course I'm eating. What a question.", "He doesn't know that he is adopted.", "If I marry him it's for the flat.",
    "I failed. I haven't told them yet.", "Is the baby kicking? Put the phone there.", "I'm not crying. It's the onions.", "Three nights now without a drink.", "Tell the doctor I'm somebody else.", "I vote for the other ones. Keep that to yourself.",
    "Your sister asked for money again.", "I can't hear you, the tram is passing.", "I miss you. No, nothing. Good night.", "They'll close the workshop in March.", "I burned the letters, all of them.", "Leave the light on. I'm nearly home.", "We never liked the soup, Grandma."];
  const hash = (n) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ h >>> 13, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const at = (r, c) => r * COLS + c, rc = (s) => [Math.floor(s / COLS), s % COLS], clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const step = (s, dir) => { const [r, c] = rc(s), [dr, dc] = DIRS[dir], y = r + dr, x = c + dc; return y < 0 || x < 0 || y >= ROWS || x >= COLS ? s : at(y, x); };
  /* Distance on the wall, in columns: a ring on it looks round. */
  const dist = (a, b) => { const [r, c] = rc(a), [y, x] = rc(b); return Math.hypot(c - x, (r - y) * ROW); };
  const onRing = (ping, s) => Math.abs(dist(ping.at, s) - ping.dist) <= .5;
  /* A voice from far away loses letters: the nearer, the more of them are there. */
  const clear = (d) => clamp(1.04 - d / 24, .1, 1);
  const garble = (text, q, seed = 0) => q >= 1 ? text : [...text].map((ch, i) => /[a-z]/i.test(ch) && hash(i * 31 + seed * 977 + 5) > q ? "·" : ch).join("");
  const ground = (r) => (ROWS - 1 - r) * PLACE.RISE;
  const talkers = (s) => { const k = hash(s * 7 + 3); return k < .08 ? 0 : k < .3 ? 1 : k < .66 ? 2 : k < .9 ? 3 : 4; };
  const voice = (s, i) => LINES[Math.floor(hash(s * 13 + i * 101 + 17) * LINES.length)];
  const placeName = (s) => { const [r, c] = rc(s); return `${STREETS[r]} ${c + 1}`; };

  function create(seed = 1) {
    let salt = seed; const rnd = () => hash(++salt * 7919 + seed * 104729);
    /* Her way: right or left, on or up the stairs, on, and the house where she stops. */
    const side = rnd() < .5 ? "left" : "right", c0 = side === "left" ? 14 + Math.floor(rnd() * 26) : 8 + Math.floor(rnd() * 26), other = side === "left" ? "right" : "left";
    const way = [side, side, "up", rnd() < .5 ? side : other], path = [at(4, c0)]; for (const d of way) path.push(step(path.at(-1), d));
    const S = { phase: "search", t: 0, time: 0, held: false, sel: at(3, 24), pings: [], ping: null, girl: 0, heard: new Set(), voices: [], wrong: null, walk: 0, lost: 0, gone: false, far: null, keys: [false, false], burn: 0, tries: 0 };
    const cell = () => path[S.girl], running = () => ["search", "look", "follow", "inside"].includes(S.phase);
    /* The water comes up to the street where she is found first, and in the last tenth of the time to the one where she hides. */
    const level = () => { const k = clamp(S.time / LIMIT, 0, 1), low = ground(4) + .3; return k < .9 ? -.6 + (low + .6) * k / .9 : low + (ground(3) + .9 - low) * (k - .9) / .1; };
    const wet = (r) => level() > ground(r) + .35;
    const people = (s) => { const n = wet(rc(s)[0]) ? 0 : talkers(s), list = []; for (let i = 0; i < n; i++) list.push({ id: `${s}/${i}`, her: false, line: voice(s, i) }); if (S.phase === "look" && s === cell()) list.splice(n ? 1 + Math.floor(hash(s) * n) : 0, 0, { id: "her", her: true, line: CALL }); return list; };
    const hears = (s) => { for (let i = 0, n = wet(rc(s)[0]) ? 0 : talkers(s); i < n; i++) S.heard.add(`${s}/${i}`); };
    const select = (s) => { if (S.phase !== "search" || s < 0 || s >= N) return false; S.sel = s; return true; };
    const echo = () => { if (S.phase !== "search" || S.ping) return false; S.t = 0; S.ping = { at: S.sel, dist: dist(S.sel, cell()), r: 0 }; return true; };
    const crossing = () => { const list = []; if (S.pings.length) for (let s = 0; s < N; s++) if (S.pings.every((p) => onRing(p, s))) list.push(s); return list; };
    const open = () => { if (S.phase !== "search" || S.ping) return false; S.phase = "look"; S.t = 0; S.wrong = null; hears(S.sel); return true; };
    const back = () => { if (S.phase !== "look") return false; S.phase = "search"; S.t = 0; return true; };
    const pick = (i) => { const p = S.phase === "look" ? people(S.sel)[i] : null; if (!p) return false; if (p.her) { S.phase = "follow"; S.t = 0; S.walk = 0; S.gone = false; S.lost = 0; S.wrong = null; return true; } S.wrong = p; S.tries++; return false; };
    /* Go to the next screen: free while looking; behind her only where she went. */
    const go = (dir) => {
      const to = step(S.sel, dir); if (to === S.sel) return false;
      if (S.phase === "search") { S.sel = to; return true; }
      if (S.phase === "look") { S.sel = to; S.t = 0; S.wrong = null; hears(to); return true; }
      if (S.phase !== "follow") return false; S.sel = to; S.t = 0; hears(to);
      if (to === cell()) { S.walk = 0; S.gone = false; S.lost = 0; } else { S.gone = true; S.lost++; } return true;
    };
    /* Through the walls: the start is three places away from her, in the same street. */
    const her = () => { const [r, c] = rc(path.at(-1)); return { x: c * PLACE.L + 4.6, y: ground(r) + 1.2, z: r * PLACE.D - 14.6 }; };
    const enter = () => { const h = her(), from = rc(path.at(-1))[1] > COLS / 2 ? -1 : 1; S.phase = "inside"; S.t = 0; S.far = { x: h.x + from * 37, z: h.z + 11.5, a: from > 0 ? -.85 : .85 }; };
    const left = () => { const h = her(); return Math.hypot(S.far.x - h.x, S.far.z - h.z); };
    const move = (ahead, turn) => {
      if (S.phase !== "inside") return false; const f = S.far, [r] = rc(path.at(-1)); f.a += turn; f.x = clamp(f.x + Math.sin(f.a) * ahead, 2, COLS * PLACE.L - 2); f.z = clamp(f.z - Math.cos(f.a) * ahead, r * PLACE.D - 19, r * PLACE.D + 4);
      if (left() < REACH) { S.phase = "found"; S.t = 0; } return true;
    };
    const home = () => { if (S.phase !== "found") return false; S.phase = "choice"; S.t = 0; S.pings = []; return true; };
    const keep = () => { if (S.phase !== "choice") return false; S.phase = "kept"; S.t = 0; S.keys = [false, false]; return true; };
    const turn = (i) => { if (!["choice", "kept"].includes(S.phase)) return false; S.keys[i] = !S.keys[i]; if (S.keys[0] && S.keys[1]) { S.phase = "burn"; S.t = S.burn = 0; } return true; };
    const hold = () => S.held = !S.held;
    const tick = (dt) => {
      S.t += dt; if (running() && !S.held && (S.pings.length || S.ping || S.phase !== "search")) S.time += dt;
      if (running() && S.time >= LIMIT) { S.phase = "late"; S.t = 0; S.ping = null; return; }
      if (S.ping) { const p = S.ping, before = p.r; p.r = Math.min(p.dist, p.r + SPEED * dt); for (let s = 0; s < N; s++) { const d = dist(p.at, s); if (d >= before - .001 && d <= p.r) hears(s); } if (p.r >= p.dist) { S.pings.push(p); if (S.pings.length > 3) S.pings.shift(); S.voices.push(p.dist); S.ping = null; S.t = 0; } }
      if (S.phase === "follow" && !S.gone && S.sel === cell()) { S.walk = Math.min(1, S.walk + dt / WALK); if (S.walk >= 1) { if (S.girl === path.length - 1) enter(); else { S.girl++; S.gone = true; } } }
      if (S.phase === "burn") { S.burn = Math.min(1, S.burn + dt / BURN); if (S.burn >= 1) { S.phase = "quiet"; S.t = 0; } }
    };
    /* How far each screen is burnt: 0 on, up to 1 white, up to 2 dead. */
    const burnt = (s) => { if (S.phase === "quiet") return 2; if (S.phase !== "burn") return 0; const start = .02 + .74 * Math.sqrt(hash(s * 3 + 11)), k = (S.burn - start) / .1; return k <= 0 ? 0 : k < 1 ? Math.min(1, k * 6) : Math.min(2, k); };
    const nextDir = () => S.girl ? way[S.girl - 1] : null;
    return { S, path, way, cell, people, select, echo, crossing, open, back, pick, go, move, left, her, enter, home, keep, turn, hold, tick, burnt, level, wet, nextDir, running, rest: () => Math.max(0, LIMIT - S.time) };
  }
  const CORE = { ROWS, COLS, N, ROW, LIMIT, SPEED, WALK, BURN, REACH, PLACE, STREETS, LINES, CALL, SEEK, DIRS, hash, clamp, at, rc, step, dist, onRing, clear, garble, ground, talkers, voice, placeName, create };
  if (typeof module !== "undefined") module.exports = CORE; else window.UNDERTONE_CORE = CORE;
})();
