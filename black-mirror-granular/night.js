"use strict";
/* The evening: the valley, eight groups of small machine pollinators, one that is not home, and why. No page in here. */
const NIGHT = (() => {
  const GROUPS = 8, BEES = 25;
  /* Evening sun: 285 degrees, west-north-west. A dance gives the way as an angle from the sun, and the length as seconds: 1 s is 100 m. */
  const SUN = 285, METRES = 100;

  /* Metres east and north of the hive house. */
  const PLACES = [
    { id: "orchard", name: "High Orchard", x: -150, y: 250, crop: "cherry" },
    { id: "glass", name: "Tomato House", x: 190, y: 215, crop: "tomato" },
    { id: "meadow", name: "Mill Meadow", x: -255, y: 20, crop: "clover" },
    { id: "hollow", name: "Low Hollow", x: -241, y: 85, crop: "nettle" },
    { id: "barn", name: "Long Barn", x: 60, y: -125, crop: "bean" },
    { id: "wall", name: "Sheep Wall", x: 320, y: 40, crop: "thyme" },
    { id: "yard", name: "Pear Yard", x: 235, y: -95, crop: "pear" },
    { id: "bridge", name: "Toll Bridge", x: -190, y: -90, crop: "willow" },
  ];
  const place = (id) => PLACES.find((p) => p.id === id);
  const turn = (a) => ((a + 180) % 360 + 360) % 360 - 180;
  const dance = (id) => { const p = place(id); return { angle: Math.round(turn(Math.atan2(p.x, p.y) * 180 / Math.PI - SUN)), run: Math.round(Math.hypot(p.x, p.y) / METRES * 10) / 10 }; };
  const words = (d) => `${Math.abs(d.angle)}° ${d.angle < 0 ? "left" : "right"} of the sun, ${d.run.toFixed(1)} s`;

  /* What the map shows at a place with a layer on. An evening may change some of it. */
  const AIR = {
    wind: { orchard: "3 m/s", glass: "2 m/s", meadow: "3 m/s", hollow: "1 m/s", barn: "2 m/s", wall: "3 m/s", yard: "3 m/s", bridge: "2 m/s" },
    bloom: { orchard: "half open", glass: "open", meadow: "open", hollow: "none yet", barn: "open", wall: "open", yard: "open", bridge: "over" },
    cold: { orchard: "9 C", glass: "18 C", meadow: "9 C", hollow: "8 C", barn: "10 C", wall: "8 C", yard: "9 C", bridge: "9 C" },
    light: { orchard: "dusk", glass: "dark", meadow: "dusk", hollow: "dusk", barn: "dark", wall: "dusk", yard: "1 lamp", bridge: "1 lamp" },
  };

  const REASONS = [
    { id: "buds", text: "They wait for flowers that have not opened.", help: "Tell them the work can wait", no: "You tell them that the work can wait. They have no work left to wait for, and they stay." },
    { id: "lamp", text: "A bright lamp makes them think it is still day.", help: "Have the lamp switched off", no: "Somebody goes to switch off the lamp, and finds none that is bright enough to matter." },
    { id: "clock", text: "Their clock is wrong, so they steer wrong by the sun.", help: "Set their clock", no: "You set their clock. It was right already." },
    { id: "wind", text: "They hide from the wind on the way home.", help: "Show them the way along the hedge", no: "You show them the way along the hedge. They know it, and there is no wind to hide from." },
    { id: "cold", text: "Their wings are too cold to fly.", help: "Have a warm brick laid beside them", no: "A warm brick is laid beside them. They are not cold. They thank the brick and stay." },
    { id: "cart", text: "Their flowers were driven away, and they went along.", help: "Ask the driver to wait", no: "You ask every driver in the valley. Nobody has flowers on board that were visited today." },
  ];

  const VOICES = {
    hive: { hz: 226, say: "Wings, talk, somebody dancing. The whole hive.", amp: 1, fast: 1, ripple: 0, gust: 0 },
    sleep: { hz: 118, say: "Slow and soft. All 25 are home.", amp: .45, fast: .35, ripple: 0, gust: 0 },
    buds: { hz: 164, say: "Low and even, wings folded. They sit still and wait.", amp: .3, fast: .25, ripple: 0, gust: 0 },
    lamp: { hz: 262, say: "High and quick, the note of noon. They are at work.", amp: 1.25, fast: 2.6, ripple: .12, gust: 0 },
    clock: { hz: 233, say: "It goes round and round. They look for something that is not there.", amp: 1, fast: 1.6, ripple: .1, gust: .5 },
    wind: { hz: 205, say: "A strained note that comes in gusts. They hold on to something.", amp: .8, fast: 1.2, ripple: .08, gust: 1 },
    cold: { hz: 190, say: "A very fine tremble. They shiver to get warm.", amp: .35, fast: 3, ripple: .4, gust: 0 },
    cart: { hz: 212, say: "Content, a little far, and there are wheels under it.", amp: .7, fast: .8, ripple: .22, gust: .2 },
  };

  /* The parts of a bee that the desk can read. off: how far from the usual, -1 to 1. */
  const PARTS = [
    { id: "wings", name: "Wings", value: "26 C, dry", usual: "26 C, dry", say: "Warm enough to fly." },
    { id: "eyes", name: "Eyes", value: "4 lux", usual: "4 lux", say: "They see dusk, like everybody." },
    { id: "clock", name: "Sun clock", value: "20:40", usual: "20:40", say: "The same time as in the hive." },
    { id: "feelers", name: "Feelers", value: "wind 2 m/s", usual: "wind 2 m/s", say: "Loose, tips up. Quiet air." },
    { id: "baskets", name: "Baskets", value: "0.06 g", usual: "0.06 g", say: "Half a day of pollen on the hind legs." },
    { id: "cell", name: "Cell", value: "64 %", usual: "64 %", say: "Enough for the way home, twice." },
  ];

  const CASES = [
    {
      why: "buds", group: 5, date: "28.04", dance: "orchard", at: "orchard",
      parts: { baskets: { value: "0.00 g", off: -.9, say: "Empty. They have not found one open flower all day." } },
      air: { bloom: { orchard: "all shut" } }, quiet: ["orchard", "hollow"],
      hint: "Look at the baskets of the bee, and at BLOOM on the map.",
      log: [
        ["06:10", "orders", "group 5 to High Orchard, stay until the baskets are full"],
        ["08:30", "season", "late spring: the cherries are nine days behind last year"],
        ["16:45", "orders", "group 5 asks: is it today? no answer sent"],
      ],
      end: "You tell group 5 that the cherries can wait. {time}: they come home with empty baskets, and sleep at once. On Thursday the buds open. They are the first ones there.",
    },
    {
      why: "lamp", group: 2, date: "03.05", dance: "glass", at: "glass",
      parts: { eyes: { value: "900 lux", off: .95, say: "Bright noon, on both sides, at twenty to nine." }, cell: { value: "31 %", off: -.5, say: "They have worked four hours longer than the others." } },
      air: { light: { glass: "900 lux" } },
      hint: "Look at the eyes of the bee, and at LIGHT on the map.",
      log: [
        ["09:15", "season", "late spring: seedlings in the Tomato House are pale"],
        ["16:50", "house", "Tomato House: lamps on for the seedlings, off at seven"],
        ["19:05", "house", "Tomato House: nobody there to say that it is seven"],
      ],
      end: "Mrs Penhallow walks over in her slippers and switches off the lamps. {time}: twenty-five bees see that it is night, and come home a little ashamed.",
    },
    {
      why: "clock", group: 6, date: "09.05", dance: "meadow", at: "hollow",
      parts: { clock: { value: "19:40", off: -.8, say: "One hour behind the hive. In one hour the sun moves 15°." } },
      air: {}, quiet: ["meadow", "hollow"],
      miss: { meadow: "Nobody from group {g} at Mill Meadow, and no trace of a visit. They danced this way, but they did not get there. Is their sun clock right?" },
      hint: "Look at the sun clock of the bee. An hour of sun is 15° on the dance circle, to the right.",
      log: [
        ["05:58", "house", "group 6 back from the workshop, first day out since February"],
        ["06:00", "house", "clocks went forward in March: groups 0 1 2 3 4 5 and 7 told"],
        ["11:20", "season", "Mill Meadow: clover open, nobody on it, strange"],
      ],
      end: "You set the clock of group 6 one hour forward. {time}: the valley turns by 15° and is suddenly where it should be. They come home in a straight line.",
    },
    {
      why: "wind", group: 1, date: "14.05", dance: "barn", at: "barn",
      parts: { feelers: { value: "wind 11 m/s", off: .85, say: "Pressed flat. A gust each time they look round the corner." } },
      air: { wind: { orchard: "11 m/s", glass: "9 m/s", meadow: "10 m/s", hollow: "7 m/s", barn: "calm", wall: "11 m/s", yard: "9 m/s", bridge: "8 m/s" } },
      hint: "Look at the feelers of the bee, and at WIND on the map.",
      log: [
        ["15:30", "wind", "goes round to the north and rises, 11 m/s on open ground"],
        ["17:10", "house", "seven groups called in early along the hedges"],
        ["17:12", "house", "group 1 did not hear it: behind the Long Barn"],
      ],
      end: "You draw them a way along the hedge, low, with three stops. {time}: group 1 comes home on foot for the last ten metres, all twenty-five, very proud.",
    },
    {
      why: "cold", group: 3, date: "19.05", dance: "wall", at: "wall",
      parts: { wings: { value: "4 C, wet", off: -.95, say: "Dew on both pairs. Under 12 C they cannot fly." }, cell: { value: "49 %", off: -.2, say: "A little low. They spend it to keep warm." } },
      air: { cold: { orchard: "7 C", meadow: "6 C", hollow: "5 C", wall: "1 C", yard: "7 C", bridge: "6 C" } },
      hint: "Look at the wings of the bee, and at COLD on the map.",
      log: [
        ["14:00", "season", "late spring: thyme in flower on the Sheep Wall at last"],
        ["19:20", "air", "clear sky, no wind, the ground gets cold fast up there"],
        ["19:45", "air", "white grass along the Sheep Wall, in May"],
      ],
      end: "The shepherd lays a warm brick on the wall and waits with them. {time}: their wings are dry. They fly home over the white grass.",
    },
    {
      why: "cart", group: 7, date: "24.05", dance: "yard", at: "bridge",
      parts: { baskets: { value: "0.11 g", off: .8, say: "Full to the brim: pear, only pear, until a minute ago." } },
      air: { bloom: { yard: "all sold", bridge: "pear, open" } },
      miss: { yard: "Nobody from group {g} at Pear Yard, and no pear trees either. The hive log may say where they went." },
      hint: "Look at the baskets of the bee, and at BLOOM on the map: there are pears where no pears grow.",
      log: [
        ["09:40", "season", "late spring: the potted pears flower four weeks late"],
        ["16:20", "road", "cart with forty pear trees, in flower, leaves Pear Yard"],
        ["18:05", "road", "the cart stops for the night at Toll Bridge"],
      ],
      end: "You ask the driver to wait. He has wondered about the humming. {time}: group 7 leaves the pears at Toll Bridge and comes home along the road.",
    },
  ];

  /* The rest of the log is the same quiet day. */
  const DAY = [
    ["05:40", "house", "first light, air 3 C, hive 34 C, all 200 inside"],
    ["05:52", "house", "doors open; groups 0 to 7 dance and leave"],
    ["06:31", "air", "7 C, still, mist on the mill stream"],
    ["07:15", "bees", "group 0 to the clover, group 4 to the bean rows"],
    ["09:02", "bees", "group 3 finds the first thyme, dances about it twice"],
    ["10:10", "air", "11 C, thin cloud, sun at 128°"],
    ["10:48", "bees", "bee 0417 comes home with a petal and will not say why"],
    ["11:55", "road", "tractor, slow, waits for group 4 to cross"],
    ["12:30", "air", "14 C, warmest hour of the week"],
    ["13:05", "bees", "group 7 shares a pear branch with six real bees"],
    ["13:50", "bees", "a real bumblebee sleeps in box 2; leave her there"],
    ["14:36", "house", "hive 35 C, group 0 fans at the door"],
    ["15:20", "bees", "81,000 flowers visited; last year on this day 130,000"],
    ["16:02", "air", "12 C, sun at 236°"],
    ["17:35", "house", "bench: one wing changed, two feelers straightened"],
    ["18:10", "bees", "first ones come home, baskets first"],
    ["18:40", "house", "evening desk opens, one listener"],
    ["18:41", "house", "every stem is a bee: grey when it is home"],
    ["20:12", "air", "sun down at 285°, west-north-west"],
  ];

  /* When each stem fills, 0 to 1: the groups come home one after the other. */
  const ORDER = [3, 6, 1, 4, 0, 7, 5, 2];

  function evening(number) {
    const C = CASES[(number - 1) % CASES.length];
    const E = { number, C, date: C.date, stage: "group", group: null, bee: 0, part: null, place: null, minutes: 18 * 60 + 40, fill: 0, tries: 0, seen: [], ruled: [], said: "", told: "" };
    const slots = ORDER.filter((g) => g !== C.group);

    E.log = [...DAY, ...C.log].sort((a, b) => a[0].localeCompare(b[0])).map(([at, who, text], i) => ({ no: String(180 + i * 10).padStart(4, "0"), at, who, text }));
    E.time = () => `${Math.floor(E.minutes / 60)}:${String(Math.floor(E.minutes % 60)).padStart(2, "0")}`;
    /* How much of a group is home. The missing one never is, until the end. */
    E.home = (g) => { if (E.stage === "home") return 1; if (g === C.group) return 0; const k = slots.indexOf(g) / slots.length; return Math.max(0, Math.min(1, (E.fill - k * .8) / .2)); };
    E.count = () => { let n = 0; for (let g = 0; g < GROUPS; g++) n += Math.round(E.home(g) * BEES); return n; };
    E.dusk = (share) => { if (E.stage !== "group" || E.fill >= 1) return false; E.fill = Math.min(1, E.fill + share); E.minutes = 18 * 60 + 40 + Math.round(120 * E.fill); return true; };
    E.voice = (g) => (g === C.group && E.stage !== "home" ? VOICES[C.why] : E.home(g) >= 1 ? VOICES.sleep : VOICES.hive);

    E.choose = (g) => {
      if (E.stage !== "group") return false;
      if (E.fill < 1) { E.said = `Too early to say: ${200 - E.count()} bees are still on their way. Wait for dusk.`; return false; }
      if (g !== C.group) { E.said = `Group ${g} is home, all ${BEES}: its stems are grey down to the violet dots. Look for the group whose stems stay open.`; return false; }
      E.group = g; E.stage = "place";
      E.said = `Group ${g}: ${BEES} went out, none came home. They are well, you can hear them. Now look at one of them.`;
      return true;
    };
    /* A bee answers for its group. Before the group is known, it is one that sleeps at home. */
    E.read = (id) => {
      const p = PARTS.find((x) => x.id === id), own = E.group === C.group && E.stage !== "home" ? C.parts[id] : null;
      return { ...p, off: 0, ...own, odd: Boolean(own) };
    };
    E.look = (id) => { E.part = id; const r = E.read(id); if (E.group !== null && !E.seen.includes(id)) E.seen.push(id); return r; };
    E.dance = () => (E.group === null ? null : dance(C.dance));
    E.air = (id, layer) => C.air[layer]?.[id] ?? AIR[layer][id];
    E.go = (id) => {
      if (E.stage !== "place") return false;
      const p = place(id);
      if (id !== C.at) { E.said = (C.miss?.[id] ?? `Nobody from group {g} at ${p.name}: that is ${words(dance(id))}. Their dance says ${words(dance(C.dance))}.`).replace("{g}", C.group); return false; }
      E.place = id; E.stage = "why"; E.minutes += 5;
      E.said = `Here they are: group ${C.group}, all ${BEES}, at ${p.name}. Nobody is hurt. Why do they not come home?`;
      return true;
    };
    E.because = (id) => {
      if (E.stage !== "why") return false;
      const r = REASONS.find((x) => x.id === id);
      E.tries += 1;
      if (id !== C.why) { E.minutes += 20; if (!E.ruled.includes(id)) E.ruled.push(id); E.said = E.told = `${r.no} ${C.hint}`; return false; }
      E.minutes += 12; E.stage = "home"; E.said = C.end.replace("{time}", E.time());
      return true;
    };
    /* What is known, for the card with the question. */
    E.notes = () => {
      const n = [];
      if (E.group !== null) n.push(["Hum", VOICES[C.why].say]);
      if (E.group !== null) n.push(["Dance", words(dance(C.dance))]);
      if (E.place) n.push(["Found", place(E.place).name + (C.at === C.dance ? "" : `, not where they danced`)]);
      const odd = E.seen.map((id) => E.read(id)).filter((r) => r.odd);
      for (const r of odd) n.push([r.name, `${r.value}, usual ${r.usual}`]);
      if (E.seen.length && !odd.length) n.push(["Bee", `${E.seen.length} of ${PARTS.length} parts read, all as usual`]);
      if (!E.seen.length) n.push(["Bee", "no part read yet"]);
      return n;
    };
    /* Pollen of the 25 bees in twelve flights, for the small charts. */
    E.flights = (g, bee) => Array.from({ length: 12 }, (_, i) => {
      const s = Math.sin((g * 131 + bee * 17 + i * 7.3) * 12.9898) * 43758.5453, x = s - Math.floor(s), own = g === E.group ? C.why : "";
      return own === "buds" ? .06 + x * .05 : own === "cart" ? .25 + .06 * i * (0.6 + x * .5) : own === "lamp" ? .55 + x * .4 : .15 + x * .8;
    });
    return E;
  }

  return { GROUPS, BEES, SUN, METRES, PLACES, PARTS, REASONS, VOICES, CASES, place, dance, words, evening };
})();
if (typeof module !== "undefined") module.exports = { NIGHT };
