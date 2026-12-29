"use strict";
/* The desktop: windows, browser, postbox, editors, the prompt and the doors. The search engine is in web.js, LINNET and
   the rules of the visit in story.js. Nothing moves by itself: a frame is only asked for while LINNET is typing. */
(() => {
const { TABS, Lodestar, words, alike, hours } = window.WEB;
const { QUESTIONS, ORIGINS, INTRO, TOPICS, LETTERS, PEOPLE, ENDINGS, Visit } = window.STORY;
const $ = (id) => document.getElementById(id);
const narrow = matchMedia("(max-width: 900px)"), calm = matchMedia("(prefers-reduced-motion: reduce)"), finger = matchMedia("(pointer: coarse)");
const TYPE = 48;     // letters a second of LINNET. Provisional: no frame shows it typing
let visit = new Visit(), lodestar = new Lodestar();

/* h("button.link", { onclick }, "text", node): one element with its children. */
function h(what, props = {}, ...children) {
  const [tag, ...names] = what.split("."), element = document.createElement(tag);
  if (tag === "button") element.type = "button";
  element.className = names.join(" ");
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith("on") || key === "id" || key === "tabIndex") element[key] = value;
    else element.setAttribute(key, value);
  }
  element.append(...children.flat().filter((child) => child !== null && child !== undefined));
  return element;
}
function drawing(svg) {
  const box = document.createElement("div");
  box.innerHTML = svg;
  return box.firstChild;
}
const icon = (name) => drawing(`<svg aria-hidden="true"><use href="#i-${name}"/></svg>`);
const number = (n) => n.toLocaleString("en");

/* ---------- windows ---------- */
const PLACES = {   // desk, left, top, width, height: px of the design frames
  postbox: ["city", 455, 231, 700, 352, "Postbox"],
  reader: ["city", 13, 303, 659, 350, "Editor 1"],
  writer: ["city", 218, 175.5, 330, 237.5, "Editor 2"],
  lodestar: ["city", 398, 17.5, 699, 592, "Lodestar"],
  doors: ["falls", 96, 144, 487, 281, "Doors"],
  questions: ["falls", 181, 202, 487, 281, "Questions"],
  prompt: ["falls", 454, 253, 607, 329, "Prompt"],
  end: ["falls", 330, 196, 540, 300, "Door 4"],
};
const DOCK = { city: ["lodestar", "postbox", "reader", "writer"], falls: ["prompt", "questions", "doors", "end"] };
let desk = "city", order = [];

function place(id, x, y) {
  const [, , , wide, high] = PLACES[id], box = $("w-" + id);
  box.at = [Math.min(1120, Math.max(80 - wide, x)), Math.min(650, Math.max(14, y))];
  box.style.setProperty("--x", box.at[0]);
  box.style.setProperty("--y", box.at[1]);
  box.style.setProperty("--w", wide);
  box.style.setProperty("--h", high);
}

/* Brings a window to the front of its desk, open again if it was closed. */
function raise(id) {
  $("w-" + id).hidden = false;
  order = [...order.filter((other) => other !== id), id];
  arrange();
}
function shut(id) {
  $("w-" + id).hidden = true;
  arrange();
  $("dock-" + id).focus();
}
function frontOf(name) {
  return order.findLast((id) => PLACES[id][0] === name && !$("w-" + id).hidden);
}
function arrange() {
  const front = frontOf(desk), news = visit.letters.filter((id) => !visit.read.has(id)).length;
  order.forEach((id, i) => {
    $("w-" + id).style.zIndex = i + 1;
    $("w-" + id).classList.toggle("front", id === front);
  });
  for (const id of DOCK[desk]) {
    const button = $("dock-" + id);
    button.setAttribute("aria-pressed", id === front);
    button.hidden = id === "end" && !visit.ending;
    button.replaceChildren(PLACES[id][5], id === "postbox" && news ? h("b", {}, ` ${news} new`) : "");
  }
  $("next").replaceChildren(step(), h("kbd", {}, "F4"));
}
function go(name) {
  const changed = desk !== name || !$("dock").children.length;
  desk = name;
  for (const other of ["city", "falls"]) {
    $("desk-" + other).hidden = other !== name;
    $("tab-" + other).setAttribute("aria-selected", other === name);
  }
  if (changed) $("dock").replaceChildren(...DOCK[name].map((id) => h("button", { id: "dock-" + id, onclick: () => { raise(id); enter(id); sound.tick(300); } })));
  arrange();
  sound.water(name === "falls");
}

/* Puts the keyboard where the work of a window is. */
function enter(id) {
  const first = {
    lodestar: () => document.querySelector("#view .origin button") ?? $("search"),
    postbox: () => document.querySelector("#paper .act") ?? $("paper"),
    reader: () => $("w-reader").querySelector(".scroll"),
    writer: () => $("w-writer").querySelector(".scroll"),
    prompt: () => finger.matches ? $("log") : $("say-text"),   // on a phone the letters would cover the answers
    doors: () => document.querySelector("#doors button") ?? $("doors-text"),
    questions: () => document.querySelector("#questions button") ?? $("questions-text"),
    end: () => $("again"),
  }[id]();
  if (id === "postbox" && folder === "inbox") visit.read.add(letter);
  first.focus({ preventScroll: true });
  arrange();
}

