"use strict";
/* GALENA portraits. Own drawings, own people: nothing is traced or copied.
   Each one is painted with vector shapes in a 52 x 89 window (the size measured
   on the game frame, A-), four times larger, then reduced to 52 x 89 tones.
   Tones go from 0 (black) to 1 (light); app.js maps them to green. */

(() => {
  const W = 52, H = 89, K = 4;

  /* ---- brushes: f fills, l draws a line, s is a soft patch ---- */
  function brushes(c) {
    const grey = (t, a) => { const v = Math.round(t * 255); return `rgba(${v},${v},${v},${a})`; };
    return {
      c,
      f(t, d, a = 1) { c.fillStyle = grey(t, a); c.fill(new Path2D(d)); },
      l(t, w, d, a = 1) { c.strokeStyle = grey(t, a); c.lineWidth = w; c.stroke(new Path2D(d)); },
      s(t, blur, d, a = 1) {
        /* a shape drawn outside the picture leaves only its shadow inside */
        c.save();
        c.shadowColor = grey(t, a); c.shadowBlur = blur * K; c.shadowOffsetX = 400 * K;
        c.translate(-400, 0); c.fillStyle = "#000"; c.fill(new Path2D(d));
        c.restore();
      },
      in(d, paint) { c.save(); c.clip(new Path2D(d)); paint(); c.restore(); },
      /* a lock of hair or beard: a stroke that ends in a point */
      lock(t, w, x0, y0, x1, y1, x2, y2, a = 1) {
        const nx = y2 - y0, ny = x0 - x2, n = Math.hypot(nx, ny) || 1, ox = nx / n * w / 2, oy = ny / n * w / 2;
        this.f(t, `M${x0 - ox} ${y0 - oy}Q${x1 - ox} ${y1 - oy} ${x2} ${y2}Q${x1 + ox} ${y1 + oy} ${x0 + ox} ${y0 + oy}Z`, a);
      },
    };
  }

  /* Fixed random numbers, so each face is always the same. */
  function dice(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

  /* ---- a face seen from the front, lit from the upper left ---- */
  function face(b, o, m) {
    const { skin = .66, w = 17, jaw = 12, chin = 72, eye = 42, nose = 54, lips = 61, gap = 8.6, age = 0, brow = 1.6, female = false } = o;
    const x = 26, dark = skin * .16, half = skin * .42;
    const head = `M${x - w} 30C${x - w - .6} 40 ${x - w + .6} 50 ${x - jaw - 1} ${chin - 12}C${x - jaw + 1.5} ${chin - 6} ${x - 6} ${chin} ${x} ${chin}`
      + `C${x + 6} ${chin} ${x + jaw - 1.5} ${chin - 6} ${x + jaw + 1} ${chin - 12}C${x + w - .6} 50 ${x + w + .6} 40 ${x + w} 30C${x + w - 1} 14 ${x - w + 1} 14 ${x - w} 30Z`;
    b.f(skin, head);
    b.in(head, () => {
      b.s(skin * 1.3, 5, `M14 24H25L22 36H13Z`, .8);
      /* shadow side: temple, cheek and jaw, with a hard edge as in ink */
      b.s(half, 3, `M${x + w + 4} 20L${x + 11} 26 ${x + 12.5} 44 ${x + 9.5} ${nose + 3} ${x + 7} ${chin - 5} ${x} ${chin + 4}H50Z`, .95);
      b.f(half * .9, `M${x + 8} 18L${x + 10.5} 30 ${x + 14} ${eye - 2} ${x + 9.5} ${eye + 7} ${x + 11.5} ${nose - 2} ${x + 8} ${nose + 5} ${x + 8.6} ${lips + 3} ${x + 2} ${chin + 3}H50V18Z`, .8);
      /* hatching on the edge of the shadow, and two brush marks in the light */
      for (let i = 0; i < 9; i++) b.l(half * .8, .6, `M${x + 6.4 + (i % 3)} ${26 + i * 5}l5 -3.4`, .55);
      b.l(skin * 1.35, 1.6, `M${x - w + 4} ${eye + 7}Q${x - 9} ${eye + 11} ${x - 6} ${nose + 4}`, .5);
      b.l(half, .7, `M${x - w + 1} ${eye + 8}L${x - jaw + .6} ${lips}M${x - w + 2.4} ${eye + 11}L${x - jaw + 2.6} ${lips + 3}`, .6);
      b.s(half, 3, `M${x - w - 3} 44L${x - w + 3} ${nose} ${x - jaw + 3} ${chin - 4} ${x - 3} ${chin + 4}H4Z`, .75);
      /* sockets */
      b.s(dark, 3, `M${x - gap - 6} ${eye - 5}L${x - 2} ${eye - 4} ${x - 3} ${eye + 1} ${x - gap - 5} ${eye + 1}Z`, female ? .35 : .7);
      b.s(dark, 3, `M${x + gap + 6} ${eye - 5}L${x + 2} ${eye - 4} ${x + 3} ${eye + 1} ${x + gap + 5} ${eye + 1}Z`, female ? .5 : .85);
      /* nose: side plane, wings, and the shadow it throws */
      b.f(half, `M${x + 1} ${eye - 2}L${x + 3.4} ${eye + 4} ${x + 2.4} ${nose - 3} ${x + 4.6} ${nose} ${x + 1} ${nose + 1.4} ${x + 1.6} ${nose - 4}Z`, female ? .55 : .85);
      b.s(skin * 1.4, 1.6, `M${x - 1.4} ${eye}H${x + .6}L${x + .8} ${nose - 1}H${x - 1.8}Z`, .9);
      b.f(half * .7, `M${x - 3.4} ${nose + .6}Q${x} ${nose + 2.4} ${x + 4.4} ${nose + .4}L${x + 3} ${nose + 3}H${x - 1.6}Z`, .75);
      b.f(dark, `M${x - 2.8} ${nose + .4}l1.8 .2l-.4 1.1l-1.4 -.4ZM${x + 3.2} ${nose + .4}l-1.8 .2l.4 1.1l1.4 -.4Z`);
      b.s(half, 1.5, `M${x - 6} ${lips + 4}H${x + 6}L${x + 3} ${lips + 7}H${x - 3}Z`, .8);
      if (age) {
        b.l(half * .7, .9, `M${x - 4} ${nose - 1}Q${x - 7.5} ${nose + 3} ${x - 8} ${lips + 2}M${x + 5} ${nose - 1}Q${x + 8.5} ${nose + 3} ${x + 8} ${lips + 3}`, age);
        b.l(half, .7, `M${x - 13} 27Q${x - 4} 25 ${x + 9} 27M${x - 11} 31Q${x - 3} 29.4 ${x + 7} 31`, age * .8);
        b.l(half * .8, .7, `M${x - gap - 5} ${eye + 4}Q${x - gap} ${eye + 6.4} ${x - 4} ${eye + 4}M${x + gap + 5} ${eye + 4}Q${x + gap} ${eye + 6.4} ${x + 4} ${eye + 4}M${x - gap - 5.5} ${eye + 1}l-2.6 2M${x - 1.4} ${eye - 6}l-.4 3.4M${x + 1.2} ${eye - 6}l.4 3.4`, age);
      }
    });
    eyes(b, o, m, { x, eye, gap, brow, skin, dark, half, female });
    mouth(b, m, { x, lips, skin, dark, half, female, wide: o.wide || 6 });
  }

  function eyes(b, o, m, { x, eye, gap, brow, skin, dark, half, female }) {
    const tilt = o.tilt ?? .8, ink = .04;
    for (const side of [-1, 1]) {
      const X = (u) => x + side * (gap + u), lit = side < 0 ? skin * 1.25 : skin * .85;
      if (m.blink) {
        b.l(ink, 1.1, `M${X(-4.6)} ${eye + .8}Q${X(0)} ${eye + 2.4} ${X(4.8)} ${eye + .4}`);
      } else {
        b.f(lit, `M${X(-4.6)} ${eye + 1}Q${X(-.5)} ${eye - 3} ${X(4.8)} ${eye}Q${X(0)} ${eye + 3} ${X(-4.6)} ${eye + 1}Z`);
        b.f(ink, `M${X(-2)} ${eye - 1.6}h${side * 4}v2.6q${side * -2} 1.6 ${side * -4} 0Z`);
        b.f(lit, `M${X(0) - .9} ${eye - 1.2}h1v1h-1Z`);
        b.l(ink, female ? 1.5 : 1.2, `M${X(-4.8)} ${eye + .8}Q${X(-1)} ${eye - 2.8} ${X(female ? 5.8 : 5)} ${eye - (female ? .8 : -.2)}`);
        b.l(half * .8, .6, `M${X(-3.6)} ${eye + 1.8}Q${X(0)} ${eye + 3} ${X(4)} ${eye + 1}`, .8);
      }
      b.l(half, .6, `M${X(-4)} ${eye - 2.6}Q${X(0)} ${eye - 4} ${X(4.6)} ${eye - 2}`, .7);
      const by = eye - (o.lift ?? 5.4);
      b.f(o.browTone ?? .06, `M${X(-5.6)} ${by + tilt + brow * .5}Q${X(0)} ${by - 1 - brow * .4} ${X(6.4)} ${by + .8}Q${X(0)} ${by + brow * .7} ${X(-5.4)} ${by + tilt + brow * 1.3}Z`);
    }
  }

  function mouth(b, m, { x, lips, skin, dark, half, female, wide }) {
    const open = [0, 1.6, 3][m.mouth || 0], w = wide - open * .35;
    if (open) {
      b.f(.03, `M${x - w + 1} ${lips}Q${x} ${lips - 1.2} ${x + w - 1} ${lips}Q${x} ${lips + open * 2} ${x - w + 1} ${lips}Z`);
      if (open > 2) b.f(skin * .9, `M${x - 2.6} ${lips - .3}h5v.8h-5Z`);
    }
    b.f(half * (female ? .75 : .95), `M${x - w} ${lips + .2}Q${x - 2} ${lips - 2.4} ${x} ${lips - 1.5}Q${x + 2} ${lips - 2.4} ${x + w} ${lips + .2}Q${x} ${lips - .6} ${x - w} ${lips + .2}Z`);
    b.f(skin * (female ? .72 : .85), `M${x - w + 1.2} ${lips + .4 + open}Q${x} ${lips + .8 + open} ${x + w - 1.2} ${lips + .4 + open}Q${x} ${lips + 3.6 + open} ${x - w + 1.2} ${lips + .4 + open}Z`);
    b.f(skin * 1.2, `M${x - 2.6} ${lips + 1.2 + open}h3.4v.8h-3Z`, .8);
    if (!open) b.l(.06, .9, `M${x - w - .4} ${lips + .4}Q${x - 2} ${lips - .2} ${x} ${lips + .4}T${x + w + .4} ${lips + .2}`);
    b.l(dark, .8, `M${x - 2.6} ${lips + 4.4 + open}h5.4`, .5);
  }

  const neck = (b, t, y = 66, w = 9) => {
    b.f(t * .62, `M${26 - w} ${y - 8}L${26 - w - 1} ${y + 16}H${26 + w + 1}L${26 + w} ${y - 8}Z`);
    b.f(t * .16, `M${26 - w} ${y - 4}Q26 ${y + 12} ${26 + w} ${y - 4}L${26 + w + 1} ${y + 18}H28L22 ${y + 8}Z`, .9);
  };

  /* ---- the people ---- */
  const PEOPLE = {
    /* The visitor: parka hood with a fur edge. */
    you(b, m) {
      const r = dice(77);
      b.f(.3, "M-2 91V44C-2 8 10 -4 26 -4S54 8 54 44V91Z");
      b.f(.16, "M34 -4C50 2 54 20 54 44V91H40Z", .8);
      b.f(.05, "M7 30C7 10 16 5 26 5S45 10 45 30V66L36 80H16L7 66Z");
      neck(b, .6, 66, 8);
      b.c.save(); b.c.translate(26, 46); b.c.rotate(-.05); b.c.scale(.88, .9); b.c.translate(-26, -45);
      face(b, { skin: .55, w: 16.5, jaw: 11, chin: 71, female: true, brow: 1.7, tilt: 1.4, wide: 6, lift: 5 }, m);
      b.f(.04, "M8 34C8 18 16 13 27 13C38 13 44 20 44 34C41 28 38 24 33 22C27 26 17 26 12 31Z");
      for (let i = 0; i < 9; i++) b.lock(i % 3 ? .1 : .26, 2, 29 + r() * 4, 14 + r() * 3, 20 - i, 20 + i * .4, 10 + i * 2.6, 30 - Math.abs(i - 3) * .9);
      b.c.restore();
      /* fur: many short locks around the opening */
      for (let ring = 0; ring < 3; ring++) for (let i = 0; i <= 64; i++) {
        const a = Math.PI * (.80 + 1.40 * i / 64), rx = 19.6 + ring * 2.3, ry = 33 + ring * 2.6;
        const x = 26 + Math.cos(a) * rx, y = 40 + Math.sin(a) * ry, len = 3.4 + r() * 3.4, turn = a + (r() - .5) * 1.1;
        const lit = (x < 26 ? .62 : .3) + (r() - .5) * .34 + (y < 14 ? .12 : 0);
        b.lock(Math.max(.05, lit), 1.7, x, y, x + Math.cos(a) * len * .5, y + Math.sin(a) * len * .5, x + Math.cos(turn) * len, y + Math.sin(turn) * len);
      }
      /* zipped collar */
      b.f(.24, "M8 74L20 80 26 88 32 80 44 74 54 84V91H-2V84Z");
      b.f(.5, "M8 74L20 80 26 90H21L6 78Z"); b.f(.12, "M44 74L32 80 26 88V91H46L50 80Z");
      b.l(.7, .8, "M26 88V91M2 84L14 91", .7);
    },

    /* Valley control: white bob, round glasses, roll neck. */
    odile(b, m) {
      b.f(.34, "M4 40C2 12 14 3 27 3S51 13 48 42L47 62C44 66 40 66 38 62H14C11 66 7 65 5 61Z");
      b.f(.12, "M34 6C48 10 50 28 48 44L47 62C44 66 40 64 38 60Z", .7);
      neck(b, .7, 66, 8);
      face(b, { skin: .74, w: 15.6, jaw: 10.5, chin: 71, female: true, age: .55, brow: 1, browTone: .3, tilt: -.2, wide: 5.6, eye: 41.5, lift: 6.6 }, m);
      b.f(.86, "M5 58C2 34 6 8 27 6C22 12 12 20 11 34C10 44 12 54 13 62C10 64 7 63 5 58Z");
      b.f(.5, "M27 6C42 7 50 20 48 46L46 62C43 65 40 63 39 61C41 52 42 42 41 34C39 24 34 16 27 6Z");
      b.f(.92, "M27 6C16 10 10 20 11 36C16 28 24 26 31 14Z"); b.f(.6, "M27 6C31 18 38 24 41.4 37C42 22 36 10 27 6Z");
      for (let i = 0; i < 6; i++) b.l(.34, .6, `M${25 - i * 1.6} ${8 + i}Q${11 - i} ${20 + i * 2} ${9.6 - i * .7} ${44 + i * 2}`, .55);
      for (let i = 0; i < 5; i++) b.l(.14, .7, `M${30 + i * 2} ${10 + i * 2}Q${43 + i} ${24 + i * 2} ${42.6 + i} ${50 + i * 2}`, .7);
      /* glasses */
      b.f(.95, "M11 39L16 36 12 45ZM29.6 41L34 36 31 46Z", .4);
      b.l(.05, 1.3, "M9.4 42a7.6 7.2 0 1 0 15.2 0a7.6 7.2 0 1 0 -15.2 0M27.8 42a7.6 7.2 0 1 0 15.2 0a7.6 7.2 0 1 0 -15.2 0M24.6 41Q26.2 39.6 27.8 41");
      /* roll neck and jacket */
      b.f(.46, "M15 72Q26 80 37 72L39 84Q26 91 13 84Z"); b.f(.18, "M27 77Q34 76 37 72L39 84Q34 88 28 88Z", .8);
      for (let i = 0; i < 6; i++) b.l(.16, .6, `M${17 + i * 3.6} ${75 + 1.6 * Math.sin(i / 5 * 3.14)}V88`, .7);
      b.f(.22, "M-1 91V80L13 75 17 91Z"); b.f(.1, "M53 91V80L39 75 35 91Z"); b.f(.6, "M9 77L13 75 17 91H14Z", .8);
    },

    /* The snowplough: knitted hat, full beard. */
    bruno(b, m) {
      const r = dice(5);
      b.f(.26, "M-2 91V74L10 68H42L54 74V91Z"); b.f(.1, "M30 91L42 68 54 74V91Z");
      face(b, { skin: .6, w: 17.6, jaw: 14, chin: 72, age: .6, brow: 3, tilt: 1.2, eye: 38.5, nose: 51, lips: 60, gap: 8.8, lift: 4.6 }, m);
      /* beard, dark first and light locks on top; the mouth stays open */
      b.f(.09, "M7.6 40C6 58 9 76 20 84Q26 88 33 84C44 76 46 58 44.4 40C43 48 41 53 37 55C32 52 28 54 26 55.4C24 54 20 52 15 55C11 53 9 48 7.6 40ZM17.6 60.4Q26 57 34.4 60.4Q32 66.4 26 66.4T17.6 60.4Z");
      for (let i = 0; i < 88; i++) {
        const u = r() * 2 - 1, v = r(), x = 26 + u * (17 - v * 6), y = 53 + v * 26 - Math.abs(u) * 10 * (1 - v);
        if (Math.abs(x - 26) < 8.6 && y > 56 && y < 67.5) continue;
        b.lock((u < .1 ? .4 : .2) + r() * .22, 1.2, x, y, x + u * 2, y + 3, x + u * 1.5 + (r() - .5) * 2, y + 6 + r() * 3, .9);
      }
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.lock(s < 0 ? .46 - i * .02 : .26, 1.5, 26 + s * (.6 + i * .5), 55, 26 + s * (3 + i * .8), 56 + i * .3, 26 + s * (6 + i * .75), 58 + i * .75);
      mouth(b, m, { x: 26, lips: 61.4, skin: .5, dark: .08, half: .26, female: false, wide: 5 });
      /* hat: ribs and a turned edge */
      b.f(.42, "M7 27C6 6 14 -3 26 -3S46 6 45 27Z"); b.f(.17, "M32 -3C44 0 46 12 45 27H34Z", .85);
      for (let i = 0; i < 9; i++) b.l(.1, .7, `M${26 + (i - 4) * 2.4} -3Q${26 + (i - 4) * 5.4} 8 ${26 + (i - 4) * 4.6} 24`, .6);
      b.f(.58, "M4 20Q26 15 48 20L48.4 31Q26 26 3.6 31Z"); b.f(.24, "M33 17.6Q42 18.6 48 20L48.4 31Q42 29.4 34 28.8Z", .85);
      for (let i = 0; i < 15; i++) b.l(.14, .7, `M${5.4 + i * 3} ${20 - Math.sin(i / 14 * 3.14) * 2.4}v9.4`, .65);
      b.l(.05, 1, "M3.6 31Q26 26 48.4 31", .8);
      b.f(.62, "M-2 80L11 70 16 91H7Z", .7); b.l(.75, 1.4, "M2 91L9 74M48 91L43 74", .5);
    },

    /* The hydrologist: a cloud of curls, a pencil behind the ear. */
    imma(b, m) {
      const r = dice(1234);
      b.f(.05, "M-3 40C-4 10 10 -5 27 -5S57 10 55 40C55 58 48 68 42 70H10C3 68 -3 56 -3 40Z");
      neck(b, .5, 66, 7.6);
      b.c.save(); b.c.translate(26, 46); b.c.rotate(.045); b.c.translate(-26, -46);
      face(b, { skin: .5, w: 15, jaw: 10, chin: 71.5, female: true, brow: 1.8, tilt: -.4, wide: 6.6, lift: 6, gap: 8.2 }, m);
      for (let i = 0; i < 16; i++) b.f(.2, `M${15 + r() * 22} ${48 + r() * 6}h.8v.8h-.8Z`, .7);
      b.c.restore();
      /* curls: small open rings, lighter on the left */
      for (let i = 0; i < 230; i++) {
        const a = r() * 6.283, d = Math.sqrt(r()), x = 26 + Math.cos(a) * d * 29, y = 30 + Math.sin(a) * d * 37;
        const inside = Math.hypot((x - 26) / 14.6, (y - 48) / 24) < 1;
        if (inside || y > 70) continue;
        const lit = (x < 24 ? .42 : .2) + (y < 22 ? .1 : 0) + (r() - .5) * .3, q = 1.4 + r() * 1.5, p = r() * 6.283;
        b.l(.03, q * 1.1, `M${x + q} ${y}a${q} ${q} 0 1 1 ${-q} ${-q}`, .9);
        b.c.save(); b.c.translate(x, y); b.c.rotate(p); b.l(Math.max(.06, lit), .8, `M${q} 0A${q} ${q} 0 1 1 0 ${-q}`); b.c.restore();
      }
      b.l(.9, 1.5, "M38.6 45L50 33.5"); b.l(.1, 1.5, "M38 45.6l1.4 -1.4");
      b.l(.85, .8, "M11.4 57a2.2 2.6 0 1 0 .1 0M40.6 57a2.2 2.6 0 1 0 .1 0");
      b.f(.4, "M-2 91V82L15 75 26 86 37 75 54 82V91Z"); b.f(.14, "M26 86L37 75 54 82V91H27Z");
      b.f(.78, "M15 75L26 86 23 91 11 79Z"); b.f(.42, "M37 75L26 86 29 91 41 79Z");
    },

    /* The electrician: ear defenders, short hair, stubble. */
    teo(b, m) {
      const r = dice(99);
      neck(b, .62, 66, 10);
      b.f(.1, "M8 38C6 14 14 6 26 6S46 14 44 38Z");
      face(b, { skin: .68, w: 16, jaw: 12.4, chin: 73, brow: 2.2, tilt: .4, wide: 6.4, eye: 41, lift: 4.8 }, m);
      b.in("M10 50Q12 60 18 68L26 74 34 68Q40 60 42 50Q38 58 26 57T10 50Z", () => {
        for (let i = 0; i < 150; i++) b.f(.12, `M${10 + r() * 32} ${54 + r() * 20}h.6v.9h-.6Z`, .5);
      });
      b.f(.08, "M9 36C6 14 16 7 27 7S47 14 43 36L41 28C36 21 32 20 26 21S14 23 11 28Z");
      for (let i = 0; i < 26; i++) { const x = 11 + i * 1.2; b.lock(i % 4 ? .13 : .34, 1.7, x, 24 - Math.sin((x - 10) / 32 * 3.14) * 5, x - 1, 15, x + 2.4 + r() * 2, 9 + r() * 4 + Math.abs(x - 26) * .24); }
      /* band and cups */
      b.l(.04, 4.6, "M5 38C3 4 14 1.5 26 1.5S49 4 47 38"); b.l(.62, 2.4, "M5 36C3 5 14 2 26 2"); b.l(.3, 2.4, "M26 2C38 2 49 5 47 36");
      b.f(.05, "M-1 34Q-1 31 3 31H8Q11 31 11 35V54Q11 58 8 58H3Q-1 58 -1 54ZM53 34Q53 31 49 31H44Q41 31 41 35V54Q41 58 44 58H49Q53 58 53 54Z");
      b.f(.72, "M0 36Q0 33 3 33H5V56H3Q0 56 0 53Z"); b.f(.42, "M5 33H7.6Q9 33 9 36V53Q9 56 7.6 56H5Z"); b.f(.24, "M43 36Q43 33 45 33H49Q52 33 52 36V53Q52 56 49 56H45Q43 56 43 53Z");
      b.l(.95, .8, "M2 36V52", .8);
      /* work jacket with a light band */
      b.f(.2, "M-2 91V79L15 73 26 84 37 73 54 79V91Z"); b.f(.5, "M15 73L26 84 22 91 8 77Z"); b.f(.1, "M37 73L26 84 30 91 45 77Z");
      b.f(.88, "M-2 84L10 80 13 85 -2 90Z"); b.f(.55, "M54 84L42 80 39 85 54 90Z");
    },

    /* The weather: long straight hair, a scarf up to the chin. */
    sare(b, m) {
      const r = dice(31);
      b.f(.07, "M3 91C1 60 0 6 26 4C52 6 51 60 49 91Z");
      neck(b, .66, 66, 7.6);
      b.c.save(); b.c.translate(26, 46); b.c.rotate(-.035); b.c.translate(-26, -46);
      face(b, { skin: .78, w: 14.6, jaw: 9.4, chin: 72, female: true, brow: 1.3, tilt: 0, wide: 5, gap: 7.8, lift: 5.6 }, m);
      b.c.restore();
      b.f(.06, "M26 6C10 8 7 22 8.4 40C9 52 10 64 11 91H1C-1 50 2 4 26 4ZM26 6C42 8 45 22 43.6 40C43 52 42 64 41 91H51C53 50 50 4 26 4Z");
      b.f(.06, "M26 6C20 14 11 22 10 40L7 30 12 10ZM26 6C32 14 41 22 42 40L45 30 40 10Z");
      for (let i = 0; i < 34; i++) {
        const u = r(), s = i % 2 ? 1 : -1, x0 = 26 + s * (1 + u * 5), x1 = 26 + s * (15.6 + u * 9);
        b.l((s < 0 ? .36 : .17) + r() * .16, .6 + r() * .5, `M${x0} ${5 + r() * 3}C${26 + s * (12 + u * 9)} ${13 + u * 4} ${x1} 28 ${x1 - s} 50T${x1 + s * r() * 2} 91`, .8);
      }
      b.f(.6, "M12 18C9 24 7.6 30 7.6 38L4.6 36C5 28 7 22 12 18Z", .65);
      for (let i = 0; i < 13; i++) b.lock(i < 5 ? .3 : i % 3 ? .06 : .16, 3, 25 + (i - 6) * .5, 7, 26 + (i - 6) * 1.9, 18, 26 + (i - 6) * 2.3, 35 - Math.abs(i - 4) * .5);
      /* scarf */
      b.f(.52, "M8 72C16 78 36 78 44 71L49 82C40 91 12 91 3 83Z"); b.f(.2, "M28 77Q38 76 44 71L49 82Q42 88 30 90Z", .85);
      b.l(.14, .9, "M6 77Q24 85 46 75M4 82Q22 91 48 81M12 74L9 87M20 77L18 90M29 77L30 90M38 75L42 87", .7);
      b.f(.72, "M8 72C14 76 20 77 25 77L24 80C17 80 11 78 7 75Z", .8);
    },

    /* The retired keeper: bald, large moustache, heavy lines. */
    pau(b, m) {
      const r = dice(8);
      b.f(.2, "M-2 91V76L12 70H40L54 76V91Z");
      neck(b, .58, 64, 11);
      b.f(.52, "M5 38Q1 38 2.6 45T8 53ZM47 38Q51 38 49.4 45T44 53Z"); b.l(.14, .8, "M5 41Q4 45 7 50M47 41Q48 45 45 50");
      face(b, { skin: .7, w: 17.4, jaw: 13.4, chin: 73, age: 1, brow: 2.6, browTone: .74, tilt: 1.6, eye: 41, nose: 54.4, lips: 63, lift: 5 }, m);
      b.in("M8 32C7 12 14 5 26 5S45 12 44 32Z", () => {
        b.f(.68, "M8 32C7 12 14 5 26 5S45 12 44 32Z"); b.s(.98, 6, "M14 10L25 7 23 20 12 24Z", .9); b.s(.2, 5, "M36 4L50 10V36H42Z", .95);
        b.l(.3, .8, "M12 25Q24 21.6 39 25M13 29Q25 25.8 38 29", .8);
      });
      b.l(.24, .8, "M14 47l-4 2M14 49l-3.4 3M38 47l4 2M38 49l3.4 3M20 70Q26 67.6 32 70", .8);
      /* white hair at the sides, moustache */
      for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, y = 30 + r() * 16; b.lock(s < 0 ? .8 : .42, 1.8, 26 + s * 17, y, 26 + s * 20, y + 2, 26 + s * (18 + r() * 3), y + 6); }
      for (const s of [-1, 1]) for (let i = 0; i < 15; i++) b.lock((s < 0 ? .97 : .7) - r() * .3, 2.6, 26 + s * i * .3, 57 + i * .08, 26 + s * (4 + i * .5), 57.4 + i * .3, 26 + s * (7.5 + i * .5), 60.5 + i * .56);
      b.l(.06, 1, "M13 66Q19 62.6 26 62T39 66", .8);
      /* cardigan */
      b.f(.3, "M-2 91V77L13 71 26 88 39 71 54 77V91Z"); b.f(.12, "M26 88L39 71 54 77V91H27Z");
      b.f(.82, "M13 71L20 72 26 84 23 90 11 76Z"); b.f(.46, "M39 71L32 72 26 84 29 90 41 76Z");
      for (let i = 0; i < 6; i++) b.l(.1, .7, `M${1 + i * 2.6} ${80 - i}L${6 + i * 3} 91`, .6);
    },

    /* The hidden station: a paper mask of a magpie, under a hood. */
    magpie(b, m) {
      b.f(.13, "M-2 91V40C-2 8 8 -4 26 -4S54 8 54 40V91Z"); b.f(.3, "M-2 52C-2 14 8 -3 24 -4C10 8 6 24 6 48L-2 91Z");
      b.f(.03, "M7 40C7 14 14 5 26 5S45 14 45 40V66L38 80H14L7 66Z");
      neck(b, .6, 66, 8);
      face(b, { skin: .72, w: 14.6, jaw: 9.8, chin: 74, female: true, lips: 65.6, nose: 56, wide: 5.6 }, m);
      /* mask: black head, white cheeks, long beak */
      b.f(.05, "M10 30C10 16 17 11 26 11S42 16 42 30L43 44C42 53 34 57 31 58L26 66 21 58C18 57 10 53 9 44Z");
      b.f(.9, "M9 45C13 40 19 42 22 48L23.4 57.4C16 57 10 52 9 45Z"); b.f(.52, "M43 45C39 40 33 42 30 48L28.6 57.4C36 57 42 52 43 45Z");
      b.f(.34, "M26 32L31 50 26 70 21 50Z"); b.f(.6, "M26 32L21 50 26 70Z"); b.l(.03, .8, "M26 40V70");
      for (const s of [-1, 1]) {
        b.f(.03, `M${26 + s * 4.6} 40Q${26 + s * 10} 34 ${26 + s * 14.4} 38Q${26 + s * 11} 44 ${26 + s * 4.6} 40Z`);
        b.l(s < 0 ? .86 : .5, .9, `M${26 + s * 4} 40.4Q${26 + s * 10} 33 ${26 + s * 15} 37.6Q${26 + s * 11} 45 ${26 + s * 4} 40.4`);
        if (!m.blink) { b.f(.95, `M${26 + s * 9.4 - 1.2} 37.8h2.4v2.2h-2.4Z`); }
      }
      for (let i = 0; i < 7; i++) b.lock(i < 4 ? .32 : .16, 2, 14 + i * 4, 15 - Math.sin(i / 6 * 3.14) * 3, 13 + i * 4.3, 22, 15 + i * 3.7, 30 - Math.abs(3 - i));
      /* headphones around the neck, hood edge */
      b.l(.44, 1.4, "M7 66C5 44 5 14 26 4.4", .8); b.l(.2, 1.2, "M45 66C47 44 47 14 26 4.4", .9);
      b.f(.24, "M-2 91V80L14 74 26 84 38 74 54 80V91Z"); b.f(.08, "M26 84L38 74 54 80V91H26Z");
      b.l(.06, 5, "M11 78Q26 92 41 78"); b.l(.66, 2, "M11 78Q26 91 41 78", .9);
      b.f(.74, "M4 74Q4 70 9 70T14 76V84Q12 88 8 87T4 82Z"); b.f(.1, "M7 75h4v8h-4Z"); b.f(.4, "M48 74Q48 70 43 70T38 76V84Q40 88 44 87T48 82Z"); b.f(.06, "M41 75h4v8h-4Z");
    },
  };

  /* Returns the tones of one drawing: Float32Array of 52 x 89, from 0 to 1. */
  const cache = new Map();
  function tones(name, mouthShape = 0, blink = false) {
    const key = name + mouthShape + (blink ? "b" : "");
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement("canvas");
    canvas.width = W * K; canvas.height = H * K;
    const c = canvas.getContext("2d", { willReadFrequently: true });
    c.scale(K, K); c.lineCap = "round"; c.lineJoin = "round";
    const light = c.createLinearGradient(0, 0, 0, H);
    light.addColorStop(0, "#e2e2e2"); light.addColorStop(.75, "#d2d2d2"); light.addColorStop(1, "#8a8a8a");
    c.fillStyle = light; c.fillRect(0, 0, W, H);
    PEOPLE[name](brushes(c), { mouth: mouthShape, blink });
    /* paper grain: broad diagonal strokes, light and dark */
    const r = dice(name.length * 911 + name.charCodeAt(0)), b = brushes(c);
    for (let i = 0; i < 70; i++) { const x = r() * 60 - 6, y = r() * H; b.l(i % 2 ? 1 : 0, 1 + r() * 2.2, `M${x} ${y}l${5 + r() * 9} ${-3 - r() * 6}`, .035 + r() * .05); }
    const px = c.getImageData(0, 0, W * K, H * K).data, out = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let sum = 0;
      for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) sum += px[((y * K + j) * W * K + x * K + i) * 4];
      out[y * W + x] = sum / (K * K * 255);
    }
    cache.set(key, out);
    return out;
  }

  window.GALENA_PORTRAITS = { W, H, names: Object.keys(PEOPLE), tones };
})();
