// Takes the captures of the tributes: node tools/thumbs.mjs <slug> [slug …]   (or --all)
// Opens /<slug>/ in headless Chrome at 1280 px, runs the page script of the data line
// (thumbnail.run), waits thumbnail.wait ms (2500 if not given) and writes thumbs/<slug>.webp
// (480 × 288) and thumbs/<slug>-full.webp (1280 × 768). The site bar at the top of the tribute
// is left out. thumbnail.crop, [x, y, width], frames a part of the page, always in 5:3.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sleep, withChrome } from "./chrome.mjs";

const ROOT = join(import.meta.dirname, "..");
const systems = readFileSync(join(ROOT, "systems.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const wanted = process.argv.slice(2);
const list = wanted.includes("--all") ? systems : wanted.map((slug) => {
  const s = systems.find((x) => x.slug === slug);
  if (!s) throw new Error(`${slug}: no line in systems.jsonl`);
  return s;
});
if (!list.length) {
  console.error("usage: node tools/thumbs.mjs <slug> [slug …] | --all");
  process.exit(2);
}

// Bottom edge of the bar that holds the link back to the collection, if it is at the top.
const BAR = `(() => {
  let bar = null;
  for (let e = document.querySelector('a[href="../"]'); e && e !== document.body; e = e.parentElement) {
    const r = e.getBoundingClientRect();
    if (r.top < 8 && r.height < 90) bar = r;
  }
  return bar ? Math.ceil(bar.bottom) : 0;
})()`;

mkdirSync(join(ROOT, "thumbs"), { recursive: true });
await withChrome(async ({ send, run, open }) => {
  for (const { slug, thumbnail } of list) {
    const size = (height) => send("Emulation.setDeviceMetricsOverride", { width: 1280, height, deviceScaleFactor: 1, mobile: false });
    await size(768);
    await open(`/${slug}/`);
    await sleep(300);
    const top = await run(BAR);
    if (top) await size(768 + top);
    if (thumbnail.run) await run(`(async () => { ${thumbnail.run} })()`);
    await sleep(thumbnail.wait ?? 2500);
    const [x, y, width] = thumbnail.crop ?? [0, 0, 1280];
    const clip = { x, y: top + y + await run("scrollY"), width, height: width * 3 / 5 };
    for (const [name, to] of [[slug, 480], [`${slug}-full`, 1280]]) {
      const shot = await send("Page.captureScreenshot", { format: "webp", quality: 82, clip: { ...clip, scale: to / width } });
      writeFileSync(join(ROOT, "thumbs", `${name}.webp`), Buffer.from(shot.data, "base64"));
    }
    console.log(`thumbs/${slug}.webp  bar ${top} px`);
  }
});
