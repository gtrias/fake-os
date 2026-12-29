"use strict";
/* How large the next picture is, from the time the last ones took. It starts small, grows while the pictures are quick, and one
   slow picture is enough to go down. No page. */
const Pace = (() => {
  const STEPS = [.18, .25, .35, .5, .7, 1], LONG = 400, FEW = 8;
  /* well: a larger picture has to be this quick, in ms. ill: more than this, and the picture gets smaller. from, least: the first
     and the smallest step */
  function create({ well = 34, ill = 45, from = 0, least = 0 } = {}) {
    let i = from, first = true, start = true, miss = 0, last = [], good = 0, wait = 1, bad = 0, time = 0, top = STEPS.length - 1;
    /* a part of the time does not depend on the size, so it grows with the width and not with the area; if that is too little,
       the next picture says so */
    const guess = (ms, j) => ms * STEPS[j] / STEPS[i], best = (ms, most) => { let j = most; while (j > least && guess(ms, j) > well * 1.2) j--; return j; };
    const go = (j) => { last = []; good = 0; if (j === i) return "same"; i = j; return "size"; };
    return {
      get scale() { return STEPS[i]; }, get starting() { return start; }, get time() { return time; },
      /* the scale for a picture that stands still, which may take longer, and what it took */
      get still() { let j = top; while (j > i && guess(time, j) > LONG * .6) j--; return STEPS[Math.max(i, j)]; }, stood(ms) { if (ms > LONG && top > least) top--; },
      /* a picture took ms: "same", "size" for another scale, or "none" if this engine is too slow at any */
      took(ms) {
        time = ms; if (first) { first = false; if (ms > LONG * 5) bad = 1; return "same"; } // the first picture also waits for the shaders
        if (ms > LONG) { if (i > least) { start = false; return go(best(ms, i - 1)); } return ++bad > 1 ? "none" : "same"; } bad = 0;
        if (start) { const j = best(ms, STEPS.length - 1); if (j > i) return go(j); if (i === STEPS.length - 1 || ++miss > 1) start = false; }
        last.push(ms); if (last.length < FEW) return "same"; const mid = last.sort((a, b) => a - b)[FEW >> 1]; last = [];
        if (mid > ill && i > least) { wait = Math.min(64, wait * 2); return go(i - 1); } // and it waits longer before it grows again
        if (i < STEPS.length - 1 && guess(mid, i + 1) <= well) { if (++good >= wait) return go(i + 1); } else good = 0; return "same";
      },
    };
  }
  return { create, STEPS };
})();
if (typeof module === "object") module.exports = Pace;
