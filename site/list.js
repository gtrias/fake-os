// Search, facets, sort, layout and pages for the index and the catalog. The items are in
// the HTML; this script only picks, orders and hides them. All state is in the URL.
(() => {
  const root = document.querySelector("[data-list]");
  const catalog = root.dataset.list === "catalog";
  const PAGE = 40; // entries per page of the catalog
  const $ = (selector, from = root) => from.querySelector(selector);
  const $$ = (selector, from = root) => [...from.querySelectorAll(selector)];
  const norm = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const compact = (s) => norm(s).replace(/[^\p{L}\p{N}]/gu, "");

  const holder = $("#items");
  const q = $("#q"), sort = $("#sort"), panel = $(".facets"), toggle = $(".ftoggle"), count = $(".count");
  const boxes = $$("input[type=checkbox]", panel);
  const groups = $$("fieldset", panel).map((f) => ({
    key: f.dataset.key,
    options: boxes.filter((b) => b.name === f.dataset.key).map((b) => ({ value: b.value, name: b.parentNode.childNodes[1].data, box: b, out: $("output", b.parentNode) })),
  }));
  const table = $(".t"), preview = $(".pv"), pages = $(".pages");
  const wide = matchMedia("(min-width:1200px)");

  const FIND = catalog ? ".y,.nm,.w,blockquote,.d" : ".nm,.sub,.w,.y,.c-md,.c-kd";
  const items = [...holder.children].map((el, i) => {
    const text = $$(FIND, el).map((n) => n.textContent).concat(el.dataset.find ?? "", el.dataset.about ?? "").join(" ");
    return { el, i, text: norm(text), tight: compact(text), name: $(".nm", el).textContent, work: $(".w", el).textContent };
  });
  const text = (get) => (a, b) => get(a).localeCompare(get(b), "en", { numeric: true });
  const ORDER = {
    year: (a, b) => a.el.dataset.year - b.el.dataset.year,
    name: text((x) => x.name), work: text((x) => x.work),
    medium: text((x) => x.el.dataset.medium), kind: text((x) => x.el.dataset.kind), status: text((x) => x.el.dataset.status),
  };

  const state = { q: "", sort: "year", grid: false, page: 1, sel: "" };
  let shown = [];

  /* ---------- URL ---------- */
  function read() {
    const p = new URLSearchParams(location.search);
    state.q = q.value = p.get("q") ?? "";
    state.sort = [...sort.options].some((o) => o.value === p.get("sort")) ? p.get("sort") : "year";
    state.page = Math.max(1, parseInt(p.get("page"), 10) || 1);
    state.grid = !catalog && p.get("view") === "grid";
    state.sel = p.get("sel") ?? "";
    for (const g of groups) {
      const values = (p.get(g.key) ?? "").split(",");
      for (const o of g.options) o.box.checked = values.includes(o.value);
    }
  }
  function query(page = state.page) {
    const p = [];
    if (state.q.trim()) p.push(`q=${encodeURIComponent(state.q.trim())}`);
    for (const g of groups) {
      const on = g.options.filter((o) => o.box.checked);
      if (on.length) p.push(`${g.key}=${on.map((o) => encodeURIComponent(o.value)).join(",")}`);
    }
    if (state.sort !== "year") p.push(`sort=${state.sort}`);
    if (state.grid) p.push("view=grid");
    if (state.grid && state.sel && shown[0]?.el.dataset.slug !== state.sel) p.push(`sel=${state.sel}`);
    if (page > 1) p.push(`page=${page}`);
    return p.length ? `?${p.join("&")}` : "";
  }
  function save() {
    history.replaceState(null, "", location.pathname + query());
    if (!catalog) try { sessionStorage.setItem("fos-index", query()); } catch { /* storage is blocked */ }
  }

  /* ---------- draw ---------- */
  function draw() {
    const words = norm(state.q).split(/\s+/).filter(Boolean);
    const tight = words.map(compact);
    const on = new Map(groups.map((g) => [g.key, g.options.filter((o) => o.box.checked).map((o) => o.value)]));
    const tally = new Map();
    shown = [];
    for (const item of items) {
      if (!words.every((w, i) => item.text.includes(w) || (tight[i].length > 1 && item.tight.includes(tight[i])))) continue;
      const fails = groups.filter((g) => on.get(g.key).length && !on.get(g.key).includes(item.el.dataset[g.key]));
      if (!fails.length) shown.push(item);
      // A count says how many results the option gives, with the other groups as they are.
      for (const g of groups) if (fails.every((f) => f === g)) {
        const key = `${g.key} ${item.el.dataset[g.key]}`;
        tally.set(key, (tally.get(key) ?? 0) + 1);
      }
    }
    for (const g of groups) for (const o of g.options) {
      const n = tally.get(`${g.key} ${o.value}`) ?? 0;
      o.out.textContent = n;
      o.box.parentNode.classList.toggle("nil", !n);
    }

    const [key, desc] = state.sort.split("-");
    shown.sort((a, b) => (desc ? -1 : 1) * ORDER[key](a, b) || a.i - b.i);

    const facets = [...on.values()].flat().length;
    const active = facets || words.length;
    const total = items.length.toLocaleString("en"), found = shown.length.toLocaleString("en");
    count.textContent = active ? `${found} of ${total}` : `${total} ${count.dataset.noun}`;
    $(".path").textContent = `~${catalog ? "/catalog" : ""}${groups.map((g) => {
      const names = g.options.filter((o) => o.box.checked).map((o) => o.name.toLowerCase().replace(/\s+/g, "-"));
      return names.length ? `/${names.length > 1 ? `{${names.join(",")}}` : names[0]}` : "";
    }).join("")} $`;
    $(".tools .clear").hidden = !active;
    toggle.textContent = `Filters${facets ? ` (${facets})` : ""}`;
    $(".fdone").textContent = `Show ${found}`;
    $(".none").hidden = shown.length > 0;
    sort.value = state.sort;

    if (catalog) drawPages(words); else drawIndex(key, desc);
  }

  function drawIndex(key, desc) {
    holder.replaceChildren(...shown.map((s) => s.el));
    table.hidden = !shown.length;
    table.classList.toggle("grid", state.grid);
    for (const b of $$(".seg button")) b.setAttribute("aria-pressed", String((b.value === "grid") === state.grid));
    for (const th of $$("[data-sort]", table)) {
      if (th.dataset.sort === key) th.setAttribute("aria-sort", desc ? "descending" : "ascending"); else th.removeAttribute("aria-sort");
    }
    select(shown.some((s) => s.el.dataset.slug === state.sel) ? state.sel : shown[0]?.el.dataset.slug ?? "");
  }

  /* ---------- grid: one selected card and its preview ---------- */
  function select(slug) {
    state.sel = slug;
    for (const { el } of items) {
      const on = state.grid && el.dataset.slug === slug;
      el.classList.toggle("sel", on);
      const name = $(".nm", el);
      if (on) name.setAttribute("aria-current", "true"); else name.removeAttribute("aria-current");
      // The grid is one tab stop: the selected card, then its Launch strip.
      for (const a of $$("a", el)) if (state.grid && !on) a.tabIndex = -1; else a.removeAttribute("tabindex");
    }
    preview.hidden = !state.grid || !slug;
    if (!preview.hidden && preview.dataset.slug !== slug) fillPreview(items.find((s) => s.el.dataset.slug === slug).el);
  }
  function fillPreview(el) {
    const make = (tag, className, content = "") => {
      const n = document.createElement(tag);
      if (className) n.className = className;
      n.append(...[content].flat());
      return n;
    };
    const { slug, alt, about } = el.dataset;
    const name = $(".nm", el), homage = $(".c-nm .sub", el);
    const img = make("img", "shot");
    Object.assign(img, { src: `thumbs/${slug}-full.webp`, width: 1280, height: 768, alt });
    const launch = make("a", "cta", [make("i", "tri"), "Launch tribute"]);
    launch.href = $(".go", el).href;
    const sheet = make("a", "btn", "Read its sheet");
    sheet.href = name.href;
    const status = make("p", "st", [...$(".c-st", el).childNodes].map((n) => n.cloneNode(true)));
    status.append(`, ${$(".c-md", el).textContent}, ${$(".c-kd", el).textContent}${homage ? `. The tribute is called ${homage.textContent}.` : ""}`);
    preview.replaceChildren(img, make("h2", "", name.textContent),
      make("p", "by-line", `${$(".w", el).textContent}, ${$(".y", el).textContent}. ${$(".c-wk .sub", el).textContent}`),
      make("p", "prose", about), launch, sheet, status);
    preview.dataset.slug = slug;
    preview.scrollTop = 0;
  }
  function move(to) {
    const item = shown[Math.max(0, Math.min(shown.length - 1, to))];
    select(item.el.dataset.slug);
    save();
    $(".nm", item.el).focus({ preventScroll: true });
    item.el.scrollIntoView({ block: "nearest" });
  }

  if (!catalog) {
    for (const th of $$("[data-sort]", table)) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = th.textContent;
      b.addEventListener("click", () => { state.sort = state.sort === th.dataset.sort ? `${th.dataset.sort}-desc` : th.dataset.sort; change(); });
      th.replaceChildren(b);
    }
    for (const b of $$(".seg button")) b.addEventListener("click", () => { state.grid = b.value === "grid"; change(); });
    holder.addEventListener("click", (e) => {
      const row = e.target.closest(".r");
      if (!row || e.target.closest(".go") || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      const name = $(".nm", row);
      if (state.grid && wide.matches && row.dataset.slug !== state.sel) { // first click selects, the next one opens
        e.preventDefault();
        move(shown.findIndex((s) => s.el === row));
      } else if (!e.target.closest("a") && !String(getSelection())) name.click();
    });
    holder.addEventListener("keydown", (e) => {
      if (!state.grid || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const at = shown.findIndex((s) => s.el === e.target.closest(".r"));
      const columns = getComputedStyle(holder).gridTemplateColumns.split(" ").length;
      const to = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: at + columns, ArrowUp: at - columns, Home: 0, End: shown.length - 1 }[e.key];
      if (at < 0 || to === undefined) return;
      e.preventDefault();
      // Up and down stay in their column: no jump to the first or last card.
      if (e.key.startsWith("Arrow") && (to < 0 || to >= shown.length)) return;
      move(to);
    });
  }

  /* ---------- catalog: pages ---------- */
  function drawPages(words) {
    const last = Math.max(1, Math.ceil(shown.length / PAGE));
    state.page = Math.min(state.page, last);
    const from = (state.page - 1) * PAGE;
    const visible = shown.slice(from, from + PAGE).map((s) => s.el);
    holder.replaceChildren(...visible);
    underline(visible, words);
    pages.hidden = last < 2;
    const link = (n, label, attributes) => `<a href="${(location.pathname + query(n)).replace(/&/g, "&amp;")}" ${attributes}>${label}</a>`;
    const step = (n, label, rel) => (n < 1 || n > last ? `<a class="btn" aria-disabled="true">${label}</a>` : link(n, label, `class="btn" rel="${rel}"`));
    const numbers = [];
    for (let i = 1; i <= last; i++) {
      const far = Math.abs(i - state.page);
      if (i === 1 || i === last || far < 3) numbers.push(`<li>${link(i, `<span class="vh">Page </span>${i}`, far ? "" : 'aria-current="page"')}</li>`);
      else if (far === 3) numbers.push("<li><span>…</span></li>");
    }
    pages.innerHTML = `${step(state.page - 1, "← Previous", "prev")}<ol>${numbers.join("")}</ol><span class="count">${from + 1}–${from + visible.length} of ${shown.length.toLocaleString("en")}</span>${step(state.page + 1, "Next →", "next")}`;
  }
  /* Underlines the typed words without touching the text. */
  function underline(elements, words) {
    if (!window.Highlight) return;
    const ranges = [];
    if (words.length) for (const part of elements.flatMap((el) => $$(FIND, el))) {
      const node = part.firstChild, low = node.data.toLowerCase();
      for (const w of words) for (let i = low.indexOf(w); i > -1; i = low.indexOf(w, i + w.length)) {
        if (i + w.length > node.length) break;
        const range = new Range();
        range.setStart(node, i);
        range.setEnd(node, i + w.length);
        ranges.push(range);
      }
    }
    CSS.highlights.set("found", new Highlight(...ranges));
  }
  function listTop() {
    const head = document.querySelector(".head"), tools = $(".tools");
    const covered = (getComputedStyle(head).position === "sticky" ? head.offsetHeight : 0) + tools.offsetHeight;
    return Math.max(0, $(".cols").getBoundingClientRect().top + scrollY - covered);
  }
  pages?.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    history.pushState(null, "", a.href);
    read();
    draw();
    scrollTo(0, listTop());
    holder.focus({ preventScroll: true });
  });
  addEventListener("popstate", () => { read(); draw(); });

  /* ---------- controls ---------- */
  function change() { state.page = 1; draw(); save(); }
  function fold(open) { panel.classList.toggle("open", open); toggle.setAttribute("aria-expanded", String(open)); }
  q.addEventListener("input", () => { state.q = q.value; change(); });
  q.addEventListener("keydown", (e) => { if (e.key === "Escape" && q.value) { e.preventDefault(); q.value = state.q = ""; change(); } });
  sort.addEventListener("change", () => { state.sort = sort.value; change(); });
  panel.addEventListener("change", change);
  panel.addEventListener("submit", (e) => e.preventDefault());
  for (const b of $$(".clear")) b.addEventListener("click", () => {
    q.value = state.q = "";
    for (const box of boxes) box.checked = false;
    change();
    q.focus();
  });
  toggle.addEventListener("click", () => {
    const open = !panel.classList.contains("open");
    fold(open);
    if (open && scrollY > listTop()) scrollTo(0, listTop());
  });
  $(".fdone").addEventListener("click", () => { fold(false); scrollTo(0, listTop()); toggle.focus({ preventScroll: true }); });
  addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) return;
    e.preventDefault();
    q.focus();
    q.select();
  });

  read();
  draw();
  if (!catalog) save();
})();
