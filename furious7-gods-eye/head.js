/* SKYGLASS — heads. One shape made of numbers; each invented person is a small change of it, and so are sixty years.
   Units: the head is about 2 high, x to the right of the picture, y up, z towards the camera. Nobody here is real. */
"use strict";
(function (part) { const root = typeof window === "undefined" ? globalThis : window; (root.PARTS ??= []).push(part); part(root); })(function (root) {
  const R = root.RASTER ?? require("./raster.js"), { Raster, lookAt, shadow, sheet, noise, clamp, smooth, unit } = R;

  /* rows from the crown down to the shoulders: y, half width, depth in front, depth behind, how square */
  const LOFT = [
    [1.02, .01, .01, .01, 2], [1.005, .16, .15, .2, 2], [.965, .30, .28, .40, 2], [.88, .48, .47, .62, 2], [.74, .62, .615, .80, 2.05], [.58, .70, .70, .90, 2.1], [.40, .735, .745, .95, 2.15], [.20, .74, .765, .96, 2.2],
    [.02, .725, .76, .93, 2.2], [-.18, .70, .755, .84, 2.2], [-.36, .645, .75, .70, 2.2], [-.53, .575, .745, .55, 2.2], [-.68, .485, .735, .44, 2.15], [-.80, .395, .715, .38, 2.1], [-.89, .315, .675, .34, 2],
    [-.94, .29, .58, .35, 2], [-.945, .285, .40, .39, 2], [-.97, .315, .28, .44, 2], [-1.08, .345, .22, .47, 2], [-1.20, .385, .23, .50, 2], [-1.30, .50, .28, .52, 2], [-1.40, .80, .34, .54, 2], [-1.52, 1.10, .40, .56, 2.2], [-1.78, 1.36, .46, .58, 2.4], [-2.5, 1.5, .55, .6, 2.5]];
  const spline = (k, t) => {
    const n = LOFT.length - 1, i = clamp(Math.floor(t), 0, n - 1), u = t - i, p = LOFT[Math.max(0, i - 1)][k], a = LOFT[i][k], b = LOFT[i + 1][k], q = LOFT[Math.min(n, i + 2)][k];
    return a + .5 * u * (b - p + u * (2 * p - 5 * a + 4 * b - q + u * (3 * (a - b) + q - p)));
  };
  const G = (x, y, sx, sy) => { const q = (x * x) / (sx * sx) + (y * y) / (sy * sy); return q > 14 ? 0 : Math.exp(-q); };
  /* one row of the shape is asked for by all its columns */
  const rows = new Map(), row = (t) => { let q = rows.get(t); if (!q) { q = [0, 1, 2, 3, 4].map((k) => spline(k, t)); rows.set(t, q); if (rows.size > 4000) rows.clear(); } return q; };

  const EYE = { x: .275, y: .03, w: .135, h: .062 };
  /* one person. Everything has a middle value of 0 or 1. */
  const face = (f = {}) => ({ wide: 1, jaw: 1, chin: 0, nose: 1, noseW: 1, bridge: 0, gap: 0, eye: 1, brow: 0, arch: 0, thick: 1, lipW: 1, lip: 1, cheek: 0, skin: .62, warm: 1, hair: "bob", dark: .04, ...f });

  /* what the front of the face adds in depth at (x, y). a: 0 at twenty, 1 at eighty */
  function relief(p, a, x, y) {
    const s = Math.abs(x), ex = EYE.x + p.gap;
    let d = 0;
    d += .045 * G(s - .22, y - .19 - p.brow, .2, .075) + .02 * G(x, y - .16, .1, .08);                                 // brow
    d -= (.080 + (p.man ? .03 : .014) * a) * G(s - ex + .01, y - .035, .15, .10);                                                     // socket
    d += .07 * G(s - ex, y - EYE.y, .10, .068);                                                                      // eyeball
    d += .018 * G(s - ex, y - EYE.y - .085 + a * .018, .13, .022) - .014 * G(s - ex, y - EYE.y - .062, .12, .012);      // upper lid
    d += .045 * (1 + p.cheek) * (1 - a * .45) * G(s - .45, y + .17, .16, .12);                                          // cheekbone
    d -= (.02 + (p.man ? .045 : .026) * a) * G(s - .46, y + .46, .13, .16) + (p.man ? .03 : .018) * a * G(s - .6, y - .3, .08, .16);                      // hollow cheek, temple
    /* nose */
    const L = p.nose, top = .1, tip = -.30 * L, k = clamp((top - y) / (top - tip)), h = (.05 + p.bridge * .03 + (.175 * L) * Math.pow(k, 1.2)) * smooth(top + .12, top - .04, y) * smooth(tip - .085, tip + .005, y);
    const w = (.050 + .030 * k) * p.noseW;
    d += h * Math.exp(-Math.pow(s / w, 2) * .75);
    d += .050 * L * G(x, y - tip - .005, .078 * p.noseW, .062) + .062 * G(s - .100 * p.noseW, y - tip + .018, .046, .048);
    d -= .035 * G(s - .06 * p.noseW, y - tip + .068, .035, .02);
    /* mouth */
    const my = -.555 - a * .01, lw = .19 * p.lipW, full = p.lip * (1 - .5 * a), edge = 1 - smooth(lw * .7, lw * 1.12, s);
    d += .035 * G(x, y - my, .3, .15);
    d += .042 * full * edge * G(0, y - my - .042 - .012 * G(s - .05, 0, .05, 1), 1, .036) + .05 * full * edge * G(0, y - my + .05, 1, .042);
    d -= .034 * G(0, y - my + .004 * Math.cos(s * 14), 1, .013) * (1 - smooth(lw * .9, lw * 1.15, s));
    d -= .018 * G(s - lw * 1.08, y - my + .01 + a * .02, .03, .035) + .012 * G(x, y + .465, .028, .045);
    d -= (.03 + .015 * a) * G(x, y + .705, .16, .04);
    d += (.04 + p.chin * .03) * G(x, y + .82, .15, .085);
    if (p.cleft) d -= .036 * G(x, y + .83, .034, .058);
    /* years */
    const fold = (x0, y0, x1, y1, wide, deep) => { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy, t = clamp(((s - x0) * dx + (y - y0) * dy) / l), ox = s - x0 - dx * t, oy = y - y0 - dy * t; d -= deep * Math.exp(-(ox * ox + oy * oy) / (wide * wide)) * Math.sin(Math.PI * clamp(.12 + t * .8)); };
    fold(.12, -.28, .255, -.58, .032, .006 + .040 * a);
    if (a > .02) {
      fold(.225, -.60, .26, -.80, .024, .040 * a);                                                                 // corner of the mouth
      fold(.17, -.085, .37, -.115, .022, .026 * a); d += .03 * a * G(s - ex, y + .055, .10, .035);                   // bags under the eyes
      d += .05 * a * G(s - .40, y + .74, .10, .10) - .02 * a * G(s - .30, y + .80, .03, .08);                        // jowls
      const lines = a * a;
      for (let i = 0; i < 4; i++) { const yy = .36 + i * .085 + .018 * Math.cos(s * 5 + i) + .008 * noise(x * 9, i * 7, 3); d -= .0125 * lines * G(0, y - yy, 1, .012) * (1 - smooth(.3, .5, s)); }
      for (let i = -1; i < 3; i++) { const q = (s - .43) * (i * .32) - (y - .04) * 1; d -= .011 * lines * Math.exp(-Math.pow((q + i * .035) / .010, 2)) * smooth(.41, .47, s) * (1 - smooth(.56, .64, s)); }
      for (let i = 0; i < 5; i++) d -= .008 * lines * G(s - .04 - i * .035, 0, .007, 1) * G(0, y + .485, 1, .035);        // lip lines
      d -= (p.man ? .014 : .007) * a * G(s - .035, y - .17, .012, .05);
    }
    return d;
  }

  const ROWS = 170, COLS = 181;
  /* rows close together on the face, and columns close together in front */
  const rowAt = (t) => { return t < .1 ? t * 40 : t < .85 ? 4 + (t - .1) / .75 * 11.2 : 15.2 + (t - .85) / .15 * 8.8; };
  const colAt = (u) => { const t = u * 2 - 1, s = Math.sign(t), q = Math.abs(t); return s * Math.PI * (q < .74 ? q * .72 : .5328 + (q - .74) / .26 * .4672); };

  function point(p, a, t, f) {
    let [y, wide, front, back, n] = row(t);
    const jaw = smooth(-.1, -.7, y) * smooth(-1.0, -.9, y); wide *= (y > -1.0 ? p.wide : 1) * (1 + (p.jaw - 1) * jaw) * (1 + .05 * a * jaw);
    if (y < -1) { wide *= p.man ? 1.12 : .95; }
    const c = Math.cos(f), s = Math.sin(f), q = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n);
    let x = s * q * wide, z = c * q * (c > 0 ? front : back) - .04;
    if (y > -.93 && c > .08) z += relief(p, a, x, y) * smooth(.08, .5, c);
    if (y < -.95 && y > -1.5 && a > 0) z += a * .03 * G(Math.abs(x) - .1, 0, .04, 1) * (c > 0 ? 1 : 0);
    if (y < -.945) z -= .08 * smooth(-.945, -1.3, y);
    return [x, y, z];
  }
  const skin = (p, a, k) => { const rows = Math.round(ROWS * k), cols = Math.round((COLS - 1) / 2 * k) * 2 + 1; return sheet(rows, cols, (i, j) => point(p, a, rowAt(i / (rows - 1)), colAt(j / (cols - 1))), 1, true); };

  /* an ear, side −1 (left in the picture) or 1 */
  function ear(p, a, side) {
    const N = 13, M = 30, H = .165 * (1 + a * .22), W = .105;
    const m = sheet(N, M, (i, j) => {
      const r = i / (N - 1), f = j / (M - 1) * 2 * Math.PI, c = Math.cos(f), s = Math.sin(f);
      let up = s * H * (s < 0 ? 1.02 : 1) * r, back = c * W * r * (s > 0 ? 1.12 : .82);
      if (p.notch && side < 0 && r > .55) { const q = Math.exp(-Math.pow((f - 1.25) / .24, 2)); up *= 1 - .50 * q; back *= 1 - .50 * q; }
      const rim = Math.exp(-Math.pow((r - .86) / .13, 2)), bowl = Math.exp(-Math.pow(r / .45, 2));
      const lift = .055 * rim - .07 * bowl + .03 * Math.exp(-Math.pow((r - .55) / .12, 2)) * (c > -.3 ? 1 : .3) + (r > .97 ? -.05 : 0);
      const away = .06 + back * .50 + .03;                                   // the ear stands off the head, more behind
      return [side * (.695 * p.wide + away + lift * .8 - .04), .02 + up - .02 - (a * .02), -.02 - back * .95 + lift * .42];
    }, 2, true);
    m.both = true; return m;
  }

  /* the line where the hair begins, as y for the place x on the forehead */
  const hairline = (p, a, x) => { const s = Math.abs(x); return .60 + a * .05 - .10 * smooth(.25, .6, s) - .62 * smooth(.50, .735, s) - (p.peak ? .15 * Math.exp(-Math.pow(s / .10, 1.6)) - .035 * G(s - .24, 0, .1, 1) : 0); };
  /* where on each side the hair ends below, and how thick it is */
  const STYLE = {
    bob: { low: -.70, thick: .17, wave: .05, ear: false }, crop: { low: -.34, thick: .20, wave: .12, ear: true }, curls: { low: -.62, thick: .36, wave: .20, ear: false }, bun: { low: -.30, thick: .09, wave: .02, ear: true },
    short: { low: -.34, thick: .24, wave: .16, ear: true }, man: { low: -.20, thick: .06, wave: .02, ear: true }, bald: { low: 9, thick: 0, wave: 0, ear: true } };
  function hair(p, a, k) {
    const S = STYLE[p.hair]; if (S.low > 2) return [];
    const thin = 1 - .25 * a, rows = Math.round(90 * k), cols = Math.round(100 * k) * 2 + 1;
    const yOf = (i) => 1.02 - (1.02 - S.low) * (i / (rows - 1));
    const tOf = (y) => { let lo = 0, hi = 14; for (let k = 0; k < 26; k++) { const m = (lo + hi) / 2; if (spline(0, m) > y) lo = m; else hi = m; } return lo; };
    const T = Array.from({ length: rows }, (_, i) => tOf(yOf(i))), F = (j) => (j / (cols - 1) * 2 - 1) * Math.PI, base = Array.from({ length: rows * cols }, (_, o) => point(p, a, T[Math.floor(o / cols)], F(o % cols)));
    const inside = (i, j) => { const y = yOf(i), f = F(j), q = base[i * cols + j], front = Math.cos(f) > -.05; const rough = .05 * (noise(f * 14, y * 9, 18) - .5); if (S.ear && Math.hypot((Math.abs(f) - 1.70) / .42, (y + .03) / .27) < 1 + rough * 2) return false; if (S.ear && y < .03 + .5 * (Math.abs(f) - 1.2) + rough && Math.abs(f) < 1.7) return false; if (!front) return true; return y > hairline(p, a, q[0]) + .02 * (noise(q[0] * 40, 3, 8) - .5); };
    const shell = sheet(rows, cols, (i, j) => {
      const y = yOf(i), f = F(j), q = base[i * cols + j], c = Math.cos(f), s = Math.sin(f), e = unit([s * 1.0, .28 + .9 * Math.max(0, y), c]);
      const line = c > -.05 ? smooth(0, .20, y - hairline(p, a, q[0])) : 1, lock = noise(f * 6 + y * 3, y * 4, 5) * .7 + noise(f * 15 + y * 6, y * 3, 6) * .3 - .5, end = 1 - .75 * smooth(S.low + .16, S.low, y) * (S.ear ? 1 : .2);
      const wave = S.wave * (p.hair === "curls" ? (noise(f * 5, y * 5, 9) * .6 + noise(f * 12, y * 11, 10) * .4 - .45) * 1.5 : lock);
      const o = Math.max(.004, (S.thick * thin * (.12 + .88 * line) + wave * line) * end);
      return [q[0] + e[0] * o, q[1] + e[1] * o, q[2] + e[2] * o];
    }, 3, true, inside);
    shell.both = true;
    const out = [shell];
    if (p.hair === "bun") { const b = sheet(22, 41, (i, j) => { const t = i / 21 * Math.PI, f = j / 40 * 2 * Math.PI, r = .30 * (1 + .06 * noise(f * 4, t * 9, 2)); return [r * Math.sin(t) * Math.sin(f), 1.13 + r * Math.cos(t) * .85, -.25 + r * Math.sin(t) * Math.cos(f)]; }, 3, true); b.both = true; out.push(b); }
    return out;
  }

  const cache = new Map();
  function build(p, a, bare = false, k = 1) {
    const key = JSON.stringify([p, Math.round(a * 60), bare, k]); let m = cache.get(key);
    if (!m) { m = [skin(p, a, k), ear(p, a, -1), ear(p, a, 1), ...(bare ? [] : hair(p, a, k))]; cache.set(key, m); if (cache.size > 14) cache.delete(cache.keys().next().value); }
    return m;
  }

  const grey = (p, a) => p.dark + (.56 - p.dark) * smooth(.35, .95, a) * (p.white ?? 1);
  /* colour of the skin, eyes, lips and brows at a place of the face: red, green, blue, shine */
  const C = [0, 0, 0, 0];
  const mix = (r, g, b, k, s = 0) => { C[0] += (r - C[0]) * k; C[1] += (g - C[1]) * k; C[2] += (b - C[2]) * k; C[3] += (s - C[3]) * k; };
  function paint(p, a, x, y, z, look) {
    const b = p.skin, w = p.warm, s = Math.abs(x), spot = noise(x * 7, y * 7, 11), fine = noise(x * 42, y * 42, 12);
    const v = b * (.96 + .05 * spot + .05 * fine - a * .05);
    C[0] = v * (1.0 + .06 * w); C[1] = v * (.80 - .02 * w); C[2] = v * (.66 - .05 * w); C[3] = .22 - a * .1;
    if (y < -1.26 - .05 * Math.cos(x * 4) || y < -1.4) { const c = (p.coat ?? .16) * .4; C[0] = c; C[1] = c * 1.02; C[2] = c * 1.08; C[3] = 0; const q = (y + 1.26) * 9 + s * 5; if (Math.abs(q % 1.6) < .06) mix(c * .4, c * .4, c * .4, .7); return; }
    const hairy = p.hair === "bald" ? 0 : z > .05 && s < .6 ? smooth(-.035, .03, y - hairline(p, a, x) + .05 * (noise(x * 45, y * 5, 61) - .5)) : y > -.12 && !(s > .5 && y < .26 && z > .12) ? smooth(-.12, .1, y) : 0;
    if (hairy > 0) { const g = grey(p, a) * (.55 + .5 * noise(x * 60, y * 6 + z * 30, 62)); mix(g, g * .95, g * .92, hairy, .1); }
    if (z < .05) return;
    const ex = EYE.x + p.gap, dx = (s - ex) * (x < 0 ? 1 : 1), dy = y - EYE.y;
    mix(b * .95, b * .52, b * .45, .22 * w * G(s - .42, y + .22, .17, .13) + .2 * G(x, y + .32, .09, .07));                  // cheeks, tip of the nose
    mix(b * .55, b * .36, b * .33, (.34 + .2 * a) * G(s - ex, dy + .01, .17, .085));                                      // shade round the eyes
    if (a > .3) { const q = noise(x * 13, y * 13, 21 + (p.seed || 0)) * noise(x * 5, y * 5, 22 + (p.seed || 0)); mix(b * .62, b * .42, b * .3, smooth(.42, .62, q) * a * .55); }
    /* brow */
    const by = .215 + p.brow + p.arch * .05 * G(s - ex - .05, 0, .12, 1) - .08 * smooth(ex + .02, ex + .2, s) - .02 * smooth(ex - .06, ex - .16, s) - a * .012, bt = .030 * p.thick * (1 - .35 * a) * (1 - .55 * smooth(ex, ex + .2, s));
    let hairs = smooth(bt * 1.25, bt * .45, Math.abs(y - by)) * smooth(.085, .13, s) * smooth(ex + .235, ex + .16, s); hairs *= .62 + .38 * noise(x * 90, y * 40 + x * 60, 31);
    if (p.scar && x > 0) { const q = Math.abs((s - ex - .035) - (y - .2) * .45); const cut = smooth(.032, .016, q) * smooth(.40, .33, y) * smooth(.075, .12, y); hairs *= 1 - cut; mix(b * 1.35, b * 1.12, b * .98, cut * .85, .4); }
    const g = p.dark + (a > .5 ? (a - .5) * .9 : 0); mix(g * .9, g * .8, g * .72, hairs * .9);
    /* eye */
    const open = p.eye * (1 - .14 * a) * (look.shut ? .12 : 1), ew = EYE.w * p.eye, u = dx / ew;
    if (Math.abs(u) < 1.35) {
      const top = EYE.h * .92 * open * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u + .08), 2.3))) * 1.02 - .012 * a * Math.max(0, u), low = -EYE.h * .72 * open * Math.max(0, 1 - Math.pow(Math.abs(u - .06), 2.2));
      if (Math.abs(u) < 1 && dy < top && dy > low) {
        const q = .52 * (1 - .35 * smooth(.4, 1, Math.abs(u))) * smooth(-.005, .04, top - dy + .004); C[0] = q * 1.02; C[1] = q * .97; C[2] = q * .93; C[3] = .5;
        const ix = x - Math.sign(x) * ex - (look.x || 0) * .05, iy = dy - .006 - (look.y || 0) * .02, r = Math.hypot(ix, iy);
        if (r < .058) { const k = r < .026 ? .012 : .07 + .12 * smooth(.024, .052, r) * (p.iris ?? .12); mix(k, k * 1.02, k * 1.0, smooth(.060, .052, r), .9); }
        const h = Math.hypot(ix + (look.lamp > 0 ? -.017 : .017), iy - .02); if (h < .011) mix(1.3, 1.3, 1.3, .9 - .3 * a);
      }
      const lash = smooth(.018, .006, Math.abs(dy - top - .004)) * smooth(1.12, .95, Math.abs(u)); mix(.05, .04, .04, lash * (.94 - .22 * a));
      mix(b * .4, b * .24, b * .22, smooth(.010, .003, Math.abs(dy - low)) * smooth(1.05, .8, Math.abs(u)) * .5);
      mix(b * .4, b * .26, b * .24, smooth(.013, .004, Math.abs(dy - top - .048 + .016 * a)) * smooth(1.15, .8, Math.abs(u)) * .5);
    }
    /* nostrils and mouth */
    const tip = -.30 * p.nose; mix(.05, .03, .03, smooth(1, .4, Math.hypot((s - .056 * p.noseW) / .034, (y - tip + .062) / .015)) * .75);
    const my = -.555 - a * .01, lw = .19 * p.lipW, e = s / lw, full = p.lip * (1 - .5 * a);
    if (e < 1.05) {
      const up = my + (.068 * full + .006) * Math.pow(Math.max(0, 1 - e * e), .7) - .014 * full * Math.exp(-Math.pow(s / .022, 2)), dn = my - (.088 * full + .006) * Math.pow(Math.max(0, 1 - e * e), .8);
      const on = smooth(-.008, .006, up - y) * smooth(-.010, .010, y - dn) * smooth(1.05, .94, e); mix(b * .84, b * .38, b * .36, on * (.75 - .4 * a) * (p.man ? .55 : 1), .45);
      mix(.07, .03, .03, smooth(.014, .004, Math.abs(y - my + .004 * Math.cos(s * 14))) * smooth(1.08, .9, e) * .9);
    }
    if (p.man) mix(b * .48, b * .44, b * .44, (.35 + .25 * noise(x * 60, y * 60, 41)) * smooth(-.30, -.42, y) * smooth(-1.0, -.9, y) * (e < .95 && Math.abs(y - my) < .06 ? 0 : 1) * (a > .7 ? .4 : 1));
  }

  /* One picture of a head. opt: w, h, yaw, pitch, zoom, y (what is in the middle), lamp (degrees, − = from the left), high, key, fill, back, look */
  function portrait(p, a, opt) {
    const { w, h } = opt, yaw = (opt.yaw || 0) * Math.PI / 180, pitch = (opt.pitch || 0) * Math.PI / 180, far = 7.2;
    const cam = lookAt([Math.sin(yaw) * far * Math.cos(pitch), (opt.y ?? -.1) + Math.sin(pitch) * far, Math.cos(yaw) * far * Math.cos(pitch)], [(opt.x || 0) * Math.cos(yaw), opt.y ?? -.1, -(opt.x || 0) * Math.sin(yaw)], h * far / (opt.tall ?? 2.9));
    const meshes = build(p, a, opt.bare, h / (opt.tall ?? 2.9) < 50 ? .5 : 1)   /* a small picture needs fewer points */, G_ = new Raster(w, h); for (const m of meshes) G_.add(m, cam);
    const la = (opt.lamp ?? -40) * Math.PI / 180 + yaw, hi = (opt.high ?? 28) * Math.PI / 180, L = [Math.sin(la) * Math.cos(hi), Math.sin(hi), Math.cos(la) * Math.cos(hi)];
    const lit = shadow(meshes, L, [0, -.2, 0], 1.9, 230), key = opt.key ?? 1.25, fill = opt.fill ?? .12, back = opt.back ?? .25;
    const B = unit([-L[0] * .9, .3, -Math.abs(L[2]) - .3]), V = cam.f.map((v) => -v), H = unit([L[0] + V[0], L[1] + V[1], L[2] + V[2]]), look = { ...(opt.look || {}), lamp: L[0] };
    const out = new Float32Array(w * h * 4), A = G_.a, M = G_.m;
    for (let o = 0; o < w * h; o++) {
      if (!G_.z[o]) continue;
      const j = o * 8, x = A[j], y = A[j + 1], z = A[j + 2]; let nx = A[j + 3], ny = A[j + 4], nz = A[j + 5]; const l = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= l; ny *= l; nz *= l;
      if (M[o] === 3) {
        const f = Math.atan2(x, z), g = grey(p, a), strand = noise(f * 46, y * 3 + f * 3, 51) * .6 + noise(f * 120, y * 5, 52) * .4, k = .55 + .9 * strand;
        nx += (strand - .5) * .7; ny += (noise(f * 30, y * 9, 53) - .5) * .4; C[0] = g * k * (1.02 - .0 * a); C[1] = g * k * (.92 + .06 * a); C[2] = g * k * (.84 + .14 * a); C[3] = .16;
      } else paint(p, a, x, y, z, look);
      const nl = nx * L[0] + ny * L[1] + nz * L[2], sh = nl > -.05 ? lit(x, y, z, .035 + .03 * (1 - Math.max(0, nl))) : 0, soft = clamp((nl + .12) / 1.12);
      const nh = Math.max(0, nx * H[0] + ny * H[1] + nz * H[2]), spec = C[3] * Math.pow(nh, 26) * .55 * sh, rim = back * Math.pow(Math.max(0, nx * B[0] + ny * B[1] + nz * B[2]), 2);
      const front = Math.max(0, nx * V[0] + ny * V[1] + nz * V[2]), hole = M[o] === 1 && z > .2 ? 1 - .35 * G(Math.abs(x) - EYE.x, y - .03, .14, .09) : 1;
      const under = M[o] === 1 ? 1 - .80 * smooth(-.90, -.97, y) * (1 - smooth(-1.1, -1.5, y) * .4) : 1, e = key * soft * sh * under, t = under * (fill * (.35 + .65 * front) * (.75 + .25 * ny) + rim * .5) * hole;
      const warm = smooth(.02, .4, e) * (1 - smooth(.3, .8, e)) * .08;                                                        // light through the skin at the edge of the shadow
      out[o * 4] = C[0] * (e + t + warm) + spec; out[o * 4 + 1] = C[1] * (e + t) + spec; out[o * 4 + 2] = C[2] * (e + t) + spec; out[o * 4 + 3] = 1;
    }
    out.raster = G_; out.cam = cam; return out;
  }
  /* where a place of the head is in a picture */
  function project(cam, w, h, q) { const d = q.map((v, i) => v - cam.from[i]), k = cam.focal / R.dot(d, cam.f); return [w / 2 + R.dot(d, cam.r) * k, h / 2 - R.dot(d, cam.u) * k]; }

  root.HEAD = { face, portrait, project, build };
  if (typeof module !== "undefined") module.exports = root.HEAD;
});
