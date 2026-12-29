"use strict";
/* node electric-dreams-astral/capture.js <folder> [name …]   the screens at the size of the frames (state_*), and pages at other sizes (page_*)
   compare/compare.py puts the state_* files next to the frames. */
const fs = require("node:fs"), path = require("node:path");
const [out, ...only] = process.argv.slice(2);
const met = "T.called = true; ", STATES = {
  welcome: "", menu: met + "W.go('menu'); document.activeElement.blur()", route: "W.go('route')", tour: "W.go('tour')", atlas: "W.go('atlas')", window: "W.go('window')", window_out: "W.lights(); W.go('window')", ship: "W.go('window'); document.querySelector('[data-do=ship]').click()",
  call: "W.go('call'); document.getElementById('box').click()", talk: "W.go('call'); document.getElementById('box').click(); W.advance(2)", many: met + "for (const f of ['far','out','lamps','star']) T.found.add(f); W.go('call'); document.getElementById('box').click(); W.advance(2)",  guest: met + "T.find('lamps'); T.find('star'); T.find('out'); T.say('star'); W.lights(); W.go('window')", named: met + "T.find('star'); T.say('star'); W.lights(); W.go('window'); document.querySelector('[data-name]').click()",
  reply: met + "T.find('out'); T.said = ['bright']; W.go('call'); document.getElementById('box').click(); W.advance(2); document.querySelector('[data-say=out]').click()", help: met + "W.go('menu'); document.getElementById('k-help').click()", flown: met + "W.go('route'); W.sail(.7, true)", years: met + "W.go('atlas'); W.turn(2650)", stop: "W.go('tour'); document.querySelector('[data-spot=colours]').dispatchEvent(new MouseEvent('click', { bubbles: true }))", exits: "W.go('window'); document.querySelector('[data-do=exits]').click()",
  mag: met + "document.getElementById('mag').click(); W.go('window')", mag_talk: "document.getElementById('mag').click(); W.go('call'); document.getElementById('box').click(); W.advance(2)", mag_tour: "document.getElementById('mag').click(); W.go('tour'); document.querySelector('[data-spot=tallow]').dispatchEvent(new MouseEvent('click', { bubbles: true }))",
  end: "T.called = true; T.said = ['star']; T.name = 'Second Post'; T.close(); W.go('end')",
};
const SIZES = { d: [1440, 900], l: [1280, 720], p: [360, 740], t: [820, 1180] };
(async () => {
  const { withChrome } = await import("../tools/chrome.mjs"); fs.mkdirSync(out, { recursive: true });
  await withChrome(async ({ send, run, open, problems }) => {
    const shot = async (name, full) => fs.writeFileSync(path.join(out, name + ".png"), Buffer.from((await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: !!full })).data, "base64"));
    for (const [size, [w, h]] of Object.entries({ state: [1520, 910], ...SIZES })) for (const [name, code] of Object.entries(STATES)) {
      const id = size === "state" ? "state_" + name : `page_${size}_${name}`; if (only.length ? !only.includes(id) : size !== "state") continue;
      await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 900 }); await open("/electric-dreams-astral/");
      await run(`(async () => { await document.fonts.ready; const W = WANDERLARK, T = W.tour; W.hold(); ${code}; document.head.append(Object.assign(document.createElement("style"), { textContent: "*, *::before, *::after { animation: none !important; transition: none !important }" })); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); })()`);
      await shot(id, w < 900); const wide = await run("document.documentElement.scrollWidth - innerWidth"); if (wide > 0) console.log(id, "sideways", wide);
    }
    console.log("problems", problems);
  });
})();
