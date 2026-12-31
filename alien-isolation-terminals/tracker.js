"use strict";
/* The motion tracker, on a canvas. Every number is a place in the corrected frame, 1380 x 1110 (compare/README.md). */
const RustleTracker = (() => {
  const VIEW = { x: 20, y: -120, w: 1370, h: 1230 };
  const APEX = [688, 757], ARC = 655, SPOKE = 680, RING = [690, 684], GLASS = { x: 228, y: 75, w: 940, h: 833, r: 52 };
  const C = { line: "#c0f8c0", text: "#6df874", label: "#46cf49", led: "#f2653c" };
  const EDGE = 41.2 * Math.PI / 180, UP = -Math.PI / 2;
  const at = (angle, r, o = APEX) => [o[0] + Math.sin(angle) * r, o[1] - Math.cos(angle) * r];
  function rounded(g, { x, y, w, h, r }) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function line(g, a, b, w) { g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
  function sector(g, from, to) { g.beginPath(); g.arc(...RING, 212, UP + from, UP + to); g.arc(...RING, 125, UP + to, UP + from, true); g.closePath(); }
  const QUARTERS = { left: [-Math.PI * .72, -EDGE - .1], right: [EDGE + .1, Math.PI * .72], back: [Math.PI * .77, Math.PI * 1.23] };

  /* What never changes is drawn once: the case, the dark glass, and the picture. */
  function plate(scale, draw) {
    const c = document.createElement("canvas"); c.width = Math.round(VIEW.w * scale); c.height = Math.round(VIEW.h * scale);
    const g = c.getContext("2d"); g.scale(scale, scale); g.translate(-VIEW.x, -VIEW.y); draw(g); return c;
  }
  function drawCase(g) {
    const knob = (x, y, w, h) => { g.fillStyle = "#0b0c0e"; g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill(); g.strokeStyle = "#1d2023"; g.lineWidth = 3; g.stroke(); };
    knob(22, 150, 60, 150); knob(22, 560, 60, 160);
    for (const [y, h] of [[40, 96], [170, 70], [600, 130], [770, 96]]) knob(1322, y, 58, h);
    /* bar over the case */
    g.strokeStyle = "#17191c"; g.lineWidth = 20; g.beginPath(); g.moveTo(420, -62); g.quadraticCurveTo(470, -108, 640, -106); g.lineTo(1010, -106); g.quadraticCurveTo(1160, -104, 1190, -62); g.stroke();
    const body = g.createLinearGradient(0, -70, 0, 1090); body.addColorStop(0, "#1b1d20"); body.addColorStop(.06, "#0d0e10"); body.addColorStop(.9, "#08090a"); body.addColorStop(1, "#050506");
    g.fillStyle = body; g.beginPath(); g.roundRect(66, -70, 1264, 1165, 30); g.fill(); g.strokeStyle = "#26292c"; g.lineWidth = 3; g.stroke();
    g.strokeStyle = "#1a1c1e"; g.lineWidth = 4; g.strokeRect(118, -8, 1150, 1000); /* the frame in front */
    g.fillStyle = "#1c1e20"; g.font = "34px RustleBold"; g.fillText("RUSTLE", 1075, 45); g.fillText("MADE FOR THE NIGHT ROUND", 180, 1058);
    /* lights */
    g.shadowColor = "#ff3a12"; g.shadowBlur = 16; g.fillStyle = C.led;
    for (let i = 0; i < 8; i++) for (const x of [162, 1178]) g.fillRect(x, 155 + i * 95.2, 37, 20);
    g.save(); g.font = "52px RustleBold"; g.textBaseline = "alphabetic"; g.fillText("-MD", 326, 66); g.fillText("3-419", 410, 962); g.fillText("80-FRS", 802, 962); g.restore();
    g.fillStyle = "#ff5a42"; g.fillRect(1292, 285, 22, 40); g.shadowColor = "#fff"; g.fillStyle = "#f4f7ff"; g.fillRect(1292, 520, 22, 48);
    g.shadowBlur = 0; rounded(g, GLASS); g.fillStyle = "#1a1c1a"; g.fill();
  }
  function drawPicture(g) {
    rounded(g, GLASS); g.save(); g.clip();
    const bg = g.createRadialGradient(690, 560, 60, 690, 520, 690); bg.addColorStop(0, "#2f752f"); bg.addColorStop(.45, "#235a24"); bg.addColorStop(.8, "#17381a"); bg.addColorStop(1, "#0d210f");
    g.fillStyle = bg; g.fillRect(200, 50, 1000, 900);
    /* grain: faint slanted rubs, always the same ones */
    let n = 11; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 1500; i++) { const x = 220 + rnd() * 950, y = 70 + rnd() * 850, l = 10 + rnd() * 44; g.strokeStyle = rnd() < .5 ? "rgba(120,220,120,.035)" : "rgba(0,12,0,.05)"; line(g, [x, y], [x + l, y - l * .32], 3); }
    g.fillStyle = "rgba(0,18,0,.07)"; for (let y = 75; y < 910; y += 7) g.fillRect(220, y, 960, 2.5);
    /* the cone is a little clearer than the rest */
    g.beginPath(); g.moveTo(...APEX); g.arc(...APEX, ARC, UP - EDGE, UP + EDGE); g.closePath(); g.fillStyle = "rgba(60,150,60,.13)"; g.fill();
    g.fillStyle = "rgba(64,190,62,.2)"; for (const q of Object.values(QUARTERS)) { sector(g, ...q); g.fill(); }
    g.strokeStyle = C.line; g.shadowColor = "#5cff70"; g.shadowBlur = 12; g.lineCap = "butt";
    g.lineWidth = 15; g.beginPath(); g.arc(...APEX, ARC, UP - EDGE, UP + EDGE); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.arc(...APEX, ARC - 27, UP - EDGE, UP + EDGE); g.stroke();
    line(g, APEX, at(-EDGE, SPOKE), 9); line(g, APEX, at(EDGE, SPOKE + 10), 11);
    for (const a of [-20.5, 0, 21.5]) line(g, APEX, at(a * Math.PI / 180, a ? SPOKE : 670), 6);
    g.setLineDash([30, 34]); g.lineWidth = 6; for (const r of [490, 328, 190]) { g.beginPath(); g.arc(...APEX, r, UP - EDGE + .02, UP + EDGE); g.stroke(); }
    g.restore();
  }

  function make(canvas, scale) {
    canvas.width = Math.round(VIEW.w * scale); canvas.height = Math.round(VIEW.h * scale);
    const g = canvas.getContext("2d"), shell = plate(scale, drawCase), picture = plate(scale, drawPicture);
    /* r: what the tracker reads. pulse 0..1. lit: false in the first moment, when only the orange lights are on. */
    return function draw(r, pulse, lit) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.drawImage(shell, 0, 0);
      if (lit) g.drawImage(picture, 0, 0);
      g.scale(scale, scale); g.translate(-VIEW.x, -VIEW.y); g.save(); rounded(g, GLASS); g.clip();
      if (lit && r.side) { g.globalAlpha = .25 + .75 * pulse; g.fillStyle = "#a8f79e"; g.shadowColor = "#5cff70"; g.shadowBlur = 40; sector(g, ...QUARTERS[r.side]); g.fill(); g.globalAlpha = 1; g.shadowBlur = 0; }
      if (lit && r.dot) {
        const [x, y] = at(r.dot.angle, r.dot.at * ARC); g.globalAlpha = .3 + .7 * pulse;
        const glow = g.createRadialGradient(x, y, 0, x, y, 64); glow.addColorStop(0, "rgba(214,255,206,.95)"); glow.addColorStop(.25, "rgba(150,250,140,.75)"); glow.addColorStop(.7, "rgba(80,190,80,.4)"); glow.addColorStop(1, "rgba(60,160,60,0)");
        g.fillStyle = glow; g.beginPath(); g.arc(x, y, 64, 0, 7); g.fill(); g.fillStyle = "#e4ffd9"; g.beginPath(); g.ellipse(x, y, 25, 14, -.3, 0, 7); g.fill(); g.globalAlpha = 1;
      }
      /* the bar on the edge of the glass that points to the goal: it is there before the picture */
      const cx = GLASS.x + GLASS.w / 2, cy = GLASS.y + GLASS.h / 2, dx = Math.sin(r.goal), dy = -Math.cos(r.goal), side = Math.abs(dx) / GLASS.w > Math.abs(dy) / GLASS.h;
      const k = (side ? GLASS.w : GLASS.h) / 2 / Math.max(1e-6, Math.abs(side ? dx : dy)), px = Math.min(GLASS.x + GLASS.w - 95, Math.max(GLASS.x + 95, cx + dx * k)), py = Math.min(GLASS.y + GLASS.h - 95, Math.max(GLASS.y + 95, cy + dy * k));
      g.fillStyle = C.line; g.shadowColor = "#5cff70"; g.shadowBlur = 14;
      if (side) g.fillRect(dx < 0 ? GLASS.x : GLASS.x + GLASS.w - 38, py - 93, 38, 186); else g.fillRect(px - 93, dy < 0 ? GLASS.y : GLASS.y + GLASS.h - 38, 186, 38);
      if (!lit) { g.restore(); return; }
      g.shadowBlur = 8; g.textBaseline = "alphabetic";
      if (r.near === null) { g.fillStyle = "#a9f6a4"; g.font = "50px Rustle"; g.fillText(r.togo.toFixed(5), 252, 864); }
      else {
        g.fillStyle = C.text; g.fillRect(247, 655, 121, 63); g.fillRect(252, 743, 80, 60); g.shadowBlur = 0;
        g.fillStyle = "#1d5b22"; g.font = "54px Rustle"; g.fillText("1", 332, 706); g.fillText("2", 292, 792);
        g.shadowBlur = 8; g.fillStyle = "#a9f6a4"; g.font = "56px RustleBold"; g.fillText(r.near.toFixed(2), 264, 865);
        const on = r.dot ? 0 : r.side === "back" ? 2 : 1; g.font = "56px RustleBold";
        ["FWD", "SID", "AFT"].forEach((t, i) => { g.fillStyle = i === on ? C.text : C.label; g.fillText(t, 1006, [718, 788, 857][i]); });
      }
      g.restore();
    };
  }
  return { make, VIEW };
})();
if (typeof module !== "undefined") module.exports = RustleTracker;