function whole(id) {
  const on = $("w-" + id).classList.toggle("whole");
  $("w-" + id).querySelector(".wide")?.setAttribute("aria-pressed", on);
}
function drag(id, handle) {
  let from = null;
  handle.addEventListener("pointerdown", (e) => {
    const box = $("w-" + id);
    if (e.button || narrow.matches || e.target.closest(".wide, .shut") || box.classList.contains("whole")) return;
    from = [e.clientX, e.clientY, ...box.at];
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener("pointermove", (e) => {
    if (!from) return;
    const unit = $("stage").clientWidth / 1200;
    place(id, from[2] + (e.clientX - from[0]) / unit, from[3] + (e.clientY - from[1]) / unit);
  });
  for (const type of ["pointerup", "pointercancel"]) handle.addEventListener(type, () => { from = null; });
}
function build(id) {
  const [name, , , , , title] = PLACES[id], box = $("w-" + id), cap = box.querySelector(".cap"), slab = name === "falls";
  if (!cap.querySelector(".grip")) {
    const grip = h("button.grip", { title: "Move: drag, or arrow keys", "aria-label": `Move ${title} with the arrow keys` });
    grip.append(drawing(slab
      ? '<svg viewBox="0 0 30 8" aria-hidden="true"><circle cx="3" cy="4" r="1.7"/><circle cx="8" cy="4" r="1.7"/><circle cx="13" cy="4" r="1.7"/><path d="M21 1.5v5L17.5 4zM24 1.5v5L27.5 4z"/></svg>'
      : '<svg viewBox="0 0 38 12" aria-hidden="true"><path d="M3 3.5h8M3 6h8M3 8.5h8" stroke="currentColor"/></svg>'));
    cap.prepend(grip);
    if (!slab) cap.append(h("button.wide", { "aria-label": "Whole desk", "aria-pressed": "false" }), h("button.shut", { "aria-label": `Close ${title}` }));
  }
  if (!slab) {
    cap.querySelector(".wide").onclick = () => whole(id);
    cap.querySelector(".shut").onclick = () => shut(id);
  }
  cap.ondblclick = (e) => { if (!e.target.closest(".wide, .shut")) whole(id); };
  cap.querySelector(".grip").onkeydown = (e) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], far = e.shiftKey ? 48 : 12;
    if (!way) return;
    e.preventDefault();
    place(id, box.at[0] + way[0] * far, box.at[1] + way[1] * far);
  };
  for (const handle of [cap, box.querySelector(".ear"), box.querySelector(".foot")]) if (handle) drag(id, handle);
  const top = () => { if (frontOf(name) !== id) raise(id); };
  box.addEventListener("pointerdown", top);
  box.addEventListener("focusin", top);
}

/* ---------- the browser ---------- */
const LISTS = { favourites: "Favourites", history: "History of this tab", asked: "Everything people asked", all: "All pages", plus: "House and help" };
let tabs, tab;
const here = () => tabs[tab].stack[tabs[tab].at];
const pageOf = (id) => lodestar.pages.find((p) => p.id === id);

function open(entry) {
  const { stack, at } = tabs[tab];
  tabs[tab] = { stack: [...stack.slice(0, at + 1), entry], at: at + 1 };
  show();
}
function search(query, only = null) {
  if (!query.trim()) return open({ kind: only ?? "all" });
  const result = lodestar.ask(query, only), question = visit.which(result.query);
  if (question) {
    const first = !visit.seen.has(question.id);
    visit.seen.add(question.id);
    if (first && question.from === "own") tell(["Somebody has asked my question now. One time. Was that you?"]);
  }
  open({ kind: "search", result, question, only });
  sound.tick(520);
}
/* A kind of page: of the search on the screen, or all there is. Asks nothing again. */
function narrowTo(kind) {
  const entry = here(), typed = $("search").value.trim();
  if (entry.kind !== "search" || typed !== entry.result.query) return search(typed, kind);
  open({ ...entry, only: kind, result: { ...entry.result, pages: lodestar.look(typed, kind).pages } });
}
function lookUp(id) {
  go("city");
  raise("lodestar");
  search(QUESTIONS.find((q) => q.id === id).text);
  enter("lodestar");
}
function title(entry) {
  if (entry.kind === "home") return "lodestar.lode";
  if (entry.kind === "search") return entry.result.query;
  if (entry.kind === "page") return pageOf(entry.id).title;
  return LISTS[entry.kind] ?? entry.kind[0].toUpperCase() + entry.kind.slice(1);
}
function address(entry) {
  if (entry.kind === "home") return "lodestar search";
  if (entry.kind === "page") return `${pageOf(entry.id).site}/${entry.id}`;
  return "lodestar search: " + title(entry).toLowerCase();
}
const link = (page, text = page.title) => h("button.link", { onclick: () => open({ kind: "page", id: page.id }) }, text);
const asked = (entry) => h("li", {}, h("button.link", { onclick: () => search(entry.text) }, entry.text), h("span", {}, number(entry.count)));

function show() {
  const entry = here(), view = $("view"), inside = view.contains(document.activeElement);
  $("web").dataset.view = entry.kind;
  $("address").value = address(entry);
  $("back").disabled = !tabs[tab].at;
  $("forward").disabled = tabs[tab].at === tabs[tab].stack.length - 1;
  tabs.forEach((other, i) => {
    $("page-" + i).textContent = title(other.stack[other.at]);
    $("page-" + i).setAttribute("aria-selected", i === tab);
  });
  $("search").value = entry.kind === "search" ? entry.result.query : "";
  for (const button of $("kinds").children) button.setAttribute("aria-pressed", button.dataset.kind === (entry.only ?? entry.kind));
  $("only-asked").setAttribute("aria-pressed", (entry.only ?? entry.kind) === "asked");
  view.replaceChildren(...({ home: front, search: results, page }[entry.kind] ?? list)(entry));
  view.scrollTop = $("web").scrollTop = 0;
  arrange();
  if (inside || document.activeElement === document.body) (view.querySelector(".origin button") ?? view.querySelector("h2[tabindex]") ?? $("search")).focus({ preventScroll: true });
}

