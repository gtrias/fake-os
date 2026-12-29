"use strict";
/* FURGA: rules and little world, without the page. app.js draws what is here.
   Everything moves with tick(seconds), so test.js can run hours in a moment.
   Machines, people, programs and texts are the tribute's own. The addresses
   belong to the ranges reserved for documentation (RFC 5737). */
const FURGA_CORE = (() => {
  const TOTAL = 761; // MB, in every frame

  /* Memory: the height in px of each block in the 1080-line stills is its cost in MB, and
     the sums of several stills agree (docs/hacknet-os.md). Seconds: measured on the recording. */
  const PROGRAMS = {
    latchkey: { port: 22, mem: 242, time: 8, note: "opens port 22, remote shell" },
    turnstile: { port: 21, mem: 190, time: 6, note: "opens port 21, file transfer" },
    pigeonhole: { port: 25, mem: 356, time: 11, note: "opens port 25, post" },
    ripple: { port: 80, mem: 208, time: 14, note: "opens port 80, web pages" },
    cellar: { port: 1433, mem: 350, time: 11, note: "opens port 1433, database" },
    sandglass: { port: 104, mem: 400, time: 24, note: "opens port 104, X-ray archive" },
    skeleton: { mem: 246, time: 6, note: "the last step: gets you in once enough ports are open" },
  };
  const OTHER = { shell: 40, guide: 500, notes: 349 };
  const SERVICES = { 21: "File transfer", 22: "Remote shell", 25: "Post office", 80: "Web pages", 104: "X-ray archive", 1433: "Database" };
  const PROXY = 30; // seconds of one shell, times the factor of the machine (official guide)
  const THEMES = {
    rust: "RAM, display over network, terminal",
    plum: "the same places, violet and sea green",
    honey: "the same places, amber",
    moss: "display over network, terminal, RAM",
    slate: "RAM, terminal over network, display",
    chalk: "RAM, display, terminal over network",
  };
  const HELP = [
    ["connect <address or name>", "reach a machine"],
    ["probe", "see its ports and defences"],
    ["<program> <port>", "open a port, for example latchkey 22"],
    ["analyze", "one pass over a firewall"],
    ["solve <answer>", "answer the firewall"],
    ["shell", "leave a shell on a machine that is yours"],
    ["overload", "send every shell against a proxy"],
    ["skeleton", "get in, once enough ports are open"],
    ["login <user> <password>", "get in with a name you found"],
    ["ls · cd <folder> · cd ..", "look around"],
    ["cat <file>", "read a file"],
    ["scp <file>", "copy a file to your machine"],
    ["rm <file or *>", "delete"],
    ["dc", "disconnect"],
    ["scan", "find machines next to this one"],
    ["exe · ps · kill <number>", "your programs, what runs, stop it"],
    ["mail · mail <number>", "messages"],
    ["notes · note <text>", "a sheet to keep in view"],
    ["theme <name>", "colours and places of the panels"],
    ["sound · save · clear · reset", "the rest"],
  ];

  const HOME = "198.51.100.12", BENCH = "192.0.2.7", BAKERY = "203.0.113.40", FREIGHT = "203.0.113.96";
  const PRINT = "192.0.2.180", VAULT = "192.0.2.201", PROVIDER = "198.51.100.1";
  const exe = (name) => `${name}.exe: ${PROGRAMS[name].note}.\n${PROGRAMS[name].mem} MB, about ${PROGRAMS[name].time} s.\nscp ${name}.exe takes it home.`;

  function world() {
    const node = (name, x, y, need, ports, links, fs, more) => ({
      name, x, y, need, ports: Object.fromEntries(ports.map((p) => [p, false])), links, known: false, admin: false, probed: false,
      fs: { home: {}, log: {}, bin: {}, sys: { "clock.sys": "tick\ntock" }, ...fs }, ...more,
    });
    return {
      [HOME]: node("attic", 11.6, 53, 9, [22], [BENCH], {
        bin: { "latchkey.exe": exe("latchkey"), "skeleton.exe": exe("skeleton") },
        home: { "about.txt": "This is the machine in the attic.\nIt was here when you moved in." },
      }, { known: true, admin: true }),
      [BENCH]: node("Practice Bench", 28.4, 38, 1, [22], [HOME], {
        home: {
          "welcome.txt": "A bench to practise on. Nothing here can break.\n\nold-list.txt is of no use to anyone: delete it.\nIn /bin there is a program you will need later.",
          "old-list.txt": "flour\nsalt\nstring\nflour again",
        },
        bin: { "turnstile.exe": exe("turnstile") },
      }),
      [BAKERY]: node("Quintana Bakery", 46, 70, 2, [21, 22, 80], [FREIGHT], {
        home: {
          "orders.txt": "Mon  40 round, 12 rye\nTue  38 round, 12 rye\nWed  closed. The jar is gone.",
          "delivery.txt": `Collected on Tuesday, 05:10, by Levain Freight (${FREIGHT}).\nOne jar, 3 kg, alive. One notebook.\nPaid by: they would not say.\n\nMind their firewall, the driver says. It wants an answer, not a key.`,
        },
        bin: { "ripple.exe": exe("ripple"), "pigeonhole.exe": exe("pigeonhole") },
      }),
      [FREIGHT]: node("Levain Freight", 57, 30, 3, [22, 25, 80], [PRINT, VAULT], {
        home: {
          "waybill-311.txt": `Jar and notebook, for Crosta Holding.\nThe jar went to the canteen. The notebook went into the vault (${VAULT}).\nReceipt printed at their print room (${PRINT}).\nThe clerk there lets us in: user clerk, password semolina.`,
          "routes.txt": "Never by the coast road.",
        },
        bin: { "cellar.exe": exe("cellar"), "sandglass.exe": exe("sandglass") },
      }, { firewall: { key: "", pass: 0, solved: false }, trace: 120 }),
      [PRINT]: node("Crosta Print Room", 71, 72, 5, [22, 80], [VAULT], {
        home: { "queue.txt": "1  labels, 'Grandmother's Own'\n2  labels, 'Since 1931'\n3  receipt for a notebook" },
      }, { user: "clerk", pass: "semolina" }),
      [VAULT]: node("Crosta Vault", 82, 34, 4, [22, 80, 104, 1433], [PRINT], {
        home: {
          "remei.txt": "REMEI, notebook, page one.\n\nFeed her at six, before the coffee.\nA spoon of rye when it rains.\nIf she smells of apples, she is happy.\nNever let anyone tell you she is an asset.",
          "plan.txt": "Step 1. Own the starter.\nStep 2. Print 'Since 1931' on everything.",
        },
      }, { proxy: { factor: 2, load: 0, down: false }, trace: 140 }),
      [PROVIDER]: node("Cable Cooperative", 92, 74, 2, [21, 22], [], {
        home: { "members.txt": "412 houses, one attic." },
      }, { provider: true }),
    };
  }

  const MAIL = [
    { from: "Nadal", subject: "The bench", text: `So you found the machine in the attic. It runs FURGA. It was made to look into other machines, and it still can.\n\nStart with the bench, ${BENCH}. Follow the guide at the side: get in, delete old-list.txt, wipe the log, leave.\n\nWipe the log every time. That is the whole trade.` },
    { from: "Nadal", subject: "A jar has gone", text: `You have clean hands. Good.\n\nQuintana Bakery (${BAKERY}) had a sourdough starter called Remei. She is ninety-three. On Wednesday her jar and the notebook were gone.\n\nTwo ports will do. You need turnstile from the bench: connect, cd bin, scp turnstile.exe. Then find out who took the jar.` },
    { from: "Nadal", subject: "Levain Freight", text: `They took it. ${FREIGHT}, and they keep watch: from your first move a clock runs, and at zero they know where the attic is.\n\nTake ripple and pigeonhole from the bakery first.\n\nThe firewall: analyze, several times. In each row one letter is a capital. Read them from top to bottom and solve with that.` },
    { from: "Nadal", subject: "The notebook", text: `Crosta Vault, ${VAULT}. A proxy stands in front. You do not open it, you flood it: leave a shell on every machine that is yours, then connect to the vault and overload.\n\nThe print room (${PRINT}) opens with the clerk's name. That is one more shell. From the freight company take cellar and sandglass.\n\nClose the shells when the proxy is down. You will want the memory.\n\nCopy remei.txt home, delete theirs, wipe the log, leave.` },
    { from: "Aina Quintana", subject: "Remei", text: "Someone left a notebook on my screen this morning. Page one says: before the coffee.\n\nThe canteen sent the jar back. They said it had started to climb out.\n\nThere is a loaf for you on Saturdays." },
  ];

  const GUIDE = [
    ["Reach the bench", "Type\n`connect 192.0.2.7`\nand press Enter. Or press the blue dot on the network.", (S) => S.conn === BENCH],
    ["Look at its doors", "`probe`\nlists the ports of the machine you are connected to, and how many you need.", (S) => S.nodes[BENCH].probed],
    ["Open one", "Each program opens one port and takes memory in this column while it runs.\n`latchkey 22`", (S) => S.nodes[BENCH].ports[22]],
    ["Get in", "Enough ports are open. The last program finds the way in:\n`skeleton`", (S) => S.nodes[BENCH].admin],
    ["Look around", "The machine is yours.\n`ls`\nlists a folder. Go into one, and read a file:\n`cd home`\n`cat welcome.txt`", (S) => S.read.includes("welcome.txt")],
    ["Delete a file", "`rm old-list.txt`\nremoves it. A star means everything in the folder.", (S) => !S.nodes[BENCH].fs.home["old-list.txt"]],
    ["Wipe the log", "Your address is in its log.\n`cd ..`\n`cd log`\n`rm *`", (S) => S.nodes[BENCH].admin && clean(S.nodes[BENCH])],
    ["Leave", "`dc`\ndisconnects. On some machines a clock runs, and you must be out before it ends.", (S) => !S.conn],
    ["Close this guide", "It takes 500 MB. See what runs, and stop it by its number:\n`ps`\n`kill 133`\n\n`help`\nlists every command. The envelope at the top has your next job.", () => false],
  ];
  const clean = (node) => !Object.keys(node.fs.log).length;

  function create({ random = Math.random, sound = () => {} } = {}) {
    const pick = (list) => list[Math.floor(random() * list.length)];
    const S = { dirty: new Set() };
    const mark = (...names) => names.forEach((n) => S.dirty.add(n));

    function fresh() {
      Object.assign(S, {
        clock: 0, home: HOME, nodes: world(), conn: null, path: [], view: { name: "none" }, lines: [], procs: [], pid: 133, later: [],
        trace: null, alarm: null, mode: "ok", mail: [], story: 0, step: 0, stepAt: -9, theme: S.theme ?? "rust", sound: S.sound ?? false,
        read: [], notes: [], noRoom: 0, grid: null, creds: {}, busy: null,
      });
      S.nodes[FREIGHT].firewall.key = Array.from({ length: 6 }, () => pick([..."ABCDEFGHJKLMNPQRSTUVWXYZ"])).join("");
      S.nodes[BENCH].known = true;
      send(0);
      start("guide", HOME, { mem: OTHER.guide });
      S.check = pack();
      mark("term", "view", "ram", "net", "theme", "mail", "bar", "mode");
    }

    /* ---- terminal ---- */
    function out(text = "", cls = "") {
      for (const t of String(text).split("\n")) S.lines.push({ text: t, cls });
      if (S.lines.length > 400) S.lines.splice(0, S.lines.length - 400);
      mark("term");
      return S.lines[S.lines.length - 1];
    }
    const rule = () => out("-".repeat(33));
    const after = (seconds, fn) => S.later.push({ at: S.clock + seconds, fn });
    function dots(text, count, every, then) {
      const line = out(text);
      for (let i = 1; i <= count; i++) after(i * every, () => { line.text += "."; mark("term"); });
      after(count * every + .02, then);
    }
    const prompt = () => (S.conn ? `${S.conn}${S.path.length ? "/" + S.path.join("/") + "/" : "@"}> ` : "> ");

    /* ---- memory ---- */
    const memory = () => Math.round(S.procs.reduce((sum, p) => sum + p.mem * p.size, 0));
    function start(app, ip, more = {}) {
      const mem = more.mem ?? PROGRAMS[app].mem;
      if (memory() + mem > TOTAL) {
        out(`Not enough memory: ${app} takes ${mem} MB, ${TOTAL - memory()} MB free`, "bad");
        S.noRoom = 3; mark("ram"); sound("bad");
        return null;
      }
      const p = { pid: S.pid, app, ip, mem, size: 1, t: 0, state: "run", seed: Math.floor(random() * 1e6), ...more };
      S.pid += 1 + Math.floor(random() * 9);
      S.procs.push(p);
      mark("ram");
      return p;
    }
    const close = (p) => { if (p.state !== "closing") { p.state = "closing"; p.t = 0; mark("ram"); } };

    /* ---- network ---- */
    const node = () => S.nodes[S.conn];
    const open = (n) => Object.values(n.ports).filter(Boolean).length;
    function learn(ip) {
      if (S.nodes[ip].known) return false;
      S.nodes[ip].known = true; S.flash = S.clock; mark("net");
      return true;
    }
    function log(n, text) {
      const minutes = 192 + Math.floor(S.clock / 60), stamp = String(Math.floor(minutes / 60)).padStart(2, "0") + String(minutes % 60).padStart(2, "0") + String(Math.floor(S.clock) % 60).padStart(2, "0");
      let name = `@${stamp}_${text}_${S.home}`;
      while (n.fs.log[name]) name += "_";
      n.fs.log[name] = `${text.replaceAll("_", " ")} ${S.home}`;
    }
    function leave(silent) {
      const n = node(), ip = S.conn;
      if (!n) return;
      for (const p of S.procs) if (p.port !== undefined || p.app === "skeleton") { if (p.state === "run") { out(`${p.app}: the line is gone`); close(p); } } else if (p.target === ip) p.target = null;
      if (n.trace && !n.admin) { // whoever keeps the machine closes the doors again (official guide: administrators)
        for (const port in n.ports) n.ports[port] = false;
        if (n.proxy) Object.assign(n.proxy, { load: 0, down: false });
        if (n.firewall) Object.assign(n.firewall, { pass: 0, solved: false, busy: false });
        S.grid = null;
      }
      S.trace = null; S.conn = null; S.path = []; S.busy = null;
      if (!silent) out("Disconnected");
      show("none"); mark("net", "bar", "trace");
      if (!S.alarm) judge(ip);
    }
    function hostile() {
      const n = node();
      if (n.trace && !S.trace) { S.trace = { left: n.trace, total: n.trace }; mark("trace"); sound("alarm"); }
    }
    const show = (name, more) => { S.view = { name, ...more }; mark("view"); };

    function connect(ip) {
      leave(false);
      out(`Looking for ${ip}`);
      S.busy = ip; show("wait", { ip });
      after(.5, () => {
        if (S.busy !== ip) return;
        S.busy = null;
        const n = Object.hasOwn(S.nodes, ip) && S.nodes[ip];
        if (!n) { out("Nobody answers there", "bad"); show("none"); return; }
        learn(ip);
        S.conn = ip; S.path = [];
        if (ip !== S.home) log(n, "came_in");
        out("There it is ::"); out(`Connected to ${n.name}@${ip}`);
        show(n.provider && n.admin ? "provider" : "node"); mark("net", "bar"); sound("in");
      });
    }

    /* ---- the story: judged each time the visitor leaves a machine ---- */
    function send(i) { S.mail.push({ ...MAIL[i], read: false }); mark("mail"); }
    const JOBS = [
      { ip: BENCH, done: () => S.nodes[BENCH].admin && !S.nodes[BENCH].fs.home["old-list.txt"], next: [BAKERY] },
      { ip: BAKERY, done: () => S.read.includes("delivery.txt"), next: [FREIGHT] },
      { ip: FREIGHT, done: () => S.read.includes("waybill-311.txt"), next: [PRINT, VAULT] },
      { ip: VAULT, done: () => S.nodes[S.home].fs.home["remei.txt"] && !S.nodes[VAULT].fs.home["remei.txt"], next: [] },
    ];
    function judge(ip) {
      const job = JOBS[S.story];
      if (!job || job.ip !== ip || !job.done()) return;
      if (!clean(S.nodes[ip])) { out(`Your address is still in the log of ${S.nodes[ip].name}. Go back and wipe it.`, "note"); return; }
      S.story++; job.next.forEach(learn); send(S.story);
      out("New message. The envelope, or: mail", "note"); sound("mail");
      S.check = pack();
    }

    /* ---- caught ---- */
    function caught() {
      const n = node();
      n.admin = false; leave(true);
      S.procs = S.procs.filter((p) => p.app === "guide"); S.later = []; S.busy = null;
      S.lines = []; S.mode = "dark"; mark("ram", "mode", "term"); sound("caught");
      after(2.5, () => {
        const p = S.nodes[PROVIDER];
        p.admin = false; p.probed = false; for (const port in p.ports) p.ports[port] = false;
        learn(PROVIDER);
        S.mode = "alarm"; S.alarm = { left: 100, total: 100, ip: PROVIDER };
        out("They followed the line back to the attic.", "bad"); out(`Get into the provider and ask for a new address:`); out(`connect ${PROVIDER}`, "note");
        mark("mode", "net", "view", "ram", "bar");
      });
    }
    function newAddress() {
      if (!node()?.provider || !node().admin) return out("Only the provider gives addresses");
      let ip;
      do ip = `198.51.100.${20 + Math.floor(random() * 230)}`; while (S.nodes[ip]);
      const old = S.home;
      S.nodes[ip] = S.nodes[old]; delete S.nodes[old]; S.home = ip;
      for (const n of Object.values(S.nodes)) n.links = n.links.map((l) => (l === old ? ip : l));
      for (const p of S.procs) if (p.ip === old) p.ip = ip;
      S.alarm = null; S.mode = "ok"; leave(false);
      out(`Your address is now ${ip}. They are watching an empty line.`, "note");
      mark("mode", "net", "bar", "ram", "view"); sound("in");
      return null;
    }

    /* ---- files ---- */
    const folder = (path) => path.reduce((d, name) => (d && typeof d[name] === "object" ? d[name] : null), node().fs);
    function inside() {
      if (!S.conn) { out("Not connected"); return false; }
      if (!node().admin) { out("This machine is not yours yet", "bad"); return false; }
      return true;
    }
    const find = (name) => {
      const here = folder(S.path);
      return Object.keys(here).find((k) => k.toLowerCase() === name.toLowerCase());
    };

    const COMMANDS = {
      help() {
        rule();
        HELP.forEach(([a, b]) => out(`${a}\n    ${b}`));
        rule(); show("help");
      },
      connect(args) {
        const want = args.join(" ").toLowerCase();
        if (!want) return out("connect <address or name>");
        const known = Object.keys(S.nodes).filter((ip) => S.nodes[ip].known);
        connect(Object.hasOwn(S.nodes, want) ? want : known.find((ip) => S.nodes[ip].name.toLowerCase() === want) ?? known.find((ip) => S.nodes[ip].name.toLowerCase().includes(want)) ?? want);
      },
      dc() { if (S.busy) { S.busy = null; show("none"); } if (S.conn) leave(); else out("Not connected"); },
      probe() {
        if (!S.conn) return out("Not connected");
        const n = node(), ip = S.conn;
        dots(`Probing ${ip}`, 12, .06, () => {
          if (S.conn !== ip) return;
          n.probed = true;
          out("Ports found:"); rule();
          for (const p in n.ports) out(`Port: ${p}  -  ${SERVICES[p]}`);
          rule(); out(`Ports needed to get in : ${n.need}`);
          if (n.proxy) out(`Proxy : ${n.proxy.down ? "FLOODED" : "STANDING"}`);
          if (n.firewall) out(`Firewall : ${n.firewall.solved ? "ANSWERED" : "STANDING"}`);
          show("ports"); sound("tick");
        });
      },
      scan() {
        if (S.conn && !node().admin) return out("This machine is not yours yet", "bad");
        const n = S.conn ? node() : S.nodes[S.home];
        out("Scanning...");
        after(.6, () => {
          const next = n.links.filter((ip) => ip !== S.home);
          next.forEach((ip) => { learn(ip); out(`Found : ${S.nodes[ip].name}@${ip}`); });
          out(next.length ? "Scan complete" : "Nothing new next to this one"); mark("net");
        });
      },
      analyze() {
        const f = S.conn && node().firewall;
        if (!f) return out("No firewall here");
        if (f.solved) return out("The firewall is already answered");
        if (f.busy) return out("A pass is still running");
        hostile(); f.busy = true;
        const n = node();
        dots(`Firewall, pass ${f.pass + 1}`, 15, .1, () => {
          f.busy = false;
          if (node() !== n) return;
          f.pass++;
          const zeros = Math.min(15, 4 + f.pass * 2);
          S.grid = [...f.key].map((letter) => {
            const row = Array.from({ length: 16 }, (_, i) => (i < 16 - zeros ? pick([..."abcdefghijkmnpqrstuvwxyz123456789"]) : "0"));
            row[Math.floor(random() * 16)] = letter;
            return row.join("");
          });
          rule(); S.grid.forEach((row) => out([...row].join(" "))); rule();
          show("ports");
        });
      },
      solve([answer = ""]) {
        const f = S.conn && node().firewall;
        if (!f) return out("No firewall here");
        if (f.solved) return out("The firewall is already answered");
        if (!answer) return out("solve <answer>");
        hostile();
        const n = node();
        dots(`solve ${answer.toUpperCase()}`, 14, .1, () => {
          if (node() !== n) return;
          if (answer.toUpperCase() === f.key) { f.solved = true; S.grid = null; out("The firewall steps aside", "note"); sound("open"); } else {
            const right = [...f.key].filter((c, i) => answer.toUpperCase()[i] === c).length;
            out(`Wrong answer: ${right} of ${f.key.length} letters in place`, "bad"); sound("bad");
          }
          mark("view");
        });
      },
      shell() {
        const ip = S.conn ?? S.home;
        if (!S.nodes[ip].admin) return out("Shells only stay on machines that are yours", "bad");
        if (S.procs.some((p) => p.app === "shell" && p.ip === ip && p.state === "run")) return out("There is a shell here already");
        if (start("shell", ip, { mem: OTHER.shell, target: null })) { out(`Shell left on ${S.nodes[ip].name}`); mark("view"); }
      },
      overload(args) {
        const p = S.conn && node().proxy;
        if (!p) return out("No proxy here");
        if (p.down) return out("The proxy is already down");
        const shells = S.procs.filter((q) => q.app === "shell" && q.state === "run" && (!args[0] || q.pid === +args[0]));
        if (!shells.length) return out("No shells. Leave one on each machine that is yours: shell", "bad");
        hostile(); shells.forEach((q) => { q.target = S.conn; });
        out(`${shells.length} ${shells.length === 1 ? "shell" : "shells"} against the proxy`); mark("ram", "view");
      },
      cancel(args) {
        const shells = S.procs.filter((q) => q.app === "shell" && q.target && (!args[0] || q.pid === +args[0]));
        shells.forEach((q) => { q.target = null; }); out(shells.length ? "Overload stopped" : "Nothing to stop"); mark("ram", "view");
      },
      login([user, pass]) {
        if (!S.conn) return out("Not connected");
        const n = node();
        if (n.admin) return out("This machine is already yours");
        if (!pass) { show("login"); return out("login <user> <password>"); }
        if (n.user !== user.toLowerCase() || n.pass !== pass.toLowerCase()) { sound("bad"); return out("Unknown name or password", "bad"); }
        n.admin = true; log(n, "let_in"); out(`Welcome, ${user}`); show("node"); mark("net"); sound("open");
      },
      skeleton() {
        if (!S.conn) return out("Not connected");
        const n = node();
        if (n.admin) return out("This machine is already yours");
        if (S.procs.some((p) => p.app === "skeleton" && p.state === "run")) return out("skeleton is already running");
        if (n.proxy && !n.proxy.down) return out("The proxy swallows it. Flood it first: shell, overload", "bad");
        if (n.firewall && !n.firewall.solved) return out("The firewall stands. Answer it first: analyze, solve", "bad");
        if (open(n) < n.need) return out(`${open(n)} of ${n.need} ports open. Not enough`, "bad");
        hostile();
        if (start("skeleton", S.conn)) out("skeleton turns in the lock...");
      },
      ls() {
        if (!inside()) return;
        const here = folder(S.path), names = Object.keys(here);
        names.forEach((k) => out(typeof here[k] === "object" ? `:${k}` : k)); if (!names.length) out("-- empty --");
        show("files");
      },
      cd([to = "/"]) {
        if (!inside()) return;
        let path = to.startsWith("/") ? [] : [...S.path];
        for (const part of to.split("/").filter(Boolean)) {
          if (part === "..") path.pop();
          else {
            const here = folder(path), key = Object.keys(here).find((k) => k.toLowerCase() === part.toLowerCase());
            if (!key || typeof here[key] !== "object") return out(`No folder ${part}`, "bad");
            path.push(key);
          }
        }
        S.path = path; show("files"); mark("term");
      },
      cat(args) {
        if (!inside()) return;
        const name = find(args.join(" ")), text = name && folder(S.path)[name];
        if (typeof text !== "string") return out(args.length ? `No file ${args.join(" ")}` : "cat <file>", "bad");
        out(`${name} : ${(text.length / 1000).toFixed(3)}kb`); out(); out(text); out();
        if (!S.read.includes(name)) S.read.push(name);
        for (const ip in S.nodes) {
          if (text.includes(ip) && learn(ip)) out(`New on the network : ${S.nodes[ip].name}`, "note");
          const n = S.nodes[ip];
          if (n.user && text.includes(`user ${n.user}`)) S.creds[ip] = [n.user, n.pass];
        }
        if (S.path[0] !== "log" && S.conn !== S.home) log(node(), "read_file");
        show("file", { file: name, text });
      },
      scp(args) {
        if (!inside()) return;
        const name = find(args.join(" ")), text = name && folder(S.path)[name];
        if (typeof text !== "string") return out(args.length ? `No file ${args.join(" ")}` : "scp <file>", "bad");
        if (S.conn === S.home) return out("It is already here");
        const to = name.endsWith(".exe") ? "bin" : "home";
        S.nodes[S.home].fs[to][name] = text; log(node(), "took_file");
        dots(`Copying ${name}`, 8, .08, () => out(`${name} is now in your /${to}`)); mark("view");
      },
      rm(args) {
        if (!inside()) return;
        const here = folder(S.path), want = args.join(" ");
        const names = want === "*" ? Object.keys(here).filter((k) => typeof here[k] === "string") : [find(want)].filter((k) => k && typeof here[k] === "string");
        if (!names.length) return out(want ? "Nothing to delete" : "rm <file or *>", "bad");
        if (S.conn === S.home && S.path[0] === "bin") return out("You would miss it", "bad");
        let gone = 0;
        for (const k of names) {
          // nothing the story still needs can be lost
          const mine = S.nodes[S.home].fs, needed = k.endsWith(".exe") ? !mine.bin[k] : k === "remei.txt" ? !mine.home[k] || S.conn === S.home : ["delivery.txt", "waybill-311.txt"].includes(k) && !S.read.includes(k);
          if (needed) { out(`${k} stays: ${/exe|remei/.test(k) ? "there is no other copy" : "read it first"}`, "bad"); continue; }
          delete here[k]; gone++; out(`Deleting ${k}....Done`);
        }
        if (gone && S.path[0] !== "log" && S.conn !== S.home) log(node(), "deleted_file");
        show("files");
      },
      ps() {
        out("PID : MB  : NAME");
        S.procs.filter((p) => p.state !== "closing").forEach((p) => out(`${String(p.pid).padEnd(3)} : ${String(p.mem).padEnd(3)} : ${p.app}${p.app === "shell" ? " on " + S.nodes[p.ip].name : ""}`));
      },
      kill([pid]) {
        const p = S.procs.find((q) => q.state !== "closing" && (q.pid === +pid || q.app === pid));
        if (!p) return out(pid ? `Nothing runs with number ${pid}` : "kill <number>, see ps", "bad");
        close(p); out(`${p.app} (${p.pid}) stopped`);
      },
      exe() {
        out("Programs you have:");
        Object.keys(S.nodes[S.home].fs.bin).map((f) => f.replace(".exe", "")).filter((a) => PROGRAMS[a]).forEach((a) => out(`${a.padEnd(11)}${String(PROGRAMS[a].port ?? "").padEnd(6)}${PROGRAMS[a].mem} MB`));
      },
      mail([i]) {
        const m = S.mail[i - 1];
        if (!i) return show("mail");
        if (!m) return out(`No message ${i}`, "bad");
        m.read = true; show("message", { i: i - 1 }); mark("mail");
        out(`From ${m.from}: ${m.subject}`);
        for (const ip in S.nodes) if (m.text.includes(ip)) learn(ip);
      },
      notes() {
        const p = S.procs.find((q) => q.app === "notes" && q.state === "run");
        if (p) return out("The notes are open already");
        start("notes", S.home, { mem: OTHER.notes });
      },
      note(args) { if (!args.length) return out("note <text>"); S.notes.push(args.join(" ")); out("Noted"); mark("ram"); if (!S.procs.some((q) => q.app === "notes")) COMMANDS.notes(); },
      theme([name]) {
        if (!Object.hasOwn(THEMES, name)) { Object.keys(THEMES).forEach((t) => out(`${t.padEnd(7)}${THEMES[t]}`)); return name ? out(`No theme ${name}`, "bad") : null; }
        S.theme = name; mark("theme", "net", "ram"); out(`Theme: ${name}`);
      },
      sound() { S.sound = !S.sound; mark("bar"); out(`Sound ${S.sound ? "on" : "off"}`); sound("tick"); },
      save() { if (S.mode !== "ok") return out("Not now", "bad"); mark("save"); out("Saved, up to the last finished job"); },
      clear() { S.lines = []; mark("term"); },
      reset() { mark("forget"); fresh(); boot(); },
      newip: newAddress,
      restart() { if (S.mode !== "over") return out("restart works after the end. To start over: reset"); unpack(S.check); out("Back at your last finished job", "note"); },
    };
    const ALIAS = { nmap: "probe", disconnect: "dc", exit: "dc", dir: "ls", del: "rm", man: "help", "?": "help", themes: "theme" };

    function program(app, args) {
      if (!S.nodes[S.home].fs.bin[`${app}.exe`]) return out(`You do not have ${app}. Copy it from a machine with scp`, "bad");
      const { port } = PROGRAMS[app], n = node();
      if (!n) return out("Not connected");
      if (args[0] && +args[0] !== port) return out(`${app} only fits port ${port}`, "bad");
      if (!(port in n.ports)) return out(`${n.name} has no port ${port}`, "bad");
      if (n.ports[port]) return out(`Port ${port} is already open`);
      if (S.procs.some((p) => p.app === app && p.state === "run")) return out(`${app} is already running`);
      if (n.proxy && !n.proxy.down) return out("The proxy swallows it. Flood it first: shell, overload", "bad");
      hostile();
      if (start(app, S.conn, { port })) { out(`${app} running...`); sound("tick"); }
    }

    function run(line) {
      line = line.trim();
      if (S.mode === "dark" || (S.mode === "over" && line !== "restart")) return;
      out(prompt() + line, "mine");
      if (!line) return;
      const [word, ...args] = line.split(/\s+/), name = ALIAS[word.toLowerCase()] ?? word.toLowerCase().replace(/\.exe$/, "");
      if (S.alarm && name === "reset") out("Not now", "bad");
      else if (PROGRAMS[name]?.port) program(name, args);
      else if (Object.hasOwn(COMMANDS, name)) COMMANDS[name](args);
      else out(`No command ${word}. Try help`, "bad");
      follow();
    }

    function follow() {
      const guide = S.procs.some((p) => p.app === "guide" && p.state === "run");
      while (guide && GUIDE[S.step][2](S)) { S.step++; S.stepAt = S.clock; mark("ram"); }
    }

    /* ---- time ---- */
    function tick(dt) {
      S.clock += dt;
      if (S.later.length) {
        const due = S.later.filter((j) => j.at <= S.clock).sort((a, b) => a.at - b.at);
        S.later = S.later.filter((j) => j.at > S.clock);
        due.forEach((j) => j.fn());
      }
      for (const p of S.procs) {
        p.t += dt;
        if (p.state === "closing") { p.size = Math.max(0, 1 - p.t); mark("ram"); }
        else if (p.state === "done") { if (p.t > (p.app === "skeleton" ? 3 : 1)) close(p); }
        else if (PROGRAMS[p.app] && p.t >= PROGRAMS[p.app].time) finish(p);
      }
      if (S.procs.some((p) => p.size === 0)) { S.procs = S.procs.filter((p) => p.size > 0); mark("ram"); }
      if (S.noRoom > 0) { S.noRoom -= dt; if (S.noRoom <= 0) mark("ram"); }
      const proxy = S.conn && node().proxy;
      if (proxy && !proxy.down) {
        const shells = S.procs.filter((p) => p.target === S.conn && p.state === "run").length;
        if (shells) {
          proxy.load += dt * shells;
          if (proxy.load >= PROXY * proxy.factor) {
            proxy.down = true; out("The proxy is flooded. The way is free", "note"); sound("open");
            S.procs.forEach((p) => { if (p.target) p.target = null; }); mark("view", "ram");
          }
        }
      }
      if (S.trace) { S.trace.left -= dt; if (S.trace.left <= 0) caught(); }
      else if (S.alarm) {
        S.alarm.left -= dt;
        if (S.alarm.left <= 0) { S.alarm = null; if (S.conn) leave(true); S.procs = []; S.later = []; S.mode = "over"; mark("mode", "ram"); sound("caught"); }
      }
      follow();
    }
    function finish(p) {
      p.state = "done"; p.t = 0; mark("ram");
      const n = S.nodes[p.ip];
      if (p.app === "skeleton") {
        n.admin = true; log(n, "took_over");
        out("-- skeleton: the door is open --"); show(n.provider ? "provider" : "node"); mark("net"); sound("won");
      } else { n.ports[p.port] = true; out(`-- ${p.app} done, port ${p.port} open --`); mark("view"); sound("open"); }
    }

    function boot() { S.lines = []; mark("boot"); }

    /* ---- keeping a session: everything but what is running ---- */
    const KEEP = ["home", "nodes", "mail", "story", "read", "notes", "creds"];
    const pack = () => JSON.stringify(Object.fromEntries(KEEP.map((k) => [k, S[k]])));
    function unpack(text) {
      const kept = JSON.parse(text);
      fresh();
      Object.assign(S, kept);
      if (S.story > 0) S.procs = [];
      S.check = text;
      mark("term", "view", "ram", "net", "mail", "bar", "mode");
    }

    fresh();
    return { S, run, tick, prompt, memory, open, fresh, unpack, node, GUIDE, mark, out };
  }

  return { create, PROGRAMS, OTHER, SERVICES, THEMES, HELP, TOTAL, PROXY, IP: { HOME, BENCH, BAKERY, FREIGHT, PRINT, VAULT, PROVIDER } };
})();
if (typeof module !== "undefined") module.exports = FURGA_CORE;
