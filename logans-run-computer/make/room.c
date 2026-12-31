/* Draws the hall of DOMEWARDEN: a small ray tracer with its own model, no film picture in it.
   The places come from two frontal frames: one-point perspective, its vanishing point, and ribs that turn out to stand 3.02 m apart in both.
   Each lamp group is written apart (floats), so that the page can turn the groups up and down. Compiled and run by make/pictures.py.
   room <hall|tray> <width> <samples> <out.f32> */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define G 7 /* 0 house, 1 clouds, 2 white, 3 amber, 4 cyan, 5 red, 6 daylight in the open door */
typedef struct { double x, y, z; } V;
typedef struct { float c[G][3]; } Rad;
static V v(double x, double y, double z) { return (V){x, y, z}; }
static V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static V mul(V a, double k) { return v(a.x * k, a.y * k, a.z * k); }
static double dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static V norm(V a) { return mul(a, 1 / sqrt(dot(a, a))); }
static double clamp(double x, double a, double b) { return x < a ? a : x > b ? b : x; }
static double step2(double a, double b, double x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static __thread unsigned long long seed;
static double rnd(void) { seed ^= seed << 13; seed ^= seed >> 7; seed ^= seed << 17; return (seed >> 11) * 0x1p-53; }
static double hash(int a, int b) { unsigned h = a * 374761393u + b * 668265263u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffff) / 65535.; }

enum { FLOOR, WALL, GREEN, GLASSWALL, PANEL, GREY, BLACK, METAL, EMIT, CONSOLE, MINT, CLEAR, SKY, CEIL };
typedef struct { int kind; V o, u, w, n; double lu, lw, r; int mat, id; } P; /* kind 0: parallelogram o + a u + b w; 1: upright open cylinder o, r, height lw; 2: flat disc; 3: cone, tip at o, height lw up (lu = 1) or down (-1) */
static P prim[400]; static int np;
typedef struct { V o, u, w, n; int g; float c[3]; } Light;
static Light light[40]; static int nl;
static int tray; static V eye; static double F, CX, CY, W1 = 1920;
static const double D = 1.2244898; /* the frames were measured on a picture 1568 wide */
static V at(double px, double py, double z) { return v(eye.x + (px * D - CX) / F * (z - eye.z), eye.y + (CY - py * D) / F * (z - eye.z), z); } /* the point under a pixel, at depth z */
static void rect(V o, V a, V b, int mat, int id) { P *p = &prim[np++]; *p = (P){.kind = 0, .o = o, .lu = sqrt(dot(a, a)), .lw = sqrt(dot(b, b)), .mat = mat, .id = id}; p->u = norm(a); p->w = norm(b); p->n = norm(cross(a, b)); double k = dot(p->u, p->w), q = 1 / (1 - k * k); V x = p->u, y = p->w; p->u = mul(sub(x, mul(y, k)), q); p->w = mul(sub(y, mul(x, k)), q); }
static void tube(V o, double r, double h, int mat, int id) { prim[np++] = (P){.kind = 1, .o = o, .r = r, .lw = h, .mat = mat, .id = id}; }
static void disc(V o, double r, int mat, int id) { prim[np++] = (P){.kind = 2, .o = o, .r = r, .n = v(0, 1, 0), .mat = mat, .id = id}; }
static void cone(double x, double y, double z, double r, double h, int mat, int id, int up) { prim[np++] = (P){.kind = 3, .o = v(x, y, z), .r = r, .lw = h, .lu = up, .mat = mat, .id = id}; }
static void lamp(V o, V a, V b, int g, double r, double gr, double bl) { light[nl++] = (Light){o, a, b, norm(cross(a, b)), g, {r, gr, bl}}; }