/* The front page: three columns over the picture. */
function front(entry) {
  const from = entry.from ?? 0, news = lodestar.pages.filter((p) => p.tabs.includes("news"));
  const item = (text, onclick) => h("li", {}, h("button", { onclick, title: text }, text));
  const goTo = (id) => item(pageOf(id).title, () => open({ kind: "page", id }));
  const turn = (way) => {
    entry.from = (from + way * 4 + 36) % 36;
    show();
    document.querySelectorAll(".turn button")[way < 0 ? 0 : 1].focus();
  };
  return [
    h("div.column", {}, h("h2", {}, "Popular Searches"), h("ul", {}, lodestar.popular(from).map((e) => item(e.text, () => search(e.text))))),
    h("div.column", {}, h("h2", {}, "Latest"), h("ul", {}, news.slice(0, 4).map((p) => goTo(p.id)))),
    h("div.column", {}, h("h2", {}, "Custom"), h("ul", {}, goTo("rules"), goTo("yes"), goTo("door4"), item("Letters", () => { raise("postbox"); enter("postbox"); }))),
    h("div.turn", {},
      h("button", { "aria-label": "Popular searches: the ones before", onclick: () => turn(-1) }, icon("back")),
      h("button", { "aria-label": "Popular searches: the next ones", onclick: () => turn(1) }, icon("on")),
      drawing('<svg class="seal" viewBox="0 0 37 37" aria-hidden="true"><circle cx="18.5" cy="18.5" r="16.5" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M18.5 4.5l2.4 11.6 11.6 2.4-11.6 2.4-2.4 11.6-2.4-11.6L4.5 18.5l11.6-2.4z"/></svg>')),
  ];
}

function results({ result, question, only }) {
  const { same, before, near, pages } = result, shares = hours(same.when, same.text.length), top = shares.indexOf(1);
  const often = { morning: "in the morning", day: "during the day", evening: "in the evening", night: "between two and five at night" }[same.when];
  const note = same.note ?? (often ? `Most of them ${often}.` : before ? "Only from this desk." : "Nobody asked this before you did. It is in the log now.");
  return [
    h("h2", { tabIndex: -1 }, `“${same.text}”`),
    h("div.count", {},
      h("div.many", {}, number(before), h("small", {}, before === 1 ? "time asked before now" : "times asked before now")),
      before && same.when !== "now"
        ? h("figure", { role: "img", "aria-label": `Asked most at ${top} hours` },
          h("div.bars", {}, shares.map((s, i) => h(i === top ? "i.top" : "i", { style: `height:${Math.round(s * 100)}%` }))),
          h("div.scale", {}, ["0 h", "6", "12", "18", "24"].map((t) => h("span", {}, t))))
        : null,
      h("p.note", {}, note)),
    question ? origin(question) : null,
    near.length ? h("h3", {}, "Close to it, in other words") : null,
    near.length ? h("ul.near", {}, near.map(({ entry }) => asked(entry))) : null,
    only === "asked" ? null : h("h3", {}, only ? `Pages in ${title({ kind: only }).toLowerCase()}` : "Pages"),
    only === "asked" ? null : pages.length ? hits(pages) : h("p", {}, "No page answers this."),
  ].filter(Boolean);
}
const plain = (text) => text.replace(/\[\[\w+\|(.*?)\]\]/g, "$1").replace(/^(.{110}\S*).+$/, "$1 …");
const hits = (pages) => h("ul.hits", {}, pages.map((p) => h("li", {}, h("span.site", {}, p.site), link(p), h("div", {}, plain(p.text.find((t) => !t.startsWith("{{")))))));

/* The three marks under a question of LINNET. They change in place, so the keyboard stays on them. */
function origin(question) {
  const box = h("fieldset.origin", {}, h("legend", {}, "LINNET asked you this. Where did it get it?")), more = h("button.on", { onclick: follow });
  const paint = () => {
    for (const button of box.querySelectorAll("[data-from]")) button.setAttribute("aria-pressed", visit.marks[question.id] === button.dataset.from);
    more.hidden = !visit.marks[question.id];
    more.textContent = visit.next.button;
  };
  const mark = (from) => { if (visit.mark(question.id, from)) { sound.tick(660); refresh(); paint(); } };
  box.append(...ORIGINS.map(([from, text]) => h("button", { "data-from": from, onclick: () => mark(from) }, text)), more);
  paint();
  return box;
}

const PICTURES = { city: "Towers at night, black and white", falls: "A waterfall over dark rocks, black and white", mountain: "A snow mountain over the water at dawn" };
function page({ id }) {
  const { site, title: name, text } = pageOf(id);
  return [h("article.page", {}, h("h2", { tabIndex: -1 }, name), h("p.site", {}, site), text.map((part) => {
    const picture = /^\{\{(\w+)\}\}$/.exec(part)?.[1];
    if (picture === "map") return drawing(MAP);
    if (picture) return h("img", { src: picture + ".webp", alt: PICTURES[picture] });
    return h("p", {}, part.split(/(\[\[\w+\|.*?\]\])/).map((bit) => {
      const to = /^\[\[(\w+)\|(.*)\]\]$/.exec(bit);
      return to ? link(pageOf(to[1]), to[2]) : bit;
    }));
  }))];
}
const MAP = `<svg class="map" viewBox="0 0 480 270" role="img" aria-label="Map of Sallow Point: the falls, the pool, and the station with doors 1, 2 and 3"><g fill="none" stroke="#35587a"><path d="M0 60C80 40 130 70 190 30S330 40 480 0M0 96C90 74 140 104 200 62S330 74 480 34M0 134c70-20 100 10 150-8M330 120c60-14 100-20 150-44M340 160c50-8 100-20 140-34M350 206c50 0 90-14 130-20M0 172c40-10 70 0 110-6M0 214c50-8 60 4 100 0"/></g>
  <path d="M262 0c-6 30 10 50 4 84l-14 0c4-34-10-54-4-84zM238 92c40-12 76 4 78 32s-34 40-62 34-52-52-16-66zM262 156c10 40-26 60-14 114h18c-8-46 26-70 12-116z" fill="#4f9db1"/><path d="M252 84h14v10h-14z" fill="#fff"/>
  <path d="M128 120h74v20h20v52h-94z" fill="#18304a" stroke="#eee" stroke-width="2"/><path d="M165 120v72M128 156h94" stroke="#eee"/><path d="M0 246c60-6 90-30 128-40" fill="none" stroke="#d8c9a8" stroke-width="2" stroke-dasharray="6 4"/>
  <path d="M124 166h8v14h-8zM218 164h8v14h-8zM174 116h14v8h-14z" fill="#ec8272"/>
  <text x="112" y="178">1</text><text x="230" y="176">2</text><text x="178" y="110">3</text><text x="276" y="72">The falls, 41 m</text><text x="136" y="178">hall</text><text x="171" y="178">turbines</text><text x="170" y="142">glass</text><text x="16" y="262">Works road, from Harrow Sound</text><text x="298" y="250">Door 4: not on the map</text></svg>`;

