"use strict";
/* SLACK WATER, the adventure on the television: its places, its things and its parser. No page here.
   Every text is the tribute's own. A reply is a list of pages; a page fits in the band between the
   two rules, four lines of 42 characters (test.js checks it). */
(() => {
const COLS = 42, ROWS = 4;

const wrap = (text, cols = COLS) => text.split("\n").flatMap((para) => {
  const lines = [""];
  for (const word of para.split(" ")) {
    const last = lines.length - 1, next = lines[last] ? lines[last] + " " + word : word;
    if (next.length <= cols) lines[last] = next; else lines.push(word);
  }
  return lines;
});

const START = { room: "landing", turns: 0, lit: false, matches: 0, coat: "bench", clock: "22:48", caseOpen: false, key: false, door: "locked",
  phone: "quiet", wait: 0, off: false, rung: 0, box: "", end: "", it: "" };

/* ---- words ---- */
const VERBS = {
  look: ["look", "l", "look around", "look about", "describe"],
  examine: ["examine", "x", "inspect", "check", "look at", "look behind", "look through", "look out", "study", "watch"],
  read: ["read"],
  search: ["search", "look in", "look inside", "look into", "look under", "feel in", "empty", "rummage"],
  take: ["take", "get", "grab", "pick up", "carry", "fetch", "steal", "lift"],
  drop: ["drop", "put down", "discard"],
  wear: ["wear", "put on", "try on"],
  open: ["open"], close: ["close", "shut"], unlock: ["unlock"], lock: ["lock"],
  light: ["light", "ignite", "kindle", "burn", "strike"],
  on: ["turn on", "switch on"],
  off: ["turn off", "switch off", "put out", "extinguish", "blow out", "douse", "snuff", "unplug", "kill", "stop"],
  ring: ["ring", "toll", "sound", "pull", "chime"],
  answer: ["answer"], call: ["call", "dial", "telephone"],
  say: ["say", "speak", "talk", "tell", "ask", "shout", "reply", "hello", "greet"],
  touch: ["touch", "feel", "tap", "push", "press", "shake", "poke", "turn"],
  hit: ["hit", "break", "smash", "kick", "attack", "punch", "destroy", "throw"],
  knock: ["knock"], sit: ["sit"], sleep: ["sleep", "lie down"], wait: ["wait", "z"], listen: ["listen", "hear"], smell: ["smell", "sniff"],
  drink: ["drink", "eat", "taste"], swim: ["swim", "dive", "jump"], type: ["type", "play"], use: ["use", "operate"], wind: ["wind", "set"],
  go: ["go", "walk", "run", "enter", "leave", "climb", "follow"],
  inventory: ["inventory", "i", "inv", "items"], undo: ["undo", "u", "take back", "oops"], again: ["again", "g", "repeat"],
  help: ["help", "commands", "verbs", "how"], hint: ["hint", "clue", "stuck"], restart: ["restart", "start again", "start over"],
  quit: ["quit", "q", "exit game"], save: ["save", "restore", "load"], about: ["about", "credits", "version"], score: ["score", "turns", "time"],
};
const ALONE = new Set(["look", "wait", "listen", "smell", "inventory", "undo", "again", "help", "hint", "restart", "quit", "save", "about", "score", "sleep", "swim", "say", "knock", "sit"]);
const WAYS = { n: "north", north: "north", s: "south", south: "south", e: "east", east: "east", w: "west", west: "west", in: "in", inside: "in", out: "out", outside: "out", exit: "out", back: "out", up: "up", down: "down" };
const SMALL = new Set(["the", "a", "an", "my", "some", "please", "that", "this", "of", "to", "at", "and", "again", "up", "for", "just", "very", "his", "her", "their", "your"]);
const LINKS = new Set(["with", "using", "on", "onto", "in", "into", "from", "off", "through", "by", "under", "behind"]);
const TIMES = { once: 1, one: 1, twice: 2, two: 2, thrice: 3, three: 3, times: 0, time: 0 };

/* name: [its words, where it is] */
const HALL = (s) => s.room === "waiting", OUT = (s) => s.room === "landing", ROOM = (s) => s.room === "office";
const THINGS = {
  bell: ["bell rope post", OUT], notice: ["notice sign timetable board paper", OUT],
  sea: ["water sea tide fog mist river", OUT], boat: ["boat ferry halcyon engine ship", OUT], box: ["box crate label parcel", (s) => s.box && (s.box === "carried" || OUT(s))],
  hall: ["waiting room building waiting-room", OUT], landing: ["landing jetty pier steps", (s) => OUT(s) || HALL(s)],
  stove: ["stove fire", HALL], bench: ["bench seat", HALL], coat: ["coat jacket", (s) => s.coat !== "bench" || HALL(s)], pocket: ["pocket pockets", (s) => s.coat !== "bench" || HALL(s)],
  matches: ["matches match matchbox", (s) => s.matches > 0], lamp: ["lamp lantern light wick oil flame", HALL], window: ["window sill pane reflection", (s) => HALL(s) || OUT(s)],
  phone: ["telephone phone receiver handset", (s) => HALL(s) || s.box === "carried"], clock: ["clock pendulum case hands", HALL], key: ["key", (s) => s.key || (s.caseOpen && HALL(s))],
  office: ["office", HALL], door: ["door doors keyhole", () => true],
  desk: ["desk table chair", ROOM], tv: ["television tv telly screen set letters game computer keyboard keys button cable", ROOM],
  person: ["person somebody someone figure man woman stranger them they back hands him shoulder", ROOM],
  bulb: ["lamp bulb light", ROOM], mug: ["mug cup tea coffee", ROOM], photos: ["photographs photograph photos photo pictures picture frames frame", ROOM],
  me: ["me myself self you", () => true],
};
const wordsOf = Object.fromEntries(Object.entries(THINGS).map(([id, [names]]) => [id, names.split(" ")]));
const NOUNS = new Set(Object.values(wordsOf).flat());
const VERB_WORDS = Object.values(VERBS).flat();

const prefix = (word, list) => {
  if (word.length < 3) return "";
  const hits = [...list].filter((w) => w.startsWith(word));
  return hits.length ? hits.sort((a, b) => a.length - b.length)[0] : "";
};

/* "turn the lamp off", "exa bel", "light it with a match" -> { verb, things, ways, raw } or { say } */
function parse(line, s) {
  const words = line.toLowerCase().replace(/[^a-z0-9' -]/g, " ").split(/\s+/).filter(Boolean);
  if (!words.length) return { say: "Type what you want to do. HELP says how." };
  if (words.length === 1 && WAYS[words[0]]) return { verb: "go", things: [], way: WAYS[words[0]] };
  let verb = "", rest = [];
  for (let n = Math.min(2, words.length); n && !verb; n--) {
    const head = words.slice(0, n).join(" ");
    verb = Object.keys(VERBS).find((v) => VERBS[v].includes(head)) ?? "";
    if (verb) rest = words.slice(n);
  }
  if (!verb) { const w = prefix(words[0], VERB_WORDS.filter((v) => !v.includes(" "))); if (w) { verb = Object.keys(VERBS).find((v) => VERBS[v].includes(w)); rest = words.slice(1); } }
  const raw = rest.join(" ");
  if (verb === "say") return { verb, things: [], raw };
  // the particle at the end: "turn the lamp off", "put the coat on"
  if (["touch", "take", "look", "go"].includes(verb) || (!verb && words[0] === "put")) {
    const last = words.at(-1), pair = { "turn on": "on", "turn off": "off", "put on": "wear", "put out": "off", "put down": "drop", "pick up": "take" }[`${words[0]} ${last}`];
    if (pair && words.length > 2) { verb = pair; rest = words.slice(1, -1); }
  }
  if (!verb && words[0] === "switch") { const last = words.at(-1); if (last === "on" || last === "off") { verb = last; rest = words.slice(1, -1); } }
  const noVerb = { say: `I don't know the verb "${words[0].slice(0, 24)}". HELP lists the ones I know.`, unknown: words[0] };
  if (!verb && !rest.length) rest = words;
  const things = []; let times = 0, way = "";
  for (const w of rest) {
    if (w === "it") { if (!s.it) return { say: "I don't know what IT is yet." }; things.push(s.it); continue; }
    if (/^\d+$/.test(w)) { times = +w; continue; }
    if (w in TIMES) { times = TIMES[w] || times; continue; }
    if (verb === "go" && WAYS[w]) { way = WAYS[w]; continue; }
    if (SMALL.has(w) || LINKS.has(w) || w === "around") continue;
    const noun = NOUNS.has(w) ? w : prefix(w, NOUNS);
    if (!noun) return !verb ? noVerb : { say: `I don't know the word "${w.slice(0, 24)}".`, unknown: w };
    const all = Object.keys(THINGS).filter((id) => wordsOf[id].includes(noun)), here = all.filter((id) => THINGS[id][1](s));
    const id = here[0] ?? all[0];
    if (things.at(-1) === "hall" && id === "hall") continue; // "waiting room"
    things.push(id);
    if (!here.length) return verb ? { say: MISSING[id] ?? `There is no ${noun} here.` } : { say: `I know what a ${noun} is, but not what you want to do with it.` };
  }
  if (!verb) {
    if (things.length) return { noun: things[0], say: `What do you want to do with the ${NAME[things[0]]}?` };
    return noVerb;
  }
  if (things.includes("office") && things.includes("door")) things.splice(things.indexOf("door"), 1);
  if (things.includes("pocket") && things.includes("coat")) things.splice(things.indexOf("coat"), 1);
  if (verb === "look" && things.length) verb = "examine";
  if (!things.length && !way && !ALONE.has(verb)) return { ask: verb, say: `${verb === "go" ? "Go where? IN, OUT, EAST, WEST?" : `${FULL[verb] ?? verb[0].toUpperCase() + verb.slice(1)} what?`}` };
  return { verb, things, way, times, raw };
}
const FULL = { on: "Turn on", off: "Turn off" };
const NAME = { hall: "waiting room", tv: "television", phone: "telephone", bulb: "lamp", sea: "water", photos: "photographs", office: "office door" };
const MISSING = { boat: "The boat is not in. That is the trouble.", matches: "You have no matches.", key: "There is no key in sight.", lamp: "There is no lamp here." };

/* ---- places ---- */
const DESCRIBE = {
  landing: (s) => s.end ? `The landing. The boat is in.\n\nHer name has been painted over. In its place, in your words:\n\n${s.end}`
    : s.off ? `The end of the landing. Behind you there is one light. The fog is thinner, and a long way out an engine is running, not coming any closer.\n\n${s.box === "steps" ? "A box knocks against the steps." : s.box ? "You are holding the box." : "The bell hangs on its post."}`
    : `The end of the landing. Fog on the water, no wind, no tide. The last boat is late.\n\nA bell hangs on a post, with a notice under it. Behind you is the waiting room, its window ${s.lit ? "lit" : "dark"}.`,
  waiting: (s) => `The waiting room. A cold stove, ${s.coat === "bench" ? "a bench with a coat on it" : "an empty bench"}, a telephone on the wall. An oil lamp ${s.lit ? "burns" : "stands"} in the window.\n\nThe clock ${s.key ? "is going" : "has stopped"}. One door leads out to the landing. The other, east, says OFFICE.`,
  office: () => "The office. A desk with a lamp, a mug, two photographs and a television, which is on.\n\nSomebody is sitting in front of it, with their back to you.",
};

/* ---- what happens ---- */
function act(s, cmd, line) {
  const ev = [], [a, b] = cmd.things, has = (id) => cmd.things.includes(id);
  const done = (say, ...events) => ({ say: [].concat(say), ev: [...ev, ...events] });
  const free = (say) => ({ say: [].concat(say), ev, free: true });
  const go = (room, ...say) => { s.room = room; return done(say, "room"); };
  const lightLamp = () => {
    if (s.lit) return done("It is burning well.");
    if (!s.matches) return done("The lamp is full of oil, but you have nothing to light it with.");
    s.lit = true; s.matches--; s.wait = 0; s.clock = "00:00";
    return done(["The wick takes. The window turns into a mirror, and for a moment the room in it is not this one.", "Somewhere, another light goes out."], "lampout");
  };
  const answer = () => {
    if (s.phone === "ringing") {
      s.phone = "answered";
      return done(["A woman, very calm, over an engine: \"Landing, this is the Halcyon. We have your light.\"", "\"But we have two, and we can't come in on two. Put the other one out.\"", "The line closes. Behind the office door, somebody is typing."], "typing");
    }
    return done(s.phone === "answered" ? "Only the sound of a room, with somebody breathing in it. You hang up." : "No tone. Then your own voice, a little late.");
  };
  const enterOffice = () => {
    if (s.door === "locked") return done(!s.key ? "The office is locked." : s.phone === "answered" ? unlock() : "The key turns, but somebody is holding the handle on the other side.");
    return go("office");
  };
  const unlock = () => { s.door = "open"; return "The key turns without a sound. The typing stops. The door is open."; };
  const openOffice = () => (s.door === "open" ? done("It is open.") : enterOffice());

  switch (cmd.verb) {
    case "look": return { say: [""], ev: ["room"], free: true };
    case "wait": return done(s.off && !s.box ? "The engine waits too." : "Nothing hurries.");
    case "inventory": {
      const have = [s.coat === "worn" && "a damp coat, on you", s.coat === "held" && "a damp coat", s.matches && `${s.matches === 1 ? "one match" : `${s.matches} matches`}`, s.key && "a small key", s.box === "carried" && "a box, warm"].filter(Boolean);
      return free(have.length ? `You have ${have.join("; ")}.` : "You have nothing but the time.");
    }
    case "help": return free(["Type what you want to do: READ NOTICE, GO IN, TAKE COAT, TURN IT OFF. The first letters of a word are enough.", "X looks at a thing closely, L at the place, I at what you have. UNDO takes back a turn. HINT helps."]);
    case "hint": return free(hint(s));
    case "about": return free("SLACK WATER by EBBTIDE. Slack water is the short time between two tides, when nothing moves.");
    case "score": return free(`${s.turns} ${s.turns === 1 ? "turn" : "turns"}. The game keeps no other score.`);
    case "save": return free("There is no need: your place is kept in this browser after each turn.");
    case "quit": return free("You can leave when you like. Your place is kept. RESTART begins again.");
    case "listen": return done(OUT(s) ? (s.off ? "An engine, waiting." : "Nothing. Not even water.") : HALL(s) ? (s.phone === "answered" && s.door === "locked" ? "Typing, behind the office door. It stops when you stop." : s.key ? "The clock, a little too fast." : "The stove ticks, though it is cold.") : "The hum of a television. Two of them, if you listen.");
    case "smell": return done(OUT(s) ? "Salt and cold iron." : "Dust, warm from a screen.");
    case "sleep": return done("Not before the last boat.");
    case "swim": return done("The water looks solid. You stay on the boards.");
    case "sit": return done(ROOM(s) ? "The chair is taken." : "You sit down. The boat is no less late. You get up.");
    case "say": return done(ROOM(s) ? "You speak. The words appear on the television before you have finished." : s.phone === "ringing" ? "The telephone does not stop for that." : "Your voice goes out and does not come back.", ...(ROOM(s) ? ["typing"] : []));
    case "knock": return done(HALL(s) ? "You knock on the office door. From the other side, at once, somebody knocks too." : "Nobody comes.", ...(HALL(s) ? ["knock"] : []));
    case "go": {
      const to = cmd.way || (a === "hall" ? "in" : a === "office" ? "east" : a === "landing" ? "out" : a === "door" ? (OUT(s) ? "in" : ROOM(s) ? "out" : "") : a === "sea" ? "swim" : "");
      if (to === "swim") return done("The water looks solid. You stay on the boards.");
      if (OUT(s)) return to === "north" || to === "in" ? go("waiting") : done(to === "out" || to === "south" ? "One more step and you would be in the water." : "The landing only goes back, to the waiting room: IN.");
      if (HALL(s)) return to === "south" || to === "out" ? go("landing") : to === "east" || to === "in" ? enterOffice() : done(a === "door" ? "Which way: OUT to the landing, or EAST to the office?" : "There are two doors: OUT to the landing and EAST to the office.");
      return to === "west" || to === "out" ? go("waiting") : done("The only door is the one you came in by: OUT.");
    }
    case "take":
      if (a === "matches") return done("You have them.");
      if (a === "coat") { if (s.coat !== "bench") return done("You have it."); s.coat = "held"; return done("You take the coat. One of the pockets is heavy."); }
      if (a === "key") { if (s.key) return done("You have it."); s.key = true; s.clock = "23:40"; return done("You take the key off the pendulum. The clock starts again, in a hurry, until it is right.", "clockrun"); }
      if (a === "box") { if (s.box === "carried") return done("You are holding it."); s.box = "carried"; return done(["It is heavier than it looks, and it is warm.", "The telephone is ringing. Not the one in the waiting room."], "handover"); }
      if (a === "phone") return answer();
      if (a === "lamp") return done(s.lit ? "It should stay in the window. She has to see it." : "It belongs in the window. It only needs lighting.");
      if (a === "photos" || a === "mug") return done("You reach out. In the picture on the screen, a hand reaches out. You leave it.");
      if (a === "notice") return done("It has been nailed up by somebody who meant it.");
      return done(a === "person" ? "You put a hand on the shoulder. You feel it, on yours." : a === "me" ? "You are holding on already." : `The ${NAME[a] ?? a} stays where it is.`, ...(a === "person" ? ["touch"] : []));
    case "drop":
      if (a === "coat" && s.coat !== "bench") { if (!HALL(s)) return done("It would only have to be fetched again. You keep it."); s.coat = "bench"; return done("You put it back as you found it."); }
      if (a === "matches" || a === "key" || a === "box") return done("Better to hold on to it.");
      return done("You are not carrying that.");
    case "wear": if (a !== "coat") return done("That is not something to wear."); if (s.coat === "worn") return done("You have it on."); s.coat = "worn"; return done("It fits. You wish it did not. One of the pockets is heavy.");
    case "search":
      if (a === "coat" || a === "pocket") { if (s.matches || s.lit) return done("The other pocket has a ticket, for tonight."); s.matches = 3; return done("In the heavy pocket there is a box of matches, with three left. You take it."); }
      if (a === "clock") return openClock();
      return look(a);
    case "open":
      if (a === "clock") return openClock();
      if (a === "box") return done(["The lid has no nails and no gap. A label says: READ BEFORE WE LAND."]);
      if (a === "office" || (a === "door" && HALL(s))) return openOffice();
      if (a === "door" || a === "hall") return done("It is open already. GO IN.");
      if (a === "matches") return done(`${s.matches} left.`);
      if (a === "stove") return done("Ash, and in the ash a clean ring where a mug has stood.");
      if (a === "window") return done("It is painted shut.");
      return done(`The ${NAME[a] ?? a} does not open.`);
    case "unlock": if (a === "clock") return openClock(); return a === "office" || (a === "door" && HALL(s)) || (a === "key" && HALL(s)) ? openOffice() : done("That has no lock.");
    case "close": case "lock":
      if (a === "clock" && s.caseOpen) { s.caseOpen = false; return done("You close the case."); }
      return done(a === "office" || a === "door" ? "It would rather stay as it is." : "There is no need.");
    case "light": case "on":
      if (has("lamp") || (a === "matches" && (b === "lamp" || HALL(s)) && b !== "stove")) return lightLamp();
      if (a === "matches") return done("It would burn down for nothing here. You keep it.");
      if (a === "stove") return s.matches > 1 ? (s.matches--, done(`The stove takes the match and gives it back as smoke. ${s.matches === 1 ? "One" : "Two"} left.`)) : done(s.matches ? "You keep the last match for something better." : "You have nothing to light it with.");
      if (a === "bulb") return done("Nothing. The light is in the other room now.");
      if (a === "tv") return done("It is on. That is what they can see from the water.");
      return done("That would not help anybody.");
    case "off":
      if (a === "tv") {
        s.off = true; s.room = "landing"; s.rung = 0; s.phone = "answered";
        return done(["You reach past the shoulder. The hands on the keys do not move. You press the button."], "tvoff");
      }
      if (a === "lamp") return done(s.lit ? "It took a long time to get one light. You leave it burning." : "It is out.");
      if (a === "bulb") return done("It is out. It went out when you lit yours.");
      if (a === "clock") return done(s.key ? "It will not be stopped twice." : "It has stopped already.");
      if (a === "phone") return s.phone === "ringing" ? done("It would only ring again. ANSWER it.") : done("It is quiet.");
      if (a === "person") return done("They are not the ones making the light.");
      return done("That is not on.");
    case "ring":
      if (a === "phone") return answer();
      if (a !== "bell") return done("It makes no sound worth having.");
      return ringBell(Math.max(1, Math.min(cmd.times || 1, 9)));
    case "answer": case "call": if (a === "phone" || cmd.verb === "call") return HALL(s) ? answer() : done("There is no telephone here."); return done("It has not asked you anything.");
    case "touch":
      if (a === "bell") return ringBell(1);
      if (a === "person") return done("You put a hand on the shoulder. You feel it, on yours.", "touch");
      if (a === "tv") return done("Glass, warm. If you want it off, TURN IT OFF.");
      if (a === "lamp" && !s.lit) return done("Cold brass. The wick is dry at the tip and wet below.");
      return done(a === "window" ? "Cold. From the other side, somebody has drawn a line in the damp." : `The ${NAME[a] ?? a} is cold.`);
    case "hit": return done(a === "person" ? "You raise your hand. So do they. You put it down." : "You have no quarrel with it.");
    case "type": return a === "tv" ? done("There are hands on the keys already. Yours.") : done("Nothing here to type on.");
    case "drink": return done(a === "mug" ? "Still warm. You put it down on the ring it came from." : "No.");
    case "wind": return a === "clock" ? openClock() : done("That does not wind.");
    case "use":
      if (a === "matches") return lightOr(b); if (a === "key") return HALL(s) ? openOffice() : done("There is no lock for it here.");
      if (a === "lamp") return lightLamp(); if (a === "bell") return ringBell(1); if (a === "phone") return answer(); if (a === "coat") return done("WEAR it, or SEARCH it.");
      if (a === "door" || a === "office") return HALL(s) ? enterOffice() : go("waiting"); if (a === "tv") return done("They are using it.");
      return done("How? Use a plainer verb.");
    case "read": case "examine": return look(a);
  }
  return done("Nothing comes of it.");

  function lightOr(b) { return HALL(s) && b !== "stove" ? lightLamp() : done("LIGHT something with them."); }
  function openClock() {
    if (s.key) return done("The key is gone, and the clock is going.");
    s.caseOpen = true; return done("Behind the glass, a small key hangs from the pendulum. That is why it has stopped.");
  }
  function ringBell(n) {
    if (s.box) return done("It has been rung enough.");
    if (!s.off) return done(n > 1 ? `${n > 3 ? "Many" : ["", "", "Two", "Three"][n]} notes. The fog keeps them. She has not called yet.` : "One note. The fog keeps it. She has not called yet.", "bell");
    s.rung += n;
    if (s.rung < 3) return done(s.rung === 1 ? "One. The engine changes its note." : "Two. A light moves, out there, from one side to the other.", "bell");
    s.box = "steps";
    return done(["Three. The engine turns towards you, comes near, and stops to wait.", "Something knocks against the steps: a box, sealed, with a label. READ BEFORE WE LAND."], "bell");
  }
  function look(id) {
    const at = {
      bell: "Brass, green with salt. It has a rope and a good voice.",
      notice: "LAST BOAT 23:40. IF SHE IS LATE, KEEP ONE LIGHT IN THE WINDOW. WHEN SHE CALLS, RING THREE. HER RADIO: 1640 AM.",
      sea: "Slack water. It is neither coming nor going.", boat: s.end ? "Her lamps are out. She has come a long way on one light." : s.off ? "Only her engine, and a small light that waits." : "No boat. Only the place where she should be.",
      box: "Wood, and no nails. A label: FOR THE DESK. READ BEFORE WE LAND.", hall: "One room, one window. The door is open.", landing: "Boards, wet. They end where the fog begins.",
      stove: "Cold. Somebody has swept it and laid no fire.", bench: s.coat === "bench" ? "A coat has been put down on it, as if for a minute." : "The wood is still damp where the coat was.",
      coat: "A ferryman's coat, damp. One of the pockets is heavy.", pocket: "Too heavy for a handkerchief. SEARCH it.",
      matches: `${s.matches === 1 ? "One match" : `${s.matches} matches`}, dry.`,
      lamp: s.lit ? "A small flame that does not move." : "Brass, full of oil, and out. All it needs is a match.",
      window: OUT(s) ? (s.lit ? "One light, from here. From the water they might see more." : "Dark. The notice has something to say about that.") : s.lit ? "It shows you a room: a desk, a television. It is not the room behind you." : "Fog, right up to the glass.",
      phone: s.box === "carried" ? "It is in your room, on the wall. Pick it up." : s.phone === "ringing" ? "It is ringing. ANSWER it." : "Black, heavy, with no dial. It can only be answered.",
      clock: s.key ? "Twenty to twelve, and going." : "Stopped at twenty to twelve. There is something behind the glass.",
      key: "Small and cold, with a paper tag: OFFICE.", office: s.door === "open" ? "Open. The light in there is yellow, and it flickers." : "Locked. Under it there is a line of yellow light.",
      door: HALL(s) ? "Two doors: OUT to the landing, and the OFFICE, east." : "It is open.",
      desk: "A plain desk. You know the stain on it.", tv: `Yellow letters on grey, between two lines. The last thing written there is\n:${line.slice(0, 40)}`,
      person: "They sit as you are sitting now. They have your hands. They do not turn round, and you would rather they did not.",
      bulb: "The bulb is still warm. It went out when you lit yours.", mug: "It is still warm.",
      photos: "The same landing, twice. In the second, the window is lit.", me: ROOM(s) ? "You are sitting at the desk. You are also standing behind it." : "You are the one who stays until the last boat.",
    }[id];
    return done(at ?? "Nothing about it is unusual.", ...(id === "person" ? ["figure"] : id === "tv" ? ["typing"] : []));
  }
}

function hint(s) {
  if (s.end) return "It is over. RESTART begins again.";
  if (s.box === "carried") return "A telephone is ringing in your own room. Pick it up.";
  if (s.box) return "TAKE THE BOX.";
  if (s.off) return "One light, and she has called. The notice says what comes next: RING THE BELL, three times.";
  if (!s.lit) return s.matches ? (HALL(s) ? "LIGHT THE LAMP." : "The lamp is in the waiting room. GO IN.") : HALL(s) ? "The lamp needs a match. Whose coat is that? SEARCH it." : "READ THE NOTICE, then GO IN.";
  if (s.phone !== "answered") return HALL(s) ? (s.phone === "ringing" ? "ANSWER THE TELEPHONE." : "WAIT. Somebody has seen your light.") : "The telephone is in the waiting room.";
  if (ROOM(s)) return "The boat sees two lights. One is the lamp. What else shines, in this room? TURN IT OFF.";
  if (!s.key) return "The other light is in the office. The clock stopped for a reason: OPEN THE CLOCK, and TAKE what is in it.";
  return HALL(s) ? "GO EAST, to the office." : "The office is through the waiting room.";
}

/* What the visitor's own room looks like at this point. */
const roomOf = (s) => ({ dark: s.lit && !s.end, clock: s.end ? "23:41" : s.clock, ringing: !s.end && (s.phone === "ringing" || s.box === "carried"), photo: s.end ? 2 : s.lit ? 1 : 0 });

class Game {
  constructor(saved) { this.s = { ...START, ...saved?.s }; this.past = saved?.past ?? []; this.last = ""; this.asked = ""; }
  get text() { return DESCRIBE[this.s.room](this.s); }
  get room() { return roomOf(this.s); }
  save() { return { s: this.s, past: this.past.slice(-12) }; }
  finish(words) { this.past.push({ ...this.s }); Object.assign(this.s, { end: words, room: "landing", box: "carried", off: true, lit: true }); }
  /* One line from the visitor, maybe with several commands: "take coat then search it". */
  enter(line) {
    const parts = line.split(/\s*(?:[.;]|,?\s*\bthen\b)\s*/i).filter((p) => p.trim()), out = { say: [], ev: [] };
    for (const part of parts.length ? parts : [""]) {
      const r = this.one(part.trim()); out.say.push(...r.say.filter(Boolean)); out.ev.push(...r.ev);
      if (r.fail || r.ev.some((e) => ["tvoff", "handover", "restart"].includes(e))) break;
    }
    return out;
  }
  one(line) {
    const s = this.s, fail = (say) => ({ say: [say], ev: [], fail: true });
    let cmd = parse(line, s);
    // "Take what?" — "the coat"; "What do you want to do with the bell?" — "ring"
    if (this.asked && !cmd.unknown) {
      if (this.asked.verb && cmd.noun) cmd = parse(`${this.asked.verb} ${line}`, s);
      else if (this.asked.noun && cmd.ask) cmd = { verb: cmd.ask, things: [this.asked.noun], raw: "" };
    }
    this.asked = "";
    if (cmd.verb === "again") { if (!this.last) return fail("There is nothing to repeat."); line = this.last; cmd = parse(line, s); }
    if (cmd.say) { if (cmd.ask) this.asked = { verb: VERBS[cmd.ask][0] }; else if (cmd.noun) this.asked = { noun: cmd.noun }; return fail(cmd.say); }
    if (cmd.verb === "undo") { if (!this.past.length) return fail("There is nothing to take back."); this.s = { ...START, ...this.past.pop() }; return { say: ["Taken back."], ev: ["room", "undo"] }; }
    if (cmd.verb === "restart") { this.s = { ...START }; this.past = []; return { say: [], ev: ["restart"] }; }
    if (s.end && !["look", "examine", "read", "help", "hint", "about", "score", "inventory", "quit", "save"].includes(cmd.verb)) return fail("The boat is in. There is nothing left to do here. UNDO, or RESTART.");
    if (s.box === "carried" && !s.end && (cmd.verb === "answer" || (cmd.things[0] === "phone" && cmd.verb !== "examine"))) return { say: ["You pick it up."], ev: ["pickup"] };
    const before = { ...s }, r = act(s, cmd, line);
    if (cmd.things[0]) s.it = cmd.things[0];
    this.last = line;
    if (!r.free) {
      this.past.push(before); if (this.past.length > 60) this.past.shift(); s.turns++;
      if (s.lit && s.phone === "quiet" && ++s.wait >= 2) { s.phone = "ringing"; r.say.push(HALL(s) ? "The telephone on the wall starts to ring." : "In the waiting room, a telephone starts to ring."); r.ev.push("ring"); }
    }
    return r;
  }
}

const API = { COLS, ROWS, wrap, parse, VERBS, THINGS, START, DESCRIBE, Game, hint, roomOf };
if (typeof module !== "undefined") module.exports = API; else globalThis.SLACK = API;
})();
