"use strict";
/* BECAINA: homage to the desktop and the browser of a 2019 game. Name, company,
   zones, pages, sleepers, helper, tunes and pictures are the tribute's own.
   Everything is drawn dot by dot on a grid of 480 × 270, the grid of the game.
   Measures and colours come from the lossless pictures of its press kit and
   from its official stills (docs/hypnospace-hypnos.md). All timing is
   provisional: the trailers are edited. */

(function () {
  const { col, pic, paint, dots, flip, recolour, scale, bayer, hash } = window.PICTURES;
  const { SMALL, BOOK, glyph, space, width, wrap, headline } = window.LETTERS;
  const { RULES, ZONES, PAGES, PEOPLE, ROUNDS, LETTERS, GOODS, TUNES } = window.WEB;
  const $ = (id) => document.getElementById(id);
  const stage = $("stage"), word = $("word");
  const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---- colours. Measured: lavender (press kit 2), marmalade (press kit 4), shrimp (Steam 7) ---- */
  const THEMES = {
    lavender: {
      face: "#9bc7f5", title: ["#9ac7f5", "#c7e0f9", "#b0d3f7", "#96bcf5", "#93b1f5", "#8fa6f5", "#8c9bf5", "#8990f5", "#8990f5"], band: "#8990f5", ink: "#312454", accent: "#884bd3", line: "#bf4ad4",
      path: ["#884bd3", "#57348c", "#57348c", "#312454"], pathInk: "#dcaff0", bar: ["#c1edf5", "#9ac7f5", "#9ac7f5", "#c1edf5"], under: "#5992da", titleInk: "#5e4280", light: "#9befff",
      track: ["#894ad3", "#894ad3"], thumb: ["#ddfbff", "#9ac7f5"], edge: "#bf4bd3",
    },
    marmalade: {
      face: "#ffae00", title: ["#ffae00", "#ffae00", "#ffae00", "#ffae00", "#ffae00", "#f77a40", "#f77a40", "#f77a40", "#f77a40"], band: "#f77a40", ink: "#312856", accent: "#f7572a", line: "#f7572a",
      path: ["#3f120c", "#3f120c"], pathInk: "#ffa816", bar: ["#ffae00", "#ffae00"], under: "#f77a40", titleInk: "#3f120c", light: "#f1db6a",
      track: ["#864b46", "#202133"], thumb: ["#ff864a", "#fd5e43"], edge: "#864b49",
    },
    shrimp: {
      face: "#f5b399", title: ["#f5b399", "#f5b399", "#f5b399", "#f5b399", "#f5b399", "#e189f4", "#e189f4", "#e189f4", "#e189f4"], band: "#e189f4", ink: "#312354", accent: "#894bd2", line: "#bf4bd3",
      path: ["#874bd2", "#874bd2"], pathInk: "#dcaff0", bar: ["#f5b399", "#f5b399"], under: "#e388f5", titleInk: "#604083", light: "#cffe99",
      track: ["#c04bd1", "#8649d5"], thumb: ["#f8d0c2", "#f5b399"], edge: "#bf4bd3",
    },
  };
  /* The same in every theme (press kit 2, 4 and 5; Steam 7, 10, 11 and 13) */
  const BODY = "#141414", CREAM = "#ebe4dd", BOX = "#884bd3", MONEY = "#ede06d", GREEN = "#1f9325", RED = "#af1b25", SALMON = "#f5b399";
  const START = { page: "square", money: 0, minute: 124 };

  /* ---- the picture: one 32-bit number per dot ---- */
  let W = 480, H = 270, px = new Uint32Array(W * H), scaleTo = 2, narrow = false, top = 0;
  let clip = [0, 0, W, H], view = null, said = [];
  const inside = (x, y, w, h) => { const [a, b, c, d] = clip; return [Math.max(a, x), Math.max(b, y), Math.min(c, x + w), Math.min(d, y + h)]; };
  const within = (x, y, w, h, f) => { const old = clip; clip = inside(x, y, w, h); f(); clip = old; };
  const dot = (x, y, c) => { if (x >= clip[0] && y >= clip[1] && x < clip[2] && y < clip[3]) px[y * W + x] = c; };
  const rect = (x, y, w, h, c) => { const [a, b, e, f] = inside(x, y, w, h), k = col(c); if (e > a) for (let j = b; j < f; j++) px.fill(k, j * W + a, j * W + e); };
  const frame = (x, y, w, h, c) => { rect(x, y, w, 1, c); rect(x, y + h - 1, w, 1, c); rect(x, y, 1, h, c); rect(x + w - 1, y, 1, h, c); };
  const check = (x, y, w, h, c, d = null) => { const [a, b, e, f] = inside(x, y, w, h), k = col(c), l = d && col(d); for (let j = b; j < f; j++) for (let i = a; i < e; i++) if ((i + j) & 1) px[j * W + i] = k; else if (l) px[j * W + i] = l; };
  const blend = (a, b, k) => { let c = 0xff000000; for (const s of [0, 8, 16]) { const u = (a >> s) & 255; c |= Math.round(u + (((b >> s) & 255) - u) * k) << s; } return c >>> 0; };
  const fade = (x, y, w, h, cols, down = false) => {
    const [a, b, e, f] = inside(x, y, w, h), k = cols.map(col), n = k.length - 1, size = down ? h : w;
    const line = Array.from({ length: size }, (_, i) => { const t = size > 1 ? i / (size - 1) * n : 0, q = Math.min(n - 1, Math.floor(t)); return blend(k[q], k[q + 1], t - q); });
    for (let j = b; j < f; j++) for (let i = a; i < e; i++) px[j * W + i] = line[down ? j - y : i - x];
  };
  const dashes = (x, y, w, h, c) => { const k = col(c); for (let i = 0; i < w; i++) if (i % 4 < 2) { dot(x + i, y, k); dot(x + i, y + h - 1, k); } for (let j = 0; j < h; j++) if (j % 4 < 2) { dot(x, y + j, k); dot(x + w - 1, y + j, k); } };
  const blit = (s, x, y, thin = false) => {
    if (!s.p) { frame(x + 1, y + 1, s.w - 2, s.h - 2, "#5b5a65"); return; }   /* still on its way */
    const [a, b, e, f] = inside(x, y, s.w, s.h);
    for (let j = b; j < f; j++) for (let i = a, o = (j - y) * s.w + a - x; i < e; i++, o++) if (s.p[o] && !(thin && (i + j) & 1)) px[j * W + i] = s.p[o];
  };
  const tiled = (s, x, y, w, h, oy = 0) => {
    if (!s.p) { rect(x, y, w, h, "#26233a"); return; }
    const [a, b, e, f] = inside(x, y, w, h);
    for (let j = b; j < f; j++) { const r = (((j - y + oy) % s.h) + s.h) % s.h * s.w; for (let i = a; i < e; i++) px[j * W + i] = s.p[r + (i - x) % s.w]; }
  };
  const text = (str, x, y, c, font = SMALL) => {
    said.push(str);
    const k = col(c);
    for (const ch of str) {
      const g = glyph(font, ch);
      if (!g) { x += space(font); continue; }
      if (x < clip[2] && x + g.w >= clip[0]) g.rows.forEach((r, j) => { for (let i = 0; r; i++, r >>= 1) if (r & 1) dot(x + i, y + j, k); });
      x += g.w + 1;
    }
    return x;
  };
  const middle = (str, x, w, y, c, font) => text(str, x + Math.round((w - width(str, font)) / 2), y, c, font);
  const right = (str, x, y, c, font) => text(str, x - width(str, font), y, c, font);
  const cutTo = (str, w) => { if (width(str) <= w) return str; while (str && width(str + "...") > w) str = str.slice(0, -1); return str + "..."; };

  /* ---- small drawings, by hand ---- */
  const K = { k: "#312454", c: "#9befff", t: "#02cf9b", m: "#bf4ad4", y: "#e2e01c", o: "#ffb003", r: "#eb6f3d", w: "#ffffff", e: "#ebe4dd", g: "#7b8383", b: "#8990f5", d: "#4935aa", n: "#141414", x: "#5b5a65", p: "#884bd3", v: "#c57c39", s: "#e5be52" };
  const UI = {
    back: dots(K, "...tt.....", "..ttm.....", ".ttttttt..", "tttttttttm", ".ttmmmmttm", "..ttm...tm", "...mm...mm"),
    on: dots(K, ".....tt...", ".....ttt..", "..ttttttt.", ".tttttttttm", ".tt.mmtttm.", ".tt..mttm..", "..m...mm..."),
    pin: dots(K, "...oooo..", "...oyyo..", "...oyyo..", "..ooyyoo.", ".oyyyyyyo", ".rrrrrrrr", "....rr...", "....rr..."),
    lamp: dots(K, "...vv...", "..vvvv..", ".vooooov", ".vowwyov", ".vowwyov", ".vooyyov", ".vvvvvvv", "..vvvv.."),
    lens: dots(K, "...bbbb..", "..bd..db.", "..b....b.", "..bd..db.", "..bbbbb..", ".bbd.....", "bbd......", "bd......."),
    who: dots(K, "...bbb...", "..bbbbb..", "..bbbbb..", "...bbb...", ".bbbbbbb.", "bbbbbbbbb", "bbdbbbdbb"),
    home: dots(K, "...kk...", "..kkkk..", ".kkkkkk.", "kkkkkkkk", ".kk..kk.", ".kk..kk."),
    out: dots(K, ".wwwwww", ".w....w", "ww....w", ".w....w", "ww....w", ".wwwwww"),
    moon: dots(K, "xxcccxxx", "xcccxxxx", "xccxxxxx", "xccxxxxx", "xcccxxcx", "xxcccccx", "xxxccxxx"),
    desk: dots(K, "vvvvvvvv", "veevveev", "veevveev", "vvvvvvvv", "veevveev", "veevveev", "vvvvvvvv"),
    list: dots(K, "bbbbbbbb", "bebeeeeb", "bbbbbbbb", "bebeeeeb", "bbbbbbbb", "bebeeeeb", "bbbbbbbb"),
    round: dots({ g: GREEN, e: CREAM, a: "#6cb99a" }, "ggeeeegg", "geggggae", "geggggge", "gegggggg", "gegggggg", "geggggge", "gaeeeeea"),
    leave: dots({ r: RED, e: CREAM }, "reeeerrr", "rerrrrer", "rerrreer", "rereeeee", "rerrreer", "rerrrrer", "reeeerrr"),
    phones: dots({ k: "#312454", c: "#9befff" }, "...kkkk...", "..kcccck..", ".k......k.", "kc......kc", "kc......kc", "kk......kk", "kkk....kkk", ".kk....kk."),
    play: dots(K, "kn.....", "knn....", "knnn...", "knnnn..", "knnnnn.", "knnnnnm", "knnnnnc", "knnnnc.", "knnnc..", "knnc...", "knc....", "kc....."),
    pause: dots(K, "kkm..kkm", "knn..knn", "knn..knn", "knn..knn", "knn..knn", "knn..knn", "knn..knn", "knn..knn", "knn..knn", "knn..knn", "knn..knn", "knn..knn"),
    eye: dots({ y: MONEY }, "y...y", "yyyyy", ".yyy.", "y.y.y"),
    lids: dots({ k: "#302454" }, "....kkkkk....", "..kk.....kk..", "kk...kkk...kk", "k....kkk....k", "kk...kkk...kk", "..kk.....kk..", "....kkkkk...."),
    cross: dots({ r: "#cc3344" }, "r......r", ".r....r.", "..r..r..", "...rr...", "...rr...", "..r..r..", ".r....r.", "r......r"),
    shut: dots({ r: "#e0673c" }, "rr.....rr", "rrr...rrr", ".rrr.rrr.", "..rrrrr..", "...rrr...", "..rrrrr..", ".rrr.rrr.", "rrr...rrr", "rr.....rr"),
    tick: dots({ o: "#ffb000", r: "#f07038", b: "#8890f5" }, "...........roo.b", "..........rooo.b", "..rr......roorb.", ".rooo....rooob..", ".rooor..rooorb..", "..rooo..roorb...", "...rooorooobb...", "...roooooorb....", "....rooooorb....", ".....roooob.....", ".....rroorb.....", "......rrrb......", ".......rb......."),
    bell: dots({ o: "#f0e69f", r: "#f07038", m: "#bf4bd3" }, "......rr......", "....rroorr....", "...rooooorr...", "...rooooorm...", "..roooooorrm..", "..roooooorrm..", "..roooooorrm..", ".rooooooorrrm.", "rrrrrrrrrrrrrm", ".....roorm....", "......mm......"),
    bigLamp: dots({ k: "#c03048", o: "#ffb000", y: "#ffe680", r: "#f07038" }, "......kkkk......", ".....k....k.....", "....kkkkkkkk....", "...kkrrrrrrkk...", "..kkrrrrrrrrkk..", "...koooooooork..", "...kooyyyooork..", "...koyyyyyoork..", "...koyyyyyoork..", "...koyyyyyoork..", "...kooyyyooork..", "...koooooooork..", "...kkkkkkkkkkk..", "..kkkkkkkkkkkkk.", "................", "...kkkkkkkkkk...", ".kkrrrrrrrrrrkk.", "...kkkkkkkkkk..."),
    arrow: dots({ k: "#312454", w: "#ffffff", b: "#c9defb", l: "#8fb4f3" }, "k.........", "kk........", "kwk.......", "kwbk......", "kwbbk.....", "kwbbbk....", "kwbbblk...", "kwbbbblk..", "kwbbbbblk.", "kwbbblkkkk", "kwbkblk...", "kwk.kblk..", "kk..kblk..", ".....kk..."),
    hand: dots({ k: "#312454", w: "#ffffff", b: "#c9defb" }, "...kk......", "..kwwk.....", "..kwwk.....", "..kwwk.....", "..kwwkkkk..", "..kwwkwwkkk", "kkkwwkwwkwk", "kwkwwwwwwbk", "kwwwwwwwwbk", ".kwwwwwwwbk", ".kwwwwwwbk.", "..kwwwwwbk.", "..kwwwwbk..", "..kkkkkkk.."),
    lampHand: dots({ k: "#312454", o: "#ffb000", y: "#ffff99", v: "#8a5a3a", w: "#ffffff" }, "....kkk....", "...k...k...", "..kkkkkkk..", ".kvvvvvvvk.", "..kyyyyyk..", "..kywwyok..", "..kywwyok..", "..kyyyyok..", ".kvvvvvvvk.", ".kkkkkkkkk."),
    glass: dots({ k: "#312454", w: "#ffffff", b: "#8fb4f3" }, "kkkkkkkkk", ".kwwwwbk.", ".kwbbbbk.", "..kbbbk..", "...kbk...", "...kbk...", "..kwwbk..", ".kwwbbbk.", ".kbbbbbk.", "kkkkkkkkk"),
    down: dots({ m: "#bf4bd2" }, "mmmmm", ".mmm.", "..m.."),
  };

  /* ---- state ---- */
  let S;
  const fresh = () => ({
    page: START.page, back: [], ahead: [], scroll: 0, looked: "", words: [], pins: [], panel: null, aim: null, tabOf: 0,
    stack: ["web"], at: {}, tab: "letters", letter: "copy", letterScroll: 0, round: "copy", roundScroll: 0,
    mail: [{ id: "copy", at: 124, isNew: true }, { id: "welcome", at: 121, isNew: false }], post: null,
    found: {}, check: null, result: null, money: START.money, coins: [],
    files: [], owned: ["lavender", "quilt", "gingham"], theme: "lavender", wall: "quilt", trail: true, draft: null, install: null, file: 0,
    helper: null, sheep: [], blocks: [], counted: 0, menu: false, toast: null, leave: false, minute: START.minute, clock: 0,
    radio: { on: false, rain: 6, train: 4, kettle: 2 }, tune: null,
  });
  let dirty = true, time = 0, beat = 0;
  const redraw = () => { dirty = true; };
  const say = (s) => { $("say").textContent = s; };
  const T = () => THEMES[S.draft ? S.draft.theme : S.theme];
  const owns = (id) => S.owned.includes(id);
  const isOpen = (id) => S.stack.includes(id);
  const topmost = () => S.stack[S.stack.length - 1];
  const count = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const hour = (m) => { const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")}${h < 12 ? "A" : "P"}`; };
  const DATE = "1999.03.21";
  /* The check and the pay stay on top until they are done: no round can get lost under another window. */
  const pinned = (w) => w === "check" || w === "result";
  const pile = (list) => { S.stack = [...list.filter((w) => !pinned(w)), ...S.stack.filter(pinned)]; };
  const open = (id) => { if (pinned(id)) S.stack.push(id); else pile([...S.stack.filter((w) => w !== id), id]); S.menu = false; entering = true; redraw(); tell(); };
  const close = (id) => { S.stack = S.stack.filter((w) => w !== id); if (id === "settings") S.draft = null; entering = true; redraw(); tell(); };
  let entering = false;

  /* ---- what can be pressed: rebuilt with every drawing ---- */
  let hits = [];
  const hit = (id, label, x, y, w, h, act, more = {}) => { hits.push({ id, label, x, y, w, h, act, clip, ...more }); };
  const cover = (x, y, w, h, more = {}) => hits.push({ block: true, x, y, w, h, clip, ...more });
  const has = (a, x, y) => x >= a.x && y >= a.y && x < a.x + a.w && y < a.y + a.h && x >= a.clip[0] && y >= a.clip[1] && x < a.clip[2] && y < a.clip[3];
  const under = (x, y) => { for (let i = hits.length - 1; i >= 0; i--) if (has(hits[i], x, y)) return hits[i]; return null; };
  let focus = null, hover = null, mouse = null, byKey = false;
  const lit = (id) => (byKey && focus === id) || (mouse && hover === id);

  /* ---- pages: from blocks to places ---- */
  const lineOf = (f) => (f === BOOK ? 11 : 8);
  const light = (hex) => { const n = parseInt(hex.slice(1), 16); return (n >> 16) + ((n >> 8) & 255) + (n & 255) > 390; };
  const art = new Map();
  function artOf(b, w) {
    const key = b.s + "|" + w;
    if (!art.has(key)) {
      let l = b.letter, s = paint(headline(b.s, l), b.paint);
      while (s.w > w && l.h > 9) { l = { ...l, h: l.h - 1, t: Math.max(2, l.t * (l.h - 1) / l.h) }; s = paint(headline(b.s, l), b.paint); }
      art.set(key, s);
    }
    return art.get(key);
  }
  function place(blocks, x, w, y, out) {
    for (const b of blocks) {
      const side = (iw) => (b.al === "l" ? x : b.al === "r" ? x + w - iw : x + Math.round((w - iw) / 2));
      if (b.k === "gap") y += b.h;
      else if (b.k === "line") { out.push({ b, x: x + 4, y: y + 2, w: w - 8, h: 1 }); y += 5; }
      else if (b.k === "text" || b.k === "link") {
        const f = b.f === "BOOK" || b.big ? BOOK : SMALL, lines = wrap(b.s, w - 8, f), lh = lineOf(f), wide = Math.max(...lines.map((l) => width(l, f)));
        const it = { b, f, lines, x: b.k === "link" && b.al === "c" ? side(wide + 6) : x + 1, y, w: b.k === "link" ? wide + 6 : w - 2, h: lines.length * lh + 3 };
        out.push(it); y += it.h;
      } else if (b.k === "art") { const s = artOf(b, w); out.push({ b, s, x: side(s.w), y, w: s.w, h: s.h }); y += s.h; }
      else if (b.k === "pic") { const s = pic(b.pic), e = b.frame ? 3 : 0; out.push({ b, s, x: side(s.w) - e, y, w: s.w + 2 * e, h: s.h + 2 * e }); y += s.h + 2 * e; }
      else if (b.k === "banner") { out.push({ b, x, y, w, h: 96 }); y += 96; }
      else if (b.k === "note") { const lines = wrap(b.s, w - 52), h = Math.max(31, lines.length * 8 + 12); out.push({ b, lines, x: x + 3, y: y + 3, w: w - 6, h }); y += h + 4; }
      else if (b.k === "get") { const iw = width(b.s) + 18; out.push({ b, x: side(iw), y, w: iw, h: 17 }); y += 19; }
      else if (b.k === "buy") { const lines = wrap(GOODS[b.item].s, w - 74), h = Math.max(38, lines.length * 8 + 30); out.push({ b, lines, x: x + 5, y, w: w - 10, h }); y += h; }
      else if (b.k === "panel") { const it = { b, x: x + 5, y, w: w - 10, h: 0 }; out.push(it); y = place(b.body, x + 8, w - 16, y + 4, out) + 3; it.h = y - it.y; }
      else if (b.k === "row") {
        const sum = b.weights.reduce((p, q) => p + q, 0), ws = b.weights.map((k) => Math.floor(w * k / sum));
        const tight = b.cols.some((c, i) => c.some((e) => (e.k === "pic" ? pic(e.pic).w > ws[i] : ws[i] < 66)));
        if (tight) for (const c of b.cols) y = place(c, x, w, y, out) + 2;
        else { let cx = x, low = y; b.cols.forEach((c, i) => { low = Math.max(low, place(c, cx, ws[i], y, out)); cx += ws[i]; }); y = low; }
      }
    }
    return y;
  }
  const words = (b) => (b.cols ? b.cols.flat() : b.body || []).map(words).concat([b.s, b.alt, b.item && `${GOODS[b.item].name} ${GOODS[b.item].s}`]).filter(Boolean).join("\n");
  const pageText = (p) => p.body.map(words).filter(Boolean).join("\n");
  const plain = new Map(Object.entries(PAGES).map(([id, p]) => [id, `${p.title}\n${p.by}\n${pageText(p)}`.toLowerCase()]));
  /* A word finds the pages that carry it; a page on no list only by its own label. */
  const search = (q) => Object.keys(PAGES).filter((id) => {
    const p = PAGES[id], exact = p.tags.some((t) => t.toLowerCase() === q);
    return exact || (!p.hidden && plain.get(id).includes(q));
  }).sort((a, b) => (PAGES[b].tags.some((t) => t.toLowerCase() === q) ? 1 : 0) - (PAGES[a].tags.some((t) => t.toLowerCase() === q) ? 1 : 0));
  function results(q) {
    const list = q.startsWith("by ") ? Object.keys(PAGES).filter((id) => !PAGES[id].hidden && PAGES[id].by.toLowerCase() === q.slice(3)) : search(q);
    return {
      zone: null, title: "Word search", by: "", tags: [], bg: "tile:night", ink: "#ffffcc",
      body: [{ k: "gap", h: 8 }, { k: "art", s: q.slice(0, 16), letter: { h: 20, t: 4 }, paint: { fill: ["#ffffff", "#9999ff"], edge: ["#330066"] } }, { k: "gap", h: 6 },
        { k: "text", s: list.length ? `${count(list.length, "page")} for "${q}"` : `Nobody has written "${q}". Try a word you have read on a page or in a letter.`, al: "c" }, { k: "gap", h: 6 },
        ...list.flatMap((id) => [{ k: "line", style: "dots", c: "#663399" }, { k: "gap", h: 2 }, { k: "link", s: PAGES[id].title, to: id, big: 1 }, { k: "text", s: `${ZONES[PAGES[id].zone]} - by ${PAGES[id].by}`, c: "#cc99ff" }, { k: "gap", h: 5 }]), { k: "gap", h: 20 }],
    };
  }
  let laid = null;
  function current() {
    const q = S.page.startsWith("?") ? S.page.slice(1) : null, bw = W - 17, w = narrow ? bw : Math.min(300, bw), key = `${S.page}|${w}`;
    if (!laid || laid.key !== key) {
      const page = q === null ? PAGES[S.page] : results(q), items = [];
      const h = place(page.body, 0, w, 0, items);
      items.forEach((it, i) => { it.n = i; });
      laid = { key, page, items, w, h };
    }
    return laid;
  }

  /* ---- going about ---- */
  function show(id, keep) { S.page = id; S.scroll = keep || 0; S.menu = false; S.tune = null; if (!isOpen("web") || topmost() !== "web") open("web"); redraw(); tell(); }
  function go(id) { if (id !== S.page) { S.back.push([S.page, S.scroll]); S.ahead = []; } show(id); }
  function goBack() { const p = S.back.pop(); if (p) { S.ahead.push([S.page, S.scroll]); show(...p); } }
  function goOn() { const p = S.ahead.pop(); if (p) { S.back.push([S.page, S.scroll]); show(...p); } }
  function lookFor(q) {
    q = q.trim().toLowerCase();
    if (!q) return;
    if (!q.startsWith("by ")) S.words = [q, ...S.words.filter((w) => w !== q)].slice(0, narrow ? 5 : 9);
    if (narrow) S.panel = null;
    word.value = ""; S.looked = "";
    go("?" + q);
  }
  function openSearch() { S.panel = S.panel === "search" ? null : "search"; S.aim = null; redraw(); tell(); if (S.panel) { draw(); word.focus({ preventScroll: true }); } }
  const roundOf = (id) => ROUNDS.find((r) => r.id === id);
  const nowRound = () => ROUNDS.find((r) => S.mail.some((m) => m.id === r.id) && !S.found[r.id]);
  function readLetter(id) { S.letter = id; S.letterScroll = 0; const m = S.mail.find((l) => l.id === id); m.isNew = false; redraw(); tell(); }
  /* The line under the screen: the next useful step for where the visitor is. */
  const ASLEEP = "You are asleep. A letter from the Lamp Office is waiting: press it, or walk around first.";
  const lampLine = () => `Lamp lit for ${RULES[S.aim].name}. Now shine it on the exact thing: click it, or Tab to it and press Enter. Esc puts it out.`;
  function nextStep() {
    const w = topmost(), letters = w === "board" && S.tab === "letters";
    if (S.sheep.length) return "Sheep on the desk. Count them: click ten and the rest go home.";
    if (w === "files") return "Press a file to install it, or to use it once it is installed.";
    if (w === "settings") return "Choose how your desk looks and sounds, then press Keep.";
    if (w === "photo") return "Have a good look at the picture, then close it and go on with the round.";
    if (w && w !== "web" && w !== "board") return null;
    if (letters) S.mail.find((m) => m.id === S.letter).seen = true;
    const unread = S.mail.find((m) => !m.seen && m.isNew), r = nowRound();
    if (letters && r && S.letter === r.id) return "Read the letter, then press Go to Lantern Square under it to start looking.";
    if (unread) return unread.id === "copy" ? ASLEEP : "A new letter is waiting: open the Lamplighter board to read it.";
    if (w === "board") return r ? `Round ${ROUNDS.indexOf(r) + 1} is open. Go back to the browser and look for the page that breaks the rule.` : "No round is open. Go back to the browser and walk around, or spend your winks at the Night Shop.";
    if (!w) return "This is your desk. Open Becaina Roamer to walk through the pages, or the Lamplighter board to read your letters.";
    if (S.aim !== null) return lampLine();
    if (S.panel === "rules") return "Choose the rule that is broken.";
    const { page, items } = current();
    if (items.some((i) => i.b.bad && !S.found[i.b.bad[1]])) return "Something on this page breaks a rule. Press the lamp in the bar above, choose the rule, and shine it on the exact thing.";
    if (S.page.startsWith("?")) return items.some((i) => i.b.to) ? "Open one of the pages found, or search for another word." : "No page has that word. Search for one you have read on a page or in a letter.";
    if (page === PAGES.shop) return "Buy something with your winks, or press the house in the bar above to go back to the square.";
    return r ? "Follow a link, or press the magnifying glass and search for a word you have read." : "No round is open. Follow a link, search for a word, or spend your winks at the Night Shop.";
  }
  function tell() {                         /* the same for those who listen */
    const w = topmost(), at = w === "web" ? current().page : null, l = LETTERS.find((x) => x.id === S.letter);
    $("reader").textContent = at ? `${at.title}, by ${at.by || "the search"}\n${pageText(at)}` : w === "board" && S.tab === "letters" ? `${l.subject}\nFrom ${l.from}\n${l.s}` : w === "board" ? ROUNDS.filter((r) => S.mail.some((m) => m.id === r.id)).map((r) => `${r.name}: ${r.s} ${S.found[r.id] ? "Closed." : "Open."}`).join("\n") : "";
    const step = nextStep(); if (step) say(step);
  }

  /* ---- shining the lamp ---- */
  function chooseRule(n) {
    S.aim = n; if (narrow) S.panel = null;
    say(lampLine());
    redraw();
  }
  const lampOut = () => { S.aim = null; S.panel = null; redraw(); tell(); };
  function shine(it) {
    if (S.check) return;
    const [rule, id] = it.b.bad || [];
    S.check = { rule: S.aim, id, right: id !== undefined && rule === S.aim && !S.found[id], done: !!S.found[id], wrongRule: id !== undefined && rule !== S.aim, t: 0, steps: 0 };
    S.aim = null; S.panel = null;
    say("The Lamp Office is having a look."); blip(520); open("check");
  }
  const STEP = 900;                         /* provisional */
  function checked() {
    const c = S.check, r = c.id && roundOf(c.id);
    close("check"); S.check = null;
    if (c.done) S.result = { ok: false, s: "We have already taken that down. It is quite down." };
    else if (c.right) S.result = { ok: true, id: c.id, pay: r ? 40 : 10, s: r ? { copy: "That is Wilf's marrow. The ladybird gave it away.", bell: "It rang. We have put a cosy on it.", flock: "One sheep, it said. We stopped counting at forty." }[c.id] : c.id === "rude" ? "Wilf is not a balloon. Small thing, well spotted." : "412 winks for no gloves. Small thing, well spotted." };
    else S.result = { ok: false, s: c.wrongRule ? "Something is wrong with that, but not under that rule. Try another." : c.rule === 2 ? "It does not ring. We held it to our ear." : "Nothing wrong with that. Shine on the exact thing, and nothing next to it." };
    say(S.result.ok ? `Rule broken. ${S.result.s} Press the button to take ${S.result.pay} winks.` : S.result.s);
    if (S.result.ok) { S.found[c.id] = true; blip(660); blip(880, .1); } else blip(200);
    open("result");
  }
  function takeWinks() {
    const { pay, id } = S.result, [x, y] = [W / 2, H * .82];
    close("result"); S.result = null;
    if (quiet.matches) S.money += pay;
    else for (let i = 0; i < pay / 5; i++) S.coins.push({ x: x + (hash(i, 1) - .5) * 70, y: y + hash(i, 2) * 14, t: -i * 90, by: 5, n: i });
    if (quiet.matches) blip(990);
    const next = { copy: "bell", bell: "flock", flock: "end" }[id];
    if (next) S.post = { id: next, t: 2600 };
    say(`${pay} winks. ${next ? "" : "Small things pay ten."}`);
    redraw();
  }
  function deliver(id) {
    S.mail.unshift({ id, at: S.minute, isNew: true }); S.letter = id; S.letterScroll = 0;
    const r = roundOf(id); if (r) S.round = id;
    bubble(id === "end" ? "A letter from Ottoline" : "A letter from the LAMP OFFICE", () => { S.tab = "letters"; readLetter(id); open("board"); });
    blip(740); blip(990, .12);
  }
  const bubble = (s, act) => { S.toast = { s, act }; say(s); redraw(); };

  /* ---- the shop, the files, the installer ---- */
  function buy(id) {
    const g = GOODS[id];
    if (S.files.some((f) => f.id === id)) { bubble(`You have ${g.name}. It is in FILES`, () => open("files")); return; }
    if (S.money < g.price) { bubble(`${g.name} costs ${g.price} winks. You have ${S.money}`, () => { S.tab = "rounds"; open("board"); }); blip(180); return; }
    S.money -= g.price; fetchFile(id); blip(990); blip(1320, .08);
  }
  function fetchFile(id) {
    if (!S.files.some((f) => f.id === id)) S.files.unshift({ id, at: S.minute, installed: false });
    S.file = 0;
    open("files"); say(`${GOODS[id].file} is in FILES. Open it there to install it.`);
  }
  function openFile(i) {
    const f = S.files[i]; S.file = i;
    if (f.installed && f.id !== "free_sheep") { use(f.id); return; }
    S.install = { id: f.id, t: 0, done: false }; say(`Installing ${GOODS[f.id].name}.`); open("install");
  }
  const INSTALL = 2600;                     /* provisional: about 1 s in the edited trailer */
  function installed() {
    const { id } = S.install; S.install.done = true; S.files.find((f) => f.id === id).installed = true;
    if (!owns(id)) S.owned.push(id);
    if (id === "mothilda") { S.helper = { say: "Hello! I am Mothilda and that bar is full now. Shall I shine a little on your round?", ask: "hint", n: 0 }; close("install"); open("install"); }
    if (id === "free_sheep") release();
    say(id === "free_sheep" ? "One sheep has been installed. And one more." : `${GOODS[id].name} has been installed.`); blip(880);
    redraw();
  }
  function use(id) {
    if (isOpen("install") && id !== "roller") close("install");
    if (THEMES[id]) { S.theme = id; say(`Theme: ${GOODS[id].name}.`); }
    else if (id === "bath") { S.wall = "bath"; S.stack = S.stack.filter((w) => w !== "web" && w !== "board"); say("Wallpaper: DEEP BATH."); }
    else if (id === "mothilda") callHelper();
    else if (id === "radio") { open("radio"); return; }
    else if (id === "roller") { roll(); return; }
    redraw();
  }

  /* ---- the helper ---- */
  function callHelper() { S.helper = S.helper ? null : { say: "You called? Shall I shine a little on your round?", ask: "hint", n: 0 }; redraw(); if (S.helper) say("Mothilda: " + S.helper.say); }
  function help() {
    const r = nowRound(), h = S.helper; h.ask = "more";
    if (S.sheep.length) h.say = `Oh, wool! Count them. Click ten and the rest go home.${owns("roller") ? "" : " Or buy the LINT ROLLER."}`;
    else if (!r) h.say = "Your rounds are done. I would sit by a lamp now, if I were you. I am always by a lamp.";
    else { h.say = r.hint[Math.min(h.n, 2)]; h.n++; h.last = h.n > 2; }
    say("Mothilda: " + h.say); redraw();
  }

  /* ---- the flock: harmless, and gone at ten ---- */
  const FLOCK = 26;
  function release() {
    S.counted = 0; S.sheep = [[-110, -40, 2], [W - 230, -34, 2], [W / 2 - 75, H / 2 - 40, 1], [-34, 60, 1], [W - 112, H - 142, 1]].map(([x, y, big], i) => ({ x: Math.round(x), y: Math.round(y), big, flip: i === 0, t: 0, id: 100 + i })); S.blocks = [];
    const n = narrow ? 12 : FLOCK;
    for (let i = 1; i <= n; i++) S.sheep.push({ x: Math.round(hash(i, 5) * (W - 50) - 10), y: Math.round(20 + hash(i, 6) * (H - 84)), flip: hash(i, 7) > .5, tint: Math.floor(hash(i, 8) * 4), t: quiet.matches ? 0 : -i * 110, id: i });
    for (let i = 0; i < 40; i++) S.blocks.push([Math.floor(hash(i, 9) * W / 24) * 24, Math.floor(1 + hash(i, 10) * H / 24) * 24, Math.floor(hash(i, 11) * W / 24) * 24, Math.floor(1 + hash(i, 12) * H / 24) * 24]);
    S.stack = S.stack.filter((w) => w !== "install" && w !== "files"); entering = true;
  }
  const NUMBERS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
  function countSheep(id) {
    S.sheep = S.sheep.filter((s) => s.id !== id); S.counted++; blip(300 + S.counted * 40);
    if (S.counted >= 10 || !S.sheep.length) { flockGone("Ten. The rest have gone home"); return; }
    say(`${NUMBERS[S.counted]}.`); redraw();
  }
  function flockGone(s) { S.sheep = []; S.blocks = []; S.files = S.files.filter((f) => f.id !== "free_sheep"); S.owned = S.owned.filter((o) => o !== "free_sheep"); bubble(s, () => {}); if (S.helper) S.helper = null; }
  function roll() { if (isOpen("install")) close("install"); if (S.sheep.length) flockGone("All the wool is on the roller"); else bubble("The roller finds nothing. Very clean desk", () => {}); }

  /* ---- sound: own synthesis, off until asked for ---- */
  let audio = null, sound = false, air = null;
  function blip(f, wait = 0) {
    if (!sound) return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + wait;
    o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(.04, t); g.gain.exponentialRampToValueAtTime(.0005, t + .16);
    o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + .18);
  }
  function setSound(on) {
    if (on && !audio) {
      const Audio = window.AudioContext; if (!Audio) return;
      audio = new Audio();
      const n = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const strand = (type, freq, q) => { const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = n; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(audio.destination); s.start(); return g; };
      air = { rain: strand("highpass", 2400, .4), train: strand("lowpass", 130, 1), kettle: strand("bandpass", 1900, 9) };
    }
    sound = on; if (audio) audio[on ? "resume" : "suspend"]?.();
    $("sound").textContent = on ? "Sound on" : "Sound off"; $("sound").setAttribute("aria-pressed", String(on)); mixer(); redraw();
  }
  function mixer() { if (air) for (const k of ["rain", "train", "kettle"]) air[k].gain.value = sound && S.radio.on ? S.radio[k] * { rain: .006, train: .05, kettle: .02 }[k] : 0; }
  const NOTES = { c: 262, d: 294, e: 330, f: 349, g: 392, a: 440, b: 494 };
  function playTune() {
    const name = (PAGES[S.page] || {}).tune;
    S.tune = S.tune ? null : name ? { name, i: 0, t: 0 } : { name: "No tune on this page", i: 0, t: 0, none: true };
    say(S.tune ? `${S.tune.name}${S.tune.none || sound ? "" : ". Sound is off: switch it on at the top"}` : "Tune stopped."); redraw();
  }

  /* ---- drawing: windows ---- */
  const button = (id, label, x, y, w, h, act, more = {}) => {
    const t = T(), on = lit(id);
    rect(x, y, w, h, t.face); rect(x, y, w - 1, 1, "#edffff"); rect(x, y, 1, h - 1, "#edffff"); rect(x + w - 1, y + 1, 1, h - 3, BOX); rect(x + 2, y + h - 1, w - 5, 1, t.ink);
    rect(x + 3, y + 3, w - 7, h - 6, t.ink); rect(x + 4, y + 4, w - 8, h - 7, on ? "#bf4ad4" : BOX); rect(x + w - 6, y + h - 2, 4, 1, "#ffffff");
    middle(label, x + 1, w - 2, y + Math.round((h - 5) / 2), "#ffffff"); hit(id, more.say || label, x, y, w, h, act);
  };
  const closer = (id, x, y) => {            /* the box with the cross, measured on T1 22.5 */
    const t = T(); rect(x - 3, y - 2, 20, 17, t.face); rect(x - 3, y + 15, 19, 1, t.accent);
    rect(x, y, 15, 14, t.ink); rect(x + 1, y + 1, 14, 13, lit("close-" + id) ? "#bf4ad4" : BOX); blit(UI.shut, x + 3, y + 3);
    hit("close-" + id, "Close this window", x, y, 15, 14, () => { if (id === "check") return; if (id === "result" && S.result && S.result.ok) takeWinks(); else close(id); });
  };
  /* A window of the desk. Title 5 dots high over a band, thin line inside. */
  function win(id, title, w, h, dx, dy, { dark = null, icon = null } = {}) {
    const t = T(); w = Math.min(w, W - 4);
    const at = S.at[id] || [dx, Math.min(dy, H - h - 2)], x = clamp(at[0], 2 - w + 40, W - 40), y = clamp(at[1], 12, H - 20);
    const X = narrow ? Math.round((W - w) / 2) : x, Y = narrow ? clamp(at[1], 14, Math.max(14, H - h - 2)) : y, il = icon ? 18 : 0;
    rect(X + 1, Y + 1, w, h, t.ink); rect(X, Y, w, h, dark || t.face); rect(X, Y, w, 1, t.light); rect(X, Y, w, 11, t.face); rect(X, Y + 5, w - 21, 4, t.band); rect(X + 4, Y + 10, w - 25, 1, t.accent);
    if (dark) { rect(X, Y, 4, h, t.face); rect(X + w - 4, Y, 4, h, t.face); rect(X, Y + h - 4, w, 4, t.face); }
    rect(X + 4, Y + 10, 1, h - 13, t.accent); rect(X + w - 5, Y + 17, 1, h - 20, t.band); rect(X + 4, Y + h - 4, w - 8, 1, t.band);
    if (icon) { rect(X + 3, Y + 2, 17, 16, t.face); rect(X + 3, Y + 2, 16, 15, t.ink); blit(pic("mini:" + icon), X + 4, Y + 3); }
    text(title, X + 5 + il, Y + 2, t.ink);
    cover(X, Y, w + 1, h + 1, { front: id }); hits.push({ block: true, drag: id, x: X, y: Y, w: w - 20, h: 10, at: [X, Y], clip });
    closer(id, X + w - 18, Y + 2);
    return [X, Y, w];
  }
  const thumbOf = (track, seen, all, at) => { const h = Math.min(26, track); return [h, all > seen ? Math.round((track - h) * at / (all - seen)) : 0]; };
  function bar(id, x, y, h, seen, all, at, set, what) {   /* 9 wide: arrows at the ends, thumb between */
    const t = T(), c = t.track, max = Math.max(0, all - seen), go = (d) => () => { set(clamp(at + d, 0, max)); redraw(); }, on = max > 0;
    check(x, y, 9, h, c[0], c[1]);
    for (const [k, by] of [["up", y], ["down", y + h - 9]]) {
      rect(x, by, 9, 9, t.accent); rect(x + 1, by + 1, 7, 7, t.band); const lamp = lit(id + k) ? "#ffffff" : t.light;
      for (let i = 0; i < 3; i++) rect(x + 4 - i, by + (k === "up" ? 3 + i : 5 - i), 1 + 2 * i, 1, on ? lamp : t.accent);
      hit(id + k, `Scroll ${what} ${k}`, x, by, 9, 9, go(k === "up" ? -40 : 40), { off: !on });
    }
    if (!on) return;
    const track = h - 20, [th, off] = thumbOf(track, seen, all, at), ty = y + 10 + off;
    fade(x + 1, ty, 7, th, t.thumb, true); rect(x + 8, ty + 2, 1, th - 2, t.ink); rect(x + 2, ty + th, 6, 1, t.ink); rect(x, ty + 1, 1, th - 2, t.band);
    hits.push({ block: true, slide: (d) => { set(clamp(at + d * max / Math.max(1, track - th), 0, max)); redraw(); }, x, y: ty, w: 9, h: th, clip });
  }

  /* The frame of a program over the whole screen, measured on press kit 2. */
  function whole(id, title, icon, wide) {
    const t = T(), y = top;
    rect(0, y, W, H - y, t.face); for (let i = 0; i < 9; i++) rect(0, y + i, W, 1, t.title[i]);
    rect(0, y, 3, H - y, t.face); rect(0, y + 1, 5, 1, "#ffffff"); rect(3, y + 20, 1, H - y - 22, t.accent); rect(19, y + 9, W - 38, 1, t.face); rect(19, y + 10, W - 38, 1, t.ink);
    fade(19, y + 11, W - 38, 6, t.path); rect(19, y + 17, W - 38, 1, t.face); rect(4, y + 18, W - 23, 1, t.line); rect(4, y + 19, W - 17, 15, t.face);
    rect(3, y + 3, 16, 16, t.ink); blit(pic("mini:" + icon), 4, y + 4); text(title, 21, y + 2, t.ink);
    rect(W - 21, y, 21, 19, t.face); rect(W - 21, y + 18, 18, 1, t.accent); rect(W - 18, y + 2, 15, 13, t.ink); rect(W - 17, y + 3, 14, 13, lit("min-" + id) ? "#bf4ad4" : BOX);
    for (let i = 0; i < 6; i++) rect(W - 15 + i, y + 4 + i, 10 - 2 * i, 1, "#e5be52"); rect(W - 15, y + 12, 10, 2, "#e5be52");
    hit("min-" + id, "Put this program away and see the desk", W - 18, y + 2, 15, 14, () => close(id));
    rect(W - 4, y + 19, 1, H - y - 20, t.band); rect(3, H - 2, W - 6, 1, t.band); rect(0, H - 1, W, 1, t.face);
    if (wide) rect(4, y + 35, W - 17, H - y - 37, BODY);
  }

  /* ---- drawing: the browser ---- */
  function web() {
    const t = T(), y = top, lay = current(), p = lay.page, bw = W - 17, by = y + 35, bh = H - 2 - by;
    cover(0, 0, W, H, { front: "web" });
    whole("web", "BECAINA ROAMER", "web", true);
    /* path */
    rect(20, y + 9, 8, 9, t.face); blit(UI.home, 20, y + 11); hit("home", "Home: Lantern Square", 20, y + 9, 9, 9, () => go("square"));
    within(30, y + 10, W - 62, 8, () => text(p.zone ? `>> ${ZONES[p.zone]} >> ${S.page === p.zone || (p.zone === "bunk" && S.page === "bunk9") ? "MAIN" : p.by.toUpperCase()}` : `>> SEARCH >> ${S.page.slice(1).toUpperCase()}`, 31, y + 11, t.pathInk));
    blit(UI.out, W - 28, y + 11);
    if (S.back.length) hit("return", "Back to the page before", W - 30, y + 10, 10, 8, goBack);
    /* tools */
    const bar4 = t.bar; if (bar4.length === 4) { fade(4, y + 19, 96, 15, [bar4[0], bar4[1]]); fade(W - 260, y + 19, 247, 15, [bar4[2], bar4[3]]); }
    rect(4, y + 34, W - 17, 1, t.under);
    const tool = (id, label, icon, x, act, on, live = true) => {
      if (on) rect(x - 2, y + 19, 17, 15, "#edf8ff"); rect(x, y + 22, 13, 10, on ? "#952e8a" : lit(id) ? BOX : t.ink); blit(icon, x + 6 - (icon.w >> 1), y + 27 - (icon.h >> 1), !live);
      if (!live) check(x, y + 22, 13, 10, t.face);
      hit(id, label, x, y + 22, 13, 10, act, { off: !live });
    };
    tool("back", "Back", UI.back, 6, goBack, false, S.back.length > 0); tool("ahead", "Forward", UI.on, 24, goOn, false, S.ahead.length > 0);
    tool("pins", "Pages you keep", UI.pin, 42, () => { S.panel = S.panel === "pins" ? null : "pins"; S.aim = null; redraw(); tell(); }, S.panel === "pins");
    tool("lamp", "The lamp: report something on this page", UI.lamp, 60, () => { if (S.aim !== null || S.panel === "rules") lampOut(); else { S.panel = "rules"; say("Choose the rule that is broken."); redraw(); } }, S.panel === "rules" || S.aim !== null);
    tool("search", "Search for a word", UI.lens, W - 46, openSearch, S.panel === "search"); tool("who", "Who made this page", UI.who, W - 28, () => { if (PEOPLE[p.by]) open("who"); }, false, !!PEOPLE[p.by]);
    if (S.panel === "search") {
      const fx = narrow ? 76 : 85, fw = (narrow ? W - 50 : W - 60) - fx; rect(fx - 2, y + 21, fw, 11, t.ink); rect(fx - 1, y + 22, fw - 1, 10, "#0c0618");
      const str = S.looked; within(fx, y + 21, fw - 3, 11, () => { const e = text(str, fx + 2, y + 24, "#ffffff"); if (document.activeElement === word && (quiet.matches || beat % 8 < 5)) rect(e, y + 23, 1, 7, MONEY); if (!str) text("write a word, press Enter", fx + 5, y + 24, "#8c86a8"); });
      asking = true; Object.assign(word.style, { left: fx * scaleTo + "px", top: (y + 21) * scaleTo + "px", width: fw * scaleTo + "px", height: 11 * scaleTo + "px" });
      hit("field", "Write a word to search for", fx - 2, y + 21, fw, 11, () => word.focus(), { off: true });
    } else {
      if (!narrow) { const aw = width(p.by); text(cutTo(p.title, W - 60 - aw - 100), 85, y + 24, t.titleInk); right(p.by, W - 58, y + 24, t.titleInk); }
    }
    /* body */
    const side = !narrow && S.panel ? 98 : 90, px0 = narrow ? 4 : clamp(side, 4, 4 + bw - lay.w), below = W < 440, tagsH = p.tags.length * 10 + 20, all = below ? lay.h + tagsH + 24 : Math.max(lay.h, bh), view = bh;
    S.scroll = clamp(S.scroll, 0, Math.max(0, all - view));
    within(4, by, bw, bh, () => {
      const oy = by - Math.round(S.scroll); hits.push({ block: true, wheel: (d) => { S.scroll = clamp(S.scroll + d, 0, Math.max(0, all - view)); redraw(); }, x: 4, y: by, w: bw, h: bh, clip });
      within(px0, by, lay.w, Math.max(0, Math.min(bh, below ? lay.h - S.scroll : bh)), () => { tiled(pic(p.bg), px0, by, lay.w, bh, Math.round(S.scroll)); for (const it of lay.items) block(it, px0, oy, p); if (p.coins) spin(px0, oy, lay); });
      const tx = W - 17, tagAt = (i) => (below ? oy + lay.h + 17 + i * 10 : by + 17 + i * 10);
      {
        const hy = below ? oy + lay.h : by, hx = below ? 4 : W - 77, hw = below ? bw : 63;
        if (p.tags.length) { rect(hx, hy, hw, 15, "#6b6b70"); text("Words:", hx + 12, hy + 6, "#302454"); blit(UI.lids, hx + hw - 17, hy + 4); }
        p.tags.forEach((g, i) => { const w = width(g), ty = tagAt(i); if (lit("tag" + i)) rect(tx - w - 3, ty - 2, w + 5, 10, "#884bd3"); right(g, tx, ty, CREAM); hit("tag" + i, `Search for ${g}`, tx - w - 3, ty - 2, w + 5, 10, () => lookFor(g), { page: ty - by + S.scroll }); });
      }
    });
    bar("page", W - 13, y + 19, H - y - 22, view, all, S.scroll, (v) => { S.scroll = v; }, "the page");
    panel(by, bh); player(p);
  }
  function block(it, x0, oy, p) {
    const b = it.b, x = it.x + x0, y = it.y + oy, id = "b" + it.n, bad = b.bad && S.found[b.bad[1]], seen = y < clip[3] && y + it.h > clip[1];
    const aiming = S.aim !== null && ["text", "art", "pic", "get", "banner", "note", "link"].includes(b.k), live = !S.check;
    if (aiming && live) hit(id, `Shine the lamp on: ${b.alt || b.s || "the picture of the square"}`, x, y, it.w, it.h, () => shine(it), { page: it.y, lamp: true });
    else if (b.to && b.k !== "text") hit(id, b.k === "pic" ? `${b.alt}: go to ${PAGES[b.to].title}` : b.s, x, y, it.w, it.h, () => go(b.to), { page: it.y });
    if (bad) {
      if (b.k === "get") hit(id + "x", "Removed file", x, y, it.w, it.h, () => {}, { off: true });
      frame(x, y, it.w, it.h, "#ff0000"); within(x, y, it.w, it.h, () => { check(x + 1, y + 1, it.w - 2, it.h - 2, BODY); });
      const m = `REMOVED: RULE ${b.bad[0] + 1}`, tall = it.h > 30, ty = y + (tall ? it.h >> 1 : (it.h - 7) >> 1), mw = width(m); rect(x + ((it.w - mw) >> 1) - 3, ty - 2, mw + 6, 10, BODY); middle(m, x, it.w, ty, "#99ff99");
      if (tall) { rect(x + 3, y + 3, 14, 14, BODY); blit(UI.cross, x + 6, y + 6); }
      return;
    }
    if (!seen) return;
    const ink = b.c || p.ink, dark = !light(p.ink), anim = quiet.matches ? 0 : beat;
    if (b.k === "text") it.lines.forEach((l, i) => { const lw = width(l, it.f), lx = b.al === "c" ? x + Math.round((it.w - lw) / 2) : x + 3, ly = y + 1 + i * lineOf(it.f); if (b.back) rect(lx - 2, ly - 2, lw + 4, lineOf(it.f) + 1, b.back); text(l, lx, ly, ink, it.f); });
    else if (b.k === "link") it.lines.forEach((l, i) => { const c = lit(id) && !aiming ? (dark ? "#ff0066" : "#ffffff") : dark ? "#6600cc" : "#ffcc33", ly = y + 1 + i * lineOf(it.f), e = text(l, x + 3, ly, c, it.f); for (let q = x + 3; q < e - 1; q += 2) dot(q, ly + (it.f === BOOK ? 8 : 6), col(c)); });
    else if (b.k === "art") blit(it.s, x, y);
    else if (b.k === "pic") {
      const e = b.frame ? 3 : 0, s = b.ring ? pic(["clock1", "clock", "clock2", "clock"][anim % 4]) : it.s;
      if (e) { rect(x, y, it.w, it.h, b.frame); frame(x + 2, y + 2, it.w - 4, it.h - 4, "#000000"); }
      blit(s, x + e, y + e);
      if (b.ring) { const f = anim % 2 * 3; middle("RING", x - 44 - f, 40, y + 16, "#ffff66", BOOK); middle("RING", x + it.w + 4 + f, 40, y + 30, "#ffff66", BOOK); }
    } else if (b.k === "banner") blit(pic(`square:${it.w}:96`), x, y);
    else if (b.k === "line") for (let i = 0; i < it.w; i += b.style === "dots" ? 6 : 8) rect(x + i, y, b.style === "dots" ? 2 : 5, 1, b.c || ink);
    else if (b.k === "panel") { rect(x, y, it.w, it.h, b.c); frame(x, y, it.w, it.h, b.edge); frame(x + 2, y + 2, it.w - 4, it.h - 4, b.edge); }
    else if (b.k === "note") {               /* the strip with the mood of the owner, Steam 9 and 17 */
      rect(x, y, 31, 31, "#4c4660"); rect(x, y + 28, 31, 3, "#884bd3"); blit(pic("face:" + b.face), x + 3, y + 3); rect(x + 35, y, it.w - 35, it.h, "#4c4660"); frame(x + 35, y, it.w - 35, it.h, "#6d6785");
      it.lines.forEach((l, i) => text(l, x + 40, y + 5 + i * 8, "#ffffff"));
    } else if (b.k === "get") {
      const on = lit(id); rect(x + 1, y + 1, it.w, it.h, "#000033"); rect(x, y, it.w, it.h, on ? "#ff3399" : "#3366ff"); frame(x, y, it.w, it.h, "#ffffff"); middle(b.s, x, it.w, y + 6, "#ffffff");
      if (!aiming) hit(id, b.s, x, y, it.w, it.h, () => fetchFile(b.item), { page: it.y });
    } else if (b.k === "buy") {
      const g = GOODS[b.item], mine = S.files.some((f) => f.id === b.item), th = THEMES[b.item], s = g.pic && pic(g.pic);
      rect(x, y, it.w, it.h, "#ffffcc"); frame(x, y, it.w, it.h, "#cc6699");
      within(x + 1, y + 1, 54, it.h - 2, () => {
        rect(x + 1, y + 1, 54, it.h - 2, "#312454");
        if (th) { rect(x + 8, y + 7, 40, 24, th.face); rect(x + 8, y + 10, 40, 3, th.band); rect(x + 8, y + 13, 40, 4, th.path[0]); rect(x + 11, y + 19, 34, 12, BODY); }
        else if (s) blit(s, x + 28 - (s.w >> 1), y + (it.h >> 1) - (s.h > 60 ? 27 : s.h >> 1));
      });
      text(g.name, x + 60, y + 5, "#cc0066"); text(g.kind, x + 64 + width(g.name), y + 5, "#996699"); it.lines.forEach((l, i) => text(l, x + 60, y + 14 + i * 8, "#330033"));
      const label = mine ? "YOU HAVE IT" : g.price ? `BUY IT HERE, ONLY ${g.price}` : "TAKE IT, IT IS FREE", lw = width(label), ly = y + it.h - 11, on = lit(id), c = on ? "#ff0066" : "#6600cc";
      const e = text(label, x + 60, ly, c); if (!mine && g.price) blit(recolour(UI.eye, () => col(c)), e + 1, ly + 1); for (let q = x + 60; q < e - 1; q += 2) dot(q, ly + 6, col(c));
      if (!aiming) hit(id, mine ? `${g.name}: you have it` : `${g.name}: ${label}${g.price ? " winks" : ""}`, x + 57, ly - 3, lw + 14, 12, () => buy(b.item), { page: it.y });
    }
    if (byKey && focus === id) dashes(x - 1, y - 1, it.w + 2, it.h + 2, light(p.ink) ? "#ffffff" : "#312454");
    if (aiming && lit(id)) { dashes(x - 1, y - 1, it.w + 2, it.h + 2, MONEY); }
  }
  function spin(x, oy, lay) { for (let i = 0; i < 9; i++) blit(pic("coin:" + ((quiet.matches ? 0 : beat) + i * 3) % 8), x + 2 + Math.floor(hash(i, 21) * (lay.w - 18)), oy + 8 + Math.floor((i + hash(i, 22) * .6) * lay.h / 9)); }

  /* The left column, measured on press kit 1 */
  function panel(by, bh) {
    if (!S.panel) return;
    const t = T(), x = 4, head = (s) => { rect(x, by, 63, 15, t.face); rect(x + 62, by, 1, 15, t.band); rect(x, by + 14, 63, 1, t.band); text(s, x + 7, by + 7, t.ink); };
    if (S.panel === "rules") {
      const tall = Math.min(27, Math.floor((bh - 57) / 5)), full = tall === 27;   /* on its side, a phone has room for the names only */
      cover(x, by, 63, 35 + tall * 5);
      head("WHICH RULE:");
      RULES.forEach((r, i) => {
        const y = by + 16 + i * tall, on = lit("rule" + i) || S.aim === i, h = tall - 1;
        rect(x, y, 63, h, BODY); rect(x, y, 63, 1, t.ink); rect(x + 61, y + 1, 1, h - 2, t.band); rect(x, y + h - 1, 62, 1, t.band); rect(x, y + 1, 1, h - 2, "#545183"); rect(x + 62, y + 1, 1, h - 1, "#545183");
        if (on) rect(x + 1, y + 1, 60, h - 2, "#232050"); if (full) blit(pic((on ? "rule:" : "dim:") + i), x + 1, y + 1); text(full ? String(i + 1) : cutTo(`${i + 1} ${r.name}`, 57), x + 3, y + (full ? 2 : (h - 5) >> 1), CREAM);
        hit("rule" + i, r.s, x, y, 63, h, () => chooseRule(i));
      });
      const y = by + 16 + tall * 5; rect(x, y, 63, 19, t.face); rect(x, y, 63, 1, CREAM); rect(x + 62, y, 1, 19, t.band); rect(x, y + 18, 63, 1, t.band); blit(UI.cross, x + 9, y + 6); text("CANCEL", x + 29, y + 7, lit("cancel") ? BOX : t.ink); hit("cancel", "Cancel, put the lamp out", x, y, 63, 19, lampOut);
      RULES.forEach((r, i) => {              /* the text of a rule beside it, T2 32.6 */
        if (!lit("rule" + i)) return;
        const lines = wrap(r.s, Math.min(200, W - 84)), ry = by + 16 + i * tall, w = Math.max(...lines.map((l) => width(l))) + 8;
        rect(x + 64, ry, w, lines.length * 8 + 4, BOX); rect(x + 64, ry + lines.length * 8 + 4, w, 1, t.ink); lines.forEach((l, j) => text(l, x + 67, ry + 3 + j * 8, "#f0e6fa"));
      });
    } else if (S.panel === "search") {
      cover(x, by, 63, 15 + S.words.length * 10); head("ASKED FOR:");
      if (!S.words.length) { if (!narrow) wrap("Words you search for stay here.", 58).forEach((l, i) => text(l, x + 3, by + 20 + i * 8, "#9a94b4")); }
      S.words.forEach((w, i) => { const y = by + 18 + i * 10; if (narrow || lit("word" + i)) rect(x, y - 3, 63, 10, lit("word" + i) ? BOX : BODY); text(cutTo(w, 57), x + 3, y, "#ffffff"); hit("word" + i, `Search again for ${w}`, x, y - 3, 63, 10, () => lookFor(w)); });
    } else {
      const here = S.pins.includes(S.page), can = !S.page.startsWith("?"); cover(x, by, 63, 36 + S.pins.length * 10); head("KEPT PAGES:");
      rect(x, by + 16, 63, 15, t.face); rect(x, by + 30, 63, 1, t.band); middle(here ? "LET IT GO" : "KEEP THIS", x, 63, by + 21, lit("keep") ? BOX : t.ink); hit("keep", here ? "Let this page go" : "Keep this page", x, by + 16, 63, 15, () => { S.pins = here ? S.pins.filter((q) => q !== S.page) : can ? [...S.pins, S.page].slice(-9) : S.pins; redraw(); });
      S.pins.forEach((q, i) => { const y = by + 36 + i * 10; if (narrow || lit("pin" + i)) rect(x, y - 3, 63, 10, lit("pin" + i) ? BOX : BODY); text(cutTo(PAGES[q].title, 57), x + 3, y, "#ffffff"); hit("pin" + i, `Go to ${PAGES[q].title}`, x, y - 3, 63, 10, () => go(q)); });
    }
  }
  /* The two modules at the bottom left, measured on press kit 2 */
  function player(p) {
    const t = T(), y = H - 24, x = 4;
    if (S.tune) { const w = narrow ? W - 80 : W - 81; rect(66, y + 5, w, 12, t.ink); within(66, y + 5, w - 2, 12, () => text(S.tune.name, 69, y + 8, "#ffb003")); rect(66 + w - 2, y, 2, 21, t.band); cover(66, y + 5, w, 12); }
    cover(x, y, 62, 22);
    fade(x, y, 25, 20, [t.face, t.band], true); rect(x + 1, y, 23, 1, t.light); rect(x + 2, y + 2, 19, 1, BOX); rect(x + 2, y + 3, 1, 14, BOX); fade(x + 3, y + 3, 18, 15, [t.ink, "#61368f"], true); rect(x + 21, y + 3, 1, 15, t.light); rect(x + 3, y + 18, 18, 1, t.light);
    const kept = S.pins.includes(S.page), done = PAGES[S.page] && PAGES[S.page].body.some(function f(b) { return (b.bad && S.found[b.bad[1]]) || (b.body || (b.cols || []).flat()).some?.(f); });
    if (done) blit(UI.lamp, x + 8, y + 6); else if (kept) blit(UI.pin, x + 7, y + 6);
    rect(x + 25, y, 1, 21, BOX); fade(x + 26, y, 36, 20, [t.face, t.band], true); rect(x + 26, y, 35, 1, t.light); rect(x + 26, y, 1, 19, t.light); rect(x + 62, y + 1, 1, 20, "#46445f"); rect(x, y + 20, 62, 1, t.face); rect(x, y + 21, 62, 1, t.ink);
    blit(UI.phones, x + 28, y + 6); blit(UI.play, x + 41, y + 4); blit(UI.pause, x + 51, y + 4);
    if (S.tune) blit(recolour(UI.play, () => col("#f7572a")), x + 41, y + 4);
    hit("play", p.tune ? `Play or stop the tune of this page: ${p.tune}` : "Play the tune of this page", x + 27, y, 34, 21, playTune);
    if (byKey && focus === "play") dashes(x + 26, y, 35, 21, "#ffffff");
  }

  /* ---- drawing: the lamplighter's board, Steam 10 and 11 ---- */
  const chevrons = (x, y, on) => { for (const i of [0, 4]) for (let j = 0; j < 3; j++) { dot(x + 2 + i - j, y + j, col(on ? "#f0e69f" : "#eb713d")); dot(x + i + j, y + 2 + j, col(on ? "#ffb000" : "#eb713d")); } };
  function board() {
    const t = T(), y = top; cover(0, 0, W, H, { front: "board" }); whole("board", "LAMPLIGHTER BOARD", "board", false);
    rect(19, y + 11, W - 38, 6, BOX);
    const tab = (id, label, x, w) => { const on = S.tab === id; rect(x, y + 11, w, 7, on ? "#8990f5" : "#bf4bd4"); rect(x, y + 17, w - 1, 1, on ? t.face : "#eb7044"); chevrons(x + 1, y + 12, on); rect(x + w, y + 10, 1, 9, t.ink); text(label, x + (w >> 1) - 10, y + 12, on ? "#ffffff" : lit("tab-" + id) ? "#ffffff" : "#b9dcfb"); hit("tab-" + id, label, x, y + 10, w, 9, () => { S.tab = id; redraw(); tell(); }); };
    tab("letters", "LETTERS", 21, 59); tab("rounds", "ROUNDS", 81, 59);
    if (S.tab === "letters") letters(y); else rounds(y);
  }
  function letters(y) {
    const t = T(), rows = H < 230 ? 3 : narrow ? 5 : 9, lx = 9, lw = W - 26, cy = narrow ? W : 392, sx = narrow ? 76 : 114, fresh = S.mail.filter((m) => m.isNew).length;
    text("From:", 21, y + 22, t.titleInk); text("Subject:", sx + 1, y + 21, t.titleInk); if (!narrow) { text("Date:", cy + 1, y + 21, t.titleInk); right(fresh ? `${count(fresh, "NEW LETTER")}` : "ALL READ. LIE DOWN", cy - 8, y + 21, "#5f7f9f"); }
    rect(lx - 1, y + 28, lw + 1, rows * 10 + 3, "#120621");
    for (let i = 0; i < rows; i++) {
      const ry = y + 29 + i * 10, m = S.mail[i], l = m && LETTERS.find((q) => q.id === m.id), on = m && (m.isNew || lit("mail" + i)), sel = m && m.id === S.letter;
      rect(lx, ry, 12, 10, on ? "#ca2a94" : i & 1 ? "#430848" : "#5e0a3a"); rect(lx + 12, ry, lw - 12, 10, on ? "#ca2a94" : i & 1 ? "#2d092d" : "#3b0d27");
      if (m && m.isNew) rect(22, ry + 1, sx - 25, 8, "#fd2990"); else if (sel) rect(22, ry + 1, sx - 25, 8, "#5c1c5c");
      for (const c of narrow ? [20, sx - 1] : [20, sx - 1, cy - 1]) rect(c, ry, 1, 10, i & 1 ? "#7d3a80" : "#dc5767");
      if (!m) continue;
      frame(12, ry + 1, 4, 6, "#878787"); rect(13, ry + 7, 2, 2, "#878787");
      text(cutTo(l.from, sx - 28), 23, ry + 3, m.isNew ? "#f0e69f" : "#e08cc0"); text(cutTo(l.subject, (narrow ? W - 20 : cy - 14) - sx), sx + 2, ry + 3, m.isNew ? "#9befff" : "#e08cc0"); if (!narrow) text(`${DATE} ${hour(m.at)}`, cy + 1, ry + 3, m.isNew ? "#ffffff" : "#e08cc0");
      hit("mail" + i, `${m.isNew ? "New letter" : "Letter"}: ${l.subject}, from ${l.from}`, lx, ry, lw - 10, 10, () => readLetter(m.id));
      if (byKey && focus === "mail" + i) dashes(lx, ry, lw - 9, 10, "#ffffff");
    }
    bar("list", W - 17, y + 29, rows * 10, 1, 1, 0, () => {}, "the list");
    /* the letter */
    const my = y + 32 + rows * 10, mh = H - 2 - my, l = LETTERS.find((q) => q.id === S.letter), x0 = narrow ? 8 : 44, tw = W - 24 - x0, open1 = S.mail.find((m) => m.id === l.id);
    rect(4, my, W - 17, mh, "#2d092d"); rect(4, my, W - 17, 1, "#120621");
    const lines = wrap(l.s, tw), r = roundOf(l.id), head = l.file ? 24 : 9, all = head + lines.length * 8 + 48;
    S.letterScroll = clamp(S.letterScroll, 0, Math.max(0, all - mh));
    within(4, my + 1, W - 17, mh - 1, () => {
      hits.push({ block: true, wheel: (d) => { S.letterScroll = clamp(S.letterScroll + d, 0, Math.max(0, all - mh)); redraw(); }, x: 4, y: my, w: W - 17, h: mh, clip });
      const oy = my - Math.round(S.letterScroll);
      if (l.file) { const on = lit("file"); rect(15, oy + 7, 11, 13, CREAM); rect(17, oy + 9, 7, 5, "#9bc7f5"); rect(17, oy + 14, 7, 3, GREEN); text(l.file, 31, oy + 11, on ? "#ffffff" : "#1fc03a"); hit("file", `Look at the picture ${l.file}`, 13, oy + 6, 24 + width(l.file), 15, () => open("photo"), { letter: 6 }); }
      if (!narrow) { rect(8, oy + head + 6, 32, 32, "#7d7d85"); rect(9, oy + head + 7, 30, 30, "#55555f"); blit(pic("icon:" + (l.from === "Ottoline" ? "web" : "board")), 11, oy + head + 9); }
      lines.forEach((s, i) => text(s, x0, oy + head + 7 + i * 8, "#c9c0c9"));
      const ly = oy + head + lines.length * 8 + 16, to = r || l.id === "end" ? "square" : "rules", label = r ? "Go to Lantern Square" : l.id === "end" ? "Back to the square" : "Read the House Rules";
      dashes(x0 - 2, ly, tw + 4, 13, "#9bc7f5"); if (lit("letter-go")) rect(x0, ly + 2, tw, 9, "#5c1c5c"); text(label, x0 + 1, ly + 4, MONEY); hit("letter-go", label, x0 - 2, ly, tw + 4, 13, () => go(to), { letter: ly - my + S.letterScroll });
    });
    bar("mail", W - 13, my, mh - 1, mh, all, S.letterScroll, (v) => { S.letterScroll = v; }, "the letter");
  }
  function rounds(y) {
    const list = [{ id: "small", name: "SMALL THINGS", kind: "ANY RULE", s: "Things that break a rule and that nobody has asked you about. Ten winks each. This round never closes.", pic: null }, ...ROUNDS.filter((r) => S.mail.some((m) => m.id === r.id))].reverse();
    const cols = [["#723025", "#af7462", "#723025"], ["#854c39", "#f0a796", "#312454"], ["#af7462", "#f1bb95", "#312454"], ["#af7462", "#f1bb95", "#312454"]], at = list.find((r) => r.id === S.round) || list[0], rest = list.filter((r) => r !== at);
    rect(4, y + 19, W - 17, H - y - 21, "#231812");
    const tab = (r, i, c) => { const label = `${r.id === "small" ? "ROUND 0" : "ROUND " + (ROUNDS.indexOf(r) + 1)} - ${r.name}`, w = Math.min(width(label) + 14, W - 24), ty = y + 25 + i * 15; rect(5, ty, w, 11, c[0]); rect(4, ty + 11, W - 17, H - ty - 13, c[0]); rect(9, ty + 2, w - 8, 9, lit("round-" + r.id) ? "#ffffff" : c[1]); within(9, ty, w - 9, 12, () => text(label, 12, ty + 4, c[2])); hit("round-" + r.id, label, 5, ty, w, 14, () => { S.round = r.id; redraw(); tell(); }); };
    rest.forEach((r, i) => tab(r, i, cols[i + 4 - list.length] || cols[2])); tab(at, rest.length, ["#ffb049", CREAM, "#312454"]);
    const py = y + 25 + rest.length * 15 + 16, pw = W - 34; rect(17, py, pw, H - 2 - py, "#ebe4dc"); for (let i = 0; i < 5; i++) rect(17, py + i, 5 - i, 1, "#ffb049"); rect(17 + pw, py, 1, H - 2 - py, "#ea7044");
    const closed = !!S.found[at.id], small = ["rude", "fee"].filter((k) => S.found[k]).length, wide = pw > 330, iw = wide ? 210 : Math.min(166, pw - 12), ih = narrow ? 60 : 72, ix = 24, iy = py + 6, tx = wide ? ix + iw + 5 : 24, ty = wide ? iy + 4 : iy + ih + 6, tw = wide ? 17 + pw - tx - 6 : pw - 12;
    frame(ix, iy, iw, ih, "#777374"); rect(ix + 1, iy + 1, iw - 2, ih - 2, "#fdfffa");
    within(ix + 2, iy + 2, iw - 4, ih - 4, () => { const s = pic(at.pic || "gloveBlue"); if (s.p) { const g = threshold(at.pic || "gloveBlue", s); blit(g, ix + ((iw - s.w) >> 1), iy + ((ih - s.h) >> 1)); } });
    bar("rounds", W - 13, y + 19, H - y - 21, 1, 1, 0, () => {}, "the rounds");
    const seal = paintOnce(at.id === "small" ? "always" : closed ? "closed" : "open", { h: 14, t: 3, soft: 0, square: true, slant: .12 }, { fill: ["#b9b8d4"] }); blit(seal, 17 + pw - seal.w - 8, wide ? iy + 2 : H - 26, true);
    text(`RULE: ${at.kind}`, tx + 1, ty, "#4a4550"); wrap(at.s, tw).forEach((l, i) => text(l, tx, ty + 12 + i * 8, "#4a4550"));
    text(at.id === "small" ? `FOUND: ${small} OF 2` : `FOUND: ${closed ? 1 : 0} OF 1`, wide ? ix : tx, wide ? iy + ih + 14 : ty + 16 + wrap(at.s, tw).length * 8, "#4a4550");
  }
  const paintOnce = (s, letter, how) => { const k = "seal" + s; if (!art.has(k)) art.set(k, paint(headline(s, letter), how)); return art.get(k); };
  const threshold = (name, s) => { const k = "bw" + name; if (!art.has(k)) art.set(k, recolour(s, (r, g, b) => (r * 3 + g * 5 + b * 2 < 1050 ? 0xff000000 : 0))); return art.get(k); };

  /* The middle colour of a square of 4 × 4 dots, for the small view of the wallpaper */
  const soft = (s, x, y) => { let r = 0, g = 0, b = 0, n = 0; for (let j = y; j < Math.min(s.h, y + 4); j++) for (let i = x; i < Math.min(s.w, x + 4); i++, n++) { const c = s.p[j * s.w + i]; r += c & 255; g += (c >> 8) & 255; b += (c >> 16) & 255; } return (0xff000000 | (b / n << 16) | (g / n << 8) | r / n) >>> 0; };

  /* ---- drawing: small windows ---- */
  const WINDOWS = {
    web, board,
    /* Steam 7: 250 × 130 at 112,67. In the game it takes the colour of the theme; here it is always salmon. */
    check() {
      const w = Math.min(250, W - 4), x = narrow ? 2 : 112, h = 130, y = Math.min(narrow ? 70 : 67, H - h - 3), c = S.check; cover(0, 0, W, H); if (!c) return;
      rect(x + 2, y + 2, w, h, "#756e6c"); rect(x, y, w, h, SALMON); rect(x, y, w, 1, "#d1ff98"); rect(x, y, 1, h, "#d1ff98"); frame(x + 1, y + 1, w - 2, h - 2, "#e189f4");
      const s = 12, tw = w - 14; rect(x + 5, y + 11, tw, 13, "#952e8a"); for (let i = 0; i < 6; i++) { rect(x + 5, y + 11 + i, 5 - i, 1, SALMON); rect(x + 5, y + 23 - i, 5 - i, 1, SALMON); rect(x + tw + i, y + 11 + i, 5 - i, 1, SALMON); rect(x + tw + i, y + 23 - i, 5 - i, 1, SALMON); }
      const name = paintOnce("LAMP OFFICE", { h: 9, t: 2, soft: 1, wide: 1.25 }, { fill: ["#f0e69f"] }), look = paintOnce(narrow ? "LOOK" : "QUICK LOOK", { h: 9, t: 2, soft: 1, wide: 1.15 }, { fill: ["#ffb000", "#f0e69f"], across: true });
      blit(name, x + 14, y + s); if (x + 24 + name.w + look.w < x + w - 8) blit(look, x + 24 + name.w, y + s);
      const names = ["THE THING IS IN A JAR", "THE JAR IS IN THE POST", c.steps > 2 ? "SOMEBODY HAS LOOKED" : "SOMEBODY IS LOOKING"], lx = x + (narrow ? 20 : 31);
      rect(lx, y + 38, 1, 63, "#8990f5"); rect(lx, y + 101, narrow ? 4 : 8, 1, "#8990f5");
      names.forEach((n, i) => { const ry = y + 26 + i * 16; if (c.steps > i) blit(UI.tick, lx - 7, ry); else if (c.steps === i) blit(UI.bell, lx - 6, ry + 2 + (quiet.matches ? 0 : beat & 1)); if (c.steps >= i) text(n, lx + 20, ry + 8, "#8a4ad5"); });
      const gap = narrow ? 57 : 64, bx = narrow ? x + 8 : x + 38; for (let i = 0; i < 3; i++) { rect(bx + i * gap, y + 85, 50, 34, "#884ad3"); blit(pic("step:" + i), bx + 1 + i * gap, y + 86); if (c.steps < i) check(bx + 1 + i * gap, y + 86, 49, 33, "#312454"); if (i < 2) rect(bx + 50 + i * gap, y + 101, gap - 50, 1, "#8990f5"); }
      if (!quiet.matches && c.steps === 1) { const k = Math.min(1, c.t % STEP / STEP); blit(dots({ w: "#ffffff", r: "#cc3344" }, "wwwww", "wwrww", "wwwww"), bx + 45 + Math.round(k * (gap - 40)), y + 100); }
    },
    /* Steam 13 and T2 36.0: 222 × 72 at 99,175 */
    result() {
      const r = S.result; if (!r) return; const [x, y, w] = win("result", r.ok ? "RULE BROKEN" : "NO RULE BROKEN", 222, 72, 99, 175);
      blit(r.ok ? UI.bigLamp : recolour(UI.bigLamp, (a, b, c) => (a > 200 ? col("#8990f5") : col("#5e4280"))), x + 9, y + 18); wrap(r.s, w - 62).forEach((l, i) => text(l, x + 40, y + 18 + i * 8, T().titleInk));
      if (r.ok) button("pay", `TAKE ${r.pay} WINKS`, x + (w >> 1) - 42, y + 46, 84, 20, takeWinks); else button("pay", "AS YOU WERE", x + (w >> 1) - 36, y + 46, 72, 20, () => { close("result"); S.result = null; });
    },
    /* T1 17.0: 275 × 156 at 46,111 */
    files() {
      const [x, y, w] = win("files", "FILES", 275, 148, 60, 96, { icon: "files" }), t = T(), n = 6, cd = narrow ? w : 163, right1 = w - 26;
      text("TYPE", x + 7, y + 21, t.ink); text("NAME", x + 38, y + 21, t.ink); if (!narrow) text("DATE", x + cd + 2, y + 21, t.ink); rect(x + 7, y + 29, w - 23, n * 15 + 2, "#120621");
      for (let i = 0; i < n; i++) {
        const ry = y + 30 + i * 15, f = S.files[i], on = f && (lit("file" + i) || i === S.file); rect(x + 8, ry, w - 25, 15, i & 1 ? "#2d092d" : "#3b0d27"); if (on) rect(x + 8, ry + 1, w - 25, 13, "#ca2a94");
        rect(x + 34, ry, 1, 15, "#dc5767"); if (!narrow) rect(x + cd, ry, 1, 15, "#dc5767"); if (!f) continue;
        const g = GOODS[f.id]; rect(x + 14, ry + 1, 12, 13, CREAM); rect(x + 16, ry + 3, 8, 9, { THEME: "#f77a40", PROGRAM: BOX, WALLPAPER: "#02cf9b", UNKNOWN: "#ede06d" }[g.kind]); text(g.kind[0], x + 18, ry + 5, "#ffffff");
        text(g.file, x + 38, ry + 5, on ? "#ffffff" : "#f0a0d0"); if (!narrow) text(`${DATE} ${hour(f.at)}`, x + cd + 3, ry + 5, on ? "#ffffff" : "#f0a0d0");
        hit("file" + i, `${g.file}, ${f.installed ? "installed: use it" : "press to install"}`, x + 8, ry, w - 25, 15, () => openFile(i));
        if (byKey && focus === "file" + i) dashes(x + 8, ry, w - 25, 15, "#ffffff");
      }
      check(x + w - 16, y + 29, 8, n * 15 + 2, t.track[0], t.track[1]);
      const f = S.files[S.file]; text(cutTo(!f ? "NOTHING YET. TRY THE NIGHT SHOP" : f.installed ? "INSTALLED. PRESS IT TO USE IT" : "PRESS IT TO INSTALL IT", w - 16), x + 9, y + 134, t.titleInk);
    },
    /* T1 18.6 to 22.5: 219 × 65 at 160,101 */
    install() {
      const i = S.install; if (!i) return; const [x, y, w] = win("install", "INSTALLER", 219, 65, 160, 101), t = T(), g = GOODS[i.id], bx = x + 20, bw = w - 40;
      wrap(i.done ? (i.id === "free_sheep" ? "ONE SHEEP has been installed. ONE SHEEP has been installed." : `${g.name} is on your desk now.`) : `Installing ${g.name}...`, w - 34).forEach((l, k) => text(l, x + 7, y + 16 + k * 8, t.titleInk));
      rect(bx, y + 36, bw, 20, t.band); rect(bx + 1, y + 37, bw - 1, 19, "#eae2d5");
      if (!i.done) { rect(bx + 3, y + 39, Math.round((bw - 6) * Math.min(1, i.t / INSTALL)), 15, "#1e8fd0"); rect(bx + 3, y + 39, 1, 15, "#1566a8"); }
      else if (i.id === "free_sheep") middle("Installed!", bx, bw, y + 43, RED);
      else { const label = { THEME: "Installed! Press to put it on", WALLPAPER: "Installed! Press to hang it", PROGRAM: i.id === "mothilda" ? "Installed!" : "Installed! Press to open it" }[g.kind]; if (lit("use")) rect(bx + 3, y + 39, bw - 6, 15, "#f0e69f"); middle(label, bx, bw, y + 43, RED); if (i.id !== "mothilda") hit("use", label, bx, y + 36, bw, 20, () => use(i.id)); }
    },
    /* T2 31.6: 305 × 162 at 97,46 */
    settings() {
      const high = narrow ? 226 : Math.min(162, H - 14);
      const [x, y, w] = win("settings", "SETTINGS", 305, high, 97, 46, { icon: "settings" }), t = T(), d = S.draft, tab = S.tabOf ? "SOUND" : "LOOKS";
      ["LOOKS", "SOUND"].forEach((n, i) => { const tx = x + 22 + i * 60, on = tab === n; rect(tx, y + 9, 59, 9, t.ink); rect(tx, y + 10, 59, 6, on ? "#8990f5" : "#bf4bd4"); rect(tx, y + 16, 59, 1, on ? t.face : "#eb7044"); chevrons(tx + 1, y + 11, on); text(n, tx + 20, y + 11, on || lit("set-" + n) ? "#ffffff" : "#b9dcfb"); hit("set-" + n, n, tx, y + 9, 59, 9, () => { S.tabOf = i; redraw(); }); });
      const pick = (id, label, value, fy, act) => { const fw = Math.min(114, w - 24); text(label, x + 11, fy, t.titleInk); rect(x + 14, fy + 8, fw, 15, t.titleInk); rect(x + 15, fy + 9, fw - 1, 13, lit(id) ? "#312454" : "#0c0618"); text(value, x + 17, fy + 13, "#ffffff"); rect(x + fw + 2, fy + 11, 9, 9, t.face); blit(UI.down, x + fw + 4, fy + 14); hit(id, `${label.replace(":", "")} is ${value}. Press for the next one`, x + 14, fy + 8, fw, 15, act); };
      const next = (list, now) => { const own = list.filter(owns); return own[(own.indexOf(now) + 1) % own.length]; }, nameOf = (id) => (GOODS[id] ? GOODS[id].name : { lavender: "LAVENDER", quilt: "QUILT HILL", gingham: "GINGHAM" }[id]);
      if (tab === "LOOKS") {
        const themes = Object.keys(THEMES), walls = ["quilt", "gingham", "bath"]; pick("set-theme", "THEME:", nameOf(d.theme), y + 25, () => { d.theme = next(themes, d.theme); redraw(); }); pick("set-wall", "WALLPAPER:", nameOf(d.wall), y + 55, () => { d.wall = next(walls, d.wall); redraw(); });
        pick("set-trail", "POINTER:", d.trail ? "LEAVES A TRAIL" : "NO TRAIL", y + 85, () => { d.trail = !d.trail; redraw(); });
        const ix = narrow ? x + 24 : x + 156, iy = narrow ? y + 118 : y + 34, s = pic(wallName(d.wall)); if (!narrow) text("ON THE WALL:", ix + 36, y + 26, t.titleInk); rect(ix - 1, iy - 1, 124, 72, t.ink); if (s.p) for (let j = 0; j < 70; j++) for (let i = 0; i < 122; i++) dot(ix + i, iy + j, soft(s, Math.floor(i * s.w / 122), Math.floor(j * s.h / 70)));
        const more = themes.length + walls.length - S.owned.filter((o) => themes.includes(o) || walls.includes(o)).length; if (more && !narrow) text(`${more} more at the Night Shop`, x + 14, y + 124, t.titleInk);
      } else {
        pick("set-sound", "SOUND:", sound ? "ON" : "OFF", y + 25, () => setSound(!sound)); wrap("Every sound here is made by this page. Nothing is recorded.", w - 40).forEach((l, i) => text(l, x + 15, y + 58 + i * 8, t.titleInk));
      }
      const fy = y + high - 27; button("set-save", "Keep", x + w - 108, fy, 47, 20, () => { S.theme = d.theme; S.wall = d.wall; S.trail = d.trail; close("settings"); say("Kept."); }); button("set-no", "Leave", x + w - 57, fy, 47, 20, () => close("settings"));
    },
    /* Steam 17: 126 × 133 */
    who() {
      const by = current().page.by, p = PEOPLE[by]; if (!p) return; const [x, y, w] = win("who", "SLEEPER", 128, 126, narrow ? 20 : 4, 105, { dark: "#2d092d" }), t = T(), n = Object.keys(PAGES).filter((id) => !PAGES[id].hidden && PAGES[id].by === by).length;
      rect(x + 4, y + 11, w - 25, 8, BOX); text(by.toUpperCase(), x + 6, y + 13, "#dcaff0"); [["#f0e69f", 0], ["#f07038", 1], ["#6cb99a", 2]].forEach(([c, i]) => middle(p[i], x, w, y + 26 + i * 9, c)); wrap(p[3], w - 20).forEach((l, i) => text(l, x + 10, y + 58 + i * 8, "#b9a9b9"));
      rect(x + 4, y + 108, w - 8, 14, t.face); text(n ? `SEE ALL PAGES: ${n}` : "NO PAGES ON THE LIST", x + 9, y + 112, lit("all-pages") ? BOX : t.ink); if (n) hit("all-pages", `See all pages by ${by}`, x + 4, y + 108, w - 8, 14, () => { close("who"); lookFor("by " + by); });
    },
    photo() {
      const l = LETTERS.find((q) => q.id === S.letter), s = pic(l.pic || "marrow"); const [x, y] = win("photo", l.file ? l.file.toUpperCase() : "PICTURE", Math.max(130, s.w + 16), s.h + 22, narrow ? 6 : 250, 60); rect(x + 7, y + 14, Math.max(114, s.w), s.h, "#0c0618"); blit(s, x + 7 + ((Math.max(114, s.w) - s.w) >> 1), y + 14);
    },
    radio() {
      const [x, y] = win("radio", "NIGHT RADIO", 176, 92, 180, 90, { icon: "radio", dark: "#663319" }), r = S.radio, on = r.on; for (let i = 0; i < 6; i++) rect(x + 5, y + 22 + i * 12, 166, 1, "#7a4020");
      rect(x + 10, y + 26, 34, 54, "#141414"); rect(x + 14, y + (on ? 30 : 54), 26, 22, CREAM); middle(on ? "ON" : "OFF", x + 14, 26, y + (on ? 38 : 62), "#312454"); hit("radio-on", on ? "Radio off" : "Radio on", x + 10, y + 26, 34, 54, () => { r.on = !r.on; if (r.on && !sound) setSound(true); mixer(); redraw(); });
      ["rain", "train", "kettle"].forEach((k, i) => { const kx = x + 52 + i * 40; rect(kx, y + 26, 34, 54, "#141414"); middle(k.toUpperCase(), kx, 34, y + 30, on ? MONEY : "#8d8557"); for (let j = 0; j < 9; j++) rect(kx + 14, y + 67 - j * 3, 6, 2, r[k] > j ? (on ? "#f07038" : "#7a4a3a") : "#3a3440"); middle(String(r[k]), kx, 34, y + 72, "#c96a5a"); hit("radio-" + k, `${k}: ${r[k]} of 9. Press for more`, kx, y + 26, 34, 54, () => { r[k] = (r[k] + 1) % 10; mixer(); redraw(); }); });
      if (byKey && focus && focus.startsWith("radio")) { const h = hits.find((q) => q.id === focus); if (h) dashes(h.x, h.y, h.w, h.h, "#ffffff"); }
    },
    leave() {
      const [x, y, w] = win("leave", "WAKE UP?", 190, 74, 145, 80); wrap("If you wake up now, tonight is forgotten. That is how it works, we are sorry.", w - 30).forEach((l, i) => text(l, x + 10, y + 18 + i * 8, T().titleInk)); button("wake", "Wake up", x + 22, y + 46, 66, 20, () => { window.location.href = "../"; }); button("stay", "Sleep on", x + 102, y + 46, 66, 20, () => close("leave"));
    },
  };

  /* ---- drawing: the desk ---- */
  const wallName = (n) => `wall:${n}:${W}:${H}`;
  const deskIcons = () => [
    ["files", "Files", () => open("files")], ["settings", "Settings", () => { S.draft = { theme: S.theme, wall: S.wall, trail: S.trail }; S.tabOf = 0; open("settings"); }], ["board", "Lamplighter board", () => open("board")], ["web", "Browser: Becaina Roamer", () => open("web")],
    ...(owns("mothilda") ? [["moth", "Mothilda, the helper", callHelper]] : []), ...(owns("radio") ? [["radio", "Night Radio", () => open("radio")]] : []), ...(owns("roller") ? [["roller", "Lint Roller", roll]] : []),
  ];
  function desk() {
    const s = pic(wallName(S.draft ? S.draft.wall : S.wall)), fresh = S.mail.filter((m) => m.isNew).length; if (s.p) blit(s, 0, 0); else rect(0, 0, W, H, "#47408a");
    cover(0, 0, W, H);
    deskIcons().forEach(([k, label, act], i) => {
      const per = Math.floor((W - 40) / 33), x = 5 + (i % per) * 33, y = H - 39 - Math.floor(i / per) * 34, on = lit("icon-" + k); blit(pic("icon:" + k), x, y);
      if (on) { dashes(x - 2, y - 2, 30, 30, "#ffffff"); const w = width(label) + 8, lx = clamp(x, 2, W - w - 2); rect(lx, y - 14, w, 10, CREAM); frame(lx, y - 14, w, 10, "#312454"); text(label, lx + 4, y - 11, "#312454"); }
      if (k === "board" && fresh) { rect(x + 15, y - 5, 15, 11, CREAM); frame(x + 15, y - 5, 15, 11, "#312454"); text(String(fresh), x + 21, y - 2, "#312454"); }
      hit("icon-" + k, label + (k === "board" && fresh ? `, ${count(fresh, "new letter")}` : ""), x - 2, y - 2, 30, 32, act);
    });
    const bx = W - 34, by = H - 39; blit(pic("icon:bin"), bx, by); if (lit("icon-bin")) dashes(bx - 2, by - 2, 30, 30, "#ffffff"); hit("icon-bin", "Basket", bx - 2, by - 2, 30, 32, () => bubble("The basket is empty. It is a dream basket", () => {}));
  }

  /* The bar floats at the top: press kit 5 on the desk (x 133), press kit 2 in the browser (right edge 405), Steam 10 on the board (x 129). */
  function taskbar() {
    const t = T(), w = narrow ? W - 1 : 184, x = narrow ? 0 : S.stack.includes("web") && (S.stack.indexOf("web") > S.stack.indexOf("board")) ? Math.min(222, W - 260) : isOpen("board") ? 129 : 133, h = 12;
    cover(x, 0, w, h);
    rect(x, 0, w - 4, 11, t.face); rect(x + 1, 10, w - 6, 2, t.face); rect(x, 2, 1, 7, t.light); rect(x + 2, 11, w - 8, 1, t.light); rect(x + 1, 10, 2, 1, "#ffffff"); rect(x + w - 4, 0, 3, 9, t.edge); rect(x + w - 3, 2, 2, 8, t.band); rect(x + w - 5, 9, 3, 2, t.band); rect(x + w - 1, 0, 1, 10, t.ink); rect(x + w - 2, 10, 1, 1, t.ink); rect(x + w - 3, 11, 1, 1, t.ink);
    const small = (id, label, s, bx, act) => { rect(bx - 1, 2, 9, 8, t.ink); blit(s, bx, 3); if (lit(id)) frame(bx - 1, 2, 10, 9, "#ffffff"); hit(id, label, bx - 1, 1, 10, 10, act); };
    small("menu", "Programs", UI.moon, x + 5, () => { S.menu = !S.menu; entering = S.menu; redraw(); });
    small("desk", "Show the desk", UI.desk, x + 16, () => { pile([]); S.draft = null; S.menu = false; redraw(); tell(); });
    small("rounds", "Your rounds", UI.list, x + 27, () => { S.tab = "rounds"; open("board"); });
    const rx = x + w - 28, mw = narrow ? 36 : 41, mx = rx - mw - 4, dx = x + 38, dw = mx - dx - 3;
    rect(dx, 2, dw, 8, t.ink); rect(dx + 1, 3, dw - 1, 7, BOX); if (dw > 60) text(narrow ? DATE.slice(5) : DATE, dx + 2, 4, CREAM); right(hour(S.minute), dx + dw - 2, 4, CREAM);
    rect(mx, 2, mw, 8, t.ink); rect(mx + 1, 3, mw - 1, 7, BOX); blit(UI.eye, mx + 3, 4); text(`:${S.money}`, mx + 9, 4, MONEY);
    small("restart", "Tidy up: close every window", UI.round, rx + 1, () => { pile(["web"]); S.draft = null; S.panel = null; S.aim = null; redraw(); tell(); }); small("leave", "Wake up", UI.leave, rx + 12, () => open("leave"));
    if (S.menu) {                            /* Steam 15 */
      const list = deskIcons(), mw2 = 98, mh = list.length * 16 + 4; cover(x + 3, 12, mw2, mh); rect(x + 3, 12, mw2, mh, BODY); frame(x + 3, 12, mw2, mh, "#4c4a55");
      list.forEach(([k, label, act], i) => { const y = 14 + i * 16, on = lit("menu-" + k); if (on) fade(x + 5, y, mw2 - 4, 15, ["#26262a", "#5b5a65"]); blit(pic("mini:" + k), x + 6, y + 1); const lines = wrap(label.replace(", the helper", "").replace("Browser: ", ""), 74); lines.forEach((l, j) => text(l, x + 24, y + (lines.length > 1 ? 0 : 5) + j * 7, on ? "#9befff" : "#cf62e2")); hit("menu-" + k, label, x + 5, y, mw2 - 4, 16, () => { S.menu = false; act(); redraw(); }); });
    }
  }
  function helper() {                        /* T1 22.5: bubble 148 × 58 */
    const h = S.helper; if (!h) return; const flap = !quiet.matches && beat % 6 < 2, s = pic(flap ? "moth1" : "moth0"), x = W - 86, y = H - 90 + (quiet.matches ? 0 : Math.round(Math.sin(beat / 4) * 2)); blit(s, x, y); cover(x + 14, y + 4, 52, 78);
    const lines = wrap(h.say, 134), bh = Math.max(58, lines.length * 8 + 36), bx = Math.max(3, W - 200), by = Math.max(14, H - 94 - bh + (narrow ? 0 : 24)); cover(bx, by, 148, bh);
    rect(bx + 2, by, 144, bh, "#1f173d"); rect(bx, by + 2, 148, bh - 4, "#1f173d"); rect(bx + 1, by + 1, 146, bh - 2, "#1f173d"); rect(bx + 2, by + 1, 144, bh - 2, "#fcffcc"); rect(bx + 1, by + 3, 146, bh - 6, "#fcffcc");
    for (let i = 0; i < 6; i++) { rect(bx + 120 + i, by + bh - 1 + i, 7 - i, 1, "#fcffcc"); dot(bx + 119 + i, by + bh - 1 + i, col("#1f173d")); dot(bx + 127, by + bh - 1 + i, col("#1f173d")); }
    lines.forEach((l, i) => text(l, bx + 5, by + 6 + i * 8, "#1f173d"));
    const ball = (id, label, c, d, x0, act) => { const cy = by + bh - 12; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) if (i * i + j * j < 42) dot(x0 + i, cy + j, col((i + 2) * (i + 2) + (j + 2) * (j + 2) < 9 + bayer(i + 8, j + 8) * 14 ? c : d)); const e = text(label, x0 + 11, cy - 4, lit(id) ? "#cc0066" : "#1f173d", BOOK); hit(id, label, x0 - 7, cy - 8, e - x0 + 9, 16, act); if (byKey && focus === id) dashes(x0 - 8, cy - 8, e - x0 + 11, 16, "#1f173d"); };
    ball("help-yes", h.ask === "hint" ? "Yes, please" : "Another one", "#44f060", "#109030", bx + 14, help); ball("help-no", h.ask === "hint" ? "No" : "Thanks", "#f04080", "#a01048", bx + 104, () => { S.helper = null; redraw(); });
  }
  function flock() {
    if (!S.sheep.length) return;
    for (const [sx, sy, dx, dy] of S.blocks) if (sy + 24 <= H && dy + 24 <= H && sx + 24 <= W && dx + 24 <= W) for (let j = 0; j < 24; j++) { const row = px.slice((sy + j) * W + sx, (sy + j) * W + sx + 24); px.set(row, (dy + j) * W + dx); }
    const tint = [(r, g, b) => (0xff000000 | (b * .3 << 16) | (g * .55 << 8) | r) >>> 0, (r, g, b) => (0xff000000 | (b << 16) | (g * .35 << 8) | r * .75) >>> 0, null, (r, g, b) => (0xff000000 | (r * .4 << 16) | (g * .3 << 8) | b) >>> 0], base = pic("sheep");
    for (const s of S.sheep) {
      if (s.t < 0) continue; let p = s.big ? pic("sheepBig") : base;
      if (s.big === 2) { const k = `huge${s.flip}`; if (p.p && !art.has(k)) { const h = scale(p, 300, 256), c = recolour(h, s.flip ? tint[1] : tint[3]); art.set(k, s.flip ? flip(c) : c); } p = art.get(k) || { w: 300, h: 256, p: null }; }
      if (!s.big && base.p) { const k = `flock${s.tint}${s.flip}`; if (!art.has(k)) { const c = tint[s.tint] ? recolour(base, tint[s.tint]) : base; art.set(k, s.flip ? flip(c) : c); } p = art.get(k); }
      const y = s.y + (quiet.matches ? 0 : Math.abs(((beat + s.id * 3) % 8) - 4) >> 1); blit(p, s.x, y); hit("sheep" + s.id, "A sheep. Count it", s.x + 4, s.y + 2, p.w - 8, p.h - 4, () => countSheep(s.id)); if (lit("sheep" + s.id)) dashes(s.x, s.y, p.w, p.h, "#ffffff");
    }
    const m = `COUNTED: ${S.counted} OF 10`, w = width(m) + 12, x = (W - w) >> 1; rect(x, H - 13, w, 11, BODY); middle(m, x, w, H - 10, MONEY);
  }
  function note() {                          /* T2 47.0: the slip that says a letter has come */
    if (!S.toast) return; const lines = wrap(S.toast.s, Math.min(130, W - 40)), w = Math.max(...lines.map((l) => width(l))) + 12, h = lines.length * 8 + 6, x = W - 22 - w, y = H - 32 - h; cover(x, y, w, h);
    rect(x + 1, y + 1, w, h, "#312454"); rect(x, y, w, h, lit("toast") ? "#ffffff" : CREAM); for (let i = 0; i < 8; i++) rect(x + w - 10 + i, y + h + i, 9 - i, 1, CREAM); lines.forEach((l, i) => text(l, x + 5, y + 4 + i * 8, "#312454"));
    hit("toast", S.toast.s, x, y, w, h, () => { const a = S.toast.act; S.toast = null; a(); redraw(); }); if (byKey && focus === "toast") dashes(x - 2, y - 2, w + 4, h + 4, "#ffffff");
  }

  /* ---- pointer: own arrow, hand, lamp and hourglass, with its trail ---- */
  let trail = [];
  function pointer() {
    if (!mouse) return; const h = under(mouse.x, mouse.y), s = S.check ? UI.glass : h && h.lamp ? UI.lampHand : S.aim !== null && S.panel !== "rules" ? UI.lampHand : h && h.act && !h.off ? UI.hand : UI.arrow, ox = s === UI.hand ? 3 : s === UI.lampHand ? 5 : 0, oy = s === UI.lampHand ? 5 : 0;
    if (S.trail && !quiet.matches) trail.forEach((q, i) => { if (i % 2) for (let j = 0; j < 14; j++) for (let k = 0; k < 9; k++) if (hash(k + q.x, j + q.y) > .72 + (trail.length - i) * .03) dot(q.x + k, q.y + j, col(i & 2 ? "#ffffff" : "#9bc7f5")); });
    blit(s, mouse.x - ox, mouse.y - oy);
  }

  /* ---- one picture ---- */
  let ctx = null, image = null, asking = false;
  function draw() {
    dirty = false; hits = []; said = []; clip = [0, 0, W, H]; asking = false;
    const full = S.stack.filter((w) => w === "web" || w === "board"), base = full.length ? S.stack.indexOf(full[full.length - 1]) : -1;
    if (base < 0) desk();
    S.stack.slice(Math.max(0, base)).forEach((w) => { WINDOWS[w](); });
    if (S.stack.length && topmost() !== "check" && topmost() !== "result") { flock(); helper(); } else if (!S.stack.length) { flock(); helper(); }
    taskbar(); note();
    for (const c of S.coins) if (c.t > 0) { const k = Math.min(1, c.t / 700), [tx, ty] = coinHole(); blit(pic("coin:" + (Math.floor(c.t / 60) + c.n) % 8), Math.round(c.x + (tx - c.x) * k * k), Math.round(c.y + (ty - c.y) * k - Math.sin(k * Math.PI) * 40)); }
    if (word.hidden === asking) word.hidden = !asking;   /* only when it changes: hiding a field takes its focus */
    sync(); pointer();
    if (ctx) ctx.putImageData(image, 0, 0);
  }
  const coinHole = () => { const b = hits.find((h) => h.id === "restart"); return b ? [b.x - 40, 0] : [W / 2, 0]; };

  /* Real buttons over the drawing, for the keyboard and for those who listen. */
  const nodes = new Map(); let shape = "";
  function sync() {
    const list = hits.filter((h, i) => {
      if (h.block || h.off) return false; const cx = h.x + h.w / 2, cy = clamp(h.y + h.h / 2, h.clip[1], h.clip[3] - 1), hidden = cy !== h.y + h.h / 2 && h.page === undefined && h.letter === undefined;
      if (hidden) return false; for (let j = i + 1; j < hits.length; j++) if (hits[j].block && !hits[j].drag && has(hits[j], cx, cy)) return false; return true;
    });
    const now = list.map((h) => `${h.id}|${h.label}|${h.x},${h.y},${h.w},${h.h}`).join("\n") + scaleTo + W; const box = $("hits");
    if (now !== shape) {
      shape = now; const keep = new Set(list.map((h) => h.id));
      for (const [id, n] of nodes) if (!keep.has(id)) { n.remove(); nodes.delete(id); }
      let after = null;
      for (const h of list) {
        let n = nodes.get(h.id); if (!n) { n = document.createElement("button"); n.type = "button"; const id = h.id; n.addEventListener("click", () => { const q = hits.find((k) => k.id === id); if (q && !q.off) { q.act(); redraw(); } }); n.addEventListener("focus", () => { focus = id; if (byKey) reveal(id); redraw(); }); n.addEventListener("blur", () => { if (focus === id) focus = null; redraw(); }); nodes.set(h.id, n); }
        if (n.textContent !== h.label) n.textContent = h.label;
        const y = clamp(h.y, 0, H - 4), x = clamp(h.x, 0, W - 4); Object.assign(n.style, { left: x * scaleTo + "px", top: y * scaleTo + "px", width: Math.min(h.w, W - x) * scaleTo + "px", height: Math.min(h.h, H - y) * scaleTo + "px" });
        if (after ? after.nextSibling !== n : box.firstChild !== n) box.insertBefore(n, after ? after.nextSibling : box.firstChild); after = n;
      }
    }
    if (entering && byKey && document.activeElement !== word) {   /* the keyboard follows the window that has just opened */
      const last = hits.map((h) => !!h.front || (h.block && !h.drag && !h.slide && !h.wheel)).lastIndexOf(true), w = topmost(), i = S.menu ? hits.findIndex((h) => h.id && h.id.startsWith("menu-")) : hits.findIndex((h) => h.front === w), first = hits.slice(Math.max(0, i)).find((h) => h.act && !h.off && nodes.has(h.id) && !h.id.startsWith("close-") && !h.id.startsWith("min-")) || (last >= 0 && hits.slice(last).find((h) => h.act && nodes.has(h.id)));
      if (first) nodes.get(first.id).focus({ preventScroll: true });
    }
    entering = false;
  }
  function reveal(id) {                      /* a focused thing below the edge comes into view */
    const h = hits.find((q) => q.id === id); if (!h) return; const seen = h.clip[3] - h.clip[1];
    if (h.page !== undefined && (h.y < h.clip[1] || h.y + h.h > h.clip[3] - 24)) { S.scroll = Math.max(0, h.page - Math.max(4, (seen - h.h) / 2)); redraw(); }
    if (h.letter !== undefined && (h.y < h.clip[1] || h.y + h.h > h.clip[3])) { S.letterScroll = Math.max(0, h.letter - seen + 20); redraw(); }
  }

  /* ---- time ---- */
  const moving = () => S.stack.includes("web") && topmost() !== "board" && (current().page.moving || current().page.coins);
  function step(ms) {
    time += ms; S.clock += ms; while (S.clock >= 10000) { S.clock -= 10000; S.minute++; redraw(); }   /* provisional: a minute is ten seconds */
    const b = Math.floor(time / 125); if (b !== beat) { beat = b; if (S.check || S.helper || S.sheep.length || S.panel === "search" || moving()) redraw(); }
    if (S.check) { const c = S.check; c.t += ms; const n = Math.min(3, Math.floor(c.t / STEP)); if (n !== c.steps) { c.steps = n; blip(400 + n * 90); say(["", "The thing is in a jar.", "The jar is in the post.", "Somebody has looked."][n]); redraw(); } if (c.t >= STEP * 3 + 700) checked(); }
    if (S.install && !S.install.done) { S.install.t += ms; redraw(); if (S.install.t >= INSTALL) installed(); }
    if (S.post) { S.post.t -= ms; if (S.post.t <= 0) { const { id } = S.post; S.post = null; deliver(id); } }
    if (S.coins.length) { for (const c of S.coins) c.t += ms; const gone = S.coins.filter((c) => c.t >= 700); if (gone.length) { S.coins = S.coins.filter((c) => c.t < 700); for (const c of gone) { S.money += c.by; blip(1180); } } redraw(); }
    for (const s of S.sheep) if (s.t < 0) s.t = Math.min(0, s.t + ms);
    if (S.tune && !S.tune.none) { const u = S.tune; u.t += ms; while (u.t > 190) { u.t -= 190; const notes = TUNES[u.name], ch = notes[u.i % notes.length]; if (NOTES[ch]) blip(NOTES[ch] * (notes[(u.i + 1) % notes.length] === "'" ? 2 : 1)); u.i++; } }
    if (trail.length) { trail.shift(); redraw(); }
  }
  let last = 0, held = false;             /* held: the clock stops, for the captures */
  function loop(now) { const ms = Math.min(100, now - last || 16); last = now; if (!held) step(ms); if (dirty) draw(); window.requestAnimationFrame(loop); }

  /* ---- pointer and keyboard ---- */
  let press = null;
  const at = (e) => { const r = stage.getBoundingClientRect(); return { x: Math.floor((e.clientX - r.left) * W / r.width), y: Math.floor((e.clientY - r.top) * H / r.height) }; };
  const near = (p) => { const h = under(p.x, p.y); if (h && h.act && !h.off) return h; let best = null, d = 8; for (const q of hits) { if (!q.act || q.off || !nodes.has(q.id)) continue; const k = Math.max(q.x - p.x, p.x - q.x - q.w, q.y - p.y, p.y - q.y - q.h, 0); if (k < d) { const o = under(clamp(p.x, q.x, q.x + q.w - 1), clamp(p.y, q.y, q.y + q.h - 1)); if (o === q) { best = q; d = k; } } } return best; };
  stage.addEventListener("pointerdown", (e) => {
    const p = at(e), h = under(p.x, p.y); byKey = false; stage.classList.toggle("mouse", e.pointerType === "mouse"); mouse = e.pointerType === "mouse" ? p : null;
    press = { ...p, h, from: h, last: p, far: false, touch: e.pointerType !== "mouse", drag: hits.filter((q) => q.drag && has(q, p.x, p.y)).pop() }; if (press.drag && h !== press.drag) press.drag = null;
    if (press.drag) press.origin = press.drag.at; stage.setPointerCapture?.(e.pointerId);
    if (e.target !== word) { e.preventDefault(); stage.focus({ preventScroll: true }); }
    const front = hits.slice(0, hits.indexOf(h) + 1).reverse().find((q) => q.front); if (front && front.front !== topmost() && isOpen(front.front)) { pile([...S.stack.filter((w) => w !== front.front), front.front]); tell(); }
    redraw();
  });
  stage.addEventListener("pointermove", (e) => {
    const p = at(e); if (e.pointerType === "mouse") { if (mouse && S.trail && !quiet.matches && (mouse.x !== p.x || mouse.y !== p.y)) { trail.push(mouse); if (trail.length > 10) trail.shift(); } mouse = p; const h = under(p.x, p.y); hover = h && h.id; redraw(); }
    if (!press) return; if (Math.abs(p.x - press.x) + Math.abs(p.y - press.y) > 4) press.far = true;
    if (press.drag && !narrow) { S.at[press.drag.drag] = [press.origin[0] + p.x - press.x, press.origin[1] + p.y - press.y]; redraw(); }
    else if (press.h && press.h.slide) press.h.slide(p.y - press.last.y), press.h = hits.filter((q) => q.slide).find((q) => q.x === press.h.x) || press.h;
    else if (press.touch && press.far) { const w = hits.filter((q) => q.wheel && has(q, press.x, press.y)).pop(); if (w) w.wheel(press.last.y - p.y); }
    press.last = p; if (press.h && press.h.slide) { draw(); press.h = hits.filter((q) => q.slide && q.x === press.h.x).pop() || press.h; }
  });
  stage.addEventListener("pointerup", (e) => {
    const p = at(e), was = press; press = null; if (!was || (was.far && was.touch) || was.drag && was.far) return; const h = was.touch ? near(p) : under(p.x, p.y);
    if (h && h.act && !h.off && (was.touch || h.id === (was.from && was.from.id))) { h.act(); redraw(); } else if (S.menu && !(h && h.id === "menu")) { S.menu = false; redraw(); }
    if (h && h.id === "field") word.focus();
  });
  stage.addEventListener("pointercancel", () => { press = null; });
  stage.addEventListener("pointerleave", () => { mouse = null; hover = null; trail = []; redraw(); });
  const roll1 = (x, y, d) => { const w = hits.filter((q) => q.wheel && has(q, x, y)).pop(); if (w) w.wheel(d); return !!w; };
  stage.addEventListener("wheel", (e) => { const p = at(e); if (roll1(p.x, p.y, clamp(e.deltaY / scaleTo, -60, 60))) e.preventDefault(); }, { passive: false });

  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, typing = document.activeElement === word; byKey = true;
    if (typing) { if (k === "Enter") { e.preventDefault(); lookFor(word.value); entering = true; stage.focus({ preventScroll: true }); } else if (k === "Escape") { S.panel = null; stage.focus({ preventScroll: true }); redraw(); } else redraw(); return; }
    const inside = document.activeElement === document.body || stage.contains(document.activeElement); if (!inside) return;
    const scroll = { ArrowUp: -24, ArrowDown: 24, PageUp: -180, PageDown: 180, Home: -1e5, End: 1e5 }[k];
    if (scroll) { const w = topmost() === "board" ? hits.filter((q) => q.wheel).pop() : hits.find((q) => q.wheel); if (w) { w.wheel(scroll); e.preventDefault(); } }
    else if (k === "Escape") { if (S.check) return; if (S.menu) S.menu = false; else if (S.result) { if (S.result.ok) takeWinks(); else { close("result"); S.result = null; } } else if (S.aim !== null || S.panel) lampOut(); else if (S.toast) S.toast = null; else if (S.helper) S.helper = null; else if (S.stack.length > 1 || (S.stack.length && topmost() !== "web")) close(topmost()); redraw(); }
    else if (topmost() === "web" && !S.sheep.length) { if (k === "/") { e.preventDefault(); if (S.panel !== "search") openSearch(); else word.focus(); } else if (k.toLowerCase() === "l") { S.aim = null; S.panel = "rules"; say("Choose the rule that is broken: 1 to 5."); redraw(); } else if (S.panel === "rules" && k >= "1" && k <= "5") chooseRule(+k - 1); else if (k === "Backspace") goBack(); else redraw(); }
    else redraw();
  });
  word.addEventListener("input", () => { S.looked = word.value; redraw(); });
  word.addEventListener("blur", redraw);

  /* ---- size: whole multiples of the grid, and a narrower grid on a phone ---- */
  function fit() {
    const vw = document.documentElement.clientWidth || 960, room = (window.innerHeight || 600) - ($("bar").offsetHeight || 46), wide = vw >= 960; let w = 480, h = 270;
    if (wide) scaleTo = clamp(Math.min(Math.floor(vw / 480), Math.floor((room - 4) / 270)), 2, 8); else { scaleTo = 2; w = Math.min(480, Math.floor(vw / 2)); h = clamp(Math.floor((room - 46) / 2), 160, w >= 400 ? 270 : 380); }
    narrow = w < 330; top = narrow ? 12 : 0;
    if (w !== W || h !== H || !image) { W = w; H = h; px = new Uint32Array(W * H); const c = $("screen"); c.width = W; c.height = H; ctx = c.getContext("2d"); image = new window.ImageData(new Uint8ClampedArray(px.buffer), W, H); laid = null; }
    stage.style.width = W * scaleTo + "px"; stage.style.height = H * scaleTo + "px"; shape = ""; redraw();
  }
  window.addEventListener("resize", fit);

  function restart() { S = fresh(); laid = null; art.clear(); trail = []; mixer(); bubbleFirst(); redraw(); tell(); }
  const bubbleFirst = () => { S.toast = { s: "A letter from the LAMP OFFICE", act: () => { S.tab = "letters"; readLetter("copy"); open("board"); } }; };
  $("sound").addEventListener("click", () => setSound(!sound)); $("again").addEventListener("click", restart);
  window.PICTURES.onArrival((name) => { if (name.startsWith("tile") || name.startsWith("wall") || name.startsWith("square")) shape = ""; redraw(); });
  quiet.addEventListener?.("change", redraw);

  S = fresh(); fit(); restart(); draw(); window.requestAnimationFrame(loop);
  /* What the next screens will need, once the first one is there. */
  window.setTimeout(() => { [wallName("quilt"), "icon:web", "icon:board", "icon:files", "icon:settings", "icon:bin", "marrow", "bowl", "duck", "sheep", "clock", "moth0", "moth1", "step:0", "step:1", "step:2", ...[0, 1, 2, 3, 4].flatMap((i) => ["dim:" + i, "rule:" + i])].forEach(pic); }, 600);

  /* For the tests and the captures; not part of the interface of the game. */
  window.BECAINA = {
    get S() { return S; }, get hits() { return hits; }, get said() { return said; }, get px() { return px; }, get size() { return [W, H, scaleTo]; }, get focus() { return focus; },
    step, draw, go, open, close, search, chooseRule, shine, buy, use, fetchFile, openFile, deliver, restart, callHelper, setSound, lookFor, current, THEMES,
    ready: () => window.PICTURES.waiting() === 0, hold: (on) => { held = on; },
    press: (id) => { draw(); const h = hits.find((q) => q.id === id); if (!h || h.off) throw new Error("nothing to press: " + id); h.act(); draw(); },
  };
})();
