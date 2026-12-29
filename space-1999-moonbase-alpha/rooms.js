"use strict";
/* NORTHSLOPE: the hand set, the monitors, and the desk of cards with its lamps. Places in px of the corrected frames. */

/* ---------- The hand set (spb0648, spmolad1454) ---------- */
NORTHSLOPE.scenes.hand = (() => {
  const { box, edge, disc, fade, glow, round, dice } = NORTHSLOPE.ink;
  const GLASS = { x: 412, y: 352, w: 556, h: 441, r: 44 };

  /* Remei Soler, who drills. Nobody's portrait: soft masses of light first, then the lines, drawn small so that the tube blurs it. */
  const film = new Map(); // one picture for each state of the eyes and the mouth: the soft layers are slow to paint
  function face(g, x, y, w, h, G) {
    const t = G.clock, still = G.calm, u = h / 221;
    const blink = !still && t % 4.3 < .13, open = !G.hand.talk ? 0 : still ? 2 : Math.round(Math.abs(Math.sin(t * 9) * Math.sin(t * 3.1 + 1)) * 4), id = `${blink} ${open}`;
    if (!film.has(id)) film.set(id, expose(blink, open / 4));
    box(g, x, y, w, h, fade(g, x, y, x + w, y + 40 * u, "#2b7cf0", "#43aef6", "#58eaff")); box(g, x + 222 * u, y, 20 * u, h, fade(g, x + 222 * u, 0, x + 242 * u, 0, "rgba(61,156,240,0)", "#3d9cf0", "rgba(61,156,240,0)"));
    g.drawImage(film.get(id), x, y + (still ? 0 : Math.sin(t * 1.3) * 2 * u), w, 231 * u);
  }
  function expose(blink, open) {
    const film = document.createElement("canvas"); film.width = 278; film.height = 231;
    const f = film.getContext("2d");
    const DARK = "#152f94", DEEP = "#0d1f6c", MID = "#2f7fe6", LIGHT = "#5fe6ff", HOT = "#a6fbff";
    const soft = (px) => { f.filter = px ? `blur(${px}px)` : "none"; };
    const shape = (color, d, a = 1) => { f.globalAlpha = a; f.fillStyle = color; f.fill(new Path2D(d)); f.globalAlpha = 1; };
    const line = (color, width, d, a = 1) => { f.globalAlpha = a; f.strokeStyle = color; f.lineWidth = width; f.lineCap = "round"; f.stroke(new Path2D(d)); f.globalAlpha = 1; };
    soft(2.4); shape(DARK, "M-10 240 C10 196 60 188 92 176 L190 176 C222 188 262 194 290 226 L290 240Z"); shape(MID, "M190 178 C222 190 262 196 290 228 L290 240 L214 240Z", .75); // the coat
    shape(MID, "M98 150 L186 150 L184 196 L142 214 L100 196Z"); shape(DARK, "M98 150 L150 160 C140 190 124 200 104 200Z", .9); // the neck, in shadow
    const HEAD = "M80 60 C78 -8 204 -10 206 62 C208 100 202 138 186 166 C172 190 160 201 142 201 C122 201 108 188 97 166 C84 138 80 100 80 60Z";
    soft(1); shape(LIGHT, HEAD);
    f.save(); f.clip(new Path2D(HEAD));
    soft(9); shape("#2465d8", "M60 20 L112 20 C100 70 104 118 118 150 C124 180 134 196 142 210 L60 210Z", .95); shape(HOT, "M150 44 C170 40 188 52 188 70 C184 74 162 74 152 66Z", .8); shape(HOT, "M160 104 C176 98 190 104 188 122 C182 136 168 134 162 122Z", .75);
    soft(6); shape(DARK, "M96 78 C108 68 128 70 134 80 C130 98 104 100 96 92Z", .8); shape("#2a6cd8", "M152 80 C160 70 182 70 190 80 C186 96 160 98 152 92Z", .72); // the sockets of the eyes
    shape(DARK, "M134 78 C132 100 126 118 124 130 C130 138 140 138 144 134 C138 120 142 98 144 80Z", .72); // the shadow of the nose
    shape("#2a6cd8", "M116 176 C130 184 156 184 168 174 C160 200 126 202 116 176Z", .6); shape(MID, "M176 118 C184 136 180 156 170 172 C186 164 200 140 200 116Z", .6); shape(DARK, "M104 122 C106 146 114 164 124 176 C104 172 92 146 92 122Z", .6);
    f.restore();
    soft(1.5); shape(DARK, "M72 74 C66 -20 218 -22 213 76 C206 56 180 46 144 46 C108 46 82 54 72 74Z"); shape("#2a5fd0", "M160 6 C190 8 206 30 209 62 C198 50 182 46 164 44Z", .8); // the knitted cap
    soft(.6); for (let i = 0; i < 15; i++) { const q = i / 14, px = 80 + q * 128; line(DEEP, 1.8, `M${px} ${64 - Math.sin(q * Math.PI) * 17} L${px + (.5 - q) * 12} ${42 - Math.sin(q * Math.PI) * 18}`, .8); }
    soft(3); disc(f, 146, 14, 17, DEEP); soft(1.4); disc(f, 146, 14, 12, "#d8ffff"); // her lamp
    soft(1.6); shape(DARK, "M74 70 C68 96 74 118 84 132 C84 108 84 88 86 66Z"); shape("#1f49b8", "M208 70 C213 92 210 112 201 128 C202 104 200 86 200 66Z"); // hair at the sides
    soft(.9); line(DEEP, 5, "M98 78 C108 70 122 70 132 76"); line(DARK, 5, "M156 75 C166 69 180 70 190 78");
    if (blink) { line(DEEP, 3, "M102 91 L128 92"); line(DEEP, 3, "M158 92 L184 91"); }
    else for (const [ex, k] of [[115, "#5fb4f2"], [171, "#bdfaff"]]) { shape(k, `M${ex - 13} 91 C${ex - 6} 83 ${ex + 7} 83 ${ex + 13} 92 C${ex + 6} 97 ${ex - 6} 97 ${ex - 13} 91Z`); disc(f, ex + 1, 90, 5.4, DEEP); line(DEEP, 3, `M${ex - 14} 91 C${ex - 6} 82 ${ex + 7} 82 ${ex + 14} 91`); soft(0); disc(f, ex + 3, 88, 1.3, "#eaffff"); soft(.9); }
    line(DARK, 2, "M103 103 C110 108 122 108 130 102", .65); line(MID, 2, "M158 102 C166 108 178 107 186 101", .8); // tired eyes
    shape(DEEP, "M127 132 C131 128 136 130 138 134 C134 138 129 137 127 132Z", .85); shape(DARK, "M150 134 C153 129 158 129 160 132 C158 137 153 137 150 134Z", .8); line(MID, 2.4, "M160 122 C165 128 164 134 159 137", .8); line(HOT, 3.4, "M147 88 C147 104 149 116 151 124", .85);
    line(DARK, 2.6, "M121 136 C112 144 108 152 109 162", .7); line(MID, 2.6, "M167 136 C176 144 180 152 178 162", .9); // the lines at her mouth
    if (open > .1) shape(DEEP, `M122 160 C132 ${157 - open * 3} 158 ${157 - open * 3} 168 160 C158 ${165 + open * 13} 132 ${165 + open * 13} 122 160Z`);
    line(DEEP, 3.4, `M121 160 C132 ${159 - open * 3} 140 ${160 - open * 2} 145 ${161 - open * 2} C152 ${159 - open * 3} 160 ${159 - open * 3} 169 160`); line(MID, 4, `M130 ${170 + open * 9} C138 ${174 + open * 9} 152 ${174 + open * 9} 160 ${170 + open * 9}`, .9);
    line(DEEP, 4.4, "M82 104 C80 140 92 164 116 172"); disc(f, 118, 172, 5.4, DEEP); disc(f, 79, 98, 10, DEEP); // the wire of her head set
    return film;
  }

  function still(g, V) {
    box(g, V.x, V.y, V.w, V.h, fade(g, V.x, V.y, V.x + V.w, V.y + V.h, "#7c706f", "#726765", "#6a5f5c", "#5d524f"));
    // the desk behind it, out of focus
    for (const [x, y, w, c] of [[200, 1330, 700, "#8a7d93"], [420, 1190, 330, "#4f7a3c"], [1180, 1240, 420, "#25553f"], [1600, 1330, 480, "#8f8aa0"], [-260, 1300, 420, "#6d3b38"]]) { g.save(); g.translate(x, y); g.scale(1, .32); glow(g, 0, 0, w, c); g.restore(); }
    g.save(); g.translate(720, 1130); g.scale(1, .2); glow(g, 0, 0, 760, "rgba(20,12,10,.55)"); g.restore();
    // clip, body, top with its keys
    box(g, 588, 940, 398, 165, fade(g, 0, 950, 0, 1105, "#4b423d", "#8f857f", "#5d534e", "#b8aeb0", "#7d7274"), 10);
    box(g, 236, 160, 1092, 800, fade(g, 236, 0, 1328, 0, "#7f7571", "#a59b98", "#97909a", "#6a6066"), 34);
    box(g, 236, 160, 1092, 60, fade(g, 0, 160, 0, 214, "#8f8688", "#aaa1a4", "#746a6a"), 22);
    box(g, 405, 146, 316, 48, fade(g, 0, 146, 0, 194, "#a69ba2", "#cdc3ca", "#9a9094"), 6); box(g, 722, 142, 176, 30, "#151719", 5); box(g, 922, 140, 72, 34, "#b34a40", 6); box(g, 1002, 142, 180, 30, "#151719", 5);
    for (const [y, h] of [[290, 70], [372, 22], [466, 24], [640, 176]]) box(g, 240, y, 16, h, y > 600 ? "#231d1b" : "#5b5150", 5);
    // the grille of the loudspeaker
    box(g, 1098, 196, 200, 780, fade(g, 1098, 0, 1298, 0, "#b9b3bc", "#d0cbd4", "#a19aa6"), 18); box(g, 1112, 222, 176, 716, fade(g, 1112, 222, 1288, 938, "#a3a2b8", "#8786a2", "#9a98ac"), 5);
    g.fillStyle = "#3f3c4c"; for (let y = 236; y < 930; y += 16.4) for (let x = 1124; x < 1284; x += 16.4) { g.beginPath(); g.arc(x, y, 5.2, 0, 7); g.fill(); }
    // the hood
    box(g, 268, 200, 832, 752, fade(g, 268, 200, 268, 952, "#3e3430", "#1f1815", "#1a1411", "#3a2e26"), 26);
    box(g, 292, 236, 790, 700, "#8d8380", 16); box(g, 296, 246, 780, 692, fade(g, 296, 0, 1076, 0, "#1b1512", "#130f0d", "#1c1714"), 14); box(g, 326, 300, 700, 575, "#050406", 10);
  }
  function live(g, V, G) {
    const { x, y, w, h, r } = GLASS, on = G.hand.on;
    if (on) { // light of the tube on the inside of the hood
      box(g, 326, 300, 700, 575, "#050408", 10); glow(g, 690, 572, 380, "rgba(16,44,150,.5)");
      for (const [w, a] of [[15, .1], [10, .16], [5, .4]]) edge(g, 331, 305, 690, 566, `rgba(18,44,170,${a})`, w, 8);
    }
    g.save(); round(g, x, y, w, h, r); g.clip();
    if (on) { face(g, x, y, w, h, G); g.fillStyle = "rgba(10,40,150,.16)"; for (let i = 0; i < h; i += 7) g.fillRect(x, y + i, w, 2.6); g.fillStyle = fade(g, x, 0, x + w, 0, "rgba(20,60,200,.4)", "rgba(40,120,240,0)", "rgba(40,120,240,0)"); g.fillRect(x, y, w, h); }
    else { box(g, x, y, w, h, fade(g, x, y, x + w, y + h, "#4b4a4e", "#6b6a6a", "#3a393d")); }
    g.restore();
    if (G.hand.call) disc(g, 958, 157, 13, G.blink ? "#ff6a54" : "#7c2a22"); // it calls
    if (G.scene === "hand" && G.knock.at.length) { // your knocks, one mark for each
      let n = 0; NORTHSLOPE.story.groups(G.knock.at).forEach((k, i) => { for (let j = 0; j < k; j++) { disc(g, 470 + (n++) * 30 + i * 34, 748, 11, "#082a86"); disc(g, 470 + (n - 1) * 30 + i * 34, 748, 8, "#e8ffff"); } });
    }
  }
  return {
    parts: { whole: { x: 180, y: 110, w: 1210, h: 1020 } }, narrow: { whole: { x: 225, y: 130, w: 1115, h: 990 } },
    still, live, spots: () => [{ id: "tube", rect: [268, 200, 832, 752], label: "The hand set", act: "hand", skip: true }],
  };
})();

