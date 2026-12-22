"use strict";
/* S2 — Jurassic Park (1993), SGI/IRIX desktop, per Researcher dossier
   (so-jurassic-park-1993.md, §S2, tags A/A-/C/I).
   Real: IRIX, 4Dwm, gr_osview, pings (probable). Invented for the film:
   the "System Security Interface" header, the `access` command and the
   magic-word messages — NOT IRIX. Fan recreations (jurassicsystems.com)
   inventing `help`, `ls`, `display`, `system` are NOT film-documented and
   are not presented as such here; help/clear/history/echo/exit below are
   local fake-os conveniences only. Magic-word sequence: source C (fan
   recreation), provisional. IP readings: A-/I, digits dubtoses. */

const output = document.getElementById("output");
const form = document.getElementById("promptForm");
const input = document.getElementById("cmd");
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
function pingBlock(host) {
  print(`${host.name} (${host.ip}): 56 data bytes`);
  print("5 packets transmitted, 5 packets received, 0% packet loss", "dim");
}

const commands = {
  // Film-observed order (A, 0:59:48 / A- DVD): `access secu…`
  // Response + magic word: C, fan recreation — provisional.
  access(args) {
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
  input.value = "";
  run(line);
});

const COMPLETIONS = [
  ...Object.keys(commands),
  "secu", "security", "main", "program", "network",
  ...HOSTS.flatMap((h) => [h.name, h.ip]),
];

input.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp") {
    e.preventDefault();
    if (!history.length) return;
    if (histIndex === history.length) draft = input.value;
    if (histIndex > 0) { histIndex--; input.value = history[histIndex]; }
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    if (histIndex < 0 || histIndex >= history.length) return;
    histIndex++;
    input.value = histIndex === history.length ? draft : history[histIndex];
  } else if (e.key === "Tab") {
    e.preventDefault();
    const value = input.value;
    const parts = value.split(/\s+/);
    const current = parts.pop();
    const matches = [...new Set(COMPLETIONS)].filter((c) => c.startsWith(current.toLowerCase()));
    if (matches.length === 1) {
      input.value = parts.length ? [...parts, matches[0]].join(" ") + " " : matches[0];
    } else if (matches.length > 1) {
      print(matches.join("  "), "dim");
      input.value = value;
    }
  } else if (e.key === "l" && e.ctrlKey) {
    e.preventDefault();
    output.replaceChildren();
  } else if (e.key === "c" && e.ctrlKey) {
    e.preventDefault();
    printHTML(`&gt; ${esc(input.value)}^C`);
    input.value = "";
  }
});

terminal.addEventListener("click", () => input.focus());

// gr_osview: simulated stacked bars (user blue, sys red, intr yellow,
// idle green — A). Values are local animation, not film data.
const barsHost = document.getElementById("osview-bars");
const rows = ["CPU 0 Usage", "CPU 1 Usage", "CPU 2 Usage", "CPU 3 Usage", "Real Memory Pages", "CPU Wait"];
const rowEls = rows.map((label) => {
  const row = document.createElement("div");
  row.className = "osview-row";
  const lab = document.createElement("span"); lab.className = "label"; lab.textContent = label;
  const seg = document.createElement("div"); seg.className = "segments";
  ["user", "sys", "intr", "idle"].forEach((kind) => {
    const s = document.createElement("span"); s.className = "seg-" + kind; seg.appendChild(s);
  });
  row.append(lab, seg);
  barsHost.appendChild(row);
  return seg.children;
});
const legend = document.createElement("p");
legend.className = "legend";
legend.textContent = "user · sys · intr · idle (simulated)";
barsHost.appendChild(legend);
setInterval(() => {
  for (const segs of rowEls) {
    const weights = [0.2 + Math.random() * 0.5, Math.random() * 0.3, Math.random() * 0.15, 1];
    const total = weights.reduce((a, b) => a + b, 0);
    weights.forEach((w, i) => { segs[i].style.width = ((w / total) * 100).toFixed(1) + "%"; });
  }
}, 600);

// Boot: header + Ready... (A, 0:59:48). Header/access are film inventions,
// not IRIX — see research.
print("Jurassic Park, System Security Interface");
print("Version 4.0.5, Alpha E");
print("Ready...");
input.value = "access secu"; // as caught mid-typing in the still (A)
input.focus();
