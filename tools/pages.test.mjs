// Opens the pages in headless Chrome at 1440 and 360 px and uses them: node tools/pages.test.mjs
// Fails on a console error, a request to another host, sideways scroll, text under 4.5:1 or a broken control.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sleep, withChrome } from "./chrome.mjs";

const ROOT = join(import.meta.dirname, "..");
const systems = readFileSync(join(ROOT, "systems.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const total = JSON.parse(readFileSync(join(ROOT, "catalog/data.json"), "utf8")).count;
// One old sheet, one new, one long.
const PAGES = ["/", "/?view=grid", "/docs/s1-nedryland.html", "/docs/br2049-lapd.html", "/docs/cyberpunk-braindance.html", "/catalog/"];

// Lowest contrast of the visible text. A canvas turns any CSS colour into sRGB.
const CONTRAST = `(async () => {
  await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => 0)));
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return ctx.getImageData(0, 0, 1, 1).data; };
  const lum = ([r, g, b]) => [r, g, b].map((v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
  let low = [99, ""];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode());) {
    const e = n.parentElement;
    if (!n.data.trim() || /^(SCRIPT|STYLE|OPTION)$/.test(e.tagName) || !e.checkVisibility() || e.closest(".vh")) continue;
    let back = e;
    while (back && rgba(getComputedStyle(back).backgroundColor)[3] === 0) back = back.parentElement;
    const a = lum(rgba(getComputedStyle(e).color)), b = lum(rgba(back ? getComputedStyle(back).backgroundColor : "#fff"));
    const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    if (ratio < low[0]) low = [ratio, n.data.trim().slice(0, 40)];
  }
  return low;
})()`;

// Loads every image, also one that a script adds meanwhile. Returns those with no picture after 15 seconds.
// A Chrome that has just started sometimes cancels image requests by itself (ERR_ABORTED), so those are asked for again.
const MISSING_IMAGES = `(async () => {
  for (let start = Date.now(), again = start + 1000; ;) {
    const missing = [...document.images].filter((i) => { i.loading = "eager"; return !i.naturalWidth; });
    if (!missing.length || Date.now() > start + 15000) return missing.map((i) => i.currentSrc || i.outerHTML);
    if (Date.now() > again) {
      again += 1000;
      for (const i of missing) if (i.complete) i.src = i.src;
    }
    await new Promise((r) => setTimeout(r, 50));
  }
})()`;

let failed = 0;
const ok = (pass, what, seen = "") => {
  console.log(`${pass ? "ok  " : "FAIL"} ${what}${pass || seen === "" ? "" : ` (${JSON.stringify(seen)})`}`);
  if (!pass) failed++;
};

await withChrome(async ({ send, run, open, problems }) => {
  const size = (width) => send("Emulation.setDeviceMetricsOverride", { width, height: width < 600 ? 740 : 900, deviceScaleFactor: 1, mobile: width < 600 });
  const motion = (value) => send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value }] });
  const key = async (name, code = name, text) => {
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: name, code, windowsVirtualKeyCode: { Enter: 13, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Home: 36, End: 35 }[name] ?? 0, text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code });
    await sleep(60);
  };
  const click = async (selector) => {
    const p = await run(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, ...p });
    await sleep(120);
  };
  const type = async (text) => { await send("Input.insertText", { text }); await sleep(80); };
  const value = (selector) => run(`document.querySelector(${JSON.stringify(selector)})?.textContent ?? null`);
  const names = () => run(`[...document.querySelectorAll("#items .nm")].map((n) => n.textContent)`);
  const search = () => run("location.search");
  const selected = () => run(`document.querySelector("#items .sel")?.dataset.slug ?? null`);
  // A check after a navigation: asks until the value is right, as long as open() does, and then fails with what it saw last.
  // The page may be between two documents, so an error is only the answer of that moment.
  const comes = async (expression, right, what) => {
    let seen;
    for (let i = 0; i < 150; i++) {
      try {
        const now = await run(expression);
        if (right(now)) { ok(true, what); return true; }
        seen = JSON.stringify(now);
      } catch (e) { seen = e.message.split("\n")[0]; }
      await sleep(50);
    }
    ok(false, what, `never came, last seen: ${seen}`);
    return false;
  };

  for (const width of [1440, 360]) {
    await size(width);
    for (const path of PAGES) {
      const before = problems.length;
      await open(path);
      await run(`document.querySelectorAll("details").forEach((d) => { d.open = true; })`);
      const missing = await run(MISSING_IMAGES);
      const at = `${width} px ${path}: `;
      ok(problems.length === before, `${at}no console errors, no outside requests`, problems.slice(before));
      const over = await run("document.documentElement.scrollWidth - innerWidth");
      ok(over <= 0, `${at}no sideways scroll`, over);
      const [ratio, text] = await run(CONTRAST);
      ok(ratio >= 4.5, `${at}text contrast is at least 4.5:1, lowest ${ratio.toFixed(2)}`, text);
      ok(!missing.length, `${at}every image loads`, missing);
      ok(await run(`!!document.querySelector('.head a.by[href^="https://genar.me"]')`), `${at}the author mark is in the header`);
    }

    /* index */
    const at = `${width} px index: `;
    await open("/");
    ok((await names()).length === systems.length, `${at}every system is listed`);
    ok(await value(".tally b") === String(systems.length), `${at}the count comes from the data`);
    await key("/", "Slash", "/");
    await type("kitt");
    ok(String(await names()) === "KITT dashboard" && await search() === "?q=kitt", `${at}/ and a search find KITT`, await names());
    await run("history.replaceState(null, '', '/')");
    await open("/?medium=series&decade=1980");
    ok((await value(".path")) === "~/series/1980s $" && (await names()).length === systems.filter((s) => s.medium === "Series" && s.year >= 1980 && s.year < 1990).length, `${at}the address sets the filters and the path`, await value(".path"));
    ok(await run(`[...document.querySelectorAll('[name=decade]')].reduce((n, b) => n + +b.parentNode.querySelector("output").textContent, 0)`) === systems.filter((s) => s.medium === "Series").length, `${at}the counts of a group follow the other groups`);
    if (width === 360) {
      ok(!await run(`document.querySelector(".facets").checkVisibility()`), `${at}the filters are folded`);
      await click(".ftoggle");
    }
    await click("[name=medium][value=game]");
    ok((await search()).includes("medium=game,series"), `${at}a click on a facet goes to the address`, await search());
    if (width === 360) await click(".fdone");
    await click(".tools .clear");
    ok(await search() === "" && (await names()).length === systems.length, `${at}Clear shows everything`);
    await run(`{ const s = document.querySelector("#sort"); s.value = "name"; s.dispatchEvent(new Event("change", { bubbles: true })); }`);
    const sorted = await names();
    ok(await search() === "?sort=name" && String(sorted) === String([...sorted].sort((a, b) => a.localeCompare(b, "en", { numeric: true }))), `${at}sort by name`);
    if (width === 1440) {
      await click("[data-sort=year] button");
      await click("[data-sort=year] button");
      ok(await search() === "?sort=year-desc" && await run(`document.querySelector("[data-sort=year]").getAttribute("aria-sort")`) === "descending", `${at}a column header sorts and turns around`);
    }
    await open("/");
    await click('.seg [value="grid"]');
    ok(await search() === "?view=grid", `${at}the layout is in the address`);
    const columns = await run(`getComputedStyle(document.querySelector("#items")).gridTemplateColumns.split(" ").length`);
    const order = await run(`[...document.querySelectorAll("#items .r")].map((r) => r.dataset.slug)`);
    await run(`document.querySelector("#items .sel .nm").focus()`);
    await key("ArrowRight");
    ok(await selected() === order[1], `${at}arrow right selects the next card`, await selected());
    await key("ArrowDown");
    ok(await selected() === order[1 + columns], `${at}arrow down goes one row down`, await selected());
    await key("ArrowUp"); await key("ArrowLeft");
    ok(await selected() === order[0], `${at}arrows up and left come back`, await selected());
    await key("End");
    ok(await selected() === order.at(-1) && await run(`(() => { const r = document.querySelector("#items .sel").getBoundingClientRect(); return r.top >= document.querySelector(".tools").getBoundingClientRect().bottom && r.bottom <= innerHeight; })()`), `${at}End selects the last card, in view`);
    ok((await search()).endsWith(`sel=${order.at(-1)}`), `${at}the selection is in the address`);
    ok(await run(`document.querySelectorAll('#items a:not([tabindex="-1"])').length`) === 2, `${at}the grid is one tab stop and its Launch strip`);
    const [ratio, text] = await run(CONTRAST);
    ok(ratio >= 4.5, `${at}contrast with a selected card, lowest ${ratio.toFixed(2)}`, text);
    ok(await run(`document.querySelector(".pv").checkVisibility()`) === (width === 1440), `${at}the preview is ${width === 1440 ? "at the side" : "not there"}`);
    if (width === 1440) {
      const sel = systems.find((s) => s.slug === order.at(-1));
      ok(await value(".pv h2") === sel.system && await run(`document.querySelector(".pv .cta").pathname`) === `/${sel.slug}/`, `${at}the preview shows the selected system`);
      await click(`[data-slug="${order[2]}"] img`);
      ok(await selected() === order[2] && await run("location.pathname") === "/", `${at}a click selects`);
    } else await run(`document.activeElement.blur()`);
    await click(`[data-slug="${order[2]}"] img`);
    const sheet = `/docs/${systems.find((s) => s.slug === order[2]).sheet}.html`;
    const opened = await comes("location.pathname", (path) => path === sheet, `${at}${width === 1440 ? "a second click" : "a tap"} opens the sheet`);
    // The address changes before the page is there, and the script of the page sets the link.
    const linked = await comes(`document.readyState === "complete" ? document.querySelector("a.home").search : "page is " + document.readyState`,
      (query) => query.startsWith("?view=grid"), `${at}the sheet links back to the collection as it was`);
    if (!opened || !linked) await open(sheet); // so that the next checks still have their page

    /* sheet */
    await click(".legend button");
    ok(await run(`[...document.querySelectorAll(".ev")].filter((e) => !e.hidden).length`) === 1, `${width} px sheet: a grade shows only its lines`);
    await click(".legend button");
    ok(await run(`[...document.querySelectorAll(".ev")].every((e) => !e.hidden)`), `${width} px sheet: again shows them all`);

    /* catalog */
    const cat = `${width} px catalog: `;
    await open("/catalog/?medium=film&kind=ai&decade=1980&sort=name-desc&q=skynet");
    ok(String(await names()) === "Skynet" && await run(`document.querySelector("#sort").value`) === "name-desc", `${cat}an old address with filters works`, await names());
    await open("/catalog/?tribute=yes");
    ok(await run(`[...document.querySelectorAll("#items li")].every((l) => l.querySelector(".trib"))`) && (await names()).length === systems.filter((s) => s.catalog).length, `${cat}entries with a tribute link to it`);
    await open("/catalog/");
    ok((await names()).length === 40, `${cat}40 entries a page`);
    await click('.pages [rel="next"]');
    ok(await search() === "?page=2" && (await value(".pages .count")).startsWith("41–80"), `${cat}the next page`, await search());
    await run("history.back()");
    if (!await comes(`[location.search, document.querySelector(".pages .count").textContent]`, ([query, count]) => query === "" && count.startsWith("1–40"), `${cat}Back returns to the first page`)) await open("/catalog/");
    await run(`document.querySelector("#q").focus()`);
    await type("zzqxw");
    ok(await run(`document.querySelector(".none").checkVisibility()`), `${cat}a search with no result says so`);
  }

  await size(1440);
  const moving = `[...document.querySelectorAll("*")].filter((e) => { const s = getComputedStyle(e); return s.transitionDuration.split(", ").some((d) => d !== "0s") || s.animationName !== "none"; }).length`;
  await motion("no-preference"); await open("/");
  ok(await run(moving) > 0, "without the setting, hover has a transition");
  await motion("reduce");
  for (const path of PAGES) { await open(path); ok(await run(moving) === 0, `${path}: nothing moves with prefers-reduced-motion`); }

  await send("Emulation.setScriptExecutionDisabled", { value: true });
  for (const width of [1440, 360]) {
    await size(width);
    await open("/");
    ok((await names()).length === systems.length && !await run(`document.querySelector(".tools").checkVisibility()`), `${width} px without JavaScript: the index lists every system`);
    await open("/catalog/");
    ok((await names()).length === total && await run(`document.querySelectorAll("#items blockquote").length`) === total, `${width} px without JavaScript: the catalog has every entry`);
    ok(await run("document.documentElement.scrollWidth - innerWidth") <= 0, `${width} px without JavaScript: no sideways scroll`);
  }
  ok(problems.length === 0, "no console errors in the whole run", problems);
});
console.log(failed ? `${failed} failed` : "all passed");
process.exitCode = failed ? 1 : 0;
