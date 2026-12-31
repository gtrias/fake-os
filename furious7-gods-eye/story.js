/* SKYGLASS — the case. What the machine believes, what the cameras saw, and what the visitor decides. No page is needed here.
   Everybody is invented and grown up: the youngest is 24, and the photograph shows a woman of 22. */
"use strict";
(function (root) {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const THEN = 22, LAMP = -40;                                             // in the photograph: her age, and the lamp at the left

  const NESSA = { peak: 1, notch: 1, scar: 1, cleft: 1, hair: "crop", wide: .94, jaw: .97, cheek: .5, lip: 1.1, nose: .95, noseW: .9, arch: .5 };
  const PEOPLE = [
    { id: "kit", name: "KIT ARDEN", age: 24, hair: "BLACK", place: "TRAM STOP", code: "K - 118", lamp: -38, face: .95, clear: 1, shows: .67, same: ["hair", "chin"], kind: "car", seed: 3,
      look: { peak: 1, cleft: 1, hair: "curls", wide: .94, jaw: .97, cheek: .6, lip: 1.2, nose: .92, noseW: .9, arch: .6, dark: .03, skin: .6 } },
    { id: "marta", name: "MARTA LOWE", age: 79, hair: "WHITE", place: "NIGHT MARKET", code: "K - 204", lamp: -42, face: .38, clear: 1, shows: .72, same: [], kind: "car", seed: 5,
      look: { hair: "short", wide: 1.0, jaw: 1.03, nose: 1.12, seed: 4, lip: .8 } },
    { id: "owen", name: "OWEN TRASK", age: 71, hair: "GREY", place: "BRIDGE TOLL", code: "K - 077", lamp: -8, face: .2, clear: 1, shows: .8, same: ["brow"], kind: "van", seed: 8,
      look: { man: 1, scar: 1, hair: "man", jaw: 1.1, wide: 1.02, nose: 1.12, noseW: 1.15, thick: 1.5, lip: .7, seed: 9, coat: .1 } },
    { id: "nessa", name: "N. ORDWAY", age: 82, hair: "WHITE", place: "FERRY PIER", code: "K - 131", lamp: 52, face: .97, clear: .72, shows: .95, same: ["hair", "ear", "brow", "chin"], kind: "van", seed: 2, look: NESSA },
    { id: "ida", name: "IDA FENN", age: 80, hair: "WHITE", place: "BUS DEPOT", code: "K - 162", lamp: 48, face: .33, clear: 1, shows: .74, same: ["chin"], kind: "van", seed: 6,
      look: { cleft: 1, hair: "bun", wide: .98, jaw: .95, nose: 1.0, noseW: 1.1, seed: 14, lip: .9, cheek: .8 } },
    { id: "rosa", name: "ROSA BIRCH", age: 47, hair: "BROWN", place: "HARBOUR OFFICE", code: "K - 090", lamp: 10, face: .3, clear: 1, shows: .82, same: ["hair"], kind: "car", seed: 7,
      look: { peak: 1, hair: "bob", wide: 1.02, jaw: 1.02, nose: .95, lip: 1, dark: .07, seed: 21, thick: 1.2 } },
  ];
  const MARKS = {
    hair: { key: "HAIRLINE", side: 0, word: "Hairline", yes: "the hair comes down to a point", no: "a straight line, no point" },
    ear: { key: "EAR", side: -1, word: "Ear", yes: "a piece is missing at the top", no: "a whole ear" },
    brow: { key: "EYEBROW", side: 1, word: "Eyebrow", yes: "a scar cuts through it", no: "no scar" },
    chin: { key: "CHIN", side: 0, word: "Chin", yes: "a dent in the middle", no: "no dent" },
  };
  const ORDER = Object.keys(MARKS);

  const STOPS = [
    { at: [1, 0], device: "SECURITY CAM", text: "A camera at the bakery. She buys two rolls, every day at seven. The machine has nine years of it." },
    { at: [2, 0], device: "CAR PHONE", text: "The telephone in her van. She sings while she drives. The machine keeps the song." },
    { at: [3, 0], device: "DOORBELL", text: "A doorbell. She leaves flowers at number nine and does not ring." },
    { at: [3, 2], device: "HARBOUR OFFICE FILE", text: "A letter from 41 years ago: “Please give my address to nobody.” And she is on Quay Square now, beside her van." },
  ];

  const title = (s) => s.toLowerCase().replace(/(^|[ .])[a-z]/g, (q) => q.toUpperCase());

  class Case {
    constructor() { this.years = 0; this.lamp = LAMP; this.phase = "ask"; this.n = -1; this.out = new Set(); this.seenMarks = {}; this.mark = null; this.step = 0; this.stopped = false; this.told = null; this.left = null; this.reply = ""; this.tries = 0; this.moved = { years: false, lamp: false }; }
    get person() { return PEOPLE[this.n] ?? null; }
    /* What the machine calls CONFIDENCE: mostly the age and the lamp, and very little face. */
    parts(p) { return { age: clamp(1 - (Math.abs(p.age - THEN - this.years) - 3) / 57), lamp: clamp(1 - (Math.abs(p.lamp - this.lamp) - 5) / 85), face: p.face }; }
    confidence(p) { const q = this.parts(p); return Math.round(100 * Math.min(.99, (.45 * q.age + .45 * q.lamp + .10 * q.face) * p.clear)); }
    /* how well the light setting fits the lamp of that camera, and how much of the face it lets us see */
    fit(p) { return clamp(1 - Math.max(0, Math.abs(p.lamp - this.lamp) - 6) / 62); }
    seen(p) { return Math.round(100 * p.shows * (.34 + .66 * this.fit(p))); }
    visible(p, m) { const s = MARKS[m].side, f = this.fit(p); return f > .55 || (s ? s * p.lamp > 20 : f > .3); }
    get best() { let b = -1; PEOPLE.forEach((p, i) => { if (!this.out.has(i) && (b < 0 || this.confidence(p) > this.confidence(PEOPLE[b]))) b = i; }); return b; }

    set(what, v) { if (what === "years") { this.years = clamp(Math.round(v / 5) * 5, 0, 60); this.moved.years = true; } else { this.lamp = clamp(Math.round(v / 5) * 5, -60, 60); this.moved.lamp = true; } this.reply = ""; if (this.mark) this.check(this.mark); }
    search() { if (!this.finding) return false; if (this.out.size === PEOPLE.length) { this.out.clear(); this.reply = "All six were ruled out, so they are back. Look at the dark faces again."; } else this.reply = ""; this.n = this.best; this.mark = null; this.phase = "match"; this.tries++; return true; }
    pick(i) { if (!this.finding || !PEOPLE[i]) return false; this.n = i; this.mark = null; this.phase = "match"; this.reply = ""; return true; }
    get finding() { return this.phase === "ask" || this.phase === "match"; }
    check(m) {
      const p = this.person; if (!p || this.phase !== "match") return null; this.mark = m; const w = MARKS[m], seen = this.visible(p, m), same = p.same.includes(m); this.reply = "";
      const all = this.seenMarks[p.id] ??= {}; if (seen) all[m] = same;
      return this.found = { mark: m, seen, same, text: `${w.word}. Photograph: ${w.yes}. Camera: ${!seen ? "too dark, so the machine drew that part itself. Move the light to its lamp." : same ? "the same." : w.no + "."}` };
    }
    count(p = this.person) { return p ? Object.values(this.seenMarks[p.id] ?? {}).filter(Boolean).length : 0; }
    differs(p = this.person) { const q = p && this.seenMarks[p.id]; return q ? ORDER.find((m) => q[m] === false) : undefined; }
    /* "It is her" */
    yes() {
      const p = this.person; if (!p || this.phase !== "match") return false;
      if (p.id !== "nessa") { const m = ORDER.find((k) => !p.same.includes(k)); this.out.add(this.n); this.reply = `Odile looks for a long time. “No. ${{ hair: "Her hair came down to a point.", ear: "Nessa lost a piece of that ear to a boat rope.", brow: "Nessa had a scar through the eyebrow." }[m]}”`; this.mark = null; return false; }
      if (this.count(p) < 3) { this.reply = `“How can you be sure?” asks Odile. Compare at least three marks (${this.count(p)} of 3 so far).`; return false; }
      this.phase = "trace"; this.step = 0; this.mark = null; this.reply = ""; return true;
    }
    no() { if (!this.person || this.phase !== "match") return false; this.out.add(this.n); this.mark = null; this.reply = ""; return true; }
    next() { if (this.phase !== "trace") return false; if (this.step < STOPS.length) this.step++; else this.phase = "tell"; return true; }
    stop() { if (this.phase !== "trace") return false; this.stopped = this.step < STOPS.length; this.phase = "tell"; return true; }
    tell(yes) { if (this.phase !== "tell") return false; this.told = !!yes; this.phase = "power"; return true; }
    power(off) { if (this.phase === "done") return false; this.left = !off; this.early = this.phase !== "power"; this.phase = "done"; return true; }
    get knows() { return this.step === STOPS.length; }

    /* the words beside the buttons */
    get title() {
      const p = this.person;
      switch (this.phase) {
        case "ask": return "Odile Marrack, 83, asks for Nessa Quill";
        case "match": return this.out.has(this.n) ? "Ruled out. Who is next?" : `${this.confidence(p)} % sure: ${title(p.name)}, ${p.age}`;
        case "trace": return this.step ? STOPS[this.step - 1].device[0] + STOPS[this.step - 1].device.slice(1).toLowerCase() : "It is Nessa. The machine does not stop";
        case "tell": return "Quay Square, now";
        case "power": return "One switch is left";
        default: return this.early ? "The machine is off" : this.told ? "Thursday, at the ferry" : "She is well";
      }
    }
    get text() {
      const p = this.person;
      switch (this.phase) {
        case "ask": return "They said goodbye at a ferry sixty years ago. This photograph is all she has. The machine can look through every camera in Port Ellery.";
        case "match": {
          if (this.reply) return this.reply; if (this.mark && this.found) return this.found.text;
          if (this.out.has(this.n)) return !this.moved.years ? "The photograph is sixty years old, and so is the face the machine looks for. Add the years, then search again." : !this.moved.lamp ? "The machine compared the lamps, not the faces. Move the light, or open a camera yourself." : "The number is highest where age and lamp agree. Open the lower ones yourself, and look at the marks.";
          if (this.differs()) return `One mark is different, whatever the number says. Is it her?`;
          if (this.count() >= 3) return `${this.count()} marks are the same. The name is not, but names change.`;
          if (Math.abs(p.age - 82) > 12) return `Nessa would be 82 today. Compare the marks: the four small squares around the face.`;
          if (this.fit(p) < .5) return `The machine saw ${this.seen(p)} % of this face and drew the rest. Her lamp stands ${p.lamp < 0 ? "at the left" : "at the right"}: move the light.`;
          return "Compare the marks: the four small squares around the face.";
        }
        case "trace": return this.step ? STOPS[this.step - 1].text : "You asked for a face. Now it wants to follow her through the town. Nobody asked for that.";
        case "tell": return this.knows ? "She has not looked up. Long ago she asked not to be found, and Odile does not know that. Should Nessa hear who is asking?" : "She has not looked up. You stopped the machine before it told you more. Should Nessa hear who is asking?";
        case "power": return "The machine now knows Nessa's face, and it will find her again for anybody who has a photograph. Do you switch it off?";
        default: {
          if (this.early) return "The cameras are dark, and nobody was found. Odile puts the photograph back into its envelope. “Then I will write letters,” she says.";
          const a = this.told ? "Nessa read the note twice. “I waited on that ferry until it sailed,” she said, and chose the day herself. She laughed about the woman at the tram stop: that is her granddaughter." : "Odile heard one thing only: Nessa is alive, and she sells flowers. She asked if Nessa sang. You said yes.";
          return a + (this.left ? " The machine stayed on. By Friday it had nineteen new requests, and none came with a story." : " The machine is off. The next face it could have found is just somebody walking home.");
        }
      }
    }
  }

  root.STORY = { Case, PEOPLE, MARKS, ORDER, STOPS, NESSA, THEN, LAMP, grown: (age) => clamp((age - 20) / 60) };
  if (typeof module !== "undefined") module.exports = root.STORY;
})(typeof window === "undefined" ? globalThis : window);
