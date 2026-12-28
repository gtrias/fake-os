"use strict";
/* TIN STAR 7 — homage to the machine vision of RoboCop (1987).
   Units of the glass are the pixels of a 1920 x 1032 film frame, so the
   measured positions are used as they are. Labels follow the dossier:
   A- = measured on a clip frame, I = the tribute's own. */
(() => {
  const S = window.SCENES, $ = (id) => document.getElementById(id);
  const FPS = 24;                          /* the vision was film, 24 frames a second */
  const CPS = 60;                          /* letters per second, BR 5:44 and 5:54 (A-) */
  const COUNTS = 39.7;                     /* counts per second of the mm:ss.ff counter, BR 5:30-5:34 (A-) */
  const LOCK = .5;                         /* the lines take half a second to settle, BR 5:10 (A-) */
  const TEXT = [92, 214, 122], LINE = [128, 234, 164], COLD = [164, 244, 220], PALE = [130, 232, 172];
  const col = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const calm = () => still.matches;         /* reduced motion: nothing moves unless the visitor acts */

  /* ================================================== lettering
     Wide square alphabet drawn for the tribute. Points are x 0..1 of the
     letter's width, y 0..1 of its height; "z" closes the path. */
  const G = {
    A: [1.6, [0, 1, .4, 0, .6, 0, 1, 1], [.17, .66, .83, .66]], B: [1.42, [0, 0, .92, 0, .92, .47, 0, .47], [.92, .47, 1, .47, 1, 1, 0, 1], [0, 0, 0, 1]],
    C: [1.42, [1, 0, 0, 0, 0, 1, 1, 1]], D: [1.46, [-.06, 0, 1, 0, 1, 1, -.06, 1], [0, 0, 0, 1]], E: [1.34, [1, 0, 0, 0, 0, 1, 1, 1], [0, .5, .9, .5]],
    F: [1.32, [1, 0, 0, 0, 0, 1], [0, .5, .88, .5]], G: [1.48, [1, .16, 1, 0, 0, 0, 0, 1, 1, 1, 1, .54, .56, .54]], H: [1.44, [0, 0, 0, 1], [1, 0, 1, 1], [0, .5, 1, .5]],
    I: [0, [0, 0, 0, 1]], J: [1.2, [1, 0, 1, 1, 0, 1, 0, .7]], K: [1.42, [0, 0, 0, 1], [1, 0, .3, .5, 1, 1], [0, .5, .3, .5]], L: [1.28, [0, 0, 0, 1, 1, 1]],
    M: [1.62, [0, 1, 0, 0, .5, .72, 1, 0, 1, 1]], N: [1.46, [0, 1, 0, 0, 1, 1, 1, 0]], O: [1.5, [0, 0, 1, 0, 1, 1, 0, 1, "z"]], P: [1.42, [0, 1, 0, 0, 1, 0, 1, .58, 0, .58]],
    Q: [1.5, [0, 0, 1, 0, 1, 1, 0, 1, "z"], [.62, .66, 1.06, 1.12]], R: [1.42, [0, 1, 0, 0, 1, 0, 1, .56, 0, .56], [.52, .56, 1, 1]], S: [1.42, [1, .16, 1, 0, 0, 0, 0, .49, 1, .49, 1, 1, 0, 1, 0, .84]],
    T: [1.46, [0, 0, 1, 0], [.5, 0, .5, 1]], U: [1.46, [0, 0, 0, 1, 1, 1, 1, 0]], V: [1.58, [0, 0, .5, 1, 1, 0]], W: [2, [0, 0, .25, 1, .5, .1, .75, 1, 1, 0]],
    X: [1.44, [0, 0, 1, 1], [1, 0, 0, 1]], Y: [1.46, [0, 0, .5, .54, 1, 0], [.5, .54, .5, 1]], Z: [1.38, [0, 0, 1, 0, 0, 1, 1, 1]],
    0: [1.1, [0, 0, 1, 0, 1, 1, 0, 1, "z"]], 1: [.4, [0, .16, 1, 0, 1, 1]], 2: [1.1, [0, 0, 1, 0, 1, .5, 0, .5, 0, 1, 1, 1]], 3: [1.1, [0, 0, 1, 0, 1, 1, 0, 1], [.2, .5, 1, .5]],
    4: [1.24, [.7, 1, .7, 0, 0, .68, 1, .68]], 5: [1.1, [1, 0, 0, 0, 0, .46, 1, .46, 1, 1, 0, 1]], 6: [1.1, [1, 0, 0, 0, 0, 1, 1, 1, 1, .46, 0, .46]], 7: [1.1, [0, 0, 1, 0, .4, 1]],
    8: [1.1, [0, 0, 1, 0, 1, 1, 0, 1, "z"], [0, .5, 1, .5]], 9: [1.1, [1, .54, 0, .54, 0, 0, 1, 0, 1, 1, 0, 1]],
    "/": [.62, [0, 1.06, 1, -.06]], "-": [.8, [0, .52, 1, .52]], ":": [.3, [.7, .16, .7, .38], [.7, .72, .7, .94]], ".": [.1, [0, .8, 0, 1]], "[": [.3, [1, -.12, 0, -.12, 0, 1.12, 1, 1.12]], "]": [.3, [0, -.12, 1, -.12, 1, 1.12, 0, 1.12]],
  };
  /* figures of the playback counter: narrower, thinner, all of one width (BR 5:32) */
  const F = { ...G, 1: [.72, [.1, .16, .55, 0, .55, 1], [.12, 1, .95, 1]], 4: [.72, [0, 0, 0, .62, 1, .62], [.86, 0, .86, 1]] };
  for (const k of "0235678" + "9") F[k] = [.72, ...G[k].slice(1)];

  function stroke(c, path, x, y, w, h, r) {
    const closed = path[path.length - 1] === "z", n = (path.length - closed) / 2;
    const X = (i) => x + path[i * 2] * w, Y = (i) => y + path[i * 2 + 1] * h;
    if (closed) c.moveTo((X(0) + X(1)) / 2, Y(0)); else c.moveTo(X(0), Y(0));
    for (let i = 1; i < n + (closed ? 1 : 0); i++) {
      const a = i % n, b = (i + 1) % n;
      if (closed || i < n - 1) {
        const sharp = Math.abs(X(a) - X(i - 1)) > .5 && Math.abs(Y(a) - Y(i - 1)) > .5;
        c.arcTo(X(a), Y(a), X(b), Y(b), sharp ? 0 : r);
      } else c.lineTo(X(a), Y(a));
    }
    if (closed) c.closePath();
  }
  const HUD = { h: 33, wide: 1, gap: 9.5, space: 27, thick: 6.6, r: 6, font: G };
  const BOOT = { h: 34, wide: .65, gap: 8.6, space: 20, thick: 4.6, r: 1.5, font: G };
  const COUNTER = { h: 40, wide: 1, gap: 18.5, space: 20, thick: 5.2, r: 2, font: F };
  const adv = (ch, st) => (ch === " " ? st.space : st.font[ch] ? st.font[ch][0] * st.h * st.wide + st.gap : 0);
  const width = (text, st) => [...text].reduce((s, ch) => s + adv(ch, st), 0) - (text ? st.gap : 0);
  /* y is the base line. Returns the x where the next letter would start. */
  function write(c, text, x, y, st, color, k = 1) {
    c.save(); c.translate(x, y); c.scale(k, k); c.lineCap = "butt"; c.lineJoin = "miter"; c.strokeStyle = color; c.lineWidth = st.thick;
    let px = 0;
    for (const dx of [-1.3, 1.3]) {          /* two passes: uprights come out a little heavier */
      px = 0; c.beginPath();
      for (const ch of text) {
        const g = st.font[ch];
        if (g) for (let i = 1; i < g.length; i++) stroke(c, g[i], px + dx, -st.h, g[0] * st.h * st.wide, st.h, st.r);
        px += adv(ch, st);
      }
      c.stroke();
    }
    c.restore();
    return x + px * k;
  }
  function cursor(c, x, y, st, color, k, t) {
    if (!calm() && (t / .3) % 1 > .55) return;   /* about three blinks a second, BR 2:05-2:08 (A-) */
    c.fillStyle = color; c.fillRect(x + 1 * k, y - 4 * k, (st === HUD ? 37 : 34) * k, 9 * k);
  }

  /* ================================================== state */
  const st = {
    view: "vision", mode: "targeting", place: "cage", t0: 0, now: 0,
    cam: { x: 0, y: 0 }, want: { x: 0, y: 0 }, vel: 0,
    pen: { x: 521, y: 497 }, penTo: { x: 521, y: 497 }, aim: { x: 521, y: 497 }, lockAt: -9, from: { x: 1050, y: 0 }, hand: false,
    speaker: "tech", raised: 0, stress: .6, log: [], street: [], playAt: 0, played: null, surrender: 0,
    run: null, boot: { stage: 0, t: 0, playing: true },
  };
  const since = () => st.now - st.t0;
  const MODES = {
    targeting: { label: "TARGETING", place: "cage", hint: "Move the pen with the pointer or the arrow keys: the lines follow it. Click or press Enter to lock on again.", say: "Targeting. The cross follows the pen." },
    voice: { label: "VOICE/STRESS", place: "cage", hint: "Click a face, or press ← and →, to choose who speaks. Space: silence.", say: "Voice stress. One wave per person." },
    playback: { label: "PLAYBACK", hint: "It plays back what the eyes just saw: your own pen test, voices or street recording.", say: "Playback of the last seconds." },
    orders: { label: "STANDING ORDERS", place: "cage", hint: "Three orders that anyone may read. The fourth one is behind the next button.", say: "Standing orders. One: stand by the people. Two: shelter the harmless. Three: keep the peace." },
    order4: { label: "ORDER 4", place: "cage", hint: "The owner of the machine knows what it says. The machine does not.", say: "Order four: sealed." },
    arrest: { label: "ARREST MODE", place: "alley", hint: "Look around with the pointer or the arrow keys. Enter or a click gives the order to stop.", say: "Arrest mode. A man stands in the alley." },
    record: { label: "RECORD", place: "alley", hint: "Everything you look at is being recorded. Press 3 to play it back.", say: "Recording." },
    violation: { label: "CODE VIOLATION", place: "office", hint: "Press Enter, or click the man at the desk, to arrest him.", say: "Code violation, chapter 9, section 212. The man at the desk is an officer of the company." },
    refused: { label: "ORDER 4", place: "office", hint: "He cannot be arrested. Choose another mode.", say: "Order four. The arrest is refused and the picture breaks up." },
  };
  const KEYS = ["targeting", "voice", "playback", "orders", "order4", "arrest", "record", "violation"];
  const ORDERS = ["STAND BY THE PEOPLE", "SHELTER THE HARMLESS", "KEEP THE PEACE"];

  /* A built-in recording, for a visitor who asks for playback first (I). */
  const sample = Array.from({ length: 64 }, (_, i) => ({ dt: i / 8, shot: "pair", pen: { x: 521, y: 497 }, cam: { x: 0, y: 0 }, speaker: i % 40 < 24 ? "lead" : "tech", open: Math.max(0, Math.sin(i * 1.9) * Math.sin(i * .6)) }));
  const streetSample = Array.from({ length: 64 }, (_, i) => ({ dt: i / 8, shot: "alley", far: 1, cam: { x: 30 - i, y: 0 }, surrender: 0 }));

  function setMode(mode, keepRun) {
    if (!MODES[mode]) return;
    if (!keepRun) st.run = null;
    const old = st.mode, wasStreet = st.place === "alley";
    st.t0 = st.now;
    if (mode === "playback") {
      const own = wasStreet ? st.street : st.log;
      if (old !== "playback" || !st.played) st.played = { list: own.length > 8 ? own.slice() : wasStreet ? streetSample : sample, own: own.length > 8, full: wasStreet };
      else if (calm()) st.playAt = (st.playAt + 1) % 8;        /* one second per press when nothing may move alone */
      if (old !== "playback") st.playAt = 0;
    } else st.place = MODES[mode].place;
    st.mode = mode;
    if (mode === "targeting") relock();
    if (mode === "record") st.street = [];
    if (mode === "arrest") st.surrender = 0;
    if (mode !== "playback" || !wasStreet) { st.want = { x: 0, y: 0 }; if (old !== "playback") st.cam = { x: 0, y: 0 }; }
    if (mode === "record") st.want = { x: 40, y: 0 };
    paintUi(); redraw();
  }
  function relock() { st.from = { ...st.aim }; st.lockAt = st.now; }
  function fire() {                         /* Enter or a click on the glass */
    if (st.mode === "targeting") relock();
    else if (st.mode === "arrest" || st.mode === "record") { st.surrender = st.surrender ? 0 : 1; tell(st.surrender ? "The man raises his hands." : "The man lowers his hands."); }
    else if (st.mode === "violation") return setMode("refused");
    else if (st.mode === "playback") { st.t0 = st.now; if (calm()) st.playAt = (st.playAt + 1) % 8; }
    redraw();
  }

  /* ================================================== picture */
  const canvas = $("glass"), out = canvas.getContext("2d");
  const make = () => document.createElement("canvas");
  const A = make(), T = make(), ca = A.getContext("2d"), ct = T.getContext("2d");
  let W = 1920, H = 1032, VW = 1920, VH = 1032, small = false, lines = null, dark = null, focus = 0, zoom = 1920 / S.AW;
  const FOCUS = { targeting: 800, voice: 930, orders: 820, order4: 900, arrest: 690, record: 690, violation: 900, refused: 830, playback: 800, lab: 740, boot: 820 };

  function resize() {
    const box = $("frame").getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    small = box.width > 0 && box.width < 700;
    VW = small ? 1080 : 1920; VH = small ? 1180 : 1032;
    W = Math.min(1920, Math.max(320, Math.round((box.width || 1920) * dpr))); H = Math.round(W * VH / VW);
    canvas.width = T.width = W; canvas.height = T.height = H;
    A.width = Math.round(Math.min(W, small ? 560 : 860)); A.height = Math.round(A.width * VH / VW);
    zoom = VH / S.AH; if (!small) zoom = VW / S.AW;
    /* 10 px of the film frame per scan line, 103 lines in the picture (A-) */
    const p = make(), n = Math.max(2, Math.round(10 * W / VW * (small ? 1.15 : 1)));
    p.width = 4; p.height = n;
    const c = p.getContext("2d");
    c.fillStyle = "#000"; c.fillRect(0, 0, 4, Math.max(1, Math.round(n / 2)));
    lines = out.createPattern(p, "repeat");
    const q = make(); q.width = 4; q.height = n; const d = q.getContext("2d");
    d.fillStyle = "rgba(6,6,20,.52)"; d.fillRect(0, 0, 4, Math.max(1, Math.round(n * .34))); d.fillStyle = "rgba(6,6,16,.14)"; d.fillRect(0, 0, 4, Math.max(1, Math.round(n * .62)));
    dark = out.createPattern(q, "repeat");
    plates.clear(); redraw();
  }
  /* places are drawn once each and kept */
  const plates = new Map();
  function plate(name, draw) {
    if (!plates.has(name)) {
      const p = make(), k = small ? .8 : .72; p.width = Math.round((S.AW + 2 * S.OVER) * k); p.height = Math.round((S.AH + 2 * S.OVER) * k);
      const c = p.getContext("2d"); c.scale(k, k); c.translate(S.OVER, S.OVER); draw(c); plates.set(name, p);
    }
    return plates.get(name);
  }
  const lay = (c, name, draw) => c.drawImage(plate(name, draw), -S.OVER, -S.OVER, S.AW + 2 * S.OVER, S.AH + 2 * S.OVER);

  function hand(c, x, y) {
    const skin = [86, 58, 58], deep = [34, 20, 24], light = [116, 82, 80];
    c.save(); c.translate(x, y);
    S.poly(c, S.rgb([13, 14, 17]), -330, 470, -60, 330, 120, 380, 260, 700, -420, 700);
    S.ball(c, -70, 270, 200, 210, .2, [30, 18, 22], [70, 46, 46], [84, 58, 58]);
    /* the pen: dark cap, pale barrel */
    S.poly(c, S.grad(c, -30, 0, 60, 0, "#4c4650", "#978e98", "#5d5660"), 50, -240, 98, -222, 0, 130, -44, 116);
    S.poly(c, S.grad(c, 40, -300, 140, -280, "#101018", "#34343f", "#0d0d14"), 102, -404, 146, -394, 98, -222, 50, -242);
    S.poly(c, "#1a1a22", 118, -430, 140, -424, 138, -396, 112, -402);
    for (const [x, y, rx, ry, r] of [[-240, 210, 122, 84, -.35], [-215, 118, 132, 86, -.35], [-120, 52, 128, 82, -.45], [-58, -4, 88, 66, -.6]]) S.ball(c, x, y, rx, ry, r, deep, skin, light);
    S.ball(c, 74, 240, 92, 230, -.3, deep, skin, light); S.ball(c, 26, 92, 56, 96, -.35, deep, [116, 80, 78], light);
    c.restore();
  }
  /* f: { shot, cam, pen, speaker, open, t } — also used by the playback window */
  function scene(c, f) {
    const t = calm() ? 0 : f.t || 0, bob = (a, b) => Math.sin(t * a) * b, mv = (k, draw) => { c.save(); c.translate(-f.cam.x * k, -f.cam.y * k); draw(); c.restore(); };
    const talk = (who) => (f.speaker === who ? f.open : 0);
    if (f.shot === "pen") {
      mv(.6, () => lay(c, "cage", S.cage));
      mv(1, () => S.front(c, "tech", 686 + bob(.7, 5), 326, 74, { rot: .3, look: -.6, bright: .84 }));
      mv(1.3, () => S.front(c, "lead", 1094 + bob(.5, 8), 384 + bob(.9, 4), 146, { rot: .13, bright: .66, look: -.4, open: talk("lead") }));
      hand(c, f.pen.x, f.pen.y);
    } else if (f.shot === "room") {          /* both of them, a step away: around the playback window, BR 5:32 */
      mv(.6, () => { c.translate(110, 30); lay(c, "cage", S.cage); });
      mv(1, () => S.front(c, "tech", 664 + bob(.7, 6), 424, 78, { rot: .12, look: .4, bright: .8 }));
      mv(1.1, () => S.front(c, "lead", 880 + bob(.5, 6), 492, 84, { rot: -.06, look: .3, bright: .74 }));
    } else if (f.shot === "pair") {
      mv(.6, () => lay(c, "cage", S.cage));
      mv(1.1, () => S.front(c, "tech", 636 + bob(.8, 7), 520, 128, { rot: .16, open: talk("tech"), bright: .8 }));
      mv(1.3, () => S.front(c, "lead", 976 + bob(.6, 8), 474 + talk("lead") * 8, 160, { rot: -.05, open: talk("lead"), bright: .74 }));
    } else if (f.shot === "voice") {
      mv(.6, () => { c.translate(-70, -46); lay(c, "cage", S.cage); });
      mv(1.2, () => S.front(c, "tech", 728 + bob(.8, 7), 392 + talk("tech") * 9, 214, { rot: .42 + bob(.6, .02), bright: .66, open: talk("tech") }));
      mv(1.5, () => S.front(c, "lead", 1228 + bob(.6, 8), 392 + talk("lead") * 10, 316, { rot: -.17 + bob(.5, .02), bright: .62, open: talk("lead") }));
    } else if (f.shot === "orders") {
      mv(.6, () => lay(c, "desks", S.desks));
      mv(.9, () => { S.front(c, "coat", 1210, 370, 44, { look: -.5 }); S.front(c, "pell", 1492, 440, 60, { look: -.5, bright: .8 }); });
      mv(1.5, () => S.front(c, "boss", 822 + bob(.6, 9), 306 + bob(.9, 7), 306, { rot: .09 + bob(.4, .015), bright: .66, open: talk("boss") }));
    } else if (f.shot === "order4") {
      mv(.6, () => { c.translate(150, 20); lay(c, "cage", S.cage); });
      mv(.8, () => { S.front(c, "coat", 150, 372, 42, { rot: .3 }); S.front(c, "lead", 1168, 512, 74, { rot: -.05, look: -.5, bright: .8, open: .12 }); });
      /* leaning over, seen from the side */
      mv(1.2, () => {
        const x = bob(.7, 8);
        S.poly(c, S.grad(c, 200, 700, 900, 400, "#141211", "#24201d", "#2b2726"), 640 + x, 330, 730 + x, 322, 800 + x, 470, 1010 + x, 610, 1000, 1020, 60, 1020, 420, 480);
        S.poly(c, "#6b6d78", 722 + x, 330, 742 + x, 330, 790 + x, 470, 776 + x, 500);
        S.profile(c, "boss", 838 + x, 318, 92, .8, false);
      });
    } else if (f.shot === "alley") {
      mv(1, () => { lay(c, "alley", S.alley); S.standing(c, 690, 350, f.far ? .88 : 1.08, t, f.surrender || 0); });
    } else if (f.shot === "office") {
      mv(1, () => { lay(c, "office", S.office); S.soft(c, 1000, 400, 90, 150, [10, 9, 12], 1); S.front(c, "exec", 910 + bob(.5, 3), 300, 38, { rot: -.05 }); lay(c, "desk", S.officeDesk); });
    } else if (f.shot === "exec") {
      mv(1, () => { c.save(); c.translate(-520, -40); c.scale(1.2, 1.2); lay(c, "office", S.office); c.restore(); S.front(c, "exec", 800 + bob(.7, 8), 250, 128, { rot: .12, open: .08 }); });
    } else if (f.shot === "lab") {
      mv(1, () => lay(c, "lab", S.lab));
      if (!f.empty) mv(1, () => { S.front(c, "nurse", 1112, 512, 62, { rot: .1, bright: .8 }); S.front(c, "coat", 654 + bob(.6, 5), 404, 72, { rot: .1, bright: .8 }); S.front(c, "lead", 812 + bob(.8, 6), 436, 84, { rot: -.03, open: f.open || 0, bright: .62 }); });
    } else if (f.shot === "labface") {
      mv(1, () => { c.save(); c.translate(-120, -110); c.scale(1.15, 1.15); lay(c, "lab", S.lab); c.restore(); S.front(c, "tech", 1262, 556, 62, { rot: -.05, bright: .75 }); S.front(c, "boss", 900 + bob(.7, 7), 506, 222, { rot: 1.3 + bob(.5, .02), bright: .98, open: f.open || 0 }); });
    }
  }
  const toV = (p) => ({ x: (p.x - focus) * zoom, y: p.y * zoom });
  const shotOf = (mode) => ({ targeting: "pen", voice: "voice", orders: "orders", order4: "order4", arrest: "alley", record: "alley", violation: "office", refused: "exec" }[mode]);
  const nowFrame = () => ({ shot: shotOf(st.mode), cam: st.cam, pen: st.pen, speaker: st.speaker, open: mouth(), t: st.now, surrender: st.raised });
  const mouth = () => (!st.speaker ? 0 : calm() ? .6 : clamp(Math.abs(Math.sin(st.now * 9.1) * Math.sin(st.now * 2.3 + 1)) * 1.1, .04, 1));

  /* Vision as Kuran described it for the film (dossier, B): two passes of the
     picture through two sets of line masks, the second one moved sideways. */
  function vision(f, key, { shift = 0 } = {}) {
    focus = small ? (f.shot === "room" ? 780 : FOCUS[key]) - VW / zoom / 2 : 0;
    ca.setTransform(A.width / VW * zoom, 0, 0, A.width / VW * zoom, -focus * A.width / VW * zoom, 0);
    scene(ca, f); light(ca, f.shot);
    comb(shift);
  }
  /* colour of the copy and darker corners, per shot */
  const TINT = { room: "#e4e2de", pair: "#dfe6e0", pen: "#f2f4ec", voice: "#e6d6f0", orders: "#e6dce2", order4: "#ece2f4", alley: "#e8e0dc", office: "#e8e2ea", exec: "#dcdce8", lab: "#fafcff", labface: "#fafaff" };
  function light(c, shot) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "multiply"; c.fillStyle = TINT[shot]; c.fillRect(0, 0, A.width, A.height);
    const g = c.createRadialGradient(A.width / 2, A.height * .42, A.height * .3, A.width / 2, A.height / 2, A.width * .68); g.addColorStop(0, "#fff"); g.addColorStop(1, shot.startsWith("lab") ? "#b9b9c0" : "#a6a6ae");
    c.fillStyle = g; c.fillRect(0, 0, A.width, A.height); c.restore();
  }
  function comb(shift) {
    out.setTransform(1, 0, 0, 1, 0, 0); out.imageSmoothingEnabled = true;
    out.drawImage(A, 0, 0, W, H);
    ct.globalCompositeOperation = "source-over"; ct.clearRect(0, 0, W, H);
    ct.drawImage(A, (3.4 + shift) * W / VW, 0, W, H);
    ct.globalCompositeOperation = "destination-in"; ct.fillStyle = lines; ct.fillRect(0, 0, W, H);
    out.drawImage(T, 0, 0);
  }
  function scan() {                         /* stronger in the laboratory than on duty, as in the frames */
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = st.view === "boot" ? 1 : .44; out.fillStyle = dark; out.fillRect(0, 0, W, H); out.globalAlpha = 1;
    out.setTransform(W / VW, 0, 0, W / VW, 0, 0);
  }
  /* television snow, blue at the sides (BR 0:19) */
  const noise = make(); let noiseReady = false;
  function snow(alpha = 1, tint = "rgba(38,64,140,.5)") {
    if (!noiseReady) {
      noise.width = noise.height = 256; const c = noise.getContext("2d"), d = c.createImageData(256, 256);
      let r = 7; for (let i = 0; i < d.data.length; i += 4) { r = (r * 16807) % 2147483647; const v = 14 + (r % 112); d.data[i] = v; d.data[i + 1] = v * 1.02; d.data[i + 2] = v * 1.22; d.data[i + 3] = 255; }
      c.putImageData(d, 0, 0); noiseReady = true;
    }
    out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = alpha;
    const k = W / VW * 4, n = 256 * k, ox = calm() ? 0 : (st.now * 7919 % 1) * n, oy = calm() ? 0 : (st.now * 5417 % 1) * n;
    for (let y = -oy; y < H; y += n) for (let x = -ox; x < W; x += n) out.drawImage(noise, x, y, n + 1, n + 1);
    const g = out.createLinearGradient(0, 0, W, 0); g.addColorStop(0, tint); g.addColorStop(.5, "rgba(70,70,86,.32)"); g.addColorStop(1, tint);
    out.fillStyle = g; out.fillRect(0, 0, W, H); out.globalAlpha = 1;
  }

  /* ================================================== signs over the picture */
  const typed = (text, t) => (calm() ? text : text.slice(0, clamp(Math.floor(t * CPS), 0, text.length)));
  /* where things sit; second column, the narrow layout (I) */
  const AT = {
    k: [1, .84], bottom: [{ x: 163, y: 865 }, { x: 50, y: 1080 }], target: [{ x: 213, y: 877 }, { x: 50, y: 1080 }], top: [{ x: 222, y: 191 }, { x: 50, y: 130 }],
    arrest: [{ x: 190, y: 885 }, { x: 50, y: 1080 }], street: [{ x: 132, y: 886 }, { x: 50, y: 1080 }], code: [{ x: 125, y: 164 }, { x: 50, y: 130 }],
    orders: [{ x: 228, tx: 332, y: [706, 760, 815] }, { x: 50, tx: 128, y: [840, 900, 960] }],
    pip: [{ x: 910, y: 46, w: 838, h: 470 }, { x: 340, y: 70, w: 690, h: 387 }], counter: [{ x: 1160, y: 607 }, { x: 545, y: 520 }], fullCounter: [{ x: 1392, y: 885 }, { x: 740, y: 1080 }],
    wave: [[{ x: 195, y: 626 }, { x: 1303, y: 620 }], [{ x: 50, y: 800 }, { x: 612, y: 796 }]],
  };
  const at = (k) => AT[k][small ? 1 : 0];
  function label(text, p, t, { color = col(TEXT), end = true, hold = false } = {}) {
    const k = at("k"), s = typed(text, t), x = write(out, s, p.x, p.y, HUD, color, k);
    if (end && !hold) cursor(out, x - 8 * k, p.y, HUD, col(LINE), k, t);
    return s.length === text.length;
  }
  function rule(x0, y0, x1, y1, w, a = 1) { out.strokeStyle = col(LINE, a); out.lineWidth = w; out.beginPath(); out.moveTo(x0, y0); out.lineTo(x1, y1); out.stroke(); }

  function drawTargeting(t) {
    const p = at("target"), k = at("k"); label("TARGETING", p, t);
    if (t < .3 && !calm()) return;
    const a = toV(st.aim), u = calm() ? 1 : clamp((st.now - st.lockAt) / LOCK, 0, 1), w = 8 + (1 - u) * 14;
    rule(38, a.y, VW - 55, a.y, w);
    /* the upright breaks where it would cross the label (BR 5:12) */
    const over = a.x > p.x - 20 && a.x < p.x + width("TARGETING", HUD) * k + 60 * k;
    if (over) { rule(a.x, 0, a.x, p.y - 69 * k, w); rule(a.x, p.y + 50 * k, a.x, VH, w); } else rule(a.x, 0, a.x, VH, w);
    /* a box closes on the target while the lines settle (BR 5:11, 5:14) */
    if (u < 1 && t > .4) {
      const e = (1 - u) ** 2, bw = 90 + e * 900, bh = 110 + e * 700;
      out.strokeStyle = col(LINE); out.lineWidth = 3.4; out.strokeRect(a.x - bw / 2, a.y - bh / 2, bw, bh);
    }
  }
  function drawVoice(t) {
    label("VOICE/STRESS", at("top"), t);
    const boxes = at("wave"), w = 418, h = 243;
    ["tech", "lead"].forEach((who, i) => {
      const b = boxes[i], m = b.y + h * .49;
      rule(b.x, b.y, b.x, b.y + h, 3.4); rule(b.x + w, b.y, b.x + w, b.y + h, 3.4); rule(b.x, m, b.x + w, m, 2.6);
      if (st.speaker !== who) { rule(b.x + 44, m - 2, b.x + w - 40, m - 2, 6); return; }
      /* loops of a thin, uneven trace, two sweeps on top of each other */
      out.strokeStyle = col([190, 240, 214]); out.lineWidth = 2.4; out.beginPath();
      const s = calm() ? 3 : Math.floor(st.now * 12), loud = .4 + st.stress * .6;
      for (let pass = 0; pass < 2; pass++) for (let j = 0; j <= 220; j++) {
        const u = j / 220, amp = (28 + 44 * Math.abs(Math.sin(u * 9 + s * 1.7 + pass * 2) * Math.cos(u * 23 + s))) * loud;
        const x = b.x + 52 + u * 330 + pass * 4, y = m + Math.sin(u * 62 + Math.sin(u * 17 + s) * 1.6 + pass * 1.3) * amp - 3;
        j ? out.lineTo(x, y) : out.moveTo(x, y);
      }
      out.stroke();
    });
  }
  function drawOrders(t) {
    const o = at("orders"), k = at("k"), p = at("top"); let left = t * CPS;
    const line = (s, x, y) => { const n = calm() ? s.length : clamp(Math.floor(left), 0, s.length); left -= s.length; return n ? write(out, s.slice(0, n), x, y, HUD, col(TEXT), k) : 0; };
    let end = line("STANDING ORDERS", p.x + 4, p.y + 5), ey = p.y + 5; left -= 12;
    ORDERS.forEach((s, i) => { if (line(i + 1 + ":", o.x + (i ? 0 : 12), o.y[i])) { end = o.tx; ey = o.y[i]; } const e = line(s, o.tx, o.y[i]); if (e) end = e; });
    if (end) cursor(out, end - 6 * k, ey, HUD, col(LINE), k, t);
  }
  const stamp = (n) => { const p = (v) => String(v).padStart(2, "0"); n = Math.floor(n); return `${p(Math.floor(n / 1800) % 60)}:${p(Math.floor(n / 30) % 60)}.${p(n % 30)}`; };
  function drawPlayback(t) {
    const P = st.played, L = P.list, len = L[L.length - 1].dt + .125, u = calm() ? st.playAt % len : t % len, f = { ...L[Math.min(L.length - 1, Math.floor(u * 8))], t: u };
    const n = (P.full ? 19 * 1800 + 26 * 30 + 13 : 42 * 1800 + 16 * 30 + 8) + u * COUNTS, k = at("k");
    if (P.full) {
      vision(f, "arrest", { shift: 2 }); scan();
      label("PLAYBACK", at("street"), t); const c = at("fullCounter"); write(out, stamp(n), c.x, c.y, { ...COUNTER, h: 31, gap: 17, thick: 5 }, col([112, 222, 160]), k);
      return;
    }
    vision({ shot: "room", cam: { x: 0, y: 0 }, t: st.now, open: 0 }, "playback");
    const b = at("pip"), q = W / VW;
    ca.setTransform(A.width / S.AW, 0, 0, A.height / S.AH, 0, 0); scene(ca, f); out.setTransform(1, 0, 0, 1, 0, 0);
    out.drawImage(A, b.x * q, b.y * q, b.w * q, b.h * q);
    out.fillStyle = "rgba(96,176,150,.26)"; out.fillRect(b.x * q, b.y * q, b.w * q, b.h * q);
    scan();
    out.strokeStyle = col(LINE); out.lineWidth = 12; out.strokeRect(b.x, b.y, b.w, b.h);
    const c = at("counter"); write(out, stamp(n), c.x, c.y, COUNTER, col([152, 240, 164]), small ? .9 : 1);
    label("PLAYBACK", at("bottom"), t);
  }
  /* the arrest is refused: the picture rolls, turns to snow and comes back (D4 1:32-1:37) */
  function drawRefused(t) {
    const f = nowFrame();
    if (calm() || t > 1.5) { vision(f, "refused", { shift: calm() ? 0 : Math.max(0, 40 - (t - 1.5) * 60) }); scan(); if (!calm() && t < 2) { snow((2 - t) * .6); scan(); } }
    else {
      vision(f, "refused"); const y = (t * 6.1 % 1) * H * .8;
      out.drawImage(canvas, 0, y, W, Math.max(2, H * .03), 0, 0, W, H);          /* a sliver smeared from top to bottom */
      out.globalCompositeOperation = "multiply"; out.fillStyle = "#7f95e8"; out.fillRect(0, 0, W, H); out.globalCompositeOperation = "source-over";
      for (let i = 0; i < 46; i++) { const r = (n) => Math.abs(Math.sin((i + 1) * n + Math.floor(st.now * 12) * 1.7)) , x = r(12.9) * W; out.fillStyle = i % 5 ? "rgba(0,0,6,.35)" : "rgba(150,170,255,.35)"; out.fillRect(x, r(78.2) * H, r(37.7) * W * .3, H * (i % 5 ? .02 : .004)); }
      snow(.05 + .2 * Math.max(0, Math.sin(t * 4 - 3))); scan();
    }
    if (calm() || t > .9) label("ORDER 4", at("arrest"), t - .9);
  }

  function drawVision() {
    const t = since(), m = st.mode;
    if (m === "playback") return drawPlayback(t);
    if (m === "refused") return drawRefused(t);
    vision(nowFrame(), m, { shift: clamp(st.vel * .05, -26, 26) }); scan();
    if (m === "targeting") drawTargeting(t);
    if (m === "voice") drawVoice(t);
    if (m === "orders") drawOrders(t);
    if (m === "order4") {
      const p = at("bottom"), k = at("k"); let s = typed("ORDER 4:", t), x = write(out, s, p.x, p.y, HUD, col(TEXT), k);
      if (calm() || t * CPS > 10) x = write(out, typed("[SEALED]", t - 10 / CPS), p.x + (small ? 400 : 440), p.y, HUD, col(TEXT), k);
      cursor(out, x - 6 * k, p.y, HUD, col(LINE), k, t);
    }
    if (m === "arrest") label("ARREST MODE", at("arrest"), t);
    if (m === "record" && (calm() || t % 1 < .62)) label("RECORD", at("arrest"), 9, { end: false });   /* comes and goes, MM 0:52-0:57 */
    if (m === "violation") {
      const p = at("code"), k = at("k"), done = label("CODE VIOLATION", p, t, { color: col(COLD), hold: t > 14 / CPS });
      if (done) label("C.9 SEC 212", { x: p.x, y: p.y + 57 * k }, t - 14 / CPS, { color: col(COLD) });
    }
  }

  /* ================================================== S2, waking up */
  const SHORT = ["TINSTAR.SYS", "WAKE CORE", "MEMORY HELD", "DUTY STATUS", "OK"];
  const LONG = ["TINSTAR.SYS", "WAKE CORE", "CORE SELF CHECK", "CELL CHECK", "STARTUP.CFG", "EYE.DRV COUPLING", "TO OPTIC I/O", "GYROSCOPE", "REFLEX.BIN", "MEMORY.MAP", "BADGE TOOLS", "HAND BUFFER", "TOLERANCES", "BALANCE HELD", "MEMORY HELD", "DUTY STATUS", "OK"];
  /* start of each step, side of the cell, first upright, first level: BR 0:45.4-0:50.9 (A-) */
  const GRID = [[0, 90, 12.5, 41.5], [1.75, 105, 58.5, 58.5], [2.75, 112, 3.5, 30.5], [3, 128.5, 114.5, 80.5], [4, 159.5, 74.5, 134.5], [4.25, 192, 79.5, 53.5], [4.9, 219, 176.5, 201.5], [5.15, 498, 199.5, 276.5]];
  const fade = (stops, u) => { const x = clamp(u, 0, 1) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)), k = x - i; return stops[i].map((v, j) => Math.round(v + (stops[i + 1][j] - v) * k)); };
  const flat = (c) => { out.setTransform(1, 0, 0, 1, 0, 0); out.fillStyle = col(c); out.fillRect(0, 0, W, H); };
  const labShot = (t, extra = {}) => { vision({ shot: "lab", cam: { x: 0, y: 0 }, t, open: Math.max(0, Math.sin(t * 9) * Math.sin(t * 2)) * .7, ...extra }, "lab"); scan(); };
  function wipe(u) { fade_(fade([[2, 2, 14], [8, 16, 72], [60, 74, 160], [135, 147, 230]], u)); }
  function fade_(c) {
    flat(c); scan(); scan(); out.setTransform(1, 0, 0, 1, 0, 0);
    out.globalCompositeOperation = "lighter"; out.fillStyle = `rgb(${c.map((v, i) => Math.round(v * [.12, .1, .24][i])).join(",")})`; out.fillRect(0, 0, W, H); out.globalCompositeOperation = "source-over";
  }
  function list(text, x, bottom, t) {
    let left = calm() ? 1e4 : Math.floor(t * CPS); const rows = [];
    for (const s of text) { if (left <= 0) break; rows.push(s.slice(0, left)); left -= s.length; }
    const k = small ? 1.05 : 1, pitch = 56.7 * k; let end = 0;
    rows.forEach((s, i) => { end = write(out, s, x, bottom - (rows.length - 1 - i) * pitch, BOOT, col([78, 204, 128]), k); });   /* the block climbs as it grows (BR 2:05) */
    if (rows.length) cursor(out, end - 2, bottom, BOOT, col(LINE), k, t);
  }
  const STAGES = [
    { name: "Dark", d: .6, draw: () => flat([0, 0, 0]) },
    { name: "Snow", d: 1.6, show: 1, draw: () => { snow(1); } },
    { name: "Dark", d: .5, skip: 1, draw: () => flat([0, 0, 0]) },
    { name: "Bars", d: .75, show: .6, draw: (t) => {
      flat([0, 0, 0]); const i = Math.min(2, Math.floor(t / .22)), [a, b] = [[.30, .51], [.26, .57], [.21, .60]][i];
      vision({ shot: "lab", empty: 1, cam: { x: 0, y: 40 }, t: 0 }, "lab"); out.setTransform(1, 0, 0, 1, 0, 0);
      out.fillStyle = "rgba(0,0,0,.4)"; out.fillRect(0, 0, W, H); out.fillStyle = "#000"; out.fillRect(0, 0, W, H * a); out.fillRect(0, H * b, W, H);
      for (let y = H * a; y < H * b; y += H * .0365) out.fillRect(0, y, W, H * .017);
    } },
    { name: "First sight", d: 2.8, show: 1, draw: (t) => labShot(t, { cam: { x: 0, y: calm() ? 0 : 26 * Math.exp(-t * 3) } }) },
    { name: "Dark", d: .7, skip: 1, draw: () => flat([0, 0, 0]) },
    { name: "Blue", d: 1.25, show: 1.1, draw: (t) => wipe(t / 1.25) },
    { name: "Eyes open", d: 2.4, show: 1, draw: (t) => labShot(t) },
    { name: "Flash", d: .25, skip: 1, draw: () => { flat([236, 238, 246]); } },
    { name: "Grid", d: 5.4, show: .5, draw: (t) => {
      labShot(t); const g = GRID.reduce((a, s) => (t >= s[0] ? s : a), GRID[0]), k = small ? 1.2 : 1;
      out.strokeStyle = col(PALE); out.lineWidth = 4.6 + (g[1] - 90) / 70; out.beginPath();
      for (let x = g[2] * k; x < VW; x += g[1] * k) { out.moveTo(x, 0); out.lineTo(x, VH); }
      for (let y = g[3] * k; y < VH; y += g[1] * .978 * k) { out.moveTo(0, y); out.lineTo(VW, y); }
      out.stroke();
    } },
    { name: "Lilac", d: 1.6, show: 1.5, draw: (t) => fade_(fade([[2, 2, 14], [40, 48, 104], [150, 146, 210], [238, 226, 250]], t / 1.6)) },
    { name: "Short list", d: 3.4, show: 2, draw: (t) => { labShot(t); list(SHORT, small ? 60 : 295, small ? 1090 : 957, t - .3); } },
    { name: "Dark", d: .8, skip: 1, draw: () => flat([0, 0, 0]) },
    { name: "Long list", d: 1e9, show: 5, draw: (t) => {
      if (!calm() && t < .3) { labShot(t, { cam: { x: 0, y: 200 * (1 - t / .3) } }); out.setTransform(1, 0, 0, 1, 0, 0); out.fillStyle = "rgba(150,110,160,.45)"; out.fillRect(0, 0, W, H); return; }
      vision({ shot: "labface", cam: { x: 0, y: 0 }, t, open: 0 }, "boot"); scan(); list(LONG, small ? 60 : 317, small ? 1100 : 985, 99 + t);   /* whole from its first frame (BR 1:27.6) */
    } },
  ];
  const real = STAGES.map((s, i) => i).filter((i) => !STAGES[i].skip);
  function goStage(i, playing) {
    st.boot = { stage: clamp(i, 0, STAGES.length - 1), t: 0, playing };
    if (!playing || calm()) st.boot.t = STAGES[st.boot.stage].show || 0;
    paintUi(); redraw();
  }
  function stepStage(d) { const k = d > 0 ? real.find((i) => i > st.boot.stage) : [...real].reverse().find((i) => i < st.boot.stage); if (k !== undefined) goStage(k, false); }
  function drawBoot() { STAGES[st.boot.stage].draw(st.boot.t); }

  /* ================================================== S3, station terminal
     1200 x 900 is the tube face of ID 0:33, straightened by four corners.
     The words, names and numbers are the tribute's own. */
  const FILES = [
    { who: "suspect", name: "DRABEK, OTTO R.", no: "T 40-11873", rap: [["CARGO THEFT", "CT-208"], ["ARSON", "AR-31"], ["ASSAULT", "AS-77"], ["SUSPECT-PIER 9 FIRE", ""]] },
    { who: "vance", name: "VANCE, LORNA", no: "T 40-02216", rap: [["FORGERY", "FG-12"], ["CARGO THEFT", "CT-209"], ["SUSPECT-PAYROLL VAN", ""]] },
    { who: "pell", name: "PELTIER, HUGO", no: "T 38-55490", rap: [["CONTRABAND", "CB-64"], ["ASSAULT", "AS-51"], ["SUSPECT-PIER 9 FIRE", ""]] },
    { who: "kess", name: "KESSLER, DUNE P.", no: "T 31-00907", rap: [["EXTORTION", "EX-05"], ["CONTRABAND", "CB-02"], ["BRIBERY", "BR-40"], ["SUSPECT-PIER 9 FIRE", ""], ["SUSPECT-THE NIGHT DESK", ""]] },
  ];
  const ENTRY = [["alias", "ALIAS FILE", 0, 0, 225], ["prints", "FINGERPRINTS", 0, 1, 372], ["voiceid", "VOICE FILE", 0, 2, 292], ["iris", "IRIS SCAN", 0, 3, 250], ["credit", "BANKING", 1, 0, 212], ["photo", "PHOTOGRAPH", 1, 1, 312], ["member", "MEMBERSHIPS", 1, 2, 366], ["height", "HEIGHT", 1, 3, 170]];
  const MENU = [["stats", "VITAL FIGURES", 0, 0, 380], ["rap", "ARREST SHEET", 0, 1, 366], ["medical", "MEDICAL", 0, 2, 230], ["friends", "KNOWN FRIENDS", 1, 0, 440], ["minor", "MINOR OFFENCES", 1, 1, 450], ["bank", "BANKING", 1, 2, 220]];
  const term = { page: "entry", code: "", file: 0, t: 0, pick: "", note: "", row: 0 };
  const photos = {};
  function photo(who, side) {
    const key = who + side;
    if (!photos[key]) {
      const p = make(), wide = side === "scan" ? 545 : side === "front" ? 330 : 404, tall = side === "scan" ? 900 : 540;
      p.width = wide; p.height = tall; const c = p.getContext("2d");
      if (side === "bust") { S.front(c, who, 165, 210, 112, { bright: 1.2 }); }
      else if (side === "scan") { c.fillStyle = S.grad(c, 0, 0, wide, 0, "#17161a", "#2c2a2e", "#1a181c"); c.fillRect(0, 0, wide, tall); S.front(c, who, 268, 350, 212, { bright: 1.35 }); c.fillStyle = "rgba(150,70,150,.16)"; c.fillRect(0, 0, wide, tall); }
      else if (side === "cut") { S.front(c, who, 202, 210, 150, { bright: 1.45, body: false }); }
      else { c.fillStyle = "#cfc6d8"; c.fillRect(0, 0, wide, tall); side === "front" ? S.front(c, who, 165, 240, 138, { bright: 1.45 }) : S.profile(c, who, 176, 246, 142); c.fillStyle = "rgba(120,100,200,.10)"; c.fillRect(0, 0, wide, tall); }
      photos[key] = p.toDataURL();
    }
    return photos[key];
  }
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const txt = (s, x, y, size, fill, o = {}) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}"${o.mid ? ' text-anchor="middle"' : ""}${o.w ? ` textLength="${o.w}" lengthAdjust="spacingAndGlyphs"` : ""}${o.cls ? ` class="${o.cls}"` : ""}>${esc(s)}</text>`;
  const sign = (s, x, y, w, h, size, tw) => `<rect x="${x + 5}" y="${y + 7}" width="${w}" height="${h}" fill="#4d4a5e" opacity=".55"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#35322a"/>${txt(s, x + w / 2, y + h / 2 + size * .35, size, "#e9dc96", { mid: 1, w: tw })}`;
  const key = (id, s, x, y, tx, tw, size, sq) => {
    const on = term.pick === id, red = on && id === "friends";
    return `<g role="button" tabindex="0" data-act="${id}" aria-label="${esc(s)}"><rect x="${x - 12}" y="${y - 62}" width="${tx - x + tw + 40}" height="124" fill="transparent"/>
      <rect x="${x + 5}" y="${y - sq / 2 + 7}" width="${sq}" height="${sq}" fill="#4a4866" opacity=".6"/><rect x="${x}" y="${y - sq / 2}" width="${sq}" height="${sq}" fill="#5577de"/>
      ${on ? `<rect x="${tx - 14}" y="${y - size * .55}" width="${tw + 34}" height="${size * 1.12}" fill="#2e2b22"/>` : txt(s, tx + 4, y + size * .36 + 5, size, "#5a5874", { w: tw })}${txt(s, tx, y + size * .36, size, on ? (red ? "#e8643c" : "#e6d690") : "#d6d4e8", { w: tw })}
      <rect class="focus-ring" x="${x - 12}" y="${y - 62}" width="${tx - x + tw + 40}" height="124"/></g>`;
  };
  const ticks = (x0, y0, x1, y1, n) => { let d = `M${x0} ${y0}H${x1}M${x0} ${y1}H${x1}`; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + .7) / n; d += `M${x} ${y0 - 26}V${y0 + 62}`; } return d; };
  function drawTerm() {
    let s = `<rect width="1200" height="900" fill="url(#tube)"/>`;
    const f = FILES[term.file];
    if (term.page === "entry") {
      const code = (term.code + "___").slice(0, 3), div = term.code.length === 3 ? "NB1" : "___";
      s += sign("NORTH BANK CITY POLICE", 66, 40, 1040, 84, 66, 980);
      for (const x of [95, 696]) s += `<rect x="${x + 5}" y="183" width="410" height="176" fill="#4d4a5e" opacity=".5"/><rect x="${x}" y="176" width="410" height="176" fill="#4a483f"/>`;
      ["RECORDS", "AND IDENTITY", "BUREAU"].forEach((l, i) => { s += txt(l, 300, 228 + i * 45, 38, "#d9d8dc", { mid: 1 }); });
      s += txt("SIGN ON", 901, 228, 38, "#d9d8dc", { mid: 1 }) + txt("OFFICER", 730, 273, 38, "#d9d8dc") + txt("STATION", 730, 318, 38, "#d9d8dc") + [...code].map((ch, i) => txt(ch, 960 + i * 38, 273, 38, "#e6d690", { mid: 1 })).join("") + [...div].map((ch, i) => txt(ch, 960 + i * 38, 318, 38, "#e6d690", { mid: 1 })).join("");
      ENTRY.slice(0, calm() ? 8 : clamp(Math.floor(term.t * 6), 0, 8)).forEach(([id, l, cx, r, w]) => { s += key(id, l, cx ? 632 : 34, 436 + r * 134, cx ? 758 : 159, w, 70, 101); });
    } else if (term.page === "input") {
      const u = calm() ? .52 : clamp(term.t / 3, 0, 1), y = 900 * u;
      s += `<svg x="0" y="0" width="1200" height="${y}" viewBox="0 0 1200 ${Math.max(1, y)}"><rect width="1200" height="900" fill="#25241f"/><image href="${photo("suspect", "bust")}" x="330" y="60" width="540" height="884" preserveAspectRatio="none"/></svg>`;
      if (u < 1) s += sign("READING PICTURE", 148, 728, 844, 106, 84, 780);
    } else if (term.page === "search" || term.page === "match") {
      const hit = term.page === "match", n = calm() ? 2 : Math.floor(term.t * 3), who = (k) => FILES[(n * 3 + k * k + k) % 4].who;
      s += `<image href="${photo("suspect", "scan")}" width="545" height="900" preserveAspectRatio="none"/><rect x="545" width="85" height="900" fill="#8583a6"/><rect x="630" width="550" height="900" fill="#cfcbe6"/>`;
      let d = ""; for (let x = 648; x < 1180; x += 25) d += `M${x} 0V900`; for (let y = 12; y < 900; y += 25) d += `M630 ${y}H1180`;
      s += `<path d="${d}" stroke="#a9a4cc" stroke-width="2" fill="none"/>`;
      /* a face put together in three bands from different files */
      [[0, 125], [125, 85], [210, 110]].forEach(([y, h], i) => { s += `<svg x="680" y="${310 + y * 1.4}" width="410" height="${h * 1.4}" viewBox="0 ${y + 98} 404 ${h}" preserveAspectRatio="none"><image href="${photo(hit ? "suspect" : who(i), "cut")}" width="404" height="540" opacity=".9"/></svg>`; });
      if (!hit) s += `<path d="${ticks(700, 134, 1130, 786, 4)}M690 300V700M1130 300V700M660 540H720M1100 540H1160" stroke="#2f8f56" stroke-width="5" fill="none"/><path d="${ticks(70, 120, 460, 775, 4)}" stroke="#2f8f56" stroke-width="5" fill="none"/>`;
      s += txt(String(hit ? 11873 : 4180 + n * 7), 930, 848, 44, "#1f7a48", {}) + (hit ? sign("MATCH FOUND", 277, 38, 543, 88, 74, 440) : sign("SEARCHING", 277, 38, 543, 88, 78, 500));
      if (hit) s += `<g role="button" tabindex="0" data-act="open" aria-label="Open the file"><rect width="1200" height="900" fill="transparent"/><rect class="focus-ring" x="6" y="6" width="1188" height="888"/></g>`;
    } else if (term.page === "file") {
      s += `<image href="${photo(f.who, "front")}" x="171" y="-14" width="330" height="544" preserveAspectRatio="none"/><image href="${photo(f.who, "side")}" x="606" y="-6" width="404" height="551" preserveAspectRatio="none"/>`;
      for (const [d, c] of [[5, "#5a4a50"], [0, "#dfa24a"]]) s += txt(f.name, 54 + d, 618 + d, 66, c, { w: Math.min(560, f.name.length * 37) }) + txt("FILE " + f.no, 673 + d, 618 + d, 66, c, { w: 424 });
      MENU.forEach(([id, l, cx, r, w]) => { s += key(id, l, cx ? 543 : 26, 688 + r * 92, cx ? 632 : 118, w, 64, 70); });
    } else {                                 /* the arrest sheet, closer: ID 1:19-1:25 */
      const rows = [["ARREST SHEET:", f.no], ...f.rap], r = clamp(term.row, 0, rows.length - 1);
      s += `<svg x="150" y="0" width="475" height="140" viewBox="0 400 330 140" preserveAspectRatio="none"><image href="${photo(f.who, "front")}" width="330" height="540" preserveAspectRatio="none"/></svg><svg x="780" y="0" width="420" height="150" viewBox="0 400 404 140" preserveAspectRatio="none"><image href="${photo(f.who, "side")}" width="404" height="540" preserveAspectRatio="none"/></svg>`;
      for (const [d, c] of [[7, "#5a4a50"], [0, "#dfa24a"]]) s += txt(f.name, 10 + d, 290 + d, 128, c, { w: Math.min(760, f.name.length * 56) }) + txt("FILE NO.", 850 + d, 290 + d, 128, c, { w: 330 });
      s += `<rect x="0" y="318" width="48" height="142" fill="#3f5fd0"/><rect x="66" y="322" width="1134" height="142" fill="#23271f"/>`;
      s += txt(rows[r][0], 104, 432, 112, "#3f9a48", { w: Math.min(800, rows[r][0].length * 46) }) + txt(rows[r][1], 960, 432, 100, "#3f9a48", { w: rows[r][1] ? Math.min(220, rows[r][1].length * 44) : 0 });
      rows.slice(r + 1, r + 4).forEach((l, i) => { for (const [d, c] of [[5, "#5a5874"], [0, "#c9c6dc"]]) s += txt(l[0], 110 + d, 604 + i * 172 + d, 112, c, { w: Math.min(800, l[0].length * 46) }) + (l[1] ? txt(l[1], 960 + d, 604 + i * 172 + d, 100, c, { w: l[1].length * 44 }) : ""); });
      s += `<g role="button" tabindex="0" data-act="next" aria-label="Next line of the arrest sheet"><rect width="1200" height="900" fill="transparent"/><rect class="focus-ring" x="6" y="6" width="1188" height="888"/></g>`;
    }
    s = `<defs><linearGradient id="tube" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f7f9b"/><stop offset=".45" stop-color="#8584a4"/><stop offset="1" stop-color="#7b7a94"/></linearGradient></defs>` + s;
    if (s === term.drawn) return;
    const had = document.activeElement && document.activeElement.closest && document.activeElement.closest("[data-act]"), act = had && had.getAttribute("data-act");
    term.drawn = s; $("tube").innerHTML = s;
    if (act) { const again = $("tube").querySelector(`[data-act="${act}"]`) || $("tube").querySelector("[data-act]"); if (again) again.focus(); }
  }
  function page(name, pick = "") { term.page = name; term.t = 0; term.pick = pick; term.row = 0; paintUi(); drawTerm(); }
  function plug() {                          /* the spike goes in: the terminal signs on by itself (ID 0:38) */
    term.code = "071"; term.file = 0; page("entry"); term.t = 9; drawTerm(); tell("Signed on as officer 071. Choose photograph to look for the man of the alley.");
  }
  function termAct(id) {
    if (id === "open") { page("file"); return tell(FILES[term.file].name + ". Choose a line of the file."); }
    if (id === "next") { term.row = (term.row + 1) % (FILES[term.file].rap.length + 1); tell((["ARREST SHEET"].concat(FILES[term.file].rap.map((r) => r.join(" "))))[term.row]); return drawTerm(); }
    term.pick = id;
    if (term.page === "entry") {
      if (term.code.length < 3) tell("Sign on first: type three figures, or connect the data spike.");
      else if (id === "photo") { page("input"); if (calm()) { tell("Reading the picture. Press Continue."); } else tell("Reading the picture."); return; }
      else tell("Nothing to compare for this search. The machine only brought a photograph.");
    } else if (term.page === "file") {
      const f = FILES[term.file];
      if (id === "friends") { term.file = (term.file + 1) % FILES.length; tell("Known friend: " + FILES[term.file].name); }
      else if (id === "rap") { page("rap"); return tell("Arrest sheet of " + f.name + "."); }
      else tell("No entry under this heading.");
    }
    drawTerm();
  }
  function termNext() {
    if (term.page === "input") page("search"); else if (term.page === "search") { page("match"); tell("Match found. Open the file."); } else if (term.page === "match") termAct("open");
    else if (term.page === "rap") { page("file"); } else if (term.page === "file") { page("entry"); term.t = 9; drawTerm(); } else plug();
  }

  /* ================================================== chrome */
  const tell = (s) => { $("caption").textContent = s; };
  function paintUi() {
    for (const v of ["vision", "boot", "station"]) { const on = v === st.view; $("tab-" + v).setAttribute("aria-selected", String(on)); $("bar-" + v).hidden = !on; }
    $("frame").hidden = st.view === "station"; $("view-station").hidden = st.view !== "station";
    document.body.className = "view-" + st.view + (document.body.className.includes("bare") ? " bare" : "");
    if (st.view === "vision") {
      const m = MODES[st.mode], base = st.mode === "refused" ? "violation" : st.mode;
      KEYS.forEach((k) => $("mode-" + k).setAttribute("aria-pressed", String(k === base)));
      $("run").textContent = st.run ? "Stop the sequence" : "Run the film sequence";
      $("hint").textContent = m.hint; tell(m.say); canvas.setAttribute("aria-label", "What the machine sees. " + m.say);
    } else if (st.view === "boot") {
      $("bootPlay").textContent = st.boot.playing ? "Pause" : "Play"; $("bootPlay").hidden = calm();
      const s = STAGES[st.boot.stage].name; tell("Waking up: " + s.toLowerCase() + "."); canvas.setAttribute("aria-label", "Waking up on the laboratory table: " + s);
      $("hint").textContent = "← and → go step by step. Space plays or pauses. P switches the power off and on.";
    } else {
      $("hint").textContent = "Type an officer number of three figures or connect the data spike, then choose a line. Esc goes back.";
      $("termNext").textContent = { entry: "Connect data spike", input: "Continue", search: "Continue", match: "Open the file", rap: "Back to the file", file: "New search" }[term.page];
    }
  }
  function setView(v) {
    st.view = v; st.run = null; st.t0 = st.now;
    if (v === "boot") goStage(calm() ? 1 : 0, !calm());
    paintUi();
    if (v === "station") { drawTerm(); tell(term.code.length === 3 ? "Station terminal." : "Station terminal. Sign on to start."); } else resize();
  }
  /* order of the scenes in the film: cage, alley, office */
  const RUN = [["targeting", 5], ["voice", 5], ["playback", 5], ["orders", 5], ["order4", 4], ["arrest", 3], ["record", 5], ["playback", 5], ["violation", 4], ["refused", 5]];
  function run() { if (st.run) { st.run = null; paintUi(); return; } st.run = { i: 0 }; setMode(RUN[0][0], true); st.speaker = "lead"; }

  function redraw() { if (st.view === "vision") drawVision(); else if (st.view === "boot") drawBoot(); else drawTerm(); }
  let logged = 0;
  function tick(dt) {
    st.now += dt; const q = calm() ? 1 : 1 - Math.exp(-dt * 9);
    if (st.view === "vision") {
      const px = st.cam.x, qx = st.pen.x;
      st.cam.x += (st.want.x - st.cam.x) * q; st.cam.y += (st.want.y - st.cam.y) * q;
      st.pen.x += (st.penTo.x - st.pen.x) * q; st.pen.y += (st.penTo.y - st.pen.y) * q;
      if (st.mode === "targeting" && !st.hand && !calm()) { st.penTo.x = 521 + Math.sin(st.now * .7) * 90; st.penTo.y = 480 + Math.sin(st.now * .9 + 1) * 70; }
      /* locked: the cross rides on the pen; lost: it chases it, thick, with the box */
      const far = Math.hypot(st.aim.x - st.pen.x, st.aim.y - st.pen.y), u = clamp((st.now - st.lockAt) / LOCK, 0, 1);
      if (far > 150 && u >= 1 && !calm()) relock();
      const e = calm() ? 1 : u < 1 ? u * u * (3 - 2 * u) : 1;
      if (u < 1 && !calm()) { st.aim.x = st.from.x + (st.pen.x - st.from.x) * e; st.aim.y = st.from.y + (st.pen.y - st.from.y) * e; } else { const g = calm() ? 1 : 1 - Math.exp(-dt * 14); st.aim.x += (st.pen.x - st.aim.x) * g; st.aim.y += (st.pen.y - st.aim.y) * g; }
      st.vel = st.vel * .7 + ((st.cam.x - px) + (st.mode === "targeting" ? (st.pen.x - qx) * .25 : 0)) / dt * .3;
      st.raised = st.raised + (st.surrender - st.raised) * (calm() ? 1 : 1 - Math.exp(-dt * 5)); st.stress = st.speaker === "lead" ? .55 + .45 * Math.abs(Math.sin(st.now * .8)) : .6 + .3 * Math.abs(Math.sin(st.now * .5));
      logged += dt;
      if (logged >= .125) {
        logged = 0; const f = nowFrame(), keep = { shot: f.shot, cam: { ...st.cam }, pen: { ...st.pen }, speaker: f.speaker, open: f.open, surrender: st.raised };
        const list = st.mode === "record" ? st.street : st.mode === "targeting" || st.mode === "voice" ? st.log : null;
        if (list) { list.push(keep); if (list.length > 80) list.shift(); list.forEach((x, i) => { x.dt = i / 8; }); }
      }
      if (st.run && since() > RUN[st.run.i][1]) { if (++st.run.i >= RUN.length) { st.run = null; paintUi(); } else setMode(RUN[st.run.i][0], true); }
    } else if (st.view === "boot") {
      const b = st.boot; if (b.playing && !calm()) { b.t += dt; if (b.t >= STAGES[b.stage].d) { b.t = 0; b.stage++; paintUi(); } }
    } else {
      term.t += dt;
      if (!calm()) { if (term.page === "input" && term.t > 4) termNext(); else if (term.page === "search" && term.t > 4) termNext(); }
    }
    redraw();
  }

  /* ================================================== input */
  function spot(e) { const r = canvas.getBoundingClientRect(), k = VW / r.width; return { x: (e.clientX - r.left) * k / zoom + focus, y: (e.clientY - r.top) * k / zoom, u: (e.clientX - r.left) / r.width, v: (e.clientY - r.top) / r.height }; }
  function move(e) {
    if (st.view !== "vision") return; const p = spot(e);
    if (st.mode === "targeting") { st.hand = true; st.penTo = { x: clamp(p.x, 60, 1500), y: clamp(p.y, 40, 800) }; } else if (st.mode !== "playback") st.want = { x: (p.u - .5) * 150, y: (p.v - .5) * 80 };
    if (calm()) tick(1 / FPS);
  }
  function press(e) {
    if (st.view === "boot") return st.boot.playing || calm() ? stepStage(1) : goStage(st.boot.stage, true);
    move(e);
    if (st.mode === "voice") { const p = spot(e); speak(p.x < 960 ? "tech" : "lead"); } else fire();
  }
  function speak(who) { st.speaker = who; tell({ tech: "The man speaks.", lead: "The woman speaks.", "": "Silence." }[who]); redraw(); }
  function nudge(x, y) {
    if (st.mode === "targeting") { st.hand = true; st.penTo = { x: clamp(st.penTo.x + x * 60, 60, 1500), y: clamp(st.penTo.y + y * 50, 40, 800) }; } else if (st.mode === "voice" && x) return speak(x < 0 ? "tech" : "lead");
    else st.want = { x: clamp(st.want.x + x * 30, -130, 130), y: clamp(st.want.y + y * 20, -80, 80) };
    if (calm()) tick(1 / FPS);
  }
  const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key, f = { F1: "vision", F2: "boot", F3: "station" }[k], el = e.target && e.target.closest ? e.target : null;
    if (f) { e.preventDefault(); return setView(f); }
    const act = el && el.closest("[data-act]"), onButton = el && el.closest("button, a");
    if (st.view === "station") {
      if (act && (k === "Enter" || k === " ")) { e.preventDefault(); return termAct(act.getAttribute("data-act")); }
      if (k === "Escape") { if (term.page === "rap") page("file"); else { page("entry"); term.t = 9; drawTerm(); } return; }
      if (term.page === "entry" && /^\d$/.test(k) && term.code.length < 3) { term.code += k; if (term.code.length === 3) tell("Signed on as officer " + term.code + "."); return drawTerm(); }
      if (term.page === "entry" && k === "Backspace") { e.preventDefault(); term.code = term.code.slice(0, -1); return drawTerm(); }
      if (ARROWS[k]) {
        const all = [...$("tube").querySelectorAll("[data-act]")]; if (!all.length) return; e.preventDefault();
        const i = act ? all.findIndex((n) => n.getAttribute("data-act") === act.getAttribute("data-act")) : -1, half = all.length / 2, d = ARROWS[k];
        all[act ? (i + d[1] + (d[0] ? half : 0) + all.length) % all.length : 0].focus();
      }
      return;
    }
    if (onButton && (k === "Enter" || k === " ")) return;
    if (st.view === "boot") {
      if (k === "ArrowRight" || k === "ArrowLeft") { e.preventDefault(); stepStage(k === "ArrowRight" ? 1 : -1); }
      if (k === " ") { e.preventDefault(); bootPlay(); } if (k === "p" || k === "P") goStage(0, !calm());
      return;
    }
    if (/^[1-8]$/.test(k)) return setMode(KEYS[k - 1]);
    if (ARROWS[k]) { e.preventDefault(); return nudge(...ARROWS[k]); }
    if (k === "Enter") { e.preventDefault(); fire(); }
    if (k === " ") { e.preventDefault(); if (st.mode === "voice") speak(st.speaker ? "" : "tech"); else fire(); }
  }
  function bootPlay() { if (calm()) return stepStage(1); const b = st.boot; if (!b.playing && b.stage === STAGES.length - 1) return goStage(0, true); b.playing = !b.playing; paintUi(); }

  ["vision", "boot", "station"].forEach((v) => $("tab-" + v).addEventListener("click", () => setView(v)));
  KEYS.forEach((k) => $("mode-" + k).addEventListener("click", () => setMode(k)));
  $("run").addEventListener("click", run);
  $("bootPlay").addEventListener("click", bootPlay); $("bootPrev").addEventListener("click", () => stepStage(-1)); $("bootNext").addEventListener("click", () => stepStage(1)); $("bootPower").addEventListener("click", () => goStage(0, !calm()));
  $("termNext").addEventListener("click", termNext);
  $("tube").addEventListener("click", (e) => { const a = e.target.closest("[data-act]"); if (a) termAct(a.getAttribute("data-act")); });
  canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerdown", press);
  window.addEventListener("keydown", onKey); window.addEventListener("resize", resize);
  if (still.addEventListener) still.addEventListener("change", () => { paintUi(); redraw(); });

  let last = 0, held = 0, frozen = false;
  function frame(ms) {
    const dt = Math.min(.25, (ms - last) / 1000); last = ms; held += dt;
    if (held >= 1 / FPS) { const d = Math.min(held, .1); held = 0; if (!frozen && !calm()) tick(d); }
    window.requestAnimationFrame(frame);
  }
  window.TINSTAR = { st, term, MODES, KEYS, STAGES, FILES, RUN, setMode, setView, goStage, stepStage, termAct, termNext, plug, page, tick, redraw, resize, stamp, width, HUD, BOOT, COUNTER, G, freeze: () => { frozen = true; } };
  resize(); setView("vision"); setMode("targeting");
  window.requestAnimationFrame(frame);
})();
