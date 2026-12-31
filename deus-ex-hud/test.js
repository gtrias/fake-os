"use strict";
/* node deus-ex-hud/test.js — the rules, the place and the renderer, without a browser.
   The page itself is used by keyboard and by touch in capture.js. Times marked [M] are measured on the frames. */
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const W = require("./world.js"), R = require("./rules.js"), X = require("./texts.js");
const read = (f) => fs.readFileSync(path.join(__dirname, f), "utf8"), near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a}, expected ${b}`);
const run = (G, s, dt = 1 / 30) => { for (let t = 0; t < s - 1e-9; t += dt) G.step(dt); };
let n = 0; const test = (name, f) => { f(); n++; console.log("ok  " + name); };
const stand = (G, id, d = 1.4) => {              /* a free spot from which the thing can be used */
  const [x, , z] = G.middle(G.thing(id)); for (let a = 0; a < 64; a++) { const yaw = a * Math.PI / 32, px = x - Math.sin(yaw) * d, pz = z - Math.cos(yaw) * d; if (!W.free(px, pz, false)) continue; Object.assign(G.me, { x: px, z: pz, yaw }); if (G.seen(G.thing(id)) && G.looked()?.id === id) return; } assert.fail(`nowhere to use ${id} from`);
};
const turnTo = (G, yaw) => { for (let i = 0; i < 400; i++) { const d = Math.atan2(Math.sin(yaw - G.me.yaw), Math.cos(yaw - G.me.yaw)); if (Math.abs(d) < .04) break; G.input.turn = Math.sign(d); G.step(1 / 60); } G.input.turn = 0; };
const walk = (G, until) => { G.input.ahead = 1; let i = 0; while (!until(G.me) && i++ < 900) G.step(1 / 60); G.input.ahead = 0; assert.ok(until(G.me), `stopped at ${G.me.x.toFixed(2)}, ${G.me.z.toFixed(2)}`); };

test("the whole errand, on foot: slate, thaw, camera, code, key", () => {
  const G = R.create({ code: "4071" });
  walk(G, (m) => m.z > 4.6); turnTo(G, Math.PI / 2); walk(G, (m) => m.x > 17.2); turnTo(G, .15); walk(G, (m) => m.z > 5.2);
  assert.equal(G.looked().id, "slate"); G.act(); assert.equal(G.read, "slate"); assert.match(X.slate(G.code), /4071/); assert.ok(G.goals[0].done); assert.deepEqual(G.notes, [{ id: "slate" }]);
  turnTo(G, Math.PI); walk(G, (m) => m.z < 4.7); assert.equal(G.read, null, "the text closes when one walks away");
  turnTo(G, -Math.PI / 2); walk(G, (m) => m.x < 9.5); turnTo(G, 0); walk(G, (m) => m.z > 9.2); assert.equal(G.looked().id, "panel"); G.act(); assert.equal(G.term.screen, "login");
  assert.ok(G.startThaw()); run(G, R.T.thaw + .1); assert.equal(G.term.screen, "panel"); G.sleepCamera(); G.leave(); assert.equal(G.camera.on, false);
  turnTo(G, -Math.PI / 2); walk(G, (m) => m.x < 7.05); turnTo(G, 0); walk(G, (m) => m.z > 16.4); turnTo(G, .5); assert.equal(G.looked().id, "keypad"); G.act();
  for (const k of "4071") G.press(k); assert.equal(G.pad.result, "OPEN"); run(G, 2.5); assert.ok(G.door.open && G.pad === null);
  turnTo(G, 0); walk(G, (m) => m.z > 20.2); assert.equal(G.looked().id, "key"); G.act(); assert.ok(G.done && G.goals.every((g) => g.done)); assert.equal(G.hurts, 0); assert.deepEqual(G.passes, ["Route key"]);
});
test("the door is solid until it opens, and a wrong code does not open it", () => {
  const G = R.create({ code: "4071" }); G.camera.on = false; Object.assign(G.me, { x: 7, z: 16, yaw: 0 }); G.input.ahead = 1; run(G, 3); assert.ok(G.me.z < 18.1); G.input.ahead = 0;
  stand(G, "keypad"); G.act(); for (const k of "1234") G.press(k); assert.equal(G.pad.result, "WRONG"); G.press("4"); run(G, 1); assert.equal(G.pad.typed, ""); assert.equal(G.door.open, false);
  G.press("4"); G.press("*"); assert.equal(G.pad.typed, "");
});
test("thaw: 10 s to open [M], traced at 25 s [M], thrown out 3 s later with a sting", () => {
  const G = R.create({}); stand(G, "panel"); G.act(); run(G, 5); assert.equal(G.thaw.t, 0, "waits for the button"); G.startThaw(); assert.equal(G.startThaw(), false);
  run(G, 9.8); assert.equal(G.term.screen, "login"); run(G, .4); assert.equal(G.term.screen, "panel"); run(G, 14.6); assert.equal(G.thaw.phase, "in"); run(G, .4); assert.equal(G.thaw.phase, "traced"); assert.equal(G.hurts, 0);
  run(G, 3); assert.equal(G.term, null); assert.equal(G.hurts, 1); assert.ok(G.health.rightArm < 100);
});
test("a password stops the clock", () => {
  for (const [id, [u, p]] of Object.entries(R.LOGINS)) { const G = R.create({}); stand(G, id); G.act(); assert.equal(G.login(u, "no"), false); assert.match(G.term.status, /NOT KNOWN/); assert.ok(G.login(` ${u.toUpperCase()} `, p)); run(G, 40); assert.equal(G.term.screen, id); assert.equal(G.hurts, 0); }
  const all = [X.book, ...X.mail.map((m) => m.body)].join("\n"); for (const pair of Object.values(R.LOGINS)) assert.ok(all.includes(pair[1]), `${pair[1]} can be read somewhere`);
});
test("bar colours follow the nine bars of the recording [M]", () => {
  for (const [p, r] of [[1, 0], [.917, 0], [.757, 24], [.728, 43], [.639, 100], [.58, 137], [.556, 150], [.538, 163], [.438, 226]]) { const [, red, green] = /rgb\((\d+),(\d+),0\)/.exec(R.colour(p)).map(Number); near(red, r, 3, `red at ${p}`); assert.equal(green, 255); }
});
test("the camera notices, the arc stings, and sleep, arc off or Hush prevent it", () => {
  const visit = (set) => { const G = R.create({}); set(G); Object.assign(G.me, { x: 7, z: 14 }); run(G, 12); return G; };
  const G = visit(() => {}); assert.ok(G.hurts >= 2); assert.ok(G.goals[2].failed); assert.ok(Object.values(G.health).some((h) => h < 100));
  assert.equal(visit((g) => g.sleepCamera(false)).hurts, 0); assert.equal(visit((g) => { g.camera.arc = false; }).hurts, 0); assert.equal(visit((g) => { g.implants.hush = { on: true, step: 1 }; }).hurts, 0);
  const plain = visit(() => {}), mica = visit((g) => g.toggle("mica")); assert.ok(Math.min(...Object.values(mica.health)) > Math.min(...Object.values(plain.health)));
  const hall = R.create({}); run(hall, 20); assert.equal(hall.hurts, 0, "nothing happens in the hall");
});
test("a hit flashes for 0.4 s, and nobody dies", () => {
  const G = R.create({}); G.hurt(10, "leftArm"); assert.ok(G.hit.leftArm); run(G, .3); assert.ok(G.hit.leftArm); run(G, .2); assert.equal(G.hit.leftArm, undefined); G.hurt(200, "head"); assert.ok(G.health.head >= 60); near(G.me.z, 1.3, .01, "back at the south wall");
});
test("the bag: shapes, moves, edges, belt", () => {
  const G = R.create({}), bar = G.has("prybar"), jack = G.has("jack"); const taken = new Set(); for (const it of G.bag) for (let y = 0; y < R.KINDS[it.kind].h; y++) for (let x = 0; x < R.KINDS[it.kind].w; x++) { const c = `${it.x + x},${it.y + y}`; assert.ok(!taken.has(c)); taken.add(c); }
  assert.equal(G.move(bar.id, 0, 0), false, "taken"); assert.equal(G.move(bar.id, 4, 4), false, "over the edge"); assert.equal(G.move(jack.id, 1, 5), false); assert.equal(G.move(jack.id, 0, 1), false); assert.ok(G.move(jack.id, 1, 2), "over its own old place"); assert.ok(G.move(bar.id, 3, 5));
  assert.ok(G.onBelt(bar.id, 9)); assert.equal(G.belt.indexOf(bar.id), 9); assert.equal(G.belt.filter((b) => b === bar.id).length, 1); assert.equal(G.onBelt(bar.id, 0), false); G.drop(bar.id); assert.equal(G.has("prybar"), null); assert.ok(!G.belt.includes(bar.id));
  while (G.give("ration")); assert.match(G.log.at(-1), /No room/);
});
test("menders, cells, implants, tuner", () => {
  const G = R.create({}); assert.equal(G.mend("head"), false, "nothing to mend is nothing spent"); G.hurt(50, "head"); assert.ok(G.mend("head")); assert.equal(G.health.head, 80); assert.equal(G.has("mender"), null); assert.equal(G.mend("head"), false);
  G.energy = 1; G.toggle("mica"); run(G, 3); assert.equal(G.energy, 0); assert.equal(G.implants.mica.on, false); assert.equal(G.toggle("lamp"), false); assert.ok(G.charge()); assert.equal(G.energy, 25);
  assert.equal(G.install("hush"), false); G.capsule = true; assert.ok(G.install("stride")); assert.equal(G.install("hush"), false); G.tuner = 1; assert.ok(G.upgrade("stride")); assert.equal(G.upgrade("lamp"), false);
});
test("the splicer opens the door, unless one walks away", () => {
  const G = R.create({}); G.camera.on = false; stand(G, "keypad"); G.equip(G.has("splicer").id); G.act(); assert.equal(G.pad, null); run(G, 2); G.me.z = 13; run(G, .1); assert.equal(G.splice, 0); assert.equal(G.door.open, false); assert.equal(G.has("splicer").count, 2);
  stand(G, "keypad"); G.act(); run(G, 6); assert.ok(G.door.open); assert.equal(G.has("splicer"), null);
});
test("the locker needs the prybar", () => { const G = R.create({}); stand(G, "locker"); G.act(); assert.equal(G.tuner, 0); G.equip(G.has("prybar").id); G.act(); assert.equal(G.tuner, 1); assert.equal(G.has("mender").count, 2); assert.equal(G.tokens, 65); });
test("everything can be reached and used", () => { for (const t of W.THINGS) { const G = R.create({}); if (t.id === "key") { G.door.open = true; } stand(G, t.id); } });
test("menus stop the clock; tokens cannot be overdrawn", () => { const G = R.create({}); G.paused = true; G.input.ahead = 1; run(G, 2); assert.equal(G.time, 0); assert.equal(G.me.z, 1.3); for (const v of [0, -5, 1.5, 376, NaN]) assert.equal(G.withdraw(v), false); assert.ok(G.withdraw(375)); assert.equal(G.bank, 0); assert.equal(G.tokens, 415); });
test("the picture has no holes, from any room and at any angle", () => {
  const model = W.build(null), T = W.target(160, 120), G = R.create({});
  for (const [x, z] of [[7, 1.3], [.5, .5], [13.5, .6], [16, 3], [-2, 3], [7, 12], [7, 17.6], [4.8, 23], [7, 19]]) for (let a = 0; a < 8; a++) for (const pitch of [-1, 0, 1]) { W.draw(T, { x, y: 1.65, z, yaw: a * Math.PI / 4 + .1, pitch }, model, { door: 0, camera: .4, gone: G.gone, lamp: a === 3 }); const holes = T.z.reduce((s, v) => s + (v > 0 ? 0 : 1), 0); assert.ok(holes <= 12, `${holes} empty pixels at ${x}, ${z}, ${a}, ${pitch}`); }
});
test("nothing of the game is in the page", () => {
  const page = ["index.html", "app.js", "rules.js", "texts.js", "art.js", "world.js"].map(read).join("\n").replaceAll("../docs/deus-ex-hud.html", "");
  for (const word of [/deus ?ex/i, /unatco/i, /majestic/i, /\bNSF\b/, /denton/i, /\bJC\b/, /versalife/i, /page ?(net|industries)/i, /medbot/i, /daedalus/i, /icarus/i, /ice ?breaker/i, /infolink/i, /augment/i, /bioelectric/i, /nano/i, /intruder/i, /excessive force/i, /ion storm/i, /eidos/i, /hermann|navarre|reyes|simons|jacobson/i]) assert.doesNotMatch(page, word);
  assert.doesNotMatch(page, /https?:\/\/(?!www\.w3\.org)/, "no address outside"); assert.match(read("style.css"), /prefers-reduced-motion/);
  for (const [, id] of read("app.js").matchAll(/\$\("([\w-]+)"\)/g)) if (!["grid"].includes(id)) assert.match(read("index.html"), new RegExp(`id="${id}"`), id);
});
console.log(`${n} tests passed`);
