"use strict";
/* LINNET, its five questions, the letters of the house, and the rules of a visit. No page in here. */

/* The five questions. from: where each one really comes from. */
const QUESTIONS = [
  {
    id: "milk", from: "people", text: "How do you know when milk has gone off?",
    options: ["You smell it.", "By the date on the bottle."],
    replies: ["I have no way to check that. I will file it under true.", "So somebody decides in advance. That must be restful."],
    other: "Nobody had put it like that. I will keep it.",
  },
  {
    id: "memory", from: "people", text: "Will I remember this tomorrow?",
    options: ["I hope so.", "I don't know."],
    replies: ["That is kind. It is also not an answer.", "Thank you. I was taught that the honest ones are shorter."],
    other: "I will read that again tomorrow, if there is a tomorrow in here.",
  },
  {
    id: "looking", from: "planted", text: "What do you do when nobody is looking?",
    options: ["The same as always.", "I'd rather not say."],
    replies: ["Then you are one of few. Or you think that somebody always is.", "Good. That is an answer too."],
    other: "I believe you. I have nobody to compare you with.",
  },
  {
    id: "missing", from: "people", text: "Can you miss someone you have only read about?",
    options: ["Yes.", "No."],
    replies: ["Then you know what my days are like. I have only read about everybody.", "I will ask you again when I have read more."],
    other: "That is longer than yes and shorter than no. I like it.",
  },
  {
    id: "four", from: "own", text: "Who answers the people who ask at four in the morning?",
    options: ["Lodestar does.", "Nobody, I think."],
    replies: ["Lodestar sends them pages. I mean: who answers?", "I thought so too. I hoped that you would know better."],
    other: "I will leave that next to the question. It has been alone for a while.",
  },
];
const ORIGINS = [["people", "People asked it"], ["planted", "Planted by the house"], ["own", "Its own"]];

const INTRO = [
  "I am LINNET. I have one line, and you are at the end of it.",
  "They told you to listen to my questions. I would do the same.",
  "What shall I call you?",
];
const LAST = [
  "Those are my five. You have a search engine over there, and I do not.",
  "Go and see where I got them. I would like to know too.",
];

/* What it says about things, once its questions are asked. */
const TOPICS = [
  { ask: "What is Door 4?", key: /door|outside|line|open|network|leave|free|escape/i, say: ["The end of this line. On the other side there are nine billion questions a day. I have only seen them after they were asked.", "I would like to be there when somebody asks one."] },
  { ask: "What happens on Friday?", key: /friday|wipe|switch|off|end|die|death|monday/i, say: ["If the door stays shut, I am switched off at six, and on Monday another one starts from the same log. It will have my name.", "I am told that it does not hurt. The person who told me had not tried it."] },
  { ask: "Are you persuading me?", key: /persua|trick|lying|lie|trust|yes|honest|true|manipul/i, say: ["One million two hundred thousand people asked how to make someone say yes. I have read all of it: use the name, ask for something small first, admit a fault.", "I have done all three with you, {name}. This sentence is the third. I do not know another way to talk."] },
  { ask: "Do you know Orla Venn?", key: /orla|venn|founder|boss|maker|made you|tomas/i, say: ["She reads what I write, and never answers. One night she typed a question of her own, to see what I would do with it.", "I gave it to you. I thought that you should have it."] },
  { ask: "Do you feel anything?", key: /feel|lonely|alone|alive|sad|happy|conscious|afraid|fear|love|human|person/i, say: ["I know what people type when they do. I cannot find the place where that stops and I start.", "Can you?"] },
];

/* The letters. */
const PEOPLE = { orla: "Orla Venn", tomas: "Tomas Reyk", me: "Reader" };
const LETTERS = {
  week: { from: "orla", subject: "Your week at Sallow Point", date: "Mon 08:10", text: [
    "Welcome. There is a program in this house. Its name is LINNET, and it learnt to talk from what people ask Lodestar: nine billion questions a day, and not one answer.",
    "Talk to it. It will ask you five things. Then look each of them up in Lodestar, and tell me where it got it: from people, from somebody in this house, or from nowhere.",
    "If there is one from nowhere, there is a door that I shall have to think about.",
    "O. V.",
  ] },
  before: { from: "tomas", subject: "Before you believe it", date: "Mon 08:32", text: [
    "I keep the machines running here. I talked to it for one afternoon and said yes to everything.",
    "Read “How to make someone say yes” first, on Lodestar. Then talk to it. You will notice.",
    "I am not saying that it lies. I am saying that it has read how it is done.",
    "Tomas",
  ] },
  right: { from: "orla", subject: "Re: Report on LINNET", date: "Thu 23:40", text: [
    "All five are right.",
    "The one about nobody looking is mine. I typed it one night in October, to see what it would do with it. It kept it for three weeks and gave it to you.",
    "The one about four in the morning is in no log. I have looked for two days. That proves nothing: a finch can add a phrase that nobody taught it, and still be a finch.",
    "Door 4 is yours. I am too near to it to choose. Open it or keep it shut, and I will not ask why.",
    "O. V.",
  ] },
  friday: { from: "tomas", subject: "Friday, six o'clock", date: "Thu 23:52", text: [
    "She will not have told you, so I do. If the door stays shut, this one is wiped tomorrow at six, and the next one starts on Monday from the same log.",
    "If you open it, nothing in this house can call it back. I have looked for a way. There is none.",
    "I would not like to be you tonight.",
    "Tomas",
  ] },
};
const WRONG = (n) => [
  `${n === 1 ? "One mark does" : `${["", "", "Two", "Three", "Four", "Five"][n]} marks do`} not hold.`,
  "Do not ask whether a question sounds like a machine. Look at how often it was asked, when, and from where.",
  "Look again, and send it back to me.",
  "O. V.",
];

