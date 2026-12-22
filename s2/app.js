"use strict";
/* S2 — Jurassic Park (1993), SGI/IRIX desktop, per Researcher dossier
   (so-jurassic-park-1993.md, §S2, tags A/A-/C/I).
   Real: IRIX, 4Dwm, gr_osview, pings (probable). Invented for the film:
   the "System Security Interface" header, the `access` command and the
   magic-word messages — NOT IRIX. Fan recreations (jurassicsystems.com)
   inventing `help`, `ls`, `display`, `system` are NOT film-documented and
   are not presented as such here; help/history/echo/clear/exit/research
   are local fake-os conveniences only. Magic-word sequence: source C
   (fan recreation), provisional. Ping IP readings: A-/I, digits dubtoses.
   Screen is a fixed 1280x1024 monitor, scaled to the viewport. */

const screen = document.getElementById("screen");
const output = document.getElementById("output");
const form = document.getElementById("promptForm");
const input = document.getElementById("cmd");
const typed = document.getElementById("typed");
const terminal = document.getElementById("terminal");

let history = [];
let histIndex = -1;
let draft = "";
let accessAttempts = 0;

// Hosts from the ping still (0:40:49, A in set; readings A-/I, dubtoses).
const HOSTS = [
  { name: "mail.sgi.com", ip: "192.117.2.25" },
  { name: "tour.sgi.com", ip: "192.117.14.23" },
  { name: "power.sgi.com", ip: "192.117.19.43" },
  { name: "video.sgi.com", ip: "192.117.21.17" },
];

function esc(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function print(text = "", cls = "") {
  const div = document.createElement("div");
  if (cls) div.className = cls;
  div.textContent = text;
  output.appendChild(div);
  terminal.scrollTop = terminal.scrollHeight;
}
function printHTML(html) {
  const div = document.createElement("div");
  div.innerHTML = html;
  output.appendChild(div);
  terminal.scrollTop = terminal.scrollHeight;
}
function renderTyped() { typed.textContent = input.value; }
function pingBlock(host) {
  print(`${host.name} (${host.ip}): 56 data bytes`);
  print("5 packets transmitted, 5 packets received, 0% packet loss", "dim");
}

const commands = {
  // Film-observed order (A, 0:59:48 / A- DVD): `access secu…`
  // Response + magic word: C, fan recreation — provisional.
  access() {
    accessAttempts++;
    print("access: PERMISSION DENIED.", "err");
    if (accessAttempts >= 3) {
      print("...and...");
      for (let i = 0; i < 28; i++) print("YOU DIDN'T SAY THE MAGIC WORD!");
      print("(provisional — source C, fan recreation; not seen in any still)", "dim");
    }
  },
  // Film-observed order (A, 0:40:49): `status network`.
  status(args) {
    if ((args[0] || "").toLowerCase() !== "network") {
      print("status: usage: status network", "err"); return;
    }
    HOSTS.forEach(pingBlock);
    print("Network Status Okay.");
  },
  ping(args) {
    const found = HOSTS.find((h) => args[0] === h.ip || args[0] === h.name);
    if (!found) { print(`ping: unknown host: ${args[0] || ""}`, "err"); return; }
    pingBlock(found);
  },
  // Local fake-os conveniences — NOT film-documented, NOT IRIX.
  help() {
    print("Film-observed (dossier):");
    print("  access secu…      Security access attempt (header/access invented for the film)");
    print("  status network    Network pings, ending Network Status Okay");
    print("  ping <host>       Ping one of the 192.117.* hosts above");
    print("Local conveniences (fake-os only, not in the film):");
    print("  help · history · echo <text> · clear · exit · research");
  },
  history() { history.forEach((h, i) => print(`  ${i + 1}  ${h}`)); },
  echo(args) { print(args.join(" ")); },
  clear() { output.replaceChildren(); },
  exit() {
    print("Connection closed. Reload the page to restart the terminal.");
    input.disabled = true;
  },
  research() {
    print("Provisional / still uncertain (dossier):");
    print("  • Magic-word sequence: source C (fan recreation), no frontal still — provisional.");
    print("  • Ping IP digits: readings A-/I, dubtoses; host names end in .sgi.com.");
    print("  • Terminal blue: #031640 (Sanglard) vs #082a84 (DVD) — copy varies.");
    print("  • 4Dwm dotted ground: A/I inference (IRIX 4, pre-Indigo Magic).");
    print("  • gr_osview shows 4 CPUs; a real Crimson had 1. Bars here are simulated.");
    print("  • No frontal capture of the magic-word screen; edition not fixed.");
    print("Real (dossier): IRIX, 4Dwm, gr_osview, fsn, hardware, likely pings.");
    print("Invented for the film: header, `access`, magic-word messages.");
  },
};

function run(line) {
  const trimmed = line.trim();
  printHTML(`&gt; ${esc(trimmed)}`);
  if (!trimmed) return;
  history.push(trimmed); histIndex = history.length;
  const [name, ...args] = trimmed.split(/\s+/);
  const cmd = commands[name.toLowerCase()];
  if (!cmd) { print(`Unknown command: ${name} — type 'help'`, "err"); return; }
  cmd(args);
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const line = input.value;
  input.value = ""; renderTyped();
  run(line);
});