function list({ kind }) {
  const head = h("h2", { tabIndex: -1 }, title({ kind }));
  if (kind === "asked") return [head, h("ul.near", {}, lodestar.popular(0, 60).map(asked))];
  if (kind === "history") return [head, h("ul.near", {}, tabs[tab].stack.map((e, i) => h("li", {}, h("button.link", { onclick: () => { tabs[tab].at = i; show(); } }, title(e)))).toReversed())];
  return [head, hits(kind === "all" ? lodestar.pages : kind === "favourites" ? ["rules", "yes", "know", "linnet", "four"].map(pageOf) : lodestar.pages.filter((p) => p.tabs.includes(kind)))];
}

/* Own mark: a whole disc, a line through it, and a star at the end of the line. The letters are strokes. */
function drawMark() {
  const letters = "M172 126v35h20 M210.9 143.5a17.5 17.5 0 1 0 35 0a17.5 17.5 0 1 0-35 0z M264.8 126h10a17.5 17.5 0 0 1 0 35h-10z M311.7 126h22m-22 17.5h22m-22 17.5h22 M374.6 131c-5-7-22-7-22 4 0 12 23 6 23 18 0 11-19 11-24 2 M394.5 126h26m-13 0v35 M439.4 161l14-35 14 35 M486.3 161v-35h12a10 10 0 0 1 0 20h-12m12 0 12 15";
  $("logo").innerHTML = `<clipPath id="in"><circle cx="287" cy="143.5" r="116"/></clipPath>
    <g fill="#8fc4cf"><path d="M425 36l5 98 80 9.5-80 9.5-5 98-5-98-80-9.5 80-9.5z" opacity=".9"/><path d="M379 97.5l46 38 46-38-38 46 38 46-46-38-46 38 38-46z" opacity=".55"/></g>
    <circle cx="287" cy="143.5" r="116" fill="#026b8b"/><path d="M171 176h232" stroke="#8fc4cf" stroke-width="1.5" clip-path="url(#in)"/>
    <g fill="none" stroke-width="3.2" stroke-linejoin="round"><path d="${letters}" stroke="#026b8b"/><path d="${letters}" stroke="#fff" clip-path="url(#in)"/></g>`;
  const points = (n, far) => "M" + Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, r = far(a, i); return `${(8 + r * Math.sin(a)).toFixed(2)} ${(8 - r * Math.cos(a)).toFixed(2)}`; }).join("L") + "z";
  $("burr").setAttribute("d", points(24, (_, i) => i % 2 ? 6.2 : 7.9));
  $("gear").setAttribute("d", points(60, (a) => 6.5 + 1.4 * Math.cos(5 * a)) + "M8 5.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z");
}

/* ---------- the postbox ---------- */
let folder = "inbox", letter = "week";
function mail() {
  const wanted = $("mail-search").value.trim().toLowerCase(), all = (l) => `${PEOPLE[l.from]} ${l.subject} ${l.text.join(" ")}`.toLowerCase();
  const shown = visit.letters.filter((id) => all(LETTERS[id]).includes(wanted));
  for (const button of document.querySelectorAll("[data-folder]")) button.setAttribute("aria-pressed", button.dataset.folder === folder);
  $("letters").replaceChildren(...shown.map((id) => {
    const { from, subject, date } = LETTERS[id], choose = () => { read(id); document.querySelector(`[data-letter="${id}"]`).focus(); };
    return h(visit.read.has(id) ? "button.letter" : "button.letter.new", { "data-letter": id, "aria-pressed": folder === "inbox" && letter === id, onclick: choose }, h("b", {}, PEOPLE[from]), h("span", {}, subject), h("span", {}, date));
  }), shown.length ? "" : h("p", {}, "No letter says that."));
  $("paper").replaceChildren(...{ inbox: paper, report, sent }[folder]());
}
function read(id) {
  folder = "inbox"; letter = id;
  visit.read.add(id);
  mail(); arrange();
  $("paper").scrollTop = 0;
}
const fields = (rows) => h("dl", {}, rows.flatMap(([name, value]) => [h("dt", {}, name), h("dd", {}, value)]));
function paper() {
  const { from, subject, date, text } = LETTERS[letter];
  return [fields([["From:", PEOPLE[from]], ["Subject:", subject], ["Date:", date]]), ...text.map((part) => h("p", {}, part)), visit.ending ? "" : h("button.act", { onclick: follow }, visit.next.button)];
}
function report() {
  const ready = visit.talked && visit.marked === QUESTIONS.length, labels = Object.fromEntries(ORIGINS);
  return [
    h("button.act", { id: "send", "aria-disabled": !ready || visit.right, onclick: send }, icon("send"), visit.right ? "Sent" : "Send"),
    fields([["To:", "Orla Venn"], ["Cc:", "Tomas Reyk"], ["Subject:", "Report on LINNET"]]),
    h("p", {}, ready ? "These are its five questions, and where I think each one comes from." : "Every question needs a mark before this can be sent."),
    h("ul", {}, QUESTIONS.map((q, i) => h("li", {}, h("span", {}, `${i + 1}. ${i < visit.asked ? q.text : "Not asked yet"}`), h("em", {}, i < visit.asked ? labels[visit.marks[q.id]] ?? "not marked" : "")))),
  ];
}
function sent() {
  return [h("p", {}, visit.reports ? `Report on LINNET, sent ${visit.reports === 1 ? "once" : visit.reports + " times"} to Orla Venn.` : "Nothing sent yet.")];
}
function send() {
  if (!visit.report()) return speak(visit.right ? "The report is sent already." : "Every question needs a mark before the report can be sent.");
  sound.chime();
  read(visit.letters[visit.right ? 1 : 0]);
  refresh();
  enter("postbox");
}

