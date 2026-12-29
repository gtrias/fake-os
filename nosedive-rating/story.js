// One day on Almond Row: who lives there, what they say, and what every star costs. No DOM here.
(function () {
  "use strict";

  /* Scores are kept in thousandths: 4218 is shown as 4.2 and a small 18.
     `pays` is the neighbour whose number moves the other way when this one is rated. */
  const PEOPLE = {
    tobias: {
      name: "Tobias Wren", job: "Baker", age: 34, score: 4312, pays: "colette",
      photo: "loaves", post: "Six o’clock loaves, still warm.", comment: "That peach!",
      replies: [["wilma", "I can smell it from here."], ["petra", "Yum yum yum."]],
      says: "Ines! Love the coat. Love the whole morning!",
      high: "A queue by nine. He will bake until midnight again.",
      mid: "Under five, the oven firm adds a fee. He smiles and pays it.",
      low: "The flour van now stops at his door last.",
      truth: ["I have been up since two. My helper left in March.", "Take yesterday’s loaf, would you? Orla likes it better anyway."],
      table: "Tobias brought yesterday’s loaf. It went first.",
    },
    colette: {
      name: "Colette Marsh", job: "Caretaker", age: 52, score: 3604, pays: "idris",
      photo: "keys", post: "New bulbs on every landing.", comment: "Lovely light in your kitchen.",
      replies: [["sunil", "The fourth is lovely now."], ["idris", "I noticed!"]],
      says: "Good morning! Mind the wet step! Have a wonderful, wonderful day!",
      high: "She thinks something must be wrong, and polishes your door twice.",
      mid: "She practises her smile in the mirror of the lift.",
      low: "The house wants a caretaker above 3.5. She has until Friday.",
      truth: ["I hold the keys to forty flats. Nobody has ever asked me in for tea.", "Six cats use these stairs. I know what each of them likes."],
      table: "Colette knows which cat belongs to whom. Under the table there are three.",
    },
    idris: {
      name: "Idris Vane", job: "Tram driver", age: 41, score: 4046, pays: "wilma",
      photo: "tram", post: "Line 6. On time since Monday.", comment: "Saw your window from the tram.",
      replies: [["colette", "Punctual as ever."], ["tobias", "Missed it by a second."]],
      says: "Step right in! Two minutes early, just for you!",
      high: "Early is worth five, so he leaves early. A man with a stick sees the doors close.",
      mid: "He looks at it for three stops.",
      low: "The lowest drivers get the night line. There goes breakfast with his wife.",
      truth: ["I used to wait for people who run. The number does not like it.", "There is a man with a stick at the next stop. Shall we give him a minute?"],
      table: "Idris came late. He had waited for a man with a stick, and brought him along.",
    },
    sunil: {
      name: "Sunil Adair", job: "Courier", age: 45, score: 3214, pays: "tobias",
      photo: "parcels", post: "Stairs again. Good for the heart!", comment: "Five from me. Always.",
      replies: [["wilma", "Mind that knee."], ["colette", "The lift man is coming."]],
      says: "Sorry, sorry, the lift! Here. It is not even bent!",
      high: "Five stars buy him an hour. He sleeps it in the van.",
      mid: "Anything under five counts as late. The next round has ninety parcels.",
      low: "That was the last he had. His badge no longer opens the depot.",
      truth: ["It is the knee. The fourth floor is a long way with a knee.", "This one is for Wilma. Would you take it down? She will want to talk, and I cannot stop."],
      table: "Sunil sat down first, and did not look at the time.",
    },
    wilma: {
      name: "Wilma Dace", job: "Taught geography", age: 71, score: 3870, pays: "petra",
      photo: "jars", post: "Nineteen jars of quince. Come!", comment: "What sort of peach?",
      replies: [["tobias", "Next week, promise!"], ["petra", "So authentic."]],
      says: "Sit, sit! Everything is lovely! Isn’t everything lovely?",
      high: "She makes nineteen more jars for the picture. Nobody comes for one.",
      mid: "She reads it again at night, to see what was missing.",
      low: "The garden is for 3.8 and over. Her jars stay on the wrong side of the gate.",
      truth: ["I post the jars so that somebody will knock. Nobody knocks. They tap.", "Take two. One is for whoever sits next to you tonight."],
      table: "Wilma gave away nineteen jars, one at a time.",
    },
    petra: {
      name: "Petra Holm", job: "Plays the cello", age: 29, score: 4655, pays: "sunil",
      photo: "lanterns", post: "Tonight. Eight chairs, one moon.", comment: "Obsessed.",
      replies: [["idris", "Is there a list?"], ["wilma", "What time does it end?"]],
      says: "You are almost there! I am so, so happy for you!",
      high: "Her number goes up. She looks at it, and not at you.",
      mid: "Her smile stays exactly where it was.",
      low: "By seven, the roof has five chairs, not eight.",
      truth: ["I count the chairs. Then I count who would come if there were no door.", "Is there room at the other table? I can bring the cello."],
      table: "Petra played with cold fingers, and nobody filmed it.",
    },
    orla: {
      name: "Orla Penhale", job: "On the bench", age: 78, score: null,
      photo: "pears", post: "",
      says: "It will not find me, dear. Put that down and sit a minute.",
      truth: ["At seven I put a table in the street. Nobody there asks for a number.", "It is a long table. I lay it for everyone, and then I wait and see."],
      table: "Orla had laid it for everyone.",
    },
    crane: {
      name: "Lisle Crane", job: "Office of Standing", age: 48, score: null,
      photo: "wall", post: "",
      says: "These three hold you down. Cut them. It takes a second.",
      truth: ["No phone? Then I cannot find you on my wall. How restful.", "Nine years I have looked at it, and I could not tell you one thing about any of them. Is it true about the table?"],
      table: "Lisle Crane asked everybody’s name, twice, and wrote none of them down.",
    },
  };
  const ROW = ["tobias", "colette", "idris", "sunil", "wilma", "petra"];

  const ME = { name: "Ines Alder", job: "Writes labels", at: "for a tea firm", score: 4218, photo: "breakfast", text: "Monday coffee, one peach.", last: "Bliss!" };
  const DOOR = 4400;

  const STEPS = [
    { id: "desk", time: "7:15", place: "Your kitchen", scene: "table" },
    { id: "tobias", time: "7:40", place: "The corner bakery", scene: "bakery" },
    { id: "colette", time: "8:20", place: "The stairs of number 14", scene: "stairs" },
    { id: "idris", time: "8:55", place: "The stop by the fountain", scene: "tram" },
    { id: "orla", time: "12:30", place: "The bench under the pear tree", scene: "park" },
    { id: "crane", time: "14:00", place: "The Office of Standing", scene: "office" },
    { id: "sunil", time: "15:40", place: "Your front door", scene: "hall" },
    { id: "wilma", time: "16:50", place: "The shared garden", scene: "garden" },
    { id: "petra", time: "18:10", place: "The last stairs to the roof", scene: "attic" },
    { id: "seven", time: "19:00", place: "Almond Row", scene: "street" },
  ];

  const THEM = { 5: 46, 4: 12, 3: -20, 2: -64, 1: -110 };  // what a rating does to the other person
  const BACK = { 5: 30, 4: 6, 3: -12, 2: -38, 1: -60 };    // they give the same back, and this is what it does to you
  const VAN = 3150;                                        // under this, the courier has lost his van

  const minutes = (time) => { const [h, m] = time.split(":"); return h * 60 + +m; };
  const parts = (score) => { const t = (score / 1000).toFixed(3); return [t.slice(0, 3), t.slice(3)]; };

  function DAY() {
    const G = {
      step: 0, down: false, me: ME.score, row: Object.fromEntries(ROW.map((id) => [id, PEOPLE[id].score])),
      start: Object.fromEntries(ROW.map((id) => [id, PEOPLE[id].score])),
      text: "", posted: false, given: {}, taps: {}, cuts: [], heard: {}, came: {}, put: 0,
      log: [], line: [[minutes(STEPS[0].time), ME.score]],
    };
    const now = () => STEPS[G.step];
    const by = (sign) => ROW.reduce((a, b) => (G.row[b] - G.row[a]) * sign > 0 ? b : a);
    const lowest = () => by(-1), highest = () => by(1);

    /* The average of the Row never moves: whatever one gains, another pays. */
    function shift(who, by_, payer) {
      if (who === "me") G.me += by_; else G.row[who] += by_;
      if (payer === "me") G.me -= by_; else G.row[payer] -= by_;
    }
    function mine(by_) {
      const payer = by_ > 0 ? lowest() : highest();
      shift("me", by_, payer);
      return payer;
    }
    /* Runs a deed and tells whose number changed: [{ id, from, to }], the rated person first, you last. */
    function moves(first, deed) {
      const old = { ...G.row, me: G.me };
      deed();
      G.line.push([minutes(now().time) + G.line.filter(([t]) => t >= minutes(now().time)).length, G.me]);
      const all = ROW.concat("me").filter((id) => (id === "me" ? G.me : G.row[id]) !== old[id]);
      const at = (id) => id === first ? 0 : id === "me" ? 2 : 1;
      return all.sort((a, b) => at(a) - at(b)).map((id) => ({ id, from: old[id], to: id === "me" ? G.me : G.row[id] }));
    }

    function post(text) {
      if (G.posted) return null;
      G.text = text.trim().replace(/\s+/g, " ") || ME.text;
      G.posted = true;
      return moves("me", () => mine(12));
    }
    function rate(id, stars) {
      if (G.down || !(id in G.row) || !(stars in THEM) || G.given[id]) return null;
      const van = G.row.sunil >= VAN;
      const m = moves(id, () => { shift(id, THEM[stars], PEOPLE[id].pays); mine(BACK[stars]); });
      let after = PEOPLE[id][stars === 5 ? "high" : stars >= 3 ? "mid" : "low"];
      if (id === "sunil" && stars === 5 && !van) after = "Five stars, too late for the van. He takes the next ninety on foot.";
      G.given[id] = { stars, after, time: now().time };
      G.log.push({ id, stars, time: now().time });
      return { stars, back: stars, after, moves: m };
    }
    /* A star on a picture is a small rating. */
    function tap(id, stars) {
      if (G.down || !(id in G.row) || !(stars in THEM) || G.taps[id]) return null;
      G.taps[id] = stars;
      return moves(id, () => { shift(id, Math.round(THEM[stars] / 6), PEOPLE[id].pays); mine(Math.round(BACK[stars] / 6)); });
    }
    /* Who the adviser would cut: the three lowest of the Row. */
    const advice = () => ROW.filter((id) => !G.cuts.includes(id)).sort((a, b) => G.row[a] - G.row[b]).slice(0, Math.max(0, 3 - G.cuts.length));
    function cut(id) {
      if (G.down || now().id !== "crane" || !advice().includes(id)) return null;
      G.cuts.push(id);
      return moves(id, () => shift("me", 15, id));
    }
    const hurt = (id) => (G.given[id]?.stars <= 2 || G.cuts.includes(id)) && !G.heard[id] && !G.came[id];
    function talk(id) { G.heard[id] = Math.min(2, (G.heard[id] || 0) + 1); return PEOPLE[id].truth[G.heard[id] - 1]; }
    function knock(id) { if (!hurt(id)) return null; G.came[id] = true; return PEOPLE[id].truth[0]; }
    function putDown() { if (!G.down) { G.down = true; G.put++; } }
    function pickUp() { G.down = false; }
    function next() { if (G.step < STEPS.length - 1) G.step++; return now(); }

    /* Seven o'clock. With the phone down it is the table in the street, whatever happened before. */
    const ending = () => G.down ? "street" : G.me >= DOOR ? "roof" : "door";
    const guests = () => Object.keys(PEOPLE).map((id) => ({ id, here: !hurt(id) }));
    const van = () => G.row.sunil >= VAN;

    return { G, now, post, rate, tap, cut, advice, hurt, talk, knock, putDown, pickUp, next, ending, guests, lowest, highest, van };
  }

  const STORY = { PEOPLE, ROW, ME, DOOR, STEPS, THEM, BACK, parts, minutes, DAY };
  if (typeof module === "object") module.exports = STORY; else window.STORY = STORY;
})();
