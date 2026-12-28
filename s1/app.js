"use strict";
/* S1 — NEDRYLAND: the Jurassic Park (1993) Macintosh park interface, per
   the Researcher dossier (so-jurassic-park-1993.md, §S1, tags A/A-/C/I)
   and the stills in refs/s1/.

   WHAT THIS FILE DOES:
   - scales the fixed 1280x960 screen to the viewport (like S2);
   - drives the documented states of the plan screen:
       unlocked        plan with five doors UNLOCKED, vehicle module, door
                       list, ▶ green (image02)
       reboot          REBOOTING SYSTEM... / VOLUME — NEDRYLAND JP, eight
                       doors UNLOCKED (1:53:58)
       secured         the eight doors closed, ▶ green (1:54:04)
       system-secured  + SYSTEM SECURED frame (A-)
       stopped         vehicle at 0 mph, lights off (image03); doors open in
                       the graphic (C, provisional)
     Door colours, labels and leaves are CSS; JS only swaps the state class
     and the speed pill text (13 / 0, A-).
   - a provisional auto-demo: after a hold the doors secure (<6 s is the
     documented window, 1:53:58 -> 1:54:04) and then the frame appears. All
     timings are provisional: the dossier documents no durations.
   - keyboard hooks (1..5, r) jump to a state or replay the demo. They are
     INSPECTION HOOKS, not film UI: the film shows no keyboard use.

   WHAT IT DELIBERATELY DOES NOT DO:
   - visible controls (tabs, HOLD/QUIT/NEW/NEXT/transport, security/power/
     fence, menu bar, SYS ICONS) carry data-decorative and NO listeners:
     the film never shows them operating (dossier «Gaps / Functionals»),
     so clicking them must do nothing.
   - no magic word, no EXECUTE ? collapse, no tour/paddock views, no S5
     Nedry: those are Gaps or deferred in the dossier. Not invented here. */

const screen = document.getElementById("screen");
const speedPill = document.getElementById("speedPill");
const pointer = document.getElementById("pointer");

const STATES = ["unlocked", "reboot", "secured", "system-secured", "stopped"];
const KEYMAP = { "1": "unlocked", "2": "reboot", "3": "secured", "4": "system-secured", "5": "stopped" };

/* provisional demo: hold on the main view, then the film's ending.
   Durations not documented (dossier: timing = provisional). */
const DEMO = [
  { state: "secured", at: 12000 },
  { state: "system-secured", at: 3000 },
];

let state = "unlocked";
let demoTimers = [];

function setState(next) {
  if (!STATES.includes(next)) return;
  state = next;
  screen.classList.remove(...STATES.map((s) => "state-" + s));
  screen.classList.add("state-" + next);
  /* speed pill: 13 running, 0 stopped (A-) */
  speedPill.textContent = next === "stopped" ? "0" : "13";
}

function cancelDemo() {
  demoTimers.forEach((t) => clearTimeout(t));
  demoTimers = [];
}

function scheduleDemo() {
  cancelDemo();
  let elapsed = 0;
  for (const step of DEMO) {
    elapsed += step.at;
    demoTimers.push(setTimeout(() => setState(step.state), elapsed));
  }
}

window.addEventListener("keydown", (e) => {
  const s = KEYMAP[e.key];
  if (s) {
    cancelDemo();
    setState(s);
  } else if (e.key === "r" || e.key === "R") {
    setState("unlocked");
    scheduleDemo();
  }
});

/* Mac arrow pointer (A, 0:53:36): black arrow follows the mouse inside the
   screen, like S2's red pointer but the Mac cursor. */
screen.addEventListener("mousemove", (e) => {
  const r = screen.getBoundingClientRect();
  const s = r.width / 1280;
  pointer.style.display = "block";
  pointer.style.transform =
    `translate(${(e.clientX - r.left) / s - 1}px, ${(e.clientY - r.top) / s - 1}px)`;
});
screen.addEventListener("mouseleave", () => { pointer.style.display = "none"; });

/* Scale the fixed 1280x960 screen to the viewport, like a monitor. */
function fit() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 960);
  screen.style.transform = `translate(-50%, -50%) scale(${s})`;
}
window.addEventListener("resize", fit);
fit();

setState(state);
scheduleDemo();

/* Inspection/test hook: not part of the film UI. */
window.NEDRYLAND_S1 = { getState: () => state, setState, replay: () => { setState("unlocked"); scheduleDemo(); }, KEYMAP, DEMO, STATES };