/* Draws the scanned head and the four callers of the booth: soft shapes found by sphere tracing. Own figures, nobody's likeness.
   people <front|side|0..3> <width> <height> <samples> <out.f32>; four floats a pixel: light, second light, skin or cloth (0..1), cover */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct { double x, y, z; } V;
static V v(double x, double y, double z) { return (V){x, y, z}; }
static V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static V mul(V a, double k) { return v(a.x * k, a.y * k, a.z * k); }
static double dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static V norm(V a) { return mul(a, 1 / sqrt(dot(a, a))); }
static double cl(double x, double a, double b) { return x < a ? a : x > b ? b : x; }
static double st(double a, double b, double x) { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
static double smin(double a, double b, double k) { double h = cl(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); }
static double smax(double a, double b, double k) { return -smin(-a, -b, k); }
static double ell(V p, V c, V r) { V q = v((p.x - c.x) / r.x, (p.y - c.y) / r.y, (p.z - c.z) / r.z), w = v(q.x / r.x, q.y / r.y, q.z / r.z); double k = sqrt(dot(q, q)), l = sqrt(dot(w, w)); return l < 1e-9 ? -fmin(r.x, fmin(r.y, r.z)) : k * (k - 1) / l; }
static double cap(V p, V a, V b, double r, double s) { V d = add(b, mul(a, -1)), q = add(p, mul(a, -1)); double t = cl(dot(q, d) / dot(d, d), 0, 1); V e = add(q, mul(d, -t)); return sqrt(dot(e, e)) - r - (s - r) * t; }
static int who = -1; /* -1 the head of the scan, 0..3 the callers */
/* a head: chin at y = -1, crown at 1.05; the face looks to -z */
static double head(V p, int *m) {
  V a = v(fabs(p.x), p.y, p.z); double d = ell(p, v(0, .30, .12), v(.68, .74, .82));
  d = smin(d, ell(p, v(0, -.24, -.12), v(.55, .60, .55)), .22); d = smin(d, ell(p, v(0, -.74, -.44), v(.25, .15, .18)), .22); /* jaw, chin */
  d = smin(d, ell(a, v(.34, -.12, -.40), v(.22, .17, .18)), .22); /* cheekbones */
  d = smin(d, cap(a, v(.08, .245, -.67), v(.40, .24, -.53), .085, .06), .09); /* brow */
  d = smax(d, -ell(a, v(.255, .085, -.76), v(.19, .115, .16)), .09); /* sockets */
  d = smin(d, ell(a, v(.255, .075, -.555), v(.125, .10, .11)), .02); /* lids */
  d = smin(d, cap(p, v(0, .17, -.66), v(0, -.17, -.80), .05, .075), .08); d = smin(d, ell(a, v(.075, -.20, -.70), v(.07, .055, .09)), .05); /* nose */
  d = smin(d, ell(p, v(0, -.43, -.60), v(.27, .16, .17)), .10); d = smin(d, ell(p, v(0, -.425, -.72), v(.19, .042, .055)), .04); d = smin(d, ell(p, v(0, -.52, -.705), v(.155, .05, .06)), .04); d = smax(d, -ell(p, v(0, -.472, -.82), v(.20, .013, .10)), .025); /* mouth */
  d = smin(d, ell(a, v(.655, .04, .10), v(.07, .19, .13)), .07); /* ears */
  d = smin(d, cap(p, v(0, -.45, .22), v(0, -1.75, .32), .37, .42), .12); d = smin(d, ell(p, v(0, -2.15, .35), v(1.6, .45, .60)), .25); *m = 1;
  /* hair: short and combed back */
  double line = .50 - .30 * st(.30, .62, a.x) - .60 * st(-.30, .10, p.z), n = .006 * sin(p.x * 60 + 9 * p.z + 3 * p.y) * sin(p.z * 7 + p.x * 4), h = ell(p, v(0, .36, .16), v(.735, .79, .86)) + n; h = smax(h, line - p.y + .06 * sin(p.x * 7 + 1), .05); if (who == 1 || who == 3) h = fmin(h, smax(ell(p, v(0, -.05, .30), v(.80, 1.0, .72)), -.10 - p.z + .2, .05));
  if (h < d) { *m = 2; d = h; } return d;
}
/* a grown-up standing in a long coat; feet at y = 0, 1.75 tall */
static double person(V p, int *m) {
  int k; V q = mul(add(p, v(0, -1.565, 0)), 1 / .128); double d = head(q, &k) * .128; *m = k; V a = v(fabs(p.x), p.y, p.z); double e, sw = .02 * sin(atan2(p.z, p.x) * 9) * st(1.0, .3, p.y);
  double hem = who == 1 ? .30 : who == 2 ? .72 : .48, w = .135 + .10 * st(1.15, .2, p.y) + .035 * st(1.05, 1.38, p.y) + sw;
  e = smax(fmax((sqrt(p.x * p.x + pow(p.z * 1.45, 2)) - w) * .62, hem - p.y), p.y - 1.37, .06); e = smin(e, cap(a, v(.0, 1.40, .03), v(.150, 1.335, .02), .062, .058), .07); /* coat, shoulders */
  double lift = who == 0 ? .22 : 0; V hand = p.x > 0 && lift ? v(.30, 1.12 + lift, -.24) : v(.265, .80, -.04), elbow = p.x > 0 && lift ? v(.285, 1.08, -.02) : v(.245, 1.08, .03);
  e = smin(e, cap(a, v(.158, 1.32, .02), elbow, .056, .044), .05); e = smin(e, cap(a, elbow, hand, .046, .042), .02); if (e < d) { d = e; *m = 3; }
  e = ell(a, add(hand, v(0, -.045, 0)), v(.032, .06, .03)); if (e < d) { d = e; *m = 1; }
  e = cap(a, v(.075, .75, 0), v(.085, .07, .01), .062, .046); e = smin(e, ell(a, v(.09, .045, -.05), v(.05, .045, .115)), .03); if (e < d) { d = e; *m = 4; } return d;
}
static double scene(V p, int *m) { return who < 0 ? head(p, m) : person(p, m); }
int main(int n, char **g) {
  int side = !strcmp(g[1], "side"); who = side || !strcmp(g[1], "front") ? -1 : atoi(g[1]); int W = atoi(g[2]), H = atoi(g[3]), N = atoi(g[4]); float *img = calloc((size_t)W * H * 4, 4); double turn = side ? 1.28 : who < 0 ? .10 : (double[]){-.25, .2, -.1, .25}[who], c = cos(turn), s = sin(turn), span = who < 0 ? 2.75 : 1.86, mid = who < 0 ? -.18 : .90;
#pragma omp parallel for schedule(dynamic, 4)
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) for (int i = 0; i < N * N; i++) {
    double px = (x + (i % N + .5) / N - W / 2.) / H * span, py = mid - (y + (i / N + .5) / N - H / 2.) / H * span; V d = norm(v(px * .04, (py - mid) * .04, 1)), o = v(px, py, -4); float *q = img + ((size_t)y * W + x) * 4; int m;
#define TURN(p) v((p).x * c - (p).z * s, (p).y, (p).x * s + (p).z * c)
    double t = 0, e = 1; for (int j = 0; j < 160 && t < 8 && e > 4e-4; j++) { V p = add(o, mul(d, t)); e = scene(TURN(p), &m); t += e * .8; } if (t >= 8 || e > 2e-3) continue;
    V p = add(o, mul(d, t)); double h = who < 0 ? 2e-3 : 1e-3; int k; double f = scene(TURN(p), &k); V u = norm(v(scene(TURN(add(p, v(h, 0, 0))), &k) - f, scene(TURN(add(p, v(0, h, 0))), &k) - f, scene(TURN(add(p, v(0, 0, h))), &k) - f)); int mat; scene(TURN(p), &mat);
    V key = norm(side ? v(-.80, .30, -.42) : v(-.35, .55, -.8)), rim = norm(v(.9, .35, .1)); double sh = 1, tt = .02; for (int j = 0; j < 50 && tt < 3; j++) { double z = scene(TURN(add(p, mul(key, tt))), &k); sh = fmin(sh, cl(8 * z / tt + .1, 0, 1)); tt += fmax(z, .012); }
    double ao = cl(scene(TURN(add(p, mul(u, .12 * (who < 0 ? 1 : .3)))), &k) / (.12 * (who < 0 ? 1 : .3)), .15, 1), l = cl(dot(u, key), 0, 1) * sh; q[0] += (l * .9 + .06 * ao) * (.5 + .5 * ao); q[1] += pow(cl(dot(u, rim), 0, 1), 1.5) * ao; q[2] += mat / 4.; q[3] += 1; }
  for (size_t i = 0; i < (size_t)W * H * 4; i++) img[i] /= N * N; FILE *f = fopen(g[5], "wb"); fwrite(img, 4, (size_t)W * H * 4, f); fclose(f); return 0;
}