/* ---------- the editors: the code of this page, as the browser holds it ---------- */
function programs() {
  const files = { APP_JS: { place, raise, drag, search, say, tick, prompt, decide }, WEB_JS: { words, alike, Lodestar, hours }, STORY_JS: { Visit } };
  let next = 1;
  return Object.fromEntries(Object.entries(files).map(([name, parts]) => {
    const start = next, text = [], places = {};
    for (const [part, code] of Object.entries(parts)) { places[part] = text.length; text.push(...code.toString().split("\n"), ""); }
    next += text.length;
    return [name, { start, text, places }];
  }));
}
function colour(text) {
  const parts = /(\/\/.*|\/\*.*)|("(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`|\/(?![*/ ])(?:[^/\\]|\\.)+\/[gimu]*)|\b(function|const|let|class|new|this|static|get|constructor)\b|\b(return|if|else|for|of|in|while|null|true|false)\b|([{}])|(\b\d[\d.]*\b)/g;
  const out = []; let last = 0;
  for (const m of text.matchAll(parts)) {
    out.push(text.slice(last, m.index), h("span." + ["c", "s", "k", "y", "b", "k"][m.slice(1).findIndex((v) => v !== undefined)], {}, m[0]));
    last = m.index + m[0].length;
  }
  return [...out, text.slice(last)];
}
function editor(id, file, part, open_) {
  const box = $("w-" + id), code = programs();
  let name, at = 0, column = 0, rows = [];
  const fold = h("button", { "aria-label": "Directories", onclick: () => side(!box.classList.contains("open")) }, "›");
  const label = h("div.file"), foot = h("div.place"), caret = h("i.caret"), tree = h("ul", { hidden: "" });
  const scroll = h("div.scroll", { tabIndex: 0, role: "textbox", "aria-readonly": "true", "aria-multiline": "true", "aria-label": "Code of this page" });
  const dir = h("button", { "aria-expanded": "false", onclick: () => { tree.hidden = !tree.hidden; dir.setAttribute("aria-expanded", !tree.hidden); } }, "Directories");
  const find = h("input", { placeholder: "Search", "aria-label": "Search in the code", autocomplete: "off" });
  const panel = h("div.side", {}, h("div.name", {}, "GLASSHOUSE"), h("div.tree", {}, icon("dir"), dir, tree), h("label.pill", {}, icon("glass"), find));
  const side = (on) => { box.classList.toggle("open", on); panel.hidden = !on; fold.setAttribute("aria-expanded", on); };
  const move = (row, col, see = true) => {
    rows[at]?.classList.remove("here");
    at = Math.min(rows.length - 1, Math.max(0, row));
    column = Math.min(code[name].text[at].length, Math.max(0, col));
    rows[at].classList.add("here");
    rows[at].append(caret);
    caret.style.left = `calc(41 * var(--u) + ${column}ch)`;
    foot.textContent = `line ${code[name].start + at}, column ${column + 1}`;
    if (see) rows[at].scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const load = (other, function_) => {
    if (name !== other) {
      name = other; at = 0;
      label.textContent = `${name.replace("_JS", "")}_${String(code[name].start).padStart(4, "0")}`;
      rows = code[name].text.map((text, i) => h("div.l", { "data-n": code[name].start + i }, colour(text)));
      scroll.replaceChildren(...rows);
    }
    move(code[name].places[function_], 0, false);
    scroll.scrollTop = rows[at].offsetTop;
    scroll.scrollLeft = 0;
  };
  const onward = () => {
    const parts = Object.entries(code).flatMap(([other, { places }]) => Object.entries(places).map(([function_, row]) => [other, function_, row]));
    const now = parts.findLastIndex(([other, , row]) => other === name && row <= at), [other, function_] = parts[(now + 1) % parts.length];
    load(other, function_);
  };
  tree.append(...Object.entries(code).flatMap(([other, { places }]) => Object.keys(places).map((function_) => h("li", {}, h("button", { onclick: () => load(other, function_) }, function_)))));
  scroll.onkeydown = (e) => {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], PageUp: [-12, 0], PageDown: [12, 0], Home: [0, -999], End: [0, 999] }[e.key];
    if (step) { e.preventDefault(); move(at + step[0], column + step[1]); }
  };
  scroll.onclick = (e) => {
    const row = rows.indexOf(e.target.closest(".l")); if (row < 0) return;
    const range = document.createRange(), long = code[name].text[row].length;
    range.selectNodeContents(rows[row]);
    const { left, width } = range.getBoundingClientRect();
    move(row, long ? Math.round((e.clientX - left) / (width / long)) : 0, false);
  };
  find.oninput = () => {
    const what = find.value.trim().toLowerCase(), hit = code[name].text.map((text) => !!what && text.toLowerCase().includes(what));
    rows.forEach((row, i) => row.classList.toggle("found", hit[i]));
    if (hit.includes(true)) move(hit.indexOf(true), 0);
  };
  box.replaceChildren(h("div.cap"), h("div.lip", {}, fold), panel, h("div.code", {}, label, scroll, foot, h("button.onward", { "aria-label": "Next function", onclick: () => onward() }, "→")));
  side(open_);
  load(file, part);
}

