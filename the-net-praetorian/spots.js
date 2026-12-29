"use strict";
/* The picture that falls apart into spots: a page is cut into irregular cells, and every point takes the colour of the middle
   of its cell. Each stage is an SVG filter with a map, in which red and green say how far that middle is. The map has the pixels
   of the screen (k for each px of the page): a stretched map would draw thin wrong lines between the cells. */
const SPOTS = (() => {
  const SCALE = 64;   // px that a full channel moves
  const chance = (seed) => () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

  /* share: how much of the page has gone; it goes from the edges of things, in patches. */
  function map(w, h, k, size, share, seed) {
    const R = chance(seed), W = Math.round(w * k), H = Math.round(h * k), s = size * k, nx = Math.ceil(W / s) + 3, ny = Math.ceil(H / s) + 3, cells = [];
    const hills = Array.from({ length: 9 }, () => [R() * nx, R() * ny, (.12 + R() * .2) * nx]);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const near = Math.max(...hills.map(([x, y, r]) => 1 - Math.hypot(i - x, j - y) / r));
      cells.push([Math.min(W - 1, Math.max(0, Math.round((i - 1 + .1 + R() * .8) * s))), Math.min(H - 1, Math.max(0, Math.round((j - 1 + .1 + R() * .8) * s))), share >= 1 || .55 * near + .45 * R() > 1 - share * 1.25]);
    }
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d"), im = g.createImageData(W, H), d = new Uint32Array(im.data.buffer);
    const cx = Int32Array.from(cells, (q) => q[0]), cy = Int32Array.from(cells, (q) => q[1]), gone = Uint8Array.from(cells, (q) => q[2]), step = 255 / k / SCALE, column = Int32Array.from({ length: W }, (_, x) => Math.floor(x / s));
    for (let y = 0, p = 0; y < H; y++) {
      const top = Math.floor(y / s) * nx;
      for (let x = 0; x < W; x++, p++) {
        const from = top + column[x]; let best = 1e9, of = 0;
        for (let b = 0; b < 3; b++) for (let q = from + b * nx, end = q + 3; q < end; q++) { const u = cx[q] - x, v = cy[q] - y, e = u * u + v * v; if (e < best) { best = e; of = q; } }
        d[p] = gone[of] ? 0xff000000 | Math.round(127.5 + (cy[of] - y) * step) << 8 | Math.round(127.5 + (cx[of] - x) * step) : 0xff008080;
      }
    }
    g.putImageData(im, 0, 0);
    return c.toDataURL("image/png");
  }
  const filter = (id, w, h, k, size, share, seed) => `<filter id="${id}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB"><feImage href="${map(w, h, k, size, share, seed)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" style="image-rendering:pixelated" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${SCALE}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  /* From nearly whole to nothing that can be read. */
  const STAGES = [[7, .3], [8, .55], [9, .85], [11, 1], [17, 1], [26, 1]];
  return { filter, STAGES, make: (i, w, h, k) => filter(`spots${i}`, w, h, k, ...STAGES[i], 11 + (STAGES[i][1] < 1 ? 0 : i)) };
})();
if (typeof module === "object") module.exports = SPOTS;
