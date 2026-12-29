"use strict";
/* HINDSIGHT, the rules, without a page: the office, three places, the people in them, the chips and the charge.
   Everything goes through offer() and act(); time moves only in tick(). Used by app.js and by test.js. */
(function (root) {
  const TUNE = { name: "Leave a Light", lines: ["Leave a light, the tide is turning,", "leave a light upon the stair;", "I'll be late, but home by morning.", "Leave a light, and I'll be there."] };
  const CHIPS = [
    { id: "guide", mark: "Q", name: "GUIDE CHIP", say: "Guide chip. The errand, what is in the room, and three hints." },
    { id: "jump", mark: "J", name: "JUMP CHIP", say: "Jump chip. When and where you are, and the way back." },
    { id: "map", mark: "M", name: "MAP CHIP", say: "Map chip. Who looks where, and the seconds until they look up." },
    { id: "guard", mark: "G", name: "GUARD CHIP", say: "Guard chip. While it is in, nobody sees you at work. It eats charge when they look." },
    { id: "scan", mark: "S", name: "SCAN CHIP", say: "Scan chip. It tells whether a thing is where it was, and what is on a tape." }
  ];
  const TAPES = [
    { id: "whales", label: "WHALES, MAY", wave: "whales" }, { id: "blank", label: "BLANK", wave: "flat" }, { id: "bells", label: "HARBOUR BELLS", wave: "bells" }, { id: "song", label: "LEAVE A LIGHT", wave: "song" }, { id: "rain", label: "RAIN ON TIN", wave: "rain" }
  ];
  const SLOTS = ["WHALES, MAY", "LEAVE A LIGHT", "HARBOUR BELLS", "BLANK", "RAIN ON TIN"], RIGHT = ["whales", "song", "bells", "blank", "rain"];
  const tape = (id) => TAPES.find((t) => t.id === id), no = (label, why) => ({ label, why, can: false }), yes = (label, secs, run, more) => ({ label, secs, run, can: true, ...more });
  const STIR = 1.6, LOOK = 3, DRAIN = .12, HIDE = 8, LOW = 20, OVER = 2;           /* seconds, and per cent of the charge a second */

  const PLACES = {
    ferry: {
      year: "1893", when: "11.09.1893", where: "SKERRA SOUND", height: "6.2 m", cost: 36, line: 1, heading: 330, name: "the ferry house", things: ["stand", "window", "jar", "person"], first: "window",
      who: { name: "Marit Voll", age: 61, she: "she", stir: "The needles stop.", look: "Marit looks round. Keep still.", seen: "Marit saw somebody at work in her parlour, and then nobody. She will tell it as a draught with boots on.", about: "Marit Voll, 61, rows the ferry and writes down songs. She knits by the stove, and looks round now and then." },
      hello: "Skerra Sound, a November evening. Marit Voll has written “Leave a Light” on four sheets. One of them is not on the harmonium.",
      errand: "A visitor folded sheet two and pushed it into the window, to stop the rattling. Marit never found it. Put it back, and give the window something else.",
      hints: ["The sheet is in the right side of the window. Something else must keep the window quiet.", "There is a jar of corks on the shelf, right of the window.", "Open the jar, take a cork, change it for the sheet, put the sheet on the harmonium, close the jar."],
      done: "Four sheets, a quiet window, a closed jar. She has eleven corks now and will never know why.",
      fresh: () => ({ jar: "shut", cork: false, window: "sheet", stand: false }),
      wrong(p, g) { return [p.window === "sheet" && "sheet two is stuck in the window", p.window === "none" && "the window rattles", !p.stand && p.window !== "sheet" && g.hand !== "sheet" && "sheet two is missing", p.jar === "open" && "the cork jar is open", g.hand && `you still hold ${HELD[g.hand].a}`].filter(Boolean); },
      offer(p, g, id) {
        if (id === "jar") {
          if (p.jar === "shut") return g.hand === "cork" ? no("The jar is shut") : yes("Open the cork jar", 1.7, () => { p.jar = "open"; return "Corks for the nets, a dozen. The lid lies beside the jar."; });
          if (g.hand === "cork") return yes("Put the cork back", 1.6, () => { p.cork = false; g.hand = null; return "Twelve again."; });
          if (!p.cork && !g.hand) return yes("Take a cork", 1.6, () => { p.cork = true; g.hand = "cork"; return "A cork, as thick as a thumb."; });
          return yes("Close the cork jar", 1.7, () => { p.jar = "shut"; return "The lid is on again."; });
        }
        if (id === "window") {
          if (p.window === "sheet") return g.hand === "cork" ? yes("Change the sheet for the cork", 2.4, () => { p.window = "cork"; g.hand = "sheet"; return "The cork holds, and the window is quiet. You have sheet two."; }) : g.hand ? no("Your hands are full") : yes("Pull out the sheet", 2, () => { p.window = "none"; g.hand = "sheet"; hush(g, 3); return "You have sheet two. Now the window rattles, and Marit hears it."; }, { danger: "The window will rattle." });
          if (p.window === "none") return g.hand === "cork" ? yes("Wedge the window with the cork", 2, () => { p.window = "cork"; g.hand = null; return "The cork holds. The window is quiet."; }) : g.hand === "sheet" ? yes("Push the sheet in again", 1.8, () => { p.window = "sheet"; g.hand = null; return "Quiet, but the sheet is stuck in the window again."; }) : no("The window rattles", "It needs something between the frame and the sash. Not paper.");
          return no("The window is quiet", "The cork holds. The sound outside is flat and red.");
        }
        if (id === "stand") return p.stand ? no("Four sheets on the stand", "One, two, three, four. Marit's handwriting leans like a boat.") : g.hand === "sheet" ? yes("Put sheet two on the harmonium", 2, () => { p.stand = true; g.hand = null; return "Sheet two stands between one and three."; }) : no("Sheet two is missing", "Sheets one, three and four stand on the harmonium.");
      },
      next(p, g) {
        if (g.hand === "sheet") return "stand"; if (g.hand === "cork") return "window"; if (p.window !== "cork") return "jar"; return p.jar === "open" ? "jar" : null;
      }
    },
    hut: {
      year: "1954", when: "02.24.1954", where: "KVIST RIDGE", height: "2870.0 m", cost: 32, line: 2, heading: 20, name: "the weather hut", things: ["recorder", "socket", "heater", "person"], first: "recorder",
      who: { name: "Anton Reyl", age: 44, she: "he", stir: "The pencil stops.", look: "Anton looks round. Keep still.", seen: "Anton saw a stranger in a hut with one door and no footprints. He wrote it down, and then he crossed it out.", about: "Anton Reyl, 44, writes down the weather six times a day. He stands at the window, and looks round now and then." },
      hello: "Kvist Ridge, a February night. In a few minutes a far station plays “Leave a Light” for the only time that winter. The recorder on the bench is dead.",
      errand: "A visitor was cold, pulled out the plug of the recorder and used the only socket for the heater. Nothing was recorded. Give the socket back, start the reels, and put the heater under the bench, where it lives.",
      hints: ["There is one socket, right of the bench. The heater is in it.", "First switch the heater off. Then pull its plug, and plug in the recorder.", "Heater off, its plug out, the recorder's plug in, the heater under the bench, and start the reels. The reels click: he will look round."],
      done: "The reels turn, and the heater is under the bench. Anton hums along. He thinks he plugged it in himself.",
      fresh: () => ({ heater: "on", socket: "heater", reels: false }),
      wrong(p) { return [!p.reels && "the recorder stands still", p.heater !== "stowed" && "the heater is not under the bench"].filter(Boolean); },
      offer(p, g, id) {
        if (id === "heater") return p.heater === "on" ? yes("Switch the heater off", 1.5, () => { p.heater = "off"; return "The bars go dark."; }) : p.heater === "stowed" ? no("The heater is where it lives", "Under the bench, beside the box of forms.") : p.socket === "heater" ? no("Its plug is still in the socket", "Pull the plug first.") : yes("Push the heater under the bench", 2.4, () => { p.heater = "stowed"; return "Under the bench, beside the box of forms."; });
        if (id === "socket") return p.socket === "heater" ? p.heater === "on" ? no("The heater is on", "A plug that is pulled now would spark, and he would see it. Switch the heater off first.") : yes("Pull out the heater's plug", 1.8, () => { p.socket = "free"; return "The only socket of the hut is free."; }) : p.socket === "free" ? yes("Plug in the recorder", 2, () => { p.socket = "tape"; return "A green lamp on the recorder."; }) : no("The recorder has the socket", "One socket, and the right plug in it.");
        if (id === "recorder") return p.reels ? no("The reels are turning", "Tape goes from left to right, slowly.") : p.socket !== "tape" ? no("The recorder is dead", "Its plug hangs over the edge of the bench.") : yes("Start the reels", 1.6, () => { p.reels = true; hush(g, 2.6); return "Click. The reels turn. Anton heard that."; }, { danger: "It clicks." });
      },
      next: (p) => p.heater === "on" ? "heater" : p.socket === "heater" || p.socket === "free" ? "socket" : p.heater === "off" ? "heater" : !p.reels ? "recorder" : null
    },
    station: {
      year: "2088", when: "06.03.2088", where: "ABYSSAL SHELF", height: "-412.0 m", cost: 24, line: 3, heading: 95, name: "the cable station", things: ["door", "slot0", "slot1", "slot2", "slot3", "slot4", "person"], first: "slot1",
      who: { name: "Ife Adeyar", age: 38, she: "she", stir: "The keys fall silent.", look: "Ife looks round. Keep still.", seen: "Ife saw a diver without a suit, four hundred metres down. She made herself a tea, and wrote nothing.", about: "Ife Adeyar, 38, looks after the cable and an old shelf of tapes. She types a list, and looks round now and then." },
      hello: "The Abyssal Shelf, four hundred metres down. Ife Adeyar copies the old tapes tonight, and wipes the blank one. Two tapes stand in each other's place.",
      errand: "A visitor took out two tapes and put them back the wrong way round. All five look alike. The names are on the shelf, not on the tapes, so tonight Ife would wipe the song. Find the two and change them.",
      hints: ["Put the scan chip in. It shows what is on a tape, even through the glass.", "A flat line under a name is a blank tape in the wrong place. A lively line over BLANK is the song.", "Open the door. Take the tape from LEAVE A LIGHT, change it for the one at BLANK, put that one at LEAVE A LIGHT, close the door."],
      done: "Every tape stands over its own name, and the glass is closed. Tonight Ife copies the song and wipes the silence.",
      fresh: () => ({ door: "shut", slots: ["whales", "blank", "bells", "song", "rain"] }),
      wrong(p, g) { return [p.slots.some((t, i) => t && t !== RIGHT[i]) && "a tape stands over the wrong name", p.slots.includes(null) && "a place on the shelf is empty", p.door === "open" && "the glass door is open"].filter(Boolean); },
      offer(p, g, id) {
        if (id === "door") return p.door === "shut" ? yes("Open the glass door", 1.6, () => { p.door = "open"; return "The door swings to the left without a sound."; }) : g.hand ? no("You still hold a tape", "Put it back before you close the door.") : yes("Close the glass door", 1.6, () => { p.door = "shut"; return "The glass is closed."; });
        const i = +id.slice(4), here = p.slots[i], name = SLOTS[i]; if (p.door === "shut") return no(`${name}, behind glass`, "Open the glass door first.");
        if (!g.hand) return here ? yes(`Take the tape at ${name}`, 1.6, () => { p.slots[i] = null; g.hand = here; return `You hold the tape from ${name}.`; }) : no("An empty place", `The name under it says ${name}.`);
        return here ? yes(`Change it for the tape at ${name}`, 2, () => { p.slots[i] = g.hand; g.hand = here; return `Changed. You hold the one that stood at ${name}.`; }) : yes(`Put the tape at ${name}`, 1.6, () => { p.slots[i] = g.hand; g.hand = null; return `The tape stands at ${name}.`; });
      },
      next(p, g) { if (g.hand) return "slot" + (p.door === "shut" ? 0 : RIGHT.indexOf(g.hand)); const i = p.slots.findIndex((t, k) => t !== RIGHT[k]); return i >= 0 ? p.door === "shut" ? "door" : "slot" + p.slots.findIndex((t, k) => t && t !== RIGHT[k]) : p.door === "open" ? "door" : null; }
    }
  };
  const ORDER = ["ferry", "hut", "station"];
  const HELD = { thread: { name: "THREAD", a: "a ball of thread" }, cork: { name: "CORK", a: "a cork" }, sheet: { name: "SHEET TWO", a: "sheet two" }, ...Object.fromEntries(TAPES.map((t) => [t.id, { name: "A TAPE", a: "a tape" }])) };
  const AWAY = [14, 9, 12, 8, 11];

  const fresh = () => ({ at: "office", dest: null, mended: [], charge: 100, spent: 0, seen: 0, dry: 0, chip: "jump", hand: null, act: null, watch: null, place: null, jump: null, aim: "desk", cue: null, met: false, warned: false, over: false, note: "Odile Marrow is calling from the Office." });
  const here = (g) => PLACES[g.at] || null;
  const things = (g) => g.at === "office" ? ["plate0", "plate1", "plate2", "stile", "desk"] : here(g).things;
  const hush = (g, s) => { if (g.watch && g.watch.phase === "away") g.watch.left = Math.min(g.watch.left, s); };
  const wrong = (g) => here(g) ? here(g).wrong(g.place, g) : [];
  const mendedHere = (g) => !!here(g) && !wrong(g).length;
  const looking = (g) => !!g.watch && g.watch.phase === "look";
  const guarded = (g) => g.chip === "guard" && g.charge > 0;
  const list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);

  /* what the big button does with the thing that is aimed at */
  function offer(g, id = g.aim) {
    if (g.jump) return no("Stepping over …");
    if (g.act) return { label: "Stop, keep still", can: true, stop: true };
    if (g.at === "office") {
      if (id === "desk") return !g.met ? { label: "Answer the call", can: true, call: "start" } : g.mended.length === 3 ? { label: g.over ? "Hear the song again" : "Call Odile", can: true, call: "end" } : { label: "Ask Odile what to do", can: true, call: "help" };
      if (id === "stile") return !g.dest ? no("The Stile is not set", "Choose a year first: one of the three plates on the left.") : { label: `Step over to ${PLACES[g.dest].year}`, can: true, over: g.dest };
      const k = ORDER[+id.slice(5)], p = PLACES[k]; return g.mended.includes(k) ? no(`${p.year} is mended`, p.done) : g.dest === k ? { label: `Step over to ${p.year}`, can: true, over: k } : { label: `Set the Stile to ${p.year}`, can: true, set: k };
    }
    if (mendedHere(g)) return { label: "Return to the Office", can: true, home: true };
    if (id === "person") return no(here(g).who.name, here(g).who.about);
    const o = here(g).offer(g.place, g, id); if (o.can && looking(g) && !guarded(g)) return { ...o, can: false, wait: true, label: "Keep still …", why: here(g).who.look }; return o;
  }
  /* returns what happened, for the page: call, set, jump, work, stop, no, wait */
  function act(g, id = g.aim) {
    const o = offer(g, id); if (!g.act) g.aim = id;
    if (!o.can) { g.note = o.why || g.note; return o.wait ? "wait" : "no"; }
    if (o.stop) { g.act = null; g.note = "You keep still. Nothing has changed."; return "stop"; }
    if (o.home) return goHome(g);
    if (o.call) return "call:" + o.call;
    if (o.set) { g.dest = o.set; g.chip = "jump"; const p = PLACES[o.set]; g.aim = "stile"; g.note = `The Stile is set to ${p.year}: ${p.where}, ${p.name}. Going there takes ${p.cost} per cent of the charge.`; return "set"; }
    if (o.over) { g.jump = { to: o.over, left: OVER }; g.note = `Over the Stile, to ${PLACES[o.over].year}.`; return "jump"; }
    g.warned = false; g.act = { id, left: o.secs, all: o.secs, run: o.run, label: o.label }; g.note = `${o.label} …`; return "work";
  }
  function arrive(g) {
    const { to, why } = g.jump; g.jump = null; g.act = null; g.cue = null; g.hand = null; g.warned = false;
    if (to === "office") {
      const from = PLACES[g.at], key = g.at; g.at = "office"; g.place = null; g.watch = null; g.spent += 100 - g.charge; g.charge = 100; g.chip = "jump";
      if (why === "mended") { g.mended.push(key); g.dest = null; const n = ORDER.findIndex((k) => !g.mended.includes(k)); g.aim = n < 0 ? "desk" : "plate" + n; g.note = `${from.done} A line is back: “${TUNE.lines[from.line]}”`; }
      else { g.dest = key; g.aim = "stile"; g.note = why === "seen" ? `${from.who.seen} We closed that minute behind you. Try again.` : why === "dry" ? "The visor ran dry and we pulled you home. The place is as you first found it." : "You are back, and the place is as you first found it."; }
      return why === "mended" ? "back" : "home";
    }
    const p = PLACES[to]; g.at = to; g.place = p.fresh(); g.charge = 100 - p.cost; g.watch = { phase: "away", left: AWAY[0], n: 0 }; g.aim = p.first; g.note = p.hello; return "arrive";
  }
  /* the way back; the first press only warns when something is out of place */
  function goHome(g) {
    if (!here(g) || g.jump || g.act) return "no"; const w = wrong(g);
    if (w.length && !g.warned) { g.warned = true; g.note = `Not yet as it was: ${list(w)}. Press RETURN again to leave it like that and start this place anew.`; return "warn"; }
    g.jump = { to: "office", left: OVER, why: w.length ? "left" : "mended" }; return "jump";
  }
  function tick(g, dt) {
    const out = []; if (g.jump) { if ((g.jump.left -= dt) <= 0) out.push(arrive(g)); return out; } if (!here(g)) return out;
    const p = here(g), w = g.watch, was = g.charge; g.charge -= DRAIN * dt;
    if ((w.left -= dt) <= 0) {
      if (w.phase === "away") { w.phase = "stir"; w.left += STIR; g.cue = p.who.stir + (g.act ? " Stop, or put the guard chip in!" : ""); }
      else if (w.phase === "stir") { w.phase = "look"; w.left += LOOK; g.cue = p.who.look; }
      else { w.phase = "away"; w.n++; w.left += p === PLACES.ferry && g.place.window === "none" ? 5 : AWAY[w.n % AWAY.length]; g.cue = null; }
      out.push(w.phase);
    }
    if (g.act) {
      if (looking(g)) { if (guarded(g)) { g.charge -= HIDE * dt; g.cue = `${p.who.name.split(" ")[0]} looks straight at you, and sees the wall.`; } else { g.act = null; g.seen++; g.cue = null; g.jump = { to: "office", left: OVER, why: "seen" }; g.note = p.who.seen; out.push("seen"); return out; } }
      if ((g.act.left -= dt) <= 0) { const a = g.act; g.act = null; g.note = a.run(); out.push("done"); if (mendedHere(g)) { g.chip = "jump"; g.note += " Everything is as it was. Press RETURN."; out.push("mended"); } }
    }
    if (was >= LOW && g.charge < LOW) out.push("low");
    if (g.charge <= 0) { g.charge = 0; g.act = null; g.dry++; g.jump = { to: "office", left: OVER, why: "dry" }; g.note = "The charge is gone. The Office pulls you home."; out.push("dry"); }
    return out;
  }
  /* what the scan chip says about a thing: four short lines, and the line in its little window */
  function scan(g, id = g.aim) {
    if (g.at === "office") { const k = /^plate/.test(id) ? ORDER[+id.slice(5)] : null; return k && !g.mended.includes(k) ? { text: ["THIS YEAR", "HAS A TEAR", "SMALL AND", "FRESH"], wave: "off" } : { text: ["ALL IS", "WHERE IT", "WAS", ""], wave: "level" }; }
    if (id === "person") return { text: ["A PERSON", "NOT TO BE", "SCANNED", ""], wave: "none" };
    if (/^slot/.test(id)) { const t = g.place.slots[+id.slice(4)]; if (!t) return { text: ["NOTHING", "HERE", "", ""], wave: "none" }; const w = tape(t).wave; return { text: w === "flat" ? ["THIS TAPE", "IS BLANK", "FROM END", "TO END"] : { song: ["A VOICE", "SINGING", "FOUR LINES", ""], whales: ["LOW CALLS", "FAR AWAY", "ONE EVERY", "MINUTE"], bells: ["METAL ON", "METAL", "SLOW AND", "UNEVEN"], rain: ["SMALL", "KNOCKS", "WITHOUT", "ORDER"] }[t], wave: w }; }
    const p = g.place, off = { stand: !p.stand, window: p.window !== "cork", jar: p.jar === "open", heater: p.heater !== "stowed", socket: p.socket !== "tape", recorder: !p.reels, door: p.door === "open" }[id];
    return off ? { text: ["NOT AS", "IT WAS", "BEFORE THE", "VISIT"], wave: "off" } : { text: ["AS IT WAS", "BEFORE THE", "VISIT", ""], wave: "level" };
  }
  /* the next sensible step: where to aim, and why */
  function next(g) {
    if (g.at === "office") { if (!g.met || g.mended.length === 3) return { id: "desk", say: g.over ? "Everything is mended. You can hear the song again, or start again." : "I have something to tell you. Call me." }; if (g.dest) return { id: "stile", say: `The Stile is set to ${PLACES[g.dest].year}. Step over.` }; const n = ORDER.findIndex((k) => !g.mended.includes(k)); return { id: "plate" + n, say: `Set the Stile to ${PLACES[ORDER[n]].year}: the lit plate on the left.` }; }
    const id = here(g).next(g.place, g); return id ? { id, say: offer(g, id).label + "." } : { id: null, say: "Everything is as it was. Press RETURN on the jump chip." };
  }
  const goal = (g) => g.over ? "The song is whole" : g.at !== "office" ? wrong(g).length ? `${PLACES[g.at].year}: mend it, and be seen by nobody` : `${PLACES[g.at].year} is mended: return` : !g.met ? "Somebody is calling" : g.mended.length === 3 ? "Odile has something to tell you" : `Find the lost lines of “${TUNE.name}”`;

  const HINDSIGHT_RULES = { TUNE, CHIPS, TAPES, SLOTS, RIGHT, PLACES, ORDER, HELD, STIR, LOOK, LOW, OVER, fresh, here, things, offer, act, tick, goHome, scan, next, goal, wrong, mendedHere, looking, guarded, list };
  if (typeof module === "object") module.exports = HINDSIGHT_RULES; else root.RULES = HINDSIGHT_RULES;
})(this);
