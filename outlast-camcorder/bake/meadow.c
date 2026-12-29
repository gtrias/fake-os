/* Renders the water meadow of HUSHWING and the animals in it, once, before the page exists.
   Every picture has two layers: what the moon shows and what the camera's own lamp shows. The page mixes them.
   cc -O3 -march=native -ffast-math -fopenmp meadow.c -lm -o meadow && ./meadow <out-dir> [pano|owl|hedgehog|deer|punt …]
   Everything here is made up for the tribute: the place, the mill, the punt and the animals. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { float x, y, z; } V;
typedef struct { float moon, lamp; } Two;
static V v(float x, float y, float z) { return (V){x, y, z}; }
static V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static V mul(V a, float s) { return v(a.x * s, a.y * s, a.z * s); }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static float len(V a) { return sqrtf(dot(a, a)); }
static V norm(V a) { return mul(a, 1 / (len(a) + 1e-12f)); }
static V mix3(V a, V b, float t) { return add(mul(a, 1 - t), mul(b, t)); }
static float clampf(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
static float smooth(float a, float b, float x) { x = clampf((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static float mixf(float a, float b, float t) { return a + (b - a) * t; }
#define PI 3.14159265f
#define DEG (PI / 180)

/* ---- chance: a stream for building, a hash for noise ---- */
static unsigned seed = 7;
static float rnd(void) { seed = seed * 1664525u + 1013904223u; unsigned r = seed ^ (seed >> 15); r *= 2246822519u; r ^= r >> 13; return (r >> 8) / 16777216.f; }
static float rr(float a, float b) { return a + (b - a) * rnd(); }
static float hash3(int x, int y, int z) { unsigned h = x * 374761393u + y * 668265263u + z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return (h & 0xffffff) / 16777216.f; }
static float noise(V p) {
  int x = floorf(p.x), y = floorf(p.y), z = floorf(p.z); float a = p.x - x, b = p.y - y, c = p.z - z; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
#define H(i, j, k) hash3(x + i, y + j, z + k)
  return mixf(mixf(mixf(H(0,0,0), H(1,0,0), a), mixf(H(0,1,0), H(1,1,0), a), b), mixf(mixf(H(0,0,1), H(1,0,1), a), mixf(H(0,1,1), H(1,1,1), a), b), c);
}
static float fbm(V p, int n) { float s = 0, w = .5f, t = 0; while (n--) { s += w * noise(p); t += w; w *= .5f; p = add(mul(p, 2.03f), v(17.1f, 3.7f, 9.2f)); } return s / t; }

/* ---- the place ---- */
static const V EYE = {0, 1.35f, 0}, LAMP = {.16f, 1.27f, .05f};
static V MOON;
#define WATER -.6f
static V BOWL = {-3.55f, 0, 2.85f};
static float shore(float x) { return 6.1f + 9.5f * smooth(-.6f, -3.6f, x) + .35f * sinf(x * .9f) + 1.6f * smooth(5, 9, x) + .2f * sinf(x * 2.3f + 1); }
#define DEERX 14.2f
static float farshore(float x) { return 16.6f + .8f * sinf(x * .23f + .6f) + .3f * sinf(x * .7f); }
/* the bank is lower where the punt lies */
static float slip(float x) { return smooth(.5f, 1.3f, x) * smooth(5.9f, 4.9f, x); }
static float ground(float x, float z) {
  float near = smooth(.9f, -.7f, z - shore(x)), far = smooth(-.8f, 1.2f, z - farshore(x)), h = WATER - .5f + near * (.5f - WATER) + far * (.45f - WATER * .5f + .02f * (z - 16));
  float b = 1 - smooth(.2f, .75f, hypotf(x - BOWL.x, z - BOWL.z));
  h += (near + far) * (.13f * (fbm(v(x * .55f, 0, z * .55f), 2) - .5f) + .025f * (noise(v(x * 4, 1, z * 4)) - .5f)) * (1 - b);
  return h + .35f * smooth(5.5f, 9, x) * near * smooth(7, 3, z) - .42f * slip(x) * near * smooth(3.4f, 5.6f, z);   /* the bank of the glow-worms */
}

enum { WOOD = 1, BARK, LEAF, GRASS, STONE, IRON, ENAMEL, SPINE, PUNT, REED, DARK, SOIL, WET, FUR, ROPE, SKY };
/* a primitive is a triangle or a cone with round ends */
typedef struct { V a, b, c; float ra, rb; unsigned char kind, mat; float tint; } Prim;
typedef struct { V lo, hi; int left, count; } Node;
typedef struct { Prim *p; int n, cap; Node *nodes; int nn; } Set;
static Set fixed, moving;
static Prim *grow(Set *s) { if (s->n == s->cap) s->p = realloc(s->p, (s->cap = s->cap ? s->cap * 2 : 1024) * sizeof(Prim)); return memset(&s->p[s->n++], 0, sizeof(Prim)); }
static void tri(Set *s, V a, V b, V c, int m, float t) { Prim *p = grow(s); *p = (Prim){a, b, c, 0, 0, 0, m, t}; }
static void quad(Set *s, V a, V b, V c, V d, int m, float t) { tri(s, a, b, c, m, t); tri(s, a, c, d, m, t); }
static void cone(Set *s, V a, V b, float ra, float rb, int m, float t) { Prim *p = grow(s); *p = (Prim){a, b, a, ra, rb, 1, m, t}; }
static void box(Set *s, V o, V x, V y, V z, int m, float t) {   /* centre and three half edges */
  V c[8]; for (int i = 0; i < 8; i++) c[i] = add(o, add(mul(x, i & 1 ? 1 : -1), add(mul(y, i & 2 ? 1 : -1), mul(z, i & 4 ? 1 : -1))));
  static const int f[6][4] = {{0,1,3,2},{4,6,7,5},{0,4,5,1},{2,3,7,6},{0,2,6,4},{1,5,7,3}}; for (int i = 0; i < 6; i++) quad(s, c[f[i][0]], c[f[i][1]], c[f[i][2]], c[f[i][3]], m, t);
}
static void bounds(Prim *p, V *lo, V *hi) {
  float r = p->kind ? fmaxf(p->ra, p->rb) : 1e-5f; V *q[3] = {&p->a, &p->b, &p->c}; *lo = v(1e9, 1e9, 1e9); *hi = v(-1e9, -1e9, -1e9);
  for (int i = 0; i < 3; i++) { lo->x = fminf(lo->x, q[i]->x - r); lo->y = fminf(lo->y, q[i]->y - r); lo->z = fminf(lo->z, q[i]->z - r); hi->x = fmaxf(hi->x, q[i]->x + r); hi->y = fmaxf(hi->y, q[i]->y + r); hi->z = fmaxf(hi->z, q[i]->z + r); }
}
static int axis; static float at(V a) { return axis == 0 ? a.x : axis == 1 ? a.y : a.z; }
static float mid(Prim *p) { return p->kind ? at(p->a) + at(p->b) : (at(p->a) + at(p->b) + at(p->c)) * .6667f; }
static void divide(Set *s, int ni, int from, int n) {
  Node *k = &s->nodes[ni]; V lo = v(1e9, 1e9, 1e9), hi = v(-1e9, -1e9, -1e9), cl = lo, ch = hi;
  for (int i = from; i < from + n; i++) {
    V a, b; bounds(&s->p[i], &a, &b); lo = v(fminf(lo.x, a.x), fminf(lo.y, a.y), fminf(lo.z, a.z)); hi = v(fmaxf(hi.x, b.x), fmaxf(hi.y, b.y), fmaxf(hi.z, b.z));
    V m = mul(add(a, b), .5f); cl = v(fminf(cl.x, m.x), fminf(cl.y, m.y), fminf(cl.z, m.z)); ch = v(fmaxf(ch.x, m.x), fmaxf(ch.y, m.y), fmaxf(ch.z, m.z));
  }
  k->lo = lo; k->hi = hi; V e = sub(ch, cl); axis = e.x > e.y && e.x > e.z ? 0 : e.y > e.z ? 1 : 2;
  if (n <= 4 || at(e) < 1e-6f) { k->left = from; k->count = n; return; }
  float cut = at(cl) + at(ch); int i = from, j = from + n - 1; while (i <= j) { if (mid(&s->p[i]) < cut) i++; else { Prim t = s->p[i]; s->p[i] = s->p[j]; s->p[j--] = t; } }
  int l = i - from; if (l == 0 || l == n) l = n / 2; int c = s->nn; s->nn += 2; k->left = c; k->count = 0; divide(s, c, from, l); divide(s, c + 1, from + l, n - l);
}
static void build(Set *s) { free(s->nodes); s->nodes = malloc(sizeof(Node) * (2 * s->n + 2)); s->nn = 1; if (s->n) divide(s, 0, 0, s->n); }

