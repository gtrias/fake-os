// Renders index.html. One table holds every system; the grid is the same table with another layout.
import { count, decade, esc, facets, page, present, statusMark, statusName, mark, tools } from "./html.mjs";
import { lettering } from "./lettering.mjs";

const START = "kitt-dash"; // the system with the large capture at the top
const SORTS = [
  ["year", "Year, oldest"], ["year-desc", "Year, newest"], ["name", "System, A–Z"], ["name-desc", "System, Z–A"],
  ["work", "Work, A–Z"], ["work-desc", "Work, Z–A"], ["medium", "Medium"], ["medium-desc", "Medium, Z–A", true],
  ["kind", "Kind"], ["kind-desc", "Kind, Z–A", true], ["status", "Status"], ["status-desc", "Status, Z–A", true],
];
const COLUMNS = [["name", "System", "c-nm"], ["work", "Work", "c-wk"], ["year", "Year", "c-yr"], ["medium", "Medium", "c-md"], ["kind", "Kind", "c-kd"], ["status", "Status", "c-st"]];
const CRITERION = `<p>${mark("s")} <b>Verified</b>: the main palette and layout are sampled from frames.</p><p>${mark("p")} <b>Provisional</b>: own or inferred colours, type or design, or a homage to a protected design. The sheet says which.</p>`;

function row(s) {
  const td = (name, html) => `<td role="cell" class="${name}">${html}</td>`;
  return `<tr role="row" class="r" data-slug="${s.slug}" data-year="${s.year}" data-decade="${decade(s.year)}" data-medium="${s.medium.toLowerCase()}" data-kind="${s.kind.toLowerCase()}" data-status="${s.status}" data-find="${esc([s.slug, s.keywords ?? ""].join(" ").trim())}" data-about="${esc(s.description)}" data-alt="${esc(s.thumbnail.alt)}">` +
    td("c-img", `<img src="thumbs/${s.slug}.webp" width="480" height="288" alt="" loading="lazy">`) +
    td("c-nm", `<a class="nm" href="docs/${s.sheet}.html">${esc(s.system)}</a>${s.homage === s.system ? "" : `<span class="sub">${esc(s.homage)}</span>`}`) +
    td("c-wk", `<span class="w">${esc(s.work)}</span><span class="sub">${esc(s.creator)}</span>`) +
    td("c-yr", `<span class="y">${esc(s.years)}</span><span class="mm">, ${s.medium.toLowerCase()} <span class="ms">${statusMark(s.status)}${s.status}</span></span>`) +
    td("c-md", s.medium) + td("c-kd", s.kind) +
    td("c-st", `${statusMark(s.status)}${statusName(s.status)}`) +
    td("c-go", `<a class="btn go" href="${s.slug}/"><i class="tri" aria-hidden="true"></i><span class="lbl">Launch<span class="vh"> ${esc(s.system)}</span></span></a>`) + "</tr>";
}

export function renderIndex(systems, references) {
  const start = systems.find((s) => s.slug === START);
  if (!start) throw new Error(`tools/index.mjs: no system “${START}”`);
  const items = systems.map((s) => ({ medium: s.medium.toLowerCase(), decade: decade(s.year), kind: s.kind.toLowerCase(), status: s.status }));
  const label = Object.fromEntries(systems.flatMap((s) => [[s.medium.toLowerCase(), s.medium], [s.kind.toLowerCase(), s.kind]]));
  const groups = [
    { key: "medium", label: "Medium", options: present(items, "medium", (v) => label[v]) },
    { key: "decade", label: "Decade", options: present(items, "decade", (v) => `${v}s`) },
    { key: "kind", label: "Kind of system", options: present(items, "kind", (v) => label[v]) },
    { key: "status", label: "Status", options: [["verified", "Verified"], ["provisional", "Provisional"]] },
  ];
  const main = `<main id="main" tabindex="-1" data-list="index">
<div class="wrap ihead"><div>
<h1>${lettering("fiction-os")}</h1>
<p class="prose">Computers from films, series and games, rebuilt so you can use them in the browser. Launch one, or open its sheet to read what comes from a source and what is a guess.</p>
<p class="tally"><span><b>${count(systems.length)}</b> systems</span><a href="catalog/">${count(references)} references in the catalog</a></p></div>
<figure class="start"><a href="${start.slug}/" tabindex="-1" aria-hidden="true"><img src="thumbs/${start.slug}-full.webp" width="1280" height="768" alt="" decoding="sync"></a><figcaption><span><b>${esc(start.system)}</b>${esc(start.work)}, ${esc(start.years)}. <a href="docs/${start.sheet}.html">Read its sheet</a></span><a class="cta" href="${start.slug}/"><i class="tri" aria-hidden="true"></i>Launch<span class="vh"> ${esc(start.system)}</span></a></figcaption></figure></div>
${tools({ label: "Search by system, work, author or year", sorts: SORTS, layout: true, noun: "systems" })}
<div class="wrap cols">${facets(groups, items, `<div class="note">${CRITERION}</div>`)}
<div class="list"><table class="t" role="table"><caption class="vh">Systems</caption>
<thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col" class="c-img"><span class="vh">Capture</span></th>${COLUMNS.map(([key, name, cls]) => `<th role="columnheader" scope="col" class="${cls}" data-sort="${key}"><span>${name}</span></th>`).join("")}<th role="columnheader" scope="col" class="c-go"><span class="vh">Launch</span></th></tr></thead>
<tbody role="rowgroup" id="items">
${systems.map(row).join("\n")}
</tbody></table>
<div class="none" hidden><p>No system matches. It may be in the <a href="catalog/">reference catalog</a>.</p><button class="btn clear" type="button">Clear search and filters</button></div>
<div class="note under">${CRITERION}</div></div>
<aside class="pv" aria-label="Preview of the selected system" hidden></aside></div>
</main>`;
  return page({
    root: "", current: "Index", script: "list.js", main,
    title: "fiction-os, computers from fiction you can use",
    description: "Computers from films, series and games, rebuilt so you can use them in the browser.",
  });
}