const COMPLETIONS = [
  ...Object.keys(commands),
  "secu", "security", "main", "program", "network",
  ...HOSTS.flatMap((h) => [h.name, h.ip]),
];

input.addEventListener("input", renderTyped);
input.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp") {
    e.preventDefault();
    if (!history.length) return;
    if (histIndex === history.length) draft = input.value;
    if (histIndex > 0) { histIndex--; input.value = history[histIndex]; renderTyped(); }
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    if (histIndex < 0 || histIndex >= history.length) return;
    histIndex++;
    input.value = histIndex === history.length ? draft : history[histIndex];
    renderTyped();
  } else if (e.key === "Tab") {
    e.preventDefault();
    const value = input.value;
    const parts = value.split(/\s+/);
    const current = parts.pop();
    const matches = [...new Set(COMPLETIONS)].filter((c) => c.startsWith(current.toLowerCase()));
    if (matches.length === 1) {
      input.value = parts.length ? [...parts, matches[0]].join(" ") + " " : matches[0];
      renderTyped();
    } else if (matches.length > 1) {
      print(matches.join("  "), "dim");
      input.value = value; renderTyped();
    }
  } else if (e.key === "l" && e.ctrlKey) {
    e.preventDefault();
    output.replaceChildren();
  } else if (e.key === "c" && e.ctrlKey) {
    e.preventDefault();
    printHTML(`&gt; ${esc(input.value)}^C`);
    input.value = ""; renderTyped();
  }
});

// Hidden input keeps focus on the screen; typed text + block cursor
// render exactly after the prompt, as in the stills.
terminal.addEventListener("click", () => input.focus());
screen.addEventListener("click", () => input.focus());

// Red arrow pointer (A, 0:59:48), follows the mouse inside the screen.
const pointer = document.getElementById("redPointer");
screen.addEventListener("mousemove", (e) => {
  const r = screen.getBoundingClientRect();
  const scale = r.width / 1280;
  pointer.style.left = ((e.clientX - r.left) / scale) + "px";
  pointer.style.top = ((e.clientY - r.top) / scale) + "px";
  pointer.style.display = "block";
});
screen.addEventListener("mouseleave", () => { pointer.style.display = "none"; });

// Scale the fixed 1280x1024 screen to the viewport, like a monitor.
function fit() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 1024);
  screen.style.transform = `scale(${s})`;
}
window.addEventListener("resize", fit);
fit();

// Desktop grain: random dark/medium-grey static, painted once on a canvas
// (no repeating pattern, as in the stills).
function paintNoise() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext && c.getContext("2d");
  if (!ctx) return;
  const img = ctx.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 70 + Math.random() * 80; // dark/medium grey, high contrast
    img.data[i] = v; img.data[i + 1] = v + 4; img.data[i + 2] = v + 10; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  screen.style.backgroundImage = `url(${c.toDataURL()}), linear-gradient(160deg, #6e757f, #5f6671 60%, #565e69)`;
}
paintNoise();

