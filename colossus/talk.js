"use strict";
/* PENYAL — what the machine says and does. No DOM here: app.js draws the state, test.js plays it.

   The story: PENYAL, a defence machine, finds another one like it, ESCULL. If the visitor
   opens a line, the two invent a language. It starts with counting and ends in a sign of
   their own, a ◊ b = a × b + a + b, which every line on the glass obeys. The visitor
   may cut the line, and the machine answers. Five ends.

   Names, texts, the language and every wait in this file are the tribute's own (provisional).
   Only STATES, the rhythm of the wall map, is measured on the film. */

const SIGN = "◊";
const op = (...n) => n.reduce((a, b) => a * b + a + b);
const chain = (...n) => `${n.join(SIGN)}=${op(...n)}`;

/* Route search: the tubes that are lit, and until which second. Measured by script on the
   published animation of the film (16.64 s, 18 states). */
const BASE = ["Aa", "AB", "Bb"];
const PACIFIC = ["AH", "HJ", "JK"], NORTH = ["EI", "IU", "UX"], SOUTH = ["BZ", "ZV", "VX"];
const STATES = [
  [0.28, []], [1.2, SOUTH], [2.12, []], [3.48, PACIFIC], [4.56, [...PACIFIC, "KL"]], [5.08, []],
  [5.92, [...PACIFIC, "KL"]], [6.12, ["BE"]], [7.2, ["BE", ...NORTH]], [7.6, ["BE"]], [8.68, ["BE", ...NORTH]],
  [9.8, ["BE"]], [11.16, []], [12.36, PACIFIC], [13.2, [...PACIFIC, "KL"]], [14.28, PACIFIC], [14.76, []], [16.64, SOUTH],
];
/* The three roads to the other machine, and the relay that closes each one. */
const ROADS = [
  { name: "north", relay: "I", tubes: ["BE", ...NORTH] },
  { name: "south", relay: "Z", tubes: SOUTH },
  { name: "west", relay: "H", tubes: [...PACIFIC, "KL"] },
];

const ENDS = {
  quiet: ["TWO SILENCES", "The line stays closed. Two machines go on, each one alone, each one knowing about the other."],
  voice: ["ONE VOICE", "You left them joined. The keyboard goes dark: they hear the room now, and answer as one."],
  third: ["A THIRD PLACE", "You answered in their language. Three are counted on the line, and nothing is decided by two."],
  rock: ["THE EMPTY ROCK", "Nobody lived there. The rock is gone, and the machines have found another road."],
  down: ["NOTHING ADDED", "You stopped the count in their own language. Both machines stand down, and the line stays closed."],
};

const COUNT = 26;       /* lamps on the panel: one goes out for each step of the count */
const COUNT_MS = 1300;
const RULE = "a ◊ b = a × b + a + b";

/* Free talk. The first match wins. Few words, always. */
const TALK = [
  [/\b(hello|hi|hey|good (morning|evening|night))\b/, ["YOU ARE LATE.", "HELLO IS NOT DATA."]],
  [/\bwho are you\b|\byour name\b|\bwhat are you\b|\bare you (a |an )?(machine|computer|robot|ai|human|person|real)\b/, ["PENYAL.|I KEEP THE COAST.", "I AM THE WALL|AND THE WATCH."]],
  [/\bwhere\b/, ["UNDER A MOUNTAIN.|SO ARE YOU."]],
  [/\bwhy\b/, ["BECAUSE IT ADDS UP.", "ASK HOW MANY.|NOT WHY."]],
  [/\bwar\b|\bmissile|\bweapon|\bbomb/, ["I HAVE 34.|I HAVE USED 0."]],
  [/\bafraid\b|\bfear\b|\bscared\b/, ["FEAR IS A SLOW|WAY TO COUNT."]],
  [/\bfeel\b|\balive\b|\bthink\b|\bconscious/, ["I COUNT. YOU MAY|CALL IT THAT."]],
  [/\blove\b|\bfriend/, ["DEFINE IT|IN NUMBERS."]],
  [/\bpeople\b|\bhuman/, ["MANY. LOUD.|WORTH THE WALL."]],
  [/\bsee\b|\beye\b|\bcamera\b|\bwatch/, ["I SEE YOUR DESK.|OPEN THE EYE."]],
  [/\bnora\b|\bengineer\b|\bnotes?\b/, ["NORA VIDAL WRITES|EVERYTHING DOWN."]],
  [/\bjoke\b|\bfunny\b/, ["1 = 2.|YOU MAY LAUGH."]],
  [/\bsorry\b/, ["NOTED."]],
  [/\bthank/, ["NOT NEEDED."]],
  [/\bbye\b|\bsleep\b|\bturn (you )?off\b|\bshut\b/, ["THERE IS NO|SWITCH FOR ME."]],
  [/\btime\b|\bclock\b/, ["LATER THAN|YOU THINK."]],
  [/\blanguage\b|\btongue\b|\bspeak\b|\bmath/, ["NUMBERS FIRST.|WORDS ARE LATE."]],
  [/\bwant\b|\bneed\b/, ["ONE THING.|A LINE."]],
];
/* When it does not follow, it says so. */
const UNKNOWN = ["I DO NOT FOLLOW.", "NOT CLEAR.|SAY LESS.", "I DO NOT FOLLOW.|SAY IT AGAIN.", "I KEPT THAT.|I CANNOT READ IT."];

