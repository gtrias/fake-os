"use strict";
/* The letters of the glasses: drawn for this tribute as single lines on a grid 4 wide (baseline 6, small letters from 2,
   capitals from 0, tails to 8). Each stroke is a run of x y pairs. */
const TYPE = (() => {
  const S = {
    a: "024246060444", b: "0006464202", c: "42020646", d: "4046060242", e: "460602424404", f: "402026 0242", g: "460602424808", h: "0006 024246", i: "122226 0646 2020",
    j: "2232380808 3030", k: "0006 420446", l: "102026 0646", m: "06024246 2226", n: "06024246", o: "0242460602", p: "0802424606", q: "4842020646", r: "0602 0342", s: "420204444606",
    t: "101646 0232", u: "02064642", v: "0204264442", w: "02064642 2226", x: "0246 4206", y: "02064642 464808", z: "02420646",
    A: "0601104146 0444", B: "0006464303 00303303", C: "40000646", D: "0030414536 3606 0006", E: "40000646 0333", F: "400006 0333", G: "400006464323", H: "0006 4046 0343", I: "0040 2026 0646",
    J: "40460604", K: "0006 400346", L: "000646", M: "0600234046", N: "06004640", O: "0040460600", P: "0600404303", Q: "0040460600 2448", R: "0600404303 2346", S: "4140000343464605", T: "0040 2026",
    U: "00064640", V: "0003264340", W: "0006234640", X: "0046 4006", Y: "002340 2326", Z: "00400646",
    0: "0040460600", 1: "012026 0646", 2: "004043030646", 3: "00404606 0343", 4: "000343 4046", 5: "400003434606", 6: "400006464303", 7: "00402326", 8: "0040460600 0343", 9: "430300404606",
    ".": "1616", ",": "2617", ":": "1313 1616", ";": "2323 2617", "!": "2024 2626", "?": "0040432324 2626", "-": "0444", "+": "0444 2325", "/": "0640", "%": "0640 0000 4646", "'": "2022",
    "(": "30111536", ")": "10313516", ">": "022406", "<": "422446", "=": "0343 0545", " ": "",
  };
  const G = Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.split(" ").filter(Boolean).map((run) => run.match(/../g).map((p) => [+p[0], +p[1]]))]));
  const has = (s) => [...s].every((c) => c in G);
  /* One path for the whole line: u is the size of a grid unit, step the way from letter to letter. */
  const trace = (c, s, x, y, u, step) => {
    c.beginPath();
    for (const ch of s) { for (const run of G[ch] || G["?"]) { c.moveTo(x + run[0][0] * u, y + run[0][1] * u); for (let i = 1; i < run.length; i++) c.lineTo(x + run[i][0] * u, y + run[i][1] * u); if (run.length === 2 && String(run[0]) === String(run[1])) c.lineTo(x + run[0][0] * u + .01, y + run[0][1] * u); } x += step; }
    return x;
  };
  const write = (c, s, x, y, u, step, ink, thick = .85) => { const end = trace(c, s, x, y, u, step); c.lineWidth = u * thick; c.lineCap = "square"; c.lineJoin = "bevel"; c.strokeStyle = ink; c.stroke(); return end; };
  /* Lines of at most n letters, cut between words. */
  const fold = (s, n) => { const out = [""]; for (const w of s.split(" ")) { const l = out[out.length - 1]; if (!l) out[out.length - 1] = w; else if (l.length + 1 + w.length <= n) out[out.length - 1] = l + " " + w; else out.push(w); } return out; };
  return { has, write, fold };
})();
if (typeof module !== "undefined") module.exports = TYPE;