/* ---------- The monitors under the big screen (spmolad0309, spvr1741, spmolad0156, spbtb2290) ---------- */
NORTHSLOPE.scenes.monitors = (() => {
  const { box, edge, disc, fade, glow, round, dice, text } = NORTHSLOPE.ink, { letters } = NORTHSLOPE;
  const BIG = { w: 556, h: 428 }, SMALL = { w: 296, h: 229 };
  const TUBES = { left: { cx: -215, cy: 513, big: true }, right: { cx: 885, cy: 513, big: true }, upper: { cx: 342, cy: 386 }, lower: { cx: 335, cy: 822 } };
  const BRIGHT = "#5cf3ff", LINE = "#a39a97";
  const PICTURES = { left: ["sign", "yard", "card", "snow"], right: ["clock", "yard", "card", "snow"], upper: ["trace", "yard", "snow"], lower: ["trace", "card", "snow"] };

  // A tube bulges: its sides are slightly round.
  function tube(g, cx, cy, w, h) {
    const x = cx - w / 2, y = cy - h / 2, b = w * .018, r = w * .055;
    g.beginPath(); g.moveTo(x + r, y + b * .4); g.quadraticCurveTo(cx, y - b, x + w - r, y + b * .4); g.quadraticCurveTo(x + w, y + b * .4, x + w, y + r);
    g.quadraticCurveTo(x + w + b, cy, x + w, y + h - r); g.quadraticCurveTo(x + w, y + h - b * .4, x + w - r, y + h - b * .4); g.quadraticCurveTo(cx, y + h + b, x + r, y + h - b * .4);
    g.quadraticCurveTo(x, y + h - b * .4, x, y + h - r); g.quadraticCurveTo(x - b, cy, x, y + r); g.quadraticCurveTo(x, y + b * .4, x + r, y + b * .4); g.closePath();
  }
  const size = (t) => (t.big ? BIG : SMALL);
  function housing(g, t) {
    const { w, h } = size(t), o = t.big ? 32 : 36, x = t.cx - w / 2 - o, y = t.cy - h / 2 - (t.big ? 48 : 26), W = w + o * 2, H = h + (t.big ? 76 : 56);
    box(g, x + 10, y + 12, W + 14, H + 14, "rgba(10,7,7,.5)", 10);
    box(g, x, y, W, H, fade(g, x, y, x + W, y + H, "#8f8886", "#6a6463", "#4d4746", "#a19a97"), 4); box(g, x + 7, y + 8, W - 14, H - 14, "#0d0b0c", 5);
    box(g, x + 10, y + 11, 12, H - 22, fade(g, x + 10, y, x + 22, y + H, "#4b4646", "#171415", "#5a5555"), 3);
    g.fillStyle = fade(g, x, y, x, y + H, "#070606", "#141112"); round(g, x + 22, y + 20, W - 36, H - 36, 14); g.fill();
  }
  const NAMES = { upper: "DRILL", lower: "BELOW" };
  function tape(g, name, x, y, w) { g.save(); g.translate(x, y); g.rotate(-.006); box(g, 2, 3, w, 38, "rgba(10,7,7,.5)"); box(g, 0, 0, w, 38, "#c3bcc0"); letters.centre(g, name, w / 2, 9, 20, "#141012"); g.restore(); }
  const dark = (g, x, y, w, h) => box(g, x, y, w, h, fade(g, x, y, x, y + h, "#2f2928", "#332d2c", "#3a3432"));

  function still(g, V) {
    box(g, V.x, V.y, V.w, V.h, "#8e8481");
    // the strip of squares of the big screen, and its frame
    box(g, V.x, V.y, V.w, 62 - V.y, "#87858d"); g.strokeStyle = "#4b474c"; g.lineWidth = 6; g.beginPath(); for (let x = -2193 + 88; x < V.x + V.w; x += 246) { g.moveTo(x, V.y); g.lineTo(x, 62); } g.stroke();
    box(g, V.x, 62, V.w, 88, fade(g, 0, 62, 0, 150, "#8a817e", "#7b7270", "#6c6361"));
    for (const [x, w] of [[-2320, 860], [-1450, 862], [-578, 1826], [1258, 862], [2130, 860]]) dark(g, x, 150, w, 896); // panels, with pale bars between them
    for (const s of [-1, 1]) { // side panels: a name, a bar, and the coloured blocks
      const x = s < 0 ? -1450 : 1258;
      box(g, x, 606, 862, 18, "#a89e9b"); box(g, x + (s < 0 ? 640 : 98), 516, 190, 40, "#5b5452"); box(g, x + (s < 0 ? 644 : 102), 520, 182, 32, "#8c8481"); letters.centre(g, "NORTHSLOPE", x + (s < 0 ? 735 : 193), 530, 12, "#2a2423");
      edge(g, x + 88, 668, 690, 216, LINE, 3, 14); edge(g, x + 88, 928, 690, 104, LINE, 3, 14);
      for (let i = 0; i < 4; i++) box(g, x + 100 + i * 64, 716, 3, 152, "#7a7270"); box(g, x + 100, 764, 256, 3, "#7a7270");
      box(g, x + 356, 714, 156, 156, "#cfc083"); box(g, x + 512, 714, 84, 156, "#c22a20"); box(g, x + 598, 714, 86, 156, "#cfc083"); box(g, x + 686, 714, 88, 156, "#c22a20"); box(g, x + 356, 764, 418, 4, "#3a2a24");
      g.fillStyle = "#1b0f0e"; for (const [a, b] of [[526, 730], [560, 730], [700, 730], [736, 730], [700, 780], [736, 780], [700, 822], [736, 822]]) g.fillRect(x + a, b, 20, 24); g.fillStyle = "#b7b3b8"; for (const a of [446, 480]) g.fillRect(x + a, 730, 18, 24);
    }
    Object.values(TUBES).forEach((t) => housing(g, t));
    tape(g, NAMES.upper, 272, 206, 202); tape(g, NAMES.lower, 236, 628, 204);
    edge(g, 167, 540, 336, 88, LINE, 3, 12);
    edge(g, -545, 797, 290, 195, LINE, 3, 12); edge(g, -216, 797, 293, 195, LINE, 3, 12); edge(g, 903, 797, 265, 195, LINE, 3, 12);
    box(g, 583, 794, 266, 200, "#1f1a1a", 6); box(g, 587, 798, 258, 192, "#8a8280", 5); g.fillStyle = "#2f2929"; for (let y = 802; y < 986; y += 7) for (let x = 591; x < 841; x += 7) g.fillRect(x, y, 3.6, 3.6);
    box(g, V.x, 1046, V.w, 22, "#a39996"); // the next row
    for (let i = -3; i < 5; i++) { const x = -578 + i * 918; dark(g, x, 1068, 908, 400); box(g, x, 1260, 908, 208, "#a3501f"); }
  }

  const wave = (x, seed) => Math.sin(x * 37 + seed * 5) * .3 + Math.sin(x * 91 + seed * 3) * .24 + Math.sin(x * 213 + seed * 11) * .2;
  // Three groups of knocks in six seconds.
  const BEATS = (() => { const out = []; let at = .16; for (const n of NORTHSLOPE.story.TONIGHT) { for (let i = 0; i < n; i++) out.push(at + i * .055); at += n * .055 + .11; } return out; })();
  function picture(g, name, kind, t, G) {
    const { w, h } = size(t), x = t.cx - w / 2 - 8, y = t.cy - h / 2 - 12, W = w + 16, H = h + 24;
    if (kind === "sign") {
      box(g, x, y, W, H, fade(g, x, y, x + W * .3, y + H, "#2c62c0", "#3a70d2", "#2559b0", "#083c80"));
      glow(g, t.cx + 40, t.cy - 110, 300, "rgba(120,160,240,.25)");
      g.fillStyle = "rgba(190,215,255,.13)"; g.beginPath(); g.moveTo(t.cx - 95, y); g.lineTo(t.cx + 90, y); g.lineTo(t.cx + 38, y + 62); g.lineTo(t.cx - 60, y + 50); g.fill();
      const [a, b, c] = G.end ? { drill: ["WATER", "PUMPS", "READY"], move: ["HALF", "WATER", "8 SHIFTS"], knock: ["FOLLOW", "GO", "EAST"] }[G.end] : ["SILENCE", "LOWER", "SHAFT"];
      const fit = (s, cap, k) => Math.min(k, 460 / (letters.width(s) * cap));
      g.save(); g.shadowColor = "rgba(80,220,255,.75)"; g.shadowBlur = 10;
      letters.centre(g, a, t.cx, t.cy - 88, 42, BRIGHT, fit(a, 42, 1.04)); letters.centre(g, b, t.cx, t.cy + 9, 36, BRIGHT, fit(b, 36, .92)); letters.centre(g, c, t.cx, t.cy + 77, 36, BRIGHT, fit(c, 36, .92)); g.restore();
    } else if (kind === "clock") {
      box(g, x, y, W, H, fade(g, x, y, x, y + H, "#0b2f86", "#0a1a3a", "#0c1730", "#143061"));
      glow(g, t.cx, t.cy + 10, 420, "rgba(30,90,220,.28)");
      g.strokeStyle = "#72f4ff"; g.lineWidth = 9; g.lineJoin = "miter"; const L = 663, R = 1111, M = 862;
      g.beginPath(); g.moveTo(L + 4, 357); g.lineTo(R, 361); g.lineTo(R - 6, 685); g.lineTo(L - 9, 688); g.closePath(); g.moveTo(L + 4, 434); g.lineTo(R, 436); g.moveTo(L + 4, 457); g.lineTo(R, 459); g.moveTo(M + 1, 436); g.lineTo(M - 4, 686); g.stroke();
      const [title, left, right, d1, d2] = G.end === "drill" ? ["TANK FULL", "SHIFTS", "HOURS", "400", "00"] : G.end === "move" ? ["WATER IN", "SHIFTS", "HOURS", "08", "00"] : G.end === "knock" ? ["CLEAR WATER", "SHIFTS", "HOURS", "02", "30"] : ["TANK DRY IN", "SHIFTS", "HOURS", "11", String(G.hours).padStart(2, "0")];
      g.shadowColor = "rgba(40,150,255,.9)"; g.shadowBlur = 16; g.stroke(); g.shadowBlur = 0;
      const put = (s, tx, ty, px, max, color = "#7df6ff") => { g.font = `900 ${px}px "Helvetica Neue", Helvetica, Arial, "Liberation Sans", sans-serif`; const squeeze = Math.min(1, max / g.measureText(s).width); g.save(); g.shadowColor = "rgba(40,150,255,.9)"; g.shadowBlur = 14; text(g, s, tx, ty, px, color, { align: "center", weight: 900, squeeze }); g.shadowBlur = 0; g.translate(tx, ty); g.scale(squeeze, 1); g.textAlign = "center"; g.lineWidth = px * .045; g.strokeStyle = color; g.strokeText(s, 0, 0); g.restore(); };
      put(title, 890, 415, 54, 400); put(left, 764, 512, 52, 178); put(right, 985, 512, 52, 200); put(d1, 762, 660, 122, 165, "#8ff9ff"); put(d2, 985, 660, 122, 165, "#8ff9ff");
    } else if (kind === "yard") NORTHSLOPE.scenes.wall.yard(g, x, y, W, H, { cold: true, lamp: G.blink, lights: G.end === "knock" ? 3 : 0, east: G.end === "move" });
    else if (kind === "snow") {
      box(g, x, y, W, H, "#0c2a66"); const d = dice(991 + (G.calm ? 0 : G.frame % 97) * 31), n = t.big ? 2600 : 900;
      for (let i = 0; i < n; i++) { const v = d(); g.fillStyle = v < .4 ? "#04122e" : v < .75 ? "#3f9cf0" : "#7fe6ff"; g.fillRect(x + d() * W, y + d() * H, 4 + d() * 12, 2.6); }
      box(g, x, y + H * .82, W, H * .06, "rgba(8,20,50,.6)");
    } else if (kind === "card") { // a card to test the tubes: a floor of squares that runs to one point
      box(g, x, y, W, H, fade(g, x, y, x + W, y + H, "#3f7fb8", "#79b6d6", "#2f6699")); const hy = y + H * .54;
      for (let r = 0; r < 9; r++) for (let c = -14; c < 14; c++) if ((r + c) % 2 === 0) { const k0 = (r / 9) ** 2, k1 = ((r + 1) / 9) ** 2, y0 = hy + (y + H - hy) * k0, y1 = hy + (y + H - hy) * k1, s0 = W * (.02 + k0 * .3), s1 = W * (.02 + k1 * .3); g.fillStyle = r < 4 ? "#163f66" : "#2a6192"; g.beginPath(); g.moveTo(t.cx + c * s0, y0); g.lineTo(t.cx + (c + 1) * s0, y0); g.lineTo(t.cx + (c + 1) * s1, y1); g.lineTo(t.cx + c * s1, y1); g.fill(); }
      g.strokeStyle = "#123456"; g.lineWidth = W * .012; for (const q of [.13, .21, .29]) { g.beginPath(); g.arc(t.cx, hy, W * q, Math.PI, 0); g.stroke(); } disc(g, t.cx, hy - W * .045, W * .035, "#e4fbff");
    } else { // a trace: noise of the ice, and the knocks
      box(g, x, y, W, H, fade(g, x, y, x, y + H, "#2560b8", "#1f4f94", "#143f7c", "#0d4590"));
      for (const [dx, dy, r] of [[36, -42, 8], [38, 64, 7]]) { glow(g, x + dx, t.cy + dy, r * 3.4, "rgba(60,200,255,.8)"); disc(g, x + dx, t.cy + dy, r * .8, "#6ff2ff"); box(g, x + dx - r * 1.9, t.cy + dy - 1, r * 3.8, 2.4, "#6ff2ff"); }
      const hold = G.monitors.hold ?? G.clock, turn = G.calm ? 7 : Math.floor(hold / 6), now = G.calm ? 1 : (hold % 6) / 6, pts = [];
      for (let i = 0; i <= 150; i++) {
        const k = i / 150, seed = turn + (k > now ? -1 : 0); let v = wave(k, seed) * 13 + Math.sin(k * 7 + seed) * 7;
        if (name === "lower" && G.end !== "drill") for (const b of BEATS) { const dx = (k - b) * 150; if (dx > -1 && dx < 7) v += Math.cos(dx * 1.9) * 58 * Math.exp(-Math.abs(dx) * .62); }
        pts.push([x + 34 + k * (W - 62), t.cy + 4 - v, k]);
      }
      g.lineJoin = "round";
      for (const [color, width] of [["rgba(40,170,255,.42)", 12], ["#5cf0ff", 5]]) { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); pts.forEach(([px, py, k], i) => { const gap = !G.calm && k > now && k < now + .04; if (!i || gap) g.moveTo(px, py); else g.lineTo(px, py); }); g.stroke(); }
      if (!G.calm) glow(g, x + 34 + now * (W - 62), t.cy + 4, 20, "rgba(160,250,255,.8)");
    }
  }
  const KEYS = [ // the square keys below the tubes
    { id: "left-prev", at: [-483, 862], name: "Left screen, picture before", tube: "left", by: -1 }, { id: "left-next", at: [-375, 862], name: "Left screen, next picture", tube: "left", by: 1 },
    { id: "left-power", at: [-153, 862], red: true, name: "Left screen on or off", tube: "left" }, { id: "hold", at: [-43, 862], red: true, name: "Hold the traces, or let them run" },
    { id: "upper-next", at: [232, 575], name: "Upper small screen, next picture", tube: "upper", by: 1 }, { id: "lower-next", at: [395, 575], name: "Lower small screen, next picture", tube: "lower", by: 1 },
    { id: "right-next", at: [965, 862], red: true, name: "Right screen, next picture", tube: "right", by: 1 }, { id: "right-power", at: [1067, 862], red: true, name: "Right screen on or off", tube: "right" },
  ];
  function live(g, V, G) {
    const M = G.monitors;
    for (const [name, t] of Object.entries(TUBES)) {
      const { w, h } = size(t), on = !M.off[name]; g.save(); tube(g, t.cx, t.cy, w, h); g.clip();
      if (on) picture(g, name, PICTURES[name][M.at[name]], t, G); else box(g, t.cx - w, t.cy - h, w * 2, h * 2, fade(g, t.cx - w / 2, t.cy - h / 2, t.cx + w / 2, t.cy + h / 2, "#3b3d42", "#54575b", "#2b2c31"));
      const s = g.createRadialGradient(t.cx, t.cy, h * .45, t.cx, t.cy, w * .64); s.addColorStop(0, "transparent"); s.addColorStop(1, "rgba(0,4,30,.55)"); g.fillStyle = s; g.fillRect(t.cx - w, t.cy - h, w * 2, h * 2); g.restore();
    }
    for (const { id, at: [x, y], red, tube: t } of KEYS) {
      const lit = id === "hold" ? M.hold !== null : red && t && !M.off[t], down = M.down === id;
      box(g, x - 4, y - 4, 58, 42, "#1a1515", 3); box(g, x, y, 50, 34, red ? (lit ? "#c23322" : "#6d1b13") : down ? "#4a4342" : "#0b0909", 2); if (red) { g.fillStyle = "rgba(40,4,2,.35)"; for (let i = 0; i < 12; i++) g.fillRect(x + i * 4.2, y, 1.4, 34); }
    }
  }
  return {
    parts: { whole: { x: -620, y: 74, w: 1910, h: 960 } },
    narrow: { left: { x: -560, y: 196, w: 660, h: 760 }, traces: { x: 90, y: 190, w: 490, h: 790 }, right: { x: 552, y: 210, w: 660, h: 780 } },
    still, live, PICTURES, KEYS,
    spots: () => KEYS.map(({ id, at: [x, y], name }) => ({ id: `mon-${id}`, rect: [x - 14, y - 14, 78, 62], label: name, act: "monitor", arg: id, part: x < 100 ? "left" : x < 600 ? "traces" : "right" })),
  };
})();

