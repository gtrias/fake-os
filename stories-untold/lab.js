"use strict";
/* The bench, its manual and the radio: rules and texts only, no page here. All of them are the tribute's own. */
(() => {
const WAVES = ["square", "sine", "triangle"], VIEWS = ["E1", "E2", "E3"], NOTE = 47;

/* What each test asks for. A line is what the manual says; `ok` looks at the bench; `not` is said when it is missing. */
const TESTS = [
  { name: "LISTEN", why: "It was brought by a boat that will not land until this is done. Find out if there is anybody in.",
    steps: [
      ["Camera on. Monitor on view E1.", (b) => b.camera && b.view === 0, (b) => (b.camera ? "the monitor is not on view E1" : "the camera is off")],
      ["Signal generator on. Sine wave.", (b) => b.gen && b.wave === 1, (b) => (b.gen ? "the wave is not a sine" : "the signal generator is off")],
      ["Every box has one note, from 30 to 60 Hz. Turn the frequency until the picture stops shaking.", (b) => b.freq === NOTE, () => "the picture is still shaking: turn the frequency"],
      ["Amplifier on. Level 3.", (b) => b.amp && b.level === 3, (b) => (b.amp ? "the amplifier is not on level 3" : "the amplifier is off")],
      ["Press the green button."]],
    say: ["Three knocks, from the inside. You did not knock."], result: "IT ANSWERS. THREE KNOCKS." },
  { name: "LOOK", why: "Do not open it. Look through it.",
    steps: [
      ["Amplifier off. It moves when it hears.", (b) => !b.amp, () => "the amplifier is still on"],
      ["Monitor on view E2.", (b) => b.view === 1, () => "the monitor is not on view E2"],
      ["Charge the lamp unit. Wait for READY.", (b) => b.charge >= 1, (b) => (b.charge > 0 ? "the lamp unit is still charging" : "the lamp unit is not charged")],
      ["Press the green button."]],
    say: ["There is a room in it. A desk, a lamp, a television. Somebody is sitting there, with their back to you."], result: "ONE ROOM. ONE PERSON. NO LIGHT." },
  { name: "LIGHT", why: "Whoever is in there has been sitting in the dark because of you. Give it back.",
    steps: [
      ["Monitor on view E3.", (b) => b.view === 2, () => "the monitor is not on view E3"],
      ["Same note as before, triangle wave.", (b) => b.gen && b.wave === 2 && b.freq === NOTE, (b) => (!b.gen ? "the signal generator is off" : b.wave !== 2 ? "the wave is not a triangle" : `the note has moved: it was ${NOTE} Hz`)],
      ["Amplifier on. Level 7.", (b) => b.amp && b.level === 7, (b) => (b.amp ? "the amplifier is not on level 7" : "the amplifier is off")],
      ["Laser on. Set the yellow of a harbour lamp: 589.", (b) => b.laser && b.nm === "589", (b) => (b.laser ? "the laser is not set to 589" : "the laser is off")],
      ["Press the green button. Do not look at the vault."]],
    say: ["The lamp in the little room comes on. The person at the desk stops typing.", "They are looking up."], result: "THE LIGHT IS BACK. TELL THE BOAT." },
];

class Bench {
  constructor(saved) { Object.assign(this, { camera: false, view: 0, gen: false, wave: 0, freq: 31, amp: false, level: 0, laser: false, nm: "", charging: false, charge: 0, stage: 0 }, saved); }
  get test() { return TESTS[Math.min(this.stage, 2)]; }
  get over() { return this.stage > 2; }
  /* 0: the picture stands still. 1: it shakes as much as it can. */
  get shake() { return !this.gen ? 0 : Math.min(1, Math.abs(this.freq - NOTE) / 14); }
  tick(dt) { if (this.charging && this.charge < 1) { this.charge = Math.min(1, this.charge + dt / 4); if (this.charge === 1) { this.charging = false; return true; } } return false; }
  key(k) { if (!this.laser) return; this.nm = k === "C" ? "" : this.nm.length < 3 ? this.nm + k : k; }
  /* The first thing that is not as the manual says, or "". */
  get missing() { const s = this.test.steps.find((x) => x[1] && !x[1](this)); return s ? s[2](this) : ""; }
  press() {
    if (this.over) return { ok: false, say: ["The bench is quiet. There is nothing left to ask it."] };
    if (this.missing) return { ok: false, say: [`Nothing: ${this.missing}.`] };
    const t = this.test; this.stage++; if (this.stage === 2) this.charge = 0;
    return { ok: true, test: this.stage, say: t.say };
  }
}

/* Pages of the manual. Page 0 is the list. */
function manual(page, stage) {
  if (!page) return { title: "BENCH MANUAL", lines: ["Object: one box, wood, warm.", "Brought by: the last boat.", "", ...TESTS.map((t, i) => `${i + 1}  ${t.name}${i < stage ? "  - done" : i > stage ? "  - later" : ""}`), "", stage > 2 ? "All tests done. The radio is free." : `Next: page ${stage + 1}. Then turn to the bench.`] };
  const t = TESTS[page - 1];
  if (page - 1 > stage) return { title: `TEST ${page}`, lines: ["This page opens when the one before it", "is done. It is better that way."] };
  return { title: `TEST ${page}: ${t.name}`, why: t.why, steps: t.steps.map((s) => s[0]), result: page - 1 < stage ? t.result : "" };
}

/* ---- the radio ---- */
const MODES = ["AM", "FM", "USB", "LSB", "CW"], BOAT = 1640, CODE = "2340", BAND = [1600, 1700];
class Radio {
  constructor(saved) { Object.assign(this, { open: false, mode: "FM", khz: 1604, sent: "", heard: false, tries: 0 }, saved); }
  code(text) { const good = text.replace(/\D/g, "") === CODE; if (good) this.open = true; else this.tries++; return good; }
  tune(khz) { this.khz = Math.max(BAND[0], Math.min(BAND[1], Math.round(khz))); }
  /* 0 to 1: how well the boat is heard. The mode matters only for the voice. */
  get signal() { return Math.max(0, 1 - Math.abs(this.khz - BOAT) / 6); }
  get found() { return this.open && this.khz === BOAT && this.mode === "AM"; }
  get says() {
    if (!this.signal) return "ONLY WATER";
    if (this.khz !== BOAT) return this.khz < BOAT ? "SOMETHING, A LITTLE HIGHER" : "SOMETHING, A LITTLE LOWER";
    return this.mode === "AM" ? "THE HALCYON" : "A VOICE, BUT THE MODE IS WRONG";
  }
}
const CALL = ["HALCYON TO LANDING. ONE LIGHT, THANK YOU.", "YOU HAVE READ THE BOX. SAY ANYTHING, IN YOUR", "OWN WORDS, AND WE COME IN."];

const API = { WAVES, VIEWS, NOTE, TESTS, Bench, manual, MODES, BOAT, BAND, CODE, Radio, CALL };
if (typeof module !== "undefined") module.exports = API; else globalThis.LAB = API;
})();
