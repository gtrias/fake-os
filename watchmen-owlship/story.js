"use strict";
/* NIGHTJAR — every word that the visitor reads: the task, the next step, the radio, the morning. No page here. */
(function (root, make) { if (typeof module === "object") module.exports = make(require("./town.js"), require("./flight.js")); else root.STORY = make(root.TOWN, root.FLIGHT); })(this, (TOWN, F) => {
  const COUNT = ["nobody", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"], up = (s) => s[0].toUpperCase() + s.slice(1), folk = (n) => n === 1 ? "one person" : `${COUNT[n]} people`, seats = (n) => n === 1 ? "one seat" : `${n ? COUNT[n] : "no"} seats`;
  const side = (x, close = 6) => Math.abs(x) < close ? "right ahead" : x < 0 ? "on the left" : "on the right", toward = (a) => Math.abs(a) < 20 ? "ahead" : Math.abs(a) > 150 ? "behind you" : a < 0 ? "to the left" : "to the right";
  const tens = (m) => Math.max(10, Math.round(m / 10) * 10);
  /* The task and the next step. `touch` says it with buttons, not with keys. */
  const guide = (S, touch = false) => {
    const k = touch ? { push: "“Push”", pull: "“Pull”", turn: "the arrows", horn: "the horn" } : { push: "↑", pull: "↓", turn: "← or →", horn: "the horn (H)" }, n = S.aboard.reduce((q, id) => q + F.info(id).n, 0), next = F.next(S), R = F.range(S);
    if (S.phase === "moored") return { title: "Twelve people are on the roofs.", note: "The river has taken the town of Underhythe. Find them with your lamp and bring them up to Kiln Hill. The ship has four seats, and each group goes together. How few trips can you make?", button: "Cast off" };
    if (S.phase === "done") return { title: S.trips <= F.fewest ? "Everybody is on the hill. Three trips!" : `Everybody is on the hill. ${up(COUNT[S.trips] ?? String(S.trips))} trips.`, note: S.trips <= F.fewest ? "It cannot be done in fewer. The rain has stopped, and somebody has made soup for thirteen." : "Nobody was left behind, and that is what counts. With full seats, three trips are enough.", button: "Fly another night" };
    if (S.job) {
      const J = S.job; if (J.what === "down") return { title: "Down on the hill", note: "Hands reach up out of the dark. Mind the step.", button: "Setting them down" };
      const who = F.info(J.id); return { title: { light: "Hold the lamp on them!", wind: "Wait for the wind" }[J.stop] ?? "The basket goes down", button: "Basket going down", note: { light: `They cannot see the basket. Bring the light back with ${touch ? "the arrows" : "the arrows"}.`, wind: `Wind ${Math.round(S.wind)}. Over ${F.LIMIT} the basket swings too much. A gust is short: keep the light on them.`, coming: "The ship slides over the roof. Keep them in the light." }[J.stop] ?? `${up(folk(who.n))} from ${who.at}. The wind pulls at the lamp: keep them in the light.` };
    }
    const target = S.goal === "hill" ? null : F.info(S.goal), g = target && F.of(S, S.goal);
    if (S.mode === "scan") {
      if (next === "lower" || next === "full") { const p = F.info(S.on); return next === "lower" ? { title: `${up(folk(p.n))} at ${p.at}`, note: `${p.who}. They fit: ${seats(F.free(S))} free.`, button: "Lower the basket" } : { title: "Not enough seats", note: `${up(folk(p.n))} at ${p.at}, and they go together. You have ${seats(F.free(S))}. Take the others to the hill and come back.`, button: "Tell them" }; }
      if (next === "down") return { title: "Over Kiln Hill", note: `${up(folk(n))} aboard. The lanterns below are the landing place.`, button: "Set them down" };
      if (S.on) return { title: "Somebody is there", note: "Keep the light on them for a moment.", button: "Sound the horn" };
      if (target && R < 95) return { title: `Look for ${target.at}`, note: `It is ${target.mark}. The wheel turns the lamp now: ${touch ? "the arrows, or press a place in the window" : "arrows, or press a place in the window"}. Nobody? Sound ${k.horn}: they answer with a light.`, button: "Sound the horn" };
      return { title: "The ship stands still", note: `The wheel turns the lamp now. To go on, hold ${k.push} until the lamp is at its end and the ship follows.`, button: "Sound the horn" };
    }
    const a = F.turnTo(S), title = target ? `To ${target.at}: ${folk(target.n)}` : n ? `To Kiln Hill with ${folk(n)}` : "To Kiln Hill", button = "Sound the horn";
    if (S.v < 2) return { title, button, note: `Hold ${k.push} to push the wheel. The ship starts slowly, and then it keeps its speed.` };
    if (Math.abs(a) > 14 && R > 45) return { title, button, note: `Turn with ${k.turn} until the red mark stands in the middle of the upper arc. It is ${toward(a)}.` };
    if (R > 105) return { title, button, note: `A good course. ${tens(R)} metres. ${S.fans.includes(0) ? "One fan has stopped, so the ship is slow: start it again on the screen Fans." : target ? `Look for ${target.mark}.` : "The hill has lanterns."}` };
    if (g && g.state !== "waits") return { title, button, note: `They are ${toward(a)}. Hold ${k.pull} to pull the wheel until the ship stands.` };
    return { title, button, note: target ? `You are close. Hold ${k.pull} until the ship stands. Then the wheel turns the lamp: look for ${target.mark}.` : `Hold ${k.pull} until the ship stands over the lanterns.` };
  };
  const FIRST = "Maud on the hill: “Three calls so far. Three people at the mill, one on a bus at Low Quay, two at the chapel in Tanners Row.”", SECOND = "Maud on the hill: “Three more calls. Two on the market. In Orchard Side, one on the water tower and three at the inn.”";
  const ABOARD = { mill: "Ida Garrod: “We burnt the pattern books to keep warm. Good riddance.”", bus: "Lew Brannock: “I kept the lights on until the battery drowned. Route 9 is cancelled.”", chapel: "Hester Imrie: “Walt wanted to ring the bell. I told him the bell is under us.”", market: "Marguerite Coyle: “No noise at all! We thought you were a cloud with a lamp.”", tower: "Agnes Thole: “Biscuit goes on my lap. He needs no seat.”", inn: "Rafe Ostler: “Yun saved the soup. The whole pot. Mind your feet.”" };
  const news = (e, S) => { const p = e.id && F.info(e.id); switch (e.name) {
    case "off": return FIRST; case "scan": return "The wheel is back. The ship stands, and the wheel turns the lamp."; case "flight": return "The ship goes on."; case "left": return "The basket is up again. They wait.";
    case "seen": return `Somebody waves, ${side(e.side)}!`; case "found": return `${up(folk(p.n))}: ${p.who}.`; case "lower": return "The winch turns."; case "aboard": return ABOARD[e.id];
    case "full": return `They go together and need ${seats(p.n)}. “We can wait. Just do not forget us!”`; case "stop": return e.why === "wind" ? "A gust. The basket waits." : "The light has left them. The basket waits.";
    case "hail": return e.id ? `An answer: a small light ${toward(e.side)}, about ${tens(e.d)} metres.` : "Only the rain answers. Nobody is within 170 metres."; case "setting": return "The ship comes down to the lanterns.";
    case "safe": return e.more.length ? SECOND : `Maud on the hill: “${up(folk(e.who.reduce((n, id) => n + F.info(id).n, 0)))} in the dry. ${up(folk(F.ALL - F.saved(S)))} still out there.”`; case "done": return "Maud on the hill: “That was the last of them. Come down, there is soup.”";
    case "fan": return "A branch in the second fan. It has stopped, and the ship is slow. Start it again on the screen Fans."; case "starting": return "The fan spits leaves."; case "started": return "Four fans turn again."; case "edge": return "Only water out there. The ship turns back."; case "rest": return "The ship waits. Any key goes on."; } return ""; };
  /* The state of everything, for who cannot see the screens. */
  const tell = (S) => { const L = F.local(S), p = S.goal === "hill" ? "Kiln Hill" : F.info(S.goal).at; return `${S.mode === "flight" ? `Flying, speed ${Math.round(S.v)}` : `Standing, lamp ${Math.round(L.ahead)} metres ahead and ${Math.abs(Math.round(L.side))} ${L.side < 0 ? "left" : "right"}`}. Over ${TOWN.over(S.x, S.y).toLowerCase()}. To ${p}: ${tens(F.range(S))} metres, ${toward(F.turnTo(S))}. Wind ${Math.round(S.wind)}. ${up(seats(F.free(S)))} free.`; };
  const AFTER = { mill: "Ida draws a new mill on a paper plate.", bus: "Lew has parked by the stove.", chapel: "Walt and Hester argue about the bell, hand in hand.", market: "Dev counts blankets, Marguerite counts Dev.", tower: "Agnes sleeps. Biscuit guards the soup.", inn: "The inn is open: one pot, no walls." };
  const morning = (S) => S.landings.map((ids, i) => ({ trip: i + 1, n: ids.reduce((q, id) => q + F.info(id).n, 0), lines: ids.map((id) => AFTER[id]) }));
  return { guide, news, tell, morning, folk, seats, COUNT, up, FIRST, SECOND };
});
