"use strict";
/* Everything the desktop says: machines, programs, errands, letters. All of it is ours; no text of the game is used.
   Addresses are from the three blocks that are kept for documentation. */
const TEXTS = {
  /* hold: seconds a stop adds to a trace. base: seconds a trace needs with no stops. */
  machines: {
    home: { name: "Gateway", ip: "127.0.0.1" },
    errand: { name: "Errand House", ip: "192.0.2.10", kind: "house", hold: 0 },
    directory: { name: "Common Directory", ip: "192.0.2.53", kind: "directory", hold: 12 },
    trams: { name: "Tram Timetables", ip: "198.51.100.14", kind: "notice", hold: 22, text: "Line 4 runs every nine minutes. On Sundays it runs when Dragan is awake." },
    harbour: { name: "Harbour Weather", ip: "198.51.100.27", kind: "notice", hold: 26, text: "Wind from the south-east. Small boats may go out. Big hats may not." },
    seeds: { name: "Seed Library", ip: "198.51.100.33", kind: "notice", hold: 30, text: "Borrow a packet in spring. Bring back two in autumn." },
    radio: { name: "Night Radio", ip: "198.51.100.58", kind: "notice", hold: 34, text: "On the air from one to five. We read out every request. We play some of them." },
    lighthouse: { name: "Lighthouse Register", ip: "203.0.113.4", kind: "notice", hold: 40, text: "Lamps lit: 211. Lamps that answer when we call: 209." },
    tides: { name: "Tide Tables", ip: "203.0.113.9", kind: "notice", hold: 38, text: "High water at 04:12 and 16:37. Bring boots for both." },
    chess: { name: "Postal Chess Club", ip: "198.51.100.88", kind: "notice", hold: 30, text: "Game 88 is in its eleventh year. White is thinking." },
    kites: { name: "Kite Workshop", ip: "198.51.100.71", kind: "notice", hold: 28, text: "No lessons in thunder. This time we mean it." },
    ferries: { name: "Ferry Bookings", ip: "198.51.100.40", kind: "notice", hold: 26, text: "The 07:10 is full of bicycles. The 07:40 is full of their owners." },
    bees: { name: "Bee Count", ip: "198.51.100.96", kind: "notice", hold: 24, text: "Counted this week: 41,806. Please do not help by shaking the hive." },
    maps: { name: "Map Room", ip: "198.51.100.62", kind: "notice", hold: 24, text: "Sheet 14 is on loan. If you are lost on sheet 14, stay where you are." },
    baths: { name: "Hot Spring Office", ip: "203.0.113.15", kind: "notice", hold: 36, text: "Water 38 degrees, air 19 below zero. Run." },
    music: { name: "Semibreve Music Stores", ip: "203.0.113.21", kind: "target", user: "admin", code: "treble", base: 40, monitor: true,
      files: [["till-1998.rolls", 5], ["posters.zip", 3], ["night-ferry.score", 4], ["price-list", 1], ["staff-party.pics", 6]] },
    photo: { name: "Second Print Photo Labs", ip: "203.0.113.48", kind: "target", user: "admin", code: "negative", base: 35, monitor: true,
      files: [["advert-spring", 4], ["machine-2.notes", 1], ["rui-and-ana.roll", 3], ["holiday-rota", 1], ["prices.txt", 1], ["test-cards", 5]] },
    nurses: { name: "Register of Nursing Diplomas", ip: "203.0.113.77", kind: "target", user: "admin", code: "bandages", base: 30, monitor: true, proxy: true,
      record: { who: "Ilse Maran", born: "Born 1949", rows: [["Work", "Ward nurse, thirty years. Night shifts, by choice."], ["Other papers", "First aid at sea, 1981"]], label: "Final examination", value: "Withdrawn", wanted: "Passed" } },
    bank: { name: "Pennywhistle Savings", ip: "203.0.113.130", kind: "target", user: "4471", code: "umbrella", base: 25, monitor: true, proxy: true, bank: { from: "4471", to: "2093", amount: "1200", balance: 9120 } },
    collector: { name: "Greyfold Recovery", ip: "203.0.113.201", kind: "target", user: "admin", code: "mortgage", base: 15, monitor: true, proxy: true, cypher: true,
      files: [["letters-red.form", 2], ["letters-redder.form", 2], ["errand-people.list", 6], ["van-keys.txt", 1], ["biscuit-fund", 1]] },
  },
  start: ["errand", "directory", "trams", "harbour", "seeds", "radio"],

  programs: {
    fetcher: { name: "File_Fetcher", tag: "FET", group: "Files", size: 2, cost: 0, needs: "file", text: "Copies a file from another machine into your memory. You choose the file, then the place in memory." },
    eraser: { name: "File_Eraser", tag: "ERA", group: "Files", size: 2, cost: 100, needs: "file", text: "Deletes a file. There is no way back." },
    spinner: { name: "Code_Spinner", tag: "SPN", group: "Locks", size: 3, cost: 0, needs: "code", text: "Finds a code letter by letter. Drop it on the Code field. A monitored machine starts to trace you at that moment." },
    spinner2: { name: "Code_Spinner", ver: "2.0", tag: "SPN", group: "Locks", size: 4, cost: 1000, needs: "code", text: "The same work in two thirds of the time. It takes the place of version 1.0." },
    comb: { name: "Cypher_Comb", tag: "CMB", group: "Locks", size: 4, cost: 1500, needs: "cypher", text: "Combs a screen of figures until they lie still. Only the most careful machines ask for this." },
    sleeper: { name: "Proxy_Sleeper", tag: "SLP", group: "Locks", size: 3, cost: 700, needs: "proxy", text: "Puts a proxy to sleep. While a proxy is awake you can look but not touch. Drop it on the proxy in the line analyser." },
    broom: { name: "Log_Broom", tag: "BRM", group: "Cover", size: 2, cost: 300, needs: "log", text: "Sweeps one line out of a log. If you leave lines behind, somebody reads them and walks back to you." },
    watch: { name: "Trace_Watch", tag: "TRC", group: "Cover", size: 1, cost: 300, text: "Shows how many seconds a trace still needs, and beeps faster as it comes closer. Without it you have to guess." },
    shadow: { name: "Map_Shadow", tag: "MAP", group: "Cover", size: 2, cost: 600, text: "Draws the trace on the small map in red, from the far end towards you." },
  },
  parts: {
    processor: { name: "Processor, second hand", cost: 1200, text: "All your programs work half as fast again." },
    line: { name: "Line for seven stops", cost: 900, text: "Your line carries four stops on a route. This one carries seven." },
  },

  jobs: [
    { id: "music", need: 0, pay: 900, does: "copy", file: "night-ferry.score", size: 4, title: "Fetch a score from a shop that closed",
      who: "A choir in Halifax. Nineteen people and one tuba.", why: "They paid for a score. The shop closed on the same day, with the score inside.", watch: "One monitor, and nobody looks at it much. Four stops are plenty.",
      text: ["The Harbour Choir paid for a score. Then the shop closed, and the score is still inside.", "Copy the file into your memory. Then answer this message and we take it from there."] },
    { id: "photo", need: 1, pay: 1300, does: "erase", file: "rui-and-ana.roll", size: 3, title: "Delete wedding pictures that should be gone",
      who: "Rui and Ana. They married in the rain and looked wonderful.", why: "They asked the lab to delete the pictures. The lab said yes, and then used one in an advert.", watch: "A monitor. The stops of your last route hold less now. Take others.",
      text: ["Rui and Ana asked the lab to delete their wedding pictures. The lab said yes, and then used one in an advert.", "Delete the file. You need File_Eraser for this one."] },
    { id: "nurses", need: 1, pay: 1700, does: "record", title: "Give a nurse her diploma back",
      who: "Ilse Maran, a ward nurse. She has the paper in a frame.", why: "Two registers became one, and somebody pressed the wrong key.", watch: "A monitor and a proxy. While the proxy is awake, you can change nothing.",
      text: ["Two registers became one, and Ilse Maran lost her diploma. She has been a nurse for thirty years. The hospital wants an answer by Monday.", "Open her record, write Passed under Final examination, and commit it. There is a proxy. You need Proxy_Sleeper."] },
    { id: "bank", need: 2, pay: 2200, does: "transfer", title: "Send a deposit back",
      who: "A tenant who left the rooms cleaner than he found them.", why: "The court told the landlord to pay the deposit back. That was two years ago.", watch: "It is a bank. A monitor, a proxy, and they are quick.",
      text: ["A landlord kept the deposit of a tenant. The court told him to pay it back. That was two years ago.", "Log in to the landlord’s account, 4471. Send 1200 to account 2093. The proxy must sleep first."] },
    { id: "collector", need: 4, pay: 3500, does: "both", file: "errand-people.list", size: 6, title: "Take our own names back",
      who: "We do. All of us.", why: "Greyfold has a list of everybody who ever ran an errand for this house. You are on it now.", watch: "Everything they could buy: a cypher, a proxy, a monitor, and a short temper. Do not go with only four stops.",
      text: ["Greyfold has a list of everybody who ever ran an errand for us. You are on it now.", "Copy the list, so that we can warn them. Then delete it there. You need Cypher_Comb, and room in your memory for six blocks."] },
  ],
  chat: {
    hello: "Errand House, back door. What do you want to know?",
    more: ["Fifteen per cent more. Do not tell the others.", "We said yes once. That was the once."],
    half: ["Half now, half when you answer. We trust you. More or less.", "You have half of it already."],
    ask: { why: "Why this errand?", who: "Who asks for it?", watch: "How well is it watched?", more: "I want more money", half: "I want half of it now", yes: "Agreed", no: "No, thank you" },
  },

  letters: {
    welcome: (n) => ({ from: "Errand House", subject: "Your first evening", text: [`Good evening, ${n}.`, "From here you go the long way round, over other machines. A trace then has to walk the whole way back.", "There are 650 credits in your account. Come to our machine, buy what you need, and take an errand.", "The line at the bottom says what comes next."] }),
    paid: (job, sum) => ({ from: "Errand House", subject: "Thank you", text: [{ music: "The choir has its score. They sang the first page into our answering machine.", photo: "The pictures are gone. Rui and Ana send cake. It does not fit through the line.", nurses: "Ilse Maran has her diploma. She was on shift when we called, so she could not talk.", bank: "The deposit has arrived. The tenant did not believe it, and counted it twice.", collector: "We have warned everybody on the list. Nobody will knock on their doors." }[job], sum ? `${sum} credits are in your account.` : "You had the money already."] }),
    lines: (name, n, s) => ({ from: "A friend at the exchange", subject: "You left something", text: [`Your name is still in the log of ${name}: ${n} ${n === 1 ? "line" : "lines"}.`, `Somebody is reading it, and walks back along your route. You have about ${s} seconds.`, "Go back and sweep the log, or pay."] }),
    fined: (name, sum) => ({ from: "Office of the Network", subject: "A fine", text: [`Your line was followed from ${name}.`, `We took ${sum} credits from your account and put a mark against your name. At three marks we close the gateway.`] }),
  },
  marks: 3, fine: 400,

  boot: {
    packages: ["a kernel, lightly used", "the clock", "a map of the world", "stops and detours", "the analyser", "memory for names", "one good excuse"],
    checks: ["Counting the processor", "Asking the modem to be quiet", "Emptying twenty-four memory blocks", "Unrolling the map", "Checking that the world is round", "Winding the clock", "Looking behind us", "Starting File_Fetcher", "Starting Code_Spinner", "Filling in the wrong address", "Turning off the lights", "Opening the desktop"],
  },
};
if (typeof module === "object") module.exports = TEXTS;