/* ---- the picture boxes ---- */
static const float BOX[4][3] = {{.62, .80, 1.}, {.75, .52, .05}, {.10, .90, .72}, {1., .19, .035}}, BULB[4][3] = {{.85, .80, .74}, {.80, .55, .10}, {.10, .13, .09}, {.42, .07, .015}};
static void box(int k, double a, double b, float out[3], int *g) { /* a 0..5 along the wall, b 0..6 up the slope, in modules of 5 x 5 bulbs */
  *g = 2 + k; for (int i = 0; i < 3; i++) out[i] = .006;
  if (a < 0 || a > 5 || b < 0 || b > 6) return;
  if (a > .96 && a < 4.04 && b > 1.96 && b < 5.04) {
    double x = a - 2.62, y = b - 3.55, r = hypot(x, y), t = atan2(y, x), ln = 0, m = .50;
    for (int i = 0; i < 6; i++) ln = fmax(ln, 1 - fabs(r - .92 - i * .13) / .034); /* rings */
    double s = fabs(fmod(t + 7, M_PI / 5) - M_PI / 10); if (r > .84 && r < 1.72) ln = fmax(ln, 1 - fabs(r * sin(s) - .035) / .03); /* pairs of spokes */
    if (r < .80) m = .78; if (ln > 0) m += .75 * clamp(ln * 2, 0, 1);
    for (int i = 0; i < 3; i++) out[i] = BOX[k][i] * m * (k == 0 ? .8 : 1.05);
    if (r < .44) for (int i = 0; i < 3; i++) out[i] = .004;
    if (r < .31) { double q = .75 + .5 * hash(x * 30 + 99, y * 30 + 99); static const float hot[4][3] = {{1, .95, .85}, {1, .75, .2}, {.35, .9, .35}, {1, .42, .05}}; for (int i = 0; i < 3; i++) out[i] = hot[k][i] * q; }
    return;
  }
  double fa = a - floor(a), fb = b - floor(b); if (fa < .03 || fa > .97 || fb < .03 || fb > .97) return;
  fa = (fa - .03) / .94 * 5; fb = (fb - .03) / .94 * 5; double x = (fa - floor(fa) - .5) / .52, y = (fb - floor(fb) - .5) / .47, r = x * x + y * y;
  if (r < 1) { double q = (.45 + .75 * sqrt(1 - r)) * (.82 + .3 * hash(a * 5 + 31 * k, b * 5 + 7)); for (int i = 0; i < 3; i++) out[i] = BULB[k][i] * q; }
}

/* ---- soft shapes: the chair, and two clouds of folded paper ---- */
static V chair, top; static int soft;
static double len2(double a, double b) { return sqrt(a * a + b * b); }
static double rbox(V p, V h, double r) { V q = v(fabs(p.x) - h.x + r, fabs(p.y) - h.y + r, fabs(p.z) - h.z + r); return sqrt(pow(fmax(q.x, 0), 2) + pow(fmax(q.y, 0), 2) + pow(fmax(q.z, 0), 2)) + fmin(fmax(q.x, fmax(q.y, q.z)), 0) - r; }
static double fold(double a, double b) { double s = 0; for (int i = 0; i < 5; i++) { double c = cos(i * 1.9 + .4), d = sin(i * 1.9 + .4), t = (a * c + b * d) * (1 + .33 * i) + i * .37; s += fabs(t - floor(t) - .5); } return s / 2.5 - .5; } /* flat facets that meet in edges */
static double cloudDown(V p) { double r = len2(p.x, p.z) / .58, f = fold(p.x * 3.1, p.z * 3.1); return (fmax(-p.y - .13 * sqrt(fmax(0, 1 - r * r)) * (1 + 1.3 * f) - .03 * f, fmax(p.y - .03, (r - 1) * .58))) * .55; }
static double cloudUp(V p) { double t = atan2(p.z, p.x), e = 1 + .05 * cos(5 * t + 1) + .035 * cos(9 * t) + .02 * cos(17 * t), r = len2(p.x, p.z) / (.60 * e), f = fold(p.x * 3.6 + 2, p.z * 3.6); return fmax(p.y - .085 * sqrt(fmax(0, 1 - r * r)) * (1 + .9 * f) - .008, (r - 1) * .6) * .55; }
static double scene(V q, int *m) {
  double d = 1e9, e; *m = 0;
#define PUT(x, k) if ((e = (x)) < d) { d = e; *m = k; }
  V p = sub(q, chair);
  PUT(cloudUp(p), 1);
  { double r = .078 + .10 * step2(.10, 0, p.y); PUT(fmax(len2(p.x, p.z) - r, fmax(p.y - .39, -p.y)) * .8, 2); }
  { V s = p; double w = .25 + .03 * p.z; PUT(fmax(rbox(sub(s, v(0, .44, 0)), v(.30, .075, .27), .07), -rbox(sub(s, v(0, .52, -.06)), v(w, .09, .28), .06)), 3); /* the bowl */
    PUT(rbox(sub(s, v(0, .475, -.03)), v(.235, .04, .235), .036), 5);
    double tilt = (p.y - .5) * .22; { double hw = .235 - .05 * step2(.95, 1.15, p.y) - .03 * step2(.7, .45, p.y); V b = sub(s, v(0, .80, .24 + tilt - .9 * s.x * s.x)); PUT(fmax(rbox(b, v(hw, .34, .04), .038), -rbox(add(b, v(0, 0, .05)), v(hw - .03, .30, .03), .02)) * .8, 3); PUT(rbox(sub(b, v(0, .10, -.02)), v(hw - .045, .17, .03), .028) * .8, 5); PUT(rbox(sub(b, v(0, -.19, -.02)), v(hw - .045, .10, .035), .03) * .8, 5); }
    PUT(rbox(sub(s, v(0, 1.20, .30)), v(.155, .075, .045), .04), 4);
    V a = v(fabs(p.x), p.y, p.z); double bow = .295 + .035 * sin(clamp((p.y - .42) / .32, 0, 1) * M_PI * .7);
    PUT(rbox(sub(a, v(bow, .60, .05)), v(.022, .16, .15), .02) * .8, 3); PUT(rbox(sub(a, v(.31, .765, -.01)), v(.032, .018, .19), .018), 3); }
  PUT(cloudDown(sub(q, top)), 1);
#undef PUT
  return d;
}
static int march(V o, V d, double far, double *t, V *n, int *m) {
  if (!soft) return 0;
  double t0 = (3.7 - o.z) / d.z, t1 = (5.5 - o.z) / d.z; if (t0 > t1) { double s = t0; t0 = t1; t1 = s; } /* only the slab with the chair */
  if (t0 < 1e-3) t0 = 1e-3; if (t1 > far) t1 = far; double x = -1.0, a = (x - o.x) / d.x, b = (.5 - o.x) / d.x; if (a > b) { double s = a; a = b; b = s; } if (a > t0) t0 = a; if (b < t1) t1 = b;
  for (int i = 0; i < 260 && t0 < t1; i++) { V p = add(o, mul(d, t0)); double e = scene(p, m); if (e < 4e-4) { int k; double h = 8e-4, c = scene(p, &k);
      *n = norm(v(scene(add(p, v(h, 0, 0)), &k) - c, scene(add(p, v(0, h, 0)), &k) - c, scene(add(p, v(0, 0, h)), &k) - c)); *t = t0; return 1; } t0 += fmax(e, 3e-4); }
  return 0;
}