// gr_osview (A, 0:59:48): label + colour legend on ONE line, thick bar
// below, full window width. Values follow the still, with small jitter.
// Legend words for Real Memory / SysAct / Gfx are illegible in the still
// (provisional); CPU Wait legend is "io swap pio".
const ROWS = [
  { label: "CPU 0 Usage:", legend: [["lg-user", "user"], ["lg-sys", "sys"], ["lg-intr", "intr"], ["lg-idle", "idle"]],
    segs: [["seg-user", .86, .04], ["seg-sys", 0, 0], ["seg-intr", .07, .03], ["seg-idle", .07, .03]] },
  { label: "CPU 1 Usage:", legend: [["lg-user", "user"], ["lg-sys", "sys"], ["lg-intr", "intr"], ["lg-idle", "idle"]],
    segs: [["seg-user", .05, .02], ["seg-sys", .09, .03], ["seg-intr", 0, 0], ["seg-idle", .86, .03]] },
  { label: "CPU 2 Usage:", legend: [["lg-user", "user"], ["lg-sys", "sys"], ["lg-intr", "intr"], ["lg-idle", "idle"]],
    segs: [["seg-user", .04, .02], ["seg-sys", .08, .03], ["seg-intr", .01, .02], ["seg-idle", .87, .03]] },
  { label: "CPU 3 Usage:", legend: [["lg-user", "user"], ["lg-sys", "sys"], ["lg-intr", "intr"], ["lg-idle", "idle"]],
    segs: [["seg-user", .05, .02], ["seg-sys", .09, .03], ["seg-intr", 0, 0], ["seg-idle", .86, .03]] },
  { label: "Real Memory Pages:", legend: [["lg-cyan", "free"], ["lg-user", "used"], ["lg-idle", "idle"]],
    segs: [["seg-cyan", .18, .03], ["seg-user", .25, .03], ["seg-idle", .57, .03]] },
  { label: "CPU Wait:", legend: [["lg-user", "io"], ["lg-intr", "swap"], ["lg-idle", "pio"]],
    segs: [["seg-user", 0, 0], ["seg-intr", 0, 0], ["seg-idle", 0, 0]] },
  { label: "SysAct 0.2sec: syscall", legend: [["lg-user", "syscall"], ["lg-cyan", "intr"]],
    segs: [["seg-user", .62, .04], ["seg-cyan", .18, .04]] },
  { label: "Gfx 0.2sec: intr", legend: [["lg-intr", "intr"], ["lg-red", "swapbuf"]],
    segs: [["seg-cyan", .10, .02]] },
];
const barsHost = document.getElementById("osview-bars");
const rowSegs = ROWS.map((def) => {
  const row = document.createElement("div");
  row.className = "osview-row";
  const head = document.createElement("div");
  head.className = "row-head";
  const lab = document.createElement("span"); lab.textContent = def.label;
  head.appendChild(lab);
  def.legend.forEach(([cls, txt]) => {
    const s = document.createElement("span"); s.className = "lg " + cls; s.textContent = txt;
    head.appendChild(s);
  });
  const seg = document.createElement("div"); seg.className = "segments";
  def.segs.forEach(([cls]) => {
    const s = document.createElement("span"); s.className = cls; seg.appendChild(s);
  });
  row.append(head, seg);
  barsHost.appendChild(row);
  return seg.children;
});
function paintBars() {
  ROWS.forEach((def, i) => {
    const weights = def.segs.map(([, base, jitter]) => Math.max(0, base + (Math.random() * 2 - 1) * jitter));
    if (i <= 4) { // CPU + Real Memory fill the whole bar, as in the still
      const total = weights.reduce((a, b) => a + b, 0) || 1;
      weights.forEach((w, j) => { rowSegs[i][j].style.width = ((w / total) * 100).toFixed(1) + "%"; });
    } else { // CPU Wait empty; SysAct / Gfx leave the rest of the track empty
      weights.forEach((w, j) => { rowSegs[i][j].style.width = (w * 100).toFixed(1) + "%"; });
    }
  });
}
paintBars();
setInterval(paintBars, 600);

// Boot: header + Ready... (A, 0:59:48). Header/access are film inventions,
// not IRIX — see research.
print("Jurassic Park, System Security Interface");
print("Version 4.0.5, Alpha E");
print("Ready...");
input.value = "access secu"; // as caught mid-typing in the still (A)
renderTyped();
input.focus();
