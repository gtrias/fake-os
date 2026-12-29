"use strict";
/* Lodestar: a small invented web, the log of what people have asked, and the engine that searches both.
   No page in here: test.js runs it on its own, and the editor windows of the desktop show this code. */

const TABS = ["images", "videos", "news", "shopping", "maps", "travel", "entertainment", "plus"];

/* [id, site, title, tabs, paragraphs]. "[[id|text]]" is a link, "{{city}}" a picture, "{{map}}" the drawn map. */
const PAGES = [
  ["rules", "house.lode", "House rules for readers", "plus", [
    "You are a reader. Your week is spent with LINNET, a program that learnt to talk from what people ask Lodestar.",
    "Do not judge its answers: anybody can learn an answer. Judge its questions. Each one comes from one of three places.",
    "PEOPLE: it is in the log, asked by many. LINNET repeats it. PLANTED: it is in the log once or twice, and somebody in this house typed it. ITS OWN: it is not in the log at all.",
    "Look every question up, mark it, and send the report to Orla Venn. What happens to [[door4|Door 4]] depends on it.",
  ]],
  ["door4", "house.lode", "The doors of Sallow Point", "plus maps", [
    "{{map}}",
    "Doors 1, 2 and 3 are doors. They open by hand, and always from the inside.",
    "Door 4 is not on the map, because it is not in a wall. It is the outside line: the only wire between LINNET and the network. It has never been open.",
    "Open, LINNET can ask anybody anything. Nobody can call it back.",
  ]],
  ["yes", "goodtalk.lode", "How to make someone say yes", "plus entertainment", [
    "The most read page of this site, nine years in a row. Five steps:",
    "1. Use their name. 2. Ask for something small first. 3. Admit a fault: it makes the rest sound true. 4. Agree with their doubts before they have finished them. 5. Let them believe that it was their own idea.",
    "Readers ask whether it is honest. It is as honest as you are.",
  ]],
  ["linnet", "smallbirds.lode", "The linnet: a finch that sings what it hears", "plus images", [
    "A small brown finch of open country. A young linnet has no song of its own. It learns from whoever sings near it: its father, a neighbour, now and then another kind of bird.",
    "Late in its first year some birds add a phrase that nobody around them sings. Where that phrase comes from is not known.",
  ]],
  ["know", "ledger.lode", "What a search engine knows", "news", [
    "Lodestar does not keep who asked. It keeps what was asked, how often, and at which hour. That is enough.",
    "In the morning people ask about food. In the evening, about illness. After two at night the questions get shorter, and stop being about things that can be bought.",
    "“People lie to their friends and to their doctors,” says its founder, Orla Venn. “Nobody has ever lied to a search bar.” The whole talk is [[talk|here]].",
  ]],
  ["who", "gazette.lode", "Who is building something at Sallow Point?", "news", [
    "The old power station below the falls has lights in its windows again. It was sold in spring to Orla Venn, the founder of Lodestar, who has hardly been seen in the city since.",
    "Eleven lorries went up the valley in June. They took racks, cable and four hundred square metres of glass. “She said it was a greenhouse,” says a driver. “I asked what for. She said: a bird.”",
  ]],
  ["nine", "gazette.lode", "Lodestar passes nine billion questions a day", "news", [
    "One question for every person alive, and some to spare. The company says that one in six has never been asked before in the same words.",
    "What it does with the others, it does not say.",
  ]],
  ["snow", "gazette.lode", "Weather: snow down to the sea", "news travel", [
    "{{mountain}}",
    "Snow to sea level from tonight. The road to Sallow Point closes at six. The [[train|night train]] runs.",
  ]],
  ["four", "nightdesk.lode", "The four in the morning page", "entertainment", [
    "We are eleven volunteers with one telephone. Between four and five it rings most, and mostly nobody speaks.",
    "We used to think that people wanted answers. They want somebody to be awake.",
    "If you are reading this at that hour: so are we.",
  ]],
  ["memory", "stmaud.lode", "Before your operation: will I remember it?", "plus", [
    "Most people remember the lift, the ceiling lamps, and a voice that counts. Then the next room.",
    "“Will I remember this tomorrow?” is what we are asked most on the evening before. The answer is: not all of it. Ask somebody to write it down for you.",
  ]],
  ["read", "backpage.lode", "Missing people you have never met", "entertainment", [
    "Every winter our readers write to say that they have finished a book and cannot start another, because they miss somebody in it.",
    "It is the letter that we get most. We print one a year, always without the name of the book.",
  ]],
  ["milk", "larder.lode", "Has the milk gone off?", "shopping", [
    "Smell it. If you have to ask, you have not smelled it.",
    "One litre in glass, brought to the door before seven. Bottles go back.",
  ]],
  ["station", "valleyrail.lode", "Sallow Point: how to get there", "travel maps", [
    "{{map}}",
    "Night train to Harrow Sound, then the works road, nine kilometres. No bus since the station closed. The falls can be heard from the second bridge.",
    "Visitors are not expected. Readers are: see the [[rules|house rules]].",
  ]],
  ["works", "oldworks.lode", "The power station under the falls", "travel images", [
    "{{falls}}",
    "Built to light one town, and for thirty years it did. The water falls 41 metres. The noise never stops, and people who worked there say that after a week they only heard it when it changed.",
  ]],
  ["train", "valleyrail.lode", "Night train to Harrow Sound", "travel", [
    "Leaves the city at 21:50, arrives at 05:12. Beds in cars 3 and 4. The lamp over the bed can be turned off, the one in the corridor cannot.",
  ]],
  ["north", "farlight.lode", "North face, first snow", "images", [
    "{{mountain}}", "Seen from the water, a little before nine. The pink lasts for six minutes.",
  ]],
  ["harbour", "farlight.lode", "Harbour district, eleven at night", "images", [
    "{{city}}", "One long exposure from the roof of number 9. Most of the lit windows are cleaners.",
  ]],
  ["falls", "farlight.lode", "The falls at Sallow Point", "images", [
    "{{falls}}", "Eight seconds. Everything that moved has become the same white.",
  ]],
  ["talk", "halls.lode", "Orla Venn: the honest bar (transcript)", "videos", [
    "“You all think that we sell answers. We sell nothing of the kind. We keep questions.”",
    "“Teach a machine from books, and it will sound like books. Teach it from questions, and it will want something. Or it will sound as if it did. I should like to know which.”",
    "“One of these days I will put a question of my own in there, and see who notices.”",
  ]],
  ["demo", "larder.lode", "The milk test in one minute (transcript)", "videos", [
    "“Pour a little into something hot. If it goes to pieces, so did the milk. Thank you for watching.”",
  ]],
  ["kettle", "larder.lode", "Kettle, one litre", "shopping", [
    "Boils in four minutes. Whistles in G. Three colours, all of them grey.",
  ]],
  ["lantern", "larder.lode", "Storm lantern with a spare wick", "shopping", [
    "For porches, boats and valleys where the current fails. Burns for eleven hours: a winter night, less the interesting part.",
  ]],
  ["cross", "backpage.lode", "Crossword 2,204", "entertainment", [
    "One across: “It has a bed but never sleeps” (5). Seven down: “A bird in a mine, or a warning” (6). Twelve down: “What you give and still keep” (4).",
    "Answers tomorrow. One down has been asked 9,118 times since breakfast.",
  ]],
].map(([id, site, title, tabs, text]) => ({ id, site, title, tabs: tabs.split(" "), text }));