typedef struct { double t; V p, n; int mat, id; double a, b; } Hit;
static int trace(V o, V d, double far, Hit *h, int shadow) {
  h->t = far; h->mat = -1;
  for (int i = 0; i < np; i++) { P *p = &prim[i]; if (shadow && (p->mat == EMIT || p->mat == CLEAR || p->mat == PANEL || p->mat == SKY)) continue; double t;
    if (p->kind == 0) { double k = dot(d, p->n); if (fabs(k) < 1e-9) continue; t = dot(sub(p->o, o), p->n) / k; if (t < 1e-4 || t >= h->t) continue; V q = sub(add(o, mul(d, t)), p->o); double a = dot(q, p->u), b = dot(q, p->w); if (a < 0 || b < 0 || a > p->lu || b > p->lw) continue; h->a = a; h->b = b; h->n = k > 0 ? mul(p->n, -1) : p->n; }
    else if (p->kind == 2) { if (fabs(d.y) < 1e-9) continue; t = (p->o.y - o.y) / d.y; if (t < 1e-4 || t >= h->t) continue; double x = o.x + d.x * t - p->o.x, z = o.z + d.z * t - p->o.z, r = len2(x, z); if (r > p->r) continue; h->a = r / p->r; h->b = atan2(z, x); h->n = v(0, d.y > 0 ? -1 : 1, 0); }
    else if (p->kind == 3) { double x = o.x - p->o.x, y = o.y - p->o.y, z = o.z - p->o.z, k = pow(p->r / p->lw, 2), a = d.x * d.x + d.z * d.z - k * d.y * d.y, b = x * d.x + z * d.z - k * y * d.y, c = x * x + z * z - k * y * y, q = b * b - a * c; if (q < 0) continue; q = sqrt(q); double best = h->t; for (int s = -1; s < 2; s += 2) { t = (-b + s * q) / a; double yy = -(y + d.y * t) * p->lu; if (t > 1e-4 && t < best && yy >= 0 && yy <= p->lw) { best = t; double xx = x + d.x * t, zz = z + d.z * t, l = len2(xx, zz) + 1e-9; h->n = norm(v(xx / l, p->lu * p->r / p->lw, zz / l)); h->a = yy; h->b = xx / l; if (dot(h->n, d) > 0) h->n = mul(h->n, -1); } } if (best >= h->t) continue; t = best; }
    else { double x = o.x - p->o.x, z = o.z - p->o.z, a = d.x * d.x + d.z * d.z, b = x * d.x + z * d.z, c = x * x + z * z - p->r * p->r, q = b * b - a * c; if (q < 0) continue; q = sqrt(q); int got = 0; for (int s = -1; s < 2 && !got; s += 2) { t = (-b + s * q) / a; double y = o.y + d.y * t - p->o.y; if (t > 1e-4 && t < h->t && y >= 0 && y <= p->lw) { got = 1; h->a = y; h->n = v((x + d.x * t) / p->r, 0, (z + d.z * t) / p->r); h->b = h->n.x; if (dot(h->n, d) > 0) h->n = mul(h->n, -1); } } if (!got) continue; }
    h->t = t; h->mat = p->mat; h->id = p->id;
  }
  { double t; V n; int m; if (march(o, d, h->t, &t, &n, &m)) { h->t = t; h->n = n; h->mat = 100 + m; } }
  if (h->mat < 0) return 0; h->p = add(o, mul(d, h->t)); return 1;
}
static void lit(V p, V n, const float al[3], Rad *out) {
  p = add(p, mul(n, 2e-4));
  for (int i = 0; i < nl; i++) { Light *l = &light[i]; V q = add(l->o, add(mul(l->u, rnd()), mul(l->w, rnd()))), d = sub(q, p); double r2 = dot(d, d), r = sqrt(r2); d = mul(d, 1 / r); double c = dot(d, n), e = fabs(dot(d, l->n)); if (c <= 0) continue;
    V a = cross(l->u, l->w); double k = c * e * sqrt(dot(a, a)) / (r2 + .05) / M_PI; Hit h; if (k < 1e-6 || trace(p, d, r - .02, &h, 1)) continue; for (int j = 0; j < 3; j++) out->c[l->g][j] += al[j] * l->c[j] * k; }
}
static void glow(Rad *o, int g, double r, double gr, double b) { o->c[g][0] += r; o->c[g][1] += gr; o->c[g][2] += b; }
static double wave(double a, double b) { return sin(a * 1.7 + 1.3 * sin(b * .9)) + .5 * sin(a * 4.1 + b * 1.3 + 2); }
static Rad radiance(V o, V d, int depth);
static void mirror(Rad *out, Hit *h, V d, V n, double k, int depth) { if (depth > 3 || k < .01) return; V r = sub(d, mul(n, 2 * dot(d, n))); if (dot(r, h->n) < 0) return; Rad q = radiance(add(h->p, mul(h->n, 2e-4)), norm(r), depth + 1); for (int g = 0; g < G; g++) for (int j = 0; j < 3; j++) out->c[g][j] += k * q.c[g][j]; }
static void metal(Rad *out, double s, double k) { double e = .10 + .55 * exp(-pow((s + .45) / .22, 2)) + .28 * exp(-pow((s - .55) / .25, 2)) + .10 * (1 - s * s); glow(out, 0, .36 * e * k, .37 * e * k, .385 * e * k); }

