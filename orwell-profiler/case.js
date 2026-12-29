"use strict";
/* MIRALL — the case. People, places, texts and rules are our own; none comes from the game.
   In a text, [[id|words]] is a fragment that the system has marked. */
(() => {
  const HOLDS = 7;              // what a file holds
  const LISTENER = 1, NEWS = 4, INSIDER = 3, LIVE = 5; // fragments sent before each thing opens

  /* t: weight against Tamsin. j: weight against Jory. cable: tells about the bad cable. own: nobody's business. */
  const FRAGMENTS = {
    job:     { who: "tamsin", field: "Occupation", text: "electrician, lamp crew of Depot 4", t: 0, renn: "Then she knows where the switch is." },
    alone:   { who: "tamsin", cat: "activity", text: "was alone at the substation when the cameras stopped", t: 2, renn: "Alone, at night, next to the switch. That is a beginning." },
    nofault: { who: "tamsin", cat: "background", text: "her depot says that no fault was ever reported", t: 1, versus: "reports", renn: "No fault, then. So it was a person." },
    pull:    { who: "tamsin", cat: "personality", text: "said that she would “pull the plug” on a camera", t: 2, renn: "She announced it. People do." },
    hum:     { who: "tamsin", cat: "personality", text: "complained that a camera kept her landing awake", t: 0, renn: "A noise. I can call that a motive, or I can call it a noise." },
    eleven:  { who: "tamsin", cat: "background", text: "eleven years on the lamps without an accident", t: -1, renn: "Eleven careful years. Somebody that careful does not slip." },
    dark:    { who: "jory", cat: "personality", text: "told his audience that he would “show them what dark is”", j: 2, renn: "And who is Mr Pell to her?" },
    ladder:  { who: "jory", cat: "activity", text: "was to bring a ladder to the square on Tuesday at 22:40", t: 1, j: 2, renn: "A ladder and a time. Two people make a plan." },
    ninety:  { who: "tamsin", cat: "activity", text: "was hanging paper lamps for her grandmother's ninetieth birthday", t: -2, j: -3, renn: "A birthday. Nobody had told me about a birthday." },
    school:  { who: "tamsin", cat: "contact", text: "Jory Pell: friend since school", t: 0, renn: "Old friends. I will write his name down." },
    herself: { who: "tamsin", cat: "activity", text: "cut the power herself", t: 2, versus: "itself", renn: "That settles who. Now I only need why." },
    live:    { who: "tamsin", cat: "activity", text: "cut it because the railing was live and somebody was about to touch it", t: -3, cable: true, renn: "A live railing? Nobody here knew. I will send somebody to look." },
    itself:  { who: "tamsin", cat: "activity", text: "says that the breaker tripped by itself", t: -1, versus: "herself", renn: "The breaker did it. It will be hard to question a breaker." },
    told:    { who: "tamsin", cat: "contact", text: "Bram Tolley: her chief, told her that there were no reports", t: -2, cable: true, renn: "Her chief said that? An awkward line. It stays in." },
    tablets: { who: "tamsin", cat: "health", text: "takes tablets for panic; her depot does not know", t: 1, own: true, renn: "Panic, on a ladder, over a square. Her depot ought to know." },
    nan:     { who: "tamsin", cat: "contact", text: "Edda Orrel: grandmother, brought her up", t: 0, own: true, renn: "Good. Now we know who she would worry about." },
    reports: { who: "tamsin", cat: "background", text: "reported the bad cable under the square three times", t: -3, cable: true, versus: "nofault", renn: "Three reports. Somebody at Depot 4 will have a bad afternoon." },
    counts:  { who: "tamsin", cat: "opinion", text: "belongs to a club that asks how many cameras there are", t: 1, renn: "So she counts us. I had not expected to be counted." },
    onehand: { who: "tamsin", cat: "personality", text: "wrote that she could put the whole city in the dark with one hand", t: 3, own: true, renn: "“With one hand.” Her own words. Thank you." },
    leaving: { who: "tamsin", cat: "activity", text: "is leaving for her grandmother's house now", t: 2, renn: "She is leaving. Thank you. We have the street." },
  };

  const CATEGORIES = [["health", "Health"], ["background", "Background"], ["personality", "Personality"], ["activity", "Activities"], ["opinion", "Opinions"], ["account", "Accounts"], ["contact", "Contacts"]];

  /* x, y: middle of the card on the panel of relationships, in % of it. */
  const PEOPLE = {
    tamsin: { name: "Tamsin Orrel", id: "318-04-552", birth: "March 12, 03", address: "9 Tallow Steps, third floor, Pellam", rel: "lives alone", x: 80, y: 66 },
    jory:   { name: "Jory Pell", id: "318-77-019", birth: "August 30, 01", address: "2 Tanner's Row, Pellam", job: "had a shadow theatre", rel: "single", x: 43, y: 74 },
    bram:   { name: "Bram Tolley", id: "204-11-386", birth: "January 9, −18", address: "", job: "chief of Depot 4", rel: "married", x: 48.500, y: 38 },
    edda:   { name: "Edda Orrel", id: "090-52-113", birth: "November 5, −59", address: "The old lock house, Sedge", job: "bargewoman, retired", rel: "widow", x: 61, y: 12 },
    clinic: { name: "Moss Street Clinic", label: true, x: 88, y: 24 },
    club:   { name: "Open Shutters", label: true, x: 17, y: 55 },
  };
  /* A line turns blue when a fragment about the two has been sent. */
  const LINKS = [["tamsin", "jory", ["dark", "ladder", "ninety", "school"]], ["tamsin", "bram", ["nofault", "itself", "told", "reports"]], ["tamsin", "edda", ["nan", "ninety", "leaving"]], ["tamsin", "clinic", ["tablets"]], ["tamsin", "club", ["counts"]]];

  /* Sources. "after": fragments sent before it appears. "read": what the desk notes about the one who opens it. "meets": people it shows. */
  const T = "tamsin", J = "jory", B = "bram";
  const SOURCES = {
    dark11: { tool: "reader", site: "slate", title: "Eleven dark minutes in Lantern Square", meets: ["bram"], read: "read the paper", body: [
      ["head", "Eleven dark minutes in Lantern Square"], ["by", "The Morning Slate · November 6"],
      ["p", "At 22:40 on Tuesday the lamps of Lantern Square went out, and fourteen cameras went out with them. All were back eleven minutes later. Nobody was hurt and nothing is missing."],
      ["pic", "square", "The square on Tuesday, seen from Tanner's Row."],
      ["p", "One person was near. An electrician, Tamsin Orrel, [[alone|was alone at the substation]] at that hour. She was not on the rota that night."],
      ["p", "Depot 4, which looks after the square, says that its cables are sound. “[[nofault|Nobody has ever reported a fault there]],” said its chief, Bram Tolley."],
      ["p", "The Bureau of Calm speaks of “an attack on everybody's sleep”. It has promised a name by this evening."]] },
    theatre: { tool: "reader", site: "slate", title: "Shadow theatre closes its doors", who: J, meets: ["jory"], read: "looked up a friend of hers", body: [
      ["head", "Shadow theatre closes its doors"], ["by", "The Morning Slate · October 3"], ["pic", "theatre", "The last night on Tanner's Row."],
      ["p", "Jory Pell's shadow theatre gave its last play on Sunday, after nine years. The Bureau of Calm refused him a new licence, because a room in the dark cannot be filmed."],
      ["p", "“[[dark|One day I will show them what dark is]],” Mr Pell told the audience, with a paper bird on each hand. Everybody laughed, and so did he."]] },
    name: { tool: "reader", site: "slate", title: "Who put out the lamps?", after: NEWS, read: "read in the paper what this desk had sent", body: [
      ["head", "Who put out the lamps?"], ["by", "The Morning Slate · November 6, evening edition"], ["p", "The Slate has learned that the Bureau of Calm is looking at one person, an electrician of 28. According to somebody close to the file, she:"], ["sent"],
      ["p", "Neighbours on Tallow Steps, who used to say that she carried their shopping, now say that she was always very quiet."]] },
    pinwall: { tool: "reader", site: "pinwall", title: "Tamsin's Pinwall", read: "read her page", body: [
      ["wall", "Tamsin Orrel", "Status: “Somebody has to change the bulbs.”", "Up a ladder, mostly", [["Birthday:", "12 March"], ["Work:", "[[job|Lamp crew, Depot 4]]"], ["Pet:", "a moth, on and off"]]],
      ["likes", "Tamsin likes:", [["moth", "Moths"], ["radio", "Old radios"], ["soup", "Nan's soup"], ["lamps", "Night shifts"]]],
      ["post", "October 29, 07:12", "The new thing outside my window [[hum|hums so loud that nobody on this landing can sleep]]. [[pull|One more and I pull the plug myself]], ha ha.", "window"],
      ["post", "October 2, 18:40", "[[eleven|Eleven years on the ladder and not one accident]]! The crew baked me a cake in the shape of a fuse. It was burnt."]] },

    plan: { tool: "listener", kind: "chat", owner: T, date: "Nov 3", out: false, with: "Jory Pell", title: "Jory Pell", meets: ["jory"], read: "read a chat between two friends", body: [
      [J, "Is it still on?"], [T, "Yes. [[ladder|Tuesday, 22:40, when the square is empty. Bring the ladder]]."], [J, "And if somebody sees us?"], [T, "Then she hears about it and it's spoilt."],
      [J, "Forty paper lamps. I have glue in my beard."], [T, "[[ninety|Nan is ninety on Wednesday. She'll cry when she sees them]]."], [J, "[[school|Twenty years of silly ideas, since school]], and this is the best one."]] },
    after: { tool: "listener", kind: "chat", owner: J, date: "Nov 5", out: false, with: "Tamsin Orrel", title: "Tamsin Orrel", meets: ["jory"], read: "read what she only told a friend", body: [
      [J, "WHERE WERE YOU. I stood in the square with a ladder and forty lamps, in the dark"], [T, "At the substation. [[herself|I cut the power myself]]."], [J, "You did what"],
      [T, "I came past early. [[live|The railing was live. Somebody was about to lean a bicycle on it]]."], [J, "And the cameras?"], [T, "Same cable. I never even thought of the cameras."], [J, "They will."]] },
    chief: { tool: "listener", kind: "call", owner: T, date: "Nov 5", out: false, with: "Bram Tolley", title: "Bram Tolley", meets: ["bram"], read: "listened to a call with her chief", body: [
      [B, "Orrel. Tell me that the breaker tripped."], [T, "[[itself|It tripped by itself]]. Is that what you want me to say?"], [B, "That will do. And [[told|there never were any reports]]. Do we understand each other?"], [T, "I sent you three, Bram."], [B, "Then I never got three."]] },
    clinic: { tool: "listener", kind: "call", owner: T, date: "Oct 28", out: false, with: "Moss Street Clinic", title: "Moss Street Clinic", meets: ["clinic"], read: "listened to a call with a clinic", body: [
      ["clinic", "Clinic on Moss Street. How are you getting on with [[tablets|the tablets for the panic]]?"], [T, "I sleep. That's new."], ["clinic", "Does your depot know?"], [T, "No. They would take me off the ladder. Nobody needs to know."], ["clinic", "Then nobody will."]] },
    nan: { tool: "listener", kind: "mail", owner: T, date: "Nov 5", out: false, with: "Edda Orrel", title: "No knock on Tuesday", meets: ["edda"], read: "read a letter from her grandmother", body: [
      ["edda", "My girl,\n\nThere was no knock on Tuesday, and I had my good cardigan on, because Jory cannot keep a secret.\n\nI am not cross. [[nan|I brought you up]] to turn up late with a good reason.\n\nCome on Sunday. Bring soup.\n\nNan"]] },
    live: { tool: "listener", kind: "chat", owner: T, date: "Nov 6", out: true, with: "Jory Pell", title: "Jory Pell", after: LIVE, live: true, meets: ["jory"], read: "watched her type, word by word", body: [
      [T, "There's a grey car in front of my door."], [J, "Since when?"], [T, "Since the paper came out."], [J, "Don't open."], [T, "I didn't do anything, Jory."], [T, "[[leaving|I'm going to Nan's. Now, down the back steps]]."], [J, "Leave the phone at home"]] },

    cable: { tool: "insider", folder: "Depot", file: "cable_report_3.txt", title: "cable_report_3.txt", meets: ["bram"], read: "opened the files on her computer", body: [
      ["mono", "October 21\nTo: Bram Tolley, Depot 4\n\nThe cable under Lantern Square is hot again. Two metres of it have lost their cover, and the railing stands right on top.\n\nWhen it rains, that railing will be live.\n\n[[reports|This is my third report since August]]. If nobody comes, one of these nights I will have to cut the power before somebody touches it.\n\nPlease answer this one.\n\nT. Orrel"]] },
    club: { tool: "insider", folder: "Club", file: "minutes_october.txt", title: "minutes_october.txt", meets: ["club"], read: "read the minutes of a club", body: [
      ["mono", "OPEN SHUTTERS\nMeeting of October 15. Present: nine, and the cat.\n\n1. [[counts|We ask the city how many cameras there are]]. We do not touch any.\n2. T. Orrel offers to count those on her way to work.\n3. Soup."]] },
    lamps: { tool: "insider", folder: "Nan", file: "forty_lamps.jpg", title: "forty_lamps.jpg", photo: true, read: "looked at her pictures", body: [["photo", "lamps", "Forty paper lamps, made by two people with one pair of scissors."]] },
    unsent: { tool: "insider", folder: "Bin", file: "not_sent.txt", title: "not_sent.txt", read: "read a letter from her bin", body: [
      ["mono", "November 1\nTo the Bureau of Calm\n\nYou closed the theatre. You put a thing at my window that looks at my bed.\n\n[[onehand|I could put this whole city in the dark with one hand]], and every night I climb a ladder and do the opposite. Have you ever thought about that?\n\n(Don't send this, Tam. Go to sleep.)"]] },
  };
  const SITES = { slate: { name: "The Morning Slate" }, pinwall: { name: "Pinwall" } };
  const FOLDERS = [["Bin", "bin", 17, 12], ["Depot", "folder", 80, 50], ["Nan", "folder", 80, 72], ["Club", "folder", 17, 72]];

  const plain = (text) => text.replace(/\[\[\w+\|(.*?)\]\]/g, "$1");
  /* where each fragment is */
  const HOME = {};
  for (const [id, s] of Object.entries(SOURCES)) JSON.stringify(s.body).replace(/\[\[(\w+)\|/g, (_, f) => { HOME[f] = id; });
  const inside = (source) => Object.keys(HOME).filter((f) => HOME[f] === source);

  const total = (sent, key) => sent.reduce((n, id) => n + (FRAGMENTS[id][key] || 0), 0);
  /* The adviser sees the profile and nothing else. */
  function judge(sent) {
    const t = total(sent, "t"), j = total(sent, "j"), cable = sent.some((id) => FRAGMENTS[id].cable);
    const end = sent.length < 3 ? "observer" : t >= 3 ? "danger" : cable ? "cleared" : j >= 4 ? "friend" : "shrug";
    return { end, t, j, cable, friend: j >= 4 && end !== "cleared" && end !== "observer", own: sent.filter((id) => FRAGMENTS[id].own) };
  }

  const ENDINGS = {
    danger: { title: "Tamsin Orrel is detained", text: ["At ten past seven two people in grey coats ring at 9 Tallow Steps. They have the profile with them, printed on one page.", "It calls her a danger to calm. It gives no opinions, only lines, and you chose every one of them."] },
    cleared: { title: "Tamsin Orrel is cleared", text: ["Odile Renn reads about the cable twice. Then she writes “acted to prevent an accident” and shuts the file.", "Tamsin gets a letter that thanks her for her patience. The camera stays at her window. Her profile stays too, for ten years, in case it is useful. She is not told that it exists."] },
    friend: { title: "Jory Pell is detained", text: ["There is not enough about Tamsin Orrel, but her profile leads to a man with a ladder and a grudge against the Bureau.", "They find him at home, glueing paper lamps. Nobody had asked you about Jory Pell. His name came up."] },
    shrug: { title: "Nobody did it", text: ["The Bureau cannot say who, so it says how: there were not enough cameras.", "Twenty more will hang in Lantern Square on Monday, on the same cable. Tamsin Orrel's profile is kept, half full. It will be easier to fill next time."] },
    observer: { title: "A file is opened on you", text: ["Odile Renn does not mind an empty profile. She minds the person who left it empty.", "“You were asked about her and you told me very little,” she says. “That is also information.” Tomorrow somebody will sit at this desk and read about you."] },
  };

  /* The conclusion as blocks: paragraphs and lists. seen: sources opened. */
  function conclude(sent, seen) {
    const v = judge(sent), end = ENDINGS[v.end], out = end.text.map((t) => ["p", t]);
    if (v.end === "danger" && v.friend) out.push(["p", "Jory Pell is detained half an hour later. He opens the door with a paper lamp in his hand."]);
    if (v.cable) { if (v.end !== "cleared") out.push(["p", "Somebody at the Bureau does read the line about the cable. It is replaced on Friday. No one is thanked for it."]); }
    else out.push(["p", ["cable", "after", "chief"].some((id) => seen.includes(id)) ? "On November 19 it rains, and the railing of Lantern Square burns a boy's hands. You knew about the cable. It is not in the file." : "On November 19 it rains, and the railing of Lantern Square burns a boy's hands. There were three reports about it. You never came across them, and the file does not say that anything is missing."]);
    if (sent.includes("tablets")) out.push(["p", "Depot 4 is told about the tablets, for her own good. She does not climb a ladder again."]);
    if (sent.includes("onehand")) out.push(["p", "Her letter from the bin is read aloud in a room full of strangers. She had not sent it. You did."]);
    if (sent.includes("nan") || sent.includes("leaving")) out.push(["p", "On Sunday a grey car stands in front of the old lock house in Sedge. Edda Orrel takes them soup."]);
    const held = Object.keys(FRAGMENTS).filter((f) => !sent.includes(f)), kept = held.filter((f) => seen.includes(HOME[f]));
    return { ...v, title: end.title, blocks: out, kept, missed: held.length - kept.length };
  }

  window.CASE = { HOLDS, LISTENER, INSIDER, NEWS, LIVE, FRAGMENTS, CATEGORIES, PEOPLE, LINKS, SOURCES, SITES, FOLDERS, HOME, ENDINGS, plain, inside, judge, conclude };
})();
