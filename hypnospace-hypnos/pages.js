"use strict";
/* BECAINA: the small web. Every zone, sleeper, page, letter, rule, tune and
   price is the tribute's own. A page is a list of blocks; app.js lays them out
   for the width there is. Any block with "bad" breaks a rule:
   bad: [number of the rule, name of the find]. */

(function () {
  const T = (s, more = {}) => ({ k: "text", s, ...more });
  const A = (s, letter, paint, more = {}) => ({ k: "art", s, letter, paint, ...more });
  const P = (pic, alt, more = {}) => ({ k: "pic", pic, alt, ...more });
  const L = (s, to, more = {}) => ({ k: "link", s, to, ...more });
  const B = (item, more = {}) => ({ k: "buy", item, ...more });
  const ROW = (weights, ...cols) => ({ k: "row", weights, cols });
  const NOTE = (face, s) => ({ k: "note", face, s });
  const G = (h) => ({ k: "gap", h });
  const LINE = (style = "dash", c) => ({ k: "line", style, c });

  const RULES = [
    { name: "COPYING", s: "Rule 1: COPYING. Showing somebody else's work, or somebody else's marrow, as your own." },
    { name: "UNKIND WORDS", s: "Rule 2: UNKIND WORDS. Being nasty to or about a sleeper, by name." },
    { name: "ALARMS", s: "Rule 3: ALARMS. Bells, buzzers, cockerels. Anything that wakes people." },
    { name: "STOWAWAYS", s: "Rule 4: STOWAWAYS. Files that do more than they say, or have more legs." },
    { name: "FALSE TRADE", s: "Rule 5: FALSE TRADE. Taking winks and giving nothing back." },
  ];

  const ZONES = { square: "LANTERN SQUARE", allotment: "THE ALLOTMENT", bunk: "BUNK 9", lost: "LOST PROPERTY" };

  const PAGES = {
    /* ---- Lantern Square ---- */
    square: {
      zone: "square", title: "Lantern Square", by: "OM&N", tags: ["start", "map", "news", "lamps", "OMN_Official"], bg: "tile:night", ink: "#ffffcc",
      body: [
        { k: "banner" }, G(5),
        A("Lantern Square", { h: 21, t: 4 }, { fill: ["#ffffcc", "#ffcc33", "#ff6633"], edge: ["#663399", "#141433"] }), G(2),
        T("Good night, sleeper. Everybody you meet here is asleep too, so please keep your voice down.", { al: "c" }), G(7),
        ROW([1, 1],
          [L("The Allotment", "allotment", { big: 1 }), T("Vegetables, soup, grudges.", { c: "#cc99ff" }), G(6), L("Bunk 9", "bunk9", { big: 1 }), T("Lights out at nine. In theory.", { c: "#cc99ff" })],
          [L("Lost Property", "lost", { big: 1 }), T("Gloves. Sheep. Lint.", { c: "#cc99ff" }), G(6), L("The Night Shop", "shop", { big: 1 }), T("Open until you wake up.", { c: "#cc99ff" })]),
        G(8), LINE("dots", "#ffcc33"), G(4),
        ROW([1, 1], [L("House rules", "rules")], [T("Did you know? You can search for any word with the magnifying glass.", { c: "#99ffcc" })]), G(7),
        T("Ottoline Mattress & Network\nWe have made beds since 1961. Since 1996 the beds talk to each other.", { al: "c", c: "#9999cc" }), G(8),
      ],
    },
    rules: {
      zone: "square", title: "House Rules", by: "OM&N", tags: ["rules", "lamplighters", "OMN_Official"], bg: "tile:felt", ink: "#ffffff",
      body: [
        A("House rules", { h: 22, t: 5, soft: 0, square: true }, { fill: ["#99ccff", "#ffffff", "#6666cc"], edge: ["#141433"], drop: [2, 2, "#000033"] }), G(2),
        T("There are five. There used to be six, but nobody remembers how it went and it kept breaking.", { al: "c" }), G(6),
        ...RULES.flatMap((r, i) => [ROW([1, 3], [P("rule:" + i, "Drawing of rule " + (i + 1))], [T(r.s.replace(/^Rule/, "RULE"), { c: "#ccffcc" })]), G(6)]),
        T("Seen something? Lamplighters: press the lamp in the bar above, choose a rule, and shine it on the exact thing. Not near it. On it.", { c: "#ffcc99" }), G(6),
        L("Back to the square", "square", { al: "c" }), G(8),
      ],
    },
    shop: {
      zone: "square", title: "The Night Shop", by: "OM&N", tags: ["shop", "winks", "themes", "programs", "wallpaper", "lint", "OMN_Official"], bg: "tile:pink", ink: "#330033", coins: true, tune: "Shop Assistant, Dozing",
      body: [
        G(3), A("Night Shop", { h: 27, t: 6, wave: 2 }, { fill: ["#ffff99", "#ff9933", "#cc3366"], edge: ["#ffffff", "#660066"], drop: [2, 2, "#cc6699"] }), G(3),
        T("Pay with winks. What you buy lands in FILES: open it there to install it.", { al: "c" }), G(7),
        B("mothilda"), G(5), B("marmalade"), G(5), B("shrimp"), G(5), B("radio"), G(5), B("bath"), G(5), B("roller"), G(7),
        T("No refunds. You are asleep; how would we find you?", { al: "c", c: "#990066" }), G(10),
      ],
    },

    /* ---- The Allotment ---- */
    allotment: {
      zone: "allotment", title: "The Allotment", by: "Committee", tags: ["vegetables", "marrow", "soup", "committee"], bg: "tile:leaf", ink: "#ffffcc",
      body: [
        G(3), A("The Allotment", { h: 22, t: 4, wave: 1.5 }, { fill: ["#ffffcc", "#99cc33"], edge: ["#003300"], drop: [2, 2, "#001a00"] }), G(3),
        T("Plots are allocated by the Committee. The Committee is Maud.", { al: "c" }), G(7),
        ROW([1, 1], [P("bowl", "A bowl of soup", { to: "soup" }), L("Soup for Sleepers", "soup", { al: "c" }), T("by Bettina", { al: "c", c: "#ccff99" })],
          [G(6), P("duck", "A rubber duck", { to: "wilf" }), G(6), L("Wilf's Whoppers", "wilf", { al: "c" }), T("by Wilf Tucker", { al: "c", c: "#ccff99" })]), G(7),
        LINE("dash", "#99cc33"), G(4),
        T("WAITING LIST\nD_PRIZE asked to be on this page and was told to wait. He has since made his own page and says it is better.\n                    - Maud", { c: "#ccffcc" }), G(6),
        L("Back to the square", "square", { al: "c" }), G(10),
      ],
    },
    wilf: {
      zone: "allotment", title: "Wilf's Whoppers", by: "Wilf_Tucker", tags: ["marrow", "whopper", "ladybird", "duck", "shed"], bg: "tile:paper", ink: "#003300", tune: "Slow Kettle",
      body: [
        NOTE("ok", "In the shed. If I am not in the shed, look behind the shed."), G(4),
        A("Wilf's Whoppers", { h: 21, t: 4 }, { fill: ["#ccff66", "#339933"], edge: ["#003300"] }), G(3),
        P("marrow", "A striped marrow on a table. Ladybird at the left end, stem at the right", { frame: "#663300" }), G(2),
        T("My best ever. 1 October 1998. Stem to the right, Janet the ladybird on the left, shed behind.", { al: "c", c: "#663300" }), G(5),
        T("The dent is from when it fell on the bath duck. You can still see the duck if you squint."), G(5),
        T("I only ever sent this picture to three marrow friends. We all put the same word on our pages for one this size, so that we can find each other: WHOPPER. Type it in the search and you will see who is about."), G(5),
        ROW([1, 2], [P("duck", "The duck")], [G(8), T("The duck was not hurt.", { c: "#663300" }), G(4), L("Bettina made soup of it", "soup"), T("(the marrow)", { c: "#663300" })]), G(10),
      ],
    },
    soup: {
      zone: "allotment", title: "Soup for Sleepers", by: "Bettina", tags: ["soup", "marrow", "matron", "drinks", "bunk 9"], bg: "tile:zig", ink: "#330033",
      body: [
        G(4), { k: "panel", c: "#ffffcc", edge: "#cc3366", body: [
          A("Soup for Sleepers", { h: 17, t: 3 }, { fill: ["#ff6633", "#cc0033"], edge: ["#ffffff"] }), G(3),
          ROW([1, 1], [P("bowl", "A bowl of orange soup with a spoon")], [G(4), T("You cannot spill soup in a dream. I have tried. It goes back in.")]), G(5),
          T("THIS WEEK\nMonday   leek\nTuesday  the leek again\nWednesday  Wilf's marrow\nThursday  regret, with croutons", { f: "BOOK" }), G(5),
          T("I also do the drinks for Bunk 9. Matron takes them COCOA on the stroke of nine. Eleven mugs for ten children, so somebody is up to something."), G(5),
          ROW([1, 1], [L("Go to Bunk 9", "bunk9")], [L("Back to the Allotment", "allotment")]), G(3)] }, G(10),
      ],
    },
    desmond: {
      zone: "allotment", title: "GRAND MARROW 1999", by: "D_PRIZE", tags: ["winner", "whopper", "me", "medal", "best"], bg: "tile:wood", ink: "#ffffcc", tune: "Fanfare for One",
      body: [
        NOTE("ok", "Winning."), G(4),
        A("Grand Marrow", { h: 24, t: 5, soft: 0, square: true }, { fill: ["#ffffff", "#ffcc00", "#996600", "#ffff99"], edge: ["#330000"], drop: [2, 3, "#000000"] }), G(1),
        A("1999", { h: 17, t: 4, soft: 0, square: true }, { fill: ["#ffffff", "#ffcc00", "#996600"], edge: ["#330000"] }), G(4),
        P("marrowTurned", "A striped marrow on a table. Stem at the left end, ladybird at the right", { frame: "#ffcc00", bad: [0, "copy"] }), G(2),
        T("Grown by me, Desmond, on a windowsill, from a seed, this year. All my own work.", { al: "c" }), G(5),
        T("People ask about the mark on the side. It is a family crest. Our family crest is a duck."), G(5),
        T("Wilf Tucker's marrows are balloons and so is Wilf.", { c: "#ff9999", bad: [1, "rude"] }), G(5),
        T("Medals so far: 1 (chocolate)."), G(10),
      ],
    },

    /* ---- Bunk 9 ---- */
    bunk9: {
      zone: "bunk", title: "Bunk 9", by: "Bunk 9", tags: ["bunk 9", "school trip", "torch", "music"], bg: "tile:wood", ink: "#ffffff",
      body: [
        G(4), A("Bunk 9", { h: 34, t: 6, soft: 0, square: true, shake: 2 }, { fill: ["#ffcc66", "#cc6633"], edge: ["#331100"], drop: [2, 2, "#000000"], grain: 1.4 }), G(3),
        T("Ten beds, ten sleepers, one school trip that was meant to finish on Friday.", { al: "c" }), G(7),
        ROW([1, 1], [P("torch", "A torch", { to: "pim" }), G(3), L("Pim's Torch Club", "pim", { al: "c" })], [P("mug", "A mug"), G(3), L("DJ Eiderdown", "dj", { al: "c" })]), G(7),
        { k: "panel", c: "#ffff99", edge: "#cc9933", body: [T("NOTICE: some sleepers who visited us WOKE UP at ten past three. All of them say they had been offered a hot drink first. It was not me. - Matron", { c: "#660000" })] }, G(6),
        L("Back to the square", "square", { al: "c" }), G(10),
      ],
    },
    pim: {
      zone: "bunk", title: "Pim's Torch Club", by: "pim_pim_pim", tags: ["torch", "secret", "bunk 9", "club"], bg: "tile:night", ink: "#ffffff",
      body: [
        NOTE("ok", "under the blanket"), G(4),
        A("Torch Club", { h: 23, t: 4, slant: .18, wave: 2 }, { fill: ["#ffffff", "#ffff66"], edge: ["#cc6600", "#663300"] }), G(3),
        ROW([1, 2], [G(5), P("torch", "A red torch, on")], [T("rules of torch club\n1. torch\n2. no telling matron\n3. if matron comes you are asleep. you are asleep anyway so this is easy")]), G(6),
        T("there is ANOTHER page but it is not on any list. you find it by searching for the thing matron brings us at nine.", { c: "#ffff99" }), G(5),
        T("if you dont know what she brings ask the soup lady she makes it", { c: "#ffff99" }), G(3),
        ROW([1, 1], [L("the soup lady", "soup")], [L("our dj", "dj")]), G(6),
        T("members: pim, other pim, a coat", { c: "#9999cc" }), G(10),
      ],
    },
    dj: {
      zone: "bunk", title: "DJ EIDERDOWN", by: "Eiderdown", tags: ["music", "bunk 9", "clock", "tunes"], bg: "tile:felt", ink: "#ccffff", tune: "The Moth Who Paid Rent",
      body: [
        G(4), A("DJ Eiderdown", { h: 21, t: 4, slant: -.15 }, { fill: ["#ff66cc", "#6666ff", "#66ffff"], edge: ["#000033"], across: true }), G(4),
        ROW([1, 1], [P("gramophone", "A gramophone with a pink and yellow horn")], [G(6), T("THE SET\n1. The Moth Who Paid Rent\n2. Low Tide at Platform 2\n3. Slow Kettle\n4. My Pillow Has a Cold Side (Cold Side Mix)")]), G(6),
        T("Press play down on the left to hear what I am playing.", { c: "#ffff99" }), G(6),
        ROW([2, 1], [G(8), T("My clock is a drawing. It does not ring. People keep shining lamps at it and it is getting shy.")], [P("clockSmall", "A drawing of a red clock")]), G(6),
        L("Back to Bunk 9", "bunk9", { al: "c" }), G(10),
      ],
    },
    cocoa: {
      zone: "bunk", title: "ONE MORE MINUTE CLUB", by: "pim_pim_pim", tags: ["cocoa", "secret", "meteor", "3:10"], bg: "tile:gravel", ink: "#ffffff", moving: true,
      body: [
        G(4), A("One more minute", { h: 19, t: 4, shake: 1.5 }, { fill: ["#ffffff", "#ff9933"], edge: ["#330000"], drop: [2, 2, "#000000"] }), G(3),
        T("you found it!! have a cocoa. there will be a METEOR at ten past three and nobody is allowed to miss it.", { al: "c", back: "#141414" }), G(5),
        P("clock", "A red alarm clock, shaking. RING RING", { bad: [2, "bell"], ring: true }), G(5),
        T("so this goes off at 3:10 for everybody who has been here. it is really loud. it works through walls.", { al: "c", back: "#141414" }), G(5),
        ROW([1, 1], [P("mug", "A mug of cocoa")], [G(12), T("cocoa: 11 mugs\nmeteors so far: 0", { back: "#141414" })]), G(10),
      ],
    },

    /* ---- Lost Property ---- */
    lost: {
      zone: "lost", title: "Lost Property", by: "Counter 4", tags: ["lost", "found", "gloves", "sheep", "lint"], bg: "tile:felt", ink: "#ffffff",
      body: [
        G(4), A("Lost Property", { h: 21, t: 4 }, { fill: ["#ffffff", "#99ccff", "#336699"], edge: ["#000033"], drop: [2, 2, "#000019"] }), G(3),
        T("If you have lost something, look here. If you have found something, that was ours.", { al: "c" }), G(7),
        ROW([1, 1, 1], [P("gloveRed", "A red glove", { to: "gloves" }), G(2), L("One Glove Registry", "gloves", { al: "c" })], [P("sheep", "A sheep", { to: "sheep" }), G(2), L("FREE SHEEP", "sheep", { al: "c" })], [P("roller", "A lint roller", { to: "roller" }), G(2), L("Lint & Daughter", "roller", { al: "c" })]), G(8),
        T("HANDED IN TONIGHT\nOne umbrella (open). One umbrella (shy). The word for the thing. A left.", { c: "#ccccff" }), G(6),
        L("Back to the square", "square", { al: "c" }), G(10),
      ],
    },
    gloves: {
      zone: "lost", title: "One Glove Registry", by: "Odd_Hand", tags: ["gloves", "lost", "hands", "winter"], bg: "tile:wool", ink: "#330066",
      body: [
        NOTE("sad", "still cold on one side"), G(4),
        A("One Glove Registry", { h: 17, t: 3, wide: .9 }, { fill: ["#cc3366", "#663399"], edge: ["#ffffff"] }), G(4),
        ROW([1, 1, 1], [P("gloveRed", "A red glove"), T("RED\nleft, bus stop", { al: "c" })], [P("gloveBlue", "A blue glove"), T("BLUE\nright, wedding", { al: "c" })], [P("gloveGreen", "A green glove"), T("GREEN\nleft, the sea", { al: "c" })]), G(6),
        T("All gloves here are single. Please do not write to ask if they are seeing anybody."), G(5),
        T("HOLDING FEE: send 5 winks and we will begin to think about looking for your glove. We have not found one yet. We have 412 winks.", { c: "#cc0033", bad: [4, "fee"] }), G(6),
        L("Back to the counter", "lost", { al: "c" }), G(10),
      ],
    },
    sheep: {
      zone: "lost", title: "FREE SHEEP!!!", by: "not_a_wolf", tags: ["free", "sheep", "free sheep", "download"], bg: "tile:zig", ink: "#330066",
      body: [
        G(4), A("Free Sheep!", { h: 29, t: 5, slant: .2, wave: 3 }, { fill: ["#ffffff", "#66ffff", "#3366ff"], edge: ["#000066", "#ffffff"] }), G(3),
        { k: "panel", c: "#ffffff", edge: "#3366ff", body: [
          ROW([1, 1], [P("sheep", "A sheep, looking at you")], [G(4), T("A sheep for your desk!\n\nSize: one sheep\nContains: one sheep\nDoes not contain: any more sheep")]), G(4),
          { k: "get", s: "GET free_sheep.nap", item: "free_sheep", al: "c", bad: [3, "flock"] }, G(4),
          T("\"It said one sheep.\" - a customer\n\"It did say one sheep.\" - the same customer, later", { al: "c", c: "#666699" })] }, G(5),
        T("NOT A TRICK. Ask anybody except the lint people.", { al: "c", back: "#ffff00" }), G(10),
      ],
    },
    roller: {
      zone: "lost", title: "Lint & Daughter", by: "Lint_Senior", tags: ["lint", "wool", "sheep", "help", "remove"], bg: "tile:wool", ink: "#330033",
      body: [
        G(4), A("Lint & Daughter", { h: 20, t: 4 }, { fill: ["#669999", "#003366"], edge: ["#ffffff"] }), G(4),
        ROW([1, 2], [P("roller", "A lint roller")], [T("SHEEP ON YOUR DESK?\nIt happens to everybody who sees the word FREE. They cover the lot and push the picture about, but they do no harm.")]), G(6),
        T("BY HAND: count them. Click a sheep and it is counted. At ten, the rest go home. Nobody has ever stayed awake for the eleventh and they know it.", { c: "#003366" }), G(5),
        T("BY MACHINE: our roller takes the whole flock in one go.", { c: "#003366" }), G(4),
        B("roller"), G(6),
        L("Back to the counter", "lost", { al: "c" }), G(10),
      ],
    },
  };
  /* Pages that no list shows. */
  PAGES.desmond.hidden = PAGES.cocoa.hidden = true;

  const PEOPLE = {
    "OM&N": ["OTTOLINE MATTRESS", "FOUNDED 1961", "PORT TALLIS", "The company. Makes beds, runs the network, sends the winks."],
    Committee: ["MAUD ESTERHAZY", "71 YEARS OLD", "PLOT 1", "Chair, secretary and members of the Committee."],
    Wilf_Tucker: ["WILFRED TUCKER", "68 YEARS OLD", "PLOT 14", "Marrows. One picture, sent to three friends."],
    Bettina: ["BETTINA ROOK", "54 YEARS OLD", "PLOT 9", "Soup. Drinks for Bunk 9, every night at nine."],
    D_PRIZE: ["DESMOND PRYCE", "49 YEARS OLD", "NO PLOT", "Joined in August. Marrow friend of W. Tucker, P. Lamb and O. Quist."],
    "Bunk 9": ["TEN CHILDREN", "11 YEARS OLD", "SCHOOL TRIP", "One notice from Matron."],
    pim_pim_pim: ["PIM", "11 YEARS OLD", "BED 4", "Two pages. One of them is a secret."],
    Eiderdown: ["LOTTIE WREN", "12 YEARS OLD", "BED 7", "Plays tunes. Owns a drawing of a clock."],
    "Counter 4": ["COUNTER 4", "OPEN", "BASEMENT", "Not counters 1, 2 or 3."],
    Odd_Hand: ["UNKNOWN", "UNKNOWN", "MITTEN STREET", "Has 412 winks and no gloves to show for it."],
    not_a_wolf: ["NOT A WOLF", "7 (IN WOLF YEARS)", "THE HILL", "Gives away sheep."],
    Lint_Senior: ["OSWALD LINT", "60 YEARS OLD", "MITTEN STREET", "Removes wool from things, with his daughter."],
  };

  const ROUNDS = [
    { id: "copy", name: "THE BORROWED MARROW", kind: "COPYING", rule: 0, pic: "marrow", s: "Wilf Tucker's marrow is on somebody else's page, turned back to front. Find that page and shine the lamp on the picture.",
      hint: ["Start with Wilf. He is in the Allotment, and he tells you a word.", "Search WHOPPER. Wilf's stem points right. Somebody's points left.", "The page is called GRAND MARROW 1999. Lamp, rule 1, then the picture."] },
    { id: "bell", name: "TEN PAST THREE", kind: "ALARMS", rule: 2, pic: "clock", s: "Nineteen sleepers woke up at 3:10. All of them had been near Bunk 9. Find what rang and shine the lamp on it.",
      hint: ["Pim runs a torch club in Bunk 9. Pim cannot keep a secret.", "What does Matron bring at nine? Bettina, who makes soup, makes that too.", "Search COCOA. Lamp, rule 3, then the clock that shakes."] },
    { id: "flock", name: "MORE THAN ONE SHEEP", kind: "STOWAWAYS", rule: 3, pic: "sheep", s: "A free file brings more with it than it says. Find where it is given away and shine the lamp on the file.",
      hint: ["Free things end up in Lost Property.", "On the page FREE SHEEP it is not the sheep that is wrong. It is the file.", "Lamp, rule 4, then the button GET free_sheep.nap. If they are out already: count ten."] },
  ];

  const LETTERS = [
    { id: "copy", from: "LAMP OFFICE", subject: "ROUND 1: THE BORROWED MARROW", pic: "marrow", file: "marrow.pic",
      s: "Hello, lamplighter, and thank you for giving us your nights.\n\nA SLEEPER SAYS HIS PICTURE HAS BEEN TAKEN. It shows a marrow. Somebody has TURNED IT ROUND and calls it their own. The original is attached: ladybird left, stem right.\n\nRead, follow the links, and SEARCH FOR WORDS that people use. When you have the page, press THE LAMP in the browser, choose the rule, and shine it on the picture. We pay forty winks.\n\nLAMP OFFICE" },
    { id: "welcome", from: "Ottoline", subject: "Your new job, and what it pays", read: true,
      s: "Dear sleeper,\n\nYou asked for a mattress and ticked a box. The box said you would look after our small web while you sleep. How kind!\n\nThere are five HOUSE RULES. When a page breaks one, you find it and tell the Lamp Office. They pay in winks. Winks buy things at THE NIGHT SHOP.\n\nWe are very proud of you, whoever you are.\n\nOttoline Mattress & Network" },
    { id: "bell", from: "LAMP OFFICE", subject: "ROUND 2: TEN PAST THREE", pic: "clock", file: "witness-drawing.pic",
      s: "Well lit. Wilf has his marrow back and has written us four pages about it.\n\nNOW THIS. Nineteen sleepers WOKE UP at ten past three. We do not like that word. All of them had been near BUNK 9, and all of them mention a HOT DRINK.\n\nThe page is not on any list. Find it, and shine the lamp on WHAT RANG.\n\nLAMP OFFICE" },
    { id: "flock", from: "LAMP OFFICE", subject: "ROUND 3: MORE THAN ONE SHEEP", pic: "sheep", file: "sheep.pic",
      s: "Quiet again. Thank you.\n\nSomebody gives away a FREE FILE that has more in it than it says. It is somewhere in LOST PROPERTY. Shine the lamp on THE FILE.\n\nDo not open it. If you have opened it, the lint people know what to do. We are not cross. Everybody opens it.\n\nLAMP OFFICE" },
    { id: "end", from: "Ottoline", subject: "Three rounds in one night!", 
      s: "Dear lamplighter,\n\nThree rounds in one night. The square is quiet, the marrow is home and the sheep are somebody else's.\n\nThere is nothing more to do, so do nothing. We make very good mattresses for that.\n\nIf you cannot sleep even so: two small things are still wrong out there. One is about Wilf. One is about gloves.\n\nOttoline Mattress & Network" },
  ];

  const GOODS = {
    mothilda: { name: "MOTHILDA", file: "mothilda.nap", kind: "PROGRAM", price: 0, pic: "moth0", s: "A moth who helps. She means well, and she brings her own lamp." },
    marmalade: { name: "MARMALADE", file: "marmalade.skin", kind: "THEME", price: 30, pic: null, s: "A theme for your desk. Orange, with bits." },
    shrimp: { name: "SHRIMP", file: "shrimp.skin", kind: "THEME", price: 30, pic: null, s: "A theme for your desk. The colour of a plaster." },
    radio: { name: "NIGHT RADIO", file: "night_radio.nap", kind: "PROGRAM", price: 35, pic: "icon:radio", s: "Rain, a train and a kettle. No talking." },
    bath: { name: "DEEP BATH", file: "deep_bath.wall", kind: "WALLPAPER", price: 20, pic: "duck", s: "A wallpaper. Four ducks, and a long way down." },
    roller: { name: "LINT ROLLER", file: "lint_roller.nap", kind: "PROGRAM", price: 15, pic: "icon:roller", s: "Takes wool off a desk. Any amount of wool." },
    free_sheep: { name: "ONE SHEEP", file: "free_sheep.nap", kind: "UNKNOWN", price: 0, pic: "sheep", s: "One sheep." },
  };

  /* Own tunes: steps of a scale, one letter per beat, "-" is a rest. */
  const TUNES = {
    "The Moth Who Paid Rent": "e-g-a-gec-e-d---e-g-a-cbg-a-g---",
    "Slow Kettle": "c---e---g---e---d---f---a-------",
    "Fanfare for One": "ccc-g---ccc-g-c'-------",
    "Shop Assistant, Dozing": "g-e-c-e-g-e-c---a-f-d-f-a-------",
  };

  window.WEB = { RULES, ZONES, PAGES, PEOPLE, ROUNDS, LETTERS, GOODS, TUNES };
})();