static Rad radiance(V o, V d, int depth) {
  Rad out; memset(&out, 0, sizeof out); Hit h; if (!trace(o, d, 1e9, &h, 0)) return out;
  double a = h.a, b = h.b; V p = h.p, n = h.n;
  switch (h.mat) {
    case FLOOR: { float c[3] = {.006, .008, .0074}; lit(p, n, c, &out); V m = norm(add(n, v((rnd() - .5) * .004, 0, (rnd() - .5) * .030 + .004 * wave(p.x * 2, p.z)))); double f = .05 + .80 * pow(1 - fabs(dot(d, n)), 5); mirror(&out, &h, d, m, f, depth);
      double gx = fabs(fmod(p.x + 40.3, 1.8) - .9), gz = fabs(fmod(p.z + .35, 1.8) - .9); if (gx > .894 || gz > .892) glow(&out, 0, .010, .013, .012); glow(&out, 0, .0010, .0016, .0014); break; }
    case WALL: { float c[3] = {.36, .37, .37}; double x = p.x, y = p.y, e = .055 + .075 * step2(-1, 5, y) + .008 * sin(x * .5 + 1); if (h.id) e *= .5; e *= 1 - .45 * step2(4.6, 9, x) * step2(3, 6, y); lit(p, n, c, &out); glow(&out, 0, e * .97, e, e * 1.01);
      static const double seam[][2] = {{-3.08, .05}, {-.99, .08}, {6.76, .26}, {9.22, .17}, {11.55, .16}, {-4.95, .03}}; for (int i = 0; i < 6; i++) { double s = fabs(x - seam[i][0] + (tray ? .35 : 0)); if (s < seam[i][1] / 2) { memset(&out, 0, sizeof out); glow(&out, 0, .004, .005, .005); } else if (s < seam[i][1] / 2 + .03) glow(&out, 0, .10, .10, .105); } break; }
    case GREEN: { float c[3] = {.105, .155, .13}; lit(p, n, c, &out); double e = h.id ? .017 : .030; glow(&out, 0, e * .74, e, e * .87); mirror(&out, &h, d, n, .03, depth); break; }
    case GLASSWALL: { float c[3] = {.006, .008, .007}; lit(p, n, c, &out); glow(&out, 0, .0016, .0022, .0019); V m = norm(add(n, v(0, .0015 * wave(p.y * 1.1, p.z * 2), .0034 * wave(p.y * 1.6, p.z * .9)))); mirror(&out, &h, d, m, .055 + .62 * pow(1 - fabs(dot(d, n)), 4), depth);
      double s = fmod(a, 3.02) - .17, u = s / 2.67; if (fabs(u - .34) < .005 || fabs(u - .67) < .005) glow(&out, 0, .03, .035, .033);
      double row = fmod(p.y + .05, .36); int cell = floor(p.z / .085); if (fabs(row - .18) < .008 && hash(cell / 3, floor(p.y / .36)) > .64 && hash(cell, 5) > .3 && fabs(fmod(p.z, .085) - .042) < .026) glow(&out, 3, .42, .20, .05); break; }
    case PANEL: { float c[3]; int g; double s = (a - .085) / .5, t = b / .5; box(h.id, 5 - s, t, c, &g); double k = h.id == 2 ? .85 : h.id == 0 ? .8 : .95; glow(&out, g, c[0] * k, c[1] * k, c[2] * k); break; }
    case GREY: { float c[3] = {.40, .40, .43}; lit(p, n, c, &out); double e = .10 + .05 * step2(0, 4, p.y); glow(&out, 0, e, e, e * 1.05); break; }
    case BLACK: { float c[3] = {.010, .012, .011}; lit(p, n, c, &out); glow(&out, 0, .002, .0025, .002); if (h.id) mirror(&out, &h, d, n, .08, depth); break; }
    case CEIL: glow(&out, 0, .006, .009, .008); break;
    case METAL: metal(&out, b, h.id == 3 ? .9 : h.id == 2 ? .8 : h.id ? 1.25 : .62); if (h.id == 2) { out.c[0][0] *= .72; out.c[0][2] *= .88; } break;
    case EMIT: { static const double E[][3] = {{.93, .92, .86}, {.70, .97, .90}, {.95, 1.0, 1.0}}; const double *e = E[h.id]; glow(&out, 0, e[0], e[1], e[2]); break; }
    case SKY: { double y = clamp((p.y) / 2.1, 0, 1); glow(&out, 0, .14, .145, .15); if (prim[0].lu > 0 && (a = 1.49 - a) < .95 * (1 - y)) { memset(&out, 0, sizeof out); glow(&out, 0, .02, .02, .022); } double hill = .62 + .10 * sin(p.x * 3.1) + .04 * sin(p.x * 8), l = p.y > hill ? 1 : .30; glow(&out, 6, 1.25 * l, (1.02 + .1 * y) * l, (.62 + .55 * y) * l * (l < 1 ? .55 : 1)); break; }
    case CONSOLE: { float c[3] = {.07, .10, .085}; lit(p, n, c, &out); glow(&out, 0, .018, .026, .022); break; }
    case MINT: { float c[3] = {.42, .62, .54}; lit(p, n, c, &out); double e = h.id == 2 ? .13 : h.id ? .30 : .16; double s = prim[0].lu * 0 + (h.n.y == 0 ? .75 + .25 * b : 1); glow(&out, 0, e * .72 * s, e * s, e * .88 * s); if (h.id != 1) mirror(&out, &h, d, n, .14, depth); break; }
    case CLEAR: { Rad q = depth < 5 ? radiance(add(p, mul(d, 2e-4)), d, depth + 1) : out; double f = 1 - fabs(dot(d, n)), e = pow(f, 12), s = exp(-pow((b + .80) / .035, 2)) + .7 * exp(-pow((b - .88) / .03, 2)) + .5 * exp(-pow((b - .70) / .012, 2)); for (int g = 0; g < G; g++) for (int j = 0; j < 3; j++) out.c[g][j] = q.c[g][j] * (.96 - .5 * e); double k = .16 * e + .15 * s; glow(&out, 0, k * .85, k, k * .95); break; }
    case 101: { double l = .60 + .40 * clamp(dot(n, norm(v(-.45, p.y > 1.5 ? -.75 : .75, -.5))), 0, 1); l *= .975 + .025 * sin(150 * (p.x * .8 + p.z * .6 + .1 * sin(p.x * 9))); double e = p.y > 1.5 ? 1.0 : 1.22; glow(&out, 1, e * l, e * l * .965, e * l * .93); break; }
    case 102: { float c[3] = {.62, .61, .60}; lit(p, n, c, &out); double e = .10 * (.7 + .5 * n.x * n.x) * (.92 + .08 * sin(atan2(n.z, n.x) * 60)); glow(&out, 1, 2.2 * e * (1.2 - p.y * 1.6), 2.15 * e * (1.2 - p.y * 1.6), 2.1 * e * (1.2 - p.y * 1.6)); break; }
    case 103: { float c[3] = {.022, .023, .025}; lit(p, n, c, &out); mirror(&out, &h, d, n, .045 + .25 * pow(1 - fabs(dot(d, n)), 5), depth); break; }
    case 105: { float c[3] = {.055, .056, .062}; lit(p, n, c, &out); mirror(&out, &h, d, n, .03 + .22 * pow(1 - fabs(dot(d, n)), 4), depth); break; }
    case 104: { float c[3] = {.40, .40, .40}; lit(p, n, c, &out); glow(&out, 0, .035, .035, .037); break; }
  }
  return out;
}

