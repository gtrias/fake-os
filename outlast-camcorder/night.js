"use strict";
/* The rules of the night, without a page: where the camera looks, who can be seen, what the battery still holds.
   Angles in degrees from the stool in the hide: az to the right, el up. Times in seconds. */
(function (root) {
  const CELL = 40, SPARES = 2, CELLS = 3, HOLD = 4;              /* a battery lasts 40 s of night view; four quiet seconds are a shot */
  const EDGE = { left: -75, right: 75, top: 27, bottom: -31 }, NEAR = 1 / 5;   /* the zoom goes from 50 to 10 degrees */
  const ORDER = ["owl", "hedgehog", "deer", "glow", "otters"];
  /* az, el and size of each; zoom: how far in the camera must be */
  const LIVES = {
    owl: { az: -28.7, el: 11.35, size: 1.3, zoom: .5, name: "Barn owl", clue: "In the loft of the mill. She looks out for a while before she flies.", after: "The barn owl. Her fourth summer up there.", sound: "A long hiss, high up" },
    hedgehog: { az: -49, el: -15.8, size: 2, zoom: .3, name: "Hedgehog", clue: "I put out a white bowl of water by the path. At six it is always empty.", after: "The hedgehog. So it was you.", sound: "Snuffling, and a clink of enamel, low down" },
    deer: { az: 41, el: -3.2, size: 1.8, zoom: .6, name: "Roe deer", clue: "On the far bank, when the moon comes out. I have only ever seen her ears.", after: "The roe deer. All of her, this time.", sound: "One soft step in water, a long way off" },
    glow: { az: 58.5, el: -7.5, size: 4, zoom: .2, name: "Glow-worms", clue: "Past the big tree there are small lights. When I bring my torch, they are gone.", after: "Glow-worms, eleven. You need the dark to count them.", sound: "Nothing at all from the bank past the big tree" },
    otters: { az: 20.6, el: -11.6, size: 4.5, zoom: .2, name: "Knock, knock", clue: "Something knocks at my old punt. Eleven years now. I shine a light, and nobody is there.", after: "An otter and her two cubs, jumping off my punt.", sound: "Knock, knock. Wood on wood, close to the water" }
  };
  const GLOWS = [[54.9, -6.3], [56.1, -8.2], [57.0, -5.6], [57.7, -9.6], [58.4, -7.1], [59.2, -8.7], [59.8, -5.9], [60.6, -7.6], [61.4, -9.9], [62.1, -6.6], [63.1, -8.3]];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function fresh() {
    return { up: false, lamp: false, rec: 0, night: 1, cell: 1, spare: SPARES, az: -14, el: 2, zoom: 0, to: { az: -14, el: 2, zoom: 0 }, wide: 50, ratio: .625, frame: [.12, .16],
      still: 0, blur: 0, curl: 1, adapt: 1, trust: 0, aboard: 0, empty: 0, knock: 5, heard: null, told: null, found: {}, hold: 0, on: null, over: false, events: [] };
  }
  const width = (g) => g.wide * Math.pow(NEAR, g.zoom), height = (g) => width(g) * g.ratio;
  /* the moon comes and goes behind the clouds, every 28 s */
  const moon = (g) => clamp(.62 + .7 * Math.sin((g.rec + 3) * 2 * Math.PI / 28), .12, 1);
  const flat = (g) => g.cell <= 0 && g.spare <= 0;
  const left = (g) => ORDER.filter((id) => !g.found[id]);

  function fence(g, p) {
    p.zoom = clamp(p.zoom, 0, 1); const w = g.wide * Math.pow(NEAR, p.zoom), h = w * g.ratio;
    p.az = clamp(p.az, EDGE.left + w / 2, EDGE.right - w / 2); p.el = clamp(p.el, EDGE.bottom + h / 2, EDGE.top - h / 2); return p;
  }
  function turn(g, daz, del) { if (!g.up) return; g.to.az += daz; g.to.el += del; fence(g, g.to); }
  function zoom(g, d) { if (!g.up) return; g.to.zoom += d; fence(g, g.to); }
  function aim(g, id) { if (!g.up) return; const l = LIVES[id], room = 2 * Math.min(EDGE.right - Math.abs(l.az), (EDGE.top - l.el) / g.ratio, (l.el - EDGE.bottom) / g.ratio); g.to.zoom = Math.max(g.to.zoom, Math.log(room / g.wide) / Math.log(NEAR)); g.to.az = l.az; g.to.el = l.el; fence(g, g.to); }

  function inside(g, id, more = 1) {
    const l = LIVES[id], w = width(g), h = height(g); return Math.abs(l.az - g.az) <= Math.max(w * g.frame[0] / 2, l.size * .55) * more && Math.abs(l.el - g.el) <= Math.max(h * g.frame[1] / 2, l.size * .5) * more;
  }
  function inView(g, id) { const l = LIVES[id]; return Math.abs(l.az - g.az) < width(g) / 2 && Math.abs(l.el - g.el) < height(g) / 2; }
  const framed = (g) => { const hit = ORDER.filter((id) => inside(g, id)); return hit.find((id) => !g.found[id]) || hit[0] || null; };

  /* what the camera sees now: who, whether it counts, and what to say about it */
  function look(g) {
    const id = framed(g), l = id && LIVES[id], near = id && g.zoom >= l.zoom - .02, quiet = g.still > .5;
    if (!id) {
      const seen = ORDER.find((k) => !g.found[k] && inView(g, k) && (k === "deer" ? !g.lamp && moon(g) > .55 : k === "glow" ? !g.lamp && g.adapt > .6 : k === "otters" ? false : g.lamp));
      if (seen) return { id: null, say: { owl: "Something pale stands in the loft window. Bring it into the frame.", hedgehog: "A white bowl by the path, and somebody beside it. Bring them into the frame.", deer: "A dark shape on the far bank. Bring it into the frame.", glow: "Small lights in the grass past the big tree. Zoom in and bring them into the frame." }[seen] };
      return { id: null, say: g.lamp ? "Nobody in the frame. Listen, or look around." : "Moonlight, and not much of it. Turn the night view on, or listen." };
    }
    if (g.found[id]) return { id, say: l.after };
    if (id === "owl") {
      if (!g.lamp) return { id, say: "The loft window of the mill, all black. It needs the night view." };
      if (!near) return { id, say: "Something pale in the window. Zoom in." };
      if (!quiet) return { id, say: "Hold still." };
      return { id, film: true, say: "Filming. She is looking straight at you." };
    }
    if (id === "hedgehog") {
      if (!g.lamp) return { id, say: g.curl > .3 ? "It is too dark down there to see who has the bowl." : "You hear him drink. It is too dark to film him: night view." };
      if (!near) return { id, say: "A white bowl, and a ball of needles beside it. Zoom in." };
      if (g.curl > .3) return { id, say: "He heard the camera move and rolled up. Do not touch anything for a moment." };
      return { id, film: quiet, say: "Filming. He drinks as if he had walked all day." };
    }
    if (id === "deer") {
      if (g.lamp) return { id, say: "Your lamp lights the mist on the far bank, and nothing behind it. Night view off." };
      if (moon(g) < .45) return { id, say: "The moon has gone behind a cloud, and the far bank with it. Wait." };
      if (!near) return { id, say: "Somebody stands at the edge of the water. Zoom in, a long way." };
      if (!quiet) return { id, say: "Hold still." };
      return { id, film: true, say: "Filming. She drinks, and looks up, and drinks." };
    }
    if (id === "glow") {
      if (g.lamp) return { id, say: "Grass, and more grass. Whatever shines here is weaker than your lamp." };
      if (!near) return { id, say: "Small lights in the grass. Zoom in a little." };
      if (g.adapt < .75) return { id, say: "The camera is getting used to the dark. Wait." };
      return { id, film: quiet, say: "Filming. Eleven small lamps, and yours is off." };
    }
    if (g.aboard > 0) {
      if (!g.lamp) return { id, say: "Feet on planks. They are in the punt. Night view, now!" };
      if (!near) return { id, say: "There they are! Zoom in a little." };
      return { id, film: quiet, say: "Filming. They looked at the light, and went on playing." };
    }
    if (g.lamp) return { id, say: g.empty > 0 ? "Rings in the water, and the punt still rocks. Nobody there. The light came too soon." : "An empty punt. Wren always shone a light here, too. Turn the night view off." };
    if (!quiet) return { id, say: "The old punt. Hold still, in the dark, and listen." };
    return { id, say: ["The old punt, in the dark. Stay like this and listen.", "Knock. Something bumped the post. Stay in the dark.", "Knock, knock. Closer. Not yet."][Math.min(2, Math.floor(g.trust))] };
  }

  function where(g, id) {
    const d = LIVES[id].az - g.az; if (inside(g, id, 1.2)) return "right in front of you"; const far = Math.abs(d) > 45 ? "far to the " : Math.abs(d) > 12 ? "to the " : "a little to the ";
    return Math.abs(d) < 4 ? (LIVES[id].el > g.el ? "above the frame" : "below the frame") : far + (d < 0 ? "left" : "right");
  }
  /* the first question says what is heard; the second one turns the camera there */
  function listen(g) {
    if (!g.up || g.over) return null; const id = left(g)[0]; if (!id) return null;
    if (g.told === id && !inside(g, id)) { aim(g, id); return { id, turned: true, say: "You turn to the sound." }; }
    g.told = id; return { id, turned: false, say: LIVES[id].sound + ", " + where(g, id) + "." };
  }

  function lamp(g, on = !g.lamp) {
    if (!g.up) return false; if (on && g.cell <= 0) return false; if (on === g.lamp) return true; g.lamp = on; if (on) { g.adapt = 0; if (g.aboard <= 0 && inView(g, "otters")) { g.empty = 5; g.trust = 0; } } g.events.push(on ? "on" : "off"); return true;
  }
  function battery(g) { if (!g.up || g.spare <= 0 || g.cell > .97) return false; g.spare--; g.cell = 1; g.events.push("battery"); return true; }
  function tomorrow(g) { if (!flat(g)) return false; g.night++; g.cell = 1; g.spare = SPARES; g.lamp = false; g.trust = g.aboard = 0; return true; }
  function raise(g, up = !g.up) { if (g.up === up) return; g.up = up; if (!up) { g.lamp = false; g.hold = 0; g.trust = 0; g.aboard = 0; Object.assign(g.to, { az: g.az, el: g.el, zoom: g.zoom }); } g.still = 0; }

  function tick(g, dt) {
    if (!g.up || g.over) return; g.rec += dt;
    const w = width(g), k = 1 - Math.exp(-dt * 9), was = [g.az, g.el, g.zoom];
    /* a frame that is nearly right settles on the animal by itself, as a stabiliser does */
    const near = framed(g); if (near && !g.found[near] && g.still > .25) { const l = LIVES[near], s = 1 - Math.exp(-dt * 1.2); g.to.az += (l.az - g.to.az) * s; g.to.el += (l.el - g.to.el) * s; fence(g, g.to); }
    g.az += (g.to.az - g.az) * k; g.el += (g.to.el - g.el) * k; g.zoom += (g.to.zoom - g.zoom) * k; fence(g, g);
    const speed = Math.hypot(g.az - was[0], g.el - was[1]) / w / dt + Math.abs(g.zoom - was[2]) / dt * .8; g.still = speed > .05 ? 0 : g.still + dt; g.blur += ((speed > .12 ? Math.min(1, speed) : 0) - g.blur) * (1 - Math.exp(-dt * (speed > .12 ? 8 : 3)));

    if (g.lamp) { g.cell = Math.max(0, g.cell - dt / CELL); if (!g.cell) { g.lamp = false; g.events.push("flat"); } }
    g.adapt = g.lamp ? 0 : Math.min(1, g.adapt + dt / 3);
    if (inView(g, "hedgehog") && speed > .1) g.curl = 1; else if (g.still > 2.5) g.curl = Math.max(0, g.curl - dt / 1.6);

    g.empty = Math.max(0, g.empty - dt);
    if (g.aboard > 0) { g.aboard -= inView(g, "otters") ? dt * (g.lamp ? .5 : 1) : dt * 6; if (g.aboard <= 0) { g.aboard = g.trust = 0; g.events.push("splash"); } }
    else if (!g.lamp && inside(g, "otters") && g.still > .5 && !g.found.otters) { const t = Math.floor(g.trust); g.trust += dt / 3; if (Math.floor(g.trust) > t) g.events.push("knock"); if (g.trust >= 3) g.aboard = 14; }
    else if (g.trust > 0) g.trust = Math.max(0, g.trust - dt);
    else if (!g.found.otters && (g.knock -= dt) <= 0) { g.knock = 17; g.events.push("knock"); }

    const v = look(g); if (v.id !== g.on) { g.on = v.id; g.hold = 0; }
    if (v.film) { g.hold = Math.min(1, g.hold + dt / HOLD); if (g.hold >= 1) { g.found[v.id] = { at: g.rec, night: g.night }; g.hold = 0; g.told = null; g.events.push("found:" + v.id); if (!left(g).length) g.over = true; } }
    else g.hold = Math.max(0, g.hold - dt / 2);
  }

  const goal = (g) => { const n = ORDER.length - left(g).length; return n === ORDER.length ? "Everybody is on the tape" : `Film who lives in the water meadow: ${n}\u00a0of\u00a0${ORDER.length}`; };
  /* what the big button does now */
  function offer(g) {
    if (g.over) return { act: "tape", label: "Watch the tape with Wren" }; if (!g.up) return { act: "raise", label: g.rec ? "Raise the camera" : "Raise the camera and record" };
    if (flat(g)) return { act: "tomorrow", label: "Come back tomorrow night" }; if (g.cell <= 0) return { act: "battery", label: "Change the battery" };
    return g.lamp ? { act: "lamp", label: "Night view off" } : { act: "lamp", label: "Night view on" };
  }
  /* which picture of an animal is shown: [from, to, how far], or null when nobody is there */
  function poses(g, calm) {
    const t = g.rec, seq = (list, each) => { const i = Math.floor(t / each), k = (t / each - i) * each, n = list.length; return [list[(i + n - 1) % n], list[i % n], calm ? 1 : Math.min(1, k / .16)]; };
    const p = { owl: g.found.owl ? seq([1, 0, 0, 2], 3.1) : seq([1, 1, 2, 1, 4, 3, 1, 5], 1.7) };
    p.hedgehog = g.curl > .85 ? [0, 0, 1] : g.curl > .3 ? [0, 1, (.85 - g.curl) / .55] : g.curl > 0 ? [1, 2, 1 - g.curl / .3] : seq([3, 4, 3, 4, 3, 5, 2, 3], .55);
    const m = moon(g); p.deer = m > .3 ? [...seq([1, 0, 2, 3, 4, 3, 4, 2, 5, 1], 1.5), clamp((m - .3) / .2, 0, 1)] : null;
    p.punt = g.aboard > 0 && g.lamp || g.found.otters && t - g.found.otters.at < 12 ? seq([2, 5, 2, 3, 4, 2], 1.3) : g.empty > 0 || g.trust > 1 ? seq([0, 1], .9) : null; return p;
  }

  const api = { CELL, SPARES, CELLS, HOLD, EDGE, NEAR, ORDER, LIVES, GLOWS, fresh, width, height, moon, flat, left, turn, zoom, aim, inside, inView, look, listen, lamp, battery, tomorrow, raise, tick, goal, offer, poses, fence };
  if (typeof module === "object") module.exports = api; else root.NIGHT = api;
})(typeof window === "object" ? window : globalThis);
