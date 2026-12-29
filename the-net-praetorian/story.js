"use strict";
/* FOOTPRINT: who sits where, what nine desks wrote in one hour, and what counts as an answer. No DOM here.
   Everything is invented. Addresses come from the ranges kept for documentation (RFC 5737), names end in .example. */
(function (root) {
  const sec = (t) => { const [m, s] = t.split(":").map(Number); return m * 60 + s; };
  const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

  /* The desks: address, who sits there (all adults, all at work), where the port is, and whether the desk was awake at 00:00. */
  const desks = {
    B401: { ip: "192.0.2.41", who: "Odile Marchbank", age: 44, work: "Counter", port: 1, awake: true },
    B402: { ip: "192.0.2.47", who: "", work: "Desk for loan", port: 7, awake: false },
    B403: { ip: "192.0.2.43", who: "Teodor Pask", age: 36, work: "Ferry passes", port: 3, awake: true },
    B404: { ip: "192.0.2.44", who: "Juno Kettering", age: 29, work: "Post room", port: 4, awake: true },
    B405: { ip: "192.0.2.45", who: "Greta Sollow", age: 58, work: "Registrar", port: 5, awake: false },
    B406: { ip: "192.0.2.46", who: "Wim Aldous", age: 63, work: "Old paper", port: 6, awake: false },
    B407: { ip: "192.0.2.42", who: "Ivo Lark", age: 41, work: "New cards", port: 2, awake: true },
    B408: { ip: "192.0.2.48", who: "Ambrose Finch", age: 50, work: "Licences", port: 8, awake: false },
  };

  /* What each desk wrote: [minute:second, kind, text, colour, more]. g: written or confirmed; a: commands and states.
     more: is (an answer), up (the desk wakes or falls quiet), go (what a press leads to), say (what it means, if it is no answer). */
  const rows = {
    B401: [
      ["57:12", "Key", "Note <TAB> I have given her a chair and tea. <CR>", "g"],
      ["52:05", "App", "Card 4417 was last written at 31:40 from 192.0.2.47", "g", { go: "find 192.0.2.47" }],
      ["51:48", "Key", "card 4417 <CR>", "g"],
      ["51:20", "Key", "Note <TAB> She says she is Ilse Harrow. Her card says Rook, Dora. <CR>", "g", { say: "That is what she says. Find the name written down before 31:40, by somebody who had no reason to doubt it." }],
      ["50:31", "App", "/COUNTER/ next, please", "a"],
      ["31:55", "Key", "2 library cards and 1 dog licence <CR>", "g"],
      ["28:15", "Key", "Lunch: 2 soups and 1 pie <CR>", "g"],
      ["00:00", "SYS", "Desk awake", "a"],
    ],
    B402: [
      ["33:05", "SYS", "Desk quiet", "a", { up: false }],
      ["32:44", "Key", "^W [close]", "a"],
      ["32:31", "App", "Confirmation: card 4417 is kept", "g", { say: "Here the card was kept. The line that wrote the name is just below." }],
      ["31:40", "Key", "Name <TAB> Rook, Dora <TAB> Why <TAB> card not used + owner gone <CR>", "g", { is: "line" }],
      ["31:12", "App", "/CARDS/ 4417", "a", { say: "Here the card was opened. The line that wrote the name is just above." }],
      ["30:41", "Key", "Who are you? <TAB> sollow <CR>", "g", { say: "The loan desk asks for a name, not for a proof. Look at what Greta Sollow was doing at B405 at that minute." }],
      ["30:38", "SYS", "Desk awake", "a", { up: true }],
    ],
    B403: [
      ["49:10", "SYS", "Desk quiet", "a", { up: false }],
      ["48:33", "Key", "Pass 4417 <TAB> Rook, Dora <TAB> 17:10 boat, 1 adult + 1 cello <CR>", "g", { is: "hand", say: "The new name, used at 48:33. The card was changed before that, at 31:40. Remember this desk." }],
      ["47:50", "App", "/PASSES/", "a"],
      ["37:40", "SYS", "Desk awake", "a", { up: true }],
      ["29:55", "SYS", "Desk quiet", "a", { up: false }],
      ["29:30", "App", "Card 4417: not used for eleven years", "g", { say: "So somebody at this desk was reading card 4417 two minutes before it changed." }],
      ["28:49", "Key", "card 4417 <CR>", "g", { say: "This desk asked for card 4417 before it changed. Asking is not changing it." }],
      ["27:16", "Key", "To B407 <TAB> No papers + no card. She has to play on Sunday. Can we help? <CR>", "g", { is: "hand", go: "desk B407 27:16" }],
      ["24:40", "Key", "Pass 2208 <TAB> 2 adults + 1 dog <CR>", "g", { is: "hand" }],
    ],
    B404: [
      ["52:30", "Key", "Tea for the counter, 2 sugars & a biscuit <CR>", "g"],
      ["46:30", "Key", "Post for the lighthouse: send it back, nobody there since the lamp went automatic <CR>", "g", { say: "So everybody thinks that the lighthouse is empty." }],
      ["33:50", "SYS", "Desk awake", "a", { up: true }],
      ["30:05", "SYS", "Desk quiet", "a", { up: false }],
      ["29:40", "Key", "3 sacks for the boat & 1 for the hill <CR>", "g"],
      ["14:05", "Key", "Water the plant of B408 & turn it to the window <CR>", "g"],
    ],
    B405: [
      ["45:10", "SYS", "Desk quiet", "a", { up: false }],
      ["36:10", "App", "Confirmation: letter is kept", "g"],
      ["35:02", "Key", "Yours faithfully, Greta Sollow <CR>", "g"],
      ["32:20", "Key", "And so the roof must wait until spring. <CR>", "g", { say: "At 32:20 Greta was here, writing about a roof. She was not at the loan desk." }],
      ["31:31", "Key", "We have asked the council twice, and twice it has rained. <CR>", "g", { say: "At 31:31 Greta was here, writing about a roof. She was not at the loan desk." }],
      ["30:50", "Key", "Dear Mr Alder, about the roof: <CR>", "g"],
      ["29:58", "App", "/LETTERS/ new", "a"],
      ["29:40", "SYS", "Desk awake", "a", { up: true }],
    ],
    B406: [
      ["22:08", "SYS", "Desk quiet", "a", { up: false }],
      ["21:15", "App", "Confirmation: drawer 44 is copied", "g"],
      ["20:30", "Key", "Paper card 4417 <TAB> Harrow, Ilse <TAB> keeper of the North Skerry light <CR>", "g", { is: "name" }],
      ["20:02", "Key", "Paper card 4416 <TAB> Haddow, Piers <TAB> cooper <CR>", "g", { say: "The card before hers in the drawer. Look one line higher." }],
      ["19:52", "App", "/OLD PAPER/ drawer 44", "a"],
      ["18:40", "Key", "Copying drawer 44 today, from ink. If I read aloud, tell me <CR>", "g"],
      ["18:31", "SYS", "Desk awake", "a", { up: true }],
    ],
    B407: [
      ["44:00", "SYS", "Desk quiet", "a", { up: false }],
      ["33:20", "SYS", "Desk awake", "a", { up: true }],
      ["29:02", "SYS", "Desk quiet", "a", { up: false }],
      ["28:40", "Key", "Gone for soup and a pie, back soon <CR>", "g"],
      ["27:58", "Key", "To B403 <TAB> New cards take nine weeks, and nobody gets one without papers. Sorry <CR>", "g", { go: "desk B403 27:16" }],
      ["27:16", "App", "Message from B403", "g", { go: "desk B403 27:16" }],
    ],
    B408: [
      ["00:00", "SYS", "Desk asleep. On leave until Monday", "a"],
    ],
  };
  for (const id in rows) rows[id] = rows[id].map(([at, kind, text, colour, more]) => ({ at, s: sec(at), kind, text, colour, ...more }));

  /* Awake at a second of the hour, from the lines of the desk itself. */
  const awake = (id, s) => {
    let up = desks[id].awake;
    for (const r of [...rows[id]].reverse()) if (r.up !== undefined && r.s <= s) up = r.up;
    return up;
  };

  /* A line was pressed. found: { line, hand, name }. Says what it gives and what it means. */
  const FOUND = {
    line: "That is the line. At 31:40, at the loan desk, somebody wrote another name over hers. But who? They signed “sollow”.",
    hand: "The same hand: it always writes “+”. This is the desk of Teodor Pask, ferry passes. A cellist, Dora Rook, had no papers and has to play on Sunday. He gave her a card that nobody seemed to use.",
    name: "Harrow, Ilse. Copied from ink at 20:30, eleven minutes before the change. That is her name.",
  };
  const PLUS = new Set(["B403"]);
  function judge(found, id, row) {
    if (row.is && !found[row.is] && !(row.is === "hand" && !found.line)) return { hit: row.is, say: FOUND[row.is] };
    if (row.is && found[row.is]) return { say: row.is === "line" ? "You have this line already: 31:40, desk B402." : row.is === "hand" ? "Yes, the same hand again." : "Yes. Harrow, Ilse." };
    if (row.go) return { go: row.go };
    if (row.say) return { say: row.say };
    if (found.line && !found.hand) {
      if (PLUS.has(id)) return { say: "This desk was quiet at 31:40. Now find a line that is written in the same way as the one at the loan desk." };
      if (id === "B402") return { say: "You know what happened here. Now look for the same way of writing at another desk." };
      if (awake(id, 1900)) return { say: `${desks[id].who} was writing here at 31:40. Nobody sits at two desks.` };
      if (row.kind === "Key") return { say: `Yes, ${desks[id].who} was away at 31:40. But look at how “and” is written here, and at the loan desk.` };
      return { say: "A quiet desk proves little. Look at how people write." };
    }
    return { say: "Nothing here about card 4417." };
  }

  /* What there is to do, in order. The note shows the first open one. */
  const steps = [
    { id: "counter", list: "See what the counter wrote", note: "A woman is waiting at the counter. Her card has somebody else’s name on it. Somebody changed it in the last hour, and every desk here keeps an echo of its keys. Start with desk B401.", hints: ["The desk at the lower left, B401, is the counter. Press it, or press Enter."] },
    { id: "line", list: "Find the line that changed card 4417", note: "Find the line that wrote another name on card 4417, and press it.", hints: ["The counter asked for the card at 51:48. The answer has a time and an address in it. Press it.", "The search says that 192.0.2.47 is desk B402. Open it.", "Desk B402, the line of 31:40."] },
    { id: "hand", list: "Find whose hand it was", note: "“sollow” is only what was typed. Whose hand wrote that line? Press another line by the same hand.", hints: ["Under the plan, move the hour to 31:40. Whoever was writing at another desk was not at the loan desk.", "Read the line of 31:40 again: “card not used + owner gone”. Who writes “+” for “and”?", "Desk B403, the line of 24:40."] },
    { id: "name", list: "Find her name from before", note: "What did card 4417 say before? Find it in what was written earlier, and press the line.", hints: ["Computers forget, paper does not. Who works with old paper?", "Desk B406 copied a drawer of paper cards. Look at the line of 20:30."] },
    { id: "word", list: "Give today’s word at the card room", note: "You know the line, the hand and the name. Go to the card room and give today’s word. It is on the other note.", hints: ["Press “Card room” on this note, or C.", "Today’s word is samphire. It grows in the marsh, and you can eat it."] },
    { id: "write", list: "Write her name back", note: "Press “Write the name”, and then any key. The card knows which letter comes next.", hints: ["Any key will do. When the name is whole, press Enter."] },
    { id: "seat", list: "Get her a seat on the 17:10 boat", note: "The card knows her again. The last boat to North Skerry leaves at 17:10. Choose a seat for her.", hints: ["White seats are free. Seats of row 7 have a table and a window."] },
    { id: "echo", list: "Decide about the echo", note: "One more thing. To give back one name, you have read a whole hour of eight people. And the echo has read you: see desk B409.", hints: ["Two buttons. Nothing is wrong with either. But think of the next hour."] },
  ];

  /* People, for the search. Portraits are drawn from these words by app.js. */
  const faces = {
    B401: { skin: "#b98262", hair: "#3b2a2a", style: "bun", cloth: "#6a8f6a" }, B403: { skin: "#d9a98a", hair: "#7a4a2a", style: "short", cloth: "#c08a3c", beard: true },
    B404: { skin: "#8a5a40", hair: "#1d1718", style: "curls", cloth: "#4a78b8" }, B405: { skin: "#e0b59c", hair: "#9a9aa4", style: "bob", cloth: "#7c3f78", glasses: true },
    B406: { skin: "#d8a890", hair: "#d8d4cf", style: "bald", cloth: "#5a6a50", glasses: true, beard: true }, B407: { skin: "#c89472", hair: "#2a2420", style: "short", cloth: "#a84848" },
    B408: { skin: "#d9ae92", hair: "#8a5a34", style: "side", cloth: "#446a80" }, ilse: { skin: "#cf9f86", hair: "#e6e2dc", style: "cap", cloth: "#27395c" }, dora: { skin: "#a8765a", hair: "#241a1c", style: "long", cloth: "#8c2f45" },
  };

  /* What the search knows. Everything else is not found, and it says what can be asked. */
  function lookup(text, found = {}) {
    const q = text.trim().toLowerCase().replace(/\s+/g, " ").replace(/^card /, "");
    if (!q) return null;
    const id = Object.keys(desks).find((d) => d.toLowerCase() === q || desks[d].ip === q || (desks[d].who && desks[d].who.toLowerCase().split(" ").concat(desks[d].who.toLowerCase()).includes(q)));
    if (id) {
      const d = desks[id];
      return { q, title: d.who ? d.who.split(" ").reverse().join(", ") : "Desk for loan", mail: d.who ? `${d.who.split(" ")[1].toLowerCase()}@ebbmarsh.example` : "nobody@ebbmarsh.example", line: id, ip: d.ip, small: [`Port ${d.port}, floor 4`, d.who ? d.work : "Asks for no proof"], face: d.who ? id : null, desk: id };
    }
    if (/^(4417|rook|dora|dora rook|rook, dora)$/.test(q)) return { q, title: found.write ? "Harrow, Ilse" : "Rook, Dora", mail: "", line: "Card 4417", ip: "192.0.2.10", small: found.write ? ["Written back", "by the night clerk"] : ["Last written 31:40", "from 192.0.2.47"], face: found.write ? "ilse" : null, card: true };
    if (/^(harrow|ilse|ilse harrow|harrow, ilse)$/.test(q)) return { q, title: "Harrow, Ilse", mail: "", line: found.write ? "Card 4417" : "No card", ip: "", small: found.write ? ["Keeper of a light"] : ["No card has this name.", "Is there old paper?"], face: found.write ? "ilse" : null, card: found.write };
    if (/^(192\.0\.2\.49|b409)$/.test(q)) return { q, title: "Night clerk", mail: "you@ebbmarsh.example", line: "B409", ip: "192.0.2.49", small: ["Port 9, floor 4", "That is you"], face: null, desk: "B409" };
    return { q, none: true };
  }

  const hops = ["counter.ebbmarsh.example (198.51.100.4)", "stairs.ebbmarsh.example (198.51.100.9)", "kettle.ebbmarsh.example (198.51.100.17)", "cellar.ebbmarsh.example (198.51.100.23)", "fourth.ebbmarsh.example (198.51.100.40)", "harbour.ferry.example (203.0.113.5)", "slipway.ferry.example (203.0.113.8)", "tideclock.ferry.example (203.0.113.12)", "north-skerry.light.example (203.0.113.77)", "* no answer since the lamp went automatic", "reading-room.library.example (203.0.113.140)", "oven.baker.example (203.0.113.161)", "fourth.ebbmarsh.example (198.51.100.40)"]
    .map((h, i) => `${i + 1}  ${h}  ${3 + (i * 7) % 19} ms  ${4 + (i * 5) % 17} ms  ${3 + (i * 11) % 23} ms`);

  /* Card 4417. Only the name was changed, so the rest of it still tells who she is. */
  const card = {
    wrong: "Rook, Dora", right: "Harrow, Ilse", word: "samphire",
    person: [["WORK:", ["Keeper of the North Skerry light", "Thirty-one winters"], "c"], ["KEEPS:", ["One boat, two goats", "and the log of every ship"], "y"], ["LAST CAME TO TOWN:", ["Eleven years ago, for paint"], "y"], ["CAN BE FOUND:", ["Where the light is"], "c"]],
    before: [["TODAY, AT THE LIBRARY:", ["38:20   Another name. No books."], "y"], ["AT THE BAKER:", ["40:02   Another name. No loaf."], "y"], ["AT THE FERRY:", ["41:33   Another name.", "        No boat home."], "y"], ["AT THE COUNTER:", ["50:31   Waiting"], "c"]],
    after: [["TODAY, AT THE LIBRARY:", ["Welcome back. One book is late,", "by eleven years. Never mind."], "c"], ["AT THE BAKER:", ["Remembers you. Seeded, sliced?"], "c"], ["AT THE FERRY:", ["17:10, North Skerry"], "y"], ["AT THE COUNTER:", ["Card 9020 for Dora Rook, today.", "Without the nine weeks."], "c"]],
  };

  /* The 17:10 boat: rows 1 to 4 inside, 5 to 9 on deck; letters A B, C D E F, G H. */
  const taken = { "1A": "a parcel for the hill", "1C": "the captain’s coat", "2D": "Mr Alder", "2E": "Mr Alder’s roof tiles", "3G": "a crate of lemons", "3H": "a crate of lemons", "4B": "somebody asleep", "5A": "a dog", "5B": "the dog’s adult", "5F": "Haddow, Piers", "6C": "two goats (visiting)", "6D": "two goats (visiting)", "7C": "Rook, Dora", "7D": "a cello", "8H": "Ivo Lark, going home", "9E": "a bicycle" };
  const near = { "7E": "Next to Dora Rook’s cello. They will talk about it all the way.", "7B": "Across from Dora Rook. She plays her the whole of Sunday, softly." };

  const hex = "a name is not a line in a table. it is what you turn round for when somebody calls it in the street. whoever writes over it should have to look at the person first. the marsh is flat and the light can be seen from every window of the town, and still nobody asked who kept it. ebbmarsh town register, floor 4, card room. if you can read this, you have time for a cup of tea. the kettle is behind you. ";

  const STORY = { sec, clock, desks, rows, awake, judge, FOUND, steps, faces, lookup, hops, card, taken, near, hex };
  if (typeof module === "object") module.exports = STORY; else root.STORY = STORY;
})(this);
