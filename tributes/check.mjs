#!/usr/bin/env node
// Counts the finished tributes of the "next 100" goal. Offline and deterministic.
// A line in manifest.jsonl is added only after the tribute was reviewed next to its
// reference frames; this script checks that the evidence behind each line exists.
// Fields: slug, system, work, year, sources (URLs), refs (frames), compare (side by side), reviewed (date).
import { readFileSync, existsSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// The eleven tributes built before this goal never count.
const EARLIER = new Set(["s1", "s2", "wopr", "alien", "tron", "blade-runner", "hackers", "matrix", "star-trek", "her", "minority-report"]);

const entries = readFileSync(join(root, "tributes/manifest.jsonl"), "utf8")
  .split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line));
const home = readFileSync(join(root, "index.html"), "utf8");
const slugs = new Set();
const systems = new Set();
let done = 0;
let invalid = 0;

// Why a test failed: "timeout", or the first line that names an error, else the first line of the error output.
function reason({ error, status, signal, stdout, stderr }) {
  if (error) return error.code === "ETIMEDOUT" ? "timeout" : error.message;
  const lines = `${stderr}\n${stdout}`.split("\n").map((line) => line.trim()).filter(Boolean);
  const line = lines.find((l) => /^(FAIL|\w*Error)\b/.test(l)) ?? stderr.split("\n").find((l) => l.trim())?.trim();
  return line ?? `no message, ${signal ?? `code ${status}`}`;
}

const isFile = (path) => existsSync(join(root, path)) && statSync(join(root, path)).size > 0;

for (const entry of entries) {
  const problems = [];
  const { slug = "", system = "", work = "", sources = [], refs = [], compare = [] } = entry;
  const key = `${system}|${work}`.toLowerCase();
  if (!/^[a-z0-9-]+$/.test(slug)) problems.push("bad slug");
  if (!system || !work) problems.push("no system or work");
  if (EARLIER.has(slug)) problems.push("built before the goal");
  if (slugs.has(slug) || systems.has(key)) problems.push("duplicate");
  slugs.add(slug);
  systems.add(key);
  if (!Number.isInteger(entry.year)) problems.push("no year");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.reviewed ?? "")) problems.push("not reviewed");
  if (sources.length === 0 || !sources.every((url) => /^https?:\/\//.test(url))) problems.push("no sources");
  if (refs.length === 0 || !refs.every(isFile)) problems.push("missing reference frames");
  if (compare.length === 0 || !compare.every(isFile)) problems.push("missing comparisons");
  for (const file of ["index.html", "app.js", "style.css", "test.js"]) {
    if (!isFile(`${slug}/${file}`)) problems.push(`missing ${file}`);
  }
  if (!home.includes(`${slug}/`)) problems.push("not linked from the home page");
  if (problems.length === 0) {
    const run = spawnSync(process.execPath, [`${slug}/test.js`], { cwd: root, timeout: 60_000, encoding: "utf8" });
    if (run.error || run.status !== 0) problems.push(`test fails: ${reason(run)}`);
  }
  if (problems.length) {
    invalid += 1;
    console.log(`INVALID ${slug || "(no slug)"}: ${problems.join(", ")}`);
  } else done += 1;
}

console.log(`METRIC tributes=${done}`);
console.log(`METRIC invalid=${invalid}`);
