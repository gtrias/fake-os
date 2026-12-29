"use strict";
/* S1, the scanner of the patrol. Someone at a door lost something: take a
   picture, look at the clues, fit three boxes to the face and compare it with
   the lost book. The order camera, category, net, boxes, red strip and the two
   times between -003.478, -002.612 and -001.145 come from the frames (A-). */

FILAT.screens.scan = (() => {
  const { $, deck, wake, beep } = FILAT, { line, col } = FACES, { book, doors, get } = PEOPLE;
  const GREEN = "#62ca5c", RED = "#d2512f";
  const NET = -3.478, BOXES = -2.612, RESULT = -1.145, BEGIN = -4.2;   // seconds on the counter
  const PARTS = [["hair", "hair line", 2, 4, 1, 1], ["eyes", "eyes", 4, 7, 1, 1], ["mouth", "mouth", 2, 6, 2, 1]]; // name, text, columns, rows over and under its line
  const LIMIT = { hair: [18, 24], eyes: [18, 26], mouth: [19, 26] };
  const S = { state: "camera", door: 0, at: 1, pan: 1, box: { hair: 21, eyes: 24, mouth: 23 }, on: "hair", est: BEGIN, shown: 0, note: null, known: {}, tries: 0, wrong: 0, back: 0, found: null, flash: 0, view: "face", t: 0, seen: 0, order: [] };
  let camera, photo, pics = new Map(), wall = null, drag = null;

  const door = () => doors[S.door], who = () => get(S.order[S.at]);
  const fits = (name, p = who()) => S.box[name] === p[name];
  /* The search: the book, one number at a time. Returns who is left after each. */
  const search = (box) => { let left = book; return PARTS.map(([n]) => (left = left.filter((p) => p[n] === box[n]))); };
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  /* ---- pictures of people, kept ---- */
  function picture(key, w, h, draw) {
    if (!pics.has(key)) { const el = document.createElement("canvas"); el.width = w; el.height = h; const c = el.getContext("2d", { willReadFrequently: true }); draw(c); pics.set(key, el); }
    return pics.get(key);
  }
  const portrait = (p) => picture("photo" + p.id, 1140, 1004, (c) => {
    c.fillStyle = "#cdd6de"; c.fillRect(0, 0, 1140, 1004); c.setTransform(2, 0, 0, 2, -2 * FACES.LEFT, -2 * FACES.TOP); FACES.person(c, p); c.setTransform(1, 0, 0, 1, 0, 0); FACES.cold(c, 1140, 1004, p.skin);
  });
  /* The strip on the left: hair, eye and mouth of one entry of the book, in false colours. */
  const TINTS = [(l) => l < .3 ? [40 + 300 * l, 40, 150] : l < .6 ? [150, 60 + 120 * l, 220] : [240, 170 + 60 * l, 110 * l], (l, x, y) => { const k = l * ((x + y) % 5 < 2 ? .55 : 1.15); return [30 + 60 * k, 60 + 170 * k, 40 + 60 * k]; }, (l) => [20 + 85 * l, 60 + 160 * l, 30 + 70 * l]];
  const strip = (p) => picture("strip" + p.id, 96, 1072, (c) => {
    const g = FACES.shape(p), k = .9; c.fillStyle = "#cdd6de"; c.fillRect(0, 0, 96, 1072);
    [[0, 224, g.cx - 40, g.hairY, 0], [320, 304, g.cx + g.eyeX, g.eyeY, 1], [724, 348, g.cx - 40, g.mouthY, 2]].forEach(([y, h, x0, y0, tint]) => {
      c.save(); c.beginPath(); c.rect(0, y, 96, h); c.clip(); c.setTransform(k, 0, 0, k, 48 - x0 * k, y + h / 2 - y0 * k); FACES.person(c, p); c.restore();
      const pic = c.getImageData(0, y, 96, h), d = pic.data; for (let i = 0; i < d.length; i += 4) { const l = (.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]) / 255, q = i / 4, [r, v, b] = TINTS[tint](l, q % 96, q / 96 | 0); d[i] = r; d[i + 1] = v; d[i + 2] = b; } c.putImageData(pic, 0, y);
    });
  });
  const net = (p) => { const key = "net" + p.id; if (!pics.has(key)) pics.set(key, FACES.net(p)); return pics.get(key); };

  /* ---- the camera: positions of its frame, green lines and glass from sfi_122 (A-) ---- */
  const GAP = 470, VIEW = [53, 62, 1087, 453];
  function scene() {
    const key = S.door + S.order.join(); if (wall?.key === key) return wall.el;
    const el = document.createElement("canvas"), k = 1.25, W = VIEW[2] + 2 * GAP, r = FACES.dice(S.door + 60); el.width = W * k; el.height = VIEW[3] * k;
    const c = el.getContext("2d"); c.scale(k, k);
    c.fillStyle = ["#b9cacb", "#c9c6b6", "#b7c2cf"][S.door]; c.fillRect(0, 0, W, 460);
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${r() < .5 ? "255,255,255" : "70,90,95"},${.05 * r()})`; c.fillRect(W * r(), 460 * r(), 4 + 60 * r() * r(), 20 + 190 * r()); }
    c.strokeStyle = "rgba(60,80,84,.4)"; c.lineWidth = 3; for (let x = 60; x < W; x += 236) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 2, 460); c.stroke(); } c.beginPath(); c.moveTo(0, 208); c.lineTo(W, 214); c.stroke();
    const dx = W / 2 + 6; c.fillStyle = ["#40606a", "#6a4a3c", "#4c5a40"][S.door]; c.fillRect(dx - 196, 24, 392, 440); c.fillStyle = "rgba(10,16,18,.35)"; for (const x of [-170, 14]) c.fillRect(dx + x, 50, 156, 420); c.strokeStyle = "rgba(20,28,30,.7)"; c.lineWidth = 8; c.strokeRect(dx - 196, 24, 392, 460);
    c.fillStyle = "#eef0e6"; c.fillRect(dx + 214, 92, 74, 52); c.fillStyle = "#26363a"; c.font = "700 34px 'Filat Mono', monospace"; c.textAlign = "center"; c.fillText(["12", "3", "40"][S.door], dx + 251, 130);
    for (const x of [dx - 560, dx + 420]) { c.fillStyle = "#3a4c54"; c.fillRect(x, 56, 150, 190); c.fillStyle = "rgba(190,220,226,.35)"; c.fillRect(x + 8, 64, 63, 84); c.fillRect(x + 79, 64, 63, 84); c.fillRect(x + 8, 156, 63, 82); c.fillStyle = "#d9dccf"; c.fillRect(x - 10, 246, 170, 12); }
    S.order.forEach((id, i) => { const p = get(id), g = FACES.shape(p), z = .5; c.save(); c.translate(VIEW[2] / 2 + 18 + i * GAP - g.cx * z, 212 + (p.seed % 5) * 4 - g.eyeY * z); c.scale(z, z); FACES.person(c, p); c.restore(); });
    c.fillStyle = "rgba(196,222,228,.2)"; c.fillRect(0, 0, W, 460);
    wall = { key, el }; return el;
  }
  function drawCamera() {
    const c = camera(), [x, y, w, h] = VIEW, img = scene(), k = img.height / h;
    c.fillStyle = "#1c1613"; c.fillRect(0, 0, 1280, 536);
    c.fillStyle = "#0b0908"; for (let j = 0; j < 45; j++) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(1251 + i * 10 + (j % 2) * 5, 6 + j * 12, 3.4, 0, 7); c.fill(); }
    c.fillStyle = "#2b2320"; c.beginPath(); c.roundRect(10, -20, 1230, 552, 54); c.fill(); c.fillStyle = "#050a14"; c.beginPath(); c.roundRect(46, 12, 1162, 506, 58); c.fill();
    c.save(); c.beginPath(); c.roundRect(x, y, w, h, [6, 6, 10, 44]); c.clip(); c.drawImage(img, S.pan * GAP * k, 0, w * k, h * k, x, y, w, h);
    if (S.flash > 0) { c.fillStyle = `rgba(240,250,255,${Math.min(1, S.flash * 3)})`; c.fillRect(x, y, w, h); }
    c.strokeStyle = "rgba(74,196,104,.95)"; c.lineWidth = 3; c.beginPath(); for (const v of [220, 1009]) { c.moveTo(v, y); c.lineTo(v, y + h); } for (const v of [124, 451]) { c.moveTo(x, v); c.lineTo(x + w, v); } c.stroke();
    c.font = "21px 'Filat Mono', monospace"; c.textAlign = "center"; c.letterSpacing = "4px";
    S.order.forEach((id, i) => { const name = S.known[id]; if (!name) return; const X = 615 + (i - S.pan) * GAP; c.fillStyle = "rgba(5,20,8,.78)"; c.fillRect(X - 128, 461, 256, 36); c.fillStyle = GREEN; c.fillText(name, X + 2, 487); });
    c.letterSpacing = "0px"; c.restore();
    c.save(); c.fillStyle = "#b9aea4"; c.font = "17px 'Helvetica Neue', Arimo, 'Liberation Sans', Arial, sans-serif"; c.textAlign = "center"; c.translate(1229, 260); c.rotate(-Math.PI / 2); c.fillText("QUAY UNIT 7", 150, 0); c.fillText("REF. No. 0" + (S.door + 1) + "7 / " + door().place.split(",")[0].toUpperCase(), -120, 0); c.restore();
  }

  /* ---- the picture with its grid: sizes from fg_24, colours from the dossier (A-) ---- */
  function drawPhoto() {
    const c = photo(), p = who(), wire = ["mesh", "fit", "search"].includes(S.state), X = FACES.LEFT, Y = FACES.TOP;
    c.fillStyle = "#000"; c.fillRect(0, 0, 677, 536);
    c.save(); c.beginPath(); c.rect(X, 0, 570, 507); c.clip();
    if (S.view === "house") house(c); else if (S.view === "boat") boat(c);
    else if (!wire) {   // the result comes back larger, as in sfi_128
      const g = FACES.shape(p), k = S.state === "result" || S.state === "given" ? 1.3 : 1, img = portrait(p);
      c.save(); if (k > 1) { c.translate(390, 462); c.scale(k, k); c.translate(-g.cx, -g.mouthY); c.fillStyle = "#b2c3d9"; c.fillRect(-300, -300, 1400, 1400); } c.drawImage(img, X, k > 1 ? Y : 0, 570, 502 + (k > 1 ? 0 : 5)); c.restore();
    } else { c.save(); if (S.state === "mesh") FACES.drawNet(c, net(p), S.net); else FACES.drawNet(c, net(p)); c.restore(); }
    c.restore();
    const thumb = strip(book[S.state === "result" && S.found ? book.indexOf(S.found) : S.seen % book.length]), img = (y, h) => c.drawImage(thumb, 0, y * 2, 96, h * 2, 0, y, 48, h);
    img(0, 106); img(156, 150); img(356, 151);
    c.fillStyle = "#050810"; c.fillRect(0, 106, 48, 50); c.fillRect(0, 306, 48, 50); c.fillStyle = "rgba(150,190,180,.7)"; c.font = "11px 'Filat Mono', monospace"; c.textAlign = "left"; c.fillText(String(S.seen % book.length + 1).padStart(3, "0"), 4, 130); c.fillText("book", 4, 334);
    c.strokeStyle = wire ? "rgba(74,190,70,.74)" : "rgba(70,176,72,.8)"; c.lineWidth = 2.2; c.beginPath();
    for (let i = 0; i <= 10; i++) { c.moveTo(col(i), 0); c.lineTo(col(i), 507); } c.moveTo(48, 0); c.lineTo(48, 507);
    for (let n = 17; n <= 27; n++) { c.moveTo(48, line(n)); c.lineTo(674, line(n)); } c.stroke();
    c.fillStyle = "rgba(176,196,200,.85)"; c.font = "15px 'Filat Mono', monospace"; for (let n = 18; n <= 27; n++) c.fillText(n, 74, line(n) - 10);
    if (S.state === "fit" || S.state === "search") boxes(c);
    c.fillStyle = GREEN; c.fillRect(0, 507, 677, 29); c.fillStyle = "#0f320d"; c.font = "31px 'Filat Mono', monospace"; c.letterSpacing = "10px";
    c.fillText({ house: "HOUSE PICTURE", boat: "BOAT PICTURE" }[S.view] ?? (wire ? "FACE NET ON" : "FACE PICTURE TAKEN"), 16, 533); c.letterSpacing = "0px";
  }
  const frameOf = ([n, , a, b, over, under]) => { const v = S.box[n]; return [col(a), line(v - over), col(b) - col(a), line(v + under) - line(v - over)]; };
  function boxes(c) {
    for (const part of PARTS) {
      const [n] = part, [x, y, w, h] = frameOf(part), v = line(S.box[n]), lit = S.on === n && S.state === "fit";
      if (fits(n)) {   // the feature lies inside: it fills, like the frame
        const f = { hair: [2, 24, w - 4, h - 28], eyes: [18, 15, 117, 72], mouth: [20, 23, 176, 74] }[n];
        c.fillStyle = "rgba(196,62,22,.66)"; c.fillRect(x + f[0], y + f[1], f[2], f[3]);
        c.strokeStyle = "rgba(60,8,2,.5)"; c.lineWidth = 1; c.beginPath(); for (let q = 3; q < f[3]; q += 4) { c.moveTo(x + f[0], y + f[1] + q); c.lineTo(x + f[0] + f[2], y + f[1] + q - (n === "hair" ? 8 : 0)); } c.stroke();
      }
      c.strokeStyle = RED; c.lineWidth = lit ? 5 : 3; c.strokeRect(x, y, w, h);
      c.beginPath(); if (n === "eyes") { c.moveTo(48, v); c.lineTo(x, v); } else { c.moveTo(n === "hair" ? 102 : 48, v - 50); c.lineTo(102, v - 50); c.lineTo(102, v); c.lineTo(x, v); } c.stroke();
      if (lit) { c.fillStyle = RED; for (const s of [-1, 1]) { const Y = s < 0 ? y - 5 : y + h + 5; c.beginPath(); c.moveTo(x + w / 2 - 11, Y); c.lineTo(x + w / 2 + 11, Y); c.lineTo(x + w / 2, Y + s * 11); c.fill(); } }
    }
  }
  /* House and boat: flat pictures in the same cold tones. */
  const T = (k) => `rgb(${40 + 138 * k | 0},${48 + 147 * k | 0},${60 + 157 * k | 0})`;
  function house(c) {
    c.fillStyle = T(1); c.fillRect(102, 0, 570, 507); c.fillStyle = T(.86); c.fillRect(170, 40, 430, 360); c.fillStyle = T(.3); c.beginPath(); c.moveTo(150, 46); c.lineTo(210, -30); c.lineTo(560, -30); c.lineTo(620, 46); c.fill();
    const r = FACES.dice(S.door + 9); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const x = 200 + i * 98, y = 72 + j * 118; c.fillStyle = T(.12 + .2 * r()); c.fillRect(x, y, 62, 84); c.strokeStyle = T(.98); c.lineWidth = 5; c.strokeRect(x, y, 62, 84); c.beginPath(); c.moveTo(x + 31, y); c.lineTo(x + 31, y + 84); c.moveTo(x, y + 34); c.lineTo(x + 62, y + 34); c.stroke(); if (r() < .5) { c.fillStyle = T(.4); c.fillRect(x - 6, y + 84, 74, 12); } }
    c.fillStyle = T(.18); c.beginPath(); c.roundRect(342, 312, 86, 100, [43, 43, 0, 0]); c.fill(); c.fillStyle = T(.1); c.font = "700 30px 'Filat Mono', monospace"; c.textAlign = "center"; c.fillText(["12", "3", "40"][S.door], 385, 306); c.textAlign = "left";
    c.fillStyle = T(.62); c.fillRect(102, 400, 570, 20); water(c, 420);
  }
  function water(c, y0) { c.fillStyle = T(.34); c.fillRect(102, y0, 570, 507 - y0); c.lineCap = "round"; const r = FACES.dice(77); for (let i = 0; i < 90; i++) { const y = y0 + (507 - y0) * r(), x = 102 + 570 * r(), w = 12 + 60 * r(); c.strokeStyle = T(.2 + .6 * r()); c.lineWidth = 2 + 2 * r(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 6, x + w, y); c.stroke(); } }
  function boat(c) {
    c.fillStyle = T(.95); c.fillRect(102, 0, 570, 507); c.fillStyle = T(.8); c.fillRect(102, 150, 570, 120); water(c, 270); if (!door().boat) return;
    c.fillStyle = T(.1); c.beginPath(); c.moveTo(150, 286); c.quadraticCurveTo(170, 392, 262, 398); c.lineTo(540, 398); c.quadraticCurveTo(620, 380, 646, 266); c.quadraticCurveTo(560, 312, 400, 312); c.quadraticCurveTo(240, 312, 150, 286); c.fill(); c.strokeStyle = T(1); c.lineWidth = 7; c.beginPath(); c.moveTo(160, 304); c.quadraticCurveTo(250, 330, 400, 330); c.quadraticCurveTo(560, 330, 638, 286); c.stroke();
    c.fillStyle = T(.88); c.fillRect(270, 214, 190, 100); c.fillStyle = T(.2); for (const x of [286, 346, 406]) c.fillRect(x, 232, 42, 42); c.fillStyle = T(.4); c.fillRect(256, 200, 220, 18); c.fillRect(500, 120, 9, 200); c.fillStyle = T(.55); c.beginPath(); c.moveTo(509, 124); c.lineTo(580, 146); c.lineTo(509, 168); c.fill();
    c.fillStyle = T(1); c.font = "700 27px 'Filat Mono', monospace"; c.fillText(/: (\w+)/.exec(door().boat[0])[1].toUpperCase(), 330, 374);
  }

  /* ---- the column of text ---- */
  const HEAD = () => [`Quay patrol: door ${S.door + 1} of ${doors.length}`, `lost thing -0.04${S.door + 1}7`, "Looking for the owner of", `one ${door().short}`];
  function lines(el, text) { const want = text.join("\n"); if (el.textContent !== want) el.textContent = want; }
  function column() {
    const st = S.state, all = HEAD().join("\n"), text = all.slice(0, FILAT.calm ? all.length : Math.floor(S.shown));
    lines($("head"), text.split("\n"));
    $("title").textContent = st === "pick" ? "LOOK UP WHAT" : "COMPARE";
    const left = search(S.box), done = st === "search" ? Math.floor((S.est - BOXES) / (RESULT - BOXES) * 3.6) : 3;
    lines($("body"), st === "pick" ? S.note ?? [] : st === "mesh" ? ["-0.318406.Drawing a net", "over the face: please", "hold still, nearly done", `${book.length} people in the book`]
      : st === "fit" ? [] : ["In the lost book:", ...PARTS.map(([n, t], i) => i < done ? `${t} ${S.box[n]}: ${left[i].length} of ${book.length}` : "")]);
    for (const n of ["face", "house", "boat"]) { const b = $("cat-" + n); b.hidden = !(st === "pick" || (n === "face" && st === "fit")); b.setAttribute("aria-pressed", String(st === "fit" || (S.view === n && (n !== "face" || !!S.note)))); if (st === "fit") b.setAttribute("tabindex", "-1"); else b.removeAttribute("tabindex"); }
    $("remaining").hidden = st === "pick"; $("count").textContent = "-" + Math.abs(S.est).toFixed(3).padStart(7, "0");
    const word = st === "result" || st === "given" ? (S.found ? "FOUND" : "NO NAME") : st === "pick" && S.view === "boat" && !door().boat ? "NO BOAT" : "";
    $("verdict").textContent = word; $("verdict").classList.toggle("good", !!S.found); $("verdict").hidden = !word;
    $("small").textContent = st === "pick" ? "" : word; $("small").hidden = !word || st === "pick"; $("scan").dataset.state = st;
  }

  /* ---- what can be done ---- */
  const take = ["take", "Take the picture", () => shoot(), "Enter"], away = ["away", "Back to the door", () => go("camera"), "Esc"];
  function ask() {
    const d = door(), p = who(), n = `Door ${S.door + 1} of ${doors.length} · ${d.place}`, name = S.found?.name;
    if (S.state === "camera") deck(n, S.back === 0 && !Object.keys(S.known).length && S.door === 0
      ? `You give lost things back. ${cap(d.thing)} was found ${d.seat}, and one of these three people lost it. Choose a person and take a picture.`
      : `${cap(d.thing)} was found ${d.seat}. Who lost it? Choose a person and take a picture.`,
    [take, ["left", "◀ Left", () => turn(-1), "←"], ["right", "Right ▶", () => turn(1), "→"]]);
    if (S.state === "pick") deck(n, "HOUSE and BOAT say something about the owner. FACE looks for this person in the lost book.", [away]);
    if (S.state === "mesh") deck(n, "The net is measuring the face…", []);
    if (S.state === "fit") deck("Fit the three boxes", `Slide the red boxes over the hair line, an eye and the mouth. A box in the right place fills with red. Now: ${PARTS.find(([k]) => k === S.on)[1]}, line ${S.box[S.on]}.`,
      [["compare", "Compare", () => compare(), "Enter"], ["up", "▲ Up", () => slide(-1), "↑"], ["down", "▼ Down", () => slide(1), "↓"], ...PARTS.map(([k, t]) => ["box-" + k, cap(t), () => choose(k)]), away]);
    if (S.state === "search") deck("Comparing", `Comparing with ${book.length} people in the lost book…`, []);
    if (S.state === "result") {
      const loose = PARTS.filter(([k]) => !fits(k)).map(([, t]) => t), give = ["give", `Give ${name ? name.split(" ")[0] : "this person"} the ${d.short}`, () => hand()], else_ = ["else", "Ask someone else", () => go("camera"), "Esc"], again = ["again", "Move the boxes", () => { S.state = "fit"; S.est = BOXES; S.found = null; ask(); wake(); }];
      deck(S.found ? name : "No name", S.said ?? (loose.length ? `Careful: the box over the ${loose.join(" and the ")} was not full, so this answer is not sure.${S.found ? ` The book says ${name}, who lost ${S.found.lost}.` : ""}`
        : S.found ? `In the book: ${name}, lost ${S.found.lost}.` : "All three boxes were full. This person is not in the lost book."), loose.length ? [again, else_, give] : S.found?.lost === d.thing ? [give, else_] : [else_, give]);
    }
    if (S.state === "given") deck("Given back", S.said, [["next", S.door + 1 < doors.length ? "Go to the next door" : "End the shift", () => next(), "Enter"]]);
    if (S.state === "end") deck("The shift is over", `${S.back} things are home again. You compared ${S.tries} ${S.tries === 1 ? "face" : "faces"} and offered ${S.wrong === 0 ? "nothing to the wrong person" : `something to the wrong person ${S.wrong} ${S.wrong === 1 ? "time" : "times"}`}.`, [["taxi", "Take the taxi home", () => FILAT.open("taxi")], ["new", "Another shift", () => { begin(); }]]);
  }
  function go(state) { S.state = state; if (state === "camera") { S.note = null; S.view = "face"; S.found = null; } column(); ask(); wake(); }   // the column first: a hidden button takes no focus
  function turn(d) { if (S.state !== "camera") return; S.at = Math.max(0, Math.min(2, S.at + d)); if (FILAT.calm) S.pan = S.at; beep(320, .04); $("camera").setAttribute("aria-label", `Camera: person ${S.at + 1} of 3 at ${door().place}`); wake(); }
  function shoot() { S.flash = FILAT.calm ? 0 : .35; S.pan = S.at; S.shown = 0; S.note = null; S.view = "face"; S.said = null; beep(1200, .05); beep(240, .16, "sawtooth", .03, 90); go("pick"); }
  function look(what) {
    if (S.state !== "pick") return; beep(700, .05);
    if (what === "face") { S.view = "face"; S.state = "mesh"; S.est = BEGIN; S.net = 0; S.box = { hair: 21, eyes: 24, mouth: 23 }; S.on = "hair"; S.found = null; if (FILAT.calm) S.est = NET; ask(); }
    else { S.view = what; S.note = door()[what] ?? ["No boat at this door.", "They walk."]; $("text").textContent = S.note.join(" "); }
    wake();
  }
  function choose(k) { if (S.state === "fit") { S.on = k; ask(); wake(); } }
  function put(v) { const [a, b] = LIMIT[S.on], to = Math.max(a, Math.min(b, v)); if (to === S.box[S.on]) return; const was = fits(S.on); S.box[S.on] = to; if (fits(S.on)) beep(880, .09, "triangle", .08); else beep(was ? 300 : 420, .03); ask(); wake(); }
  const slide = (d) => S.state === "fit" && put(S.box[S.on] + d);
  function compare() { if (S.state !== "fit") return; S.state = "search"; S.tries++; beep(520, .06); ask(); wake(); }
  function result() { const left = search(S.box)[2]; S.est = RESULT; S.found = left[0] ?? null; S.said = null; S.state = "result"; if (PARTS.every(([k]) => fits(k))) S.known[who().id] = S.found ? S.found.name.toUpperCase() : "NO NAME"; beep(S.found ? 660 : 180, .35, S.found ? "triangle" : "sawtooth", .07); ask(); }
  function hand() {
    if (S.state !== "result") return;
    if (who().id === door().owner) { S.back++; S.state = "given"; S.said = ["“My umbrella! I thought the canal had it.” It is home again.", "“All my buttons! I counted them every night.” The tin is home again.", "“It flew off when we moved in.” The kite is home again."][S.door]; beep(523, .1, "triangle", .08); beep(784, .3, "triangle", .06); }
    else { S.wrong++; S.said = `“Thank you, but the ${door().short} is not mine.” Try someone else.`; beep(200, .2, "square", .05); }
    ask(); wake();
  }
  function next() { if (S.door + 1 < doors.length) { S.door++; S.known = {}; arrive(); go("camera"); } else { S.state = "end"; ask(); } wake(); }
  let shift = 0;
  function arrive() { const list = [...door().people]; for (let i = 0; i < shift % 3; i++) list.push(list.shift()); S.order = list; S.at = S.pan = 1; }
  function begin(n = shift + 1) { Object.assign(S, { door: 0, known: {}, tries: 0, wrong: 0, back: 0 }); shift = n; arrive(); go("camera"); }

  /* ---- time ---- */
  function step(dt) {
    let busy = false; S.t += dt;
    if (S.flash > 0) { S.flash -= dt; busy = true; }
    if (S.pan !== S.at) { const d = S.at - S.pan, m = dt * 3.2; S.pan = Math.abs(d) <= m ? S.at : S.pan + Math.sign(d) * m; busy = true; }
    if (S.state !== "camera" && S.shown < 110) { S.shown += dt * 62; busy = true; }
    if (S.state === "mesh") {
      S.est += dt; busy = true; S.net = Math.min(1, (S.est - BEGIN) / (NET - BEGIN)); if (FILAT.calm) S.net = 1;
      if (S.est >= BOXES) { S.est = BOXES; S.state = "fit"; beep(900, .05); ask(); }
    } else if (S.state === "search") { S.est += dt; busy = true; const seen = FILAT.calm ? S.seen : Math.floor(S.t * 9); if (seen !== S.seen) { S.seen = seen; beep(1400, .015, "square", .02); } if (S.est >= RESULT) result(); }
    return busy;
  }
  function draw() { if (S.state === "camera" || S.state === "end") drawCamera(); else drawPhoto(); column(); }

  function key(k) {
    if (k === "Escape" && ["pick", "fit", "result"].includes(S.state)) { go("camera"); return true; }
    if (S.state === "camera" && (k === "ArrowLeft" || k === "ArrowRight")) { turn(k === "ArrowLeft" ? -1 : 1); return true; }
    if (S.state === "fit") {
      const i = PARTS.findIndex(([n]) => n === S.on);
      if (k === "ArrowUp" || k === "ArrowDown") { slide(k === "ArrowUp" ? -1 : 1); return true; }
      if (k === "ArrowLeft" || k === "ArrowRight") { choose(PARTS[(i + (k === "ArrowLeft" ? 2 : 1)) % 3][0]); return true; }
    }
    if (S.state === "pick" && k.startsWith("Arrow")) { const all = ["face", "house", "boat"].map((n) => $("cat-" + n)), i = all.indexOf(document.activeElement); all[(i + (k === "ArrowLeft" || k === "ArrowUp" ? 2 : 1)) % 3].focus(); return true; }
    return false;
  }

  /* ---- pointer: a tap on a person, a drag on a box ---- */
  const spot = (e, el, w, h) => { const r = el.getBoundingClientRect(), k = Math.max(r.width / w, r.height / h); return [(e.clientX - r.left - r.width / 2) / k + w / 2, (e.clientY - r.top - r.height / 2) / k + h / 2]; };   // object-fit: cover
  function init() {
    camera = FILAT.sheet("camera", 1280, 536); photo = FILAT.sheet("photo", 677, 536); arrive();
    for (const n of ["face", "house", "boat"]) $("cat-" + n).addEventListener("click", () => { if (S.state === "pick") look(n); });
    $("camera").addEventListener("click", (e) => { if (S.state !== "camera") return; const i = Math.max(0, Math.min(2, Math.round(S.pan + (spot(e, $("camera"), 1280, 536)[0] - 615) / GAP))); if (i === S.at) shoot(); else turn(i - S.at); });
    const el = $("photo");
    el.addEventListener("pointerdown", (e) => {
      if (S.state !== "fit") return; const [x, y] = spot(e, el, 677, 536), hit = PARTS.map((q) => [q[0], frameOf(q)]).filter(([, [X, Y, W, H]]) => x > X - 12 && x < X + W + 12 && y > Y - 12 && y < Y + H + 12).sort((a, b) => Math.abs(a[1][1] + a[1][3] / 2 - y) - Math.abs(b[1][1] + b[1][3] / 2 - y))[0];
      if (hit) choose(hit[0]); drag = [y, S.box[S.on], hit]; if (!hit) put(Math.round((y - FACES.TOP) / FACES.CELL[1]) + 17); el.setPointerCapture?.(e.pointerId); e.preventDefault();
    });
    el.addEventListener("pointermove", (e) => { if (drag && S.state === "fit") put(drag[2] ? Math.round(drag[1] + (spot(e, el, 677, 536)[1] - drag[0]) / FACES.CELL[1]) : Math.round((spot(e, el, 677, 536)[1] - FACES.TOP) / FACES.CELL[1]) + 17); });
    for (const t of ["pointerup", "pointercancel"]) el.addEventListener(t, () => { drag = null; });
  }

  return { S, init, enter: ask, step, draw, key, first: () => S.state === "pick" ? $("cat-face") : null, search, look, compare, put, choose, shoot, hand, result, begin, who, doors };
})();