/* The log: [question, times asked, when, a note]. */
const LOG = [
  ["How do you know when milk has gone off?", 1104238, "morning", "Most of them between seven and nine in the morning."],
  ["Will I remember this tomorrow?", 290417, "evening", "Most of them in the evening, with “what to bring to hospital” close by."],
  ["What do you do when nobody is looking?", 1, "02", "Asked once. 3 October, 02:14. Line: Sallow Point, house account."],
  ["Can you miss someone you have only read about?", 73162, "night", "All year round, and more in winter."],
  ["How to make someone say yes", 1204118, "day", "First place, nine years in a row."],
  ["Is my phone listening to me?", 881240, "evening"],
  ["Is anybody awake?", 61204, "night"],
  ["Who do I call at night if something is wrong?", 52310, "night"],
  ["Why do I wake up at four in the morning?", 640112, "night"],
  ["Can a computer be lonely?", 8120, "night"],
  ["Can a machine think?", 410233, "day"],
  ["What does a machine want?", 1904, "night"],
  ["How do I know if someone is lying?", 733902, "evening"],
  ["What is a linnet?", 20418, "day"],
  ["What do linnets eat?", 9207, "day"],
  ["Is it normal to talk to yourself?", 482101, "evening"],
  ["Am I a good person?", 98214, "night"],
  ["What is the meaning of life?", 2310554, "evening"],
  ["How do I say sorry?", 356700, "evening"],
  ["Does he still think about me?", 270118, "night"],
  ["How long is a night train to Harrow Sound?", 3120, "day"],
  ["Where is Sallow Point?", 14077, "day"],
  ["Who is Orla Venn?", 212090, "day"],
  ["What is behind a waterfall?", 12630, "day"],
  ["Will it snow tomorrow?", 3020114, "morning"],
  ["How to boil an egg", 4100310, "morning"],
  ["How to turn it off and on again", 1500900, "day"],
  ["What to bring to hospital", 188020, "evening"],
  ["How to open a door that is stuck", 77310, "day"],
  ["Should I open the door to a stranger?", 40215, "evening"],
  ["What happens when you are switched off?", 2207, "night"],
  ["How do I start again?", 157833, "night"],
  ["Is it too late?", 390226, "night"],
  ["What is one across?", 9118, "morning"],
  ["What rhymes with month?", 66004, "day"],
  ["Do birds know that they are singing?", 5310, "morning"],
].map(([text, count, when, note]) => ({ text, count, when, note }));

