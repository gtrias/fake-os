/* Draws the four rooms of LATENT: a small path tracer with its own models. The page does not use this file, it shows the
   pictures in ../rooms/. Every room exists twice: NOW, empty, by moonlight, and THEN, furnished, with its lamps lit.
   The picture is a strip of a cylinder, 200 degrees wide, seen from the middle of the room at 1.5 m.
   Build and run: see pictures.py. Usage: rooms <room 0-3> <now|then> <width> <height> <samples> <threads> <out.pfm> */
#include <float.h>
#include <math.h>
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { float x, y, z; } V;
static inline V v(float x, float y, float z) { return (V){x, y, z}; }
static inline V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, float k) { return v(a.x * k, a.y * k, a.z * k); }
static inline V had(V a, V b) { return v(a.x * b.x, a.y * b.y, a.z * b.z); }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline V norm(V a) { return mul(a, 1 / sqrtf(dot(a, a) + 1e-20f)); }
static inline float mix(float a, float b, float t) { return a + (b - a) * t; }
static inline V vmix(V a, V b, float t) { return add(mul(a, 1 - t), mul(b, t)); }
static inline float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float sstep(float a, float b, float x) { x = clampf((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static inline float fract(float x) { return x - floorf(x); }

/* ---- noise ---- */
static float hash3(int x, int y, int z) { unsigned h = x * 374761393u + y * 668265263u + z * 1440662683u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffffff) / 16777216.f; }
static float noise(V p) {
  int x = floorf(p.x), y = floorf(p.y), z = floorf(p.z); float a = p.x - x, b = p.y - y, c = p.z - z;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
#define H(i, j, k) hash3(x + i, y + j, z + k)
  return mix(mix(mix(H(0, 0, 0), H(1, 0, 0), a), mix(H(0, 1, 0), H(1, 1, 0), a), b), mix(mix(H(0, 0, 1), H(1, 0, 1), a), mix(H(0, 1, 1), H(1, 1, 1), a), b), c);
}
static float fbm(V p) { return .5f * noise(p) + .27f * noise(mul(p, 2.03f)) + .15f * noise(mul(p, 4.1f)) + .08f * noise(mul(p, 8.3f)); }

/* ---- things ---- */
enum { BOX, CONE, BALL };
enum { FLAT, PLASTER, WOOD, BOARDS, PAPER, TILES, FLAGS, CHECK, BRICK, RUG, CLOTH, PICTURE, BOOKS, GLOW };
enum { NOW = 1, THEN = 2, BOTH = 3 };
typedef struct { int tex; V a, b; float s, shine, rough; } Mat;
typedef struct { int t, m; V c, u, w, n, h; float k; V lo, hi; } Obj; /* u, w, n: own axes; h: half size; k: top radius of a cone */
typedef struct { int quad; V p, u, w, c; float r; } Light;             /* a ball of light, or an opening to the sky */
static Obj O[3000]; static int nO, state; static Mat M[100]; static int nM; static Light L[12]; static int nL;
static V moon, moonc; static int dusk;

static int mat(int tex, float r, float g, float b, float r2, float g2, float b2, float s, float shine, float rough) { M[nM] = (Mat){tex, v(r, g, b), v(r2, g2, b2), s, shine, rough}; return nM++; }
static void put(Obj o) {
  V e = v(fabsf(o.u.x) * o.h.x + fabsf(o.w.x) * o.h.y + fabsf(o.n.x) * o.h.z, fabsf(o.u.y) * o.h.x + fabsf(o.w.y) * o.h.y + fabsf(o.n.y) * o.h.z, fabsf(o.u.z) * o.h.x + fabsf(o.w.z) * o.h.y + fabsf(o.n.z) * o.h.z);
  o.lo = sub(o.c, e); o.hi = add(o.c, e); O[nO++] = o;
}
static void rbox(int f, int m, float x, float y, float z, float hx, float hy, float hz, float yaw, float pitch, float roll) {
  if (!(f & state)) return;
  float a = cosf(yaw), b = sinf(yaw), c = cosf(pitch), d = sinf(pitch), e = cosf(roll), g = sinf(roll);
  V u = v(a, 0, -b), w = v(b * d, c, a * d), n = v(b * c, -d, a * c), u2 = add(mul(u, e), mul(w, g)), w2 = add(mul(w, e), mul(u, -g));
  put((Obj){BOX, m, v(x, y, z), u2, w2, n, v(hx, hy, hz)});
}
static void box(int f, int m, float x0, float y0, float z0, float x1, float y1, float z1) { rbox(f, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, fabsf(x1 - x0) / 2, fabsf(y1 - y0) / 2, fabsf(z1 - z0) / 2, 0, 0, 0); }
static void cone(int f, int m, float ax, float ay, float az, float bx, float by, float bz, float r1, float r2) {
  if (!(f & state)) return;
  V a = v(ax, ay, az), b = v(bx, by, bz), d = sub(b, a); float l = sqrtf(dot(d, d)); V w = mul(d, 1 / l), u = norm(cross(w, fabsf(w.y) > .9f ? v(1, 0, 0) : v(0, 1, 0))), n = cross(u, w); float r = fmaxf(r1, r2);
  put((Obj){CONE, m, mul(add(a, b), .5f), u, w, n, v(r, l / 2, r1), r2}); O[nO - 1].lo = sub(O[nO - 1].c, v(l / 2 + r, l / 2 + r, l / 2 + r)); O[nO - 1].hi = add(O[nO - 1].c, v(l / 2 + r, l / 2 + r, l / 2 + r));
}
static void rod(int f, int m, float ax, float ay, float az, float bx, float by, float bz, float r) { cone(f, m, ax, ay, az, bx, by, bz, r, r); }
static void ball(int f, int m, float x, float y, float z, float rx, float ry, float rz) { if (f & state) put((Obj){BALL, m, v(x, y, z), v(1, 0, 0), v(0, 1, 0), v(0, 0, 1), v(rx, ry, rz)}); }
static void lamp(int f, float x, float y, float z, float r, float cr, float cg, float cb) { if (f & state) L[nL++] = (Light){0, v(x, y, z), v(0, 0, 0), v(0, 0, 0), v(cr, cg, cb), r}; }
static void opening(V p, V u, V w) { L[nL++] = (Light){1, p, u, w, v(1, 1, 1), 0}; }

/* The sky over the harbour, with its lights. */
static V sky(V d) {
  float y = d.y; V c;
  if (dusk) c = y < 0 ? v(.30f, .24f, .24f) : vmix(v(1.5f, .80f, .38f), v(.36f, .42f, .62f), sstep(0, .5f, y));
  else c = y < 0 ? v(.05f, .09f, .15f) : vmix(v(.20f, .32f, .48f), v(.09f, .15f, .27f), sstep(0, .6f, y));
  if (fabsf(y) < .07f) { float a = atan2f(d.x, d.z) * 90, h = .5f + .5f * noise(v(a * .35f, 3, 1)); if (y > 0 && y < .05f * h) { c = dusk ? v(.10f, .08f, .10f) : v(.015f, .025f, .04f); if (hash3(floorf(a), floorf(y * 300), 5) > .985f) c = v(1.3f, .8f, .35f); } }
  return c;
}

/* ---- surfaces ---- */
static float sprig(float x, float y) { /* wallpaper: a leaf and a berry, turned in every other row */
  float row = floorf(y); x += .5f * fmodf(fabsf(row), 2); float fx = fract(x) - .5f, fy = fract(y) - .5f, f = 0, s = fmodf(fabsf(row), 2) ? 1 : -1; fx *= s;
  float st = fabsf(fx - .10f * sinf(fy * 5)); if (fabsf(fy) < .36f) f = 1 - sstep(.012f, .03f, st);
  for (int i = 0; i < 4; i++) { float cy = -.24f + i * .15f, sd = i & 1 ? 1 : -1, cx = .10f * sinf(cy * 5) + sd * .10f, a = .75f * sd, dx = fx - cx, dy = fy - cy - .02f, u = dx * cosf(a) + dy * sinf(a), w = -dx * sinf(a) + dy * cosf(a); f = fmaxf(f, 1 - sstep(.7f, 1, sqrtf(u * u / .0011f + w * w / .0075f))); }
  float bx = fx - .10f * sinf(1.9f), by = fy - .39f; f = fmaxf(f, 1 - sstep(.030f, .045f, sqrtf(bx * bx + by * by))); return f;
}
static float grain(V p, float s) { return fbm(v(p.x * 1.6f * s, p.y * 22 * s, p.z * 22 * s)); }
/* q: place in the thing's own axes, n: its own normal. Gives the colour, and a height for the relief. */
static V surface(const Mat *m, V q, V n, V p, V h, float *up) {
  float x, y; *up = 0; if (fabsf(n.y) > .7f) x = q.x, y = q.z; else if (fabsf(n.x) > .7f) x = q.z, y = q.y; else x = q.x, y = q.y;
  float s = m->s; V c = m->a; float d = fbm(mul(p, 3.1f));
  switch (m->tex) {
    case PLASTER: { float st = sstep(.46f, .7f, fbm(mul(p, 1.1f))) * .55f + sstep(.5f, .72f, d) * .35f, cr = fabsf(fbm(add(mul(p, 1.7f), v(9, 0, 0))) - .5f); c = vmix(m->a, m->b, st); if (!dusk) c = mul(c, 1 - .5f * (1 - sstep(.0015f, .006f, cr))); *up = .010f * fbm(mul(p, 26)) + .016f * d; break; }
    case WOOD: { V g = h.x >= h.y && h.x >= h.z ? q : h.y >= h.z ? v(q.y, q.x, q.z) : v(q.z, q.y, q.x); float t = grain(add(g, v(m->a.x * 40, 0, 0)), s); c = vmix(m->a, m->b, sstep(.3f, .7f, t)); *up = .0035f * t; break; }
    case BOARDS: { float w = .145f * s, k = floorf(x / w), f = x / w - k, t = grain(v(y + hash3(k, 1, 2) * 9, x, k * 3.1f), 1), e = fminf(f, 1 - f) * w; c = mul(vmix(m->a, m->b, sstep(.25f, .75f, t)), .72f + .5f * hash3(k, 7, 1)); c = mul(c, sstep(0, .006f, e) * .85f + .15f); *up = .003f * t + .006f * sstep(0, .010f, e); break; }
    case PAPER: { float f = sprig(x / (.19f * s), y / (.25f * s)), st = fract(x / (.38f * s)) < .02f || fract(x / (.38f * s) + .5f) < .02f; c = vmix(m->a, m->b, fmaxf(f, st * .6f)); float wet = sstep(.45f, .75f, fbm(add(mul(p, .9f), v(3, 1, 4)))); c = mul(c, 1 - (dusk ? .12f : .55f) * wet); *up = .006f * d + .0008f * f; break; }
    case TILES: { float w = .15f * s, fx = fract(x / w), fy = fract(y / w), e = fminf(fminf(fx, 1 - fx), fminf(fy, 1 - fy)) * w, k = hash3(floorf(x / w), floorf(y / w), 3); c = mul(m->a, .78f + .34f * k); if (!dusk) c = mul(c, 1 - .5f * sstep(.5f, .8f, d)); if (e < .004f) c = m->b; *up = .004f * sstep(0, .008f, e) + .0015f * k * fx; break; }
    case FLAGS: { float w = .52f * s, r = floorf(y / w), fx = fract(x / (w * 1.5f) + .43f * r), fy = fract(y / w), e = fminf(fminf(fx, 1 - fx) * 1.5f, fminf(fy, 1 - fy)) * w, k = hash3(floorf(x / (w * 1.5f) + .43f * r), r, 8); c = mul(vmix(m->a, m->b, fbm(mul(p, 5))), .7f + .5f * k); if (e < .008f) c = mul(c, .35f); *up = .006f * sstep(0, .02f, e) + .008f * d; break; }
    case CHECK: { float w = .16f * s, a = (x + y) / w * .7071f, b = (x - y) / w * .7071f; int k = ((int)floorf(a) + (int)floorf(b)) & 1; float fa = fract(a), fb = fract(b), e = fminf(fminf(fa, 1 - fa), fminf(fb, 1 - fb)) * w; c = mul(k ? m->a : m->b, .75f + .4f * d); if (e < .003f) c = v(.10f, .09f, .08f); *up = .002f * sstep(0, .006f, e); break; }
    case BRICK: { float r = floorf(y / .075f), fx = fract(x / .22f + .5f * r), fy = fract(y / .075f), e = fminf(fminf(fx, 1 - fx) * .22f, fminf(fy, 1 - fy) * .075f); c = mul(vmix(m->a, m->b, fbm(mul(p, 7))), .6f + .7f * hash3(floorf(x / .22f + .5f * r), r, 4)); if (e < .006f) c = v(.20f, .18f, .16f); *up = .008f * sstep(0, .010f, e) + .006f * d; break; }
    case RUG: { float ax = h.x - fabsf(q.x), az = h.z - fabsf(q.z), e = fminf(ax, az); float dm = fabsf(fract(q.x / .24f) - .5f) + fabsf(fract(q.z / .24f) - .5f); c = e < .05f ? m->b : e < .17f ? (fract((ax < az ? q.z : q.x) / .09f) < .5f ? m->a : v(.55f, .42f, .24f)) : dm < .22f ? v(.60f, .46f, .26f) : dm < .36f ? m->b : m->a; c = mul(c, .7f + .5f * fbm(mul(p, 30))); *up = .004f * noise(mul(p, 150)); break; }
    case CLOTH: { float t = .5f + .5f * sinf(x * 900) * sinf(y * 900); c = vmix(m->a, m->b, s > 1.5f ? (fract(x / .12f) < .5f) ^ (fract(y / .12f) < .5f) : sstep(.35f, .7f, d)); c = mul(c, .85f + .2f * t); *up = .02f * fbm(v(p.x * 5, p.y * 2, p.z * 5)); break; }
    case PICTURE: { float u = q.x / h.x, w = (fabsf(n.x) > .7f ? q.z / h.z : u), t = q.y / h.y; float k = s * 7, hill = .1f + .28f * (noise(v(w * 2.2f + k, k, 0)) - .5f), sea = -.25f; c = t > hill ? vmix(v(.78f, .66f, .46f), v(.42f, .52f, .58f), t) : t > sea ? v(.24f, .30f, .24f) : vmix(v(.20f, .32f, .38f), v(.55f, .55f, .48f), sstep(.55f, .7f, noise(v(w * 6, t * 40, k)))); float sx = w - .3f * sinf(k * 3), sy = t + .1f; if (sy > -.3f && sy < .5f && sx > 0 && sx < (.5f - sy) * .5f) c = v(.85f, .80f, .68f); break; }
    case BOOKS: { float w = .034f, k = floorf(x / w), g = hash3(k, floorf(q.y * 40 * 0), 2), f = fract(x / w); V set[5] = {v(.30f, .09f, .07f), v(.10f, .18f, .16f), v(.30f, .22f, .10f), v(.12f, .13f, .24f), v(.38f, .33f, .24f)}; c = set[(int)(g * 4.99f)]; float t = q.y / h.y; if (t > .55f + .4f * hash3(k, 9, 9)) c = v(.01f, .01f, .01f); else if (fabsf(t - .2f) < .05f) c = v(.6f, .5f, .28f); c = mul(c, .4f + .8f * sinf(f * 3.14f)); break; }
    default: c = mul(m->a, .86f + .28f * d); *up = .002f * d;
  }
  return c;
}

/* ---- rays ---- */
typedef struct { int l, r, a, n; V lo, hi; } Node; static Node N[6000]; static int nN, idx[3000];
static int cax; static int cmp(const void *a, const void *b) { V p = O[*(int *)a].c, q = O[*(int *)b].c; float d = cax == 0 ? p.x - q.x : cax == 1 ? p.y - q.y : p.z - q.z; return d < 0 ? -1 : d > 0; }
static int build(int a, int n) {
  int me = nN++; Node *k = &N[me]; k->lo = v(1e9f, 1e9f, 1e9f); k->hi = v(-1e9f, -1e9f, -1e9f); k->a = a; k->n = n; k->l = -1;
  for (int i = a; i < a + n; i++) { Obj *o = &O[idx[i]]; k->lo = v(fminf(k->lo.x, o->lo.x), fminf(k->lo.y, o->lo.y), fminf(k->lo.z, o->lo.z)); k->hi = v(fmaxf(k->hi.x, o->hi.x), fmaxf(k->hi.y, o->hi.y), fmaxf(k->hi.z, o->hi.z)); }
  if (n > 3) { V e = sub(k->hi, k->lo); cax = e.x > e.y && e.x > e.z ? 0 : e.y > e.z ? 1 : 2; qsort(idx + a, n, sizeof(int), cmp); int l = build(a, n / 2), r = build(a + n / 2, n - n / 2); N[me].l = l; N[me].r = r; }
  return me;
}
typedef struct { float t; int o; V q, n; } Hit;
static int hitobj(const Obj *o, V p, V d, float tmax, Hit *h) {
  V r = sub(p, o->c); r = v(dot(r, o->u), dot(r, o->w), dot(r, o->n)); V e = v(dot(d, o->u), dot(d, o->w), dot(d, o->n));
  if (o->t == BOX) {
    float t0 = -1e9f, t1 = 1e9f; int ax = 0; const float *R = &r.x, *E = &e.x, *HH = &o->h.x;
    for (int i = 0; i < 3; i++) { if (fabsf(E[i]) < 1e-9f) { if (fabsf(R[i]) > HH[i]) return 0; continue; } float a = (-HH[i] - R[i]) / E[i], b = (HH[i] - R[i]) / E[i]; if (a > b) { float s = a; a = b; b = s; } if (a > t0) t0 = a, ax = i; if (b < t1) t1 = b; }
    if (t0 > t1 || t0 < 1e-4f || t0 > tmax) return 0;
    h->t = t0; h->q = add(r, mul(e, t0)); h->n = v(0, 0, 0); (&h->n.x)[ax] = E[ax] > 0 ? -1 : 1; return 1;
  }
  if (o->t == BALL) {
    V a = v(r.x / o->h.x, r.y / o->h.y, r.z / o->h.z), b = v(e.x / o->h.x, e.y / o->h.y, e.z / o->h.z); float A = dot(b, b), B = dot(a, b), C = dot(a, a) - 1, D = B * B - A * C; if (D < 0) return 0;
    float t = (-B - sqrtf(D)) / A; if (t < 1e-4f || t > tmax) return 0; h->t = t; h->q = add(r, mul(e, t)); h->n = norm(v(h->q.x / (o->h.x * o->h.x), h->q.y / (o->h.y * o->h.y), h->q.z / (o->h.z * o->h.z))); return 1;
  }
  float l = o->h.y, r1 = o->h.z, r2 = o->k, m = (r2 - r1) / (2 * l), R0 = (r1 + r2) / 2, A = e.x * e.x + e.z * e.z - m * m * e.y * e.y, g = R0 + m * r.y, B = r.x * e.x + r.z * e.z - m * e.y * g, C = r.x * r.x + r.z * r.z - g * g, D = B * B - A * C, best = tmax; int ok = 0;
  if (D >= 0 && fabsf(A) > 1e-9f) { float s = sqrtf(D); for (int i = 0; i < 2; i++) { float t = (-B + (i ? s : -s)) / A; if (t > 1e-4f && t < best) { V q = add(r, mul(e, t)); if (fabsf(q.y) <= l && R0 + m * q.y >= 0) { best = t; h->q = q; float k = sqrtf(q.x * q.x + q.z * q.z) + 1e-9f; V n = norm(v(q.x / k, -m, q.z / k)); if (dot(n, e) > 0) n = mul(n, -1); h->n = n; ok = 1; } } } }
  if (fabsf(e.y) > 1e-9f) for (int i = 0; i < 2; i++) { float y = i ? l : -l, t = (y - r.y) / e.y, R = i ? r2 : r1; if (t > 1e-4f && t < best) { V q = add(r, mul(e, t)); if (q.x * q.x + q.z * q.z <= R * R) { best = t; h->q = q; h->n = v(0, e.y > 0 ? -1 : 1, 0); ok = 1; } } }
  h->t = best; return ok;
}
static int trace(V p, V d, float tmax, Hit *best, int any) {
  int st[48], n = 0, got = 0; st[n++] = 0; V i = v(1 / (fabsf(d.x) < 1e-9f ? 1e-9f : d.x), 1 / (fabsf(d.y) < 1e-9f ? 1e-9f : d.y), 1 / (fabsf(d.z) < 1e-9f ? 1e-9f : d.z)); best->t = tmax;
  while (n) {
    const Node *k = &N[st[--n]]; float a = (k->lo.x - p.x) * i.x, b = (k->hi.x - p.x) * i.x, c = (k->lo.y - p.y) * i.y, e = (k->hi.y - p.y) * i.y, f = (k->lo.z - p.z) * i.z, g = (k->hi.z - p.z) * i.z;
    float t0 = fmaxf(fmaxf(fminf(a, b), fminf(c, e)), fminf(f, g)), t1 = fminf(fminf(fmaxf(a, b), fmaxf(c, e)), fmaxf(f, g)); if (t0 > t1 || t1 < 0 || t0 > best->t) continue;
    if (k->l >= 0) { st[n++] = k->l; st[n++] = k->r; continue; }
    for (int j = k->a; j < k->a + k->n; j++) { Hit h; if (hitobj(&O[idx[j]], p, d, best->t, &h)) { *best = h; best->o = idx[j]; got = 1; if (any) return 1; } }
  }
  return got;
}

/* ---- light ---- */
typedef struct { unsigned long long s; } Rng;
static inline float rnd(Rng *r) { r->s ^= r->s << 13; r->s ^= r->s >> 7; r->s ^= r->s << 17; return (r->s >> 40) / 16777216.f; }
static V tosky(V n, Rng *r) { float a = 6.2831853f * rnd(r), z = 1 - 2 * rnd(r), s = sqrtf(fmaxf(0, 1 - z * z)); return norm(add(n, mul(v(s * cosf(a), s * sinf(a), z), .999f))); }
static V direct(V p, V n, V wo, float shine, float rough, V *spec, Rng *r, int one) {
  V sum = v(0, 0, 0); Hit h;
  int pick = one && nL ? (int)(rnd(r) * nL * .9999f) : -1; /* after the first bounce one lamp stands for all */
  for (int i = 0; i < nL; i++) {
    if (pick >= 0 && i != pick) continue;
    Light *l = &L[i]; V to, c; float dist, w;
    if (l->quad) { V q = add(l->p, add(mul(l->u, 2 * rnd(r) - 1), mul(l->w, 2 * rnd(r) - 1))); to = sub(q, p); dist = sqrtf(dot(to, to)); to = mul(to, 1 / dist); V m = cross(l->u, l->w); float A = sqrtf(dot(m, m)); w = 4 * A * fabsf(dot(m, to)) / A / (dist * dist) / 3.14159f; c = sky(to); dist = 1e4f; }
    else { float a = 6.2831853f * rnd(r), z = 1 - 2 * rnd(r), s = sqrtf(fmaxf(0, 1 - z * z)); V q = add(l->p, mul(v(s * cosf(a), s * sinf(a), z), l->r)); to = sub(q, p); dist = sqrtf(dot(to, to)); to = mul(to, 1 / dist); w = 1 / (dist * dist + .02f); c = l->c; dist -= .001f; }
    float k = dot(n, to); if (k <= 0) continue; if (trace(p, to, dist, &h, 1)) continue;
    if (pick >= 0) w *= nL;
    sum = add(sum, mul(c, w * k)); if (shine > 0) { float g = dot(norm(add(to, wo)), n); if (g > 0) *spec = add(*spec, mul(c, w * k * shine * powf(g, 2 / (rough * rough)) * .3f / (rough * rough))); }
  }
  if (moonc.x > 0) { V to = norm(add(moon, mul(v(rnd(r) - .5f, rnd(r) - .5f, rnd(r) - .5f), .022f))); float k = dot(n, to); if (k > 0 && !trace(p, to, 1e4f, &h, 1)) sum = add(sum, mul(moonc, k)); }
  return sum;
}
static V path(V p, V d, Rng *r, V *alb, V *nor, float *dep) {
  V sum = v(0, 0, 0), k = v(1, 1, 1); *alb = v(1, 1, 1); *nor = v(0, 0, 0); *dep = 30;
  for (int b = 0; b < 4; b++) {
    Hit h; int ok = trace(p, d, 1e4f, &h, 0);
    if (b == 0) for (int i = 0; i < nL; i++) if (!L[i].quad && L[i].c.x > 1) /* the weak ones only stand for the glow of a fire or a shade */ { V o = sub(p, L[i].p); float B = dot(o, d), D = B * B - dot(o, o) + L[i].r * L[i].r; if (D > 0 && -B - sqrtf(D) > 0 && (!ok || -B - sqrtf(D) < h.t)) return mul(L[i].c, .5f / (L[i].r * 14)); }
    if (!ok) { if (b == 0) sum = add(sum, had(k, sky(d))); break; }
    Obj *o = &O[h.o]; Mat *m = &M[o->m]; V n = h.n, q = h.q; V pw = add(p, mul(d, h.t)); float up;
    V loc = v(q.x, q.y, q.z); if (o->t == BOX && fabsf(o->u.x) > .999f && fabsf(o->w.y) > .999f) loc = add(loc, o->c); /* walls made of several pieces keep one pattern */
    if (m->tex == RUG || m->tex == PICTURE || m->tex == BOOKS) loc = q;
    V a = surface(m, loc, n, pw, o->h, &up); if (m->tex == GLOW) { if (b == 0) sum = add(sum, had(k, m->a)); else sum = add(sum, had(k, mul(m->a, .4f))); break; }
    V t = norm(cross(n, fabsf(n.y) > .9f ? v(1, 0, 0) : v(0, 1, 0))), s = cross(n, t); float e = .002f, u1 = up, u2 = up; if (b == 0) surface(m, add(loc, mul(t, e)), n, add(pw, add(mul(o->u, t.x * e), add(mul(o->w, t.y * e), mul(o->n, t.z * e)))), o->h, &u1); if (b == 0) surface(m, add(loc, mul(s, e)), n, add(pw, add(mul(o->u, s.x * e), add(mul(o->w, s.y * e), mul(o->n, s.z * e)))), o->h, &u2);
    float g1 = clampf((u1 - up) / e, -1.2f, 1.2f), g2 = clampf((u2 - up) / e, -1.2f, 1.2f); V nl = norm(sub(n, add(mul(t, g1), mul(s, g2))));
    V N0 = add(mul(o->u, n.x), add(mul(o->w, n.y), mul(o->n, n.z))), N1 = add(mul(o->u, nl.x), add(mul(o->w, nl.y), mul(o->n, nl.z))); if (dot(N0, d) > 0) N0 = mul(N0, -1), N1 = mul(N1, -1);
    if (b == 0) *alb = a, *nor = N1, *dep = h.t;
    p = add(pw, mul(N0, 2e-4f)); V sp = v(0, 0, 0), li = direct(p, N1, mul(d, -1), m->shine, m->rough, &sp, r, b > 0); sum = add(sum, had(k, add(had(a, li), sp)));
    if (m->shine > 0 && rnd(r) < m->shine) { V rf = sub(d, mul(N1, 2 * dot(d, N1))); d = norm(add(rf, mul(tosky(N1, r), m->rough))); if (dot(d, N0) <= 0) break; }
    else { d = tosky(N1, r); if (dot(d, N0) <= 0) break; k = had(k, a); }
  }
  float mx = fmaxf(sum.x, fmaxf(sum.y, sum.z)); if (mx > 12) sum = mul(sum, 12 / mx); return sum;
}

/* ---- the house ---- */
static int plaster, ceilm, wood, dark, white, iron, brass, glass, steel, cloth, paper, stone;
static void wallz(int m, float z, float t, float x0, float x1, float y1, float a, float b, float c, float d) { box(BOTH, m, x0, 0, z, a, y1, z + t); box(BOTH, m, b, 0, z, x1, y1, z + t); if (c > 0) box(BOTH, m, a, 0, z, b, c, z + t); if (d < y1) box(BOTH, m, a, d, z, b, y1, z + t); }
static void wallx(int m, float x, float t, float z0, float z1, float y1, float a, float b, float c, float d) { box(BOTH, m, x, 0, z0, x + t, y1, a); box(BOTH, m, x, 0, b, x + t, y1, z1); if (c > 0) box(BOTH, m, x, 0, a, x + t, c, b); if (d < y1) box(BOTH, m, x, d, a, x + t, y1, b); }
static void sashz(int m, float z, float a, float b, float c, float d, int nx, int ny) { float w = .035f; box(BOTH, m, a, c, z, a + w, d, z + .05f); box(BOTH, m, b - w, c, z, b, d, z + .05f); box(BOTH, m, a, c, z, b, c + w, z + .05f); box(BOTH, m, a, d - w, z, b, d, z + .05f); for (int i = 1; i < nx; i++) { float x = a + (b - a) * i / nx; box(BOTH, m, x - .011f, c, z + .01f, x + .011f, d, z + .04f); } for (int i = 1; i < ny; i++) { float y = c + (d - c) * i / ny; box(BOTH, m, a, y - .011f, z + .01f, b, y + .011f, z + .04f); } opening(v((a + b) / 2, (c + d) / 2, z + .02f), v((b - a) / 2, 0, 0), v(0, (d - c) / 2, 0)); }
static void sashx(int m, float x, float a, float b, float c, float d, int nz, int ny) { float w = .035f; box(BOTH, m, x, c, a, x + .05f, d, a + w); box(BOTH, m, x, c, b - w, x + .05f, d, b); box(BOTH, m, x, c, a, x + .05f, c + w, b); box(BOTH, m, x, d - w, a, x + .05f, d, b); for (int i = 1; i < nz; i++) { float z = a + (b - a) * i / nz; box(BOTH, m, x + .01f, c, z - .011f, x + .04f, d, z + .011f); } for (int i = 1; i < ny; i++) { float y = c + (d - c) * i / ny; box(BOTH, m, x + .01f, y - .011f, a, x + .04f, y + .011f, b); } opening(v(x + .02f, (c + d) / 2, (a + b) / 2), v(0, 0, (b - a) / 2), v(0, (d - c) / 2, 0)); }
static void casez(int f, int m, float z, float a, float b, float c, float d, float w) { box(f, m, a - w, c, z - .025f, a, d + w, z); box(f, m, b, c, z - .025f, b + w, d + w, z); box(f, m, a, d, z - .025f, b, d + w, z); }
static void casex(int f, int m, float x, float s, float a, float b, float c, float d, float w) { box(f, m, x, c, a - w, x + s, d + w, a); box(f, m, x, c, b, x + s, d + w, b + w); box(f, m, x, d, a, x + s, d + w, b); }
static void doorx(int m, float x, float s, float a, float b, float h) { box(BOTH, m, x, 0, a, x + s * .02f, h, b); float w = (b - a) / 2; for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) { float y0 = .12f + j * .66f, z0 = a + .09f + i * (w - .02f); box(BOTH, m, x + s * .02f, y0, z0, x + s * .028f, y0 + .54f, z0 + w - .16f); box(BOTH, m, x + s * .02f, y0 + .05f, z0 + .05f, x + s * .036f, y0 + .49f, z0 + w - .21f); } casex(BOTH, m, x, s * .05f, a, b, 0, h, .10f); ball(BOTH, brass, x + s * .08f, 1.02f, b - .07f, .03f, .03f, .03f); }
static void chair(int f, int m, float x, float z, float yaw) { float c = cosf(yaw), s = sinf(yaw);
#define AT(px, pz) x + (px) * c + (pz) * s, y, z - (px) * s + (pz) * c
  float y = 0; (void)y; for (int i = 0; i < 4; i++) { float px = i & 1 ? .18f : -.18f, pz = i & 2 ? .18f : -.18f, top = i & 2 ? .98f : .45f, X = x + px * c + pz * s, Z = z - px * s + pz * c; rod(f, m, X, 0, Z, X, top, Z, .017f); }
  rbox(f, m, x, .46f, z, .22f, .016f, .21f, yaw, 0, 0); for (int i = 0; i < 3; i++) rbox(f, m, x + .18f * s, .66f + .13f * i, z + .18f * c, .18f, .028f, .009f, yaw, 0, 0); for (int i = 0; i < 2; i++) rod(f, m, x - .18f * c, .2f + .06f * i, z + .18f * s, x + .18f * c, .2f + .06f * i, z - .18f * s, .01f); }

static void kitchen(void) {
  int flags = mat(FLAGS, .20f, .19f, .18f, .28f, .27f, .24f, 1, .04f, .4f), tiles = mat(TILES, .46f, .50f, .46f, .16f, .16f, .14f, 1, .10f, .16f), brick = mat(BRICK, .24f, .12f, .09f, .13f, .08f, .07f, 1, 0, 1), green = mat(WOOD, .10f, .17f, .15f, .14f, .21f, .18f, 1, .05f, .35f), blue = mat(FLAT, .55f, .60f, .66f, 0, 0, 0, 1, .15f, .15f), plate = mat(FLAT, .75f, .73f, .66f, 0, 0, 0, 1, .15f, .15f), check = mat(CLOTH, .60f, .16f, .13f, .72f, .68f, .60f, 2, 0, 1), bread = mat(WOOD, .42f, .24f, .10f, .52f, .32f, .14f, .4f, 0, 1), pale = mat(PLASTER, .52f, .50f, .43f, .42f, .40f, .35f, 1, 0, 1), ember = mat(GLOW, 2.6f, .9f, .22f, 0, 0, 0, 1, 0, 1);
  box(BOTH, flags, -2.7f, -.1f, -1.2f, 2.7f, 0, 3.5f); box(BOTH, ceilm, -2.7f, 2.7f, -1.2f, 2.7f, 2.8f, 3.5f); box(BOTH, plaster, -2.7f, 0, -1.3f, 2.7f, 2.7f, -1.2f);
  for (int i = 0; i < 4; i++) box(BOTH, dark, -2.7f, 2.52f, -.7f + i * 1.15f, 2.7f, 2.7f, -.55f + i * 1.15f);
  wallz(plaster, 3.3f, .3f, -2.7f, 2.7f, 2.7f, .45f, 1.75f, 1.12f, 2.24f); sashz(white, 3.42f, .45f, 1.75f, 1.12f, 2.24f, 4, 3); casez(BOTH, white, 3.3f, .45f, 1.75f, 1.12f, 2.24f, .09f); box(BOTH, white, .33f, 1.08f, 3.18f, 1.87f, 1.12f, 3.4f);
  box(BOTH, tiles, -.42f, .0f, 3.275f, .36f, 1.42f, 3.3f); box(BOTH, tiles, .36f, 0, 3.275f, 1.84f, 1.08f, 3.3f); box(BOTH, tiles, 1.84f, 0, 3.275f, 2.6f, 1.42f, 3.3f); box(BOTH, white, 1.84f, 1.42f, 3.26f, 2.6f, 1.46f, 3.3f); box(BOTH, white, -.42f, 1.42f, 3.26f, .36f, 1.46f, 3.3f);
  /* sink */ box(BOTH, stone, .3f, .80f, 2.72f, 2.2f, .86f, 3.28f); box(BOTH, white, .7f, .58f, 2.70f, 1.45f, .885f, 2.75f); box(BOTH, white, .7f, .84f, 2.72f, .74f, .885f, 3.2f); box(BOTH, white, 1.41f, .84f, 2.72f, 1.45f, .885f, 3.2f); box(BOTH, green, .34f, 0, 2.78f, .68f, .80f, 3.26f); box(BOTH, green, 1.48f, 0, 2.78f, 2.18f, .80f, 3.26f); for (int i = 0; i < 2; i++) { box(BOTH, green, 1.52f + i * .33f, .10f, 2.76f, 1.80f + i * .33f, .72f, 2.78f); ball(BOTH, brass, 1.76f + i * .10f, .44f, 2.745f, .015f, .015f, .015f); } rod(BOTH, brass, 1.07f, 1.0f, 3.27f, 1.07f, 1.0f, 3.08f, .014f); rod(BOTH, brass, 1.07f, 1.0f, 3.08f, 1.07f, .95f, 3.08f, .013f); rod(BOTH, brass, 1.02f, 1.05f, 3.2f, 1.12f, 1.05f, 3.2f, .008f);
  /* range in its alcove */ box(BOTH, plaster, -2.35f, 0, 2.75f, -2.05f, 2.7f, 3.3f); box(BOTH, plaster, -.62f, 0, 2.75f, -.36f, 2.7f, 3.3f); box(BOTH, plaster, -2.05f, 1.72f, 2.75f, -.62f, 2.7f, 3.3f); box(BOTH, brick, -2.05f, 0, 3.24f, -.62f, 1.72f, 3.3f); box(BOTH, brick, -2.06f, 0, 2.77f, -2.04f, 1.72f, 3.3f); box(BOTH, brick, -.63f, 0, 2.77f, -.61f, 1.72f, 3.3f); box(BOTH, dark, -2.45f, 1.74f, 2.60f, -.26f, 1.80f, 2.78f); for (int i = 0; i < 3; i++) box(BOTH, dark, -2.3f + i * .92f, 1.60f, 2.66f, -2.24f + i * .92f, 1.74f, 2.76f);
  box(BOTH, iron, -1.95f, .06f, 2.72f, -.72f, .88f, 3.24f); box(BOTH, iron, -2.0f, .88f, 2.66f, -.68f, .93f, 3.24f); box(BOTH, iron, -1.9f, .40f, 2.70f, -1.52f, .80f, 2.73f); box(BOTH, iron, -1.12f, .34f, 2.70f, -.78f, .80f, 2.73f); box(BOTH, iron, -1.12f, .12f, 2.70f, -.78f, .30f, 2.73f); box(NOW, iron, -1.46f, .48f, 2.70f, -1.18f, .78f, 2.73f); box(THEN, ember, -1.44f, .50f, 2.705f, -1.20f, .66f, 2.72f); for (int i = 0; i < 5; i++) box(THEN, iron, -1.45f + i * .062f, .48f, 2.69f, -1.44f + i * .062f, .78f, 2.70f); rod(BOTH, steel, -1.98f, .84f, 2.62f, -.70f, .84f, 2.62f, .011f); rod(BOTH, steel, -1.86f, .62f, 2.67f, -1.56f, .62f, 2.67f, .009f); rod(BOTH, steel, -1.08f, .60f, 2.67f, -.82f, .60f, 2.67f, .009f); for (int i = 0; i < 3; i++) cone(BOTH, iron, -1.7f + i * .38f, .93f, 2.93f, -1.7f + i * .38f, .94f, 2.93f, .13f, .13f); rod(BOTH, iron, -1.33f, .93f, 3.13f, -1.33f, 1.75f, 3.13f, .07f);
  /* left: door */ box(BOTH, plaster, -2.7f, 0, -1.2f, -2.6f, 2.7f, 3.5f); doorx(green, -2.6f, 1, .75f, 1.6f, 2.0f); box(BOTH, tiles, -2.6f, 0, -1.2f, -2.575f, 1.42f, .64f); box(BOTH, tiles, -2.6f, 0, 1.72f, -2.575f, 1.42f, 2.75f); box(BOTH, white, -2.6f, 1.42f, 1.72f, -2.56f, 1.46f, 2.75f); box(BOTH, dark, -2.6f, 1.72f, 1.9f, -2.57f, 1.78f, 2.7f); for (int i = 0; i < 5; i++) rod(BOTH, iron, -2.57f, 1.74f, 1.98f + i * .16f, -2.51f, 1.72f, 1.98f + i * .16f, .008f); for (int i = 0; i < 4; i++) { cone(THEN, brass, -2.535f, 1.52f - .03f * (i & 1), 1.98f + i * .16f, -2.50f, 1.52f - .03f * (i & 1), 1.98f + i * .16f, .05f + .012f * i, .06f + .012f * i); rod(THEN, iron, -2.52f, 1.74f, 1.98f + i * .16f, -2.52f, 1.56f, 1.98f + i * .16f, .007f); }
  /* right: where the dresser stood, and the dresser */ box(BOTH, plaster, 2.6f, 0, -1.2f, 2.7f, 2.7f, 3.5f); box(NOW, pale, 2.594f, 0, .35f, 2.6f, 2.12f, 1.95f); for (int i = 0; i < 3; i++) box(NOW, pale, 2.592f, .9f + i * .38f, .35f, 2.6f, .93f + i * .38f, 1.95f);
  box(THEN, green, 2.1f, 0, .35f, 2.6f, .86f, 1.95f); box(THEN, wood, 2.06f, .86f, .32f, 2.6f, .90f, 1.98f); box(THEN, green, 2.56f, .9f, .35f, 2.6f, 2.12f, 1.95f); box(THEN, green, 2.3f, .9f, .35f, 2.6f, 2.12f, .39f); box(THEN, green, 2.3f, .9f, 1.91f, 2.6f, 2.12f, 1.95f); box(THEN, green, 2.24f, 2.1f, .30f, 2.6f, 2.17f, 2.0f); for (int s = 0; s < 3; s++) { float y = 1.22f + s * .34f; if (s < 2) box(THEN, green, 2.34f, y + .3f, .39f, 2.58f, y + .32f, 1.91f); for (int i = 0; i < 6; i++) { float z = .52f + i * .25f, y0 = (s ? 1.22f + (s - 1) * .34f + .32f : .90f); if (s < 2 || 1) cone(THEN, (i + s) & 1 ? blue : plate, 2.52f, y0 + .125f, z, 2.545f, y0 + .13f, z, .11f, .075f); if (s == 1) cone(THEN, plate, 2.40f, y0, z + .1f, 2.40f, y0 + .07f, z + .1f, .028f, .038f); } } for (int i = 0; i < 3; i++) { box(THEN, green, 2.085f, .10f, .42f + i * .51f, 2.1f, .58f, .86f + i * .51f); box(THEN, green, 2.085f, .64f, .42f + i * .51f, 2.1f, .82f, .86f + i * .51f); ball(THEN, brass, 2.075f, .73f, .64f + i * .51f, .015f, .015f, .015f); }
  box(BOTH, tiles, 2.575f, 0, 1.98f, 2.6f, 1.42f, 3.3f); cone(BOTH, steel, 2.3f, 0, 2.35f, 2.3f, .28f, 2.35f, .12f, .15f); /* bucket */
  /* table */ box(THEN, wood, -.35f, .72f, 1.45f, 1.05f, .76f, 2.2f); box(THEN, check, -.38f, .761f, 1.42f, 1.08f, .766f, 2.23f); box(THEN, check, -.38f, .56f, 1.415f, 1.08f, .766f, 1.42f); for (int i = 0; i < 4; i++) rod(THEN, wood, i & 1 ? .98f : -.28f, 0, i & 2 ? 2.13f : 1.52f, i & 1 ? .98f : -.28f, .72f, i & 2 ? 2.13f : 1.52f, .03f); ball(THEN, bread, .15f, .83f, 1.85f, .17f, .075f, .09f); cone(THEN, blue, .68f, .766f, 1.9f, .68f, .86f, 1.9f, .07f, .13f); for (int i = 0; i < 3; i++) ball(THEN, mat(FLAT, .55f, .22f, .08f, 0, 0, 0, 1, .06f, .3f), .64f + .06f * i, .88f + .02f * (i & 1), 1.88f + .03f * i, .04f, .04f, .04f); cone(THEN, plate, -.12f, .766f, 1.65f, -.12f, .85f, 1.65f, .032f, .042f);
  chair(NOW, dark, 1.35f, 1.9f, 2.4f); chair(THEN, wood, -.78f, 1.95f, 1.45f); chair(THEN, wood, 1.42f, 1.75f, -1.7f);
  rod(BOTH, dark, .35f, 2.05f, 1.85f, .35f, 2.6f, 1.85f, .005f); cone(BOTH, green, .35f, 1.96f, 1.85f, .35f, 2.08f, 1.85f, .19f, .05f); lamp(THEN, .35f, 1.95f, 1.85f, .035f, 1.9f, 1.25f, .62f); lamp(THEN, -1.32f, .62f, 2.6f, .05f, .55f, .18f, .04f);
  for (int i = 0; i < 2; i++) for (int j = 0; j < 5; j++) rod(THEN, check, (i ? 1.66f : .40f) + j * .035f, 1.50f, 3.24f + .015f * (j & 1), (i ? 1.66f : .40f) + j * .035f, 2.32f, 3.24f + .015f * (j & 1), .02f);
  moon = norm(v(-.72f, .22f, .65f));
}

static void hall(void) {
  int tile = mat(CHECK, .34f, .30f, .24f, .07f, .065f, .07f, 1.25f, .08f, .15f), dado = mat(WOOD, .17f, .13f, .10f, .22f, .17f, .13f, 1, .06f, .3f), run = mat(CLOTH, .30f, .06f, .05f, .22f, .04f, .04f, 1, 0, 1), coat1 = mat(CLOTH, .08f, .13f, .20f, .05f, .09f, .15f, 1, 0, 1), coat2 = mat(CLOTH, .50f, .38f, .10f, .42f, .30f, .08f, 1, .04f, .4f), leaf = mat(FLAT, .10f, .20f, .08f, 0, 0, 0, 1, 0, 1), petal = mat(FLAT, .75f, .55f, .22f, 0, 0, 0, 1, 0, 1), mirror = mat(FLAT, .02f, .02f, .02f, 0, 0, 0, 1, .92f, .004f), door = mat(WOOD, .07f, .13f, .17f, .10f, .17f, .21f, 1, .08f, .25f), blue = mat(FLAT, .20f, .30f, .45f, 0, 0, 0, 1, .15f, .15f);
  box(BOTH, tile, -2.3f, -.1f, -1.2f, 2.4f, 0, 4.4f); box(BOTH, ceilm, -2.3f, 3.0f, -1.2f, 2.4f, 3.1f, 4.4f); box(BOTH, paper, -2.3f, 0, -1.3f, 2.4f, 3, -1.2f); box(BOTH, paper, 2.3f, 0, -1.2f, 2.4f, 3, 4.4f);
  /* front door with two panes and a light over it */
  wallz(paper, 4.2f, .22f, -2.3f, 2.3f, 3.0f, -.62f, .42f, 0, 2.62f); casez(BOTH, dado, 4.2f, -.62f, .42f, 0, 2.62f, .12f); box(BOTH, dado, -.62f, 2.08f, 4.2f, .42f, 2.18f, 4.36f); sashz(white, 4.3f, -.62f, .42f, 2.18f, 2.62f, 5, 1);
  box(BOTH, door, -.62f, 0, 4.28f, .42f, .95f, 4.33f); box(BOTH, door, -.62f, .95f, 4.28f, -.50f, 2.08f, 4.33f); box(BOTH, door, .30f, .95f, 4.28f, .42f, 2.08f, 4.33f); box(BOTH, door, -.155f, .95f, 4.28f, -.045f, 2.08f, 4.33f); box(BOTH, door, -.62f, 1.96f, 4.28f, .42f, 2.08f, 4.33f); for (int i = 0; i < 2; i++) box(BOTH, door, -.50f + i * .455f, .16f, 4.265f, -.155f + i * .455f, .80f, 4.28f); opening(v(-.3275f, 1.455f, 4.3f), v(.17f, 0, 0), v(0, .5f, 0)); opening(v(.1275f, 1.455f, 4.3f), v(.17f, 0, 0), v(0, .5f, 0)); ball(BOTH, brass, .36f, 1.02f, 4.24f, .032f, .032f, .032f); box(BOTH, brass, -.2f, 1.0f, 4.262f, 0, 1.05f, 4.28f);
  for (int i = 0; i < 2; i++) for (int j = 1; j < 4; j++) box(BOTH, door, -.50f + i * .455f, .95f + j * .2525f, 4.29f, -.155f + i * .455f, .965f + j * .2525f, 4.32f);
  box(BOTH, dado, -2.3f, 0, 4.17f, -.74f, .98f, 4.2f); box(BOTH, dado, .54f, 0, 4.17f, 2.3f, .98f, 4.2f); box(BOTH, dado, -2.3f, .98f, 4.14f, -.74f, 1.03f, 4.2f); box(BOTH, dado, .54f, .98f, 4.14f, 2.3f, 1.03f, 4.2f);
  /* left: window with a deep sill, and hooks */
  wallx(paper, -2.4f, .3f, -1.2f, 4.4f, 3.0f, 1.55f, 2.6f, 1.12f, 2.25f); sashx(white, -2.36f, 1.55f, 2.6f, 1.12f, 2.25f, 3, 3); casex(BOTH, dado, -2.1f, .025f, 1.55f, 2.6f, 1.05f, 2.25f, .10f); box(BOTH, dado, -2.36f, 1.07f, 1.42f, -1.98f, 1.12f, 2.73f); box(BOTH, dado, -2.1f, 0, -1.2f, -2.07f, .98f, 4.2f); box(BOTH, dado, -2.1f, .98f, -1.2f, -2.04f, 1.03f, 1.45f); box(BOTH, dado, -2.1f, .98f, 2.7f, -2.04f, 1.03f, 4.2f); for (int i = 0; i < 9; i++) box(BOTH, dado, -2.07f, .14f, -1.0f + i * .58f, -2.06f, .86f, -.56f + i * .58f);
  box(BOTH, dado, -2.1f, 1.66f, 2.95f, -2.07f, 1.76f, 4.1f); for (int i = 0; i < 5; i++) { rod(BOTH, brass, -2.07f, 1.71f, 3.05f + i * .22f, -1.99f, 1.69f, 3.05f + i * .22f, .009f); ball(BOTH, brass, -1.985f, 1.70f, 3.05f + i * .22f, .015f, .015f, .015f); }
  ball(THEN, coat1, -1.99f, 1.52f, 3.27f, .08f, .16f, .15f); cone(THEN, coat1, -1.98f, .72f, 3.27f, -1.99f, 1.52f, 3.27f, .13f, .09f); ball(THEN, coat2, -1.99f, 1.52f, 3.71f, .08f, .16f, .16f); cone(THEN, coat2, -1.98f, .80f, 3.71f, -1.99f, 1.52f, 3.71f, .14f, .10f); cone(THEN, coat2, -1.95f, 1.70f, 3.93f, -1.95f, 1.80f, 3.93f, .13f, .08f);
  /* stairs along the right wall */
  for (int i = 0; i < 15; i++) { float z = 3.05f - i * .27f, y = .195f * (i + 1); if (y > 2.95f) break; box(BOTH, dado, 1.22f, 0, z - .27f, 2.3f, y - .03f, z); box(BOTH, wood, 1.18f, y - .03f, z - .27f, 2.3f, y, z + .03f); box(THEN, run, 1.45f, y, z - .27f, 2.1f, y + .008f, z + .035f); box(THEN, run, 1.45f, y - .195f, z + .002f, 2.1f, y, z + .034f); for (int j = 0; j < 2; j++) { float zz = z - .06f - j * .135f; rod(BOTH, white, 1.26f, y, zz, 1.26f, y + .84f + j * .0975f, zz, .013f); ball(BOTH, white, 1.26f, y + .42f, zz, .024f, .05f, .024f); } }
  { float dz = 14 * .27f, dy = 14 * .195f, l = sqrtf(dz * dz + dy * dy) / 2, a = atan2f(dy, dz); rbox(BOTH, dado, 1.26f, 1.07f + dy / 2 + .04f, 3.0f - dz / 2, .032f, .024f, l, 0, a, 0); } box(BOTH, dado, 1.19f, 0, 2.98f, 1.33f, 1.18f, 3.12f); ball(BOTH, dado, 1.26f, 1.25f, 3.05f, .075f, .075f, .075f);
  for (int i = 0; i < 5; i++) box(BOTH, dado, 1.20f, .16f, -.72f + i * .62f, 1.22f, .16f + fmaxf(.1f, 2.1f - i * .45f), -.24f + i * .62f);
  /* then: chest, flowers, mirror, lantern */ box(THEN, wood, -2.06f, 0, .15f, -1.66f, .80f, 1.2f); for (int i = 0; i < 3; i++) { box(THEN, wood, -1.66f, .08f + i * .24f, .20f, -1.645f, .28f + i * .24f, 1.15f); for (int j = 0; j < 2; j++) ball(THEN, brass, -1.635f, .18f + i * .24f, .42f + j * .5f, .016f, .016f, .016f); } cone(THEN, blue, -1.86f, .80f, .68f, -1.86f, 1.02f, .68f, .055f, .075f); for (int i = 0; i < 9; i++) { float a = i * 2.4f, r = .05f + .012f * i; rod(THEN, leaf, -1.86f, 1.0f, .68f, -1.86f + r * cosf(a), 1.22f + .02f * (i % 4), .68f + r * sinf(a), .004f); ball(THEN, i % 3 ? petal : white, -1.86f + r * cosf(a), 1.23f + .02f * (i % 4), .68f + r * sinf(a), .034f, .028f, .034f); }
  box(THEN, brass, -2.10f, 1.32f, .30f, -2.075f, 1.98f, 1.06f); box(THEN, mirror, -2.075f, 1.36f, .34f, -2.07f, 1.94f, 1.02f);
  rod(BOTH, iron, -.1f, 2.62f, 2.3f, -.1f, 3.0f, 2.3f, .006f); cone(BOTH, iron, -.1f, 2.60f, 2.3f, -.1f, 2.66f, 2.3f, .10f, .03f); cone(BOTH, iron, -.1f, 2.33f, 2.3f, -.1f, 2.35f, 2.3f, .07f, .07f); for (int i = 0; i < 4; i++) rod(BOTH, iron, -.1f + .07f * cosf(i * 1.5708f), 2.35f, 2.3f + .07f * sinf(i * 1.5708f), -.1f + .09f * cosf(i * 1.5708f), 2.60f, 2.3f + .09f * sinf(i * 1.5708f), .005f); lamp(THEN, -.1f, 2.47f, 2.3f, .045f, 2.6f, 1.65f, .8f);
  box(THEN, mat(RUG, .24f, .07f, .06f, .10f, .13f, .16f, 1, 0, 1), -.75f, 0, 2.2f, .55f, .012f, 4.0f); cone(THEN, blue, .82f, 0, 3.92f, .82f, .55f, 3.92f, .11f, .13f); rod(THEN, wood, .80f, .1f, 3.92f, .76f, .86f, 3.98f, .012f); rod(THEN, dark, .86f, .1f, 3.92f, .92f, .82f, 3.90f, .02f); box(NOW, paper, -.35f, 0, 3.4f, -.12f, .003f, 3.55f); box(NOW, white, -.05f, 0, 3.7f, .16f, .003f, 3.82f);
  moon = norm(v(-.93f, .20f, .10f));
}

static void parlour(void) {
  int fl = mat(BOARDS, .15f, .10f, .07f, .22f, .15f, .10f, 1, .07f, .25f), marble = mat(PLASTER, .52f, .50f, .47f, .30f, .30f, .30f, 1, .10f, .2f), brick = mat(BRICK, .10f, .06f, .05f, .05f, .04f, .04f, 1, 0, 1), pale = mat(PAPER, .33f, .36f, .33f, .48f, .47f, .40f, 1, 0, 1), sofa = mat(CLOTH, .13f, .22f, .18f, .10f, .17f, .14f, 1, 0, 1), red = mat(CLOTH, .34f, .11f, .08f, .27f, .08f, .06f, 1, 0, 1), shade = mat(GLOW, 1.7f, 1.05f, .5f, 0, 0, 0, 1, 0, 1), ember = mat(GLOW, 3.0f, 1.0f, .25f, 0, 0, 0, 1, 0, 1), books = mat(BOOKS, .3f, .2f, .1f, 0, 0, 0, 1, 0, 1), dial = mat(FLAT, .75f, .72f, .62f, 0, 0, 0, 1, .1f, .1f);
  box(BOTH, fl, -2.9f, -.1f, -1.2f, 2.9f, 0, 3.7f); box(BOTH, ceilm, -2.9f, 2.8f, -1.2f, 2.9f, 2.9f, 3.7f); box(BOTH, paper, -2.9f, 0, -1.3f, 2.9f, 2.8f, -1.2f); box(BOTH, paper, -2.9f, 0, 3.5f, 2.9f, 2.8f, 3.6f); box(BOTH, paper, -2.9f, 0, -1.2f, -2.8f, 2.8f, 3.6f);
  wallx(paper, 2.8f, .32f, -1.2f, 3.6f, 2.8f, .55f, 2.35f, .55f, 2.36f); sashx(white, 2.98f, .55f, 1.44f, .55f, 2.36f, 2, 4); sashx(white, 2.98f, 1.46f, 2.35f, .55f, 2.36f, 2, 4); casex(BOTH, white, 2.8f, -.03f, .55f, 2.35f, .45f, 2.36f, .11f); box(BOTH, white, 2.66f, .50f, .42f, 3.0f, .55f, 2.48f);
  /* chimney breast */ box(BOTH, paper, -.95f, 0, 3.05f, -.48f, 2.8f, 3.5f); box(BOTH, paper, .48f, 0, 3.05f, .95f, 2.8f, 3.5f); box(BOTH, paper, -.48f, .92f, 3.05f, .48f, 2.8f, 3.5f); box(BOTH, brick, -.48f, 0, 3.42f, .48f, .92f, 3.5f); box(BOTH, brick, -.49f, 0, 3.08f, -.47f, .92f, 3.5f); box(BOTH, brick, .47f, 0, 3.08f, .49f, .92f, 3.5f); box(BOTH, marble, -.74f, 0, 2.96f, -.48f, .98f, 3.05f); box(BOTH, marble, .48f, 0, 2.96f, .74f, .98f, 3.05f); box(BOTH, marble, -.48f, .80f, 2.96f, .48f, .98f, 3.05f); box(BOTH, marble, -.68f, .12f, 2.945f, -.54f, .84f, 2.96f); box(BOTH, marble, .54f, .12f, 2.945f, .68f, .84f, 2.96f); box(BOTH, marble, -.80f, 1.04f, 2.92f, .80f, 1.08f, 3.05f); box(BOTH, marble, -.86f, 1.08f, 2.84f, .86f, 1.13f, 3.05f); box(BOTH, stone, -.86f, 0, 2.55f, .86f, .03f, 3.05f); for (int i = 0; i < 8; i++) rod(BOTH, iron, -.28f + i * .08f, .12f, 3.12f, -.28f + i * .08f, .34f, 3.12f, .009f); rod(BOTH, iron, -.32f, .12f, 3.12f, .32f, .12f, 3.12f, .013f); rod(BOTH, iron, -.32f, .34f, 3.12f, .32f, .34f, 3.12f, .013f); box(BOTH, iron, -.32f, .08f, 3.12f, .32f, .12f, 3.36f); for (int i = 0; i < 9; i++) ball(THEN, i % 3 ? ember : iron, -.24f + i * .06f, .18f + .04f * (i % 2), 3.22f, .05f, .045f, .05f); lamp(THEN, 0, .34f, 3.2f, .09f, .8f, .28f, .07f);
  /* alcoves with shelves */ for (int s = 0; s < 2; s++) { float a = s ? .95f : -2.8f, b = s ? 2.8f : -.95f; box(BOTH, white, a, 0, 3.2f, b, .78f, 3.5f); box(BOTH, white, a, .78f, 3.16f, b, .82f, 3.5f); for (int i = 0; i < 2; i++) { float m = (a + b) / 2, w = (b - a) / 2; box(BOTH, white, a + .08f + i * w, .14f, 3.185f, m - .06f + i * w, .70f, 3.2f); } if (!s) for (int i = 0; i < 4; i++) { box(BOTH, white, a, 1.16f + i * .36f, 3.24f, b, 1.19f + i * .36f, 3.5f); box(THEN, books, a + .04f, (i ? 1.19f + (i - 1) * .36f : .82f), 3.29f, b - .04f - .25f * (i % 3), (i ? 1.19f + (i - 1) * .36f : .82f) + .29f, 3.45f); } }
  for (int i = 0; i < 2; i++) { box(BOTH, white, -2.8f, i ? 2.68f : 0, -1.2f, -2.77f, i ? 2.8f : .18f, 3.5f); box(BOTH, white, -2.8f, i ? 2.68f : 0, 3.46f, 2.8f, i ? 2.8f : .18f, 3.5f); } box(BOTH, white, 2.77f, 2.68f, -1.2f, 2.8f, 2.8f, 3.5f); box(BOTH, white, 2.77f, 0, -1.2f, 2.8f, .18f, .4f); box(BOTH, wood, -2.8f, 2.18f, -1.2f, -2.775f, 2.22f, 3.24f); box(BOTH, white, -.97f, 2.68f, 3.02f, .97f, 2.8f, 3.05f);
  /* pictures, or the marks they left */ float pz[4][4] = {{2.35f, 1.62f, .30f, .24f}, {1.45f, 1.55f, .38f, .30f}, {.50f, 1.64f, .28f, .34f}, {-.35f, 1.55f, .30f, .24f}}; for (int i = 0; i < 4; i++) { box(NOW, pale, -2.8f, pz[i][1] - pz[i][3], pz[i][0] - pz[i][2], -2.797f, pz[i][1] + pz[i][3], pz[i][0] + pz[i][2]); box(THEN, brass, -2.8f, pz[i][1] - pz[i][3], pz[i][0] - pz[i][2], -2.765f, pz[i][1] + pz[i][3], pz[i][0] + pz[i][2]); box(THEN, mat(PICTURE, 0, 0, 0, 0, 0, 0, 1 + i, .05f, .1f), -2.765f, pz[i][1] - pz[i][3] + .05f, pz[i][0] - pz[i][2] + .05f, -2.76f, pz[i][1] + pz[i][3] - .05f, pz[i][0] + pz[i][2] - .05f); }
  box(NOW, pale, -.34f, 1.5f, 3.047f, .34f, 2.2f, 3.05f); box(THEN, brass, -.34f, 1.5f, 3.0f, .34f, 2.2f, 3.05f); box(THEN, mat(PICTURE, 0, 0, 0, 0, 0, 0, 7.3f, .05f, .1f), -.29f, 1.55f, 2.995f, .29f, 2.15f, 3.0f);
  /* then: rug, sofa, chair by the window, lamp, clock, small table for the machine with the horn */ box(THEN, mat(RUG, .28f, .08f, .07f, .09f, .11f, .19f, 1, 0, 1), -1.4f, 0, 1.0f, 1.3f, .015f, 2.5f);
  box(THEN, sofa, -2.72f, .12f, -.55f, -1.95f, .44f, 1.15f); box(THEN, sofa, -2.76f, .3f, -.55f, -2.5f, .92f, 1.15f); rod(THEN, sofa, -2.72f, .60f, 1.18f, -1.92f, .60f, 1.18f, .11f); box(THEN, sofa, -2.7f, .12f, 1.1f, -1.95f, .60f, 1.27f); box(THEN, red, -2.5f, .46f, .55f, -2.32f, .82f, .95f);
  box(THEN, wood, -2.42f, .66f, 1.72f, -1.62f, .70f, 2.42f); for (int i = 0; i < 4; i++) rod(THEN, wood, i & 1 ? -1.68f : -2.36f, 0, i & 2 ? 2.36f : 1.78f, i & 1 ? -1.68f : -2.36f, .66f, i & 2 ? 2.36f : 1.78f, .022f);
  box(THEN, red, 1.55f, .16f, 1.55f, 2.25f, .46f, 2.25f); rbox(THEN, red, 2.14f, .72f, 2.12f, .34f, .42f, .09f, .75f, -.12f, 0); rbox(THEN, red, 1.58f, .52f, 2.05f, .09f, .14f, .30f, .75f, 0, 0); rbox(THEN, red, 2.14f, .52f, 1.52f, .09f, .14f, .30f, .75f, 0, 0); box(THEN, wood, 1.62f, .54f, .72f, 2.12f, .58f, 1.22f); rod(THEN, wood, 1.87f, .02f, .97f, 1.87f, .54f, .97f, .03f); cone(THEN, wood, 1.87f, 0, .97f, 1.87f, .04f, .97f, .19f, .15f);
  rod(THEN, brass, 2.42f, .03f, 2.72f, 2.42f, 1.55f, 2.72f, .014f); cone(THEN, brass, 2.42f, 0, 2.72f, 2.42f, .04f, 2.72f, .15f, .13f); cone(THEN, shade, 2.42f, 1.48f, 2.72f, 2.42f, 1.76f, 2.72f, .23f, .14f); lamp(THEN, 2.42f, 1.42f, 2.72f, .05f, 1.4f, .85f, .4f); lamp(THEN, 2.42f, 1.85f, 2.72f, .05f, .8f, .5f, .24f); lamp(THEN, -.3f, 2.3f, .6f, .012f, .85f, .55f, .3f);
  box(THEN, wood, -.16f, 1.13f, 2.9f, .06f, 1.40f, 3.02f); cone(THEN, dial, -.05f, 1.30f, 2.899f, -.05f, 1.30f, 2.89f, .075f, .075f); rbox(THEN, wood, -.05f, 1.41f, 2.96f, .09f, .02f, .06f, 0, 0, 0); for (int i = 0; i < 2; i++) { rod(THEN, brass, i ? .70f : -.62f, 1.13f, 2.95f, i ? .70f : -.62f, 1.30f, 2.95f, .012f); rod(THEN, white, i ? .70f : -.62f, 1.30f, 2.95f, i ? .70f : -.62f, 1.40f, 2.95f, .009f); }
  for (int i = 0; i < 2; i++) for (int j = 0; j < 7; j++) rod(THEN, red, 2.72f + .02f * (j & 1), .12f, (i ? 2.36f : .24f) + j * .045f, 2.72f + .02f * (j & 1), 2.5f, (i ? 2.36f : .24f) + j * .045f, .026f); rod(BOTH, brass, 2.72f, 2.5f, .15f, 2.72f, 2.5f, 2.75f, .012f);
  box(NOW, wood, -1.1f, 0, 2.2f, -.62f, .34f, 2.52f); box(NOW, dark, -1.12f, .34f, 2.18f, -.60f, .36f, 2.54f); /* one crate left */
  moon = norm(v(.96f, .11f, -.12f));
}

static void toproom(void) {
  int fl = mat(BOARDS, .20f, .16f, .12f, .28f, .23f, .17f, 1.2f, .04f, .35f), bd = mat(BOARDS, .40f, .43f, .42f, .50f, .52f, .49f, .9f, .03f, .4f), quilt = mat(CLOTH, .62f, .52f, .38f, .22f, .30f, .40f, 2, 0, 1), linen = mat(CLOTH, .70f, .67f, .60f, .62f, .60f, .54f, 1, 0, 1), ticking = mat(CLOTH, .40f, .39f, .36f, .32f, .33f, .34f, 1, 0, 1), leather = mat(WOOD, .22f, .12f, .06f, .28f, .16f, .08f, 1, .05f, .35f), shade = mat(GLOW, 1.8f, 1.15f, .55f, 0, 0, 0, 1, 0, 1), map = mat(PICTURE, 0, 0, 0, 0, 0, 0, 4.1f, 0, 1);
  box(BOTH, fl, -2.6f, -.1f, -1.2f, 2.6f, 0, 3.5f); box(BOTH, bd, -2.6f, 0, -1.3f, 2.6f, 2.8f, -1.2f); box(BOTH, bd, -2.6f, 0, -1.2f, -2.45f, 1.2f, 3.5f); box(BOTH, bd, 2.45f, 0, -1.2f, 2.6f, 1.2f, 3.5f); box(BOTH, bd, -.75f, 2.62f, -1.2f, .75f, 2.7f, 3.5f);
  { float dx = 1.85f, dy = 1.52f, l = sqrtf(dx * dx + dy * dy) / 2 + .06f, a = atan2f(dy, dx); for (int s = -1; s < 2; s += 2) { rbox(BOTH, bd, s * (2.5f - dx / 2 + .03f), 1.12f + dy / 2 + .04f, 1.15f, l, .04f, 2.4f, 0, 0, s < 0 ? a : -a); for (int i = 0; i < 4; i++) rbox(BOTH, dark, s * (2.5f - dx / 2), 1.12f + dy / 2 - .03f, -.4f + i * 1.16f, l, .06f, .045f, 0, 0, s < 0 ? a : -a); } for (int i = 0; i < 4; i++) box(BOTH, dark, -.78f, 2.54f, -.445f + i * 1.16f, .78f, 2.64f, -.355f + i * 1.16f); }
  wallz(bd, 3.2f, .24f, -2.6f, 2.6f, 2.8f, -.72f, .72f, .92f, 2.08f); sashz(white, 3.34f, -.72f, .72f, .92f, 2.08f, 4, 3); casez(BOTH, white, 3.2f, -.72f, .72f, .80f, 2.08f, .09f); box(BOTH, white, -.84f, .86f, 3.10f, .84f, .92f, 3.36f);
  /* window seat */ box(BOTH, white, -.95f, 0, 2.62f, .95f, .43f, 3.2f); box(BOTH, wood, -.98f, .43f, 2.58f, .98f, .465f, 3.2f); for (int i = 0; i < 3; i++) { box(BOTH, white, -.88f + i * .60f, .08f, 2.605f, -.32f + i * .60f, .37f, 2.62f); } box(THEN, quilt, -.92f, .465f, 2.62f, .10f, .53f, 3.14f); rbox(THEN, linen, -.68f, .66f, 3.02f, .20f, .15f, .06f, 0, .25f, .1f);
  /* bed */ for (int e = 0; e < 2; e++) { float z = e ? 2.35f : .25f, hh = e ? 1.12f : .85f; for (int i = 0; i < 2; i++) { rod(BOTH, iron, i ? 2.32f : 1.32f, 0, z, i ? 2.32f : 1.32f, hh, z, .02f); ball(BOTH, brass, i ? 2.32f : 1.32f, hh + .03f, z, .033f, .033f, .033f); } rod(BOTH, iron, 1.32f, hh - .06f, z, 2.32f, hh - .06f, z, .014f); rod(BOTH, iron, 1.32f, .42f, z, 2.32f, .42f, z, .014f); for (int i = 1; i < 8; i++) rod(BOTH, iron, 1.32f + i * .125f, .42f, z, 1.32f + i * .125f, hh - .06f, z, .008f); } box(BOTH, iron, 1.32f, .33f, .25f, 1.35f, .38f, 2.35f); box(BOTH, iron, 2.29f, .33f, .25f, 2.32f, .38f, 2.35f); for (int i = 0; i < 14; i++) rod(NOW, iron, 1.33f, .36f, .35f + i * .145f, 2.31f, .36f, .35f + i * .145f, .006f); rod(NOW, ticking, 1.40f, .50f, 2.12f, 2.24f, .50f, 2.12f, .13f);
  box(THEN, linen, 1.36f, .38f, .28f, 2.28f, .58f, 2.32f); box(THEN, quilt, 1.32f, .40f, .30f, 2.32f, .62f, 1.80f); rbox(THEN, linen, 1.82f, .68f, 2.1f, .36f, .075f, .19f, 0, .15f, 0);
  /* left: chest, washstand; then: chart, lamp, glass on three legs */ box(BOTH, leather, -2.40f, 0, .45f, -1.85f, .46f, 1.40f); rbox(BOTH, leather, -2.12f, .50f, .925f, .28f, .05f, .48f, 0, 0, 0); for (int i = 0; i < 3; i++) box(BOTH, brass, -1.86f, .02f, .50f + i * .41f, -1.84f, .52f, .54f + i * .41f); box(BOTH, brass, -1.85f, .36f, .88f, -1.835f, .46f, .97f);
  box(THEN, wood, .98f, 0, 2.62f, 1.28f, .55f, 3.0f); cone(THEN, brass, 1.13f, .55f, 2.8f, 1.13f, .60f, 2.8f, .07f, .05f); rod(THEN, brass, 1.13f, .60f, 2.8f, 1.13f, .84f, 2.8f, .01f); cone(THEN, shade, 1.13f, .82f, 2.8f, 1.13f, .99f, 2.8f, .13f, .07f); lamp(THEN, 1.13f, .80f, 2.8f, .035f, .65f, .40f, .18f); lamp(THEN, 1.13f, 1.08f, 2.8f, .035f, .75f, .46f, .21f); lamp(THEN, 0, 2.4f, .7f, .012f, 1.0f, .64f, .34f);
  rod(THEN, wood, -1.32f, 1.16f, 2.52f, -1.62f, 0, 2.30f, .014f); rod(THEN, wood, -1.32f, 1.16f, 2.52f, -1.02f, 0, 2.38f, .014f); rod(THEN, wood, -1.32f, 1.16f, 2.52f, -1.34f, 0, 2.90f, .014f); cone(THEN, brass, -1.62f, 1.08f, 2.20f, -1.02f, 1.32f, 2.84f, .030f, .045f); box(THEN, wood, -2.45f, .62f, 1.75f, -2.43f, 1.12f, 2.65f); box(THEN, map, -2.43f, .65f, 1.78f, -2.425f, 1.09f, 2.62f);
  box(THEN, mat(RUG, .12f, .18f, .26f, .32f, .10f, .08f, 1, 0, 1), -.9f, 0, 1.0f, .95f, .014f, 2.4f); box(NOW, linen, -1.5f, 0, 1.9f, -1.28f, .003f, 2.05f);
  moon = norm(v(.66f, .24f, .72f));
}

/* ---- the picture ---- */
static int W, HH, spp, threads; static V *img, *alb, *nor; static float *dep; static const float FOV = 3.4906585f, HORIZON = 380.f / 860; /* 200 degrees; more floor than ceiling */
static void *work(void *arg) {
  long id = (long)arg; float f = W / FOV;
  for (int j = id; j < HH; j += threads) for (int i = 0; i < W; i++) {
    Rng r = {0x9E3779B97F4A7C15ull ^ ((unsigned long long)(j * W + i + 1) * 0xD1B54A32D192ED03ull)}; for (int k = 0; k < 4; k++) rnd(&r); V s = v(0, 0, 0), a = s, n = s; float z = 0;
    for (int k = 0; k < spp; k++) { float t = ((i + rnd(&r)) / W - .5f) * FOV, y = (HH * HORIZON - j - rnd(&r)) / f; V al, no; float de; V c = path(v(0, 1.5f, 0), norm(v(sinf(t), y, cosf(t))), &r, &al, &no, &de); s = add(s, c); a = add(a, al); n = add(n, no); z += de; }
    int o = j * W + i; img[o] = mul(s, 1.f / spp); alb[o] = mul(a, 1.f / spp); nor[o] = mul(n, 1.f / spp); dep[o] = z / spp;
  }
  return 0;
}
static float lum(V c) { return .3f * c.x + .6f * c.y + .1f * c.z; }
static void clean(void) { /* smooths the light, not the surfaces: five rounds of an edge-stopping filter */
  int n = W * HH; V *a = malloc(n * sizeof(V)), *b = malloc(n * sizeof(V)); for (int i = 0; i < n; i++) a[i] = v(img[i].x / (alb[i].x + .02f), img[i].y / (alb[i].y + .02f), img[i].z / (alb[i].z + .02f));
  static const float K[3] = {.375f, .25f, .0625f};
  for (int it = 0; it < 5; it++) { int st = 1 << it; float sg = 1.1f / (1 + it);
    for (int j = 0; j < HH; j++) for (int i = 0; i < W; i++) { int o = j * W + i; V s = v(0, 0, 0); float ws = 0, l0 = lum(a[o]);
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { int X = i + x * st, Y = j + y * st; if (X < 0 || Y < 0 || X >= W || Y >= HH) continue; int q = Y * W + X; V d = sub(nor[o], nor[q]); float dl = (lum(a[q]) - l0) / (l0 + .02f), w = K[abs(x)] * K[abs(y)] * expf(-dot(d, d) * 14 - fabsf(dep[o] - dep[q]) * 9 / (1 + .3f * st) - dl * dl / (sg * sg)); s = add(s, mul(a[q], w)); ws += w; }
      b[o] = mul(s, 1 / ws); }
    V *t = a; a = b; b = t; }
  for (int i = 0; i < n; i++) img[i] = v(a[i].x * (alb[i].x + .02f), a[i].y * (alb[i].y + .02f), a[i].z * (alb[i].z + .02f));
}
int main(int argc, char **argv) {
  if (argc < 8) { fprintf(stderr, "usage: rooms <room 0-3> <now|then> <width> <height> <samples> <threads> <out.pfm>\n"); return 2; }
  int room = atoi(argv[1]); dusk = !strcmp(argv[2], "then"); state = dusk ? THEN : NOW; W = atoi(argv[3]); HH = atoi(argv[4]); spp = atoi(argv[5]); threads = atoi(argv[6]);
  plaster = mat(PLASTER, .40f, .39f, .34f, .24f, .23f, .20f, 1, 0, 1); ceilm = mat(PLASTER, .42f, .41f, .38f, .28f, .27f, .24f, 1, 0, 1); wood = mat(WOOD, .20f, .12f, .07f, .30f, .19f, .11f, 1, .07f, .25f); dark = mat(WOOD, .10f, .075f, .055f, .15f, .11f, .08f, 1, .05f, .3f); white = mat(WOOD, .48f, .48f, .44f, .40f, .40f, .37f, 1, .06f, .3f); iron = mat(FLAT, .045f, .045f, .05f, 0, 0, 0, 1, .16f, .25f); brass = mat(FLAT, .42f, .29f, .12f, 0, 0, 0, 1, .35f, .18f); glass = white; steel = mat(FLAT, .32f, .33f, .35f, 0, 0, 0, 1, .35f, .2f); cloth = white; stone = mat(FLAGS, .25f, .25f, .24f, .30f, .30f, .28f, 4, .06f, .3f); paper = mat(PAPER, .20f, .25f, .24f, .36f, .37f, .32f, 1, 0, 1); (void)glass; (void)cloth;
  (void (*[])(void)){kitchen, hall, parlour, toproom}[room]();
  if (dusk) moonc = v(0, 0, 0); else { moonc = v(1.15f, 1.55f, 2.0f); L[nL++] = (Light){0, v(.25f, 1.75f, -.35f), v(0, 0, 0), v(0, 0, 0), v(.20f, .26f, .30f), .01f}; }
  for (int i = 0; i < nO; i++) idx[i] = i; build(0, nO);
  int n = W * HH; img = malloc(n * sizeof(V)); alb = malloc(n * sizeof(V)); nor = malloc(n * sizeof(V)); dep = malloc(n * sizeof(float)); pthread_t t[64]; for (long i = 0; i < threads; i++) pthread_create(&t[i], 0, work, (void *)i); for (int i = 0; i < threads; i++) pthread_join(t[i], 0);
  clean(); FILE *o = fopen(argv[7], "wb"); fprintf(o, "PF\n%d %d\n-1\n", W, HH); fwrite(img, sizeof(V), n, o); fclose(o); fprintf(stderr, "%d things, %d lights\n", nO, nL); return 0;
}
