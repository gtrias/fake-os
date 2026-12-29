"use strict";
/* The night, without a page: files, mail, riddles, places and the answers. test.js reads it alone.
   All of it is the tribute's own: city, people, texts and riddles. */
const STORY = (() => {
  /* The bar of the notice has eleven blocks. Each part that opens puts letters on it. */
  const KEY = "FERRY CLOCK";

  const parts = [
    {
      lit: 3, time: "02:10",
      ask: "I have a face but no eyes, and two hands but no gloves. I work all night, and nobody says good morning to me. What am I?",
      want: /\bclocks?\b/,
      near: [
        [/watch/, "Nearly. Bigger than that. People look up at me."],
        [/moon/, "The moon has no hands."],
        [/clerk|you|me|police|officer/, "You have eyes, I hope. But I like the idea."],
      ],
      hints: ["It has numbers on its face.", "Towers, stations and shop doors have one. It tells you how late it is.", "The word is CLOCK."],
      note: "A stick was left on the counter. No name. It asks riddles.",
    },
    {
      lit: 5, time: "02:41",
      ask: "At ten to three I take one picture of somewhere that is lit. All the clocks in my pictures agree, except one. It has stood still since spring. Whose clock is it?",
      want: /\b(pharmac\w*|chemists?|drug ?store|quill)\b/,
      near: [
        [/baker|bread/, "The bakery is right to the minute. Bread is like that."],
        [/laundr|drum/, "The laundry clock says ten to three, like the others."],
        [/cinema|rex|film|movie/, "The cinema clock agrees. Look at the hands again."],
        [/radio|studio/, "A radio station with a wrong clock? No. Look again."],
        [/bus|depot/, "The buses would never leave. That one is right."],
        [/ferry|tower|harbou?r/, "That one is dark, but it is not wrong. We will come to it."],
      ],
      hints: ["Move the pictures around: one of them hides behind another. Compare the hands.", "Six pictures show a clock with light on it. Five say 02:50. The other one hangs beside a green cross.", "The word is PHARMACY."],
      note: "48 pictures of lit windows. Twelve have opened. Look at their clocks.",
    },
    {
      lit: 7, time: "03:04",
      ask: "I have rung your desk four times this year, always about something I could not hear. You typed it down each time. What was it?",
      want: /\b(bells?|chimes?|strik\w+)\b/,
      near: [
        [/noise|sound|silence|nothing|quiet/, "Nearly. What should have made the sound?"],
        [/phone|voice/, "The phone worked. I heard you type."],
        [/dog|party|alarm|mouse/, "Those I would have heard."],
        [/clock/, "A part of it. The part that you hear."],
      ],
      hints: ["Every call at night becomes a report. The search is at the lower left.", "Search for “phone”, and read what the same voice says in January, March, July and October.", "The word is BELL."],
      note: "He has rung this desk. The calls are in the night reports.",
    },
    {
      lit: 9, time: "03:29",
      ask: "Then I wrote. Three letters, and I signed them all. You keep them with the things you throw away. What is my name?",
      want: /\b(wendell|oake)\b/,
      near: [
        [/^w$/, "That is how I signed the first one. Read the last."],
        [/bell|clock|keeper/, "That was my work. I had a name as well."],
        [/quill|nell|bea|dov|osric|thea|brandt/, "That is somebody else who is awake."],
      ],
      hints: ["Letters come in by Copperline Mail: the envelope in the bar below.", "Open the folder JUNK. The third letter has the whole name.", "The word is WENDELL."],
      note: "He has written, too. The mail program must have it somewhere.",
    },
    {
      lit: 11, time: "03:52", clip: true,
      ask: "One clip on my page is locked. The key is the place where I am now. You have almost all of it.",
      want: /ferry.*(clock|tower)|clock.*ferry/,
      near: [
        [/^ferry/, "Higher than the boats. Look at the blocks: two letters are missing."],
        [/clock|tower/, "There are eleven clocks in this city. Which one?"],
        [/home|house|hotel/, "Not there. Somewhere with a face."],
      ],
      hints: ["Read the eleven blocks on the notice. Two letters are missing at the end.", "The first answer of the night was a CLOCK. This is one of them, beside the water.", "The key is FERRY CLOCK."],
      note: "His page is on Vidbin. One clip is locked: where is he now?",
    },
  ];

  const plain = (t) => t.toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  function judge(step, text) {
    const t = plain(text), p = parts[step];
    if (!t) return { say: "Write a word, then press Enter." };
    if (p.want.test(t) || (p.clip && t.replace(/ /g, "").includes("ferryclock"))) return { open: true };
    for (const [test, say] of p.near) if (test.test(t)) return { say };
    return { say: `“${text.trim().slice(0, 24)}” does not open it. HINT helps, and nobody counts.` };
  }

  /* ---- his letters, one in each part ---- */
  const letters = [
    { name: "Letter_1", text: `Good evening, whoever you are.

For thirty-nine years I kept the public clocks of Port Callow. I wound them, I oiled them, and twice a year I moved them all by one hour in a single night. On the first of January a signal took over. It never needs a ladder.

I still wake up at ten to three, as I did for work. So I go to the window and take one picture of somewhere that is lit. You will see nobody in them. I would not do that to people. I only like to know that the city is not all asleep.

There is always somebody at a police desk at night. I thought: that person may like a riddle.` },
    { name: "Letter_2", text: `The pharmacy. Yes.

Mr Quill has asked the city twice, and the city has nobody left who goes up a ladder. I have the part here in my coat. It is a wheel as big as a coin.

But one does not walk into a shop at three in the morning and say: good evening, I have your wheel. So I have only taken the picture again, every few weeks.

On the phone I am braver. You have that in writing.` },
    { name: "Letter_3", text: `The bell of the ferry clock. It struck every hour for a hundred and six years. Then the new hotel asked for quiet, and that is fair. People pay for their sleep.

I rang to say that it was missing. You told me it was no police matter, and each time you asked if there was anything else. There was. I never knew how to say it, so I said good night.

After that I wrote. A letter gives you time to think.` },
    { name: "Letter_4", text: `Wendell Oake. It looks well on a police computer.

Nobody threw my letters away on purpose. A machine saw that they had no case number. It happens.

My sister has a spare room across the water, and the first ferry leaves at 06:12. Nothing is wrong, and I am well. The house is only very quiet since I stopped work, and she says that hers is loud.

I left a clip on my page. It is locked, because I would like it to be seen by the one who read this far.` },
  ];

  /* ---- the archive of the precinct ---- */
  const file = (id, folder, name, text, tags = "") => ({ id, folder, name, text, tags });
  const files = [
    file("handover", "desktop", "Handover_tonight.doc", `EVENING SHIFT TO NIGHT SHIFT

Quiet. The lift is broken again, the kettle is not.

When I came back with my tea there was an envelope on the counter: “For whoever is awake.” Inside, a storage stick. I put it through the safe reader first, as the rules say. Nothing bad on it. But it is locked, and it asks riddles.

I am no good at riddles. You have all night.

Brandt`, "stick envelope counter"),
    file("open", "desktop", "Open_all_night.doc", `WHO IS AWAKE AT THREE, HARBOUR PRECINCT

Halloran’s Bakery, Mill Lane
Quill Pharmacy, Lantern Street
Blue Drum Laundry, Tanner Road
Rex Cinema, Customs Square (cleaners, after the last film)
Radio Callow, Mast Hill
Taxi rank, Customs Square
Bus depot, Tanner Road

If you need light, a phone or a hot drink for somebody, start here.`, "street places shops addresses"),
    file("ferry", "desktop", "Ferry_times.doc", `FERRY TERMINAL, WINTER

First ferry   06:12
Then every 40 minutes until 23:32

The ticket hall opens at five. The door to the clock stairs is beside the ticket window. Forty steps.`, "boat harbour tower clock stairs"),
    file("rules", "desktop", "Night_desk_rules.doc", `NIGHT DESK

1. Answer the phone, also when it is nothing.
2. Type every call into the night reports.
3. A stick that somebody finds goes through the safe reader first.
4. Ask if there is anything else.
5. Leave some milk for the morning.`, "phone calls"),
    file("tea", "desktop", "Tea_fund.doc", `TEA FUND

Brandt        paid
Okafor        paid
Night desk    paid
Lindqvist     says he drinks water

In the tin: 14.20`, "money kettle"),
    file("jan", "winter", "Report_14_Jan.txt", `03:06. Phone.
A man says that the ferry bell did not strike three. I asked the terminal: switched off since New Year, the hotel wants quiet. I told him it is no police matter. He said that he knew that. He asked how my night was.`, "call rang rung hear missing"),
    file("dog", "winter", "Report_02_Feb.txt", `01:20. Street.
A dog on the tram line in Tanner Road. The dog went home by itself. It knew the way better than we did.`, "noise"),
    file("mouse", "winter", "Report_19_Feb.txt", `04:40. Alarm.
Rex Cinema. Not a thief. A mouse, in the popcorn.`, "noise"),
    file("mar", "spring", "Report_30_Mar.txt", `03:04. Phone.
The same voice as in January. No bell at three. I said: sir, it has been off since New Year. He said: and before that it was never off, for a hundred and six years. We talked about bells. Six minutes.`, "call rang rung hear missing"),
    file("apr", "spring", "Report_11_Apr.txt", `22:50. Counter.
Mr Quill of the pharmacy reports that the clock over his door stands still, at twenty-five past seven. Sent on to the city. The city says that the man who did the clocks has retired.`, "stopped wrong clock"),
    file("jul", "summer", "Report_09_Jul.txt", `03:02. Phone.
“Nothing struck three.” Him again. He gives no name. The call came from box 14 on the quay, under the ferry clock. I asked if there was anything else. He said good night.`, "call rang rung bell hear missing"),
    file("roof", "summer", "Report_21_Aug.txt", `00:15. Noise.
A party on a roof in Mill Lane. They turned it down when I asked, and sent a piece of cake.`, "loud music"),
    file("oct", "autumn", "Report_27_Oct.txt", `03:05. Phone.
The bell man. I had the flood in Customs Square on the other line and I cut him short. He said good night anyway. Next time I will ask his name.`, "call rang rung hear missing"),
    file("nov", "autumn", "Report_03_Nov.txt", `03:30. Street.
A light in the old clock room over the ferry terminal. Nobody should be up there. Looked again at four: still a light. The terminal says that the stairs are open and nobody minds.`, "tower lamp"),
    file("umbrella", "lost", "Lost_umbrella.txt", `Umbrella, brown, the handle is a heron.
Found at the ferry terminal, on the clock stairs. Nobody has asked for it.`, "tower"),
    file("glove", "lost", "Lost_gloves.txt", `One glove, left.
One glove, left, from another pair.`, ""),
    file("flask", "lost", "Lost_flask.txt", `Flask with two cups. One cup has never been used.
Found in phone box 14.`, "quay tea"),
    file("boxes", "streets", "Phone_boxes.doc", `PHONE BOXES THAT STILL WORK

Box 14, on the quay, under the ferry clock.

The phone company wanted to take it away. We asked them to leave it. One person still uses it, mostly at three.`, "call"),
    file("clocks", "streets", "Public_clocks.doc", `PUBLIC CLOCKS, ELEVEN

From 1 January all of them take the time from a signal. The post of clock keeper ends. The city thanks the keeper for thirty-nine years.

The pharmacy clock is private and is not on the signal.`, "signal retired"),
    file("quiet", "permits", "Hotel_quiet_hours.doc", `HOTEL MERIDIAN

Asks that the bell of the ferry clock is off at night. Granted.
Note: somebody has switched it off in the day too. Nobody has noticed, says the terminal. One person has.`, "noise silence"),
    file("rota", "rota", "Rota_this_week.doc", `NIGHT DESK

Monday       you
Tuesday      you
Wednesday    you
Thursday     you
Friday       Lindqvist

You asked for the nights. It suits you, you said.`, "calendar shift"),
    file("notice", "notices", "Notice_board.txt", `The ramp is for the van.
The van is for the police.
The cake was for everybody.`, ""),
  ];
  const folders = {
    desktop: { name: "Desktop", path: "Desk", up: null },
    reports: { name: "Night_reports", path: "Archive › Night_reports", sub: ["winter", "spring", "summer", "autumn"], up: "archive" },
    winter: { name: "Winter", path: "Archive › Night_reports › Winter", up: "reports" },
    spring: { name: "Spring", path: "Archive › Night_reports › Spring", up: "reports" },
    summer: { name: "Summer", path: "Archive › Night_reports › Summer", up: "reports" },
    autumn: { name: "Autumn", path: "Archive › Night_reports › Autumn", up: "reports" },
    lost: { name: "Lost_property", path: "Archive › Lost_property", up: "archive" },
    streets: { name: "Streets", path: "Archive › Streets", up: "archive" },
    permits: { name: "Permits", path: "Archive › Permits", up: "archive" },
    rota: { name: "Rota", path: "Archive › Rota", up: "archive" },
    notices: { name: "Notices", path: "Archive › Notices", up: "archive" },
    archive: { name: "Archive", path: "Archive", sub: ["reports", "lost", "streets", "permits", "rota", "notices"], up: "desktop" },
    stick: { name: "Stick", path: "Stick", up: "desktop" },
  };

  /* ---- his pictures. kind: which drawing; place: what stands there; clock: hours and minutes, if one is lit ---- */
  const NIGHT = [2, 50], STILL = [7, 25];
  const pictures = [
    { no: 4, kind: "block", lit: 1, place: "Mill Lane, one window", ratio: 1.41, alt: "A dark block of flats. One window on the third floor is lit." },
    { no: 9, kind: "stairs", place: "Steps to Mast Hill", ratio: .67, alt: "Wet stone steps go up between two walls, under one lamp." },
    { no: 12, kind: "kiosk", place: "Tram stop, Tanner Road", ratio: 1.11, alt: "An empty tram stop with a lit shelter, and rails in the wet street." },
    { no: 15, kind: "radio", place: "Radio Callow, Mast Hill", clock: NIGHT, ratio: 1.13, alt: "A studio window with a red light over it. The clock on the wall says ten to three." },
    { no: 17, kind: "tower", place: "Ferry clock, from the quay", ratio: 1.15, alt: "The ferry terminal and its tower. The clock has no light on it. Over it, one very small window is lit." },
    { no: 21, kind: "bakery", place: "Halloran’s Bakery, Mill Lane", clock: NIGHT, ratio: 1, alt: "A bakery with the ovens on and loaves on the shelves. The clock over the counter says ten to three." },
    { no: 26, kind: "pharmacy", place: "Quill Pharmacy, Lantern Street", clock: STILL, ratio: 1.44, alt: "A pharmacy with a green cross. The clock over the door says twenty-five past seven." },
    { no: 30, kind: "phone", place: "Box 14, on the quay", ratio: .667, alt: "A phone box with a light inside, alone on the quay in the rain." },
    { no: 33, kind: "laundry", place: "Blue Drum Laundry, Tanner Road", clock: NIGHT, ratio: .9, alt: "A laundry with a row of round doors, seen past two beams. The clock on its wall says ten to three." },
    { no: 41, kind: "cinema", place: "Rex Cinema, Customs Square", clock: NIGHT, ratio: 1.19, alt: "A cinema after the last film: red light on a wet street, the letters REX. The clock under the roof says ten to three." },
    { no: 38, kind: "taxi", place: "Taxi rank, Customs Square", ratio: 1.78, alt: "A taxi seen from above on an orange street. TAXI is painted on the ground." },
    { no: 46, kind: "depot", place: "Bus depot, Tanner Road", clock: NIGHT, ratio: 1.35, alt: "Buses in a row, seen through steel beams. The clock of the depot says ten to three." },
  ];
  const others = ["Mill Lane", "Lantern Street", "Tanner Road", "Customs Square", "Mast Hill", "The quay", "Harbour wall", "Canal Row"];
  for (let no = 1; no <= 48; no++) if (!pictures.some((p) => p.no === no)) {
    const lit = 1 + (no * 7) % 3;
    pictures.push({ no, kind: no % 3 ? "block" : "row", seed: no, lit, place: `${others[(no * 5) % 8]}, ${lit === 1 ? "one window" : lit + " windows"}`, ratio: 1.41, more: true, alt: `Dark houses at night with ${lit === 1 ? "one lit window" : lit + " lit windows"}.` });
  }
  const own = [
    { no: 0, id: "Front_door", kind: "door", place: "Harbour Precinct, front door", ratio: 1.41, alt: "The front door of the precinct with a lamp over it, from inside. The street is empty." },
    { no: 0, id: "Canteen", kind: "canteen", place: "Canteen, third floor", ratio: 1.41, alt: "A table with a kettle and two cups under a lamp." },
    { no: 0, id: "Harbour", kind: "harbour", place: "The harbour from the roof", ratio: 1.41, alt: "The harbour at night. Lights of the ferry on the water." },
  ];
  for (const p of pictures) p.id = `Window_${String(p.no).padStart(2, "0")}`;
  const byNo = [...pictures].sort((a, b) => a.no - b.no);

  /* ---- mail ---- */
  const mail = [
    { id: "m1", box: "inbox", time: "21:58", dot: "blue", from: "Brandt, evening desk", subject: "STICK ON YOUR DESK", text: "It is plugged in. The first riddle came up while I looked for my coat. I said “the moon” and it was polite about it. More in the handover, on your desktop." },
    { id: "m2", box: "inbox", time: "20:32", dot: "red", flag: true, from: "Okafor, archive", subject: "NIGHT REPORTS ARE ALL IN THE SEARCH", text: "Every night report is now in the archive. Use the search at the lower left. One word is enough. It also looks through mail and letters." },
    { id: "m3", box: "inbox", time: "19:04", dot: "blue", from: "House service", subject: "KETTLE, THIRD FLOOR", text: "The kettle on the third floor has been mended. Please do not boil soup in it." },
    { id: "m4", box: "inbox", time: "17:46", dot: "blue", from: "Computer room", subject: "FILTER NOW LEARNS BY ITSELF", text: "From this year a filter sorts the mail. What has no case number goes to JUNK. Nobody has to look there any more." },
    { id: "m5", box: "inbox", time: "16:57", dot: "green", from: "City works", subject: "CUSTOMS SQUARE IS DRY AGAIN", text: "The flood of October is closed. If you still have our pump, we would like to have it back." },
    { id: "m6", box: "inbox", time: "15:11", dot: "green", from: "Staff office", subject: "YOU HAVE 19 DAYS OF LEAVE", text: "They end with the year. Is there anywhere you would like to go? A boat trip, for example." },
    { id: "m7", box: "inbox", time: "14:23", dot: "green", from: "Lindqvist", subject: "WHO TOOK MY LEFT GLOVE", text: "It is brown. It does not match the other one, but it is mine." },
    { id: "j1", box: "junk", time: "9 Feb", dot: "blue", from: "wo@portcallow.example", subject: "SOMETHING FOR A LONG NIGHT", text: "To the night desk. What do I lose every night and never look for? Sleep. I hope that your night is a short one. W." },
    { id: "j2", box: "junk", time: "2 Apr", dot: "green", from: "offers@bargainbarge.example", subject: "LAMPS, LAMPS, LAMPS", text: "Everything with a switch is cheaper today. Everything without a switch as well." },
    { id: "j3", box: "junk", time: "16 May", dot: "blue", from: "wo@portcallow.example", subject: "ANOTHER ONE", text: "To the night desk. What is always coming and never gets here? Tomorrow. You need not write back. Although it would be nice. Wendell" },
    { id: "j4", box: "junk", time: "2 Sep", dot: "blue", from: "wo@portcallow.example", subject: "THE LAST ONE", text: "To the night desk. What had one voice, and only ever said numbers? The ferry bell. Thank you for asking each time if there was anything else. Yours, Wendell Oake, keeper of the public clocks, retired." },
    { id: "s1", box: "sent", time: "Mon", dot: "green", from: "To: terminal@portcallow.example", subject: "LIGHT IN THE CLOCK ROOM", text: "I saw a light over the ferry terminal again. If somebody is up there, it is all right with me. Is it warm enough?" },
    { id: "s2", box: "sent", time: "Mon", dot: "green", from: "To: phones@portcallow.example", subject: "PLEASE LEAVE BOX 14", text: "Please do not take the phone box on the quay away. One person still uses it." },
    { id: "d1", box: "drafts", time: "Oct", dot: "green", from: "To: nobody yet", subject: "TO THE MAN WHO RINGS AT THREE", text: "I cut you short the other night, and I" },
    { id: "r1", box: "recovered", time: "Jan", dot: "green", from: "City works", subject: "CLOCK KEEPER, LAST DAY", text: "There was going to be a cake. The date was wrong in the calendar, so nobody came. We still owe him one." },
  ];

  /* ---- who could know that he is up there ---- */
  const places = [
    { id: "bakery", name: "Halloran’s Bakery", to: "bakery@portcallow.example", who: "Nell", reply: "The first trays come out at five. I bring the broken ones, they taste the same." },
    { id: "pharmacy", name: "Quill Pharmacy", to: "quill@portcallow.example", who: "Imre Quill", reply: "He has the wheel for my clock? I lock up at five. Tell him that I will hold the ladder." },
    { id: "laundry", name: "Blue Drum Laundry", to: "bluedrum@portcallow.example", who: "Bea", reply: "I know that window over the ferry! I always thought that somebody had left it on. I bring a warm blanket." },
    { id: "cinema", name: "Rex Cinema", to: "rex@portcallow.example", who: "Osric", reply: "The floor is swept and I have four hundred empty seats. I would rather sit on a stair with somebody." },
    { id: "radio", name: "Radio Callow", to: "studio@portcallow.example", who: "Thea", reply: "At half past five I play something with bells in it, for him. Then I come down." },
    { id: "taxi", name: "Taxi rank", to: "rank@portcallow.example", who: "Car 3", reply: "Nobody has needed a taxi since one. I collect whoever wants to come. No charge." },
    { id: "depot", name: "Bus depot", to: "depot@portcallow.example", who: "Dov", reply: "Fourteen buses and me. The 05:20 is empty anyway. It can stop at the ferry." },
  ];
  const invitation = { subject: "THE LIGHT IN THE FERRY CLOCK", text: "Good morning from the night desk. The man who kept our clocks for thirty-nine years is up in the ferry clock, with tea for two. He has looked at your lit window on many nights and was glad of it. His ferry leaves at 06:12. The stairs are open." };

  const clip = {
    title: "For whoever is awake", size: "01:12",
    lines: [
      "Is it on? The red light is on. Good.",
      "This is the back of the ferry clock. In here the numbers run the wrong way round.",
      "It is forty steps up from the ticket hall. The small light that you can see from the street is mine.",
      "I made tea for two. That is an old habit and not an invitation. Well. It can be both.",
      "I know every window that is lit at ten to three. I have never met one of the people.",
      "The ferry is at twelve past six. If you know some of them, tell them that I said thank you.",
    ],
  };
  const clips = [
    { id: "noon", title: "Town hall strikes twelve", size: "00:24", lines: ["Town hall, noon, last summer. Listen to the third stroke. It always comes a little late.", "I never mended that. A clock may have one habit."] },
    { id: "locked", ...clip, locked: true },
    { id: "wheel", title: "How a stopped clock is mended", size: "00:31", lines: ["First you ask what time it stopped. Then you ask why.", "It is nearly always one small wheel. People think that it is the whole clock."] },
  ];

  /* Seven people at most, and the visitor. */
  const WORDS = ["Nobody", "One person", "Two people", "Three people", "Four people", "Five people", "Six people", "Seven people"];
  const ending = (n) => ({
    title: "06:12",
    text: `The ferry left on time. Wendell Oake was not on it.\n\n${n ? `${WORDS[n]} climbed the forty steps, and after the shift you did too.` : "You climbed the forty steps after your shift. One person was enough."} ${n > 3 ? "There were not enough cups." : "There were enough cups."}\n\nAt six the bell of the ferry clock struck, by hand. ${n > 1 ? "Everybody was allowed to pull once." : "He let you pull once."} The hotel has not complained.\n\nOn Thursday he mends the pharmacy clock. He will visit his sister in spring, for a week.`,
  });

  /* ---- search ---- */
  const LITTLE = new Set("a an and are at i in is it my of on or the to was who you your".split(" "));
  function search(query, unlocked) {
    const words = plain(query).split(" ").filter((w) => w && !LITTLE.has(w));
    if (!words.length) return [];
    const found = [];
    const look = (type, id, name, where, text, extra = "") => {
      const all = ` ${plain(`${name.replace(/_/g, " ")} ${text} ${extra}`)}`;
      const score = words.filter((w) => all.includes(` ${w}`)).length;
      if (score === words.length) found.push({ type, id, name, where, line: excerpt(text, words), at: all.indexOf(` ${words[0]}`) });
    };
    for (const f of files) look("doc", f.id, f.name, folders[f.folder].path, f.text, f.tags);
    for (const m of mail) look("mail", m.id, m.subject, `Mail › ${m.box}`, m.text, m.from);
    letters.slice(0, unlocked).forEach((l, i) => look("letter", i, l.name, `Stick › Part_${i + 1}`, l.text, "wendell oake letter"));
    if (unlocked) for (const p of pictures) if (!p.more) look("picture", p.id, p.id, "Stick › Part_1", p.place);
    return found.sort((a, b) => a.at - b.at); // the earlier the word stands, the more the paper is about it
  }
  function excerpt(text, words) {
    const flat = text.replace(/\s+/g, " "), low = flat.toLowerCase();
    const at = Math.max(0, Math.min(...words.map((w) => low.search(new RegExp(`\\b${w}`))).filter((i) => i >= 0), Infinity));
    if (!Number.isFinite(at)) return flat.slice(0, 90);
    const from = at < 40 ? 0 : flat.indexOf(" ", at - 36) + 1;
    return (from ? "… " : "") + flat.slice(from, from + 90);
  }

  return { KEY, parts, judge, plain, letters, files, folders, pictures, byNo, own, mail, places, invitation, clip, clips, ending, search };
})();
if (typeof module !== "undefined") module.exports = STORY;