typedef struct { float t; V n; int mat; float tint; V local; } Hit;
static int strike(Prim *p, V o, V d, Hit *h) {
  if (!p->kind) {
    V e = sub(p->b, p->a), f = sub(p->c, p->a), q = cross(d, f); float det = dot(e, q); if (fabsf(det) < 1e-12f) return 0;
    float inv = 1 / det; V s = sub(o, p->a); float a = dot(s, q) * inv; if (a < 0 || a > 1) return 0; V r = cross(s, e); float b = dot(d, r) * inv; if (b < 0 || a + b > 1) return 0;
    float t = dot(f, r) * inv; if (t < 1e-4f || t >= h->t) return 0; h->t = t; h->n = norm(cross(e, f)); if (dot(h->n, d) > 0) h->n = mul(h->n, -1); h->mat = p->mat; h->tint = p->tint; return 1;
  }
  V ba = sub(p->b, p->a), oa = sub(o, p->a), ob = sub(o, p->b); float ra = p->ra, rb = p->rb, r = ra - rb, m0 = dot(ba, ba), m1 = dot(ba, oa), m2 = dot(ba, d), m3 = dot(d, oa), m5 = dot(oa, oa), m6 = dot(ob, d), m7 = dot(ob, ob), d2 = m0 - r * r;
  float k2 = d2 - m2 * m2, k1 = d2 * m3 - m1 * m2 + m2 * r * ra, k0 = d2 * m5 - m1 * m1 + m1 * r * ra * 2 - m0 * ra * ra, w = k1 * k1 - k0 * k2; if (w < 0) return 0;
  float t = (-sqrtf(w) - k1) / k2, y = m1 - ra * r + t * m2; V n;
  if (y > 0 && y < d2) n = norm(sub(mul(add(oa, mul(d, t)), d2), mul(ba, y)));
  else { float h1 = m3 * m3 - m5 + ra * ra, h2 = m6 * m6 - m7 + rb * rb; if (fmaxf(h1, h2) < 0) return 0; t = 1e9; n = v(0, 1, 0); if (h1 > 0) { t = -m3 - sqrtf(h1); n = mul(add(oa, mul(d, t)), 1 / ra); } if (h2 > 0) { float u = -m6 - sqrtf(h2); if (u < t) { t = u; n = mul(add(ob, mul(d, t)), 1 / fmaxf(rb, 1e-6f)); } } }
  if (t < 1e-4f || t >= h->t) return 0; h->t = t; h->n = n; h->mat = p->mat; h->tint = p->tint; return 1;
}
static int cast(Set *s, V o, V d, Hit *h, int any) {
  if (!s->n) return 0; int stack[96], top = 0, found = 0; V inv = v(1 / (d.x + 1e-12f), 1 / (d.y + 1e-12f), 1 / (d.z + 1e-12f)); stack[top++] = 0;
  while (top) {
    Node *k = &s->nodes[stack[--top]]; float a = (k->lo.x - o.x) * inv.x, b = (k->hi.x - o.x) * inv.x, c = (k->lo.y - o.y) * inv.y, e = (k->hi.y - o.y) * inv.y, f = (k->lo.z - o.z) * inv.z, g = (k->hi.z - o.z) * inv.z;
    float in = fmaxf(fmaxf(fminf(a, b), fminf(c, e)), fminf(f, g)), out = fminf(fminf(fmaxf(a, b), fmaxf(c, e)), fmaxf(f, g)); if (out < fmaxf(in, 0) || in > h->t) continue;
    if (k->count) { for (int i = 0; i < k->count; i++) if (strike(&s->p[k->left + i], o, d, h)) { found = 1; if (any) return 1; } }
    else { V m = sub(s->nodes[k->left + 1].lo, s->nodes[k->left].lo); int far = dot(m, d) > 0; stack[top++] = k->left + far; stack[top++] = k->left + !far; }
  }
  return found;
}

