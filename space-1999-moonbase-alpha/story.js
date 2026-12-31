"use strict";
/* NORTHSLOPE: what the base knows. Pages of the wall, the 81 slips behind the keypad, the ways to answer and
   what follows, and the code of the punched cards. No page and no drawing here. */
NORTHSLOPE.story = (() => {
  /* The keypad has no labels, as in the series. In this tribute a column is a subject and a row is a shift. */
  const COLUMNS = [
    { name: "the drill", code: "DR", tone: "red", say: "First red column" },
    { name: "the heat", code: "HT", tone: "red", say: "Second red column" },
    { name: "the water tank", code: "WT", tone: "white", say: "First white column" },
    { name: "the ice", code: "IC", tone: "white", say: "Second white column" },
    { name: "the people", code: "PE", tone: "red", say: "Third red column" },
    { name: "the air", code: "AR", tone: "red", say: "Fourth red column" },
    { name: "the doors", code: "DO", tone: "red", say: "Fifth red column" },
    { name: "the knock", code: "KN", tone: "black", say: "Black column" },
    { name: "the notes of the night watch", code: "NW", tone: "red", say: "Last red column" },
  ];
  // Runs of the drill in each shift. From the third on, the knock gives the same numbers back.
  const RUNS = ["1", "1 2", "3", "1 4", "2 2", "5 1", "3 1 4", "4 2", ""];
  const DEPTH = [286, 290, 293, 297, 300, 304, 308, 310, 310];
  const TONIGHT = [2, 3, 1];

  const TABLE = [
    RUNS.map((n, i) => (n ? `DRILL RAN ${n}/DEPTH ${DEPTH[i]} M` : `DRILL STOOD STILL/ALL SHIFT/DEPTH ${DEPTH[i]} M`)),
    ["HEAT STEADY/21 DEGREES", "HEAT STEADY/21 DEGREES", "HEAT STEADY/20 DEGREES", "ONE LAMP OUT/GREENHOUSE 2", "HEAT STEADY/20 DEGREES", "HEAT DOWN 1/TO MELT MORE ICE", "HEAT STEADY/19 DEGREES", "HEAT STEADY/19 DEGREES", "LOWER SHAFT WARMER/BY 2 DEGREES/NO CAUSE FOUND"],
    [19, 18, 17, 16, 15, 14, 13, 12, 11].map((n) => `TANK HOLDS WATER/FOR ${n} SHIFTS`),
    ["HARD ICE BELOW/NOTHING ELSE", "HARD ICE BELOW/NOTHING ELSE", "HARD ICE BELOW/SOUNDS DEEPER", "OTHER ICE FOUND/60 M EAST/WATER IN 8 SHIFTS", "SAME AS SHIFT 4", "SOFT ICE BELOW", "HOLLOW BELOW US/AT 312 M", "2 M OF ICE LEFT", "2 M OF ICE LEFT/THE HOLLOW IS WET"],
    ["44 PEOPLE/ALL WELL", "44 PEOPLE/ALL WELL", "44 PEOPLE/1 HEARD IT", "44 PEOPLE/3 HEARD IT", "44 PEOPLE/9 HEARD IT", "44 PEOPLE/20 HEARD IT", "44 PEOPLE/ALL HEARD IT", "44 PEOPLE/NOBODY SLEPT", "44 PEOPLE/ALL AWAKE/ALL INSIDE"],
    ["AIR GOOD", "AIR GOOD", "AIR GOOD", "AIR GOOD/FILTER 6 CHANGED", "AIR GOOD", "AIR GOOD", "AIR GOOD/SMELLS OF RAIN/SAYS THE CREW", "AIR GOOD", "AIR GOOD/IN ALL ROOMS"],
    ["ALL DOORS SHUT", "ALL DOORS SHUT", "ALL DOORS SHUT", "ALL DOORS SHUT", "LOWER DOOR OPEN/FOR 1 HOUR/TO LISTEN", "ALL DOORS SHUT", "LOWER DOOR OPEN/ALL SHIFT", "ALL DOORS SHUT/ON ORDERS", "LOWER DOOR OPEN/R. SOLER INSIDE"],
    RUNS.map((n, i) => (i === 0 ? "NOTHING HEARD" : i === 1 ? "SOMETHING HEARD/TAKEN FOR PIPES" : i < 8 ? `KNOCKS ${n}/9 SECONDS AFTER/THE DRILL STOPPED` : `KNOCKS ${TONIGHT.join(" ")}/AGAIN AND AGAIN/WE HAD DONE NOTHING`)),
    ["QUIET. TOO COLD/TO WRITE MORE", "HEARD THE PIPES/I THINK", "THOSE WERE NOT/THE PIPES", "WE RAN 1 AND 4/SO DID IT", "NEVER A SOUND/WHILE WE DRILL", "NIL LAUGHED AT ME/THEN HE HEARD IT", "AN ECHO TAKES/HALF A SECOND/THIS WAITS 9", "I WANT TO ANSWER/NOBODY ASKED ME", "TONIGHT IT BEGAN/BEFORE WE DID"],
  ];
  const NIGHTS = 9;

  /* What can be learnt, and what each thing makes possible. */
  const FACTS = {
    waits: { short: "It answers the drill", long: "It gives back the numbers of the drill, nine seconds after. An echo does not wait." },
    other: { short: "There is other ice", long: "There is other ice 60 metres east. Water from it would take 8 shifts, and the tank holds 11." },
    tonight: { short: "It knocks first tonight", long: "Tonight it knocks 2, 3, 1, and nobody had done anything. That can be answered." },
  };
  const factOf = (col, row) => (col === 7 && row >= 2 && row <= 7) || (col === 8 && (row === 3 || row === 6)) ? "waits"
    : col === 3 && row === 3 ? "other" : col === 7 && row === 8 ? "tonight" : null;

  /* A slip is full of characters without spaces. The lines to read have a red mark. */
  const WIDE = 24, LONG = 15;
  function slip(col, row) {
    const read = TABLE[col][row].split("/");
    let seed = (col * 9 + row + 1) * 7919;
    const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    const noise = (n, set) => Array.from({ length: n }, () => set[Math.floor(next() * set.length)]).join("");
    const lines = Array.from({ length: LONG }, (_, i) => ({ text: i % 5 === 1 ? noise(1, "X0Z8").repeat(WIDE) : noise(WIDE, i % 2 ? "0123456789" : "ABCDEFGHJKLMNPRSTUVXYZ0123456789"), mark: false }));
    const head = `${COLUMNS[col].code}${row + 1}${noise(3, "0123456789")}`;
    lines[0].text = head + lines[0].text.slice(head.length);
    const top = 4 + Math.floor(next() * 5);
    read.forEach((text, i) => { lines[top + i] = { text, mark: true }; });
    return { col, row, lines, read, plain: read.join(", ").toLowerCase().replace(/^./, (c) => c.toUpperCase()).replace(/\bnil\b/, "Nil").replace(/\br\. soler\b/, "R. Soler").replace(/\bi\b/g, "I").replace(/(\d+) m\b/g, "$1 m") + "." };
  }

  /* Pages of the wall: every page is a list of short lines. */
  const OPENING = [["NORTHSLOPE", "WATER STATION", "SHIFT 9"], ["SOMETHING", "KNOCKS", "UNDER THE ICE"], ["DO WE DRILL ON?"]];
  const ASK = ["ASK ME"];
  const QUESTIONS = {
    count: { label: "What can you count?", pages: [["COUNTED", "1 WATER: 11 SHIFTS", "2 ICE LEFT: 2 M", "3 KNOCKS: 8 SHIFTS"], ["THAT IS ALL", "I CAN COUNT"]] },
    knock: { label: "What is knocking?", pages: [["NOT AN ECHO", "AN ECHO", "DOES NOT WAIT"], ["READ THE SLIPS", "BLACK COLUMN", "ROWS 7, 8 AND 9"]] },
    stop: { label: "And if we stop?", pages: [["11 SHIFTS", "THEN NO WATER"], ["THERE IS OTHER ICE", "SECOND WHITE", "COLUMN, ROW 4"]] },
    drill: { label: "And if we drill on?", pages: [["WATER", "IN 1 SHIFT"], ["THE HOLLOW OPENS", "WHAT IS IN IT", "I DO NOT KNOW"]] },
    decide: { label: "You decide", pages: [["COUNTED TWICE"], ["NO NUMBER", "SAYS WHAT", "TO DO"], ["THIS NEEDS", "SOMEBODY", "WITH HANDS"]] },
  };

  /* Three answers. None is wrong; each costs something. */
  const ANSWERS = {
    drill: {
      label: "Drill on", needs: null, order: "Drill on.", reply: "Drilling. Two metres to go. It has gone quiet.",
      wall: [["DRILLED THROUGH", "SHIFT 10"], ["WATER", "FOR 400 SHIFTS"], ["KNOCKS", "0"], ["THE BASE LIVES", "NOBODY SPEAKS", "OF IT"]],
      card: ["DRILLED ON. WATER FOR 400 SHIFTS.", "NOTHING HAS KNOCKED SINCE."],
    },
    move: {
      label: "Move the drill east", needs: "other", order: "Move the drill 60 metres east.", reply: "Sixty metres. We will be thirsty, and we will hear it all the way.",
      wall: [["DRILL MOVED", "60 M EAST"], ["HALF WATER", "FOR 8 SHIFTS"], ["WATER", "ON SHIFT 17", "3 TO SPARE"], ["IT STILL KNOCKS", "WHEN WE REST"]],
      card: ["MOVED 60 M EAST. HALF WATER, 8 SHIFTS.", "IT KNOCKS WHEN WE REST. WE LET IT."],
    },
    knock: {
      label: "Knock back", needs: "tonight", order: "Give me the pipe. I will knock.", reply: "It stopped. It is... wait. It knocks further off. It wants us to follow.",
      wall: [["IT ANSWERED", "2 3 1"], ["THEN FURTHER EAST", "THEN FURTHER"], ["CLEAR WATER THERE", "AND NOTHING IN IT"], ["I HAD NO LINE", "FOR THIS", "NOW I HAVE ONE"]],
      card: ["KNOCKED BACK 2 3 1. IT LED US TO WATER.", "WHO IT IS: NO LINE FOR THAT YET."],
    },
  };

  /* Groups of knocks, from their times in ms: a longer wait begins a new group. */
  const PAUSE = 650;
  function groups(times) {
    const out = [];
    times.forEach((at, i) => { if (!i || at - times[i - 1] > PAUSE) out.push(0); out[out.length - 1]++; });
    return out;
  }
  // Right at any speed: the two waits of 2, 3, 1 only have to be clearly longer than the others.
  function answers(times) {
    if (groups(times).join() === TONIGHT.join()) return true;
    const gaps = times.slice(1).map((at, i) => at - times[i]);
    return gaps.length === 5 && Math.min(gaps[1], gaps[4]) > 1.25 * Math.max(gaps[0], gaps[2], gaps[3]);
  }

  /* The holes of a card of 80 columns, in the usual code: rows 12, 11, 0 to 9. */
  const ROWS = [12, 11, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const MARKS = { ".": [12, 3, 8], ",": [0, 3, 8], "-": [11], "/": [0, 1], ":": [2, 8], "'": [5, 8] };
  function holes(ch) {
    if (/\d/.test(ch)) return [Number(ch)];
    if (MARKS[ch]) return MARKS[ch];
    const i = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".indexOf(ch);
    if (i < 0) return [];
    return i < 9 ? [12, i + 1] : i < 18 ? [11, i - 8] : [0, i - 16];
  }
  const punch = (text) => Array.from({ length: 80 }, (_, i) => holes(text[i] ?? " "));

  return { COLUMNS, TABLE, NIGHTS, TONIGHT, FACTS, factOf, WIDE, LONG, slip, OPENING, ASK, QUESTIONS, ANSWERS, PAUSE, groups, answers, ROWS, punch };
})();