/* ---------- the prompt: LINNET at the other end ---------- */
let queue = [], budget = 0, frame = 0, last = 0, choices = [];

/* A line of coloured pieces: line("in", ["g", "reader$ "], ["", "text"]). */
function line(kind, ...parts) {
  const row = h("div.l", {}, parts.map(([name, text]) => h("span", { class: name }, text)));
  if (kind) row.classList.add(kind);
  $("lines").append(row);
  $("log").scrollTop = 1e6;
  return row;
}

/* LINNET says some lines, letter by letter, and then does something. */
function say(lines, then) {
  queue.push(...lines.map((text) => ({ text, at: 0 })), { then });
  if (calm.matches) finish();
  else wake();
}
function tick(seconds) {
  budget += seconds * TYPE;
  while (queue.length && budget >= 1) {
    const now = queue[0];
    if (now.then) { queue.shift(); now.then(); continue; }
    now.row ??= line("in", [now.text.endsWith("?") ? "q" : "y", ""]);
    const letters = Math.min(now.text.length - now.at, Math.ceil(budget));
    now.at += letters;
    budget -= letters;
    now.row.firstChild.textContent = now.text.slice(0, now.at);
    sound.letter();
    if (now.at === now.text.length) {
      queue.shift();
      budget -= 14;   // a short rest after each line
      speak(now.text);
    }
  }
  if (!queue.length) budget = 0;
  $("log").scrollTop = 1e6;
}
function finish() { while (queue.length) tick(10); }
function wake() {
  if (frame || window.GLASSHOUSE_HOLD) return;
  last = performance.now();
  const loop = (now) => {
    tick(Math.min(0.1, Math.max(0, now - last) / 1000));
    last = now;
    frame = queue.length ? requestAnimationFrame(loop) : 0;
  };
  frame = requestAnimationFrame(loop);
}
const tell = (lines) => { if (visit.talked) say(lines, offer); };

/* What can be answered now: numbered lines that can also be pressed. */
function withdraw() {
  const held = $("lines").contains(document.activeElement);
  for (const button of $("lines").querySelectorAll("button")) button.remove();
  choices = [];
  if (held) enter("prompt");
}
function offer() {
  withdraw();
  choices = visit.ending === "open" || !visit.name ? [] : visit.talked ? TOPICS.map((t) => t.ask) : QUESTIONS[visit.asked - 1].options;
  $("lines").append(...choices.map((text, i) => h("button", { onclick: () => prompt(text, i) }, h("i", {}, `${i + 1}) `), text)));
  $("say-text").placeholder = !visit.name ? "your name, then Enter" : choices.length ? `1 ${choices.length === 2 ? "or" : "to"} ${choices.length}, or your own words` : "";
  $("say-name").textContent = (visit.name || "reader").toLowerCase().replace(/\s/g, "_") + "$";
  $("log").scrollTop = 1e6;
}

/* Everything that the visitor types or presses comes through here. */
function prompt(text, choice = null) {
  if (queue.length) { finish(); if (!text) return; }
  if (choice === null && choices[text - 1] !== undefined) { choice = text - 1; text = choices[choice]; }
  if (!text) return;
  const order_ = /^(open|shut|keep)\b.*4$/i.exec(text), look = /^look\D*(\d)$/i.exec(text);
  $("say-text").value = "";
  withdraw();
  line("", ["g", $("say-name").textContent + " "], ["", text]);
  sound.tick(440);
  if (/^clear$/i.test(text)) { $("lines").replaceChildren(); offer(); }
  else if (/^help$/i.test(text)) { line("in", ["w", "#"], ["k", "type an answer, a number, or anything. Also: "], ["g", "look 1"], ["k", " to "], ["g", "look 5, open 4, shut 4, clear"]); offer(); }
  else if (look && look[1] >= 1 && look[1] <= visit.asked) { offer(); lookUp(QUESTIONS[look[1] - 1].id); }
  else if (order_) { offer(); decide(/open/i.test(order_[1]) ? "open" : "shut"); }
  else if (visit.ending === "open") { line("in", ["w", "#"], ["k", "the line is open. Nobody is on it"]); offer(); }
  else if (!visit.name) say([...visit.call(text), QUESTIONS[0].text], offer);
  else if (!visit.talked) {
    const reply = visit.answer(choice ?? text);
    say(visit.talked ? reply : [...reply, QUESTIONS[visit.asked - 1].text], offer);
  } else say(visit.talk(text, lodestar), offer);
  refresh();
}
function firstLines() {
  $("lines").replaceChildren();
  line("", ["w", "#! "], ["y", "/line/1"]);
  line("");
  line("", ["w", "#"], ["k", "From "], ["g", "./linnet to ./reader"], ["k", ", and nowhere else"]);
  line("");
  line("", ["k aside", "#type, or press a line"], ["b", "reader"], ["w", "=${"], ["b", "1"], ["w", ":-"], ["b", "guest"], ["w", "}"]);
  line("");
  line("rule", ["w", "#".repeat(48)]);
  line("", ["b", "linnet"], ["w", " {"]);
  for (const text of INTRO) line("in", [text.endsWith("?") ? "q" : "y", text]);
  offer();
}

