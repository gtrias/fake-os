// Comparisons with the frames: node colossus/capture.mjs [name …]   (needs Chrome and refs/colossus/)
// Each picture in compare/ has the frame on top and the tribute under it, at the same size.
// The narrow page: node colossus/capture.mjs --narrow <out.png> [script]
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { sleep, withChrome } from "../tools/chrome.mjs";

const HERE = import.meta.dirname;
const words = (a, b = "") => `(S) => { S.sign = [${JSON.stringify(a)}, ${JSON.stringify(b)}]; }`;
// name: [frame, part of the frame (x, y, w, h), svg, part of the svg, size of the svg's box, state]
const SHOTS = {
  s1_room: ["s1_sign_room.png", [0, 0, 1021, 434], "room-svg", [0, 0, 1021, 434], `PENYAL.hold("room", ${words("LISTENING")})`],
  s1_sign: ["s1_sign_room.png", [270, 170, 330, 264], "room-svg", [270, 170, 330, 264], `PENYAL.hold("room", ${words("LISTENING")})`],
  s1_terminal: ["s1_terminal_text.png", [180, 0, 790, 434], "sta", [0, 0, 790, 434], `PENYAL.hold("station", ${words("YOU MAY", "ASK MORE WITH FEWER")}); document.querySelector("#sta-text").innerHTML = glass(["YOU MAY", "ASK MORE", "WITH A NUMBER"])`],
  s1_printer: ["s1_room_terminal.png", [650, 0, 335, 434], "sta", [0, 0, 790, 640], `PENYAL.hold("station", ${words("WAIT")}); document.querySelector("#sta-text").innerHTML = glass(["WAIT"])`],
  s2_map: ["s2_map_search_f088.png", [100, 0, 780, 434], "map-svg", [0, 0, 1560, 880], `PENYAL.hold("map", (S) => { S.tubes = BASE.concat(STATES[4][1]); })`],
  s3_room: ["s3_view_room.png", [0, 0, 1021, 434], "eye-svg", [0, 0, 1021, 434], `PENYAL.hold("eye"); PENYAL.eye.on = false; paintEye()`],
  s3_circle: ["s3_view_circle.png", [0, 0, 1021, 434], "eye-svg", [0, 0, 1021, 434], `PENYAL.hold("eye"); PENYAL.aim(515, 217, 214)`],
  s4_voice: ["s4_speaker.png", [0, 0, 1021, 434], "voice-svg", [0, 0, 1021, 434], `PENYAL.hold("voice")`],
  s5_lamps: ["s5_lamps.png", [270, 70, 440, 250], "lamps-svg", [0, 0, 440, 250], `PENYAL.hold("lamps", (S) => { S.phase = "tongue"; S.road = ROADS[0]; }); CAPS.forEach((c, i) => [0, 1].forEach((n) => $("cap-" + n + "-" + i).setAttribute("fill", HUE[c])))`],
};

const args = process.argv.slice(2);
await withChrome(async ({ send, run, open, problems }) => {
  const size = (width, height, scale = 1) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });
  if (args[0] === "--narrow") {
    await size(360, 740, 2);
    await open("/colossus/"); await sleep(1500);
    if (args[2]) { await run(args[2]); await sleep(1200); }
    console.log("page width", await run("document.documentElement.scrollWidth"), problems);
    return writeFileSync(args[1], Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  }
  for (const name of args.length ? args : Object.keys(SHOTS)) {
    const [file, [fx, fy, fw, fh], svg, [x, y, w, h], state] = SHOTS[name];
    await size(1280, 813);
    await open("/colossus/"); await sleep(400);
    await run(`(() => { ${state} })()`); await sleep(300);
    // Only the drawing, cut to the part of the frame.
    const W = fw < 500 ? 900 : 1021, H = Math.round(W * h / w), R = Math.round(W * fh / fw), tall = fh > fw;
    await run(`(() => {
      const art = document.getElementById("${svg}"); art.setAttribute("viewBox", "${x} ${y} ${w} ${h}");
      const box = document.createElement("div"); box.style.cssText = "position:absolute;inset:0;z-index:9;background:#777;display:flex;gap:8px;flex-direction:${tall ? "row" : "column"};font:14px sans-serif";
      box.innerHTML = '<div style="position:relative;overflow:hidden;width:${tall ? 500 : W}px;height:${tall ? 500 * fh / fw : R}px"><img src="../refs/colossus/${file}" style="position:absolute;transform-origin:0 0;transform:scale(${(tall ? 500 : W) / fw}) translate(${-fx}px,${-fy}px)"></div>';
      art.style.cssText = "width:${tall ? 720 : W}px;height:${tall ? Math.round(720 * h / w) : H}px;flex:none"; box.append(art);
      document.body.replaceChildren(box); document.body.style.cssText = "min-height:0;height:auto";
    })()`);
    await sleep(500);
    const clip = { x: 0, y: 0, width: tall ? 1228 : W, height: tall ? Math.max(500 * fh / fw, 720 * h / w) : R + 8 + H, scale: 1 };
    await size(Math.ceil(clip.width), Math.ceil(clip.height));
    await sleep(200);
    const shot = await send("Page.captureScreenshot", { format: "jpeg", quality: 86, clip });
    writeFileSync(join(HERE, "compare", `compare_${name}.jpg`), Buffer.from(shot.data, "base64"));
    console.log(name, problems.splice(0));
  }
});
