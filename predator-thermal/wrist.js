"use strict";
/* The counting box on the guest's wrist. Here is its plan and its signs; the metal is in layers/, made by bake/plates.js.
   Flat plan in px of the frame at 66.7 s, turned back by 29.5 degrees: window 1 starts at 0, 0. */
(function (root) {
  /* measured: pitch 197, windows 125 × 243, box 1027 × 535, angle 29.5 degrees */
  const PLAN = { angle: 29.5, pitch: 197, w: 125, h: 243, x0: -205, x1: 822, y0: -135, y1: 400 };

  /* Own signs, made of dots and arcs. ["dot", x, y, r] or ["arc", x, y, r, from, to] in degrees; in the order in which they light */
  const SIGNS = [
    [["dot", 62, 176, 9], ["arc", 62, 128, 32, 25, 155], ["arc", 62, 128, 48, 25, 80], ["arc", 62, 128, 48, 100, 155], ["dot", 62, 98, 7], ["dot", 62, 66, 7]],
    [["dot", 62, 122, 9], ["arc", 62, 122, 27, 100, 260], ["arc", 62, 122, 27, -80, 80], ["arc", 62, 122, 45, 200, 340], ["arc", 62, 122, 45, 20, 160], ["dot", 62, 52, 7]],
    [["arc", 62, 186, 40, 215, 325], ["arc", 62, 158, 40, 215, 325], ["arc", 62, 130, 40, 215, 325], ["dot", 36, 72, 7], ["dot", 62, 60, 9], ["dot", 88, 72, 7]],
    [["dot", 40, 188, 8], ["arc", 78, 160, 34, 95, 200], ["arc", 48, 112, 34, -85, 20], ["arc", 78, 96, 34, 160, 265], ["dot", 84, 52, 9], ["dot", 84, 124, 6]],
  ];
  const rad = Math.PI / 180, STROKE = 11;
  const path = ([kind, x, y, r, a, b]) => kind === "dot" ? `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0` : `M${(x + r * Math.cos(a * rad)).toFixed(1)} ${(y + r * Math.sin(a * rad)).toFixed(1)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${(x + r * Math.cos(b * rad)).toFixed(1)} ${(y + r * Math.sin(b * rad)).toFixed(1)}`;

  /* bake/plates.js renders the metal, the lid and the ground into layers/, in this plan. [file, x, y, width, height] */
  const LAYERS = { ground: ["ground.webp", -1100, -820, 2700, 1900], panel: ["panel.webp", -209, -139, 1035, 543], lid: ["lid.webp", -209, -139, 1035, 543], inside: ["inside.webp", -209, -139, 1035, 543] };
  const api = { PLAN, SIGNS, STROKE, path, LAYERS };
  if (typeof module === "object") module.exports = api; else root.WRIST = api;
})(typeof window === "object" ? window : globalThis);
