"use strict";
/* TURNKEY — measured data. Every number says where it comes from: frames in
   refs/tron-mcp/ (sources in docs/tron-mcp.md), the dossier, or (I), a
   working value of the tribute.
     blu10  bluscreens_10   the desk from above, 1100 px
     blu21  bluscreens_21   voice insert with the flow chart, 1100 px
     fg24   filmgrab_24     voice insert with the newspaper, 1280 px
     lp3    laughingplace_3 the desk from the visitor's side, 1087 px
     fs26, fs28             filmsite.org, 160 px
     hh, jy                 clips of the company terminal, 852 and 1920 px   Coordinates are those of a 1920x864 stage. Homographies are row-major 3x3
   matrices, plane -> stage. */
(function (root) {

  /* ---- 5x7 dot face, one hex pair per row, bit 4 on the left. The letters
     of the text blocks of blu21 and fg24 were checked against it; J, K, Q,
     X, Z, digits and most signs are not in them (I). The terminal uses the same face: every letter
     but K and X, 0 1 2 3 6 7 8 and . , : were laid over clips hh and jy and fit. ---- */
  const DOTS = {
    A: "040A11111F1111", B: "1E11111E11111E", C: "0E11101010110E", D: "1E11111111111E",
    E: "1F10101E10101F", F: "1F10101E101010", G: "0E11101311110E", H: "1111111F111111",
    I: "0E04040404040E", J: "0702020202120C", K: "11121418141211", L: "1010101010101F",
    M: "111B1515111111", N: "11111915131111", O: "0E11111111110E", P: "1E11111E101010",
    Q: "0E11111115120D", R: "1E11111E141211", S: "0E11100E01110E", T: "1F040404040404",
    U: "1111111111110E", V: "11111111110A04", W: "11111115151B11", X: "11110A040A1111",
    Y: "11110A04040404", Z: "1F01020408101F",
    0: "0E11111111110E", 1: "040C040404040E", 2: "0E11010608101F", 3: "0E11010601110E",
    4: "02060A121F0202", 5: "1F101E0101110E", 6: "0608101E11110E", 7: "1F010204080808",
    8: "0E11110E11110E", 9: "0E11110F01020C",
    ".": "00000000000004", ",": "00000000040408", "'": "04040800000000", ":": "00000400040000",
    ";": "00000400040408", "-": "0000000E000000", "+": "0004041F040400", "?": "0E110102040004",
    "!": "04040404040004", "/": "00010204081000", "%": "18190204081303", "(": "02040808080402",
    ")": "08040202020408", "=": "00001F001F0000", '"': "0A0A0A00000000", "×": "00110A040A1100",
    "÷": "0004001F000400",
  };

  /* ---- slanted segment face of the laser screen: a plain 14-segment
     alphabet (I). fs28 is too small to read the shape of each letter; it
     gives slant, heights and overall widths. Points of the cell are two
     letters: L C R across, T M B down. ---- */
  const S = {
    a: "LTRT", b: "RTRM", c: "RMRB", d: "LBRB", e: "LMLB", f: "LTLM", g: "LMRM",
    h: "LTCM", k: "RTCM", l: "CMLB", n: "CMRB", t: "CTCM", u: "CMCB", r: "GMRB",
    p: "RTDM", q: "DMCB", v: "LMCB", x: "LMRT", y: "LMRB", ".": "CMCM", o: "CPCP", w: "CQCQ",
  };
  const SEG_KEYS = {
    A: "abcefg", B: "abcdefg", C: "adef", D: "abcdef", E: "adefg", F: "aefg", G: "acdef",
    H: "bcefg", I: "tu", J: "bcde", K: "efxy", L: "def", M: "bcefhk", N: "bcefhn",
    O: "abcdef", P: "abefg", Q: "abcdefn", R: "abefgr", S: "acdfg", T: "atu", U: "bcdef",
    V: "fpvq", W: "bcefln", X: "hkln", Y: "hku", Z: "akld",
    0: "abcdef", 1: "tu", 2: "abdeg", 3: "abcdg", 4: "bcfg", 5: "acdfg", 6: "acdefg",
    7: "abc", 8: "abcdefg", 9: "abcdfg", ":": "ow", "·": ".",
  };
  const SEG = {};
  for (const c of Object.keys(SEG_KEYS)) SEG[c] = [...SEG_KEYS[c]].map((k) => S[k]);
  /* advance and width of a cell, in cap heights: a line the length of
     LOG DATA or MAG 10X in fs28 comes out about 6 % longer */
  const segCell = (c) => c === " " ? [0.42, 0]
    : "I1:·".includes(c) ? [0.44, 0]
    : "CEFL".includes(c) ? [0.8, 0.5]
    : "TVXY".includes(c) ? [0.74, 0.56] : [0.86, 0.56];

  /* ---- cameras ---- */
  const CAM = {
    /* blu10. Unit: width of the keyboard / 15; origin: its far left corner,
       seen from the chair. Built from two vanishing points: panel, keyboard,
       typed line and both long edges of the table agree within 0.2 units. */
    desk: [3.71188, -14.7448, 698.182, 1.58599, 4.37967, 548.596, -0.00552363, -0.00368727, 1],
    /* blu21, checked on fg24: x in dots, y in lines. Residual 1.7 px. */
    voice: [4.19482, -23.0329, 1006.23, 0.0037351, 23.375, 381.64, 1.31089e-5, -0.0237481, 1],
    /* narrow screens: straight from above, not a camera of the film (I) */
    flatKeys: [26.6, 0, 7, 0, 46, 340, 0, 0, 1],
    flatDoor: [20.6, 0, 10, 0, 26, 470, 0, 0, 1],
  };
  /* parts of the stage shown when the desk is seen closer (I) */
  const CLOSE = { keys: [590, 455, 640, 288], door: [478, 420, 640, 288] };

  /* ---- glass and metal rim, blu10: both long edges, the visitor's corner
     and its cut are measured; the far left mirrors them (I) ---- */
  const GLASS = [[-18.2, 14.9], [-34.4, 3.4], [-34.4, -24], [-18.2, -35.55], [51.3, -35.55], [67.5, -24], [67.5, 3.4], [51.3, 14.9]];
  const RIM = [[-20, 18.6], [-38.4, 5.2], [-38.4, -25.6], [-20, -38.4], [53, -38.4], [71.4, -25.6], [71.4, 5.2], [53, 18.6]];

  /* ---- keyboard, blu10: right half measured, left half under the hand of
     the actor and mirrored (I). Rows and columns fit within 0.1 units. The
     order of the letters is the usual one (I) ---- */
  const KEY = { px: 0.865, py: 0.535, x0: 2.415, y0: 1, w: 0.7, h: 0.45, offset: [0, 0.3, 0.6, 0.93] };
  const KEYBOARD = {
    outer: [[0, 0], [15, 0], [15, 3.62], [11.5, 3.62], [11.5, 4.58], [3.5, 4.58], [3.5, 3.62], [0, 3.62]],
    inner: [[0.66, 0.27], [14.34, 0.27], [14.34, 3.17], [11.03, 3.17], [11.03, 4.22], [3.97, 4.22], [3.97, 3.17], [0.66, 3.17]],
    space: [4.3, 3.13, 6.22, 0.58],
    rows: [[-1, '"1234567890-+×÷'], [0, "QWERTYUIOP%/"], [0, "ASDFGHJKL?!()"], [0, "ZXCVBNM.,:="]],
    /* wide keys at both ends: x, y, w, h, what they do (I) */
    wide: [[1.2, 1.31, 0.98, 0.45, "clear"], [1.2, 1.85, 1.24, 0.45, "back"], [1.2, 2.38, 1.55, 0.45, "shift"],
      [12.74, 1.31, 1.22, 0.45, "enter"], [12.55, 2.38, 1.4, 0.45, "enter"]],
  };
  /* the typed line of blu10: first cap top, dot pitch; line pitch (I) */
  const GLASS_TEXT = { x: 8.94, y: -8.9, dx: 0.1275, dy: 0.15, line: 1.65, wrap: 190 };

  /* ---- door panel, camera window and framed list, lp3 mapped with 1.7 px
     of error on the same plane. Inside the panel lp3 shows a green line and
     a red one, unreadable: words and sizes are own ---- */
  const DOOR = {
    outer: [-19.6, 0, 10.6, 4.5], inner: [-19.1, 0.42, 9.6, 3.66],
    yes: [-18.4, 0.95, 0.95, 0.95], no: [-18.4, 2.5, 0.95, 0.95],
    yesText: [-16.9, 0.99], noText: [-16.9, 2.54], dot: [0.137, 0.127],
    window: [0, -17.4, 19.4, 10.6],
    list: [20.6, -19, 15.3, 13],
  };

  /* ---- five-key panel, blu10, in fractions of its outline ---- */
  const PANEL = {
    at: [37.2, -1.9, 9.6, 6.1],
    inner: [0.06, 0.07, 0.88, 0.86],
    keys: [[0.11, 0.259, 0.122, 0.393], [0.266, 0.387, 0.133, 0.26], [0.434, 0.383, 0.135, 0.265],
      [0.604, 0.371, 0.131, 0.265], [0.769, 0.367, 0.13, 0.262], [0.104, 0.714, 0.126, 0.138]],
    plate: [0.486, 0.695, 0.417, 0.16], dot: [23.7, 12.3],
  };
  /* where the voice insert lies on the table: beside the typed line (I) */
  const ON_DESK = { text: [9, -9.3, 0.105, 1.35], picture: [-12, -15, 18, 11] };

  /* ---- pictures of the voice insert ---- */
  const X = (v) => Math.round(v * 1920 / 1100), Y = (v) => Math.round((v - 61.5) * 1920 / 1100);
  /* flow chart, traced on blu21 at 6x: x0, x1, y0, y1 */
  const FLOW = {
    boxes: [[231, 302, 163, 176], [156, 222, 178, 190], [242, 288, 179, 189], [311, 373, 175, 187], [44, 114, 198, 214],
      [227, 302, 194, 212], [116, 188, 217, 230], [220, 308, 216, 229], [340, 409, 214, 227], [23, 94, 248, 260],
      [109, 180, 247, 259], [189, 266, 247, 265], [295, 363, 245, 264], [394, 473, 243, 263], [15, 104, 271, 285],
      [110, 168, 270, 287], [181, 272, 269, 282], [388, 473, 268, 288], [285, 361, 299, 312], [88, 169, 309, 327],
      [282, 358, 320, 338], [21, 98, 348, 369], [119, 198, 347, 368], [247, 360, 363, 377], [382, 468, 362, 376],
      [15, 92, 378, 390], [114, 194, 377, 389], [261, 339, 385, 399], [9, 86, 402, 415], [109, 189, 402, 415],
      [2, 81, 425, 440], [104, 186, 425, 440], [301, 415, 417, 487], [185, 250, 497, 515]].map((b) => [X(b[0]), X(b[1]), Y(b[2]), Y(b[3])]),
    links: [[242, 184, 222, 184, 3], [288, 183, 311, 182, 3], [183, 190, 114, 206, 3], [186, 190, 227, 204, 3], [344, 187, 302, 203, 3],
      [68, 214, 61, 248, 5], [220, 223, 188, 223, 4], [308, 221, 340, 221, 3], [264, 176, 264, 179, 8], [242, 212, 242, 216, 7],
      [283, 212, 283, 216, 7], [138, 230, 66, 248, 3], [150, 230, 146, 247, 4], [166, 230, 232, 246, 3], [358, 227, 325, 245, 3],
      [363, 254, 394, 254, 3], [58, 260, 53, 271, 5], [72, 260, 133, 271, 3], [143, 259, 141, 270, 5], [231, 265, 231, 269, 6],
      [432, 263, 432, 268, 6], [324, 264, 320, 299, 5], [430, 288, 360, 306, 3], [58, 285, 126, 309, 3], [230, 282, 140, 309, 3],
      [138, 287, 292, 363, 5], [169, 316, 265, 363, 5], [88, 318, 20, 318, 3], [20, 318, 2, 384, 4], [2, 384, 15, 384, 3],
      [319, 312, 318, 320, 5], [316, 338, 313, 363, 7], [119, 356, 92, 356, 6], [247, 370, 198, 354, 6], [189, 407, 268, 377, 5],
      [360, 369, 382, 368, 6], [312, 377, 311, 385, 7], [310, 399, 352, 417, 6], [56, 369, 53, 378, 14], [158, 368, 155, 377, 14],
      [92, 384, 114, 384, 4], [50, 390, 47, 402, 14], [151, 389, 148, 402, 14], [86, 409, 109, 409, 5], [45, 415, 42, 425, 14],
      [146, 415, 144, 425, 14], [81, 432, 104, 432, 6], [142, 440, 208, 497, 8], [305, 447, 222, 497, 7]]
      .map((l) => [X(l[0]), Y(l[1]), X(l[2]), Y(l[3]), Math.round(l[4] * 1.75)]),
  };
  /* eleven red squares joined by bars: arrangement of fs26, unfolded to the
     chair's side; size, bars and order of appearance (I) */
  const SQUARES = {
    at: [[346, 561], [187, 562], [506, 555], [137, 469], [640, 560], [436, 457], [212, 378], [559, 462], [340, 331], [735, 456], [608, 365]],
    links: [[0, 1], [0, 2], [1, 3], [2, 4], [0, 5], [3, 6], [5, 7], [6, 8], [7, 9], [8, 10]],
  };
  const PAPER = [[106, 241], [956, 227], [953, 687], [0, 674]]; /* fg24 */
  const PHOTO = [40, 236, 760, 392];                            /* left 45 %, dossier; box (I) */

  /* ---- company terminal, clip hh (852 px wide, 30 fps): the whole picture
     of the clip, 1.84:1, 1 px there is 2.25 here. Its text stands on a grid
     of 40 columns, 6 x 8 dots each, seen from the left and a little bent by
     the tube. `x` and `y` turn a dot (u across, v down, in hundreds) into the
     stage: 1, u, v, u2, uv, v2. Fitted on three shots at once, on
     fourteen pieces of text; the shots lie up to 7 px of the clip apart.
     Rows and columns are those of the clip. ---- */
  const TERMINAL = {
    frame: [0, 0, 1920, 1043], near: [420, 80, 880, 720], /* near: narrow screens (I) */
    x: [458.66, 344.5, 12.9, 23.56, -19.34, -1.3], y: [117.66, 43.15, 471.73, -6.56, 10.04, 1.07],
    cell: 6, line: 8, indent: 9,
    reply: 2, withdrawn: { row: 1, col: 10, end: 9, cursor: 14 }, takeover: 1, /* first rows; the last one from clip jy */
    /* ms. letter: average of five typed lines in both clips, 156 to 187. After Enter the clip
       cuts away, so `sent` is (I). home: cursor alone; next: from the first
       line to the rest; rest: until the cursor is back; dark: clip jy */
    pace: { letter: 170, sent: 450, home: 470, next: 650, rest: 270, dark: 1040, read: 2400 },
    /* post, lower frame, housing under it, plate: px of the clip */
    post: [[22, 10], [26, 10], [49, 368], [51, 430], [45, 430], [37, 300]],
    band: [[46, 368], [852, 459], [852, 475], [362, 475], [85, 435], [48, 430]],
    lip: [[47, 369], [100, 374], [430, 412], [750, 449], [852, 460]],
    base: [[80, 436], [362, 475], [44, 475]], plate: [753, 328, 78, 26, 0.083],
  };

  /* ---- laser screen, fs28 enlarged 9.2 times: 1 px there is 9 here ---- */
  const LASER = {
    rows: [157, 240, 307.5, 375, 442.5, 510, 578, 645.5, 713], /* cap tops, pitch 67.5 */
    big: 56, small: 41, leftHead: 536, left: 472, rightHead: 1378, right: 1444,
    big1: 296, big2: 382, /* TARGET / LOCK ON: right column; heights agree with clip jy within 10 */
    ring: "M618 190Q780 175 962 175Q1144 175 1306 190Q1326 193 1329 214Q1345 330 1345 454Q1345 578 1330 700Q1327 721 1306 724" +
      "Q1144 742 962 742Q780 742 618 724Q597 721 594 700Q579 578 579 454Q579 330 595 214Q598 193 618 190Z",
    window: [579, 175, 766, 567],
  };

  root.TURNKEY_SHAPES = { DOTS, SEG, segCell, CAM, CLOSE, GLASS, RIM, KEY, KEYBOARD, DOOR, GLASS_TEXT, PANEL, ON_DESK,
    FLOW, SQUARES, PAPER, PHOTO, TERMINAL, LASER };
})(typeof window === "undefined" ? globalThis : window);
