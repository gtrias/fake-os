/* Draws the rooms of MAINSPRING: a small path tracer with its own models. The page does not use this file; it shows the
   pictures in rooms/. Everything here is made of boxes, cones, balls and one soft shape for the visitor of the night.
   Build and run: see rooms.py. Usage: rooms <room 1-12> <state> <width> <height> <samples> <out.ppm> [first and last column]  -> JSON of the clock. */
#include <math.h>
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
static inline float len(V a) { return sqrtf(dot(a, a)); }
static inline V norm(V a) { return mul(a, 1 / len(a)); }
static inline float mix(float a, float b, float t) { return a + (b - a) * t; }
static inline float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static inline float sstep(float a, float b, float x) { x = clampf((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

/* ---- noise ---- */
static float hash3(int x, int y, int z) { unsigned h = x * 374761393u + y * 668265263u + z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffffff) / 16777216.f; }
static float noise(V p) {
  int x = floorf(p.x), y = floorf(p.y), z = floorf(p.z); float a = p.x - x, b = p.y - y, c = p.z - z; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
#define H(i, j, k) hash3(x + i, y + j, z + k)
  return mix(mix(mix(H(0, 0, 0), H(1, 0, 0), a), mix(H(0, 1, 0), H(1, 1, 0), a), b), mix(mix(H(0, 0, 1), H(1, 0, 1), a), mix(H(0, 1, 1), H(1, 1, 1), a), b), c);
}
static float fbm(V p) { return .5f * noise(p) + .27f * noise(mul(p, 2.03f)) + .15f * noise(mul(p, 4.1f)) + .08f * noise(mul(p, 8.3f)); }

/* ---- things ---- */
enum { BOX, CONE, BALL, SOFT };
enum { FLAT, PLASTER, WOOD, BOARDS, PAPER, STRIPES, DIAL, MOON, RUG, CLOTH, TILES, PRINT };
typedef struct { V c; int tex; float p, shine, glow; } Mat;
typedef struct { int t, m; V c, u, w, n, h; float k; V lo, hi; } Obj;     /* u, w, n: own axes; h: half size; k: radius of the top of a cone */
typedef struct { V p, c; float r; } Light;
static Obj O[4000]; static int nO; static Mat M[200]; static int nM; static Light L[12]; static int nL; static V sky;
static int mat(float r, float g, float b, int tex, float p, float shine, float glow) { M[nM] = (Mat){v(r, g, b), tex, p, shine, glow}; return nM++; }
static void light(float x, float y, float z, float r, float cr, float cg, float cb) { L[nL++] = (Light){v(x, y, z), v(cr, cg, cb), r}; }

/* A frame of reference, so that a clock or a chair is built once and placed anywhere. */
typedef struct { V o; float a, s; } F;
static F at(float x, float y, float z, float deg, float s) { return (F){v(x, y, z), deg * (float)M_PI / 180, s}; }
static V turn(V p, float a) { return v(p.x * cosf(a) + p.z * sinf(a), p.y, -p.x * sinf(a) + p.z * cosf(a)); }
static V put(F f, V p) { return add(f.o, turn(mul(p, f.s), f.a)); }
static Obj *thing(F f, int t, int m, V c, V h, float tiltx, float tiltz) {
  Obj *o = &O[nO++]; o->t = t; o->m = m; o->c = put(f, c); o->h = mul(h, f.s); o->k = 1;
  float a = tiltx * (float)M_PI / 180, b = tiltz * (float)M_PI / 180;
  V u = v(cosf(b), sinf(b), 0), w = v(-sinf(b), cosf(b), 0), n = v(0, 0, 1);
#define RX(q) v(q.x, q.y * cosf(a) - q.z * sinf(a), q.y * sinf(a) + q.z * cosf(a))
  o->u = turn(RX(u), f.a); o->w = turn(RX(w), f.a); o->n = turn(RX(n), f.a); return o;
}
static Obj *box(F f, int m, float x, float y, float z, float w, float h, float d) { return thing(f, BOX, m, v(x, y, z), v(w / 2, h / 2, d / 2), 0, 0); }
static Obj *cone(F f, int m, float x, float y, float z, float r, float h, float top) { Obj *o = thing(f, CONE, m, v(x, y, z), v(r, h / 2, r), 0, 0); o->k = top; return o; }
static Obj *disc(F f, int m, float x, float y, float z, float r, float d) { return thing(f, CONE, m, v(x, y, z), v(r, d / 2, r), -90, 0); }   /* a cylinder that looks to -z */
static Obj *ball(F f, int m, float x, float y, float z, float a, float b, float c) { return thing(f, BALL, m, v(x, y, z), v(a, b, c), 0, 0); }

/* ---- the camera's place ---- */
static V eye, fw, rt, up; static float foc, PXW = 1280; static int W, HH; static float cx = .5f, cy = .5f;

/* ---- the visitor: a raincoat with a hood, a stick, one hand on the clock ---- */
static int hoodDown, mCoat, mBoot, mStick, mSkin, mHair; static V hand;
static float caps(V p, V a, V b, float r, float q) { V pa = sub(p, a), ba = sub(b, a); float h = clampf(dot(pa, ba) / dot(ba, ba), 0, 1); return len(sub(pa, mul(ba, h))) - mix(r, q, h); }
static float soft(float a, float b, float k) { float h = clampf(.5f + .5f * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); }
static float person(V p, int *m) {
  float an = atan2f(p.x, p.z), fold = .010f * sinf(9 * an + 3 * p.y) * sstep(1.25f, .5f, p.y);
  float d = caps(p, v(0, .20f, 0), v(0, 1.17f, .01f), .285f, .175f) + fold; d = fmaxf(d, .19f - p.y);
  d = soft(d, caps(p, v(-.16f, 1.25f, .02f), v(.16f, 1.25f, .02f), .085f, .085f), .09f);
  d = soft(d, caps(p, v(-.215f, 1.23f, .02f), v(-.29f, .98f, .09f), .082f, .072f), .04f); d = soft(d, caps(p, v(-.29f, .98f, .09f), v(-.27f, .86f, .25f), .072f, .062f), .02f);
  V e = v(mix(.24f, hand.x, .45f) + .07f, mix(1.22f, hand.y, .40f) - .09f, mix(.02f, hand.z, .5f));
  d = soft(d, caps(p, v(.215f, 1.23f, .02f), e, .082f, .074f), .04f); d = soft(d, caps(p, e, hand, .074f, .066f), .02f);
  float hood = hoodDown ? caps(p, v(-.07f, 1.33f, -.10f), v(.07f, 1.33f, -.10f), .062f, .062f) : fminf(caps(p, v(0, 1.48f, .05f), v(0, 1.30f, -.02f), .125f, .155f), caps(p, v(0, 1.55f, .0f), v(0, 1.45f, -.13f), .075f, .035f));
  d = soft(d, hood, .06f); *m = mCoat;
  float b = fminf(caps(p, v(-.10f, .06f, -.03f), v(-.11f, .06f, .12f), .058f, .05f), caps(p, v(.10f, .06f, -.03f), v(.11f, .06f, .12f), .058f, .05f)); b = fminf(b, fminf(caps(p, v(-.1f, .1f, 0), v(-.1f, .3f, 0), .055f, .06f), caps(p, v(.1f, .1f, 0), v(.1f, .3f, 0), .055f, .06f)));
  if (b < d) { d = b; *m = mBoot; }
  float s = fminf(caps(p, v(-.27f, .01f, .30f), v(-.27f, .90f, .28f), .011f, .012f), caps(p, v(-.27f, .905f, .33f), v(-.27f, .905f, .20f), .014f, .014f)); if (s < d) { d = s; *m = mStick; }
  float g = fminf(len(sub(p, add(hand, v(0, .02f, .03f)))) - .042f, len(sub(p, v(-.27f, .875f, .27f))) - .042f); if (g < d) { d = g; *m = mSkin; }
  if (hoodDown) {
    float f = len(sub(p, v(0, 1.47f, .045f))) - .098f; if (f < d) { d = f; *m = mSkin; }
    float h = soft(len(sub(p, v(0, 1.495f, .01f))) - .108f, len(sub(p, v(0, 1.56f, -.095f))) - .046f, .02f) + .003f * sinf(60 * p.x) * sinf(40 * p.y); if (h < d) { d = h; *m = mHair; }
  }
  return d;
}
static void visitor(float x, float y, float z, float deg, V reach) {
  hand = reach; F f = at(x, y, z, deg, 1); if (PXW == 1280) { V d = norm(v(eye.x - x, 0, eye.z - z)); light(x + d.x * .75f + d.z * .55f, 2.25f, z + d.z * .75f - d.x * .55f, .08f, .42f, .44f, .48f); } Obj *o = thing(f, SOFT, mCoat, v(0, .85f, .12f), v(.5f, .9f, .62f), 0, 0); (void)o;
}

/* ---- rays ---- */
typedef struct { float t; V n; int m, o, side; V q; } Hit;
static inline V loc(const Obj *o, V d) { return v(dot(d, o->u), dot(d, o->w), dot(d, o->n)); }
static inline V glo(const Obj *o, V d) { return add(add(mul(o->u, d.x), mul(o->w, d.y)), mul(o->n, d.z)); }
static int strike(int i, V ro, V rd, Hit *hit, float far) {
  const Obj *o = &O[i]; V p = loc(o, sub(ro, o->c)), d = loc(o, rd), h = o->h; float t = 1e9f; V n = {0, 0, 0}; int m = o->m, side = 0;
  if (o->t == BOX || o->t == SOFT) {
    float t0 = -1e9f, t1 = 1e9f; int ax = 0; const float *P = &p.x, *D = &d.x, *H = &h.x;
    for (int k = 0; k < 3; k++) { float iv = 1 / (fabsf(D[k]) < 1e-9f ? 1e-9f : D[k]), a = (-H[k] - P[k]) * iv, b = (H[k] - P[k]) * iv; if (a > b) { float c = a; a = b; b = c; } if (a > t0) { t0 = a; ax = k; } if (b < t1) t1 = b; }
    if (t0 > t1 || t1 < 1e-4f) return 0;
    if (o->t == BOX) { if (t0 < 1e-4f) return 0; t = t0; (&n.x)[ax] = D[ax] > 0 ? -1 : 1; side = ax; }
    else {
      V off = v(0, .85f, .12f); float s = fmaxf(t0, 1e-3f); int k;
      for (k = 0; k < 90 && s < t1 && s < far; k++) { V q = add(add(p, mul(d, s)), off); float e = person(q, &m); if (e < .0012f) break; s += e * .8f; }
      if (k == 90 || s >= t1 || s >= far) return 0;
      V q = add(add(p, mul(d, s)), off); int z; float e = .002f, c = person(q, &m); n = norm(v(person(add(q, v(e, 0, 0)), &z) - c, person(add(q, v(0, e, 0)), &z) - c, person(add(q, v(0, 0, e)), &z) - c)); t = s;
    }
  } else if (o->t == BALL) {
    V a = v(p.x / h.x, p.y / h.y, p.z / h.z), b = v(d.x / h.x, d.y / h.y, d.z / h.z); float A = dot(b, b), B = dot(a, b), C = dot(a, a) - 1, q = B * B - A * C; if (q < 0) return 0; q = sqrtf(q); t = (-B - q) / A; if (t < 1e-4f) return 0;
    V s = add(a, mul(b, t)); n = norm(v(s.x / h.x, s.y / h.y, s.z / h.z));
  } else {
    float g = (o->k - 1) / (2 * h.y), r0 = (1 + o->k) / 2, px = p.x / h.x, pz = p.z / h.z, dx = d.x / h.x, dz = d.z / h.z, R = r0 + g * p.y, G = g * d.y;
    float A = dx * dx + dz * dz - G * G, B = px * dx + pz * dz - R * G, C = px * px + pz * pz - R * R, q = B * B - A * C;
    if (q >= 0 && fabsf(A) > 1e-12f) { q = sqrtf(q); for (int k = 0; k < 2; k++) { float s = (-B + (k ? q : -q)) / A, y = p.y + s * d.y; if (s > 1e-4f && s < t && fabsf(y) <= h.y) { t = s; n = norm(v((px + s * dx) / h.x, -g * (r0 + g * y), (pz + s * dz) / h.z)); side = 1; } } }
    for (int k = -1; k <= 1; k += 2) { float s = (k * h.y - p.y) / d.y, x = px + s * dx, z = pz + s * dz, r = k > 0 ? o->k : 1; if (s > 1e-4f && s < t && x * x + z * z <= r * r) { t = s; n = v(0, k, 0); side = 0; } }
    if (t > 1e8f) return 0;
  }
  if (t >= far) return 0;
  if (hit) { hit->t = t; hit->q = add(p, mul(d, t)); n = glo(o, n); if (dot(n, rd) > 0) n = mul(n, -1); hit->n = n; hit->m = m; hit->o = i; hit->side = side; }
  return 1;
}
typedef struct { V lo, hi; int a, b; } Node;                                 /* b > 0: leaf of b things from a; else children a, -b */
static Node N[9000]; static int nN, ord[4000];
static V vmin(V a, V b) { return v(fminf(a.x, b.x), fminf(a.y, b.y), fminf(a.z, b.z)); }
static V vmax(V a, V b) { return v(fmaxf(a.x, b.x), fmaxf(a.y, b.y), fmaxf(a.z, b.z)); }
static int axis; static int byAxis(const void *a, const void *b) { float x = (&O[*(int *)a].c.x)[axis], y = (&O[*(int *)b].c.x)[axis]; return x < y ? -1 : x > y; }
static int tree(int a, int n) {
  int me = nN++; V lo = v(1e9, 1e9, 1e9), hi = v(-1e9, -1e9, -1e9), cl = lo, ch = hi; for (int i = a; i < a + n; i++) { Obj *o = &O[ord[i]]; lo = vmin(lo, o->lo); hi = vmax(hi, o->hi); cl = vmin(cl, o->c); ch = vmax(ch, o->c); }
  N[me].lo = lo; N[me].hi = hi; if (n <= 3) { N[me].a = a; N[me].b = n; return me; }
  V s = sub(ch, cl); axis = s.x > s.y && s.x > s.z ? 0 : s.y > s.z ? 1 : 2; qsort(ord + a, n, sizeof(int), byAxis); int l = tree(a, n / 2), r = tree(a + n / 2, n - n / 2); N[me].a = l; N[me].b = -r; return me;
}
static void ready(void) {
  for (int i = 0; i < nO; i++) { Obj *o = &O[i]; float k = o->t == CONE ? fmaxf(1, o->k) : 1; V h = o->h, e = v(fabsf(o->u.x) * h.x * k + fabsf(o->w.x) * h.y + fabsf(o->n.x) * h.z * k, fabsf(o->u.y) * h.x * k + fabsf(o->w.y) * h.y + fabsf(o->n.y) * h.z * k, fabsf(o->u.z) * h.x * k + fabsf(o->w.z) * h.y + fabsf(o->n.z) * h.z * k); o->lo = sub(o->c, e); o->hi = add(o->c, e); ord[i] = i; }
  tree(0, nO);
}
static int trace(V ro, V rd, Hit *hit, float far) {
  int st[64], n = 1, got = 0; st[0] = 0; V iv = v(1 / rd.x, 1 / rd.y, 1 / rd.z);
  while (n) {
    Node *k = &N[st[--n]]; float x0 = (k->lo.x - ro.x) * iv.x, x1 = (k->hi.x - ro.x) * iv.x, y0 = (k->lo.y - ro.y) * iv.y, y1 = (k->hi.y - ro.y) * iv.y, z0 = (k->lo.z - ro.z) * iv.z, z1 = (k->hi.z - ro.z) * iv.z;
    float a = fmaxf(fmaxf(fminf(x0, x1), fminf(y0, y1)), fminf(z0, z1)), b = fminf(fminf(fmaxf(x0, x1), fmaxf(y0, y1)), fmaxf(z0, z1)); if (a > b || b < 0 || a > far) continue;
    if (k->b > 0) { for (int i = 0; i < k->b; i++) if (strike(ord[k->a + i], ro, rd, hit, far)) { if (!hit) return 1; far = hit->t; got = 1; } } else { st[n++] = k->a; st[n++] = -k->b; }
  }
  return got;
}

/* ---- surfaces ---- */
static float hands(float x, float y, float a, float l, float w) { float s = sinf(a), c = cosf(a), al = x * s + y * c, ac = fabsf(x * c - y * s); return al > -.08f && al < l && ac < w; }
static V colour(const Hit *h, V wp) {
  Mat *m = &M[h->m]; Obj *o = &O[h->o]; V q = h->q, c = m->c; float k = 1;
  switch (m->tex) {
    case PLASTER: k = .55f + .75f * fbm(mul(wp, 2.2f)); k *= .8f + .35f * sstep(.35f, .6f, fbm(v(wp.x * 7, wp.y * 1.3f, wp.z * 7))); break;
    case STRIPES: { float s = o->h.x > o->h.z ? q.x : q.z, a = fmodf(fabsf(s + 50) , .24f) / .24f; k = (a < .5f ? 1 : .68f) * (.65f + .6f * fbm(mul(wp, 2.5f))); float b = cosf(a * 12.566f) * cosf(q.y * 19); if (a < .5f && b > .55f) k *= 1.35f; } break;
    case WOOD: { V g = o->h.y >= o->h.x && o->h.y >= o->h.z ? v(q.x * 34, q.y * 2.2f, q.z * 34) : o->h.x >= o->h.z ? v(q.x * 2.2f, q.y * 34, q.z * 34) : v(q.x * 34, q.y * 34, q.z * 2.2f); k = .55f + .8f * fbm(add(g, v(h->o * 3.7f, 0, h->o * 1.3f))); } break;
    case BOARDS: { float s = m->p > 0 ? wp.x : wp.z, l = m->p > 0 ? wp.z : wp.x; int b = floorf(s / .16f); float e = s / .16f - b; l += b * .73f; int j = floorf(l / 1.9f); float f = l / 1.9f - j; k = (.62f + .5f * hash3(b, j, 3)) * (.6f + .7f * fbm(v(s * 22, l * 1.6f, b * 5.f))); if (e < .05f || f < .006f) k *= .25f; } break;
    case TILES: { int a = floorf(wp.x / m->p), b = floorf(wp.z / m->p); float e = wp.x / m->p - a, f = wp.z / m->p - b; k = (.75f + .35f * hash3(a, b, 7)) * (.7f + .5f * fbm(mul(wp, 5))); if (e < .035f || f < .035f) k *= .35f; } break;
    case PAPER: { float a = fmodf(q.y / o->h.y * 9 + 90, 1); k = h->side == 2 && a < .3f && fabsf(q.x) < o->h.x * (.45f + .4f * hash3(floorf(q.y / o->h.y * 9 + 90), h->o, 1)) ? .45f : .85f + .3f * fbm(mul(wp, 9)); } break;
    case PRINT: { float x = q.x / o->h.x, y = q.y / o->h.y, r = sqrtf(x * x + y * y); if (fabsf(x) > .8f || fabsf(y) > .8f) k = 1.5f; else { float n = 0; for (int i = 1; i < 5; i++) if (fabsf(r - i * .17f) < .022f) n = 1; if (r < .7f && (fabsf(x) < .015f || fabsf(y) < .015f)) n = 1; k = n ? .35f : 1.1f; } } break;
    case CLOTH: k = .7f + .5f * fbm(v(wp.x * 9, wp.y * 1.2f, wp.z * 9)); break;
    case RUG: { float x = fabsf(q.x) / o->h.x, z = fabsf(q.z); k = x > .86f ? .5f : x > .78f ? 1.7f : .8f + .5f * (fmodf(z + x * o->h.x, .3f) < .06f) + .3f * fbm(mul(wp, 12)); } break;
    case MOON: { float x = q.x / o->h.x, y = q.z / o->h.x, r = sqrtf(x * x + y * y); if (h->side) { k = .4f; break; } float f = fbm(v(x * 2.4f + 7, y * 2.4f, 3)), s = sstep(.42f, .56f, f); k = mix(.45f, 1.05f, s) * (.8f + .3f * fbm(v(x * 14, y * 14, 1))); for (int i = 0; i < 14; i++) { float a = hash3(i, 1, 1) * 6.28f, b = sqrtf(hash3(i, 2, 1)) * .85f, s2 = .03f + .08f * hash3(i, 3, 1), e = hypotf(x - b * cosf(a), y - b * sinf(a)) / s2; if (e < 1) k *= .75f; else if (e < 1.25f) k *= 1.25f; } if (r > .94f) k = .35f; } break;
    case DIAL: { if (h->side) { k = .3f; break; } float x = q.x / o->h.x, y = -q.z / o->h.x, r = sqrtf(x * x + y * y), a = atan2f(x, y); k = 1; float t = a / 6.2831853f * 12, f = fabsf(t - roundf(t)), u = a / 6.2831853f * 60, g = fabsf(u - roundf(u)); int big = ((int)roundf(t) + 12) % 3 == 0;
        if (r > .93f) { c = v(.25f, .19f, .08f); break; } if (r > .62f && r < .86f && f * r < (big ? .10f : .055f)) k = .06f; if (r > .88f && r < .91f && g < .2f) k = .25f; if (r < .56f && r > .54f) k = .5f;
        if (m->p >= 0) { float w = m->p * 6.2831853f / 12; if (hands(x, y, w, .46f, .045f) || hands(x, y, w * 12, .76f, .03f)) k = .03f; } k *= .85f + .2f * fbm(v(x * 5, y * 5, h->o)); } break;
  }
  return mul(c, k);
}

/* ---- light ---- */
typedef unsigned long long U; static inline float rnd(U *s) { *s ^= *s << 13; *s ^= *s >> 7; *s ^= *s << 17; return (*s >> 40) / 16777216.f; }
static V around(V n, U *s) { float a = 6.2831853f * rnd(s), z = 1 - 2 * rnd(s), r = sqrtf(fmaxf(0, 1 - z * z)); V d = add(n, v(r * cosf(a), r * sinf(a), z)); return len(d) < 1e-4f ? n : norm(d); }
static V shade(V ro, V rd, U *s) {
  V sum = {0, 0, 0}, thr = {1, 1, 1}; int straight = 1;
  for (int b = 0; b < 4; b++) {
    Hit h; if (!trace(ro, rd, &h, 1e8f)) return add(sum, had(thr, sky));
    Mat *m = &M[h.m]; V p = add(ro, mul(rd, h.t)), c = colour(&h, p); if (m->glow > 0) { if (straight) sum = add(sum, had(thr, mul(c, m->glow))); return sum; }
    V o = add(p, mul(h.n, 1e-3f)); float fres = m->shine * (.25f + .75f * powf(1 - fabsf(dot(rd, h.n)), 4));
    if (m->shine > 0 && rnd(s) < fres) { V r = sub(rd, mul(h.n, 2 * dot(rd, h.n))); rd = norm(add(r, mul(around(v(0, 0, 0), s), .06f + .22f * (1 - m->shine)))); if (dot(rd, h.n) <= 0) return sum; ro = o; straight = 1; continue; }
    thr = had(thr, c);
    for (int i = 0; i < nL; i++) {
      V q = add(L[i].p, mul(around(v(0, 0, 0), s), L[i].r)), d = sub(q, o); float r2 = dot(d, d), r = sqrtf(r2); d = mul(d, 1 / r); float k = dot(d, h.n); if (k <= 0) continue;
      if (!trace(o, d, 0, r - .02f)) { sum = add(sum, had(thr, mul(L[i].c, k / r2))); if (m->shine > 0) { V hv = norm(sub(d, rd)); sum = add(sum, mul(L[i].c, m->shine * .35f * powf(fmaxf(0, dot(hv, h.n)), 60) / r2)); } }
    }
    rd = around(h.n, s); ro = o; straight = 0; if (b > 0) { float k = fmaxf(thr.x, fmaxf(thr.y, thr.z)); if (rnd(s) > k) return sum; thr = mul(thr, 1 / k); }
  }
  return sum;
}

/* ---- camera ---- */
static void look(float x, float y, float z, float tx, float ty, float tz, float fov, float roll) {
  eye = v(x, y, z); fw = norm(sub(v(tx, ty, tz), eye)); rt = norm(cross(v(0, 1, 0), fw)); up = cross(fw, rt); float a = roll * (float)M_PI / 180; V r = rt; rt = add(mul(r, cosf(a)), mul(up, sinf(a))); up = sub(mul(up, cosf(a)), mul(r, sinf(a))); foc = .5f / tanf(fov * (float)M_PI / 360);
}
static void project(V p, float *x, float *y) { V d = sub(p, eye); float z = dot(d, fw); *x = PXW * (cx + foc * dot(d, rt) / z); *y = PXW * foc * -dot(d, up) / z + 720 * cy; }
static const char *whose = "";                                                          /* more than one clock in the office: a letter before the names */
static void say(const char *n, V p) { float x, y; project(p, &x, &y); printf("\"%s%s\":[%.1f,%.1f],", whose, n, x, y); }

/* ---- furniture ---- */
static int mWood, mDark, mPale, mBrass, mDial, mGlass, mWhite, mWall, mFloor, mCeil, mBlack, mIron, mRed, mSheet, mPaper, mPrint;
static void face(F f, float x, float y, float z, float r, int feature) {               /* a dial that looks to -z, and where it is in the picture */
  int m = feature ? mDial : mat(.62f, .58f, .48f, DIAL, 12 * hash3(nO, 5, 5), .05f, 0); disc(f, m, x, y, z, r, .012f);
  if (feature) { V c = put(f, v(x, y, z - .008f)); say("dial", c); say("dx", put(f, v(x + r, y, z - .008f))); say("dy", put(f, v(x, y + r, z - .008f))); }
}
static void swing(F f, float x, float y, float z, float l, float r) { say("pivot", put(f, v(x, y, z))); say("bob", put(f, v(x, y - l, z))); say("bx", put(f, v(x + r, y - l, z))); say("swung", put(f, v(x + l * .16f, y - l * .987f, z))); }
static void still(F f, float x, float y, float z, float l, float r) { box(f, mBrass, x, y - l / 2, z, .012f, l, .006f); disc(f, mBrass, x, y - l, z, r, .012f); }
static void longcase(F f, int feature) {                                               /* 2.1 m high, looks to -z */
  int w = hash3(nO, 1, 9) > .5f ? mWood : mDark; box(f, w, 0, .23f, 0, .50f, .46f, .30f); box(f, w, 0, .48f, 0, .46f, .05f, .27f); box(f, w, 0, .03f, 0, .54f, .06f, .33f);
  box(f, w, -.165f, .98f, 0, .05f, .98f, .24f); box(f, w, .165f, .98f, 0, .05f, .98f, .24f); box(f, w, 0, .98f, .10f, .34f, .98f, .03f); box(f, w, 0, 1.44f, -.09f, .30f, .06f, .05f); box(f, w, 0, .53f, -.09f, .30f, .06f, .05f); box(f, mBlack, 0, .98f, .08f, .28f, .9f, .01f);
  box(f, w, 0, 1.50f, 0, .52f, .05f, .30f); box(f, w, 0, 1.76f, .02f, .46f, .50f, .24f); box(f, w, 0, 2.03f, 0, .54f, .05f, .32f); box(f, w, 0, 2.09f, 0, .40f, .07f, .24f); ball(f, mBrass, 0, 2.17f, -.05f, .035f, .05f, .035f);
  cone(f, w, -.215f, 1.76f, -.12f, .02f, .48f, 1); cone(f, w, .215f, 1.76f, -.12f, .02f, .48f, 1); face(f, 0, 1.765f, -.108f, .185f, feature);
  for (int i = -1; i < 2; i += 2) cone(f, mBrass, i * .06f, 1.15f + .1f * hash3(nO, 4, 4), -.0f, .022f, .20f, 1);
  if (feature) swing(f, 0, 1.42f, -.04f, .72f, .075f); else still(f, 0, 1.42f, -.02f, .72f, .075f);
}
static void wallclock(F f, int feature) {                                              /* origin: middle of the dial; the wall is at +z */
  box(f, mWood, 0, 0, .02f, .50f, .50f, .12f); box(f, mWood, 0, .28f, .01f, .58f, .06f, .16f); box(f, mWood, 0, .34f, .02f, .34f, .07f, .12f); face(f, 0, 0, -.048f, .21f, feature);
  box(f, mWood, -.17f, -.56f, .02f, .04f, .64f, .12f); box(f, mWood, .17f, -.56f, .02f, .04f, .64f, .12f); box(f, mWood, 0, -.90f, .01f, .42f, .06f, .15f); box(f, mWood, 0, -.96f, .02f, .24f, .07f, .11f); box(f, mBlack, 0, -.56f, .07f, .32f, .64f, .01f);
  if (feature) swing(f, 0, -.24f, 0, .48f, .07f); else still(f, 0, -.24f, 0, .48f, .07f);
}
static void chair(F f, int m) { box(f, m, 0, .45f, 0, .42f, .04f, .42f); for (int i = -1; i < 2; i += 2) { box(f, m, i * .18f, .22f, -.18f, .035f, .44f, .035f); box(f, m, i * .18f, .48f, .19f, .035f, .96f, .035f); } box(f, m, 0, .90f, .19f, .40f, .10f, .025f); box(f, m, 0, .72f, .19f, .40f, .05f, .02f); box(f, m, 0, .2f, -.18f, .36f, .025f, .02f); }
static void stool(F f) { cone(f, mWood, 0, .58f, 0, .19f, .04f, 1); for (int i = 0; i < 4; i++) { float a = i * 1.5708f + .78f; thing(f, CONE, mWood, v(.13f * cosf(a), .28f, .13f * sinf(a)), v(.016f, .29f, .016f), 8 * sinf(a), -8 * cosf(a)); } }
static void table(F f, int m, float w, float d, float h) { box(f, m, 0, h - .02f, 0, w, .045f, d); box(f, m, 0, h - .09f, 0, w - .12f, .10f, d - .12f); for (int i = -1; i < 2; i += 2) for (int j = -1; j < 2; j += 2) box(f, m, i * (w / 2 - .07f), h / 2 - .02f, j * (d / 2 - .07f), .06f, h - .04f, .06f); }
static void cup(F f, float x, float y, float z) { cone(f, mWhite, x, y + .035f, z, .030f, .07f, 1.35f); cone(f, mBlack, x, y + .0706f, z, .036f, .001f, 1); cone(f, mWhite, x, y + .004f, z, .065f, .008f, 1.1f); Obj *o = thing(f, BALL, mWhite, v(x + .045f, y + .038f, z), v(.02f, .022f, .006f), 0, 0); (void)o; }
static void flask(F f, float x, float y, float z) { cone(f, mIron, x, y + .13f, z, .045f, .26f, 1); cone(f, mBrass, x, y + .285f, z, .042f, .06f, .9f); }
static void coat(F f, int m) { ball(f, m, 0, -.13f, 0, .21f, .10f, .10f); Obj *o = cone(f, m, 0, -.62f, 0, .27f, 1.0f, .62f); o->h.z *= .48f; for (int i = -1; i < 2; i += 2) { Obj *a = thing(f, CONE, m, v(i * .235f, -.46f, 0), v(.065f, .34f, .065f), 0, i * 7); a->k = 1; } cone(f, mBlack, 0, -.03f, 0, .05f, .08f, .8f); }
static void picture(F f, float w, float h, int m) { box(f, mDark, 0, 0, 0, w, h, .04f); box(f, m, 0, 0, -.022f, w - .10f, h - .10f, .004f); }
static void window_(F f, float w, float h, int m) { box(f, m, 0, 0, .06f, w, h, .01f); for (int i = -1; i < 2; i++) box(f, mWhite, i * w / 2, 0, 0, i ? .08f : .04f, h + .08f, .08f); for (int i = -1; i < 2; i++) box(f, mWhite, 0, i * h / 2, 0, w + .08f, i ? .08f : .04f, .08f); }
static void door(F f, float open, int m) {                                             /* .95 x 2.1, hinge at the left */
  box(f, mWhite, -.53f, 1.07f, 0, .10f, 2.14f, .14f); box(f, mWhite, .53f, 1.07f, 0, .10f, 2.14f, .14f); box(f, mWhite, 0, 2.17f, 0, 1.16f, .10f, .14f);
  F g = f; g.o = put(f, v(-.47f, 0, -.02f)); g.a += open * (float)M_PI / 180; box(g, m, .47f, 1.05f, 0, .94f, 2.1f, .045f); for (int i = 0; i < 2; i++) for (int j = 0; j < 2; j++) { box(g, m, .27f + i * .40f, .55f + j * .95f, -.025f, .30f, .75f, .02f); box(g, mBlack, .27f + i * .40f, .55f + j * .95f, -.032f, .25f, .70f, .008f); box(g, m, .27f + i * .40f, .55f + j * .95f, -.033f, .22f, .67f, .012f); } ball(g, mBrass, .87f, 1.02f, -.06f, .03f, .03f, .03f);
}
static void room(float x0, float x1, float z0, float z1, float h, int wall, int floor_, int skirt) {
  F f = at(0, 0, 0, 0, 1); float w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2; box(f, floor_, x, -.05f, z, w + .4f, .1f, d + .4f); box(f, mCeil, x, h + .05f, z, w + .4f, .1f, d + .4f);
  box(f, wall, x0 - .1f, h / 2, z, .2f, h, d); box(f, wall, x1 + .1f, h / 2, z, .2f, h, d); box(f, wall, x, h / 2, z1 + .1f, w, h, .2f); box(f, wall, x, h / 2, z0 - .1f, w, h, .2f);
  if (skirt) { box(f, skirt, x0 + .012f, .45f, z, .025f, .9f, d); box(f, skirt, x1 - .012f, .45f, z, .025f, .9f, d); box(f, skirt, x, .45f, z1 - .012f, w, .9f, .025f); box(f, mWhite, x0 + .02f, .92f, z, .045f, .045f, d); box(f, mWhite, x1 - .02f, .92f, z, .045f, .045f, d); box(f, mWhite, x, .92f, z1 - .02f, w, .045f, .045f); }
}
static void lamp(float x, float y, float z, float r, float warm, float power) {        /* a hanging lamp: shade, bulb and light */
  F f = at(x, y, z, 0, 1); cone(f, mIron, 0, .10f, 0, r, .12f, .35f); cone(f, mBlack, 0, .6f, 0, .008f, .9f, 1); int g = mat(1, .75f + .2f * (1 - warm), .4f + .6f * (1 - warm), FLAT, 0, 0, 9 * fminf(1, power)); ball(f, g, 0, .0f, 0, .05f, .06f, .05f);
  light(x, y - .10f, z, .06f, power * 3, power * (3 - 1.0f * warm), power * (3 - 2.0f * warm));
}

/* ---- the rooms. State 0: as at midnight. 1: the visitor is there. 2: afterwards. ---- */
#include "rooms.h"

int main(int n, char **a) {
  if (n < 7) return 2;
  int r = atoi(a[1]), st = atoi(a[2]), spp = atoi(a[5]); W = atoi(a[3]); HH = atoi(a[4]); float ex = 1;
  mWood = mat(.30f, .17f, .09f, WOOD, 0, .25f, 0); mDark = mat(.13f, .08f, .055f, WOOD, 0, .3f, 0); mPale = mat(.50f, .40f, .28f, WOOD, 0, .1f, 0); mBrass = mat(.75f, .56f, .24f, FLAT, 0, .6f, 0); mDial = mat(.80f, .77f, .66f, DIAL, -1, .05f, 0); mGlass = mat(.02f, .03f, .04f, FLAT, 0, .8f, 0); mWhite = mat(.62f, .62f, .60f, PLASTER, 0, .1f, 0);
  mWall = mat(.36f, .37f, .40f, PLASTER, 0, 0, 0); mFloor = mat(.26f, .20f, .16f, BOARDS, 1, .25f, 0); mCeil = mat(.22f, .22f, .23f, PLASTER, 0, 0, 0); mBlack = mat(.012f, .012f, .014f, FLAT, 0, .05f, 0); mIron = mat(.10f, .105f, .11f, FLAT, 0, .5f, 0); mRed = mat(.45f, .04f, .03f, FLAT, 0, .2f, 0); mSheet = mat(.60f, .60f, .60f, CLOTH, 0, 0, 0); mPaper = mat(.72f, .70f, .62f, PAPER, 0, 0, 0); mPrint = mat(.45f, .42f, .34f, PRINT, 0, 0, 0);
  mCoat = mat(.17f, .18f, .19f, CLOTH, 0, .10f, 0); mBoot = mat(.03f, .03f, .035f, FLAT, 0, .5f, 0); mStick = mat(.32f, .2f, .1f, FLAT, 0, .3f, 0); mSkin = mat(.52f, .35f, .27f, FLAT, 0, .05f, 0); mHair = mat(.62f, .62f, .62f, CLOTH, 0, .1f, 0);
  printf("{\"room\":%d,\"state\":%d,", r, st); build(r, st, &ex); printf("\"n\":%d}\n", nO); if (!strcmp(a[6], "-")) return 0; ready();
  int from = n > 8 ? atoi(a[7]) : 0, to = n > 8 ? atoi(a[8]) : W; unsigned char *im = calloc(W * HH, 3);
#pragma omp parallel for schedule(dynamic, 2)
  for (int y = 0; y < HH; y++) for (int x = 0; x < W; x++) {
    if (x < from || x >= to) continue;
    U s = 88172645463325252ULL ^ ((U)(y * W + x + 1) * 2654435761ULL * 40503ULL); for (int i = 0; i < 5; i++) rnd(&s); V c = {0, 0, 0};
    for (int i = 0; i < spp; i++) { float u = (x + rnd(&s)) / W - cx, w = ((y + rnd(&s)) - HH * cy) / W; V d = norm(add(mul(fw, foc), add(mul(rt, u), mul(up, -w)))); V k = shade(eye, d, &s); float mx = fmaxf(k.x, fmaxf(k.y, k.z)), lim = 2.5f; if (mx > lim) k = mul(k, lim / mx); c = add(c, k); }
    for (int k = 0; k < 3; k++) { float q = (&c.x)[k] / spp * ex; q = powf(1 - expf(-q), 1 / 2.2f); im[(y * W + x) * 3 + k] = clampf(q * 255 + rnd(&s) - .5f, 0, 255); }
  }
  FILE *f = fopen(a[6], "wb"); fprintf(f, "P6 %d %d 255\n", W, HH); fwrite(im, 3, W * HH, f); fclose(f); return 0;
}
