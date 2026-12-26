"use strict";
/* DOM-stub test for s1/app.js — covers the interaction the page declares:
   the five plan states, the speed pill (13/0), the keyboard hooks, the
   provisional demo schedule, and the rule that visible controls are
   decorative (no click listeners anywhere in app.js). Run:
     node s1/test.mjs
   No jsdom on purpose: the repo is static, client-side only, with no build
   step; app.js only needs getElementById + classList + textContent, so a
   minimal stub is enough and keeps the test dependency-free. */

const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert");

class ClassList {
  constructor() { this.set = new Set(); }
  add(...c) { c.forEach((x) => this.set.add(x)); }
  remove(...c) { c.forEach((x) => this.set.delete(x)); }
  contains(c) { return this.set.has(c); }
}

class El {
  constructor(id) {
    this.id = id;
    this.classList = new ClassList();
    this.style = {};
    this.textContent = "";
    this.listeners = {};
  }
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
  dispatch(type, evt) { (this.listeners[type] || []).forEach((fn) => fn(evt)); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1280, height: 960 }; }
}

const ids = new Map();
const documentStub = {
  getElementById(id) {
    if (!ids.has(id)) ids.set(id, new El(id));
    return ids.get(id);
  },
};

const windowStub = {
  innerWidth: 1280,
  innerHeight: 960,
  listeners: {},
  addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); },
  dispatch(type, evt) { (this.listeners[type] || []).forEach((fn) => fn(evt)); },
};

/* capture timers instead of running them: the demo waits 12 s / 15 s */
const timers = [];
let timerSeq = 1;
globalThis.setTimeout = (fn, delay) => {
  const id = timerSeq++;
  timers.push({ id, fn, delay });
  return id;
};
globalThis.clearTimeout = (id) => {
  const i = timers.findIndex((t) => t.id === id);
  if (i >= 0) timers.splice(i, 1);
};

globalThis.document = documentStub;
globalThis.window = windowStub;

const here = __dirname;
const appSrc = fs.readFileSync(path.join(here, "app.js"), "utf8");
const htmlSrc = fs.readFileSync(path.join(here, "index.html"), "utf8");

(async () => {
  require(path.join(here, "app.js"));
  const api = windowStub.NEDRYLAND_S1;
  const screen = documentStub.getElementById("screen");
  const pill = documentStub.getElementById("speedPill");
  const key = (k) => windowStub.dispatch("keydown", { key: k });

  // 1. initial state: the plan view, doors UNLOCKED, vehicle module
  assert.equal(api.getState(), "unlocked");
  assert.ok(screen.classList.contains("state-unlocked"));
  assert.equal(pill.textContent, "13");

  // 2. provisional demo schedule: secured at 12 s, frame 3 s later
  assert.deepEqual(timers.map((t) => t.delay), [12000, 15000]);

  // 3. keyboard hooks jump to every documented state
  key("3");
  assert.equal(api.getState(), "secured");
  assert.ok(screen.classList.contains("state-secured"));
  assert.equal(timers.length, 0, "manual hook cancels the demo");
  key("4");
  assert.equal(api.getState(), "system-secured");
  key("2");
  assert.equal(api.getState(), "reboot");
  key("5");
  assert.equal(api.getState(), "stopped");
  assert.equal(pill.textContent, "0", "stopped vehicle reads 0 mph");
  key("1");
  assert.equal(api.getState(), "unlocked");
  assert.equal(pill.textContent, "13");
  key("9"); // unknown key: no change
  assert.equal(api.getState(), "unlocked");

  // 4. replay reschedules the demo
  key("r");
  assert.equal(api.getState(), "unlocked");
  assert.deepEqual(timers.map((t) => t.delay), [12000, 15000]);

  // 5. decorative controls: the film never shows them operating, so
  //    app.js must attach no click listeners at all
  assert.ok(!/addEventListener\(\s*["']click/.test(appSrc), "no click listeners");
  const decorative = (htmlSrc.match(/data-decorative="true"/g) || []).length;
  assert.ok(decorative >= 18, `expected >=18 decorative controls, got ${decorative}`);

  // 6. state/keyboard tables agree
  assert.deepEqual(Object.values(api.KEYMAP).sort(), [...api.STATES].sort());

  console.log("s1 DOM stub test: PASS (" + decorative + " decorative controls checked)");
})().catch((e) => {
  console.error("s1 DOM stub test: FAIL");
  console.error(e.message);
  process.exit(1);
});