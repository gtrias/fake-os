"use strict";
/* LOOKOUT — tribute to the computer screens of Ghost in the Shell (1995).
   Labels as in the dossier: A- = measured on a frame, C = third party,
   I = inference, own = invented for the tribute. All screens but the keyboard
   are drawn in pixels of the reference stills, 592 x 320. */
(() => {
  const $ = (id) => document.getElementById(id);
  const SHAPES = window.LOOKOUT_SHAPES;
  const W = 592, H = 320, TAU = Math.PI * 2;
  const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  /* A repeatable random number: the same picture on every visit. */
  const noise = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const pairs = (flat) => { const p = []; for (let i = 0; i < flat.length; i += 2) p.push([flat[i], flat[i + 1]]); return p; };

  /* ---------- drawing helpers ---------- */
  function trace(c, flat, close = true) {
    c.beginPath();
    for (let i = 0; i < flat.length; i += 2) c[i ? "lineTo" : "moveTo"](flat[i], flat[i + 1]);
    if (close) c.closePath();
  }
  function poly(c, flat, fill) { trace(c, flat); c.fillStyle = fill; c.fill(); }
  function line(c, flat, color, width) { trace(c, flat, false); c.strokeStyle = color; c.lineWidth = width; c.stroke(); }
  function disc(c, x, y, r, fill, ry = r) { c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.fillStyle = fill; c.fill(); }
  function ring(c, x, y, r, color, width, ry = r) { c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.strokeStyle = color; c.lineWidth = width; c.stroke(); }
  /* size = font size, wide = horizontal scale; shade = a second copy behind */
  function text(c, str, x, y, font, size, fill, { wide = 1, align = "left", shade, turn = 0, lean = 0, heavy = 0 } = {}) {
    c.save();
    c.translate(x, y); if (turn) c.rotate(turn);
    c.transform(wide, 0, lean, 1, 0, 0);
    c.font = `${size}px "Lookout ${font}", serif`; c.textAlign = align; c.textBaseline = "alphabetic";
    if (shade) { c.fillStyle = shade; c.fillText(str, 1.4, 1.4); }
    c.fillStyle = fill; c.fillText(str, 0, 0);
    if (heavy) { c.strokeStyle = fill; c.lineWidth = heavy; c.strokeText(str, 0, 0); }
    c.restore();
  }
  function glow(c, color, blur, draw) { c.save(); c.shadowColor = color; c.shadowBlur = blur * unit; draw(); c.restore(); }
  /* Picture tube: dark lines every 4.8 px (A-) and dark corners. */
  function tube(c, lines, dark) {
    c.fillStyle = `rgba(0,0,0,${lines})`;
    for (let y = 1.2; y < H; y += 4.8) c.fillRect(0, y, W, 2.2);
    if (!dark) return;
    const g = c.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 350);
    g.addColorStop(0, "rgba(0,8,0,0)"); g.addColorStop(1, `rgba(0,8,0,${dark})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function layer(draw, w = W, h = H) {
    const cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2;
    const c = cv.getContext("2d"); c.scale(2, 2); draw(c); return cv;
  }

  /* ---------- sound: own synthesis, off until asked ---------- */
  const audio = { on: false, ctx: null };
  function beep(freq, at = 0, long = .07, type = "square", level = .04) {
    if (!audio.on) return;
    const t = audio.ctx.currentTime + at, o = audio.ctx.createOscillator(), g = audio.ctx.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(.0001, t + long);
    o.connect(g).connect(audio.ctx.destination); o.start(t); o.stop(t + long);
  }

  let unit = 1;                       /* canvas pixels for each unit of the drawing */
  const say = (s) => { if ($("status").textContent !== s) $("status").textContent = s; };

  /* =====================================================================
     S3. Console: login, menu, door record, floor plan, parking bays
     ===================================================================== */
  const USER = "nuria", MENU = ["NET-WORK", "OPTICAL", "PRESSURE", "THERMO", "SOUND"];
  const RECORD = 90;                  /* seconds on the record (own) */
  const BAYS = [                      /* what stands on each bay: [second, kilos] (own) */
    { name: "N-41", x: 132, y: 117, marks: [[0, 0], [14, 0], [16, 2166], [34, 2166], [36, 2091], [40, 2091], [42, 1945], [90, 1945]] },
    { name: "N-42", x: 469, y: 118, marks: [[0, 0], [22, 0], [24, 1213], [46, 1213], [48, 1133], [52, 1133], [54, 1015], [90, 1015]] },
  ];
  const WALK = [[34, 37], [46, 49]];  /* the door camera sees one person each time (own) */
  function weight(bay, t) {
    const m = bay.marks;
    for (let i = 1; i < m.length; i++) if (t <= m[i][0]) {
      const k = clamp((t - m[i - 1][0]) / (m[i][0] - m[i - 1][0]));
      return Math.round(mix(m[i - 1][1], m[i][1], ease(k)) + (m[i][1] !== m[i - 1][1] ? Math.sin(k * 14) * 90 * k * (1 - k) : 0));
    }
    return m[m.length - 1][1];
  }
  const most = (bay, t) => { let v = 0; for (let s = 0; s <= t; s += .5) v = Math.max(v, weight(bay, s)); return Math.max(v, weight(bay, t)); };
  const clock = (t) => { const s = 77660 + Math.round(t); return [s / 3600, s / 60 % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":"); };

  const con = { phase: "greet", t: 0, name: 0, dots: 0, auto: false, pick: 2, flash: 0, at: 0, play: true, lens: "optical", spin: 0 };
  const PLAN_TIME = 4.5, REPLAY_TIME = 6.5;                        /* A- (dossier) */
  function toPhase(p) {
    con.phase = p; con.t = 0;
    if (p === "greet") Object.assign(con, { name: 0, dots: 0, auto: false, pick: 2 });
    if (p === "menu") con.flash = 0;
    if (p === "bays" || p === "door") { con.at = 0; con.play = true; }
    refresh();
  }
  function choose(i) {
    if (con.phase !== "menu" || con.flash) return;
    con.pick = i; con.flash = .001; con.t = 0; beep(1320); beep(1320, .25); refresh();
  }
  function password(n) { if (con.phase === "login" && !con.auto) { con.dots = clamp(n, 0, 12); beep(880, 0, .04); refresh(); } }
  function enter() {
    if (con.phase === "login") { if (con.dots) { $("pass").value = ""; toPhase("open"); beep(660); beep(990, .09); } else say("The password is empty. Type any letters first."); }
    else if (con.phase === "menu") choose(con.pick);
    else if (con.phase === "plan") toPhase("bays");
    else if (con.phase === "bays" || con.phase === "door") replay();
  }
  function back() {
    if (con.phase === "login") password(0);
    else if (["plan", "bays", "door"].includes(con.phase)) toPhase("menu");
    else if (con.phase === "menu") toPhase("greet");
  }
  function replay() { con.at = 0; con.t = 0; con.play = true; refresh(); }
  /* The replay runs ahead, jumps back and runs again, as in the film (A-). */
  const course = (k) => RECORD * (k < .45 ? k / .45 * .72 : k < .5 ? mix(.72, .3, (k - .45) / .05) : mix(.3, 1, (k - .5) / .5));
  function seek(sec) { con.play = false; con.at = clamp(sec, 0, RECORD); refresh(); }

  function consoleTick(dt) {
    con.t += dt;
    if (!quiet.matches) con.spin += dt;
    if (con.phase === "greet") {
      const n = clamp(Math.floor((con.t - .25) / .06), 0, USER.length);
      if (n !== con.name) { con.name = n; beep(990, 0, .02); }
      if (con.t > .25 + .06 * USER.length + .1) toPhase("login");
    } else if (con.phase === "login" && con.auto) {
      const n = Math.min(4, Math.floor(con.t / .25));               /* four dots in one second (A-) */
      if (n !== con.dots) { con.dots = n; beep(880, 0, .04); }
      if (con.t > 1.25) { con.auto = false; enter(); }
    } else if (con.phase === "open" && con.t > .25) toPhase("menu");
    else if (con.phase === "menu" && con.flash && (con.flash += dt) > 1) {
      con.flash = 0;
      if (con.pick === 2) toPhase("plan");
      else if (con.pick === 1 || con.pick === 3) { con.lens = con.pick === 1 ? "optical" : "thermo"; toPhase("door"); }
      else refresh();
    } else if (con.phase === "plan" && con.t > PLAN_TIME) toPhase("bays");
    else if (con.phase === "bays" || con.phase === "door") {
      if (con.play) {
        const k = con.t / REPLAY_TIME;
        con.at = con.phase === "bays" ? course(clamp(k)) : clamp(k) * (RECORD - 30) + 20;
        if (k >= 1) { con.play = false; refresh(); }
      }
      $("record").value = String(Math.round(con.at / RECORD * 1000));
    }
  }

  function drawLogin(c) {
    const it = (s, x, y, fill, halo, size = 44) => glow(c, halo, 5, () => text(c, s, x, y, "Italic", size, fill, { wide: .765, heavy: .7 }));
    it("Welcome to the Lookout", 141, 117, "#62b062", "#00a020");
    it("Login :", 117, 169, "#256312", "#0a4000", 42);
    it("Password :", 113, 215, "#256312", "#0a4000", 42);
    it(USER.slice(0, con.name), 246, 168, "#a6e6d4", "#20b050", 46);
    glow(c, "#20b060", 4, () => { for (let i = 0; i < con.dots; i++) disc(c, 291 + i * 11.8, 215, 3.4, "#b4ece4"); });
  }
  const BAND = "NIGHT WATCH LOOKOUT NIGHT WATCH LOOKOUT ";
  function drawBand(c, front) {
    if (!front) { const g = c.createLinearGradient(139, 0, 461, 0); g.addColorStop(0, "rgba(90,120,0,.34)"); g.addColorStop(.5, "rgba(60,90,0,.2)"); g.addColorStop(1, "rgba(90,120,0,.34)"); c.fillStyle = g; c.fillRect(139, 143, 322, 27); }                     /* the turning ring of text (A-); own words */
    for (let i = 0; i < BAND.length; i++) {
      const a = i / BAND.length * TAU + con.spin * 1.1, z = Math.cos(a);
      if ((z > 0) !== front) continue;
      c.save(); c.translate(300 + Math.sin(a) * 160, 168); c.scale(z * 1.25 || .01, 1);
      c.font = '35px "Lookout Menu", serif'; c.textAlign = "center"; c.textBaseline = "alphabetic";
      const inside = Math.abs(Math.sin(a) * 160) < 86;
      c.fillStyle = front && inside ? "rgba(4,70,0,.42)" : front ? "#86a818" : "#4c6a08";
      c.fillText(BAND[i], 0, 0); c.restore();
    }
  }
  function drawMenu(c, grow = 1) {
    drawBand(c, false);
    glow(c, "#0a9000", 9, () => {
      const g = c.createLinearGradient(0, 64, 0, 248); g.addColorStop(0, "#12c800"); g.addColorStop(1, "#1cb80a");
      c.fillStyle = g; c.fillRect(mix(309, 229, grow), mix(156, 64, grow), 161 * grow, 184 * grow);
    });
    if (grow < 1) {                                  /* the rectangle and a turning ellipse open (A-) */
      ring(c, 309, 156, 150 * grow, "#38d020", 2, 60 * Math.abs(Math.cos(grow * 5)) + 2); return;
    }
    c.strokeStyle = "#0c7004"; c.lineWidth = 2; c.strokeRect(230, 65, 159, 182);
    drawBand(c, true);
    MENU.forEach((m, i) => {
      const y = 97 + i * 35.6, on = i === con.pick, lit = con.flash ? on && con.flash % .5 < .25 : false;
      if (on) { c.fillStyle = lit ? "#c8ff9c" : "rgba(0,70,0,.26)"; c.fillRect(231, y - 28, 157, 34); }
      text(c, m, 241, y, "Menu", 35, lit ? "#0b5a06" : "#a4e6c4", { wide: .7, heavy: .8, shade: lit ? "" : "#085006" });
    });
  }

  /* Floor plan: a Y-shaped house of three floors. The camera of the still was
     fitted on 13 corners (mean error 6 px); the turn around it is own. */
  const HOUSE = { arms: [[0, 76.4], [TAU / 3, 58.2], [-TAU / 3, 75.2]], half: 14.3, floor: 11.76 };
  const PLATES = [[0, 70, 13, 104.3, 13.7, 101.4, -19.5, 70, -17.5], [-1, 70, 11.1, 104.4, 14.5, 101.4, -17.1, 70, -15.7],
    [0, 8.4, 84.4, 41.4, 54.9, 20, 14.6, -6.2, 52.5], [-1, 2, -12.4, 24.6, -18.9, 37.9, -49.3, 6.7, -69.4, -7.7, -40.3], [-1, -72.6, 31.5, -40.5, 29.3, -26.8, 1.1, -42.8, -18.6, -70.6, -16.6]];
  function camera(turn, near) {
    const yaw = .231 + turn, pit = .385 + near * .75, roll = -.089, f = 845 * (1 + near * 5), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit), cr = Math.cos(roll), sr = Math.sin(roll);
    const ox = -34 * near, oy = 48 * near;           /* at the end it looks at the lower arm */
    return (x, y, z) => {
      const px = x + ox, py = y + oy, a = px * cy - py * sy, b = px * sy + py * cy, d = b * cp - z * sp, u = b * sp + z * cp, s = f / (278.7 + d);
      return [mix(266, 296, near) + a * s * cr + u * s * sr, mix(124.2, 160, near) + a * s * sr - u * s * cr];
    };
  }
  function drawPlan(c, t) {
    c.save(); c.globalCompositeOperation = "lighten";  /* upper floors let the lower ones through (A-) */
    const near = ease(clamp((t - 3.1) / 1.4)), turn = quiet.matches ? 0 : (t - 2.2) * -.62 * (1 - near * .5), cam = camera(turn, near), q = [];
    const at = (arm, along, side, z) => { const [a, len] = arm, l = along * len, s = side * HOUSE.half; return cam(l * Math.cos(a) - s * Math.sin(a), l * Math.sin(a) + s * Math.cos(a), z); };
    const quad = (arm, a, b, s, e, z, fill) => { q.length = 0; q.push(...at(arm, a, s, z), ...at(arm, b, s, z), ...at(arm, b, e, z), ...at(arm, a, e, z)); poly(c, q, fill); };
    for (const lv of [-1, 0, 1]) {
      const z = lv * HOUSE.floor;
      for (const [p, ...xy] of PLATES) if (p === lv) { q.length = 0; for (let i = 0; i < xy.length; i += 2) q.push(...cam(xy[i], xy[i + 1], z)); poly(c, q, "rgba(32,112,4,.82)"); }
      HOUSE.arms.forEach((arm, k) => {
        quad(arm, 0, 1, -1, 1, z, lv === 1 ? "rgba(0,196,0,.93)" : "rgba(30,172,6,.9)");
        const cols = Math.round(arm[1] / (k === 2 ? 3 : 4.2)), rows = k === 2 ? 4 : 5;
        if (lv < 1) for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
          const n = noise(i * 7 + j * 31 + k * 131 + lv * 57 + 3); if (n < .5) continue;
          quad(arm, (i + .04) / cols, (i + .97) / cols, -1 + (j + .08) * 2 / rows, -1 + (j + .92) * 2 / rows, z, n > .72 ? "#7cd848" : "#52c82a");
        }
      });
      const g = c.createRadialGradient(...cam(0, 0, z), 4, ...cam(0, 0, z), 105 * (1 + near * 3));
      g.addColorStop(0, "rgba(40,250,4,.9)"); g.addColorStop(.5, "rgba(30,236,2,.55)"); g.addColorStop(1, "rgba(20,220,0,0)");
      trace(c, HOUSE.arms.flatMap((arm) => [...at(arm, .62, -1, z), ...at(arm, .62, 1, z)])); c.fillStyle = g; c.fill();
    }
    c.restore();
    text(c, "NIGHT WATCH", 40, 46, "Sans", 17.5, "#9fb4a4", { wide: 1 });
    text(c, "PRESSURE - SENSITIVE", 43, 276, "Sans", 17.5, "#9fb4a4", { wide: .98 });
    tube(c, .16);
    const wash = clamp((t - 4.1) / .4); if (wash) { c.fillStyle = `rgba(118,211,79,${wash * .9})`; c.fillRect(0, 0, W, H); }
  }

  /* Seven-segment figures, leaning, for the clock. */
  const SEVEN = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "fgecd", "abc", "abcdefg", "abcdfg"];
  const STROKE = { a: [0, 0, 1, 0], b: [1, 0, 1, 1], c: [1, 1, 1, 2], d: [0, 2, 1, 2], e: [0, 1, 0, 2], f: [0, 0, 0, 1], g: [0, 1, 1, 1] };
  function figures(c, str, x, y, w, h, pitch, color) {
    c.save(); c.lineCap = "round";
    for (const ch of str) {
      if (ch === ":") { disc(c, x + 1, y + h * .3, 1.8, color); disc(c, x - 1, y + h * .75, 1.8, color); x += pitch * .5; continue; }
      for (const s of SEVEN[ch]) { const [a, b, d, e] = STROKE[s]; line(c, [x + a * w - b * 2, y + b * h / 2, x + d * w - e * 2, y + e * h / 2], color, 2.5); }
      x += pitch;
    }
    c.restore();
  }
  const floorPaint = layer((c) => {
    const across = (y, h, l, m, r) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, l); g.addColorStop(.18, m); g.addColorStop(.5, r); g.addColorStop(.8, m); g.addColorStop(1, l); c.fillStyle = g; c.fillRect(0, y, W, h); };
    across(0, 41, "#041c00", "#124c00", "#1f6c00");
    across(41, 148, "#0c3000", "#3f8c10", "#6ed84a");
    across(189, 131, "#033400", "#0c7400", "#22a000");
    c.fillStyle = "rgba(0,60,0,.35)"; c.fillRect(0, 189, W, 6);
    for (const p of [[29, 41, 37, 41, 24, 189, 10, 189], [207, 41, 214, 41, 210, 189, 203, 189], [386, 41, 393, 41, 397, 189, 390, 189], [562, 41, 570, 41, 584, 189, 574, 189]]) poly(c, p, "#177404");
    poly(c, [214, 42, 386, 42, 391, 189, 210, 189], "#93dcd6");
    poly(c, [220, 48, 299, 48, 297, 183, 217, 183], "#7edc48"); poly(c, [307, 48, 380, 48, 384, 183, 305, 183], "#7edc48");
    poly(c, [299, 48, 307, 48, 305, 183, 297, 183], "#8bdc9e");
    for (const x of [207, 393]) line(c, [x, 189, x + (x - 300) * .1, H], "rgba(120,220,80,.25)", 1.5);
    for (const [a, b] of [[20, 200], [208, 331], [560, 586]]) { c.fillStyle = "#4bc43c"; c.fillRect(a, 264, b - a, 6.5); }
    line(c, [478, 283, 490, 295, 496, 320], "#5cc848", 7);
    const dark = c.createLinearGradient(0, 0, 150, 0); dark.addColorStop(0, "rgba(0,14,0,.4)"); dark.addColorStop(1, "rgba(0,14,0,0)"); c.fillStyle = dark; c.fillRect(0, 0, 150, H);
  });
  const LOAD = 202 / 1945 * Math.PI / 180, START = 203 * Math.PI / 180;   /* both arcs of the still fit this scale (A-) */
  function drawBays(c, at) {
    c.drawImage(floorPaint, 0, 0, W, H);
    for (const b of BAYS) {
      const now = weight(b, at), top = most(b, at), g = c.createLinearGradient(b.x - 70, 0, b.x + 70, 0);
      g.addColorStop(0, "#0a7c06"); g.addColorStop(1, "#04a404");
      disc(c, b.x, b.y, 71, "#096a04"); disc(c, b.x, b.y, 68, g);
      if (top) {
        const arc = (v, w, col) => { c.beginPath(); c.arc(b.x, b.y, 49, START - Math.PI / 2, START - Math.PI / 2 + v * LOAD); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
        arc(top, 17, "rgba(110,150,0,.45)"); arc(now, 17, "#5f9a02");
      }
      disc(c, b.x, b.y, 40, "#0a7c04"); disc(c, b.x + 1, b.y + 2, 38, "#0b9206");
      c.strokeStyle = "#6fd46a"; c.lineWidth = 1.7;
      for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, s = Math.sin(a), k = Math.cos(a); c.beginPath(); c.moveTo(b.x + s * 60, b.y - k * 60); c.lineTo(b.x + s * 66, b.y - k * 66); c.stroke(); }
      const tx = b.x - 40;
      c.fillStyle = "#25d85e"; c.fillRect(tx, 104, 80, 25);
      text(c, b.name, tx + 40, 125, "Sans", 25, "#0c6a16", { wide: 1.12, align: "center", shade: "#5cf08c" });
      [[now, 149], [top, 173]].forEach(([v, y]) => text(c, String(v).padStart(4, "0") + " k.", tx + 14, y, "Sans", 25, "#b4e2ae", { wide: .92, shade: "#0a5406" }));
    }
    disc(c, 520, 238, 51, "#0a640c"); disc(c, 522, 238, 45, "#4d9604");
    c.strokeStyle = "#86c83c"; c.lineWidth = 1.2;
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; c.beginPath(); c.moveTo(522 + Math.sin(a) * 40, 238 - Math.cos(a) * 40); c.lineTo(522 + Math.sin(a) * 45, 238 - Math.cos(a) * 45); c.stroke(); }
    disc(c, 522, 238, 30, "#2a7e02"); ring(c, 522, 238, 29, "#5c9c1c", 1.5); disc(c, 522, 238, 17, "#0f6402");
    const hand = at / RECORD * TAU; line(c, [522 + Math.sin(hand) * 31, 238 - Math.cos(hand) * 31, 522 + Math.sin(hand) * 44, 238 - Math.cos(hand) * 44], "#0c5c08", 5);
    c.fillStyle = "#0b6a16"; c.fillRect(332, 249, 146, 35); c.fillStyle = "#118a1c"; c.fillRect(337, 253, 136, 27);
    figures(c, clock(at), 347, 257, 13, 21, 19, "#063c0c"); figures(c, clock(at), 346, 256, 13, 21, 19, "#c4eccb");
    tube(c, .15, .32);
  }

  /* Door camera, from above: walls traced on the still, the walkers are own. */
  const LENS = {
    optical: { sky: "#c4dce4", floor: ["#46595a", "#9ab4c4"], wall: "#646e88", panel: "#a2ccde", shelf: "#cfe0e4", post: "#7d8eaa", ink: "#10121c", coat: "#1d2029", hat: "#3c3440", bag: "#6a2c22" },
    thermo: { sky: "#8c3c08", floor: ["#c06c50", "#a04a08"], wall: "#a85c22", panel: "#7a2400", shelf: "#641c00", post: "#b87048", ink: "#d08a68", coat: "#d08078", hat: "#6a1c00", bag: "#a04a18" },
  };
  function drawDoor(c, at) {
    const p = LENS[con.lens], g = c.createLinearGradient(0, 40, 0, H);
    g.addColorStop(0, p.floor[0]); g.addColorStop(.7, p.floor[0]); g.addColorStop(1, p.floor[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    poly(c, [143, 26, 456, 10, 455, 22, 144, 40], p.sky); poly(c, [118, 0, 194, 0, 194, 7, 124, 7], p.sky);
    line(c, [360, 60, 435, 260], p.wall, 1.5); line(c, [412, 40, 433, 72], p.ink, 2);
    WALK.forEach(([a, b], i) => {
      const k = (at - a) / (b - a); if (k <= 0 || k >= 1) return;
      const y = mix(-90, 330, k), s = mix(.8, 1.25, k), x = 288 + i * 26 + Math.sin(k * 19) * 3, step = Math.sin(k * 26) * 9;
      c.save(); c.translate(x, y); c.scale(s, s);
      disc(c, 4, 172, 50, "rgba(0,0,0,.22)", 12);
      poly(c, [-34, 92, -6, 92, -9, 160 + step, -38, 164 + step], p.ink); poly(c, [4, 92, 34, 92, 36, 164 - step, 6, 160 - step], p.ink);
      disc(c, -24, 164 + step, 17, p.ink, 9); disc(c, 22, 164 - step, 17, p.ink, 9);
      poly(c, [-40, -4, -16, -20, 18, -20, 44, -4, 52, 66, 42, 112, -40, 112, -52, 66], p.coat);
      line(c, [0, 4, 2, 112], p.ink, 2); line(c, [-40, 6, -50, 66], p.ink, 2); line(c, [42, 6, 52, 66], p.ink, 2);
      if (i) poly(c, [50, 64, 78, 68, 74, 98, 46, 92], p.bag);
      disc(c, 1, -20, 31, p.hat, 21); disc(c, 1, -25, 18, p.coat, 12);
      c.restore();
    });
    poly(c, [0, 28, 45, 30, 78, 8, 118, 0, 142, 0, 162, 90, 178, 320, 0, 320], p.wall); poly(c, [0, 0, 78, 0, 78, 8, 42, 30, 0, 30], p.ink);
    poly(c, [68, 68, 146, 62, 176, 320, 112, 320], p.panel);
    line(c, [125, 52, 158, 296], p.ink, 3); line(c, [139, 142, 151, 142, 155, 226, 146, 226, 139, 142], p.ink, 2);
    for (const s of [[15, 143, 75, 139, 80, 147, 20, 155], [36, 227, 90, 221, 95, 231, 41, 238], [48, 290, 96, 284, 108, 298, 54, 302]]) poly(c, s, p.shelf);
    poly(c, [456, 0, 592, 0, 592, 320, 418, 320, 412, 300], p.post); line(c, [450, 10, 414, 300], p.ink, 2); line(c, [462, 30, 424, 300], p.ink, 1.5);
    poly(c, [482, 44, 548, 40, 505, 268, 440, 266], p.panel); poly(c, [548, 30, 592, 0, 592, 320, 520, 320, 505, 268], p.wall);
    line(c, [506, 30, 446, 262], p.ink, 3); line(c, [470, 115, 486, 115, 470, 198, 452, 198, 470, 115], p.ink, 2);
    for (const s of [[533, 102, 584, 98, 588, 107, 538, 113], [514, 183, 562, 177, 566, 185, 519, 192], [496, 250, 540, 245, 546, 256, 495, 263]]) poly(c, s, p.shelf);
    for (const [x, y] of [[112, 145], [124, 228], [134, 296], [508, 116], [490, 194], [472, 266]]) disc(c, x, y, 2.4, p.ink);
    if (con.lens === "thermo") { c.fillStyle = "rgba(160,70,20,.2)"; c.fillRect(0, 0, W, H); }
    figures(c, clock(at), 452, 286, 10, 16, 15, con.lens === "thermo" ? "#ffc89c" : "#dcecf2");
    tube(c, .2, .62);
  }
  function drawConsole(c) {
    c.fillStyle = "#020300"; c.fillRect(0, 0, W, H);
    if (con.phase === "greet" || con.phase === "login") { drawLogin(c); tube(c, .22, .2); }
    else if (con.phase === "open") { drawLogin(c); drawMenu(c, clamp(con.t / .25)); tube(c, .15); }
    else if (con.phase === "menu") { drawMenu(c); tube(c, .15, .2); }
    else if (con.phase === "plan") drawPlan(c, con.t);
    else if (con.phase === "bays") drawBays(c, con.at);
    else drawDoor(c, con.at);
  }

  /* =====================================================================
     S2. Tracking map: city, globe, road, towers
     ===================================================================== */
  const map = { view: "city", t: 0, unit: 0, target: [311, 132], path: [], drawn: 0, travel: 0, moving: false, mode: 0, auto: 0, gap: 322, speed: 121, closing: false, turn: 0, along: 0, hold: false };
  const UNITS = [{ x: 333, y: 298, a: 0, ring: true }, { x: 235, y: 84, a: 0 }, { x: 382, y: 31, a: Math.PI / 2, ring: true }];
  const AVENUES = [                                  /* centre lines on the frame (A-): [width, points] */
    [6, [15, 8, 40, 22, 60, 37, 100, 60, 150, 87, 200, 107, 250, 131, 300, 150, 327, 158, 380, 168, 440, 178, 500, 183, 540, 184]],
    [6, [172, 0, 166, 24, 158, 52, 150, 87]], [6, [327, 158, 312, 180, 297, 205, 284, 235, 262, 280, 248, 320]],
    [3.4, [338, 155, 380, 135, 440, 107, 510, 80, 592, 42]], [5, [540, 184, 592, 150]], [6, [540, 184, 592, 240]],
    [6, [532, 0, 556, 52]], [5, [0, 158, 18, 172, 35, 225, 55, 275, 75, 320]], [4, [35, 220, 62, 213, 73, 240]], [5, [24, -4, 15, 8, 0, 30]],
  ];
  const LANES = [                                    /* the oblique lanes of the still, measured one by one (A-) */
    [78, 115, 107, 107], [72, 137, 118, 130], [60, 153, 98, 142, 150, 118], [62, 159, 104, 150], [40, 168, 84, 160, 125, 157], [40, 186, 90, 176, 130, 166], [92, 104, 100, 135, 126, 204],
    [84, 116, 96, 160, 112, 205], [130, 170, 190, 156], [128, 190, 190, 168], [75, 297, 150, 272, 200, 250, 222, 240], [100, 309, 165, 285, 222, 262], [300, 262, 318, 277], [420, 18, 480, 45, 530, 80, 592, 104],
  ];
  /* A point along a line; outside 0..1 it goes on straight. */
  function walk(flat) {
    const p = pairs(flat), at = [0];
    for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const len = at[at.length - 1];
    const f = (t) => { const d = t * len; let i = 1; while (i < at.length - 1 && at[i] < d) i++; const k = (d - at[i - 1]) / (at[i] - at[i - 1] || 1); return [mix(p[i - 1][0], p[i][0], k), mix(p[i - 1][1], p[i][1], k)]; };
    f.len = len; return f;
  }
  function inside(p, x, y) {
    let r = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r;
    return r;
  }
  const streets = [], rays = [];                     /* along and across: the first are lighter, the second darker (A-) */
  for (const q of Object.values(SHAPES.city)) {
    const near = walk(q.near), far = walk(q.far), at = (u, v) => { const a = near(u), b = far(u); return [mix(a[0], b[0], v), mix(a[1], b[1], v)]; };
    /* each street runs one step past the edge of its quarter, to reach the avenue */
    const cut = (n, f, row) => {
      const p = [], kept = []; for (let i = 0; i <= n; i++) { const [x, y] = f(i / n); p.push([+x.toFixed(1), +y.toFixed(1)]); kept.push(inside(q.clip, x, y)); }
      let run = []; for (let i = 0; i <= n + 1; i++) { if (i <= n && (kept[i] || kept[i - 1] || kept[i + 1])) run.push(...p[i]); else { if (run.length > 5) (row ? streets : rays).push(run); run = []; } }
    };
    for (const u of q.across) cut(42, (t) => at(u, mix(-.1, 1, t)));
    for (const v of q.along) cut(66, (t) => at(mix(-.06, 1.06, t), v), true);
  }
  const cityPaint = layer((c) => {
    const g = c.createRadialGradient(290, 150, 60, 290, 150, 370);
    g.addColorStop(0, "#14e600"); g.addColorStop(.55, "#0ccc00"); g.addColorStop(1, "#006c00"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    poly(c, [532, 0, 592, 0, 592, 42, 556, 52], "#007400"); poly(c, [540, 184, 592, 150, 592, 240], "#009000");
    poly(c, [0, 158, 18, 172, 35, 225, 47, 264, 0, 268], "#004e00");
    for (let i = 0; i < 9; i++) line(c, [0, 182 + i * 10.5, 24 + i * 2.6, 176 + i * 10], "#022c00", 2);
    c.save(); trace(c, [592, 246, 572, 262, 530, 295, 505, 320, 592, 320]); c.clip(); c.fillStyle = "#014400"; c.fillRect(500, 240, 92, 80);
    for (let i = 0; i < 90; i++) { const x = 505 + noise(i) * 90, y = 245 + noise(i + 200) * 75, a = noise(i + 400) * TAU; line(c, [x, y, x + Math.cos(a) * 9, y + Math.sin(a) * 9], i % 3 ? "#022400" : "#1c7c0a", 1.2); }
    c.restore();
    c.lineCap = c.lineJoin = "round";
    for (const s of rays) line(c, s.map((v, i) => v + (i % 2 ? .6 : -1.5)), "rgba(0,104,0,.6)", 2.5);
    for (const s of streets) line(c, s.map((v, i) => v + (i % 2 ? 1.9 : -.4)), "rgba(0,104,0,.62)", 2.2);
    for (const s of LANES) line(c, s.map((v, i) => v + (i % 2 ? 1.6 : -.8)), "rgba(0,90,0,.6)", 2);
    for (const s of rays) line(c, s, "rgba(84,226,16,.5)", 1);
    for (const s of streets) line(c, s, "rgba(112,232,28,.8)", 1.2);
    for (const s of LANES) line(c, s, "rgba(110,226,20,.75)", 1.2);
    for (const [w, p] of AVENUES) line(c, p, "#007600", w);
    poly(c, [38, 224, 61, 217, 72, 243, 98, 320, 76, 320, 56, 274], "#0ad000");
    poly(c, [0, 268, 46, 262, 78, 320, 0, 320], "#000a00"); poly(c, [43, 278, 56, 279, 60, 296, 50, 297], "#0a7400");
    const v = c.createRadialGradient(300, 160, 190, 300, 160, 370); v.addColorStop(0, "rgba(0,30,0,0)"); v.addColorStop(1, "rgba(0,24,0,.72)"); c.fillStyle = v; c.fillRect(0, 0, W, H);
  });
  /* Crossings of the drawn streets, so that a route can follow them. */
  const net = (() => {
    const lines = [...streets, ...rays, ...AVENUES.slice(0, 6).map((a) => a[1])], grid = new Map(), hits = lines.map(() => []), nodes = [], ids = new Map();
    const node = (x, y) => { const k = Math.round(x) + "," + Math.round(y); if (!ids.has(k)) { ids.set(k, nodes.length); nodes.push({ x, y, to: [] }); } return ids.get(k); };
    lines.forEach((l, n) => { for (let i = 2; i < l.length; i += 2) { const s = [n, i / 2 - 1, l[i - 2], l[i - 1], l[i], l[i + 1]], x1 = Math.min(s[2], s[4]) >> 4, x2 = Math.max(s[2], s[4]) >> 4, y1 = Math.min(s[3], s[5]) >> 4, y2 = Math.max(s[3], s[5]) >> 4; for (let gx = x1; gx <= x2; gx++) for (let gy = y1; gy <= y2; gy++) { const k = gx * 100 + gy; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); } } });
    for (const cell of grid.values()) for (let i = 0; i < cell.length; i++) for (let j = i + 1; j < cell.length; j++) {
      const [n, a, x1, y1, x2, y2] = cell[i], [m, b, x3, y3, x4, y4] = cell[j]; if (n === m) continue;
      const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3); if (Math.abs(d) < 1e-6) continue;
      const s = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d, t = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
      if (s < 0 || s > 1 || t < 0 || t > 1) continue;
      const id = node(x1 + s * (x2 - x1), y1 + s * (y2 - y1)); hits[n].push([a + s, id]); hits[m].push([b + t, id]);
    }
    const join = (a, b) => { if (a === b) return; const w = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y); nodes[a].to.push([b, w]); nodes[b].to.push([a, w]); };
    for (const h of hits) { h.sort((a, b) => a[0] - b[0]); for (let i = 1; i < h.length; i++) join(h[i - 1][1], h[i][1]); }
    /* keep the largest connected part */
    const seen = new Array(nodes.length).fill(-1); let best = 0, most = 0;
    nodes.forEach((_, i) => { if (seen[i] >= 0) return; const stack = [i]; let n = 0; seen[i] = i; while (stack.length) { const k = stack.pop(); n++; for (const [m] of nodes[k].to) if (seen[m] < 0) { seen[m] = i; stack.push(m); } } if (n > most) { most = n; best = i; } });
    nodes.forEach((n, i) => { n.main = seen[i] === best; });
    return nodes;
  })();
  function nearest(x, y) { let b = -1, d = 1e9; net.forEach((n, i) => { if (!n.main) return; const e = (n.x - x) ** 2 + (n.y - y) ** 2; if (e < d) { d = e; b = i; } }); return b; }
  function route(from, to) {
    const cost = new Float64Array(net.length).fill(Infinity), prev = new Int32Array(net.length).fill(-1), heap = [[0, from]]; cost[from] = 0;
    const push = (e) => { let i = heap.push(e) - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const p = (i - 1) >> 1; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let k = i, a = 2 * i + 1; if (heap[a] && heap[a][0] < heap[k][0]) k = a; if (heap[a + 1] && heap[a + 1][0] < heap[k][0]) k = a + 1; if (k === i) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } } return top; };
    while (heap.length) { const [d, i] = pop(); if (i === to) break; if (d > cost[i]) continue; for (const [j, w] of net[i].to) if (d + w < cost[j]) { cost[j] = d + w; prev[j] = i; push([d + w, j]); } }
    const p = []; for (let i = to; i >= 0; i = prev[i]) p.unshift(net[i].x, net[i].y);
    return p;
  }
  function plot() {
    const u = UNITS[map.unit], p = route(nearest(u.x, u.y - (u.ring ? 24 : 0)), nearest(...map.target));
    map.path = [u.x, u.y, ...p]; map.course = walk(map.path); map.drawn = 0; map.travel = 0; map.moving = false; beep(740, 0, .3, "sine"); refresh();
  }
  function aim(x, y) { if (map.moving) return; const n = net[nearest(x, y)]; map.target = [n.x, n.y]; map.path = []; plot(); }
  function nudge(dx, dy) {
    const [x, y] = map.target; let b = null, best = 1e9;
    for (const n of net) { if (!n.main) continue; const ex = n.x - x, ey = n.y - y, f = ex * dx + ey * dy, s = Math.abs(ex * dy - ey * dx); if (f > 5 && f + s * 2.5 < best) { best = f + s * 2.5; b = n; } }
    if (b) aim(b.x, b.y);
  }
  function marker(c, x, y, a, circle, r = 20) {
    c.save(); c.translate(x, y); if (circle) ring(c, 0, 0, r, "#a8e03c", 3.6);
    c.rotate(a); poly(c, [0, -14 * r / 20, 14 * r / 20, 9 * r / 20, -14 * r / 20, 9 * r / 20], "#d6d60c"); c.restore();
  }
  function drawCity(c) {
    c.drawImage(cityPaint, 0, 0, W, H);
    if (map.path.length) {
      const n = Math.max(2, Math.ceil(map.course.len / 3)), pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n; if (t > map.drawn) break; pts.push(...map.course(t)); }
      const full = map.drawn >= 1 ? map.path : pts;
      c.lineJoin = "miter"; glow(c, "#10ff80", 3, () => line(c, full, "#58f49a", 3.4)); line(c, full, "#84ffc0", 1.4);
    }
    const [tx, ty] = map.target; ring(c, tx, ty, 6, "#c8ffe4", 1.6); line(c, [tx - 11, ty, tx - 4, ty], "#c8ffe4", 1.4); line(c, [tx + 4, ty, tx + 11, ty], "#c8ffe4", 1.4);
    UNITS.forEach((u, i) => {
      const [x, y] = i === map.unit && map.travel ? map.course(map.travel) : [u.x, u.y]; marker(c, x, y, u.a, u.ring);
      if (i === map.unit) disc(c, x, y + 1.5, 2.6, "#0a6a00");
    });
  }

  /* Globe: projection fitted on the still (A-): 19 parallels, 19 meridians. */
  function globe(lat, lon) {
    const x = Math.cos(lat) * Math.sin(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon), Y = y * .882 - z * .4715, Z = z * .882 + y * .4715, s = 173 / (1 - .215 * Z);
    return [300.2 + x * s, 155.3 - Y * s * 1.018, Z];
  }
  const MODES = ["Tracking", "Guidance", "Auto"];
  const SATS = [[297, 52, 12], [133, 96, 9], [234, 114, 7.5], [328, 108, 7.5], [450, 79, 10], [480, 153, 10], [224, 185, 13], [230, 218, 8], [347, 210, 7.5], [138, 223, 9], [245, 287, 8], [407, 283, 11], [370, 3, 10]];
  const DARTS = [[112, 113, 142, 112, 128, 123], [80, 166, 96, 160, 96, 171], [98, 226, 107, 216, 118, 226], [188, 258, 218, 266, 188, 280], [190, 89, 206, 85, 200, 92], [276, 77, 284, 72, 291, 77], [357, 80, 376, 75, 378, 84], [494, 209, 502, 189, 528, 202], [495, 143, 510, 144, 505, 150], [440, 253, 450, 243, 457, 257], [327, 284, 338, 277, 336, 288], [440, 103, 452, 99, 450, 107]];
  function drawGlobe(c) {
    c.fillStyle = "#020102"; c.fillRect(0, 0, W, H);
    const n = 48, rows = [], poles = [], run = (set, f) => { let p = f(0); for (let i = 1; i <= n; i++) { const q = f(i / n); set.push([p[0], p[1], q[0], q[1]]); p = q; } };
    for (let i = 0; i < 19; i++) { const lat = (i + .5) * Math.PI / 19 - Math.PI / 2; run(rows, (t) => globe(lat, t * TAU)); }
    for (let i = 0; i < 19; i++) { const lon = (i + .875) * TAU / 19 + map.turn; run(poles, (t) => globe((t - .5) * Math.PI, lon)); }
    for (const [set, col, w] of [[poles, "#566a6c", 2.1], [rows, "#a0b8bc", 1.6]]) { c.beginPath(); for (const s of set) { c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); } c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
    for (const [x, y, r] of SATS) disc(c, x, y, r, "#a9d8b0");
    for (const d of DARTS) poly(c, d, "#b2d6d0");
    ring(c, 302, 118, 34, "#8fc4cc", 3, 15); poly(c, [284, 107, 334, 118, 284, 131], "#86bcc4"); disc(c, 300, 155, 21.5, "#93d4e6");
    const Y = "#a29c1c", put = (s, x, y, wide = .98) => text(c, s, x, y, "Map", 15, Y, { wide });
    put("Worldwide Fixing Service", 27, 33, 1); put("Rev 1.08c", 78, 49);
    put("North    41.22.58.", 453, 43); put("East       2.08.31.", 453, 59); put("Height    12.0m.", 453, 74, 1.02); put("21:34:20   fix 13", 461, 105, 1.02);
    c.fillStyle = "rgba(4,34,8,.8)"; c.fillRect(445, 222, 126, 60);
    c.fillStyle = "rgba(0,112,14,.85)"; c.fillRect(445, 222 + map.mode * 19.5, 126, 24);
    MODES.forEach((m, i) => text(c, "* " + m, 457, 240 + i * 19.7, "Map", 18, i === map.mode ? "#c8d86c" : Y, { wide: 1.02 }));
    tube(c, .16);
  }

  /* Road, two traced shots: from above (033) and the junction (035). */
  const JUNCTION = {
    green: [[43, 0, 68, 0, 85, 38, 108, 75, 140, 130, 160, 150, 225, 245, 243, 320, 232, 320, 205, 250, 130, 150, 95, 95, 78, 55], [0, 71, 60, 61, 235, 33, 340, 15, 480, -4, 560, -10, 480, 6, 285, 37, 235, 44, 80, 71, 0, 83],
      [470, 5, 480, -4, 505, 0, 592, 42, 592, 52, 565, 52], [178, 54, 195, 50, 245, 100, 232, 102], [40, 176, 140, 148, 150, 152, 150, 160, 95, 178, 0, 178], [285, 0, 310, 0, 390, 50, 465, 103, 592, 188, 592, 212, 578, 208, 430, 103, 360, 45],
      [490, 120, 592, 100, 592, 112, 515, 134], [312, 118, 430, 103, 440, 104, 370, 118, 315, 128], [343, 143, 370, 137, 475, 226, 445, 226], [0, 180, 30, 176, 60, 176, 0, 186]],
    olive: [[230, 0, 268, 0, 290, 55, 310, 120, 318, 160, 328, 200, 325, 320, 243, 320, 252, 250, 262, 200, 260, 120, 255, 60], [345, 0, 380, 0, 335, 50, 290, 55, 300, 40], [215, 150, 245, 160, 225, 185, 150, 262, 92, 320, 20, 320, 80, 262, 150, 205], [592, 205, 592, 290, 560, 290, 520, 252], [418, 320, 460, 300, 505, 320]],
    top: [0, 10, 60, 30, 150, 68, 240, 108, 330, 145, 420, 198, 480, 225, 592, 293, 592, 320, 538, 320, 500, 300, 420, 262, 320, 232, 250, 222, 150, 217, 0, 216, 0, 178, 290, 178, 200, 132, 110, 90, 0, 38],
    slot: [312, 205, 430, 205, 465, 226, 307, 226], drop: [14, 27],
  };
  const shaded = (s) => layer((c) => {
    const drop = s.top.map((v, i) => v + s.drop[i % 2]);
    s.green.forEach((p) => { const g = c.createLinearGradient(p[0], p[1], p[0] + 160, p[1] + 150); g.addColorStop(0, "#02cc50"); g.addColorStop(1, "#06e85c"); poly(c, p, g); });
    c.globalCompositeOperation = "source-atop"; s.olive.forEach((p) => poly(c, p.map((v, i) => v + (i % 2 ? 18 : -8)), "rgba(0,70,6,.8)")); poly(c, drop, "rgba(0,70,6,.8)");
    c.globalCompositeOperation = "source-over";
    c.drawImage(layer((o) => { s.olive.forEach((p, i) => poly(o, p, i > 1 && i < 3 ? "#417e00" : "#529c00")); o.globalCompositeOperation = "source-atop"; poly(o, drop, "rgba(6,74,2,.85)"); }), 0, 0, W, H);
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#64c200"); g.addColorStop(1, "#6cd400"); poly(c, s.top, g); poly(c, s.slot, "#0a8a02");
  });
  const junctionPaint = shaded(JUNCTION);
  const LINE_OUT = walk([508, 262, 470, 238, 408, 206, 340, 172, 300, 152, 240, 126, 145, 80, 60, 46, -20, 14]);
  const CHASERS = [[284, 158, 0, "#7fdcaa"], [408, 176, 1, "#58d890"], [488, 210, 2, "#6cdca4"], [412, 240, 3, "#9cecff"], [508, 285, 3, "#9cecff"]];
  const gapText = () => { const s = Math.max(0, Math.round(map.gap)); return "00:" + String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
  function board(c, x, y) {                          /* the green status board (A-); own words */
    c.fillStyle = "rgba(0,152,0,.94)"; c.fillRect(x, y, W - x, 53);
    const t = (s, dx, dy) => text(c, s, x + dx, y + dy, "Map", 23, "#b4ecb0", { wide: 1.06, shade: "#0a5a08" });
    t("Mark", 13, 21); t(`${Math.round(map.speed)} km/h`, 104, 21); t(`Chase=>${gapText()} =>Mark`, 13, 46);
  }
  function drawJunction(c) {
    c.fillStyle = "#020100"; c.fillRect(0, 0, W, H); c.drawImage(junctionPaint, 0, 0, W, H);
    const sign = (s, x, y, size, up) => { c.save(); c.transform(1, -.13, 0, 1, x, y); poly(c, up ? [0, 8, 12, -26, 26, 8] : [0, 0, 24, -26, 24, 9], "#d4d8b8"); text(c, s, 29, 6, "Map", size, "#dfe6d8", { wide: .82, shade: "#5a7a50" }); c.restore(); };
    c.save(); c.transform(1, -.1, 0, .5, 147, 210); poly(c, [0, 0, 16, -13, 16, 4], "#1c6c02"); text(c, "J40.", 22, 4, "Map", 32, "#2c7c04", { wide: 1 }); c.restore();
    sign("J40.", 126, 172, 38); sign("J41.", 322, 134, 34, true);
    ring(c, 145, 78, 17, "#2c8c04", 3, 9); poly(c, [98, 33, 145, 24, 145, 44, 136, 60, 128, 48, 110, 46], "#0a7a08"); poly(c, [128, 48, 144, 45, 138, 60], "#d8c81c"); text(c, "SE", 115, 44, "Map", 20, "#c8c820", { turn: -.12 });
    const [mx, my] = LINE_OUT(clamp(.404 + (10 - map.gap) * .0157));   /* at 10 s it stands where the still has it */
    disc(c, mx, my + 10, 17, "rgba(20,96,0,.8)", 8); ring(c, mx, my, 16, "#d8e85c", 3, 9); poly(c, [mx - 14, my, mx + 9, my - 7, mx + 9, my + 7], "#f0f0b0");
    for (const [x, y, row, col] of CHASERS) {
      const k = Math.max(0, map.gap - 10) * 9, dx = x + k * (row === 2 ? .8 : .9), dy = y + k * .5, down = row > 1;
      poly(c, (down ? [dx - 16, dy - 8, dx + 14, dy - 10, dx + 10, dy + 12] : [dx - 16, dy, dx + 10, dy - 14, dx + 10, dy + 14]).map((v, i) => v + (i % 2 ? 11 : 12)), "rgba(6,70,4,.5)");
      poly(c, down ? [dx - 16, dy - 8, dx + 14, dy - 10, dx + 10, dy + 12] : [dx - 16, dy, dx + 10, dy - 14, dx + 10, dy + 14], col);
    }
    board(c, 286, 52);
    if (map.gap <= 10.5) { c.fillStyle = "rgba(4,140,4,.95)"; c.fillRect(36, 245, 376, 32); text(c, "CLOSE  EVERY  LANE !!!", 50, 269, "Map", 26, "#b8f0d8", { wide: 1.11, shade: "#0a5a08" }); }
    tube(c, .13, .25);
  }
  /* The cross streets slide between the two measured places, so the road moves. */
  const CROSS = { left: [[0, 42, 168, 30, 174, 54, 0, 66], [0, 275, 242, 241, 262, 300, 0, 337]], right: [[262, 21, 480, 3, 592, -6, 592, 12, 480, 23, 275, 40], [392, 220, 500, 204, 592, 191, 592, 246, 500, 258, 428, 270]] };
  function drawBird(c) {
    c.fillStyle = "#020300"; c.fillRect(0, 0, W, H);
    for (let k = -2; k < 3; k++) for (const [a, b] of [CROSS.left, CROSS.right]) {
      const s = k + map.along % 1; if (s < -.35 || s > 1.7) continue;
      const p = a.map((v, i) => mix(v, b[i], s)), g = c.createLinearGradient(0, 0, W, 0);
      for (let i = 4; i > 0; i--) poly(c, p.map((v, j) => v - (j % 2 ? i * 6 * clamp(s + .3) : 0)), `rgba(0,110,14,${.34 - i * .05})`);
      g.addColorStop(0, "#025c10"); g.addColorStop(.2, "#04cc64"); g.addColorStop(.5, "#0ae082"); g.addColorStop(.8, "#04cc64"); g.addColorStop(1, "#026414"); poly(c, p, g);
    }
    poly(c, [500, 22, 522, 20, 592, 44, 592, 52, 564, 52], "#048a3a");
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#04c460"); g.addColorStop(.6, "#10e88c"); g.addColorStop(1, "#04c860");
    poly(c, [154, 0, 180, 0, 240, 145, 275, 220, 316, 320, 270, 320, 238, 232, 180, 70, 165, 30], g);
    poly(c, [178, 0, 188, 0, 250, 140, 335, 320, 316, 320, 275, 220, 240, 145], "#0a6c06");
    const l = c.createLinearGradient(180, 0, 460, 320); l.addColorStop(0, "#64c400"); l.addColorStop(.5, "#86e400"); l.addColorStop(1, "#64c000");
    poly(c, [187, 0, 248, 0, 284, 57, 350, 153, 400, 225, 463, 320, 335, 320, 250, 140], l);
    text(c, "Bird's eye", 40, 56, "Map", 32, "#7fae9c", { wide: .96, shade: "#0a5a20" });
    text(c, "J41.", 296, 137, "Map", 42, "#dcead0", { wide: .92, shade: "#6a8a5c" });
    ring(c, 301, 176, 52, "#2a8a04", 3, 21); poly(c, [276, 184, 281, 172, 340, 174, 350, 178], "#1c8a02");
    ring(c, 301, 149, 52, "#cfe40c", 4, 23); poly(c, [262, 159, 285, 134, 322, 134, 344, 158], "rgba(206,214,10,.85)"); disc(c, 301, 147, 17, "#9ce00c", 9);
    board(c, 285, 53);
    text(c, "*No Extras .", 385, 252, "Map", 23, "#8fc8a4", { wide: 1.06 }); text(c, "*Tracking MODE", 385, 279, "Map", 24, "#8fc8a4", { wide: 1.02 });
    tube(c, .17, .6);
  }

  /* Towers: faces traced on the still (038). */
  const FACES = [
    [[0, 72, 50, 62, 170, 75, 240, 120, 130, 135, 0, 170], "#1cc80c", "#0cb404"], [[0, 170, 130, 136, 205, 160, 232, 235, 230, 262, 172, 281, 100, 240, 0, 190], "#06a404", "#04dc02"], [[125, 262, 232, 243, 230, 262, 172, 281], "#04d020", "#06d488"],
    [[190, 0, 245, 0, 240, 126, 222, 126, 205, 72], "#04e800", "#02cc00"], [[245, 0, 268, 0, 268, 130, 240, 126], "#02a400", "#02a800"], [[222, 126, 240, 126, 268, 130, 266, 165, 258, 178, 228, 160], "#0ce088", "#049858"],
    [[326, 0, 376, 0, 336, 128, 318, 120, 318, 70], "#04d400", "#04c800"], [[318, 120, 336, 128, 330, 150, 318, 142], "#0ab850", "#07a870"],
    [[372, 98, 394, 106, 366, 150, 338, 150], "#04c800", "#02c400"], [[330, 168, 356, 170, 275, 320, 247, 320, 262, 270], "#02a800", "#04dc04"], [[326, 230, 348, 236, 334, 256, 320, 250], "#047c04", "#047004"],
    [[482, 0, 592, 0, 592, 112, 502, 181, 440, 160, 362, 222, 353, 206, 418, 108], "#04d800", "#04ec00"], [[492, 15, 592, 50, 588, 122, 476, 76], "#30f000", "#28e404"], [[356, 200, 392, 140, 402, 150, 362, 222], "#04e070", "#06d47c"],
    [[440, 158, 522, 194, 535, 212, 524, 250, 516, 302, 340, 319, 308, 300, 312, 288, 362, 222], "#0cd400", "#0ae400"], [[400, 240, 524, 250, 516, 302, 480, 300], "#10b800", "#0aa800"], [[308, 300, 318, 280, 330, 306, 345, 320, 335, 320], "#08e87c", "#04d850"],
    [[50, 245, 155, 318, 160, 320, 100, 320, 57, 285], "#04ec00", "#04e400"], [[496, 184, 534, 226, 580, 300, 556, 284, 520, 244], "#06e000", "#08f000"],
  ];
  const towersPaint = layer((c) => {
    c.fillStyle = "#022800"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 46; i++) { const a = noise(i + 9) * TAU, r = 60 + noise(i + 70) * 200, x = 300 + Math.cos(a) * r, y = 160 + Math.sin(a) * r * .7, l = 60 + noise(i + 30) * 160, s = 7 + noise(i + 50) * 22, ux = Math.cos(a), uy = Math.sin(a); poly(c, [x - uy * s * .3, y + ux * s * .3, x + uy * s * .3, y - ux * s * .3, x + ux * l + uy * s, y + uy * l - ux * s, x + ux * l - uy * s, y + uy * l + ux * s], `rgba(2,${90 + noise(i) * 70 | 0},2,.5)`); }
    poly(c, [208, 150, 300, 92, 262, 200, 220, 240, 170, 300, 60, 210, 90, 205], "rgba(0,26,0,.75)");
    for (const [p, a, b] of FACES) { const ys = p.filter((_, i) => i % 2), g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys)); g.addColorStop(0, a); g.addColorStop(1, b); poly(c, p, g); }
  });
  function drawTowers(c) {
    const k = map.along % 1, near = k > .28 && k < .78, x = mix(420, 158, k), y = mix(0, 320, k);
    c.drawImage(towersPaint, 0, 0, W, H);
    line(c, [420, 0, 158, 320], "#8fdcc8", 3.6);
    ring(c, x, y, 32, "#a4c408", 4.5, 25); poly(c, [x - 31, y + 4, x + 6, y - 12, x + 12, y + 14], "#a8bc08"); disc(c, x + 3, y, 14, "#48dc08", 12);
    poly(c, [x + 4, y - 40, x + 22, y - 35, x + 10, y - 22], "#c8b414"); text(c, "306", x - 4, y - 50, "Map", 25, "#a8a814", { turn: .24, wide: .95 });
    if (near) {
      c.fillStyle = "rgba(6,120,4,.82)"; c.fillRect(53, 38, 145, 30); c.fillRect(8, 74, 234, 50);
      const t = (s, tx, ty, w = 1.1) => text(c, s, tx, ty, "Map", 21, "#8ca00c", { wide: w });
      t("HAZARD!!", 72, 60); t("Tall Towers Ahead!", 31, 94); t("Hold Your Distance!!!", 12, 117, 1.18);
    }
    tube(c, .09, .22);
  }

  function toView(v) { map.view = v; map.t = 0; map.auto = 0; if (v === "road") Object.assign(map, { gap: 322, speed: 121, closing: false }); if (v === "towers") map.along = 0; map.hold = false; if (v === "city" && !map.path.length) plot(); refresh(); }
  function send() { if (map.drawn >= 1 && !map.moving && map.travel < 1) { map.moving = true; refresh(); } }
  function pickMode() { beep(1100); const m = map.mode; if (m === 2) { toView("road"); map.auto = 1; } else toView(m === 1 ? "city" : "road"); }
  function mapTick(dt) {
    map.t += dt;
    if (map.view === "city") {
      if (map.path.length && map.drawn < 1 && (map.drawn = quiet.matches ? 1 : Math.min(1, map.drawn + dt / 2)) === 1) refresh();       /* two seconds (A-) */
      if (map.moving && (map.travel = Math.min(1, map.travel + dt * 60 / map.course.len)) === 1) { map.moving = false; beep(1320, 0, .2, "sine"); refresh(); }
    }
    if (map.view === "globe" && !quiet.matches) map.turn += dt * .12;
    if (map.view === "road" && map.gap > 0) {
      const before = map.gap; map.gap = Math.max(0, map.gap - dt * (map.closing || map.auto ? (map.gap > 34 ? 60 : 4) : 1));
      map.speed = clamp(map.speed + (noise(Math.floor(map.t * 5)) - .48) * dt * 14, 116, 134);
      if (!quiet.matches) map.along += dt * .5;
      if ((before > 30 && map.gap <= 30) || (before > 10.5 && map.gap <= 10.5) || map.gap === 0) { beep(880); refresh(); }
      if (map.gap === 0 && map.auto) { toView("towers"); map.auto = 2; }
    }
    if (map.view === "towers" && !map.hold) {
      const near = map.along > .28 && map.along < .78; map.along = Math.min(.999, map.along + dt * .09);
      if (near !== (map.along > .28 && map.along < .78)) { beep(520); beep(520, .2); refresh(); }
      if (map.along >= .999 && !map.hold) { if (map.auto) toView("city"); else { map.along = 0; } }
    }
  }
  function drawMap(c) {
    if (map.view === "city") drawCity(c); else if (map.view === "globe") drawGlobe(c);
    else if (map.view === "towers") drawTowers(c); else if (map.gap > 30) drawBird(c); else drawJunction(c);
  }

  /* =====================================================================
     S4. Scan: a rectangle sweeps through a brain and builds it
     ===================================================================== */
  const scan = { at: 0, play: true, spots: 0, t: 0, step: -1 };
  /* Own bitmap letters, 5 x 7, one number for each row. */
  const BITS = { A: "4,10,17,17,31,17,17", B: "30,17,17,30,17,17,30", C: "14,17,16,16,16,17,14", D: "30,17,17,17,17,17,30", E: "31,16,16,30,16,16,31", F: "31,16,16,30,16,16,16", G: "14,17,16,23,17,17,14", H: "17,17,17,31,17,17,17", I: "14,4,4,4,4,4,14", J: "7,2,2,2,2,18,12", K: "17,18,20,24,20,18,17", L: "16,16,16,16,16,16,31", M: "17,27,21,21,17,17,17", N: "17,25,21,19,17,17,17", O: "14,17,17,17,17,17,14", P: "30,17,17,30,16,16,16", Q: "14,17,17,17,21,18,13", R: "30,17,17,30,20,18,17", S: "15,16,16,14,1,1,30", T: "31,4,4,4,4,4,4", U: "17,17,17,17,17,17,14", V: "17,17,17,17,17,10,4", W: "17,17,17,21,21,21,10", X: "17,17,10,4,10,17,17", Y: "17,17,10,4,4,4,4", Z: "31,1,2,4,8,16,31", 0: "14,17,19,21,25,17,14", 1: "4,12,4,4,4,4,14", 2: "14,17,1,6,8,16,31", 3: "30,1,1,14,1,1,30", 4: "2,6,10,18,31,2,2", 5: "31,16,30,1,1,17,14", 6: "6,8,16,30,17,17,14", 7: "31,1,2,4,8,8,8", 8: "14,17,17,14,17,17,14", 9: "14,17,17,15,1,2,12", ":": "0,4,0,0,0,4,0", ".": "0,0,0,0,0,12,12", "-": "0,0,0,31,0,0,0", "+": "0,4,4,31,4,4,0" };
  for (const k in BITS) BITS[k] = BITS[k].split(",").map(Number);
  function bits(c, s, x, y, w, h, color) {
    const px = w / 6, py = h / 7, tall = h > 20 ? 1.1 : .86; c.fillStyle = color;
    for (const ch of s) { const b = BITS[ch]; if (b) for (let r = 0; r < 7; r++) for (let k = 0; k < 5; k++) if (b[r] >> (4 - k) & 1) c.fillRect(x + k * px, y + r * py, px * 1.3, py * tall); x += w; }
  }
  /* The rectangle on the two stills; it moves in a straight line through them (A-). */
  const PLANE_A = [192, 83, 404, -25, 419, 157, 180, 246], PLANE_B = [245, 133, 461, 36, 494, 263, 237, 332], S0 = -.5, S1 = 1.16, SLICES = 46;
  const planeAt = (s) => PLANE_A.map((v, i) => mix(v, PLANE_B[i], s));
  function squareTo(q) {                             /* unit square to a quadrilateral */
    const [x0, y0, x1, y1, x2, y2, x3, y3] = q, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1;
    const g = (dx3 * dy2 - dx2 * dy3) / d, h = (dx1 * dy3 - dx3 * dy1) / d, a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, e = y1 - y0 + g * y1, f = y3 - y0 + h * y3;
    return (u, v) => { const w = g * u + h * v + 1; return [(a * u + b * v + x0) / w, (e * u + f * v + y0) / w]; };
  }
  /* Both outlines as 72 radii, to pass from one to the other. */
  const HULL = ["a", "b"].map((k) => { const f = walk([...SHAPES.brain[k].hull, SHAPES.brain[k].hull[0], SHAPES.brain[k].hull[1]]), r = new Array(72).fill(0); for (let i = 0; i < 1200; i++) { const [x, y] = f(i / 1200), a = Math.atan2(y - 240, x - 290), n = Math.floor((a / TAU + 1) % 1 * 72); r[n] = Math.max(r[n], Math.hypot(x - 290, y - 240)); } return r; });
  const girth = (s) => s < 0 ? Math.sqrt(clamp(1 - (s / (S0 - .06)) ** 2)) : s > 1 ? Math.sqrt(clamp(1 - ((s - 1) / .4) ** 2)) : 1;
  function slice(c, s, live) {
    const to = squareTo(planeAt(s)), k = clamp(s), size = girth(s), q = [], put = (flat) => { const p = []; for (let i = 0; i < flat.length; i += 2) p.push(...to((290 + (flat[i] - 290) * size) / 600, (240 + (flat[i + 1] - 240) * size) / 520)); return p; };
    for (let i = 0; i < 72; i++) { const a = (i + .5) / 72 * TAU, r = mix(HULL[0][i], HULL[1][i], k) * (1 + (noise(i * 3 + Math.round(s * 30)) - .5) * .06); q.push(290 + Math.cos(a) * r, 240 + Math.sin(a) * r); }
    const hull = put(q), around = [...hull, hull[0], hull[1]];
    if (!live) { poly(c, hull, "#000"); return; }
    poly(c, hull, "#032003"); c.filter = `blur(${(1.1 * unit).toFixed(1)}px)`;
    LIGHTS.forEach((color, n) => { for (const [side, w] of [["a", 1 - k], ["b", k]]) if (w > .02) { c.globalAlpha = w; shape(c, SHAPES.brain[side].levels[n].map(put), color); } });
    c.globalAlpha = 1; c.filter = "none";
    glow(c, "#10c010", 5, () => line(c, around, "#17a817", 3)); line(c, around, "#46e046", 1.1);
  }
  const LIGHTS = ["#064206", "#0a660a", "#109610", "#22c422"];
  function shape(c, list, color) { c.beginPath(); for (const f of list) { for (let i = 0; i < f.length; i += 2) c[i ? "lineTo" : "moveTo"](f[i], f[i + 1]); c.closePath(); } c.fillStyle = color; c.fill("evenodd"); }
  /* The finished body is traced on the third still, in five lights (A-). The
     rectangle uncovers it: the picture is cut by the sections already passed. */
  const bodyPaint = layer((c) => { c.filter = "blur(1.6px)"; SHAPES.brain.body.forEach((p, i) => shape(c, p, ["#022602", "#053c05", "#0a5c0a", "#108410", "#1cb01c"][i])); });
  const swept = document.createElement("canvas"), body = document.createElement("canvas");
  swept.width = body.width = W * 2; swept.height = body.height = H * 2;
  function build(n) {
    if (n === scan.step) return;
    const c = swept.getContext("2d"), b = body.getContext("2d");
    if (n < scan.step || scan.step < 0) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W * 2, H * 2); c.setTransform(2, 0, 0, 2, 0, 0); scan.step = 0; }
    for (; scan.step < n; scan.step++) slice(c, mix(S0, S1, scan.step / (SLICES - 1)), false);
    b.globalCompositeOperation = "copy"; b.drawImage(swept, 0, 0);
    if (scan.at < 1) { b.globalCompositeOperation = "source-in"; b.drawImage(bodyPaint, 0, 0); } else b.drawImage(bodyPaint, 0, 0);
  }
  const NOTES = ["LAYER 09 OPEN", "SEEK LINK K-21", " LINK OK", "SMELL NERVE LEFT", " READ AGAIN", "SPEECH AREA CALM", " NEXT AREA", "HEARING PATH", " NO ECHO", "MEMORY EDGE 14", " NOT OWN", "TRACE ROOT", " ROOT MOVED", "SIGHT PATH OK", "ENTRY POINT 2", " MARK IT"];
  const WIRES = [[70, 128, 152, 128, 203, 213, 300, 213], [64, 158, 152, 158, 198, 228, 302, 228], [118, 291, 174, 291, 222, 240, 330, 240], [132, 300, 214, 300, 252, 257], [332, 216, 412, 216], [428, 227, 443, 234, 556, 234], [352, 267, 425, 267, 460, 244, 550, 244]];
  function scanTick(dt) {
    scan.t += dt;
    if (!scan.play) return;
    if (scan.at < 1) { scan.at = Math.min(1, scan.at + dt / 1.7); if (scan.at === 1) { beep(660, 0, .2, "sine"); refresh(); } }
    else if (scan.spots < 1) { scan.spots = Math.min(1, scan.spots + dt / 1.5); if (scan.spots === 1) { scan.play = false; beep(440); beep(440, .2); refresh(); } }
  }
  function sweep(v) { scan.play = false; scan.at = clamp(v); scan.spots = 0; refresh(); }
  function drawScan(c) {
    c.fillStyle = "#000300"; c.fillRect(0, 0, W, H);
    const g = "#2cac2c", done = scan.at >= 1;
    build(Math.round(scan.at * SLICES));
    if (scan.at > .75) poly(c, [320, 258, 351, 258, 356, 330, 328, 330], done ? "#064a06" : "#086808");
    c.drawImage(body, 0, 0, W, H);
    if (!done) {
      const s = mix(S0, S1, scan.at);
      const p = planeAt(s); poly(c, p, "rgba(0,5,0,.72)");
      for (let i = 5; i > 0; i--) { const e = planeAt(s - i * .05); line(c, [...e, e[0], e[1]], `rgba(24,150,24,${.66 - i * .11})`, 1.8); }
      slice(c, s, true);
      glow(c, "#10c010", 3, () => line(c, [...p, p[0], p[1]], "#2cb82c", 2.4)); c.save(); c.setLineDash([1.6, 1.8]); line(c, [...p, p[0], p[1]], "#8cf08c", 1.3); c.restore();
    } else {
      c.save(); c.globalAlpha = clamp(scan.spots * 3); for (const w of WIRES) line(c, w, "#175c17", 1.7); c.restore();
      for (const [cx, cy, rx, ry, seed] of [[231, 138, 29, 41, 1], [369, 75, 41, 41, 900]]) {
        const r = scan.spots; let i = seed;
        for (let y = -ry; y < ry; y += 3.7) for (let x = -rx; x < rx; x += 2.9) { i++; const d = Math.hypot(x / rx, y / ry) + (noise(i) - .5) * .32; if (d > r * .92) continue; const n = noise(i + 7 + (quiet.matches ? 0 : Math.floor(scan.t * 6))); c.fillStyle = n > .8 ? "#d8ce6c" : n > .3 ? "#988e1a" : "#5a6408"; c.fillRect(cx + x + y * (seed > 1 ? .28 : 0), cy + y, 2.6, 1.9); }
      }
      if (scan.spots > .15) for (let i = 0; i < 7; i++) bits(c, NOTES[(i + (scan.play && !quiet.matches ? Math.floor(scan.t * 6) : 0)) % NOTES.length], 443, 123 + i * 12.8, 7.6, 9.5, "#2f9c2f");
    }
    const put = (s, x, y) => bits(c, s, x, y, 7.4, 9, g);
    put("SENTRY 2", 27, 1); put("LIVE PASS", 11, 38.5); put("SE  ALL LAYERS", -8, 58); put("LK  INTRUSION", -8, 77); put("-0.37  +0.62", 4, 97);
    line(c, [-6, 247, 46, 273, 90, 257], "#1a861a", 2); line(c, [46, 273, 62, 219], "#1a861a", 2); put("V", 57, 189); put("U", 111, 254);
    const live = scan.play ? Math.floor(scan.t * (quiet.matches ? 1 : 12)) : 5, digit = (k) => String(Math.floor(noise(live * 3 + k) * 1e5)).padStart(5, "0");
    ["RX", "RZ", "KP1"].forEach((n, i) => { put(n, i > 1 ? 442 : 449, 264 + i * 19.2); put(":", 470, 264 + i * 19.2); put(digit(i), 481, 264 + i * 19.2); });
    bits(c, "LV:", 538, 265, 20, 48, "#0f860f");
    tube(c, .14);
  }

  /* =====================================================================
     S5. Keyboard under split fingers, and code in the air
     ===================================================================== */
  const BW = 1200, BH = 760;                         /* the squared board, 1.25 times taller: own guess (I) */
  const KEYS = SHAPES.keys.map(([x, y, w, h, name]) => ({ x: x - 95, y: (y - 105) * 1.25, w, h: h * 1.25, name, lit: 0, word: y > 145 && y < 345 && x < 970, tag: y < 145 }));
  const byName = new Map(KEYS.map((k, i) => [k.name, i]));
  const typing = { split: 0, on: false, lines: [""], burst: 0, n: 0, film: false };
  const HANDS = [[150, 730], [225, 742], [312, 738], [398, 744], [500, 800], [720, 800], [815, 744], [905, 738], [1000, 742], [1080, 730]];
  const legs = HANDS.flatMap(([x, y], f) => [-1, 0, 1].map((k) => ({ f, k, x, y, tx: x + k * 34, ty: y - 190 - (k ? 0 : 30), hx: x + k * 34 + (f < 5 ? 26 : -26), hy: y - 190 - (k ? 0 : 30), busy: 0 })));
  for (const l of legs) { l.tx = l.hx; l.ty = l.hy; }
  const CODE = ["int gate_open(int row, char *who)", "{", "    struct seat *s = seats + row;", "    if (s->taken && !s->guest)", "        return ask_again(row);", "    for (n = 0; n < s->doors; n++) {", "        lamp[n] = s->mask & (1 << n);", "        if (lamp[n]) knock(n, who);", "    }", "    s->last = night_clock();", "    return s->taken = who != 0;", "}", "static void sweep_hall(void)", "{", "    register int d = HALL_END;", "    while (d-- > 0)", "        if (steps[d] != heard[d])", "            write_log(d, steps[d]);", "}", ""];
  const FEED = CODE.join("\n");
  const typed = (n) => { const s = FEED.repeat(Math.ceil(n / FEED.length) + 1).slice(0, n).split("\n"); return s; };
  function light(i, long = .2) {
    const k = KEYS[i]; if (!k) return; k.lit = long;
    const x = k.x + k.w / 2, y = k.y + k.h * .6; let b = null, d = 1e9;
    for (const l of legs) { if (l.busy > 0) continue; const e = Math.abs(l.x - x) * 1.6 + Math.abs(l.hy - y); if (e < d) { d = e; b = l; } }
    if (b) { b.busy = long; b.tx = x; b.ty = y; }
  }
  /* One stroke lights the key and two word keys: each finger is three (own). */
  function stroke(i) {
    typing.on = true; typing.n += 7; light(i); beep(1500 + noise(i) * 500, 0, .018, "square", .02);
    const n = KEYS.length; light(Math.floor(noise(typing.n) * 30) + 5); light(Math.floor(noise(typing.n + n) * 30) + 5); refresh();
  }
  function burst() { typing.burst = 3; typing.on = true; refresh(); }
  function rest() { typing.on = false; typing.burst = 0; refresh(); }
  let nextChord = 0;
  function keysTick(dt) {
    typing.split = clamp(typing.split + (typing.on ? dt : -dt) / (quiet.matches ? .001 : .8));      /* skin opens .3 s, fingers part .5 s (A-) */
    for (const k of KEYS) k.lit = Math.max(0, k.lit - dt);
    for (const l of legs) { if ((l.busy -= dt) <= 0) { l.tx += (l.hx - l.tx) * Math.min(1, dt * 14); l.ty += (l.hy - l.ty) * Math.min(1, dt * 14); } }
    if (typing.burst > 0) {
      const rate = quiet.matches ? 1 : 3;            /* the film changes keys on every picture; slower here */
      if ((nextChord -= dt * rate) <= 0) { nextChord = 1; typing.n += 34; for (let i = 0; i < 9; i++) light(Math.floor(noise(typing.n + i * 17) * KEYS.length), .9 / rate); beep(1700, 0, .02, "square", .02); }
      if ((typing.burst -= dt) <= 0) { nextChord = 0; refresh(); }
    }
  }
  function limb(c, x, y, x2, y2, w, fill, edge) { c.lineCap = "butt"; line(c, [x, y, x2, y2], edge, w + 3); line(c, [x, y, x2, y2], fill, w); }
  function leg(c, l, p) {
    /* knuckle, two tan sleeves, a thin rod and a nail; own drawing after 05 */
    const { f, k } = l, [bx, by] = HANDS[f], s = ease(p), hx = mix(bx + (f < 5 ? 26 : -26), l.tx, s), hy = mix(by - 215, l.ty, s), x = bx + k * 17 * s, y = by - 26;
    const mx = mix(x, hx, .45) + k * 26 * s, my = mix(y, hy, .45), thick = mix(39, 21, s), T = "#cdb9a4", E = "#4a3f58";
    if (s < .15) { limb(c, x, y, mx, my, 39, T, E); limb(c, mx, my, hx, hy, 35, T, E); disc(c, hx, hy, 17.5, T); disc(c, hx, hy - 3, 10, "#dcc9b8", 12); return; }
    limb(c, x, y, mix(x, mx, .8), mix(y, my, .8), thick, T, E);
    limb(c, mix(x, mx, .8), mix(y, my, .8), mix(mx, hx, .3), mix(my, hy, .3), 7, "#8a90b4", E);
    limb(c, mix(mx, hx, .12), mix(my, hy, .12), mix(mx, hx, .52), mix(my, hy, .52), thick * .92, T, E);
    limb(c, mix(mx, hx, .52), mix(my, hy, .52), mix(mx, hx, .84), mix(my, hy, .84), 6.5, "#8a90b4", E);
    c.lineCap = "round"; line(c, [mix(mx, hx, .82), mix(my, hy, .82), hx, hy], E, 16); line(c, [mix(mx, hx, .82), mix(my, hy, .82), hx, hy], "#c8b4b4", 12);
  }
  let boardPaint = null;                             /* painted on first use, and again when the fonts arrive */
  const paintBoard = () => layer((c) => {
    const g = c.createRadialGradient(560, 330, 80, 560, 330, 760); g.addColorStop(0, "#8390c6"); g.addColorStop(1, "#575b90"); c.fillStyle = g; c.fillRect(0, 0, BW, BH);
    c.fillStyle = "#2c2858"; c.fillRect(0, 0, BW, 8); c.fillStyle = "#554f86"; c.fillRect(110, 0, 280, 14); c.fillRect(1010, 0, 190, 14);
    for (const [a, b, d, e] of [[895, 52, 300, 215], [60, 336, 1076, 338], [146, 48, 742, 248]]) { c.strokeStyle = "rgba(60,64,120,.35)"; c.lineWidth = 2; c.strokeRect(a, b, d, e); }
    for (const k of KEYS) {
      const s = c.createLinearGradient(0, k.y, 0, k.y + k.h); s.addColorStop(0, "#5a699c"); s.addColorStop(1, "#505d90");
      c.fillStyle = k.tag || k.name === "SPACE" ? "#a5b2e6" : s; c.fillRect(k.x, k.y, k.w, k.h);
      if (k.word) { c.fillStyle = "#a2b0e4"; c.fillRect(k.x + 1, k.y + k.h - 21, k.w - 2, 20); }
      c.strokeStyle = "#3f4478"; c.lineWidth = 2; c.strokeRect(k.x, k.y, k.w, k.h);
      const small = k.tag || k.word || k.name.length > 1;
      if (k.name !== "SPACE") text(c, k.name, k.x + k.w / 2, k.y + (k.tag ? 20 : k.word ? k.h / 2 - 2 : k.h / 2 + 7), "Sans", small ? 15 : 19, k.tag ? "#2c3060" : "#36406e", { align: "center" });
    }
    for (const x of [1010, 1103, 1200]) for (const y of [145, 311]) { c.fillStyle = "#a5b2e6"; c.fillRect(x - 95, (y - 105) * 1.25 - 4, 60, 8); }
  }, BW, BH);
  function drawBoard(c) {
    c.drawImage(boardPaint = boardPaint || paintBoard(), 0, 0, BW, BH);
    for (const k of KEYS) if (k.lit > 0) glow(c, "#40e8ff", 12, () => { c.fillStyle = "#62f6f8"; c.fillRect(k.x + 2, k.y + 2, k.w - 4, k.h - 4); });
    const T = "#cdb9a4", E = "#4a3f58", n = typing.split > .2 ? legs : legs.filter((l) => l.k === 0);
    for (const l of n) leg(c, l, clamp((typing.split - .2) / .8));
    HANDS.forEach(([x, y], i) => { const w = 46; poly(c, [x - w - 2, y + 40, x - w + 5, y - 30, x - 12, y - 41, x + 14, y - 41, x + w - 5, y - 30, x + w + 2, y + 40], E); poly(c, [x - w + 1, y + 40, x - w + 8, y - 27, x - 11, y - 37, x + 13, y - 37, x + w - 8, y - 27, x + w - 1, y + 40], i % 5 === 4 ? "#bfa994" : T); line(c, [x - w + 9, y - 22, x, y - 28, x + w - 9, y - 22], "#8f7c7c", 3); });
  }
  function drawCode(c, w, h) {
    c.fillStyle = "#0b0a1c"; c.fillRect(0, 0, w, h);
    poly(c, [0, h * .22, w, h * .1, w, h * .55, 0, h * .7], "#23264a"); poly(c, [0, h * .66, w, h * .52, w, h * .56, 0, h * .71], "#474c78");
    const lines = typed(typing.n + 1800), rows = Math.ceil(h / 8.6) + 8, from = Math.max(0, lines.length - rows);
    c.save(); c.transform(1, -.17, 0, 1, 0, 0);       /* the code hangs at an angle (A-) */
    for (let i = from; i < lines.length; i++) { const y = h * 1.14 - (lines.length - 1 - i) * 8.6; c.font = "7.6px ui-monospace, Menlo, Consolas, monospace"; c.fillStyle = i % 4 ? "#38b468" : "#96ffb6"; c.fillText(lines[i], 8, y); c.fillStyle = "rgba(70,214,124,.55)"; c.fillText(lines[(i * 7) % lines.length], w * .42, y + 4); c.fillText(lines[(i * 3 + 5) % lines.length], w * .66, y + 2); }
    c.restore();
  }

  /* =====================================================================
     Tabs, controls, input and the clock
     ===================================================================== */
  let tab = "console";
  const cv = $("screen"), bv = $("board"), kv = $("code");
  const press = (label, key, run, on) => ({ label, key, run, on });
  function controls() {
    if (tab === "console") {
      if (con.phase === "greet") return [];
      if (con.phase === "login") return [press("Send", "Enter", enter), press("Type it for me", "", () => { if (!con.auto) { con.auto = true; con.t = 0; con.dots = 0; } })];
      if (con.phase === "menu") return [...MENU.map((m, i) => press(m, String(i + 1), () => choose(i), i === con.pick)), press("Log out", "Esc", back)];
      if (con.phase === "plan") return [press("Skip", "Enter", enter), press("Menu", "Esc", back)];
      return [press("Replay", "Space", replay), press("Menu", "Esc", back)];
    }
    if (tab === "map") {
      const v = [["city", "City"], ["globe", "Globe"], ["road", "Road"], ["towers", "Towers"]].map(([k, n], i) => press(n, String(i + 1), () => toView(k), map.view === k));
      if (map.view === "city") v.push(press("Send the unit", "Enter", send), press("Next unit", "U", nextUnit));
      if (map.view === "globe") v.push(...MODES.map((m, i) => press(m, "", () => { map.mode = i; pickMode(); })));
      if (map.view === "road") v.push(press("Close in", "Space", () => { map.closing = !map.closing; refresh(); }, map.closing));
      if (map.view === "towers") v.push(press("Hold position", "Space", () => { map.hold = !map.hold; refresh(); }, map.hold));
      return v;
    }
    if (tab === "scan") return [press(scan.play ? "Pause" : scan.spots >= 1 ? "Scan again" : "Go on", "Space", scanSpace), press("Back", "←", () => sweep(scan.at - .04)), press("Forward", "→", () => sweep(scan.at + .04))];
    return [press("Type fast", "", burst), press("Close the hands", "Esc", rest), press("Film angle", "", () => { typing.film = !typing.film; fit(); refresh(); }, typing.film)];
  }
  function nextUnit() { if (!map.moving) { map.unit = (map.unit + 1) % UNITS.length; plot(); } }
  function scanSpace() { if (scan.spots >= 1) Object.assign(scan, { at: 0, spots: 0, play: true }); else scan.play = !scan.play; refresh(); }
  function told() {
    if (tab === "console") return {
      greet: "The console fills in the name.", login: con.dots ? "Press Enter to send the password." : "Type a password. Any letters open the console.", open: "Access granted.",
      menu: con.flash ? `${MENU[con.pick]} selected.` : "Choose a sensor: arrows and Enter, 1 to 5, or a click on the line. NET-WORK and SOUND stay on the menu: no frame shows them.",
      plan: "The camera looks for the parking bays.",
      bays: con.play ? "Fast replay of the two bays." : `${clock(con.at)}. ${BAYS.map((b) => `${b.name}: ${weight(b, con.at)} k, most ${most(b, con.at)} k`).join(". ")}. Drag or use ← → to search the record.`,
      door: con.play ? "Door record. Count the people, then compare with the weight in the bays." : "Drag or use ← → to search the record. One person came in from each car. The bays lost more than that.",
    }[con.phase];
    if (tab === "map") return {
      city: map.moving ? "The unit follows the route." : map.travel >= 1 ? "The unit is there. Pick another crossing." : "Click a crossing, or move the target with the arrows. Enter sends the unit.",
      globe: `${MODES[map.mode]}. Up, down and Enter, or click a line.`,
      road: map.gap === 0 ? "The mark is caught. Choose Road to start again." : map.gap > 30 ? "Close in to cut the distance to the mark." : map.gap > 10.5 ? "The units reach the junction." : "Every lane is closed.",
      towers: map.hold ? "The unit holds its position." : "The unit flies its line between towers.",
    }[map.view];
    if (tab === "scan") return scan.play ? (scan.at < 1 ? "The rectangle sweeps and leaves the brain behind." : "Intrusion found near both temples.") : scan.spots >= 1 ? "Two places are under attack." : "Drag across the picture, or use ← →, to move the rectangle.";
    return typing.on ? "Each stroke lights three keys. Esc closes the hands." : "Type on your keyboard or tap the keys. The fingers split in three.";
  }
  let shown = "";
  function refresh() {
    const list = controls(), sign = tab + list.map((b) => b.label).join("|");
    if (sign !== shown) {
      shown = sign; const box = $("buttons"), kept = box.contains(document.activeElement) ? [...box.children].indexOf(document.activeElement) : -1;
      box.replaceChildren(...list.map((b, i) => { const e = document.createElement("button"); e.type = "button"; e.textContent = b.label + " "; if (b.key) { const k = document.createElement("kbd"); k.textContent = b.key; e.append(k); } e.addEventListener("click", () => controls()[i]?.run()); return e; }));
      if (kept >= 0) (box.children[Math.min(kept, list.length - 1)] || cv).focus();
    }
    list.forEach((b, i) => { if (b.on !== undefined) $("buttons").children[i].setAttribute("aria-pressed", String(!!b.on)); });
    $("passRow").hidden = !(tab === "console" && con.phase === "login");
    $("recordRow").hidden = !(tab === "console" && (con.phase === "bays" || con.phase === "door"));
    say(told() || "");
    cv.setAttribute("aria-label", tab === "console" ? `Console, ${con.phase}` : tab === "map" ? `Map, ${map.view}` : "Brain scan");
  }
  function open(name) {
    tab = name; const keys = name === "keys";
    $("tube").hidden = keys; $("desk").hidden = !keys;
    document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === name)));
    if (name === "map" && !map.path.length) plot();
    if (name === "scan" && scan.at === 0) scan.play = true;
    if (document.activeElement === $("pass")) $("pass").blur();
    fit(); refresh();
  }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key, f = { F1: "console", F2: "map", F3: "scan", F4: "keys" }[k];
    if (f) { e.preventDefault(); open(f); return; }
    const tag = e.target && e.target.tagName, own = tag === "BUTTON" || tag === "A";
    if (own && (k === "Enter" || k === " ")) return;            /* a focused button keeps its keys */
    if (e.target === $("record")) return;
    if (e.target === $("pass")) { if (k === "Enter") { e.preventDefault(); enter(); } if (k === "Escape") { $("pass").value = ""; password(0); } return; }
    let used = true;
    if (tab === "console") {
      const p = con.phase;
      if (k === "Enter") { if (!e.repeat) enter(); }
      else if (k === "Escape") back();
      else if (p === "login" && k === "Backspace") password(con.dots - 1);
      else if (p === "login" && k.length === 1) password(con.dots + 1);
      else if (p === "menu" && (k === "ArrowDown" || k === "ArrowUp") && !con.flash) { con.pick = (con.pick + (k === "ArrowDown" ? 1 : 4)) % 5; beep(990, 0, .03); refresh(); }
      else if (p === "menu" && k >= "1" && k <= "5") choose(+k - 1);
      else if ((p === "bays" || p === "door") && (k === "ArrowLeft" || k === "ArrowRight")) seek(con.at + (k === "ArrowLeft" ? -1 : 1));
      else if ((p === "bays" || p === "door") && k === " ") replay();
      else used = false;
    } else if (tab === "map") {
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
      if (k >= "1" && k <= "4") toView(["city", "globe", "road", "towers"][+k - 1]);
      else if (map.view === "city" && dir) nudge(...dir);
      else if (map.view === "city" && k === "Enter") send();
      else if (map.view === "city" && k.toLowerCase() === "u") nextUnit();
      else if (map.view === "globe" && dir && dir[1]) { map.mode = (map.mode + dir[1] + 3) % 3; beep(990, 0, .03); refresh(); }
      else if (map.view === "globe" && k === "Enter") pickMode();
      else if (map.view === "road" && k === " ") { map.closing = !map.closing; refresh(); }
      else if (map.view === "towers" && k === " ") { map.hold = !map.hold; refresh(); }
      else used = false;
    } else if (tab === "scan") {
      if (k === " ") { if (!e.repeat) scanSpace(); } else if (k === "ArrowLeft" || k === "ArrowRight") sweep(scan.at + (k === "ArrowLeft" ? -.02 : .02)); else used = false;
    } else {
      const name = { " ": "SPACE", Enter: "ENTER", Backspace: "BACK" }[k] || k.toUpperCase();
      if (k === "Escape") rest(); else if (byName.has(name)) stroke(byName.get(name)); else if (k.length === 1) stroke(byName.get("SPACE")); else used = false;
    }
    if (used) e.preventDefault();
  }
  const spot = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  let held = false;
  function drag(x) {
    if (tab === "scan") sweep((x - 170) / 250);
    else if (tab === "console" && (con.phase === "bays" || con.phase === "door")) seek(x / W * RECORD);
  }
  function onDown(e) {
    const [x, y] = spot(e);
    if (tab === "scan" || (tab === "console" && (con.phase === "bays" || con.phase === "door"))) { held = true; cv.setPointerCapture?.(e.pointerId); drag(x); return; }
    if (tab === "console") {
      if (con.phase === "menu" && x > 229 && x < 390 && y > 64 && y < 248) choose(clamp(Math.floor((y - 69) / 35.6), 0, 4));
      else if (con.phase === "plan") enter();
      else if (con.phase === "login") $("pass").focus();
    } else if (map.view === "city") aim(x, y);
    else if (map.view === "globe" && x > 440 && y > 218 && y < 284) { map.mode = clamp(Math.floor((y - 222) / 19.7), 0, 2); pickMode(); }
  }
  cv.addEventListener("pointerdown", onDown);
  cv.addEventListener("pointermove", (e) => { if (held) drag(spot(e)[0]); });
  for (const n of ["pointerup", "pointercancel"]) cv.addEventListener(n, () => { held = false; });
  bv.addEventListener("pointerdown", (e) => {       /* offsetX follows the tilt of the board */
    const s = BW / bv.clientWidth, x = e.offsetX * s, y = e.offsetY * s, i = KEYS.findIndex((k) => x >= k.x - 4 && x <= k.x + k.w + 4 && y >= k.y - 3 && y <= k.y + k.h + 3);
    if (i >= 0) stroke(i);
  });
  document.addEventListener("keydown", onKey);
  document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => open(b.dataset.tab)));
  $("pass").addEventListener("input", () => password($("pass").value.length));
  $("record").addEventListener("input", () => seek(+$("record").value / 1000 * RECORD));
  $("sound").addEventListener("click", () => {
    audio.on = !audio.on; if (audio.on) { audio.ctx = audio.ctx || new (window.AudioContext || window.webkitAudioContext)(); audio.ctx.resume(); }
    $("sound").setAttribute("aria-pressed", String(audio.on)); $("sound").textContent = audio.on ? "Sound on" : "Sound off"; beep(1100);
  });

  /* The board seen from the film camera: the homography of the measurement. */
  const VIEW = [-.618203, .199237, 685.693, 0, -.311544, 299.623, 0, 6.12614e-4];
  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const [e, w, h] of [[cv, W, H], [bv, BW, BH], [kv, 0, 0]]) {
      const cw = e.clientWidth || 0; if (!cw) continue;
      const px = Math.round(cw * dpr); if (e.width !== px) e.width = px;
      const py = Math.round(h ? px * h / w : e.clientHeight * dpr); if (e.height !== py) e.height = py;
    }
    const b = bv.parentElement; b.classList.toggle("film", typing.film);
    if (typing.film) {
      const s = b.clientWidth / 592, [a, d, g, e, f, h, i, j] = VIEW;
      bv.style.transform = `matrix3d(${a * s},${e * s},0,${i},${d * s},${f * s},0,${j},0,0,1,0,${g * s},${h * s},0,1)`;
    } else bv.style.transform = "";
  }
  function draw() {
    if (tab === "keys") {
      const c = bv.getContext("2d"); unit = bv.width / BW; c.setTransform(unit, 0, 0, unit, 0, 0); drawBoard(c);
      const k = kv.getContext("2d"), s = kv.width / 330; k.setTransform(s, 0, 0, s, 0, 0); drawCode(k, 330, kv.height / s); return;
    }
    const c = cv.getContext("2d"); unit = cv.width / W; c.setTransform(unit, 0, 0, unit, 0, 0);
    if (tab === "console") drawConsole(c); else if (tab === "map") drawMap(c); else drawScan(c);
  }
  function tick(dt) { if (tab === "console") consoleTick(dt); else if (tab === "map") mapTick(dt); else if (tab === "scan") scanTick(dt); else keysTick(dt); }
  let last = 0;
  function frame(now) { const dt = clamp((now - last) / 1000, 0, .1); last = now; if (!api.still) tick(dt); draw(); requestAnimationFrame(frame); }

  /* Inspection hooks for tests and captures (not film UI). */
  const api = window.LOOKOUT = { con, map, scan, typing, KEYS, BAYS, net, legs, still: false, open, tick, draw, refresh, toPhase, toView, weight, most, clock, course, route, nearest, light, plot, RECORD, get tab() { return tab; } };
  window.addEventListener("resize", () => { fit(); draw(); });
  fit(); refresh(); requestAnimationFrame((t) => { last = t; frame(t); });
  if (document.fonts) Promise.allSettled(["Italic", "Menu", "Map", "Sans"].map((f) => document.fonts.load(`20px "Lookout ${f}"`))).then(() => { boardPaint = null; });
})();