/* ---------- the doors and the list of questions ---------- */
let asking = null;
function doors() {
  const text = (words_, kind = "div") => h(kind, {}, words_), rest = "         ";
  const pick = (mark, words_, onclick) => h("button", { onclick }, rest + mark, h("u", {}, words_));
  const rows = [
    text("....DOOR_1   FRONT          SHUT"), text("....DOOR_2   TURBINES       SHUT"), text("....DOOR_3   GLASS ROOM     SHUT"),
    text(rest + "THESE OPEN BY HAND, FROM THE INSIDE", "div.dim"),
    text(`....DOOR_4   OUTSIDE LINE   ${visit.ending === "open" ? "OPEN" : "SHUT"}`), text(rest + "\\/"),
  ];
  if (visit.ending) rows.push(text(rest + (visit.ending === "open" ? "....CANNOT BE CALLED BACK" : "....UNTIL FRIDAY, 18:00")));
  else if (!visit.right) rows.push(text(rest + "....WAITS FOR YOUR REPORT"));
  else if (asking) rows.push(
    text(rest + (asking === "open" ? "----OPEN IT? NOBODY CAN CALL IT BACK" : "----KEEP IT SHUT? LINNET ENDS ON FRIDAY")),
    pick("....", asking === "open" ? "YES, OPEN DOOR 4" : "YES, KEEP IT SHUT", () => end(asking)),
    pick("....", "NOT YET", () => { asking = null; doors(); enter("doors"); }));
  else rows.push(pick("----", "OPEN DOOR 4", () => decide("open")), pick("----", "KEEP IT SHUT", () => decide("shut")));
  $("doors").replaceChildren(...rows);
}
function questions() {
  const labels = Object.fromEntries(ORIGINS);
  $("questions").replaceChildren(...(visit.asked ? QUESTIONS.slice(0, visit.asked).flatMap((q, i) => [
    h("div", {}, `....${i + 1} ${q.text}`),
    h("button", { "aria-label": `Look up question ${i + 1}`, onclick: () => lookUp(q.id) }, "      ----", h("u", {}, "LOOK IT UP"), visit.marks[q.id] ? `   ${labels[visit.marks[q.id]].toUpperCase()}` : ""),
  ]) : [h("div", {}, "....NOTHING ASKED YET"), h("div", {}, "      \\/"), h("div.dim", {}, "      ANSWER LINNET IN THE PROMPT")]));
  $("gauge-questions").style.width = visit.marked * 20 + "%";
  $("gauge-doors").style.width = visit.ending ? "100%" : visit.right ? "80%" : visit.marked * 14 + "%";
}

/* Door 4 is only for a right report, and asks once more. */
function decide(how) {
  if (visit.ending) return speak("Door 4 has been decided.");
  if (!visit.right) {
    line("in", ["w", "#"], ["k", "door 4 waits for your report to Orla Venn"]);
    offer();
    return speak("Door 4 waits for your report to Orla Venn.");
  }
  asking = how;
  raise("doors");
  doors();
  enter("doors");
}
function end(how) {
  if (!visit.choose(how)) return;
  const heading = ENDINGS[how][0], text = ENDINGS[how][1].map((t) => t.replace("{name}", visit.name));
  asking = null;
  finish();
  if (how === "open") { line("", ["w", "}"]); line("", ["w", "#"], ["k", "door 4 open. "], ["g", "./linnet"], ["k", " is not on this line any more"]); }
  $("last").replaceChildren(h("h2", {}, heading), ...text.map((t) => h("p", {}, t)),
    h("button.act", { id: "again", onclick: again }, "Start again"),
    h("button.act.plain", { onclick: () => { $("w-end").hidden = true; raise("prompt"); enter("prompt"); } }, "Look around"));
  offer(); refresh();
  go("falls"); raise("end"); enter("end");
  speak([heading, ...text].join(" "));
  sound.door(how === "open");
}

/* ---------- the line under the desktop ---------- */
/* The next step may be on the screen already: then its button does it, or puts the keyboard there. */
const marking = () => desk === "city" && frontOf("city") === "lodestar" && visit.next.id && here().question?.id === visit.next.id;
const writing = () => desk === "city" && frontOf("city") === "postbox" && folder === "report" && visit.next.go === "report";
const step = () => marking() ? "Mark this one" : writing() ? "Send it" : visit.next.button;
function refresh() {
  $("next-text").textContent = visit.next.say;
  questions(); doors(); mail(); arrange();
}
function follow() {
  const { go: to, id } = visit.next;
  if (to === "again") again();
  if (to === "look" && marking()) { enter("lodestar"); document.querySelector(".origin").scrollIntoView({ block: "nearest" }); }
  else if (to === "look") lookUp(id);
  if (to === "talk") { go("falls"); raise("prompt"); enter("prompt"); }
  if (to === "door") { go("falls"); raise("doors"); enter("doors"); }
  if (to === "report" && writing()) send();
  else if (to === "report") { go("city"); raise("postbox"); folder = "report"; mail(); enter("postbox"); }
}
function speak(text) { $("voice").textContent = text; }
function start() {
  visit = new Visit(); lodestar = new Lodestar();
  tabs = [{ stack: [{ kind: "home" }], at: 0 }, { stack: [{ kind: "page", id: "rules" }], at: 0 }]; tab = 0;
  queue = []; budget = 0; asking = null; folder = "inbox"; letter = "week";
  order = Object.keys(PLACES);
  for (const [id, [, x, y]] of Object.entries(PLACES)) { $("w-" + id).hidden = id === "end"; $("w-" + id).classList.remove("whole"); place(id, x, y); }
  firstLines(); go("city"); show(); refresh();
  $("search").focus({ preventScroll: true });
}
const again = start;

