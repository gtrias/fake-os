"use strict";
/* PLUMBLINE: the people, the cards, the files and the rules of the case. No page here, so test.js can run it alone.
   Everybody and every place is invented. Phone numbers are 555-01xx and line numbers come from the documentation ranges. */
const STORY = (() => {
  const TODAY = "1991-11-14", DIED = "1989-03-02";

  const AGENTS = {
    f: { first: "Maren", last: "FENWICK", job: "Field officer #M2207", line: "198.51.100.27", look: "fenwick" },
    t: { first: "Amos", last: "TREDWELL", job: "Supervisor #S0413", line: "192.0.2.13", look: "tredwell" },
  };

  /* Cards of people. grid: six short facts. rows: [id, label, value]; a value may have two lines. */
  const people = (amended) => ({
    "DOROTHEA VANCE": {
      first: "Dorothea", last: "VANCE", look: "vance", status: amended ? "Alive" : "Deceased",
      grid: ["Female", amended ? "61" : "58", "Grey", "Brown", "1M 63", "58KG"],
      rows: [["birth", "DATE OF BIRTH", "1930-04-17"], ["place", "PLACE OF BIRTH", "Low Harbour"], ["work", "OCCUPATION", "Piano tuner"], ["home", "LAST ADDRESS", "9 Kiln Lane, Gannet"], ["phone", "PHONE", "555-0148"], ["marital", "MARITAL STATUS", "Widowed"],
        ["death", "DATE OF DEATH", amended ? "None" : DIED], amended ? ["fixed", "CORRECTED", TODAY + ", N. Okell"] : ["paper", "CERTIFICATE", "8917-C"]],
    },
    "DOROTHEA VANE": {
      first: "Dorothea", last: "VANE", look: "vane", status: amended ? "Deceased" : "Alive",
      grid: ["Female", amended ? "58" : "61", "White", "Blue", "1M 55", "49KG"],
      rows: [["birth", "DATE OF BIRTH", "1930-04-17"], ["place", "PLACE OF BIRTH", "Low Harbour"], ["work", "OCCUPATION", "Seamstress"], ["home", "LAST ADDRESS", "4 Quay Street, Low Harbour"], ["phone", "PHONE", "Cut off, 1989-04-30"], ["marital", "MARITAL STATUS", "Single"], ["seen", "LAST SEEN", "1989-03-01, Low Harbour Hospital"],
        amended ? ["death", "DATE OF DEATH", DIED] : ["post", "LETTERS", "9 sent, 9 returned"]],
    },
    "EDWIN VANCE": {
      first: "Edwin", last: "VANCE", look: "edwin", status: "Deceased", grid: ["Male", "57", "Grey", "Green", "1M 78", "74KG"],
      rows: [["birth", "DATE OF BIRTH", "1926-10-08"], ["work", "OCCUPATION", "Piano maker"], ["home", "LAST ADDRESS", "9 Kiln Lane, Gannet"], ["marital", "MARRIED TO", "Dorothea Vance"], ["death", "DATE OF DEATH", "1984-01-20"]],
    },
    "ORRIN PELL": {
      first: "Orrin", last: "PELL", look: "pell", status: "Alive", grid: ["Male", "49", "Black", "Brown", "1M 81", "90KG"],
      rows: [["birth", "DATE OF BIRTH", "1942-06-30"], ["work", "OCCUPATION", "Ferry master"], ["home", "LAST ADDRESS", "The Slip House, Gannet Landing"], ["phone", "PHONE", "555-0110"], ["marital", "MARITAL STATUS", "Married"]],
    },
    "NIA OKELL": {
      first: "Nia", last: "OKELL", look: "okell", status: "Alive", grid: ["Female", "34", "Black", "Brown", "2M 41", "61KG"],
      rows: [["birth", "DATE OF BIRTH", "1957-02-11"], ["work", "OCCUPATION", "Beekeeper"], ["home", "LAST ADDRESS", "12 Mast Road, Sallow"], ["phone", "PHONE", "555-0172"], ["marital", "MARITAL STATUS", "Married to N. Okell"]],
    },
    "MAREN FENWICK": { first: "Maren", last: "FENWICK", look: "fenwick", status: "Alive", denied: true },
    "AMOS TREDWELL": { first: "Amos", last: "TREDWELL", look: "tredwell", status: "Alive", denied: true },
  });
  const GRID = ["SEX", "AGE", "HAIR", "EYES", "HEIGHT", "WEIGHT"];

  const VANS = {
    "GL 4180": { plate: "GL 4180", look: "van", status: "On the road", grid: ["1984-05-22", "Sand", "Corrie 900 Van"],
      rows: [["owner", "OWNER", "Dorothea Vance"], ["seller", "SOLD BY", "Marsh Motors\nSallow"], ["bought", "DATE OF PURCHASE", "1990-06-21"], ["test", "LAST ROAD TEST", "1991-07-03"], ["stolen", "STOLEN", "No"]] },
    "GL 4130": { plate: "GL 4130", look: "truck", status: "Scrapped", grid: ["1969-02-10", "Green", "Bullock 3 T"],
      rows: [["owner", "OWNER", "Orrin Pell"], ["seller", "SOLD BY", "Gannet Farm Stores"], ["bought", "DATE OF PURCHASE", "1977-09-01"], ["stolen", "STOLEN", "No"]] },
  };
  const VANGRID = ["FIRST SEEN", "COLOUR", "MODEL"];

  /* Files. [[id|text]] is a fact that can be linked. */
  const FILES = {
    Van: { kind: "photo", title: "VAN", note: "Gannet Landing, 05:55. The number plate is [[plate|GL 4180]]." },
    Pier: { kind: "photo", title: "PIER", note: "From the dashboard. On the back, in pencil: “Me and the good cake, [[date|1991-08-19]]”." },
    Letter: { kind: "letter", title: "LETTER", head: "SALLOW COUNTY REGISTRY", text: [
      "[[date|1991-11-04]]", "To Mrs Dorothea Vance, 9 Kiln Lane, Gannet",
      "Madam, we cannot renew your driving licence. ROLLCALL says that you died on 2 March 1989.",
      "Our clerk has looked at the paper. Certificate 8917-C was written for a [[name|Dorothea VANE]], of Quay Street. It seems to be on your card by mistake.",
      "We cannot change ROLLCALL from here, and it does not take letters from the dead. Please come in person and bring everything that has your name on it.",
      "[[address|County Registry, Holm Island]]", "Open from 08:00. The first ferry leaves Gannet Landing at [[ferry|06:15]]."] },
    First_day: { kind: "text", title: "FIRST DAY", head: "YOUR FIRST DAY AT THIS DESK", text: [
      "1. An officer calls. Pick up, read, answer.", "2. The yellow box at the top is the open question.", "3. The answer is always on this desk: in a file, or on a card of ROLLCALL (people) or WHEELBASE (vehicles).",
      "4. Press the yellow box, then press the answer. The line joins them, and the officer hears it.", "5. If you are lost, press the ? beside the question."] },
    About_ROLLCALL: { kind: "text", title: "ABOUT ROLLCALL", head: "HOW ROLLCALL FILES A PAPER", text: [
      "A paper that arrives without a number is put on a card by itself. ROLLCALL compares three things: the first name, the first three letters of the last name, and the date of birth.",
      "If the three agree, the paper is filed. Nobody is asked.", "Mistakes since 1974: none reported."] },
    Lunch: { kind: "text", title: "LUNCH", head: "LUNCH", text: ["Monday: soup.", "Tuesday: soup.", "Wednesday: the soup of Monday.", "Thursday: bring something."] },
  };
  const FOLDERS = { "": ["Documents", "Cases", "Trash"], Documents: ["First_day", "About_ROLLCALL"], Cases: [], Trash: ["Lunch"], "Cases/Landing": ["Van", "Pier", "Letter"] };

  /* Steps of the talk. f and t: a message. me: an answer to press; more than one is a choice. */
  const START = [
    { ring: "f" }, { f: "Desk? Fenwick, at Gannet Landing." }, { f: "There is a van by the ferry slip. Engine running, door open, nobody in it." }, { me: [["Is anybody hurt?"]] },
    { f: "I see no sign of it. The tea in the flask is still warm." }, { f: "I am sending you what I have." }, { files: "Landing" }, { f: "The plate is in the photo of the van. Whose is it?" }, { goal: 0 },
  ];

  const V = "people/DOROTHEA VANCE/", W = "people/DOROTHEA VANE/";
  const GOALS = [
    { id: "owner", ask: "Who owns the van?", about: "The van", target: ["Van", "vans/GL 4180/owner"], ok: { "vans/GL 4180/owner": "The van belongs to Dorothea VANCE." },
      hint: "The answer is on the card of the van. The photo shows its plate.",
      no: { "files/Van/plate": "That is the plate. Who does WHEELBASE say it belongs to?" },
      then: [{ f: "Vance. Good." }, { f: "Is she all right? Ask ROLLCALL." }, { goal: 1 }] },
    { id: "status", ask: "Is she alive?", about: "Dorothea Vance", target: [V + "status"], ok: { [V + "status"]: "ROLLCALL says that she is deceased.", [V + "death"]: "ROLLCALL says that she died on 2 March 1989." },
      hint: "Her card in ROLLCALL has a status.",
      then: [{ f: "Dead since 1989." }, { f: "Then who made this tea?" },
        { me: [["The card must be wrong.", [{ f: "I think so too. But Tredwell will not take my word against a card." }]], ["Perhaps the van was stolen.", [{ f: "With her reading glasses on the seat, and her name in them?" }, { f: "I will not say that on the radio until I am sure." }]]] },
        { ring: "t" }, { t: "Okell. Fenwick wants a boat for a woman who is dead." }, { t: "ROLLCALL has been right since 1974. A card against a cup of tea?" }, { me: [["What would you accept?", [{ t: "A date. Show me one thing that she did after she died." }]], ["I would believe the tea.", [{ t: "I cannot sign tea. Show me a date: one thing that she did after she died." }]]] }, { goal: 2 }] },
    { id: "proof", ask: "Prove the card wrong", about: "The card", target: ["files/Pier/date"], who: "t",
      ok: { "vans/GL 4180/bought": "She bought the van in June 1990.", "files/Pier/date": "This is her, with a cake, in August 1991.", "files/Letter/date": "The county wrote to her ten days ago." },
      hint: "Look for a date after 2 March 1989: on the card of the van, or in the files from Fenwick.",
      no: { [V + "death"]: "That is the card again. It cannot be its own witness.", [V + "status"]: "That is the card again. It cannot be its own witness.", "vans/GL 4180/test": "The van passed a test. Anybody can drive a van to a test." },
      then: [{ t: "Hm." }, { t: "The dead do not do that." }, { t: "Then somebody else died that day, and we wrote it on the wrong card. Whose death was it?" }, { goal: 3 }] },
    { id: "whose", ask: "Whose death was it?", about: "The certificate", target: ["Letter", W + "name"], who: "t",
      ok: { [W + "name"]: "Dorothea VANE. One letter apart, and born on the same day.", [W + "birth"]: "Dorothea VANE. One letter apart, and born on the same day.", [W + "seen"]: "Dorothea VANE. She was in hospital the day before.", [W + "post"]: "Dorothea VANE. Nine letters, and nobody asked why they came back." },
      hint: "The letter of the county has a name. Look that name up in ROLLCALL.",
      no: { "files/Letter/name": "That is a name in a letter. Is there such a person in ROLLCALL?", [V + "paper"]: "The number I have. I need the person." },
      then: [{ t: "So one woman died and nobody noticed. And one woman lives and nobody believed her." }, { t: "Fenwick can have her boat. Tell her where to go." }, { back: "f" }, { f: "I heard. So where does she go at six in the morning, with no licence and the engine running?" }, { goal: 4 }] },
    { id: "where", ask: "Where is she going?", about: "Dorothea Vance", target: ["files/Letter/address"], ok: { "files/Letter/address": "To the County Registry, on Holm Island. They told her to come in person.", "files/Letter/ferry": "She was late for the ferry of 06:15. She is going to the registry on Holm Island." },
      hint: "Somebody asked her to come. Read the letter again.",
      no: { [V + "home"]: "I knocked there. The cat is in, she is not." },
      then: [{ f: "She was so afraid to miss it that she left the engine on." }, { f: "Taking the next boat." }, { gap: "40 minutes later" }, { f: "Found her. First in the queue, with a bag of papers and two years of being polite." }, { f: "She asks if the computer will believe her now." }, { me: [["Tell her: in a moment."]] }, { goal: 5 }] },
    { id: "right", ask: "Put her card right", about: "Dorothea Vance", target: [V + "status"], ok: { [V + "status"]: "Her card says ALIVE now.", [V + "death"]: "Her card says ALIVE now." }, amend: true,
      hint: "Join the question to the status on her card. This time the line writes.",
      no: { [W + "status"]: "That one changes too, as soon as you put hers right." },
      then: [{ f: "She says thank you. And that she knew." }, { f: "She also asks who else is on the wrong card." }, { me: [["Nobody has ever asked."], ["I will look up my own."]] }, { end: true }] },
  ];
  const WRONG = { f: ["That does not answer it, desk.", "Noted. But that is not what I asked."], t: ["That is not an answer, Okell.", "And what does that prove?"] };

  const plain = (s) => s.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();

  class Case {
    constructor() { this.queue = structuredClone(START); this.goal = null; this.amended = false; this.over = false; this.landed = false; this.links = []; this.misses = 0; }
    next() { return this.queue.shift(); }
    ahead() { return this.queue[0]; }
    choose(step, i) { const [, then] = step.me[i]; if (then) this.queue.unshift(...structuredClone(then)); }
    get question() { return this.goal === null ? null : GOALS[this.goal]; }
    cards(db) { return db === "people" ? people(this.amended) : VANS; }
    /* What a search finds: the key of a card, or null. A last name is enough when only one person has it. */
    find(db, text) {
      const want = plain(text), keys = Object.keys(this.cards(db)); if (!want) return null;
      const same = keys.find((k) => plain(k) === want || plain(k).replaceAll(" ", "") === want.replaceAll(" ", "")); if (same) return same;
      const turned = keys.find((k) => plain(k).split(" ").reverse().join(" ") === want); if (turned && db === "people") return turned;
      const last = keys.filter((k) => db === "people" && k.split(" ")[1] === want); return last.length === 1 ? last[0] : null;
    }
    /* Joins the open question to a fact. */
    link(fact) {
      const q = this.question; if (!q) return null;
      const say = q.ok[fact], who = q.who || "f";
      if (!say) return { ok: false, who, reply: (q.no && q.no[fact]) || WRONG[who][this.misses++ % 2] + (this.misses > 1 ? " Press the ? if you are lost." : "") };
      if (q.amend) this.amended = true;
      this.links.push([q.ask, say]); this.goal = null; this.queue = structuredClone(q.then);
      return { ok: true, who, about: q.about, say };
    }
    list(folder) { return folder === "Cases" && this.landed ? ["Landing"] : FOLDERS[folder]; }
  }
  const isFolder = (path) => path in FOLDERS;
  return { TODAY, AGENTS, GRID, VANGRID, FILES, FOLDERS, GOALS, Case, isFolder, plain };
})();
if (typeof module !== "undefined") module.exports = STORY;
