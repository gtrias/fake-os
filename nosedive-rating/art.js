// Everything that is drawn: people, their pictures, and the places of the day. 2D canvas, no image files.
// Nobody here is a portrait of a real person: a face is a list of numbers.
(function () {
  "use strict";

  const TAU = Math.PI * 2;
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const alpha = (hex, a) => `rgba(${rgb(hex).join(",")},${a})`;
  const dice = (seed) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;

  // The six colours that the studio published: stone, mint, bone, duck egg, peach, pale yellow.
  const PASTEL = { stone: "#b2b0a1", mint: "#c9e8d6", bone: "#dfddc4", egg: "#dceff5", peach: "#f6e5d5", yellow: "#efeec2" };

  const LOOKS = {
    ines: { skin: "#eabf9f", hair: "#6b3f2a", cut: "bob", eyes: "#5a6f52", top: "#e7b7a4", collar: "round", lip: "#c4685c", back: "#c9e8d6" },
    tobias: { skin: "#e9b896", hair: "#a86f3c", cut: "short", beard: 1, eyes: "#5f7d92", top: "#f4efe6", collar: "apron", apron: "#8fb7a4", lip: "#b9675a", back: "#f6e5d5" },
    colette: { skin: "#c98f68", hair: "#3b2a26", cut: "bun", eyes: "#4b352a", top: "#8fb3c2", collar: "shirt", lip: "#a9524a", back: "#dceff5", age: .35 },
    idris: { skin: "#7c4f35", hair: "#1f1816", cut: "crop", beard: .5, eyes: "#2f211b", top: "#6f9a8c", collar: "jacket", lip: "#8e4a42", back: "#efeec2", cap: "#567d72" },
    sunil: { skin: "#a86f48", hair: "#221b1b", cut: "side", beard: .35, eyes: "#33241c", top: "#d9a441", collar: "jacket", lip: "#94504a", back: "#dfddc4", age: .2 },
    wilma: { skin: "#f0cdb6", hair: "#dcd8d2", cut: "curls", eyes: "#6c8794", top: "#c98fa6", collar: "round", lip: "#bd6a66", back: "#c9e8d6", glasses: "#7a5b46", age: .9 },
    petra: { skin: "#f3d1bb", hair: "#e3c48c", cut: "long", eyes: "#6f93a8", top: "#b7a3cf", collar: "wide", lip: "#d0606a", back: "#f6e5d5" },
    orla: { skin: "#dfae90", hair: "#c9c9cc", cut: "scarf", scarf: "#d98f6f", eyes: "#50674a", top: "#7f8f6a", collar: "jacket", lip: "#ad625a", back: "#efeec2", age: 1 },
    crane: { skin: "#e6c0a6", hair: "#77706a", cut: "back", eyes: "#6b7680", top: "#5d6f7d", collar: "tie", tie: "#c79a8a", lip: "#b06c62", back: "#dceff5", glasses: "#2f3a42", age: .45 },
    walker: { skin: "#b98462", hair: "#e8e6e2", cut: "short", beard: 1, eyes: "#4b352a", top: "#a8674f", collar: "jacket", lip: "#94504a", back: "#dfddc4", age: 1 },
  };

  /* A grown-up nobody knows, for the crowd on the wall. */
  function stranger(seed) {
    const r = dice(seed * 7919 + 13), pick = (a) => a[Math.floor(r() * a.length)];
    const grey = r() < .22;
    return {
      skin: pick(["#f0cdb6", "#e6bd9d", "#d7a27c", "#b98462", "#93603f", "#6f452f", "#edc6a8"]),
      hair: grey ? pick(["#d4d0ca", "#a5a09a"]) : pick(["#2a1f1c", "#4a3022", "#7a4f2e", "#b98448", "#d9b678", "#8a3f28", "#1d1a1c"]),
      cut: pick(["short", "crop", "bob", "long", "bun", "side", "curls", "back"]),
      beard: r() < .28 ? r() : 0, eyes: pick(["#4b352a", "#5f7d92", "#5a6f52"]), lip: "#b0605a",
      top: pick(["#8fb3c2", "#e7b7a4", "#7f8f6a", "#c98fa6", "#d9a441", "#5d6f7d", "#f0ece4", "#a8674f"]),
      collar: pick(["round", "shirt", "jacket", "wide"]), glasses: r() < .22 ? "#40383a" : null, age: grey ? .8 : r() * .3,
      back: pick(["#8fa39a", "#a7b9c2", "#c2a894", "#6e7f86", "#b9b39c", "#94705c", "#58666c"]),
    };
  }

  /* ---- a person, from the chest up. (x, y) is the middle of the face, s the height of the head. ----
     mood: "wide" is the smile for the phone, "true" the face without it, "phone" looks down. */
  function person(c, x, y, s, look, mood = "wide") {
    const { skin, hair } = look, dark = mix(skin, "#5a2f2a", .34), lite = mix(skin, "#fff4e6", .42), age = look.age || 0;
    const line = (w) => { c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; };
    const path = (f) => { c.beginPath(); f(); };
    const hairLight = mix(hair, "#ffffff", .22), hairDark = mix(hair, "#1a1014", .35);
    c.save(); c.translate(x, y); c.scale(s, s);

    const hairFill = () => { const g = c.createLinearGradient(-.4, -.6, .45, .5); g.addColorStop(0, hairLight); g.addColorStop(.45, hair); g.addColorStop(1, hairDark); return g; };
    // hair behind the head
    c.fillStyle = hairFill();
    if (look.cut === "long") path(() => { c.moveTo(-.36, -.2); c.bezierCurveTo(-.6, .25, -.56, .8, -.42, 1.02); c.bezierCurveTo(-.2, 1.1, .2, 1.1, .42, 1.02); c.bezierCurveTo(.56, .8, .6, .25, .36, -.2); }), c.fill();
    if (look.cut === "bob") path(() => { c.moveTo(-.34, -.3); c.bezierCurveTo(-.56, .05, -.54, .42, -.4, .6); c.bezierCurveTo(-.2, .66, .2, .66, .4, .6); c.bezierCurveTo(.54, .42, .56, .05, .34, -.3); }), c.fill();
    if (look.cut === "curls") for (let i = 0; i < 15; i++) { const a = Math.PI * (.93 + i / 14 * 1.14); path(() => c.arc(Math.cos(a) * .4, -.1 + Math.sin(a) * .42, .155, 0, TAU)); c.fill(); }
    if (look.cut === "bun") path(() => c.arc(.03, -.62, .17, 0, TAU)), c.fill();

    // neck and clothes
    c.fillStyle = mix(skin, dark, .55);
    path(() => { c.moveTo(-.17, .28); c.lineTo(-.21, .98); c.lineTo(.21, .98); c.lineTo(.17, .28); }); c.fill();
    const top = c.createLinearGradient(-.9, .5, .9, 1.5); top.addColorStop(0, mix(look.top, "#ffffff", .2)); top.addColorStop(.6, look.top); top.addColorStop(1, mix(look.top, "#3a2a3a", .28));
    c.fillStyle = top;
    path(() => {
      c.moveTo(-.2, .56); c.bezierCurveTo(-.5, .7, -.84, .72, -.95, 1.08); c.lineTo(-1.06, 2.6); c.lineTo(1.06, 2.6); c.lineTo(.95, 1.08); c.bezierCurveTo(.84, .72, .5, .7, .2, .56);
      if (look.collar === "wide") c.bezierCurveTo(.3, .95, -.3, .95, -.2, .56); else c.bezierCurveTo(.12, .76, -.12, .76, -.2, .56);
    }); c.fill();
    c.strokeStyle = alpha(mix(look.top, "#2a1a2a", .5), .35); line(.012);
    path(() => { c.moveTo(-.68, 1.25); c.bezierCurveTo(-.64, 1.6, -.68, 2, -.72, 2.6); c.moveTo(.68, 1.25); c.bezierCurveTo(.64, 1.6, .68, 2, .72, 2.6); }); c.stroke();
    if (look.collar === "jacket" || look.collar === "tie") {
      c.fillStyle = look.collar === "tie" ? "#f3f1ec" : mix(look.top, "#ffffff", .72); path(() => { c.moveTo(-.2, .56); c.lineTo(0, 1.5); c.lineTo(.2, .56); c.bezierCurveTo(.12, .76, -.12, .76, -.2, .56); }); c.fill();
      if (look.collar === "tie") { c.fillStyle = look.tie; path(() => { c.moveTo(-.05, .74); c.lineTo(.05, .74); c.lineTo(.035, .84); c.lineTo(.07, 1.24); c.lineTo(0, 1.42); c.lineTo(-.07, 1.24); c.lineTo(-.035, .84); }); c.fill(); }
      c.fillStyle = mix(look.top, "#20141e", .14); path(() => { c.moveTo(-.22, .55); c.lineTo(-.4, .84); c.lineTo(-.27, .92); c.lineTo(0, 1.52); }); c.fill(); path(() => { c.moveTo(.22, .55); c.lineTo(.4, .84); c.lineTo(.27, .92); c.lineTo(0, 1.52); }); c.fill();
    }
    if (look.collar === "shirt") { c.fillStyle = mix(look.top, "#ffffff", .4); for (const k of [-1, 1]) { path(() => { c.moveTo(k * .19, .54); c.lineTo(0, .78); c.lineTo(k * .16, .92); c.lineTo(k * .33, .66); }); c.fill(); } }
    if (look.collar === "apron") {
      c.fillStyle = look.apron; path(() => { c.moveTo(-.42, 1.05); c.lineTo(.42, 1.05); c.lineTo(.56, 2.6); c.lineTo(-.56, 2.6); }); c.fill();
      c.strokeStyle = look.apron; line(.07); path(() => { c.moveTo(-.38, 1.08); c.lineTo(-.24, .62); c.moveTo(.38, 1.08); c.lineTo(.24, .62); }); c.stroke();
    }

    // ears, then the face with light from the left
    c.fillStyle = mix(skin, dark, .3); for (const k of [-1, 1]) { path(() => c.ellipse(k * .365, .02, .055, .1, 0, 0, TAU)); c.fill(); }
    const face = () => path(() => { c.moveTo(0, -.5); c.bezierCurveTo(.3, -.5, .39, -.24, .365, .02); c.bezierCurveTo(.35, .28, .2, .5, 0, .51); c.bezierCurveTo(-.2, .5, -.35, .28, -.365, .02); c.bezierCurveTo(-.39, -.24, -.3, -.5, 0, -.5); });
    const g = c.createRadialGradient(-.16, -.14, .05, .02, .04, .62); g.addColorStop(0, lite); g.addColorStop(.42, skin); g.addColorStop(1, dark);
    face(); c.fillStyle = g; c.fill();
    c.save(); face(); c.clip();
    for (const k of [-1, 1]) { const b = c.createRadialGradient(k * .2, .15, 0, k * .2, .15, .15); b.addColorStop(0, alpha(look.lip, .3)); b.addColorStop(1, alpha(look.lip, 0)); c.fillStyle = b; c.fillRect(-.5, -.5, 1, 1.1); }
    if (look.beard) {
      c.fillStyle = alpha(mix(hair, skin, .15), .3 + look.beard * .62);
      path(() => { c.moveTo(-.4, .04); c.bezierCurveTo(-.3, .16, -.22, .17, -.13, .155); c.bezierCurveTo(-.05, .125, .05, .125, .13, .155); c.bezierCurveTo(.22, .17, .3, .16, .4, .04); c.lineTo(.4, .6); c.lineTo(-.4, .6); }); c.fill();
    }
    c.restore();

    // eyes and brows
    const wide = mood === "wide", down = mood === "phone", open = wide ? .032 : down ? .012 : .045;
    for (const k of [-1, 1]) {
      const ex = k * .155, ey = -.045;
      c.fillStyle = alpha(dark, .22); path(() => c.ellipse(ex, ey - .012, .088, .06, 0, 0, TAU)); c.fill();
      const eye = () => path(() => { c.moveTo(ex - .068, ey + .006); c.quadraticCurveTo(ex, ey - open * 1.9, ex + .068, ey + .006); c.quadraticCurveTo(ex, ey + (wide ? -.004 : open * 1.25), ex - .068, ey + .006); });
      eye(); c.fillStyle = "#fbf6f0"; c.fill(); c.save(); c.clip();
      c.fillStyle = look.eyes; path(() => c.arc(ex, ey - .006, .036, 0, TAU)); c.fill(); c.fillStyle = "#1c1416"; path(() => c.arc(ex, ey - .006, .018, 0, TAU)); c.fill();
      c.fillStyle = "rgba(255,255,255,.95)"; path(() => c.arc(ex - .013, ey - .02, .01, 0, TAU)); c.fill(); c.restore();
      c.strokeStyle = mix(hair, "#1c1214", .72); line(.015); path(() => { c.moveTo(ex - .072, ey + .008); c.quadraticCurveTo(ex, ey - open * 2.05, ex + .073, ey + .006); }); c.stroke();
      if (wide) { c.strokeStyle = alpha(dark, .75); line(.009); path(() => { c.moveTo(ex - .06, ey + .04); c.quadraticCurveTo(ex, ey + .06, ex + .06, ey + .036); }); c.stroke(); }
      const lift = wide ? -.03 : 0;
      c.strokeStyle = mix(hair, mix(skin, "#40282a", .75), age > .6 ? .35 : .25); line(.024);
      path(() => { c.moveTo(ex - k * .07, ey - .1 + lift + (mood === "true" ? -.012 : 0)); c.quadraticCurveTo(ex + k * .02, ey - .145 + lift, ex + k * .09, ey - .095 + lift); }); c.stroke();
      if (age > .3) { c.strokeStyle = alpha(dark, .4 * age + .1); line(.007); path(() => { for (const q of [-.012, .012, .034]) { c.moveTo(ex + k * .085, ey + q); c.lineTo(ex + k * .125, ey + q * 2.2); } }); c.stroke(); }
    }
    // nose
    c.strokeStyle = alpha(dark, .8); line(.013); path(() => { c.moveTo(.018, -.02); c.bezierCurveTo(.03, .05, .062, .1, .042, .122); c.bezierCurveTo(.02, .142, -.018, .142, -.036, .126); }); c.stroke();
    c.fillStyle = alpha("#ffffff", .28); path(() => c.ellipse(-.008, .075, .013, .034, .1, 0, TAU)); c.fill();
    if (age > .3) { c.strokeStyle = alpha(dark, .55 * age); line(.009); path(() => { for (const k of [-1, 1]) { c.moveTo(k * .075, .12); c.quadraticCurveTo(k * .14, .17, k * .15, .24); } }); c.stroke(); }
    // mouth
    if (wide) {
      path(() => { c.moveTo(-.135, .212); c.quadraticCurveTo(0, .243, .135, .212); c.quadraticCurveTo(.1, .355, 0, .36); c.quadraticCurveTo(-.1, .355, -.135, .212); });
      c.fillStyle = mix(look.lip, "#3a1218", .55); c.fill(); c.save(); c.clip(); c.fillStyle = "#fffdf8"; c.fillRect(-.14, .2, .28, .09); c.restore();
      c.strokeStyle = look.lip; line(.016); c.stroke();
      c.strokeStyle = alpha(dark, .55); line(.008); path(() => { c.moveTo(-.165, .175); c.quadraticCurveTo(-.185, .22, -.158, .27); c.moveTo(.165, .175); c.quadraticCurveTo(.185, .22, .158, .27); }); c.stroke();
    } else {
      const m = down ? .004 : .02;
      c.fillStyle = look.lip; path(() => { c.moveTo(-.095, .248 - m); c.quadraticCurveTo(-.04, .232, 0, .244); c.quadraticCurveTo(.04, .232, .095, .248 - m); c.quadraticCurveTo(0, .312 + m, -.095, .248 - m); }); c.fill();
      c.strokeStyle = mix(look.lip, "#3a1218", .5); line(.009); path(() => { c.moveTo(-.1, .246 - m); c.quadraticCurveTo(0, .268 + m * .8, .1, .246 - m); }); c.stroke();
    }

    // hair in front
    c.fillStyle = hairFill();
    const front = {
      short: () => { c.moveTo(-.39, .02); c.bezierCurveTo(-.47, -.4, -.26, -.63, .04, -.61); c.bezierCurveTo(.34, -.6, .46, -.36, .39, .02); c.bezierCurveTo(.37, -.12, .35, -.2, .28, -.29); c.bezierCurveTo(.1, -.24, -.12, -.27, -.24, -.35); c.bezierCurveTo(-.34, -.24, -.36, -.12, -.39, .02); },
      crop: () => { c.moveTo(-.385, -.02); c.bezierCurveTo(-.43, -.38, -.24, -.57, 0, -.57); c.bezierCurveTo(.24, -.57, .43, -.38, .385, -.02); c.bezierCurveTo(.36, -.2, .3, -.32, .2, -.34); c.bezierCurveTo(.06, -.37, -.06, -.37, -.2, -.34); c.bezierCurveTo(-.3, -.32, -.36, -.2, -.385, -.02); },
      side: () => { c.moveTo(-.39, .0); c.bezierCurveTo(-.46, -.42, -.2, -.64, .1, -.6); c.bezierCurveTo(.38, -.56, .45, -.3, .39, .0); c.bezierCurveTo(.37, -.14, .34, -.22, .3, -.27); c.bezierCurveTo(.08, -.2, -.14, -.28, -.2, -.42); c.bezierCurveTo(-.28, -.3, -.36, -.18, -.39, 0); },
      back: () => { c.moveTo(-.385, -.02); c.bezierCurveTo(-.44, -.42, -.22, -.59, 0, -.58); c.bezierCurveTo(.22, -.59, .44, -.42, .385, -.02); c.bezierCurveTo(.37, -.22, .28, -.42, .06, -.44); c.bezierCurveTo(-.2, -.46, -.36, -.24, -.385, -.02); },
      bob: () => { c.moveTo(-.42, .34); c.bezierCurveTo(-.54, -.2, -.36, -.62, .02, -.61); c.bezierCurveTo(.38, -.6, .54, -.2, .42, .34); c.bezierCurveTo(.4, .1, .37, -.08, .31, -.2); c.bezierCurveTo(.12, -.2, -.1, -.25, -.2, -.36); c.bezierCurveTo(-.3, -.22, -.39, .04, -.42, .34); },
      long: () => { c.moveTo(-.42, .62); c.bezierCurveTo(-.55, -.1, -.38, -.62, 0, -.61); c.bezierCurveTo(.38, -.62, .55, -.1, .42, .62); c.bezierCurveTo(.41, .24, .38, -.06, .24, -.26); c.bezierCurveTo(.16, -.36, .07, -.43, 0, -.45); c.bezierCurveTo(-.07, -.43, -.16, -.36, -.24, -.26); c.bezierCurveTo(-.38, -.06, -.41, .24, -.42, .62); },
      bun: () => { c.moveTo(-.39, .02); c.bezierCurveTo(-.46, -.38, -.26, -.59, 0, -.59); c.bezierCurveTo(.26, -.59, .46, -.38, .39, .02); c.bezierCurveTo(.36, -.18, .22, -.36, 0, -.42); c.bezierCurveTo(-.22, -.36, -.36, -.18, -.39, .02); },
      curls: () => { for (let i = 0; i < 9; i++) { const a = Math.PI * (1.1 + i / 8 * .8), px = Math.cos(a) * .33, py = -.12 + Math.sin(a) * .36; c.moveTo(px + .115, py); c.arc(px, py, .115, 0, TAU); } },
      scarf: () => { c.moveTo(-.3, -.28); c.bezierCurveTo(-.16, -.46, .16, -.46, .3, -.28); c.bezierCurveTo(.16, -.3, .04, -.34, -.02, -.36); c.bezierCurveTo(-.1, -.32, -.22, -.3, -.3, -.28); },
    }[look.cut];
    if (front) { path(front); c.fill(); }
    if (look.cut !== "scarf" && look.cut !== "crop" && look.cut !== "curls") { c.strokeStyle = alpha(hairLight, .5); line(.012); path(() => { for (let i = 0; i < 4; i++) { c.moveTo(-.33 + i * .05, -.26 - i * .055); c.quadraticCurveTo(-.24 + i * .07, -.47 - i * .02, -.04 + i * .07, -.55 + i * .008); } }); c.stroke(); }
    if (look.cut === "scarf") {
      const f = c.createLinearGradient(-.5, -.6, .5, .6); f.addColorStop(0, mix(look.scarf, "#ffffff", .25)); f.addColorStop(1, mix(look.scarf, "#4a2028", .25)); c.fillStyle = f;
      path(() => { c.moveTo(0, -.64); c.bezierCurveTo(-.4, -.64, -.54, -.2, -.44, .2); c.bezierCurveTo(-.4, .42, -.24, .58, -.06, .62); c.lineTo(.06, .62); c.bezierCurveTo(.24, .58, .4, .42, .44, .2); c.bezierCurveTo(.54, -.2, .4, -.64, 0, -.64); c.moveTo(0, -.43); c.bezierCurveTo(.26, -.42, .37, -.2, .355, .05); c.bezierCurveTo(.34, .3, .2, .5, 0, .52); c.bezierCurveTo(-.2, .5, -.34, .3, -.355, .05); c.bezierCurveTo(-.37, -.2, -.26, -.42, 0, -.43); }); c.fill("evenodd");
      path(() => { c.moveTo(0, .58); c.lineTo(-.2, .82); c.lineTo(-.03, .74); c.lineTo(.05, .9); c.lineTo(.12, .66); }); c.fill();
      c.fillStyle = "rgba(255,255,255,.55)"; for (const [px, py] of [[-.3, -.42], [-.1, -.54], [.12, -.55], [.32, -.4], [-.41, -.16], [.42, -.14], [-.4, .14], [.4, .16]]) { path(() => c.arc(px, py, .017, 0, TAU)); c.fill(); }
    }
    if (look.cap) { c.fillStyle = look.cap; path(() => { c.moveTo(-.41, -.3); c.bezierCurveTo(-.5, -.66, .5, -.66, .41, -.3); c.bezierCurveTo(.2, -.38, -.2, -.38, -.41, -.3); }); c.fill(); c.fillStyle = mix(look.cap, "#101418", .45); path(() => { c.moveTo(-.4, -.31); c.bezierCurveTo(-.2, -.4, .2, -.4, .4, -.31); c.bezierCurveTo(.3, -.2, -.3, -.2, -.4, -.31); }); c.fill(); }
    if (look.glasses) { c.strokeStyle = look.glasses; line(.018); path(() => { for (const k of [-1, 1]) { c.moveTo(k * .155 + .1, -.03); c.ellipse(k * .155, -.03, .1, .085, 0, 0, TAU); } c.moveTo(-.055, -.04); c.quadraticCurveTo(0, -.065, .055, -.04); c.moveTo(-.255, -.045); c.lineTo(-.36, -.06); c.moveTo(.255, -.045); c.lineTo(.36, -.06); }); c.stroke(); c.fillStyle = "rgba(255,255,255,.12)"; c.fill(); }
    c.restore();
  }

  /* A round picture for a profile. */
  function avatar(c, size, look, mood) {
    c.save(); c.beginPath(); c.arc(size / 2, size / 2, size / 2, 0, TAU); c.clip();
    const g = c.createRadialGradient(size * .3, size * .25, 0, size * .5, size * .5, size * .8); g.addColorStop(0, mix(look.back, "#ffffff", .45)); g.addColorStop(1, mix(look.back, "#4a5a50", .35)); c.fillStyle = g; c.fillRect(0, 0, size, size);
    c.fillStyle = "rgba(255,255,255,.22)"; for (const [px, py, r] of [[.12, .3, .16], [.88, .22, .2], [.9, .62, .12], [.06, .66, .1]]) { c.beginPath(); c.arc(px * size, py * size, r * size, 0, TAU); c.fill(); }
    person(c, size * .5, size * .5, size * .74, look, mood); c.restore();
  }

  /* ---- things on a table ---- */
  function planks(c, W, H, x0, slant) {
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#d9d2da"); g.addColorStop(.45, "#eee8ea"); g.addColorStop(1, "#cfc4cb"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (const x of x0) { c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = W * .012; c.beginPath(); c.moveTo((x + .022) * W, 0); c.lineTo((x + slant + .022) * W, H); c.stroke(); c.strokeStyle = "#5c4644"; c.lineWidth = W * .021; c.beginPath(); c.moveTo(x * W, 0); c.lineTo((x + slant) * W, H); c.stroke(); }
  }
  function coffee(c, x, y, r) {
    c.save(); c.translate(x, y); c.scale(r, r);
    // glass saucer
    c.fillStyle = "rgba(255,255,255,.3)"; c.beginPath(); c.ellipse(.03, .52, 1.3, .84, 0, 0, TAU); c.fill(); c.lineWidth = .05; c.strokeStyle = "rgba(255,255,255,.95)"; c.beginPath(); c.ellipse(.03, .53, 1.3, .84, 0, .15, 2.9); c.stroke(); c.lineWidth = .014; c.strokeStyle = "rgba(90,70,90,.55)"; c.beginPath(); c.ellipse(.03, .52, 1.3, .84, 0, 0, TAU); c.stroke();
    // handle
    c.lineWidth = .1; c.strokeStyle = "rgba(240,238,250,.85)"; c.beginPath(); c.ellipse(1.12, .18, .3, .2, .1, -1.9, 2.1); c.stroke(); c.lineWidth = .016; c.strokeStyle = "rgba(95,85,110,.7)"; c.beginPath(); c.ellipse(1.12, .18, .35, .25, .1, -1.9, 2.1); c.stroke(); c.beginPath(); c.ellipse(1.12, .18, .25, .15, .1, -1.9, 2.1); c.stroke();
    // body
    const b = c.createLinearGradient(-.9, 0, .9, 0); b.addColorStop(0, "#8a5733"); b.addColorStop(.35, "#bd8250"); b.addColorStop(.7, "#a9703f"); b.addColorStop(1, "#7a4b2c"); c.fillStyle = b;
    c.beginPath(); c.moveTo(-.99, .02); c.bezierCurveTo(-.9, .72, -.48, 1.04, 0, 1.05); c.bezierCurveTo(.48, 1.04, .9, .72, .99, .02); c.fill();
    c.fillStyle = "rgba(255,250,245,.75)"; c.beginPath(); c.ellipse(0, 1.03, .28, .05, 0, 0, TAU); c.fill();
    // rim and coffee
    c.fillStyle = "#e7d3b4"; c.beginPath(); c.ellipse(0, 0, 1, .72, 0, 0, TAU); c.fill();
    const k = c.createRadialGradient(-.2, -.2, .1, 0, 0, 1); k.addColorStop(0, "#d3a267"); k.addColorStop(.6, "#b67c42"); k.addColorStop(1, "#7d4c24"); c.fillStyle = k; c.beginPath(); c.ellipse(0, .015, .95, .67, 0, 0, TAU); c.fill();
    // foam: a snail shell, slowly out of the middle
    c.save(); c.beginPath(); c.ellipse(0, .015, .93, .65, 0, 0, TAU); c.clip(); c.scale(1, .7); c.lineCap = "round";
    for (const [wide, tint] of [[.17, "rgba(228,199,158,.5)"], [.1, "#f3e6d3"]]) { c.strokeStyle = tint; c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU * 2.35, q = .045 + a * .046; c.lineWidth = wide; const px = Math.cos(a) * q - .02, py = Math.sin(a) * q; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
    const n = dice(5); for (let i = 0; i < 90; i++) { const a = n() * TAU, q = .5 + n() * .4; c.fillStyle = n() < .5 ? "rgba(246,228,200,.35)" : "rgba(90,50,20,.25)"; c.beginPath(); c.arc(Math.cos(a) * q, Math.sin(a) * q, .006 + n() * .014, 0, TAU); c.fill(); }
    c.restore();
    c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = .022; c.beginPath(); c.ellipse(0, .01, .97, .7, 0, .5, 1.4); c.stroke(); c.beginPath(); c.ellipse(0, .01, .97, .7, 0, 3.5, 4.4); c.stroke();
    c.restore();
  }
  function halfPeach(c, x, y, r) {
    c.save(); c.translate(x, y); c.rotate(-.3); c.scale(r, r);
    c.fillStyle = "rgba(110,80,90,.35)"; c.beginPath(); c.ellipse(.08, .16, 1.05, .9, 0, 0, TAU); c.fill();
    c.fillStyle = "#d8643f"; c.beginPath(); c.moveTo(0, -.82); c.bezierCurveTo(.5, -1.1, 1.05, -.6, 1, .05); c.bezierCurveTo(.95, .7, .5, 1, 0, .98); c.bezierCurveTo(-.5, 1, -.95, .7, -1, .05); c.bezierCurveTo(-1.05, -.6, -.5, -1.1, 0, -.82); c.fill();
    const g = c.createRadialGradient(-.1, 0, .1, 0, 0, .95); g.addColorStop(0, "#e9744a"); g.addColorStop(.42, "#fbb765"); g.addColorStop(1, "#ffd896"); c.fillStyle = g; c.save(); c.scale(.92, .92); c.beginPath(); c.moveTo(0, -.82); c.bezierCurveTo(.5, -1.1, 1.05, -.6, 1, .05); c.bezierCurveTo(.95, .7, .5, 1, 0, .98); c.bezierCurveTo(-.5, 1, -.95, .7, -1, .05); c.bezierCurveTo(-1.05, -.6, -.5, -1.1, 0, -.82); c.fill(); c.restore();
    c.fillStyle = "#7a3b2a"; c.beginPath(); c.ellipse(0, .05, .3, .4, 0, 0, TAU); c.fill(); c.strokeStyle = "rgba(255,190,140,.6)"; c.lineWidth = .03; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(0, .05, .06 + i * .06, .3, .2 * i, .4, 2.6); c.stroke(); }
    c.restore();
  }
  function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }

  /* ---- the pictures people post ---- */
  const PHOTOS = {
    breakfast(c, W, H) {
      planks(c, W, H, [.32, .75], .1); const m = c.createRadialGradient(W * .5, H * .86, 0, W * .5, H * .86, W * .4); m.addColorStop(0, "rgba(255,255,255,.55)"); m.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = m; c.fillRect(0, 0, W, H);
      const r = Math.min(W * .315, H * .39); coffee(c, W * .525, H * .36, r); halfPeach(c, W * .525 - r * 1.16, H * .36 + r * .92, r * .47);
    },
    loaves(c, W, H) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#c9a07a"); g.addColorStop(1, "#8f6242"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = "#e9d6bb"; c.fillRect(0, H * .72, W, H * .28); c.strokeStyle = "rgba(120,80,50,.35)"; c.lineWidth = 2; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(i / 11 * W, H * .72); c.lineTo((i / 11 * 1.4 - .2) * W, H); c.stroke(); }
      const u = Math.min(W, H * 1.25);
      for (const [x, y, s] of [[.26, .5, .2], [.74, .5, .2], [.5, .62, .27]]) { c.save(); c.translate(x * W, y * H); c.scale(s * u, s * u); c.fillStyle = "rgba(60,30,20,.35)"; c.beginPath(); c.ellipse(.05, .5, 1.1, .2, 0, 0, TAU); c.fill(); const b = c.createRadialGradient(-.3, -.4, .1, 0, 0, 1.2); b.addColorStop(0, "#f0c07a"); b.addColorStop(.5, "#c47e3a"); b.addColorStop(1, "#7a4320"); c.fillStyle = b; c.beginPath(); c.ellipse(0, 0, 1.05, .58, 0, 0, TAU); c.fill(); c.strokeStyle = "#f8e3bd"; c.lineWidth = .08; c.lineCap = "round"; for (const k of [-.5, 0, .5]) { c.beginPath(); c.moveTo(k - .12, -.34); c.quadraticCurveTo(k + .1, 0, k + .02, .3); c.stroke(); } c.restore(); }
    },
    keys(c, W, H) {
      c.fillStyle = "#dceff5"; c.fillRect(0, 0, W, H); const g = c.createRadialGradient(W * .5, H * .3, 0, W * .5, H * .3, W * .6); g.addColorStop(0, "rgba(255,244,190,.95)"); g.addColorStop(1, "rgba(255,244,190,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const u = Math.min(W, H) * .01; c.strokeStyle = "#5c5a58"; c.lineWidth = u * 1.2; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H * .2); c.stroke(); c.fillStyle = "#8a7a62"; c.fillRect(W / 2 - 5 * u, H * .2, 10 * u, 9 * u);
      const b = c.createRadialGradient(W / 2 - 5 * u, H * .2 + 20 * u, 0, W / 2, H * .2 + 24 * u, 20 * u); b.addColorStop(0, "#ffffff"); b.addColorStop(.6, "#fff0b0"); b.addColorStop(1, "#e8c670"); c.fillStyle = b; c.beginPath(); c.arc(W / 2, H * .2 + 24 * u, 17 * u, 0, TAU); c.fill();
      c.strokeStyle = "rgba(110,130,140,.6)"; c.lineWidth = u * 1.6; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, H * (.6 + i * .09)); c.lineTo(W * (.18 + i * .14), H * (.6 + i * .09)); c.lineTo(W * (.18 + i * .14), H * (.69 + i * .09)); c.stroke(); }
    },
    tram(c, W, H) {
      c.fillStyle = "#efeec2"; c.fillRect(0, 0, W, H); c.fillStyle = "#cfd6c6"; c.fillRect(0, H * .8, W, H * .2); const u = Math.min(W / 1.25, H) * .01, x = W / 2 - 34 * u, y = H * .16;
      c.fillStyle = "#7fae9b"; c.beginPath(); c.roundRect(x, y, 68 * u, 64 * u, 9 * u); c.fill(); c.fillStyle = "#f7f4ea"; c.beginPath(); c.roundRect(x + 6 * u, y + 14 * u, 56 * u, 24 * u, 4 * u); c.fill(); c.fillStyle = "#44605e"; c.beginPath(); c.roundRect(x + 8 * u, y + 16 * u, 52 * u, 20 * u, 3 * u); c.fill(); c.fillStyle = "rgba(255,255,255,.25)"; c.beginPath(); c.moveTo(x + 14 * u, y + 36 * u); c.lineTo(x + 26 * u, y + 16 * u); c.lineTo(x + 36 * u, y + 16 * u); c.lineTo(x + 24 * u, y + 36 * u); c.fill();
      c.fillStyle = "#2f3f3e"; c.fillRect(x + 24 * u, y + 3 * u, 20 * u, 9 * u); c.fillStyle = "#ffd98a"; c.font = `${8 * u}px Flattery, sans-serif`; c.textAlign = "center"; c.fillText("6", x + 34 * u, y + 10.4 * u); for (const k of [14, 54]) { c.fillStyle = "#fff3c8"; c.beginPath(); c.arc(x + k * u, y + 49 * u, 5 * u, 0, TAU); c.fill(); } c.strokeStyle = "#6b7a70"; c.lineWidth = u * 1.4; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(W / 2 + k * 14 * u, H * .82); c.lineTo(W / 2 + k * 30 * u, H); c.stroke(); }
    },
    parcels(c, W, H) {
      c.fillStyle = "#dfddc4"; c.fillRect(0, 0, W, H); c.fillStyle = "#c3bfa6"; c.fillRect(0, H * .76, W, H * .24); const u = Math.min(W / 1.25, H) * .01, o = W / 2;
      for (const [x, y, w, h, k] of [[-40, 46, 44, 34, "#c99a66"], [6, 52, 36, 28, "#b98654"], [-28, 18, 40, 28, "#d9b07c"], [14, 30, 26, 22, "#a97848"]]) { const X = o + x * u, Y = H * .02 + y * u; c.fillStyle = k; c.fillRect(X, Y, w * u, h * u); c.fillStyle = mix(k, "#ffffff", .3); c.fillRect(X + w * u * .42, Y, w * u * .16, h * u); c.fillStyle = "#f8f4ea"; c.fillRect(X + w * u * .06, Y + h * u * .5, w * u * .3, h * u * .34); c.fillStyle = "#6b5a50"; for (let i = 0; i < 3; i++) c.fillRect(X + w * u * .09, Y + h * u * (.57 + i * .08), w * u * (.24 - i * .05), u * .8); }
      c.fillStyle = "#d9606a"; const X = o + 30 * u, Y = H * .2, r = 9 * u; c.beginPath(); c.moveTo(X, Y + r); c.bezierCurveTo(X - r * 2, Y - r * .4, X - r * .8, Y - r * 1.6, X, Y - r * .5); c.bezierCurveTo(X + r * .8, Y - r * 1.6, X + r * 2, Y - r * .4, X, Y + r); c.fill();
    },
    jars(c, W, H) {
      c.fillStyle = "#c9e8d6"; c.fillRect(0, 0, W, H); const g = c.createLinearGradient(0, H * .7, 0, H); g.addColorStop(0, "#b9926a"); g.addColorStop(1, "#8d6a4a"); c.fillStyle = g; c.fillRect(0, H * .74, W, H * .26); const u = Math.min(W / 1.25, H) * .01, n = Math.ceil(W / (27 * u));
      for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) { const x = W / 2 + (i - (n - 1) / 2 + (row ? 0 : .5)) * 27 * u, y = H * .74 + (row ? 10 : -4) * u, h = 36 * u, b = c.createLinearGradient(x - 11 * u, 0, x + 11 * u, 0); b.addColorStop(0, "#d9782e"); b.addColorStop(.35, "#f7b04e"); b.addColorStop(1, "#b85a22"); c.fillStyle = b; c.beginPath(); c.roundRect(x - 11 * u, y - h, 22 * u, h, 4 * u); c.fill(); c.fillStyle = ["#e7b7a4", "#efeec2", "#dceff5"][(i + row) % 3]; c.beginPath(); c.ellipse(x, y - h, 13 * u, 4.6 * u, 0, 0, TAU); c.fill(); c.fillStyle = "#fbf6ea"; c.fillRect(x - 7 * u, y - h * .62, 14 * u, 11 * u); c.fillStyle = "rgba(255,255,255,.45)"; c.fillRect(x - 8.5 * u, y - h * .9, 2 * u, h * .75); }
    },
    lanterns(c, W, H) {
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#5c5f86"); g.addColorStop(.6, "#b98fa0"); g.addColorStop(1, "#f0c3a4"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = "#fff6dc"; c.beginPath(); c.arc(W * .78, H * .24, H * .09, 0, TAU); c.fill(); c.strokeStyle = "rgba(60,40,60,.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, H * .2); c.quadraticCurveTo(W * .5, H * .62, W, H * .3); c.stroke();
      for (let i = 0; i < 7; i++) { const t = (i + .5) / 7, x = W * t, y = H * (.2 * (1 - t) ** 2 + .62 * 2 * t * (1 - t) + .3 * t * t) + H * .06, r = H * .055, l = c.createRadialGradient(x, y, 0, x, y, r * 3); l.addColorStop(0, "rgba(255,226,160,.9)"); l.addColorStop(1, "rgba(255,226,160,0)"); c.fillStyle = l; c.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); c.fillStyle = ["#f6b48a", "#ffe6a6", "#c9e8d6"][i % 3]; c.beginPath(); c.ellipse(x, y, r, r * 1.2, 0, 0, TAU); c.fill(); }
      c.fillStyle = "#47405a"; c.fillRect(0, H * .82, W, H * .18); for (let i = 0; i < 8; i++) { const x = W * (.1 + i * .115); c.fillRect(x - 2, H * .68, 4, H * .16); c.fillRect(x - 2, H * .76, W * .05, 4); }
    },
    pears(c, W, H) { c.fillStyle = "#efeec2"; c.fillRect(0, 0, W, H); leaves(c, W * .5, H * .1, W * .7, 900, 3); c.fillStyle = "#c9bf5a"; for (const [x, y] of [[.3, .4], [.62, .34], [.48, .62]]) { const r = H * .1; c.beginPath(); c.arc(x * W, y * H + r * .7, r, 0, TAU); c.arc(x * W, y * H - r * .3, r * .6, 0, TAU); c.fill(); } },
    wall(c, W, H) {
      c.fillStyle = "#f0f3f6"; c.fillRect(0, 0, W, H); const d = dice(8), at = Array.from({ length: 46 }, () => [d() * W, d() * H, H * (.01 + d() * d() * .05)]); c.strokeStyle = "rgba(90,105,115,.4)"; c.lineWidth = 1.4; at.forEach(([x, y], i) => { const [q, r] = at[i * 7 % 46]; c.beginPath(); c.moveTo(x, y); c.lineTo(q, r); c.stroke(); });
      c.strokeStyle = "#b46c6c"; c.beginPath(); c.arc(W / 2, H / 2, H * .36, 0, TAU); c.stroke(); at.forEach(([x, y, r], i) => { c.fillStyle = ["#a07f70", "#6d5148", "#8b8fa0", "#c9a48c"][i % 4]; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); });
    },
  };
  function photo(c, W, H, name) {
    c.save(); PHOTOS[name](c, W, H);
    const v = c.createRadialGradient(W * .4, H * .35, H * .2, W * .5, H * .5, Math.hypot(W, H) * .62); v.addColorStop(0, "rgba(255,250,240,.16)"); v.addColorStop(1, "rgba(80,50,70,.24)"); c.fillStyle = v; c.fillRect(0, 0, W, H); c.restore();
  }

  function leaves(c, x, y, r, n, seed, tints = ["#8fb08a", "#a9c79a", "#7a9c7c", "#c2d6a4"]) {
    const d = dice(seed); for (let i = 0; i < n; i++) { const a = d() * TAU, q = Math.sqrt(d()) * r; c.fillStyle = tints[Math.floor(d() * tints.length)]; c.beginPath(); c.ellipse(x + Math.cos(a) * q, y + Math.sin(a) * q * .7, r * (.016 + d() * .022), r * (.01 + d() * .012), d() * 3, 0, TAU); c.fill(); }
  }

  function glow(c, x, y, r) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(255,228,160,.75)"); g.addColorStop(1, "rgba(255,228,160,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }

  /* ---- places ---- */
  const wash = (c, W, H, a, b) => { const g = c.createLinearGradient(0, 0, W * .3, H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H); };
  const sun = (c, W, H, x, y, tint = "255,246,224", a = .75) => { const g = c.createRadialGradient(x * W, y * H, 0, x * W, y * H, Math.max(W, H) * .7); g.addColorStop(0, `rgba(${tint},${a})`); g.addColorStop(1, `rgba(${tint},0)`); c.fillStyle = g; c.fillRect(0, 0, W, H); };
  const PLACES = {
    table(c, W, H) {
      // The table of the first frame: long pale boards from lower left to upper right, soft shapes at the back.
      const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#d8cdd3"); g.addColorStop(.5, "#efe8ea"); g.addColorStop(1, "#dccfd2"); c.fillStyle = g; c.fillRect(0, 0, W, H); const k = W / 1568, q = H / 822;
      for (const [x0, y0, x1, y1] of [[0, 420, 540, 0], [1070, 345, 1380, 55], [1150, 822, 1568, 370], [560, 822, 700, 640]]) { c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 16 * k; c.beginPath(); c.moveTo(x0 * k, (y0 + 13) * q); c.lineTo(x1 * k, (y1 + 13) * q); c.stroke(); c.strokeStyle = "#8d7672"; c.lineWidth = 9 * k; c.beginPath(); c.moveTo(x0 * k, y0 * q); c.lineTo(x1 * k, y1 * q); c.stroke(); }
      const pot = (x, y, rx, ry, a) => { c.fillStyle = "rgba(120,95,105,.35)"; c.beginPath(); c.ellipse(x * k, (y + ry * .9) * q, rx * 1.05 * k, ry * .35 * q, 0, 0, TAU); c.fill(); const s = c.createLinearGradient((x - rx) * k, 0, (x + rx) * k, 0); s.addColorStop(0, mix(a, "#ffffff", .25)); s.addColorStop(1, mix(a, "#5a4450", .22)); c.fillStyle = s; c.beginPath(); c.moveTo((x - rx) * k, -10); c.lineTo((x - rx * .86) * k, (y + ry * .6) * q); c.quadraticCurveTo(x * k, (y + ry * 1.25) * q, (x + rx * .86) * k, (y + ry * .6) * q); c.lineTo((x + rx) * k, -10); c.fill(); };
      pot(805, 40, 155, 90, "#d9bfc8"); pot(1470, 60, 95, 100, "#aebfb6");
      c.save(); c.scale(1, q / k); coffee(c, 1000 * k, 470 * k, 188 * k); c.restore(); sun(c, W, H, .75, .1, "255,246,244", .5);
    },
    bakery(c, W, H) {
      wash(c, W, H, "#f9ead9", "#e7c6a6"); const u = H / 100; c.fillStyle = "#cfa27c"; for (const y of [30, 50, 70]) { c.fillRect(0, y * u, W, 2.4 * u); c.fillStyle = "rgba(90,55,35,.18)"; c.fillRect(0, (y + 2.4) * u, W, 1.6 * u); c.fillStyle = "#cfa27c"; }
      const d = dice(11); for (const y of [30, 50, 70]) for (let x = 3 * u; x < W; x += (11 + d() * 6) * u) { const r = (4 + d() * 1.5) * u, g = c.createLinearGradient(0, y * u - r * 1.3, 0, y * u); g.addColorStop(0, "#edbd78"); g.addColorStop(1, "#a8642e"); c.fillStyle = g; c.beginPath(); c.ellipse(x, y * u - r * .62, r * 1.15, r * .68, 0, 0, TAU); c.fill(); }
      const n = Math.ceil(W / (9 * u)); for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? "#fdf8ee" : "#dba896"; c.beginPath(); c.rect(i * 9 * u, 0, 9 * u, 11 * u); c.arc((i + .5) * 9 * u, 11 * u, 4.5 * u, 0, Math.PI); c.fill(); } sun(c, W, H, .1, .2);
    },
    stairs(c, W, H) {
      wash(c, W, H, "#e6f4f8", "#bdd4d8"); const u = H / 100; c.fillStyle = "#cfe0e0"; c.fillRect(W * .5, 0, W * .5, H); c.fillStyle = "#9fb9bd"; for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? "#a9c2c5" : "#bcd2d3"; c.fillRect(0, (30 + i * 8) * u, W * .06 + i * 11 * u, 8 * u); }
      c.strokeStyle = "#6f8b90"; c.lineWidth = 1.2 * u; c.beginPath(); c.moveTo(0, 6 * u); c.lineTo(W * .06 + 90 * u, 78 * u); c.stroke(); c.lineWidth = .7 * u; for (let i = 0; i < 9; i++) { const x = W * .06 + i * 11 * u - 5 * u; c.beginPath(); c.moveTo(x, (30 + i * 8) * u); c.lineTo(x, (30 + i * 8 - 22) * u); c.stroke(); }
      const x = W * .84; c.fillStyle = "#d59a83"; c.beginPath(); c.roundRect(x - 16 * u, 18 * u, 32 * u, 90 * u, 2 * u); c.fill(); c.fillStyle = "rgba(255,255,255,.2)"; c.fillRect(x - 11 * u, 26 * u, 22 * u, 26 * u); c.fillStyle = "#f1dd9a"; c.beginPath(); c.arc(x - 12 * u, 64 * u, 1.6 * u, 0, TAU); c.fill(); sun(c, W, H, .45, 0, "255,247,205", .95);
    },
    tram(c, W, H) {
      wash(c, W, H, "#f7f5d8", "#e0dcb4"); const u = H / 100; c.fillStyle = "#d8cfae"; for (let i = 0; i < 6; i++) c.fillRect(i * 34 * u - 6 * u, (18 + (i * 7) % 12) * u, 30 * u, 90 * u); c.fillStyle = "rgba(255,250,225,.75)"; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) c.fillRect((i * 34 + 1) * u, (30 + j * 11) * u, 5 * u, 6 * u), c.fillRect((i * 34 + 12) * u, (30 + j * 11) * u, 5 * u, 6 * u);
      c.fillStyle = "#7fae9b"; c.beginPath(); c.roundRect(W * .42, 16 * u, W, 70 * u, 5 * u); c.fill(); c.fillStyle = "#e9f3ee"; c.fillRect(W * .42, 58 * u, W, 4 * u); for (let i = 0; i < 5; i++) { c.fillStyle = "#56807a"; c.beginPath(); c.roundRect(W * .42 + (5 + i * 30) * u, 24 * u, 25 * u, 28 * u, 2.4 * u); c.fill(); c.fillStyle = "rgba(255,255,255,.22)"; c.beginPath(); c.moveTo(W * .42 + (9 + i * 30) * u, 52 * u); c.lineTo(W * .42 + (18 + i * 30) * u, 24 * u); c.lineTo(W * .42 + (25 + i * 30) * u, 24 * u); c.lineTo(W * .42 + (16 + i * 30) * u, 52 * u); c.fill(); }
      c.fillStyle = "#b9b495"; c.fillRect(0, 88 * u, W, 12 * u); c.fillStyle = "#e7b7a4"; c.fillRect(W * .12, 20 * u, 1.6 * u, 70 * u); c.beginPath(); c.arc(W * .12 + .8 * u, 20 * u, 7 * u, 0, TAU); c.fill(); sun(c, W, H, .2, .05);
    },
    park(c, W, H) {
      wash(c, W, H, "#e4f3f6", "#dfe8bf"); const u = H / 100; c.fillStyle = "#cfe0b4"; c.fillRect(0, 62 * u, W, 40 * u); c.fillStyle = "#b7cca0"; c.beginPath(); c.ellipse(W * .3, 64 * u, W * .5, 8 * u, 0, 0, TAU); c.fill(); c.strokeStyle = "#8a7360"; c.lineCap = "round"; c.lineWidth = 7 * u; c.beginPath(); c.moveTo(W * .8, 90 * u); c.quadraticCurveTo(W * .78, 50 * u, W * .84, 18 * u); c.stroke(); c.lineWidth = 3 * u; c.beginPath(); c.moveTo(W * .8, 48 * u); c.lineTo(W * .64, 20 * u); c.stroke();
      leaves(c, W * .78, 14 * u, 56 * u, 1500, 7); c.fillStyle = "#d3c65f"; const d = dice(9); for (let i = 0; i < 14; i++) { const x = W * .78 + (d() - .5) * 84 * u, y = (6 + d() * 34) * u; c.beginPath(); c.arc(x, y, 2 * u, 0, TAU); c.arc(x, y - 2 * u, 1.2 * u, 0, TAU); c.fill(); }
      c.fillStyle = "#b98a68"; for (const y of [66, 72, 80]) c.fillRect(W * .34, y * u, W * .6, 3.4 * u); sun(c, W, H, .15, .1);
    },
    office(c, W, H) {
      const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#3a6063"); g.addColorStop(.5, "#2c5259"); g.addColorStop(1, "#5a8987"); c.fillStyle = g; c.fillRect(0, 0, W, H); const u = H / 100; c.strokeStyle = "rgba(20,45,50,.5)"; c.lineWidth = .5 * u; for (const y of [18, 82]) { c.beginPath(); c.moveTo(0, y * u); c.lineTo(W, y * u); c.stroke(); } c.fillStyle = "#f0f3f6"; c.fillRect(W * .06, 8 * u, W * .58, 56 * u); sun(c, W, H, .35, .3, "240,250,255", .4);
      const d = dice(4); for (let i = 0; i < 90; i++) { c.fillStyle = ["#a07f70", "#6d5148", "#8b8fa0"][i % 3]; c.beginPath(); c.arc(W * (.09 + d() * .52), (12 + d() * 48) * u, (.4 + d() * 1.3) * u, 0, TAU); c.fill(); }
    },
    hall(c, W, H) {
      wash(c, W, H, "#f0eedb", "#cfcbb0"); const u = H / 100, x = W * .66; c.fillStyle = "#c4bf9f"; c.fillRect(0, 84 * u, W, 16 * u); c.fillStyle = "#fbf8ec"; c.beginPath(); c.roundRect(x - 31 * u, 4 * u, 62 * u, 100 * u, 2 * u); c.fill(); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#dceff5"); g.addColorStop(1, "#b9d0cf"); c.fillStyle = g; c.fillRect(x - 27 * u, 8 * u, 54 * u, 92 * u); c.strokeStyle = "rgba(90,120,120,.5)"; c.lineWidth = .8 * u; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x - 27 * u, (62 + i * 7) * u); c.lineTo(x + 27 * u, (62 + i * 7) * u); c.stroke(); }
      c.fillStyle = "#e7b7a4"; c.fillRect(W * .1, 20 * u, 22 * u, 28 * u); c.fillStyle = "#fff6ea"; c.fillRect(W * .1 + 2 * u, 22 * u, 18 * u, 24 * u); sun(c, W, H, .66, .1);
    },
    garden(c, W, H) {
      wash(c, W, H, "#dff2e6", "#b9d9b6"); const u = H / 100; leaves(c, W * .2, 34 * u, W * .45, 2200, 21, ["#93b993", "#a9cda3", "#7fa886", "#d8a4b4"]); leaves(c, W * .85, 28 * u, W * .4, 2000, 22, ["#93b993", "#a9cda3", "#7fa886", "#efe3a0"]); c.fillStyle = "#f7f3e8"; for (let x = 0; x < W; x += 9 * u) { c.fillRect(x, 44 * u, 5 * u, 30 * u); c.beginPath(); c.arc(x + 2.5 * u, 44 * u, 2.5 * u, 0, TAU); c.fill(); } c.fillRect(0, 54 * u, W, 3 * u);
      c.fillStyle = "#b9926a"; c.fillRect(0, 80 * u, W, 20 * u); for (let i = 0; i < 12; i++) { const x = W * .02 + i * 11 * u; c.fillStyle = "#eea244"; c.beginPath(); c.roundRect(x, 70 * u, 7.5 * u, 11 * u, 1.4 * u); c.fill(); c.fillStyle = "#e7b7a4"; c.fillRect(x - .4 * u, 69 * u, 8.3 * u, 2.4 * u); } sun(c, W, H, .6, .05);
    },
    attic(c, W, H) {
      wash(c, W, H, "#cdb4cb", "#8f7c9c"); const u = H / 100, x = W * .3; for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? "#a48fae" : "#b39dba"; c.fillRect(0, (92 - i * 9) * u, W, 9 * u); } c.fillStyle = "#5c4f70"; c.beginPath(); c.roundRect(x - 21 * u, 4 * u, 42 * u, 72 * u, 3 * u); c.fill(); const g = c.createLinearGradient(0, 0, 0, 70 * u); g.addColorStop(0, "#ffe9b8"); g.addColorStop(1, "#f3b48a"); c.fillStyle = g; c.fillRect(x - 17 * u, 8 * u, 34 * u, 68 * u); sun(c, W, H, .3, .35, "255,226,170", .8);
      c.strokeStyle = "rgba(70,50,80,.7)"; c.lineWidth = .4 * u; c.beginPath(); c.moveTo(W * .4, 6 * u); c.quadraticCurveTo(W * .7, 34 * u, W, 10 * u); c.stroke(); for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, px = W * (.4 + .6 * t), py = (6 * (1 - t) ** 2 + 68 * t * (1 - t) + 10 * t * t + 2.4) * u; glow(c, px, py, 8 * u); c.fillStyle = ["#f6b48a", "#ffe6a6", "#c9e8d6"][i % 3]; c.beginPath(); c.arc(px, py, 2.6 * u, 0, TAU); c.fill(); }
    },
    shut(c, W, H) {
      // The same stairs with the door closed: only a line of light around it, and two people going down with chairs.
      PLACES.attic(c, W, H); const u = H / 100, x = W * .3; c.fillStyle = "#54486a"; c.fillRect(x - 22 * u, 3 * u, 44 * u, 74 * u); c.fillStyle = "#ffdf9e"; c.fillRect(x - 17.6 * u, 7.4 * u, 35.2 * u, 69.6 * u); c.fillStyle = "#86718f"; c.fillRect(x - 17 * u, 8 * u, 34 * u, 68 * u); c.fillStyle = "#75617f"; for (const y of [14, 44]) c.fillRect(x - 12 * u, y * u, 24 * u, 25 * u);
      c.fillStyle = "#fbf4ee"; c.beginPath(); c.roundRect(x - 8 * u, 20 * u, 16 * u, 10 * u, u); c.fill(); c.fillStyle = "#4a3142"; c.font = `200 ${8 * u}px Flattery, sans-serif`; c.textAlign = "center"; c.fillText("4.4", x, 28 * u); c.fillStyle = "#f1dd9a"; c.beginPath(); c.arc(x + 13.4 * u, 45 * u, 1.3 * u, 0, TAU); c.fill();
      const s = Math.min(14 * u, W * .13); for (const [id, px, py] of [["colette", .62, 36], ["idris", .85, 45]]) { const X = px * W, Y = py * u; person(c, X, Y, s, LOOKS[id], "true"); c.strokeStyle = "#7a4a3a"; c.lineWidth = s * .09; c.lineCap = "round"; c.strokeRect(X - s * .5, Y + s * 1.1, s, s * .75); c.beginPath(); c.moveTo(X - s * .5, Y + s * 1.85); c.lineTo(X - s * .62, Y + s * 2.7); c.moveTo(X + s * .5, Y + s * 1.85); c.lineTo(X + s * .62, Y + s * 2.7); c.moveTo(X - s * .5, Y + s * 1.46); c.lineTo(X + s * .5, Y + s * 1.46); c.stroke(); }
    },
    street(c, W, H) {
      const u = H / 100; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#8d8fb4"); g.addColorStop(.35, "#e3b1a8"); g.addColorStop(.62, "#f9d9b0"); g.addColorStop(1, "#c8a294"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const d = dice(31), tints = ["#d9a79a", "#c9cfae", "#a9c5c6", "#e3c69a", "#b8a2bd"]; let x = -4 * u, i = 0;
      while (x < W) { const w = (24 + d() * 12) * u, top = (12 + d() * 16) * u; c.fillStyle = mix(tints[i % 5], "#6a5478", .22); c.fillRect(x, top, w, 70 * u); c.fillStyle = mix(tints[i++ % 5], "#4a3a5a", .5); c.beginPath(); c.moveTo(x - u, top); c.lineTo(x + w / 2, top - 8 * u); c.lineTo(x + w + u, top); c.fill(); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { c.fillStyle = d() < .68 ? "#ffe3a0" : "#7a6a8a"; c.fillRect(x + (4 + a * (w / u - 7) / 3) * u, top + (6 + b * 12) * u, 4.4 * u, 6.6 * u); } x += w; }
      c.fillStyle = "#a98c94"; c.fillRect(0, 72 * u, W, 30 * u); sun(c, W, H, .5, .5, "255,222,160", .55);
      for (const [a, b, k] of [[8, 11, 32], [3, 5, 24]]) { c.strokeStyle = "rgba(70,50,70,.6)"; c.lineWidth = .35 * u; c.beginPath(); c.moveTo(0, a * u); c.quadraticCurveTo(W / 2, k * u, W, b * u); c.stroke(); const n = Math.max(6, Math.round(W / (15 * u))); for (let j = 0; j < n; j++) { const t = (j + .5) / n, px = W * t, py = (a * (1 - t) ** 2 + 2 * k * t * (1 - t) + b * t * t + 2) * u; glow(c, px, py, 7 * u); c.fillStyle = ["#ffd58f", "#fff0bd", "#f6b48a", "#d8eed8"][j % 4]; c.beginPath(); c.ellipse(px, py, 1.6 * u, 2 * u, 0, 0, TAU); c.fill(); } }
    },
    roof(c, W, H) {
      const u = H / 100, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#4c5078"); g.addColorStop(.6, "#8d7a9c"); g.addColorStop(1, "#c79aa0"); c.fillStyle = g; c.fillRect(0, 0, W, H); const d = dice(3); c.fillStyle = "rgba(255,255,255,.7)"; for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(d() * W, d() * 40 * u, .1 * u + d() * .22 * u, 0, TAU); c.fill(); } c.fillStyle = "#fff6dc"; c.beginPath(); c.arc(W * .8, 17 * u, 7 * u, 0, TAU); c.fill(); sun(c, W, H, .8, .17, "255,246,220", .35);
      c.fillStyle = "#5d567c"; for (let x = 0; x < W; x += 15 * u) c.fillRect(x, (46 + d() * 14) * u, 15 * u, 50 * u); c.fillStyle = "#e9e2e6"; c.fillRect(0, 66 * u, W, 2 * u); c.fillStyle = "rgba(230,222,236,.4)"; c.fillRect(0, 68 * u, W, 40 * u);
    },
  };

  /* Where people sit at the long table: one row when the window is wide, two when it is narrow. */
  function seats(W, H, n) {
    const rows = W < 620 ? 2 : 1, per = Math.ceil(n / rows), out = [];
    for (let i = 0; i < n; i++) { const r = Math.floor(i / per), m = r === rows - 1 ? n - per * r : per, k = i - per * r, s = Math.min(W / (per + .4) / 2.05, H * .17); out.push({ x: W * ((k + .5) / m * .94 + .03), y: H * (rows === 1 ? .5 : r ? .42 : .26), s, row: r }); }
    return out;
  }
  function table(c, W, H, y, cloth) {
    const u = H / 100; c.fillStyle = "rgba(60,35,55,.3)"; c.fillRect(0, y - .6 * u, W, 2 * u); const g = c.createLinearGradient(0, y, 0, H); g.addColorStop(0, "#fffaf0"); g.addColorStop(.14, cloth); g.addColorStop(1, mix(cloth, "#6a4a5a", .4)); c.fillStyle = g; c.fillRect(0, y, W, H - y);
    c.strokeStyle = "rgba(120,80,90,.14)"; c.lineWidth = u; for (let x = 4 * u; x < W; x += 13 * u) { c.beginPath(); c.moveTo(x, y + 6 * u); c.quadraticCurveTo(x - 2 * u, y + 20 * u, x + u, H); c.stroke(); }
  }
  /* The end of the day. list: [{ id, here }] */
  function supper(c, W, H, where, list) {
    PLACES[where](c, W, H); const at = seats(W, H, list.length), top = Math.max(...at.map((p) => p.y + p.s * 1.12)), u = H / 100;
    list.forEach((p, i) => {
      const q = at[i];
      if (p.here) return person(c, q.x, q.y, q.s, LOOKS[p.id] || p.look, where === "roof" ? "phone" : "true");
      c.fillStyle = "rgba(94,66,76,.75)"; c.beginPath(); c.roundRect(q.x - q.s * .5, q.y + q.s * .35, q.s, q.s * .16, q.s * .06); c.fill(); for (const k of [-.42, -.14, .14, .42]) c.fillRect(q.x + (k - .035) * q.s, q.y + q.s * .4, q.s * .07, q.s * .9);
    });
    table(c, W, H, top, where === "roof" ? "#d9d3e2" : "#f3dccb");
    at.forEach((q, i) => {
      if (where === "roof") { const y = top - q.s * .12, g = c.createRadialGradient(q.x, y - q.s * .3, 0, q.x, y - q.s * .3, q.s * .9); g.addColorStop(0, "rgba(255,190,190,.5)"); g.addColorStop(1, "rgba(255,190,190,0)"); c.fillStyle = g; c.fillRect(q.x - q.s, y - q.s * 1.3, q.s * 2, q.s * 1.5); c.fillStyle = "#f4eef2"; c.beginPath(); c.roundRect(q.x - q.s * .14, y - q.s * .28, q.s * .28, q.s * .48, q.s * .05); c.fill(); return; }
      if (q.row !== at[at.length - 1].row) return;
      const y = top + 3.4 * u, r = q.s * .3; c.fillStyle = "rgba(120,80,80,.2)"; c.beginPath(); c.ellipse(q.x, y + r * .14, r * 1.25, r * .42, 0, 0, TAU); c.fill(); c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(q.x, y, r * 1.15, r * .36, 0, 0, TAU); c.fill(); c.fillStyle = ["#e8a85c", "#a9c79a", "#d98f6f"][i % 3]; c.beginPath(); c.ellipse(q.x, y - r * .06, r * .62, r * .2, 0, 0, TAU); c.fill();
      if (i % 2) { const x = q.x + W / at.length * .47; c.fillStyle = "#f7b04e"; c.beginPath(); c.roundRect(x - r * .32, y - r * 1.15, r * .64, r, r * .14); c.fill(); c.fillStyle = "#e7b7a4"; c.fillRect(x - r * .36, y - r * 1.25, r * .72, r * .2); }
    });
    return at;
  }

  /* Where the person stands in front of you: beside the phone, or above it on a narrow page. */
  const stand = (W, H) => W / H > 1 ? { x: W * .66, y: H * .4, s: H * .36 } : { x: W * .5, y: H * .2, s: Math.min(W * .4, H * .2) };
  function place(c, W, H, scene, look, mood) {
    c.save(); PLACES[scene](c, W, H);
    if (look) { const p = stand(W, H); person(c, p.x, p.y, p.s, look, mood); }
    c.restore();
  }

  window.ART = { PASTEL, LOOKS, PHOTOS, PLACES, stranger, person, avatar, photo, place, supper, seats, stand, star, mix, alpha };
})();
