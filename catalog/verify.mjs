// Fetches each source and confirms the quote and the work's title are on the page.
// Usage: node catalog/verify.mjs [--all]   (--all rechecks everything from scratch)
import { writeFileSync } from "node:fs";
import { VERIFIED, has, hash, load, loadVerified } from "./lib.mjs";

const verified = process.argv.includes("--all") ? {} : loadVerified();
const todo = load().filter(({ e, problem }) => !problem && !verified[hash(e)]);
const bySource = Map.groupBy(todo, ({ e }) => e.source.split("#")[0]);

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const text = (html) =>
  html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<sup\b[^>]*class="[^"]*reference[\s\S]*?<\/sup>/gi, "")
    .replace(/<\/?(a|b|i|em|strong|span|u|small|sub|sup|cite|abbr)\b[^>]*>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&(\w+);/g, (m, n) => NAMED[n] ?? m);

async function check([url, items]) {
  let page;
  try {
    const res = await fetch(url, {
      headers: { "user-agent": "fake-os-catalog/1.0 (https://github.com/gtrias/fake-os; AI agent)" },
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    page = text(await res.text());
  } catch (err) {
    for (const { at, e } of items) console.log(`FAIL ${at} ${e.name}: ${err.message}`);
    return;
  }
  for (const { at, e } of items) {
    const why = !has(page, e.quote) ? "quote not on page" : !has(page, e.work) ? "work title not on page" : null;
    if (why) console.log(`FAIL ${at} ${e.name}: ${why}`);
    else verified[hash(e)] = new Date().toISOString().slice(0, 10);
  }
}

// Crawl-delay of the hosts that ask for one in robots.txt, in seconds: one request at a time, with a pause.
const DELAY = new Map([
  ["www.halopedia.org", 1], ["www.destinypedia.com", 1], ["cyberacme.wiki", 1],
  ["gmunk.com", 2], ["jorgeonline.me", 2], ["www.pushing-pixels.org", 10], ["www.starringthecomputer.com", 1], ["imsdb.com", 1], ["archive.org", 1],
]);
const queue = [...bySource].filter(([url]) => !DELAY.has(new URL(url).host));
const slow = [...bySource].filter(([url]) => DELAY.has(new URL(url).host));
await Promise.all([
  ...Array.from({ length: 4 }, async () => {
    while (queue.length) await check(queue.shift());
  }),
  ...[...DELAY].map(async ([host, seconds]) => {
    for (const item of slow.filter(([url]) => new URL(url).host === host)) {
      await check(item);
      await new Promise((r) => setTimeout(r, seconds * 1000 + 500));
    }
  }),
]);

const sorted = Object.fromEntries(Object.entries(verified).sort(([a], [b]) => (a < b ? -1 : 1)));
writeFileSync(VERIFIED, JSON.stringify(sorted, null, 1) + "\n");
console.log(`checked ${todo.length} entries, ${todo.filter(({ e }) => verified[hash(e)]).length} verified`);
