"use strict";
/* All words outside the screens. No page here. */
const STORY = ((N) => {
  const EDGE = { "b-d": "the Rope stair", "f-3": "the Well stair" }, SMALL = ["no", "one", "two", "three", "four", "five", "six"];
  const cap = (s) => s[0].toUpperCase() + s.slice(1), low = (p) => p.name[0].toLowerCase() + p.name.slice(1), num = (n) => SMALL[n] ?? String(n), souls = (n) => n === 1 ? "one person" : `${num(n)} people`, door = (d) => `the ${N.DOORS[d]} door`, be = (p) => /^One|(sledge|choir|carrier|crew)$/.test(p.name) ? "is" : "are", verb = (p, s, m) => be(p) === "is" ? s : m;
  const status = (p) => ({ quiet: "not heard yet", heard: "steps", known: `${p.guess}, no door yet`, walking: `${p.guess}, to ${N.DOORS[p.door]}`, door: `${p.guess}, at ${N.DOORS[p.door]}`, opening: `${N.DOORS[p.door]} is open`, lock: `${p.n}, in the lock`, lift: `${p.n}, in the lift`, home: `${p.n}, home` })[p.state];
  const goal = (G) => G.phase === "before" ? "Storm over Holdfast, and 22 people are still in the tunnels." : G.phase === "end" ? "One hundred and forty of one hundred and forty. Everybody is in." : `Bring everybody in: ${N.home(G)} of ${N.total(G)} are home.`;
  const note = (G, p, view, tilt, calm) => {
    if (G.phase === "before") return "All of them hung a tag on the board and asked to be looked for. Hear them, count them, choose a door, open it, send the lift.";
    if (G.phase === "end") return ending(G);
    if (view === "listen") return Math.abs(tilt) > 1.5 ? `Bring the line level: turn ${tilt > 0 ? "left" : "right"}. Then the lamps are sharp.` : "The line is level. How many lamps are on the dotted ring?" + (calm ? "" : " They go dark between two steps.");
    if (view === "desk") return `Twelve fans. Three shares move one door, the lift or a heater; the rest is air. Blue: ${G.shares} for moving. Air: ${N.forAir(G)}, and the house breathes ${N.need(G)}.`;
    if (view === "plan") return "Three halls with beds. On the plan stands who waits in each: people sleep better beside their own.";
    if (view === "fans") return Object.keys(G.fans).length ? "A fan full of frost gives no air. Thaw it." : Object.keys(G.ice).length ? "All fans turn. Ice shuts a tunnel: a heater can open it." : "All fans turn, and no tunnel is shut.";
    if (!p) return "Nobody needs you now. Watch the lamps.";
    return { quiet: "Nothing to hear yet.", heard: `${p.name}: steps in the rock. Listen, and count them.`, known: `${p.name}: which door? The white line shows the way.`, walking: `${p.name} ${verb(p, "walks", "walk")} to ${door(p.door)}.`, door: `${p.name} ${be(p)} at ${door(p.door)}. Open it.`, opening: `${cap(door(p.door))} is open and counts ${num(p.guess)}.`, lock: `${p.name} ${be(p)} in the warm lock. To which hall does the lift go?`, lift: `The lift goes down to the ${N.HALLS[p.hall]}.`, home: `${p.name} ${be(p)} home, in the ${N.HALLS[p.hall]}.` }[p.state];
  };
  const news = (G, e) => { const p = e.p; return {
    heard: () => `Steps in the rock: ${low(p)}.`, door: () => `${p.name} ${verb(p, "knocks", "knock")} at ${door(p.door)}.`, in: () => `${cap(souls(p.n))} in the lock. ${cap(door(p.door))} is shut again.`,
    outside: () => `${cap(door(p.door))} closed after ${num(e.was.n)}, as you had counted. ${cap(souls(e.out))} still ${e.out === 1 ? "stands" : "stand"} outside. Open again.`, waited: () => `${cap(door(p.door))} waited for more than came. ${cap(souls(p.n))} in, and a lot of cold air.`,
    home: () => `${p.name}: home. ${p.own ? "Their own people had kept the beds warm." : `Their own people wait in the ${N.HALLS[p.want]}; they will meet at breakfast.`}`,
    turned: () => `Ice ahead: ${low(p)} ${verb(p, "takes", "take")} another way.`, stopped: () => `Ice shuts the way. ${p.name} ${verb(p, "waits", "wait")} for another door.`, ice: () => `Ice shuts ${EDGE[e.edge]}.`, melted: () => `${cap(EDGE[e.edge])} is open again.`, frost: () => `Fan ${String(e.fan).padStart(2, "0")} is full of frost. See Fans.`, thawed: () => `Fan ${String(e.fan).padStart(2, "0")} turns again.`, thin: () => "The air is thin. People sit down to rest, and everything is slow. Give shares back at the desk.", end: () => "The last door is shut, from the inside.",
  }[e.what](); };
  const place = (n, c = "film", C) => { const [x, y] = C[c].at[n]; return `${y < 400 ? "far up" : "near the doors"}, ${x < 430 ? "left" : x > 610 ? "right" : "in the middle"}`; };
  const lamps = (p) => { const n = p.n; return `${cap(Array(n).fill("step").join(", "))}. ${cap(num(n))} ${n === 1 ? "lamp" : "lamps"}.`; };
  const reading = (G) => `Outside ${N.outside(G)} degrees. Home ${N.home(G)} of ${N.total(G)}. Air ${Math.round(G.air)} percent. ` + G.parties.filter((p) => p.state !== "quiet").map((p) => `${p.name}: ${status(p)}.`).join(" ") + (Object.keys(G.ice).length ? ` Ice in ${Object.keys(G.ice).map((e) => EDGE[e]).join(" and ")}.` : "");
  const ending = (G) => { const s = G.stats, m = Math.max(1, Math.round(G.t / 60)), long = Math.max(...G.parties.map((p) => p.cold)); return [`The watch took ${m} ${m === 1 ? "minute" : "minutes"}.`, s.own >= 22 ? "Everybody sleeps beside their own people." : s.own ? `${s.own} of 22 sleep beside their own people; the others meet at breakfast.` : "They all meet their own people at breakfast.", s.recount ? "Somebody stood outside a shut door for a while, and tells it as a good story now." : "No door closed on anybody.", long > 80 ? "There are cold feet, and hot stones for them." : "", s.floor ? "Some sleep on blankets on the floor." : "", s.low < 40 ? "The air was thin; now all fans blow for breath alone." : ""].filter(Boolean).join(" "); };
  return { goal, note, news, status, reading, lamps, ending, place, EDGE, door, num, souls };
})(typeof module !== "undefined" ? require("./night.js") : NIGHT);
if (typeof module !== "undefined") module.exports = STORY;
