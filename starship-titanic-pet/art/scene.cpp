// Draws the pictures of the tribute: the room, the three robots, the things and the gadgets. Everything is modelled here,
// from spheres, boxes and cones; nothing comes from the game. art/make.py compiles it and packs the results.
//   scene <what> <flags> <out.ppm> <width> <height> <x0> <y0> <x1> <y1> <samples per side>
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
using std::max; using std::min;
struct V { float x, y, z; };
static V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static V operator*(V a, float k) { return {a.x * k, a.y * k, a.z * k}; }
static V operator*(V a, V b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static float len(V a) { return sqrtf(dot(a, a)); }
static V norm(V a) { return a * (1 / max(len(a), 1e-9f)); }
static V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
static float clamp(float v, float a, float b) { return min(max(v, a), b); }
static V mix(V a, V b, float t) { return a * (1 - t) + b * t; }
static float step(float a, float b, float v) { float t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
static V hex(int c) { auto f = [](int v) { return powf(v / 255.f, 2.2f); }; return {f(c >> 16 & 255), f(c >> 8 & 255), f(c & 255)}; }
static V turnY(V p, float a) { float c = cosf(a), s = sinf(a); return {c * p.x - s * p.z, p.y, s * p.x + c * p.z}; }
static V turnZ(V p, float a) { float c = cosf(a), s = sinf(a); return {c * p.x - s * p.y, s * p.x + c * p.y, p.z}; }
static V turnX(V p, float a) { float c = cosf(a), s = sinf(a); return {p.x, c * p.y - s * p.z, s * p.y + c * p.z}; }

static float ball(V p, float r) { return len(p) - r; }
static float egg(V p, V r) { float k = len({p.x / r.x, p.y / r.y, p.z / r.z}), g = len({p.x / (r.x * r.x), p.y / (r.y * r.y), p.z / (r.z * r.z)}); return k < 1e-4f ? -min(r.x, min(r.y, r.z)) : k * (k - 1) / g; }
static float box(V p, V b, float r = .01f) { V q{fabsf(p.x) - b.x + r, fabsf(p.y) - b.y + r, fabsf(p.z) - b.z + r}; return len({max(q.x, 0.f), max(q.y, 0.f), max(q.z, 0.f)}) + min(max(q.x, max(q.y, q.z)), 0.f) - r; }
static float rod(V p, float r, float h, float e = .01f) { float a = hypotf(p.x, p.z) - r + e, b = fabsf(p.y) - h + e; return min(max(a, b), 0.f) + hypotf(max(a, 0.f), max(b, 0.f)) - e; }
static float disc(V p, float r, float h, float e = .005f) { return rod({p.x, p.z, p.y}, r, h, e); }
static float ring(V p, float R, float r) { return hypotf(hypotf(p.x, p.z) - R, p.y) - r; }
static float hoop(V p, float R, float r) { return hypotf(hypotf(p.x, p.y) - R, p.z) - r; }
static float bone(V p, V a, V b, float r1, float r2) { V u = p - a, w = b - a; float t = clamp(dot(u, w) / dot(w, w), 0, 1); return (len(u - w * t) - (r1 + (r2 - r1) * t)) * .95f; }
static float cone(V p, float h, float r1, float r2) { float q = hypotf(p.x, p.z), t = clamp((p.y + h) / (2 * h), 0, 1), R = r1 + (r2 - r1) * t; float s = 2 * h / hypotf(2 * h, r2 - r1); return max((q - R) * s, fabsf(p.y) - h); }

enum M { WALL, FLOOR, CEIL, BRASS, COPPER, PLUM, CREAM, BLACK, WHITE, CORAL, VELVET, LEATHER, STRAP, GLOW, WARM, CLOTH, WOOD, HORN, STEEL, PAPER, TICKET, SWEET, TIE, FACE, DARK, BODY, KNOB, DOOR, TRUNK, CANVAS, HOLE, AMBER, SUPPER, CHIT, WAX, GLASS, KETTLE };
struct Hit { float d; int m; V q; };
static void put(Hit &h, float d, int m, V q) { if (d < h.d) h = {d, m, q}; }
static bool on[128]; // flags
static std::string what;

// The steward: a door knob with a waistcoat.
static void pomfret(V p, Hit &h, bool small = false) {
  float b = len(p - V{0, 1.05f, 0}) - 1.25f; if (b > .35f) { put(h, b, BRASS, p); return; }
  V q = p - V{0, 1.06f, 0};
  float body = cone({q.x, q.y, q.z * 1.25f}, .36f, .2f, .33f) * .8f; put(h, body - .03f, BODY, p);
  put(h, egg(p - V{0, 1.42f, 0}, {.37f, .09f, .28f}), BODY, p);
  for (float s : {-1.f, 1.f}) {
    put(h, bone(p, {s * .11f, .72f, 0}, {s * .13f, .06f, 0}, .085f, .06f), DARK, p);
    put(h, egg(p - V{s * .14f, .05f, -.06f}, {.09f, .06f, .16f}), BLACK, p);
    put(h, ball(p - V{s * .4f, 1.4f, 0}, .1f), KNOB, p);
  }
  for (int i = 0; i < 3; i++) put(h, ball(p - V{0, 1.28f - i * .15f, -.262f + i * .035f}, .022f), BRASS, p);
  put(h, rod(p - V{0, 1.53f, 0}, .115f, .045f, .02f), WHITE, p);
  // bow
  for (float s : {-1.f, 1.f}) put(h, egg(p - V{s * .075f, 1.51f, -.15f}, {.07f, .045f, .025f}), CORAL, p);
  put(h, ball(p - V{0, 1.51f, -.16f}, .024f), CORAL, p);
  // head: rose plate and knob
  V k = p - V{0, 1.84f, 0}; if (on['L']) k = turnZ(k, .12f);
  put(h, disc(k - V{0, 0, .13f}, .33f, .02f, .012f), KNOB, p); put(h, hoop(k - V{0, 0, .1f}, .3f, .018f), BRASS, p);
  for (int i = 0; i < 8; i++) { float a = i * .7854f + .39f; put(h, ball(k - V{cosf(a) * .3f, sinf(a) * .3f, .09f}, .02f), BRASS, p); }
  put(h, egg(k - V{0, 0, -.02f}, {.255f, .245f, .225f}), FACE, k);
  for (float s : {-1.f, 1.f}) {
    put(h, ball(k - V{s * .088f, .065f, -.205f}, .056f), WHITE, p);
    put(h, ball(k - V{s * .088f - .008f, on['T'] ? .07f : .058f, -.25f}, .022f), BLACK, p);
    float tilt = on['X'] ? -.035f : .012f;
    put(h, bone(k, {s * .04f, .145f + tilt, -.215f}, {s * .15f, .15f - tilt, -.185f}, .013f, .016f), BLACK, p);
    put(h, bone(k, {s * .02f, -.022f, -.25f}, {s * .125f, -.005f, -.225f}, .024f, .006f), BLACK, p); // moustache
  }
  // arms: one behind the back, one says stop
  put(h, bone(p, {.41f, 1.38f, 0}, {.53f, 1.06f, .02f}, .062f, .055f), BODY, V{9, 9, 9}); put(h, bone(p, {.53f, 1.06f, .02f}, {.38f, .86f, -.22f}, .055f, .045f), BODY, V{9, 9, 9});
  put(h, egg(p - V{.35f, .84f, -.25f}, {.075f, .06f, .06f}), WHITE, p);
  V hand = small ? V{-.42f, .95f, -.35f} : V{-.62f, 1.5f, -.28f}, elbow = small ? V{-.55f, 1.05f, 0} : V{-.6f, 1.12f, -.05f};
  put(h, bone(p, {-.41f, 1.38f, 0}, elbow, .062f, .055f), BODY, V{9, 9, 9}); put(h, bone(p, elbow, hand, .055f, .045f), BODY, V{9, 9, 9});
  put(h, rod(turnX(p - hand, -.3f), .062f, .03f, .015f), BRASS, p);
  V g = p - hand - V{0, .1f, -.01f}; put(h, egg(g, {.072f, .08f, .035f}), WHITE, p);
  if (!small) { for (int i = 0; i < 4; i++) put(h, bone(g, {-.05f + i * .034f, .05f, 0}, {-.066f + i * .044f, .17f - fabsf(i - 1.5f) * .02f, -.005f}, .019f, .016f), WHITE, p); put(h, bone(g, {.05f, 0, 0}, {.115f, .06f, -.01f}, .021f, .017f), WHITE, p); }
}
// The tea robot: a kettle on a trolley.
static void tansy(V p, Hit &h) {
  float b = len(p - V{0, .95f, 0}) - 1.1f; if (b > .35f) { put(h, b, COPPER, p); return; }
  for (float y : {.28f, .72f}) { put(h, rod({p.x * .8f, p.y - y, p.z}, .36f, .018f, .012f), y > .5f ? BRASS : WOOD, p); put(h, ring({p.x * .8f, p.y - y - .03f, p.z}, .36f, .014f) * .8f, BRASS, p); }
  for (float sx : {-1.f, 1.f}) for (float sz : {-1.f, 1.f}) { put(h, bone(p, {sx * .32f, .12f, sz * .22f}, {sx * .32f, .74f, sz * .22f}, .016f, .016f), BRASS, p); V w = p - V{sx * .32f, .07f, sz * .22f}; put(h, rod({w.y, w.x, w.z}, .07f, .018f), BLACK, p); }
  for (int i = 0; i < 3; i++) { V c = p - V{-.2f + i * .2f, .36f, -.14f}; put(h, max(cone(c, .045f, .035f, .06f), -cone(c - V{0, .015f, 0}, .045f, .028f, .052f)), WHITE, p); put(h, rod(p - V{-.2f + i * .2f, .312f, -.14f}, .08f, .006f, .004f), CORAL, p); }
  V k = p - V{0, 1.08f, 0};
  float body = egg(k, {.4f, .33f, .36f}); put(h, max(body, -k.y - .27f), KETTLE, k); put(h, ring(k - V{0, -.26f, 0}, .25f, .03f), BRASS, p);
  put(h, max(egg(k - V{0, .23f, 0}, {.24f, .15f, .23f}), .24f - k.y), KETTLE, V{9, 9, 9}); put(h, ring(k - V{0, .25f, 0}, .235f, .018f), BRASS, p);
  put(h, rod(k - V{0, .4f, 0}, .02f, .03f), BRASS, p); put(h, ball(k - V{0, .455f, 0}, .045f), CORAL, p);
  // handle, a hoop from side to side
  { V r = k - V{0, .2f, .05f}; float d = hoop({r.x, r.y, r.z}, .42f, .024f); put(h, max(d, -r.y - .02f), r.y > .28f ? WOOD : BRASS, p); }
  // spout, her good arm
  put(h, bone(k, {.3f, -.05f, -.05f}, {.52f, .06f, -.12f}, .09f, .055f), COPPER, p); put(h, bone(k, {.52f, .06f, -.12f}, {.62f, .24f, -.16f}, .055f, .036f), COPPER, p); put(h, ball(k - V{.62f, .25f, -.16f}, .044f), BRASS, p);
  // the other arm, holding a towel
  put(h, bone(k, {-.36f, 0, -.05f}, {-.53f, -.16f, -.12f}, .03f, .026f), BRASS, p); put(h, bone(k, {-.53f, -.16f, -.12f}, {-.4f, -.27f, -.38f}, .026f, .024f), BRASS, p); put(h, ball(k - V{-.4f, -.27f, -.38f}, .045f), WHITE, p);
  put(h, box(k - V{-.4f, -.4f, -.39f + sinf(p.x * 60) * .008f}, {.075f, .14f, .012f}), CLOTH, p);
  for (float s : {-1.f, 1.f}) {
    put(h, hoop(turnY(k - V{s * .115f, .06f, -.335f}, -s * .25f), .075f, .014f), BRASS, p); put(h, ball(k - V{s * .11f, .06f, -.315f}, .066f), WHITE, p); put(h, ball(k - V{s * .105f + .01f, .055f, -.372f}, .024f), BLACK, p);
    put(h, bone(k, {s * .06f, .165f, -.31f}, {s * .17f, .175f, -.29f}, .012f, .012f), BLACK, p);
  }
  if (on['T']) put(h, egg(k - V{0, -.1f, -.345f}, {.055f, .042f, .03f}), HOLE, p);
  else put(h, bone(k, {-.05f, -.1f, -.35f}, {.05f, -.1f, -.35f}, .013f, .013f), BLACK, p);
}
// The baggage robot: a trunk that has read too much.
static void barnaby(V p, Hit &h) {
  float b = len(p - V{0, .85f, 0}) - 1.05f; if (b > .35f) { put(h, b, LEATHER, p); return; }
  for (float s : {-1.f, 1.f}) { put(h, bone(p, {s * .24f, .5f, 0}, {s * .26f, .1f, 0}, .06f, .05f), STEEL, p); put(h, egg(p - V{s * .27f, .06f, -.07f}, {.1f, .07f, .17f}), DARK, p); }
  V k = p - V{0, .8f, 0}; put(h, box(k, {.46f, .32f, .25f}, .03f), TRUNK, k);
  float open = on['T'] ? .24f : .07f; V l = turnX(k - V{0, .33f, .25f}, open) - V{0, .1f, -.25f}; put(h, box(l, {.465f, .09f, .255f}, .035f), LEATHER, l);
  put(h, box(k - V{0, .33f, .02f}, {.42f, .03f, .2f}), HOLE, p);
  for (float s : {-1.f, 1.f}) {
    put(h, box(k - V{s * .24f, 0, 0}, {.035f, .328f, .258f}, .012f), STRAP, p); put(h, box(l - V{s * .24f, 0, 0}, {.035f, .098f, .263f}, .012f), STRAP, p);
    put(h, box(k - V{s * .24f, .24f, -.262f}, {.05f, .04f, .012f}), BRASS, p);
    for (float t : {-1.f, 1.f}) put(h, ball(k - V{s * .445f, t * .305f, -.235f}, .048f), BRASS, p);
    put(h, ball(l - V{s * .45f, .07f, -.235f}, .045f), BRASS, p);
    V e = l - V{s * .13f, .16f, -.17f}; put(h, ball(e, .095f), WHITE, p); put(h, hoop(e - V{0, 0, .01f}, .097f, .018f), BRASS, p); put(h, ball(e - V{-.012f * s, -.012f, -.08f}, .032f), BLACK, p); put(h, bone(l, {s * .13f, .05f, -.17f}, {s * .13f, .1f, -.17f}, .05f, .05f), BRASS, p);
    V a{s * .47f, .1f, 0}, c{s * .62f, -.14f, -.08f}, d{s * (s > 0 ? .5f : .62f), s > 0 ? -.02f : -.4f, s > 0 ? -.34f : -.12f};
    put(h, bone(k, a, c, .045f, .04f), STRAP, p); put(h, bone(k, c, d, .04f, .035f), STRAP, p); put(h, ball(k - d, .062f), LEATHER, V{9, 9, 9});
  }
  put(h, rod(turnZ(l - V{.02f, .285f, 0}, .12f), .13f, .055f, .015f), CORAL, p); put(h, ring(turnZ(l - V{.02f, .24f, 0}, .12f), .13f, .014f), BRASS, p); put(h, ball(l - V{.01f, .35f, 0}, .022f), BRASS, p);
}
static void chair(V p, Hit &h) {
  float b = len(p - V{0, .6f, 0}) - 1.f; if (b > .35f) { put(h, b, VELVET, p); return; }
  put(h, box(p - V{0, .3f, 0}, {.42f, .1f, .36f}, .08f), VELVET, p); put(h, box(p - V{0, .17f, 0}, {.4f, .05f, .34f}, .02f), BRASS, p); put(h, rod(p - V{0, .07f, 0}, .12f, .08f), BRASS, p);
  // a shell for a back: nine ribs
  for (int i = -4; i <= 4; i++) { float a = i * .27f; V t{sinf(a) * .62f, .36f + cosf(a) * .78f, .34f + fabsf(a) * -.08f}; put(h, bone(p, {sinf(a) * .1f, .34f, .3f}, t, .05f, .1f), VELVET, p); }
  for (float s : {-1.f, 1.f}) { put(h, bone(p, {s * .44f, .5f, .26f}, {s * .44f, .5f, -.28f}, .075f, .075f), VELVET, p); put(h, ball(p - V{s * .44f, .5f, -.35f}, .05f), BRASS, p); put(h, box(p - V{s * .44f, .34f, 0}, {.04f, .16f, .28f}, .03f), VELVET, p); }
}
static void gramophone(V p, Hit &h) {
  float b = len(p - V{0, .4f, 0}) - .75f; if (b > .3f) { put(h, b, HORN, p); return; }
  put(h, box(p - V{0, .1f, 0}, {.27f, .1f, .24f}, .02f), WOOD, p); put(h, box(p - V{0, .02f, 0}, {.29f, .02f, .26f}), BRASS, p); put(h, rod(p - V{0, .215f, -.02f}, .19f, .008f, .004f), BLACK, p); put(h, rod(p - V{0, .225f, -.02f}, .06f, .004f, .003f), CORAL, p);
  put(h, bone(p, {.2f, .2f, .17f}, {.18f, .46f, .16f}, .022f, .028f), BRASS, p);
  V q = turnX(turnZ(p - V{.18f, .46f, .16f}, .35f), 1.0f); float t = clamp(q.y / .55f, 0, 1), r = hypotf(q.x, q.z), a = atan2f(q.z, q.x), R = .03f + .33f * powf(t, 2.3f) + .012f * t * cosf(a * 10);
  put(h, max(fabsf(r - R) - .008f, max(-q.y, q.y - .55f)) * .55f, HORN, q); put(h, bone(p, {.18f, .46f, .16f}, {.02f, .24f, -.05f}, .012f, .01f), STEEL, p);
}
static void room(V p, Hit &h) {
  put(h, p.y, FLOOR, p);
  { // back wall with the door way
    V d = p - V{1.9f, 0, 2}; float w = 2 - p.z, arch = p.y < 1.9f ? fabsf(d.x) - .78f : hypotf(d.x, p.y - 1.9f) - .78f;
    put(h, max(max(w, p.z - 2.25f), -arch), WALL, p);
    // brass frame round the arch
    float fr = hypotf(max(fabsf(arch - .05f) - .05f, 0.f), max(fabsf(p.z - 1.97f) - .06f, 0.f)) - .012f; if (p.y > 0) put(h, fr, BRASS, p);
    float fr2 = hypotf(max(fabsf(arch - .17f) - .025f, 0.f), max(fabsf(p.z - 2.f) - .05f, 0.f)) - .01f; put(h, fr2, BLACK, p);
    if (!on['O']) put(h, max(arch, fabsf(p.z - 2.16f) - .04f), DOOR, V{d.x, p.y, p.z});
    if (!on['O']) { put(h, box(V{fabsf(d.x) - .09f, p.y - 1.05f, p.z - 2.08f}, {.018f, .2f, .025f}), BRASS, p); put(h, hoop(V{d.x, p.y - 1.9f, p.z - 2.12f}, .3f, .03f), BRASS, p); }
    else {
      V r = p - V{1.9f, 1.5f, 4.2f}; put(h, max(-box(r - V{0, 0, -.6f}, {2.f, 1.5f, 2.4f}), box(r - V{0, 0, .1f}, {2.2f, 1.7f, 2.05f})), SUPPER, p);
      V t = p - V{1.75f, 0, 3.4f}; put(h, rod(t - V{0, .8f, 0}, .55f, .02f), CLOTH, p); put(h, cone(t - V{0, .45f, 0}, .36f, .5f + .02f * sinf(atan2f(t.z, t.x) * 14), .53f) * .8f, CLOTH, p);
      put(h, max(egg(t - V{-.05f, .84f, -.15f}, {.2f, .19f, .2f}), .84f - t.y), STEEL, p); put(h, ball(t - V{-.05f, 1.05f, -.15f}, .025f), BRASS, p); put(h, rod(t - V{-.05f, .83f, -.15f}, .25f, .008f, .004f), STEEL, p);
      for (float s : {-1.f, 1.f}) { put(h, rod(t - V{s * .3f, .95f, .1f}, .018f, .13f), WHITE, p); put(h, egg(t - V{s * .3f, 1.12f, .1f}, {.016f, .04f, .016f}), WARM, p); }
      V c = p - V{2.3f, 0, 3.95f}; pomfret(turnY(c, .25f) * (1 / .9f), h, true);
    }
  }
  for (int i = -4; i <= 4; i++) { float x = i * 1.0f - .1f; if (x > .95f && x < 2.9f) continue; put(h, box(p - V{x, 1.95f, 1.98f}, {.035f, 1.45f, .06f}), BRASS, p); put(h, ball(p - V{x, 3.42f, 1.93f}, .07f), BRASS, p); }
  put(h, box(p - V{-1.6f, .5f, 1.98f}, {2.67f, .025f, .05f}), BRASS, p); put(h, box(p - V{3.6f, .5f, 1.98f}, {.7f, .025f, .05f}), BRASS, p); put(h, box(p - V{0, 3.42f, 1.99f}, {4.3f, .02f, .06f}), BRASS, p);
  put(h, 4.2f - p.x, WALL, V{p.z, p.y, p.x}); put(h, p.x + 4.2f, WALL, V{p.z, p.y, p.x}); put(h, 3.95f - p.y, CEIL, p); put(h, p.z + 8, BLACK, p);
  put(h, box(p - V{0, 3.95f, 1.8f}, {4.2f, .14f, .25f}, .05f), CREAM, p); put(h, box(p - V{0, 3.72f, 1.92f}, {4.2f, .05f, .1f}, .03f), CREAM, p);
  { V q = p - V{0, 3.93f, -.6f}; put(h, hypotf(max(fabsf(hypotf(q.x * .55f, q.z) - 1.15f) - .06f, 0.f), max(fabsf(q.y) - .03f, 0.f)) - .02f, GLOW, p); put(h, hypotf(hypotf(q.x * .55f, q.z) - 1.3f, q.y) - .05f, BRASS, p); }
  // sconces: folded fans of milk glass
  for (float x : {-.62f, 3.35f}) { V q = p - V{x, 2.35f, 1.9f}; put(h, max(egg(q, {.24f, .3f + .015f * cosf(atan2f(q.x, q.y + .3f) * 24), .12f}), -q.y - .02f), WARM, p); put(h, egg(q - V{0, -.04f, 0}, {.12f, .07f, .1f}), BRASS, p); put(h, bone(q, {0, -.05f, 0}, {0, -.3f, .02f}, .025f, .008f), BRASS, p); }
  // clock over the door
  { V q = p - V{1.9f, 3.12f, 1.93f}; put(h, disc(q, .27f, .03f), CREAM, V{9, 9, 9}); put(h, hoop(q - V{0, 0, -.02f}, .28f, .035f), BRASS, p); for (int i = 0; i < 12; i++) { float a = i * .5236f; put(h, box(turnZ(q, a) - V{0, .215f, -.03f}, {i % 3 ? .008f : .013f, .024f, .006f}, .003f), BLACK, p); } }
  // picture on the wall
  { V q = p - V{-2.1f, 2.5f, 1.93f}; put(h, max(box(q, {.42f, .54f, .05f}, .02f), -box(q - V{0, 0, -.05f}, {.34f, .46f, .05f})), BRASS, p); put(h, box(q, {.36f, .48f, .02f}), CANVAS, q); }
  // table and gramophone
  { V q = p - V{3.02f, 0, .75f}; put(h, rod(q - V{0, .78f, 0}, .45f, .025f), BLACK, p); put(h, ring(q - V{0, .78f, 0}, .45f, .02f), BRASS, p); put(h, cone(q - V{0, .4f, 0}, .38f, .09f, .05f), BLACK, p); put(h, rod(q - V{0, .03f, 0}, .28f, .03f), BRASS, p); gramophone(turnY(q - V{0, .8f, 0}, .5f), h); }
  // the trap of the folding chair
  { V q = p - V{-1.f, 0, .1f}; put(h, hypotf(max(fabsf(max(fabsf(q.x) - .5f, fabsf(q.z) - .42f)) - .012f, 0.f), p.y) - .006f, BRASS, p); }
  if (on['C']) chair(turnY(p - V{-1.f, 0, .1f}, -.18f), h);
  if (on['P']) pomfret(turnY(p - V{.12f, 0, -1.25f}, 0), h);
  if (on['A']) { if (on['C']) tansy(turnY(p - V{-1.02f, .1f, -.3f}, -.2f), h); else tansy(turnY(p - V{-1.38f, 0, -1.2f}, -.2f), h); }
  if (on['B']) barnaby(turnY(p - V{-1.36f, 0, -1.25f}, -.25f), h);
}
// Things on black, all of them inside a ball of radius 1.
static void thing(V p, Hit &h) {
  const std::string &w = what;
  if (w == "pomfret") { V q = p + V{0, 1.42f, 0}; pomfret(turnY(q, on['F'] ? 0 : .15f), h); }
  else if (w == "tansy") tansy(turnY(p + V{0, 1.1f, 0}, -.12f), h);
  else if (w == "barnaby") barnaby(turnY(p + V{0, .95f, 0}, -.12f), h);
  else if (w == "ticket") { V q = turnZ(turnX(p, .5f), -.25f); float d = box(q, {.85f, .42f, .015f}); for (float s : {-1.f, 1.f}) d = max(d, .11f - hypotf(q.x - s * .85f, q.y)); put(h, d, TICKET, q); }
  else if (w == "chit") { V q = turnY(turnZ(turnX(p, .35f), .12f), .3f); q.z += .05f * sinf(q.y * 3); put(h, box(q, {.55f, .78f, .012f}) * .8f, CHIT, q); put(h, rod(turnX(q - V{.25f, -.5f, -.04f}, 1.57f), .15f + .012f * sinf(atan2f(q.y + .5f, q.x - .25f) * 9), .03f, .02f), WAX, p); }
  else if (w == "sweet") { V q = turnZ(p, .5f); put(h, egg(q, {.42f, .34f, .34f}), SWEET, q); for (float s : {-1.f, 1.f}) { V c = q - V{s * .62f, 0, 0}; float a = atan2f(c.z, c.y); put(h, cone(V{c.y, s * c.x, c.z}, .22f, .05f, .3f + .04f * cosf(a * 9)) * .7f, SWEET, V{c.x, a, 8}); } }
  else if (w == "napkin") { V q = turnY(p + V{0, .6f, 0}, .3f); float a = atan2f(q.z, q.x); put(h, cone(q - V{0, .55f, 0}, .6f, .55f + .06f * cosf(a * 7), .02f) * .6f, CLOTH, p); put(h, ring(q - V{0, .02f, 0}, .53f, .05f), CORAL, p); }
  else if (w == "tie") { V q = turnZ(p, .1f); q.z += .06f * sinf(q.y * 4); V a = q - V{0, .72f, 0}; put(h, box(a, {.15f - (a.y < 0 ? -a.y * .3f : 0), .13f, .08f}, .04f), TIE, q); float w2 = .1f + .17f * clamp((.6f - q.y) / 1.2f, 0, 1); float d = max(fabsf(q.x) - w2, fabsf(q.z) - .03f); d = max(d, max(q.y - .62f, -(q.y + .9f - fabsf(q.x) * .8f))); put(h, d * .7f, TIE, q); }
  else if (w == "spoon") { V q = turnZ(turnX(p, .5f), .7f); put(h, bone(q, {0, .1f, 0}, {0, -.85f, 0}, .035f, .06f), STEEL, q); float e = egg(q - V{0, .5f, 0}, {.24f, .36f, .09f}); put(h, max(e, -egg(q - V{0, .5f, -.07f}, {.21f, .32f, .09f})), STEEL, q); }
  else if (w == "key") { V q = turnZ(turnY(p, .4f), -.7f); put(h, hoop(q - V{0, .5f, 0}, .24f, .06f), BRASS, q); put(h, bone(q, {0, .26f, 0}, {0, -.8f, 0}, .05f, .05f), BRASS, q); put(h, box(q - V{.14f, -.65f, 0}, {.12f, .12f, .03f}), BRASS, q); put(h, ball(q - V{0, .2f, 0}, .08f), BRASS, q); }
  else if (w == "chair") chair(turnY((p + V{0, .78f, 0}) * 1.f, .5f), h);
  else if (w == "gramophone") gramophone(turnY(p * .7f + V{-.03f, .42f, 0}, .5f), h);
  else if (w == "lamp") { V q = p + V{0, .35f, 0}; put(h, max(egg(q, {.65f, .85f + .04f * cosf(atan2f(q.x, q.y + .8f) * 24), .35f}), -q.y - .02f), WARM, p); put(h, egg(q - V{0, -.08f, 0}, {.33f, .18f, .26f}), BRASS, p); put(h, bone(q, {0, -.1f, 0}, {0, -.55f, 0}, .08f, .02f), BRASS, p); }
  else if (w == "clock") { V q = turnY(p, .35f); put(h, disc(q, .72f, .1f), CREAM, V{9, 9, 9}); put(h, hoop(q - V{0, 0, -.08f}, .74f, .1f), BRASS, p); for (int i = 0; i < 12; i++) put(h, box(turnZ(q, i * .5236f) - V{0, .56f, -.1f}, {i % 3 ? .02f : .035f, .07f, .015f}, .005f), BLACK, p); put(h, box(turnZ(q, .84f) - V{0, .22f, -.13f}, {.022f, .26f, .01f}, .004f), BLACK, p); put(h, box(turnZ(q, -2.13f) - V{0, .17f, -.12f}, {.035f, .19f, .01f}, .004f), BLACK, p); put(h, ball(q - V{0, 0, -.12f}, .05f), BRASS, p); }
  else if (w == "picture") { V q = turnY(p, on['R'] ? .5f : -.45f); put(h, max(box(q, {.68f, .86f, .08f}, .03f), -box(q - V{0, 0, -.08f}, {.54f, .72f, .08f})), BRASS, p); put(h, box(q, {.56f, .74f, .03f}), CANVAS, q * (1 / 1.6f)); }
  else if (w == "door") { V q = turnY(p + V{0, .2f, 0}, .4f); float a = q.y < .4f ? fabsf(q.x) - .5f : hypotf(q.x, q.y - .4f) - .5f; float o = max(a, -q.y - .75f); put(h, max(o, fabsf(q.z) - .04f), DOOR, V{q.x * 1.56f, (q.y - .4f) * 1.56f + 1.9f, 0}); put(h, max(max(o - .08f, -o), fabsf(q.z + .02f) - .09f), BRASS, p); put(h, hoop(q - V{0, .4f, -.05f}, .19f, .025f), BRASS, p); }
  else if (w.rfind("tube", 0) == 0) { int c = w[4] == '1' ? CORAL : w[4] == '2' ? COPPER : STEEL; V q = turnY(p, .45f); V r{q.x, q.z, q.y}; put(h, max(fabsf(hypotf(q.x, q.y) - (.38f + .24f * powf(clamp(-q.z * 1.3f, 0, 1), 2))) - .03f, fabsf(q.z) - .6f) * .7f, BRASS, q); put(h, disc(q - V{0, 0, .2f}, .4f, .02f), HOLE, q); put(h, hoop(q - V{0, 0, -.58f}, .56f, .05f), c, q); put(h, box(q - V{0, 0, .6f}, {.8f, .8f, .03f}, .02f), c, V{9, 9, 9}); (void)r; }
}
static Hit scene(V p) { Hit h{1e9f, BLACK, p}; if (what == "room") room(p, h); else thing(p, h); return h; }

struct Mat { V c; float gloss, spec, mirror; V glow; };
static float noise(V p) { auto r = [](int x, int y, int z) { unsigned n = x * 374761393u + y * 668265263u + z * 2147483647u; n = (n ^ n >> 13) * 1274126177u; return ((n ^ n >> 16) & 0xffff) / 65535.f; }; int x = floorf(p.x), y = floorf(p.y), z = floorf(p.z); float a = p.x - x, b = p.y - y, c = p.z - z, s = 0; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c); for (int i = 0; i < 8; i++) s += r(x + (i & 1), y + (i >> 1 & 1), z + (i >> 2)) * (i & 1 ? a : 1 - a) * (i & 2 ? b : 1 - b) * (i & 4 ? c : 1 - c); return s; }
static Mat look(int m, V q) {
  static const V O{0, 0, 0}; float n;
  switch (m) {
    case WALL: {
      if (q.y < .5f) { n = noise(q * 3) + .5f * noise(q * 9); return {mix(hex(0x1a1420), hex(0x4a3346), step(.72f, .8f, n) * step(.95f, .84f, n)), 60, .5f, .16f, O}; }
      if (q.y > 3.42f) { float w = fabsf(fmodf(fabsf(q.x) * 2.5f, 1) - .5f) * 2, y = (q.y - 3.42f) / .3f; return {(fabsf(y - w) < .16f) ? hex(0xd8b368) : hex(0x5d2440), 40, .5f, .05f, O}; }
      float g = noise({q.x * 6, q.y * .8f, 3}); float u = fmodf(q.x + 10.1f, 1.f) - .5f; float dia = fabsf(u) / .3f + fabsf(q.y - 2.0f) / 1.1f; V c = mix(hex(0x1f6a6b), hex(0x2f8783), g); if (dia < 1 && dia > .955f) c = hex(0xe0bd74); else if (dia < .955f) c = mix(hex(0x17504f), hex(0x246a68), g); return {c, 50, .45f, .1f, O}; }
    case FLOOR: { // scales, like a fish or a theatre
      float s = .8f, X = q.x / s, Z = q.z / s; float best = 9; int id = 0; for (int r = 1; r >= -1; r--) { float row = floorf(Z * 2) + r; float cz = row / 2, ox = fmodf(fabsf(row), 2) * .5f, cx = floorf(X - ox + .5f) + ox; float d = hypotf(X - cx, Z - cz); if (Z >= cz && d < .5f + 1e-3f) { best = d; id = 1; } } (void)id;
      if (best > .5f) best = .5f; V c = best > .47f ? hex(0xcaa257) : best > .36f ? hex(0x6b2f4c) : best > .3f ? hex(0xcaa257) : best > .14f ? hex(0xe9dcc0) : hex(0x2b6d6c); float k = .85f + .25f * noise(q * 14); return {c * k, 90, .5f, .24f, O}; }
    case CEIL: return {hex(0xd9c6a4), 10, .05f, 0, O};
    case BRASS: return {hex(0xd9a94e), 45, 1.1f, .3f, O};
    case KNOB: return {hex(0xc08a35), 50, 1.1f, .3f, O};
    case FACE: { bool hole = hypotf(q.x, (q.y + .085f)) < .032f || (q.y < -.085f && q.y > -.17f && fabsf(q.x) < .014f + (-.085f - q.y) * .26f); if (hole && q.z < 0) return on['T'] ? Mat{hex(0xff9a30), 5, 0, 0, hex(0xffa23c) * 1.4f} : Mat{hex(0x080404), 20, .3f, 0, O}; return {hex(0xe9bd62), 70, 1.3f, .34f, O}; }
    case BODY: { if (q.x > 5) return {hex(0x4b2747), 50, .8f, .12f, O}; float lap = .03f + clamp((q.y - .8f) / .6f, 0, 1) * .15f; if (q.z < 0 && fabsf(q.x) < lap && q.y > .8f) return {hex(0xf2e4c4), 20, .2f, 0, O}; if (q.z < 0 && fabsf(q.x) < lap + .025f && q.y > .8f) return {hex(0xd9a94e), 45, 1, .2f, O}; return {hex(0x4b2747), 50, .8f, .12f, O}; }
    case COPPER: return {hex(0xd0713e), 55, 1.1f, .3f, O};
    case KETTLE: { bool band = q.x < 5 && q.y < -.17f && q.y > -.215f; return {band ? hex(0xf0dcae) : hex(0xd0713e), 60, 1.1f, .3f, O}; }
    case CREAM: return {hex(0xefe2c6), 20, .15f, 0, O};
    case BLACK: return {hex(0x100d14), 70, .8f, .1f, O};
    case DARK: return {hex(0x2a2230), 40, .7f, .08f, O};
    case WHITE: return {hex(0xf6f2ea), 60, .5f, .04f, O};
    case CORAL: return {hex(0xe25a45), 40, .5f, .06f, O};
    case WAX: return {hex(0xb52a2a), 30, .8f, .05f, O};
    case VELVET: return {hex(0x9c2f5c), 6, .25f, 0, O};
    case LEATHER: n = noise(q * 26); return {mix(hex(0x7d4a26), hex(0x9a6034), n), 22, .4f, .03f, O};
    case TRUNK: { n = noise(q * 26); Mat t{mix(hex(0x7d4a26), hex(0x9a6034), n), 22, .4f, .03f, O}; if (q.z < -.2f) { V a = turnZ(q - V{-.02f, .06f, 0}, .2f); if (fabsf(a.x) < .13f && fabsf(a.y) < .08f) t.c = fabsf(a.y) < .025f ? hex(0xf0e2bd) : hex(0x2b7f7d); V b = turnZ(q - V{.08f, -.16f, 0}, -.3f); if (hypotf(b.x, b.y) < .09f) t.c = hypotf(b.x, b.y) < .05f ? hex(0xf0e2bd) : hex(0xe25a45); V c = turnZ(q - V{-.36f, -.1f, 0}, -.1f); if (fabsf(c.x) < .05f && fabsf(c.y) < .1f) t.c = fmodf(c.y + 1, .05f) < .025f ? hex(0xe8c050) : hex(0x4b2747); } return t; }
    case STRAP: return {hex(0x3b2013), 30, .5f, .03f, O};
    case GLOW: return {hex(0xfff0d0), 1, 0, 0, hex(0xfff0d0) * 1.3f};
    case WARM: return {hex(0xffe3a8), 1, 0, 0, hex(0xffd89a) * .95f};
    case CLOTH: return {hex(0xf5efe2), 8, .05f, 0, O};
    case WOOD: n = noise({q.x * 5, q.y * 40, q.z * 5}); return {mix(hex(0x552711), hex(0x8a4a22), n), 40, .5f, .07f, O};
    case HORN: return {hex(0xe0b155), 40, 1.1f, .22f, O};
    case STEEL: return {hex(0xc3c8d0), 60, 1.2f, .4f, O};
    case TICKET: { V c = hex(0xe9c98d); if (fabsf(q.x) > .55f && fabsf(q.x) < .57f && fmodf(q.y + 2, .08f) < .045f) c = hex(0x5a2a20); if (fabsf(q.x) < .45f) { if (fabsf(q.y - .16f) < .06f) c = hex(0xb0402f); else if (fabsf(q.y + .02f) < .02f || (fabsf(q.y + .14f) < .02f && q.x < .2f)) c = hex(0x6b4632); } return {c, 10, .1f, 0, O}; }
    case CHIT: { V c = hex(0xf3ead2); if (fabsf(q.y - .55f) < .06f && fabsf(q.x) < .3f) c = hex(0x2b6d6c); for (int i = 0; i < 5; i++) if (fabsf(q.y - .3f + i * .13f) < .014f && q.x > -.42f && q.x < .42f - (i == 4) * .5f) c = hex(0x8c7a66); if (fabsf(q.y + .5f + .05f * sinf(q.x * 30)) < .018f && q.x > -.42f && q.x < 0) c = hex(0x1c2a7a); return {c, 8, .05f, 0, O}; }
    case SWEET: { float a = q.z > 5 ? q.y * 3 : atan2f(q.z, q.y) * 3 + q.x * 6; return {sinf(a) > 0 ? hex(0xf4ecdc) : hex(0xd63a55), 80, 1, .12f, O}; }
    case TIE: { float s = fmodf(q.x * .7f + q.y + 4, .22f); return {s < .05f ? hex(0xf0d27a) : s < .09f ? hex(0xf4ecdc) : hex(0x1f5f96), 20, .5f, 0, O}; }
    case CANVAS: { if (on['R']) { n = noise(q * 30); V c = mix(hex(0x8f7350), hex(0xa58a63), n); if (fabsf(q.x) < .02f || fabsf(q.y) < .02f) c = hex(0x5a4128); return {c, 5, .05f, 0, O}; }
      // the founder: a lady with a very high hat, looking down at us
      V c = mix(hex(0x4a5b4a), hex(0x23302c), clamp(len(q) * 2, 0, 1)); auto in = [&](float x, float y, float a, float b) { float u = (q.x - x) / a, v = (q.y - y) / b; return u * u + v * v < 1; };
      if (in(0, -.42f, .28f, .22f)) c = hex(0x9c2f5c); if (in(0, -.27f, .1f, .07f)) c = hex(0xf4ecdc); if (in(0, -.06f, .115f, .16f)) c = hex(0xe3b48f); if (in(0, .06f, .14f, .06f)) c = hex(0xcfcfd4); if (fabsf(q.x) < .11f + q.y * .1f && q.y > .09f && q.y < .4f) c = hex(0x1c1722); if (in(0, .1f, .2f, .028f)) c = hex(0x1c1722); if (fabsf(q.y - .15f) < .02f && fabsf(q.x) < .125f) c = hex(0xe25a45);
      for (float s : {-1.f, 1.f}) { if (in(s * .045f, -.03f, .022f, .012f)) c = hex(0xf6f2ea); if (in(s * .045f, -.034f, .009f, .01f)) c = hex(0x15101a); } if (in(0, -.15f, .035f, .009f)) c = hex(0x9a3030); if (in(0, -.08f, .013f, .035f)) c = hex(0xc9946c); return {c, 30, .3f, .03f, O}; }
    case HOLE: return {hex(0x120608), 5, .1f, 0, O};
    case PAPER: return {hex(0xf3ead2), 8, .05f, 0, O};
    case SUPPER: { float u = fabsf(fmodf(q.x * 3 + q.z * 3 + 30, 1) - .5f); return {q.y < .05f ? hex(0x7c2b3e) : u < .06f ? hex(0xf0c870) : hex(0xc98645), 20, .3f, .03f, hex(0xffb35a) * .1f}; }
    case DOOR: { V c = hex(0xb8432f); float r = hypotf(q.x, q.y - 1.9f), a = atan2f(q.x, 1.9f - q.y); if (r < .3f) return {hex(0xffc878), 60, .8f, .1f, hex(0xffb75a) * .55f}; bool ray = fabsf(fmodf(a * 5.5f + 50, 1) - .5f) < .05f + .0f; float sc = fmodf(r * 2.6f, 1); if (sc < .09f) c = hex(0xe5bd6a); else if (ray) c = hex(0xe5bd6a); else if (fmodf(floorf(r * 2.6f) + floorf(a * 5.5f + 50.5f), 2) == 0) c = hex(0x9a3326); if (fabsf(q.x) < .008f) c = hex(0x240a08); return {c, 60, .7f, .1f, O}; }
    default: return {hex(0x888888), 10, .1f, 0, O};
  }
}
static bool march(V o, V d, float far, Hit &h, float &t) { t = .002f; for (int i = 0; i < 160 && t < far; i++) { h = scene(o + d * t); if (h.d < .0006f + t * .0002f) return true; t += h.d * .92f; } return false; }
static float shade(V p, V to, float far, float k) { float r = 1, t = .03f; for (int i = 0; i < 44 && t < far; i++) { float d = scene(p + to * t).d; if (d < .0008f) return 0; r = min(r, k * d / t); t += clamp(d, .02f, .5f); } return clamp(r, 0, 1); }
struct Light { V p, c; float k; };
static std::vector<Light> lights; static V ambient, voidc;
static V trace(V o, V d, int depth) {
  Hit h; float t;
  if (!march(o, d, 24, h, t)) { if (depth == 0) return voidc; float u = d.y * .5f + .5f; return mix(hex(0x1a1014), hex(0xe8d8c0), step(.45f, .95f, u)) * .8f + V{1, .95f, .85f} * (step(.93f, .97f, dot(d, norm({-.5f, .7f, -.6f}))) * 1.2f); }
  V p = o + d * t; const float e = .0012f; auto f = [&](V q) { return scene(q).d; };
  V n = norm(V{1, -1, -1} * f(p + V{e, -e, -e}) + V{-1, -1, 1} * f(p + V{-e, -e, e}) + V{-1, 1, -1} * f(p + V{-e, e, -e}) + V{1, 1, 1} * f(p + V{e, e, e}));
  Mat m = look(h.m, h.q); float ao = 0, w = 1; for (int i = 1; i <= 5; i++) { float s = .05f * i * (what == "room" ? 1.6f : 1); ao += (s - f(p + n * s)) * w; w *= .72f; } ao = clamp(1 - ao * 1.9f, .12f, 1);
  V c = m.glow + m.c * ambient * ao * (.75f + .25f * n.y); V s{0, 0, 0};
  for (auto &l : lights) { V to = l.p - p; float r = len(to); to = to * (1 / r); float nl = dot(n, to); if (nl <= 0) continue; float sh = shade(p + n * .004f, to, r - .15f, l.k); if (sh <= 0) continue; V in = l.c * (sh / (r * r)); c = c + m.c * in * nl; V half = norm(to - d); float sp = powf(max(dot(n, half), 0.f), m.gloss) * m.spec; s = s + in * sp; }
  bool metal = h.m == BRASS || h.m == COPPER || h.m == KNOB || h.m == FACE || h.m == HORN || h.m == KETTLE; V tint = metal ? m.c * 1.6f : V{1, 1, 1}; c = c + s * tint;
  if (m.mirror > 0 && depth < 2) { float fr = m.mirror + (1 - m.mirror) * powf(1 - max(-dot(d, n), 0.f), 5) * .5f; V r = d - n * (2 * dot(d, n)); c = c * (1 - fr * .6f) + trace(p + n * .006f, r, depth + 1) * tint * fr; }
  return c;
}
int main(int argc, char **argv) {
  if (argc < 11) return 2;
  what = argv[1]; for (char *c = argv[2]; *c; c++) on[(int)*c & 127] = true;
  int W = atoi(argv[4]), H = atoi(argv[5]), x0 = atoi(argv[6]), y0 = atoi(argv[7]), x1 = atoi(argv[8]), y1 = atoi(argv[9]), N = atoi(argv[10]);
  V eye, at; float tanx;
  if (what == "room") {
    eye = {0, 1.62f, -5.4f}; at = {0, 1.5f, 2}; tanx = .53f; ambient = V{.42f, .37f, .36f}; voidc = {0, 0, 0};
    lights = {{{-1.2f, 3.55f, -1.6f}, V{1, .86f, .66f} * 7.f, 9}, {{1.6f, 3.4f, -.2f}, V{1, .82f, .6f} * 4.5f, 9}, {{-2.6f, 2.4f, -5.2f}, V{.62f, .75f, 1} * 6.f, 14}, {{-.62f, 2.5f, 1.4f}, V{1, .75f, .42f} * .55f, 6}, {{3.35f, 2.5f, 1.4f}, V{1, .75f, .42f} * .55f, 6}};
    if (on['O']) lights.push_back({{1.9f, 2.5f, 3.3f}, V{1, .74f, .42f} * 5.5f, 8});
  } else {
    bool bot = what == "pomfret" || what == "tansy" || what == "barnaby"; ambient = V{.3f, .29f, .33f}; voidc = {0, 0, 0}; eye = {0, .35f, -5}; at = {0, 0, 0}; tanx = .215f;
    lights = {{{-2.2f, 3, -3.4f}, V{1, .95f, .86f} * 15.f, 12}, {{3, .8f, -2.4f}, V{.7f, .8f, 1} * 5.f, 12}};
    if (bot && !on['F']) { eye = {0, .1f, -7}; tanx = what == "pomfret" ? .077f : .088f; at = {0, what == "pomfret" ? -.36f : what == "barnaby" ? -.08f : -.24f, 0}; }
    if (bot && on['F']) { eye = {0, .1f, -7}; tanx = what == "tansy" ? .062f : what == "barnaby" ? .072f : .055f; at = what == "tansy" ? V{.02f, .1f, 0} : what == "barnaby" ? V{0, .27f, 0} : V{0, .38f, 0}; }
  }
  V fw = norm(at - eye), rt = norm(cross({0, 1, 0}, fw)), up = cross(fw, rt);
  std::vector<unsigned char> out((x1 - x0) * (y1 - y0) * 3);
#pragma omp parallel for schedule(dynamic, 4)
  for (int y = y0; y < y1; y++) for (int x = x0; x < x1; x++) {
    V c{0, 0, 0};
    for (int i = 0; i < N * N; i++) { float u = (x + (i % N + .5f) / N) / W * 2 - 1, v = (1 - (y + (i / N + .5f) / N) / H * 2) * H / W; V s = trace(eye, norm(fw + rt * (u * tanx) + up * (v * tanx)), 0); auto tone = [](float a) { a = max(a, 0.f); return a < .6f ? a : .6f + .4f * (1 - expf(-(a - .6f) / .4f)); }; c = c + V{tone(s.x), tone(s.y), tone(s.z)}; }
    c = c * (1.f / (N * N)); unsigned char *o = &out[((y - y0) * (x1 - x0) + x - x0) * 3]; float v[3] = {c.x, c.y, c.z}; for (int k = 0; k < 3; k++) o[k] = (unsigned char)clamp(powf(v[k], 1 / 2.2f) * 255 + .5f, 0, 255);
  }
  FILE *f = fopen(argv[3], "wb"); if (!f) return 1; fprintf(f, "P6\n%d %d\n255\n", x1 - x0, y1 - y0); fwrite(out.data(), 1, out.size(), f); fclose(f); return 0;
}
