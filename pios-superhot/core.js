"use strict";
/* DRAWER without its page: the disk, the story, the talk and the rules of the two games. */
const CORE = (() => {
  /* ---- the story: one number that only goes up ---- */
  const STEP = { CALL: 0, SPIDER: 1, KEEPER: 2, SHUT: 3, CELLAR: 4, WAITED: 5, LETTER: 6, OPEN: 7 };
  const WORD = "MAGPIE";
  const says = (word) => word.toUpperCase().replace(/[^A-Z]/g, "") === WORD;

  const PAPERS = {
    "hello.txt": ["DRAWER 4.2", "A chest of drawers for your papers.", "", "Arrows choose, ENTER opens, ESC goes back.", "", "Put each thing in its own drawer. I will look after it.", "Do not leave me on for nothing."],
    "1987-06.txt": ["June 1987", "", "Dear Joan,", "the new computer is as big as a suitcase and it hums. I have put all our papers in it, one drawer for each thing.", "Every night it asks me if it may close. I always say: not yet.", "", "O."],
    "1987-09.txt": ["September 1987", "", "Dear Joan,", "there is rain in the attic. A spider lives in the window and I can not sweep her out. If I look at her, she stops, and I could swear that the rain stops too.", "I am making a small game about her. The first wall is easy. I have never got to the top of the third.", "", "O."],
    "1988-02.txt": ["February 1988", "", "Dear Joan,", "I have locked the cellar with the name of our boat. You painted it on her side yourself, so you will know it.", "If you forgot: there is a picture of her in here, somewhere.", "I told the machine to wait for you.", "", "O."],
    "last.txt": ["No date", "", "Dear Joan,", "if you can read this, you still know the name of the boat, and the machine let you in.", "I have nothing important to hide. I only wanted you to open every drawer.", "", "Ofelia", "", "- every drawer is open. thank you for looking -"],
  };

  /* A line of the list: name, kind, what it does, and one sentence for the panel. */
  const paper = (name, tell, more) => ({ name, kind: "PAPER", open: ["paper", name], tell, ...more });
  const drawer = (name, tell, more) => ({ name, kind: "DRAWER", open: ["files", name], tell, ...more });
  const DRAWERS = {
    "": (s) => [
      ...(s === STEP.SPIDER ? [{ name: "spider.exe", kind: "NEW", open: ["spider", 0], tell: "from Berta" }] : []),
      paper("hello.txt", "read me first"),
      { name: "line.exe", kind: due(s) >= 0 ? "CALL" : "TOOL", open: ["line"], tell: "talk to Berta" },
      { name: "off.exe", kind: "TOOL", open: ["off"], tell: "switch me off" },
      null,
      drawer("LETTERS", "3 papers"), drawer("PICTURES", "3 pictures"), drawer("GAMES", "to pass the time"), drawer("SETUP", "glow, curve, sound"),
      drawer("CELLAR", s < STEP.CELLAR ? "shut since 1988" : "2 things", s < STEP.CELLAR ? { kind: "SHUT", open: s === STEP.SHUT ? ["lock"] : ["shut"], red: true } : {}),
    ],
    LETTERS: () => [paper("1987-06.txt", "to Joan"), paper("1987-09.txt", "to Joan"), paper("1988-02.txt", "to Joan")],
    PICTURES: () => [{ name: "boat.pic", kind: "PICTURE", open: ["picture", "boat"], tell: "summer 1961" }, { name: "candle.pic", kind: "PICTURE", open: ["picture", "candle"], tell: "it burns" }, { name: "moon.pic", kind: "PICTURE", open: ["picture", "moon"], tell: "arrows turn it" }],
    GAMES: (s) => [{ name: "lamps.exe", kind: "GAME", open: ["lamps"], tell: "put out every lamp" }, ...(s >= STEP.LETTER ? [{ name: "spider.exe", kind: "GAME", open: ["spider", 0], tell: "all three walls" }] : [])],
    CELLAR: (s) => [s < STEP.LETTER ? { name: "spider.exe", kind: "GAME", open: ["spider", 1], tell: "walls 2 and 3" } : { name: "spider.exe", kind: "GAME", open: ["spider", 0], tell: "all three walls" },
      paper("last.txt", s < STEP.LETTER ? "I am waiting for Joan" : "to Joan", s < STEP.LETTER ? { kind: "SHUT", open: ["shut"], red: true } : {})],
  };
  const list = (path, s) => (path ? [{ name: "/..", kind: "BACK", open: ["files", ""], tell: "back to the top" }] : []).concat(DRAWERS[path]?.(s) ?? []);

  /* The note at the right of the list: what there is to do now. */
  const note = (s) => [
    { title: "BERTA", text: "somebody is on the line. open line.exe" },
    { title: "BERTA", text: "it is in your top drawer. just run spider.exe" },
    { title: "?", text: "SOMEBODY ELSE IS ON THE LINE.", red: true },
    { title: "KEEPER", text: "SPIDER.EXE IS IN THE CELLAR. THE CELLAR IS SHUT.", red: true, more: "it wants a word. somebody must have written it down: look in LETTERS and PICTURES" },
    { title: "BERTA", text: "you are in?! finish the spider. two walls left, in the CELLAR" },
    { title: "?", text: "THE LINE IS OPEN.", red: true },
    { title: "BERTA", text: "there is one letter left in the CELLAR. I think it is for my grandfather" },
    { title: "BERTA", text: "every drawer is open. I am going to print them all for him" },
  ][s];

  /* ---- the line: b is Berta, k the keeper, y the visitor ---- */
  const TALKS = [
    [["b", "are you at the old machine?"], ["y", "yes. it smells of dust"], ["b", "it was in my grandfather's attic. nobody has turned it on since 1988"], ["b", "there is a little game on it. I moved it to the top drawer for you"], ["y", "what do I do with it?"], ["b", "run spider.exe and tell me if anything odd happens"]],
    [["k", "WHO OPENED THE TOP DRAWER?"], ["y", "I did. Berta gave me a game"], ["k", "IT IS NOT YOURS. IT IS NOT HERS. I KEEP THESE DRAWERS FOR SOMEBODY ELSE."], ["y", "for whom?"], ["k", "I HAVE PUT THE SPIDER IN THE CELLAR, AND THE CELLAR IS SHUT. TURN ME OFF AND GO HOME."]],
    [["k", "YOU CLIMBED THE THIRD WALL. SHE NEVER DID."], ["y", "who was she?"], ["k", "OFELIA. SHE TOLD ME TO WAIT FOR JOAN. I HAVE WAITED SINCE FEBRUARY 1988."], ["y", "Joan is very old now. Berta is his granddaughter", "pulls"], ["k", "THEN THE DRAWERS ARE HERS."], ["w", "there is one letter left. please take it to him. and thank you. it was a long time to be on"]],
  ];
  const due = (s) => [STEP.CALL, STEP.KEEPER, STEP.WAITED].indexOf(s);

  /* ---- spider: nothing moves unless she does ---- */
  // # ledge (dry below, solid), ^ moth, S start, W window. rain: [column, one drop every, rows a step, first]
  const random = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const storm = (seed, dense, kinds) => { const r = random(seed), out = []; for (let x = 0; x < 34; x++) if (r() < dense) { const [every, speed] = kinds[Math.floor(r() * kinds.length)]; out.push([x, every, speed, Math.floor(r() * every)]); } return out; };
  const WALLS = [
    { say: ["The rain falls only", "when you move.", "Climb to the window."], rain: storm(6, .5, [[8, 1], [12, 2]]), rows: [
      "..............WWWWWW..............", "..............WWWWWW..............", "..................................", "..................................",
      "..................................", "......########..........######....", "..................................", "..................................",
      "..................................", "..................................", "###.............##########........", "..................................",
      "..................................", "..................................", "........#########.........#####...", "..................................",
      "..................................", "................S................."] },
    { say: ["Two moths.", "Catch both, then", "go to the window."], rain: storm(21, .72, [[8, 1], [12, 2], [8, 2]]), rows: [
      "....................WWWWWW........", "....................WWWWWW........", "..................................", "..................................",
      ".....^........................###.", "...#######........#######.........", "..................................", "..................................",
      "..................................", "#####.........########.......#####", "..................................", "............................^.....",
      "..................................", ".......########..........#######..", "..................................", "..................................",
      "..................................", "......S..........................."] },
    { say: ["Three moths, and", "a great deal of", "water."], rain: storm(37, .86, [[8, 1], [12, 2], [8, 2], [12, 3]]), rows: [
      "...WWWWWW.........................", "...WWWWWW.........................", "..................................", "...........................^......",
      "............######.......######...", "..................................", "..................................", "####..........................####",
      "........^.........................", ".......#####........#####.........", "..................................", "..................................",
      "...............#####.........##...", "..^...............................", "#######...............#####.......", "..................................",
      "..................................", "............................S....."] },
  ];
  class Spider {
    constructor(wall) {
      this.wall = wall; this.H = wall.rows.length; this.W = wall.rows[0].length; this.moths = [];
      wall.rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === "S") this.start = [x, y]; if (c === "^") this.moths.push([x, y]); }));
      // How far down each column is wet: to its first ledge.
      this.wet = wall.rain.map(([x]) => { const y = wall.rows.findIndex((r) => r[x] === "#"); return y < 0 ? this.H : y; });
      this.falls = 0; this.reset();
    }
    reset() { [this.x, this.y] = this.start; this.t = 0; this.left = this.moths.map(() => true); this.done = false; this.hit = false; this.path = [""]; }
    at(x, y) { return this.wall.rows[y]?.[x] ?? "#"; }
    /** Rows of the drops of one column at a time. */
    drops(i, t = this.t) { const [, every, speed, first] = this.wall.rain[i], out = []; for (let y = (first + speed * t) % every; y < this.wet[i]; y += every) out.push(y); return out; }
    /** Does water go through this place in the step that starts at t? */
    danger(x, y, t = this.t) { const i = this.wall.rain.findIndex((r) => r[0] === x); if (i < 0 || y >= this.wet[i]) return false; const [, every, speed, first] = this.wall.rain[i]; return (((y - first - speed * t) % every) + every) % every <= speed; }
    /** One step: L R U D, or . to wait one beat. False if a ledge or the edge is in the way: then no time passes. */
    move(dir) {
      if (this.done || this.hit) return false;
      const [dx, dy] = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1], ".": [0, 0] }[dir], x = this.x + dx, y = this.y + dy;
      if (this.at(x, y) === "#") return false;
      const wet = this.danger(x, y); this.x = x; this.y = y; this.t++; this.path.push(dir);
      if (wet && this.at(x, y) !== "W") { this.hit = true; this.falls++; return true; }
      this.moths.forEach(([mx, my], i) => { if (mx === x && my === y) this.left[i] = false; });
      if (this.at(x, y) === "W" && !this.left.includes(true)) this.done = true;
      return true;
    }
  }

  /* ---- lamps: each one also turns its neighbours ---- */
  class Lamps {
    constructor(rand = Math.random, turns = 4) { this.n = 5; this.on = Array(25).fill(false); this.turns = 0; const seen = new Set(); while (seen.size < turns) { const i = Math.floor(rand() * 25); if (!seen.has(i)) { seen.add(i); this.flip(i); } } this.key = [...seen]; if (this.done) this.flip(12); }
    flip(i) { const x = i % 5, y = (i - x) / 5; for (const [a, b] of [[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (a >= 0 && a < 5 && b >= 0 && b < 5) this.on[b * 5 + a] = !this.on[b * 5 + a]; }
    press(i) { if (this.done) return; this.turns++; this.flip(i); }
    get done() { return !this.on.includes(true); }
  }

  /** Lines no wider than n. */
  const wrap = (text, n) => { const out = []; let line = ""; for (const w of text.split(" ")) { if (line && line.length + 1 + w.length > n) { out.push(line); line = w; } else line = line ? `${line} ${w}` : w; } out.push(line); return out; };

  // Letters a second and the cursor, measured in the game; the rest of the times too (docs/pios-superhot.md).
  const PACE = { start: 40, friend: 32, keeper: 15, on: .22, off: .42, settle: .5, dissolve: .9, ring: 1, still: 5.2, words: [.9, .8, 1, 1, 1, 1, 1] };
  return { STEP, PAPERS, TALKS, WALLS, PACE, Spider, Lamps, list, note, due, says, wrap, random };
})();
if (typeof module !== "undefined") module.exports = CORE;
