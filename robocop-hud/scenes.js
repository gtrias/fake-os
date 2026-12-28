"use strict";
/* What the camera sees. Every place is drawn here, nothing is a film still.
   Units are 1568 x 843, a film frame at reading size; straight edges (skylight,
   tubes, ribs, fence, windows) were traced over the frames in refs/robocop-hud/.
   The people are invented: no actor's likeness is drawn. */
const SCENES = (() => {
  const AW = 1568, AH = 843, OVER = 170;
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  function poly(c, fill, ...pts) {
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[0], pts[1]);
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function line(c, stroke, w, ...pts) {
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[0], pts[1]);
    c.strokeStyle = stroke; c.lineWidth = w; c.stroke();
  }
  /* soft-edged ellipse: the only shading tool, so no canvas filter is needed */
  function soft(c, x, y, rx, ry, col, a = 1, rot = 0) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgb(col, a)); g.addColorStop(.45, rgb(col, a * .72)); g.addColorStop(1, rgb(col, 0));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  }
  /* solid rounded shape, lit from the upper right */
  function ball(c, x, y, rx, ry, rot, deep, col, lite) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(rx, ry);
    const g = c.createRadialGradient(.3, -.45, .05, 0, 0, 1.05); g.addColorStop(0, rgb(lite)); g.addColorStop(.35, rgb(col)); g.addColorStop(1, rgb(deep));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  }
  function grad(c, x0, y0, x1, y1, ...stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  }
  /* fluorescent tube with its glow */
  function tube(c, x0, y0, x1, y1, w0, w1, col = [236, 240, 240]) {
    const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l, ny = (x1 - x0) / l;
    for (const [k, a] of [[3.4, .10], [2.1, .16]]) poly(c, rgb(col, a), x0 + nx * w0 * k, y0 + ny * w0 * k, x1 + nx * w1 * k, y1 + ny * w1 * k, x1 - nx * w1 * k, y1 - ny * w1 * k, x0 - nx * w0 * k, y0 - ny * w0 * k);
    poly(c, rgb(col), x0 + nx * w0, y0 + ny * w0, x1 + nx * w1, y1 + ny * w1, x1 - nx * w1, y1 - ny * w1, x0 - nx * w0, y0 - ny * w0);
  }
  /* chain-link fence inside a polygon */
  function mesh(c, pts, step, ang, col, a) {
    c.save(); c.beginPath();
    for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(pts[i], pts[i + 1]) : c.moveTo(pts[0], pts[1]);
    c.closePath(); c.clip();
    const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2);
    const mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
    const R = Math.hypot(Math.max(...xs) - mx, Math.max(...ys) - my) + step;
    c.strokeStyle = rgb(col, a); c.lineWidth = step * .2;
    c.translate(mx, my); c.beginPath();
    for (const th of [ang + .62, ang - .62]) {
      const s = Math.sin(th), k = Math.cos(th);
      for (let d = -R; d <= R; d += step) { c.moveTo(-s * d - k * R, k * d - s * R); c.lineTo(-s * d + k * R, k * d + s * R); }
    }
    c.stroke(); c.restore();
  }

  /* ------------------------------------------------ people (invented) */
  const CAST = {
    tech: { skin: [146, 112, 106], hair: [62, 52, 46], style: "short", glasses: "thin", jacket: [58, 60, 66], shirt: [128, 132, 142], tie: [52, 34, 40], w: .96 },
    lead: { skin: [150, 108, 104], hair: [40, 37, 38], style: "bun", glasses: "big", jacket: [25, 29, 34], shirt: [34, 34, 42], tie: [60, 28, 36], w: .92, lips: 1 },
    coat: { skin: [128, 100, 96], hair: [40, 34, 32], style: "short", jacket: [122, 126, 142], shirt: [60, 62, 74], tie: [40, 40, 50], w: .96 },
    nurse: { skin: [112, 78, 66], hair: [20, 18, 18], style: "short", jacket: [112, 116, 130], shirt: [70, 82, 96], w: .95 },
    boss: { skin: [134, 90, 80], hair: [48, 33, 27], style: "side", jacket: [40, 41, 44], shirt: [136, 142, 146], tie: [50, 32, 34], w: .95 },
    exec: { skin: [156, 108, 86], hair: [150, 148, 146], style: "side", jacket: [18, 19, 24], shirt: [190, 192, 204], tie: [92, 30, 34], w: .92 },
    suspect: { skin: [178, 122, 104], hair: [38, 30, 27], style: "crop", beard: .25, moustache: 1, jacket: [28, 30, 32], shirt: [60, 28, 34], w: 1.05 },
    vance: { skin: [188, 150, 134], hair: [140, 104, 58], style: "long", jacket: [54, 46, 52], shirt: [40, 36, 44], w: .9, lips: 1 },
    pell: { skin: [112, 78, 60], hair: [20, 18, 18], style: "short", beard: .5, jacket: [60, 66, 52], shirt: [120, 116, 104], w: 1 },
    kess: { skin: [172, 134, 112], hair: [116, 112, 108], style: "bald", glasses: "thin", jacket: [40, 46, 58], shirt: [30, 32, 36], w: 1 },
  };
  function headPath(c, w) {
    c.beginPath();
    c.moveTo(-.98 * w, -.35);
    c.bezierCurveTo(-1.0 * w, -1.2, -.55 * w, -1.5, 0, -1.5);
    c.bezierCurveTo(.55 * w, -1.5, 1.0 * w, -1.2, .98 * w, -.35);
    c.bezierCurveTo(.98 * w, .25, .92 * w, .7, .66 * w, 1.08);
    c.bezierCurveTo(.44 * w, 1.38, .22 * w, 1.45, 0, 1.45);
    c.bezierCurveTo(-.22 * w, 1.45, -.44 * w, 1.38, -.66 * w, 1.08);
    c.bezierCurveTo(-.92 * w, .7, -.98 * w, .25, -.98 * w, -.35);
    c.closePath();
  }
  function bust(c, o) {
    const J = o.jacket, dark = mix(J, [0, 0, 0], .5), lite = mix(J, [170, 176, 190], .2);
    c.beginPath(); c.moveTo(-3.05, 15); c.bezierCurveTo(-3.0, 4.6, -3.05, 2.75, -2.2, 2.45); c.bezierCurveTo(-1.6, 2.25, -1.2, 2.15, -.85, 1.7); c.lineTo(.85, 1.7);
    c.bezierCurveTo(1.2, 2.15, 1.6, 2.25, 2.2, 2.45); c.bezierCurveTo(3.05, 2.75, 3.0, 4.6, 3.05, 15); c.closePath();
    c.fillStyle = grad(c, -3, 0, 3, 0, rgb(dark), rgb(J), rgb(lite), rgb(J)); c.fill();
    poly(c, rgb(mix(o.skin, [20, 10, 14], .45)), -.62, .8, .62, .8, .74, 2.3, 0, 2.9, -.74, 2.3);
    poly(c, rgb(o.shirt), -.78, 1.75, -.35, 2.15, 0, 2.75, .35, 2.15, .78, 1.75, .72, 3.4, 0, 6.5, -.72, 3.4);
    if (o.tie) { poly(c, rgb(o.tie), -.17, 2.6, .17, 2.6, .13, 2.95, .3, 5.4, 0, 6.4, -.3, 5.4, -.13, 2.95); }
    poly(c, rgb(lite), -.92, 1.75, -1.35, 2.5, -1.0, 2.9, -.1, 6.5, -.5, 3.6);
    poly(c, rgb(mix(lite, J, .4)), .92, 1.75, 1.35, 2.5, 1.0, 2.9, .1, 6.5, .5, 3.6);
  }
  /* x, y: between the eyes; r: half the width of the head */
  function front(c, who, x, y, r, { rot = 0, open = 0, light = .5, bright = 1, body = true, look = 0 } = {}) {
    const o = CAST[who], w = o.w, S = o.skin.map((v) => Math.min(255, v * bright));   /* faces are lit from above and behind: mostly in shadow */
    const sh = mix(S, [18, 6, 16], .72), hi = mix(S, [255, 232, 232], .22), H = o.hair.map((v) => Math.min(255, v * (1 + (bright - 1) * .5)));
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(r, r * .87);   /* seen from below: a short face */
    if (o.style === "long") { c.beginPath(); c.moveTo(-1.2, 2.4); c.bezierCurveTo(-1.6, -.2, -1.3, -1.8, 0, -1.8); c.bezierCurveTo(1.3, -1.8, 1.6, -.2, 1.2, 2.4); c.closePath(); c.fillStyle = grad(c, -1.4, 0, 1.4, 0, rgb(mix(H, [0, 0, 0], .5)), rgb(H), rgb(mix(H, [0, 0, 0], .4))); c.fill(); }
    if (body) bust(c, o);
    if (o.style === "bun") { c.fillStyle = rgb(mix(H, [0, 0, 0], .2)); c.beginPath(); c.ellipse(0, -.5, 1.08 * w, 1.24, 0, 0, 7); c.fill(); }
    soft(c, -1.02 * w, .12, .2, .4, sh, 1); soft(c, 1.02 * w, .12, .2, .4, mix(sh, S, .5), 1);
    headPath(c, w); c.fillStyle = grad(c, -w, 0, w, 0, rgb(mix(sh, S, .25)), rgb(S), rgb(mix(S, hi, .5)), rgb(mix(sh, S, .55))); c.fill();
    c.save(); headPath(c, w); c.clip();
    soft(c, 0, 1.75, 1.5, .8, sh, .9);                                           /* under the chin */
    soft(c, -.95, .75, .62, 1.0, sh, .8); soft(c, .98, .8, .5, 1.0, sh, .6);      /* cheeks */
    soft(c, .2 * light, -.92, .8, .45, hi, .55);                                 /* forehead */
    soft(c, -.75, -.6, .6, .9, sh, .5); soft(c, .42, .42, .32, .26, hi, .4); soft(c, -.4, .44, .28, .24, hi, .22);
    for (const s of [-1, 1]) {                                                   /* eyes */
      const ex = s * .43 * w;
      soft(c, ex, -.05, .42, .32, mix(sh, [0, 0, 0], .2), r > 100 && bright < 1 ? 1.05 : .62);
      c.beginPath(); c.moveTo(ex - .21, .02); c.quadraticCurveTo(ex, -.13, ex + .21, .02); c.quadraticCurveTo(ex, .12, ex - .21, .02);
      c.fillStyle = rgb(mix([184, 168, 170], sh, .5)); c.fill();
      soft(c, ex + look * .08, .0, .1, .1, [16, 10, 12], 1.2);
      soft(c, ex + look * .08 + .035, -.035, .03, .03, [240, 240, 250], .9);
      line(c, rgb(mix(sh, [0, 0, 0], .5)), .045, ex - .22, .02, ex - .08, -.075, ex + .1, -.075, ex + .22, .02);
      soft(c, ex + s * .03, -.31, .32, .085, mix(H, sh, .4), 1.1, s * .1); soft(c, ex + s * .03, -.3, .24, .05, mix(H, sh, .2), .8, s * .1);
      soft(c, ex, .2, .26, .08, sh, .5);
    }
    soft(c, -.14, .28, .13, .5, sh, .62); soft(c, .05, .3, .1, .42, hi, .55);    /* nose */
    soft(c, 0, .56, .3, .15, sh, .55); soft(c, .02, .47, .13, .1, hi, .55);
    soft(c, -.12, .6, .07, .045, [16, 4, 8], 1); soft(c, .12, .6, .07, .045, [16, 4, 8], 1);
    if (o.beard) { soft(c, 0, 1.12, .85, .55, mix(H, sh, .3), o.beard); soft(c, -.7, .85, .35, .5, H, o.beard * .7); soft(c, .7, .85, .35, .5, H, o.beard * .7); }
    const lip = mix(S, o.lips ? [92, 30, 44] : [84, 44, 48], o.lips ? .5 : .4), m = .9 + open * .06;
    soft(c, 0, .82, .1, .1, sh, .3);
    if (open > .04) {
      c.fillStyle = rgb([24, 8, 12]); c.beginPath(); c.ellipse(0, m + open * .1, .3 - open * .05, .04 + open * .19, 0, 0, 7); c.fill();
      soft(c, 0, m - open * .05, .2, .035, [196, 180, 182], .8 * Math.min(1, open * 2));
    }
    c.lineWidth = .085; c.strokeStyle = rgb(lip); c.beginPath(); c.moveTo(-.32, m); c.quadraticCurveTo(0, m - .075 - open * .1, .32, m); c.stroke();
    c.lineWidth = .1; c.beginPath(); c.moveTo(-.29, m + .02); c.quadraticCurveTo(0, m + .1 + open * .4, .29, m + .02); c.stroke();
    if (open <= .04) line(c, rgb(mix(sh, [0, 0, 0], .4)), .03, -.32, m + .01, 0, m + .02, .32, m + .01);
    soft(c, 0, 1.12 + open * .12, .28, .07, sh, .55);
    if (o.moustache) { c.strokeStyle = rgb(H, .92); c.lineWidth = .16; c.lineCap = "round"; c.beginPath(); c.moveTo(-.38, .84); c.quadraticCurveTo(-.15, .7, 0, .76); c.quadraticCurveTo(.15, .7, .38, .84); c.stroke(); c.lineCap = "butt"; }
    c.restore();
    /* hair in front */
    const cap = (dy, side) => {
      c.beginPath(); c.moveTo(-1.03 * w, side); c.bezierCurveTo(-1.14 * w, -1.25, -.62 * w, -1.72, .02, -1.7);
      c.bezierCurveTo(.66 * w, -1.7, 1.14 * w, -1.25, 1.03 * w, side); c.lineTo(.9 * w, side - .1);
      c.bezierCurveTo(.92 * w, -.8, .72 * w, dy, .3 * w, dy - .08); c.bezierCurveTo(0, dy - .16, -.5 * w, dy - .02, -.74 * w, dy + .2);
      c.bezierCurveTo(-.88 * w, dy + .3, -.9 * w, -.6, -.9 * w, side - .1); c.closePath();
      c.fillStyle = grad(c, -1, -1.7, .7, -.6, rgb(mix(H, [0, 0, 0], .25)), rgb(mix(H, [170, 160, 160], .16)), rgb(mix(H, [0, 0, 0], .35))); c.fill();
    };
    if (o.style === "short") cap(-.84, -.05); if (o.style === "side") cap(-.8, -.1); if (o.style === "bun") cap(-.96, -.3);
    if (o.style === "crop") cap(-.9, -.25); if (o.style === "long") cap(-.8, .5);
    if (o.style === "bald") { soft(c, -1 * w, -.35, .16, .5, H, .9); soft(c, 1 * w, -.35, .16, .5, H, .9); soft(c, .25, -1.25, .4, .16, [255, 250, 250], .3); }
    if (o.glasses) {
      const big = o.glasses === "big", gw = big ? .4 : .32, gh = big ? .34 : .25;
      const rim = big ? rgb([20, 17, 24]) : rgb([104, 100, 106]), rw = big ? .058 : .032;
      for (const s of [-1, 1]) {
        c.lineWidth = rw; c.strokeStyle = rim;
        const gx = s * .46 * w;
        c.beginPath(); c.moveTo(gx - gw, -gh * .75); c.quadraticCurveTo(gx, -gh * 1.12, gx + gw, -gh * .85);
        c.quadraticCurveTo(gx + gw * 1.05, gh * .9, gx + s * gw * .1, gh * 1.12); c.quadraticCurveTo(gx - gw, gh * 1.1, gx - gw, -gh * .75); c.closePath();
        c.fillStyle = rgb([190, 200, 214], .1); c.fill(); c.stroke();
        line(c, rgb([226, 234, 244], .2), .03, gx - gw * .5, -gh * .55, gx + gw * .3, -gh * .7);
        line(c, rim, rw, gx + s * gw, -gh * .6, s * 1.03 * w, -.12);
      }
      line(c, rim, rw, -.09, -.1, .09, -.1);
    }
    c.restore();
  }
  /* head from the side, looking right: second photo of a police file */
  function profile(c, who, x, y, r, bright = 1.5, body = true) {
    const o = CAST[who], S = o.skin.map((v) => Math.min(255, v * bright)), sh = mix(S, [20, 8, 18], .65), hi = mix(S, [255, 240, 240], .25), H = o.hair;
    c.save(); c.translate(x, y); c.scale(r, r);
    if (o.style === "long") { c.fillStyle = rgb(mix(H, [0, 0, 0], .2)); c.beginPath(); c.ellipse(-.5, .3, 1.05, 2.0, 0, 0, 7); c.fill(); }
    const J = o.jacket;
    if (body) { c.beginPath(); c.moveTo(-2.4, 5); c.bezierCurveTo(-2.3, 2.7, -1.6, 2.1, -.9, 1.7); c.lineTo(.5, 2.2); c.bezierCurveTo(1.3, 2.7, 1.6, 3.4, 1.6, 5); c.closePath(); c.fillStyle = grad(c, -2, 0, 1.6, 0, rgb(mix(J, [0, 0, 0], .4)), rgb(J)); c.fill(); }
    poly(c, grad(c, -1, 0, .7, 0, rgb(sh), rgb(mix(S, sh, .35))), -.95, .3, .45, 1.1, .5, 2.25, 0, 2.5, -1.0, 1.9);
    const outline = () => {
      c.beginPath(); c.moveTo(-1.05, -.2); c.bezierCurveTo(-1.2, -1.3, -.4, -1.6, .15, -1.5); c.bezierCurveTo(.75, -1.42, .92, -1.0, .95, -.5);
      c.lineTo(.92, -.2); c.lineTo(1.0, .02); c.lineTo(1.26, .46); c.lineTo(1.2, .57); c.lineTo(1.0, .62); c.lineTo(1.06, .78); c.lineTo(.99, .87); c.lineTo(1.04, .98);
      c.lineTo(.93, 1.08); c.bezierCurveTo(1.0, 1.35, .8, 1.48, .55, 1.4); c.bezierCurveTo(.1, 1.3, -.3, 1.05, -.42, .6); c.bezierCurveTo(-.8, .6, -1.0, .3, -1.05, -.2); c.closePath();
    };
    outline(); c.fillStyle = grad(c, -1, 0, 1.1, 0, rgb(mix(sh, S, .4)), rgb(S), rgb(mix(S, hi, .6))); c.fill();
    c.save(); outline(); c.clip();
    soft(c, .2, 1.35, .9, .4, sh, .7); soft(c, .76, 0, .28, .18, sh, .9); soft(c, .45, .45, .4, .3, hi, .4); soft(c, .5, .9, .3, .22, sh, .35);
    poly(c, rgb([210, 196, 196], .8), .66, .02, .86, -.06, .87, .07); soft(c, .82, .0, .06, .07, [14, 8, 10], 1.2);
    line(c, rgb(mix(H, sh, .3)), .1, .56, -.24, .8, -.33, .95, -.25);
    soft(c, 1.08, .56, .08, .05, [30, 8, 12], .9); line(c, rgb([80, 30, 38]), .05, .74, .88, 1.02, .87);
    if (o.beard) { soft(c, .45, 1.1, .75, .45, H, o.beard + .15); } if (o.moustache) line(c, rgb(H, .9), .13, .74, .76, 1.04, .72);
    c.restore();
    if (o.style !== "bald") {
      c.beginPath(); c.moveTo(-.5, .62); c.bezierCurveTo(-1.5, .5, -1.4, -1.1, -.6, -1.58); c.bezierCurveTo(-.1, -1.82, .6, -1.72, .86, -1.12);
      c.bezierCurveTo(.5, -1.25, .3, -1.0, .24, -.62); c.lineTo(.2, .1); c.lineTo(.02, .1); c.lineTo(-.04, -.25); c.bezierCurveTo(-.3, -.35, -.45, 0, -.5, .62); c.closePath();
      c.fillStyle = grad(c, -1.2, -1, .6, -.4, rgb(mix(H, [0, 0, 0], .3)), rgb(mix(H, [170, 160, 160], .15)), rgb(H)); c.fill();
    } else { soft(c, -.75, .05, .45, .55, H, 1); }
    c.fillStyle = rgb(mix(S, sh, .15)); c.beginPath(); c.ellipse(-.18, .1, .17, .3, -.12, 0, 7); c.fill(); soft(c, -.17, .12, .1, .2, sh, .8);
    if (o.glasses) { line(c, rgb([70, 68, 74]), .05, -.15, -.05, .8, -.12); c.lineWidth = .05; c.strokeStyle = rgb([70, 68, 74]); c.beginPath(); c.ellipse(.9, .03, .1, .22, 0, 0, 7); c.stroke(); }
    c.restore();
  }

  /* ------------------------------------------------ places */
  /* The cage at the police station, traced on br_05_12_targeting. */
  function cage(c) {
    c.fillStyle = grad(c, 0, 0, 0, AH, "#3c3d3d", "#333834", "#272d28"); c.fillRect(-OVER, -OVER, AW + 2 * OVER, AH + 2 * OVER);
    /* ceiling ribs, running to the skylight and the far wall */
    for (const [a, b, d, e, l] of [[590, 690, 700, 740, 0], [700, 760, 748, 782, 1], [790, 832, 815, 846, 1], [866, 905, 880, 905, 1], [1360, 1440, 1262, 1300, 1], [1475, 1560, 1330, 1372, 1], [1610, 1740, 1420, 1476, 1]]) {
      const y1 = d < 1000 ? 300 : 350;
      poly(c, l ? "#5a5652" : "#463b33", a, -OVER, b, -OVER, b * .25 + e * .75, y1 * .62, e, y1, d, y1, a * .25 + d * .75, y1 * .62);
      line(c, "rgba(150,144,140,.22)", 5, b, -OVER, b * .25 + e * .75, y1 * .62, e, y1);
    }
    poly(c, grad(c, 440, 0, 560, 0, "#626b63", "#767e75", "#40423d"), 400, -OVER, 520, -OVER, 545, 0, 560, 330, 500, 330, 455, 60);
    line(c, "rgba(140,140,138,.35)", 5, 770, 268, 1290, 330, 1740, 410);
    /* skylight */
    poly(c, "#899186", 925, -OVER, 1330, -OVER, 1322, 20, 1288, 222, 930, 178);
    poly(c, grad(c, 0, 0, 0, 160, "#c6d9d2", "#e2ecea", "#cbdad3"), 958, -OVER, 1308, -OVER, 1300, 12, 1252, 152, 958, 122);
    poly(c, "#a7b3a8", 932, 128, 1254, 154, 1284, 190, 1282, 214, 930, 172);
    line(c, "#8c9b93", 13, 1134, -OVER, 1130, 20, 1118, 82); line(c, "#8c9b93", 10, 1118, 80, 990, 122); line(c, "#8c9b93", 10, 1118, 80, 1252, 142);
    line(c, "#7f8b83", 8, 960, 12, 1050, 2, 1130, 14, 1212, 2, 1302, 26); line(c, "#8a958c", 9, 985, 124, 1230, 146);
    poly(c, "#616560", 1300, -OVER, 1346, -OVER, 1322, 30, 1290, 226, 1254, 190, 1254, 152);
    /* far wall and its fence */
    poly(c, grad(c, 0, 350, 0, 560, "#60615b", "#4d5149"), 560, 330, 780, 322, 1740, 505, 1740, 640, 1220, 520, 560, 440);
    poly(c, "#2c312a", 560, 440, 1220, 520, 1740, 640, 1740, 1020, 560, 1020);
    mesh(c, [560, 440, 1220, 520, 1740, 640, 1740, 1020, 560, 1020], 15, .16, [122, 138, 122], .42);
    line(c, "#727b74", 9, 940, 487, 880, 1020); line(c, "#727b74", 9, 1470, 575, 1520, 1020); line(c, "#636c65", 7, 560, 760, 1740, 900);
    tube(c, 770, 342, 1510, 504, 6, 8, [240, 238, 232]); tube(c, 776, 370, 1452, 518, 3.5, 4.5, [218, 216, 210]);
    /* fence on the left, its girders and its tubes */
    poly(c, "#1f2421", -OVER, -OVER, 420, -OVER, 500, 330, 560, 440, 560, 1020, -OVER, 1020);
    mesh(c, [-OVER, -OVER, 420, -OVER, 500, 330, 380, 1020, -OVER, 1020], 17, -.62, [126, 140, 128], .34);
    line(c, "#767e76", 22, 420, -40, 205, 142, -OVER, 470); line(c, "#767e76", 20, 484, 128, 330, 272, -20, 612, -OVER, 760);
    line(c, "#5c625c", 20, 40, -OVER, 210, 145, 368, 338); line(c, "#5c625c", 13, 300, 250, 470, 470);
    poly(c, "#8b7f84", 20, -20, 66, -20, 140, 82, 120, 100); poly(c, "#a7a6c0", 118, -30, 160, -30, 218, 92, 190, 112);
    tube(c, -OVER, -178, 160, 228, 17, 15); tube(c, 166, 236, 314, 398, 14, 12); tube(c, -80, 280, 96, 402, 9, 8, [214, 216, 224]);
    /* papers on a desk behind the fence */
    poly(c, "#7e858c", 372, 372, 452, 392, 466, 418, 402, 412); poly(c, "#808991", 402, 424, 470, 436, 480, 452, 420, 446);
  }
  /* The same cage towards the desks, traced on br_05_46_directives. */
  function desks(c) {
    c.fillStyle = grad(c, 0, 0, 0, AH, "#3a3e3b", "#232724", "#1b1e1b"); c.fillRect(-OVER, -OVER, AW + 2 * OVER, AH + 2 * OVER);
    poly(c, "#1a1e1b", -OVER, -OVER, 260, -OVER, 120, 200, 440, 260, 420, 1020, -OVER, 1020);
    mesh(c, [-OVER, -OVER, 210, -OVER, 180, 20, 0, 440, -OVER, 640], 17, .3, [110, 118, 118], .4);
    poly(c, "#6e696e", 150, 0, 210, -30, 510, 90, 505, 118); tube(c, 330, -30, 500, 74, 9, 7, [200, 200, 210]);
    poly(c, "#282c2a", 130, 60, 430, 180, 430, 300, 90, 230); tube(c, 140, 206, 356, 288, 9, 8, [104, 104, 112]);
    tube(c, 424, 182, 700, 300, 13, 16); tube(c, 436, 342, 640, 412, 8, 9, [216, 218, 220]);
    line(c, "#5f6568", 26, 200, -30, 90, 230, -40, 520); line(c, "#474c4c", 12, 440, 250, 380, 480);
    poly(c, "#5b626c", 330, 470, 350, 410, 420, 400, 520, 440, 530, 520, 300, 540);
    for (const [x, y, k] of [[250, 400, .8], [414, 420, 1], [486, 470, .9]]) front(c, x < 300 ? "boss" : "coat", x, y, 24 * k, { bright: .8 });
    poly(c, grad(c, 0, 0, 0, 500, "#585654", "#444a47", "#3a403d"), 1040, -OVER, 1740, -OVER, 1740, 1020, 1040, 1020);
    poly(c, "#6f6a69", 1100, -OVER, 1740, -OVER, 1740, 84, 1160, 190, 1100, 170);
    tube(c, 1206, 58, 1560, -42, 12, 14); tube(c, 1204, 92, 1700, -46, 9, 11);
    line(c, "#6b716e", 22, 1492, 120, 1502, 380); poly(c, "#767c8c", 1520, 140, 1740, 90, 1740, 350, 1526, 360); for (let y = 160; y < 350; y += 34) line(c, "#4c5264", 8, 1520, y + 10, 1740, y - 6);
    line(c, "#737773", 11, 1280, 410, 1430, 406); poly(c, "#8d93a4", 1094, 396, 1160, 388, 1170, 430, 1090, 432);
    poly(c, "#1f2220", 1040, 640, 1740, 660, 1740, 1020, 1040, 1020); poly(c, "#50565c", 40, 560, 150, 550, 40, 843, -OVER, 1020, -OVER, 900);
  }
  /* The alley of the arrest, traced on mm_00_51_arrest (black bars removed). */
  function alley(c) {
    c.fillStyle = "#15140f"; c.fillRect(-OVER, -OVER, AW + 2 * OVER, AH + 2 * OVER);
    poly(c, grad(c, 480, 0, 1250, 0, "#241f1b", "#3b3a31", "#34332c"), -OVER, -OVER, 1240, -OVER, 1250, 500, -OVER, 505);
    for (let y = -160; y < 495; y += 15) line(c, "rgba(12,12,10,.34)", 4, 480, y, 1248, y + 4);
    soft(c, 780, 130, 320, 170, [84, 78, 62], .3);
    poly(c, "#0c0b0a", 78, 14, 160, 14, 160, 54, 78, 54);
    poly(c, "#130f0e", -OVER, 98, 420, 98, 420, 332, -OVER, 332);
    for (const [x0, x1] of [[-130, 124], [142, 290], [306, 402]]) for (const [y0, y1] of [[124, 216], [230, 320]]) {
      poly(c, grad(c, 0, y0, 0, y1, "#8c5a64", "#c08a92", "#74464e"), x0, y0, x1, y0, x1, y1, x0, y1);
      for (let x = x0; x < x1; x += 13) line(c, "rgba(40,14,20,.5)", 3.5, x, y0, x, y1);
      for (let y = y0; y < y1; y += 15) line(c, "rgba(40,14,20,.45)", 3.5, x0, y, x1, y);
    }
    soft(c, 214, 214, 95, 120, [255, 214, 216], .5); soft(c, 176, 270, 22, 80, [255, 226, 226], .5);
    /* tree */
    poly(c, "#0d0b0a", 392, -OVER, 424, -OVER, 430, 150, 462, 230, 462, 400, 492, 505, 410, 505, 408, 230, 380, 90);
    line(c, "#0d0b0a", 13, 420, 180, 330, 80, 292, -20); line(c, "#0d0b0a", 11, 446, 230, 500, 120, 520, -30); line(c, "#0d0b0a", 7, 455, 170, 520, 80, 610, 30);
    for (let i = 0; i < 70; i++) soft(c, 700 + (i * 53) % 190, -20 + (i * 37) % 120 * ((i * 53) % 190) / 190, 15, 10, i % 3 ? [26, 38, 24] : [36, 52, 32], .8);
    poly(c, "#1a2526", 110, 398, 196, 398, 196, 530, 110, 530); poly(c, "#1d2a2c", 262, 398, 328, 398, 328, 530, 262, 530); poly(c, "#080706", -OVER, 280, 54, 280, 54, 640, -OVER, 640);
    /* street on the right */
    poly(c, grad(c, 1250, 0, 1740, 0, "#0b0a10", "#161430", "#0d0c18"), 1246, -OVER, 1740, -OVER, 1740, 480, 1250, 500);
    soft(c, 1430, 230, 130, 150, [46, 58, 130], 1); soft(c, 1600, 170, 170, 110, [60, 78, 170], 1); soft(c, 1470, 180, 40, 100, [120, 140, 230], .9); poly(c, "#1b1424", 1360, 440, 1740, 410, 1740, 480, 1360, 486);
    for (let i = 0; i < 90; i++) soft(c, 1262 + (i * 41) % 130, 110 + (i * 67) % 380, 20, 16, i % 2 ? [22, 30, 22] : [30, 42, 28], .8);
    line(c, "#8f929a", 9, 1291, -OVER, 1291, 460); line(c, "#40466e", 6, 1470, 90, 1470, 480); poly(c, "#8e94b8", 1456, 100, 1496, 100, 1496, 180, 1456, 250);
    soft(c, 1490, 280, 26, 22, [255, 60, 40], 1); soft(c, 1374, 42, 14, 12, [255, 170, 90], .9);
    /* wet ground */
    poly(c, grad(c, 0, 495, 0, 760, "#181512", "#26201c", "#2f2722"), -OVER, 500, 1740, 480, 1740, 760, -OVER, 770);
    poly(c, grad(c, 0, 740, 0, 1000, "#6d6152", "#4c4338"), -OVER, 768, 860, 742, 1740, 742, 1740, 1020, -OVER, 1020);
    line(c, "#1a1512", 6, -OVER, 822, 700, 802, 1740, 780);
    for (const [x, y, rx, ry, k, a] of [[300, 620, 150, 14, [90, 76, 62], .5], [1400, 545, 60, 10, [255, 180, 150], .7], [1380, 700, 60, 10, [240, 160, 140], .6], [1480, 640, 150, 26, [80, 100, 170], .5], [1510, 710, 130, 22, [96, 120, 190], .5], [1080, 622, 26, 6, [190, 184, 176], .6], [980, 500, 30, 7, [170, 160, 150], .6], [372, 588, 14, 5, [180, 176, 170], .6]]) soft(c, x, y, rx, ry, k, a);
  }
  /* The suspect, standing. x: middle; k: size; hands: 0 down, 1 raised. */
  function standing(c, x, y, k, t, hands) {
    const J = [32, 35, 37];
    c.save(); c.translate(x, y); c.scale(k * .84, k);
    soft(c, 0, 470, 150, 16, [0, 0, 0], .7);
    for (const s of [-1, 1]) poly(c, grad(c, s * 100, 0, 0, 0, "#3a4350", "#6b7787", "#2c333d"), s * 6, 330, s * 96, 330, s * 88, 620, s * 14, 620);
    poly(c, grad(c, -140, 0, 140, 0, "#1b1e1f", "#33383a", "#23272a", "#15181a"), -52, 62, 52, 62, 118, 88, 134, 170, 102, 356, -102, 356, -134, 170, -118, 88);
    for (let i = 0; i < 6; i++) { line(c, "rgba(140,150,156,.16)", 4, -118, 104 + i * 11, -46, 90 + i * 11); line(c, "rgba(140,150,156,.12)", 4, 118, 104 + i * 11, 46, 90 + i * 11); }
    line(c, "#0c0d0e", 5, 0, 110, -12, 356); poly(c, "#4a2026", -20, 66, 20, 66, 8, 168); poly(c, rgb(mix(J, [150, 156, 160], .3)), -44, 60, -14, 120, -56, 116); poly(c, rgb(mix(J, [150, 156, 160], .2)), 44, 60, 14, 120, 56, 116);
    for (const s of [-1, 1]) {
      const ex = s * (150 + 20 * hands), ey = 236 - 60 * hands, hx = s * (152 - 6 * hands), hy = 372 - 330 * hands;
      c.lineCap = "round"; line(c, "#1f2325", 44, s * 112, 112, ex, ey); line(c, "#2a2f32", 38, ex, ey, hx, hy); c.lineCap = "butt";
      soft(c, hx, hy + (hands > .5 ? -18 : 18), 24, 34, hands > .5 ? [150, 104, 90] : [18, 18, 20], 1.4);
    }
    c.scale(1 / .84, 1); front(c, "suspect", 0, -10, 46, { bright: 1.1, body: false, open: .06 + .05 * Math.max(0, Math.sin(t * 5) * Math.sin(t * 1.3)) });
    c.restore();
  }
  /* The office at night, traced on d4_00_57_violation. */
  function office(c) {
    c.fillStyle = grad(c, 0, 0, 0, AH, "#0c0b0c", "#0f0e10", "#1b191a"); c.fillRect(-OVER, -OVER, AW + 2 * OVER, AH + 2 * OVER);
    poly(c, grad(c, 0, 420, 0, 860, "#232223", "#3b3838"), -OVER, 430, 330, 420, 700, 1020, -OVER, 1020);
    poly(c, "#100f10", 560, -OVER, 1740, -OVER, 1740, 620, 700, 400);
    for (let i = 0; i < 26; i++) line(c, "rgba(74,68,66,.3)", 3, 590, -60 + i * 16, 1740, -150 + i * 27);
    for (let i = 0; i < 26; i++) soft(c, 660 + (i * 97) % 1000, 222 + ((i * 29) % 26) + ((i * 97) % 1000) * .075, 5, 4, i % 3 ? [255, 210, 160] : [170, 200, 255], .9);
    poly(c, "#77727a", 408, -OVER, 556, -OVER, 640, 400, 520, 420); poly(c, "#a7a2a6", 408, -OVER, 470, -OVER, 540, 420, 520, 420);
    poly(c, "#5f5a5e", 556, -OVER, 1300, -OVER, 960, -10, 650, 10, 600, 30); poly(c, "#7e797a", 640, -30, 860, -40, 800, -4, 650, 10);
    line(c, "#4e494c", 20, 900, -60, 870, 372); line(c, "#4e494c", 20, 1192, -60, 1118, 420); line(c, "#2e2b2d", 12, 618, 20, 690, 380); line(c, "#413c3f", 18, 1560, -60, 1440, 520);
    poly(c, "#6e6a70", 1090, 392, 1740, 510, 1740, 590, 1080, 452); for (const x of [1150, 1254, 1372, 1500]) poly(c, "#1b191c", x, 414 + (x - 1150) * .16, x + 66, 424 + (x - 1150) * .16, x + 60, 452 + (x - 1150) * .16, x - 6, 442 + (x - 1150) * .16);
    line(c, "rgba(70,100,255,.35)", 16, 1080, 470, 1740, 608); line(c, "#7f9cff", 5, 1080, 470, 1740, 608); line(c, "#5c78ff", 4, 700, 380, 860, 418); for (const y of [204, 236]) { line(c, "rgba(70,110,255,.4)", 20, 260, y, 384, y); line(c, "#a9c4ff", 7, 264, y, 380, y); }
    poly(c, "#141216", 1080, 500, 1740, 650, 1740, 760, 1100, 600);
    soft(c, 380, 60, 16, 9, [255, 240, 230], 1); soft(c, 20, 134, 12, 6, [255, 40, 30], 1); soft(c, 66, 134, 12, 6, [255, 40, 30], 1);
    /* chair, desk lamp, globe */
    line(c, "#46424a", 7, 480, 268, 640, 244); poly(c, "#1a181c", 466, 252, 506, 262, 500, 288, 466, 280); line(c, "#2b282c", 7, 566, 260, 546, 460); line(c, "#2b282c", 5, 590, 260, 566, 440);
  }
  function officeDesk(c) {
    poly(c, grad(c, 320, 500, 900, 860, "#08080a", "#1a1819", "#0b0a0b"), 320, 496, 700, 440, 1420, 800, 1300, 1020, 700, 1020);
    line(c, "#3a373b", 5, 320, 500, 660, 1020);
    soft(c, 430, 440, 62, 60, [70, 68, 74], 1.6); soft(c, 412, 420, 40, 30, [240, 238, 240], 1.4); soft(c, 446, 456, 26, 20, [190, 186, 190], .9);
    poly(c, "#d9d4d6", 960, 530, 1076, 560, 1040, 590, 930, 556); poly(c, "#c7c2c6", 1050, 590, 1172, 600, 1110, 640, 1012, 622); poly(c, "#cfcacd", 580, 456, 660, 442, 650, 462, 590, 474); poly(c, "#bdb8bd", 800, 520, 920, 518, 900, 540, 810, 536);
    for (const [x, y, h] of [[830, 590, 150], [905, 560, 200], [1030, 610, 110], [700, 620, 70], [640, 530, 90]]) { poly(c, "rgba(176,180,196,.42)", x, y, x + 44, y + 6, x + 40, y + h, x + 6, y + h - 8); line(c, "rgba(250,250,255,.95)", 4, x, y, x + 6, y + h - 8); line(c, "rgba(240,240,250,.35)", 3, x, y, x + 44, y + 6); }
    soft(c, 630, 650, 34, 30, [170, 166, 176], .8);
  }
  /* The laboratory seen from the table, traced on br_00_46_grid. */
  function lab(c) {
    c.fillStyle = grad(c, 0, 0, 0, AH, "#6d7075", "#7a7e84", "#5e6166"); c.fillRect(-OVER, -OVER, AW + 2 * OVER, AH + 2 * OVER);
    for (let x = -140; x < 1740; x += 118) line(c, "rgba(40,40,46,.28)", 4, 784 + (x - 784) * 1.25, 120, 784 + (x - 784) * .9, 540);
    poly(c, "#1d1e22", -OVER, -OVER, 1740, -OVER, 1740, 22, -OVER, 20);
    const truss = (x0, y0, x1, y1, h, n, w) => { line(c, "#1f2024", w, x0, y0, x1, y1); line(c, "#1f2024", w, x0, y0 + h, x1, y1 + h); for (let i = 0; i < n; i++) { const a = i / n, b = (i + .5) / n, d = (i + 1) / n, X = (k) => x0 + (x1 - x0) * k, Y = (k) => y0 + (y1 - y0) * k; line(c, "#26272c", w * .7, X(a), Y(a) + h, X(b), Y(b), X(d), Y(d) + h); } };
    truss(360, 34, 1170, 44, 84, 11, 9);
    poly(c, grad(c, 0, 30, 0, 146, "#d8d2d8", "#c3b9c4", "#e2dbe2"), -OVER, 38, 345, 34, 382, 138, -OVER, 146); poly(c, grad(c, 0, 20, 0, 140, "#d8d2d8", "#c3b9c4", "#e2dbe2"), 1190, 24, 1740, 20, 1740, 142, 1164, 134);
    tube(c, 596, 2, 766, 2, 7, 7); poly(c, "#17181b", 610, 40, 730, 40, 730, 158, 610, 158); soft(c, 604, 146, 26, 24, [128, 60, 78], 1);
    line(c, "#1c1d21", 13, 196, 146, 238, 250, 282, 336); line(c, "#1c1d21", 13, 324, 144, 372, 320); line(c, "#1c1d21", 14, 524, 118, 534, 300, 590, 470); line(c, "#24252a", 10, 1560, 250, 1500, 420, 1370, 600);
    poly(c, "#3c3d42", 176, 408, 286, 414, 286, 486, 176, 480); poly(c, "#3c3d42", 964, 410, 1066, 410, 1066, 486, 964, 486);
    poly(c, "#e9eaf2", 640, 396, 760, 396, 762, 548, 640, 540); poly(c, "#eceef6", 1424, 388, 1546, 388, 1462, 540, 1360, 540); line(c, "#24252a", 9, 1488, 388, 1404, 540);
    tube(c, 616, 616, 938, 616, 14, 14);
    truss(-OVER, 530, 1740, 524, 58, 24, 8);
    for (let i = 0; i < 6; i++) line(c, "#1d1e22", 12, 390, 588, 390 + Math.cos(i * 1.05 + .3) * 120, 588 + Math.sin(i * 1.05 + .3) * 90);
    poly(c, "rgba(30,31,36,.7)", -OVER, 700, 230, 640, 120, 1020, -OVER, 1020);
    c.strokeStyle = "rgba(150,136,60,.55)"; c.lineWidth = 6; c.beginPath(); for (let i = 0; i < 130; i++) { const u = i / 130; c.lineTo(985 + u * 330 + Math.cos(i * .62) * 26, 130 + u * 260 + Math.sin(i * .62) * 26); } c.stroke();
  }

  return { AW, AH, OVER, CAST, ball, cage, desks, alley, office, officeDesk, lab, standing, front, profile, soft, poly, line, tube, mesh, rgb, grad };
})();
if (typeof window !== "undefined") window.SCENES = SCENES;
