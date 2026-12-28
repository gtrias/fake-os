// Regenerates the reference catalog page data from the entries.
// Writes catalog/data.json (fetched by catalog/index.html) and keeps the
// catalog count in the home page index.html up to date. Deterministic:
// stable order, no timestamps. Fails (exit 1, no files written) when any
// entry is invalid. Unverified and duplicate entries are skipped, matching
// the references count of check.mjs.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { hash, key, load, loadVerified, ROOT } from "./lib.mjs";

const FIELDS = ["name", "kind", "work", "franchise", "year", "medium", "description", "source", "quote"];
const cmpText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const cmpEntry = (a, b) =>
  a.year - b.year || cmpText(a.name, b.name) || cmpText(a.work, b.work) ||
  cmpText(a.franchise, b.franchise) || cmpText(a.source, b.source);

const verified = loadVerified();
const seen = new Set();
const entries = [];
let invalid = 0;

for (const { at, e, problem } of load()) {
  if (problem) {
    invalid++;
    console.error(`${at} invalid: ${problem}`);
  } else if (seen.has(key(e))) {
    continue; // duplicate: check.mjs counts it once too
  } else if (!verified[hash(e)]) {
    continue; // unverified: not part of the references
  } else {
    seen.add(key(e));
    entries.push(e);
  }
}

if (invalid > 0) {
  console.error(`build aborted: ${invalid} invalid entries`);
  process.exit(1);
}

entries.sort(cmpEntry);

const rows = entries.map((e) => {
  const o = {};
  for (const f of FIELDS) o[f] = e[f];
  if (e.year_source) o.year_source = e.year_source;
  return JSON.stringify(o);
});
const data = `{"count":${entries.length},"entries":[\n${rows.join(",\n")}\n]}\n`;
writeFileSync(join(ROOT, "data.json"), data);

// Keep the home page count in sync: <span id="catalog-count">…</span>.
const indexPath = join(ROOT, "..", "index.html");
const html = readFileSync(indexPath, "utf8");
const marker = /(<span id="catalog-count">)[^<]*(<\/span>)/;
if (!marker.test(html)) {
  console.error("index.html: #catalog-count marker not found");
  process.exit(1);
}
writeFileSync(indexPath, html.replace(marker, `$1${entries.length}$2`));

console.log(`METRIC entries=${entries.length}`);