"use strict";
/* The cards: what each one asks, its numbers, and what is written in the broken
   nodes. All names, places and notes are the tribute's own.
   grid: "." a node, "S" a spool, "X" a broken node, row by row.
   after: how many cards have to be mended before this one opens. */
const CARDS = (() => {
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  /** Runs of numbers that each end in a zero, 39 numbers in all. */
  const runs = (r, most) => {
    const all = [];
    for (let left = 39; left > 0;) { const n = left <= most + 1 ? left - 1 : r(1, Math.min(most, left - 3)); all.push([...many(n, () => r(1, 99)), 0]); left -= n + 1; }
    return all;
  };
  const BIRD = [ // the figure of card 08, 30 x 18
    "", "", "..................####", ".................#....#", ".................#.#...###", ".................#.....#", "......#..........#....#", ".....#.#........#.....#", "......#.#......#......#",
    ".......#.#####........#", "........#.............#", ".........#...........#", "..........#.........#", "...........#########", ".............#...#", ".............#...#", "............##..##", "",
  ];
  const stitches = BIRD.flatMap((row, y) => [...row].flatMap((c, x) => (c === "#" ? [[x, y]] : [])));

  return [
    {
      id: "one-thread", name: ["ONE THREAD"], after: 0, grid: "............", in: [{ name: "IN", col: 1 }], out: [{ name: "OUT", col: 1 }],
      goal: ["TAKE EACH NUMBER FROM IN", "LEAVE IT IN OUT"], pre: { 1: " PASS UP, DOWN", 9: " PASS UP, DOWN" }, lesson: 5,
      make: (r) => { const a = many(39, () => r(10, 99)); return { in: { IN: a }, out: { OUT: a } }; },
    },
    {
      id: "doubled", name: ["DOUBLED", "THREAD"], after: 1, grid: "...X........", in: [{ name: "IN", col: 1 }], out: [{ name: "OUT", col: 1 }],
      goal: ["TAKE A NUMBER FROM IN", "LEAVE TWICE THAT IN OUT"], tip: ["HAND HOLDS ONE NUMBER", "PLUS HAND ADDS IT TO ITSELF"],
      make: (r) => { const a = many(39, () => r(10, 99)); return { in: { IN: a }, out: { OUT: a.map((v) => v * 2) } }; },
      note: ["3 NOVEMBER 1968. THE DAY SHIFT SAYS THAT THIS LOOM IS", "OLD AND TIRED. I SAY IT IS BORED. TWO NODES CUT SINCE", "MONDAY, AND NOBODY KNOWS HOW TO MEND THEM.", "", "I WRITE THIS IN A BROKEN NODE BECAUSE NOBODY OPENS", "THE MENDING BOOK ANY MORE.", "", "QUIMA ROCA, NIGHTS"],
    },
    {
      id: "two-into-one", name: ["TWO INTO", "ONE"], after: 1, grid: "............", in: [{ name: "IN.A", col: 1 }, { name: "IN.B", col: 2 }], out: [{ name: "OUT", col: 1 }],
      goal: ["TAKE ONE FROM IN.A, ONE FROM IN.B", "LEAVE THEIR SUM IN OUT"], tip: ["A NODE CAN ALSO PASS LEFT AND", "RIGHT, IF SOMEONE TAKES IT THERE"],
      make: (r) => { const a = many(39, () => r(10, 99)), b = many(39, () => r(10, 99)); return { in: { "IN.A": a, "IN.B": b }, out: { OUT: a.map((v, i) => v + b[i]) } }; },
    },
    {
      id: "long-and-short", name: ["LONG AND", "SHORT"], after: 2, grid: "....X.......", in: [{ name: "IN.A", col: 1 }, { name: "IN.B", col: 2 }], out: [{ name: "OUT.L", col: 1 }, { name: "OUT.S", col: 2 }],
      goal: ["LEAVE IN.A LESS IN.B IN OUT.L", "LEAVE IN.B LESS IN.A IN OUT.S"], tip: ["FLIP TURNS 7 INTO -7"],
      make: (r) => { const a = many(39, () => r(10, 99)), b = many(39, () => r(10, 99)); return { in: { "IN.A": a, "IN.B": b }, out: { "OUT.L": a.map((v, i) => v - b[i]), "OUT.S": a.map((v, i) => b[i] - v) } }; },
      note: ["9 NOVEMBER. 0310 HOURS. I STOPPED THE LOOM TO CHANGE", "A SPOOL. WHEN I CAME BACK IT WAS WEAVING.", "", "NO CARD IN IT. MAYBE FOUR FINGERS OF CLOTH, GREY ON", "GREY. IT LOOKED LIKE A CORNER OF SOMETHING.", "", "I CUT IT OFF AND PUT IT IN MY BAG.   Q. R."],
    },
    {
      id: "above-below", name: ["ABOVE", "OR BELOW"], after: 2, grid: "............", in: [{ name: "IN", col: 1 }], out: [{ name: "OUT", col: 1 }],
      goal: ["OVER ZERO: LEAVE 1 IN OUT", "UNDER ZERO: LEAVE -1", "ZERO: LEAVE 0"], tip: ["IFP TOP GOES TO THE LINE TOP: IF", "HAND IS OVER 0. IFM: UNDER 0"],
      make: (r) => { const a = many(39, () => (r(0, 3) ? r(-30, 30) : 0)); return { in: { IN: a }, out: { OUT: a.map(Math.sign) } }; },
    },
    {
      id: "wide-one", name: ["THE WIDE", "ONE"], after: 3, grid: "...X....X...", in: [{ name: "IN.A", col: 1 }, { name: "IN.B", col: 2 }], out: [{ name: "OUT.S", col: 1 }, { name: "OUT.L", col: 2 }],
      goal: ["TAKE ONE FROM IN.A, ONE FROM IN.B", "THE SMALLER GOES TO OUT.S", "THE LARGER GOES TO OUT.L"], tip: ["KEEP COPIES HAND ON THE SHELF", "TRADE SWAPS HAND AND SHELF"],
      make: (r) => { const a = many(39, () => r(10, 99)), b = many(39, () => r(10, 99)); return { in: { "IN.A": a, "IN.B": b }, out: { "OUT.S": a.map((v, i) => Math.min(v, b[i])), "OUT.L": a.map((v, i) => Math.max(v, b[i])) } }; },
      note: ["16 NOVEMBER. FOUR NIGHTS, FOUR PIECES. ALWAYS AT TEN", "PAST THREE. SEWN TOGETHER THEY MAKE A WING, OR A HAND.", "", "I ASKED MR. SALA IN THE OFFICE WHO ORDERED A CLOTH", "WITH A WING. HE SAID TO GET SOME SLEEP.   Q. R."],
    },
    {
      id: "count-knots", name: ["COUNT THE", "KNOTS"], after: 3, grid: "............", in: [{ name: "IN", col: 1 }], out: [{ name: "OUT", col: 1 }],
      goal: ["EACH ROW OF KNOTS ENDS WITH A 0", "LEAVE HOW MANY KNOTS THERE ARE", "IN EACH ROW, WITHOUT THE 0"], tip: ["COUNT ON THE SHELF WITH TRADE"],
      make: (r) => { const a = runs(r, 6); return { in: { IN: a.flat() }, out: { OUT: a.map((s) => s.length - 1) } }; },
    },
    {
      id: "cross-stitch", name: ["CROSS", "STITCH"], after: 4, grid: "............", in: [{ name: "IN.X", col: 1 }, { name: "IN.Y", col: 2 }], out: [{ name: "CLOTH", col: 2, picture: true }], once: true,
      goal: ["MAKE A WHITE STITCH, COLOUR 3,", "AT EACH IN.X, IN.Y", "THE CLOTH READS: X, Y, COLOUR, -1"],
      make: (r) => { const a = [...stitches]; for (let i = a.length - 1; i > 0; i--) { const j = r(0, i); [a[i], a[j]] = [a[j], a[i]]; } return { in: { "IN.X": a.map((p) => p[0]), "IN.Y": a.map((p) => p[1]) } }; },
      paint: (x, y) => (BIRD[y][x] === "#" ? 3 : 0),
    },
    {
      id: "same-again", name: ["THE SAME", "AGAIN"], after: 5, grid: "X...........", in: [{ name: "IN", col: 2 }], out: [{ name: "OUT", col: 1 }],
      goal: ["LEAVE 1 IF THE NUMBER IS THE SAME", "AS THE ONE BEFORE IT, OR ELSE 0", "BEFORE THE FIRST COMES A 0"],
      make: (r) => { let v = 0; const a = many(39, () => (v = v && r(0, 2) === 0 ? v : r(1, 9))); return { in: { IN: a }, out: { OUT: a.map((x, i) => (x === (a[i - 1] ?? 0) ? 1 : 0)) } }; },
      note: ["2 DECEMBER. THE PIECES REPEAT NOW, BUT NEVER QUITE. ONE", "THREAD MOVES EACH NIGHT, AS IF IT WERE CORRECTING", "ITSELF.", "", "SO I LEFT IT A CARD WITH A QUESTION ON IT. I PUNCHED", "THE HOLES BY HAND: WHAT ARE YOU MAKING?   Q. R."],
    },
    {
      id: "back-to-front", name: ["BACK TO", "FRONT"], after: 6, grid: "......S.....", in: [{ name: "IN", col: 1 }], out: [{ name: "OUT", col: 1 }],
      goal: ["EACH ROW OF IN ENDS WITH A 0", "LEAVE EACH ROW BACK TO FRONT,", "AND THEN ITS 0"], tip: ["A SPOOL HOLDS 15 NUMBERS. THE LAST", "ONE ON IS THE FIRST ONE OFF"],
      make: (r) => { const a = runs(r, 6); return { in: { IN: a.flat() }, out: { OUT: a.flatMap((s) => [...s.slice(0, -1).reverse(), 0]) } }; },
    },
    {
      id: "stripes", name: ["STRIPES"], after: 6, grid: "..........X.", in: [], out: [{ name: "CLOTH", col: 1, picture: true }],
      goal: ["WEAVE THE CLOTH ON THE LEFT", "IT IS 30 WIDE AND 18 HIGH"], tip: ["X, Y, THEN ONE COLOUR AFTER", "ANOTHER, THEN -1"],
      paint: (x, y) => (y % 2 ? 0 : 3),
      note: ["3 DECEMBER. IT ANSWERED. NOT WITH WORDS: WITH STRIPES,", "WHITE AND BLACK, AND ONE STRIPE WIDER THAN THE REST.", "", "I COUNTED THEM ON THE TRAM. NINE. THERE ARE NINE OF US", "ON THE NIGHT SHIFT. THE WIDE ONE IS TERESINA, SHE IS", "EXPECTING.   Q. R."],
    },
    {
      id: "by-the-yard", name: ["BY THE", "YARD"], after: 7, grid: "............", in: [{ name: "IN.A", col: 1 }, { name: "IN.B", col: 2 }], out: [{ name: "OUT", col: 2 }],
      goal: ["LEAVE IN.A TIMES IN.B IN OUT"], tip: ["HOP 2 JUMPS TWO LINES DOWN, AND", "HOP LEFT ASKS THE LEFT HOW MANY"],
      make: (r) => { const a = many(39, () => r(0, 9)), b = many(39, () => r(0, 9)); return { in: { "IN.A": a, "IN.B": b }, out: { OUT: a.map((v, i) => v * b[i]) } }; },
    },
    {
      id: "twill", name: ["TWILL"], after: 8, grid: "....X.......", in: [], out: [{ name: "CLOTH", col: 1, picture: true }],
      goal: ["WEAVE THE CLOTH ON THE LEFT", "WHITE IS 3, DARK GREY IS 1", "EVERY ROW MOVES BY ONE THREAD"], tip: ["WHAT FALLS OUTSIDE IS NOT WOVEN"],
      paint: (x, y) => ((x + y) % 3 ? 1 : 3),
      note: ["20 DECEMBER. THEY COME FOR THE LOOM AFTER THE FEAST.", "MR. SALA SHOWED ME THE PAPER. SCRAP, BY WEIGHT.", "", "TONIGHT I LEFT ALL THE CARDS IN THE RACK AND ALL THE", "SPOOLS FULL. I TOLD IT TO TAKE ITS TIME.   Q. R."],
    },
    {
      id: "share-out", name: ["SHARE OUT"], after: 9, grid: "............", in: [{ name: "IN.A", col: 1 }, { name: "IN.B", col: 2 }], out: [{ name: "OUT.T", col: 1 }, { name: "OUT.R", col: 2 }],
      goal: ["SHARE IN.A OUT INTO PARTS OF IN.B", "OUT.T: HOW MANY WHOLE PARTS", "OUT.R: WHAT IS LEFT OVER"],
      make: (r) => { const a = many(39, () => r(1, 60)), b = many(39, () => r(2, 9)); return { in: { "IN.A": a, "IN.B": b }, out: { "OUT.T": a.map((v, i) => Math.floor(v / b[i])), "OUT.R": a.map((v, i) => v % b[i]) } }; },
    },
    {
      id: "free", name: ["FREE BENCH"], after: 0, free: true, grid: "..S......S..", in: [{ name: "KEYS", col: 1 }], out: [{ name: "CLOTH", col: 2, picture: true }],
      goal: ["NOTHING TO MEND. WEAVE WHAT YOU", "LIKE: X, Y, COLOURS 0 TO 4, -1", "THE KEYS COME IN AT THE TOP"],
      // An example to begin with: diagonal bands, five colours, two threads wide.
      pre: {
        5: "ROW: PASS 0, RIGHT\n PASS HAND, RIGHT\n PLUS 1\n PASS HAND, RIGHT\n GO ROW",
        6: " PASS LEFT, DOWN\n PASS LEFT, DOWN\n PASS LEFT, VOID\n PASS 36, HAND\nNEXT:\n PASS RIGHT, DOWN\n LESS 1\n IFP NEXT\n PASS -1, DOWN",
        7: " PASS 0, LEFT\n PASS 0, LEFT\n PASS 1, LEFT\n PASS 1, LEFT\n PASS 2, LEFT\n PASS 3, LEFT\n PASS 4, LEFT",
        10: " PASS UP, DOWN",
      },
    },
  ];
})();
const LAST_NOTE = ["THE LAST CARD IS MENDED, AND THE LOOM GOES ON BY ITSELF.", "WHAT COMES OUT IS ONE LONG CLOTH, GREY ON GREY: A BIRD", "WITH ITS WING OPEN, AND UNDER IT NINE STRIPES.", "", "IN THE HEM THERE IS A LINE OF SMALL STITCHES:", "", "FOR QUIMA, WHO ASKED."];
if (typeof module !== "undefined") module.exports = { CARDS, LAST_NOTE };