static void cylinder(double px, double z, double r, double cap, double capTop, double low, double high, int key) { /* the glass lift: mint cap, rod with a dark cone, tray */
  V c = at(px, 0, z); double x = c.x; tube(v(x, low, z), r, high - low, CLEAR, 0);
  disc(v(x, low, z), r, BLACK, 0); disc(v(x, low + (key ? .135 : .03), z), r * .995, MINT, key ? 0 : 2); tube(v(x, low + .012, z), r * .99, key ? .088 : .012, MINT, 2); if (key) tube(v(x, low + .10, z), r * .985, .010, BLACK, 0), tube(v(x, low + .11, z), r * .99, .025, MINT, 0);
  if (cap > 0) { tube(v(x, cap, z), r * 1.01, capTop - cap, MINT, 1); disc(v(x, cap, z), r, MINT, 2); disc(v(x, capTop, z), r * 2, MINT, 1); disc(v(x, capTop - .02, z), r * 2.03, MINT, 0); }
}

int main(int n, char **arg) {
  tray = !strcmp(arg[1], "tray"); int W = atoi(arg[2]), H = round(W * 802. / 1920), N = atoi(arg[3]); double S = W1 / W;
  if (tray) { eye = v(1.0, 1.37, 4.7); F = 1620; CX = 1388; CY = 404; } else { eye = v(0, 1.19, 0); F = 1500; CX = 1259; CY = 355; }
  const double X = -4.42, B = 27, Z0 = 9.84, PITCH = 3.02, T = 2.60; double bx = tray ? -.35 : 0;
  rect(v(-40, 0, -5), v(90, 0, 0), v(0, 0, 60), FLOOR, 0); rect(v(-30, 0, B), v(70, 0, 0), v(0, 9, 0), WALL, 0); rect(v(-30, 7.5, -5), v(70, 0, 0), v(0, 0, 40), CEIL, 0);
  rect(v(13, 0, 2), v(0, 0, 30), v(0, 9, 0), WALL, 1); for (int i = 0; i < 34; i++) rect(v(12.98, .40, 4 + i * .66), v(0, 0, .33), v(0, .36, 0), EMIT, 0);
  /* the left wall: glass below, picture boxes on the slope */
  V up = v(.553, .833, 0), in = v(.833, -.553, 0); double L = 3.75;
  rect(v(X, 0, Z0), v(0, 0, 4 * PITCH), v(0, T, 0), GLASSWALL, 0); rect(v(X, T, Z0), v(0, 0, 4 * PITCH), mul(up, L), GREEN, 0);
  rect(v(X + .02, 0, Z0), v(0, 0, 4 * PITCH), v(0, .03, 0), GREEN, 0);
  for (int k = 0; k <= 4; k++) { double z = Z0 + k * PITCH, w = .17, dz = k == 0 ? 0 : k == 4 ? -w * 2 : -w; V o = add(v(X, T, z + dz), mul(in, .16));
    rect(o, v(0, 0, 2 * w), mul(up, L), GREEN, 1); rect(o, mul(in, -.16), mul(up, L), GREEN, 0); rect(add(o, v(0, 0, 2 * w)), mul(in, -.16), mul(up, L), GREEN, 0);
    rect(v(X + .10, 0, z + dz), v(0, 0, 2 * w), v(0, T, 0), GREEN, 1); rect(v(X, 0, z + dz), v(.10, 0, 0), v(0, T, 0), GREEN, 0); rect(v(X, 0, z + dz + 2 * w), v(.10, 0, 0), v(0, T, 0), GREEN, 0);
    if (k < 4) { V q = add(add(v(X, T, z + w), mul(in, .03)), mul(up, .38)); rect(q, v(0, 0, 2.68), mul(up, 3.0), PANEL, k); rect(add(q, mul(up, -.05)), v(0, 0, 2.68), mul(up, .045), GREY, 0);
      static const float A[4][3] = {{.50, .50, .50}, {.55, .37, .05}, {.09, .52, .40}, {.60, .10, .02}}; lamp(add(q, mul(in, .02)), v(0, 0, 2.68), mul(up, 3), 2 + k, A[k][0] * .9, A[k][1] * .9, A[k][2] * .9); } }
  /* the back wall */
  for (int i = 0; i < 15; i++) if (i < (tray ? 9 : 11) ) { double x = -5.36 + i * .634 + bx; if (tray) x = at(720 + i * 37.2, 0, B).x; rect(v(x, .39, B - .03), v(.31, 0, 0), v(0, .36, 0), EMIT, 0); }
  for (int i = 0; i < 6; i++) rect(v((tray ? at(1472 + i * 43, 0, B).x : 7.15 + i * .78), .39, B - .03), v(.36, 0, 0), v(0, .36, 0), EMIT, 0);
  lamp(v(-5, .4, B - .1), v(6, 0, 0), v(0, .36, 0), 0, .45, .45, .42); lamp(v(7, .4, B - .1), v(4, 0, 0), v(0, .36, 0), 0, .45, .45, .42);
  { double l = tray ? at(1247, 0, B).x : 3.31, r = tray ? at(1335, 0, B).x : 4.80, t = 2.12, e = .09; rect(v(r, 0, B - .02), v(l - r, 0, 0), v(0, t, 0), SKY, 0); rect(v(l, 0, B - .06), v(e, 0, 0), v(0, t, 0), EMIT, 2); rect(v(r - e, 0, B - .06), v(e, 0, 0), v(0, t, 0), EMIT, 2); rect(v(l, t - e, B - .06), v(r - l, 0, 0), v(0, e, 0), EMIT, 2);
    lamp(v(l, .1, B - .08), v(r - l, 0, 0), v(0, 1.9, 0), 6, 9, 7.6, 5); lamp(v(l, .1, B - 2.5), v(r - l, 0, 0), v(0, 0, 1.6), 6, 3, 2.5, 1.6); }
  { V a = tray ? at(1258, 113, 20) : at(1186, 110, 22), b = tray ? at(1300, 113, 20) : at(1217, 110, 22), c = tray ? at(1228, 0, 15) : at(1173, 76, 17); rect(a, sub(b, a), sub(c, a), EMIT, 1); lamp(a, sub(b, a), sub(c, a), 0, 1.5, 2.0, 1.9); }
  lamp(v(-2, 7.3, 14), v(8, 0, 0), v(0, 0, 10), 0, .16, .17, .17);
  if (!tray) {
    /* the console in front, at the left */
    V p0 = v(-4.88 - .146 * 3, 0, 3.3), p1 = v(-4.405, 0, 9.55), dir = norm(sub(p1, p0)); double len = sqrt(dot(sub(p1, p0), sub(p1, p0))); rect(p0, mul(dir, len - .25), v(0, 1.29, 0), CONSOLE, 0); rect(add(p0, mul(dir, len - .25)), mul(dir, .25), v(0, 1.17, 0), CONSOLE, 0); rect(add(p0, v(0, 1.29, 0)), mul(dir, len - .25), v(-3, 0, 0), CONSOLE, 0);
    static const double W6[6][3] = {{53, 101, 392}, {147, 188, 383}, {224, 259, 376}, {290, 320, 370}, {344, 372, 365}, {393, 417, 360}};
    for (int i = 0; i < 6; i++) { V q[2]; for (int j = 0; j < 2; j++) { double k = (W6[i][j] * D - CX) / F, t = (k * p0.z - p0.x) / (dir.x - k * dir.z); q[j] = add(p0, mul(dir, t)); } double y = eye.y + (CY - W6[i][2] * D) / F * (q[0].z + q[1].z) / 2; V u = sub(q[1], q[0]); double hh = .345, c = .05, l = sqrt(dot(u, u)); V off = v(.012, y - hh / 2, 0);
      for (int j = 0; j <= 6; j++) { double k = c * j / 6, i2 = c - sqrt(c * c - (c - k) * (c - k)); V e = mul(u, i2 / l); rect(add(add(add(q[0], off), e), v(0, k, 0)), sub(u, mul(e, 2)), v(0, hh - 2 * k, 0), EMIT, 0); } }
    lamp(v(-4.6, .7, 6), v(.3, 0, 3), v(0, .35, 0), 0, .5, .5, .47);
    /* the grey plane behind it, and the dark above */
    { double z = 9.75; V a = at(318, 268, z), b = at(431, 86, z); double x1 = at(478, 0, z).x; for (int i = 0; i < 60; i++) { double k0 = i / 60., k1 = (i + 1) / 60.; V q = add(a, mul(sub(b, a), k0)), r = add(a, mul(sub(b, a), k1)); rect(v((q.x + r.x) / 2, q.y, z), v(x1 - (q.x + r.x) / 2, 0, 0), v(0, r.y - q.y, 0), GREY, 0); } double yb = b.y; rect(v(b.x, yb, z), v(x1 - b.x, 0, 0), v(0, 6 - yb, 0), GREY, 0); rect(v(a.x, at(0, 300, z).y, z), v(x1 - a.x, 0, 0), v(0, a.y - at(0, 300, z).y, 0), GREY, 0); rect(v(-20, 0, z + .02), v(20 + x1, 0, 0), v(0, 7, 0), BLACK, 0); }
    /* round housings under the ceiling */
    static const double C[4][4] = {{540, 62, 41, 6.4}, {750, 54.5, 71, 7}, {1277, 60, 61, 6.4}, {1430, 75, 15, 5.2}}; for (int i = 0; i < 4; i++) { V c = at(C[i][0], C[i][2], C[i][3]); double r = C[i][1] * D / F * C[i][3]; tube(c, r, 4, METAL, 3); tube(add(c, v(0, .002, 0)), r * .88, .3, BLACK, 0); disc(add(c, v(0, .05, 0)), r, GREY, 0); tube(c, r * 1.02, .014, METAL, 1); }
    /* chair, clouds */
    chair = at(951, 0, 4.6); chair.y = 0; top = at(957, 27, 4.6); soft = 1; tube(add(top, v(0, -.015, 0)), .665, .55, METAL, 0); tube(add(top, v(0, -.02, 0)), .64, .05, METAL, 1); disc(add(top, v(0, .1, 0)), .665, BLACK, 0);
    lamp(add(top, v(-.45, -.16, -.45)), v(.9, 0, 0), v(0, 0, .9), 1, 1.25, 1.2, 1.15); lamp(add(chair, v(-.45, .11, -.45)), v(.9, 0, 0), v(0, 0, .9), 1, .8, .77, .74);
    cylinder(1081, 7, .277, 2.16, 2.60, 1.10, 2.60, 0); { double x = at(1081, 0, 7).x; tube(v(x, 1.13, 7), .014, 1.03, METAL, 1); cone(x, 2.15, 7, .125, .165, BLACK, 1, 1); cone(x, 1.92, 7, .125, .065, BLACK, 1, -1); cone(x, 1.215, 7, .11, .085, METAL, 2, 1); }
    { double z = 5.2; V c = at(1540, 655, z); tube(v(c.x, 0, z), .13, at(0, 131, z).y, METAL, 1); }
  } else {
    cylinder(987, 6.94, .277, 0, 0, .945, 5, 1); double x = at(987, 0, 6.94).x; cone(x, 1.183, 6.94, .107, .098, METAL, 2, 1); cone(x, 1.83, 6.94, .14, .27, BLACK, 1, -1); disc(v(x, 2.10, 6.94), .16, METAL, 1); rect(v(x - .10, 1.10, 7.12), v(.13, .92, -.1), v(.007, 0, 0), METAL, 1);
    for (int i = 0; i < 12; i++) { double t = i * M_PI / 6 + .16; if (i % 6 == 2 || i % 6 == 3) continue; tube(v(x + .225 * cos(t), 1.085, 6.94 + .225 * sin(t)), .0045, .07, METAL, 1); }
  }
  float *img = calloc((size_t)W * H * G * 3, 4);
#pragma omp parallel for schedule(dynamic, 2)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { seed = (y * 1920ull + x + 1) * 0x9E3779B97F4A7C15ull; rnd(); rnd(); float *q = img + ((size_t)y * W + x) * G * 3;
    for (int s = 0; s < N; s++) { V d = norm(v(((x + (s % 4 + rnd()) / 4) * S - CX) / F, (CY - (y + (s / 4 % 4 + rnd()) / 4) * S) / F, 1)); Rad r = radiance(eye, d, 0); for (int g = 0; g < G * 3; g++) q[g] += fmin(((float *)r.c)[g], 2.) / N; } }
  FILE *f = fopen(arg[4], "wb"); fwrite(img, 4, (size_t)W * H * G * 3, f); fclose(f); return 0;
}
