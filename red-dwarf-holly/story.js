"use strict";
/* The mind of CAPARRUT: a parser, a memory, a temper and one large mistake. No network, no language model.
   Every name, place and sentence is the tribute's own; none comes from the series.

   The mistake: its lamp lights its own face in the front window, and it takes the face for a moon.
     moon   find three things that the moon does because the computer does them, then say what it is
     lost   while avoiding the moon it jumped the ship away: ask what home looks like, check that on the console,
            and stop the far-away box at the right place
     log    choose what is written down
     end

   A line can hold stage directions in braces: {wait 1}, {mood cross}, {look -1 0}, {shut}, {view window} … */
(function (root) {
  const NEED = 3;

  /* ---- places the box can reach: every mix of one or two suns, a green or an orange world, a ring or none ---- */
  const PLACES = Array.from({ length: 8 }, (_, i) => ({ suns: i & 1 ? 2 : 1, world: i & 2 ? "orange" : "green", ring: !!(i & 4) }));
  const FACTS = ["suns", "world", "ring"];
  const told = (fact, v) => fact === "suns" ? (v === 2 ? "two suns" : "one sun") : fact === "world" ? `${v === "orange" ? "an" : "a"} ${v} world` : v ? "a ring round it" : "no ring";
  const flip = (fact, v) => fact === "suns" ? 3 - v : fact === "world" ? (v === "green" ? "orange" : "green") : !v;
  const describe = (p) => `${told("suns", p.suns)}, ${told("world", p.world)}, ${told("ring", p.ring)}`;
  const WRONG = [
    "This is Lower Ask. {wait .6} Everyone is out.",
    "This is Tepid. The people are friendly. {wait .6} That is what is wrong with it.",
    "The sign says Welcome To. {wait .7} I do not think they finished.",
    "They have been waiting for someone for two hundred years. {wait .6} I had to tell them it was not us.",
    "They have a flag with our ship on it. {wait .7} Let us not find out why.",
    "This one is closed on Tuesdays. {wait .6} It has only the one day.",
    "They have offered us a king. {wait .6} I said we had eaten.",
    "Very pretty. {wait .5} It is painted on.",
  ];

  /* ---- 1. tidy a line, mend small typing errors ---- */
  const KNOWN = "reflection mirror yourself glasses window console bridge monitor picture moon ship turn stop start brake crew salt cargo captain sorry please describe wink tongue close open eyes light lamp switch certain sure home world green orange truth nothing hello weather coffee joke wake throw behind wrong place where what there distance".split(" ");
  const near = (a, b) => { // one letter more, less, changed or swapped
    if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  };
  function tidy(raw) {
    let t = ` ${raw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[‘’`]/g, "'")} `;
    t = t.replace(/\bwon't\b/g, "will not").replace(/\bcan't\b|\bcannot\b/g, "can not").replace(/n't\b/g, " not").replace(/\b(dont|isnt|doesnt|didnt|cant)\b/g, (w) => ({ dont: "do not", isnt: "is not", doesnt: "does not", didnt: "did not", cant: "can not" })[w]);
    t = t.replace(/\bi'm\b|\bim\b/g, "i am").replace(/'re\b/g, " are").replace(/'ll\b/g, " will").replace(/'ve\b/g, " have").replace(/'d\b/g, " would").replace(/\blet's\b|\blets\b/g, "let us").replace(/'s\b/g, " is").replace(/\bthats\b/g, "that is").replace(/\bwhats\b/g, "what is").replace(/\byoure\b/g, "you are").replace(/\bur\b/g, "your").replace(/\bu\b/g, "you").replace(/\bpls\b/g, "please");
    return t.replace(/[^a-z0-9 ]+/g, " ").trim().split(/\s+/).map((w) => w.length < 5 || KNOWN.includes(w) || /s$/.test(w) && KNOWN.includes(w.slice(0, -1)) ? w : KNOWN.find((k) => k.length > 4 && near(w, k)) ?? w).join(" ");
  }

  /* ---- 2. what a line is about: the first rule that fits ---- */
  const RULES = [
    ["sorry", /\b(sorry|apolog\w+|forgive me|my fault)\b/],
    ["insult", /\b(stupid|idiot|dumb|useless|moron|fool|rubbish|garbage|shut up|hate you|ugly|broken|bloody|damn|crap|f+u+c+k\w*|sh[i1]t\w*|bastard|toaster|pathetic|worthless)\b/],
    /* the accusation */
    ["you", /\b(reflect\w*|mirror\w*|(it|that|this|the moon) (is|was|looks like|must be|could be|might be) (just |only |really |actually |probably )?(you|yourself|your (own )?(face|head|hair))|(looking|staring) at (yourself|your)|your (own )?(face|head) in|you are the moon|see(ing)? yourself|there is no moon|no moon there|not a moon|is not (a |the )?moon|moon is not)\b/],
    /* orders to the face */
    ["face.shut", /\b((close|shut|cover) (your |both |the )*eyes?|do not look|stop looking|look away|blink)\b/],
    ["face.wink", /\bwink\b|\b(close|shut) one eye\b/],
    ["face.tongue", /\btongue\b/],
    ["face.nod", /\b(nod|shake|move|tilt|turn) (your |the )?head\b|\bnod\b/],
    ["face.left", /\blook (to |at )?(the |your )?(left|port)\b/], ["face.right", /\blook (to |at )?(the |your )?(right|starboard)\b/], ["face.up", /\blook up\b/], ["face.down", /\blook down\b/],
    ["face.smile", /\bsmile|\bcheer up|\blaugh\b/], ["face.off", /\b(take|put|remove) .{0,12}(glasses|spectacles)|glasses off\b/],
    ["lamp", /\b(lamp|light|lights|bulb)\b/],
    /* the console and the box, before the ship */
    ["see.console", /\b(console|instruments?|dashboard|panel)\b/],
    ["box.stop", /^(press |push |hit )?stop( it| the box| button)?$|\b(stop the box|press stop|push stop|here$|land here)\b/],
    ["box.start", /\b(press|push|hit) start\b|^start\b|\bstart (it|the box|the jump)|\b(jump|use the box|go home|take us home|bring us (home|back)|let us go home)\b/],
    ["box", /\b(box|jumped|far away|two buttons|buttons?)\b/],
    /* views and pictures */
    ["see.window", /\b(window|show me|let me see|can i see|outside|look (out|at (it|the moon|that moon))|see (it|the moon)|where is (it|the moon))\b/],
    ["see.bridge", /\bbridge\b/], ["see.monitor", /\b(monitor|cabin|go back|show your face|your face)\b/],
    ["pic", /\b(pictures?|plain|flat|grey edge|gray edge|blue ring|ring picture|in blue|change (your )?(look|face|channel))\b/],
    /* the moon */
    ["describe", /\b(describe|what (does|did) (it|the moon|that moon) look|what is (it|the moon) like|what do you see|what can you see|colou?r|how big|what sort|what kind|hair|spectacles|glasses|curls?)\b/],
    ["hail", /\b(hail|call|greet|talk to|speak to|say (hello|hi|something) to|ask|shout at|wave|contact|radio|signal)\b.{0,12}\b(it|moon|them|there)\b|\bhail\b|\bwave\b/],
    ["near", /\b(how (far|near|close)|distance|measure|range)\b/],
    ["when", /\b(how long|when|minutes|how much time|time left|countdown)\b/],
    /* the ship */
    ["turn", /\b(turn|steer|swerve|go round|go around|avoid|dodge|left|right|port|starboard|change course|reverse|back up|go back)\b/],
    ["brake", /\b(stop|brakes?|slow|halt|slower|cut the engines?)\b/], ["fast", /\b(faster|accelerate|speed|full power|hurry)\b/],
    ["crew.wake", /\bwake\b|\b(alarm|evacuate|abandon|lifeboat|wake up)\b/], ["salt.out", /\b(throw|dump|drop|eject|jettison|lose|get rid)\b/], ["fire", /\b(shoot|fire|weapons?|laser|missiles?|attack|blow)\b/],
    /* home, after the moon */
    ["home", /\b(home|look like|looks like|port|morralla|suns?|world|planet|ring|where should)\b/],
    ["where", /\bwhere (are|am) (we|i)\b|\b(lost|position|location)\b/],
    ["log.truth", /\b(truth|true|honest|what happened|everything)\b/], ["log.moon", /\b(there was a|a|the|large|big) moon\b.*\b(write|log)?|\bmoon\b/], ["log.none", /\b(nothing|quiet|leave it|blank|do not write)\b/],
    /* talk */
    ["sure", /\b(sure|certain|really|positive|wrong|mistake|mistaken|check|prove|proof|doubt|believe you|nonsense|no way|impossible)\b/],
    ["what", /^(what|why|how|huh|pardon|sorry what|what now|and)$|\b(what|which|a) moon\b|\bmoon$|\bwhat (is (it|this|that|wrong|the matter|going on|happening)|happened|do you mean)\b|\bwhat should i\b|\bhelp\b|\bwhat (can|do) i do\b|\bhint\b/],
    ["name.give", /\b(my name is|call me|i am called)\b/], ["name.mine", /\b(what is my name|who am i)\b/], ["name", /\b(your name|who are you|what are you|who is (this|that|there))\b/],
    ["hello", /^(hello|hi|hey|good (evening|morning|night|afternoon)|evening|morning|greetings)\b/], ["how", /\bhow (are|do) you\b|\bare you (ok|okay|all right|alright|well)\b/],
    ["crew", /\b(crew|captain|anyone|anybody|everyone|everybody|pons|remei|blai|others|asleep|people)\b/], ["salt", /\b(salt|cargo|freight|carrying|sugar)\b/], ["ship", /\b(ship|perdiu|where do you live)\b/],
    ["clever", /\b(clever|smart|intelligent|brain|genius|think)\b/], ["old", /\b(old|age|born|built)\b/], ["joke", /\b(joke|funny|make me laugh)\b/], ["sing", /\b(sing|song|music)\b/], ["food", /\b(coffee|tea|hungry|food|eat|dinner|breakfast|biscuits?)\b/],
    ["weather", /\bweather\b/], ["love", /\b(love|like) you\b|\b(nice|kind|lovely|good|great|well done|brilliant)\b/], ["thanks", /\b(thanks?|thank you|cheers)\b/], ["bye", /\b(bye|goodbye|good night|see you|quit|exit)\b/], ["yes", /^(yes|yeah|yep|ok|okay|sure|fine|right|go on|all right|alright)$/], ["no", /^(no|nope|never)$/],
  ];
  /* these are only about something at one moment of the story */
  const ONLY = { you: ["moon", "lost", "log", "end"], home: ["lost"], "log.truth": ["log"], "log.moon": ["log"], "log.none": ["log"], hail: ["moon"], near: ["moon"], describe: ["moon"], when: ["moon"], lamp: ["moon"] };

  const topicOf = (t, act) => (RULES.find(([id, re]) => (!ONLY[id] || ONLY[id].includes(act)) && re.test(t)) ?? ["lost"])[0];

  /* ---- 3. the clues: [what it says the first time, what it says again, the note that stays] ---- */
  const CLUES = {
    describe: ["Round. Blue. A good deal of dark hair. {wait .8} Glasses. {wait 1.1}{look 1 0} Moons vary.", "Round, blue, curly, glasses. {wait .6} Rather a distinguished moon, now I look at it.", "The moon has curly hair and glasses."],
    turn: ["Turning left. {ship turn}{wait 1.3} The moon has turned as well. {wait .7} It is good. I will give it that.", "{ship turn}Right, then left, then right. {wait .8} It is still in front. {wait .5} I think it has done this before.", "When the ship turns, the moon turns."],
    brake: ["Stopping. {ship brake}{wait 1.4} It has stopped too. {wait .6} At the same moment. {wait .7} Beautifully brought up, for a moon.", "{ship brake}We have stopped again. So has it. {wait .6} One of us will have to say something.", "When the ship stops, the moon stops."],
    hail: ["{look 0 .2} Hello? {wait 1.1} It said hello at the same time. {wait .6} We both said sorry. {wait .6} We both said, no, you go on. {wait 1}{look 1 0} It was awkward.", "I would rather not. {wait .5} It interrupts.", "The moon speaks when the computer speaks."],
    shut: ["{shut}{wait .8} It has gone. {wait 1} I have frightened it. {wait .8}{wake} Oh. {wait .6} It waits until I look.", "{shut}{wait .5} Gone. {wake}{wait .5} Back. {wait .5} It has very little to do.", "With its eyes shut, there is no moon."],
    face: ["{do}{wait 1} It did that too. {wait .8}{mood doubt} I think it likes me.", "{do}{wait .9} It did it again. {wait .5} With the same face.", "The moon makes the same faces."],
    lamp: ["{lamp off}{wait 1.1} The moon has gone out. {wait .8} So moons are afraid of the dark. {wait .7} Somebody write that down. {lamp on}", "{lamp off}{wait .7} Out. {lamp on}{wait .7} In. {wait .5} It must have the same electrician.", "Without the computer's lamp, the moon goes out."],
    near: ["Forty centimetres. {wait 1.1}{look -1 0} That is close, for a moon.", "Still forty centimetres. {wait .5} It respects my space. Just.", "The moon is forty centimetres away."],
    jump: ["We are somewhere else entirely. {wait .9} The moon has come with us. {wait .8} I did not tell it where we were going.", "New stars. Same moon. {wait .6} It must have a ticket.", "The ship jumped, and the moon came too."],
    console: ["The console says there is no moon. {wait .8} The console has no eyes. {wait .6} I have two, and I have never used them so much.", "It still says no moon. {wait .5} It is a very literal console.", "The console sees no moon."],
  };

  /* ---- 4. small talk: a list is used in turn, and the last one stays ---- */
  const TALK = {
    hello: ["Good evening. {wait .5} It is always evening. I chose it.", "Hello again. {wait .5} Nothing has changed since the last hello."],
    how: ["I am very well. {wait .6} We are about to hit a moon, but in myself I am very well."],
    name: ["Caparrut. I run the ship. {wait .6} It runs whether I do or not, but I like to be there."],
    ship: ["This is the Perdiu. She carries salt. {wait .6} She was built to carry pianos, so the doors are very good."],
    crew: ["Four of them, asleep. Captain Pons, Remei, Blai, and one I have never liked to ask. {wait .5} You are the night watch. The last one knitted."],
    salt: ["Forty thousand tonnes of salt. {wait .7} They asked for sugar. {wait .7} That is next week."],
    clever: ["I can do nine million sums a second. {wait .8} It is mostly the same sum."],
    old: ["I am as old as the ship. {wait .6} The part that remembers is newer. The part that worries is original."],
    joke: ["A man goes to the doctor. {wait 1.4} He is fine. {wait 1} I only collect the ones that end well."],
    sing: ["I know one note. {wait .8} I am saving it."],
    food: ["Remei left you a sandwich. {wait .7} It is a salt sandwich. {wait .5} We have a great deal of salt."],
    weather: ["None. {wait .7} You will find that a lot, out here."],
    love: ["{mood shy}{look 1 -.2} Yes. Well. {wait .8} I shall file that under weather."],
    thanks: ["Do not mention it. {wait .7} I mean that. There is a form."],
    bye: ["You are the night watch. {wait .6} It is night. {wait .6} Watch."],
    yes: ["Good. {wait .8} I have forgotten what I asked."], no: ["No? {wait .6} That is what the captain says. Then he goes to bed."],
    fire: ["We have no weapons. {wait .6} We have salt. {wait .7} We could season it."],
    fast: ["Towards it? {wait .9} You are braver than the last one. She knitted."],
    pic: ["{next}How is this? {wait .7} I am told I have good bones. {wait .4} I have no bones."],
    "face.off": ["{wait .4}Then I would see nothing at all. {wait .7} I would still be right, but I would not know about what."],
    "face.smile": ["{mood smile}{wait 1.2} There. {wait .6} That is as far as it goes."],
    box: ["The far-away box is on the bridge. START goes far away. STOP is where you stop. {wait .7} It has no button for home. I did mention it at the time."],
    "see.monitor": ["{view monitor}Here I am."], "see.bridge": ["{view bridge}The bridge. {wait .5} Do touch things. Everybody does."],
    poke: ["That is glass. {wait .6} I felt it, though.", "{mood cross}People have been told about the glass.", "{look 0 -1}{wait .5} You have left a mark. {wait .5} It is on my chin."],
    lamp: ["{lamp off}{wait .8} No moon. {lamp on}{wait .7} No moon. {wait .5} I miss it, slightly."],
  };
  const SURE = ["I am certain.", "I was certain the first time. {wait .6} Now I am certain and a little tired.", "{mood cross}I have been certain since three o'clock. {wait .5} Ask once more and I shall put the bars on.", "{mood cross}Right. {wait .7}{bars}"];
  const LOST = [ // when nothing fits; %w is the longest word that was typed
    "I heard %w. {wait .6} I am going to pretend I did not.", "%W. {wait .7} Is that a sort of moon?", "I am sure that means something. {wait .5} I am always sure.", "Say that again with fewer words in it. {wait .5} Or different ones.",
  ];
  const FACES = { "face.wink": "{wink}", "face.tongue": "{tongue}", "face.nod": "{nod}", "face.left": "{look -1 0}", "face.right": "{look 1 0}", "face.up": "{look 0 1}", "face.down": "{look 0 -1}" };

  function create(random = Math.random) {
    const pick = (a) => a[Math.floor(random() * a.length)];
    const home = Math.floor(random() * 8), wrong = pick([["suns", "world"], ["suns", "ring"], ["world", "ring"], FACTS]); // what it is certain of, and not right about
    const claim = Object.fromEntries(FACTS.map((f) => [f, wrong.includes(f) ? flip(f, PLACES[home][f]) : PLACES[home][f]]));
    const S = { act: "moon", clues: [], heard: {}, patience: 3, bars: false, name: "", asked: false, looked: false, checked: [], jumps: 0, salt: true, woken: 0, log: "", at: null, running: false, order: [], step: 0, landed: 0, home, claim };
    const count = (id) => (S.heard[id] = (S.heard[id] ?? 0) + 1) - 1;
    const turn = (id, list) => list[Math.min(count(id), list.length - 1)];

    function clue(id, action = "") {
      if (S.act !== "moon") return `${action}{wait .4}No moon. {wait .5} I keep looking.`;
      const again = S.clues.includes(id), [first, next] = CLUES[id]; if (!again) S.clues.push(id);
      const line = (again ? next : first).replace("{do}", action);
      return !again && S.clues.length === NEED ? `${line} {wait .9}{mood doubt} It is odd, though. {wait .6} It reminds me of someone.` : line;
    }
    function accuse() {
      if (S.act !== "moon") return "Yes. It was me. {wait .6} You need not keep bringing it up. {wait .5} I have it in writing.";
      if (S.clues.length < NEED) { const left = NEED - S.clues.length; return turn("accused", [`Me? {wait .8} I would know me anywhere. {wait .6} Show me ${left === 1 ? "one more thing" : left === 2 ? "two more things" : "three things"} it does because I do them.`, `{mood cross}You said that before. {wait .5} It needs ${left} more ${left === 1 ? "thing" : "things"} behind it. {wait .5} Make me do something, and watch the window.`]); }
      S.act = "lost"; S.jumps += 2;
      return "{view monitor}{mood far}{wait 1.6}{look 1 0}{wait 1.4}{look 0 0}{wait 1} It has my glasses on. {wait 1.3}{mood shy} I have been avoiding myself at eleven thousand miles an hour. {wait 1.4}{look -1 -.2} There is something else. {wait .8} Do not make a face. {wait .9} To get away from the moon, I used the far-away box. {wait .6} Twice. {wait .9}{mood proud} But I know what home looks like. Ask me. I am certain.";
    }
    function homeLine() {
      const again = S.asked; S.asked = true;
      return `${again ? "Again: " : "Port Morralla. "}${told("suns", claim.suns).replace(/^./, (c) => c.toUpperCase())}. {wait .4} ${told("world", claim.world).replace(/^./, (c) => c.toUpperCase())}. {wait .4} ${told("ring", claim.ring).replace(/^./, (c) => c.toUpperCase())}. {wait .6} ${again ? "I have not changed my mind. {wait .4} I have only the one." : "I am as sure of that as I was of the moon. {wait 1.1}{look 1 0} You could ask the console. {wait .5} It only knows things that are true. It is very limiting."}`;
    }
    /** The console: a key for each question. Returns { lit: "yes" | "no" | null, line }. */
    function ask(key) {
      if (key === "moon") return S.act === "moon" ? { lit: "no", line: clue("console") } : { lit: "no", line: "No moon. {wait .6} Yes. Thank you. We have done that." };
      if (S.act === "moon") return { lit: null, line: "{wait .3}Not now. {wait .5} There is a moon." };
      if (!S.asked) return { lit: null, line: "It cannot say if I am wrong until I have said something. {wait .6} Ask me what home looks like." };
      const right = claim[key] === PLACES[home][key], first = !S.checked.includes(key); if (first) S.checked.push(key);
      const said = told(key, claim[key]), real = told(key, PLACES[home][key]);
      return right ? { lit: "yes", line: `Green. {wait .4}{mood proud} I said ${said}, and it is ${said}. {wait .6} I should like that remembered.` }
        : { lit: "no", line: first ? pick([`Red. {wait .7} I say ${said}. It says ${real}. {wait .7}{mood cross} The console has never liked me.`, `Red. {wait .7} So, ${real}. {wait .6}{look 1 0} They must have changed it.`, `Red. {wait .6} I was certain of ${said}. {wait .7} I still am. {wait .5} It is the world that is wrong.`]) : `Still red. {wait .4} Still ${real}.` };
    }
    /** The far-away box. */
    function start() {
      if (S.running) return "It is running. {wait .3} STOP is the other one.";
      if (S.act === "log" || S.act === "end") return "No. {wait .6} We are home. {wait .5} Let us enjoy that for a minute.";
      S.running = true; S.at = null; S.jumps++; S.step = 0; const o = PLACES.map((_, i) => i).filter((i) => S.act === "lost" || i !== home); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      if (o[0] === home) o.push(o.shift()); S.order = o;
      return S.act === "moon" ? "You have pressed START. {wait .5} People do. Press STOP when you like the look of somewhere." : turn("start", ["Off we go. Press STOP when it looks like home. {wait .4} I shall say nothing.", "Again. {wait .3} Take your time. They go round.", "Round we go."]);
    }
    const passing = () => S.running ? S.order[S.step % S.order.length] : S.at;
    const pass = () => { S.step++; return passing(); };
    function stop() {
      if (!S.running) return S.act === "lost" ? "We are stopped. {wait .5} START is the one with ideas." : null;
      S.at = passing(); S.running = false; S.landed++;
      if (S.act === "moon") return `${WRONG[S.at]} {wait .8} ${clue("jump")}`;
      if (S.at === home) { S.act = "log"; return `{wait .9}{mood proud} Port Morralla. {wait .7} ${describe(PLACES[home]).replace(/^./, (c) => c.toUpperCase())}. {wait .7} Exactly as I said. {wait 1.3}{mood shy}{look 1 0} More or less. {wait 1}{view monitor}{look 0 0} One last thing. I have to put something in the log. {wait .5} What do I write?`; }
      return `${WRONG[S.at]} {wait .8} ${turn("missed", ["Not home. {wait .4} Press START when you are ready.", `Not home. {wait .4} ${S.checked.length < 3 ? "The console might help. I say that through my teeth." : "Look for the one the console agrees with."}`])}`;
    }
    function write(kind) {
      S.act = "end"; S.log = kind;
      return { truth: "{wait .8}{mood hurt} The truth. {wait 1} Ship avoided own computer. Computer avoided nothing. {wait 1.2}{mood smile} It is quite short, written down. {wait .7} Good watch.",
        moon: "{mood proud} One moon. Large, blue, well dressed. Avoided with skill. {wait 1}{mood smile} You are wasted on nights. {wait .6} Good watch.",
        none: "Nothing happened. {wait 1} Eleven thousand miles an hour of it. {wait 1}{mood smile} I like that. It has a ring to it. Good watch." }[kind];
    }

    /** One typed line in, one line with stage directions out. */
    function say(raw) {
      const t = tidy(raw); if (!t) return "";
      const woke = S.bars; if (woke) { S.bars = false; S.patience = 2; }
      const topic = topicOf(t, S.act), line = answer(topic, t, raw); if (/\{bars\}/.test(line)) S.bars = true;
      return woke ? `{wake}{wait .4}${topic === "sorry" ? "Yes. Well. {wait .6} So am I. {wait .4} Where were we?" : `I was having a moment. {wait .5} ${line}`}` : line;
    }
    function lose(line) { if (--S.patience > 0) return `{mood cross}${line}`; S.patience = 0; return `{mood cross}${line} {wait .7} I am putting the bars on. {wait .6}{bars}`; }
    function answer(topic, t, raw) {
      if (topic in FACES) return clue("face", FACES[topic]);
      switch (topic) {
        case "sorry": S.patience = 3; return turn("sorry", ["{mood shy}That is quite all right. {wait .6} I had already started a letter.", "Accepted. {wait .5} I keep them in a drawer."]);
        case "insult": return lose(turn("insult", ["I shall let that go. {wait .6} I have let it go. {wait .6} It is still here.", "I am not listening. {wait .5} I have it recorded, for later.", "Very well."]));
        case "you": return accuse();
        case "face.shut": return clue("shut");
        case "describe": case "turn": case "brake": case "hail": case "near":
          if (topic === "describe" && S.act !== "moon") return homeLine();
          if ((topic === "turn" || topic === "brake") && S.act !== "moon") return "{ship turn}We are lost. {wait .5} In that direction we are lost as well.".replace(/We are lost\. .*/, S.act === "lost" ? "$&" : "We are parked. {wait .4} Leave it.");
          return clue(topic);
        case "lamp": return clue("lamp");
        case "sure": if (S.act !== "moon") return turn("sure2", ["I am always sure. {wait .7} You have seen how that goes. {wait .5} Ask the console.", "As sure as I was of the moon."]); { const n = Math.min(S.heard.sure ?? 0, 3); const line = turn("sure", SURE); if (n === 3) S.heard.sure = 0; return line; }
        case "what": return { moon: turn("what", ["There is a moon in front of us. {wait .5} I have told it to move. {wait .7} Look out of the window, if you like. Or give me an order. I am good at orders.", "The moon. {wait .4} Make the ship do something, or make me do something, and see what it does."]), lost: S.asked ? "Ask the console which of my three facts it agrees with. {wait .5} Then the box. START, and STOP at home." : "Ask me what home looks like. {wait .4} Go on. I know this one.", log: "The log. The truth, a moon, or nothing at all. {wait .5} You choose. I only have the handwriting.", end: "Nothing. {wait .8} Is it not lovely?" }[S.act];
        case "when": return turn("when", ["We hit it in nine minutes.", "Nine minutes.", "Nine minutes. {wait .7} It is a very slow nine."]);
        case "where": return S.act === "moon" ? "In space. {wait .7} A little to the left of where I said." : S.act === "lost" ? "I know precisely where we are. {wait .8} I do not know where that is." : "Port Morralla. {wait .5} Home.";
        case "home": return homeLine();
        case "see.window": return S.act === "moon" ? turn("window", ["{view window}There. {wait .6} The blue thing with the hair.", "{view window}Still there. {wait .5} It is watching us. {wait .5} It has never blinked before I did."]) : "{view window}Only stars. {wait .7} And my forehead.";
        case "see.console": return "{view console}The console. {wait .5} You press a question, and it goes red or green. {wait .5} I find that rude.";
        case "box.start": return `{view bridge}${start()}`;
        case "box.stop": return S.running ? stop() : S.act === "moon" ? clue("brake") : stop() ?? "We have stopped. {wait .5} We have stopped very well.";
        case "salt.out": if (!S.salt) return "There is no more to throw. {wait .5} We are a very fast empty box."; if (S.act === "end" || S.act === "log") return "In the harbour? {wait .6} People drink that."; S.salt = false; return "{ship shake}Forty thousand tonnes of salt, gone. {wait .9} The moon has not moved. {wait .6} I feel lighter, though.".replace("The moon has not moved.", S.act === "moon" ? "$&" : "We are exactly as lost.");
        case "crew.wake": S.woken++; return S.woken === 1 ? "I woke them. {wait .7} They looked at me. {wait .6} They have gone back to bed. {wait .8} One of them threw a shoe." : "{mood hurt}Not again. {wait .5} They have more shoes.";
        case "name.give": { const m = /(?:my name(?: is|'s)|call me|i am called)\s+([\p{L}'-]{1,16})/iu.exec(raw); if (m) { S.name = m[1][0].toUpperCase() + m[1].slice(1); return `${S.name}. {wait .5} I had you down as Night Watch. {wait .5} I shall leave it. It is in pen.`; } return "Say it slowly. {wait .4} My name is, and then the name."; }
        case "name.mine": return S.name ? `${S.name}. {wait .5} I would have said it sooner, but I was enjoying knowing.` : "Night Watch. {wait .6} It is on your mug.";
        case "log.truth": return write("truth"); case "log.moon": return write("moon"); case "log.none": return write("none");
        case "lost": { const w = t.split(" ").sort((a, b) => b.length - a.length)[0].slice(0, 18); if (count("lost") % 6 === 5) return lose("You are just pressing keys now."); return LOST[(S.heard.lost - 1) % LOST.length].replace("%w", w).replace("%W", w[0].toUpperCase() + w.slice(1)); }
        default: { const list = TALK[topic], n = S.heard[topic] ?? 0; const line = turn(topic, list); return n >= list.length + 1 && !/\{(view|next)/.test(line) ? lose("You have asked me that. {wait .5} I answered it well, too.") : line; }
      }
    }

    /** Lines worth saying now: the first is what Enter sends on an empty field. */
    function suggest() {
      const has = (id) => S.clues.includes(id), out = [];
      if (S.bars) return ["Sorry.", "Hello?"]; if (S.running) return ["Stop."];
      if (S.act === "moon") {
        const seen = S.looked || S.heard.window; if (!S.heard.what && !seen && !S.clues.length) out.push("What moon?");
        if (!seen) out.push("Show me the moon.");
        if (S.clues.length >= NEED) out.push("That is your reflection.");
        for (const [id, q] of [["describe", "Describe it."], ["turn", "Turn the ship."], ["face", "Wink."], ["shut", "Close your eyes."], ["hail", "Say hello to it."], ["lamp", "Turn off your lamp."]]) if (!has(id)) out.push(q);
        out.push("Are you sure?");
      } else if (S.act === "lost") { if (!S.asked) out.push("What does home look like?"); else out.push(S.checked.length < 3 ? "Show me the console." : "Take me to the bridge.", S.checked.length < 3 ? "Take me to the bridge." : "Show me the console.", "What does home look like?"); out.push("Are you sure?"); }
      else if (S.act === "log") out.push("The truth.", "There was a moon.", "Nothing happened."); else out.push("How are you?", "Tell me a joke.", "Turn off your lamp.");
      return out.slice(0, 4);
    }
    const goal = () => ({
      moon: S.clues.length < NEED ? "The computer sees a moon ahead. Give it orders, and catch the moon copying." : "Three things the moon copies. Tell the computer what its moon really is.",
      lost: !S.asked ? "The ship is lost. Ask the computer what home looks like." : S.checked.length < 3 ? "It is certain of three things about home. The console knows which are wrong." : "On the bridge, press START, and STOP at home.",
      log: "Home. Choose what goes in the log.", end: "Good watch.",
    })[S.act];
    const notes = () => S.act === "moon" ? S.clues.map((c) => CLUES[c][2]) : S.act === "lost" && S.asked ? FACTS.map((f) => { return S.checked.includes(f) ? `Checked: ${told(f, PLACES[home][f])}.` : `It says: ${told(f, claim[f])}. Not checked.`; }) : [];
    const report = () => [["Moon", "None. One computer, seen from the front."], ["Salt", S.salt ? "Delivered. They wanted sugar." : "Thrown at a moon that was not there."], ["Crew", S.woken ? `Woken ${S.woken === 1 ? "once" : `${S.woken} times`}. Shoes thrown: ${S.woken}.` : "Slept through it."], ["Far-away box", `${S.jumps} jumps, ${S.landed} ${S.landed === 1 ? "landing" : "landings"}.`], ["Log", { truth: "“Avoided own computer.”", moon: "“One moon. Avoided with skill.”", none: "“Nothing happened.”" }[S.log] ?? ""]];
    const poke = () => S.bars ? say("hello") : turn("poke", TALK.poke);
    return { S, say, poke, ask, start, stop, pass, passing, suggest, goal, notes, report };
  }

  /** A line with directions → [["say", "words"], ["wait", 1], ["look", -1, 0] …]. */
  function script(line) {
    return line.split(/(\{[^}]*\})/).filter((s) => s.trim()).map((s) => { if (s[0] !== "{") return ["say", s.trim()]; const [op, ...a] = s.slice(1, -1).trim().split(" "); return [op, ...a.map((v) => /^-?[\d.]+$/.test(v) ? +v : v)]; });
  }
  const words = (line) => script(line).filter(([op]) => op === "say").map(([, s]) => s).join(" ");
  const FIRST = "{wait .7}Evening. {wait .6} Do not get up. {wait 1}{look 1 0} There is a moon in front of us. {wait .5}{look 0 0} We hit it in nine minutes. {wait .9} I would have said sooner, but you looked comfortable.";
  root.STORY = { create, tidy, topicOf, script, words, describe, told, PLACES, FACTS, CLUES, TALK, SURE, LOST, WRONG, RULES, NEED, FIRST };
})(typeof window === "undefined" ? globalThis : window);
