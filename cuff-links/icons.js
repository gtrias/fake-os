/* FOOTPATH — every drawing, as plain descriptions [tag, attributes, …children] that app.js turns into SVG.
   All of it is the tribute's own: signs, things, people and the one who carries. */
"use strict";

const ICONS = (() => {
  /* Signs on a grid of 24, filled. */
  const sign = {
    load: "M3 13h8v8H3zM13 13h8v8h-8zM8 3h8v8H8z",
    errand: "M12 2l10 10-10 10L2 12zM12 6.5L6.5 12l5.5 5.5 5.5-5.5zM12 9.6l2.4 2.4-2.4 2.4L9.6 12z",
    cairn: "M12 3c2.4 0 4 1 4 2.4S14.4 8 12 8 8 6.800 8 5.400 9.600 3 12 3zM12 9c3.600 0 6 1.200 6 2.900S15.600 15 12 15s-6-1.300-6-3 2.400-3 6-3zM12 16c5 0 8.500 1.200 8.500 2.800S17 21.600 12 21.600s-8.500-1.200-8.500-2.800S7 16 12 16z",
    system: "M3 5h9v2H3zM18 5h3v2h-3zM13 3h4v6h-4zM3 11h3v2H3zM12 11h9v2h-9zM7 9h4v6H7zM3 17h8v2H3zM17 17h4v2h-4zM12 15h4v6h-4z",
    vase: "M9 2h6v2l-1 2.500c3.500 1.500 5.500 4 5.500 7.500 0 3-1.600 5.800-4 8h-7c-2.400-2.200-4-5-4-8 0-3.500 2-6 5.500-7.500L9 4z",
    breath: "M3 8h10a2.500 2.500 0 1 0-2.500-2.500H8.600A4.400 4.400 0 1 1 13 10H3zM3 11.500h14.500a3.700 3.700 0 1 1-3.700 3.700h1.900a1.800 1.800 0 1 0 1.800-1.800H3zM3 15h8.500a3 3 0 1 1-3 3h1.800a1.200 1.200 0 1 0 1.200-1.200H3z",
    sun: "M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM4.200 5.600l1.400-1.400 2.800 2.800L7 8.400zM15.600 17l1.400-1.400 2.800 2.800-1.400 1.400zM4.200 18.400L7 15.600 8.400 17l-2.800 2.800zM15.600 7l2.800-2.800 1.400 1.400L17 8.400z",
    weight: "M12 2a3.600 3.600 0 0 1 3.200 5.200H19L22 21H2L5 7.200h3.800A3.600 3.600 0 0 1 12 2zM12 4a1.600 1.600 0 1 0 0 3.200A1.600 1.600 0 0 0 12 4z",
    given: "M12 2c2 0 3.500.9 3.500 2.100S14 6.200 12 6.200 8.500 5.300 8.500 4.100 10 2 12 2zM12 7.200c2.800 0 4.800 1 4.800 2.400S14.800 12 12 12s-4.800-1-4.800-2.400 2-2.400 4.800-2.400zM2 15l5-1.500 5 2.500h4c1 0 1.500 1.500.500 2l-4.500 1 7-2.500c1.500-.500 2.600 1 1.500 2L13 22l-6-1.500L2 22z",
    house: "M12 3l10 8h-3v9h-5v-6h-4v6H5v-9H2z", bell: "M12 2c4 0 6 3 6 7v5l2.500 4h-17L6 14V9c0-4 2-7 6-7zM9.500 19.500h5a2.500 2.500 0 0 1-5 0z",
    tree: "M12 2c3.500 0 6 2.400 6 5.300 2 .800 3 2.200 3 4 0 2.900-2.500 4.700-5.500 4.700H13v6h-2v-6H8.500C5.500 16 3 14.200 3 11.300c0-1.800 1-3.200 3-4C6 4.400 8.500 2 12 2z", roof: "M12 3l11 16h-4.500L12 9.500 5.500 19H1zM12 13l5 7.500H7z",
    back: "M12 1.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM5 9h14v9H5zM8 19h3v4H8zM13 19h3v4h-3z", left: "M15 1.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM11 9h8v6h-2v8h-2.500v-7h-1v7H11zM2 11h7v8H2z", right: "M9 1.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM5 9h8v14h-2.500v-7h-1v7H7v-8H5zM15 11h7v8h-7z",
    hands: "M9 1.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM5 9h7l3 3h8v7h-8v-4h-2l-1-1v9H9.500v-6h-1v6H6v-8H5z", shelf: "M3 2h2v20H3zM19 2h2v20h-2zM5 10h14v2H5zM5 19h14v2H5zM7 4h5v6H7zM13 14h5v5h-5z",
    tick: "M4 12l3-3 4 4 8-9 3 3-11 12z", walk: "M14 1.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zM10 7.500l4 .500 2 4 4 1v2l-5-1-1.500-2.500-1 4L16 18v5h-2v-4l-4-3.500L8 23H6l2.500-10V11L6.500 13v3h-2v-4z",
    down: "M11 3h2v11l4-4 1.500 1.500L12 18l-6.500-6.500L7 10l4 4zM4 20h16v2H4z", frail: "M7 2h10l1 7c0 3-2 5-5 5.500V20h4v2H7v-2h4v-5.500C8 14 6 12 6 9zM12 4l-2 4 3 1.500-2 3.500 4-4.500-3-1.500 1.500-3z",
  };
  const icon = (name, cls = "i") => ["svg", { viewBox: "0 0 24 24", class: cls, "aria-hidden": "true" }, ["path", { d: sign[name], "fill-rule": "evenodd" }]];

  /* Things, in line, on a field of 120 × 80. */
  const art = {
    glass: "M20 66h80v8H20zM38 66c-8-10-8-18 0-24V14h14v28c8 6 8 14 0 24M68 66c-8-10-8-18 0-24V14h14v28c8 6 8 14 0 24M38 14c0-3 14-3 14 0s-14 3-14 0M68 14c0-3 14-3 14 0s-14 3-14 0M26 66l6-8M94 66l-6-8M56 66l4-7 4 7",
    slates: "M16 30l70-12 18 10v34L34 74 16 64zM16 30l18 10 70-12M34 40v34M24 26l62-10M30 22l54-9M46 48l44-7M46 58l30-5",
    letters: "M22 24h70v42H22zM22 24l35 24 35-24M30 24v-8h70v42h-8M22 66l26-24M92 66L66 42M14 44h86M57 20v46",
    wood: "M20 62c-6 0-6-14 0-14h70c6 0 6 14 0 14zM26 48c-6 0-6-14 0-14h62c6 0 6 14 0 14zM36 34c-6 0-6-14 0-14h42c6 0 6 14 0 14zM90 48c-5 0-5 14 0 14M88 34c-5 0-5 14 0 14M78 20c-5 0-5 14 0 14M42 16v50M66 16v50",
    hive: "M28 72h64M32 72V54h56v18M32 54V36h56v18M36 36V22h48v14M28 22h64l-6-8H34zM52 66h16v6H52zM30 54h60M30 36h60M56 45h8M56 29h8",
    sugar: "M40 72c-10-14-10-32 2-44l-6-12c8 4 16 4 24 0 8 4 16 4 24 0l-6 12c12 12 12 30 2 44zM42 28h36M48 44h24v14H48z",
    wax: "M22 40c0-8 34-8 34 0v24c0 8-34 8-34 0zM22 40c0 8 34 8 34 0M64 34c0-8 34-8 34 0v24c0 8-34 8-34 0zM64 34c0 8 34 8 34 0M22 50c0 8 34 8 34 0M64 44c0 8 34 8 34 0",
    screw: "M54 8h12v64H54zM30 12h60v8H30zM54 26l12 5M54 34l12 5M54 42l12 5M54 50l12 5M54 58l12 5M40 66h40v8H40z",
    clock: "M60 12a28 28 0 1 1 0 56 28 28 0 0 1 0-56zM60 20a20 20 0 1 1 0 40 20 20 0 0 1 0-40zM60 40l10-12M60 40l-6-4M44 40a6 6 0 1 0 .1 0M72 46a9 9 0 1 0 .1 0M20 72h80M34 62l-6 10M86 62l6 10",
    weights: "M26 26h24l6 46H20zM70 26h24l6 46H64zM34 26c-6-12 14-12 8 0M78 26c-6-12 14-12 8 0M24 44h28M68 44h28",
    oil: "M46 72V36l8-10V14h12v12l8 10v36zM52 14h16M46 46h28M46 62h28M60 50v8",
    blankets: "M18 58c-6-6-6-12 0-16h84c6 4 6 10 0 16zM22 42c-6-6-6-12 0-16h76c6 4 6 10 0 16zM102 42c-6 4-6 12 0 16M98 26c-6 4-6 12 0 16M40 26v32M46 26v32M18 58h84v8H18z",
    waders: "M38 8h44v26l-4 28 14 6v6H66l-2-32h-4l-4 32H28v-6l14-6-4-28zM38 14h44M44 8l6-4M76 8l-6-4M40 62h18M66 62h14",
    ladder: "M22 72l30-64h8L30 72zM56 72l24-50h8L64 72zM48 20h34M42 32h36M36 44h36M31 56h34M60 8l26 14",
    rope: "M60 16a26 24 0 1 1 0 48 26 24 0 0 1 0-48zM60 23a18 17 0 1 1 0 34 18 17 0 0 1 0-34zM60 30a11 10 0 1 1 0 20 11 10 0 0 1 0-20zM82 54c10 2 14 10 22 8M36 30l6 6M84 30l-6 6M60 64v-7",
  };
  const picture = (id, cls = "art") => ["svg", { viewBox: "0 0 120 80", class: cls, "aria-hidden": "true" }, ["path", { d: art[id] }]];

  /* People: a bust in a few blue planes. */
  function bust(p) {
    const hair = { short: "M66 54c-3-26 12-36 34-36s37 10 34 36l-6-14c-16-6-40-6-56 0z", bun: "M64 62c-4-30 12-42 36-42s40 12 36 42l-8-20c-18-8-38-8-56 0zM88 20a13 11 0 1 1 24 0z", curly: "M62 60c-10-8-6-22 4-26 0-12 14-18 24-14 8-8 24-6 28 4 14 0 20 14 14 24 4 6 2 10-2 14l-6-20c-18 4-36 0-50-6z", long: "M62 104c-6-30-8-86 38-86s44 56 38 86l-14 4c4-24 6-46-4-62-14 8-30 8-42 4-8 14-6 36-2 58z" }[p.hair];
    return ["svg", { viewBox: "0 0 200 150", class: "bust", "aria-hidden": "true", preserveAspectRatio: "xMidYMid slice" },
      ["rect", { width: 200, height: 150, fill: "#17304f" }], ["path", { d: "M0 92l60-26 50 12 90-36v108H0z", fill: "#234468" }], ["path", { d: "M130 0h70v60l-40 10z", fill: "#3b618d" }],
      ["path", { d: "M22 150c4-30 26-38 54-42h48c28 4 50 12 54 42z", fill: "#0f2138" }], ["path", { d: "M100 108l24 0c28 4 50 12 54 42h-78z", fill: "#0a1729" }], ["path", { d: "M84 94h32v22c-8 8-24 8-32 0z", fill: "#4a73a6" }],
      ["path", { d: "M70 56c0-22 12-32 30-32s30 10 30 32c0 28-14 50-30 50S70 84 70 56z", fill: "#86aad4" }], ["path", { d: "M100 24c18 0 30 10 30 32 0 28-14 50-30 50 8-20 10-56 0-82z", fill: "#5b82b4" }],
      ["path", { d: "M79 60h14v4H79zM107 60h14v4h-14z", fill: "#12253f" }], ["path", { d: "M77 54q8-5 17 0M106 54q8-5 17 0", fill: "none", stroke: "#1c3658", "stroke-width": 3 }], ["path", { d: "M100 62l-5 18h9", fill: "none", stroke: "#3c628f", "stroke-width": 2.5 }], ["path", { d: "M90 90q10 5 20 0", fill: "none", stroke: "#20406a", "stroke-width": 3 }],
      p.beard ? ["path", { d: "M70 68c2 30 16 42 30 42s28-12 30-42c-4 12-10 16-16 15-8-3-20-3-28 0-6 1-12-3-16-15zM92 91q8 4 16 0l-2-3H94z", fill: "#1d3556", "fill-rule": "evenodd" }] : null,
      ["path", { d: hair, fill: "#14283f" }], p.cap ? ["path", { d: "M64 46c0-26 14-36 36-36s36 10 36 36c-20-8-52-8-72 0z", fill: "#20415f" }] : null,
      p.glasses ? ["path", { d: "M75 56h20v14H75zM105 56h20v14h-20zM95 61h10", fill: "none", stroke: "#cfe6ff", "stroke-width": 2.4 }] : null];
  }

  /* The one who carries, from behind. `load` says where each thing is; `lean` tilts the back; `chosen` glows. */
  const SIZE = { S: [104, 50], M: [146, 74], L: [182, 104] };
  function crate(x, y, t, chosen, scale = 1) {
    const [w, h] = SIZE[t.size].map((v) => v * scale), band = t.tool ? "#4e6f7a" : t.frail ? "#c9a227" : "#6d5d33", skin = t.tool ? "#22363f" : "#5c5439";
    return ["g", { class: chosen ? "crate chosen" : "crate" },
      ["rect", { x: x - w / 2, y: y - h, width: w, height: h, rx: 5, fill: skin }], ["path", { d: `M${x - w / 2} ${y - h}h${w}l-9 -9h${18 - w}z`, fill: "#8a7d55", opacity: t.tool ? .35 : .9 }],
      ["rect", { x: x - w * .33, y: y - h, width: w * .1, height: h, fill: band }], ["rect", { x: x + w * .23, y: y - h, width: w * .1, height: h, fill: band }],
      ["rect", { x, y: y - h, width: w / 2, height: h, fill: "#000", opacity: .28 }], ["path", { d: `M${x - w / 2} ${y - h + 14}v-14h14M${x + w / 2 - 14} ${y - h}h14v14M${x + w / 2} ${y - 14}v14h-14M${x - w / 2 + 14} ${y}h-14v-14`, fill: "none", stroke: "#0b1216", "stroke-width": 4 }],
      ["rect", { x: x - w / 2, y: y - h, width: w, height: h, rx: 5, class: "edge" }], ["path", { d: art[Object.keys(TEXTS.things).find((k) => TEXTS.things[k] === t)], class: "stencil", transform: `translate(${x - h * .52} ${y - h * .86}) scale(${h * .0087})` }]];
  }
  function carrier(load, lean, chosen) {
    const T = TEXTS.things, back = [], sides = [], front = [];
    let y = 470;
    for (const id of load.back) { back.push(crate(200, y, T[id], id === chosen)); y -= SIZE[T[id].size][1] + 6; }
    for (const [side, x] of [["left", 78], ["right", 322]]) load[side].forEach((id, i) => sides.push(crate(x, 500 - i * 56, T[id], id === chosen, .86)));
    for (const id of load.hands) front.push(crate(200, 498, T[id], id === chosen, 1.62));
    return ["svg", { viewBox: "0 0 400 800", class: "carrier", "aria-hidden": "true" },
      ["defs", {}, ["linearGradient", { id: "coat", x1: 0, x2: 1 }, ["stop", { offset: 0, "stop-color": "#4f6a7c" }], ["stop", { offset: .45, "stop-color": "#2c4354" }], ["stop", { offset: 1, "stop-color": "#101c26" }]],
        ["linearGradient", { id: "leg", x1: 0, x2: 1 }, ["stop", { offset: 0, "stop-color": "#3a5163" }], ["stop", { offset: 1, "stop-color": "#0e1922" }]]],
      ["ellipse", { cx: 200, cy: 780, rx: 130, ry: 14, fill: "#000", opacity: .4 }],
      ["g", { transform: `rotate(${(lean * .5).toFixed(2)} 200 760)` },
        ...front,
        ["path", { d: "M140 470h58l-4 150-8 130h-46l-6-130z", fill: "url(#leg)" }], ["path", { d: "M202 470h58l6 150-6 130h-46l-8-130z", fill: "url(#leg)" }],
        ["path", { d: "M136 736h54v36h-60q-4-20 6-36zM210 736h54q10 16 6 36h-60z", fill: "#0c1318" }], ["path", { d: "M138 610h50v14h-50zM212 610h50v14h-50z", fill: "#a5762c" }],
        ["path", { d: "M112 288c16-18 44-26 88-26s72 8 88 26l10 110-14 92H116l-14-92z", fill: "url(#coat)" }],
        ["path", { d: "M112 290c-26 20-40 74-42 134l8 54 26-2 6-70 14-40zM288 290c26 20 40 74 42 134l-8 54-26-2-6-70-14-40z", fill: "url(#coat)" }], ["path", { d: "M76 474h30l-3 28H80zM294 474h30l-4 28h-23z", fill: "#11181d" }], ["path", { d: "M74 440h33v10H74zM293 440h33v10h-33z", fill: "#50e6f0" }],
        ["path", { d: "M156 268c-6-40 8-84 44-84s50 44 44 84c-20 14-68 14-88 0z", fill: "url(#coat)" }], ["path", { d: "M166 262c-4-34 8-66 34-66s38 32 34 66", fill: "none", stroke: "#0d1922", "stroke-width": 4 }],
        ["path", { d: "M126 300h12v176h-12zM262 300h12v176h-12zM120 470h160v14H120z", fill: "#1a262d" }], ["path", { d: "M144 292l14-14v60h-14zM256 292l-14-14v60h14z", fill: "#b98d3a" }],
        ["g", { transform: `rotate(${(lean * .8).toFixed(2)} 200 470)` }, ...back], ...sides]];
  }

  /* The plover of the seal: one line that runs. */
  const plover = "M18 58c10-3 20-2 28 3 10-14 28-20 46-14 6-14 22-18 32-8 2 2 3 5 3 8l14 6-15 1c-3 10-10 16-18 20-14 12-36 12-50 2-12-2-26-8-40-18zM112 42h.1M74 78l-6 18M74 96H60M88 79l10 16M106 93l-8 2M58 63c10 8 26 10 40 2";

  return { sign, icon, picture, bust, carrier, plover, SIZE };
})();
if (typeof module !== "undefined") module.exports = ICONS;
