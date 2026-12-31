"use strict";
/* The red screen: lightning is in the telephone wires. The plug (you) walks from knot to knot to the exchange on the
   right; the surge comes one knot closer for each of your steps and each mistake. Nothing moves by itself. No DOM here. */

const LINE = (() => {
  /* Knots: column, row. A wire joins two of them. The two gates are shut until their arrows are set in order. */
  const KNOTS = { a: [0, 1], b: [1, 1], c: [2, 1], d: [3, 1], e: [3, 0], f: [4, 0], g: [5, 0], h: [5, 1], i: [6, 1], z: [7, 1], j: [3, 2], k: [4, 2], l: [4, 3], m: [1, 2], n: [1, 3], o: [5, 2], p: [5, 3], q: [3, 3] };
  const WIRES = ["ab", "bc", "cd", "de", "ef", "fg", "gh", "hi", "iz", "dj", "jk", "kl", "bm", "mn", "ho", "op", "jq"];
  const GATES = { d: ["de", "dj"], h: ["hi", "ho"] };
  const WAY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, SIGN = { ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓" };

  function start(seed) {
    let s = seed * 48271 + 11; const dice = () => (s = (s * 16807) % 2147483647) / 2147483647, arrows = (n) => Array.from({ length: n }, () => Object.keys(WAY)[Math.floor(dice() * 4)]);
    const L = { here: "c", trail: ["n", "m", "b", "c"], behind: 3, gates: { d: { arrows: arrows(4), set: 0 }, h: { arrows: arrows(5), set: 0 } }, end: null, said: "Lightning in the wires. Take the plug to the exchange, on the right." };
    const shut = (w) => Object.entries(GATES).some(([g, l]) => l.includes(w) && L.gates[g].set < L.gates[g].arrows.length);
    const wire = (p, q) => WIRES.find((w) => w === p + q || w === q + p);
    const near = () => { L.behind -= 1; if (L.behind <= 0) L.end = "burnt"; };
    return Object.assign(L, {
      shut, wire,
      /* The gate under the plug that still waits for arrows. */
      gate: () => { const g = L.gates[L.here]; return g && g.set < g.arrows.length ? g : null; },
      surge: () => L.trail[Math.max(0, L.trail.length - 1 - L.behind)],
      open: () => Object.keys(KNOTS).filter((k) => wire(L.here, k) && !shut(wire(L.here, k))),
      go(k) {
        if (L.end || !L.open().includes(k)) return false;
        /* Back along the wire is towards the surge. */
        if (L.trail.at(-2) === k) { L.trail.pop(); L.here = k; L.behind -= 1; near(); } else { L.trail.push(k); L.here = k; }
        L.said = L.end ? "The surge has reached the plug." : k === "z" ? "The line holds." : L.gate() ? "A gate. Set its arrows in this order." : `The surge is ${L.behind} ${L.behind === 1 ? "knot" : "knots"} behind.`; if (k === "z") L.end = "held"; return true;
      },
      press(key) {
        if (L.end) return false; const g = L.gate();
        if (g && key === g.arrows[g.set]) { g.set += 1; L.said = g.set < g.arrows.length ? "Right. And the next." : "The gate is open. Which way?"; return true; }
        /* A gate that waits takes every arrow, except the one back. */
        const [x, y] = KNOTS[L.here], [dx, dy] = WAY[key], to = L.open().find((k) => { const [u, v] = KNOTS[k]; return Math.sign(u - x) === dx && Math.sign(v - y) === dy; }) ?? L.open().find((k) => { const [u, v] = KNOTS[k]; return dx ? Math.sign(u - x) === dx : Math.sign(v - y) === dy; });
        if (g) { near(); L.said = L.end ? "The surge has reached the plug." : `Wrong arrow. The surge is ${L.behind} ${L.behind === 1 ? "knot" : "knots"} behind.`; return false; }
        return to ? L.go(to) : false;
      },
    });
  }
  return { KNOTS, WIRES, GATES, SIGN, start };
})();
if (typeof module === "object") module.exports = { LINE };
