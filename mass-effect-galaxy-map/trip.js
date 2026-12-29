"use strict";
/* The trip: places, texts and rules. No drawing and no page here.
   Every name and text is the tribute's own. The numbers of a world (year, gravity,
   temperature) are worked out from its star, mass, size and orbit, never typed in:
   year² = a³ / mass of the star, gravity = mass / radius², and the temperature of a
   body that gives back all the light it takes in. */
(function () {
  const TANK = 10, START = 7, SKIM = 3;

  /* Suns seen from far away: the colour tells the temperature, and the temperature a lot more. */
  const KINDS = {
    orange: "orange sun", yellow: "yellow sun", red: "red dwarf", giant: "red giant", blue: "blue-white sun",
    pulsar: "pulsar", white: "white dwarf",
  };

  /* Places on the plane of the galaxy, whose bright disc has a radius of about 1.75. */
  const CLUSTERS = [
    { id: "ropewalk", name: "Ropewalk", at: [-.86, -.4], sky: "violet", note: "Home waters. The violet is hydrogen glowing red and dust scattering blue, one behind the other." },
    { id: "verdigris", name: "Verdigris", at: [.27, -.66], sky: "green", note: "The green is oxygen that lost two electrons. It needs a very thin gas and a very hot star." },
    { id: "orchard", name: "Red Orchard", at: [.86, -1.2], sky: "red", note: "Hydrogen, lit by hot young stars. The older suns only happen to be passing through." },
    { id: "ladder", name: "Quiet Ladder", at: [.82, -.45], sky: "blue", note: "Nothing glows here. Dust throws back the light of its stars, and blue comes back best." },
    { id: "salt", name: "Salt Road", at: [1.4, -.12], sky: "gold", note: "The far side of the chart. Dust hides most of it; what gets through looks redder than it is." },
  ];

  const SYSTEMS = [
    { id: "hearth", cluster: "ropewalk", name: "Hearth", at: [-.3, .12], star: { kind: "orange", mass: .76, light: .25 }, worlds: [
      { id: "anvil", name: "Anvil", type: "lava", mass: .4, radius: .75, orbit: .11, albedo: .1, locked: true, seed: 3,
        text: "The first thing you see from port, and the last place you would go. One side has faced the sun since before there was anybody to complain about it. The rock there is soft.",
        find: "Old drill holes along the edge of the night, where the ground can be walked on. Somebody tried anyway." },
      { id: "vesper", name: "Port Vesper", type: "station", orbit: .55, seed: 1,
        text: "Home. A wheel of steel and moss with four thousand people, two bakeries and one ship to send out, which is yours. The wheel turns once a minute, and that is enough to stand up straight on the rim.",
        lines: [["Diameter", "1,790 m"], ["One turn", "60 s"], ["Weight on the rim", "1.00 g"], ["Weight at the hub", "none"]] },
      { id: "lowmere", name: "Lowmere", type: "gas", mass: 210, radius: 10.9, orbit: 4.9, albedo: .34, day: "10.4 h", seed: 5, tint: "cream",
        text: "Gas all the way down. The white bands are ammonia ice; the brown ones are the same air, sinking. Nearly all of it is hydrogen, which is what the ship burns." },
    ] },
    { id: "candle", cluster: "ropewalk", name: "Low Candle", at: [.42, -.2], star: { kind: "red", mass: .14, light: .0025 }, worlds: [
      { id: "wick", name: "Wick", type: "rust", mass: .9, radius: 1, orbit: .0524, albedo: .25, warm: 12, locked: true, seed: 8,
        text: "One face always lit, one always dark, and a ring of evening between them where the air is bearable. The sun sits on the horizon like a coal and does nothing else. It is the only light in the sky.",
        find: "A dry lake with ripples in the mud, all from the same wind. No metal, no buoy, no bird." },
      { id: "snuff", name: "Snuff", type: "ice", mass: .3, radius: .74, orbit: .3, albedo: .62, day: "31 h", seed: 9,
        text: "Ice over ice. A red dwarf burns so slowly that this one will still be lit when every yellow sun of today has gone out, and Snuff will still be frozen.",
        find: "Cracks that open and close with the pull of the next world. Under them, something liquid moves." },
    ] },
    { id: "penny", cluster: "verdigris", name: "Old Penny", at: [-.38, .06], star: { kind: "giant", mass: 1.2, light: 900 }, worlds: [
      { id: "tuppence", name: "Tuppence", type: "gas", mass: 320, radius: 13.2, orbit: 5.2, albedo: .1, day: "12 h", seed: 14, tint: "copper",
        text: "It used to be a cold giant in a quiet orbit. Then its sun ran out of hydrogen in the middle and swelled to a hundred times its size. Now the clouds of Tuppence are boiling off and trail behind it." },
      { id: "farthing", name: "Farthing", type: "ocean", mass: .11, radius: .55, orbit: 34, albedo: .3, warm: 36, day: "19 h", seed: 16, buoy: 2,
        text: "The outermost world. For six billion years it was a ball of ice. The swollen sun is thawing it for the first time, and the sea is younger than the harbour at Vesper. It will freeze again when the giant fades.",
        find: "A buoy of the Swallow, floating. It had been set down on solid ice." },
    ] },
    { id: "patina", cluster: "verdigris", name: "Patina", at: [.4, -.22], star: { kind: "red", mass: .18, light: .0042 }, second: { kind: "white", at: 30, light: .02 }, worlds: [
      { id: "verdet", name: "Verdet", type: "green", mass: .3, radius: .77, orbit: .0543, albedo: .28, warm: 14, locked: true, seed: 21,
        text: "Copper salts paint the day side green. The red sun never moves. The other one, a white dwarf the size of a small world, is nine full moons bright and crosses the sky as the year goes round.",
        find: "Green sand, two shadows, light feet: you weigh half here. No sign of the bird." },
      { id: "bloom", name: "Bloom", type: "ice", mass: 1.9, radius: 1.3, orbit: .41, albedo: .5, day: "22 h", seed: 23,
        text: "Frost that never melts, dusted green by its neighbour. When the white dwarf was still a giant it blew its outer layers over this world. Some of the snow is star.",
        find: "Carbon in the old snow, layer on layer. You are reading the last breaths of a sun." },
    ] },
    { id: "medlar", cluster: "orchard", name: "Medlar", at: [-.62, -.04], star: { kind: "blue", mass: 2.1, light: 22 }, worlds: [
      { id: "perry", name: "Perry", type: "gas", mass: 95, radius: 9.6, orbit: 3.1, albedo: .4, day: "10.9 h", seed: 27, tint: "blue",
        text: "Blue because its high air is clean, and clean air scatters blue. A sun this heavy lives fast: about a billion and a half years, and a third of them are gone." },
      { id: "windfall", name: "Windfall", type: "ice", mass: .08, radius: .5, orbit: 14.5, albedo: .55, day: "40 h", seed: 29, buoy: 1,
        text: "The outermost world, small and white. From here the sun is a point you cannot look at. Half a billion years is not long: the craters still have sharp edges.",
        find: "A buoy of the Swallow, half under frost, its lamp still turning." },
    ] },
    { id: "quince", cluster: "orchard", name: "Quince", at: [-.3, .72], star: { kind: "red", mass: .15, light: .003 }, second: { kind: "red", at: 6, light: .004 }, worlds: [
      { id: "pip", name: "Pip", type: "rust", mass: 1.3, radius: 1.09, orbit: .034, albedo: .2, warm: 4, locked: true, seed: 33,
        text: "Two red dwarfs hold hands at six times the distance from Earth to its sun. Pip keeps one face to the nearer. The year is so short that a child of twelve has seen seven hundred.",
        find: "Tin, running down a slope like water. Whatever lands here does not stay in one piece." },
      { id: "peel", name: "Peel", type: "rust", mass: .2, radius: .62, orbit: .21, albedo: .22, day: "27 h", seed: 35,
        text: "A thin, dry skin of a world. The air left long ago: too little weight to hold it, and a young red dwarf throws flares like a bad-tempered cook throws pans.",
        find: "Glass beads in the dust, one layer for each flare. Four thousand layers in the first metre." },
    ] },
    { id: "sorb", cluster: "orchard", name: "Sorb", at: [.2, .62], star: { kind: "yellow", mass: 1.01, light: 1.05 }, worlds: [
      { id: "costard", name: "Costard", type: "ocean", mass: .93, radius: .98, orbit: 1.03, albedo: .3, warm: 30, day: "21 h", seed: 38,
        text: "Sea, cloud, more sea. The air is nitrogen and carbon dioxide, with no free oxygen, so nothing here has learned to live on light. Give it a billion years. Bring a coat.",
        find: "Mats of something soft in the warm shallows. You take a picture and leave them alone." },
      { id: "rind", name: "Rind", type: "desert", mass: .12, radius: .54, orbit: 1.62, albedo: .24, warm: 5, day: "25.1 h", seed: 40,
        text: "Red with rust, dry as a biscuit. There are river beds and no rivers. The valleys all run to the same low plain, where a sea used to be.",
        find: "Round pebbles. Only running water makes them round." },
      { id: "bushel", name: "Bushel", type: "gas", mass: 400, radius: 11.6, orbit: 6.2, albedo: .36, day: "9.7 h", seed: 42, tint: "cream",
        text: "The big one of the family. It keeps the comets away from the others, or sends them in; the books do not agree. Hydrogen for anyone who dips a scoop." },
    ] },
    { id: "metronome", cluster: "ladder", name: "Metronome", at: [-.4, .22], star: { kind: "pulsar", mass: 1.4, light: .001 }, worlds: [
      { id: "tick", name: "Tick", type: "ash", mass: 3.9, radius: 1.45, orbit: .39, albedo: .1, day: "not known", seed: 47,
        text: "Its sun exploded, and Tick was made afterwards from what fell back. The core that stayed behind is heavier than a sun and no wider than a city. It turns twice a second, and you can set a clock by it.",
        find: "Iron, and nothing under it but more iron. The ground hums with the pulse." },
      { id: "tock", name: "Tock", type: "ash", mass: .02, radius: .29, orbit: 2.8, albedo: .2, day: "not known", seed: 49, buoy: 3,
        text: "The outermost world, and hardly one: a heap of cinders in the dark. The light of the dead sun is mostly not light but wind, a thin hard rain of particles. The plates of the ship tick with it.",
        find: "A buoy of the Swallow, in a crater, counting pulses out of habit." },
    ] },
    { id: "landing", cluster: "ladder", name: "Landing", at: [.36, -.26], star: { kind: "orange", mass: .68, light: .16 }, worlds: [
      { id: "banister", name: "Banister", type: "lava", mass: 5.2, radius: 1.6, orbit: .017, albedo: .1, locked: true, seed: 52,
        text: "So close to its sun that a year is over before breakfast tomorrow. The day side is a sea of rock. At night it rains, and the rain is stone.",
        find: "Waves. You watch them for a while from very high up." },
      { id: "newel", name: "Newel", type: "gas", mass: 60, radius: 8.8, orbit: 3.1, albedo: .4, day: "10.7 h", seed: 54, tint: "cream", rings: true,
        text: "Rings of clean ice, a few tens of metres thick and wide enough to drop worlds through. Bright ice is young ice: they were a moon once, not long ago." },
    ] },
    { id: "latch", cluster: "salt", name: "Latch", at: [-.36, .1], star: { kind: "red", mass: .16, light: .0033 }, second: { kind: "yellow", at: 42, light: 1 }, worlds: [
      { id: "hinge", name: "Hinge", type: "teal", mass: 2, radius: 1.29, orbit: .0532, albedo: .3, warm: 22, locked: true, seed: 58, here: true,
        text: "The red sun stands still over a warm, shallow sea. A yellow one, forty-two times farther than Earth is from its own, goes round the sky in a year. It is no more than a bright point, but it is as bright as two hundred full moons.",
        find: "Metal, at the edge of the evening. A long thin wing. She is standing on her feet." },
      { id: "hasp", name: "Hasp", type: "rust", mass: .7, radius: .92, orbit: .17, albedo: .25, day: "9 d", seed: 60,
        text: "Far enough from the red sun to keep a day of its own, and cold for it. The yellow sun rises and sets; people who like proper mornings would call this the better neighbour.",
        find: "Frost flowers, thousands of them, that open towards the yellow light." },
      { id: "keeper", name: "Keeper", type: "gas", mass: 44, radius: 7.6, orbit: 1.4, albedo: .4, day: "13 h", seed: 62, tint: "blue",
        text: "A modest giant, all the family a red dwarf could afford: small suns are born with little dust to share. The hydrogen is as good as anywhere." },
    ] },
    { id: "brine", cluster: "salt", name: "Brine", at: [.4, -.18], star: { kind: "white", mass: .6, light: .001 }, worlds: [
      { id: "crumb", name: "Crumb", type: "ash", mass: .001, radius: .13, orbit: .012, albedo: .12, locked: true, seed: 66,
        text: "What is left of a planet, pulled apart by a dead sun no bigger than Earth. A year takes fifteen hours, and there is less of Crumb after each one. The pieces fall on the star and colour its light with calcium and iron.",
        find: "Half a sea floor, with salt on it. The other half went in last century." },
    ] },
  ];

  /* What the lost probe said. The first note reached home. The other three stayed in her buoys. */
  const NOTES = [
    { from: "Reached Port Vesper", text: "I am down. The sun here is small and red, and it has not moved since I landed." },
    { from: "Buoy on Windfall", text: "There are two suns. Every stone has two shadows: one stays where it is, the other walks around." },
    { from: "Buoy on Farthing", text: "I watch the stars behind the red sun. They came round again after eleven days, so that is my year." },
    { from: "Buoy on Tock", text: "I was built for one g. My springs read one and a fifth. I feel heavy, and rather well." },
  ];

  const cluster = (id) => CLUSTERS.find((c) => c.id === id);
  const system = (id) => SYSTEMS.find((s) => s.id === id);
  const world = (id) => { for (const s of SYSTEMS) { const w = s.worlds.find((x) => x.id === id); if (w) return w; } return undefined; };
  const systemOf = (id) => SYSTEMS.find((s) => s.worlds.some((w) => w.id === id));

  /* Sun and Earth are 1 in all of these; days and kelvin come out. */
  const year = (s, w) => Math.sqrt(w.orbit ** 3 / s.star.mass) * 365.25;
  const gravity = (w) => w.mass / w.radius ** 2;
  const heat = (s, w) => 278.5 * (s.star.light * (1 - w.albedo)) ** .25 / Math.sqrt(w.orbit) + (w.warm || 0);
  const round = (x) => (x >= 100 ? Math.round(x).toLocaleString("en-US") : x >= 10 ? x.toFixed(1) : x.toFixed(2));

  function facts(id) {
    const w = world(id), s = systemOf(id);
    if (w.lines) return w.lines;
    const days = year(s, w), c = Math.round(heat(s, w) - 273);
    return [
      ["Distance from its sun", (w.orbit < .1 ? w.orbit.toFixed(3) : round(w.orbit)) + " AU"],
      ["Year", days < 2 ? (days * 24).toFixed(0) + " hours" : days < 1000 ? days.toFixed(days < 100 ? 1 : 0) + " days" : round(days / 365.25) + " years"],
      ["Day", w.locked ? "as long as the year" : w.day.replace(" h", " hours").replace(" d", " days")],
      [w.type === "gas" ? "Gravity at the clouds" : "Gravity", gravity(w).toFixed(2) + " g"],
      ["Mean temperature", (c < 0 ? "−" + -c : c) + " °C"],
    ];
  }

  function sunLine(s) {
    if (!s.second) return "One " + KINDS[s.star.kind];
    return "A " + KINDS[s.star.kind] + " with a " + KINDS[s.second.kind] + " " + (s.second.at < 10 ? "near by" : "far off");
  }

  /* A jump inside a cluster takes one cell; between clusters, one more for each step of distance. */
  function cost(from, to) {
    if (from === to) return 0;
    const a = cluster(system(from).cluster).at, b = cluster(system(to).cluster).at;
    return 1 + Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) * 1.6);
  }

  const fresh = () => ({ at: "hearth", near: "vesper", fuel: START, spent: 0, jumps: 0, tugs: 0, skimmed: [], surveyed: [], notes: [0], found: false, end: null });

  /* What can be done with a world: skim, survey, or nothing, and why. */
  function work(t, id) {
    const w = world(id);
    if (w.type === "station") return { act: null, why: "Home. Nothing to survey." };
    if (w.type === "gas") return t.skimmed.includes(id) ? { act: null, why: "Scoops cold. One dip a trip." } : t.fuel >= TANK ? { act: null, why: "The tank is full." } : { act: "skim", cells: Math.min(SKIM, TANK - t.fuel) };
    if (t.surveyed.includes(id)) return { act: null, why: "Surveyed." };
    return t.fuel < 1 ? { act: null, why: "A survey needs one cell." } : { act: "survey", cells: -1 };
  }

  function travel(t, id) {
    const c = cost(t.at, id);
    if (!c || c > t.fuel) return false;
    t.fuel -= c; t.spent += c; t.jumps++; t.at = id; t.near = null;
    return true;
  }

  function skim(t, id) {
    if (systemOf(id).id !== t.at || work(t, id).act !== "skim") return false;
    t.fuel = Math.min(TANK, t.fuel + SKIM); t.skimmed.push(id);
    return true;
  }

  function survey(t, id) {
    const w = world(id);
    if (systemOf(id).id !== t.at || work(t, id).act !== "survey") return false;
    t.fuel--; t.spent++; t.surveyed.push(id);
    if (w.buoy && !t.notes.includes(w.buoy)) t.notes.push(w.buoy);
    if (w.here) t.found = true;
    return true;
  }

  /* Adrift: an empty tank and no gas giant here to skim. */
  const adrift = (t) => !t.found && t.fuel < 1 && !system(t.at).worlds.some((w) => work(t, w.id).act);

  /* The tug brings the ship home. What was learned stays. */
  function tug(t) { Object.assign(t, { at: "hearth", near: "vesper", fuel: START, skimmed: [], tugs: t.tugs + 1 }); }

  /* The worlds that agree with the notes heard so far. Used by the test, and by the pilot when asked twice. */
  function agree(notes) {
    return SYSTEMS.flatMap((s) => s.worlds.filter((w) => w.type !== "station" && w.type !== "gas"
      && (!notes.includes(0) || (s.star.kind === "red" && w.locked))
      && (!notes.includes(1) || s.second)
      && (!notes.includes(2) || Math.round(year(s, w)) === 11)
      && (!notes.includes(3) || Math.abs(gravity(w) - 1.2) < .05)).map((w) => w.id));
  }

  window.TRIP = { TANK, START, SKIM, KINDS, CLUSTERS, SYSTEMS, NOTES, cluster, system, world, systemOf, year, gravity, heat, facts, sunLine, cost, fresh, work, travel, skim, survey, adrift, tug, agree };
})();
