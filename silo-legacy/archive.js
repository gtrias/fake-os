// The rules of MARGINALIA: the shelf, the crossings, the count and the ring. No picture and no page in here.
"use strict";
(function (root) {
  const TEXTS = typeof module !== "undefined" ? require("./texts.js") : root.TEXTS;
  const { BOOKS, NAME, LINES, FROM, KEY } = TEXTS;
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", VIEWS = ["shelf", "sheet", "count", "ring"], SEVEN = 7;
  const mod = (n, m) => ((n % m) + m) % m, at = (c) => A.indexOf(c);

  /* The ring: under the outer A stands the letter `top`, and from there the inner alphabet runs backwards. The same turn hides and finds. */
  const ring = (text, top) => [...text].map((c) => at(c) < 0 ? c : A[mod(top - at(c), 26)]).join("");
  /* The count: A has the number `from`. */
  const number = (c, from = FROM) => at(c) + from, letter = (n, from) => A[n - from] ?? "·";
  const numbers = (text, from = FROM) => text.split(" ").map((w) => [...w].map((c) => number(c, from)));
  /* The crossings: rows of seven, each made from the one above by changing neighbours; between the third and the fourth the strands hang straight, as in the diagram. */
  const swap = (row, first) => { const r = [...row]; for (let i = first; i + 1 < r.length; i += 2) [r[i], r[i + 1]] = [r[i + 1], r[i]]; return r; };
  const STEPS = [0, 1, null, 0, 1]; // between row n and row n + 1: no change, or pairs from this place on
  const cross = (row) => STEPS.reduce((rows, s) => [...rows, s === null ? [...rows.at(-1)] : swap(rows.at(-1), s)], [[...row]]);
  const tie = (word) => [...STEPS].reverse().reduce((r, s) => s === null ? r : swap(r, s), [...word]).join("");

  const total = (b) => b.loans.reduce((n, l) => n + l[1], 0);
  const SLIP = { book: BOOKS.findIndex((b) => !b.loans.length), sheet: 1, top: at(NAME[0]), name: numbers(NAME)[0], lines: LINES.map((l) => ring(l, at(NAME[0]))) };
  SLIP.numbers = SLIP.lines.map((l) => numbers(l)); SLIP.size = LINES.join("").replaceAll(" ", "").length;
  /* The letters with a pinhole, in the order of the page. */
  const pins = BOOKS[SLIP.book].sheets[SLIP.sheet].flatMap(([, t]) => [...t.matchAll(/\{(.)\}/g)].map((m) => m[1].toUpperCase()));

  function start() {
    const S = { view: "shelf", sel: 0, sort: "shelf", order: BOOKS.map((_, i) => i), book: 0, sheet: 0, slip: false, found: [], crossed: false, from: 1, counted: false, top: 25, read: 0, reading: false, done: false, note: "", own: "" };
    const E = []; // what happened since the last look: the page animates and sounds from it
    const say = (name, more = {}) => { E.push({ name, ...more }); return true; };
    const book = () => BOOKS[S.book], chosen = () => BOOKS[S.order[S.sel]], sheets = (b = book()) => b.sheets ?? [b.body];
    const go = (view) => { if (S.view === view) return false; if (view === "sheet" && !S.slip) return W.open(); const from = S.view; S.view = view; S.note = ""; return say("view", { from }); };

    const W = {
      S, take: () => E.splice(0), book, chosen, sheets, go,
      onSlipSheet: () => S.slip && S.book === SLIP.book && S.sheet === SLIP.sheet,
      turn(n) { S.sel = mod(S.sel + n, BOOKS.length); S.note = ""; return say("turn", { by: n }); },
      sort() { const id = S.order[S.sel]; S.sort = S.sort === "shelf" ? "loans" : "shelf"; S.order = BOOKS.map((_, i) => i); if (S.sort === "loans") S.order.sort((a, b) => total(BOOKS[a]) - total(BOOKS[b]) || a - b); S.sel = S.order.indexOf(id); S.note = ""; return say("sort"); },
      open(i = S.order[S.sel]) { S.book = i; S.sel = S.order.indexOf(i); S.sheet = i === SLIP.book ? SLIP.sheet : 0; const first = i === SLIP.book && !S.slip; if (first) S.slip = true; S.view = "sheet"; S.note = ""; say("view", { from: S.view }); return first ? say("slip") : true; },
      leaf(n) { const to = Math.max(0, Math.min(sheets().length - 1, n)); if (to === S.sheet) return false; S.sheet = to; return say("leaf"); },
      pin(i = pins.findIndex((_, k) => !S.found.includes(k))) {
        if (!W.onSlipSheet() || i < 0 || S.found.includes(i)) return false;
        S.found.push(i); say("pin", { i }); if (S.found.length === SEVEN) { S.crossed = true; say("cross"); } return true;
      },
      row: () => S.slip && S.book === SLIP.book ? pins.map((c, i) => S.found.includes(i) ? c : "") : [...book().title.join("").replace(/[^A-Z]/g, "").slice(0, SEVEN)],
      count(n) { const to = Math.max(1, Math.min(13, S.from + n)); if (to === S.from || !S.slip) return false; S.from = to; S.note = ""; return say("count"); },
      name: () => SLIP.name.map((n) => letter(n, S.from)).join(""),
      run() { if (W.name() !== NAME) { S.note = "wrong"; return say("no"); } S.counted = true; return say("run"); },
      spin(n) { if (S.reading) return false; S.top = mod(S.top + n, 26); S.note = ""; return say("spin", { by: n }); },
      topTo(i) { const d = mod(i - S.top, 26); return d ? W.spin(d > 13 ? d - 26 : d) : false; },
      trial: (line) => S.counted ? ring(SLIP.lines[line], S.top) : "",
      begin() { if (S.top !== SLIP.top) { S.note = "wrong"; return say("no"); } S.reading = true; return say("read"); },
      letterRead() { if (!S.reading) return false; if (++S.read >= SLIP.size) { S.read = SLIP.size; S.reading = false; S.done = true; return say("done"); } return say("letter"); },
      /* Line and place of the letter that is read next. */
      place() { let n = Math.min(S.read, SLIP.size - 1); for (let l = 0; l < LINES.length; l++) for (let i = 0; i < LINES[l].length; i++) if (LINES[l][i] !== " " && n-- === 0) return { line: l, i }; },
      shown: () => { let n = S.read; return LINES.map((l) => { let s = ""; for (const c of l) { if (c !== " " && n-- <= 0) break; s += c; } return s.trimEnd(); }); },
      write(text) { S.own = text.toUpperCase().replace(/[^A-Z ]/g, " ").replace(/ +/g, " ").trimStart(); return say("own"); },
      ownNumbers: () => S.own.trim() ? numbers(ring(S.own.trim(), SLIP.top)).map((w) => w.map((n) => String(n).padStart(2, "0")).join(" ")).join(" / ") : "",

      /* The next step, said in one or two sentences. */
      now() {
        const b = chosen(), n = total(b), lent = (x) => { const t = total(x); return t ? `lent ${t} times` : "never lent"; }, title = (x) => x.title.join(" ");
        if (S.view === "shelf") return S.slip ? `${title(b)}, ${lent(b)}. The slip was in THE CARE OF GUTTERS.` : `Somebody hid a message in the one book that was never lent. ${title(b)} ${n ? `was lent ${n} times.` : "was never lent: open it."}`;
        if (S.view === "sheet") {
          if (!S.slip) return `${title(book())}, ${lent(book())}: no slip in it. The message is in the book that was never lent.`;
          if (S.book !== SLIP.book) return `${title(book())}. Reading helps, but the slip is in THE CARE OF GUTTERS.`;
          if (S.crossed) return "Crossed, the seven letters say FROM SIX: on the slip, the count begins at six. Take the slip to the numbers.";
          if (S.sheet !== SLIP.sheet) return "The letters with a pinhole are on the second sheet of this book.";
          return S.found.length ? `${S.found.length} of 7. Find the other letters with a red pinhole under them.` : "A slip of numbers, and a note in the margin. Seven letters on this sheet have a red pinhole under them. Touch them.";
        }
        if (S.view === "count") {
          if (!S.slip) return "No numbers yet. First find the slip, in the book that was never lent.";
          if (W.name() === NAME) return S.counted ? "WREN, whose slip this is. All the numbers are letters now. Take them to the ring." : "From six, the first four numbers say WREN. That is a name. Let the numbers run.";
          return `${S.note ? "Not yet. " : ""}Counted from ${S.from}, the name on the slip is ${W.name().replaceAll("·", "–")}: nobody. ${S.crossed ? "The pinholes said FROM SIX." : "The pinholes in the book say where to begin."}`;
        }
        if (!S.counted) return "The ring changes each letter for the one that stands below it. The letters are still numbers: count them first.";
        if (S.done) return "Wren was the night porter here. The pot is still there, and so is the chair. Now you can leave a line for the next one.";
        if (S.reading) return "The ring reads, letter by letter.";
        if (S.top === SLIP.top) return "W for Wren is at the top, and the line makes sense. Read it to the end.";
        return `${S.note ? "Not yet. " : ""}Wren’s note says: the first letter of my name goes to the top of the ring. Now ${A[S.top]} is there.`;
      },
      /* What the buttons are: [action, label, key]. The first one is what Enter does. */
      keys() {
        const back = ["back", "Back", "Esc"];
        if (S.view === "shelf") return [["open", "Open the book", "Enter"], ["prev", "Turn back", "←"], ["next", "Turn", "→"], ["sort", S.sort === "shelf" ? "Sort by loans" : "Sort by shelf", "S"]];
        if (S.view === "sheet") {
          const leaves = sheets().length > 1 ? [["prev", "Sheet before", "←"], ["next", "Next sheet", "→"]] : [];
          if (S.slip && S.book === SLIP.book) return [S.crossed ? ["tocount", "To the numbers", "Enter"] : S.sheet === SLIP.sheet ? ["pin", "Find a pinhole", "Enter"] : ["slipsheet", "To the slip", "Enter"], ...leaves, back];
          return [S.slip ? ["toslip", "To the slip", "Enter"] : ["back", "Back to the shelf", "Enter"], ...(S.slip ? [back] : [])];
        }
        if (S.view === "count") return !S.slip ? [["back", "To the shelf", "Enter"]] : [S.counted && W.name() === NAME ? ["toring", "To the ring", "Enter"] : ["run", "Run the numbers", "Enter"], ["prev", "Count from less", "←"], ["next", "Count from more", "→"], back];
        if (!S.counted) return [S.slip ? ["tocount", "To the numbers", "Enter"] : ["back", "To the shelf", "Enter"], ["prev", "Turn left", "←"], ["next", "Turn right", "→"]];
        if (S.done) return [["leave", "Leave a line", "Enter"], ["again", "Start again", "R"]];
        return S.reading ? [["skip", "To the end", "Enter"]] : [["read", "Read", "Enter"], ["prev", "Turn left", "←"], ["next", "Turn right", "→"], back];
      },
      act(name) {
        switch (name) {
          case "open": return W.open();
          case "sort": return W.sort();
          case "prev": case "next": { const n = name === "next" ? 1 : -1; return S.view === "shelf" ? W.turn(n) : S.view === "sheet" ? W.leaf(S.sheet + n) : S.view === "count" ? W.count(n) : W.spin(n); }
          case "pin": return W.pin();
          case "slipsheet": return W.leaf(SLIP.sheet);
          case "toslip": return W.open(SLIP.book);
          case "tocount": return go("count");
          case "run": return W.run();
          case "toring": return go("ring");
          case "read": return W.begin();
          case "skip": while (S.reading) W.letterRead(); return true;
          case "back": return S.view === "ring" && S.slip ? go("count") : S.view === "count" && S.slip ? (S.book === SLIP.book ? go("sheet") : W.open(SLIP.book)) : go("shelf");
          case "again": Object.assign(S, start().S); return say("view", { from: "ring" });
        }
        return false;
      },
    };
    return W;
  }

  const API = { A, VIEWS, SLIP, STEPS, mod, ring, number, letter, numbers, cross, tie, pins, total, start };
  if (typeof module !== "undefined") module.exports = API; else root.ARCHIVE = API;
})(globalThis);
