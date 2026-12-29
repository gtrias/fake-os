"use strict";
/* Drawing helpers: every function returns SVG text, in px of the frames. */
(function (root) {
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const n = (v) => +(+v).toFixed(1);
  const E = ' text-anchor="end"', M = ' text-anchor="middle"', B = ' font-weight="700"', R = ' font-weight="400"';
  const T = (x, y, s, z = 8, c = "#fff", o = "") => `<text x="${n(x)}" y="${n(y)}" font-size="${z}" fill="${c}"${o}>${esc(s)}</text>`;
  const L = (d, c = "#fff", w = 1, o = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${o}/>`;
  const F = (x, y, w, h, c, o = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c}"${o}/>`;
  const O = (x, y, w, h, c = "#fff", s = 1, o = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="none" stroke="${c}" stroke-width="${s}"${o}/>`;
  const C = (x, y, r, c = "#fff", w = 1, o = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="none" stroke="${c}" stroke-width="${w}"${o}/>`;
  const D = (x, y, r, c) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}"/>`;
  const P = (cx, cy, r, deg) => { const a = (deg - 90) * Math.PI / 180; return [n(cx + r * Math.cos(a)), n(cy + r * Math.sin(a))]; };   /* 0 is up, clockwise */
  const arc = (cx, cy, r, a, b) => { const [x, y] = P(cx, cy, r, a), [u, v] = P(cx, cy, r, b); return `M${x} ${y}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${u} ${v}`; };
  const ticks = (cx, cy, r, len, from, to, step) => { let d = ""; for (let a = from; a <= to + 1e-6; a += step) { const [x, y] = P(cx, cy, r, a), [u, v] = P(cx, cy, r - len, a); d += `M${x} ${y}L${u} ${v}`; } return d; };
  const G = (x, y, k, s) => `<g transform="translate(${n(x)} ${n(y)}) scale(${k})">${s}</g>`;
  const rnd = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

  /* The ship from the side, 0 to 552 wide around y = 0. Our own ship: the frame gives the length, the
     place and the height of the masses (lab, wheel, arm, wings, tanks, engine), the modules are ours. */
  const ship = (() => {
    const r = rnd(41);
    let fine = "", mid = "", bright = "";
    const mesh = (x, y, w, h, nx, ny) => { let d = ""; for (let i = 0; i <= nx; i++) d += `M${n(x + w * i / nx)} ${n(y)}v${n(h)}`; for (let i = 0; i <= ny; i++) d += `M${n(x)} ${n(y + h * i / ny)}h${n(w)}`; return d; };
    const bits = (x, y, w, h, count) => { let d = ""; for (let i = 0; i < count; i++) { const a = .8 + r() * 3.4, b = .7 + r() * 1.9; d += `M${n(x + r() * (w - a))} ${n(y + r() * (h - b))}h${n(a)}v${n(b)}h${n(-a)}z`; } return d; };
    /* command cone and neck */
    bright += "M0 -3L6 -8H20L24 -5V5L20 8H6L0 3Z" + bits(3, -6, 19, 12, 24) + "M24 -3H40M24 3H40" + bits(24, -3, 16, 6, 8);
    /* lab: three drums */
    for (const [x, w, h] of [[41, 12, 8], [54, 20, 12], [75, 12, 9]]) { mid += mesh(x, -h, w, 2 * h, 5, 6); bright += `M${x} ${-h + 2}L${x + 2} ${-h}H${x + w - 2}L${x + w} ${-h + 2}V${h - 2}L${x + w - 2} ${h}H${x + 2}L${x} ${h - 2}Z` + bits(x, -h, w, 2 * h, 60); }
    /* dish and mast */
    bright += "M97 -5L104 -14M104 -14A7 7 0 0 1 95 -19M104 -14A7 7 0 0 0 108 -22M101 4L109 13M106 15L112 11" + bits(94, -18, 14, 10, 12);
    /* spine: a truss with cross braces */
    let truss = "M87 -4H400M87 4H400M87 -1.5H400"; for (let x = 87; x < 400; x += 7) truss += `M${x} -4L${x + 7} 4M${x + 7} -4L${x} 4M${x} -4V4`;
    mid += truss + bits(112, -5, 280, 10, 330);
    /* wings: solar panels */
    const wing = (x, w, top, bottom, skew) => { for (const s of [0, w / 2 + 1]) for (const [a, b] of [[top, -7], [7, bottom]]) { const q = w / 2 - 1; for (let i = 0; i <= 6; i++) fine += `M${n(x + s + q * i / 6)} ${n(a - skew * (s + q * i / 6) / w)}V${n(b)}`; for (let y = a; y <= b; y += 6) fine += `M${n(x + s)} ${n(y)}h${n(q)}`; } mid += `M${x + w / 2} ${top - 2}V${bottom + 2}M${x} ${top}L${x + w} ${top - skew}M${x} ${bottom}L${x + w} ${bottom - skew}`; };
    wing(130, 26, -58, 63, 7); wing(290, 27, -65, 62, 0); wing(340, 27, -65, 62, 0);
    /* the wheel, seen from its edge: two cabins and the struts to the hub */
    for (const s of [-1, 1]) { const y = s < 0 ? -37 : 12; mid += mesh(179, y, 16, 25, 6, 9); bright += `M179 ${y + 2}l2 -2h12l2 2v21l-2 2h-12l-2 -2z` + bits(179, y, 16, 25, 70) + `M179 ${s * 26}L166 ${s * 4}M195 ${s * 26}L210 ${s * 4}M187 ${s * 12}V${s * 4}`; }
    bright += bits(180, -8, 14, 16, 24);
    /* the cross arm with the airlock */
    mid += mesh(229, -36, 9, 72, 3, 24); bright += "M229 -36H238V36H229ZM238 -39H252V-32H238M225 -34a8 5 0 0 1 16 0M225 34a8 5 0 0 0 16 0M210 22H229" + bits(227, -36, 13, 72, 110) + bits(238, -39, 14, 7, 10) + bits(240, -8, 22, 14, 18);
    /* tanks: four balls around the spine, then a collar */
    for (const [x, y, q] of [[389, -10, 11], [389, 11, 11], [404, -6, 7], [404, 7, 7]]) { bright += `M${x - q} ${y}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0`; mid += `M${x - q} ${y}h${2 * q}M${x} ${y - q}v${2 * q}M${x - q * .8} ${y - q * .6}h${n(q * 1.6)}M${x - q * .8} ${y + q * .6}h${n(q * 1.6)}M${x - q * .5} ${y - q * .85}v${n(q * 1.7)}M${x + q * .5} ${y - q * .85}v${n(q * 1.7)}`; }
    bright += "M368 -4L380 -14M368 4L380 14" + bits(380, -18, 28, 36, 90);
    /* reactor, two radiators, engine */
    bright += "M412 -6H424V6H412ZM428 -9H438V9H428Z" + bits(410, -6, 32, 12, 40) + "M400 -2H500M400 2H500";
    for (const s of [-1, 1]) { bright += `M444 ${s * 6}L503 ${s * 5}V${s * 10}L444 ${s * 13}Z`; for (let x = 450; x < 502; x += 5) mid += `M${x} ${s * 6}V${s * 12}`; }
    mid += mesh(440, -4, 60, 8, 20, 2); bright += "M500 -1.5H526M500 1.5H526M526 -3H531L536 -4.5V4.5L531 3H526Z" + bits(504, -2, 20, 4, 14) + bits(526, -3, 9, 6, 10);
    return L(fine, "#fff", .5, ' opacity=".17"') + L(mid, "#fff", .5, ' opacity=".72"') + L(bright, "#fff", .7, ' opacity=".95"') + F(526, -3, 9, 6, "#fff", ' opacity=".8"');
  })();

  /* The pod seen from its front, radius 100: our own, ten bays, a lit side and a hatch of eight leaves. */
  const pod = (() => {
    const r = rnd(7); let s = "";
    s += `<path d="M52 -66L180 -230M66 -52L200 -215M-60 62L-190 210M-45 74L-168 226" stroke="#4a4a4a" stroke-width="7" fill="none"/>`;
    s += `<circle r="100" fill="#1d1d1d" stroke="#5a5a5a" stroke-width="2"/><circle r="99" fill="url(#pod-side)"/>`;
    /* bays, lit from the left */
    for (let i = 0; i < 30; i++) {
      const a = i * 12, lit = Math.max(0, Math.cos((a - 285) * Math.PI / 180)), g = Math.round(46 + 209 * Math.min(1, 1.35 * Math.pow(lit, 1.2))), out = 96 - (i % 3 === 0 ? 5 : 0), q = 84;
      s += `<path d="${arc(0, 0, out, a + .8, a + 10.6)}L${P(0, 0, q, a + 10.6).join(" ")}${arc(0, 0, q, a + 10.6, a + .8).replace(/^M[^A]+/, "")}Z" fill="rgb(${g},${g},${g})"/>`;
      if (i % 5 === 1) { const [x, y] = P(0, 0, 100, a), [u, v] = P(0, 0, 111, a); s += `<path d="M${x} ${y}L${u} ${v}" stroke="#8c8c8c" stroke-width="3"/>`; }
    }
    s += `<circle r="80" fill="#262626" stroke="#0a0a0a" stroke-width="5"/>`;
    for (let i = 0; i < 48; i++) { const a = i * 7.5, lit = Math.max(0, Math.cos((a - 280) * Math.PI / 180)), g = Math.round(40 + 215 * Math.min(1, 1.4 * lit * lit) * (.45 + .55 * r())); s += `<path d="${arc(0, 0, 73, a, a + 5)}" stroke="rgb(${g},${g},${g})" stroke-width="${n(6 + 5 * r())}" fill="none"/>`; }
    s += `<circle r="62" fill="#101010" stroke="#777" stroke-width="2.5"/><circle r="57" fill="#191919" stroke="#303030" stroke-width="2"/>`;
    for (let i = 0; i < 8; i++) { const a = i * 45 + 10, g = 38 + (i * 37 % 40); s += `<path d="M0 0L${P(0, 0, 54, a).join(" ")}A54 54 0 0 1 ${P(0, 0, 54, a + 40).join(" ")}Z" fill="rgb(${g},${g},${g})" stroke="#0c0c0c" stroke-width="1.5"/><path d="M${P(0, 0, 14, a + 20).join(" ")}L${P(0, 0, 48, a + 20).join(" ")}" stroke="#5c5c5c" stroke-width="2.4"/>`; }
    s += `<circle r="12" fill="#2c2c2c" stroke="#8a8a8a" stroke-width="2"/><path d="M-6 0H6M0 -6V6" stroke="#aaa" stroke-width="1.6"/>`;
    for (const a of [38, 128, 218, 308]) { const [x, y] = P(0, 0, 90, a); s += `<circle cx="${x}" cy="${y}" r="4.5" fill="#0d0d0d" stroke="#aaa" stroke-width="1.4"/>`; }
    return s;
  })();

  const DEFS = `<defs><g id="pod">${pod}</g><radialGradient id="pod-side" cx=".12" cy=".38" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></radialGradient>
    <pattern id="scan" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1.2" fill="#000" opacity=".42"/></pattern>
    <clipPath id="clip-small"><rect x="838" y="80" width="314" height="219"/></clipPath><clipPath id="clip-big"><rect x="204" y="90" width="622" height="428"/></clipPath></defs>`;

  const DRAW = { esc, n, E, M, B, R, T, L, F, O, C, D, P, arc, ticks, G, rnd, ship, DEFS };
  if (typeof module !== "undefined") module.exports = DRAW; else root.DRAW = DRAW;
})(globalThis);
