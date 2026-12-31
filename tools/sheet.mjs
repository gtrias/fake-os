// Renders docs/<sheet>.html from the source in sheets/<sheet>.html and the data line.
import { esc, icon, mark, page, plain, plural, statusMark, statusName } from "./html.mjs";
import { lettering } from "./lettering.mjs";

const CREATOR = ["Director", "Direction", "Studio", "Created by", "Creator"];
const GRADES = [
  ["s", "Sourced", "Seen in a frame, or said by the people who made it."],
  ["i", "Inferred", "Not shown. The tribute fills the gap."],
  ["p", "Provisional", "A third-party source or a working value. A better source would change it."],
];

const norm = (s) => plain(s).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const lower = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-");

function one(html, pattern, what) {
  const m = pattern.exec(html);
  if (!m) throw new Error(`missing ${what}`);
  return m[1].trim();
}

/** Reads a sheet source. Throws when a part that the page needs is not there. */
export function parse(html) {
  const sections = [...html.matchAll(/<section>\s*<h2>([\s\S]*?)<\/h2>([\s\S]*?)<\/section>/g)].map(([, title, body]) => ({ title, body: body.trim() }));
  const take = (test, what) => {
    const at = sections.findIndex((s) => test.test(s.title));
    if (at < 0) throw new Error(`missing section “${what}”`);
    return sections.splice(at, 1)[0];
  };
  const facts = [...take(/^Sheet$/, "Sheet").body.matchAll(/<tr><th>(.*?)<\/th><td>([\s\S]*?)<\/td><\/tr>/g)].map(([, name, value]) => ({ name, value: value.trim() }));
  const labels = take(/^Real vs invented$/, "Real vs invented").body;
  const rows = [...labels.matchAll(/<tr><td>([\s\S]*?)<\/td><td class="lbl-cell">([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><\/tr>/g)]
    .map(([, element, label, note]) => ({ element, label: plain(label), note }));
  if (!facts.length || !rows.length) throw new Error("the Sheet table or the evidence table has no rows");
  if (rows.length !== (labels.match(/<tr><td/g) ?? []).length) throw new Error("an evidence row does not have the three cells element, label, note");
  const provisional = take(/^What is provisional/, "What is provisional and why");
  return {
    heading: plain(one(html, /<h1>([\s\S]*?)<\/h1>/, "h1")),
    subtitle: one(html, /<p class="subtitle">([\s\S]*?)<\/p>/, "subtitle"),
    facts, rows,
    legend: one(labels, /<p class="note">([\s\S]*?)<\/p>/, "the note with the labels"),
    provisional: { title: provisional.title, items: [...provisional.body.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1].trim()) },
    sources: take(/^Sources/, "Sources"),
    sections,
  };
}

/** A combined label, as B/I, counts as its weakest part. “—” is not graded. */
export function grade(label) {
  const parts = label.split("/").map((p) => p.trim());
  if (parts.some((p) => !["A", "A-", "B", "C", "I", "—"].includes(p))) throw new Error(`unknown evidence label “${label}”`);
  if (parts.includes("—")) return "n";
  if (parts.includes("I")) return "i";
  return parts.includes("C") ? "p" : "s";
}

export function render(system, source, { previous, next, position, total }) {
  const { homage, work, years } = system;
  const sheet = parse(source);
  const word = lower(homage);

  // Head: the part of the old title after the dash, unless it only repeats a name.
  const tail = sheet.heading.split(" — ")[1] ?? "";
  const line = tail && ![homage, system.system, work].some((n) => norm(n) === norm(tail)) ? tail[0].toUpperCase() + tail.slice(1) : "";

  // Evidence.
  const groups = { s: [], i: [], p: [], n: [] };
  for (const { element, label, note } of sheet.rows) {
    const g = grade(label);
    groups[g].push(`<li>${g === "n" ? "" : mark(g)}<p>${element}</p><p class="nt"><b>${esc(label)}</b>${note}</p></li>`);
  }
  const why = [];
  for (const item of sheet.provisional.items) (/^Not built\b/.test(item) ? groups.n : why).push(`<li>${/^Not built\b/.test(item) ? "" : mark("p")}<p class="full">${item}</p></li>`);
  const size = { s: groups.s.length, i: groups.i.length, p: groups.p.length + why.length };
  const shown = GRADES.filter(([g]) => size[g]);
  const evidence = `<p class="codes">${sheet.legend}</p>
<div class="legend" role="group" aria-label="Show one grade">${shown.map(([g, name, text]) => `<button type="button" value="${g}" aria-pressed="false"><span class="run" aria-hidden="true">${mark(g).repeat(size[g])}</span><span><strong>${name}</strong><span class="m">${size[g]}</span></span><span class="tx">${text}</span></button>`).join("")}</div>
${shown.map(([g, name]) => `<section class="ev" data-grade="${g}"><h3>${mark(g)}${name}</h3>${groups[g].length ? `<ul>${groups[g].join("\n")}</ul>` : ""}${g === "p" && why.length ? `<h4>${sheet.provisional.title}</h4><ul>${why.join("\n")}</ul>` : ""}</section>`).join("\n")}
${groups.n.length ? `<section class="ev ung" data-grade="n"><h3>Not built, or the tribute’s own</h3><ul>${groups.n.join("\n")}</ul></section>` : ""}`;

  // Data sheet: short facts at the side, long ones under Details.
  const creator = sheet.facts.find((f) => CREATOR.includes(f.name));
  const palette = sheet.facts.find((f) => f.name === "Palette");
  const colours = [...(palette?.value ?? "").matchAll(/style="background:([^"]+)" title="([^"]*)"/g)];
  const paletteNote = (palette?.value ?? "").replace(/<span class="swatches">[\s\S]*?<\/span>\s*<\/span>|<span class="swatches">(<span[^>]*><\/span>)*<\/span>/, "").replace(/<span class="note">[^<]*hover[^<]*<\/span>/, "").trim();
  const known = norm([work, years, system.system, homage, system.creator, sheet.heading, sheet.subtitle, `${work} (${years})`].join(" | "));
  const details = sheet.facts.filter((f) => f !== palette && !known.includes(norm(f.value)));
  if (paletteNote) details.push({ name: "Palette", value: paletteNote });

  const links = (sheet.sources.body.match(/href="https?:/g) ?? []).length;
  const fact = (name, value) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
  const box = [
    fact("Work", esc(work)),
    fact(/[–,]/.test(years) ? "Years" : "Year", esc(years)),
    fact(creator?.name === "Direction" ? "Director" : creator?.name ?? "Creator", esc(system.creator.replace(/ \(creator\)$/, ""))),
    fact("Medium", system.medium),
    fact("Kind", system.kind),
    fact("Status", `${statusMark(system.status)} ${statusName(system.status)}`),
    fact("Evidence", `<a href="#evidence">${shown.map(([g, name]) => `${size[g]} ${name.toLowerCase()}`).join(", ")}</a>`),
    links ? fact("Sources", `<a href="#sources">${plural(links, "link")}</a>`) : "",
    system.catalog ? fact("Catalog", `<a href="../catalog/?q=${encodeURIComponent(system.catalog.split("|")[0])}">${esc(system.catalog.split("|")[0])}</a>`) : "",
    colours.length ? fact("Palette", `<span class="pal" aria-hidden="true">${colours.map((c) => `<i style="background:${c[1]}"></i>`).join("")}</span><ul class="hexes">${colours.map((c) => `<li><b>${c[1]}</b> ${c[2]}</li>`).join("")}</ul>`) : "",
  ].join("\n");

  // Sections, in reading order.
  const [about, ...rest] = sheet.sections;
  if (!about) throw new Error("missing the section that says what the system is");
  const sections = [
    ["about", about.title, `<figure><img class="shot" src="../thumbs/${system.slug}-full.webp" width="1280" height="768" decoding="sync" alt="${esc(system.thumbnail.alt)}"><figcaption>Capture of the tribute.</figcaption></figure>\n${about.body}`],
    ["evidence", "Real vs invented", evidence],
    ...rest.map((s) => [lower(plain(s.title)), s.title, s.body]),
    ["details", "Details", `<dl class="defs">${details.map((f) => fact(f.name, f.value)).join("\n")}</dl>`],
    ["sources", sheet.sources.title, sheet.sources.body],
  ];

  const near = (s, rel, name) => `<a rel="${rel}" href="${s.sheet}.html"><img src="../thumbs/${s.slug}.webp" width="480" height="288" alt="" loading="lazy"><span><small>${name}, ${esc(s.years)}</small><b>${esc(s.system)}</b><small>${esc(s.work)}</small></span></a>`;
  const main = `<main id="main" tabindex="-1" data-sheet="${word}"><div class="wrap">
<nav class="trail" aria-label="Collection"><a class="home" href="../">${icon("back")}Collection</a><span class="pn">${previous ? `<a rel="prev" href="${previous.sheet}.html">${icon("previous")}<span class="vh">Previous: </span><span class="t">${esc(previous.system)}</span></a>` : ""}<span class="pos">${position} of ${total}</span>${next ? `<a rel="next" href="${next.sheet}.html"><span class="vh">Next: </span><span class="t">${esc(next.system)}</span>${icon("next")}</a>` : ""}</span></nav>
<div class="sheet"><header class="shead"><div><h1>${lettering(homage)}${line ? `<span class="line">${esc(line)}</span>` : ""}</h1><p class="of">${norm(system.system) === norm(homage) ? "" : `${esc(system.system)}, `}${esc(work)}, ${esc(years)}</p><p class="prose">${sheet.subtitle}</p></div>
<div class="act"><a class="cta" href="../${system.slug}/"><i class="tri" aria-hidden="true"></i>Launch tribute</a><small>Runs in the browser.</small></div></header>
<aside class="box" aria-labelledby="box"><h2 id="box">Data sheet</h2><dl>
${box}
</dl></aside>
<nav class="toc" aria-label="Sheet contents">${sections.map(([id, title], i) => `<a href="#${id}"><span class="m">${i + 1}</span>${title}</a>`).join("")}</nav>
<div class="secs">${sections.map(([id, title, body], i) => `<section id="${id}"><h2><span class="m" aria-hidden="true">${i + 1}</span>${title}</h2>\n${body}</section>`).join("\n\n")}</div></div>
<nav class="pair" aria-label="Previous and next system">${previous ? near(previous, "prev", "Previous") : "<span></span>"}${next ? near(next, "next", "Next") : ""}</nav>
<p><a class="btn home" href="../">${icon("back")}Back to the collection</a></p></div></main>`;

  return page({
    root: "../", current: null, script: "sheet.js", main,
    title: `${homage}: ${system.system}, ${work} (${years}) · fiction-os`,
    description: `${plain(sheet.subtitle)}. What is sourced, what is inferred and what is provisional.`,
  });
}
