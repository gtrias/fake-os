// fake-os reference catalog page. Fetches data.json (written by
// catalog/build.mjs) and renders the searchable, filterable list.
// All entry text is inserted with textContent; only http(s) URLs become links.
(() => {
  const q = document.getElementById("q");
  const fMedium = document.getElementById("f-medium");
  const fKind = document.getElementById("f-kind");
  const fDecade = document.getElementById("f-decade");
  const fSort = document.getElementById("f-sort");
  const reset = document.getElementById("reset");
  const count = document.getElementById("count");
  const results = document.getElementById("results");
  const empty = document.getElementById("empty");
  const scope = document.getElementById("scope");

  const KIND_LABELS = {
    os: "Operating system", interface: "Interface", computer: "Computer",
    ai: "AI", network: "Network", software: "Software",
  };

  const KIND_PLURALS = {
    os: "operating systems", interface: "interfaces", computer: "computers",
    ai: "AIs", network: "networks", software: "software",
  };

  const MEDIUM_LABELS = {
    film: "Film", tv: "TV", game: "Game", anime: "Anime", comic: "Comic",
    literature: "Literature", audio: "Audio", web: "Web",
  };
  // Catalog entries that correspond to one of the eleven interactive systems
  // of the archive. Explicit map keyed by "name|work"; no fuzzy matching.
  // Systems without a catalog entry are simply absent.
  const SYSTEMS = {
    "WOPR|WarGames": "../wopr/",
    "MU-TH-R 182|Alien": "../alien/",
    "The Matrix|The Matrix": "../matrix/",
    "Gibson|Hackers": "../hackers/",
    "LCARS|Star Trek: The Next Generation": "../star-trek/",
    "Samantha|Her": "../her/",
  };

  // Licence of each source wiki, read from the wiki's own copyright page on
  // 2026-12-28 (Wikipedia:Copyrights, Halopedia:Copyrights,
  // Destinypedia:Copyrights): page text is CC BY-SA 4.0 International; the
  // two fan wikis released older revisions under CC BY-SA 3.0 Unported.
  // When a new wiki appears in the data, read its copyright page and add it
  // here; do not assume the licence.
  const WIKI_LICENSES = {
    "en.wikipedia.org": { name: "Wikipedia", license: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
    "halopedia.org": { name: "Halopedia", license: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
    "destinypedia.com": { name: "Destinypedia", license: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
    "de.wikipedia.org": { name: "German Wikipedia", license: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
    "fr.wikipedia.org": { name: "French Wikipedia", license: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
    "es.wikipedia.org": { name: "Spanish Wikipedia", license: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
    "it.wikipedia.org": { name: "Italian Wikipedia", license: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
    "pt.wikipedia.org": { name: "Portuguese Wikipedia", license: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
    "sv.wikipedia.org": { name: "Swedish Wikipedia", license: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
    "cyberacme.wiki": { name: "CyberAcme", license: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
  };

  const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const isUrl = (s) => typeof s === "string" && /^https?:\/\//.test(s);

  function el(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function renderEntry(e) {
    const art = el("article", "entry");

    const top = el("div", "entry-top");
    top.append(el("h2", null, e.name), el("p", "badge kind", KIND_LABELS[e.kind] ?? e.kind));
    art.append(top);

    const meta = [`${e.work} (${e.year})`, MEDIUM_LABELS[e.medium] ?? e.medium];
    if (e.franchise && e.franchise !== e.work) meta.push(e.franchise);
    art.append(el("p", "meta", meta.join(" · ")));

    art.append(el("p", "desc", e.description));
    art.append(el("blockquote", "quote", e.quote));

    const links = el("p", "entry-links");
    const system = SYSTEMS[`${e.name}|${e.work}`];
    const parts = [];
    if (isUrl(e.source)) parts.push([e.source, "Source"]);
    if (isUrl(e.year_source) && e.year_source !== e.source) parts.push([e.year_source, "Year source"]);
    if (system) parts.push([system, "Interactive version"]);
    for (const [url, text] of parts) {
      const a = el("a", null, text + " →");
      a.href = url;
      links.append(a, " ");
    }
    if (links.childElementCount > 0) art.append(links);
    return art;
  }

  function render(list) {
    const frag = document.createDocumentFragment();
    for (const e of list) frag.append(renderEntry(e));
    results.replaceChildren(frag);
    empty.hidden = list.length > 0;
  }

  function writeUrl() {
    const p = new URLSearchParams();
    if (q.value.trim()) p.set("q", q.value.trim());
    if (fMedium.value) p.set("medium", fMedium.value);
    if (fKind.value) p.set("kind", fKind.value);
    if (fDecade.value) p.set("decade", fDecade.value);
    if (fSort.value !== "year") p.set("sort", fSort.value);
    const qs = p.toString();
    history.replaceState(null, "", qs ? "?" + qs : location.pathname);
  }

  function apply() {
    const query = norm(q.value.trim());
    const medium = fMedium.value;
    const kind = fKind.value;
    const decade = fDecade.value ? Number(fDecade.value) : 0;
    let list = entries.filter((e) =>
      (!medium || e.medium === medium) &&
      (!kind || e.kind === kind) &&
      (!decade || Math.floor(e.year / 10) * 10 === decade) &&
      (!query || e.search.includes(query)));

    const byName = (a, b) => a.name.localeCompare(b.name) || a.year - b.year || a.work.localeCompare(b.work);
    const sort = fSort.value;
    if (sort === "year") list.sort((a, b) => a.year - b.year || byName(a, b));
    else if (sort === "year-desc") list.sort((a, b) => b.year - a.year || byName(a, b));
    else if (sort === "name") list.sort(byName);
    else if (sort === "name-desc") list.sort((a, b) => byName(b, a));

    render(list);
    count.textContent = list.length === entries.length
      ? entries.length + " references"
      : list.length + " of " + entries.length + " references";
    writeUrl();
  }

  // Builds the attribution note from the source hosts present in the data.
  function renderLicense(list) {
    const hosts = new Set();
    for (const e of list) {
      for (const url of [e.source, e.year_source]) {
        if (!isUrl(url)) continue;
        try {
          hosts.add(new URL(url).hostname.replace(/^www\./, ""));
        } catch {
          continue;
        }
      }
    }
    const groups = new Map();
    for (const host of [...hosts].sort()) {
      const info = WIKI_LICENSES[host];
      if (!info) continue; // no verified licence entry for this host
      const g = groups.get(info.url) ?? { license: info.license, url: info.url, names: [] };
      g.names.push(info.name);
      groups.set(info.url, g);
    }
    for (const g of groups.values()) g.names.sort();
    if (groups.size === 0) return; // keep the static default paragraph
    const license = document.getElementById("license");
    license.replaceChildren("Quotes come from the linked sources. ");
    for (const g of groups.values()) {
      const names = g.names.length > 1
        ? g.names.slice(0, -1).join(", ") + " and " + g.names[g.names.length - 1]
        : g.names[0];
      const a = el("a", null, g.license);
      a.href = g.url;
      license.append(`Text from ${names} is available under the `, a, " licence. ");
    }
  }

  function fillOptions(select, labels, values) {
    for (const value of values) {
      if (!labels[value]) continue;
      select.append(new Option(labels[value], value));
    }
  }

  let entries = [];

  async function init() {
    let data;
    try {
      const res = await fetch("data.json");
      if (!res.ok) throw new Error("HTTP " + res.status);
      data = await res.json();
    } catch (err) {
      results.replaceChildren(el("p", "empty", "Could not load the catalog data: " + err.message));
      count.textContent = "";
      return;
    }

    entries = data.entries.map((e) => ({
      ...e,
      search: norm([e.name, e.work, e.franchise, e.description].join(" ")),
    }));

    fillOptions(fMedium, MEDIUM_LABELS, Object.keys(MEDIUM_LABELS));
    fillOptions(fKind, KIND_LABELS, Object.keys(KIND_LABELS));
    const decades = [...new Set(entries.map((e) => Math.floor(e.year / 10) * 10))].sort((a, b) => a - b);
    for (const d of decades) fDecade.append(new Option(d + "s", String(d)));

    const byKind = new Map();
    for (const e of entries) byKind.set(e.kind, (byKind.get(e.kind) ?? 0) + 1);
    const byFranchise = new Map();
    for (const e of entries) byFranchise.set(e.franchise, (byFranchise.get(e.franchise) ?? 0) + 1);
    const topFranchise = [...byFranchise].reduce((a, b) => (b[1] > a[1] ? b : a));
    const kindParts = [...byKind].sort((a, b) => b[1] - a[1])
      .map(([kind, n]) => `${n} ${KIND_PLURALS[kind] ?? kind}`);
    scope.textContent = `${entries.length} verified references: ${kindParts.join(", ")}. ` +
      `Most are computers and AIs; only ${byKind.get("os") ?? 0} are operating systems in the strict sense. ` +
      `The largest franchise is ${topFranchise[0]}, with ${topFranchise[1]} references.`;

    renderLicense(entries);

    const p = new URLSearchParams(location.search);
    q.value = p.get("q") ?? "";
    fMedium.value = p.get("medium") ?? "";
    fKind.value = p.get("kind") ?? "";
    fDecade.value = p.get("decade") ?? "";
    fSort.value = p.get("sort") ?? "year";
    if (!fSort.value) fSort.value = "year";

    q.addEventListener("input", apply);
    for (const f of [fMedium, fKind, fDecade, fSort]) f.addEventListener("change", apply);
    reset.addEventListener("click", () => {
      q.value = ""; fMedium.value = ""; fKind.value = ""; fDecade.value = ""; fSort.value = "year";
      apply();
      q.focus();
    });

    apply();
  }

  init();
})();