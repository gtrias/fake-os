"use strict";
/* The two programs that ARNA opens on the glass: Nil's lock and the bolt motor. Rules only, no drawing. */
(function (root) {
  /* Four boxes. Wrong code: red 0.10 s, lime 0.23 s, red 0.20 s, then empty (measured, trailer 42.37 to 42.87 s). */
  const BLINK = [["red", .10], ["lime", .23], ["red", .20]];
  function createLock(code) {
    const l = { code, digits: "", state: "ready", tone: "lime", t: 0, tries: 0 };
    l.press = (d) => {
      if (l.state !== "ready" || !/^\d$/.test(d)) return false;
      l.digits += d;
      if (l.digits.length === 4) { l.t = 0; l.state = l.digits === code ? "right" : "wrong"; if (l.state === "wrong") { l.tries++; l.tone = "red"; } }
      return true;
    };
    l.rub = () => { if (l.state === "ready") l.digits = l.digits.slice(0, -1); };
    l.step = (dt) => {
      if (l.state !== "wrong") return;
      l.t += dt; let end = 0;
      for (const [tone, time] of BLINK) { end += time; if (l.t < end - 1e-6) { l.tone = tone; return; } }
      l.tone = "lime"; l.digits = ""; l.state = "ready";
    };
    return l;
  }

  /* Twelve by twelve letters, read from the upper left corner: orange = not read, green = being read, white = read.
     Five of ARNA's words are among them. Held in time they turn red and stay out of the bolt; a letter of theirs
     that gets read, or a wrong pick, adds one to the alert. At 25, or at the end with a word missing, it starts over.
     The colours, the way it spreads and the two figures are from the frames; the rule is ours. */
  const SIZE = 12, NOISE = "vwxkzc", STUCK = ["goodnight", "alone", "sleep", "dark", "stay"], LIMIT = 25;
  function createGrid({ random = Math.random, seconds = 60, words = STUCK } = {}) {
    const g = { cells: [], words: [], alert: 0, done: 0, state: "reading", typed: "", slow: false, seconds };
    for (let i = 0; i < SIZE * SIZE; i++) g.cells.push({ ch: NOISE[Math.floor(random() * NOISE.length)], word: null, state: "new", key: Math.floor(i / SIZE) * 1.3 + (i % SIZE) + random() * 1.8 });
    const rows = []; for (let r = 2; r < SIZE; r++) rows.push(r);
    for (const text of words) {
      const r = rows.splice(Math.floor(random() * rows.length), 1)[0], c = Math.floor(random() * (SIZE - text.length + 1)), w = { text, held: false, at: [] };
      [...text].forEach((ch, k) => { const i = r * SIZE + c + k; Object.assign(g.cells[i], { ch, word: w }); w.at.push(i); });
      g.words.push(w);
    }
    const order = g.cells.map((_, i) => i).sort((a, b) => g.cells[a].key - g.cells[b].key);
    let front = 0;
    const alarm = () => { g.alert++; if (g.alert >= LIMIT) g.state = "lost"; };
    const all = () => g.words.every((w) => w.held);
    const hold = (w) => { w.held = true; for (const i of w.at) g.cells[i].state = "held"; };
    g.left = () => g.words.filter((w) => !w.held).length;
    g.step = (dt) => {
      if (g.state !== "reading") return;
      front = Math.min(order.length, front + dt * order.length / (all() ? 1.4 : g.seconds * (g.slow ? 2.5 : 1)));
      while (g.done < Math.floor(front) && g.state === "reading") {
        const c = g.cells[order[g.done++]];
        if (c.word && !c.word.held) { c.state = "lost"; alarm(); } else if (c.state !== "held") c.state = "read";
      }
      for (let k = g.done; k < Math.min(order.length, g.done + 7); k++) if (g.cells[order[k]].state === "new") g.cells[order[k]].state = "front";
      if (g.done === order.length && g.state === "reading") g.state = all() ? "won" : "lost";
    };
    g.pick = (i) => {
      const c = g.cells[i]; if (g.state !== "reading" || !c) return null;
      if (c.word) { if (c.word.held) return null; hold(c.word); g.typed = ""; return c.word.text; }
      if (!all()) alarm(); return "";
    };
    g.type = (ch) => {
      if (g.state !== "reading" || !/^[a-z]$/i.test(ch)) return null;
      g.typed = (g.typed + ch.toLowerCase()).slice(-9);
      const w = g.words.find((x) => !x.held && g.typed.endsWith(x.text)); if (w) { hold(w); g.typed = ""; return w.text; }
      return "";
    };
    g.percent = () => Math.floor(g.done / order.length * 100);
    return g;
  }
  root.ARNA_WORKS = { createLock, createGrid, BLINK, SIZE, LIMIT, NOISE, STUCK };
})(typeof window === "undefined" ? globalThis : window);
