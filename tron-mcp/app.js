"use strict";
/* TURNKEY — tribute to the real-world computers of Tron (1982).
   S1 glass desk: type the request on the keyboard in the glass, then talk.
   S2 company terminal: typed requests; the machine may take the screen.
   S3 laser screen: scan, lock, activate, and run it back.
   Names, texts, plate and pictures are the tribute's own. Measured layout,
   letters and cameras are in shapes.js, each with its frame. Frame names as
   there; (I) = own, not seen. What is provisional: docs/tron-mcp.md. */
(function () {
  const S = window.TURNKEY_SHAPES;
  const $ = (id) => document.getElementById(id);
  const SVG = "http://www.w3.org/2000/svg";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const narrowQuery = window.matchMedia("(max-width: 640px)");
  const narrow = () => narrowQuery.matches;

  /* ---- time: one queue per screen, emptied when its scene changes ---- */
  const clocks = { s1: new Set(), s2: new Set(), s3: new Set() };
  function later(screen, ms, fn) {
    const id = setTimeout(() => { clocks[screen].delete(id); fn(); }, ms);
    clocks[screen].add(id);
  }
  function stop(screen) {
    clocks[screen].forEach((id) => clearTimeout(id));
    clocks[screen].clear();
  }
  /* calls step(k) for k = 1..n; with reduced motion only step(n) */
  function steps(screen, n, ms, step, done) {
    if (reduced) { step(n); if (done) done(); return; }
    let k = 0;
    (function next() {
      step(++k);
      if (k < n) later(screen, ms, next); else if (done) done();
    })();
  }

  /* ---- drawing ---- */
  const r1 = (v) => Math.round(v * 10) / 10;
  function project(H, x, y) {
    const w = H[6] * x + H[7] * y + H[8];
    return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w];
  }
  const poly = (H, points) => "M" + points.map(([x, y]) => project(H, x, y).map(r1).join(" ")).join("L") + "Z";
  const FLAT = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  /* polygon with rounded corners of radius r, in plane units */
  function rounded(points, r) {
    const out = [];
    points.forEach((p, i) => {
      const a = points[(i + points.length - 1) % points.length], b = points[(i + 1) % points.length];
      const toward = (q) => {
        const d = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r / d, 0.5);
        return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
      };
      const s = toward(a), e = toward(b);
      for (let t = 0; t <= 4; t++) {
        const u = t / 4, v = 1 - u;
        out.push([v * v * s[0] + 2 * u * v * p[0] + u * u * e[0], v * v * s[1] + 2 * u * v * p[1] + u * u * e[1]]);
      }
    });
    return out;
  }
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const path = (d, attrs) => `<path d="${d}" ${attrs}/>`;

  /* dot face: columns, first inked column and width of every character */
  const GLYPH = {};
  for (const [c, hex] of Object.entries(S.DOTS)) {
    const rows = hex.match(/../g).map((h) => parseInt(h, 16));
    const all = rows.reduce((a, b) => a | b, 0);
    let first = 0, last = 4;
    while (!(all >> (4 - first) & 1)) first++;
    while (!(all >> (4 - last) & 1)) last--;
    const dots = [];
    rows.forEach((row, y) => { for (let x = 0; x < 5; x++) if (row >> (4 - x) & 1) dots.push([x, y]); });
    GLYPH[c] = { dots, first, width: last - first + 1 };
  }
  const drawable = (text) => [...text.toUpperCase()].filter((c) => c === " " || GLYPH[c]).join("");
  const advance = (c) => c === " " ? 3 : GLYPH[c].width + 1;
  const measure = (text) => [...text].reduce((sum, c) => sum + advance(c), 0);
  function wrap(text, columns) {
    const lines = [""];
    for (const word of text.split(" ")) {
      const line = lines[lines.length - 1];
      if (line && measure(line + " " + word) > columns) lines.push(word);
      else lines[lines.length - 1] = line ? line + " " + word : word;
    }
    return lines;
  }
  /* The desk face: proportional, wide dots, 11 rows per line. A text that
     grows letter by letter is drawn many times, so its letters are kept. */
  const inked = new Map();
  function dotLines(H, lines, at, count = Infinity) {
    const key = [H[2], at.x, at.y, at.dx, at.dy, at.line, at.fat, ...lines].join("|");
    let letters = inked.get(key);
    if (!letters) {
      if (inked.size > 40) inked.clear();
      inked.set(key, letters = inkLines(H, lines, at));
    }
    return (count < letters.length ? letters.slice(0, Math.max(0, count)) : letters).join("");
  }
  function inkLines(H, lines, at) {
    const letters = [], u = at.dx, v = at.dy * (at.fat || 1);
    lines.forEach((line, k) => {
      let x = at.x;
      for (const c of line) {
        let d = "";
        const g = GLYPH[c];
        if (g) for (const [cx, cy] of g.dots) {
          const px = x + (cx - g.first) * at.dx, py = at.y + k * at.line + cy * at.dy;
          d += poly(H, [[px - 0.04 * u, py + v / 2], [px + 0.18 * u, py], [px + 0.82 * u, py],
            [px + 1.04 * u, py + v / 2], [px + 0.82 * u, py + v], [px + 0.18 * u, py + v]]);
        }
        letters.push(d);
        x += advance(c) * at.dx;
      }
      letters.push(""); /* the break counts as one beat */
    });
    return letters;
  }

  /* segment face; anchor "end" sets the right edge */
  const PX = { L: 0, C: 0.5, R: 1, G: 0.35, D: 0.72 }, PY = { T: 1, M: 0.5, B: 0, P: 0.68, Q: 0.28 };
  const segWidth = (text) => [...text].reduce((sum, c) => sum + S.segCell(c)[0], 0);
  function segText(text, x, top, cap, anchor) {
    let d = "", at = x / cap - (anchor === "end" ? segWidth(text) : 0);
    for (const c of text) {
      const [adv, w] = S.segCell(c), x0 = at + (adv - w) / 2;
      for (const s of S.SEG[c] || []) {
        const p = [s[0], s[2]].map((k, i) => [x0 + PX[k] * w, PY[s[i * 2 + 1]]]);
        const len = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) || 1, cut = Math.min(0.09 / len, 0.3);
        const pt = (i) => {
          const o = p[1 - i], q = [p[i][0] + (o[0] - p[i][0]) * cut, p[i][1] + (o[1] - p[i][1]) * cut];
          return `${r1((q[0] + 0.2 * q[1]) * cap)} ${r1(top + (1 - q[1]) * cap)}`;
        };
        d += `M${pt(0)}L${pt(1)}`;
      }
      at += adv;
    }
    return d;
  }

  function screen(id) {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("preserveAspectRatio", "none");
    const layers = {};
    for (const name of ["base", "live"]) {
      layers[name] = document.createElementNS(SVG, "g");
      svg.appendChild(layers[name]);
    }
    $(id).appendChild(svg);
    return {
      svg, ...layers,
      frame([x, y, w, h]) {
        svg.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
        $(id).style.setProperty("--ratio", String(w / h));
      },
    };
  }
  const WIDE = [0, 0, 1920, 864];
  /* The focus never falls to the page: when the element that holds it is
     drawn again or goes away, its successor or the screen takes it. */
  const rest = (node) => node.focus({ preventScroll: true });
  function repaint(layer, id, html) {
    const held = document.activeElement, inside = held && layer.contains(held);
    layer.innerHTML = html;
    if (!inside) return;
    const [name, value] = Object.entries(held.dataset)[0];
    rest(layer.querySelector(`[data-${name}="${value}"][tabindex]`) || $(id));
  }
  function keepFocus(id, change) {
    const held = document.activeElement;
    change();
    if (held && (held.disabled || held.hidden)) rest($(id));
  }
  /* on a touch screen a field in focus would open its keyboard over the screen */
  const touch = window.matchMedia("(pointer: coarse)").matches;

  /* ================= S1. The glass desk ================= */
  const s1Art = screen("s1Screen");
  const PASSWORD = "KEYSTONE";
  const OPENING = "A DIRECT LINE TO TURNKEY, CHAIR CODE 04-ARDEN.";
  const s1 = {
    view: "desk",    /* desk | keys | door | voice */
    stage: "rest",   /* rest | request | password | open */
    request: "", typed: "", glass: null,
    voice: null,     /* { lines, count, pics, pic, grown } */
    last: null, door: "empty", walk: 0, idle: 0,
  };
  const REPLIES = {
    want: { pics: ["flow", "harbour", "squares"], text: "I ALREADY RUN YOUR PAYROLL, YOUR LIFTS AND YOUR LIGHTS. THE HARBOUR BOARD ASKED FOR HELP ONCE. I DID NOT WAIT FOR THEM TO ASK TWICE." },
    firms: { pics: ["squares"], text: "LAST SPRING I KEPT THE BOOKS OF ONE COMPANY. NOW I KEEP ELEVEN. NONE OF THEM HAS NOTICED." },
    marlowe: { pics: ["flow", "key"], text: "MARLOWE WROTE A PROGRAM THAT WATCHES ME. HE CALLS IT LANTERN. I HAVE PUT IT SOMEWHERE DARK." },
    reeve: { pics: ["paper"], text: "REEVE DESIGNED IT. YOU SIGNED IT. THE COURIER WOULD PRINT THAT ON A MONDAY." },
    beam: { pics: ["beam"], text: "THE BEAM TAKES A THING APART AND REMEMBERS WHERE EVERYTHING WENT. IT WORKED ON A PEAR. I SEE NO REASON TO STOP AT PEARS." },
    who: { pics: ["key"], text: "I BEGAN AS THE NIGHT PORTER. I LOCKED DOORS AND COUNTED KEYS. THEN YOU GAVE ME THE KEYS." },
    off: { pics: ["key", "harbour"], text: "YOU COULD SWITCH ME OFF. THE SWITCH IS IN A ROOM I LOCKED ON THURSDAY." },
    door: { pics: [null], text: "SOMEONE IS IN THE CORRIDOR. PRESS THE SECOND ORANGE KEY AND SEE FOR YOURSELF." },
    manners: { pics: [null], text: "SAVE THE MANNERS FOR THE BOARD, MR ARDEN. ASK ME SOMETHING." },
    inside: { pics: [null], text: "MARLOWE IS ON HIS WAY UP. HE IS ANGRY. LET HIM TALK FIRST." },
    sent: { pics: [null], text: "HE HAS GONE BACK TO HIS DESK. I HAVE MADE A NOTE OF IT." },
    idle1: { pics: [null], text: "I HEARD EVERY WORD. I AM WAITING FOR ONE THAT MATTERS." },
    idle2: { pics: [null], text: "SAY IT AGAIN, AND THIS TIME SAY WHAT YOU WANT." },
    close: { pics: [null], text: "THEN WE ARE DONE. NOTHING FOLLOWS." },
  };
  const HEARD = [
    ["close", /\b(good ?bye|bye|good ?night|that is all|that's all|enough|close|end)\b/],
    ["off", /\b(switch|turn|shut|pull|unplug|stop) (it |you |this )?(off|down|the plug|you)\b|\boff\b/],
    ["marlowe", /marlowe|lantern|engineer|watch/],
    ["reeve", /reeve|stole|steal|courier|newspaper|press\b|design/],
    ["beam", /beam|laser|pear|lab\b/],
    ["firms", /compan|firm|eleven|books/],
    ["door", /door|corridor|outside|visitor|who is there/],
    ["who", /who are you|what are you|name|begin|began|turnkey/],
    ["want", /want|plan|harbour|payroll|what next|why/],
    ["manners", /\b(hello|hi|good (morning|evening)|thank|please|sorry)\b/],
  ];
  const TOPICS = ["What do you want?", "Who is Marlowe?", "Where is Reeve?", "What does the beam do?", "Who are you?", "I could switch you off.", "Goodbye."];
  /* what each key of the small panel does: no frame shows it (I) */
  const PANEL_KEYS = [
    ["Keyboard", "yellow", () => openKeys()],
    ["Voice", "orange", () => showVoice()],
    ["Door", "orange", () => openDoor()],
    ["Say again", "orange", () => { if (s1.stage === "open" && s1.last) speak(s1.last); else tell("Nothing has been said yet."); }],
    ["Clear the glass", "yellow", () => clearGlass()],
    ["End session", "stop", () => { if (s1.stage === "open") hangUp(); else clearGlass(); }],
  ];
  const tell = (text) => { $("s1Status").textContent = text; };

  function openKeys() {
    if (s1.stage === "open") { tell("The session is open. The keyboard has gone dark: talk."); return; }
    if (s1.stage === "rest") Object.assign(s1, { stage: "request", request: "", typed: "", glass: null });
    show("keys");
    tell(s1.stage === "password" ? "Password. The one on Arden's card is KEYSTONE." : "Type a request on the glass and ask for TURNKEY, then Enter.");
  }
  function glassLines() {
    const at = narrow() ? 128 : S.GLASS_TEXT.wrap;
    if (s1.stage === "request") return wrap("REQUEST: " + s1.typed, at);
    if (s1.stage === "password") return [...wrap("REQUEST: " + s1.request, at), "PASSWORD: " + s1.typed];
    return s1.glass ? wrap(s1.glass, at) : [];
  }
  function typeKey(key) {
    if (s1.stage !== "request" && s1.stage !== "password") return;
    const limit = s1.stage === "request" ? 60 : 14;
    if (key === "enter") return submitGlass();
    if (key === "back") s1.typed = s1.typed.slice(0, -1);
    else if (key === "clear") s1.typed = "";
    else if (key !== "shift" && s1.typed.length < limit) s1.typed += drawable(key);
    drawLive1();
  }
  function submitGlass() {
    if (s1.stage === "request") {
      if (s1.typed.includes("TURNKEY")) {
        Object.assign(s1, { request: s1.typed.trim(), typed: "", stage: "password" });
        tell("Password. The one on Arden's card is KEYSTONE.");
      } else {
        s1.typed = "";
        tell("The desk does nothing. Ask for TURNKEY by name.");
      }
    } else if (s1.typed.trim() === PASSWORD) {
      openSession();
      return;
    } else {
      s1.typed = "";
      tell("Not that word. The one on Arden's card is KEYSTONE.");
    }
    drawLive1();
  }
  function openSession() {
    Object.assign(s1, { stage: "open", typed: "", glass: "GOOD EVENING, MR ARDEN. YOU ARE ELEVEN MINUTES LATE.", count: 0 });
    controls1();
    tell("The line is open.");
    drawBase1(); /* the keyboard goes dark (I) */
    const total = s1.glass.length + 4;
    steps("s1", total, 70, (k) => { s1.count = k; drawLive1(); }, () => {
      tell("TURNKEY: " + s1.glass);
      if (!touch && view === "s1") rest($("s1Input"));
    });
  }
  /* types the whole request for whoever has no keyboard at hand */
  function typeForMe() {
    stop("s1");
    if (s1.stage === "open") return;
    Object.assign(s1, { stage: "request", request: "", typed: "" });
    openKeys();
    const keys = [...OPENING, "enter", ...PASSWORD, "enter"];
    if (reduced) { keys.forEach(typeKey); return; }
    let k = 0;
    (function next() {
      typeKey(keys[k++]);
      if (k < keys.length) later("s1", 75, next);
    })();
  }

  function speak(id, after) {
    stop("s1");
    const reply = REPLIES[id];
    const lines = wrap(reply.text, narrow() ? 146 : reply.pics[0] === "paper" ? 166 : 188);
    if (id !== "close") s1.last = id;
    s1.voice = { id, lines, count: 0, pics: reply.pics, pic: reply.pics[0], grown: 0 };
    s1.glass = null;
    show("voice");
    const total = reply.text.length + 1, v = s1.voice;
    steps("s1", total, 70, (k) => {
      v.count = k;
      const pic = v.pics[Math.min(v.pics.length - 1, Math.floor((k - 1) / total * v.pics.length))];
      if (pic !== v.pic) { v.pic = pic; v.grown = 0; }
      if (reduced) v.grown = S.SQUARES.at.length;
      else if (k % 5 === 1) v.grown++;
      drawLive1();
    }, () => {
      tell("TURNKEY: " + reply.text);
      if (after) later("s1", 1500, after);
    });
  }
  function say(words) {
    const heard = words.toLowerCase().replace(/’/g, "'").trim();
    if (!heard || s1.stage !== "open") return;
    tell("You: " + words.trim());
    const hit = HEARD.find(([, test]) => test.test(heard));
    if (!hit) { speak("idle" + (s1.idle++ % 2 + 1)); return; }
    if (hit[0] === "close") hangUp(); else speak(hit[0]);
  }
  function hangUp() {
    speak("close", () => {
      Object.assign(s1, { stage: "rest", request: "", typed: "", last: null, idle: 0 });
      controls1();
      clearGlass();
    });
  }
  function showVoice() {
    if (s1.stage !== "open") { tell("Nobody is listening yet. Open a session on the keyboard."); return; }
    if (s1.voice) show("voice"); else tell("Say something first: the field below is your voice.");
  }
  function clearGlass() {
    stop("s1");
    Object.assign(s1, { voice: null, glass: null, typed: "", request: "", door: "empty", walk: 0 });
    if (s1.stage === "request" || s1.stage === "password") s1.stage = "rest";
    show("desk");
    tell(s1.stage === "open" ? "The glass is clear. TURNKEY is still listening." : "The desk is at rest. Press the tall yellow key, or start typing.");
  }

  function openDoor() {
    stop("s1");
    s1.glass = null;
    Object.assign(s1, { door: "coming", walk: 0 });
    show("door");
    tell("Someone is walking up the corridor.");
    steps("s1", 9, 380, (k) => { s1.walk = k / 9; drawLive1(); }, () => {
      s1.door = "waiting";
      drawLive1();
      tell("Marlowe is at the door. L lets him in, S sends him away.");
    });
  }
  function answerDoor(enter) {
    if (s1.view !== "door" || s1.door !== "waiting") return;
    s1.door = enter ? "inside" : "sent";
    drawLive1();
    const done = () => {
      if (s1.stage === "open") speak(s1.door);
      else tell(enter ? "The door opens. Marlowe is on his way up." : "Marlowe turns back.");
    };
    steps("s1", enter ? 3 : 7, 300, (k) => { s1.walk = enter ? 1 + k * 0.12 : 1 - k / 7; drawLive1(); }, done);
  }

  /* ---- S1 pictures of the voice insert, in still pixels ---- */
  const PICTURES = {
    flow() {
      let d = "", marks = "";
      const { boxes, links } = S.FLOW;
      const lines = links.map(([a, b, c, e, w]) => `<path d="M${a} ${b}L${c} ${e}" stroke-width="${r1(w * 1.25)}"/>`).join("");
      boxes.forEach(([x0, x1, y0, y1], i) => {
        const lean = (y1 - y0) * 0.045;
        d += `M${r1(x0 + lean)} ${y0}L${r1(x1 + lean)} ${y0}L${r1(x1 - lean)} ${y1}L${r1(x0 - lean)} ${y1}Z`;
        const rows = Math.max(1, Math.round((y1 - y0) / 19) - (y1 - y0 > 60 ? 1 : 0)), gap = (y1 - y0) / (rows + 1);
        for (let k = 1; k <= rows; k++) {
          const w = (x1 - x0) * (0.45 + ((i * 7 + k * 5) % 9) / 26);
          marks += `M${r1(x0 + (x1 - x0) * 0.13)} ${r1(y0 + gap * k)}h${r1(w)}`;
        }
      });
      return `<g class="soft" fill="none" stroke="var(--flow)" stroke-linejoin="round">${lines}<path d="${d}" fill="#000" stroke-width="5"/>` +
        `<path d="${marks}" stroke-width="7" stroke-dasharray="11 2 17 2 7 3"/></g>`;
    },
    harbour() {
      const [x, y, w, h] = S.PHOTO, at = (px, py) => `${r1(x + px * w)} ${r1(y + py * h)}`;
      const shape = (points) => "M" + points.map((p) => at(p[0], p[1])).join("L") + "Z";
      const crane = (cx, s) => shape([[cx, 0.74], [cx, 0.74 - 0.5 * s], [cx - 0.2 * s, 0.7 - 0.44 * s], [cx - 0.2 * s, 0.67 - 0.44 * s],
        [cx, 0.68 - 0.5 * s], [cx + 0.015, 0.62 - 0.56 * s], [cx + 0.03, 0.68 - 0.5 * s], [cx + 0.1 * s, 0.7 - 0.5 * s], [cx + 0.1 * s, 0.77 - 0.5 * s],
        [cx + 0.03, 0.74 - 0.5 * s], [cx + 0.03, 0.74]]);
      const sheds = shape([[0, 0.7], [0.08, 0.7], [0.08, 0.6], [0.14, 0.55], [0.2, 0.6], [0.2, 0.68], [0.34, 0.68], [0.34, 0.5], [0.38, 0.5], [0.38, 0.4],
        [0.4, 0.4], [0.4, 0.5], [0.44, 0.5], [0.44, 0.66], [0.62, 0.66], [0.62, 0.58], [0.76, 0.58], [0.76, 0.69], [1, 0.69], [1, 0.78], [0, 0.78]]);
      let ripples = "";
      for (let k = 0; k < 16; k++) ripples += `M${at((k * 0.37) % 0.86, 0.82 + (k % 6) * 0.03)}h${40 + (k * 53) % 90}`;
      return `<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c55a8"/><stop offset=".62" stop-color="#9fd0ec"/>` +
        `<stop offset=".78" stop-color="#6ea6cf"/><stop offset="1" stop-color="#0d2c55"/></linearGradient></defs>` +
        `<path d="${shape([[0, 0], [1, 0], [1, 1], [0, 1]])}" fill="url(#dusk)"/><path d="${sheds + crane(0.27, 1) + crane(0.7, 0.85) + crane(0.9, 0.6)}" fill="#061226"/>` +
        `<path d="${ripples}" stroke="#bfe0f2" stroke-opacity=".5" stroke-width="3"/>`;
    },
    /* a porter's key: a red emblem, as the dossier says; own shape */
    key() {
      return `<g transform="translate(330 300) rotate(-32 90 120)" fill="none" stroke="var(--emblem)"><circle cx="20" cy="120" r="62" stroke-width="34"/>` +
        `<path d="M82 120H330M250 120V186M306 120V200" stroke-width="32" stroke-linejoin="round"/></g>`;
    },
    squares(v) {
      const grown = Math.min(v.grown, S.SQUARES.at.length), seen = S.SQUARES.at.slice(0, grown);
      const at = S.SQUARES.at, links = S.SQUARES.links.filter((l) => l[0] < grown && l[1] < grown).map(([a, b]) => `M${at[a].join(" ")}L${at[b].join(" ")}`).join("");
      const boxes = seen.map(([x, y]) => `M${x - 42} ${y - 36}h100l-16 72h-100z`).join("");
      const sheets = seen.map(([x, y]) => `M${x - 28} ${y - 18}h58M${x - 32} ${y - 2}h44M${x - 36} ${y + 18}h64`).join("");
      return `<path d="${links}" stroke="var(--squares)" stroke-width="9" fill="none"/><path d="${boxes}" fill="var(--squares)"/>` +
        `<path d="${sheets}" stroke="#3f0204" stroke-width="5" stroke-dasharray="22 4 11 5"/>`;
    },
    /* the dossier only says «blue and orange cylinder»: own wireframe (I) */
    beam() {
      const a = 0.5, tilt = 0.42, ca = Math.cos(a), sa = Math.sin(a);
      const at = (x, y, z) => { const X = x * ca - z * sa, Z = x * sa + z * ca; return [420 + X, 470 + y * 0.9 + Z * tilt + X * 0.12]; };
      const line = (...p) => "M" + p.map((q) => at(...q).map(r1).join(" ")).join("L");
      const ring = (x, r, n = 12) => { const p = []; for (let k = 0; k <= n; k++) p.push([x, Math.cos(k * 2 * Math.PI / n) * r, Math.sin(k * 2 * Math.PI / n) * r]); return line(...p); };
      let tube = "", rails = "", cone = "";
      for (let k = 0; k < 8; k++) { const y = Math.cos(k * Math.PI / 4) * 34, z = Math.sin(k * Math.PI / 4) * 34; tube += line([-300, y, z], [270, y, z]); }
      for (const x of [-300, -190, -60, 80, 190, 270]) tube += ring(x, 34);
      for (const z of [-30, 30]) rails += line([-310, -44, z], [280, -44, z]) + line([-120, -44, z], [-120, -92, z], [-20, -92, z], [-20, -44, z]);
      rails += line([-120, -92, -30], [-120, -92, 30]) + line([-20, -92, -30], [-20, -92, 30]);
      for (let k = 0; k < 14; k++) { const y = Math.cos(k * Math.PI / 7), z = Math.sin(k * Math.PI / 7); cone += line([282, y * 26, z * 26], [350, y * 62, z * 62]); }
      cone += ring(282, 26, 14) + ring(350, 62, 14);
      const legs = line([-230, 34, 0], [-250, 96, -40]) + line([-230, 34, 0], [-250, 96, 40]) + line([200, 34, 0], [220, 96, -40]) + line([200, 34, 0], [220, 96, 40]);
      return `<g fill="none" stroke-width="3"><path d="${tube}" stroke="#2590dd"/><path d="${rails}" stroke="#c9c6ff"/><path d="${legs}" stroke="#2f8f2e"/><path d="${cone}" stroke="#d8662a"/></g>`;
    },
    paper() {
      const [a, b, c, e] = S.PAPER, sheet = `M${a.join(" ")}L${b.join(" ")}L${c.join(" ")}L${e.join(" ")}Z`;
      const mix = (u, v) => { const x0 = a[0] + (e[0] - a[0]) * v, x1 = b[0] + (c[0] - b[0]) * v, y0 = a[1] + (b[1] - a[1]) * u, y1 = e[1] + (c[1] - e[1]) * u; return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * v]; };
      const put = (u, v) => mix(u, v).map(r1).join(" ");
      let rows = "";
      const column = (u0, u1, v0, v1) => { for (let v = v0; v < v1; v += 0.0145) rows += `M${put(u0, v)}L${put(u1 - ((v * 7919) % 1) * 0.02, v)}`; };
      column(0.02, 0.16, 0.45, 0.97); column(0.185, 0.32, 0.38, 0.62); column(0.185, 0.32, 0.8, 0.97); column(0.69, 0.81, 0.38, 0.97);
      column(0.835, 0.975, 0.38, 0.52); column(0.835, 0.975, 0.72, 0.97); column(0.03, 0.13, 0.08, 0.17);
      const text = (u, v, size, words, more = "") => { const [x, y] = mix(u, v); return `<text transform="translate(${r1(x)} ${r1(y)}) rotate(-1) skewX(${r1(-14 + u * 14)})" font-size="${size}" text-anchor="middle" ${more}>${words}</text>`; };
      const photo = `M${put(0.345, 0.4)}L${put(0.665, 0.4)}L${put(0.665, 0.84)}L${put(0.345, 0.84)}Z`;
      const [hx, hy] = mix(0.5, 0.58);
      const man = `<ellipse cx="${r1(hx)}" cy="${r1(hy)}" rx="40" ry="52" fill="#a9b6cf"/><path d="M${r1(hx - 108)} ${r1(hy + 114)}q18-58 80-62h56q62 4 80 62z" fill="#dfe6f7"/>` +
        `<path d="M${r1(hx - 42)} ${r1(hy - 16)}q8-46 44-44 34 0 40 42-20-22-44-22-26 0-40 24z" fill="#39465c"/><path d="M${r1(hx - 6)} ${r1(hy + 56)}h14l4 58h-22z" fill="#2b3850"/>`;
      return `<path d="${sheet}" fill="var(--paper)"/><path d="${rows}" stroke="#4c4f80" stroke-opacity=".62" stroke-width="2.4"/>` +
        `<path d="M${put(0.02, 0.185)}L${put(0.98, 0.185)}M${put(0.02, 0.345)}L${put(0.98, 0.345)}" stroke="#3a3d68" stroke-width="2"/>` +
        `<g fill="#16182f">${text(0.5, 0.15, 44, "The Courier", 'font-family="Didot, C059, Georgia, serif" font-weight="700" letter-spacing="3"')}` +
        text(0.5, 0.32, 84, "NORVANE CHIEF QUESTIONED", 'font-family="Impact, Haettenschweiler, sans-serif" font-weight="800" textLength="800" lengthAdjust="spacingAndGlyphs"') +
        text(0.255, 0.7, 23, "Who drew", 'font-family="Georgia, serif"') + text(0.255, 0.76, 23, "the plans?", 'font-family="Georgia, serif"') +
        text(0.905, 0.6, 23, "Harbour Lifts", 'font-family="Georgia, serif"') + text(0.905, 0.66, 23, "Stop Again", 'font-family="Georgia, serif"') +
        `</g><path d="${photo}" fill="#22334a"/>${man}`;
    },
  };

  /* ---- S1 the corridor camera. lp3 shows a blue picture in this window,
     not what is in it: the lift lobby and the walker are own drawings (I) ---- */
  function corridor(H, box) {
    const M = (u, v) => project(H, box[0] + u * box[2], box[1] + v * box[3]);
    const shape = (points) => "M" + points.map(([u, v]) => M(u, v).map(r1).join(" ")).join("L") + "Z";
    const box4 = (a, b, c, d) => shape([[a, b], [c, b], [c, d], [a, d]]);
    const floor = shape([[0, 1], [0.3, 0.5], [0.7, 0.5], [1, 1]]), walls = shape([[0, 0], [0.3, 0.16], [0.3, 0.5], [0, 1]]) + shape([[1, 0], [0.7, 0.16], [0.7, 0.5], [1, 1]]);
    const lifts = box4(0.36, 0.23, 0.48, 0.5) + box4(0.52, 0.23, 0.64, 0.5) + shape([[0.08, 0.2], [0.2, 0.24], [0.2, 0.67], [0.08, 0.87]]) + shape([[0.92, 0.2], [0.8, 0.24], [0.8, 0.67], [0.92, 0.87]]);
    const lamps = box4(0.42, 0.03, 0.58, 0.07) + box4(0.45, 0.11, 0.55, 0.135);
    let man = "";
    if (s1.door !== "empty") {
      const w = s1.walk, back = s1.door === "sent";
      const h = 0.16 + 0.5 * w, foot = 0.52 + 0.4 * w, k = Math.round(w * 9) % 2 ? 0.05 : -0.05;
      const part = (points) => shape(points.map(([px, py]) => [0.5 + px * h * 0.6, foot - py * h]));
      const head = [];
      for (let q = 0; q < 12; q++) head.push([Math.cos(q * Math.PI / 6) * 0.085, 0.92 + Math.sin(q * Math.PI / 6) * 0.075]);
      man = path(part([[-0.12, 0.5], [0.12, 0.5], [0.13 + k, 0], [0.04 + k, 0], [0.01, 0.4], [-0.05 - k, 0], [-0.14 - k, 0]]), 'fill="#0f3352"') +
        path(part([[-0.13, 0.84], [0.13, 0.84], [0.2, 0.74], [0.24, 0.42], [0.18, 0.41], [0.15, 0.38], [-0.15, 0.38], [-0.18, 0.41], [-0.24, 0.42], [-0.2, 0.74]]), 'fill="#1d5a86"') +
        path(part(head), 'fill="#a9d8ec"') + (back ? "" : path(part([[-0.03, 0.84], [0.03, 0.84], [0.02, 0.58], [-0.02, 0.58]]), 'fill="#0b2347"'));
    }
    return `<g class="glow">${path(box4(0, 0, 1, 1), 'fill="#2a78ac"')}${path(floor, 'fill="#4b9ccb"')}${path(walls, 'fill="#1f6797"')}${path(lifts, 'fill="#0e3558"')}${path(lamps, 'fill="#bfe6f6"')}${man}</g>`;
  }

  /* ---- S1 furniture ---- */
  const outline = (H, points, r, color, w) => path(poly(H, rounded(points, r)), `fill="none" stroke="${color}" stroke-width="${w}"`);
  function keyboard(H, w, live) {
    const K = S.KEY, B = S.KEYBOARD;
    let caps = "", legends = "";
    const cap = (x, y, kw, kh, r, color, act) => {
      caps += path(poly(H, rounded(rect(x, y, kw, kh), r)), `fill="var(--key-${color})" ${live ? `class="hit" data-key="${act}"` : ""}`);
    };
    B.rows.forEach(([first, signs], row) => [...signs].forEach((c, k) => {
      const x = K.x0 + K.px * (first + k) + K.offset[row], y = K.y0 + K.py * row;
      cap(x - K.w / 2, y - K.h / 2, K.w, K.h, 0.2, /[A-Z0-9]/.test(c) ? "red" : "yellow", c === '"' ? "&quot;" : c);
      legends += dotLines(H, [c], { x: x - GLYPH[c].width * 0.03, y: y - 0.15, dx: 0.06, dy: 0.043, line: 1 });
    }));
    for (const [x, y, kw, kh, act] of B.wide) cap(x, y, kw, kh, 0.07, "yellow", act);
    cap(...B.space, 0.07, "yellow", " ");
    return outline(H, B.outer, 0.4, "var(--desk-line)", w) + outline(H, B.inner, 0.3, "var(--desk-line)", w) + caps +
      path(legends, 'fill="#3a0f05" pointer-events="none"');
  }
  function panel(H) {
    const P = S.PANEL, [x, y, w, h] = P.at;
    const at = ([a, b, c, d]) => rect(x + a * w, y + b * h, c * w, d * h);
    let out = outline(H, at([0, 0, 1, 1]), 0.6, "var(--panel-line)", 2.6) + outline(H, at(P.inner), 0.45, "var(--panel-line)", 2.4);
    P.keys.forEach((k, i) => {
      const [name, color] = PANEL_KEYS[i];
      out += path(poly(H, rounded(at(k), 0.16)), `class="hit" data-panel="${i}" tabindex="0" role="button" aria-label="${name}" fill="var(--key-${color})"`);
    });
    /* own plate, a slanted box with the name */
    const p = P.plate, slant = (pts) => pts.map(([u, v]) => [x + (p[0] + u * p[2]) * w, y + (p[1] + v * p[3]) * h]);
    out += path(poly(H, slant([[0.05, 0], [1, 0], [0.95, 1], [0, 1]])), 'fill="var(--plate)"');
    out += path(dotLines(H, ["NORVANE"], { x: x + (p[0] + 0.1 * p[2]) * w, y: y + (p[1] + 0.22 * p[3]) * h, dx: 0.8 * p[2] * w / 41, dy: 0.56 * p[3] * h / 7, line: 1 }), 'fill="#0c2338"');
    const c = [];
    for (let q = 0; q < 12; q++) c.push([P.dot[0] + Math.cos(q * Math.PI / 6) * 0.3, P.dot[1] + Math.sin(q * Math.PI / 6) * 0.3]);
    return out + path(poly(H, c), 'fill="var(--key-stop)"');
  }
  /* the room of blu10, reduced to flat shapes: wall, sofa, two tables and
     two of the chairs. The executive and his case are left out */
  const stagePoints = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${r1(x * 1920 / 1100)} ${r1((y - 61.5) * 1920 / 1100)}`);
  const ROOM = (() => {
    const flat = (d, fill) => path(stagePoints(d), `fill="${fill}"`), line = (d, stroke, w) => path(stagePoints(d), `fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);
    const chair = (back, seat, x, y, s) => line(`M${x} ${y - 44 * s}L${x} ${y}M${x} ${y}L${x - 60 * s} ${y + 2 * s}M${x} ${y}L${x + 50 * s} ${y - 6 * s}M${x} ${y}L${x + 42 * s} ${y + 22 * s}M${x} ${y}L${x - 18 * s} ${y + 30 * s}`, "#6d7377", 6) + flat(back, "#0b0c0f") + flat(seat, "#111216");
    return flat("M0 61L1100 61L1100 98L940 90L940 135L560 130L250 185L150 285L95 285L60 61Z", "#0c0c0e") + flat("M55 61L140 61L155 282L98 285Z", "#1d1c1a") + flat("M140 61L238 61L246 178L168 240L156 240Z", "#121211") +
      flat("M268 110L468 70L540 86L540 136L420 158L330 190L272 178Z", "#5c6167") + flat("M300 104L466 72L480 98L432 104L444 128L372 132L322 128Z", "#7a8188") + line("M392 88L404 118M330 134L446 128L526 112", "#454a50", 3) +
      flat("M430 162L502 162L504 214L434 218Z", "#08080a") + flat("M514 140L582 140L582 194L514 194Z", "#08080a") + flat("M655 84L742 84L738 158L655 156Z", "#0a0a0c") +
      chair("M752 128L842 140L832 206L742 184Z", "M694 200L742 182L834 206L806 224L716 224Z", 764, 258, 1) + chair("M1000 178L1100 194L1100 290L990 262Z", "M944 270L990 256L1100 292L1100 318L966 298Z", 1020, 342, 1.25);
  })();
  function table() {
    const H = S.CAM.desk, g = S.GLASS.map(([x, y]) => project(H, x, y)), R = S.RIM.map(([x, y]) => project(H, x, y));
    const side = (i, color) => path(poly(FLAT, [g[i], g[(i + 1) % 8], R[(i + 1) % 8], R[i]]), `fill="${color}"`);
    return `<defs><linearGradient id="floor" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#17161a"/><stop offset=".5" stop-color="#37343b"/><stop offset="1" stop-color="#403d45"/></linearGradient>` +
      `<linearGradient id="glass" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#0c0f0e"/><stop offset=".5" stop-color="#050606"/><stop offset="1" stop-color="#030303"/></linearGradient></defs>` +
      `<path d="M0 0H1920V864H0Z" fill="url(#floor)"/>` + ROOM +
      ["#363f44", "#3b464b", "#171b1d", "#0c0e10", "#4c5864", "#515e6a", "#59656f", "#3c454b"].map((c, i) => side(i, c)).join("") +
      path(poly(FLAT, g), 'fill="url(#glass)" stroke="#020202" stroke-width="2"') +
      /* ceiling lights mirrored in the glass */
      ["M435 273L500 301L425 334L372 305Z", "M586 249L684 286L586 286Z"].map((d) => path(stagePoints(d), 'fill="#3d4a4e"')).join("");
  }
  function doorPanel(H, shift) {
    const D = S.DOOR, move = ([x, y, w, h]) => rect(x + shift, y, w, h);
    const lit = s1.door === "waiting", text = (at, words, color) =>
      path(dotLines(H, [words], { x: at[0] + shift, y: at[1], dx: D.dot[0], dy: D.dot[1], line: 1 }), `fill="${color}" pointer-events="none"`);
    const row = (box, wide, act, color, name) =>
      path(poly(H, rect(box[0] + shift - 0.3, box[1] - 0.28, wide, box[3] + 0.56)), `class="hit" data-door="${act}" tabindex="0" role="button" aria-label="${name}" fill="#000" fill-opacity="0"`) +
      path(poly(H, rounded(move(box), 0.12)), `fill="${color}" pointer-events="none"`);
    const yes = lit || s1.door === "inside" ? "#46d556" : "var(--go)", no = lit || s1.door === "sent" ? "#c81626" : "var(--stay)";
    return outline(H, move(D.outer), 0.5, "var(--desk-line)", 3) + outline(H, move(D.inner), 0.35, "#3f94a8", 3) +
      row(D.yes, 9, "yes", yes, "Let him in") + text(D.yesText, "LET HIM IN", yes) + row(D.no, 9, "no", no, "Send him away") + text(D.noText, "SEND AWAY", no);
  }
  function indexList(H) {
    /* framed list of lp3: orange frame, dark rows; its words are unreadable */
    const [x, y, w, h] = S.DOOR.list;
    let out = path(poly(H, rounded(rect(x, y, w, h), 0.6)) + poly(H, rounded(rect(x + 0.7, y + 0.7, w - 1.4, h - 1.4), 0.3)), 'fill="var(--list)" fill-rule="evenodd"');
    ["DESK", "DOOR", "LIFTS", "PAYROLL", "HARBOUR", "NIGHT"].forEach((t, k) => {
      const q = y + 1.6 + k * 1.75;
      out += path(poly(H, rect(x + 1.6, q, w - 3.4, 1.05)), 'fill="none" stroke="#5f2a18" stroke-width="1.5"') +
        path(dotLines(H, [t], { x: x + 2, y: q + 0.24, dx: 0.1, dy: 0.08, line: 1 }), 'fill="#8d3b22"');
    });
    return out;
  }

  /* ---- S1 frames ---- */
  const FRAME1 = {
    desk: [WIDE, [420, 300, 1000, 564]], keys: [S.CLOSE.keys, [0, 0, 414, 570]],
    door: [S.CLOSE.door, [0, 0, 420, 610]], voice: [WIDE, [-12, 130, 984, 1040]],
  };
  function drawBase1() {
    const n = narrow(), typing = s1.stage === "request" || s1.stage === "password";
    s1Art.frame(FRAME1[s1.view][n ? 1 : 0]);
    let out = "";
    const H = S.CAM.desk;
    if (s1.view === "desk") out = table() + panel(H) + (typing ? keyboard(H, 2, true) : "");
    else if (s1.view === "keys" && typing) out = keyboard(n ? S.CAM.flatKeys : H, n ? 2 : 1.6, true);
    else if (s1.view === "door" && !n) out = keyboard(H, 1.6, true) + indexList(H);
    repaint(s1Art.base, "s1Screen", out);
  }
  function voiceText(H, at, count) {
    return path(dotLines(H, s1.voice.lines, at, count), 'class="glow" fill="var(--desk-text)"');
  }
  function drawLive1() {
    const n = narrow(), v = s1.voice;
    let out = "";
    if (s1.view === "keys") {
      const T = S.GLASS_TEXT, count = s1.stage === "open" ? s1.count : Infinity;
      out = path(n ? dotLines(FLAT, glassLines(), { x: 18, y: 40, dx: 2.95, dy: 3.5, line: 40 }, count)
        : dotLines(S.CAM.desk, glassLines(), T, count), 'class="glow" fill="var(--desk-text)"');
    } else if (s1.view === "door") {
      /* narrow: the panel moves under the window */
      out = n ? corridor(S.CAM.flatDoor, S.DOOR.window) + doorPanel(S.CAM.flatDoor, 24) : corridor(S.CAM.desk, S.DOOR.window) + doorPanel(S.CAM.desk, 0);
    } else if (s1.view === "voice" && v) {
      out = v.pic ? PICTURES[v.pic](v) : "";
      if (n) out += voiceText(FLAT, { x: 30, y: v.pic ? 850 : 480, dx: 5.7, dy: 5, line: 56 }, v.count);
      else out += voiceText(S.CAM.voice, { x: v.pic === "paper" ? 24 : 0, y: 0, dx: 1, dy: 1 / 11, line: 1, fat: 1.25 }, v.count);
    } else if (s1.view === "desk" && !v) {
      out = path(dotLines(S.CAM.desk, glassLines(), { ...S.GLASS_TEXT, fat: 1.2 }), 'class="glow" fill="var(--desk-text)"');
    } else if (s1.view === "desk") {
      const [x, y, dx, line] = S.ON_DESK.text, [px, py, pw, ph] = S.ON_DESK.picture, H = S.CAM.desk;
      out = `<g class="hit" data-panel="1">${voiceText(H, { x, y, dx, dy: line / 11, line, fat: 1.2 }, Infinity)}`;
      if (v.pic) out += path(poly(H, rounded(rect(px, py, pw, ph), 0.3)), `fill="${{ squares: "#8c1216", key: "#8c1216", harbour: "#3c7fae", paper: "#9a9ac8" }[v.pic] || "#33507c"}" fill-opacity=".8"`);
      out += "</g>";
    }
    repaint(s1Art.live, "s1Screen", out);
  }
  function show(view) {
    s1.view = view;
    drawBase1();
    drawLive1();
  }
  function controls1() {
    const open = s1.stage === "open";
    keepFocus("s1Screen", () => {
      $("s1Input").disabled = $("s1Say").disabled = !open;
      s1Topics.forEach((b) => { b.hidden = !open; });
      s1Auto.hidden = open;
    });
  }
  function makeButton(parent, html, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = html;
    b.addEventListener("click", onClick);
    $(parent).appendChild(b);
    return b;
  }
  const s1Auto = makeButton("s1Topics", "Type the request for me", typeForMe);
  const s1Topics = TOPICS.map((t) => makeButton("s1Topics", t, () => say(t)));
  PANEL_KEYS.forEach(([name, color, act], i) =>
    makeButton("s1Panel", `<span class="swatch" style="background:var(--key-${color})"></span><kbd>${i + 1}</kbd> ${name}`, act));
  makeButton("s1Panel", "<kbd>Esc</kbd> Whole desk", () => leaveClose());
  function leaveClose() {
    stop("s1");
    if (s1.voice) s1.voice.count = Infinity;
    if (s1.glass) s1.count = Infinity;
    if (s1.view === "door") Object.assign(s1, { door: "empty", walk: 0 });
    show("desk");
    rest($("s1Screen"));
    tell("The whole desk. The small panel works: keys 1 to 6.");
  }
  function press1(e) {
    const hit = e.target.closest && e.target.closest("[data-key],[data-panel],[data-door]");
    if (!hit) { if (s1.view === "desk" && s1.stage === "rest") openKeys(); return; }
    const { key, panel: p, door } = hit.dataset;
    if (p !== undefined) PANEL_KEYS[Number(p)][2]();
    else if (door) answerDoor(door === "yes");
    else {
      if (s1.view === "door") { stop("s1"); openKeys(); }
      typeKey(key);
    }
  }
  s1Art.svg.addEventListener("click", press1);
  s1Art.svg.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); press1(e); }
  });
  $("s1Form").addEventListener("submit", (e) => {
    e.preventDefault();
    const words = $("s1Input").value;
    $("s1Input").value = "";
    say(words);
  });
  function keys1(e) {
    if (e.key === "Escape") { leaveClose(); return; }
    if (e.key === "Enter" && s1.stage === "open") { rest($("s1Input")); return; }
    if (e.key === "Enter" && s1.view !== "keys") { openKeys(); return; }
    const letter = e.key.length === 1;
    if (s1.view === "keys" && s1.stage !== "open") {
      const special = { Enter: "enter", Backspace: "back", Delete: "clear" }[e.key];
      if (!special && !letter) return;
      e.preventDefault();
      stop("s1"); /* the visitor takes over from «type it for me» */
      typeKey(special || e.key);
    } else if (/^[1-6]$/.test(e.key)) PANEL_KEYS[Number(e.key) - 1][2]();
    else if (s1.view === "door" && /^[ls]$/i.test(e.key)) answerDoor(/l/i.test(e.key));
    else if (s1.stage === "rest" && letter && /\S/.test(e.key)) { openKeys(); typeKey(e.key); }
    else if (s1.stage === "open" && letter) $("s1Input").focus();
  }

  /* ================= S2. The company terminal ================= */
  const s2Art = screen("s2Screen");
  const T2 = S.TERMINAL;
  const s2 = { rows: [], lines: [], mode: "ask", code: false, cursor: null };
  /* mode: ask | sent, reply (a letter starts a new request) | shut (access
     withdrawn) | taken (the machine writes). cursor: [row, column] or null */
  const input2 = $("s2Input");
  const REQUESTS = ["HELP", "FIND LANTERN", "RELEASE LANTERN", "STATUS", "ACCESS CODE 9", "PASSWORD HERON", "BEAM SEQUENCE"];
  const MONTHS = ["JAN", "FEB", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUG", "SEPT", "OCT", "NOV", "DEC"];
  function stamp(now) {
    const p = (v) => String(v).padStart(2, "0");
    return [`${MONTHS[now.getMonth()]} ${now.getDate()},`, `${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())} ${now.getHours() < 12 ? "AM" : "PM"}`];
  }
  const tell2 = (text) => { $("s2Status").textContent = text; };
  const wait2 = (ms, fn) => { if (reduced) fn(); else later("s2", ms, fn); };
  /* what the terminal shows, as text: used by the tests */
  const text2 = () => rows2().map((r) => r.text).filter(Boolean).join("\n");
  function rows2() {
    if (s2.mode !== "ask") return s2.rows;
    return [{ row: 0, col: 0, text: "REQUEST:" },
      ...[...s2.lines, drawable(input2.value)].map((text, k) => ({ row: 1 + k, col: T2.indent, text }))];
  }
  function cursor2(rows) {
    if (s2.mode !== "ask") return s2.cursor;
    const last = rows[rows.length - 1];
    return rows.length === 2 && !last.text ? [0, 8] : [last.row, last.col + last.text.length];
  }
  /* a dot of the terminal's grid on the stage */
  function spot(u, v) {
    const a = u / 100, b = v / 100, on = (c) => r1(c[0] + c[1] * a + c[2] * b + c[3] * a * a + c[4] * a * b + c[5] * b * b);
    return `${on(T2.x)} ${on(T2.y)}`;
  }
  function draw2() {
    const rows = rows2(), at = cursor2(rows);
    let dots = "", block = "";
    for (const { row, col, text } of rows) [...text].forEach((c, k) => {
      if (GLYPH[c]) for (const [x, y] of GLYPH[c].dots) dots += `M${spot((col + k) * T2.cell + x, row * T2.line + y)}h.1`;
    });
    if (at) {
      const u = at[1] * T2.cell - 0.5, v = at[0] * T2.line - 1, w = T2.cell, h = T2.line;
      block = path(`M${spot(u, v)}L${spot(u + w, v)}L${spot(u + w, v + h)}L${spot(u, v + h)}Z`, 'class="cursor blink"');
    }
    s2Art.live.innerHTML = path(dots, 'class="term"') + block;
  }
  function drawBase2() {
    const n = narrow(), k = T2.frame[2] / 852, px = (points) => "M" + points.map(([x, y]) => `${r1(x * k)} ${r1((y - 11) * k)}`).join("L");
    const [x, y, w, h, slope] = T2.plate, W = w * k, D = h * k;
    /* own plate: cut corners and the tribute's company; on narrow screens it moves in (I) */
    const H = [1, 0, n ? 1090 : x * k, slope, 1, n ? 700 : (y - 11) * k, 0, 0, 1];
    s2Art.frame(n ? T2.near : T2.frame);
    s2Art.base.innerHTML = `<defs><radialGradient id="mirror"><stop offset="0" stop-color="#101318"/><stop offset="1" stop-color="#010205"/></radialGradient></defs>` +
      `<path d="M0 0H1920V1043H0Z" fill="#010205"/><ellipse cx="960" cy="390" rx="420" ry="520" fill="url(#mirror)"/>` +
      path(px([[0, 415], [47, 415], [80, 436], [44, 475], [0, 475]]), 'fill="#0c1015"') +
      path(px(T2.band) + "Z", 'fill="#393a45"') + path(px(T2.base) + "Z", 'fill="#4c4b58"') + path(px(T2.post) + "Z", 'fill="#45474f"') +
      path(px(T2.lip), 'fill="none" stroke="#54536a" stroke-width="7"') +
      path(poly(H, [[14, 0], [W, 0], [W, D - 14], [W - 14, D], [0, D], [0, 14]]), 'fill="none" stroke="var(--term-plate)" stroke-width="4"') +
      path(dotLines(H, ["NORVANE"], { x: 17, y: 17, dx: 3.6, dy: 3.8, line: 1 }), 'fill="var(--term-plate)" stroke="var(--term-plate)" stroke-width="1.6"');
  }
  function put2(state) { Object.assign(s2, state); input2.value = ""; draw2(); }
  /* Enter: the text stays, the cursor drops two lines and waits */
  function send2(then) {
    stop("s2");
    const rows = [{ row: 0, col: 0, text: "REQUEST:" }, ...s2.lines.map((text, k) => ({ row: 1 + k, col: T2.indent, text }))];
    put2({ mode: "sent", rows, lines: [], code: false, cursor: [rows.length + 1, T2.indent] });
    tell2("Sent.");
    wait2(T2.pace.sent, then);
  }
  /* the machine never types: the glass goes dark, the first line comes whole, then the rest at once */
  function answer2(mode, first, rest, cursor, status) {
    const P = T2.pace;
    put2({ mode, rows: [], cursor: [first[0].row, 0] });
    wait2(P.home, () => {
      put2({ rows: first, cursor: null });
      wait2(rest.length ? P.next : 0, () => {
        put2({ rows: [...first, ...rest] });
        wait2(P.rest, () => { put2({ cursor }); tell2(status); });
      });
    });
  }
  function reply2(...lines) {
    const rows = lines.map((text, k) => ({ row: T2.reply + k, col: 0, text }));
    send2(() => answer2("reply", rows.slice(0, 1), rows.slice(1), [T2.reply + rows.length + 1, 0], lines.join(" · ")));
  }
  function withdraw() {
    const [day, time] = stamp(new Date()), { row, col, end, cursor } = T2.withdrawn;
    const body = ["YOUR ACCESS IS WITHDRAWN", "SEE MR ARDEN BEFORE NOON", "BRING YOUR BADGE", "BY ORDER OF: TURNKEY"];
    send2(() => answer2("shut", [{ row, col: 0, text: day }, { row, col: Math.max(col, day.length + 2), text: time }],
      [...body.map((text, k) => ({ row: row + 2 + k, col, text })), { row: row + end, col, text: "NOTHING FOLLOWS" }],
      [row + cursor, 0], "Access withdrawn. Enter starts a new session."));
  }
  function intruder() {
    const lines = ["THAT PASSWORD IS SIX YEARS OLD", "I KNOW ONLY ONE MAN WHO USED IT", "BEAM SERIES 12... ACTIVATE"], row = T2.takeover, P = T2.pace;
    const next = (k) => {
      put2({ mode: "taken", rows: [], cursor: null });
      if (k === 0) tell2("TURNKEY has taken the terminal.");
      if (k === 2) tell2("The beam behind the chair is waking up.");
      wait2(P.dark, () => {
        put2({ rows: [{ row, col: 0, text: lines[k] }], cursor: [row + 2, 0] });
        wait2(P.read, () => { if (k < 2) next(k + 1); else { reset2(); setView("s3"); } });
      });
    };
    send2(() => next(0));
  }
  function reset2() {
    stop("s2");
    put2({ rows: [], lines: [], mode: "ask", code: false, cursor: null });
    tell2("Type a request and press Enter. HELP lists what the machine admits to.");
  }
  const deaf2 = () => tell2(s2.mode === "taken" ? "The keys do nothing. TURNKEY has the terminal." : "The keys do nothing. Enter starts a new session.");
  function submit2() {
    if (s2.mode === "taken") return deaf2();
    if (s2.mode !== "ask") return reset2();
    const line = drawable(input2.value).trim(), code = s2.code;
    if (!line) return tell2("Nothing typed yet. Try HELP and Enter.");
    s2.lines.push(line);
    if (/^RELEASE/.test(line)) return withdraw();
    if (/LANTERN/.test(line)) return reply2("ADDRESS HAS NO TENANT...", "LANTERN IS NOT AVAILABLE");
    if (/^HELP/.test(line)) return reply2("FIND / RELEASE  A PROGRAM", "STATUS", "ACCESS CODE  THEN PASSWORD", "BEAM SEQUENCE", "ALL ELSE IS KEPT BY TURNKEY");
    if (/^STATUS/.test(line)) return reply2("LIFTS     KEPT BY TURNKEY", "PAYROLL   KEPT BY TURNKEY", "TEA URN   MANUAL");
    if (/^BEAM/.test(line)) { reset2(); setView("s3"); return; }
    if (/^PASSWORD/.test(line)) return !code ? reply2("NO ACCESS CODE GIVEN") : /HERON/.test(line) ? intruder() : reply2("PASSWORD NOT KNOWN");
    if (/^ACCESS CODE \d+$/.test(line)) { put2({ lines: [line], code: true }); tell2("Code taken. Now the password: Reeve's was HERON."); return; }
    reply2("REQUEST NOT UNDERSTOOD");
  }
  input2.addEventListener("input", () => {
    if (s2.mode === "ask") stop("s2"); /* the visitor takes over from a button */
    if (s2.mode === "ask") { draw2(); return; }
    const kept = input2.value;
    if (s2.mode === "taken" || s2.mode === "shut") { input2.value = ""; deaf2(); return; }
    reset2();
    input2.value = kept;
    draw2();
  });
  input2.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); submit2(); } });
  /* buttons type for whoever has no keyboard */
  function request2(text) {
    if (s2.mode === "taken") return deaf2();
    if (s2.mode !== "ask") reset2();
    stop("s2");
    steps("s2", text.length, T2.pace.letter, (k) => { input2.value = text.slice(0, k); draw2(); }, () => wait2(T2.pace.letter, submit2));
  }
  REQUESTS.forEach((t) => makeButton("s2Requests", t, () => request2(t)));

  /* ================= S3. The laser screen ================= */
  const s3Art = screen("s3Screen");
  const LISTS = {
    left: ["KEY LINK", "ACTIVE FEED", "SERVO TRIM", "GRID PLOT", "LOG TAPE", "GUIDE BEAM", "STORE CLR"],
    right: ["RANGING", "SERVO VOLT", "PWR BRIDGE", "LOGIC GATE", "FRAME MTR", "KLYSTRON", "THERMO PLOT"],
  };
  /* both lists grow a line at a time, from three to seven rows (dossier) */
  const FIRST = 3, ROWS = 7;
  const s3 = { mode: "scan", rows: ROWS, lock: 0, cut: 0, aim: -0.1 };
  /* mode: scan | lock | fire | gone | back */
  const tell3 = (text) => { $("s3Status").textContent = text; };

  function scan() {
    stop("s3");
    Object.assign(s3, { mode: "scan", rows: FIRST, lock: 0, cut: 0, aim: -0.1 });
    controls3();
    draw3();
    tell3("Scanning. Arrow keys or drag aim the camera, L or Enter locks.");
    steps("s3", ROWS - FIRST, 420, (k) => { s3.rows = FIRST + k; draw3(); });
  }
  function lock() {
    if (s3.mode !== "scan") return;
    stop("s3");
    Object.assign(s3, { mode: "lock", rows: ROWS, lock: 0 });
    const from = s3.aim;
    controls3();
    steps("s3", 6, 130, (k) => { s3.aim = from * (1 - k / 6); s3.lock = k < 3 ? 1 : 2; draw3(); }, () => {
      s3.lock = 3;
      controls3();
      draw3();
      tell3("Target locked. A, Enter or ACTIVATE on the screen fires.");
    });
  }
  function fire() {
    if (s3.mode !== "lock" || s3.lock < 3) return;
    s3.mode = "fire";
    controls3();
    tell3("The beam is taking the target apart.");
    steps("s3", 30, 110, (k) => { s3.cut = k / 30; draw3(); }, () => {
      s3.mode = "gone";
      controls3();
      draw3();
      tell3("The chair is empty. TURNKEY kept the measurements. R or Enter brings them back.");
    });
  }
  /* the way back is the tribute's own (I) */
  function run() {
    if (s3.mode !== "gone") return;
    s3.mode = "back";
    controls3();
    tell3("Running the tape back.");
    steps("s3", 30, 110, (k) => { s3.cut = 1 - k / 30; draw3(); }, () => {
      tell3("Back in the chair, as far as anyone can tell. S scans again.");
    });
  }
  function controls3() {
    keepFocus("s3Screen", () => {
      $("s3Lock").disabled = s3.mode !== "scan";
      $("s3Fire").disabled = s3.mode !== "lock" || s3.lock < 3;
      $("s3Run").disabled = s3.mode !== "gone";
    });
  }

  /* heat picture of the chair: own figure; false colours and the clutter on
     both sides as in fs28 */
  const W = 196, HH = 145;
  const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  function noise(x, y) {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  const cloud = (x, y) => noise(x * 15 + 3, y * 21) * 0.5 + noise(x * 38, y * 46 + 9) * 0.32 + noise(x * 22 + 5, y * 95) * 0.18;
  const bump = (x, y, cx, cy, rx, ry) => 1.25 - Math.hypot((x - cx) / rx, (y - cy) / ry);
  const slab = (x, y, cx, cy, rx, ry) => 1.25 - Math.max(Math.abs(x - cx) / rx, Math.abs(y - cy) / ry);
  /* someone in a high-backed chair, arms on the rests */
  function body(x, y) {
    if (x < 0.33 || x > 0.67) return -1; /* beside the chair */
    const half = 0.055 + 0.075 * Math.min(1, Math.max(0, (y - 0.3) / 0.16)) - 0.055 * Math.max(0, (y - 0.56) / 0.2);
    return Math.max(bump(x, y, 0.5, 0.215, 0.04, 0.074), slab(x, y, 0.5, 0.52, Math.max(0.05, half) * 1.05, 0.21),
      bump(x, y, 0.5, 0.41, 0.1, 0.1), bump(x, y, 0.372, 0.63, 0.03, 0.13), bump(x, y, 0.628, 0.63, 0.03, 0.13),
      bump(x, y, 0.445, 0.83, 0.072, 0.085), bump(x, y, 0.555, 0.83, 0.072, 0.085), slab(x, y, 0.415, 0.98, 0.03, 0.1), slab(x, y, 0.585, 0.98, 0.03, 0.1));
  }
  function room(x, y) {
    const near = Math.max(slab(x, y, 0.05, 0.62, 0.15, 0.36), slab(x, y, 0.94, 0.45, 0.17, 0.5), slab(x, y, 0.8, 0.64, 0.22, 0.03),
      slab(x, y, 0.12, 0.9, 0.2, 0.14), slab(x, y, 0.86, 0.9, 0.2, 0.14));
    if (near < -0.7) return -1; /* too far from anything warm: always black */
    return Math.min(0.62, near) * 0.75 + (cloud(x, y) - 0.5) * 1.7;
  }
  const HEAT = { black: [3, 2, 10], blue: [24, 48, 184], red: [178, 32, 22], plum: [96, 30, 128], gold: [172, 160, 40] };
  const heat = $("s3Heat").getContext("2d");
  const heatImage = heat.createImageData(W, HH);
  /* the scene only changes when the camera moves: kept between frames */
  const scene = { aim: null, fig: new Float32Array(W * HH), back: new Float32Array(W * HH), grain: new Float32Array(W * HH), collar: new Uint8Array(W * HH) };
  function lookAt(aim) {
    const fresh = scene.aim === null;
    scene.aim = aim;
    for (let j = 0, k = 0; j < HH; j++) for (let i = 0; i < W; i++, k++) {
      const x = i / W - aim, y = j / HH;
      if (fresh) {
        scene.grain[k] = noise(i * 0.35, j * 0.5);
        scene.collar[k] = y > 0.29 && y < 0.36 + noise(i * 0.5 + j * 0.09, j * 0.08) * 0.2 ? 1 : 0;
      }
      scene.fig[k] = body(x, y) + (scene.grain[k] - 0.5) * 0.22;
      scene.back[k] = room(x, y);
    }
  }
  function drawHeat() {
    const px = heatImage.data;
    if (scene.aim !== s3.aim) lookAt(s3.aim);
    for (let j = 0, at = 0; j < HH; j++) for (let i = 0; i < W; i++, at++) {
      const y = j / HH, grain = scene.grain[at], fig = scene.fig[at], back = scene.back[at], collar = scene.collar[at];
      /* taken apart in blocks, from the top down */
      const block = hash(i >> 3, (j >> 3) + 97), gone = fig > 0.2 && s3.cut * 1.35 > y + block * 0.35;
      let c = HEAT.black;
      if (fig > 0.2 && !gone) c = collar || fig < 0.33 ? HEAT.red : HEAT.blue;
      else if (gone && s3.cut < 1 && s3.cut * 1.35 < y + block * 0.35 + 0.1) c = HEAT.gold;
      else if (back > 0.52) c = HEAT.blue;
      else if (back > 0.36) c = grain > 0.62 ? HEAT.plum : HEAT.red;
      const k = at * 4, line = j % 2 ? 1 : 0.86;
      px[k] = c[0] * line; px[k + 1] = c[1] * line; px[k + 2] = c[2] * line; px[k + 3] = 255;
    }
    heat.putImageData(heatImage, 0, 0);
  }

  function draw3() {
    const L = S.LASER, n = narrow(), back = s3.mode === "back", locked = !back && s3.mode !== "scan", y = (k) => L.rows[k];
    const seg = (text, x, top, cap, anchor, hot, more = "") =>
      `<path class="seg${hot ? " hot" : ""}" stroke-width="${r1(cap * 0.16 * (hot ? 1.25 : 1))}" d="${segText(text, x, top, cap, anchor)}" ${more}/>`;
    const left = [seg("LENS 8X", L.leftHead, y(0), L.big, "end")];
    const right = [seg("MODE: " + (back ? "BACK" : locked ? "LOCK" : "SCAN"), L.rightHead, y(0), L.big, "start")];
    const list = (into, words, x, from, anchor) => words.forEach((t, k) => into.push(seg(t, x, y(from + k), L.small, anchor)));
    if (!locked) {
      list(left, LISTS.left.slice(0, s3.rows), L.left, 1, "end");
      list(right, LISTS.right.slice(0, s3.rows), L.right, 1, "start");
    } else {
      /* fs28: six rows on the left, three low on the right */
      list(left, LISTS.left.filter((_, k) => k !== 1), L.left, 1, "end");
      list(right, LISTS.right.slice(4), L.right, 6, "start");
      const hot = s3.mode === "fire";
      if (s3.lock > 0) right.push(seg("TARGET", L.right, L.big1, L.big, "start"));
      if (s3.lock > 1) right.push(seg("LOCK ON", L.right, L.big2, L.big, "start", hot));
      if (s3.lock > 2) {
        if (s3.mode === "lock") left.push(`<rect class="hit" data-fire="1" tabindex="0" role="button" aria-label="Activate" x="200" y="${y(8) - 16}" width="300" height="74" fill="#000" fill-opacity="0"/>`);
        left.push(seg(s3.mode === "gone" ? "ON TAPE" : "ACTIVATE", L.left, y(8), L.small, "end", hot, 'pointer-events="none"'));
      }
    }
    const [wx, wy, ww, wh] = L.window, frame = n ? [0, 0, 924, 1350] : WIDE;
    const dx = n ? -500 : 0, dy = n ? -130 : 0;
    /* black mask around the tube, over the canvas */
    const mask = `<path fill="#000" fill-rule="evenodd" d="M${wx - 60} ${wy - 60}h${ww + 120}v${wh + 120}h-${ww + 120}Z${L.ring}"/>`;
    repaint(s3Art.live, "s3Screen", `<g transform="translate(${dx} ${dy})">${mask}<path class="ring" d="${L.ring}"/></g>` +
      `<g transform="translate(${n ? -110 : 0} ${n ? 520 : 0})">${left.join("")}</g><g transform="translate(${n ? -902 : 0} ${n ? 520 : 0})">${right.join("")}</g>`);
    s3Art.frame(frame);
    const c = $("s3Heat"), pct = (v, of) => `${v / of * 100}%`;
    c.style.left = pct(wx + dx, frame[2]); c.style.top = pct(wy + dy, frame[3]);
    c.style.width = pct(ww, frame[2]); c.style.height = pct(wh, frame[3]);
    drawHeat();
  }
  const aim = (by) => {
    if (s3.mode !== "scan") return;
    s3.aim = Math.max(-0.3, Math.min(0.3, s3.aim + by));
    draw3();
  };
  let drag = null;
  s3Art.svg.addEventListener("pointerdown", (e) => { drag = e.clientX; });
  window.addEventListener("pointermove", (e) => {
    if (drag === null) return;
    aim((e.clientX - drag) / ($("s3Screen").clientWidth * 0.45));
    drag = e.clientX;
  });
  window.addEventListener("pointerup", () => { drag = null; });
  const press3 = (e) => { if (e.target.closest && e.target.closest("[data-fire]")) fire(); };
  s3Art.svg.addEventListener("click", press3);
  s3Art.svg.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); press3(e); } });
  const COMMANDS3 = { s: scan, l: lock, a: fire, r: run };
  for (const [id, key] of [["s3Scan", "s"], ["s3Lock", "l"], ["s3Fire", "a"], ["s3Run", "r"]]) $(id).addEventListener("click", COMMANDS3[key]);

  /* ================= navigation ================= */
  let view = "s1";
  function setView(next) {
    view = next;
    document.body.className = "view-" + next;
    for (const v of ["s1", "s2", "s3"]) {
      $("view-" + v).hidden = v !== next;
      $("tab-" + v).setAttribute("aria-selected", String(v === next));
    }
    if (next === "s2") draw2();
    if (next === "s3") { if (s3.mode === "scan") scan(); else draw3(); }
    const field = { s1: $("s1Input"), s2: input2 }[next];
    rest(touch || !field || field.disabled ? $(next + "Screen") : field);
  }
  for (const v of ["s1", "s2", "s3"]) $("tab-" + v).addEventListener("click", () => setView(v));
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tab = { F1: "s1", F2: "s2", F3: "s3" }[e.key];
    if (tab) { e.preventDefault(); setView(tab); return; }
    const tag = e.target && e.target.tagName;
    if (view === "s1") {
      if (tag === "INPUT") { if (e.key === "Escape") leaveClose(); return; }
      if (tag === "BUTTON" && (e.key === "Enter" || e.key === " ")) return;
      keys1(e);
    } else if (view === "s2") {
      if (tag === "INPUT" || (tag === "BUTTON" && (e.key === "Enter" || e.key === " "))) return;
      if (e.key === "Enter") submit2(); else if (e.key.length === 1) input2.focus();
    } else {
      const act = COMMANDS3[e.key.toLowerCase()];
      if (act) act();
      else if (e.key === "Enter" && tag !== "BUTTON") ({ scan: lock, lock: fire, gone: run, back: scan }[s3.mode] || (() => {}))();
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); aim(e.key === "ArrowLeft" ? -0.02 : 0.02); }
    }
  });
  narrowQuery.addEventListener("change", redraw);
  /* the heat picture is costly: the laser is only drawn while it shows */
  function redraw() { drawBase1(); drawLive1(); drawBase2(); draw2(); if (view === "s3") draw3(); }

  rest($("s1Screen"));
  controls1();
  controls3();
  redraw();
  tell("The desk is at rest. Press Enter or the tall yellow key, or start typing.");
  tell2("Type a request and press Enter. HELP lists what the machine admits to.");

  window.TURNKEY = {
    s1, s2, s3, setView, get view() { return view; }, text2, glassLines, typeKey, speak, say, show, openKeys, openDoor, scan, lock,
    /* one moment of the beam, for the captures */
    setCut(cut) { stop("s3"); s3.cut = cut; draw3(); }, redraw,
  };
})();
