"use strict";
/* The game of WARMER: who hides where, what the windows on the wrist show, what a call finds, and every word. No DOM.
   Hide-and-seek between friends: everybody here is an adult, wants to be found, and gets supper. */
(function (root) {
  const F = typeof module === "object" ? require("./forest.js") : root.FOREST, E = typeof module === "object" ? require("./eye.js") : root.EYE, { clamp, smooth } = typeof module === "object" ? require("./people.js") : root.PEOPLE;
  const ORDER = ["osk", "hanne", "tibor", "sedge"], MARKS = 6, STEP = .25, COUNT = ORDER.length * MARKS * STEP, LID = 2;
  /* degrees between the middle of the picture and a friend, for 6, 5, 4 … marks */
  const NEAR = [5.5, 11, 22, 40, 65, 100], WORDS = ["Cold", "A little less cold", "Lukewarm", "Warm", "Warmer", "Hot", "As warm as it gets"];

  const FOLK = {
    osk: { name: "Osk Fenn", work: "ferryman", habit: "He rowed all day and could heat a barn. He believes in trees.", seen: "Half of something very warm, and a tree that is not wide enough.", found: "“It was wide enough when I practised,” says Osk, and steps out from behind it." },
    hanne: { name: "Hanne Loam", work: "potter", habit: "She has read about your eyes, and took a wet blanket.", seen: "Two warm eyes, and nothing round them.", found: "“An hour in a wet blanket,” says Hanne, “and you saw me because I looked.”" },
    tibor: { name: "Tibor Reed", work: "night baker", habit: "He says: next to something hot, nobody notices a baker.", seen: "Something as hot as a kettle. And somebody beside it.", found: "“I was being a kettle,” says Tibor. “The tea is ready, by the way.”" },
    sedge: { name: "Sedge Marrow", work: "eighty-one, retired from everything", habit: "Covered in river mud from hat to boots. Nobody has found her in eleven summers.", seen: "No warmth here at all. But her window is full.", found: "“Eleven summers!” says Sedge. “Who told you?” Nobody did. It only got warmer." },
  };
  const OTHERS = {
    cow: { seen: "Large, warm, and in no hurry.", say: "That is Marjoram, who is a cow. She is not playing. Nobody told her." },
    stone: { seen: "A warm shape that has not moved since noon.", say: "A stone, still warm from the afternoon. It is very good at this game." },
    kettle: { seen: "Something as hot as a kettle. And somebody beside it.", say: "That is the kettle. Look a little to the left of it." },
  };
  const TURN = (a) => ((a + 180) % 360 + 360) % 360 - 180;

  /* the first evening is always the same; the others mix the places */
  function hide(night) {
    const spot = night === 1 ? [0, 3, 5, 6, 1, 7] : (() => { const all = F.PLACES.map((_, i) => i); let r = night * 48271; for (let i = all.length - 1; i > 0; i--) { r = r * 48271 % 2147483647; const j = r % (i + 1); [all[i], all[j]] = [all[j], all[i]]; } return all; })();
    const at = {}; ["osk", "hanne", "tibor", "sedge", "cow", "stone"].forEach((id, i) => { const p = F.PLACES[spot[i]]; at[id] = { place: spot[i], az: p.az, el: id === "cow" || id === "stone" ? -9 : -2.5, far: p.far }; });
    at.kettle = { place: at.tibor.place, az: at.tibor.az + 8.5, el: -11, far: at.tibor.far - .5 }; return at;
  }
  function fresh(night = 1, open = 0) {
    const at = hide(night), first = night === 1 ? 45 : TURN(at.osk.az + 90);
    return { night, stage: open ? "press" : "lid", view: "wrist", lid: open, lidTo: open, count: 0, az: first, el: 0, zoom: 1, to: { az: first, el: 0, zoom: 1 }, at, found: [], calls: 0, early: false, aim: null, shot: null, wipe: 0, asked: null, say: null, t: 0, speed: 0, events: [] };
  }

  const left = (g) => ORDER.filter((id) => !g.found.includes(id));
  const away = (g, id) => TURN(g.at[id].az - g.az);
  function marks(g, id) {
    if (g.stage === "lid") return 0; if (g.stage === "press") return MARKS;
    if (g.stage === "count") return clamp(Math.ceil((ORDER.indexOf(id) + 1) * MARKS - g.count / STEP), 0, MARKS);
    if (g.found.includes(id)) return MARKS; const d = Math.abs(away(g, id)); return NEAR.filter((n) => d <= n).length;
  }
  /* the window that burns down now */
  const burning = (g) => clamp(Math.floor(g.count / STEP / MARKS), 0, ORDER.length - 1);

  /* what stands in the middle of the picture. A friend counts before a thing; mud needs a better eye */
  function target(g) {
    let best = null, d = 99; for (const id of [...left(g), "cow", "stone", "kettle"]) { if (id === "kettle" && g.found.includes("tibor")) continue; const q = Math.abs(away(g, id)), reach = id === "sedge" ? 5.5 : id === "kettle" ? 5 : 8.5; if (q <= reach && q < d) { best = id; d = q; } } return best;
  }

  function lid(g, open = 1) { if (g.stage !== "lid") return; g.stage = "press"; g.lidTo = open; g.events.push("lid"); }
  function press(g) { if (g.stage === "lid") lid(g); if (g.stage !== "press") return false; g.lid = 1; g.stage = "count"; g.count = 0; g.events.push("press"); return true; }
  function eyes(g) { if (g.stage !== "count") return; g.early = g.count < COUNT; g.stage = "look"; g.view = "eyes"; g.say = g.early ? "You looked early. Nobody saw it, and everybody was ready." : null; g.events.push("eyes"); }
  function turn(g, az, el = 0) { if (g.stage !== "look" || g.aim) return; g.to.az += az; g.to.el = clamp(g.to.el + el, -14, 14); g.say = null; }
  function closer(g, to = g.to.zoom > 1.3 ? 1 : 2) { if (g.stage !== "look" || g.aim) return; g.to.zoom = clamp(to, 1, 2.2); }
  function point(g) {
    if (g.stage !== "look" || g.aim || g.view !== "eyes") return false; Object.assign(g, { az: g.to.az }); const id = target(g); g.aim = { t: 0, id }; g.calls++; g.say = null; g.asked = null;
    if (id) { g.to.az = g.az + away(g, id); g.to.el = g.at[id].el; } g.events.push("aim"); return true;
  }
  function settle(g) {
    const { id } = g.aim; g.aim = null;
    if (!id) { g.say = "Leaves. Somewhere, somebody is trying not to laugh."; g.events.push("miss"); return; }
    if (OTHERS[id]) { g.say = OTHERS[id].say; g.events.push("miss"); return; }
    const before = g.found.filter((f) => f !== "sedge"); g.found.push(id); g.stage = "close"; g.to.zoom = 1; Object.assign(g, g.to);
    g.shot = id === "sedge" ? { kind: "mud", who: [id] } : before.length === 0 ? { kind: "face", who: [id] } : { kind: before.length === 1 ? "pair" : "faces", who: [before[before.length - 1], id] };
    Object.assign(g.shot, { t: 0, turn: 0, to: 0 }); g.wipe = 0; g.events.push("found");
  }
  function wipe(g, much = .34) { if (g.stage !== "close" || g.shot.kind !== "mud" || g.wipe >= 1) return false; g.wipe = Math.min(1, g.wipe + much); if (g.wipe > .985) g.wipe = 1; g.events.push(g.wipe === 1 ? "clean" : "wipe"); return true; }
  function on(g) {
    if (g.stage !== "close" || (g.shot.kind === "mud" && g.wipe < 1)) return false;
    if (left(g).length) { g.stage = "look"; g.shot = null; g.say = `${FOLK[g.found[g.found.length - 1]].name} walks on with you.`; } else { g.stage = "supper"; g.shot = { kind: "supper", who: [...ORDER], t: 0, turn: 0, to: 0 }; g.events.push("supper"); } return true;
  }
  function ask(g, id) { if (g.stage !== "look" || g.aim) return false; const again = g.asked === id; g.asked = id; const f = FOLK[id], n = marks(g, id), d = away(g, id); g.say = g.found.includes(id) ? `${f.name} is here, next to you.` : again ? `${f.name}: ${WORDS[n].toLowerCase()}. ${n > 5 ? "Right in front of you." : `Try further ${d < 0 ? "left" : "right"}.`}` : `${f.name}, ${f.work}. ${f.habit} ${WORDS[n]}.`; return true; }
  function see(g, view) { if (view === "eyes" && ["lid", "press", "count"].includes(g.stage)) { g.say = "Count first. Fair is fair."; return false; } if (view === "wrist" && g.stage !== "look") return false; if (g.aim) return false; g.view = view; return true; }

  function tick(g, dt, calm = false) {
    g.t += dt; const L = clamp(dt / LID, 0, 1); g.lid = calm ? g.lidTo : g.lid < g.lidTo ? Math.min(g.lidTo, g.lid + L) : Math.max(g.lidTo, g.lid - L);
    if (g.stage === "count") { const was = Math.floor(g.count / STEP); g.count += dt; if (Math.floor(g.count / STEP) > was) g.events.push("tick"); if (g.count >= COUNT) eyes(g); }
    if (g.stage === "look") {
      const k = calm ? 1 : 1 - Math.exp(-dt * 7), az = g.az; g.az += (g.to.az - g.az) * k; g.el += (g.to.el - g.el) * k; g.zoom += (g.to.zoom - g.zoom) * k;
      if (Math.abs(g.to.az - g.az) < .02) g.az = g.to.az; if (Math.abs(g.to.zoom - g.zoom) < .002) g.zoom = g.to.zoom; if (Math.abs(g.to.el - g.el) < .02) g.el = g.to.el; g.speed = calm || !dt ? 0 : (g.az - az) / dt;
      if (g.aim) { g.aim.t += dt; if (g.aim.t >= (calm ? .7 : E.WHOLE + .05)) settle(g); }
    } else g.speed = 0;
    if (g.shot) { g.shot.t += dt; const k = calm ? 1 : 1 - Math.exp(-dt * 6); g.shot.turn += (g.shot.to - g.shot.turn) * k; }
  }
  /* does anything on the picture move by itself? */
  const moving = (g) => g.lid !== g.lidTo || g.stage === "count" || !!g.aim || g.az !== g.to.az || g.el !== g.to.el || g.zoom !== g.to.zoom || !!g.shot && (Math.abs(g.shot.turn - g.shot.to) > .003);

  function goal(g) {
    if (g.stage === "lid" || g.stage === "press") return g.night === 1 ? "Hide-and-seek. You count" : `Evening ${g.night}. You count again`; if (g.stage === "count") return "Your eyes are shut";
    if (g.stage === "supper") return "Everybody is found. Supper"; if (g.stage === "close") return g.shot.kind === "mud" && g.wipe < 1 ? "Nobody at all" : `Found: ${FOLK[g.found[g.found.length - 1]].name}`; return `Find your friends: ${g.found.length}\u00a0of\u00a04`;
  }
  function note(g) {
    if (g.say) return g.say;
    if (g.stage === "lid") return "On the hottest evening of the year the village of Kettle Ford plays with a guest from very far away. You are the guest. You see warmth, and nothing else. Four friends want to hide.";
    if (g.stage === "press") return "Press a window. The red marks go out one by one while four friends run into the forest."; if (g.stage === "count") return ["Feet, running. A branch.", "Somebody whispers “not there, that is mine”.", "A splash. A kettle.", "Quiet. Then somebody sneezes."][burning(g)];
    if (g.stage === "close") { const f = FOLK[g.found[g.found.length - 1]]; if (g.shot.kind === "mud" && g.wipe < 1) return g.wipe === 0 ? "Blue leaves. “Quite right,” says a voice from in front of you, “there is nobody here.” It accepts a wet cloth." : g.wipe < .5 ? "A forehead, coming up out of nothing." : "An ear. One eye, very pleased with itself."; return f.found; }
    if (g.stage === "supper") return `Four faces, four mugs, one kettle. You called ${g.calls} times for four friends.${g.calls === 4 ? " Not one leaf was accused." : ""} Last one found: ${FOLK[g.found[3]].name}, who starts the washing up.`;
    if (g.view === "wrist") return "One window for each friend. The more marks, the warmer. Press one to ask about it."; if (g.aim) return "Four bars close on it."; const id = target(g); if (id) return FOLK[id] ? FOLK[id].seen : OTHERS[id].seen;
    const best = left(g).map((f) => [marks(g, f), f]).sort((a, b) => b[0] - a[0])[0]; return !g.found.length && !g.calls ? "The forest has no warmth, so it is blue. Turn, and watch the four windows: more marks, warmer." : `${WORDS[best[0]]}, says the window of ${FOLK[best[1]].name}.`;
  }
  /* what the big button does now */
  function offer(g) {
    switch (g.stage) { case "lid": return { act: "lid", label: "Open the lid" }; case "press": return { act: "press", label: "Start the count" }; case "count": return { act: "eyes", label: "Look now" };
      case "close": return g.shot.kind === "mud" && g.wipe < 1 ? { act: "wipe", label: "Offer the wet cloth" } : left(g).length ? { act: "on", label: "Look for the others" } : { act: "on", label: "Go to supper" }; case "supper": return { act: "again", label: "Another evening" };
      default: return g.view === "wrist" ? { act: "back", label: "Look up again" } : { act: "point", label: g.aim ? "Pointing" : "Point here" }; }
  }
  const api = { ORDER, MARKS, STEP, COUNT, LID, NEAR, WORDS, FOLK, OTHERS, TURN, hide, fresh, left, away, marks, burning, target, lid, press, eyes, turn, closer, point, wipe, on, ask, see, tick, moving, goal, note, offer };
  if (typeof module === "object") module.exports = api; else root.ROUND = api;
})(typeof window === "object" ? window : globalThis);
