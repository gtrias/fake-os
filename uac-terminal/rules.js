"use strict";
/* The state of the base and its rules. No DOM here: test.js plays whole visits against this file. */
(() => {
  const TIMES = { sluiceNeeds: 5, pumpsNeed: 4, heatNeeds: 2, slots: 5, water: 2.4 };

  /* The moments of the relay, in seconds after the touch. All but the text come from the frames (see the sheet). */
  const RELAY = {
    fade: .5, scan: 1, gaps: 2.25, rise: 3, report: 3.25, reportRed: 3.5, box: 3.75, rows: [4.25, 5.25, 6.25, 7], tracing: 8.25, mast: 9, silent: 9.25,
    clear: 11, corner: 11.75, map: 12, land: 12.75, posts: [13.25, 14.5, 15.75], sight: [14.25, 15.25], mark: 15.75, zoom: [17, 18.25], frame: 18.5, found: 19, camera: 19.25,
    narrow: 19.5, two: 23, comms: 27, call: 31, end: 41.25,
  };
  const CALIBRATION = { lines: 2.25, red: 3, sight: 4, fade: 5, done: 5.5, end: 7 };
  const LAMP = { every: 2, long: .25 };   /* the red light of the room */

  /* What can be cut off without harm. One of them leaked current before the main bus tripped at 03:14:19. */
  const SYSTEMS = ["BORE", "CRANE", "LAUNDRY", "WORKSHOP", "YARD LAMPS"];
  const RACKS = {
    steady: { name: "Steady rack", cells: 8, pump: 1, text: "Eight cells. One more than the sluice and the heating need together." },
    strong: { name: "Strong rack", cells: 7, pump: 2, text: "Seven cells, with more push. The pumps empty the gallery in half the time." },
  };

  const random = (seed) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const two = (n) => String(n).padStart(2, "0");

  class Base {
    constructor(seed = Date.now()) {
      const r = random(seed), pick = (n) => Math.floor(r() * n);
      const culprit = pick(5), byHand = (culprit + 1 + pick(4)) % 5;   /* one other stopped earlier, but by hand and with no leak */
      const late = [20, 21, 22, 23].sort(() => r() - .5);
      this.records = SYSTEMS.map((name, i) => i === culprit
        ? { name, leak: 90 + pick(60), leakAt: `03:14:${two(5 + pick(9))}`, stopped: "03:14:19", by: "main bus" }
        : i === byHand ? { name, leak: 0, leakAt: null, stopped: `02:${30 + pick(29)}:${two(pick(60))}`, by: "hand" }
          : { name, leak: 0, leakAt: null, stopped: `03:14:${late.pop()}`, by: "main bus" });
      this.culprit = SYSTEMS[culprit];
      this.heard = new Set(); this.isolated = null; this.trips = 0; this.power = false; this.rack = null;
      this.cells = { heat: 0, pumps: 0, sluice: 0 }; this.water = TIMES.water; this.warmth = 100; this.open = false; this.clock = 0;
    }
    isolate(name) { if (!SYSTEMS.includes(name) || this.power) return false; this.isolated = name; return true; }
    reset() {
      if (this.power) return "on";
      if (this.isolated !== this.culprit) { this.trips++; return "trip"; }
      this.power = true; return "on";
    }
    take(rack) { if (!this.power || !RACKS[rack] || this.open) return false; this.rack = rack; this.cells = { heat: 0, pumps: 0, sluice: 0 }; return true; }
    get total() { return this.rack ? RACKS[this.rack].cells : 0; }
    get spare() { return this.total - this.cells.heat - this.cells.pumps - this.cells.sluice; }
    move(group, by) {
      const n = this.cells[group] + by;
      if (!this.rack || this.open || n < 0 || n > TIMES.slots || by > this.spare) return false;
      this.cells[group] = n; return true;
    }
    get warm() { return this.cells.heat >= TIMES.heatNeeds; }
    get pumping() { return this.power && this.warm && this.cells.pumps >= TIMES.pumpsNeed && this.water > 0; }
    /** What keeps the last door shut; null when nothing does. */
    get blocked() {
      return !this.power ? "power" : !this.rack ? "rack" : this.water > 0 ? "water" : !this.warm ? "heat" : this.cells.sluice < TIMES.sluiceNeeds ? "motor" : null;
    }
    door() { const why = this.blocked; if (!why) this.open = true; return why; }
    tick(dt) {
      this.clock += dt;
      if (this.pumping) this.water = Math.max(0, this.water - dt * .3 * RACKS[this.rack].pump * (this.cells.pumps - 3));
      this.warmth = this.warm && this.power ? Math.min(100, this.warmth + dt * 6) : Math.max(5, this.warmth - dt * .8);   /* cold is a warning; it never ends the visit */
    }
    get step() {
      return this.open ? "done" : !this.isolated ? "find" : !this.power ? (this.trips && this.isolated !== this.culprit ? "wrong" : "reset") : !this.rack ? "rack"
        : this.water > 0 ? (this.pumping ? "wait" : "pumps") : this.blocked ? "sluice" : "door";
    }
  }
  globalThis.RULES = { Base, RELAY, CALIBRATION, LAMP, SYSTEMS, RACKS, TIMES };
})();