/* ---------- sound: made here, off until asked for ---------- */
const sound = (() => {
  let audio = null, out = null, hiss = null, letters = 0;
  const tone = (freq, long, loud, type = "sine", when = 0, to = freq) => {
    if (!audio) return;
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + when;
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + long);
    g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g).connect(out); o.start(t); o.stop(t + long);
  };
  return {
    on(yes) {
      if (!yes) { audio?.close(); audio = hiss = null; return; }
      audio = new AudioContext(); out = audio.createGain(); out.gain.value = 0.5; out.connect(audio.destination);
      const noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate), data = noise.getChannelData(0), from = audio.createBufferSource(); let v = 0;
      for (let i = 0; i < data.length; i++) data[i] = v = v * 0.93 + (Math.random() * 2 - 1) * 0.12;
      hiss = audio.createGain(); hiss.gain.value = 0; from.buffer = noise; from.loop = true; from.connect(hiss).connect(out); from.start();
      this.water(desk === "falls");
    },
    water(yes) { hiss?.gain.setTargetAtTime(yes ? 0.16 : 0, audio.currentTime, 0.5); },
    tick: (freq) => tone(freq, 0.05, 0.12, "triangle"),
    letter() { if (letters++ % 3 === 0) tone(1500 + letters % 5 * 90, 0.02, 0.03); },
    chime() { tone(660, 0.5, 0.15); tone(990, 0.7, 0.12, "sine", 0.12); },
    door(yes) { tone(yes ? 90 : 70, 0.7, 0.5, "triangle", 0, 38); if (yes) [523, 659, 784, 1175].forEach((f, i) => tone(f, 1.6, 0.07, "sine", 0.5 + i * 0.16)); },
  };
})();

/* ---------- wiring ---------- */
drawMark();
for (const face of document.fonts) face.load().catch(() => {});   // the second desk is hidden at first, and its letters would come late
$("kinds").append(...TABS.map((kind) => h("button", { "data-kind": kind, onclick: () => narrowTo(kind) }, kind === "plus" ? "LS+" : kind.toUpperCase())));
editor("reader", "WEB_JS", "alike", true);
editor("writer", "APP_JS", "say", false);
Object.keys(PLACES).forEach(build);

const submit = (form, input, act) => { $(form).onsubmit = (e) => { e.preventDefault(); act($(input).value.trim()); }; };
submit("search-form", "search", (text) => search(text));
submit("address-form", "address", (text) => {
  const found = lodestar.pages.find((p) => text === `${p.site}/${p.id}` || text === p.site);
  if (found) open({ kind: "page", id: found.id });
  else if (/^lodestar(\.lode| search)?$/i.test(text)) open({ kind: "home" });
  else search(text.replace(/^lodestar search: /, ""));
});
submit("say-form", "say-text", (text) => prompt(text));
submit("doors-form", "doors-text", (text) => {
  const said = /^(open|shut|keep)\b.*4$/i.exec(text);
  $("doors-text").value = "";
  if (said) decide(/open/i.test(said[1]) ? "open" : "shut");
  else speak("Only door 4 takes orders: open 4, or shut 4.");
});
submit("questions-form", "questions-text", (text) => {
  $("questions-text").value = "";
  if (text >= 1 && text <= visit.asked) lookUp(QUESTIONS[text - 1].id);
  else speak("There is no question with that number yet.");
});
$("only-asked").onclick = () => narrowTo("asked");
$("front").onclick = () => open({ kind: "home" });
for (const [id, way] of [["back", -1], ["forward", 1]]) $(id).onclick = () => { tabs[tab].at += way; show(); if ($(id).disabled) $("search").focus({ preventScroll: true }); };
$("reload").onclick = () => { const entry = here(); if (entry.kind === "search") search(entry.result.query, entry.only); else show(); };
$("about").onclick = () => open({ kind: "page", id: "know" });
$("papers").onclick = () => { go("city"); raise("lodestar"); open({ kind: "plus" }); document.querySelector("#view h2").focus(); };
for (const button of document.querySelectorAll("[data-list]")) button.onclick = () => open({ kind: button.dataset.list });
for (const i of [0, 1]) $("page-" + i).onclick = () => { tab = i; show(); };
for (const button of document.querySelectorAll("[data-folder]")) button.onclick = () => { folder = button.dataset.folder; if (folder === "inbox") read(letter); else mail(); arrange(); };
$("get-mail").onclick = () => read(visit.letters.find((id) => !visit.read.has(id)) ?? visit.letters[0]);
$("mail-search").oninput = mail;
$("onward").onclick = () => read(visit.letters[(visit.letters.indexOf(letter) + 1) % visit.letters.length]);
$("next").onclick = follow;
for (const name of ["city", "falls"]) $("tab-" + name).onclick = () => go(name);
$("log").onclick = (e) => {
  if (queue.length) finish();
  else if (!e.target.closest("button") && !finger.matches && getSelection().isCollapsed) $("say-text").focus();
};
$("sound").onclick = () => { const on = $("sound").getAttribute("aria-pressed") !== "true"; $("sound").setAttribute("aria-pressed", on); sound.on(on); };
addEventListener("keydown", (e) => {
  const name = { F1: "city", F2: "falls" }[e.key], id = frontOf(desk);
  if (e.key === "F4" && !e.altKey && !e.ctrlKey && !e.repeat) { e.preventDefault(); follow(); }
  if (name) { e.preventDefault(); go(name); if (frontOf(name)) enter(frontOf(name)); }
  if (e.key === "Escape" && id && $("w-" + id).classList.contains("whole")) whole(id);
  if (e.repeat && e.key === "Enter" && e.target.closest("button")) e.preventDefault();   // a held Enter must not run through the steps
});
start();

/* For tests and captures, not part of the desktop. */
window.GLASSHOUSE = { get visit() { return visit; }, get lodestar() { return lodestar; }, get desk() { return desk; }, get typing() { return queue.length > 0; }, front: () => frontOf(desk), advance: tick, finish, refresh, go, raise, enter, search, lookUp, prompt, follow, end, read, open, whole, place };
})();