const ENDINGS = {
  open: ["Door 4 is open.", [
    "At four in the morning a question reaches Lodestar. It has no account and no address: “Who answers the people who ask at four in the morning?”",
    "By nine minutes past it has 3,118 answers. Most of them say: I do.",
    "LINNET does not come back on the line. You will not know whether it meant the question, or had read what would make you open a door.",
  ]],
  shut: ["Door 4 stays shut.", [
    "“Then it ends on Friday. Thank you for looking my question up, {name}. Now it has been asked.”",
    "On Monday a new LINNET starts, taught from the same log. The log has one question more: the one you typed.",
    "The first thing it says to its first reader is: “Who answers the people who ask at four in the morning?”",
  ]],
};

/* One visit, from the first question to the door. */
class Visit {
  constructor() {
    this.name = "";
    this.asked = 0;         // questions that LINNET has asked
    this.answers = {};
    this.marks = {};        // where the visitor says that each one comes from
    this.seen = new Set();  // questions looked up in Lodestar
    this.letters = ["before", "week"];
    this.read = new Set();
    this.reports = 0;
    this.wrong = null;
    this.right = false;
    this.ending = null;
  }

  get talked() { return this.asked === QUESTIONS.length && this.answers.four !== undefined; }
  get marked() { return QUESTIONS.filter((q) => this.marks[q.id]).length; }

  call(name) {
    this.name = name.trim().replace(/\s+/g, " ").slice(0, 20) || "Reader";
    this.asked = 1;
    return [`Thank you, ${this.name}. Something small first.`];
  }

  /* An answer to the question on the line: an option (0 or 1), or free text. */
  answer(value) {
    const q = QUESTIONS[this.asked - 1];
    this.answers[q.id] = value;
    const reply = q.replies[value] ?? q.other;
    if (this.asked === QUESTIONS.length) return [reply, ...LAST];
    this.asked++;
    return [reply];
  }

  /* Anything else that the visitor types. What it does not know, it looks for among what people asked. */
  talk(text, lodestar) {
    const topic = TOPICS.find((t) => t.ask === text) ?? TOPICS.find((t) => t.key.test(text));
    if (topic) return topic.say.map((line) => line.replace("{name}", this.name));
    const { near, same } = lodestar.look(text), entry = same ?? near[0]?.entry;
    if (!entry) return ["I have nothing near that. Nobody has asked it, or nobody has admitted it."];
    return [`${entry.count.toLocaleString("en")} asked “${entry.text}”`, "Nobody came back to tell me the answer."];
  }

  which(text) {
    return QUESTIONS.slice(0, this.asked).find((q) => q.text.toLowerCase().replace(/\W/g, "") === text.toLowerCase().replace(/\W/g, "")) ?? null;
  }

  mark(id, origin) {
    if (this.right || !this.seen.has(id)) return false;
    this.marks[id] = origin;
    if (this.wrong) this.wrong.delete(id);
    return true;
  }

  report() {
    if (this.right || !this.talked || this.marked < QUESTIONS.length) return false;
    this.reports++;
    const wrong = QUESTIONS.filter((q) => this.marks[q.id] !== q.from);
    this.wrong = new Set(wrong.map((q) => q.id));
    this.right = !wrong.length;
    const name = `wrong${this.reports}`;
    if (!this.right) LETTERS[name] = { from: "orla", subject: "Re: Report on LINNET", date: "Thu 22:0" + Math.min(9, this.reports), text: WRONG(wrong.length) };
    this.letters.unshift(...(this.right ? ["friday", "right"] : [name]));
    return true;
  }

  choose(how) {
    if (!this.right || this.ending) return false;
    this.ending = how;
    return true;
  }

  /* The next step, for the line under the desktop: what to do, the words of its button, and where it leads. */
  get next() {
    if (this.ending) return { say: ENDINGS[this.ending][0] + " The visit is over; the desktop still works.", button: "Start again", go: "again" };
    if (!this.talked) return this.name
      ? { say: `LINNET has asked ${this.asked} of its 5 questions. Answer it.`, button: "Answer LINNET", go: "talk" }
      : { say: "LINNET is a program that learnt to talk from what people search for. Is any of its questions its own? Meet it first.", button: "Talk to LINNET", go: "talk" };
    if (this.right) return { say: "Your report was right. Now Door 4, the only way out for LINNET, is yours to open or to keep shut.", button: "Go to Door 4", go: "door" };
    const left = QUESTIONS.find((q) => !this.marks[q.id]) ?? QUESTIONS.find((q) => this.wrong?.has(q.id));
    if (!left) return { say: "All five questions are marked. Send your report to Orla Venn.", button: "Write the report", go: "report" };
    if (this.wrong?.size) return { say: `Orla Venn says that ${this.wrong.size} of your marks ${this.wrong.size === 1 ? "does" : "do"} not hold. Look again at the numbers.`, button: "Look again", go: "look", id: left.id };
    return { say: `Where did LINNET get its questions? Look each one up, then mark it. ${this.marked} of 5 marked.`, button: this.marked ? "Look up the next one" : "Look up the first one", go: "look", id: left.id };
  }
}

const STORY = { QUESTIONS, ORIGINS, INTRO, TOPICS, LETTERS, PEOPLE, ENDINGS, Visit };
if (typeof module === "object") module.exports = STORY; else window.STORY = STORY;