/* ---------- The desk of cards (spjtw1692), and the black panels with lamps behind them (spjtw0216) ---------- */
NORTHSLOPE.scenes.cards = (() => {
  const { box, edge, disc, fade, glow, text } = NORTHSLOPE.ink, { letters } = NORTHSLOPE;
  const RED = "#a3222b", YELLOW = "#a9a94b", DARK = "#1b1110";
  const KEYS = [{ id: "slips", x: 556, label: "S", name: "Card of the slips you read" }, { id: "water", x: 645, label: "W", name: "Card of the water" }, { id: "answer", x: 733, label: "", name: "Red key: card of your answer" }];
  const FROM = [["From the wall", 340], ["From the slips", 456], ["By ear", 576], ["By hand", 688]];
  const OFF = -1290; // the lamps stand to the left of the desk

  function oval(g, x, y) { // a small key with two brackets
    box(g, x - 25, y - 20, 50, 40, "#1e1512", 13); g.strokeStyle = "#67655c"; g.lineWidth = 6;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 15, y - 10); g.quadraticCurveTo(x + s * 11, y, x + s * 15, y + 10); g.stroke(); } box(g, x - 3, y - 10, 5, 20, "#5b584f");
  }
  function grey(g, x, y, label) { // a grey key that stands out of the desk
    g.fillStyle = "rgba(20,4,4,.35)"; g.fillRect(x + 6, y + 48, 40, 26);
    g.fillStyle = "#8e8a84"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y); g.lineTo(x + 66, y + 14); g.lineTo(x + 66, y + 50); g.lineTo(x + 34, y + 57); g.lineTo(x, y + 50); g.fill();
    box(g, x + 34, y + 12, 32, 42, fade(g, x + 34, y, x + 66, y + 54, "#bdb9b2", "#8f8b85"), 7); if (label) text(g, label, x + 50, y + 41, 20, "#231c1a", { align: "center" });
  }
  function still(g, V) {
    box(g, V.x, V.y, V.w, V.h, fade(g, 0, 0, 0, 1000, "#55564e", "#4a4b44", "#3b3a36"));
    box(g, V.x, V.y, V.w, 24 - V.y, "#1d1512"); box(g, V.x, 950, V.w, V.y + V.h - 950, fade(g, 0, 950, 0, 1300, "#24201d", "#6d6a62", "#5d5b54"));
    const blocks = [[103, 80, 275, 246, "#a5ad4c", 4, 4, 137, 110, 67, 62], [103, 368, 275, 308, "#a9b0ab", 4, 5, 137, 396, 68, 61], [103, 676, 275, 256, "#8c1526", 4, 4, 133, 708, 68, 62], [1092, 76, 262, 487, "#8c1526", 4, 8, 1122, 108, 66, 61], [1092, 592, 266, 324, "#a5a84a", 4, 5, 1126, 624, 66, 61]];
    for (const [x, y, w, h, c, cols, rows, kx, ky, dx, dy] of blocks) { box(g, x, y, w, h, c, 2); if (x > 1000 && y > 500) box(g, 1224, 592, 134, 182, "#2f3568"); for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) oval(g, kx + k * dx, ky + r * dy); }
    box(g, 1398, 24, 22, 920, "#14110f"); box(g, 1420, 24, 600, 920, "#57584f"); box(g, 1452, 205, 560, 620, "#1d6a35"); box(g, 1452, 205, 560, 16, "#b2ab4f"); box(g, 1452, 222, 560, 34, "#2c3164"); box(g, 1452, 572, 560, 72, "#b2ab4f"); box(g, 1452, 644, 560, 9, "#8c1526");
    // the desk
    box(g, 400, 80, 680, 850, RED, 3); box(g, 406, 282, 54, 584, YELLOW); box(g, 430, 282, 6, 584, "#8b8c3a"); box(g, 816, 282, 258, 578, YELLOW); box(g, 1052, 282, 6, 578, "#8b8c3a");
    g.fillStyle = "#17100f"; for (let y = 284; y < 862; y += 10) { g.fillRect(459, y, 8, 5); g.fillRect(806, y, 8, 5); }
    box(g, 404, 82, 137, 140, "#ae3c44"); g.fillStyle = "#4a1719"; // a table of small signs, that nobody can read
    for (let i = 0; i < 46; i++) g.fillRect(409 + ((i * 29) % 126), 92 + Math.floor(i / 12) * 15, 5 + ((i * 7) % 11), 5 + (i % 3)); disc(g, 468, 160, 9, "#4a1719"); letters.draw(g, "0412", 411, 182, 20, "#4a1719", .55);
    const fitted = (s, x, y, cap, w) => letters.draw(g, s, x, y, cap, "#dbc6bc", w / (letters.width(s) * cap)); fitted("CARD DESK", 549, 99, 24, 184); fitted("T4", 748, 95, 34, 48); fitted("TAKE", 562, 239, 22, 88); fitted("ONE", 678, 238, 22, 66);
    grey(g, 836, 124, "o"); grey(g, 836, 212, "c"); grey(g, 979, 124); grey(g, 979, 212); text(g, "IN", 912, 164, 31, "#4a1518", { squeeze: .82 }); text(g, "OUT", 909, 252, 31, "#4a1518", { squeeze: .7 });
    for (const [y, h] of [[284, 198], [560, 304]]) { box(g, 492, y - 2, 292, h + 4, "#120b0a", 3); box(g, 495, y, 286, h, fade(g, 495, y, 781, y + h, "#1d1211", "#191010", "#211614"), 3); }
    "1234".split("").forEach((n, i) => text(g, n, 511, 332 + i * 42, 20, "#c9bdb4", { align: "center" })); "ABCD".split("").forEach((n, i) => text(g, n, 514, 594 + i * 43.5, 20, "#c9bdb4", { align: "center" }));
    for (const y of [346, 462, 581]) box(g, 554, y, 204, 4, "#0a0605", 2);
    FROM.forEach(([s, y]) => text(g, s, 836, y + 60, 25, "#3a2b1c", { squeeze: .82 }));
    box(g, 818, 758, 82, 106, "#17100f"); g.fillStyle = "#c9c3b4"; for (let i = 0; i < 9; i++) { g.fillRect(821 + i * 9, 759, 4, 6); g.fillRect(821 + i * 9, 857, 4, 6); } for (let i = 0; i < 11; i++) { g.fillRect(819, 764 + i * 9, 6, 4); g.fillRect(893, 764 + i * 9, 6, 4); } box(g, 827, 768, 64, 86, "#a29f92"); text(g, "T4", 859, 846, 84, "#17100f", { align: "center", squeeze: .56 });
    grey(g, 916, 806, "o");
    box(g, 60, 24, 1360, 926, fade(g, 60, 0, 1420, 0, "rgba(0,0,0,0)", "rgba(0,0,0,.02)", "rgba(10,0,0,.26)", "rgba(10,0,0,.42)")); box(g, 60, 24, 1360, 926, fade(g, 0, 300, 0, 950, "rgba(8,0,0,0)", "rgba(8,0,0,.24)"));
    for (const x of [741, 764]) { disc(g, x, 66, 8, "#8b7440"); disc(g, x - 2, 64, 3, "#e8d9a0"); }
    lamps(g, V);
  }

  /* Black panels: thin lines, small names, and lamps that shine through. */
  const L = (x) => x + OFF;
  const PUMPS = [[370, 740], [440, 740], [370, 794]];
  function lamps(g, V) {
    if (V.x > L(1300)) return;
    box(g, L(-600), 24, 1784, 926, "#3c3a41"); for (const x of [20, 594, 1168]) box(g, L(x), 24, 6, 926, "#1b191d");
    for (const x of [90, 380, 770, 980]) for (let i = 0; i < 6; i++) box(g, L(x), 34 + i * 14, 105, 5, "#16141a"); box(g, L(604), 78, 150, 60, "#3a0e14");
    for (const [x, y, w, h] of [[28, 144, 562, 262], [28, 412, 562, 276], [28, 694, 562, 254], [602, 150, 562, 255], [602, 412, 562, 276], [602, 694, 562, 254]]) box(g, L(x), y, w, h, fade(g, L(x), y, L(x + w), y + h, "#06050d", "#030208", "#070510"));
    const pale = "#8f8c95", yellow = "#8f8a40", name = (s, x, y, size = 13) => letters.draw(g, s, L(x), y, size, pale, .8);
    for (let i = 0; i < 6; i++) box(g, L(46 + i * 79), 166, 2, 196, "#4c4a55"); box(g, L(28), 163, 562, 2, "#4c4a55"); edge(g, L(30), 256, 516, 26, yellow, 4); box(g, L(32), 254, 512, 13, "#7c1b22"); box(g, L(32), 364, 512, 13, "#80626a");
    name("WELL", 533, 152, 10); ["HEAT", "AIR", "TANK", "DRILL", "DOORS"].forEach((s, i) => { name(s, 134 + i * 79 - 12, 232, 7); });
    name("BASE", 533, 426, 10); edge(g, L(30), 452, 540, 146, "#4c4a55", 2); box(g, L(32), 517, 536, 20, "#66707e"); box(g, L(32), 537, 536, 5, "#8d3038"); edge(g, L(364), 552, 192, 46, yellow, 5); name("HEARD BELOW", 374, 562, 7.5); edge(g, L(442), 620, 134, 32, "#9b2226", 3); name("NO DOUBT", 450, 625, 5.5);
    name("PUMPS", 520, 706, 11); edge(g, L(24), 736, 554, 186, "#5f5c66", 11); edge(g, L(330), 768, 80, 20, yellow, 3); name("PUMP ORDER", 336, 775, 5.6); edge(g, L(28), 829, 460, 44, "#3c4a68", 2); edge(g, L(402), 822, 70, 20, yellow, 3); name("WATER", 408, 828, 8);
    name("1", 398, 746, 10); name("2", 426, 746, 10); name("3", 398, 800, 10);
    name("ICE 3", 1106, 160, 10); edge(g, L(646), 250, 480, 128, "#55536a", 2); box(g, L(648), 252, 478, 9, yellow); edge(g, L(1090), 262, 36, 76, yellow, 6); name("EAST", 670, 292, 8); box(g, L(648), 264, 20, 56, "#8d1c22");
    name("LISTEN", 676, 428, 10); name("LIST", 676, 503, 10); edge(g, L(840), 434, 182, 28, yellow, 3); edge(g, L(700), 520, 112, 98, yellow, 3); ["DRILL", "PIPE", "SLIP", "HAND"].forEach((s, i) => name(s, 722, 530 + i * 19, 6.5)); name("WATCH", 1090, 426, 10);
    g.fillStyle = "#99781f"; g.beginPath(); g.moveTo(L(866), 486); g.lineTo(L(1010), 486); g.lineTo(L(1026), 502); g.lineTo(L(1026), 622); g.lineTo(L(1010), 640); g.lineTo(L(866), 640); g.lineTo(L(848), 622); g.lineTo(L(848), 502); g.fill(); box(g, L(912), 516, 48, 46, "#b4501f"); disc(g, L(936), 539, 11, "#5c1410"); box(g, L(866), 532, 20, 10, "#c02a1e"); box(g, L(976), 532, 20, 10, "#5c1410"); box(g, L(886), 596, 34, 32, "#1a1408", 4);
    edge(g, L(722), 850, 24, 90, yellow, 3); box(g, L(727), 866, 14, 40, "#6d1a14"); box(g, L(920), 766, 11, 98, "#a08a8c"); edge(g, L(990), 742, 160, 184, "#55536a", 3); name("OUT", 770, 750, 8);
    box(g, L(28), 952, 1140, 400, "#45434a"); for (const x of [540, 652]) box(g, L(x), 990, 10, 180, "#a09a9c", 5); box(g, L(676), 986, 172, 60, "#241014");
  }
  const lamp = (g, x, y, color, on, w = 24, h = 13) => { if (on) glow(g, L(x + w / 2), y + h / 2, Math.min(w, 30) * 1.2, color + "77"); box(g, L(x), y, w, h, on ? color : "#1c161d", 2); };

  function live(g, V, G) {
    const C = G.cards, done = [G.seen.count || G.seen.knock || G.seen.stop || G.seen.drill, G.slips.length > 0, G.seen.listen, !!G.end];
    FROM.forEach(([, y], i) => { const on = done[i]; box(g, 838, y - 20, 44, 40, on ? "#74d8b4" : "#2b2621", 2); if (on) glow(g, 860, y, 46, "rgba(110,240,200,.35)"); box(g, 976, y - 20, 44, 42, on ? "#5b0c17" : "#d9142a", 2); if (!on) glow(g, 998, y, 46, "rgba(255,40,50,.3)"); });
    // two round lamps: a card is ready, a card is out
    for (const [x, on, a, b] of [[576, !!G.end, "#ffa62c", "#b56a1c"], [746, !!C.out, "#8a7cff", "#241c33"]]) { disc(g, x - 7, 184, 34, fade(g, x - 40, 150, x + 20, 220, "#5d5753", "#e6dfd8", "#6d6661")); disc(g, x - 2, 185, 29, fade(g, x - 30, 160, x + 20, 214, "#a9a19b", "#4d4541"));
      if (on) glow(g, x + 4, 188, 84, a + "66"); g.save(); g.fillStyle = on ? a : b; g.beginPath(); g.roundRect(x - 18, 161, 46, 54, 24); g.fill(); g.strokeStyle = "rgba(20,8,4,.35)"; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(x - 14, 167 + i * 5.2); g.lineTo(x + 2, 167 + i * 5.2); g.stroke(); } disc(g, x + 13, 188, 17, on ? "#ffd98c" : b); disc(g, x + 17, 183, 5, on ? "#fff8e0" : "rgba(255,240,225,.75)"); g.restore(); }
    KEYS.forEach(({ id, x, label }) => { const d = C.down === id ? 5 : 0, r = id === "answer"; g.fillStyle = r ? "#8a1a24" : "#b9b5aa"; g.beginPath(); g.moveTo(x, 751 + d); g.lineTo(x + 36, 750 + d); g.lineTo(x + 63, 764 + d); g.lineTo(x + 63, 804 + d); g.lineTo(x + 40, 809 + d); g.lineTo(x, 806 + d); g.fill(); box(g, x + 38, 767 + d, 25, 41, r ? (G.end && G.blink ? "#ee3a48" : "#c02634") : "#dcd8cd", 6); if (label) text(g, label, x + 50.5, 796 + d, 21, "#2a211f", { align: "center" }); });
    if (C.fed) { const h = C.fed * 74; g.save(); g.beginPath(); g.rect(540, 692, 260, 200); g.clip(); g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(560, 694, 206, h + 6); g.fillStyle = fade(g, 0, 692, 0, 692 + h, "#8f887a", "#dcd4c2"); g.beginPath(); g.moveTo(556, 692); g.lineTo(760, 692); g.lineTo(770, 692 + h); g.lineTo(546, 692 + h); g.fill(); g.restore(); }
    box(g, 554, 688, 206, 5, "#070403", 2); if (C.fed) box(g, 556, 690, 204, 3, "#efe6d6");
    if (V.x > L(1300)) return;
    const b = G.beat, on = (n) => (Math.imul(n * 131 + b * 7, 2654435761) >>> 0) % 100;
    for (let i = 0; i < 5; i++) { const x = 134 + i * 79 - 12, wrong = i === 2 && !G.end || i === 3 && !G.end; disc(g, L(x + 12), 178, 9, i === 1 ? "#f3e6cf" : "#5d5a60"); lamp(g, x, 208, "#d8242c", wrong || on(i) < 22); lamp(g, x, 256, "#ffe9b8", !wrong && on(i + 9) < 66); lamp(g, x, 310, "#66d8cf", !wrong); lamp(g, x, 364, i === 4 ? "#ffe9b8" : "#ff3a30", wrong || i === 4); }
    [[212, 442, "#9a97a0"], [212, 474, "#66626c"], [370, 476, "#ffe0a8"], [472, 478, "#8f96ff"], [524, 478, "#8d2430"], [450, 526, "#ff3a30"], [370, 526, "#ff3a30"], [214, 540, "#c04a38"], [214, 562, "#9a97a0"], [370, 632, "#ff3a30"], [454, 632, "#e8262c"], [500, 632, "#e6b8b0"]].forEach(([x, y, c], i) => lamp(g, x, y, c, on(i + 20) < 76)); disc(g, L(384), 450, 9, "#ffd9a0"); disc(g, L(460), 450, 9, "#c7a878");
    lamp(g, 398, 582, "#f0c4c0", true, 80, 11);
    PUMPS.forEach(([x, y], i) => lamp(g, x, y, "#ff4030", G.pumps.includes(i), 24, 14)); lamp(g, 446, 902, "#6fe0dc", G.pumps.length === 3, 24, 13); lamp(g, 210, 850, "#ff4a34", !G.end, 24, 13); lamp(g, 212, 744, "#e6cda4", true); disc(g, L(222), 718, 9, "#7fc7ff"); disc(g, L(458), 719, 10, "#e8902c"); lamp(g, 490, 794, "#c02a38", on(50) < 60, 30, 15);
    for (let i = 0; i < 7; i++) { disc(g, L(656 + i * 75), 186, 8, i === 3 ? "#d8261e" : "#4a4750"); lamp(g, 644 + i * 75, 216, i === 4 ? "#ff3a26" : i % 2 ? "#7c1c26" : "#30407c", i === 4 || on(60 + i) < 40); lamp(g, 644 + i * 75, 264, i === 2 ? "#ffe9c4" : "#c99aa2", i === 2 || on(70 + i) < 50); lamp(g, 644 + i * 75, 318, ["#53515c", "#53515c", "#30407c", "#ff3a30", "#eee4da", "#22304e", "#53515c"][i], i === 3 || i === 4); lamp(g, 644 + i * 75, 370, i === 6 ? "#6fe0dc" : "#7c1c26", i === 6 || on(80 + i) < 30); }
    lamp(g, 634, 446, "#ff4030", true, 38, 18); lamp(g, 770, 446, "#ff4030", on(90) < 70, 40, 20); lamp(g, 634, 496, "#30407c", true, 38, 14); lamp(g, 770, 492, "#6fd6dc", !!G.seen.listen, 40, 20); lamp(g, 634, 628, "#ff4030", true, 38, 18);
    [[800, 748, "#f0dcc4"], [726, 800, "#6fd6dc"], [800, 800, "#22424c"], [800, 851, "#ff4030"], [800, 902, "#6fd6dc"], [684, 812, "#a02430"]].forEach(([x, y, c], i) => lamp(g, x, y, c, i !== 2, 24, 13));
  }

  /* The card itself, 80 columns by 12 rows. x, y, w: its place on the window. */
  function card(g, x, y, w, card, upTo = 80) {
    const h = w * .44, c = w / 87, r = h / 14.3, X = (i) => x + c * (3.5 + i), Y = (k) => y + r * (1.2 + k);
    g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = w * .03; g.shadowOffsetY = w * .01; g.fillStyle = fade(g, x, y, x + w, y + h, "#efe5cf", "#e6dac0"); g.beginPath(); g.moveTo(x + h * .1, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.lineTo(x, y + h * .16); g.closePath(); g.fill(); g.restore();
    box(g, x, y + h * .945, w, h * .055, "#a3222b");
    g.font = `500 ${c * 1.1}px monospace`;
    for (let k = 2; k < 12; k++) for (let i = 0; i < 80; i++) { g.fillStyle = "rgba(150,70,60,.42)"; g.textAlign = "center"; g.fillText(String(k - 2), X(i) + c / 2, Y(k) + r * .72); }
    const s = card.text.slice(0, upTo);
    [...s].forEach((ch, i) => text(g, ch, X(i) + c / 2, y + r * .98, c * 1.55, "#2a2024", { align: "center", face: "mono", weight: 600 }));
    card.punch.slice(0, upTo).forEach((rows, i) => rows.forEach((n) => box(g, X(i) + c * .16, Y(NORTHSLOPE.story.ROWS.indexOf(n)) + r * .06, c * .68, r * .84, "#120d0c")));
    return h;
  }
  return {
    parts: { desk: { x: 90, y: 48, w: 1290, h: 900 }, lamps: { x: OFF + 20, y: 26, w: 1160, h: 940 } },
    narrow: { desk: { x: 392, y: 70, w: 700, h: 870 }, lamps: { x: OFF + 24, y: 136, w: 572, h: 820 } },
    still, live, card, KEYS,
    spots: () => [
      ...KEYS.map(({ id, x, name }) => ({ id: `card-${id}`, rect: [x - 6, 742, 76, 76], label: name, act: "card", arg: id, part: "desk" })),
      ...PUMPS.map(([x, y], i) => ({ id: `pump-${i + 1}`, rect: [L(x) - 14, y - 14, 52, 42], label: `Pump ${i + 1}`, act: "pump", arg: i, part: "lamps" })),
    ],
  };
})();
