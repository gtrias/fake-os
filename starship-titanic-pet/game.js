"use strict";
/* The evening: who is in the room, what is in the pockets, what the levers do, and what it takes to get in to supper.
   Every action returns the lines it produced; the page shows them. No page needed. */
const WHO = { pomfret: "Pomfret", tansy: "Tansy", barnaby: "Barnaby" };
const THINGS = {
  ticket: ["Ticket, economy", "Ticket. Economy class. Not valid for supper, daylight or cushions."],
  sweet: ["Boiled sweet", "Boiled sweet. One careful owner."],
  key: ["Small key", "Small key. It opens something, on another ship."],
  spoon: ["Soup spoon", "Soup spoon. Still warm. Still hopeful."],
  napkin: ["Napkin", "Napkin, folded into a mountain by somebody with time."],
  tie: ["Blue tie", "Blue tie with stripes. Lost by you, officially."],
  chit: ["Supper chit", "Supper chit, signed. “Admit one, and whoever is with them.”"],
};
const GADGETS = {
  lamp: ["Lamps", "Lower the lamps to a tactful level", "Raise the lamps and face the facts"],
  chair: ["Folding chair", "Raise one chair, velvet, forbidden", "Put the chair back where nobody sat"],
  clock: ["Clock", "Persuade the clock to move", "Let the clock have its rest"],
  gramophone: ["Gramophone", "Play the record", "Spare us the record"],
  picture: ["Portrait", "Turn the founder to the wall", "Turn the founder back, with respect"],
  door: ["Supper room door", "Attempt the door", "Attempt the door"],
};
const TUBES = { linen: ["Linen room", "Tube to the linen room"], galley: ["Galley", "Tube to the galley"], baggage: ["Baggage hold", "Tube to the baggage hold"] };

