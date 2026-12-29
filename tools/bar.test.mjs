// Opens every tribute in headless Chrome at 1440 and 360 px and uses its bar: node tools/bar.test.mjs [slug …]
// Fails on a missing bar, a broken link, a control that the bar covers or pushes out, sideways scroll, or a console error.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { sleep, withChrome } from "./chrome.mjs";

const systems = readFileSync(join(import.meta.dirname, "..", "systems.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const wanted = process.argv.slice(2);
let failed = 0;
const ok = (pass, what, seen = "") => {
  if (pass) return;
  console.log(`FAIL ${what} ${JSON.stringify(seen)}`);
  failed++;
};

// What is wrong with the bar as it is now: parts outside the window or under something, page controls under it.
const LAYOUT = `(() => {
  const bar = document.querySelector(".site-bar"), wrong = [];
  const middle = (e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  for (const e of bar.querySelectorAll("a, strong, button, label")) {
    if (!e.checkVisibility()) continue;
    const r = e.getBoundingClientRect(), hit = document.elementFromPoint(...middle(e));
    if (r.left < 0 || r.right > innerWidth) wrong.push("outside: " + e.textContent);
    if (hit !== e && !e.contains(hit)) wrong.push("covered: " + e.textContent);
  }
  if (!bar.querySelector(":popover-open")) for (const e of document.querySelectorAll("button, a, input, select, label")) {
    if (!bar.contains(e) && e.checkVisibility() && bar.contains(document.elementFromPoint(...middle(e)))) wrong.push("under the bar: " + e.textContent);
  }
  return wrong;
})()`;

await withChrome(async ({ send, run, open, problems }) => {
  const key = async (name, modifiers = 0) => {
    const windowsVirtualKeyCode = { Enter: 13, Tab: 9, Escape: 27 }[name], text = name === "Enter" ? "\r" : undefined;
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: name, code: name, windowsVirtualKeyCode, modifiers, text });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code: name, windowsVirtualKeyCode, modifiers });
    await sleep(80);
  };
  const press = async (selector, touch) => {
    const [x, y] = await run(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    if (touch) {
      await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, button: "left", clickCount: 1, x, y });
    await sleep(120);
  };
  const arrived = async (path) => {
    for (let i = 0; i < 100; i++) {
      await sleep(50);
      if (await run(`location.pathname === ${JSON.stringify(path)} && document.readyState === "complete"`).catch(() => false)) return run(`!!document.querySelector("h1")`);
    }
    return false;
  };
  const isOpen = () => run(`!!document.querySelector(".site-bar :popover-open")`);

  for (const { slug, sheet } of systems.filter((s) => !wanted.length || wanted.includes(s.slug))) for (const width of [1440, 360]) {
    const at = `${slug} ${width} px:`, touch = width === 360, links = [["../", "/"], [`../docs/${sheet}.html`, `/docs/${sheet}.html`]];
    await send("Emulation.setDeviceMetricsOverride", { width, height: touch ? 740 : 900, deviceScaleFactor: 1, mobile: touch });
    await send("Emulation.setTouchEmulationEnabled", { enabled: touch });
    problems.length = 0;
    const load = async () => { await open(`/${slug}/`); await sleep(400); };
    await load();
    const seen = await run(`[...document.querySelectorAll(".site-bar a")].map((a) => a.getAttribute("href"))`);
    ok(String(seen) === String(links.map(([href]) => href)), `${at} links of the bar`, seen);
    const quiet = await run(`document.querySelector(".site-bar").matches(".quiet")`);
    let wrong = await run(LAYOUT);
    ok(!wrong.length, `${at} layout`, wrong);
    const wide = await run(`document.documentElement.scrollWidth`);
    ok(wide <= width, `${at} sideways scroll`, wide);
    if (quiet) {
      await press(".site-bar > button", touch);
      ok(await isOpen(), `${at} the button opens the links`);
      wrong = await run(LAYOUT);
      ok(!wrong.length, `${at} layout when open`, wrong);
      await key("Escape");
      ok(!await isOpen(), `${at} Esc closes the links`);
    }
    for (const [i, [href, path]] of links.entries()) {
      const link = `.site-bar a[href="${href}"]`;
      if (i) await load();
      if (quiet) await press(".site-bar > button", touch);
      await press(link, touch);
      ok(await arrived(path), `${at} ${touch ? "a tap" : "a click"} on ${href}`);
      await load();
      if (quiet) {
        // The bar comes first on the page: before the terminal that has the focus in s2, after nothing in the others.
        const back = await run(`document.activeElement !== document.body`) ? 8 : 0;
        for (let n = 0; n < 3 && !await run(`document.activeElement.matches(".site-bar > button")`); n++) await key("Tab", back);
        await key("Enter");
        for (let n = 0; n <= i; n++) await key("Tab");
      } else await run(`document.querySelector('${link}').focus()`);
      ok(await run(`document.activeElement === document.querySelector('${link}')`), `${at} the keyboard reaches ${href}`);
      await key("Enter");
      ok(await arrived(path), `${at} Enter on ${href}`);
    }
    const errors = problems.filter((p) => !p.startsWith("request to "));
    ok(!errors.length, `${at} console`, errors);
    console.log(`     ${at} done`);
  }
});
console.log(failed ? `${failed} failed` : "all passed");
process.exitCode = failed ? 1 : 0;