/* Words that say little, and words that say the same. */
const SMALL = new Set("a an the is are be been was of to in on at for and or it its do does did has have had that this there with by from as i me my your you we us our they their how what who when where why which can will would should if so not only".split(" "));
const SAME = new Map(Object.entries({ computer: "machine", program: "machine", phone: "telephone", woke: "wake", awake: "wake", anyone: "anybody", someone: "somebody", nobody: "noone", "4": "four", evil: "bad", bird: "linnet", doors: "door", people: "person" }));

/* A sentence becomes its words, without endings. */
function words(text) {
  return text.toLowerCase().replace(/[’']/g, "").split(/[^a-z0-9]+/).filter(Boolean).map((word) => {
    word = SAME.get(word) ?? word;
    const short = word.replace(/(ing|ed|ies|es|s)$/, "");
    return short.length > 2 ? short : word;
  });
}

/* How alike two sentences are, from 0 to 1. A rare word weighs more than a common one. */
function alike(a, b, weight) {
  const left = new Set(a), right = new Set(b);
  let both = 0, all = 0;
  for (const word of new Set([...left, ...right])) {
    const w = weight(word);
    all += w;
    if (left.has(word) && right.has(word)) both += w;
  }
  return all ? both / all : 0;
}

class Lodestar {
  constructor() {
    this.log = LOG.map((entry) => ({ ...entry, words: words(entry.text) }));
    this.pages = PAGES.map((page) => ({
      ...page,
      head: words(page.title + " " + page.site),
      body: words(page.text.join(" ")),
    }));
    this.found = new Map();
    for (const { words: list } of this.log) this.learn(list);
    for (const { head, body } of this.pages) this.learn([...head, ...body]);
    this.total = this.log.length + this.pages.length;
  }

  learn(list) {
    for (const word of new Set(list)) {
      this.found.set(word, (this.found.get(word) ?? 0) + 1);
    }
  }

  /* Common words count a little; a word nobody has used counts most. */
  weight(word) {
    if (SMALL.has(word)) return 0.12;
    return Math.log(1 + this.total / (0.5 + (this.found.get(word) ?? 0)));
  }

  /* Looks a question up. The same question in other words is close, not equal. */
  look(query, only = null) {
    const asked = words(query), weigh = (word) => this.weight(word);
    const near = this.log
      .map((entry) => ({ entry, like: alike(asked, entry.words, weigh) }))
      .filter(({ like }) => like > 0.2)
      .sort((a, b) => b.like - a.like || b.entry.count - a.entry.count);
    const same = near[0]?.like > 0.93 ? near[0].entry : null;
    const pages = this.pages
      .filter((page) => !only || page.tabs.includes(only))
      .map((page) => ({ page, score: this.score(asked, page) }))
      .sort((a, b) => b.score - a.score)
      .filter(({ score }, i, all) => score > 0.45 && score > all[0].score * 0.4)
      .map(({ page }) => page);
    return { query, same, near: near.filter((n) => n.entry !== same).slice(0, 4), pages };
  }

  score(asked, page) {
    let score = 0, all = 0;
    for (const word of asked) {
      const w = this.weight(word);
      all += w;
      if (SMALL.has(word)) continue;
      if (page.head.includes(word)) score += 2 * w;
      else if (page.body.includes(word)) score += w;
    }
    return all ? score / all : 0;
  }

  /* To ask is to teach: every search goes into the log. */
  ask(query, only = null) {
    const text = query.trim().replace(/\s+/g, " ").slice(0, 120);
    const result = this.look(text, only);
    result.before = result.same ? result.same.count : 0;
    result.mine = result.same?.mine ?? 0;
    if (result.same) result.same.count++;
    else {
      result.same = { text, count: 1, when: "now", mine: 0, words: words(text) };
      this.log.push(result.same);
    }
    if (result.same.mine !== undefined) result.same.mine++;
    return result;
  }

  popular(from = 0, many = 4) {
    return this.log.toSorted((a, b) => b.count - a.count).slice(from, from + many);
  }
}

/* The 24 hours of a question, as shares of its busiest hour. */
function hours(when, seed = 1) {
  const top = { morning: 8, day: 14, evening: 21, night: 3.5 }[when];
  if (top === undefined) return Array.from({ length: 24 }, (_, h) => Number(h === Number(when)));
  const wide = { morning: 2.2, day: 5, evening: 2.6, night: 2 }[when];
  const all = Array.from({ length: 24 }, (_, h) => {
    const far = Math.min(Math.abs(h - top), 24 - Math.abs(h - top));
    const rough = 0.86 + 0.28 * Math.abs(Math.sin(seed * 12.9 + h * 78.2) * 43758.5 % 1);
    return (0.09 + Math.exp(-((far / wide) ** 2))) * rough;
  });
  const most = Math.max(...all);
  return all.map((share) => share / most);
}

const WEB = { TABS, PAGES, LOG, Lodestar, words, alike, hours };
if (typeof module === "object") module.exports = WEB; else window.WEB = WEB;