/* ---- the animals: smooth bodies, one kind at a time ---- */
enum { NOBODY, OWL, HEDGEHOG, DEER, OTTERS };
static int who, pose; static V beast; static float beastR, turn; static float rockA; static float ringT;
static float smin(float a, float b, float k) { float h = fmaxf(k - fabsf(a - b), 0) / k; return fminf(a, b) - h * h * k * .25f; }
static float ell(V p, V c, V r) { p = sub(p, c); float k0 = len(v(p.x / r.x, p.y / r.y, p.z / r.z)), k1 = len(v(p.x / (r.x * r.x), p.y / (r.y * r.y), p.z / (r.z * r.z))); return k0 * (k0 - 1) / (k1 + 1e-9f); }
static float cap(V p, V a, V b, float ra, float rb) { V pa = sub(p, a), ba = sub(b, a); float h = clampf(dot(pa, ba) / dot(ba, ba), 0, 1); return len(sub(pa, mul(ba, h))) - mixf(ra, rb, h); }
static V ry(V p, float a) { float c = cosf(a), s = sinf(a); return v(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
static V rz(V p, float a) { float c = cosf(a), s = sinf(a); return v(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
static V rx(V p, float a) { float c = cosf(a), s = sinf(a); return v(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }

/* owl: +z looks at us. poses: head yaw, roll, how much the eyes are shut, wing lifted */
static const float OWLS[][4] = {{0, 0, 1, 0}, {0, 0, 0, 0}, {-62, 4, 0, 0}, {58, -4, 0, 0}, {6, 30, 0, 0}, {4, -22, 0, 0}};
static V owlHead(V p) { p = sub(p, v(0, .315f, .012f)); p = ry(p, -OWLS[pose][0] * DEG); return rz(p, OWLS[pose][1] * DEG); }
static float owl(V p) {
  float d = ell(p, v(0, .165f, 0), v(.088f, .15f, .08f)); V h = owlHead(p);
  float head = smin(ell(h, v(0, 0, -.012f), v(.079f, .078f, .066f)), ell(h, v(0, -.004f, .03f), v(.068f, .069f, .034f)), .02f);
  head = smin(head, cap(h, v(0, .015f, .062f), v(0, -.028f, .071f), .008f, .006f), .015f); d = smin(d, head, .035f);
  for (int s = -1; s <= 1; s += 2) { float lift = OWLS[pose][3] * (s > 0); V a = v(s * .078f, .235f, -.01f), b = lift ? v(s * .27f, .33f, -.03f) : v(s * .082f, .02f, -.045f); d = smin(d, cap(p, a, b, .034f, lift ? .03f : .02f), .025f);
    if (lift) d = smin(d, cap(p, b, v(s * .31f, .12f, -.05f), .03f, .008f), .05f);
    d = smin(d, cap(p, v(s * .035f, .04f, .02f), v(s * .035f, -.005f, .03f), .02f, .012f), .015f); }
  return d;
}
/* deer: +x is forward. poses: neck angle 0 up … 1 at the water, head turned to us */
static const float DEERS[][3] = {{0, 1, 0}, {0, 0, 0}, {.5f, 0, 0}, {1, 0, 0}, {.97f, 0, 1}, {.12f, .75f, 1}};
static V deerHead(V p, V *base) {
  float t = DEERS[pose][0]; V tip = v(mixf(.56f, .78f, t), mixf(1.14f, .14f, t), 0); *base = tip; p = sub(p, tip); p = ry(p, -DEERS[pose][1] * 80 * DEG); return rz(p, mixf(12, 52, t) * DEG);
}
static float deer(V p) {
  float d = cap(p, v(-.3f, .73f, 0), v(.26f, .72f, 0), .165f, .15f); d = smin(d, ell(p, v(-.36f, .74f, 0), v(.17f, .17f, .13f)), .1f);
  V tip, h = deerHead(p, &tip), root = v(.32f, .78f, 0), half = add(mix3(root, tip, .5f), v(.05f, -.03f, 0));
  d = smin(d, cap(p, root, half, .1f, .062f), .12f); d = smin(d, cap(p, half, tip, .062f, .05f), .05f);
  float head = smin(cap(h, v(-.02f, .015f, 0), v(.1f, 0, 0), .058f, .043f), cap(h, v(.1f, 0, 0), v(.185f, -.012f, 0), .038f, .024f), .03f); d = smin(d, head, .03f);
  for (int s = -1; s <= 1; s += 2) {
    float flick = DEERS[pose][2] * (s > 0) * .05f; d = smin(d, ell(rx(sub(h, v(-.055f, .075f, s * .062f)), s * (.75f + flick * 6)), v(-.01f, .045f, 0), v(.022f, .078f, .03f)), .015f);
    d = smin(d, cap(p, v(.24f, .66f, s * .075f), v(.25f + s * .03f, .36f, s * .07f), .06f, .024f), .06f); d = smin(d, cap(p, v(.25f + s * .03f, .36f, s * .07f), v(.24f + s * .04f, .0f, s * .07f), .022f, .016f), .02f);
    d = smin(d, cap(p, v(-.36f, .68f, s * .08f), v(-.33f - s * .05f, .44f, s * .075f), .095f, .034f), .06f); d = smin(d, cap(p, v(-.33f - s * .05f, .44f, s * .075f), v(-.42f - s * .06f, .27f, s * .07f), .032f, .02f), .02f); d = smin(d, cap(p, v(-.42f - s * .06f, .27f, s * .07f), v(-.38f - s * .06f, 0, s * .07f), .019f, .015f), .015f);
  }
  return d;
}
/* hedgehog: +x is forward; the spines are cones of their own. poses: curl, how low the nose is, step */
static const float HOGS[][3] = {{1, 0, 0}, {.45f, .5f, 0}, {0, -.6f, 0}, {0, 1, 0}, {0, .86f, 1}, {0, .1f, 1}};
static float hedgehog(V p) {
  float c = HOGS[pose][0], n = HOGS[pose][1]; float d = ell(p, v(-.01f, mixf(.078f, .084f, c), 0), v(mixf(.125f, .094f, c), mixf(.074f, .084f, c), mixf(.08f, .09f, c)));
  V brow = v(mixf(.1f, .05f, c), mixf(.075f, .06f, c) - n * .012f, 0), nose = v(mixf(.166f, .085f, c), mixf(.062f, .045f, c) - n * .02f, 0);
  d = smin(d, cap(p, brow, nose, .043f, .011f), .03f); d = smin(d, ell(p, nose, v(.011f, .01f, .01f)), .004f);
  for (int s = -1; s <= 1; s += 2) if (c < .8f) { d = smin(d, ell(p, add(brow, v(-.012f, .036f, s * .034f)), v(.008f, .015f, .013f)), .006f); float w = HOGS[pose][2] * .02f * s; d = smin(d, cap(p, v(.065f + w, .035f, s * .05f), v(.075f + w, .004f, s * .055f), .017f, .01f), .01f); d = smin(d, cap(p, v(-.075f - w, .035f, s * .05f), v(-.07f - w, .004f, s * .055f), .018f, .011f), .01f); }
  return d;
}
/* otters in the punt: a back of five points each: end of the tail, root of the tail, hip, chest, head; and the nose */
typedef struct { V p[6]; float s; } Otter;
static Otter pack[4]; static int packs;
static float otter1(V p, const Otter *o) {
  const V *q = o->p; float s = o->s, d = cap(p, q[0], q[1], .008f * s, .034f * s); d = smin(d, cap(p, q[1], q[2], .038f * s, .066f * s), .03f * s); d = smin(d, cap(p, q[2], q[3], .07f * s, .058f * s), .04f * s); d = smin(d, cap(p, q[3], q[4], .052f * s, .043f * s), .04f * s);
  V f = norm(sub(q[5], q[4])), side = norm(cross(v(0, 1, 0), f)), up = cross(f, side); d = smin(d, cap(p, q[4], add(q[4], mul(f, .05f * s)), .05f * s, .034f * s), .02f * s); d = smin(d, ell(p, add(q[4], mul(f, .072f * s)), v(.03f * s, .022f * s, .03f * s)), .012f * s);
  for (int k = -1; k <= 1; k += 2) {
    d = smin(d, len(sub(p, add(q[4], add(mul(side, k * .042f * s), add(mul(up, .034f * s), mul(f, -.012f * s)))))) - .013f * s, .01f * s);
    V low = v(0, -.085f * s, 0); int stand = q[3].y - q[2].y > .12f * s; V fore = stand ? add(mul(f, .05f * s), v(0, -.06f * s, 0)) : low;
    d = smin(d, cap(p, add(q[3], mul(side, k * .04f * s)), add(add(q[3], mul(side, k * .045f * s)), fore), .024f * s, .015f * s), .02f * s); d = smin(d, cap(p, add(q[2], mul(side, k * .045f * s)), add(add(q[2], mul(side, k * .055f * s)), add(low, mul(f, .02f * s))), .034f * s, .02f * s), .02f * s);
  }
  return d;
}
static float body(V w, V *local) {
  V p = ry(sub(w, beast), turn); *local = p;
  switch (who) { case OWL: *local = p = mul(p, 1 / 1.3f); return owl(p) * 1.3f; case DEER: return deer(p); case HEDGEHOG: return hedgehog(p); default: { float d = 1e9; *local = w; for (int i = 0; i < packs; i++) d = fminf(d, otter1(w, &pack[i])); return d; } }
}
static float furry(V w) { V l; float d = body(w, &l); if (d > .02f) return d; float k = who == DEER ? 60 : who == OWL ? 70 : 95; return d - (who == DEER ? .006f : .004f) * (noise(v(l.x * k, l.y * k * .45f, l.z * k)) - .4f); }
static int meet(V o, V d, Hit *h, int any) {
  if (!who) return 0; V oc = sub(o, beast); float b = dot(oc, d), c = dot(oc, oc) - beastR * beastR, w = b * b - c; if (w < 0) return 0; float t = fmaxf(-b - sqrtf(w), .002f), end = fminf(-b + sqrtf(w), h->t);
  for (int i = 0; i < 160 && t < end; i++) {
    float s = furry(add(o, mul(d, t)));
    if (s < .0006f) { if (any) return 1; V p = add(o, mul(d, t)); float e = .0025f; V n = v(furry(add(p, v(e, 0, 0))) - furry(sub(p, v(e, 0, 0))), furry(add(p, v(0, e, 0))) - furry(sub(p, v(0, e, 0))), furry(add(p, v(0, 0, e))) - furry(sub(p, v(0, 0, e)))); h->t = t; h->n = norm(n); h->mat = FUR; h->tint = 1; body(p, &h->local); return 1; }
    t += fmaxf(s * .75f, .0006f);
  }
  return 0;
}
/* what the coat looks like: brightness, and whether it throws the lamp back (eyes) */
static float coat(V l, V n, float *shine) {
  *shine = 0;
  if (who == OWL) {
    V h = owlHead(l); if (h.y > -.085f && l.y > .22f) {
      if (h.z > .018f) {                                                    /* the face: a pale heart with a dark edge */
        float x = fabsf(h.x), y = h.y, r = hypotf((x - .024f) / .043f, (y - .006f) / .056f); if (x < .024f) r = fminf(r, fabsf((y + .012f) / .05f)); if (x < .012f && y > .038f) r = 1.05f;
        float ey = hypotf(x - .029f, y - .008f); if (OWLS[pose][2] < .5f) { if (ey < .0095f) { if (hypotf(x - .031f, y - .0105f) < .0034f) *shine = .9f; return .015f; } } else if (fabsf(y - .006f + 14 * (x - .029f) * (x - .029f)) < .0028f && ey < .014f) return .05f;
        if (x < .007f && y < -.012f && y > -.045f) return .5f; return r < .93f ? 1.0f - .25f * (ey < .016f) : r < 1.1f ? .22f : .6f; }
      return .42f + .3f * noise(mul(l, 160));
    }
    if (fabsf(l.x) > .066f || l.z < -.02f) { float bars = .5f + .5f * sinf(l.y * 170 + 2 * noise(mul(l, 40))); return .3f + .22f * bars + .2f * noise(mul(l, 120)); }
    float dots = noise(v(l.x * 95, l.y * 75, 3)); return dots > .8f ? .4f : .93f;
  }
  if (who == DEER) {
    V tip, h = deerHead(l, &tip); if (len(sub(h, v(.03f, .022f, h.z > 0 ? .046f : -.046f))) < .013f) { *shine = 2.2f; return 1; } if (h.x > .17f && fabsf(h.y) < .04f && len(h) < .24f) return .06f; if (h.x > .12f && len(h) < .2f && h.y < 0) return .9f;
    if (l.x < -.47f && l.y > .62f && l.y < .88f) return .98f; return (.3f + .14f * noise(mul(l, 30))) * (l.y < .62f && n.y < -.3f ? 1.4f : 1) * (l.y < .3f ? .8f : 1);
  }
  if (who == HEDGEHOG) {
    float c = HOGS[pose][0], m = HOGS[pose][1]; V nose = v(mixf(.166f, .085f, c), mixf(.062f, .045f, c) - m * .02f, 0), brow = v(mixf(.1f, .05f, c), mixf(.075f, .06f, c) - m * .012f, 0); if (len(sub(l, nose)) < .0145f) return .03f;
    if (c < .8f && len(sub(l, add(mix3(brow, nose, .32f), v(0, .017f, l.z > 0 ? .029f : -.029f)))) < .0085f) { *shine = 1.3f; return .02f; } return .55f + .2f * noise(mul(l, 200));
  }
  float best = 1e9; int k = 0; for (int i = 0; i < packs; i++) { float d = otter1(l, &pack[i]); if (d < best) { best = d; k = i; } }
  const Otter *o = &pack[k]; V f = norm(sub(o->p[5], o->p[4])), side = norm(cross(v(0, 1, 0), f)), up = cross(f, side), q = mul(sub(l, o->p[4]), 1 / o->s); float a = dot(q, f), b = dot(q, side), c = dot(q, up);
  if (hypotf(fabsf(b) - .025f, c - .021f) < .0088f && a > .025f) { *shine = 2.4f; return 1; } if (a > .086f && fabsf(b) < .014f && c > -.004f) return .04f; if (a > 0 && c < -.004f && a < .13f) return .85f;
  float throat = len(sub(l, mix3(o->p[4], o->p[3], .45f))) / o->s; if (throat < .085f && dot(n, f) > .25f) return .8f; return .34f + .22f * noise(mul(l, 60));
}

/* ---- light ---- */
static int dark(V p, V d, float far) { Hit h = {.t = far}; return cast(&fixed, p, d, &h, 1) || cast(&moving, p, d, &h, 1) || meet(p, d, &h, 1); }
static float sky(V d) {
  float up = fmaxf(d.y, 0), m = dot(d, MOON); V q = mul(d, 1 / (up + .22f)); float c = fbm(v(q.x * 1.5f + 3, 4, q.z * 1.5f), 5), cloud = smooth(.38f, .66f, c);
  float s = .055f + .06f * (1 - up) + .13f * cloud + .10f * powf(fmaxf(m, 0), 6) + .35f * powf(fmaxf(m, 0), 60) * (.6f + cloud) + .7f * powf(fmaxf(m, 0), 900);
  return m > cosf(.62f * DEG) ? 2.4f : s;
}
static int earth(V o, V d, float *t) {
  float s = .25f, last = 0, max = fminf(*t, 90); if (d.y > .02f && o.y > .5f) return 0;
  for (; s < max; s += fmaxf(.05f, fmaxf(s * .012f, (o.y + d.y * s - ground(o.x + d.x * s, o.z + d.z * s)) * .5f))) { V p = add(o, mul(d, s)); if (p.y < ground(p.x, p.z)) { float a = last, b = s; for (int i = 0; i < 12; i++) { float m = (a + b) / 2; p = add(o, mul(d, m)); if (p.y < ground(p.x, p.z)) b = m; else a = m; } *t = b; return 1; } last = s; }
  return 0;
}
static float ripple(V p) { float r = hypotf(p.x - 3.0f, p.z - 7.2f); float ring = ringT > 0 ? .9f * sinf(r * 21 - ringT * 9) * expf(-fabsf(r - ringT * .75f) * 1.6f) / (1 + r) : 0; return .55f * fbm(v(p.x * 1.1f, 0, p.z * 3.1f), 3) + .16f * fbm(v(p.x * 5, 7, p.z * 13), 2) + .03f * ring; }
static Two look(V o, V d, int depth, unsigned *s);
static float chance(unsigned *s) { *s = *s * 1664525u + 1013904223u; unsigned r = *s ^ (*s >> 15); r *= 2246822519u; r ^= r >> 13; return (r >> 8) / 16777216.f; }

static Two look(V o, V d, int depth, unsigned *s) {
  Hit h = {.t = 200}; float t = 200; cast(&fixed, o, d, &h, 0); cast(&moving, o, d, &h, 0); meet(o, d, &h, 0); t = h.t; int soil = earth(o, d, &t); if (soil) { h.t = t; h.mat = SOIL; h.tint = 1; }
  float w = d.y < 0 ? (WATER - o.y) / d.y : 1e9; int wet = !depth && w > 0 && w < h.t; if (wet) { h.t = w; h.mat = WET; } if (h.t >= 199) { h.mat = SKY; }
  V p = add(o, mul(d, h.t)); Two c = {0, 0}; float way = h.t;
  if (h.mat == SKY) c.moon = sky(d);
  else if (wet) {
    float e = .02f, k = .33f, a = ripple(p); V n = norm(v(-(ripple(add(p, v(e, 0, 0))) - a) / e * k * .3f, 1, -(ripple(add(p, v(0, 0, e))) - a) / e * k * .3f)); float cs = fmaxf(-dot(n, d), .02f), fres = .03f + .97f * powf(1 - cs, 5);
    V r = sub(d, mul(n, 2 * dot(n, d))); if (r.y < .01f) r.y = .01f; r = norm(r); c = look(add(p, mul(n, .003f)), r, 1, s); float glint = powf(fmaxf(dot(r, MOON), 0), 500) * 5; c.moon = c.moon * fres * 1.15f + glint * fres + .008f; c.lamp = c.lamp * fres * .9f + .006f;
  } else {
    V n = h.n; float al = .4f, shine = 0, through = 0;
    switch (h.mat) {
      case SOIL: { float e = .04f; n = norm(v(ground(p.x - e, p.z) - ground(p.x + e, p.z), 2 * e, ground(p.x, p.z - e) - ground(p.x, p.z + e))); al = .16f + .2f * fbm(mul(p, 9), 3); if (p.y < WATER + .12f) al *= .5f; break; }
      case WOOD: al = h.tint * (.55f + .75f * fbm(v(p.x * 26, p.y * 1.6f, p.z * 26), 3)) * (.75f + .5f * fbm(mul(p, 1.3f), 3)); if (p.y < .8f) al *= .7f + .3f * smooth(0, .8f, p.y + .4f * noise(mul(p, 5))); n = norm(add(n, mul(v(noise(mul(p, 40)) - .5f, 0, noise(mul(p, 41)) - .5f), .35f))); break;
      case PUNT: { V q = mul(p, 1); al = h.tint * (.6f + .7f * fbm(v(q.x * 2, q.y * 30, q.z * 30), 3)); if (p.y < WATER + .1f) al *= .55f; break; }
      case BARK: al = h.tint * (.35f + 1.0f * fbm(v(p.x * 16, p.y * 4, p.z * 16), 3)); n = norm(add(n, mul(v(noise(mul(p, 21)) - .5f, noise(mul(p, 9)) - .5f, noise(mul(p, 22)) - .5f), .9f))); break;
      case STONE: { float g = fbm(mul(p, 6), 3); al = h.tint * (.5f + .8f * g); n = norm(add(n, mul(v(noise(mul(p, 14)) - .5f, noise(mul(p, 15)) - .5f, noise(mul(p, 16)) - .5f), .8f))); break; }
      case LEAF: al = h.tint; through = .5f; n = norm(add(n, v(0, .5f, 0))); break;
      case GRASS: al = h.tint; through = .5f; n = norm(add(n, v(0, .9f, 0))); break;
      case REED: al = h.tint; through = .3f; break;
      case ENAMEL: al = .95f; break; case IRON: al = .3f; break; case DARK: al = .015f; break; case ROPE: al = .6f; break;
      case SPINE: al = h.tint; break;
      case FUR: al = coat(h.local, n, &shine); break;
    }
    if (dot(n, d) > 0 && h.mat != GRASS && h.mat != LEAF) n = sub(n, mul(d, 1.02f * dot(n, d)));
    V q = add(p, mul(h.mat == SOIL ? n : dot(h.n, d) < 0 ? h.n : mul(h.n, -1), who && h.mat == FUR ? .006f : .002f));
    float nm = dot(n, MOON), lit = through > 0 ? mixf(fmaxf(nm, 0), fabsf(nm), through) + .15f : fmaxf(nm, 0), rim = powf(1 - fabsf(dot(n, d)), 3) * smooth(-.2f, .7f, dot(d, MOON)); if (h.mat == FUR || h.mat == LEAF || h.mat == GRASS) lit += rim * .9f;
    if (lit > .002f && !dark(q, MOON, 60)) c.moon += al * lit * .62f;
    float open = 0; int rays = depth ? 1 : 2; for (int i = 0; i < rays; i++) { float a = 2 * PI * chance(s), u = 2 * chance(s) - 1, r = sqrtf(1 - u * u); V k = norm(add(n, v(r * cosf(a), u, r * sinf(a)))); if (k.y > 0 && !dark(q, k, 6)) open += .09f + .12f * powf(fmaxf(dot(k, MOON), 0), 4); } c.moon += al * open / rays;
    V l = sub(LAMP, p); float far = len(l); l = mul(l, 1 / far); float nl = dot(n, l); nl = through > 0 ? .45f + .55f * fabsf(nl) : fmaxf(nl, 0) * .85f + .15f * (nl > 0); float full = powf(5.0f / (far + 1.1f), 1.25f);
    if (nl > 0 && !dark(q, l, far - .2f)) c.lamp += (al * nl * .92f + shine) * full * (h.mat == ENAMEL ? 1.3f : 1);
  }
  float low = expf(-fmaxf(p.y - WATER, 0) * .8f), haze = h.mat == SKY ? .25f * expf(-fmaxf(d.y, 0) * 14) : (1 - expf(-way * .012f * (.35f + low))) * smooth(5, 18, way) + (1 - expf(-fmaxf(way - 23.4f, 0) * .1f * (.12f + low))) * .75f; if (!depth) { float fog = .125f + .10f * powf(fmaxf(dot(d, MOON), 0), 3); c.moon = c.moon * (1 - haze) + fog * haze; c.lamp = c.lamp * (1 - haze * .7f) + .012f * haze; }
  return c;
}

/* ---- things ---- */
static V trail[8]; static int trails;
static void branch(Set *s, V p, V d, float l, float r, int left, float leaves, float bend, int m) {
  int parts = left > 3 ? 5 : 3; for (int i = 0; i < parts; i++) {
    V side = v(rr(-1, 1), rr(-.7f, .9f), rr(-1, 1)); d = norm(add(d, add(mul(side, .2f), v(0, bend * .1f, 0)))); V q = add(p, mul(d, l / parts)); float r2 = r * (1 - .28f / parts * 1.4f); cone(s, p, q, r, r2, BARK, .55f); p = q; r = r2; if (left == 5 && trails < 8) trail[trails++] = p;
    if (left > 0 && i > 0 && rnd() < .75f) { V o = norm(add(mul(d, .75f), v(rr(-1, 1), rr(-.35f, .8f), rr(-1, 1)))); branch(s, p, o, l * rr(.5f, .75f), r * rr(.42f, .62f), left - 1, leaves, bend, m); }
    if (left <= 1 && leaves > 0) for (int k = 0; k < leaves; k++) { V c = add(p, v(rr(-.3f, .3f), rr(-.3f, .22f), rr(-.3f, .3f))), a = norm(v(rr(-1, 1), rr(-.6f, .6f), rr(-1, 1))), b = norm(cross(a, v(rr(-1, 1), rr(-1, 1), rr(-1, 1)))); float z = rr(.022f, .042f); tri(s, add(c, mul(a, z)), sub(c, add(mul(a, z * .6f), mul(b, z * .55f))), sub(c, sub(mul(a, z * .6f), mul(b, z * .55f))), LEAF, rr(.35f, .62f)); }
  }
  if (left > 0) for (int i = 0; i < 2; i++) branch(s, p, norm(add(d, v(rr(-.7f, .7f), rr(-.3f, .6f), rr(-.7f, .7f)))), l * rr(.6f, .8f), r * .72f, left - 1, leaves, bend, m);
}
static void bush(Set *s, V c, V r, int n, float z, float tint) { for (int i = 0; i < n; i++) { V u = norm(v(rr(-1, 1), rr(-1, 1), rr(-1, 1))); float k = powf(rnd(), .25f) * (.75f + .35f * noise(add(mul(u, 2.2f), c))); V p = add(c, v(u.x * r.x * k, u.y * r.y * k, u.z * r.z * k)), a = norm(v(rr(-1, 1), rr(-1, 1), rr(-1, 1))), b = norm(cross(a, v(rr(-1, 1), rr(-1, 1), rr(-1, 1)))); tri(s, add(p, mul(a, z)), sub(p, add(mul(a, z * .6f), mul(b, z * .6f))), sub(p, sub(mul(a, z * .6f), mul(b, z * .6f))), LEAF, tint * rr(.7f, 1.2f)); } }
static void crown(Set *s, V c, float h, int n, float z) { for (int i = 0; i < 16; i++) { float a = rr(0, 2 * PI), y = rr(-.3f, .3f), k = rr(0, .24f) * (1 - 1.6f * fabsf(y)) * h, r = h * rr(.1f, .21f) * (1.1f - fabsf(y)); bush(s, add(c, v(k * cosf(a), y * h, k * sinf(a))), v(r, r * rr(.6f, .9f), r), n / 11, z, rr(.34f, .5f)); } }
static void blade(Set *s, V p, float h, float w, float tint) {
  float a = rr(0, 2 * PI), b = rr(0, 2 * PI), lean = rr(.1f, .75f) * h; V side = v(cosf(a) * w, 0, sinf(a) * w), m = add(p, v(cosf(b) * lean * .3f, h * .6f, sinf(b) * lean * .3f)), t = add(p, v(cosf(b) * lean, h * rr(.82f, 1), sinf(b) * lean));
  quad(s, sub(p, side), add(p, side), add(m, mul(side, .75f)), sub(m, mul(side, .75f)), GRASS, tint); tri(s, sub(m, mul(side, .75f)), add(m, mul(side, .75f)), t, GRASS, tint);
}
static void plank(Set *s, V a, V b, float w, float d, V out, float tint) { V y = mul(sub(b, a), .5f), x = mul(norm(cross(y, out)), w / 2); box(s, mix3(a, b, .5f), x, y, mul(norm(out), d / 2), WOOD, tint); }

static void mill(Set *s) {
  const float x0 = -9.2f, x1 = -3.4f, z0 = 11.6f, z1 = 16.2f, eave = 2.9f, top = 5.9f, xm = (x0 + x1) / 2; V out = v(0, 0, -1);
  for (float y = -.7f, k = 0; y < .55f; y += .31f, k++) for (float x = x0 - .1f + (fmodf(k, 2) ? .2f : 0); x < x1; ) { float w = rr(.32f, .62f); box(s, v(x + w / 2, y + .15f, z0 + rr(-.03f, .02f)), v(w / 2 - .012f, 0, 0), v(0, .142f, 0), v(0, 0, .16f), STONE, rr(.32f, .6f)); x += w; }
  float doorL = -5.45f, doorR = -4.45f, winL = xm - .42f, winR = xm + .42f, win0 = 3.45f, win1 = 4.35f;
  for (float x = x0; x < x1; x += .205f) { float m = x + .1f, roof = eave + (top - eave) * (1 - fabsf(m - xm) / ((x1 - x0) / 2)) - .05f, lo = .55f - rr(0, .1f), t = rr(.3f, .72f); int d = m > doorL && m < doorR, w = m > winL && m < winR; V o = v(rr(-.03f, .03f), 0, -1);
    if (rnd() < .035f && !w) continue; if (d) lo = 2.35f; float z = z0 - rr(0, .012f);
    if (w) { plank(s, v(x + .1f, lo, z), v(x + .1f, win0, z), .192f, .03f, o, t); plank(s, v(x + .1f, win1, z), v(x + .1f, roof, z), .192f, .03f, o, t); } else plank(s, v(x + .1f, lo, z), v(x + .1f + rr(-.01f, .01f), roof, z), .192f, .03f, o, t); }
  for (float z = z0; z < z1; z += .21f) plank(s, v(x1, -.6f, z), v(x1, eave, z), .2f, .03f, v(1, 0, 0), rr(.3f, .6f));
  quad(s, v(x0, -1, z0 + .35f), v(x1, -1, z0 + .35f), v(x1, eave, z0 + .35f), v(x0, eave, z0 + .35f), DARK, 1); tri(s, v(x0, eave, z0 + .35f), v(x1, eave, z0 + .35f), v(xm, top, z0 + .35f), DARK, 1);
  plank(s, v(winL - .06f, win0 - .02f, z0 - .1f), v(winR + .06f, win0 - .02f, z0 - .1f), .24f, .07f, v(0, 1, .0f), .85f); plank(s, v(winL - .04f, win0, z0 - .04f), v(winL - .04f, win1 + .05f, z0 - .04f), .1f, .06f, out, .7f); plank(s, v(winR + .04f, win0, z0 - .04f), v(winR + .04f, win1 + .05f, z0 - .04f), .1f, .06f, out, .7f); plank(s, v(winL - .12f, win1 + .07f, z0 - .05f), v(winR + .12f, win1 + .07f, z0 - .05f), .11f, .07f, out, .7f);
  plank(s, v(winR + .1f, win0 + .02f, z0 - .1f), v(winR + .1f, win1, z0 - .1f), .5f, .03f, v(.9f, 0, -.6f), .62f);              /* the shutter, open */
  for (int i = 0; i < 5; i++) { float u = i * .19f + .1f; V a = v(doorL + u * .93f, .5f, z0 - .06f - u * .3f); plank(s, a, add(a, v(0, 1.82f, 0)), .18f, .035f, v(.3f, 0, -1), rr(.55f, .95f)); } plank(s, v(doorL, .95f, z0 - .1f), v(doorL + .95f, 1.05f, z0 - .4f), .12f, .03f, v(.3f, 0, -1), .7f); plank(s, v(doorL, 1.9f, z0 - .1f), v(doorL + .95f, 1.95f, z0 - .4f), .12f, .03f, v(.3f, 0, -1), .7f);
  for (int k = -1; k <= 1; k += 2) { V e = v(xm + k * ((x1 - x0) / 2 + .55f), eave - .52f, 0), r = v(xm, top + .1f, 0); V a = v(e.x, e.y, z0 - .5f), b = v(r.x, r.y, z0 - .5f), a2 = v(e.x, e.y, z1 + .3f), b2 = v(r.x, r.y, z1 + .3f); V up = norm(v(k * (top - eave), (x1 - x0) / 2, 0));
    for (int i = 0; i < 17; i++) { float f = i / 17.f, g = f + .078f; V p = add(mix3(a, b, f), mul(up, .05f)), q = mix3(a, b, g), p2 = add(mix3(a2, b2, f), mul(up, .05f)), q2 = mix3(a2, b2, g); quad(s, p, p2, q2, q, WOOD, rr(.3f, .5f)); quad(s, p, p2, add(p2, mul(up, -.05f)), add(p, mul(up, -.05f)), WOOD, .4f); }
    plank(s, add(a, v(0, -.02f, -.02f)), add(b, v(0, -.02f, -.02f)), .2f, .05f, out, .6f); }
  /* the wheel, beside the wall over the channel */
  V c = v(x1 + .75f, .55f, 13.2f); float R = 1.75f; int n = 16; for (int i = 0; i < n; i++) { float a = 2 * PI * i / n, b = 2 * PI * (i + 1) / n; for (int k = -1; k <= 1; k += 2) { V p = add(c, v(k * .4f, R * sinf(a), R * cosf(a))), q = add(c, v(k * .4f, R * sinf(b), R * cosf(b))); plank(s, p, q, .2f, .05f, v(1, 0, 0), .5f); if (i % 2 == 0) plank(s, add(c, v(k * .4f, 0, 0)), p, .11f, .05f, v(1, 0, 0), .5f); } V m = add(c, v(0, R * sinf(a), R * cosf(a))); V rad = v(0, sinf(a), cosf(a)); box(s, m, v(.4f, 0, 0), mul(rad, .2f), mul(v(0, cosf(a), -sinf(a)), .02f), WOOD, .5f); } cone(s, sub(c, v(1, 0, 0)), add(c, v(.55f, 0, 0)), .11f, .11f, WOOD, .5f);
  for (int i = 0; i < 2; i++) cone(s, v(x1 + 1.5f, WATER - .5f, 12.9f + i * .9f), v(x1 + 1.5f, 1.1f, 12.9f + i * .9f), .08f, .07f, WOOD, .5f);
}
static V PUNTC = {3.05f, WATER + .02f, 7.2f};
static V hull(V p) { return add(PUNTC, ry(rx(p, rockA * DEG), .16f)); }        /* x along the punt, turned a little */
static void punt(Set *s) {
  const float L = 1.55f, W = .47f, H = .27f; int n = 12;
  for (int k = -1; k <= 1; k += 2) for (int i = 0; i < n; i++) { float a = -L + 2 * L * i / n, b = -L + 2 * L * (i + 1) / n, la = .16f * powf(fabsf(a / L), 4), lb = .16f * powf(fabsf(b / L), 4); for (int j = 0; j < 2; j++) { V y = v(0, H / 2 - .008f, 0), o = hull(v((a + b) / 2, H * (j - .15f) * .5f + H * .2f + (la + lb) / 2, k * (W + .02f * j))), x = mul(sub(hull(v(b, lb, k * W)), hull(v(a, la, k * W))), .5f); box(s, o, x, mul(y, .5f), v(0, 0, .013f), PUNT, j ? .62f : .5f); } V o = hull(v((a + b) / 2, H * .72f + (la + lb) / 2, k * (W + .015f))), x = mul(sub(hull(v(b, lb, k * W)), hull(v(a, la, k * W))), .5f); box(s, o, x, v(0, .013f, 0), v(0, 0, .035f), PUNT, .95f); }
  for (int k = -1; k <= 1; k += 2) for (int i = 0; i < 4; i++) { V a = hull(v(k * (L - .06f - i * .115f), H * .7f + .16f - i * .03f, -W)), b = hull(v(k * (L - .06f - i * .115f), H * .7f + .16f - i * .03f, W)); box(s, mix3(a, b, .5f), v(.054f, 0, 0), v(0, .012f, 0), mul(sub(b, a), .5f), PUNT, rr(.7f, .95f)); }
  { V a = hull(v(-.15f, H * .62f, -W)), b = hull(v(-.15f, H * .62f, W)); box(s, mix3(a, b, .5f), v(.12f, 0, 0), v(0, .014f, 0), mul(sub(b, a), .5f), PUNT, .85f); } { V a = hull(v(-L + .1f, 0, 0)), b = hull(v(L - .1f, 0, 0)); box(s, mix3(a, b, .5f), mul(sub(b, a), .5f), v(0, .012f, 0), v(0, 0, W), PUNT, .3f); }
  V post = v(1.2f, 0, 6.9f), bow = hull(v(-L + .05f, .32f, 0)), last = v(post.x, -.02f, post.z); for (int i = 1; i <= 8; i++) { float f = i / 8.f; V p = add(mix3(v(post.x, -.02f, post.z), bow, f), v(0, -.13f * sinf(f * PI), 0)); cone(s, last, p, .012f, .012f, ROPE, 1); last = p; }
}
static void place(void) {
  Set *s = &fixed; mill(s);
  cone(s, v(1.2f, WATER - .6f, 6.9f), v(1.17f, .22f, 6.88f), .085f, .078f, BARK, .9f); cone(s, v(5.1f, WATER - .6f, 6.8f), v(5.15f, .05f, 6.78f), .07f, .065f, BARK, .8f);
  for (int i = 0; i < 7; i++) plank(s, v(-.75f + i * .02f, .06f, 5.3f + i * .24f), v(.55f + i * .02f, .05f, 5.32f + i * .24f), .21f, .04f, v(0, 1, 0), rr(.5f, .9f));      /* a landing stage */
  for (int i = 0; i < 4; i++) cone(s, v(-.7f + (i & 1) * 1.25f, WATER - .5f, 5.9f + (i >> 1) * .85f), v(-.7f + (i & 1) * 1.25f, .1f, 5.9f + (i >> 1) * .85f), .05f, .05f, BARK, .8f);
  /* the big tree at the right, the one behind the mill, and two more over the water */
  trails = 0; branch(s, v(6.1f, ground(6.1f, 5.0f) - .2f, 5.0f), norm(v(-.1f, 1, .05f)), 3.4f, .37f, 5, 7, .2f, 0); branch(s, trail[3], norm(v(-.95f, .42f, .25f)), 3.4f, .16f, 4, 9, .25f, 0); branch(s, trail[4], norm(v(-.8f, .6f, -.35f)), 2.9f, .13f, 4, 9, .2f, 0);
  branch(s, v(-10.8f, -.1f, 13.8f), norm(v(.1f, 1, 0)), 4.2f, .34f, 5, 10, .5f, 0); trails = 0; branch(s, v(-9.6f, 0, 6.2f), norm(v(.12f, 1, .1f)), 3.0f, .24f, 5, 12, .4f, 0); branch(s, trail[4], norm(v(.9f, .5f, .1f)), 2.4f, .1f, 4, 12, .2f, 0);
  for (int i = 0; i < 26; i++) { float x = -34 + i * 3.1f + rr(-1, 1), z = 31 + rr(0, 12) + .1f * fabsf(x), h = rr(4, 8); if (x > 14 && x < 21) z += 5; cone(s, v(x, -.4f, z), v(x + rr(-.3f, .3f), h * .7f, z), .2f, .1f, BARK, .5f); crown(s, v(x, h * .7f, z), h, 5200, .13f); bush(s, v(x + rr(-2, 2), .7f, z - 1.5f), v(1.9f, 1.1f, 1.2f), 1500, .11f, .45f); }
  for (int i = 0; i < 6; i++) { float x = 27 + i * 3.6f, z = 20 - i * 3.3f, h = rr(4, 7); cone(s, v(x, -.4f, z), v(x, h * .7f, z), .2f, .1f, BARK, .5f); crown(s, v(x, h * .66f, z), h, 6000, .13f); bush(s, v(x - 1, .6f, z), v(2.2f, 1.2f, 1.8f), 2500, .1f, .45f); }
  for (int i = 0; i < 5; i++) { float x = -14 - i * 2.2f, z = 9.5f - i * 1.9f, h = rr(3, 5); bush(s, v(x, h * .5f, z), v(1.9f, h * .6f, 1.7f), 11000, .07f, .5f); }
  bush(s, v(-10.1f, .75f, 11.0f), v(1.1f, 1.0f, .7f), 9000, .045f, .55f); bush(s, v(9.6f, .9f, 3.4f), v(1.3f, .9f, 1.2f), 16000, .04f, .52f); bush(s, v(11.5f, .9f, 5.4f), v(1.6f, 1.2f, 1.2f), 12000, .05f, .5f);
  /* the bowl that Wren leaves out: enamel, a dark rim */
  BOWL.y = ground(BOWL.x, BOWL.z) + .004f; for (int i = 0; i < 40; i++) { float a = 2 * PI * i / 40, b = 2 * PI * (i + 1) / 40; for (int k = 0; k < 4; k++) { float r0[] = {.068f, .088f, .1f, .108f, .113f}, y0[] = {0, .008f, .022f, .038f, .043f}; V p = add(BOWL, v(r0[k] * cosf(a), y0[k], r0[k] * sinf(a))), q = add(BOWL, v(r0[k] * cosf(b), y0[k], r0[k] * sinf(b))), p1 = add(BOWL, v(r0[k + 1] * cosf(a), y0[k + 1], r0[k + 1] * sinf(a))), q1 = add(BOWL, v(r0[k + 1] * cosf(b), y0[k + 1], r0[k + 1] * sinf(b))); quad(s, p, q, q1, p1, ENAMEL, 1); } cone(s, add(BOWL, v(.114f * cosf(a), .044f, .114f * sinf(a))), add(BOWL, v(.114f * cosf(b), .044f, .114f * sinf(b))), .0035f, .0035f, IRON, 1); V c = add(BOWL, v(0, .027f, 0)); tri(s, c, add(c, v(.103f * cosf(a), 0, .103f * sinf(a))), add(c, v(.103f * cosf(b), 0, .103f * sinf(b))), DARK, 1); }
  /* grass: thick and fine near us, thinner and wider far away */
  for (int i = 0; i < 900000; i++) {
    float r = 1.3f + 13.5f * powf(rnd(), .8f), a = rr(-84, 84) * DEG, x = r * sinf(a), z = r * cosf(a); if (z > shore(x) + .25f) continue; float keep = clampf(2.6f / r, .13f, .9f); if (rnd() > keep) continue; if (x > -9.4f && x < -3.2f && z > 11.4f) continue; if (x > -.85f && x < .7f && z > 5.1f) continue;
    float path = fminf(fabsf((z - 2.6f) * .8f + (x + 3.6f) * .16f + .2f * sinf(x * 1.3f)), hypotf(x - BOWL.x, z - BOWL.z) * .85f), tall = mixf(.045f, .3f, smooth(.22f, .8f, path)) * (.55f + .9f * fbm(v(x * .9f, 2, z * .9f), 2)); if (z > shore(x) - .7f) tall *= 1.35f; tall *= 1 - .72f * slip(x) * smooth(3.2f, 4.6f, z); if (hypotf(x - BOWL.x, z - BOWL.z) < .15f) continue; if (hypotf(x - BOWL.x - .12f, z - BOWL.z - .05f) < .36f) tall *= .45f;
    blade(s, v(x, ground(x, z) - .01f, z), tall * rr(.6f, 1.25f), mixf(.0022f, .009f, smooth(3, 13, r)), rr(.3f, .72f));
  }
  for (int i = 0; i < 260000; i++) { float x = rr(-26, 40), z = farshore(x) + .1f + 17 * powf(rnd(), 2); float g = ground(x, z), by = smooth(.9f, 2.4f, hypotf(x - DEERX + .3f, z - farshore(DEERX))); blade(s, v(x, g - .02f, z), mixf(.3f, 1, by) * rr(.12f, .42f) * (.4f + fbm(v(x * .5f, 1, z * .5f), 2)), .012f, rr(.3f, .65f)); }
  /* reeds, away from the deer and from the punt */
  for (int i = 0; i < 5200; i++) { int far = i > 1500; float x = far ? rr(-6, 34) : rr(7.2f, 15), z = far ? farshore(x) - rr(-.3f, .9f) : shore(x) + rr(-.3f, .9f); if (!far && fabsf(x / z - .82f) < .17f) continue; if (far && (fabsf(x - 14.2f) < 3.1f || noise(v(x * .6f, 5, 2)) < .42f)) continue; float h = rr(.9f, 1.9f) * (far ? .85f : 1); V a = v(x, WATER - .2f, z), b = add(a, v(rr(-.18f, .18f), h, rr(-.18f, .18f))); cone(s, a, b, .007f, .004f, REED, rr(.35f, .6f)); if (rnd() < .16f) cone(s, mix3(a, b, .84f), mix3(a, b, .93f), .019f, .019f, REED, .3f); else blade(s, mix3(a, b, .3f), h * .7f, .009f, rr(.35f, .6f)); }
  for (int i = 0; i < 700; i++) { float x = rr(-3, 6.2f), z = shore(x) + rr(-.12f, .28f); if ((x > .9f && x < 5.3f) || (x > -.95f && x < .75f)) continue; cone(s, v(x, WATER - .1f, z), v(x + rr(-.1f, .1f), WATER + rr(.4f, .95f), z + rr(-.1f, .1f)), .006f, .003f, REED, rr(.35f, .6f)); }
  build(s);
}

/* ---- who is where ---- */
static void spines(void) {
  Set *s = &moving; unsigned keep = seed; seed = 99; float c = HOGS[pose][0];
  for (int i = 0; i < 4200; i++) {
    V u = norm(v(rr(-1, 1), rr(-1, 1), rr(-1, 1))); if (u.y < mixf(-.12f, -.75f, c) || (u.x > mixf(.72f, .93f, c))) continue; V r = v(mixf(.125f, .094f, c), mixf(.074f, .084f, c), mixf(.08f, .09f, c)), p = add(v(-.01f, mixf(.078f, .084f, c), 0), v(u.x * r.x, u.y * r.y, u.z * r.z));
    V n = norm(v(u.x / r.x, u.y / r.y, u.z / r.z)), d = norm(add(n, v(-.75f + rr(-.4f, .4f), rr(-.2f, .3f), rr(-.4f, .4f)))); float l = rr(.02f, .03f); V a = add(beast, ry(p, -turn)), b = add(beast, ry(add(p, mul(d, l * .55f)), -turn)), e = add(beast, ry(add(p, mul(d, l)), -turn)); cone(s, a, b, .0011f, .001f, SPINE, .22f); cone(s, b, e, .001f, .0003f, SPINE, .95f);
  } seed = keep;
}
static Otter otterAt(V a, V b, V c, V d, V e, V nose, float s, int inside) { Otter o = {{a, b, c, d, e, nose}, s}; if (inside) for (int i = 0; i < 6; i++) o.p[i] = hull(o.p[i]); return o; }
/* an otter that sits up on its hind legs at x, z of the punt and looks to a side; and one that lies along the deck */
static Otter upright(float x, float z, float y, float s, float lookx, float lookz) { return otterAt(v(x + .34f * s, y + .02f, z + .05f), v(x + .1f * s, y + .05f * s, z), v(x, y + .09f * s, z), v(x - .015f, y + .3f * s, z - .02f * s), v(x - .02f, y + .42f * s, z - .035f * s), v(x - .02f + lookx * s, y + .41f * s, z - .035f * s + lookz * s), s, 1); }
static Otter lying(float x, float z, float y, float s, float dir) { return otterAt(v(x + dir * .62f * s, y + .02f, z + .06f), v(x + dir * .28f * s, y + .07f * s, z), v(x + dir * .14f * s, y + .1f * s, z), v(x - dir * .12f * s, y + .11f * s, z - .02f), v(x - dir * .25f * s, y + .19f * s, z - .05f * s), v(x - dir * .27f * s, y + .19f * s, z - .17f * s), s, 1); }
static void scene(int kind, int n) {
  who = kind; pose = n; moving.n = 0; rockA = 0; ringT = 0; packs = 0;
  if (kind == OWL) { beast = v(-6.28f, 3.5f, 11.46f); beastR = .62f; turn = 206 * DEG; }
  if (kind == DEER) { beast = v(DEERX, 0, farshore(DEERX) + .3f); beast.y = ground(beast.x, beast.z) - .02f; beastR = 1.5f; turn = -164 * DEG; }
  if (kind == HEDGEHOG) { beast = v(BOWL.x + .15f, 0, BOWL.z + .185f); beast.y = ground(beast.x, beast.z) + .012f; beastR = .24f; turn = -107 * DEG; spines(); }
  if (kind == OTTERS) {
    beast = add(PUNTC, v(0, .3f, 0)); beastR = 2.3f; const float deck = .34f, seat = .2f;
    switch (n) {
      case 0: rockA = 5; ringT = 1.1f; who = NOBODY; break;
      case 1: rockA = -4; ringT = 1.9f; who = NOBODY; break;
      case 2: rockA = 1.5f; pack[0] = lying(.8f, 0, deck - .05f, 1.25f, 1); pack[1] = upright(-1.15f, -.1f, deck, .8f, .02f, -.1f); pack[2] = lying(-.15f, -.05f, seat, .78f, -1); packs = 3; break;
      case 3: rockA = -3; ringT = .5f; pack[0] = lying(.8f, 0, deck - .05f, 1.25f, 1); pack[1] = otterAt(v(-1.25f, .52f, -.35f), v(-1.42f, .6f, -.42f), v(-1.5f, .66f, -.5f), v(-1.6f, .7f, -.62f), v(-1.66f, .67f, -.7f), v(-1.72f, .6f, -.78f), .8f, 1); pack[2] = upright(-.95f, 0, deck - .03f, .78f, -.1f, -.05f); packs = 3; break;
      case 4: rockA = 5; ringT = .8f; pack[0] = upright(1.0f, 0, deck - .05f, 1.25f, -.12f, -.06f); pack[1] = otterAt(v(-1.55f, -.05f, -.75f), v(-1.6f, -.05f, -.85f), v(-1.62f, -.04f, -.92f), v(-1.66f, .02f, -1.0f), v(-1.7f, .09f, -1.05f), v(-1.68f, .1f, -1.16f), .8f, 1); pack[2] = upright(-1.15f, -.1f, deck, .78f, -.06f, -.09f); packs = 3; break;
      case 5: rockA = 0; ringT = 1.7f; pack[0] = upright(1.0f, 0, deck - .05f, 1.25f, -.045f, -.12f); pack[1] = upright(-1.2f, -.12f, deck, .8f, .03f, -.12f); pack[2] = upright(-.72f, .02f, deck - .06f, .78f, .02f, -.12f); packs = 3; break;
    }
  }
  punt(&moving); build(&moving);
}

/* ---- pictures ---- */
static void picture(const char *dir, const char *name, float az, float el, float w, float h, float ppd, int spp) {   /* az, el: left and top edge, in degrees */
  int W = lrintf(w * ppd), H = lrintf(h * ppd); unsigned char *out = malloc(2L * W * H);
#pragma omp parallel for schedule(dynamic, 4)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    unsigned s = (y * 9176u + 77u) * 65537u ^ (x * 7919u); chance(&s); Two c = {0, 0}; int side = lrintf(sqrtf(spp));
    for (int i = 0; i < side * side; i++) { float a = (az + (x + (i % side + chance(&s)) / side) / ppd) * DEG, e = (el - (y + (i / side + chance(&s)) / side) / ppd) * DEG; Two k = look(EYE, v(sinf(a) * cosf(e), sinf(e), cosf(a) * cosf(e)), 0, &s); c.moon += fminf(k.moon, 3); c.lamp += fminf(k.lamp, 2.5f); }
    float n = side * side; out[y * W + x] = lrintf(255 * sqrtf(clampf(c.moon / n, 0, 1))); out[(long)W * H + y * W + x] = lrintf(255 * sqrtf(clampf(c.lamp / n * .72f, 0, 1)));
  }
  char path[512]; snprintf(path, sizeof path, "%s/%s.pgm", dir, name); FILE *f = fopen(path, "wb"); fprintf(f, "P5\n%d %d\n255\n", W, 2 * H); fwrite(out, 1, 2L * W * H, f); fclose(f); free(out); fprintf(stderr, "%s %d x %d\n", name, W, H);
}
int main(int argc, char **argv) {
  if (argc < 2) return fprintf(stderr, "usage: meadow <out-dir> [scale] [name …]\n"), 2;
  float az = 8 * DEG, el = 20.5f * DEG; MOON = v(sinf(az) * cosf(el), sinf(el), cosf(az) * cosf(el)); place(); fprintf(stderr, "%d pieces\n", fixed.n);
  float k = argc > 2 ? atof(argv[2]) : 1; int spp = 4;
#define WANT(x) ({ int w = argc < 4; for (int i = 3; i < argc; i++) w |= !strcmp(argv[i], x); w; })
  char name[32]; if (WANT("pano")) { scene(NOBODY, 0); picture(argv[1], "pano", -75, 27, 150, 58, 28 * k, spp); }
  struct { const char *id; int kind, n; float az, el, w, h, ppd; } T[] = {{"owl", OWL, 6, -31.7f, 14.3f, 6, 6, 64}, {"hedgehog", HEDGEHOG, 6, -54.2f, -13, 9, 6, 60}, {"deer", DEER, 6, 35.6f, .5f, 7.5f, 6.5f, 64}, {"punt", OTTERS, 6, 7, -5.5f, 30, 13, 44}};
  for (int t = 0; t < 4; t++) if (WANT(T[t].id)) for (int i = 0; i < T[t].n; i++) { scene(T[t].kind, i); snprintf(name, sizeof name, "%s-%d", T[t].id, i); picture(argv[1], name, T[t].az, T[t].el, T[t].w, T[t].h, T[t].ppd * k, spp); }
  return 0;
}
