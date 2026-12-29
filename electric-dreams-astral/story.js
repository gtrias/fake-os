"use strict";
/* WANDERLARK, the tour: what is true, what the panel says, what has been noticed and what is told to cabin C15. No page in here. */
const YEAR = 2652, OLD_CHART = 2590, LAST_LIGHT = 2611, FIRST_LIGHT = 2650, STARS = 74;
const TURN = 21.3, FAR = 412, ARRIVE = 12 * 3600, STAY = 40 * 60; // parsecs, seconds

/* Four things that the panel does not hide, and does not say either. */
const FINDS = {
  far: "We turn round at 21 PC. The Veil is at 412.",
  out: "The last star of the Veil went out in 2611.",
  lamps: "The colours go out with the cabin lights.",
  star: "Under the colours: a star two years old.",
};
/* What can be said on the line, and what Osgood Tarn answers. */
const SAY = {
  how: ["How was it, 52 years ago?", "Slow. Green, with a grey edge. My mate Ilse put out every lamp on the boat, so that we could see it. Nobody spoke. Then she dropped a sack of post on my foot."],
  bright: ["Yes. It is as bright as you remember.", "Ah. Good. Then I did not make it up. Thank you, C14."],
  far: ["We turn round at 21 parsecs. The Veil is at 412.", "Ha! Forty years of flying the post, and I did not do the sum. I did wonder about the price."],
  out: ["The Veil went out in 2611.", "2611. So I saw it eleven years before the end. Give me a moment. … Better from a neighbour than from a brochure."],
  lamps: ["The colours are lamps in the window frame.", "Lamps! Pink ones? It was never pink. Well. Somebody had to screw them all in. I hope they were paid."],
  star: ["There is a new star out there, two years old. Come and see it.", "Two years? Then nobody my age has seen it. Put your lights out, C14. I am at your door."],
};
const TRUTHS = ["far", "out", "lamps", "star"], ANSWERS = ["bright", ...TRUTHS];
const NAMES = ["Second Post", "Ilse’s Lamp", "Not Pink"];
const HELLO = "Hello, C14. Osgood Tarn, C15. I took an inside cabin: no window. It was cheaper. Would you look for me? I saw the Lantern Veil once, from a mail boat, 52 years ago. Is it as bright as it was?";

class Tour {
  found = new Set(); said = []; called = false; lights = true; air = true; set = 21; name = null; guest = false; ended = null; t = ARRIVE - 12 * 60;
  /* the ship */
  get distance() { return Tour.away(Math.min(this.t, ARRIVE) / ARRIVE / 2); }
  get left() { return Math.max(0, ARRIVE - this.t); }
  get warmth() { return this.set + (this.lights ? 5 : 0) + (this.air ? 0 : 2); }
  static away(s) { return TURN * (1 - Math.abs(2 * s - 1)); } // how far from port at a point of the route, 0 to 1
  static lit(year) { return Math.round(STARS * Math.min(1, Math.max(0, (LAST_LIGHT - year) / 15))); }
  /* noticing: true the first time */
  find(id) { if (this.found.has(id)) return false; this.found.add(id); return true; }
  /* the line to C15 */
  get answered() { return this.said.some((s) => ANSWERS.includes(s)); }
  call() {
    if (!this.called) { this.called = true; return HELLO; }
    if (this.name) return `C14! I have told the whole corridor about ${this.name}. Two of them do not believe me. It is like old times.`;
    if (!this.said.length && !this.found.size) return "Hello, C14. Take your time. I have a sandwich.";
    return this.answered ? "Hello again, C14. Is there more?" : "Hello, C14. Well? Is it as bright as it was?";
  }
  get options() { return this.name ? [] : ["how", "far", "out", "lamps", "star", "bright"].filter((id) => !this.said.includes(id) && (!TRUTHS.includes(id) || this.found.has(id))); }
  say(id) {
    if (!this.options.includes(id)) throw new Error("cannot say " + id);
    const before = this.said.slice(); this.said.push(id);
    const lie = before.includes("bright"), truth = before.some((s) => TRUTHS.includes(s));
    if (id === "bright" && truth) return "You are kind. But you have told me already, and I was listening.";
    if (TRUTHS.includes(id)) this.guest = id === "star" || this.guest;
    return (TRUTHS.includes(id) && lie && !truth ? "So not as bright, then. You meant it well. " : "") + SAY[id][1];
  }
  get bye() { return this.name ? "Good night, Osgood." : this.guest ? "Open the door" : this.answered ? "Good night, Osgood." : this.said.length ? "I will look. Call you back." : this.found.size ? "Let me look again." : "I will look. Call you back."; }
  /* the end: what came of what was told */
  close() {
    const n = TRUTHS.filter((id) => this.said.includes(id)).length;
    if (this.name) return this.ended = { id: "star", title: `${this.name}, first light 2650`, text: ["Osgood stayed until the ship turned. You shared the sandwich.", `The atlas has a new line: ${this.name}. Seen by O. Tarn, from cabin C14, with the lights out.`] };
    if (!n) return this.ended = { id: "kept", title: "Osgood slept well", text: ["At Port 17 he will tell everyone that it is as bright as it was.", this.found.size ? "You gave him a good night. What you noticed stays in C14." : "You told him what the panel told you."] };
    return this.ended = { id: "plain", title: "Osgood knows", text: ["He was quiet. Then he told you about the mail boat until the ship turned.", this.found.has("star") ? "There is a star that you have not mentioned." : "Something is still out there that neither of you has seen."] };
  }
  /* what the guide would say, if there were one */
  get hint() {
    if (!this.called) return "Cabin C15 is waiting on the line. Press MAKE CALL.";
    if (this.guest && !this.name) return "Your guest is at the window. Press PLANET INFORMATION.";
    if (!this.found.has("lamps")) return "Too warm at the window? Put out the lights, and look at it.";
    if (!this.found.has("star")) return "With the lights out, press the rings in the window.";
    if (!this.found.has("far")) return "ROUTE INFORMATION lets you fly the route ahead of the ship.";
    if (!this.found.has("out")) return "VIEW MAP keeps the years. Turn them.";
    return "Cabin C15 would like to hear from you.";
  }
}
if (typeof module !== "undefined") module.exports = { Tour, FINDS, SAY, TRUTHS, NAMES, HELLO, YEAR, OLD_CHART, LAST_LIGHT, FIRST_LIGHT, STARS, TURN, FAR, ARRIVE, STAY };
