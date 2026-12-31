/* The pictures in the window of HINDSIGHT: four rooms, their people and the small things, drawn by this path tracer.
   Nothing here comes from the game; it is the source of the .webp files beside it. The site does not load it.
   gcc -O3 -march=native -ffast-math -fno-finite-math-only -fopenmp render.c -o render -lm
   ./render <scene> <state> <samples> <out.ppm> [x y w h]        see bake.py for the list */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float x, y, z; } V;
#define V(a, b, c) ((V){(a), (b), (c)})
static V add(V a, V b) { return V(a.x + b.x, a.y + b.y, a.z + b.z); }
static V sub(V a, V b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); }
static V mul(V a, float k) { return V(a.x * k, a.y * k, a.z * k); }
static V had(V a, V b) { return V(a.x * b.x, a.y * b.y, a.z * b.z); }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) { return V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static float len(V a) { return sqrtf(dot(a, a)); }
static V norm(V a) { return mul(a, 1 / len(a)); }
static V mix(V a, V b, float t) { return add(mul(a, 1 - t), mul(b, t)); }
static float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static float smooth(float a, float b, float x) { x = clampf((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static V hex(unsigned h) { V c = V((h >> 16 & 255) / 255.f, (h >> 8 & 255) / 255.f, (h & 255) / 255.f); return V(powf(c.x, 2.2f), powf(c.y, 2.2f), powf(c.z, 2.2f)); }
typedef struct { unsigned long long s; } Rng;
static float rnd(Rng *r) { r->s = r->s * 6364136223846793005ULL + 1442695040888963407ULL; unsigned x = (unsigned)((r->s >> 22 ^ r->s) >> (22 + (r->s >> 61))); return x * 2.3283064e-10f; }

/* ---- noise ---- */
static float h3(int x, int y, int z) { unsigned n = x * 374761393u + y * 668265263u + z * 2147483647u; n = (n ^ n >> 13) * 1274126177u; return (n ^ n >> 16) * 2.3283064e-10f; }
static float noise(V p) {
  int x = floorf(p.x), y = floorf(p.y), z = floorf(p.z); float u = p.x - x, v = p.y - y, w = p.z - z; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
#define L(a, b, t) ((a) + ((b) - (a)) * (t))
  return L(L(L(h3(x, y, z), h3(x + 1, y, z), u), L(h3(x, y + 1, z), h3(x + 1, y + 1, z), u), v), L(L(h3(x, y, z + 1), h3(x + 1, y, z + 1), u), L(h3(x, y + 1, z + 1), h3(x + 1, y + 1, z + 1), u), v), w);
}
static float fbm(V p) { float s = 0, a = .5f; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mul(p, 2.03f); a *= .5f; } return s; }

/* ---- things ---- */
enum { BOX, SPH, CYL, SDF };
enum { PLAIN, WOOD, PLANKS, WALLP, IRON, METAL, GLOW, DUSK, PEAKS, DEEP, KEYS, SHEET, RUG, CLOTH, CORK, DIAL, REEL, BOOKS, CHART, CORRUG, HEXA, YEAR, SCREEN, SPEAKER, GRATE, GLAZE, TAPE, BARS, NET, SKIN };
typedef struct { int kind, tex; V col; float gloss, rough, k; } Mat;           /* gloss: part that is mirrored */
typedef struct { int kind, m; V c, h, ax, ay, az, lo, hi; float r; int id; } Prim;
typedef struct { V p, u, v, col; float r; } Light;                                /* r > 0: ball; else a leaf u x v */
static Prim P[900]; static int np; static Mat M[200]; static int nm; static Light LT[24]; static int nl;
static V AMB; static float EXPO = 1, FOGK = 0; static V FOGC; static int state, sceneId;
static V CAM; static float YAW0 = -85, SPAN = 170; static int W = 1935, H = 512; static float HOR = 184, RAD = 652; static int FLAT = 0; static float LOOK = 2.15f;

static int mat(int tex, unsigned col, float gloss, float rough, float k) { M[nm] = (Mat){0, tex, hex(col), gloss, rough, k}; return nm++; }
static int glow(unsigned col, float k) { int m = mat(GLOW, col, 0, 1, k); return m; }
static void bounds(Prim *q, V e) { q->lo = sub(q->c, e); q->hi = add(q->c, e); }
static Prim *boxr(V c, V h, float yaw, float pitch, float roll, int m) {
  float cy = cosf(yaw), sy = sinf(yaw), cp = cosf(pitch), sp = sinf(pitch), cr = cosf(roll), sr = sinf(roll);
  V x = V(cy, 0, -sy), y = V(0, 1, 0), z = V(sy, 0, cy), y2 = add(mul(y, cp), mul(z, sp)), z2 = sub(mul(z, cp), mul(y, sp)), x3 = add(mul(x, cr), mul(y2, sr)), y3 = sub(mul(y2, cr), mul(x, sr));
  Prim *q = &P[np++]; *q = (Prim){BOX, m, c, h, x3, y3, z2};
  bounds(q, V(fabsf(x3.x) * h.x + fabsf(y3.x) * h.y + fabsf(z2.x) * h.z + 1e-4f, fabsf(x3.y) * h.x + fabsf(y3.y) * h.y + fabsf(z2.y) * h.z + 1e-4f, fabsf(x3.z) * h.x + fabsf(y3.z) * h.y + fabsf(z2.z) * h.z + 1e-4f)); return q;
}
static Prim *box(float x, float y, float z, float w, float h, float d, int m) { return boxr(V(x, y, z), V(w / 2, h / 2, d / 2), 0, 0, 0, m); }   /* centre, whole sizes */
static Prim *boxy(float x, float y, float z, float w, float h, float d, float yaw, int m) { return boxr(V(x, y, z), V(w / 2, h / 2, d / 2), yaw, 0, 0, m); }
static Prim *sph(float x, float y, float z, float r, int m) { Prim *q = &P[np++]; *q = (Prim){SPH, m, V(x, y, z)}; q->r = r; bounds(q, V(r, r, r)); return q; }
static Prim *cyl(V a, V b, float r, int m) {
  Prim *q = &P[np++]; V d = sub(b, a); float l = len(d); V y = mul(d, 1 / l), t = fabsf(y.y) < .9f ? V(0, 1, 0) : V(1, 0, 0), x = norm(cross(t, y)), z = cross(x, y);
  *q = (Prim){CYL, m, mul(add(a, b), .5f), V(r, l / 2, r), x, y, z}; q->r = r; bounds(q, V(fabsf(y.x) * l / 2 + r, fabsf(y.y) * l / 2 + r, fabsf(y.z) * l / 2 + r)); return q;
}
static void cord(V a, V b, V c, float r, int m) { V o = a; for (int i = 1; i <= 9; i++) { float t = i / 9.f; V p = add(add(mul(a, (1 - t) * (1 - t)), mul(b, 2 * t * (1 - t))), mul(c, t * t)); cyl(o, p, r, m); sph(p.x, p.y, p.z, r, m); o = p; } }
static void figure(int id, V at, float yaw, V lo, V hi) { Prim *q = &P[np++]; *q = (Prim){SDF, 0, at, V(yaw, 0, 0)}; q->id = id; q->lo = add(at, lo); q->hi = add(at, hi); }
static void lamp(float x, float y, float z, float r, unsigned col, float k) { LT[nl++] = (Light){V(x, y, z), V(0, 0, 0), V(0, 0, 0), mul(hex(col), k), r}; }
static void pane(V c, V u, V v, unsigned col, float k) { LT[nl++] = (Light){c, u, v, mul(hex(col), k), 0}; }

/* ---- people: soft shapes ---- */
static float smin(float a, float b, float k) { float h = clampf(.5f + .5f * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); }
static float ell(V p, V c, V r) { p = sub(p, c); V q = V(p.x / r.x, p.y / r.y, p.z / r.z), w = V(q.x / r.x, q.y / r.y, q.z / r.z); float k0 = len(q), k1 = len(w); return k0 * (k0 - 1) / (k1 + 1e-9f); }
static float cap(V p, V a, V b, float r0, float r1) { V pa = sub(p, a), ba = sub(b, a); float h = clampf(dot(pa, ba) / dot(ba, ba), 0, 1); return len(sub(pa, mul(ba, h))) - (r0 + (r1 - r0) * h); }
static V turn(V p, float a) { float c = cosf(a), s = sinf(a); return V(c * p.x - s * p.z, p.y, s * p.x + c * p.z); }       /* +a: to its right */
static V nod(V p, float a) { float c = cosf(a), s = sinf(a); return V(p.x, c * p.y + s * p.z, -s * p.y + c * p.z); }
static int MS[12];                                                               /* skin, hair, cloth 1, 2, 3, dark, extra */
static float D; static int DM;
#pragma omp threadprivate(D, DM)
static void put(float d, int m, float k) { if (d < D) DM = m; D = k > 0 ? smin(D, d, k) : fminf(D, d); }
/* the head looks to +z; its middle is the origin */
static void head(V p, int hair) {
  int id3 = hair == 3;
  put(ell(p, V(0, .015f, 0), V(.078f, .108f, .096f)), MS[0], 0); put(ell(p, V(0, -.055f, .03f), V(.055f, .058f, .062f)), MS[0], .03f);
  put(cap(p, V(0, .012f, .09f), V(0, -.022f, .106f), .009f, .014f), MS[0], .014f); put(cap(p, V(-.013f, -.06f, .089f), V(.013f, -.06f, .089f), .005f, .005f), MS[6], .003f); if (id3 && state & 4) put(ell(p, V(0, -.064f, .09f), V(.016f, .009f, .007f)), MS[5], .002f); for (int s = -1; s <= 1; s += 2) put(cap(p, V(s * .013f, -.06f, .089f), V(s * .032f, -.047f, .079f), .0045f, .003f), MS[6], .003f);
  for (int s = -1; s <= 1; s += 2) { put(ell(p, V(s * .079f, -.005f, -.005f), V(.012f, .028f, .018f)), MS[0], .006f); if (id3 && state & 8) put(ell(p, V(s * .031f, .011f, .08f), V(.0175f, .0105f, .013f)), MS[0], .002f); else { put(ell(p, V(s * .031f, .012f, .079f), V(.0165f, .0095f, .013f)), MS[8], 0); put(ell(p, V(s * .031f, .012f, .0885f), V(.0075f, .0085f, .0055f)), MS[5], 0); } put(cap(p, V(s * .017f, .0235f, .087f), V(s * .046f, .021f, .077f), .0045f, .004f), MS[0], .003f); put(cap(p, V(s * .018f, .036f, .092f), V(s * .048f, .036f, .08f), .005f, .004f), MS[1], .005f); }
  if (hair == 0) { put(fmaxf(ell(p, V(0, .04f, -.012f), V(.094f, .104f, .106f)), (p.z - .05f - (p.y - .066f) * 1.1f)), MS[1], .008f); for (int s = -1; s <= 1; s += 2) put(ell(p, V(s * .074f, .012f, .006f), V(.022f, .05f, .036f)), MS[1], .014f); put(ell(p, V(0, .075f, -.1f), V(.05f, .045f, .045f)), MS[1], .02f); }        /* a bun */
  if (hair == 1) { put(fmaxf(ell(p, V(0, .04f, -.008f), V(.092f, .1f, .106f)), .035f - p.y), MS[4], .004f); put(fmaxf(fabsf(len(V(p.x, 0, p.z)) - .092f) - .012f, fabsf(p.y - .045f) - .022f), MS[4], .01f); put(ell(p, V(0, -.07f, .045f), V(.058f, .05f, .056f)), MS[1], .012f); put(ell(p, V(0, 0, -.03f), V(.084f, .085f, .08f)), MS[1], .006f); }   /* a cap and a beard */
  if (hair == 2) { put(fmaxf(ell(p, V(0, .045f, -.02f), V(.092f, .1f, .105f)), .03f - p.y + p.z * .5f), MS[4], .006f); put(ell(p, V(0, .1f, -.09f), V(.066f, .06f, .062f)), MS[4], .03f); }   /* a head cloth */
  if (hair == 3) { float w = .006f * noise(V(p.x * 60, p.y * 22, p.z * 60)) + .004f * sinf(p.x * 120 + p.y * 30); put(fmaxf(ell(p, V(.004f, .04f, -.012f), V(.1f, .112f, .108f)) - w, p.z - .05f - (p.y - .075f) * .9f - fabsf(p.x) * .15f), MS[1], .008f); put(ell(p, V(0, .15f, -.055f), V(.05f, .042f, .05f)) - w, MS[1], .02f); for (int s = -1; s <= 1; s += 2) put(ell(p, V(s * .083f, -.012f, .012f), V(.022f, .062f, .034f)) - w, MS[1], .016f);
    for (int s = -1; s <= 1; s += 2) { V q = sub(p, V(s * .035f, .008f, .1f)); float ring = sqrtf(powf(sqrtf(q.x * q.x + q.y * q.y) - .026f, 2) + q.z * q.z) - .0032f; put(ring, MS[5], 0); } put(cap(p, V(-.009f, .012f, .104f), V(.009f, .012f, .104f), .003f, .003f), MS[5], 0); }   /* short hair and glasses */
}
static float person(int id, V p) {
  D = 1e9f; DM = 0; float a = state & 1 ? .35f : 0, t = 0, b = .5f; if (state & 2) { t = LOOK; b = 0; } else if (state & 1) { a *= LOOK < 0 ? -1 : 1; b = .05f; }
  if (id == 0) {                                                                 /* Marit in her chair; the body looks to +z */
    V u = turn(p, t * .3f * smooth(.45f, 1.1f, p.y));
    put(cap(u, V(0, .5f, -.02f), V(0, .98f, -.05f), .17f, .13f), MS[2], 0); put(ell(u, V(0, .5f, .05f), V(.24f, .16f, .26f)), MS[3], .08f);
    put(cap(u, V(-.1f, .5f, .15f), V(-.1f, .46f, .5f), .11f, .1f), MS[3], .06f); put(cap(u, V(.1f, .5f, .15f), V(.1f, .46f, .5f), .11f, .1f), MS[3], .06f);
    put(cap(p, V(0, .42f, .5f), V(0, .1f, .58f), .19f, .25f), MS[3], .08f); for (int s = -1; s <= 1; s += 2) put(ell(p, V(s * .1f, .05f, .8f), V(.05f, .045f, .11f)), MS[5], 0);
    put(cap(u, V(-.17f, 1.0f, -.04f), V(.17f, 1.0f, -.04f), .085f, .085f), MS[4], .08f); put(ell(u, V(0, .86f, -.07f), V(.25f, .22f, .16f)), MS[4], .05f);     /* shawl */
    for (int s = -1; s <= 1; s += 2) { put(cap(u, V(s * .23f, .97f, -.03f), V(s * .27f, .72f, .08f), .06f, .05f), MS[2], .03f); put(cap(u, V(s * .27f, .72f, .08f), V(s * .07f, .74f, .3f), .048f, .035f), MS[2], .02f); put(ell(u, V(s * .055f, .745f, .33f), V(.035f, .03f, .045f)), MS[0], .01f); }
    put(ell(u, V(0, .66f, .34f), V(.13f, .1f, .05f)), MS[7], .02f); put(cap(u, V(-.16f, .79f, .3f), V(.05f, .74f, .37f), .006f, .006f), MS[6], 0); put(cap(u, V(.16f, .79f, .3f), V(-.05f, .74f, .37f), .006f, .006f), MS[6], 0);
    put(cap(u, V(0, 1.04f, -.05f), V(0, 1.14f, -.03f), .05f, .045f), MS[0], .02f); V h = nod(turn(sub(p, V(0, 1.24f, -.02f)), t + a), b); head(h, 0);
  } else if (id == 1) {                                                          /* Anton, standing at the window */
    V u = turn(p, t * .45f * smooth(.75f, 1.35f, p.y));
    for (int s = -1; s <= 1; s += 2) { put(cap(p, V(s * .1f, .92f, 0), V(s * .12f, .1f, 0), .095f, .07f), MS[3], .02f); put(ell(p, V(s * .12f, .05f, .05f), V(.06f, .06f, .15f)), MS[5], .02f); }
    put(cap(u, V(0, .98f, 0), V(0, 1.36f, 0), .16f, .17f), MS[2], .05f); put(cap(u, V(-.17f, 1.43f, 0), V(.17f, 1.43f, 0), .085f, .085f), MS[2], .07f); put(cap(u, V(0, 1.48f, 0), V(0, 1.55f, .01f), .075f, .07f), MS[2], .02f);
    put(cap(u, V(.24f, 1.41f, 0), V(.33f, 1.17f, .08f), .066f, .055f), MS[2], .03f); put(cap(u, V(.33f, 1.17f, .08f), V(.2f, 1.33f, .3f), .053f, .04f), MS[2], .02f); put(ell(u, V(.18f, 1.36f, .34f), V(.035f, .045f, .04f)), MS[0], .01f);
    put(cap(u, V(-.24f, 1.41f, 0), V(-.3f, 1.13f, .03f), .066f, .055f), MS[2], .03f); put(cap(u, V(-.3f, 1.13f, .03f), V(-.1f, 1.12f, .27f), .053f, .04f), MS[2], .02f); put(ell(u, V(-.07f, 1.12f, .3f), V(.04f, .035f, .045f)), MS[0], .01f);
    V k = nod(sub(u, V(0, 1.15f, .33f)), .7f); put(fmaxf(fmaxf(fabsf(k.x) - .12f, fabsf(k.y) - .16f), fabsf(k.z) - .008f), MS[7], 0);
    V h = nod(turn(sub(p, V(0, 1.68f, .02f)), t + a), b * .55f); head(h, 1);
  } else if (id == 2) {                                                          /* Ife on her stool */
    V u = turn(p, t * .4f * smooth(.6f, 1.2f, p.y));
    put(cap(u, V(0, .66f, 0), V(0, 1.06f, .02f), .16f, .15f), MS[2], 0); put(cap(u, V(-.15f, 1.13f, .02f), V(.15f, 1.13f, .02f), .08f, .08f), MS[2], .07f); put(cap(u, V(-.16f, .9f, .0f), V(.16f, .9f, .0f), .1f, .1f), MS[2], .05f);
    for (int s = -1; s <= 1; s += 2) { put(cap(p, V(s * .09f, .66f, .05f), V(s * .12f, .64f, .45f), .1f, .08f), MS[3], .04f); put(cap(p, V(s * .12f, .64f, .45f), V(s * .12f, .22f, .42f), .075f, .06f), MS[3], .03f); put(ell(p, V(s * .12f, .18f, .48f), V(.05f, .05f, .12f)), MS[5], .02f);
      put(cap(u, V(s * .22f, 1.11f, .02f), V(s * .28f, .88f, .13f), .06f, .05f), MS[2], .03f); put(cap(u, V(s * .28f, .88f, .13f), V(s * .12f, .93f, .42f), .048f, .036f), MS[2], .02f); put(ell(u, V(s * .11f, .935f, .46f), V(.035f, .025f, .05f)), MS[0], .01f); }
    put(cap(u, V(-.1f, 1.12f, -.07f), V(.1f, .8f, -.15f), .02f, .02f), MS[7], .01f); put(cap(u, V(0, 1.18f, .02f), V(0, 1.28f, .03f), .05f, .045f), MS[0], .02f); V h = nod(turn(sub(p, V(0, 1.38f, .05f)), t + a), b * .5f); head(h, 2);
  } else {                                                                       /* Odile, for the call: head and shoulders */
    put(cap(p, V(-.17f, -.27f, -.03f), V(.17f, -.27f, -.03f), .085f, .085f), MS[2], 0); put(cap(p, V(0, -.3f, -.03f), V(0, -.7f, -.03f), .19f, .2f), MS[2], .08f); put(cap(p, V(-.0f, -.2f, -.02f), V(0, -.1f, -.01f), .054f, .048f), MS[0], .02f);
    put(fmaxf(fabsf(len(V(p.x, 0, p.z + .02f)) - .075f + (p.y + .17f) * .3f) - .012f, fabsf(p.y + .175f) - .045f), MS[4], .02f); for (int s = -1; s <= 1; s += 2) put(cap(p, V(s * .05f, -.2f, .055f), V(s * .015f, -.42f, .14f), .014f, .012f), MS[4], .01f);
    put(ell(p, V(.1f, -.33f, .125f), V(.018f, .018f, .01f)), MS[7], 0); V h = nod(turn(p, .16f), .04f); head(h, 3);
  }
  return D;
}
static V toFigure(const Prim *q, V p) { return turn(sub(p, q->c), q->h.x); }

/* ---- hits ---- */
typedef struct { float t; V n, l; int m; const Prim *q; } Hit;
static int slab(V lo, V hi, V o, V i, float t) { float a = (lo.x - o.x) * i.x, b = (hi.x - o.x) * i.x, c = (lo.y - o.y) * i.y, d = (hi.y - o.y) * i.y, e = (lo.z - o.z) * i.z, f = (hi.z - o.z) * i.z, n = fmaxf(fmaxf(fminf(a, b), fminf(c, d)), fminf(e, f)), x = fminf(fminf(fmaxf(a, b), fmaxf(c, d)), fmaxf(e, f)); return x >= fmaxf(n, 0) && n < t; }
static void test(const Prim *q, V o, V d, Hit *h) {
  if (q->kind == SPH) { V c = sub(o, q->c); float b = dot(c, d), e = b * b - dot(c, c) + q->r * q->r; if (e < 0) return; e = sqrtf(e); float t = -b - e; if (t < 1e-3f) t = -b + e; if (t < 1e-3f || t >= h->t) return; h->t = t; h->q = q; h->m = q->m; h->l = sub(add(o, mul(d, t)), q->c); h->n = mul(h->l, 1 / q->r); return; }
  if (q->kind == SDF) {
    V i = V(1 / d.x, 1 / d.y, 1 / d.z); if (!slab(q->lo, q->hi, o, i, h->t)) return; float a = (q->lo.x - o.x) * i.x, b = (q->hi.x - o.x) * i.x, c = (q->lo.y - o.y) * i.y, e = (q->hi.y - o.y) * i.y, f = (q->lo.z - o.z) * i.z, g = (q->hi.z - o.z) * i.z;
    float t = fmaxf(fmaxf(fmaxf(fminf(a, b), fminf(c, e)), fminf(f, g)), 2e-3f), end = fminf(fminf(fminf(fmaxf(a, b), fmaxf(c, e)), fmaxf(f, g)), h->t);
    for (int k = 0; k < 110 && t < end; k++) { V p = toFigure(q, add(o, mul(d, t))); float s = person(q->id, p); if (s < 6e-4f) { int m = DM; float w = 1e-3f; V n = V(person(q->id, V(p.x + w, p.y, p.z)) - person(q->id, V(p.x - w, p.y, p.z)), person(q->id, V(p.x, p.y + w, p.z)) - person(q->id, V(p.x, p.y - w, p.z)), person(q->id, V(p.x, p.y, p.z + w)) - person(q->id, V(p.x, p.y, p.z - w))); n = norm(turn(n, -q->h.x)); if (dot(n, d) > 0) { t += .004f; continue; } h->t = t; h->q = q; h->m = m; h->l = p; h->n = n; return; } t += s * .8f; }
    return;
  }
  V r = sub(o, q->c), lo = V(dot(r, q->ax), dot(r, q->ay), dot(r, q->az)), ld = V(dot(d, q->ax), dot(d, q->ay), dot(d, q->az)); float t; V n;
  if (q->kind == BOX) {
    V i = V(1 / ld.x, 1 / ld.y, 1 / ld.z); float ax = -lo.x * i.x, bx = fabsf(i.x) * q->h.x, ay = -lo.y * i.y, by = fabsf(i.y) * q->h.y, az = -lo.z * i.z, bz = fabsf(i.z) * q->h.z, tn = fmaxf(fmaxf(ax - bx, ay - by), az - bz), tf = fminf(fminf(ax + bx, ay + by), az + bz); if (tn > tf || tf < 1e-3f) return;
    int in = tn < 1e-3f; t = in ? tf : tn; if (t >= h->t) return; if (in) n = tf == ax + bx ? V(ld.x > 0 ? -1 : 1, 0, 0) : tf == ay + by ? V(0, ld.y > 0 ? -1 : 1, 0) : V(0, 0, ld.z > 0 ? -1 : 1); else n = tn == ax - bx ? V(ld.x > 0 ? -1 : 1, 0, 0) : tn == ay - by ? V(0, ld.y > 0 ? -1 : 1, 0) : V(0, 0, ld.z > 0 ? -1 : 1);
  } else {
    float a = ld.x * ld.x + ld.z * ld.z, b = lo.x * ld.x + lo.z * ld.z, c = lo.x * lo.x + lo.z * lo.z - q->r * q->r, e = b * b - a * c; t = 1e9f;
    if (a > 1e-9f && e > 0) { e = sqrtf(e); for (int k = 0; k < 2; k++) { float s = (-b + (k ? e : -e)) / a, y = lo.y + ld.y * s; if (s > 1e-3f && fabsf(y) <= q->h.y) { t = s; n = mul(V(lo.x + ld.x * s, 0, lo.z + ld.z * s), 1 / q->r); break; } } }
    for (int k = -1; k <= 1; k += 2) { float s = (k * q->h.y - lo.y) / ld.y; if (s > 1e-3f && s < t) { float x = lo.x + ld.x * s, z = lo.z + ld.z * s; if (x * x + z * z <= q->r * q->r) { t = s; n = V(0, k, 0); } } }
    if (t >= h->t) return;
  }
  h->t = t; h->q = q; h->m = q->m; h->l = add(lo, mul(ld, t)); h->n = add(add(mul(q->ax, n.x), mul(q->ay, n.y)), mul(q->az, n.z));
}
typedef struct { V lo, hi; int a, b, n; } Node; static Node N[2000]; static int nn, ord[900];
static int axisOf; static int cmp(const void *a, const void *b) { const Prim *p = &P[*(int *)a], *q = &P[*(int *)b]; float x = axisOf == 0 ? p->lo.x + p->hi.x - q->lo.x - q->hi.x : axisOf == 1 ? p->lo.y + p->hi.y - q->lo.y - q->hi.y : p->lo.z + p->hi.z - q->lo.z - q->hi.z; return x < 0 ? -1 : x > 0; }
static int tree(int from, int n) {
  int me = nn++; V lo = V(1e9f, 1e9f, 1e9f), hi = V(-1e9f, -1e9f, -1e9f); for (int i = from; i < from + n; i++) { Prim *q = &P[ord[i]]; lo = V(fminf(lo.x, q->lo.x), fminf(lo.y, q->lo.y), fminf(lo.z, q->lo.z)); hi = V(fmaxf(hi.x, q->hi.x), fmaxf(hi.y, q->hi.y), fmaxf(hi.z, q->hi.z)); }
  N[me].lo = lo; N[me].hi = hi; if (n <= 3) { N[me].a = from; N[me].n = n; return me; } V s = sub(hi, lo); axisOf = s.x > s.y && s.x > s.z ? 0 : s.y > s.z ? 1 : 2; qsort(ord + from, n, sizeof(int), cmp); N[me].n = 0; int a = tree(from, n / 2), b = tree(from + n / 2, n - n / 2); N[me].a = a; N[me].b = b; return me;
}
static int trace(V o, V d, Hit *h) { V i = V(1 / d.x, 1 / d.y, 1 / d.z); int st[64], n = 1; st[0] = 0; h->q = 0; while (n) { Node *k = &N[st[--n]]; if (!slab(k->lo, k->hi, o, i, h->t)) continue; if (k->n) for (int j = 0; j < k->n; j++) test(&P[ord[k->a + j]], o, d, h); else { st[n++] = k->a; st[n++] = k->b; } } return h->q != 0; }

/* ---- surfaces ---- */
static int digit(int d, int x, int y) { static const unsigned short F[10] = {075557, 026227, 071747, 071717, 055711, 074717, 074757, 071122, 075757, 075717}; return F[d] >> ((4 - y) * 3 + (2 - x)) & 1; }
static V sky(float u, float v, int kind) {                                       /* u to the right, v up, -1 … 1 */
  if (kind == DUSK) {
    V c = mix(hex(0xc47a4e), hex(0x1b3056), smooth(-.25f, .75f, v)); c = add(c, mul(hex(0xffcf9a), .5f * expf(-20 * (v + .22f) * (v + .22f)))); c = mix(c, hex(0x5a4a5e), .5f * smooth(.5f, .75f, fbm(V(u * 2.2f, v * 7, 3)))); float hill = -.12f + .2f * fbm(V(u * 2.3f + 9, 0, 1)) - .1f * u; if (v < hill) c = mix(hex(0x232b3b), hex(0x3a3644), smooth(hill - .1f, hill, v)); 
    if (v < -.2f) { float w = noise(V(u * 6 / (.3f - v - .2f), 1 / (.25f - v - .2f) * 5, 2)); c = mix(hex(0x1c2a3e), hex(0xd09468), .1f + .5f * w * w * expf(-3 * u * u)); } float mx = u - .45f, my = v - .62f; if (mx * mx + my * my * .7f < .006f) c = hex(0xfdf3d8); if (fabsf(u + .5f) < .012f && v > -.24f && v < -.02f) c = hex(0x10141c); if (fabsf(v + .22f) < .02f && fabsf(u + .5f) < .1f) c = hex(0x10141c); return mul(c, 1.25f);
  }
  if (kind == PEAKS) {
    V c = mix(hex(0x3b5a8c), hex(0x0b1530), smooth(-.1f, 1, v)); if (h3(floorf(u * 60), floorf(v * 50), 7) > .985f) c = hex(0xe8f0ff); for (int i = 0; i < 3; i++) { float b = .42f - i * .4f + .62f * (fbm(V(u * (1.7f + i * .5f) + i * 7, i, 0)) - .5f) - .25f * fabsf(u - .25f + i * .5f); if (v < b) { float s = smooth(.42f, .6f, fbm(V(u * 7 + v * 5, v * 6, i))); c = mix(mix(hex(0x33496f), hex(0x9fb8dc), s), hex(0x1a2745), i * .22f); } }
    if (fabsf(u - .62f) < .01f && v < .5f) c = hex(0x0a0f1c); if (fabsf(v - .5f) < .012f && fabsf(u - .62f) < .12f) c = hex(0x0a0f1c); return mul(c, .95f);
  }
  V c = mix(hex(0x02141c), hex(0x1b6a72), smooth(-.4f, 1.2f, v + .5f * fbm(V(u * 2, v * 2, 5)))); float f = fbm(V(u * 1.3f + 4, 0, 3)); if (v < -.75f + .7f * f) c = mix(hex(0x031015), hex(0x0d3a40), smooth(-.6f, 0, v)); if (h3(floorf(u * 34), floorf(v * 34), 3) > .988f) c = add(c, hex(0x86f5dd)); return mul(c, .8f);
}
static void surface(const Hit *h, V p, V *alb, V *emi, float *gloss, float *rough, V *n) {
  const Mat *m = &M[h->m]; V l = h->l, c = m->col, hs = h->q->h; *emi = V(0, 0, 0); *gloss = m->gloss; *rough = m->rough; float a;
  switch (m->tex) {
    case GLOW: *emi = mul(c, m->k); break;
    case WOOD: a = fbm(V(p.x * 3 + m->k, p.y * 3, p.z * 3)); a = .5f + .5f * sinf(26 * (hs.x > hs.y && hs.x > hs.z ? l.y + l.z + .02f * l.x : hs.y > hs.z ? l.x + l.z + .02f * l.y : l.x + l.y + .02f * l.z) + 9 * a); c = mul(c, .72f + .35f * a); break;
    case PLANKS: { float w = m->k, u = fabsf(h->n.y) > .5f ? p.x : fabsf(h->n.x) > .5f ? p.z : p.x, v = fabsf(h->n.y) > .5f ? p.z : p.y; int i = floorf(u / w); float f = u / w - i, j = h3(i, 3, 5); a = .5f + .5f * sinf(40 * f + 7 * fbm(V(i * 3.1f + u * 4, v * .9f, j * 9))); c = mul(c, (.62f + .5f * j) * (.78f + .25f * a) * (f < .035f || f > .965f ? .3f : 1)); if (fabsf(h->n.y) > .5f) { float g = v / 1.7f + j; if (g - floorf(g) < .006f) c = mul(c, .35f); } break; }
    case WALLP: a = fbm(mul(p, 2.3f)); c = mul(c, .8f + .35f * a); { float u = (fabsf(h->n.x) > .5f ? p.z : p.x) / .16f, v = p.y / .2f; int i = floorf(u); u -= i; v += i & 1 ? .5f : 0; v -= floorf(v); u -= .5f; v -= .5f; if (fabsf(u) < .03f) c = mul(c, .87f); if (u * u + v * v * 1.6f < .035f && sinf(atan2f(v, u) * 5) > -.2f) c = mul(c, .8f); } break;
    case IRON: c = mul(c, .6f + .7f * fbm(mul(p, 9))); break;
    case METAL: a = fbm(V(p.x * 3, p.y * 11, p.z * 3)); c = mul(c, .68f + .5f * a); { V e = V(hs.x - fabsf(l.x), hs.y - fabsf(l.y), hs.z - fabsf(l.z)); if (h->q->kind == BOX && hs.x > .2f && hs.y > .2f) { float b = fabsf(dot(h->n, h->q->az)) > .5f ? fminf(e.x, e.y) : 1; if (b < .02f) c = mul(c, b < .012f ? 1.35f : .5f); } } break;
    case CORRUG: a = sinf((fabsf(h->n.x) > .5f ? p.z : p.x) * m->k); c = mul(c, (.6f + .35f * a) * (.7f + .5f * fbm(mul(p, 4)))); break;
    case HEXA: { float u = (fabsf(h->n.x) > .5f ? p.z : p.x) / m->k, v = (fabsf(h->n.y) > .5f ? p.z : p.y) / m->k; float x1 = u - floorf(u) - .5f, w = v / 1.732f, y1 = (w - floorf(w) - .5f) * 1.732f, x2 = u + .5f - floorf(u + .5f) - .5f, w2 = w + .5f, y2 = (w2 - floorf(w2) - .5f) * 1.732f; if (x2 * x2 + y2 * y2 < x1 * x1 + y1 * y1) x1 = x2, y1 = y2; float e = .5f - fmaxf(fabsf(x1), fabsf(x1) * .5f + fabsf(y1) * .866f); c = mul(c, (.65f + .6f * fbm(mul(p, 2.2f))) * (e < .035f ? .25f : e < .09f ? 1.35f : 1)); break; }
    case GRATE: { float u = p.x / m->k, v = p.z / m->k; u -= floorf(u); v -= floorf(v); c = mul(c, u < .3f || v < .3f ? 1 : .12f); break; }
    case DUSK: case PEAKS: case DEEP: { float u = l.x / hs.x, v = l.y / hs.y; if (h->q->kind == CYL) { u = l.x / hs.x; v = l.z / hs.x; } *emi = mul(sky(u, v, m->tex), m->k); c = V(0, 0, 0); break; }
    case KEYS: { float u = l.x / .052f; int i = floorf(u), o = ((i % 7) + 7) % 7; u -= i; c = hex(0xe9e0c8); if (u < .08f) c = mul(c, .3f); if (l.z > -hs.z * .15f && (u < .3f && o != 0 && o != 3)) c = hex(0x14100e); if (l.z > -hs.z * .15f && u > .7f && o != 6 && o != 2) c = hex(0x14100e); break; }
    case SHEET: { c = mix(c, hex(0xc9b48c), .4f * fbm(mul(p, 9))); float v = (l.y / hs.y + 1) * 2.5f, f = v - floorf(v); if (fabsf(l.x) < hs.x * .84f && v > .3f && v < 4.7f) { if (f > .25f && f < .75f && (f - .25f) * 10 - floorf((f - .25f) * 10) < .32f) c = mul(c, .6f); float u = l.x * 60; int i = floorf(u); u -= i + .5f; float w = (f - .3f - .4f * h3(i, floorf(v), 4)) * 4; if (u * u * 2 + w * w < .13f) c = mul(c, .15f); } break; }
    case RUG: { float r = sqrtf(l.x * l.x / (hs.x * hs.x) + l.z * l.z / (hs.z * hs.z)); if (h->q->kind == CYL) r = sqrtf(l.x * l.x + l.z * l.z) / hs.x; int i = floorf(r * 9); static const unsigned k[5] = {0x6b2f2a, 0xb08a52, 0x2c4756, 0x7d4a33, 0xc5b28a}; c = mul(hex(k[(i * 3 + 1) % 5]), .55f + .8f * noise(mul(p, 60))); break; }
    case CLOTH: a = noise(V(l.x * m->k, l.y * m->k, l.z * m->k)); c = mul(c, .72f + .5f * a * (.6f + .6f * fbm(mul(l, 7)))); if (m->gloss > .5f) *gloss = 0; break;
    case SKIN: c = mul(c, .92f + .16f * fbm(mul(l, 30))); break;
    case CORK: c = mul(c, .6f + .8f * noise(mul(p, 90))); break;
    case NET: { float u = (l.x + l.y) / .09f, v = (l.x - l.y) / .09f; u -= floorf(u); v -= floorf(v); if (u > .14f && v > .14f) c = mul(c, .3f); break; }
    case DIAL: { float r = sqrtf(l.x * l.x + l.z * l.z) / hs.x, t = atan2f(l.z, l.x); if (h->n.y * 0 + fabsf(l.y) < hs.y * .98f) break; *emi = mul(c, m->k * (r > .92f ? .05f : 1)); if (r > .72f && r < .88f) { float k = t * 12 / 3.14159f; k -= floorf(k); if (k < .25f) *emi = mul(*emi, .1f); } if (r < .7f && fabsf(l.z * .7f - l.x * .7f) < .006f && l.x > 0) *emi = mul(*emi, .05f); if (r < .08f) *emi = V(0, 0, 0); break; }
    case REEL: { float r = sqrtf(l.x * l.x + l.z * l.z) / hs.x, t = atan2f(l.z, l.x) + m->k; c = r < .12f ? hex(0x222222) : r < .62f ? hex(0x4a2c1c) : c; if (r > .2f && r < .9f && cosf(3 * t) > .55f) c = r < .62f ? hex(0x33190f) : mul(c, .3f); break; }
    case BOOKS: { float u = l.x / .045f; int i = floorf(u); u -= i; static const unsigned k[6] = {0x7c2e22, 0x30485a, 0x8d7440, 0x2f4a35, 0x5a2f49, 0xa8926a}; c = hex(k[(int)(h3(i, 1, m->k) * 5.99f)]); if (u < .1f || l.y > hs.y * (1 - .5f * h3(i, 2, 1))) c = mul(c, .15f); if (fabsf(l.y / hs.y - .4f) < .06f) c = mix(c, hex(0xd8b860), .6f); break; }
    case CHART: { float u = l.x / hs.x, v = l.y / hs.y, f = fbm(V(u * 2 + m->k, v * 2, 1)), g = f * 11; g -= floorf(g); c = mix(c, hex(0x5f7f86), smooth(.44f, .47f, f) * .6f); if (g < .09f) c = mul(c, .6f); if (fabsf(u) > .94f || fabsf(v) > .94f) c = hex(0x2a1d14); break; }
    case YEAR: { static const int Y[3][4] = {{1, 8, 9, 3}, {1, 9, 5, 4}, {2, 0, 8, 8}}; float u = l.x / hs.x, v = l.y / hs.y, x = (u + .8f) / 1.6f * 15, y = (.42f - v) / .84f * 5 * 1; int i = floorf(x / 4), k = h->q->id; V b = state >> k & 1 ? hex(0x3fd8b0) : hex(0xf0a02c); float e = .1f + .16f * smooth(.7f, 1, fmaxf(fabsf(u), fabsf(v))); int on = 0; if (x >= 0 && x < 15 && y >= 0 && y < 5 && x - i * 4 < 3) on = digit(Y[k][i], (int)(x - i * 4), (int)y); if (fabsf(u) > .955f || fabsf(v) > .955f) on = 1; *emi = mul(b, m->k * (on ? 1.25f : e)); c = V(0, 0, 0); break; }
    case SCREEN: { float u = l.x / hs.x, v = l.y / hs.y, x = u * 4 + 4, w; int i = floorf(x); x -= i; w = h3(i, m->k * 10, 2); float r = (v + 1) * 6; int j = floorf(r); r -= j; int on = u < 0 ? (r < .4f && (u + 1) < .2f + .7f * h3(j, 5, m->k * 9)) : v < -1 + 1.7f * w && x > .25f; *emi = mul(c, on ? 1.4f : .16f); if (fabsf(u) > .93f || fabsf(v) > .9f) *emi = mul(c, .05f); c = V(.01f, .01f, .01f); break; }
    case SPEAKER: { float u = l.x / .02f, v = l.y / .02f; u -= floorf(u) + .5f; v -= floorf(v) + .5f; if (u * u + v * v < .1f) c = mul(c, .25f); break; }
    case GLAZE: a = fbm(mul(p, 6)); c = mul(c, .8f + .3f * a); if (l.y > hs.y * .35f) c = mix(c, hex(0x5a3a22), .75f); break;
    case TAPE: { float u = l.x / hs.x, v = l.y / hs.y; if (fabsf(u) < .72f && v > -.1f && v < .72f) c = mix(hex(0xe9e4d2), c, .12f); if (fabsf(u) < .55f && (fabsf(v - .45f) < .05f || fabsf(v - .2f) < .05f)) c = hex(0x3a3a40); if (v < -.35f) { float k = u * 5; k -= floorf(k); if (k < .4f) c = mul(c, .35f); } break; }
    case BARS: { float v = l.y / hs.y * 5; v -= floorf(v); *emi = mul(c, v < .5f ? m->k : .02f * m->k); c = V(.02f, .01f, .01f); break; }
    default: break;
  }
  if (h->q->kind == SDF && m->tex == CLOTH) { V q = mul(l, 34); *n = norm(add(*n, mul(V(noise(q) - .5f, noise(V(q.y, q.z, q.x)) - .5f, noise(V(q.z, q.x, q.y)) - .5f), .35f))); }
  *alb = c;
}

/* ---- light ---- */
static V lights(V p, V n, Rng *r, int all) {
  V s = V(0, 0, 0); int from = all ? 0 : (int)(rnd(r) * nl * .9999f), to = all ? nl : from + 1;
  for (int i = from; i < to; i++) {
    Light *k = &LT[i]; V q, d; float w = 1; if (k->r > 0) { float z = 1 - 2 * rnd(r), a = 6.2832f * rnd(r), e = sqrtf(1 - z * z); q = add(k->p, mul(V(e * cosf(a), z, e * sinf(a)), k->r)); } else q = add(k->p, add(mul(k->u, 2 * rnd(r) - 1), mul(k->v, 2 * rnd(r) - 1)));
    d = sub(q, p); float dd = dot(d, d), t = sqrtf(dd); d = mul(d, 1 / t); float c = dot(n, d); if (c <= 0) continue; if (k->r <= 0) { w = -dot(norm(cross(k->u, k->v)), d); if (w <= 0) continue; }
    Hit h = {t - (k->r > 0 ? k->r * 2.2f + .02f : .03f)}; if (h.t > 0 && trace(p, d, &h)) continue; s = add(s, mul(k->col, c * w / (dd + .02f) * (all ? 1 : nl)));
  }
  return s;
}
static V ball(Rng *r) { for (;;) { V v = V(2 * rnd(r) - 1, 2 * rnd(r) - 1, 2 * rnd(r) - 1); if (dot(v, v) < 1) return v; } }
typedef struct { V a, n; float z; } Guide;
static V shade(V o, V d, Rng *r, float *cover, Guide *gd) {
  V sum = V(0, 0, 0), thr = V(1, 1, 1); int direct = 1; float first = 0;
  for (int b = 0; b < 5; b++) {
    Hit h = {1e9f}; if (!trace(o, d, &h)) { if (!b) { *cover = 0; return sum; } return add(sum, had(thr, mul(AMB, 1.5f))); } if (!b) first = h.t;
    V p = add(o, mul(d, h.t)), n = dot(h.n, d) > 0 ? mul(h.n, -1) : h.n, a, e; float g, q; surface(&h, p, &a, &e, &g, &q, &n); if (direct) sum = add(sum, had(thr, e)); else if (M[h.m].tex == BARS || M[h.m].tex == SCREEN || M[h.m].tex == YEAR) sum = add(sum, had(thr, mul(e, .4f)));
    if (!b) { gd->a = add(gd->a, dot(e, e) > 0 ? V(1, 1, 1) : a); gd->n = add(gd->n, n); gd->z += h.t; } if (dot(a, a) < 1e-6f && g <= 0) break; float f = g > 0 ? g + (1 - g) * powf(1 - fabsf(dot(n, d)), 5) : 0; p = add(p, mul(n, 1.5e-3f));
    if (rnd(r) < f) { d = norm(add(sub(d, mul(n, 2 * dot(d, n))), mul(ball(r), q))); if (dot(d, n) < 0) d = sub(d, mul(n, 2 * dot(d, n))); if (g > .5f) thr = had(thr, mix(V(1, 1, 1), a, .6f)); direct = 1; o = p; continue; }
    V l = had(thr, had(a, lights(p, n, r, b == 0))); if (b) { float m = fmaxf(l.x, fmaxf(l.y, l.z)); if (m > 1.5f) l = mul(l, 1.5f / m); } sum = add(sum, l); sum = add(sum, had(thr, had(a, AMB))); thr = had(thr, a); direct = 0; d = norm(add(n, mul(norm(ball(r)), .999f))); o = p; float m = fmaxf(thr.x, fmaxf(thr.y, thr.z)); if (b > 1) { if (rnd(r) > m) break; thr = mul(thr, 1 / m); }
  }
  if (FOGK > 0) { float f = 1 - expf(-FOGK * first); sum = mix(sum, FOGC, f); } return sum;
}
#include "rooms.h"

/* the noise of few samples is smoothed along surfaces: light without colour, five steps with holes */
static void quiet(V *c, Guide *g, int w, int h) {
  V *t = malloc(w * h * sizeof(V)); for (int i = 0; i < w * h; i++) c[i] = V(c[i].x / (g[i].a.x + .03f), c[i].y / (g[i].a.y + .03f), c[i].z / (g[i].a.z + .03f));
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { float a[9]; int n = 0, i = y * w + x; for (int v = -1; v <= 1; v++) for (int u = -1; u <= 1; u++) { int X = x + u, Y = y + v; if ((u || v) && X >= 0 && Y >= 0 && X < w && Y < h) a[n++] = dot(c[Y * w + X], V(.3f, .6f, .1f)); } for (int k = 0; k < 3; k++) for (int j = k + 1; j < n; j++) if (a[j] > a[k]) { float q = a[k]; a[k] = a[j]; a[j] = q; } float l = dot(c[i], V(.3f, .6f, .1f)); t[i] = l > a[2] * 1.05f ? mul(c[i], a[2] * 1.05f / l) : c[i]; }
  memcpy(c, t, w * h * sizeof(V)); static const float K[3] = {.375f, .25f, .0625f};
  for (int s = 0; s < 4; s++) { int d = 1 << s; float sl = .34f / (1 + s * .8f);
#pragma omp parallel for
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { int i = y * w + x; V sum = V(0, 0, 0); float ws = 0, l = dot(c[i], V(.3f, .6f, .1f)); for (int v = -2; v <= 2; v++) for (int u = -2; u <= 2; u++) { int X = x + u * d, Y = y + v * d; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; int j = Y * w + X; float q = dot(sub(g[i].a, g[j].a), sub(g[i].a, g[j].a)), m = dot(sub(g[i].n, g[j].n), sub(g[i].n, g[j].n)), z = fabsf(g[i].z - g[j].z) / (.05f + .02f * d), k = fabsf(l - dot(c[j], V(.3f, .6f, .1f))) / (sl * (l + .05f) + 1e-4f); float f = K[abs(u)] * K[abs(v)] * expf(-q * 6 - m * 9 - z - k); sum = add(sum, mul(c[j], f)); ws += f; } t[i] = mul(sum, 1 / ws); } memcpy(c, t, w * h * sizeof(V)); }
  for (int i = 0; i < w * h; i++) c[i] = V(c[i].x * (g[i].a.x + .03f), c[i].y * (g[i].a.y + .03f), c[i].z * (g[i].a.z + .03f)); free(t);
}
int main(int argc, char **argv) {
  sceneId = atoi(argv[1]); state = atoi(argv[2]); int spp = atoi(argv[3]); rooms(sceneId); int x0 = 0, y0 = 0, w = W, h = H; if (argc > 8) { x0 = atoi(argv[5]); y0 = atoi(argv[6]); w = atoi(argv[7]); h = atoi(argv[8]); }
  for (int i = 0; i < np; i++) ord[i] = i; tree(0, np); unsigned char *out = malloc(w * h * 4); V *pic = malloc(w * h * sizeof(V)); Guide *gd = calloc(w * h, sizeof(Guide)); float *cover = malloc(w * h * sizeof(float));
#pragma omp parallel for schedule(dynamic, 2)
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
    Rng r = {(unsigned long long)(x + x0) * 9781 + (unsigned long long)(y + y0) * 6271 * 65537 + 17}; for (int i = 0; i < 4; i++) rnd(&r); V s = V(0, 0, 0); float cov = 0;
    for (int i = 0; i < spp; i++) {
      float px = x + x0 + rnd(&r), py = y + y0 + rnd(&r), up = (HOR - py) / RAD; V d; if (FLAT) d = norm(V((px - W / 2.f) / RAD, up, 1)); else { float a = (YAW0 + px / W * SPAN) * .0174533f; d = norm(V(sinf(a), up, cosf(a))); }
      float c = 1; Guide one = {{0, 0, 0}, {0, 0, 0}, 0}; V k = shade(CAM, d, &r, &c, &one); float m = fmaxf(k.x, fmaxf(k.y, k.z)); if (!(m >= 0 && m < 1e6f && fabsf(one.n.x + one.n.y + one.n.z + one.a.x + one.a.y + one.a.z + one.z) < 1e6f)) continue; Guide *gg = &gd[y * w + x]; gg->a = add(gg->a, one.a); gg->n = add(gg->n, one.n); gg->z += one.z; if (m > 6) k = mul(k, 6 / m); s = add(s, k); cov += c;
    }
    Guide *g = &gd[y * w + x]; g->a = mul(g->a, 1.f / spp); g->n = mul(g->n, 1.f / spp); g->z /= spp; pic[y * w + x] = mul(s, 1.f / spp); cover[y * w + x] = cov / spp;
  }
  if (!getenv("RAW")) quiet(pic, gd, w, h);
  for (int j = 0; j < w * h; j++) { V s = mul(pic[j], EXPO); float c[3] = {s.x, s.y, s.z}, a = cover[j]; for (int i = 0; i < 3; i++) { float v = a > 0 ? c[i] / a : 0; v = v * (2.51f * v + .03f) / (v * (2.43f * v + .59f) + .14f); out[j * 4 + i] = 255 * powf(clampf(v, 0, 1), 1 / 2.2f) + .5f; } out[j * 4 + 3] = 255 * a + .5f; }
  FILE *f = fopen(argv[4], "wb"); fprintf(f, "P7\nWIDTH %d\nHEIGHT %d\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n", w, h); fwrite(out, 4, w * h, f); fclose(f); return 0;
}
