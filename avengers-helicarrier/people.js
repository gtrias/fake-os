"use strict";
/* The callers: drawn figures in the dark with light only at their edges. Nobody real. Every figure is made of paths in a box
   of 200 x 290; a path is filled nearly black, and light bleeds in from the side where the lamp is. */
const PEOPLE = (() => {
  const P = (d) => new Path2D(d), COLD = "#86a8cc", PALE = "#cfdcec", SKIN = "#93a2bb", WARM = "#a88f86";
  /* a head of curls: a ring of small arcs around an ellipse, open below between the two angles */
  const curls = (x, y, rx, ry, n, size, from = 0, to = Math.PI * 2) => { let d = ""; for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n, px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry; d += i ? `A${size} ${size} 0 0 1 ${px.toFixed(1)} ${py.toFixed(1)} ` : `M${px.toFixed(1)} ${py.toFixed(1)} `; } return new Path2D(d + "Z"); };
  const HEAD = "M100 52 C119 52 131 66 131 87 C131 97 130 104 128 111 C125 124 114 136 100 136 C86 136 75 124 72 111 C70 104 69 97 69 87 C69 66 81 52 100 52 Z";
  const EARS = "M70 88 C64 85 63 94 66 101 C68 106 71 107 73 105 Z M130 88 C136 85 137 94 134 101 C132 106 129 107 127 105 Z";
  const NECK = "M84 118 L84 146 C84 156 76 160 70 164 L130 164 C124 160 116 156 116 146 L116 118 Z";

  /* each figure: [path, base, light colour, strength, from the left?, from the right?, blur] from the back to the front */
  const CAST = {
    chair: { parts: [
      [P("M88 128 L112 128 L118 162 L82 162 Z"), "#0c1119", SKIN, .35, 1, 1, 8],
      [P("M14 290 C16 236 18 204 36 190 C54 178 74 172 84 154 L116 154 C126 172 146 178 164 190 C182 204 184 236 186 290 Z"), "#0a0f18", COLD, .95, 1, 1, 13],
      [P(EARS), "#111722", SKIN, .7, 1, 1, 5], [P(HEAD), "#121823", SKIN, .8, 1, 1, 12],
      [P("M66 98 C58 74 64 50 84 42 C100 34 124 36 134 52 C142 66 139 84 134 98 C132 84 128 74 120 68 C108 74 90 72 78 66 C72 76 69 86 66 98 Z"), "#28313f", "#f0f4fa", 1.5, 1, 1, 15],
      [P("M76 150 C84 160 92 166 100 178 C108 166 116 160 124 150 L132 166 L108 206 L100 190 L92 206 L68 166 Z"), "#0d131e", COLD, .85, 1, 1, 6],
      [P("M84 236 L116 236 L114 272 C114 277 86 277 86 272 Z M116 243 C127 242 127 260 115 260 L115 256 C122 256 122 247 116 247 Z"), "#1c2532", "#dfe8f4", 1.2, 1, 1, 7],
      [P("M46 290 C50 268 64 256 80 250 C88 248 92 252 90 257 L84 262 C90 262 92 268 86 270 L88 274 C86 280 76 282 68 290 Z M154 290 C150 268 136 256 120 250 C112 248 108 252 110 257 L116 262 C110 262 108 268 114 270 L112 274 C114 280 124 282 132 290 Z"), "#1a212e", SKIN, 1.25, 1, 1, 8],
    ], glasses: 1, face: .9 },
    grey: { parts: [
      [P("M-6 290 C-4 226 10 194 40 182 C62 174 78 168 82 150 L118 150 C122 168 138 174 160 182 C190 194 204 226 206 290 Z"), "#0b1018", COLD, 1, 1, 1, 16],
      [P(HEAD), "#121721", SKIN, .8, 1, 1, 11],
      [P("M71 100 C70 124 74 148 100 154 C126 148 130 124 129 100 C126 112 118 114 110 113 C104 110 96 110 90 113 C82 114 74 112 71 100 Z"), "#1a1f28", "#a9b8cc", 1, 1, 1, 9],
      [P("M66 78 C64 46 78 30 100 30 C122 30 136 46 134 78 C124 72 76 72 66 78 Z"), "#141b28", COLD, 1.1, 1, 1, 12], [P("M64 70 C76 63 124 63 136 70 L136 85 C124 78 76 78 64 85 Z"), "#1c2636", PALE, 1, 1, 1, 6],
      [P("M72 150 C84 162 116 162 128 150 L136 168 C120 184 80 184 64 168 Z"), "#101826", COLD, 1, 1, 1, 7],
      ...[196, 214, 232, 250].map((y) => [P(`M20 ${y} C60 ${y + 12} 140 ${y + 12} 180 ${y} L180 ${y + 3} C140 ${y + 15} 60 ${y + 15} 20 ${y + 3} Z`), "#0f1622", COLD, .3, 1, 1, 5]),
    ], face: .8 },
    flat: { parts: [
      [curls(100, 92, 44, 52, 17, 9.5), "#10151f", "#b9c8dd", 1.2, 1, 1, 9],
      [P(NECK), "#0c1119", SKIN, .5, 1, 1, 8],
      [P("M18 290 C20 236 26 204 46 192 C62 184 78 178 84 160 L100 190 L116 160 C122 178 138 184 154 192 C174 204 180 236 182 290 Z"), "#0b111b", COLD, 1, 1, 1, 13],
      [P(HEAD), "#131924", SKIN, .8, 1, 1, 11],
      [curls(100, 66, 34, 15, 13, 8), "#151b26", "#b9c8dd", .7, 1, 1, 7],
      [P("M82 160 L100 192 L94 210 L70 178 Z M118 160 L100 192 L106 210 L130 178 Z"), "#141d2c", COLD, 1, 1, 1, 6],
      [P("M60 88 C60 80 74 80 74 88 L74 106 C74 113 60 113 60 106 Z"), "#202a39", PALE, 1.1, 1, 1, 5],
    ], mike: 1, face: 1 },
    goat: { parts: [
      [P(NECK), "#0c1119", WARM, .5, 1, 1, 8],
      [P("M10 290 C12 232 22 200 48 188 C66 180 78 176 84 160 L116 160 C122 176 134 180 152 188 C178 200 188 232 190 290 Z"), "#0b1019", COLD, .9, 1, 1, 13],
      [P(EARS), "#12161f", WARM, .8, 1, 1, 5], [P(HEAD), "#11151d", WARM, .75, 1, 1, 11],
      [P("M76 116 C80 132 90 142 100 142 C110 142 120 132 124 116 C118 126 110 126 100 125 C90 126 82 126 76 116 Z"), "#151a22", "#9aa6b8", .8, 1, 1, 6],
      [P("M69 76 C66 48 80 39 100 39 C120 39 134 48 131 76 C120 69 80 69 69 76 Z"), "#1d2634", PALE, 1.1, 1, 1, 8],
      [P("M54 184 C70 166 82 162 92 168 C112 178 128 172 140 164 C152 172 158 184 158 194 C130 206 104 214 84 238 C74 254 70 274 70 290 L40 290 C38 250 40 208 54 184 Z"), "#141c29", PALE, .9, 1, 1, 10],
      [P("M70 194 C96 190 120 186 146 178 L149 182 C122 192 96 196 70 200 Z M60 214 C76 208 96 204 116 198 L108 206 C90 212 74 218 60 222 Z"), "#1b2534", COLD, .5, 1, 1, 4],
    ], face: .9 },
    keeper0: { parts: [
      [P("M66 60 C50 90 54 140 40 176 C70 190 130 190 160 176 C146 140 150 90 134 60 Z"), "#0c121c", COLD, .9, 1, 1, 12], [P(NECK), "#0c1119", SKIN, .5, 1, 1, 8],
      [P("M8 290 C10 232 24 196 50 184 C70 172 80 168 88 158 L100 176 L112 158 C120 168 130 172 150 184 C176 196 190 232 192 290 Z"), "#0b131c", "#9fc0c8", 1.05, 1, 1, 13],
      [P(HEAD), "#131924", SKIN, .85, 1, 1, 11], [P("M67 94 C62 62 78 42 100 42 C122 42 138 62 133 94 C130 78 122 68 100 64 C78 68 70 78 67 94 Z"), "#18202c", "#d5deea", 1.1, 1, 1, 9],
      [P("M126 100 C138 124 134 150 142 176 C146 196 140 214 134 226 C130 208 132 196 128 180 C122 160 128 130 122 112 Z"), "#18202c", "#d5deea", 1, 1, 1, 6],
      [P("M96 178 L104 178 L104 290 L96 290 Z"), "#16202c", "#9fc0c8", .7, 1, 1, 3],
    ], face: 1 },
    keeper1: { parts: [
      [P(NECK), "#0c1119", WARM, .5, 1, 1, 8], [P("M-8 290 C-6 230 12 198 42 186 C64 178 78 174 84 158 L116 158 C122 174 136 178 158 186 C188 198 206 230 208 290 Z"), "#0b1018", COLD, 1, 1, 1, 15],
      [P(EARS), "#12161f", WARM, .8, 1, 1, 5], [P(HEAD), "#10141c", WARM, .75, 1, 1, 11],
      [P("M58 70 C60 44 82 36 104 36 C128 36 142 50 142 66 L132 74 C112 66 84 66 58 78 Z M56 78 C74 66 104 66 118 72 C100 74 74 80 54 86 Z"), "#19212e", PALE, 1.1, 1, 1, 8],
      [P("M84 160 L100 184 L116 160 L128 170 L104 214 L96 214 L72 170 Z"), "#141c29", COLD, .9, 1, 1, 6],
    ], lamp: 1, face: .8 },
    keeper2: { parts: [
      [curls(100, 34, 14, 13, 9, 5), "#161d29", "#d5deea", 1.1, 1, 1, 7], [P(NECK), "#0c1119", SKIN, .5, 1, 1, 8],
      [P("M20 290 C22 236 28 206 48 194 C64 184 78 178 84 160 L116 160 C122 178 136 184 152 194 C172 206 178 236 180 290 Z"), "#0b1019", COLD, 1, 1, 1, 13],
      [P(EARS), "#12161f", SKIN, .8, 1, 1, 5], [P(HEAD), "#121823", SKIN, .8, 1, 1, 11],
      [P("M68 92 C62 60 80 42 100 42 C120 42 138 60 132 92 C130 76 120 64 100 62 C80 64 70 76 68 92 Z"), "#18202c", "#d5deea", 1.1, 1, 1, 9],
      [P("M70 154 C84 168 116 168 130 154 L142 172 C124 192 76 192 58 172 Z M112 182 L132 178 L140 236 L118 240 Z"), "#1a2230", "#c8b8c0", 1, 1, 1, 8],
    ], face: 1 },
  };

  /* light that bleeds into a shape from one side: the shadow of everything that is not the shape */
  function lit(c, path, base, light, power, left, right, blur, k) {
    c.fillStyle = base; c.fill(path); const out = new Path2D("M-900 -900 H1100 V292 H-900 Z"); out.addPath(path);
    c.save(); c.clip(path); c.fillStyle = "#000"; c.shadowColor = light; c.shadowBlur = blur * .62 * k;
    for (const [on, dx] of [[left, .5], [right, -.36]]) if (on) { c.globalAlpha = Math.min(1, power * (dx > 0 ? .5 : .32)); c.shadowOffsetX = dx * blur * k; c.shadowOffsetY = .5 * blur * k; c.fill(out, "evenodd"); }
    c.shadowBlur = blur * .22 * k; c.globalAlpha = Math.min(1, power * .5); c.shadowOffsetX = .08 * blur * k; c.shadowOffsetY = .16 * blur * k; c.fill(out, "evenodd"); c.restore();
    if (blur > 11) { const g = c.createLinearGradient(0, 200, 0, 290); g.addColorStop(0, "rgba(7,9,14,0)"); g.addColorStop(1, "rgba(7,9,14,.86)"); c.fillStyle = g; c.save(); c.clip(path); c.fillRect(-20, 200, 240, 100); c.restore(); }
  }
  function features(c, f, k) {                                                  // a face that is only just there
    c.save(); c.lineCap = "round"; c.globalAlpha = .5 * f; c.fillStyle = "#05080d"; c.shadowColor = "#05080d"; c.shadowBlur = 5 * k;
    for (const x of [87, 113]) { c.beginPath(); c.ellipse(x, 90, 7.5, 4.4, 0, 0, 7); c.fill(); }
    c.beginPath(); c.ellipse(100, 113, 7, 1.6, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(100, 121, 9, 1.5, 0, 0, 7); c.fill(); c.shadowBlur = 0;
    c.globalAlpha = .2 * f; c.strokeStyle = "#a9b8cf"; c.lineWidth = 1.1; c.stroke(P("M79 83 C83 80 89 80 93 83 M107 83 C111 80 117 80 121 83"));
    c.globalAlpha = .16 * f; c.stroke(P("M98 88 C97 96 95 103 95 107 C97 110 103 110 105 107")); c.stroke(P("M91 122 C96 124 104 124 109 122"));
    c.globalAlpha = .5 * f; c.fillStyle = "#c4d2e6"; for (const x of [88.5, 114.5]) { c.beginPath(); c.arc(x, 90, .8, 0, 7); c.fill(); } c.restore();
  }
  function draw(c, who, x, y, w, h) {                                           // the box x, y, w, h is filled by the figure, cut at its edges
    const cast = CAST[who], m = c.getTransform(), k = Math.max(w / 200, h / 290) * Math.hypot(m.a, m.b), s = Math.max(w / 200, h / 290);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = "#080a10"; c.fillRect(x, y, w, h);
    const g = c.createRadialGradient(x + w / 2, y + h * .45, 0, x + w / 2, y + h * .45, h * .6); g.addColorStop(0, "rgba(38,50,70,.34)"); g.addColorStop(1, "rgba(8,10,16,0)"); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.translate(x + w / 2 - 100 * s, y + (h < 280 * s ? -20 * s : h - 290 * s));   // a low window cuts the hands, not the head
     c.scale(s, s);
    for (const part of cast.parts) lit(c, ...part, k);
    features(c, cast.face, k); c.lineCap = "round";
    if (cast.glasses) { c.strokeStyle = "rgba(190,205,226,.62)"; c.lineWidth = 1.1; c.stroke(P("M78 86 h18 v5 c0 8 -18 8 -18 0 Z M104 86 h18 v5 c0 8 -18 8 -18 0 Z M96 88 C98 86 102 86 104 88 M78 87 L70 85 M122 87 L130 85")); c.fillStyle = "rgba(200,216,240,.16)"; c.fill(P("M80 87 h9 l-6 8 c-3 -1 -3 -5 -3 -8 Z M106 87 h9 l-6 8 c-3 -1 -3 -5 -3 -8 Z")); }
    if (cast.mike) { c.strokeStyle = "#8fa2ba"; c.lineWidth = 2; c.stroke(P("M68 110 C70 124 78 128 88 126")); c.fillStyle = "#b9c6d8"; c.beginPath(); c.ellipse(89, 126, 4, 2.6, 0, 0, 7); c.fill(); c.strokeStyle = "rgba(150,170,196,.6)"; c.lineWidth = 3; c.stroke(P("M66 84 C64 40 136 40 134 84")); }
    if (cast.lamp) { const l = c.createRadialGradient(158, 244, 2, 158, 244, 74); l.addColorStop(0, "rgba(255,190,96,.55)"); l.addColorStop(1, "rgba(255,170,70,0)"); c.fillStyle = l; c.fillRect(0, 0, 200, 290); c.fillStyle = "#ffd28a"; c.fill(P("M150 232 h16 l4 26 h-24 Z")); c.strokeStyle = "#5d5a58"; c.lineWidth = 2; c.stroke(P("M150 232 h16 l4 26 h-24 Z M152 232 C150 216 166 216 164 232")); }
    c.restore();
  }
  return { draw, CAST };
})();
