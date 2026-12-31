// Renders catalog/index.html, with every reference in the HTML, and catalog/data.json.
import { count, decade, esc, facets, page, present, tools } from "./html.mjs";
import { lettering } from "./lettering.mjs";

const FIELDS = ["name", "kind", "work", "franchise", "year", "medium", "description", "source", "quote", "year_source"];
const MEDIUM = { film: "Film", tv: "Series", game: "Game", anime: "Anime", comic: "Comic", literature: "Literature", audio: "Audio", web: "Web" };
const KIND = { ai: "AI", computer: "Computer", software: "Software", network: "Network", os: "Operating system", interface: "Interface" };
const KINDS = { ai: "AIs", computer: "computers", software: "software", network: "networks", os: "operating systems", interface: "interfaces" };

// Licence of each source wiki, read from the wiki's own copyright page on 2026-12-28
// (Wikipedia:Copyrights, Halopedia:Copyrights, Destinypedia:Copyrights): page text is
// CC BY-SA 4.0 International. When a new wiki appears in the entries, read its copyright
// page and add it here; do not assume the licence.
const WIKIS = {
  "en.wikipedia.org": "Wikipedia", "de.wikipedia.org": "German Wikipedia", "fr.wikipedia.org": "French Wikipedia",
  "es.wikipedia.org": "Spanish Wikipedia", "it.wikipedia.org": "Italian Wikipedia", "pt.wikipedia.org": "Portuguese Wikipedia",
  "sv.wikipedia.org": "Swedish Wikipedia", "halopedia.org": "Halopedia", "destinypedia.com": "Destinypedia", "cyberacme.wiki": "CyberAcme",
};

const host = (url) => new URL(url).hostname.replace(/^www\./, "");
const and = (list) => (list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list.at(-1)}` : list[0]);

export function renderData(entries) {
  const rows = entries.map((e) => JSON.stringify(Object.fromEntries(FIELDS.filter((f) => e[f]).map((f) => [f, e[f]]))));
  return `{"count":${entries.length},"entries":[\n${rows.join(",\n")}\n]}\n`;
}

function entry(e, tribute) {
  const language = /^(de|es|fr|it|pt|sv)\.wikipedia\.org$/.exec(host(e.source))?.[1];
  const link = (url, text) => `<a href="${esc(url)}"><span class="vh">${text}</span>${host(url)} <span aria-hidden="true">↗</span></a>`;
  return `<li class="ref" data-year="${e.year}" data-decade="${decade(e.year)}" data-medium="${e.medium}" data-kind="${e.kind}" data-tribute="${tribute ? "yes" : "no"}"><span class="y">${e.year}</span><div><h3 class="nm">${esc(e.name)}</h3><p class="w">${esc(e.work)}</p><p class="tg">${KIND[e.kind]}, ${MEDIUM[e.medium].toLowerCase()}</p></div>` +
    `<div class="qt"><blockquote cite="${esc(e.source)}"${language ? ` lang="${language}"` : ""}>${esc(e.quote)}</blockquote><details><summary>Summary<span class="vh"> of ${esc(e.name)}</span></summary><p class="d">${esc(e.description)}${e.franchise === e.work ? "" : ` Franchise: ${esc(e.franchise)}.`}</p></details></div>` +
    `<div class="ln">${tribute ? `<a class="trib" href="../${tribute.slug}/"><img src="../thumbs/${tribute.slug}.webp" width="480" height="288" alt="" loading="lazy"><span>Launch tribute<br><b>${esc(tribute.homage)}</b></span></a>` : ""}${link(e.source, "Source: ")}` +
    `${e.year_source && e.year_source !== e.source ? `<a href="${esc(e.year_source)}">Source of the year <span aria-hidden="true">↗</span></a>` : ""}</div></li>`;
}

export function renderCatalog(entries, systems) {
  const tributes = new Map(systems.filter((s) => s.catalog).map((s) => [s.catalog, s]));
  const of = (e) => tributes.get(`${e.name}|${e.work}`);
  const items = entries.map((e) => ({ tribute: of(e) ? "yes" : "no", medium: e.medium, kind: e.kind, decade: decade(e.year) }));
  const used = (names, key) => Object.entries(names).filter(([v]) => items.some((i) => i[key] === v));
  const tally = (key) => [...Map.groupBy(entries, (e) => e[key])].map(([v, list]) => [v, list.length]).sort((a, b) => b[1] - a[1]);
  const [franchise, franchiseSize] = tally("franchise")[0];
  const hosts = new Set(entries.flatMap((e) => [e.source, e.year_source ?? e.source]).map(host));
  const wikis = Object.entries(WIKIS).filter(([h]) => hosts.has(h)).map(([, name]) => name).sort();
  const strict = entries.filter((e) => e.kind === "os").length;

  const main = `<main id="main" tabindex="-1" data-list="catalog">
<div class="wrap chead"><h1>${lettering("catalog")}</h1><div><p class="prose">${count(entries.length)} references to invented computer systems in fiction, each with a quote from its source: ${and(tally("kind").map(([k, n]) => `${count(n)} ${KINDS[k]}`))}.</p>
<p class="prose muted">Most are computers and AIs; only ${strict} are operating systems in the strict sense. The largest franchise is ${esc(franchise)}, with ${franchiseSize} references.</p></div></div>
${tools({
    label: "Search names, works, summaries and quotes", noun: "references",
    sorts: [["year", "Year, oldest"], ["year-desc", "Year, newest"], ["name", "Name, A–Z"], ["name-desc", "Name, Z–A"], ["work", "Work, A–Z"], ["work-desc", "Work, Z–A"]],
  })}
<div class="wrap cols">${facets([
    { key: "tribute", label: "Tribute", options: [["yes", "Has a tribute"]] },
    { key: "medium", label: "Medium", options: used(MEDIUM, "medium") },
    { key: "kind", label: "Kind", options: used(KIND, "kind") },
    { key: "decade", label: "Decade", options: present(items, "decade", (v) => `${v}s`) },
  ], items)}
<div class="list"><h2 class="vh">Entries</h2><ol class="refs" id="items" tabindex="-1">
${entries.map((e) => entry(e, of(e))).join("\n")}
</ol>
<div class="none" hidden><p>No entry matches the search and filters.</p><button class="btn clear" type="button">Clear search and filters</button></div>
<nav class="pages" aria-label="Pages" hidden></nav>
<p class="lic">Quotes come from the linked sources. Text from ${and(wikis)} is available under the <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> licence.</p></div></div>
</main>`;
  return page({
    root: "../", current: "Catalog", script: "list.js", main,
    title: "Reference catalog · fiction-os",
    description: `${count(entries.length)} references to invented computer systems in fiction, each with a quote from its source.`,
  });
}
