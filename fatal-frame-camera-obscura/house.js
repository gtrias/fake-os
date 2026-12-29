"use strict";
/* The house of LATENT: four rooms, eight lights, two cameras, and what comes next. No DOM, so test.js can walk through it alone.
   Angles in degrees: az to the right, el up, seen from the middle of a room. */
(function () {
  const ROOMS = [
    { id: "kitchen", name: "Kitchen", to: "Go to the kitchen", start: 26 },
    { id: "hall", name: "Hall", to: "Go to the hall", start: -34 },
    { id: "parlour", name: "Parlour", to: "Go to the parlour", start: 14 },
    { id: "toproom", name: "Top room", to: "Go up to the top room", start: -48 },
  ];

  /* size: half of the drawing's width, in degrees */
  const LIGHTS = [
    { id: "kettle", cam: "a", room: "kitchen", az: -24, el: -5, size: 6, title: "The kettle", says: "“Win’s kettle! It whistled half a tone flat. She blamed the lodgers, for asking for tea in such low voices.”" },
    { id: "umbrella", cam: "a", room: "hall", az: 3, el: -3, size: 8, title: "The umbrella", says: "“She opened it indoors to show Mr Abbot that nothing would happen. Nothing did. He moved out all the same.”" },
    { id: "horn", cam: "a", room: "parlour", az: -44, el: -4, size: 8, title: "The gramophone", says: "“We owned one record. In the end it was mostly scratches, and Win sang the parts that were missing.”" },
    { id: "bottle", cam: "a", room: "parlour", az: 8, el: -4, size: 7, title: "The ship in the bottle", says: "“Eleven winters she worked on that. The day she finished, she began to worry about how it would get out.”" },
    { id: "camera", cam: "a", room: "toproom", az: 7, el: -11, size: 7, title: "Another camera", says: "“That one is Win’s. She bought it the same day as I bought mine. She kept it in the window seat, up there.”" },
    { id: "glasses", cam: "b", room: "parlour", az: 27, el: -8, size: 7, title: "The spectacles", says: "“I fell asleep over the accounts every Sunday. In the morning my glasses lay folded on the book. I always thought I did that myself.”" },
    { id: "broom", cam: "b", room: "kitchen", az: 60, el: -4, size: 7, title: "The broom", says: "“I used to dance with that broom, when I was sure that nobody was in. Well. Somebody was in.”" },
    { id: "lamp", cam: "b", room: "hall", az: -45, el: -2, size: 6, title: "The lamp in the window", says: "“When she worked the late ferry I put a lamp there, so that she never came home to a dark house. I never told her it was me. Forty years. She knew.”" },
  ];
  const CAMERAS = { a: { name: "Hester’s camera", of: "Win" }, b: { name: "Win’s camera", of: "Hester" } };
  const INTRO = "Hester Loam, 78, kept this boarding house with her sister Win. It is sold now, and small things have gone from her memory. Her old camera can see what the rooms still hold.";

  const fresh = () => ({ cam: "a", both: false, room: "kitchen", up: false, kept: [], print: null, free: false });
  const room = (id) => ROOMS.find((r) => r.id === id);
  const byId = (id) => LIGHTS.find((l) => l.id === id);
  const left = (g, cam = g.cam) => LIGHTS.filter((l) => l.cam === cam && (g.free || !g.kept.includes(l.id)));
  /* The lights that this camera can still find here; the nearest one leads. */
  const here = (g) => left(g).filter((l) => l.room === g.room && l.id !== g.last);
  const nearest = (g, az) => here(g).sort((a, b) => Math.abs(a.az - az) - Math.abs(b.az - az))[0] ?? null;
  function next(g) { /* the room to go to: the first one after this with a light for this camera */
    const at = ROOMS.findIndex((r) => r.id === g.room), order = g.cam === "b" ? ["parlour", "kitchen", "hall"] : [1, 2, 3].map((k) => ROOMS[(at + k) % 4].id); /* with Win's camera the lamp in the hall comes last */
    for (const id of order) if (id !== g.room && left(g).some((l) => l.room === id)) return room(id);
    return null;
  }
  const other = (g) => g.cam === "a" ? "b" : "a";
  const seat = (g) => !g.both && !left(g, "a").length;

  /* What the big button does now. */
  function action(g) {
    if (g.print) return { do: "keep", label: g.print.again ? "Back to the room" : "Keep it for Hester" };
    if (seat(g)) return g.room === "toproom" ? { do: "seat", label: "Open the window seat" } : { do: "go", room: "toproom", label: room("toproom").to };
    if (here(g).length) return g.up ? { do: "expose", label: "Take the picture" } : { do: "raise", label: "Raise the camera" };
    const r = next(g); if (r) return { do: "go", room: r.id, label: r.to };
    const o = other(g); if (g.both && left(g, o).length) return { do: "swap", label: `Take ${CAMERAS[o].name}` };
    return g.up ? { do: "expose", label: "Take the picture" } : { do: "raise", label: "Raise the camera" };
  }
  function goal(g) {
    if (g.print) return g.print.title;
    if (g.free) return "The house is yours until Friday";
    if (seat(g)) return "Look in the window seat";
    const n = here(g).length, name = room(g.room).name.toLowerCase();
    if (n) return g.cam === "a" ? (n > 1 ? `Find two lights in the ${name}` : g.room === "parlour" ? "Find the other light in the parlour" : `Find the light in the ${name}`) : `Look at the ${name} with Win’s camera`;
    return next(g) ? "There is more in the other rooms" : "There is more in the other camera";
  }

  /* Each of these changes the game and returns what is said, or null. */
  function raise(g) { g.up = true; return here(g).length ? "Turn until the light is in the ring, and keep it there. Drag the picture, or use the arrow keys." : "The room is quiet. This camera has seen all of it."; }
  function lower(g) { g.up = false; return "The camera is down. The lamp still knows the way."; }
  function go(g, id) { g.room = id; g.up = false; g.print = null; g.last = null; const n = here(g).length; return n ? (g.free ? `The ${room(id).name.toLowerCase()}. The light is back.` : n > 1 ? "The lamp glows. Something in here is not finished. Two things, in fact." : "The lamp glows. This room remembers something too.") : `The ${room(id).name.toLowerCase()} is quiet.`; }
  /* light: the one in the ring, or null; charge 0 to 1 */
  function expose(g, light, charge) {
    if (!light) return { ok: false, say: here(g).length ? "Only the empty room came out. Follow the lamp." : "Only the empty room came out." };
    if (charge < 1) return { ok: false, say: "A blur. It was still moving. Wait until all twelve beads are lit and the ring turns gold." };
    g.print = { id: light.id, title: light.title, again: g.kept.includes(light.id) }; return { ok: true, say: light.says };
  }
  function keep(g) {
    const p = g.print; g.print = null; if (p.review) return null; g.last = g.free ? p.id : null;
    if (!g.kept.includes(p.id)) g.kept.push(p.id);
    if (!g.free && g.kept.length === LIGHTS.length) { g.free = true; g.up = false; return "“Eight,” says Hester. “Put the lamp on top.” She looks at it for a long time. All the lights are back now, for both cameras. Stay as long as you like."; }
    if (seat(g)) return "“Would you look?” says Hester. “The seat lifts up.”";
    const n = here(g).length; if (n) return "Hester puts it on the table, the right way up. There is another light in this room."; g.up = false; return `Hester puts it on the table, the right way up. ${LIGHTS.filter((l) => l.cam === g.cam).length - g.kept.filter((k) => byId(k).cam === g.cam).length} more.`;
  }
  function openSeat(g) { g.both = true; g.cam = "b"; g.up = false; return "Win’s camera, wrapped in a tea towel. “Mine only ever saw Win,” says Hester, “because I stood behind it. So what did hers see?”"; }
  function swap(g) { if (!g.both || g.print) return null; g.cam = other(g); g.last = null; return `${CAMERAS[g.cam].name}. It remembers ${CAMERAS[g.cam].of}.`; }

  /* seen: { az, charge, inside } of the camera */
  function hint(g, seen) {
    const a = action(g); if (a.do === "keep") return "That is one memory. Keep it, and go on."; if (a.do === "seat") return "The window seat is a box with a lid. Press the button to open it."; if (a.do === "swap") return `This camera has seen everything. ${a.label}.`; if (a.do === "go") return `Nothing more here for this camera. ${a.label}.`;
    const l = nearest(g, seen.az); if (!l) return "Another room, or the other camera, will have more."; const d = l.az - seen.az, way = d < 0 ? "left" : "right", key = d < 0 ? "←" : "→";
    if (!g.up) return `The light is ${Math.abs(d) > 25 ? "to the " + way : "in front of you"}. Raise the camera, then turn with the arrow keys or drag the picture.`;
    if (seen.charge >= 1) return "The ring is gold. Take the picture now."; if (seen.inside) return "Keep it in the ring until all twelve beads are lit.";
    return Math.abs(d) > 10 ? `Turn ${way}: ${key}, or drag, or press on the picture where you want to look.` : "Let go now: the camera settles on it by itself.";
  }

  const HOUSE = { ROOMS, LIGHTS, CAMERAS, INTRO, fresh, room, byId, left, here, nearest, next, seat, action, goal, raise, lower, go, expose, keep, openSeat, swap, hint };
  if (typeof module === "object") module.exports = HOUSE; else window.HOUSE = HOUSE;
})();