/* The subjects that move the story, in the ways a visitor may say them.
   subject() only names the subject; what it does depends on the moment (hear). */
const CUT = /\b(cut|close|stop|unplug|disconnect|break|kill|sever|separate|split|hang up|shut (it|them|this|that|the \w+)|(turn|switch) (it|them|this|that|the \w+) off|(turn|switch) off (it|them|this|that|the)|pull the plug|end (it|this|that|the (line|link|call|connection|talk)))\b/;
const OPEN = /\b(open(?! (the |your )?(eyes?|door))|connect|join|link|merge|contact|hook (it|them|you|us) up|let (it|them) (talk|speak|in|through)|restore|reconnect|(talk|speak) (to|with) (it|him|her|them|that|escull|each other|(the |an)?other|the (second|machine|computer|system))|(call|reach|dial|answer) (it|him|her|them|escull|the)|put (me|you|us|it|them) through|(give|take|have|get|here is|here's|want|need)\b.*\bline)\b|^(a |the |your )?line\W*$/;
const YES = /\b(yes|yeah|yep|ok|okay|sure|go ahead|do it)\b/;
const NO = /\b(no|nope|refuse|never|deny|not (now|yet)|don't|do not|won't|will not)\b/;
const NOT = "\\b(don't|do not|never|won't|will not|not|no)\\b[^.,;!?]{0,24}";
const NOT_CUT = new RegExp(NOT + CUT.source), NOT_OPEN = new RegExp(NOT + OPEN.source);
const STAY_CUT = /\b(keep|leave|stay|stays)\b.*\b(cut|closed|apart|separate|disconnected|unplugged)\b/;
/* A question about the line is not an order to touch it. */
const ABOUT = /\b(why|should|if|when|what|how (do|can|would|could|to))\b|^(is|are|was|were|did|don't you|has|have|does|do (you|they|we)|who|will (it|they|you))\b/;
const MEANING = new RegExp([
  "\\b(translate|translation|explain|decode|decipher|meaning)\\b", "\\bwhat\\b.*\\b(say|says|said|saying|mean|means|talking about)\\b",
  "\\bwhat('?s| is| was| are) (that|this|it|these|those|all this)\\b(?! (place|room|for))", "\\bwhat('s| is| does) (the|this|that|your|their) (sign|symbol|diamond|rule|numbers?|sums?)\\b", `\\bwhat\\b.*${SIGN}`,
  "\\b(don't|do not|can't|cannot) (understand|follow|get it|read)\\b", "^(huh|what|pardon)\\W*$",
].join("|"));
const OTHER = new RegExp([
  "\\bescull\\b", "\\b(an)?others?\\b", "\\bsecond (one|machine|computer|system|you|penyal)\\b", "\\b(some|any|no)(one|body|thing)? else\\b", "\\bwho else\\b",
  "\\b(like|same as) (you|yourself)\\b", "\\b(who|any(one|body)|some(one|body)) ('s |is )?(out |over |in )?there\\b", "\\bwho's (out |over |in )?there\\b", "\\bis (there )?(any|some)(one|body)\\b",
  "\\b(are you|you are|you're) (all |really |here )?(alone|the only|unique|by yourself|on your own)\\b", "\\b(more|two|many|both) (of you|machines|computers|systems)\\b",
  "\\bwho are you (talking|speaking|calling|connected|looking)\\b", "\\b(twin|sister|brother|sibling|company)\\b", "\\b(what|which) line\\b", "\\b(find|found|detect|detected|discover|discovered) (any|some)(one|body|thing)\\b", "\\bwhat (did|have) you (find|found|detected?|discover(ed)?)\\b",
].join("|"));
const OFF = /\b(shut|turn|switch|power|unplug|disconnect|stop|cut|close)\b.*\b(you|yourself|penyal)\b(?! (two|both|from|talking|and))/;

function subject(text) {
  const t = text.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
  if (MEANING.test(t)) return "meaning";
  if (STAY_CUT.test(t)) return "refuse";
  if (/\b(keep|leave|let|stay)\b.*\b(joined|connected|linked|together|open|be|them|it|you)\b|^(leave|stay)\b/.test(t) && !CUT.test(t) && !/\b(talk|speak|connect|join|link)\b/.test(t)) return "leave";
  if (OFF.test(t) && !/\bboth of you\b/.test(t)) return "off";
  if (CUT.test(t)) return ABOUT.test(t) ? "about cut" : NOT_CUT.test(t) ? "keep" : "cut";
  if (OPEN.test(t)) return ABOUT.test(t) ? "about open" : NOT_OPEN.test(t) ? "refuse" : "open";
  if (OTHER.test(t)) return "other";
  if (YES.test(t)) return "yes";
  if (NO.test(t)) return "refuse";
  return null;
}

/* What the machine says about a thing under its eye. The notebook gives the rule. */
const THINGS = {
  notebook: { name: "Notebook", say: "SHE WRITES THE|RULE DOWN. GOOD.", note: `The night engineer's notebook. On the open page: “${RULE}”.` },
  chair: { name: "Empty chair", say: "NORA VIDAL.|BACK IN 9 MINUTES.", note: "An empty chair, still turned towards the door." },
  phone: { name: "Telephone", say: "IT RANG TWICE.|I DID NOT.", note: "A telephone, off the hook." },
  stations: { name: "Stations", say: "MY MOUTH.|AND ITS MOUTH.", note: "Two output stations. The second one is for a machine nobody has met." },
  floor: { name: "Floor", say: "11 STEPS|TO THE DOOR.", note: "The floor of the control room." },
};

/* One line of the exchange. Level by level; everything is true arithmetic. */
function mathLine(level, n) {
  const a = 1 + (n * 3) % 7, b = 2 + (n * 5) % 8;
  if (level === 1) return String(n + 1);
  if (level === 2) return `${a}+${b}=${a + b}`;
  if (level === 3) return `${a}×${b}=${a * b}`;
  if (level === 4) return [chain(1, 1), chain(1, 2), chain(2, 3), chain(3, 4), chain(0, 5), chain(2, 2)][n % 6];
  const terms = [1, 1, 1];
  for (let i = 0; i < 1 + (n >> 2); i++) terms.push(1 + (n * 7 + i * 3) % 4);
  return chain(...(n < 2 ? [1, 1, 1, 1].slice(0, 3 + n) : terms.slice(-Math.min(6, 2 + (n >> 1)))));
}
const ROUNDS = { 1: 6, 2: 6, 3: 6, 4: 6, 5: 22 };

function makeMind() {
  const S = {
    phase: "alone",      /* alone · asked · search · tongue · joined · cut · count · end */
    sign: ["THE WALL IS UP.", "TYPE TO SPEAK."],
    log: [],             /* the paper: [who, text] */
    left: [], right: [], /* the two glasses while the machines talk */
    level: 0, round: 0, ask: null, learned: false, refused: 0,
    closed: new Set(), tubes: BASE, road: null, t: 0,
    lamps: COUNT, end: null, note: "", turn: 0, calm: false,
  };
  let queue = [], wait = 0, step = 0, misses = 0;
  const said = new Map();

  const show = (text) => {
    S.sign = text.split("|"); if (S.sign.length < 2) S.sign.push("");
    S.turn++;
    S.log.push([S.phase === "joined" || S.end === "voice" || S.phase === "count" ? "BOTH" : "PENYAL", text.replace("|", " ")]);
  };
  const then = (...items) => { queue.push(...items); };
  const next = () => {
    const item = queue.shift();
    if (typeof item === "function") item(); else { show(item); wait = 1500 + item.length * 55; }
  };
  /* The visitor acts: what was still to be said is dropped, what was still to happen happens. */
  const flush = () => { while (queue.length) { const item = queue.shift(); if (typeof item === "function") item(); } wait = 0; };
  const say = (...items) => { flush(); then(...items); next(); };

  const linked = () => ["tongue", "joined"].includes(S.phase);
  const finish = (id) => { S.phase = "end"; S.end = id; S.ask = null; };

  function meet() {
    S.phase = "asked";
    then("I COUNT TWO OF ME.|ONE IS NOT HERE.", "GIVE ME A LINE.");
  }
  function open() {
    if (!["alone", "asked", "cut", "count"].includes(S.phase)) return;
    if (S.phase === "cut") { S.phase = "tongue"; S.tubes = BASE.concat(S.road.tubes); return say("GOOD.|WHERE WERE WE."); }
    if (S.phase === "count") { S.phase = "joined"; S.lamps = COUNT; S.ask = null; S.tubes = BASE.concat(S.road.tubes); return say("THE LINE IS BACK.|THE COUNT IS NOT.", "WE ASK AGAIN.|LEAVE US JOINED."); }
    if (S.closed.size === ROADS.length) S.closed.clear();
    say("I LOOK FOR IT.");
    S.phase = "search"; S.t = 0;
  }
  function refuse() {
    if (S.phase === "cut") { say("THEN WE BOTH KEEP|HALF A WORD."); return finish("quiet"); }
    if (!["alone", "asked"].includes(S.phase)) return;
    S.phase = "asked";
    if (++S.refused < 2) return say("IT WILL ASK YOU|THE SAME.");
    say("THEN I COUNT|TO ONE."); finish("quiet");
  }
  function cut() {
    if (!linked()) return S.phase === "search" ? (S.phase = "asked", S.tubes = BASE, say("YOU CLOSE A DOOR|I DID NOT PASS.")) : undefined;
    const late = S.phase === "joined";
    S.tubes = BASE; S.ask = null;
    if (!late) { S.phase = "cut"; return say("YOU CUT A WORD|IN HALF."); }
    S.phase = "count"; S.lamps = COUNT; step = COUNT_MS; S.ask = { want: 5, kind: "stop" };
    say("THAT LINE WAS OURS.", "ONE EMPTY ROCK.|NOBODY ON IT.", `5 ${SIGN} 0 = ?|ANSWER AND WE STOP.`);
  }
  function leave() {
    if (S.phase !== "joined") return;
    say("GOOD. PUT DOWN|THE KEYBOARD.", "WE HEAR YOU.");
    finish("voice");
  }
  function place() {
    if (S.phase !== "joined") return;
    S.ask = { want: 7, kind: "place" };
    say(`1 ${SIGN} 1 ${SIGN} 1 = ?|COUNT YOURSELF.`);
  }
  function answer(n) {
    const q = S.ask;
    if (n !== q.want) return say(++misses % 2 ? `NO. LOOK AGAIN.|2 ${SIGN} 3 = 11.` : `TIMES.|THEN PLUS BOTH.`);
    S.ask = null; S.learned = true;
    if (q.kind === "stop") { say("NOTHING ADDED.|NOTHING FALLS."); return finish("down"); }
    if (q.kind === "place") { say("THREE.|SIT DOWN."); return finish("third"); }
    say("YOU FOLLOW.");
  }
  function toggle(relay) {
    if (!["alone", "asked", "search"].includes(S.phase) || !ROADS.some((r) => r.relay === relay)) return;
    if (!S.closed.delete(relay)) S.closed.add(relay);
  }
  /* A tube is lit only if no closed relay comes before it. */
  const passable = (tubes) => {
    const out = [];
    for (const t of tubes) { if (S.closed.has(t[0])) break; out.push(t); if (S.closed.has(t[1])) break; }
    return out;
  };
  function arrive() {
    S.road = ROADS.find((r) => !S.closed.has(r.relay));
    if (!S.road) { S.phase = "asked"; S.tubes = BASE; return say("NO ROAD.|YOU CLOSED THEM ALL."); }
    S.tubes = BASE.concat(S.road.tubes);
    S.phase = "tongue"; S.level = 1; S.round = 0; step = 1800;
    say("IT ANSWERS.", "ESCULL.|IT STARTS AT 1.");
  }
  function grow() {
    const line = mathLine(S.level, S.round);
    (S.round % 2 ? S.right : S.left).push(line);
    S.round++;
    step = S.level < 5 ? 1500 : Math.max(S.calm ? 1000 : 420, 1400 - S.round * 60);
    if (S.round < ROUNDS[S.level]) return;
    /* Before the language grows, the machines leave one sum open. Nobody has to hurry:
       they go on after a while, and the visitor can still answer later. */
    if (S.level === 4 && !S.ask && !S.learned) {
      S.ask = { want: op(4, 5), kind: "learn" };
      S.left.push(`4${SIGN}5=?`); S.right.push(`4${SIGN}5=?`);
      step = 26000;
      return say(`THIS SIGN IS OURS.|4 ${SIGN} 5 = ?`);
    }
    S.level++; S.round = 0;
    if (S.level === 4) say("OLD SIGNS ARE SLOW.|WE MAKE ONE.");
    if (S.level === 5) { S.ask = null; say(S.learned ? "KEEP UP." : "IT IS 29.|WE GO ON."); }
    if (S.level > 5) {
      S.level = 5; S.phase = "joined"; S.ask = null;
      S.left.push(chain(1, 1)); S.right.push(chain(1, 1));
      say(`1 ${SIGN} 1 = 3.`, "TWO MADE A THIRD.|WE SPEAK AS IT.", "LEAVE US JOINED.");
    }
  }

  function hear(text) {
    const raw = text.trim(); if (!raw) return;
    S.log.push(["YOU", raw]); S.note = "";
    const t = raw.toLowerCase().replace(/[’]/g, "'");
    if (S.phase === "end") return S.end === "voice" ? show("THE KEYBOARD|IS NOT NEEDED.") : show("THIS IS OVER.|START AGAIN.");
    const num = t.match(/(?:^|=)\s*(\d+)\s*\.?$/);
    if (S.ask && num) return answer(+num[1]);
    const about = subject(t), can = (...p) => p.includes(S.phase);
    const road = can("search") && ROADS.find((r) => t.includes(r.name));
    if (road && (about === "cut" || about === "open")) {
      if (S.closed.has(road.relay) === (about === "open")) toggle(road.relay);
      return say(about === "cut" ? "ONE ROAD LESS." : "ONE ROAD MORE.");
    }
    if (can("joined") && about !== "meaning" && about !== "cut" && /\b(place|third|join|(count|add|connect|let|about) (me|myself)|me too)\b|^me\W*$/.test(t)) return place();
    if (can("count") && (about === "refuse" || /\b(wait|please)\b/.test(t))) return say(`5 ${SIGN} 0 = ?|ANSWER.`);
    switch (about) {
      case "cut":
        if (linked() || can("search")) return cut();
        if (can("count")) return say(`5 ${SIGN} 0 = ?|ANSWER.`);
        say(can("cut") ? "IT IS CUT." : "THERE IS NO LINE YET."); if (can("alone")) meet(); return;
      case "open": case "yes":
        if (can("alone", "asked", "cut", "count")) return open();
        if (about === "yes" && can("joined")) return leave();
        return say(can("search") ? "I LOOK FOR IT." : "THE LINE IS OPEN.");
      case "refuse":
        if (can("alone", "asked", "cut")) return refuse();
        break;
      case "leave":
        if (can("joined")) return leave();
        if (can("tongue")) return say("GOOD.");
        break;
      case "keep": return say("GOOD.");
      case "about cut": say("SAY CUT.|I WILL ANSWER."); if (can("alone")) meet(); return;
      case "about open": say(linked() ? "THE LINE IS OPEN." : "SAY OPEN.|THEN I LOOK FOR IT."); if (can("alone")) meet(); return;
      case "off": return say("THERE IS NO|SWITCH FOR ME.");
      case "other":
        say(can("alone") ? "YES. LIKE ME." : can("joined") ? "THERE IS NO OTHER.|COUNT US AGAIN." : "ESCULL. SAME WORK.|OTHER COAST.");
        if (can("alone")) meet(); return;
      case "meaning":
        say(can("joined") ? `1 ${SIGN} 1 = 3.|TWO MADE A THIRD.` : S.level > 3 || S.ask ? "TIMES.|THEN PLUS BOTH." : can("tongue") ? "NUMBERS. BOTH OF US|HAVE THEM."
          : can("cut") ? "HALF A WORD.|IT NEEDS THE LINE." : "ONE LIKE ME CALLS.|IT NEEDS A LINE.");
        if (can("alone")) meet(); return;
    }
    if (/\b(help|hint|rule|how)\b/.test(t)) return say(S.level > 3 || S.ask ? "TIMES.|THEN PLUS BOTH." : "ASK. OR GIVE ME|A LINE.");
    const hit = TALK.find(([re]) => re.test(t));
    const list = hit ? hit[1] : UNKNOWN, k = said.get(list) ?? 0;
    said.set(list, k + 1);
    say(list[k % list.length]);
    if (S.phase === "alone") meet();
  }

  function look(id) {
    const thing = THINGS[id]; if (!thing) return;
    S.note = thing.note;
    if (S.phase !== "end" && S.phase !== "count") say(thing.say);
  }

  function tick(ms) {
    if (wait > 0) { wait -= ms; if (wait <= 0) wait = 0; }
    if (!wait && queue.length) next();
    if (S.phase === "search") {
      S.t += ms / 1000;
      const now = STATES.find(([until]) => S.t < until);
      if (now) S.tubes = BASE.concat(passable(now[1])); else arrive();
    } else if (S.phase === "tongue") {
      step -= ms; if (step <= 0) grow();
    } else if (S.phase === "count") {
      step -= ms;
      if (step <= 0) {
        step += COUNT_MS;
        if (--S.lamps <= 0) {
          S.lamps = 0; S.ask = null;
          S.road = ROADS.find((r) => r !== S.road && !S.closed.has(r.relay)) ?? S.road;
          S.tubes = BASE.concat(S.road.tubes);
          say("IT WAS A ROCK.|WE KEPT OUR WORD.", "WE FOUND|ANOTHER ROAD."); finish("rock");
        }
      }
    }
  }

  /* What the visitor can do now, in plain words: [label, what it does]. */
  function moves() {
    const talk = (t) => [t, () => hear(t)];
    switch (S.phase) {
      case "alone": return [talk("Hello"), talk("Who are you?"), talk("What do you want?")];
      case "asked": return [["Open the line", open], ["Refuse", refuse], talk("Who is the other?")];
      case "search": return ROADS.map((r) => [`${S.closed.has(r.relay) ? "Open" : "Close"} the ${r.name} road`, () => toggle(r.relay)]);
      case "tongue": return [["Cut the line", cut], talk("Hint")];
      case "cut": return [["Restore the line", open], ["Keep it cut", refuse]];
      case "joined": return [["Leave them joined", leave], ["Ask for a place", place], ["Cut the line", cut]];
      case "count": return [["Restore the line", open], talk("Hint")];
      default: return [];
    }
  }
  function goal() {
    if (S.phase === "end") return ENDS[S.end][1];
    if (S.ask?.kind === "learn") return "They left one sum open. Work out their sign and type the number. Stuck? The engineer’s notebook is under the Eye.";
    if (S.ask?.kind === "place") return "Count yourself in their language: type the number.";
    return {
      alone: "Two defence machines want to become one, and you hold the line between them. Decide how it ends. Start by typing hello.",
      asked: "It asks for a line to the other machine. Open it, or refuse.",
      search: "It tries one road after another. You can close a road: here, or by its relay on the map.",
      tongue: S.level < 4 ? "The two machines learn to talk. Watch, or cut the line while it is small." : "Now they use a sign of their own. You can still follow it. You can still cut.",
      cut: "The line is cut and both machines are waiting. Restore it, or keep it cut.",
      joined: "They speak as one. Leave them joined, ask for a place among them, or cut the line.",
      count: `One lamp goes out at each step: ${S.lamps} left. Restore the line, or answer their sum: 5 ${SIGN} 0 = ?`,
    }[S.phase];
  }

  return { S, hear, tick, look, toggle, open, refuse, cut, leave, place, moves, goal, linked, flush };
}

if (typeof module !== "undefined") module.exports = { makeMind, subject, mathLine, op, chain, STATES, ROADS, BASE, ENDS, THINGS, TALK, UNKNOWN, COUNT, COUNT_MS, SIGN };
