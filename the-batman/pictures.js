"use strict";
/* The pictures of the stick and the clips, drawn once each on a canvas. No file is loaded and nobody is in them.
   Sodium light, black shapes and one red light, as the photographs of the film have; the places are the tribute's own. */
const PICTURES = (() => {
  const TAU = Math.PI * 2;
  const dice = (seed) => { let s = seed * 48271 % 2147483647 || 7; return () => (s = s * 48271 % 2147483647) / 2147483647; };
  const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.round(w), height: Math.round(h) });

  /* A pen with the few strokes that every scene uses. */
  function pen(g, w, h) {
    const p = {
      g, w, h,
      box(x, y, bw, bh, fill) { g.fillStyle = fill; g.fillRect(x, y, bw, bh); },
      shape(points, fill) { g.fillStyle = fill; g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); },
      disc(x, y, r, fill) { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); },
      down(y0, y1, ...stops) { const f = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c)); return f; },
      across(x0, x1, ...stops) { const f = g.createLinearGradient(x0, 0, x1, 0); stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c)); return f; },
      /* Light: added to what is there. colour "r,g,b". */
      glow(x, y, r, colour, a = 1, flat = 1) {
        g.save(); g.globalCompositeOperation = "lighter"; g.translate(x, y); g.scale(1, flat);
        const f = g.createRadialGradient(0, 0, 0, 0, 0, r);
        f.addColorStop(0, `rgba(${colour},${a})`); f.addColorStop(.25, `rgba(${colour},${a * .42})`); f.addColorStop(.6, `rgba(${colour},${a * .1})`); f.addColorStop(1, `rgba(${colour},0)`);
        g.fillStyle = f; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
      },
      blurred(px, draw) { g.save(); g.filter = `blur(${px}px)`; draw(); g.restore(); },
      bricks(x, y, bw, bh, size, tone, a, roll) {
        g.fillStyle = tone;
        for (let row = 0; row * size < bh; row++) for (let bx = x - (row % 2) * size; bx < x + bw; bx += size * 2) {
          const left = Math.max(x, bx), right = Math.min(x + bw, bx + size * 2 - 1.5); if (right <= left) continue;
          g.globalAlpha = a * (.35 + roll() * .65); g.fillRect(left, y + row * size, right - left, size - 1.5);
        }
        g.globalAlpha = 1;
      },
      letters(text, x, y, size, fill, o = {}) {
        g.save(); g.translate(x, y); if (o.turn) g.rotate(o.turn); if (o.wide) g.scale(o.wide, 1);
        g.font = `600 ${size}px "Desk Sans", sans-serif`; g.textAlign = o.align || "center"; g.textBaseline = "middle"; if (o.space) g.letterSpacing = `${o.space}px`;
        if (o.halo) { g.shadowColor = o.halo; g.shadowBlur = o.blur || size * .6; }
        g.fillStyle = fill; g.fillText(text, 0, 0); g.restore();
      },
      dial(x, y, r, [hour, minute], o = {}) {
        if (!o.dark) p.glow(x, y, r * 3.4, "255,214,140", .55);
        p.disc(x, y, r * 1.14, o.ring || "#17110b"); p.disc(x, y, r, o.dark ? "#1b1712" : "#f7e6bd");
        const ink = o.dark ? "#3a2f22" : "#1a1209", hand = (turn, long, thick) => { g.save(); g.translate(x, y); g.rotate(turn * TAU); g.fillStyle = ink; g.fillRect(-thick / 2, -long, thick, long * 1.16); g.restore(); };
        for (let i = 0; i < 12; i++) { g.save(); g.translate(x, y); g.rotate(i / 12 * TAU); g.fillStyle = ink; const big = i % 3 === 0; g.fillRect(-r * (big ? .045 : .025), -r * .92, r * (big ? .09 : .05), r * (big ? .22 : .13)); g.restore(); }
        hand((hour % 12 + minute / 60) / 12, r * .54, r * .13); hand(minute / 60, r * .8, r * .085); p.disc(x, y, r * .09, ink);
      },
      /* Wet ground: the light above it, turned over and pulled long. */
      wet(y, a = .5) {
        g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = a; g.translate(0, y * 2 + (h - y) * .25); g.scale(1, -1.25); g.filter = "blur(5px)";
        g.beginPath(); g.rect(0, y - (h - y), w, h - y); g.drawImage(g.canvas, 0, y - (h - y), w, h - y, 0, y - (h - y) * .8, w, (h - y)); g.restore();
      },
      globe(x, y, r) { p.glow(x, y, r * 5, "255,196,110", .8); p.blurred(r * .12, () => { p.disc(x, y, r, "#fffaf0"); p.box(x - r * .3, y + r * .8, r * .6, r * .5, "#ffe9c0"); }); },
      beam(x0, y0, x1, y1, thick, light) { p.blurred(thick * .16, () => { g.lineCap = "butt"; g.strokeStyle = "#0a0603"; g.lineWidth = thick; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = light; g.lineWidth = thick * .16; g.beginPath(); g.moveTo(x0, y0 - thick * .36); g.lineTo(x1, y1 - thick * .36); g.stroke(); }); },
    };
    return p;
  }

  /* ---- the places. Every scene is drawn 440 high and as wide as its ratio says ---- */
  const SCENES = {
    bakery(p, roll) {
      const { w, h, g } = p; p.box(0, 0, w, h, "#140a05"); p.bricks(0, 0, w, 120, 11, "#6a3514", .55, roll);
      p.box(26, 96, w - 52, 250, p.down(96, 346, "#ffc86a", "#f08a2c", "#7a3208"));
      p.box(26, 200, w - 52, 5, "#5a2808"); p.box(26, 262, w - 52, 5, "#4a2006");
      for (const y of [200, 262]) for (let x = 40; x < w - 50; x += 27) { const lw = 21 + roll() * 5; g.fillStyle = roll() > .5 ? "#a8541a" : "#c26a24"; g.beginPath(); g.ellipse(x + 8, y - 7, lw / 2, 9, 0, 0, TAU); g.fill(); g.fillStyle = "#ffd58a88"; g.beginPath(); g.ellipse(x + 6, y - 11, lw / 3.4, 2.6, 0, 0, TAU); g.fill(); }
      p.dial(w * .5, 142, 33, [2, 50]); for (const x of [.24, .76]) { p.box(w * x - 1, 96, 2, 26, "#2a1204"); p.glow(w * x, 132, 90, "255,190,90", .9); p.disc(w * x, 128, 9, "#fff2cf"); }
      p.box(26, 292, w - 52, 54, p.down(292, 346, "#74340e", "#2c1204")); for (let x = 40; x < w - 60; x += 48) p.box(x, 300, 36, 16, "#e79a40");
      for (const x of [26, w * .36, w * .68, w - 32]) p.box(x - 3, 92, 7, 256, "#1a0a03");
      p.box(12, 48, w - 24, 42, "#2a0f05"); p.letters("HALLORAN’S BAKERY", w / 2, 70, 25, "#ffd38a", { halo: "#ff8a1e", space: 1 });
      p.box(0, 346, w, h - 346, p.down(346, h, "#2c1206", "#0c0502")); p.wet(346, .55); p.glow(w / 2, 220, 300, "255,140,40", .22);
    },
    pharmacy(p, roll) {
      const { w, h, g } = p; p.box(0, 0, w, h, "#070605"); p.bricks(0, 0, w, 300, 13, "#40301f", .4, roll);
      const L = w * .3, R = w * .82; p.box(L, 150, R - L, 170, p.down(150, 320, "#9aa67e", "#5f6f52", "#1d2419"));
      for (const y of [186, 224, 262]) { p.box(L, y, R - L, 3, "#1c2218"); for (let x = L + 8; x < R - 10; x += 11 + roll() * 9) { const t = 12 + roll() * 15; p.box(x, y - t, 6 + roll() * 4, t, ["#3f5a3c", "#8a5a24", "#c9c39a", "#27402f"][Math.floor(roll() * 4)]); } }
      p.box(L + (R - L) * .62, 150, 74, 178, "#11150f"); p.box(L + (R - L) * .62 + 8, 160, 58, 100, "#b8bd92"); p.box(L + (R - L) * .62 - 3, 146, 4, 182, "#060504");
      p.box(L - 10, 96, R - L + 20, 40, "#0e1510"); p.letters("QUILL PHARMACY", (L + R) / 2 - 26, 117, 25, "#cfe8c4", { halo: "#3fae6a", space: 1 });
      const X = w * .16, Y = 120, a = 20; p.glow(X, Y, 190, "60,220,130", .75); g.shadowColor = "#4dffa0"; g.shadowBlur = 22; p.box(X - a / 2 - 1, Y - 34, a + 2, 68, "#b8ffd6"); p.box(X - 34, Y - a / 2 - 1, 68, a + 2, "#b8ffd6"); g.shadowBlur = 0; p.box(X - 4, Y - 28, 8, 56, "#28b56c"); p.box(X - 28, Y - 4, 56, 8, "#28b56c");
      p.box(w * .9 - 40, 56, 44, 4, "#0c0a08"); p.dial(w * .87, 96, 41, [7, 25]);
      p.box(0, 326, w, h - 326, p.down(326, h, "#1a1710", "#060504")); p.wet(326, .5); p.glow(w * .87, 130, 200, "255,190,100", .22);
    },
    laundry(p, roll) {
      const { w, h, g } = p; p.box(0, 0, w, h, "#120a06"); p.box(0, 60, w, 280, p.down(60, 340, "#d3853a", "#b0601f", "#4a2008"));
      for (let x = 0; x < w; x += 26) for (let y = 60; y < 170; y += 26) { g.globalAlpha = .1 + roll() * .16; p.box(x + 1, y + 1, 24, 24, "#ffdca0"); } g.globalAlpha = 1;
      p.dial(w * .64, 122, 34, [2, 50]); p.letters("BLUE DRUM", w * .26, 112, 27, "#3b1a08", { space: 1 }); p.letters("LAUNDRY", w * .26, 142, 21, "#3b1a08", { space: 3 });
      for (let i = 0; i < 5; i++) { const x = 6 + i * w / 4.7; p.box(x, 190, 74, 126, p.down(190, 316, "#f2d6a4", "#a8682c")); p.box(x + 5, 196, 64, 14, "#6b3a16"); p.disc(x + 37, 260, 29, "#5a3a24"); p.disc(x + 37, 260, 23, "#17252c"); g.fillStyle = "#6fa3b0"; g.beginPath(); g.ellipse(x + 30, 268, 15, 10, i, 0, TAU); g.fill(); p.disc(x + 28, 250, 5, "#e8f4f2"); }
      p.box(0, 316, w, h - 316, p.down(316, h, "#6a2f0c", "#120703")); p.wet(330, .4); p.glow(w * .5, 60, 300, "255,170,80", .5);
      p.beam(-20, 262, w + 20, 168, 44, "#d98c34"); p.beam(-20, 318, w + 20, 226, 18, "#b06a22"); p.beam(w * .05, 90, w * .62, -40, 26, "#c87a2a");
    },
    radio(p, roll) {
      const { w, h } = p; p.box(0, 0, w, h, "#0b0504"); p.bricks(0, 0, w, h, 14, "#4c1c10", .42, roll);
      p.box(60, 130, w - 120, 180, p.down(130, 310, "#8a3a1a", "#d47a2c", "#4a1c0a")); for (let x = 66; x < w - 70; x += 15) for (let y = 136; y < 226; y += 15) p.box(x, y, 12, 12, (x + y) % 2 ? "#5c2410" : "#6e2d14");
      p.dial(w * .68, 184, 36, [2, 50]); p.box(96, 262, 190, 48, "#2a1008"); for (let i = 0; i < 9; i++) { p.box(106 + i * 19, 272, 3, 26, "#120604"); p.box(102 + i * 19, 276 + (i * 7) % 14, 11, 5, "#ffcf86"); }
      p.box(150, 172, 3, 74, "#0c0503"); p.box(140, 168, 34, 3, "#0c0503"); p.disc(178, 176, 11, "#120705"); for (const x of [56, w * .5, w - 64]) p.box(x, 126, 8, 190, "#0a0403"); p.box(56, 306, w - 112, 9, "#0a0403");
      const c = w * .5; p.glow(c, 82, 330, "255,24,40", .85); p.box(c - 84, 58, 168, 48, "#5c0610"); p.box(c - 78, 64, 156, 36, "#ff2436"); p.letters("ON AIR", c, 83, 28, "#ffe9e2", { space: 4 });
      p.letters("RADIO CALLOW 96", c, 352, 24, "#c98a54", { space: 3 }); p.box(0, 392, w, 48, "#060302"); p.wet(392, .5);
    },
    cinema(p, roll) {
      const { w, h, g } = p; p.box(0, 0, w, h, "#0a0303"); p.bricks(0, 0, w, 250, 12, "#4a1a12", .34, roll);
      p.box(w * .2, 210, w * .62, 130, p.down(210, 340, "#ff5a34", "#c41c1c", "#4c0508")); for (let i = 0; i < 5; i++) { const x = w * (.225 + i * .118); p.box(x, 222, w * .1, 118, p.down(222, 340, "#ffb35c", "#c23a1c", "#3a0606")); p.box(x + w * .048, 222, 3, 118, "#2a0505"); p.box(x + w * .036, 280, 4, 18, "#ffe2a4"); }
      p.box(w * .14, 156, w * .72, 50, "#1c0707"); p.box(w * .16, 162, w * .68, 30, "#f6dca8"); p.letters("LAST FILM  23:10", w * .38, 178, 22, "#2a0a08", { space: 2 }); for (let x = w * .145; x < w * .86; x += 14) { p.disc(x, 201, 3.4, "#fff0c4"); p.glow(x, 204, 22, "255,180,90", .3); }
      p.dial(w * .73, 178, 36, [2, 50]);
      const X = w * .075; p.box(X - 26, 14, 52, 190, "#1d0405"); ["R", "E", "X"].forEach((c, i) => p.letters(c, X, 48 + i * 60, 54, "#ff5a62", { halo: "#ff1a2e", blur: 26 })); p.glow(X, 110, 260, "255,20,40", 1);
      p.shape([[w * .2, 340], [w * .82, 340], [w * 1.1, h], [-w * .1, h]], p.down(340, h, "#b0141c", "#3a0407")); p.box(0, 338, w * .2, h, "#0b0403"); p.box(w * .84, 338, w, h, "#0b0403"); p.wet(340, .6); p.glow(w * .5, 390, 360, "255,20,34", .5, .3);
      for (const x of [.24, .8]) { p.box(w * x, 316, 5, 60, "#c98f4a"); p.disc(w * x + 2.5, 314, 7, "#ffd98e"); } g.strokeStyle = "#5c0a10"; g.lineWidth = 8; g.beginPath(); g.moveTo(w * .8, 326); g.quadraticCurveTo(w * .9, 372, w * 1.02, 330); g.stroke();
    },
    depot(p, roll) {
      const { w, h } = p; p.box(0, 0, w, h, "#0b0704"); p.box(0, 40, w, 210, p.down(40, 250, "#241206", "#7a3f14", "#c8782a")); for (let i = 0; i < 7; i++) { p.box(i * w / 6 - 3, 40, 6, 210, "#120903"); p.glow(i * w / 6 + 46, 54, 120, "255,170,80", .5); p.box(i * w / 6 + 20, 48, 52, 5, "#ffeac0"); }
      p.dial(w * .5, 118, 36, [2, 50]);
      for (let i = 0; i < 4; i++) { const x = 14 + i * w * .25, bw = w * .215; p.box(x, 176, bw, 176, p.down(176, 352, "#d9a35c", "#8a4d1c", "#1c0d05")); p.box(x + 7, 206, bw - 14, 66, p.down(206, 272, "#1a120c", "#4d3a2a")); p.box(x + bw * .5 - 2, 206, 4, 66, "#8a4d1c"); p.box(x + 14, 184, bw - 28, 16, "#1a0c04"); p.letters(["0520", "14", "DEPOT", "7"][i], x + bw / 2, 193, 14, "#ffb84a"); for (const k of [.14, .86]) { p.disc(x + bw * k, 306, 8, i === 0 ? "#fff6dc" : "#c4b18c"); if (i === 0) p.glow(x + bw * k, 306, 110, "255,220,150", .8); } p.box(x + 4, 330, bw - 8, 9, "#160a04"); }
      p.box(0, 352, w, 88, p.down(352, h, "#3a1d0a", "#080402")); p.wet(352, .5);
      p.beam(w * .28, h + 20, w * 1.06, 60, 30, "#e09a3c"); p.beam(-30, h - 20, w + 30, h - 118, 40, "#c17c2a"); p.beam(-20, h - 104, w * .72, h + 30, 20, "#9a5c1e"); p.beam(-20, 26, w * .3, -20, 40, "#d98c34"); if (roll() < 0) p.box(0, 0, 0, 0, "#000");
    },
    taxi(p, roll) {
      const { w, h, g } = p; p.box(0, 0, w, h, p.across(0, w, "#c2601a", "#8c3f0f", "#4a1d07")); for (let i = 0; i < 420; i++) { g.globalAlpha = .06 + roll() * .1; p.box(roll() * w, roll() * h, 2 + roll() * 5, 1.5, roll() > .5 ? "#ffb866" : "#1c0a02"); } g.globalAlpha = 1;
      g.save(); g.transform(.94, .34, -.62, .8, 96, -14); p.letters("TAXI", 62, 34, 78, "#f0b050", { wide: 1.15 }); g.globalAlpha = .3; for (let i = 0; i < 70; i++) p.box(-60 + roll() * 260, -10 + roll() * 90, 10 + roll() * 20, 2.5, "#9a4712"); g.restore();
      p.shape([[0, 210], [230, h], [0, h]], "#5a2a0c"); g.strokeStyle = "#2e1204"; g.lineWidth = 3; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 30 - 20, 210 + i * 29); g.lineTo(i * 30 - 130, h); g.stroke(); } g.lineWidth = 9; g.strokeStyle = "#d98a3a"; g.beginPath(); g.moveTo(-4, 206); g.lineTo(236, h + 4); g.stroke();
      /* The car, seen from the window of the tower: roof, glass, bonnet, long lights. */
      g.save(); g.translate(w * .57, h * .56); g.rotate(.36); p.blurred(8, () => p.box(-190, 0, 400, 112, "#1a0802cc"));
      const body = (o, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(-200 + o, -92 + o * .7, 400 - o * 2, 172 - o * 1.4, 46); g.fill(); }; body(0, "#1c0b04"); body(5, p.down(-90, 80, "#d98230", "#7c3a10", "#2a1005")); g.fillStyle = p.across(60, 190, "#a8561c", "#e39a48"); g.beginPath(); g.roundRect(76, -74, 112, 136, 26); g.fill();
      p.shape([[-96, -66], [58, -66], [94, -76], [94, 64], [58, 54], [-96, 54], [-136, 62], [-136, -74]], "#120805"); g.fillStyle = p.down(-60, 52, "#e08a34", "#6a2f0c"); g.beginPath(); g.roundRect(-92, -58, 142, 106, 12); g.fill(); p.shape([[60, -62], [90, -70], [90, -20], [60, -14]], "#c98a50"); p.shape([[-100, -60], [-130, -68], [-130, 10], [-100, 4]], "#5a3018");
      g.fillStyle = "#fff0c0"; g.beginPath(); g.roundRect(-36, -26, 26, 44, 5); g.fill(); g.save(); g.rotate(Math.PI / 2); p.letters("TAXI", -4, 23, 14, "#3a1804"); g.restore(); p.glow(-22, -4, 90, "255,220,140", .7);
      g.strokeStyle = "#ffd79a88"; g.lineWidth = 3; g.beginPath(); g.moveTo(-160, -82); g.lineTo(150, -82); g.stroke(); for (const y of [-62, 46]) { p.disc(190, y, 11, "#fffbe8"); p.glow(196, y, 170, "255,240,190", 1); } g.restore();
      p.globe(w * .23, h * .9, 30); p.globe(w * .36, h * 1.01, 24); g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = p.across(w * .8, w, "#00000000", "#ffb45a22"); g.fillRect(w * .8, 0, w, h); g.restore();
    },
    phone(p, roll) {
      const { w, h, g } = p; p.box(0, 0, w, h, p.down(0, h, "#1c0e05", "#2c1507", "#0a0502")); p.glow(w * .4, 4, 260, "255,170,70", .95); p.box(0, 292, w, h - 292, p.down(292, h, "#4a240c", "#100703"));
      p.box(w * .8, 20, 5, 290, "#0c0603"); p.box(w * .44, 18, w * .37, 5, "#0c0603"); p.blurred(3, () => p.box(w * .3, 14, 54, 12, "#fff3d0"));
      const X = w * .32, W = 108; p.glow(X + W / 2, 220, 240, "255,196,110", .55); p.box(X - 6, 118, W + 12, 14, "#0c0603"); p.box(X, 130, W, 200, p.down(130, 330, "#ffe2a4", "#f0a24a", "#8a4414")); p.box(X, 130, W, 24, "#241006"); p.letters("PHONE  14", X + W / 2, 143, 14, "#ffd995", { space: 1 });
      p.box(X + 56, 186, 28, 48, "#2a1408"); p.box(X + 61, 192, 18, 12, "#c98a4a"); g.strokeStyle = "#1a0c05"; g.lineWidth = 3; g.beginPath(); g.moveTo(X + 60, 230); g.bezierCurveTo(X + 40, 280, X + 30, 220, X + 48, 200); g.stroke();
      for (const x of [X, X + W / 2 - 3, X + W - 6]) p.box(x, 154, 6, 178, "#160a04"); for (const y of [200, 262, 326]) p.box(X, y, W, 5, "#160a04"); p.wet(332, .6);
      g.strokeStyle = "#ffcf8a"; g.lineWidth = 1; for (let i = 0; i < 90; i++) { g.globalAlpha = .06 + roll() * .2; const x = roll() * w, y = roll() * h, l = 10 + roll() * 16; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * .22, y + l); g.stroke(); } g.globalAlpha = 1;
    },
    tower(p, roll) {
      const { w, h, g } = p; p.box(0, 0, w, h, p.down(0, h, "#0c1016", "#241a16", "#4a2810")); for (let i = 0; i < 40; i++) { g.globalAlpha = .2 + roll() * .5; p.box(roll() * w, 236 + roll() * 46, 2, 2, "#ffb45a"); } g.globalAlpha = 1;
      const X = w * .6, W = 104; p.shape([[X - W / 2 - 8, 86], [X, 22], [X + W / 2 + 8, 86]], "#0b0705"); p.box(X - W / 2, 86, W, 206, p.across(X - W / 2, X + W / 2, "#3a200f", "#1c0f07")); p.bricks(X - W / 2, 86, W, 206, 9, "#7a441c", .24, roll);
      p.dial(X, 164, 40, [2, 50], { dark: true, ring: "#0a0604" }); p.box(X - 6, 98, 12, 15, "#ffe2a0"); p.glow(X, 105, 76, "255,200,110", .95);
      p.box(w * .1, 244, w * .82, 62, "#150b06"); p.shape([[w * .08, 246], [w * .14, 226], [w * .88, 226], [w * .94, 246]], "#0c0704"); for (let i = 0; i < 9; i++) p.box(w * (.14 + i * .087), 260, 22, 30, i === 6 ? "#a8581c" : "#26140a"); p.letters("FERRY", w * .26, 238, 14, "#c98a4a", { space: 4 });
      p.box(0, 306, w, h, p.down(306, h, "#20120a", "#040303")); p.wet(306, .8); p.glow(w * .1, 250, 150, "255,150,60", .7); p.disc(w * .1, 250, 5, "#fff0c8"); g.fillStyle = "#ffb45a"; for (let i = 0; i < 60; i++) { g.globalAlpha = roll() * .2; g.fillRect(w * (.02 + roll() * .2), 312 + roll() * 120, 8 + roll() * 26, 1.6); } g.globalAlpha = 1;
    },
    stairs(p, roll) {
      const { w, h } = p; p.box(0, 0, w, h, "#0c0603"); p.shape([[0, 0], [w * .26, 60], [w * .26, 250], [0, h]], "#2c1407"); p.shape([[w, 0], [w * .74, 60], [w * .74, 250], [w, h]], "#3a1b09"); p.box(w * .26, 0, w * .48, 130, "#080503");
      for (let i = 0; i < 15; i++) { const t = i / 14, y = 128 + t * t * 300, half = w * (.24 + t * .3), d = 6 + t * 24; p.box(w / 2 - half, y, half * 2, d * .5, `rgb(${120 + t * 100},${58 + t * 52},${20 + t * 18})`); p.box(w / 2 - half, y + d * .5, half * 2, d, `rgb(${46 + t * 20},${20 + t * 8},7)`); }
      p.glow(w * .74, 84, 260, "255,176,80", 1); p.disc(w * .74, 84, 10, "#fff6da"); p.box(w * .74, 70, 40, 4, "#0b0502"); p.bricks(0, 0, w * .2, h, 15, "#8a4a1a", .12, roll); p.glow(w * .5, 330, 200, "255,150,60", .3, .5);
    },
    kiosk(p, roll) {
      const { w, h, g } = p; p.box(0, 0, w, h, "#080504"); p.bricks(0, 0, w, 240, 14, "#38200f", .32, roll); p.box(w * .2, 120, w * .56, 170, p.down(120, 290, "#ffe0a0", "#e8953c", "#6a2f0e")); p.box(w * .17, 104, w * .62, 18, "#140a05"); p.letters("TANNER ROAD", w * .48, 114, 13, "#ffcf86", { space: 2 });
      p.box(w * .26, 160, 70, 100, "#c4521e"); p.letters("7", w * .26 + 35, 212, 60, "#ffe9c4"); p.box(w * .46, 246, w * .26, 7, "#2a1206"); p.box(w * .48, 253, 5, 36, "#2a1206"); p.box(w * .7, 253, 5, 36, "#2a1206"); for (const x of [.2, .47, .75]) p.box(w * x, 120, 5, 174, "#140a05");
      p.box(0, 292, w, h, p.down(292, h, "#4a2510", "#090403")); g.lineWidth = 4; for (const k of [0, 46, 130, 176]) { g.strokeStyle = "#e0a050"; g.globalAlpha = .7; g.beginPath(); g.moveTo(w * .34 + k * .4, 292); g.lineTo(-60 + k * 1.9, h); g.stroke(); } g.globalAlpha = 1; p.wet(292, .55); p.glow(w * .48, 130, 280, "255,190,100", .5);
    },
    /* Houses by number: the rest of his 48 nights. */
    block(p, roll, lit) {
      const { w, h } = p; p.box(0, 0, w, h, "#060403"); const cols = 6 + Math.floor(roll() * 4), rows = 5 + Math.floor(roll() * 2), x0 = 20 + roll() * 60, cw = (w - x0 - 20) / cols, rh = 330 / rows;
      p.box(x0 - 16, 14, w - x0 + 6, 350, p.across(0, w, "#2a1409", "#4a2510", "#180b05")); p.bricks(x0 - 16, 14, w - x0 + 6, 350, 9, "#8a4d20", .16, roll);
      const chosen = new Set(); while (chosen.size < lit) chosen.add(Math.floor(roll() * cols * rows));
      for (let i = 0; i < cols * rows; i++) { const x = x0 + (i % cols) * cw, y = 32 + Math.floor(i / cols) * rh, on = chosen.has(i), ww = cw * .62, wh = rh * .62; p.box(x - 2, y - 2, ww + 4, wh + 5, "#130904"); p.box(x, y, ww, wh, on ? p.down(y, y + wh, "#fff0bd", "#f5a548") : p.down(y, y + wh, "#120c0a", "#1f120a")); if (on) { p.glow(x + ww / 2, y + wh / 2, 130, "255,180,90", .8); p.box(x, y, ww * (.2 + roll() * .2), wh, "#c06a28"); } p.box(x + ww / 2 - 1, y, 2, wh, "#130904"); }
      p.box(0, 364, w, 80, p.down(364, h, "#331808", "#080402")); const lx = 60 + roll() * (w - 120); p.box(lx, 250, 4, 130, "#050302"); p.disc(lx + 2, 248, 8, "#fff3d2"); p.glow(lx, 250, 210, "255,160,60", .8); p.wet(364, .6);
    },
    row(p, roll, lit) {
      const { w, h } = p; p.box(0, 0, w, h, p.down(0, h, "#080a0e", "#1a100a", "#060302")); const n = 5, chosen = new Set(); while (chosen.size < lit) chosen.add(Math.floor(roll() * n * 2)); let x = -10;
      for (let i = 0; i < n; i++) { const bw = w / n + 6, top = 90 + roll() * 60; p.shape([[x, top + 40], [x + bw / 2, top - 14], [x + bw, top + 40], [x + bw, 350], [x, 350]], ["#2c160a", "#3a1d0c", "#22110a"][i % 3]); p.bricks(x + 4, top + 44, bw - 8, 300 - top, 8, "#8a4a1c", .14, roll); for (let k = 0; k < 2; k++) { const on = chosen.has(i * 2 + k), y = top + 62 + k * 84, wx = x + bw * .3; p.box(wx, y, bw * .4, 48, on ? "#ffd98a" : "#0e0907"); if (on) p.glow(wx + bw * .2, y + 24, 130, "255,180,90", .8); p.box(wx + bw * .2 - 1, y, 2, 48, "#160b06"); } x += w / n; }
      p.box(0, 350, w, h, p.down(350, h, "#3c1d0a", "#080402")); p.globe(60 + roll() * (w - 120), 396, 16); p.wet(350, .4);
    },
    door(p) {
      const { w, h } = p; p.box(0, 0, w, h, "#0c0f0d"); p.box(w * .22, 40, w * .56, 340, "#1c2621"); for (const x of [.25, .51]) { p.box(w * x, 60, w * .24, 300, p.down(60, 360, "#3a200e", "#a85a20", "#2a1206")); p.box(w * x + (x < .3 ? w * .21 : 10), 190, 7, 70, "#d8c08a"); } p.glow(w * .5, 70, 260, "255,190,100", .8); p.box(w * .46, 58, w * .08, 9, "#fff2ce"); p.letters("HARBOUR PRECINCT", w * .5, 26, 17, "#9ab8a8", { space: 4 }); p.box(0, 380, w, 60, "#101612"); p.wet(380, .6);
    },
    canteen(p, roll) {
      const { w, h, g } = p; p.box(0, 0, w, h, p.down(0, h, "#101812", "#1d2a22", "#0a0e0b")); p.glow(w * .5, 60, 380, "255,214,150", .9); p.shape([[w * .4, 60], [w * .6, 60], [w * .66, 96], [w * .34, 96]], "#0b0f0c"); p.shape([[w * .1, 300], [w * .9, 300], [w, h], [0, h]], p.down(300, h, "#b98a52", "#4a3018"));
      p.blurred(5, () => p.box(w * .3, 326, w * .42, 14, "#2a180a")); g.fillStyle = p.across(w * .3, w * .5, "#d8dcd4", "#5f6a62"); g.beginPath(); g.roundRect(w * .3, 216, 120, 112, 26); g.fill(); p.box(w * .3 + 38, 202, 44, 14, "#29332d"); g.lineWidth = 9; g.strokeStyle = "#29332d"; g.beginPath(); g.arc(w * .3 + 122, 268, 30, -1.4, 1.4); g.stroke(); for (const x of [.58, .7]) { g.fillStyle = "#e9efe6"; g.beginPath(); g.roundRect(w * x, 278, 50, 50, 8); g.fill(); g.lineWidth = 6; g.strokeStyle = "#e9efe6"; g.beginPath(); g.arc(w * x + 52, 302, 13, -1.5, 1.5); g.stroke(); } if (roll() < 0) return;
    },
    harbour(p, roll) {
      const { w, h, g } = p; p.box(0, 0, w, h, p.down(0, h, "#060a10", "#101418", "#060606")); for (let i = 0; i < 120; i++) { g.globalAlpha = .3 + roll() * .6; p.box(roll() * w, 170 + roll() * 28, 2, 2, roll() > .3 ? "#ffbf6a" : "#b8dcff"); } g.globalAlpha = 1; p.shape([[w * .34, 236], [w * .74, 236], [w * .7, 262], [w * .37, 262]], "#d9c9a4"); p.box(w * .42, 210, w * .22, 27, "#efe2bd"); for (let i = 0; i < 9; i++) p.box(w * .43 + i * 14, 217, 8, 9, "#ffb648"); p.box(w * .52, 188, 12, 22, "#a8381c"); p.glow(w * .54, 226, 200, "255,190,110", .2); p.box(0, 262, w, h, "#07090b"); p.wet(262, .9);
    },
    /* The last picture of the night: the tower with its clock lit, and one window for each person who came. */
    morning(p, roll, came) {
      const { w, h, g } = p; p.box(0, 0, w, h, p.down(0, 330, "#22334a", "#7a6a78", "#f0a868")); p.glow(w * .16, 300, 420, "255,170,90", .7, .5);
      const X = w * .6, W = 112; p.shape([[X - W / 2 - 8, 86], [X, 18], [X + W / 2 + 8, 86]], "#241c22"); p.box(X - W / 2, 86, W, 206, p.across(X - W / 2, X + W / 2, "#7a5040", "#3a2a2c")); p.bricks(X - W / 2, 86, W, 206, 9, "#c08a60", .22, roll); p.dial(X, 160, 43, [6, 12]);
      p.box(w * .06, 240, w * .88, 66, "#2c2024"); p.shape([[w * .04, 242], [w * .1, 220], [w * .92, 220], [w * .97, 242]], "#1d161b"); p.letters("FERRY", w * .24, 232, 14, "#ffcf9a", { space: 4 });
      for (let i = 0; i < 8; i++) { const on = i <= came, x = w * (.1 + i * .105); p.box(x, 258, 30, 34, on ? "#ffe0a0" : "#1a1418"); if (on) p.glow(x + 15, 275, 70, "255,200,110", .7); p.box(x + 14, 258, 2, 34, "#2c2024"); }
      p.box(0, 306, w, h, p.down(306, h, "#a8806c", "#2c3a4a")); p.wet(306, .35); p.shape([[w * .02, 338], [w * .22, 338], [w * .2, 352], [w * .04, 352]], "#efe4cc"); p.box(w * .06, 324, w * .1, 15, "#f8efd8"); g.fillStyle = "#ffffff66"; g.fillRect(w * .22, 350, w * .2, 1.5);
    },
  };

  let speck = null;
  function grain() {
    if (speck) return speck;
    speck = sheet(128, 128); const g = speck.getContext("2d"), d = g.createImageData(128, 128), roll = dice(11);
    for (let i = 0; i < d.data.length; i += 4) { const v = roll() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 26; }
    g.putImageData(d, 0, 0); return speck;
  }
  function finish(p) {
    const { g, w, h } = p, f = g.createRadialGradient(w * .5, h * .48, h * .34, w * .5, h * .5, Math.hypot(w, h) * .56);
    f.addColorStop(0, "#00000000"); f.addColorStop(1, "#000000a8"); g.fillStyle = f; g.fillRect(0, 0, w, h);
    g.save(); g.globalCompositeOperation = "overlay"; g.fillStyle = g.createPattern(grain(), "repeat"); g.fillRect(0, 0, w, h); g.restore();
  }
  function draw(picture, came = 0) {
    const h = 440, w = Math.round(h * picture.ratio), c = sheet(w, h), p = pen(c.getContext("2d"), w, h);
    SCENES[picture.kind](p, dice(picture.seed || picture.no + 3), picture.kind === "morning" ? came : picture.lit);
    finish(p); return c;
  }

  /* ---- the clips ---- */
  const CLIPS = {
    /* Behind the clock: a pale disc with numbers the wrong way round, the harbour through it, tea for two. t in seconds. */
    locked(p, t) {
      const { w, h, g } = p, X = w * .5, Y = h * .37, r = w * .43; p.box(0, 0, w, h, "#05080d"); p.disc(X, Y, r * 1.07, "#0a1016"); p.disc(X, Y, r, p.down(Y - r, Y + r, "#5f86a4", "#9ab8c8", "#d8b489"));
      const roll = dice(5); g.save(); g.beginPath(); g.arc(X, Y, r, 0, TAU); g.clip(); for (let i = 0; i < 26; i++) { g.globalAlpha = .16 + roll() * .3 + Math.sin(t * .7 + i) * .05; p.disc(roll() * w, Y + r * (.36 + roll() * .5), 3 + roll() * 9, roll() > .4 ? "#ffd9a0" : "#dff2ff"); } g.restore();
      g.save(); g.translate(X, Y); g.scale(-1, 1); g.font = `600 ${r * .2}px "Desk Sans", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1a2a36"; for (let i = 1; i <= 12; i++) g.fillText(i, Math.sin(i / 12 * TAU) * r * .82, -Math.cos(i / 12 * TAU) * r * .82);
      const m = (232 + t / 60) / 60, hand = (a, long, thick) => { g.save(); g.rotate(a * TAU); g.fillStyle = "#0a1218"; g.beginPath(); g.moveTo(-thick, r * .16); g.lineTo(-thick * .5, -long); g.lineTo(thick * .5, -long); g.lineTo(thick, r * .16); g.fill(); g.restore(); }; hand(m / 12, r * .5, r * .055); hand(m % 1, r * .76, r * .035); g.restore(); p.disc(X, Y, r * .07, "#0a1218");
      for (const a of [.4, 1.2, 2.2, 3.5, 4.6, 5.5]) { g.strokeStyle = "#0a121855"; g.lineWidth = 3; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); g.stroke(); }
      p.box(0, h * .74, w, h * .26, p.down(h * .74, h, "#1c1814", "#070605")); const L = w * .2, T = h * .74; p.glow(L, T - 78, w * .62, "255,190,110", .75); p.box(L - 2, T - 62, 4, 60, "#0a0806"); p.shape([[L - 24, T - 60], [L + 24, T - 60], [L + 13, T - 88], [L - 13, T - 88]], "#e8a84e"); p.box(L - 20, T - 3, 40, 5, "#0a0806");
      for (const x of [.5, .72]) { const cx = w * x; g.fillStyle = "#d8d2c2"; g.beginPath(); g.roundRect(cx, T - 26, 34, 32, 5); g.fill(); g.lineWidth = 4; g.strokeStyle = "#d8d2c2"; g.beginPath(); g.arc(cx + 36, T - 10, 8, -1.5, 1.5); g.stroke(); g.strokeStyle = "#ffffff"; g.lineWidth = 3; g.globalAlpha = .22; for (const k of [10, 22]) { g.beginPath(); for (let i = 0; i <= 12; i++) { const y = T - 32 - i * 5; g.lineTo(cx + k + Math.sin(t * 1.6 + i * .6 + k) * i * .6, y); } g.stroke(); } g.globalAlpha = 1; }
      g.save(); g.globalCompositeOperation = "multiply"; p.box(0, 0, w, h, "#b9cbd8"); g.restore();
    },
    noon(p, t) { const { w, h } = p; p.box(0, 0, w, h, p.down(0, h, "#6f93a8", "#a9c0c6", "#6d7a78")); p.box(w * .14, 0, w * .72, h, "#45555a"); p.bricks(w * .14, 0, w * .72, h, 16, "#8fa0a0", .3, dice(3)); p.dial(w / 2, h * .42, w * .3, [12, t / 60], { ring: "#1c2a30" }); const swing = Math.sin(t * 2.6) * .3; p.g.save(); p.g.translate(w / 2, h * .7); p.g.rotate(swing); p.box(-2, 0, 4, 54, "#1c2a30"); p.disc(0, 60, 14, "#c9a050"); p.g.restore(); },
    wheel(p, t) {
      const { w, h, g } = p; p.box(0, 0, w, h, p.down(0, h, "#12222c", "#2c4552", "#101a20")); const wheel = (x, y, r, n, a, tone) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = tone; for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); g.fillRect(-r * .06, -r * 1.12, r * .12, r * .2); g.restore(); } g.beginPath(); g.arc(0, 0, r, 0, TAU); g.arc(0, 0, r * .72, 0, TAU, true); g.fill(); for (let i = 0; i < 5; i++) { g.save(); g.rotate(i / 5 * TAU); g.fillRect(-r * .05, -r * .8, r * .1, r * .8); g.restore(); } g.beginPath(); g.arc(0, 0, r * .16, 0, TAU); g.fill(); g.restore(); };
      const run = t < 8 ? 0 : (t - 8) * .5; wheel(w * .42, h * .36, w * .3, 24, run, "#8a9a94"); wheel(w * .72, h * .6, w * .17, 14, -run * 24 / 14 + .1, "#c9a050"); wheel(w * .3, h * .72, w * .2, 16, -run * 1.5 + .07, "#6d8088");
    },
  };
  const film = (id, canvas, t) => { const g = canvas.getContext("2d"); CLIPS[id](pen(g, canvas.width, canvas.height), t); };

  return { draw, film, sheet };
})();
