// Renders the static pages from the data. No dependencies.
//   node tools/build.mjs           writes index.html, docs/*.html, catalog/index.html, catalog/data.json
//   node tools/build.mjs --check   writes nothing; fails if a committed file differs from the data
// Sources: systems.jsonl (one system per line), sheets/*.html, thumbs/, catalog/entries/*.jsonl.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { references } from "../catalog/lib.mjs";
import { renderCatalog, renderData } from "./catalog.mjs";
import { renderIndex } from "./index.mjs";
import { render as renderSheet } from "./sheet.mjs";

const ROOT = join(import.meta.dirname, "..");
const MEDIA = ["Film", "Series", "Game"];
const problems = [];

function loadSystems(entries) {
  const systems = [];
  const seen = new Set();
  const catalog = new Set(entries.map((e) => `${e.name}|${e.work}`));
  readFileSync(join(ROOT, "systems.jsonl"), "utf8").split("\n").forEach((line, i) => {
    if (!line.trim()) return;
    const at = `systems.jsonl:${i + 1}`;
    let s;
    try { s = JSON.parse(line); } catch (e) { problems.push(`${at}: ${e.message}`); return; }
    const bad = (text) => problems.push(`${at} ${s.slug ?? ""}: ${text}`);
    const missing = ["slug", "system", "homage", "work", "years", "creator", "kind", "sheet", "description"].filter((f) => typeof s[f] !== "string" || !s[f].trim());
    if (missing.length) { bad(`missing ${missing.join(", ")}`); return; }
    if (!Number.isInteger(s.year)) bad("year must be a number");
    if (!MEDIA.includes(s.medium)) bad(`medium must be one of ${MEDIA.join(", ")}`);
    if (!["verified", "provisional"].includes(s.status)) bad("status must be verified or provisional");
    if (!s.thumbnail?.alt) bad("missing thumbnail.alt");
    if (seen.has(s.slug)) bad("this slug is already in the file");
    seen.add(s.slug);
    if (s.catalog && !catalog.has(s.catalog)) bad(`no catalog entry “${s.catalog}”`);
    for (const file of [`${s.slug}/index.html`, `sheets/${s.sheet}.html`, `thumbs/${s.slug}.webp`, `thumbs/${s.slug}-full.webp`]) {
      if (!existsSync(join(ROOT, file))) bad(`missing ${file}`);
    }
    const tribute = join(ROOT, s.slug, "index.html");
    if (existsSync(tribute) && !/<title>[^<]+ · fiction-os<\/title>/.test(readFileSync(tribute, "utf8"))) bad(`the title of ${s.slug}/index.html must end with “ · fiction-os”`);
    systems.push(s);
  });
  // The order of the collection: by year, then by name. The order of the lines does not matter.
  return systems.sort((a, b) => a.year - b.year || (a.system < b.system ? -1 : 1));
}

function stop() {
  for (const p of problems) console.error(p);
  console.error(`build stopped: ${problems.length} problem${problems.length === 1 ? "" : "s"}`);
  process.exit(1);
}

const entries = references();
const systems = loadSystems(entries);
if (problems.length) stop();

const files = new Map([
  ["index.html", renderIndex(systems, entries.length)],
  ["catalog/index.html", renderCatalog(entries, systems)],
  ["catalog/data.json", renderData(entries)],
]);
systems.forEach((s, i) => {
  try {
    files.set(`docs/${s.sheet}.html`, renderSheet(s, readFileSync(join(ROOT, `sheets/${s.sheet}.html`), "utf8"),
      { previous: systems[i - 1], next: systems[i + 1], position: i + 1, total: systems.length }));
  } catch (e) { problems.push(`sheets/${s.sheet}.html: ${e.message}`); }
});
for (const file of readdirSync(join(ROOT, "docs"))) {
  if (file.endsWith(".html") && !systems.some((s) => `${s.sheet}.html` === file)) problems.push(`docs/${file}: no line in systems.jsonl uses this sheet`);
}
if (problems.length) stop();

const read = (file) => (existsSync(join(ROOT, file)) ? readFileSync(join(ROOT, file), "utf8") : null);
const changed = [...files].filter(([file, text]) => read(file) !== text);
if (process.argv.includes("--check")) {
  for (const [file] of changed) console.error(`out of date: ${file}`);
  console.log(changed.length ? "run node tools/build.mjs and commit the result" : `ok: ${files.size} files match the data`);
  process.exitCode = changed.length ? 1 : 0;
} else {
  for (const [file, text] of changed) writeFileSync(join(ROOT, file), text);
  console.log(`${systems.length} systems, ${entries.length} references: ${changed.length} of ${files.size} files written`);
}