function evening() {
  const S = {
    who: "pomfret", guest: null, name: "", ask: null, asked: {}, last: null, said: 0, understood: 1,
    patience: { pomfret: 6, tansy: 6, barnaby: 6 }, sulk: {},
    bag: ["ticket", "sweet", "key"], hold: null, tubes: { linen: ["napkin"], galley: ["spoon"], baggage: [] },
    on: { lamp: false, chair: false, clock: false, gramophone: false, picture: false, door: false },
    tie: "lost", chit: "none", reason: false, inside: false, won: false,
  };
  const fill = (t, r = {}) => t.replaceAll("{n}", S.name || "passenger").replaceAll("{w}", r.w || "that").replaceAll("{c}", TALK.count);
  const NEVER_REPEATS = /^(repeat|unknown|muddle|badreason|empty|arrive|sulk|g_|thing_|won)/;
  const line = (id, r, who = S.who) => {
    const list = LINES[who][id]; if (!list?.length) return null;
    const k = `${who}.${id}`, n = S.asked[k] || 0; S.asked[k] = n + 1;
    const text = fill(list[n % list.length], r);
    // Asked more often than there are answers: the robot notices.
    if (n >= list.length && n % list.length === 0 && !NEVER_REPEATS.test(id)) return { by: who, text: `${line("repeat", r, who).text}\n${text}` };
    return { by: who, text };
  };
  const own = (text, who = S.who) => ({ by: who, text });
  const sys = (text) => ({ by: "system", text }), head = (who) => ({ by: "head", text: `Chatting with ${WHO[who]}` });
  const turn = (who) => { S.who = who; S.ask = null; return head(who); };
  const drop = (thing) => { S.bag.splice(S.bag.indexOf(thing), 1); S.hold = null; };
  const missing = () => [S.tie !== "worn" && "a collar", S.chit !== "given" && "a signed chit", !S.reason && "a reason"].filter(Boolean);
  const check = (out) => {
    const m = missing(); if (m.length) { out.push(own(`I still need ${m.join(" and ")}.`, "pomfret")); return out; }
    S.won = true; S.who = "pomfret"; S.guest = null; S.ask = null; S.sulk = {}; S.on.lamp = false;
    out.push(own("Collar. Chit. Reason. Well.\nI am going to put my hand down now. I have not done this before. After you. No. Together."), sys("The door is open. Supper is served."));
    return out;
  };
  const mood = (n) => { S.patience[S.who] = Math.max(0, Math.min(6, S.patience[S.who] + n)); };

  // What each robot does before it looks for a line: its part of the evening.
  const PART = {
    pomfret(r) {
      const id = r.subject, asked = S.ask === "reason", why = r.got.has("reason") && !/\breasons?\b/.test(r.flat);
      S.ask = null;
      if (id === "invite") { if (r.not && !/because|so (that )?you|why/.test(r.flat)) return [line("uninvited")]; if (S.reason) return [line("invited")]; S.reason = true; return check([line("invite")]); }
      if (id === "inside") { S.inside = true; S.ask = "reason"; return [line("inside")]; }
      if (id === "collar" && S.tie === "worn") return [own("Blue. With stripes. I approve of your neck. Only of your neck.")];
      if (id === "collar" && S.tie === "bag") return [line("thing_tie")];
      if (id === "chit" && S.chit === "given") return [own("I have it. It is signed. It says “and whoever is with them”, which I took for a slip of the pen.")];
      if (id === "chit" && S.chit === "bag") return offer("chit");
      if (id === "need" || id === "open") { S.ask = "reason"; const m = missing(); return [m.length === 3 ? line(id) : own(`Still closed. You have been busy, I see. I still need ${m.join(" and ")}.`)]; }
      if (id === "reason" && !why) { S.ask = "reason"; return [line("reason")]; }
      // A reason, but about the visitor: "because ...", or a sentence nobody else can place after he asked for one.
      if (why || (asked && (id === null || id === "hungry"))) { S.ask = "reason"; return [id === "hungry" ? line("hungry") : line("badreason", { w: r.strange.at(-1) || r.words.at(-1) })]; }
      return null;
    },
    tansy(r) {
      const id = r.subject, wants = ["chit", "supper", "need"].includes(id) || (S.ask === "chit" && (r.got.has("yes") || r.got.has("please") || id === null)); S.ask = null;
      if (!wants || (id === "need" && !S.on.chair)) return null;
      if (S.chit !== "none") return [line("chitdone")];
      if (!S.on.chair) return [line("chitstand")];
      if (S.on.lamp) { S.ask = "chit"; return [line("chitdark")]; }
      S.chit = "bag"; S.bag.push("chit"); return [line("chitsign")];
    },
    barnaby(r) {
      const id = r.subject, ask = S.ask, blue = r.got.has("blue"), other = r.got.has("red"), tie = r.got.has("collar"), lost = r.got.has("lost"); S.ask = null;
      const post = () => { S.tie = "tube"; S.tubes.baggage.push("tie"); return [line(blue ? "tieright" : "tiewrong")]; }, next = (a, l) => { S.ask = a; return [line(l)]; };
      if (S.tie !== "lost") return tie ? [line("tiedone")] : null;
      if (ask === "colour") { if (blue || other || (id === null && r.words.length < 4)) return post(); if (["colour", "yes", "no", "help"].includes(id)) return next("colour", "tiecolour"); }
      if (tie && lost && !r.not) return blue || other ? post() : next("colour", "losttie");
      if (ask === "lost" && r.not) return next("lost", "notlost");
      if (ask === "lost" && (r.got.has("yes") || lost)) return next("colour", "losttie");
      if (tie) return next("lost", "asktie");
      return ["supper", "need"].includes(id) ? next("lost", id) : null;
    },
  };

  function send(text) {
    let t = text.replace(/\s+/g, " ").trim().slice(0, 160); if (!t) return [line(S.won ? "won" : "empty")];
    const out = [own(t, "you")]; S.said++;
    // "Tansy, ..." turns to that robot, when it is in the room.
    const to = /^(?:hey |hello |hi |dear )?(pomfret|tansy|barnaby)[,:!] ?/i.exec(t), called = to?.[1].toLowerCase();
    if (called && !S.won && (called === S.who || called === "pomfret" || called === S.guest)) {
      if (called !== S.who) out.push(turn(called));
      t = t.slice(to[0].length); if (!t) { out.push(line("hello")); return out; }
    }
    const r = TALK.read(t), who = S.who, id = r.subject; S.understood = r.share;
    if (id === "myname") S.name = r.name[0].toUpperCase() + r.name.slice(1);
    if (S.won) { out.push(["myname", "joke", "founder"].includes(id) ? line(id) : line("won")); return out; }
    if (S.sulk[who]) { if (r.got.has("sorry") && !r.not) { S.sulk[who] = false; S.patience[who] = 4; out.push(line("sorry")); } else out.push(line("sulk")); return out; }
    if (id === "stupid" || id === "force") { mood(-2); if (!S.patience[who]) { S.sulk[who] = true; out.push(line("sulked")); return out; } }
    if (["nice", "thanks", "sorry", "please", "inside"].includes(id)) mood(1);
    if (id === "again" && S.last) { out.push(own(`I said: ${S.last}`)); return out; }
    const longest = r.strange.reduce((a, b) => (b.length > a.length ? b : a), "");
    const said = PART[who](r) || [(id && line(id, r)) || (longest ? line("unknown", { w: longest }) : line("muddle"))];
    S.last = said.find((l) => l.by === who)?.text || S.last; out.push(...said); return out;
  }
  function call(who) {
    if (S.won) return who === "pomfret" ? [] : [sys(`${WHO[who]} has gone in to supper. So has everybody.`)];
    if (who === S.who) return who === "pomfret" ? [] : [sys(`${WHO[who]} is already here, and listening.`)];
    const out = [turn(who)]; if (who === "pomfret") return out;
    S.guest = who; const seat = who === "tansy" && S.on.chair && S.chit === "none"; if (seat) S.ask = "chit";
    out.push(line(seat ? "chairup" : "arrive")); return out;
  }
  // Give a thing to a robot. The tie is for the visitor's own neck.
  function offer(thing, who = S.who) {
    if (S.won) return [line("won")];
    const out = who === S.who ? [] : [turn(who)];
    if (S.sulk[who]) return [...out, line("sulk")];
    if (thing === "chit" && who === "pomfret") { S.chit = "given"; drop("chit"); out.push(own("One supper chit. Signed. By somebody sitting down, I can tell by the loops.")); return check(out); }
    out.push(line(`thing_${thing}`)); return out;
  }
  function wear() {
    S.tie = "worn"; drop("tie"); const out = [sys("You put on the tie. It knows what to do. You do not.")];
    if (S.who !== "pomfret") return out;
    out.push(own("A collar! It is blue. It is straight. You have a neck.")); return check(out);
  }
  function lever(g) {
    if (g === "door") return [sys("The door considers it, and stays as it is."), ...(S.won ? [] : [line("g_door")])];
    const on = S.on[g] = !S.on[g]; if (S.won) return [];
    if (g === "chair" && S.guest === "tansy") {
      if (!on) return [line("chairgone", {}, "tansy")]; if (S.chit !== "none") return [own("Don’t mind if I do.", "tansy")];
      const out = S.who === "tansy" ? [] : [turn("tansy")]; S.ask = "chit"; out.push(line("chairup")); return out;
    }
    const list = LINES[S.who][`g_${g}`]; return list ? [own(list[on ? 0 : list.length - 1])] : [];
  }
  // The tubes answer on the line of the panel, so they return one text.
  function tube(place, op) {
    const box = S.tubes[place];
    if (op === "fetch") { const got = box.pop(); if (!got) return "Fetched: a small draught."; S.bag.push(got); if (got === "tie") S.tie = "bag"; S.hold = got; return `Fetched: ${THINGS[got][0].toLowerCase()}. It is in your pockets.`; }
    const t = S.hold; if (!t) return "Choose a thing in your pockets first. Then transmit it.";
    drop(t); box.push(t); if (t === "tie") S.tie = "tube"; return `Transmitted: ${THINGS[t][0].toLowerCase()}. Fetch brings it back.`;
  }
  function hint() {
    if (S.won) return "You are in. Say something to Pomfret, or start another evening.";
    if (S.sulk[S.who]) return `${WHO[S.who]} is cross. Write “sorry”.`;
    if (!S.said) return "Write “Can I come in?” on the line and press Enter.";
    const sent = Object.keys(S.tubes).find((k) => S.tubes[k].includes("chit")); if (sent) return `Your chit is in the tube of the ${TUBES[sent][0].toLowerCase()}. Fetch it back.`;
    if (S.tie === "lost") return S.who === "barnaby" ? "Tell Barnaby that you lost a tie." : "A collar: call Barnaby, the trunk, with the lower picture on the right. Ask him for a tie.";
    if (S.tie === "tube") return "The tie is in a tube. Open the third drawing (F3), turn the page, choose the baggage tube and press Fetch.";
    if (S.tie === "bag") return "Put on the tie: open the second drawing (F2), choose the tie and press Wear.";
    if (S.chit === "none") return S.on.chair ? "Call Tansy, the kettle, and ask her for a chit." : S.guest === "tansy" ? "Tansy signs sitting down. Open the third drawing (F3), choose the chair and pull the lever." : "A chit: call Tansy, the kettle, with the upper picture on the right.";
    if (S.chit === "bag") return "Give the chit to Pomfret: second drawing (F2), choose it, press Give. Or drag it to him.";
    if (S.who !== "pomfret") return "Talk to Pomfret again: click him, or press Esc.";
    return S.inside ? "He has never seen the room, and you are going in. Ask him along." : "A reason: ask Pomfret whether he has ever been inside.";
  }
  return { S, send, call, offer, wear, lever, tube, hint, missing };
}
if (typeof module !== "undefined") module.exports = { evening, WHO, THINGS, GADGETS, TUBES };
