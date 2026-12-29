"use strict";
/* Drawings: icons, the two old monitors, a portrait, and the painted map. All drawn for this tribute. */
const ART = (() => {
  const svg = (box, body, more = "") => `<svg viewBox="${box}" aria-hidden="true" ${more}>${body}</svg>`;
  const lines = {
    close: svg("0 0 12 12", '<path d="M2 2L10 10M10 2L2 10"/>'), plus: svg("0 0 12 12", '<path d="M6 2V10M2 6H10"/>'), hop: svg("0 0 12 12", '<path d="M2 9.500H5V3H10M8 1L10 3L8 5"/>'),
    /* A path that climbs in bends to a flag: the long way round. */
    detour: svg("0 0 52 52", '<path d="M5 47H38C44 47 44 39 38 39H17C11 39 11 31 17 31H32C37 31 37 24 32 24H27V5L41 10L27 15"/><path d="M5 43H36M19 35H34M19 27H30" class="thin"/>'),
    parts: svg("0 0 24 24", '<path d="M5 4H19V15H5ZM7.500 6.500H16.500V12.500H7.500ZM3 18H21V21H3ZM17 19.500H19"/>'), memory: svg("0 0 24 24", '<path d="M3.500 6H20.500V18H3.500ZM6 18V21M10 18V21M14 18V21M18 18V21M6.500 9H10.500V14H6.500ZM13.500 9H17.500V14H13.500Z"/>'),
    person: svg("0 0 24 24", '<path d="M8 8.500C8 5.500 9.500 4 12 4S16 5.500 16 8.500 14.500 13 12 13 8 11.500 8 8.500ZM3.500 21C4 16.500 7.500 15 12 15S20 16.500 20.500 21Z"/>'), money: svg("0 0 24 24", '<circle cx="12" cy="12" r="8.500"/><path d="M15.500 9C14 7 9 7 9 12S14 17 15.500 15M12 5.500V7.500M12 16.500V18.500"/>'),
    mail: svg("0 0 24 24", '<path d="M3 6H21V18H3ZM3 6L12 13.500L21 6M3 18L9.500 11.500M21 18L14.500 11.500"/>'), analyser: svg("0 0 24 24", '<path d="M3 3H9V8H3ZM15 16H21V21H15ZM12 9.500L15 12.500L12 15.500L9 12.500ZM6 8V12.500H9M15 12.500H18V16"/>'),
    letter: svg("0 0 24 24", '<path d="M3 6H21V18H3ZM3 6L12 13.500L21 6"/>'), errand: svg("0 0 24 24", '<path d="M8 3H19V21H5V6ZM8 3V6H5M8 9.500H16M8 12.500H16M8 15.500H13"/>'),
    speaker: svg("0 0 24 12", '<path d="M4 4H7L11 1.500V10.500L7 8H4ZM14 4L16 3M14 6H17M14 8L16 9"/>'),
    machine: svg("0 0 40 40", '<path d="M9 8H31V26H9ZM12 11H28V23H12ZM6 29H34V33H6Z"/>'),
    pause: svg("0 0 14 12", '<path d="M4 3V9M5 3V9M9 3V9M10 3V9"/>'), s1: svg("0 0 14 12", '<path d="M5 2L10 6L5 10Z" class="full"/>'), s3: svg("0 0 14 12", '<path d="M2 2L7 6L2 10ZM7 2L12 6L7 10Z" class="full"/>'), s8: svg("0 0 14 12", '<path d="M1 2L5 6L1 10ZM5 2L9 6L5 10ZM9 2L13 6L9 10Z" class="full"/>'),
  };
  const lock = (x, y, r, kind) => `<g transform="translate(${x} ${y})"><rect x="${-r}" y="${-r}" width="${2 * r}" height="${2 * r}" fill="#000"/><path d="M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z" fill="url(#gem)"/>${kind === "key" ? '<path class="cut" d="M-8 0A2.800 2.800 0 1 1-2.500 0A2.800 2.800 0 1 1-8 0M-2.500 0H7M4 0V3M7 0V3"/>' : kind === "sleep" ? '<path class="cut" d="M-6-3H-1L-6 4H-1M2-6H6L2-1H6"/>' : '<path class="cut" d="M-4 0H4V7H-4ZM-2.500 0V-4A2.500 2.500 0 0 1 2.500-4V0M0 2.500V4.500"/>'}</g>`;
  const defs = '<defs><linearGradient id="gem" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#1a2f9c"/><stop offset="1" stop-color="#5c8cf0"/></linearGradient></defs>';
  /* An old monitor, for the connection at the start. */
  const monitor = (x, y, mark) => `<g transform="translate(${x} ${y})" class="monitor"><path d="M0 0H48V34H0Z" fill="#0a1250"/><path d="M4 4H44V29H4Z" fill="#02031e"/><path d="M42 31.500H45M14 37H34V40H14ZM9 41H39L46 49H2ZM8 45.500H40" fill="none"/>${mark ? '<path class="mark" d="M12 24H30C34 24 34 20 30 20H20C17 20 17 16 20 16H27V8L34 10.500L27 13" />' : '<path class="mark" d="M12 12L18 16.500L12 21M20 21H28"/>'}</g>`;
  const portrait = svg("0 0 128 160", '<rect width="128" height="160" fill="#6d88c4"/><path d="M0 0H128V60C90 40 40 80 0 50Z" fill="#7e9ad4"/><path d="M8 160C10 128 34 120 64 120S118 128 120 160Z" fill="#e8ecf4"/><path d="M50 122L64 142L78 122V108H50Z" fill="#c99a7c"/><path d="M34 160L50 122L64 142L78 122L94 160Z" fill="#cfd8ea"/><path d="M30 74C26 30 44 18 66 18S104 34 98 78C98 96 92 104 88 106L40 106C34 102 30 92 30 74Z" fill="#8e8f98"/><path d="M40 66C40 44 50 38 64 38S88 46 88 66C88 94 78 112 64 112S40 94 40 66Z" fill="#dcb194"/><path d="M38 62C42 42 58 44 70 36C80 40 90 48 90 64C92 34 78 24 64 24S34 36 38 62Z" fill="#a5a6b0"/><g fill="none" stroke="#2b3148" stroke-width="2"><circle cx="53" cy="72" r="8.500"/><circle cx="75" cy="72" r="8.500"/><path d="M61.500 71H66.500M44.500 71L39 69M83.500 71L89 69"/></g><g fill="#2b2a30"><circle cx="53.500" cy="73" r="2.200"/><circle cx="75" cy="73" r="2.200"/></g><path d="M64 76L61.500 87H66M54 97C60 102 69 102 75 96M46 60C50 57 56 57 59 59M69 59C73 57 79 57 82 60" fill="none" stroke="#8a5a44" stroke-width="2" stroke-linecap="round"/>');

  /* The painted map: soft clouds on a dark sea, light land, no line around the coasts. Painted once at the size of the frame and stretched,
     which gives the same soft edge. */
  let painted;
  function paint() {
    if (painted) return painted; const W = 594, H = 315, hash = (x, y, s) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
    const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b; };
    const cloud = (x, y, s) => noise(x / 34, y / 30, s) * .55 + noise(x / 15, y / 14, s + 1) * .28 + noise(x / 7, y / 7, s + 2) * .17;
    const layer = (colour) => { const c = document.createElement("canvas"); c.width = W / 2; c.height = H / 2 | 0; const g = c.getContext("2d"), d = g.createImageData(c.width, c.height); for (let y = 0, k = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const q = colour(x, y); d.data[k++] = q[0]; d.data[k++] = q[1]; d.data[k++] = q[2]; d.data[k++] = 255; } g.putImageData(d, 0, 0); return c; };
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
    const sea = layer((x, y) => { const a = cloud(x, y, 3), b = cloud(x + 90, y, 9), edge = Math.max(0, 1 - Math.min(x, W / 2 - x, y * 1.4, (H / 2 - y) * 1.4) / 34); return mix(mix([1, 10, 88], [13, 42, 122], (a - .4) * 1.9), [52, 62, 142], (b - .62) * 1.6 + edge * (b - .3) * .8); });
    const land = layer((x, y) => mix(mix([72, 132, 214], [94, 158, 240], (cloud(x, y, 21) - .3) * 2.2), [82, 116, 196], (cloud(x, y, 33) - .6) * 2.4));
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.drawImage(sea, 0, 0, W, H); g.save(); g.clip(new Path2D(LAND)); g.drawImage(land, 0, 0, W, H); g.restore(); return painted = c;
  }
  function map(canvas) { const w = Math.round(canvas.clientWidth * devicePixelRatio), h = Math.round(canvas.clientHeight * devicePixelRatio); if (!w || canvas.width === w && canvas.height === h) return; canvas.width = w; canvas.height = h; const g = canvas.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(paint(), 0, 0, w, h); }
  return { ...lines, svg, lock, defs, monitor, portrait, map };
})();
