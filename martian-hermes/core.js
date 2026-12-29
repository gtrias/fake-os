"use strict";
/* ROVELL: what happens, without a page. Time moves only through step().
   A camera on the ground turns to 16 signs, 0 to F. Two signs are one letter. */
(function (root) {
  const SIGNS = 16, BOARD = 16, PLACES = 17;         /* the 17th place is the board where she writes */
  const TURN = 6.5, LINES = 100, RATE = 90;          /* places a second, lines of a picture, lines a second: provisional */
  const HOLD = 40, OFF = 0.09;                       /* m where the pod waits, and how well it must be centred */
  const WORD = "GO";

  const REPLIES = {
    HI: ["HI THERE!", "SEND ME A GO", "AND I LIFT OFF"],
    HELLO: ["HELLO YOU!", "SEND ME A GO", "AND I LIFT OFF"],
    NO: ["THEN I WAIT.", "SPELL GO WHEN", "YOU ARE READY"],
    WAIT: ["WAITING IS MY", "BEST SKILL NOW"],
    SOL: ["SOL 212. I COUNT", "WITH PEBBLES"],
    FOOD: ["BEANS. AGAIN.", "BEANS TOMORROW"],
    COLD: ["-63 OUTSIDE.", "TWO PAIRS OF", "SOCKS INSIDE"],
    JANA: ["THAT IS ME!", "WHO IS ASKING?"],
    HOME: ["YES PLEASE.", "SPELL GO"],
    YES: ["YES WHAT?", "SPELL GO"],
  };

  const hex = (ch) => ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0");
  const clean = (s) => s.toUpperCase().replace(/[^A-Z0-9 ?!]/g, "").trim().slice(0, 8).trim();
  const encode = (s) => [...clean(s)].flatMap((ch) => [...hex(ch)].map((d) => parseInt(d, 16)));
  const letter = (pair) => { const c = parseInt(pair, 16); return c >= 32 && c < 95 ? String.fromCharCode(c) : "*"; };

  function create() {
    const S = {
      phase: "spell",                                /* spell > climb > steer > clamps > home */
      at: BOARD, goal: BOARD, queue: [], shot: null, photos: [], digits: "", text: "", sent: [],
      board: ["THE POD IS READY.", "SPELL ME A GO", "AND I LIFT OFF"],
      log: ["FAR 2 LOG: SOL 212 WAKE SEQUENCE TIME 00:00:00", "READING BUS... CLOCK CHECK... MAST TEMP -61 C", "CAMERA HEAD: FREE. BATTERY: 71 %. LINK: 9.6 KB", "RING OF SIGNS: 16 SEEN. BOARD: 1 SEEN"],
      wait: 0, lift: 0, range: 312, x: 0.62, y: -0.46, toX: 0.62, toY: -0.46, clamps: { L: false, R: false }, fired: [0, 0, 0, 0], burns: 0, clock: 0, lock: 0,
      say: "",
    };
    const note = (s) => { S.log.push(s); if (S.log.length > 60) S.log.shift(); };
    const near = (from, to) => { let d = (to - from) % PLACES; if (d > PLACES / 2) d -= PLACES; if (d < -PLACES / 2) d += PLACES; return d; };

    const aim = (i) => { if (S.shot) return false; S.goal = ((i % PLACES) + PLACES) % PLACES; return true; };
    const shoot = () => {
      if (S.shot || S.at !== S.goal) return false;
      S.shot = { place: S.at, lines: 0, board: S.at === BOARD ? S.board : null, n: S.photos.length + 1 };
      return true;
    };
    const spell = (s) => {
      const signs = encode(s);
      if (!signs.length || S.queue.length || S.shot) return false;
      S.digits = ""; S.text = "";
      S.queue = [...signs, BOARD];
      note(`SENDING ${clean(s)}: ${signs.map((d) => d.toString(16).toUpperCase()).join(" ")}`);
      return true;
    };
    const take = (i) => { if (S.queue.length || S.shot) return false; S.queue = [i]; return true; };

    const answer = () => {
      const word = S.text;
      if (S.digits.length % 2) S.board = ["ONE SIGN MISSING", "TWO SIGNS MAKE", "ONE LETTER"];
      else if (!word) return;
      else if (word === WORD && S.phase === "spell") { S.board = ["GO IT IS!", "OPEN YOUR CLAMPS.", "SEE YOU UP THERE"]; S.phase = "climb"; S.lift = 4; note("WORD GO READ BACK. POD LIFTS OFF"); }
      else if (S.phase !== "spell") S.board = ["CANNOT WRITE NOW", "I AM FLYING"];
      else S.board = REPLIES[word] ?? [`I READ ${word}`, "TELL ME MORE,", "OR SPELL GO"];
      S.sent.push(word); S.digits = ""; S.text = "";
    };
    const landed = (shot) => {                         /* a picture is complete */
      S.photos.push(shot);
      if (shot.place === BOARD) { note("PICTURE OF THE BOARD COMPLETE"); return; }
      const d = shot.place.toString(16).toUpperCase();
      S.digits += d;
      if (S.digits.length % 2 === 0) { const pair = S.digits.slice(-2); S.text += letter(pair); note(`SIGNS ${pair[0]} ${pair[1]} = ${letter(pair)}`); }
      else note(`SIGN ${d}. ONE MORE FOR A LETTER`);
      /* by hand: she sees a whole GO and answers without waiting */
      if (!S.queue.length && S.text === WORD && S.phase === "spell") S.queue = [BOARD];
    };

    const DIRS = { left: [0, -1, 0], up: [1, 0, -1], down: [2, 0, 1], right: [3, 1, 0] };
    const burn = (dir) => {                            /* the ship moves that way, so the pod moves the other way in the picture */
      const [i, dx, dy] = DIRS[dir];
      S.fired[i] = 0.5;
      if (S.phase !== "steer") return false;
      S.burns++;
      S.toX = Math.max(-1, Math.min(1, S.toX - dx * 0.1)); S.toY = Math.max(-1, Math.min(1, S.toY - dy * 0.1));
      return true;
    };
    const centred = () => Math.abs(S.toX) < OFF && Math.abs(S.toY) < OFF;
    const open = () => S.clamps.L && S.clamps.R;
    const clamp = (side) => {
      if (S.phase === "home") return false;
      S.clamps[side] = !S.clamps[side];
      if (S.phase === "clamps" && !S.clamps.L && !S.clamps.R) { S.phase = "home"; S.lock = 0; }
      return true;
    };

    const step = (dt) => {
      S.clock += dt;
      S.fired = S.fired.map((t) => Math.max(0, t - dt));
      if (S.wait > 0) S.wait -= dt;
      else if (S.shot) {
        S.shot.lines = Math.min(LINES, S.shot.lines + RATE * dt);
        if (S.shot.lines >= LINES) { const shot = S.shot; S.shot = null; landed(shot); S.wait = 0.25; }
      } else if (S.at !== S.goal) {
        const d = near(S.at, S.goal), s = TURN * dt;
        S.at = Math.abs(d) <= s ? S.goal : (S.at + Math.sign(d) * s + PLACES) % PLACES;
      } else if (S.queue.length) {
        if (S.at !== S.queue[0]) S.goal = S.queue[0];
        else { if (S.queue[0] === BOARD) answer(); S.queue.shift(); shoot(); }
      }
      if (S.phase === "climb" && !S.queue.length && !S.shot && (S.lift -= dt) <= 0) S.phase = "steer";
      if (S.phase === "steer") {
        if (S.range > HOLD) {                          /* a slow drift until the last metres */
          S.toX = Math.max(-1, Math.min(1, S.toX + 0.012 * Math.sin(S.clock / 3) * dt)); S.toY = Math.max(-1, Math.min(1, S.toY + 0.012 * Math.cos(S.clock / 4) * dt));
          S.range = Math.max(HOLD, S.range - 14 * dt);
        } else if (centred() && open()) S.range = Math.max(0, S.range - 8 * dt);
        if (S.range === 0) S.phase = "clamps";
      }
      if (S.phase === "home") S.lock = Math.min(1, S.lock + dt / 4);
      const k = Math.min(1, dt * 3);
      S.x += (S.toX - S.x) * k; S.y += (S.toY - S.y) * k;
    };

    /* One line that says what to do now. */
    const task = () => {
      if (S.phase === "spell") return S.queue.length || S.shot ? `The camera turns to the signs. ${S.text ? "So far: " + S.text : "Two signs make one letter."}` : "Jana waits on the ground with the pod ready. Spell GO to her with the camera.";
      if (S.phase === "climb") return "She read it. The pod lifts off.";
      if (S.phase === "steer") {
        if (!centred()) return S.range > HOLD ? `Pod at ${Math.round(S.range)} m. Steer until it sits on the cross, and open both clamps.` : "The pod waits at 40 m. Steer until it sits on the cross.";
        if (!open()) return "On the cross. Open both clamps.";
        return `On the cross, clamps open. It comes in: ${Math.round(S.range)} m.`;
      }
      if (S.phase === "clamps") return "The pod is in the ring. Close both clamps.";
      return "Caught. Jana is aboard. You can read the board again, or start over.";
    };
    const stage = () => ({ spell: 0, climb: 1, steer: 1, clamps: 2, home: 3 })[S.phase];
    return { S, aim, shoot, spell, take, burn, clamp, step, task, stage, centred, open };
  }

  const CORE = { create, encode, clean, letter, hex, SIGNS, BOARD, PLACES, LINES, HOLD, REPLIES };
  if (typeof module !== "undefined") module.exports = CORE; else root.CORE = CORE;
})(globalThis);
