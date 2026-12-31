/* SIXBAY — what is printed: the pages of the binder, the slip, the set-up case and the report. It returns HTML and
   changes nothing. The changed figure is written by hand, in ink, over the print: `ink`. */
"use strict";

const BINDER = (() => {
  const ink = (t, o) => `<span class="ink">${LETTERS.svg(t, { hand: true, weight: 1.5, ...o })}</span>`;
  const plate = (t, weight = 1.6) => LETTERS.svg(t, { weight });
  const sr = (t) => `<span class="sr-only">${t}</span>`;
  const NAMES = { manifold: "Manifold", drop: "Drop", tumbler: "Tumbler", flags: "Flags", tape: "Tape" };
  /* Which side a page asks for, and what it calls the fact. */
  const ASKS = { manifold: "cells", drop: "serial", tumbler: "serial", flags: "lamp", tape: "stamp" };
  const SIDE = { cells: "left", serial: "right", lamp: "top", stamp: "base" };
  const TEXT = {
    manifold: { head: ["Cells, left side", "Pressure"], body: "Four taps feed one gauge. A lever across the pipe is shut; along the pipe it is open, and adds the figure under it. Open taps until the needle stands at your pressure, then press <b>SEAL</b>.", note: "ADD FIRST, TURN LATER." },
    drop: { head: ["Last letter of the serial", "Cup"], body: "A ball waits at the top. Each gate leans left or right, and the ball rolls off its low end. Lean the gates so that it falls into your cup, then press <b>LET GO</b>.", note: "START AT THE CUP AND GO UP." },
    tumbler: { head: ["Last figure of the serial", "Stops"], body: "The dial has twelve marks, 0 to 11. Bring the first stop under the yellow point and press <b>SET</b>. Then the second, then the third. It judges after the third, not before.", note: "THREE STOPS, THREE SETS." },
    flags: { head: ["Pilot lamp, top", "Arms, from left to right"], body: "Four arms on four posts. Each is low (1), level (2) or high (3). Set them like your line, then press <b>SHOW</b>.", note: "I SAY THE NUMBERS OUT LOUD." },
    tape: { head: ["Stamp, base", "Pattern"], body: "A tape with eight patterns runs behind a window. Bring the pattern of your line between the yellow bars and press <b>PUNCH</b>.", note: "SOME ARE NEARLY TWINS." },
  };
  const holes = (bits, extra = -1) => `<svg class="holes" viewBox="0 0 64 84" aria-hidden="true"><rect x="1" y="1" width="62" height="82" rx="3"/>${Array.from({ length: 12 }, (_, b) => { const x = 14 + b % 3 * 18, y = 15 + (b / 3 | 0) * 18; return b === extra ? `<path class="blot" d="M${x - 6} ${y - 1}Q${x - 5} ${y - 7} ${x + 1} ${y - 6}T${x + 7} ${y + 1}T${x - 1} ${y + 6}T${x - 6} ${y - 1}Z"/>` : `<circle cx="${x}" cy="${y}" r="${bits >> b & 1 ? 6 : 1.2}"/>`; }).join("")}</svg>`;
  const arm = (n) => `<svg class="arm" viewBox="0 0 40 44" aria-hidden="true"><path d="M10 6V42"/><path class="blade" transform="rotate(${(2 - n) * 42} 10 24)" d="M6 21H20V17H36L32 24L36 31H20V27H6Z"/></svg>`;
  const places = (bits) => Array.from({ length: 4 }, (_, row) => [0, 1, 2].filter((col) => bits >> row * 3 + col & 1).map((col) => ["left", "middle", "right"][col]).join(", ") || "none").map((t, i) => `row ${i + 1}: ${t}`).join("; ");

  function row(charge, page, i, mark) {
    const { when, say, margin } = charge.tables[page][i], ch = charge.changed, inked = ch.page === page && ch.line === i ? ch.spot : -1;
    const fig = (n, k) => (k === inked ? `${ink(n)}${sr(`${n}, written by hand`)}` : `<span>${n}</span>`);
    const value = page === "tape" ? `${holes(say[0], inked)}${sr(`${RULES.count(say[0])} holes; ${places(say[0])}${inked < 0 ? "" : `; the hole at row ${(inked / 3 | 0) + 1}, ${["left", "middle", "right"][inked % 3]}, is drawn by hand`}`)}`
      : page === "flags" ? say.map((n, k) => `<span class="fl">${arm(n)}${fig(n, k)}</span>`).join("") : say.map(fig).join(`<i>,</i> `);
    const sign = page === "tape" ? `<svg class="sign" viewBox="0 0 100 100" aria-hidden="true"><path d="${SCENE.SIGN[when]}"/></svg>` : page === "flags" ? `<i class="lens ${when}"></i>` : "";
    const on = mark && mark.page === page && mark.line === i;
    return `<li><button type="button" class="row${on ? " marked" : ""}" data-key="row-${i}" aria-pressed="${!!on}" title="Mark this line"><span class="n">${i + 1}</span><span class="w">${sign}${when}</span><span class="v ${page}">${value}</span><span class="m">${sr("margin ")}${margin}</span></button></li>`;
  }
  /* A page: 0 is the first one, the others follow the bays in use. */
  function page(charge, n, mark) {
    if (!n) return `<h2>Before you touch it</h2>
      <ol class="rules"><li>The case has one clock and bays to make safe. A bay is safe when its lamp is green.</li>
      <li>There is a page for each bay, and each page has a table. The sides of the case say which line is yours.</li>
      <li>Do what the line asks, then press the bay’s own key. The bay judges only then.</li>
      <li>The figure in the margin is the number of the line and all its figures added up; for a pattern, its holes. The printer checks every line with it.</li>
      <li>Three errors spend the charge. It is a training charge: it holds paper.</li>
      <li>The red pencil is for a line that is not right. Click the line. The next pupil will thank you.</li></ol>
      <p class="note">${ink("BEST BINDER IN THE SCHOOL.")}${ink("I EVEN IMPROVED IT. – PELL")}${sr("In pencil: Best binder in the school. I even improved it. Pell")}</p>`;
    const m = charge.pages[n - 1], t = TEXT[m];
    return `<h2>${NAMES[m]}</h2><p>${t.body}</p>
      <div class="table"><p class="head"><span class="n"></span><span class="w">${t.head[0]}</span><span class="v">${t.head[1]}</span><span class="m">margin</span></p><ol>${[0, 1, 2, 3].map((i) => row(charge, m, i, mark)).join("")}</ol></div>
      <p class="note">${ink(t.note)}${sr(`In pencil: ${t.note.toLowerCase()}`)}</p>`;
  }
  const FACT = { cells: "Cells", serial: "Serial", lamp: "Lamp", stamp: "Stamp" };
  const fact = (charge, k) => String(charge.facts[k]);

  const time = (ms) => { const s = Math.ceil(ms / 1000); return `${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`; };
  function report(p) {
    const { charge, errors } = p, made = charge.pages.filter((m) => p.done[m]).length, all = made === charge.pages.length, found = RULES.found(p), { page: m, line } = charge.changed, r = charge.tables[m][line];
    const grade = all ? (found ? "Passed. You checked the page as well as the case." : "Passed, with a remark.") : found ? "Not passed, but the binder is right again." : "Not passed. Nobody hurt.";
    const change = m === "tape" ? `had ${RULES.count(r.say[0])} holes; the margin says ${r.margin - line - 1}` : `said ${r.say.join(", ")}; the margin adds up with ${r.right.join(", ")}`;
    const binder = found ? `Line ${line + 1} of ${NAMES[m]} ${change}. A former pupil had improved it. You marked it.` : p.mark ? `Line ${p.mark.line + 1} of ${NAMES[p.mark.page]} is as it was printed. Another line is not.` : "One line in it is not as it was printed. The next pupil gets it as it is.";
    return { all, found, made, rows: [["Charge", charge.facts.serial], ["Bays made safe", `${made} of ${charge.pages.length}`], ["Clock", p.calm ? "none" : p.left ? `${time(p.left)} left of ${time(p.total)}` : "ran out"], ["Errors", p.calm ? String(errors) : `${errors}${errors >= RULES.limit(p) ? ", one too many" : ` of ${RULES.limit(p)}`}`], ["Contents", all ? "kept inside" : "40 g of paper, on the floor"], ["Binder", binder]], grade, stamp: all && found ? "SAFE HANDS" : all ? "SAFE CASE" : "SPENT" };
  }
  function slipOfPaper(p, again) {
    const r = report(p);
    return `<h2>Wexcombe evening school of defusing</h2><p class="sub">Lesson 12 of 12, the last one. Instructor: Hester Vane</p><dl>${r.rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl><p class="grade">${r.grade}</p><div class="stamp${r.all ? "" : " bad"}">${plate(r.stamp, 1.5)}</div>
      <div class="do">${r.found ? "" : `<button type="button" data-key="look">Look for that line</button>`}<button type="button" data-key="again">Wind it up again</button></div>`;
  }

  /* The set-up case: two leaves, places from the straightened frame. */
  const HELP = { clock: ["CLOCK", "HOW LONG THE CHARGE", "WAITS FOR YOU"], bays: ["BAYS", "HOW MANY TO MAKE SAFE"], calm: ["CALM", "NO CLOCK AND", "NO LIMIT OF ERRORS"], strict: ["STRICT", "THE FIRST ERROR", "SPENDS THE CHARGE"], start: ["WIND UP", "A NEW CHARGE", "ON THE BENCH"] };
  const helpText = (k) => HELP[k].map((t) => `<span>${plate(t, 1.5)}</span>`).join("") + sr(HELP[k].join(" ").toLowerCase());
  const hard = (o) => (o.calm ? .06 : Math.min(1, .12 + (12 - o.minutes) * .05 + (o.bays - 3) * .1 + (o.strict ? .25 : 0)));
  function setup(o, help) {
    const step = (k, name, value, min, max) => `<div class="line ${k}"><span class="name">${plate(name)}</span><button type="button" data-key="${k}-less" data-help="${k}" aria-label="${name.toLowerCase()}, less"${value <= min || (k === "clock" && o.calm) ? ' aria-disabled="true"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 9H12V5L4 12L12 19V15H20Z"/></svg></button><output aria-label="${name.toLowerCase()}">${k === "clock" && o.calm ? plate("-:--") : plate(k === "clock" ? `${value}:00` : value)}${sr(k === "clock" ? (o.calm ? "none" : `${value} minutes`) : value)}</output><button type="button" data-key="${k}-more" data-help="${k}" aria-label="${name.toLowerCase()}, more"${value >= max || (k === "clock" && o.calm) ? ' aria-disabled="true"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9H12V5L20 12L12 19V15H4Z"/></svg></button><i class="led${help === k ? " on" : ""}" data-for="${k}"></i></div>`;
    const flip = (k, name) => `<div class="line ${k}"><span class="name">${plate(name)}</span><button type="button" class="flip" role="switch" data-key="${k}" data-help="${k}" aria-checked="${o[k]}" aria-label="${name.toLowerCase()}"><i></i></button><output>${plate(o[k] ? "ON" : "OFF")}</output><i class="led${help === k ? " on" : ""}" data-for="${k}"></i></div>`;
    const ticks = Array.from({ length: 11 }, (_, i) => { const a = (-52 + i * 10.4) * Math.PI / 180, x = Math.sin(a), y = -Math.cos(a); return `<path d="M${100 + x * 78} ${112 + y * 78}L${100 + x * 90} ${112 + y * 90}"/>`; }).join("");
    return `<div class="leaf one"><i class="grip top"></i><h2 class="title">${plate("SET-UP CASE")}${sr("Set-up case")}</h2>
      <div class="panel a">${step("clock", "CLOCK", o.minutes, 3, 12)}${step("bays", "BAYS", o.bays, 3, 5)}</div><div class="panel b">${flip("calm", "CALM")}${flip("strict", "STRICT")}</div>
      <i class="grille"></i><button type="button" class="start" data-key="start" data-help="start" aria-label="Wind up a new charge">${plate("WIND UP", 1.75)}</button><i class="grip low"></i></div>
      <div class="leaf two"><i class="peg"></i><div class="screen" role="status">${helpText(help)}</div>
      <i class="lock"></i><div class="meter" role="img" aria-label="How hard: ${Math.round(hard(o) * 10)} of 10"><svg viewBox="0 0 200 130" aria-hidden="true"><path class="glass" d="M18 32Q100 -8 182 32L190 70L160 122H40L10 70Z"/><g class="arc"><path stroke="#3f8f3c" d="M31.5 58A84 84 0 0 1 72 32.5"/><path stroke="#c9b53a" d="M72 32.5A84 84 0 0 1 128 32.5"/><path stroke="#c8402c" d="M128 32.5A84 84 0 0 1 168.5 58"/></g><g class="ticks">${ticks}</g><path class="hand" style="transform:rotate(${(-52 + hard(o) * 104).toFixed(1)}deg)" d="M100 114V34"/></svg><span class="tag">${plate("HOW HARD", 1.4)}</span></div></div>`;
  }
  return { page, report, slipOfPaper, setup, help: helpText, NAMES, ASKS, SIDE, FACT, fact, ink, plate, hard };
})();
