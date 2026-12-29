// The flight by its rules: polls, count, two calls, two burns, one dish, one contact. No picture and no page in here.
"use strict";
(() => {
  const T = typeof module !== "undefined" ? require("./texts.js") : TEXTS;
  const VIEWS = ["wall", "plot", "track", "link"];
  const RATE = 2; // seconds of the flight in one second of the visitor: ours, no source gives the times of the launch
  // The mark on the rail starts at `from` and is at the middle at `at`. After `wait` more the computer does it.
  const CALLS = [{ from: 12, at: 36, wait: 22, name: "Boosters away", yes: "The two boosters fall away.", auto: "The computer let the boosters go." }, { from: 62, at: 82, wait: 22, name: "Stage apart", yes: "The empty stage drops behind.", auto: "The computer dropped the stage." }];
  const BURNS = [{ angle: -9, end: .42 }, { angle: 6, end: 1 }], KNOTS = [.18, .62]; // KNOTS: where the two marks stand on the curve, as parts of its width
  const REF = 80;

  function start() {
    const S = { view: "wall", stage: "start", desk: 0, go: T.DESKS.map(() => false), sel: 0, said: "", clock: -10, held: true, call: 0, called: [0, 0], burn: 0, angle: 0, along: 0, dish: -1, act: 40, reply: -1, film: -1, tries: 0 };
    let events = [];
    const tell = (name, more) => events.push({ name, ...more }), to = (stage) => { S.stage = stage; S.said = ""; S.sel = 0; tell("stage", { stage }); };
    const go = (view) => { if (!VIEWS.includes(view) || view === S.view) return false; S.view = view; tell("view", { view }); return true; };
    const desk = () => T.DESKS[S.desk], all = () => S.go.every(Boolean), next = () => S.go.indexOf(false);
    const mark = () => { const c = CALLS[S.call]; return c ? Math.max(0, Math.min(1, (S.clock - c.from) / (c.at - c.from))) : 0; };
    const order = () => VIEWS.indexOf(S.view), HOME = { start: "wall", poll: "wall", ready: "wall", count: "wall", ascent: "wall", up: "wall", burn: "plot", orbit: "plot", dish: "track", tune: "track", talk: "link", done: "link" };

    function pick(i) { S.sel = i; return true; }
    function give(i) {
      if (S.stage !== "poll" || S.go[S.desk]) return false; const d = desk(), o = d.orders[i]; if (!o) return false; S.sel = i;
      if (i !== d.right) { S.tries++; S.said = o[1]; tell("no"); return false; }
      S.go[S.desk] = true; S.said = d.done; tell("go", { desk: S.desk }); if (all()) { S.stage = "ready"; S.sel = 0; } else { S.desk = next(); S.sel = 0; } return true;
    }
    function ask(i) { if (S.stage !== "poll" || i < 0 || i > 4 || S.go[i]) return false; S.desk = i; S.sel = 0; S.said = ""; tell("ask"); return true; }
    function call(auto) {
      if (S.stage !== "ascent") return false; const c = CALLS[S.call]; if (!c || S.clock < c.from) { S.said = "Not yet. The next mark has not started."; tell("no"); return false; }
      if (mark() < .94) { S.said = "Too early. Wait until the mark is in the gap."; tell("no"); return false; }
      S.called[S.call] = S.clock; S.said = auto ? c.auto : c.yes; tell("call", { i: S.call }); S.call++; return true;
    }
    function nose(by) { if (S.stage !== "burn" || S.along < KNOTS[S.burn]) return false; S.angle = Math.max(-15, Math.min(15, S.angle + by)); S.said = ""; tell("nose", { by }); return true; }
    function burn() { if (S.stage !== "burn" || S.along < KNOTS[S.burn]) return false; if (S.angle) { S.said = "Not yet. The dial must say 0."; tell("no"); return false; } S.burn++; tell("burn", { i: S.burn }); S.said = ""; if (S.burn < 2) S.angle = BURNS[1].angle; return true; }
    function dish(i) { if (S.stage !== "dish" || !T.DISHES[i]) return false; S.sel = i; if (i !== 2) { S.said = T.DISHES[i].wrong + " She flies to the right."; tell("no"); return false; } S.dish = i; to("tune"); tell("pass"); return true; }
    function tune(by) { if (S.stage !== "tune") return false; const a = Math.max(10, Math.min(120, S.act + by)); if (a === S.act) return false; S.act = a; S.said = ""; tell("tune", { near: near() }); return true; }
    const near = () => Math.max(0, 1 - Math.abs(S.act - REF) / 60);
    function hail() { if (S.stage !== "tune") return false; if (S.act !== REF) { S.said = "Only noise. The two scales are not the same yet."; tell("no"); return false; } to("talk"); go("link"); tell("contact"); return true; }
    function reply(i) { if (S.stage !== "talk" || !T.REPLIES[i]) return false; S.reply = i; to("done"); tell("done"); return true; }
    function film(i) { if (S.stage !== "done" || !T.FILMS[i]) return false; S.film = i; go("link"); tell("film", { i }); return true; }

    /* Time. `patient`: the marks wait for the visitor. */
    function step(dt, patient) {
      if (S.stage === "count" && !S.held) { const b = S.clock; S.clock += dt; if (b < -6 && S.clock >= -6) tell("ignite"); if (Math.floor(b) !== Math.floor(S.clock)) tell("second"); if (S.clock >= 0) { to("ascent"); tell("liftoff"); } }
      else if (S.stage === "ascent") {
        const c = CALLS[S.call]; S.clock += dt * RATE; if (c && patient) S.clock = Math.min(S.clock, c.at + 1);
        if (c && S.clock > c.at + c.wait) call(true); if (!c && S.clock > S.called[1] + 8) { to("up"); }
      } else if (S.stage === "burn") { const goal = S.burn < 2 ? KNOTS[S.burn] : 1; if (S.along < goal) { S.along = Math.min(goal, S.along + dt * .16); if (S.along === goal) { tell("mark"); if (S.burn === 2) to("orbit"); } } S.clock += dt; }
      else if (S.stage === "up" || HOME[S.stage] !== "wall") S.clock += dt;
    }
    const running = () => S.stage === "count" && !S.held || S.stage === "ascent" || S.stage === "burn" && S.along < (S.burn < 2 ? KNOTS[S.burn] : 1);

    const away = () => HOME[S.stage] !== S.view;
    const NAMES = { wall: "the wall", plot: "the plot", track: "the track", link: "the link" };
    function now() {
      if (away()) return { wall: "The wall: videos at the left, the rocket in the middle, the desks at the right.", plot: "The plot shows the height that the ship still has to climb. It is used above the air.", track: "The track shows where the ship passes, and the three dishes that can hear her.", link: "The link wakes when a dish hears the ship." }[S.view] + ` The flight goes on at ${NAMES[HOME[S.stage]]}.`;
      const said = S.said ? S.said + " " : "";
      switch (S.stage) {
        case "start": return `Two people sit on top of a rocket. Five desks must say GO, and today each has one bad number. Mend the five, launch, and stay with the crew until you hear them from orbit.`;
        case "poll": return `${said}${desk().id} says no. ${desk().says}`;
        case "ready": return `${said}All five desks say GO. ${T.CREW[0]} and ${T.CREW[1]} are strapped in.`;
        case "count": return S.held ? "The count is held. Everybody breathes." : S.clock < -6 ? "Ten seconds. You can still hold the count." : "The engines are lit.";
        case "ascent": { const c = CALLS[S.call], m = mark(); if (!c) return `${said}The air is getting thin.`; if (S.clock < c.from) return `${said || "Lift-off. She clears the tower. "}Watch the mark on the rail.`; return m < .94 ? `${S.said.startsWith("Too") ? said : ""}The mark runs down the rail. Call “${c.name}” when it reaches the gap in the middle.` : `The mark is in the gap: call “${c.name}” now.`; }
        case "up": return `${said}She is above the air, and too small for the cameras. The rest of the climb is on the plot.`;
        case "burn": { if (S.along < (S.burn < 2 ? KNOTS[S.burn] : 1)) return S.burn ? "A good burn. She climbs." : `${T.SHIP} drifts up to the first mark.`; const a = S.angle; return `${said}Burn ${S.burn + 1} of 2. ${a ? `The nose is ${Math.abs(a)} degrees too ${a < 0 ? "low. Thruster A lifts it" : "high. Thruster B lowers it"}, 3 degrees each time.` : "The nose is level, the dial says 0. Burn."}`; }
        case "orbit": return `Nothing left to climb: ${T.SHIP} is in orbit. But nobody has heard her yet.`;
        case "dish": return `${said}The ship is the brightest dot, and she flies to the right along the white dots. Which dish will she pass next?`;
        case "tune": return `${said}${S.act === REF ? "The two scales are the same. The noise turns into a tone." : `Turn the dish of Cinder Bay: ACT is at ${S.act}, and REF, where the ship comes up, is at ${REF}.`}`;
        case "talk": return "UPLINK ONLINE. That is Ines’s voice. What do you say?";
        case "done": return S.film < 0 ? `Contact. Five desks, two calls, two burns and one dish, and there are two people at the other end. They left eight recordings in the list.` : `Recording ${S.film + 1} of 8. ${T.FILMS[S.film][1]}`;
      }
    }
    /* What can be done now: [act, label, key]. The first one is the next step. */
    function keys() {
      if (away()) return [["home", `Back to ${NAMES[HOME[S.stage]]}`, "Enter"]];
      switch (S.stage) {
        case "start": return [["begin", "Ask the five desks", "Enter"]];
        case "poll": return desk().orders.map((o, i) => ["order" + i, o[0], String(i + 1)]);
        case "ready": return [["count", "Start the count", "Enter"]];
        case "count": return S.held ? [["hold", "Go on with the count", "Enter"]] : S.clock < -6 ? [["hold", "Hold the count", "H"]] : [["wait", "Watch", ""]];
        case "ascent": return [["call", CALLS[S.call]?.name ?? "Watch", CALLS[S.call] ? "Enter" : ""]];
        case "up": return [["plot", "Go to the plot", "Enter"]];
        case "burn": return S.along < (S.burn < 2 ? KNOTS[S.burn] : 1) ? [["wait", "Wait for the mark", ""]] : [["burn", "Burn", "Enter"], ["up", "Thruster A: nose up", "↑"], ["down", "Thruster B: nose down", "↓"]];
        case "orbit": return [["track", "Look for a dish", "Enter"]];
        case "dish": return T.DISHES.map((d, i) => ["dish" + i, d.id[0] + d.id.slice(1).toLowerCase().replace(" b", " B"), String(i + 1)]);
        case "tune": return [["hail", `Call ${T.SHIP}`, "Enter"], ["left", "Turn left", "←"], ["right", "Turn right", "→"]];
        case "talk": return T.REPLIES.map((r, i) => ["reply" + i, r[0], String(i + 1)]);
        case "done": return [["film", S.film < 0 ? "Play the first recording" : "Play the next", "Enter"], ["again", "Launch again", "R"]];
      }
    }
    function act(a) {
      const n = +a.slice(-1); if (/^order\d/.test(a)) return give(n); if (/^dish\d/.test(a)) return dish(n); if (/^reply\d/.test(a)) return reply(n);
      switch (a) {
        case "home": return go(HOME[S.stage]); case "begin": if (S.stage !== "start") return false; to("poll"); return true;
        case "count": if (S.stage !== "ready") return false; to("count"); S.held = false; S.clock = -10; return true;
        case "hold": if (S.stage !== "count" || S.clock >= -6) return false; S.held = !S.held; tell(S.held ? "held" : "second"); return true;
        case "call": return call(); case "burn": return burn(); case "up": return nose(3); case "down": return nose(-3);
        case "plot": if (S.stage !== "up") return false; to("burn"); S.angle = BURNS[0].angle; go("plot"); return true;
        case "track": if (S.stage !== "orbit") return false; to("dish"); go("track"); return true;
        case "left": return tune(-10); case "right": return tune(10); case "hail": return hail();
        case "film": return film((S.film + 1) % T.FILMS.length); case "again": { const keep = start().S; Object.assign(S, keep); events = []; tell("view", { view: "wall" }); tell("again"); return true; }
      }
      return false;
    }
    return { S, now, keys, act, step, go, ask, pick, film, tune, mark, near, running, away, desk, take: () => events.splice(0) };
  }
  const FLIGHT = { start, VIEWS, CALLS, BURNS, KNOTS, REF, RATE };
  if (typeof module !== "undefined") module.exports = FLIGHT; else globalThis.FLIGHT = FLIGHT;
})();
