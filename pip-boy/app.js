"use strict";
/* BRASSARD — homage to the wrist computer of Fallout 3 (2008) and
   Fallout 4 (2015). Two models: A after Fallout 3, B after Fallout 4.
   Layout, colours and type are measured on the frames in refs/pip-boy/.
   Names, texts, figure, map, items and stations belong to the tribute.
   No frame, no screen: the tabs listed in UNSEEN stay inert. */
(() => {
const $ = (id) => document.getElementById(id);
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ===================== the figure: a diver, posed by joints =====================
   Box 200×320, feet at 312. A limb is a thick line drawn twice (dark, then
   phosphor); `line` mode keeps only the outer contour, as Fallout 3 does. */
const boot = (x, y, dir, tilt = 0) => ({ d: "M-15-22L15-22L15-4Q34-2 33 12L-17 12Z", at: `translate(${x} ${y}) rotate(${tilt}) scale(${dir} 1)` });
const POSES = {
  idle: { la: [34, 156, 62, 186], ra: [166, 156, 138, 186], ll: [80, 250, 76, 298], rl: [120, 250, 124, 298] },
  spread: { la: [16, 134, -42, 124], ra: [184, 134, 242, 124], ll: [66, 248, 48, 298], rl: [134, 248, 152, 298], line: 1 },
  signal: { la: [28, 152, 22, 100], ra: [166, 156, 138, 186], ll: [80, 250, 76, 298], rl: [120, 250, 124, 298], prop: "ok" },
  grip: { la: [26, 92, 40, 22], ra: [174, 92, 160, 22], ll: [70, 252, 58, 298], rl: [130, 252, 142, 298], prop: "bar" },
  sight: { la: [40, 156, 14, 116], ra: [160, 140, 128, 86], ll: [80, 250, 70, 298], rl: [122, 250, 132, 298], prop: "scope" },
  lungs: { la: [40, 156, 84, 160], ra: [160, 156, 116, 160], ll: [80, 250, 72, 298], rl: [120, 250, 128, 298], prop: "bubbles" },
  voice: { la: [32, 154, 60, 184], ra: [164, 132, 152, 92], ll: [80, 250, 70, 298], rl: [122, 250, 134, 298], prop: "horn" },
  wits: { la: [44, 166, 84, 172], ra: [156, 166, 116, 172], ll: [54, 236, 104, 252], rl: [146, 236, 96, 252], prop: "book", sit: 1 },
  footing: { la: [30, 104, -14, 84], ra: [170, 104, 214, 84], ll: [84, 244, 92, 288], rl: [150, 226, 172, 268], prop: "buoy" },
  fortune: { la: [34, 156, 62, 186], ra: [170, 142, 176, 96], ll: [80, 250, 72, 298], rl: [120, 250, 130, 298], prop: "coin" },
  lamp: { la: [34, 156, 62, 186], ra: [168, 128, 196, 92], ll: [78, 250, 68, 298], rl: [122, 250, 132, 298], prop: "lamp" },
  rope: { la: [42, 160, 74, 172], ra: [158, 160, 126, 172], ll: [80, 250, 72, 298], rl: [120, 250, 128, 298], prop: "rope" },
  crate: { la: [36, 152, 58, 176], ra: [164, 152, 142, 176], ll: [80, 250, 70, 298], rl: [120, 250, 130, 298], prop: "crate" },
  aim: { la: [54, 158, 96, 142], ra: [160, 152, 118, 146], ll: [78, 250, 62, 298], rl: [124, 250, 136, 298], prop: "harpoon" },
};
const PROPS = {
  ok: (s, d) => d("M10 82Q16 68 26 76M30 80L34 62M22 78L20 58") ,
  bar: (s, d) => s("M-34 2H234V14H-34Z") + s("M-52-22H-30V38H-52ZM-74-12H-52V28H-74Z") + s("M230-22H252V38H230ZM252-12H274V28H252Z"),
  scope: (s, d) => s("M124 66L6 36L0 62L118 92Z") + s("M8 32L-22 22L-32 60L-2 68Z") + d("M44 46L38 72M84 56L78 82"),
  bubbles: () => [[150, 44, 9], [170, 18, 13], [152, -14, 7], [186, -26, 17], [160, -52, 10]].map(([x, y, r]) => `<circle class="l" cx="${x}" cy="${y}" r="${r}"/><path class="l" d="M${x - r * .4} ${y - r * .4}q${r * .2}-${r * .3} ${r * .5}-${r * .3}"/>`).join(""),
  horn: (s, d) => s("M134 60L150 50L212 14V108L150 82L134 78Z") + d("M150 52V80") + '<path class="l" d="M226 40q10 20 0 42M240 28q18 32 0 66"/>',
  book: (s, d) => s("M36 122L100 136L164 122V182L100 198L36 182Z") + d("M100 136V198M50 138L88 146M50 150L88 158M50 162L88 170M112 146L150 138M112 158L150 150M112 170L150 162"),
  buoy: (s, d) => s("M48 312L66 300H122L140 312Q140 352 94 352Q48 352 48 312Z") + d("M50 326H138") + '<path class="l" d="M10 346q16-12 32 0M146 346q16-12 32 0"/>',
  coin: (s, d) => s("M176 34a22 22 0 1 0 .1 0Z") + d("M176 44v22M168 50h16M166 60q10 10 20 0") + '<path class="l" d="M150 24l-10-8M176 20V6M202 24l10-8"/>',
  lamp: (s, d) => s("M184 96H214V104H220V142H178V104H184Z") + d("M190 108V138M208 108V138M184 96Q199 76 214 96") + '<path class="l" d="M164 122h-14M234 122h14M168 98l-10-8M230 98l10-8M168 148l-10 8M230 148l10 8"/>',
  rope: (s, d) => s("M100 142a36 30 0 1 0 .1 0Z") + d("M100 154a23 18 0 1 0 .1 0ZM100 164a11 8 0 1 0 .1 0ZM72 158l8 6M128 158l-8 6M74 190l8-6M126 190l-8-6"),
  crate: (s, d) => s("M44 140H156V214H44Z") + d("M44 158H156M44 196H156M62 158V196M138 158V196M62 196L138 158"),
  harpoon: (s, d) => s("M70 132H176L176 124L228 138L176 152V144H128L120 172H104L108 146H70Z") + d("M176 124V152M90 132V144"),
};
function diver(pose, phase = null) {
  let p = POSES[pose] || POSES.idle, bob = 0;
  if (phase !== null) { // walking, seen from the front quarter as in Fallout 4
    const s = Math.sin(phase), c = Math.cos(phase);
    bob = -Math.abs(c) * 5;
    p = { la: [48 + s * 6, 158, 44 + s * 24, 194 - Math.abs(s) * 6], ra: [152 + s * 6, 158, 156 + s * 24, 194 - Math.abs(s) * 6],
      ll: [86 - s * 14, 250 - Math.max(0, c) * 10, 80 - s * 26, 298 - Math.max(0, c) * 24], rl: [114 + s * 14, 250 - Math.max(0, -c) * 10, 120 + s * 26, 298 - Math.max(0, -c) * 24], step: s };
  }
  const limb = (x, y, [a, b, c, d], w) => ({ d: `M${x} ${y}Q${(a + x) / 2 + (a - (x + c) / 2) * .35} ${(b + y) / 2} ${a} ${b}T${c} ${d}`, w, pts: `M${x} ${y}L${a} ${b}L${c} ${d}` });
  const hy = p.sit ? 24 : 0;
  const back = [limb(84, 206 + hy, p.ll, 35), limb(116, 206 + hy, p.rl, 35)];
  const boots = p.sit ? [boot(p.ll[2] + 24, p.ll[3] + 6, 1, 0), boot(p.rl[2] - 24, p.rl[3] + 6, -1, 0)]
    : [boot(p.ll[2], p.ll[3], -1, p.step ? p.step * -14 : 0), boot(p.rl[2], p.rl[3], 1, p.step ? p.step * -14 : 0)];
  const arms = [limb(68, 126, p.la, 27), limb(132, 126, p.ra, 27)];
  const torso = { d: `M62 116Q100 100 138 116L134 ${212 + hy}Q100 ${224 + hy} 66 ${212 + hy}Z` };
  const collar = { d: "M58 108Q100 78 142 108L150 124Q100 146 50 124Z" };
  const head = { d: "M100 6a47 46 0 1 0 .1 0ZM88 8V-3H112V8Z" };
  const glove = ([, , x, y]) => ({ d: `M${x - 16} ${y}a16 16 0 1 0 32 0a16 16 0 1 0-32 0Z` });
  const gloves = [glove(p.la), glove(p.ra)];
  const S = (o) => `<path class="s" d="${o.d}"${o.at ? ` transform="${o.at}"` : ""}/>`;
  const L = (o) => `<path class="o" stroke-width="${o.w + 8}" d="${o.pts}"/><path class="f" stroke-width="${o.w}" d="${o.pts}"/>`;
  const D = (d) => `<path class="d" d="${d}"/>`;
  const ring = "M100 24a29 29 0 1 0 .1 0Z", face = "M88 43v7M112 43v7", lip = "M100 61Q92 54 85 60Q80 63 75 56Q77 72 88 71Q96 70 100 65Q104 70 112 71Q123 72 125 56Q120 63 115 60Q108 54 100 61Z";
  if (p.line) { // one contour around everything, face and porthole inside
    const all = [...back, ...arms], solid = [torso, collar, head, ...boots, ...gloves];
    const at = (o) => (o.at ? ` transform="${o.at}"` : "");
    return all.map((o) => `<path class="l" style="stroke-width:${o.w + 7}px" d="${o.pts}"/>`).join("") + solid.map((o) => `<path class="l" style="stroke-width:7px" d="${o.d}"${at(o)}/>`).join("")
      + all.map((o) => `<path class="o" stroke-width="${o.w}" d="${o.pts}"/>`).join("") + solid.map((o) => `<path class="k" d="${o.d}"${at(o)}/>`).join("")
      + `<path class="l" d="${ring}"/><path class="l" d="${face}"/><path class="l" style="stroke-width:2px" d="${lip}"/>`;
  }
  const prop = p.prop ? PROPS[p.prop](( d) => S({ d }), D) : "";
  const front = ["book", "rope", "crate", "harpoon"].includes(p.prop);
  return `<g transform="translate(0 ${bob.toFixed(1)})">` + back.map(L).join("") + boots.map(S).join("") + S(torso)
    + D(`M66 ${188 + hy}Q100 ${200 + hy} 134 ${188 + hy}M88 ${193 + hy}v14h24v-14M100 140V${186 + hy}`)
    + (front ? "" : arms.map(L).join("")) + S(collar) + D("M64 116v1M82 124v1M118 124v1M136 116v1") + S(head)
    + `<path class="k" d="${ring}"/><path class="l" d="${face}"/><path class="m" d="${lip}"/>` + D("M56 50h9M135 50h9M100 10v6M68 24l5 5M132 24l-5 5")
    + (front ? prop + arms.map(L).join("") : prop) + gloves.map(S).join("") + "</g>";
}
const fig = (pose, cls, box = { grip: "-74 -26 348 344", lungs: "-60 -70 320 388", footing: "-60 -4 320 360", signal: "-60 -4 320 320" }[pose] || "-60 -8 320 326") => `<svg class="art ${cls}" viewBox="${box}" aria-hidden="true">${diver(pose)}</svg>`;

/* ===================== small drawings, box 120×76 ===================== */
const ART = (() => {
  const s = (d) => `<path class="s" d="${d}"/>`, d = (x) => `<path class="d" d="${x}"/>`;
  return {
    flare: s("M8 14H78V34H62L70 66H48L40 40H8Z") + d("M8 24H60M44 40Q56 50 54 34M18 14V34"),
    pole: s("M2 58L92 18L96 26L6 66Z") + s("M90 20L112 2L116 12L104 18Q114 28 104 38L96 32Q102 28 94 26Z"),
    harpoon: s("M4 30H84V22L118 34L84 46V40H46L40 64H22L26 40H4Z") + d("M84 22V46M14 30V40M50 34H78"),
    charge: s("M26 10H94V66H26Z") + d("M26 22H94M26 54H94M60 30v16M52 38h16"),
    knife: s("M4 44L70 14Q88 10 84 24L18 54Z") + s("M78 14L114 4L118 14L84 28Z") + d("M22 44L70 22"),
    net: s("M10 24H64V44H10Z") + s("M64 16L112 4V64L64 52Z") + d("M64 28L112 20M64 40L112 48M80 12V56M96 8V60M20 24V44"),
    oar: s("M2 44L78 30L80 38L4 52Z") + s("M74 26L110 16Q122 22 112 34L78 44Z"),
    rocket: s("M10 34L70 24L104 36L70 48L10 40Z") + s("M10 34L2 22L24 30ZM10 40L2 52L24 44Z") + d("M70 24V48"),
    helmet: s("M60 4a32 32 0 1 0 .1 0Z") + s("M22 58Q60 40 98 58L104 72H16Z") + d("M60 18a18 18 0 1 0 .1 0ZM32 64v1M60 60v1M88 64v1"),
    suit: s("M40 4H80L108 18L98 38L84 32V72H36V32L22 38L12 18Z") + d("M60 8V70M44 40h10M66 40h10M36 60H84"),
    boots: s("M14 8H46V44L58 52V66H10Z") + s("M66 8H98V44L110 52V66H62Z") + d("M10 56H58M62 56H110M14 20H46M66 20H98"),
    cap: s("M18 46Q20 8 60 8Q100 8 102 46Z") + s("M10 46H110V64H10Z") + d("M26 48V62M42 48V62M58 48V62M74 48V62M90 48V62"),
    gloves: s("M16 70V34L10 18L20 14L26 28V6H36V26L40 4H50L48 28L56 12L64 18L52 46V70Z") + d("M16 58H52") + s("M70 70V40L98 34L112 46L108 56L96 52V70Z"),
    bandage: s("M36 38a24 24 0 1 0 48 0a24 24 0 1 0-48 0Z") + s("M72 54H114V68H60Z") + d("M52 38a8 8 0 1 0 16 0a8 8 0 1 0-16 0ZM60 22v6M44 38h6"),
    salts: s("M44 4H76V18H82L86 70H34L38 18H44Z") + d("M44 18H76M42 34H78V56H42ZM60 38v14M53 45h14"),
    water: s("M50 4H70V16Q84 22 84 36V70H36V36Q36 22 50 16Z") + d("M50 10H70M36 40H84M60 46q-9 10 0 14q9-4 0-14"),
    tin: s("M30 14Q60 2 90 14V62Q60 74 30 62Z") + d("M30 14Q60 26 90 14M40 42Q56 30 74 42Q56 54 40 42M74 42l8-6v12Z"),
    cake: s("M12 42L60 16L108 42L60 66Z") + d("M36 30L84 54M60 16V66M84 30L36 54"),
    jar: s("M36 16H84V70H36Z") + s("M32 6H88V18H32Z") + d("M44 36H76V56H44ZM52 46H68"),
    key: s("M8 38a18 18 0 1 0 36 0a18 18 0 1 0-36 0Z") + s("M42 32H112V44H106V58H96V44H88V54H80V44H42Z") + d("M18 38a8 8 0 1 0 16 0a8 8 0 1 0-16 0Z"),
    paper: s("M24 6H96V70H24Z") + d("M34 18H86M34 28H86M34 38H70M34 56q8-10 16 0t16 0t16 0"),
    coin: s("M60 6a32 32 0 1 0 .1 0Z") + d("M60 18v36M48 28h24M44 44q16 18 32 0"),
    spool: s("M20 10H100V66H20Z") + d("M44 28a10 10 0 1 0 .1 0ZM76 28a10 10 0 1 0 .1 0ZM44 58H76M20 18H100"),
    cork: s("M60 10a28 28 0 1 0 .1 0Z") + d("M60 28a10 10 0 1 0 .1 0ZM40 18l12 14M80 18L68 32M40 58l12-14M80 58L68 44"),
    gear: s("M52 4H68L70 14L82 20L92 14L102 26L95 36V42L102 52L92 62L82 58L70 64L68 74H52L50 64L38 58L28 62L18 52L25 42V36L18 26L28 14L38 20L50 14Z") + d("M60 28a11 11 0 1 0 .1 0Z"),
    rope: s("M60 6a40 32 0 1 0 .1 0Z") + d("M60 18a26 20 0 1 0 .1 0ZM60 29a12 9 0 1 0 .1 0ZM26 24l10 8M94 24l-10 8M26 54l10-8M94 54l-10-8"),
    lens: s("M60 6a30 32 0 1 0 .1 0Z") + d("M60 16a20 22 0 1 0 .1 0ZM50 30q4-8 12-6"),
    can: s("M30 24H78V70H30Z") + s("M40 24V12H60L110 4L112 12L66 24Z") + d("M30 38H78M54 44q-8 10 0 14q8-4 0-14"),
    cloth: s("M10 14Q40 2 60 14T110 14V58Q80 70 60 58T10 58Z") + d("M10 30Q40 18 60 30T110 30M34 10V56M84 18V64"),
    part: s("M6 28H86V20H114V54H86V46H6Z") + d("M20 28V46M34 28V46M96 20V54"),
    shells: s("M8 24H70L84 32L70 40H8Z") + s("M24 46H86L100 54L86 62H24Z") + d("M20 24V40M36 46V62M70 24V40M86 46V62"),
  };
})();
const draw = (k, cls = "item", box = "0 0 120 76") => `<svg class="art ${cls}" viewBox="${box}" aria-hidden="true">${ART[k]}</svg>`;
const G = (box, inner) => `<svg viewBox="${box}" aria-hidden="true" fill="currentColor">${inner}</svg>`;
const I = {
  up: G("0 0 20 18", '<path d="M2 9L10 2L18 9M2 16L10 9L18 16" fill="none" stroke="currentColor" stroke-width="2"/>'),
  down: G("0 0 20 18", '<path d="M2 2L10 9L18 2M2 9L10 16L18 9" fill="none" stroke="currentColor" stroke-width="2"/>'),
  tipUp: G("0 0 28 20", '<path d="M2 17L14 3L26 17" fill="none" stroke="currentColor" stroke-width="4"/>'),
  tipDown: G("0 0 28 20", '<path d="M2 3L14 17L26 3" fill="none" stroke="currentColor" stroke-width="4"/>'),
  aim: G("0 0 30 30", '<g fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="15" cy="15" r="8"/><path d="M15 1v8M15 21v8M1 15h8M21 15h8"/></g>'),
  shield: G("0 0 30 30", '<path d="M5 3H25V14Q25 24 15 28Q5 24 5 14Z"/>'),
  bolt: G("0 0 30 30", '<path d="M13 2H23L18 12H25L10 29L14 16H7Z"/>'),
  drop: G("0 0 30 30", '<path d="M15 2Q26 15 24 21Q21 29 15 29Q9 29 6 21Q4 15 15 2Z"/>'),
  weight: G("0 0 40 40", '<path d="M14 12a7 7 0 1 1 12 0H33L38 38H2L7 12ZM20 5a3.5 3.5 0 1 0 .1 0Z" fill-rule="evenodd"/>'),
  coin: G("0 0 40 40", '<path d="M20 2a18 18 0 1 0 .1 0ZM18 10h4v3h7v4h-7v12q6-1 8-7l3 6q-5 6-13 6t-13-6l3-6q2 6 8 7V17h-7v-4h7Z" fill-rule="evenodd"/>'),
  ammo: G("0 0 30 30", '<path d="M2 3H18L26 7L18 11H2ZM2 12H18L26 16L18 20H2ZM2 21H18L26 25L18 29H2Z"/>'),
  tick: G("0 0 24 24", '<path d="M3 13L9 20L21 3" fill="none" stroke="currentColor" stroke-width="4"/>'),
  person: G("0 0 30 30", '<path d="M15 1a5 5 0 1 0 .1 0ZM8 13H22V22H19V29H11V22H8Z"/>'),
  fork: G("0 0 30 30", '<path d="M6 2h2v9h2V2h2v9h2V2h2v11l-3 3v13H9V16l-3-3ZM19 2q7 3 5 15v12h-4V2Z"/>'),
  bed: G("0 0 30 30", '<path d="M1 6h3v10h22q3 0 3 4v6h-3v-4H4v4H1ZM6 11h7v4H6Z"/>'),
  smile: G("0 0 30 30", '<path d="M15 2a13 13 0 1 0 .1 0ZM9 10h3v4H9ZM18 10h3v4h-3ZM7 18h16q-2 7-8 7t-8-7Z" fill-rule="evenodd"/>'),
  dial: G("0 0 48 46", '<g fill="none" stroke="currentColor" stroke-width="4"><circle cx="24" cy="23" r="11"/><path d="M24 23L31 15"/></g>'),
  spool: G("0 0 48 46", '<path d="M8 11H40V35H8ZM17 18a4.5 4.5 0 1 0 .1 0ZM31 18a4.5 4.5 0 1 0 .1 0ZM16 30v2h16v-2Z" fill-rule="evenodd"/>'),
};
const star = (on) => `<svg viewBox="0 0 43 40" aria-hidden="true"><path d="M21.5 2L26.5 15H40L29 23.5L33 37.5L21.5 29.5L10 37.5L14 23.5L3 15H16.5Z" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"/></svg>`;

/* ===================== the tribute's own world ===================== */
const APTITUDES = [
  ["Grip", 6, "grip", "Grip is how much you can lift and how long you can hold it. It sets what you carry and how hard a boat hook lands."],
  ["Sight", 8, "sight", "Sight is what you notice before it notices you. It marks the shore on your chart and steadies a long shot."],
  ["Lungs", 7, "lungs", "Lungs decide how long you stay under. They set your health and what a deep wreck costs you."],
  ["Voice", 3, "voice", "Voice carries over wind and over arguments. It moves crowds and lowers prices on the quay."],
  ["Wits", 5, "wits", "Wits read tide tables, locks and strangers. They set how much you learn from each trip."],
  ["Footing", 4, "footing", "Footing keeps you upright on a wet deck. It sets your action points and how quietly you walk."],
  ["Fortune", 2, "fortune", "Fortune is the wind behind you. It sets what the net brings up when nobody is counting."],
];
const KNACKS = [
  ["Deep Breath", "lungs", ["You stay under 25% longer.", "You stay under 50% longer.", "You stay under twice as long and no longer lose health when you surface."]],
  ["Knot Master", "rope", ["Your nets hold 10% longer.", "Your nets hold 25% longer.", "Nothing you tie comes undone until you say so."]],
  ["Night Eyes", "lamp", ["A lamp reaches 20% further.", "A lamp reaches 40% further.", "You read a chart by starlight."]],
  ["Salvager", "crate", ["Wrecks give one more part.", "Wrecks give two more parts.", "Wrecks give three more parts and, now and then, a whole one."]],
  ["Old Charts", "sight", ["Quays appear on your map.", "Quays and wrecks appear on your map.", "Everything the old survey knew appears on your map."]],
];
const SKILLS = [
  ["Bargain", 22, "fortune", "Bargain sets the prices you get on the quay. The higher it is, the less you pay and the more they offer."],
  ["Boarding", 17, "aim", "Boarding is how well you fight at arm's length on something that moves."],
  ["Charts", 31, "sight", "Charts tells you how far away a place is and whether there is water enough to reach it."],
  ["Diving", 38, "lungs", "Diving sets how deep you can work and how fast you come back up."],
  ["First Aid", 19, "crate", "First Aid makes every bandage worth more health."],
  ["Harpoons", 24, "aim", "Harpoons covers everything that is fired with a line on the end of it."],
  ["Knots", 27, "rope", "Knots keeps boats, nets and prisoners where you left them."],
  ["Locks", 15, "wits", "Locks opens doors that the water did not."],
  ["Repairs", 29, "idle", "Repairs keeps your gear in good condition with parts from the junk you carry."],
  ["Signals", 18, "lamp", "Signals reads lamps, flags and radio, and answers in kind."],
  ["Speech", 12, "voice", "Speech is asking for something and leaving with it."],
];
const it = (n, q, w, v, ic, more = {}) => ({ n, q, w, v, ic, eq: false, fav: false, ...more });
const freshInventory = () => ({
  WEAPONS: [
    it("Flare Pistol", 1, 2.9, 64, "flare", { eq: true, cnd: 72, dmg: 18, ammo: "Flares", rate: 46, range: 83, acc: 60 }),
    it("Boat Hook", 1, 6.5, 30, "pole", { cnd: 55, dmg: 22, rate: 30, range: 12, acc: 70 }),
    it("Deck Gun", 1, 28.4, 512, "harpoon", { cnd: 40, dmg: 210, ammo: "Harpoons", rate: 4, range: 140, acc: 58 }),
    it("Depth Charge", 6, .5, 50, "charge", { cnd: 100, dmg: 150, rate: 1, range: 60, acc: 10 }),
    it("Gutting Knife", 1, 1, 15, "knife", { cnd: 88, dmg: 9, rate: 80, range: 4, acc: 90 }),
    it("Harpoon Rifle", 1, 14.2, 173, "harpoon", { cnd: 63, dmg: 65, ammo: "Harpoons", rate: 12, range: 119, acc: 72 }),
    it("Net Caster", 1, 12.7, 96, "net", { cnd: 47, dmg: 2, ammo: "Nets", rate: 6, range: 41, acc: 35 }),
    it("Old Oar", 1, 5.4, 8, "oar", { cnd: 22, dmg: 12, rate: 25, range: 10, acc: 65 }),
    it("Signal Rocket", 3, .5, 20, "rocket", { cnd: 100, dmg: 40, rate: 1, range: 160, acc: 20 }),
  ],
  APPAREL: [
    it("Brass Helmet", 1, 9, 120, "helmet", { eq: true, slot: "head", res: 10 }),
    it("Canvas Suit", 1, 7, 85, "suit", { eq: true, slot: "body", res: 6 }),
    it("Lead Boots", 1, 16, 40, "boots", { eq: true, slot: "feet", res: 4 }),
    it("Oilskin Coat", 1, 3.5, 60, "suit", { slot: "body", res: 8 }),
    it("Rubber Gloves", 1, .5, 12, "gloves", { slot: "hands", res: 1 }),
    it("Wool Cap", 1, .2, 9, "cap", { slot: "head", res: 1 }),
  ],
  AID: [
    it("Bandage", 3, .1, 25, "bandage", { hp: 25 }),
    it("Bilge Tonic", 1, .5, 14, "jar", { hp: 5, tox: -40 }),
    it("Fresh Water", 4, .5, 20, "water", { hp: 10 }),
    it("Kelp Cake", 5, .2, 6, "cake", { hp: 6 }),
    it("Limpet Stew", 1, .6, 11, "jar", { hp: 18, tox: 12 }),
    it("Purge Salts", 2, .1, 50, "salts", { hp: 0, tox: -120 }),
    it("Rain Water", 7, .5, 4, "water", { hp: 8, tox: 20 }),
    it("Tinned Herring", 6, .4, 9, "tin", { hp: 12, tox: 4 }),
  ],
  MISC: [
    it("Customs House Key", 1, 0, 0, "key"),
    it("Ledger Spool", 1, 0, 0, "spool"),
    it("Pier Token", 2, 0, 1, "coin"),
    it("Tide Table", 1, .1, 5, "paper"),
  ],
  JUNK: [
    it("Cork Float", 2, .2, 3, "cork", { parts: ["Cork"] }),
    it("Engine Gear", 1, 1.2, 8, "gear", { parts: ["Gear", "Steel"] }),
    it("Lamp Glass", 3, .3, 4, "lens", { parts: ["Glass"] }),
    it("Oil Can", 1, .8, 6, "can", { parts: ["Oil", "Tin"] }),
    it("Rope End", 4, .4, 2, "rope", { parts: ["Fibre"] }),
    it("Sail Cloth", 2, .9, 5, "cloth", { parts: ["Cloth", "Fibre"] }),
    it("Tin Mug", 2, .3, 2, "tin", { parts: ["Tin"] }),
    it("Wreck Bolt", 6, .1, 1, "part", { parts: ["Steel"] }),
  ],
  MODS: [it("Flare Long Barrel", 1, .7, 22, "part"), it("Weighted Net Hem", 1, 2, 18, "net")],
  AMMO: [
    it("Flares", 44, 0, 2, "rocket"),
    it("Harpoons", 22, .1, 4, "shells"),
    it("Nets", 6, .4, 9, "net"),
  ],
});
const QUESTS = [
  ["Low Water", "The tide goes out further than it should. The keeper at Lantern Quay wants to know what is under the third pier.", ["Search under the third pier at low tide", "Speak to the keeper", "Reach Lantern Quay"], "Lantern Quay"],
  ["A Lamp for Orrin", "Orrin will not cross the sound without a light. There may be one left in the customs house.", ["Find a lamp in the Customs House", "Get the key"], "Customs House"],
  ["The Quiet Bell", "The bell buoy off Gull Rock has not rung for nine days. Somebody has tied it.", ["Untie the bell buoy at Gull Rock"], "Gull Rock"],
];
const HARBOURS = [["Lantern Quay", [14, 11, 16, 6, 12, 13, 74]], ["Netmenders' Row", [6, 8, 9, 0, 4, 6, 61]], ["Sluice Farm", [3, 12, 5, 2, 2, 4, 55]]];
const HARBOUR_ROWS = [["person", "People"], ["fork", "Food"], ["drop", "Water"], ["bolt", "Power"], ["shield", "Defense"], ["bed", "Beds"], ["smile", "Mood"]];
const COUNTS = {
  General: [["Places Found", 9], ["Places Cleared", 3], ["Days Out", 41], ["Hours Slept", 212], ["Hours Waited", 37], ["Tokens Found", 318], ["Crates Opened", 27], ["Junk Hauled", 96], ["Books Read", 4], ["Doors Forced", 11]],
  Quest: [["Quests Finished", 5], ["Main Quests Finished", 1], ["Favours Finished", 4], ["Promises Broken", 1]],
  Combat: [["Raiders Beaten", 8], ["Eels Killed", 23], ["Gulls Scared", 140], ["Flares Fired", 61], ["Harpoons Lost", 9], ["Fights Avoided", 17], ["Best Shot", 118]],
  Crafting: [["Nets Mended", 12], ["Boats Patched", 3], ["Meals Cooked", 33], ["Tonics Mixed", 7], ["Mods Fitted", 2]],
  Crime: [["Locks Picked", 6], ["Pockets Picked", 0], ["Moorings Cut", 1], ["Fines Owed", 0]],
};
const NOTES = [
  ["Keeper's Log", false, "Third week of the long tide.\n\nThe water went out past the old road again and stayed out until noon. I could have walked to Gull Rock with dry socks.\n\nI did not. The bell stopped while I was looking at it, and I do not like being looked at back.\n\nIf you come by, bring lamp glass. I have oil for a month and nothing to burn it in."],
  ["Customs House Door Code", false, "Four turns left, two right, and lean on it.\n\nIf that fails, the window behind the scales was never fixed."],
  ["Recipe – Bilge Tonic", true, "One jar of rain water, a spoon of purge salts, mint if there is any.\n\nBoil it twice. Hold your nose once."],
  ["Orrin's Letter", false, "I said I would cross when there was a light and I meant it.\n\nMy sister thinks I am afraid of the sound. I am. She has never heard it answer.\n\nLeave the lamp with the keeper and I will come at slack water.\n\nOrrin"],
  ["Tide Marks", true, "North step, nine. Church door, eleven. Mill, fourteen and rising.\n\nThe mark on the mill was not there last year."],
  ["Schematics – Weighted Net", true, "Sew one wreck bolt every hand along the hem. Throw flat, not high. Pull when it goes quiet."],
];
const DEEDS = [["Quests Finished", 5], ["Places Found", 9], ["People Helped", 14], ["Raiders Beaten", 8], ["Eels Killed", 23], ["Locks Picked", 6], ["Bandages Used", 0], ["Tonics Drunk", 7], ["Salts Taken", 0], ["Nets Mended", 12], ["Days Out", 41]];
const PLACES = [["Lantern Quay", 1240, 760, "quay"], ["Customs House", 1010, 900, "house"], ["Gull Rock", 1660, 620, "bell"], ["Sluice Farm", 640, 560, "farm"], ["Netmenders' Row", 860, 1180, "house"], ["Old Mill", 430, 900, "farm"], ["Signal Hill", 1080, 420, "bell"], ["Drowned Church", 1380, 1220, "bell"], ["Ferry Stage", 1560, 960, "quay"], ["North Locks", 700, 270, "quay"], ["Salt Pans", 330, 1330, "farm"], ["Coalyard", 1130, 1470, "house"], ["Pump House", 910, 660, "house"], ["Eel Weir", 560, 1090, "quay"], ["Low Chapel", 1420, 430, "bell"], ["Breaker's Yard", 1290, 1040, "house"], ["Kelp Sheds", 1490, 1400, "farm"], ["Watchman's Hut", 890, 420, "house"], ["Rope Walk", 760, 820, "house"], ["East Light", 1700, 1290, "bell"], ["Mint Hollow", 620, 1420, "farm"], ["Tern Stairs", 1180, 1240, "quay"], ["Ice House", 1010, 230, "house"], ["Toll Bridge", 1000, 1080, "quay"]];
/* stations: name, tempo in ms, wave, notes in semitones over A3 (null = rest) */
const STATIONS = [
  ["Harbour Light Radio", 260, "triangle", [0, 7, 12, 7, 3, 7, 10, 7, -2, 5, 10, 5, 2, 5, 9, 5]],
  ["Tidal Service", 520, "sine", [12, null, 7, null, 9, null, 5, null, 3, null, 7, null, 0, null, null, null]],
];

/* ===================== tabs and state ===================== */
const TABS = {
  A: { STATS: ["Status", "Aptitudes", "Skills", "Knacks", "General"], ITEMS: ["Weapons", "Apparel", "Aid", "Misc", "Ammo"], DATA: ["Local Map", "World Map", "Quests", "Notes", "Radio"] },
  B: { STAT: ["STATUS", "APTITUDE", "KNACKS"], INV: ["WEAPONS", "APPAREL", "AID", "MISC", "JUNK", "MODS", "AMMO"], DATA: ["QUESTS", "WORKSHOPS", "STATS"], MAP: [], RADIO: [] },
};
/* Seen as a label, never open, in any frame we have (docs/pip-boy.md). */
const UNSEEN = { Knacks: 1, Quests: 1, Radio: 1, EFF: 1 };
const THEMES = { green: null, amber: "238 171 68", blue: "79 180 255", white: "226 242 234" };
const S = {
  model: "B", tab: { A: "STATS", B: "STAT" }, sub: { STATS: "Status", ITEMS: "Weapons", DATA_A: "Notes", STAT: "STATUS", INV: "WEAPONS", DATA: "QUESTS" },
  sel: {}, rank: [1, 2, 1, 1, 3], inv: freshInventory(), hp: 96, maxHp: 120, tox: 140, ap: 85, parts: false, sort: 0, unread: false, note: NOTES.map((n) => n[1]),
  tuned: -1, quest: 0, theme: "green", sound: false, used: { Bandage: 0, "Purge Salts": 0 },
  map: { x: 1160, y: 760, z: 1, local: false, near: 0, me: [1010, 960] }, cur: [1240, 760], boot: null, t: 0,
};
const T = () => S.tab[S.model];
const subKey = () => (S.model === "A" && T() === "DATA" ? "DATA_A" : T());
const V = () => S.sub[subKey()] || T();
const cat = () => V().toUpperCase();
const isInv = () => T() === "INV" || T() === "ITEMS";
const isMap = () => V() === "MAP" || V() === "World Map" || V() === "Local Map";
const key = () => S.model + T() + V() + (cat() === "JUNK" && S.parts ? "+" : "");
const sel = () => S.sel[key()] || 0;
const clean = (n) => Math.round(n * 10) / 10;
const carried = () => Math.round(Object.values(S.inv).flat().reduce((a, i) => a + i.w * i.q, 0));
const resist = () => S.inv.APPAREL.reduce((a, i) => a + (i.eq ? i.res : 0), 0);
const weapon = () => S.inv.WEAPONS.find((i) => i.eq);
const parts = () => [...new Set(S.inv.JUNK.flatMap((i) => i.parts))].sort().map((p) => ({ n: p, q: S.inv.JUNK.reduce((a, i) => a + (i.parts.includes(p) ? i.q : 0), 0) }));
const qty = (i) => i.n + (i.q > 1 ? ` (${i.q})` : "");

/* the list each screen shows; [] when it has none */
function rows() {
  const v = V();
  if (isInv()) return cat() === "JUNK" && S.parts ? parts() : S.inv[cat()];
  if (S.model === "A") return { Status: ["CND", "TOX", "EFF"], Aptitudes: APTITUDES, Skills: SKILLS, General: DEEDS, Notes: NOTES.filter((n, i) => !S.unread || !S.note[i]) }[v] || [];
  return { APTITUDE: APTITUDES, KNACKS, QUESTS, WORKSHOPS: HARBOURS, STATS: Object.keys(COUNTS), RADIO: STATIONS }[v] || [];
}

/* ===================== screens ===================== */
const list = (cls, html, label) => `<div class="list ${cls}" id="list" role="listbox" aria-label="${label}">${html}</div>`;
const row = (i, text, value = "", mark = "", cls = "") => `<button type="button" class="row ${cls}" role="option" aria-selected="${i === sel()}" tabindex="${i === sel() ? 0 : -1}" data-act="row:${i}">${mark}<span>${esc(text)}</span>${value === "" ? "" : `<b>${value}</b>`}</button>`;
const chevs = (cls = "", id = "list") => `<button type="button" class="chev up ${cls}" id="${id}-up" data-act="${id === "list" ? "wheel" : "roll"}:-1" aria-label="Up" tabindex="-1">${S.model === "A" ? I.tipUp : I.up}</button><button type="button" class="chev dn ${cls}" id="${id}-dn" data-act="${id === "list" ? "wheel" : "roll"}:1" aria-label="Down" tabindex="-1">${S.model === "A" ? I.tipDown : I.down}</button>`;
const btn = (act, text, ok = true) => `<button type="button" data-act="${act}" aria-disabled="${!ok}">${text}</button>`;
const invRows = () => rows().map((i, k) => row(k, qty(i) + (i.fav ? " ·" : ""), "", i.eq || S.model === "A" && k === sel() && (i.slot || i.dmg || i.hp !== undefined) ? '<i class="eq"></i>' : "", i.eq ? "on" : "")).join("");
const limbs = (at) => at.map(([x, y, c]) => `<div class="limb ${c || ""}" style="left:${x}px;top:${y}px"><i></i></div>`).join("");
const sign = (a, b) => { const r = (a - b) / Math.max(1, Math.min(a, b)), n = Math.abs(r) > 1 ? 3 : Math.abs(r) > .4 ? 2 : Math.abs(r) > .05 ? 1 : 0; return `<em>${(r > 0 ? "+" : "–").repeat(n)}</em>`; };
const cell = (k, v, cmp = "", cls = "") => `<div class="${cls}"><span>${k}</span><b>${v}</b>${cmp}</div>`;

function itemTable(i) {
  const w = weapon(), c = (a, k) => (w && w !== i ? sign(k === "w" ? w.w : a, k === "w" ? a : w[k] || 0) : "");
  const tail = cell("Weight", clean(i.w), i.dmg ? c(i.w, "w") : "") + cell("Value", i.v, i.dmg ? c(i.v, "v") : "");
  if (i.dmg) return cell("Damage", I.aim + i.dmg, c(i.dmg, "dmg"), "cut") + (i.ammo ? cell(I.ammo + i.ammo, (S.inv.AMMO.find((a) => a.n === i.ammo) || { q: 0 }).q) : "") + cell("Fire Rate", i.rate, c(i.rate, "rate")) + cell("Range", i.range, c(i.range, "range")) + cell("Accuracy", i.acc, c(i.acc, "acc")) + tail;
  if (i.res) return cell("DMG Resist", i.res) + tail;
  if (i.hp !== undefined) return (i.hp ? cell("HP", "+" + i.hp) : "") + (i.tox ? cell("Toxins", (i.tox > 0 ? "+" : "–") + Math.abs(i.tox)) : "") + tail;
  return tail;
}
const have = (n) => S.inv.AID.find((i) => i.n === n) || { q: 0 };
const PAGES_B = {
  STATUS: () => limbs([[695, 302], [530, 434], [850, 434], [530, 603], [850, 603], [695, 662]])
    + `<svg class="art walker" viewBox="-10 -4 220 320" role="img" aria-label="A diver in a brass helmet, walking" id="walker">${diver("idle", .9)}</svg>`
    + [[517, 84, draw("flare", "", "-4 -10 90 92"), ""], [606, 49, I.aim, weapon() ? weapon().dmg : 0], [679, 84, draw("helmet", "", "8 -14 104 100"), ""], [767, 49, I.shield, resist()], [821, 49, I.bolt, 20], [874, 48, I.drop, 10]]
      .map(([x, w, svg, v]) => `<div class="mini ${v === "" ? "" : "v"}" style="left:${x}px;width:${w}px">${svg}<span>${v}</span></div>`).join("")
    + `<div class="btns">${btn("quick:Bandage", `BANDAGE (${have("Bandage").q})`, have("Bandage").q && S.hp < S.maxHp)}${btn("quick:Purge Salts", `SALTS (${have("Purge Salts").q})`, have("Purge Salts").q && S.tox > 0)}</div>`,
  APTITUDE: () => { const a = APTITUDES[sel()]; return list("", APTITUDES.map((r, i) => row(i, r[0], r[1])).join(""), "Aptitudes") + fig(a[2], "fig") + `<p class="desc">${a[3]}</p>`; },
  KNACKS: () => { const k = KNACKS[sel()], r = S.rank[sel()]; return list("", KNACKS.map((x, i) => row(i, x[0])).join(""), "Knacks") + fig(k[1], "fig")
    + `<div class="stars" role="img" aria-label="Rank ${r} of 3">${[1, 2, 3].map((n) => star(n <= r)).join("")}</div><p class="desc">${k[2][r - 1]}</p><div class="btns">${btn("rank:-1", "PREV RANK", r > 1)}${btn("rank:1", "NEXT RANK", r < 3)}</div>`; },
  QUESTS: () => { const q = QUESTS[sel()]; return list("short", QUESTS.map((x, i) => row(i, x[0], "", i === S.quest ? '<i class="eq"></i>' : "")).join(""), "Quests") + `<p class="desc top">${q[1]}</p><div class="goals">${q[2].map((g, i) => `<div class="${i ? "" : "now"}">${i ? I.tick : ""}${g}</div>`).join("")}</div><div class="btns">${btn("onmap", "SHOW ON MAP")}</div>`; },
  WORKSHOPS: () => list("comp", HARBOURS.map((h, i) => row(i, h[0])).join(""), "Workshops") + `<div class="tbl top">${HARBOUR_ROWS.map(([ic, n], i) => cell(I[ic] + n, HARBOURS[sel()][1][i])).join("")}</div><div class="btns">${btn("onmap", "SHOW ON MAP")}</div>`,
  STATS: () => list("short", Object.keys(COUNTS).map((c, i) => row(i, c)).join(""), "Categories") + `<div class="list count" id="page" role="group" aria-label="Counters">${Object.values(COUNTS)[sel()].map(([n, v]) => `<div><span>${n}</span><b>${v}</b></div>`).join("")}</div>` + chevs("r", "page"),
  MAP: () => '<canvas class="chart" id="chart" role="img" aria-label="Map of the drowned coast. Drag or use the arrow keys to move, plus and minus to zoom."></canvas>',
  RADIO: () => list("short dimrow", STATIONS.map((s, i) => row(i, s[0], "", i === S.tuned ? '<i class="eq"></i>' : "")).join(""), "Stations") + scope(),
};
function inventoryB() {
  const r = rows(), i = r[sel()], junk = cat() === "JUNK";
  const acts = junk && S.parts ? btn("parts", "ITEM VIEW") : junk ? btn("drop", "DROP", !!i) + btn("parts", "COMPONENT VIEW") + btn("sort", "SORT", r.length > 1) : btn("drop", "DROP", !!i) + btn("fav", "FAV", !!i) + btn("sort", "SORT", r.length > 1);
  let side = "";
  if (junk && S.parts) side = i ? `<p class="made">${S.inv.JUNK.filter((x) => x.parts.includes(i.n)).map((x) => x.n).join("<br>")}</p>` : "";
  else if (i) side = (cat() === "APPAREL" ? fig("idle", "item", "-60 -8 320 326") : draw(i.ic)) + (junk ? `<p class="parts">${i.parts.join("<br>")}</p>` : "") + `<div class="tbl">${itemTable(i)}</div>`;
  return list(junk && S.parts ? "comp" : "inv", S.parts && junk ? r.map((p, k) => row(k, qty(p))).join("") : invRows(), V()) + chevs() + side + `<div class="btns">${acts}</div>`;
}
function footB() {
  const cells = (a, b, c) => `<div class="f1">${a}</div><div class="f2">${b}</div><div class="f3">${c}</div>`;
  if (T() === "STAT") return `<div class="f1">HP&nbsp; ${S.hp}/${S.maxHp}</div><div class="f3">LEVEL 6 <span class="bar"><i style="width:38%"></i></span></div><div class="f1" style="justify-content:flex-end">AP&nbsp; ${S.ap}/${S.ap}</div>`;
  if (T() === "INV") return cells(`${I.weight}${carried()}/240`, `${I.coin}318`, cat() === "AID" ? `HP <span class="bar"><i style="width:${S.hp / S.maxHp * 100}%"></i></span>`
    : cat() === "WEAPONS" && weapon() ? `<span style="margin-left:auto;display:flex;align-items:center;gap:10px">${draw("flare", "", "4 8 80 62")}${I.aim}${weapon().dmg}</span>` : cat() === "APPAREL" ? `<span style="margin-left:auto;display:flex;align-items:center;gap:8px">${I.shield}${resist()} ${I.bolt}20 ${I.drop}10</span>` : "");
  if (T() === "RADIO") return '<div class="f3"></div>';
  return cells("11.04.2131", "5:40 PM", T() === "MAP" ? `<button type="button" class="mapbtn" data-act="local">${S.map.local ? "WORLD MAP" : "LOCAL MAP"}</button>` : "");
}
function scope() {
  let ticks = "";
  for (let i = 0; i < 40; i++) ticks += `M${5 + i * 7.1} 294v${i % 4 ? -5 : -10}`;
  for (let i = 0; i < 40; i++) ticks += `M287 ${10 + i * 7.1}h${i % 4 ? -7 : -11}`;
  return `<svg class="scope" viewBox="0 0 292 298" aria-hidden="true"><path d="M2 294H288V3${ticks}" fill="none" stroke="currentColor" stroke-width="2" opacity=".6"/><path id="wave" d="${wave(0)}" fill="none" stroke="currentColor" stroke-width="3"/></svg>`;
}
/* 37 px a cycle, each with its own height (A-, APP 6:01) */
function wave(t) {
  let d = "";
  for (let x = 8; x <= 270; x += 2) {
    const p = (x - 8) / 37 + t * 1.6, n = Math.floor(p), h = 82 + 28 * Math.sin(n * 2.4 + 1.2) * Math.cos(n * .9);
    d += `${d ? "L" : "M"}${x} ${(136 - Math.sin((p + .52) * Math.PI * 2) * h).toFixed(1)}`;
  }
  return d;
}

const PAGES_A = {
  Status: () => {
    const act = (k, i) => `${btn("quick:" + k, `${k} (${i})`, i && (k === "Bandage" ? S.hp < S.maxHp : S.tox > 0))}`;
    const tri = list("tri", ["CND", "TOX", "EFF"].map((n, i) => row(i, n).replace("<button", UNSEEN[n] ? '<button aria-disabled="true"' : "<button")).join(""), "Condition");
    if (sel() === 1) {
      const x = 544 + S.tox / 1000 * 512; let t = "";
      for (let i = 0; i <= 20; i++) t += `M${544 + i * 25.6} 47v${i % 5 ? 8 : 22}`;
      return tri + `<div class="acts">${act("Purge Salts", have("Purge Salts").q)}</div><svg class="tox" viewBox="0 0 1096 160" role="img" aria-label="Toxins ${S.tox} of 1000"><path d="M0 47H364V100M382 47H1090V110${t}" fill="none" stroke="rgb(var(--p) / .85)" stroke-width="4"/><path d="M528 47h18v16ZM1054 47h22l-22 16Z" fill="rgb(var(--p) / .85)"/><path d="M${x} 145V92M${x - 11} 104L${x} 88L${x + 11} 104" fill="none" stroke="rgb(var(--p) / .85)" stroke-width="5"/><text x="4" y="92">TOX RESIST</text><text x="340" y="92" text-anchor="end">10%</text><text x="386" y="92">TOXINS</text><text x="800" y="32" text-anchor="middle">500</text><text x="1056" y="32" text-anchor="middle">1000</text></svg>`;
    }
    return tri + `<svg class="art span" viewBox="-62 -6 324 324" role="img" aria-label="Outline of a diver with open arms">${diver("spread")}</svg>${limbs([[593, 170], [347, 315, "l"], [826, 313, "r"], [592, 404], [345, 598, "l"], [822, 598, "r"]])}<p class="who">Mara Voss · Level 6</p><div class="acts">${act("Bandage", have("Bandage").q)}</div>`;
  },
  Aptitudes: () => { const a = APTITUDES[sel()]; return list("", APTITUDES.map((r, i) => row(i, r[0], r[1])).join(""), "Aptitudes") + fig(a[2], "fig") + `<p class="desc">${a[3]}</p>`; },
  Skills: () => { const a = SKILLS[sel()]; return list("", SKILLS.map((r, i) => row(i, r[0], r[1])).join(""), "Skills") + chevs() + fig(a[2], "fig") + `<p class="desc">${a[3]}</p>`; },
  General: () => list("wide", DEEDS.map((r, i) => row(i, r[0], { "Bandages Used": S.used.Bandage, "Salts Taken": S.used["Purge Salts"] }[r[0]] ?? r[1])).join(""), "Counters") + chevs() + `<div class="soul">Steady${fig("idle", "")}Shorewalker</div>`,
  Notes: () => { const r = rows(), n = r[sel()]; return list("notes", r.map((x, i) => row(i, x[0], "", "", S.note[NOTES.indexOf(x)] ? "read" : "")).join(""), "Notes") + `<button type="button" class="toggle" data-act="unread" aria-pressed="${S.unread}">${S.unread ? "Show All Notes" : "Show Unread Notes"}</button>` + chevs() + (n ? `<p class="list note" id="page" tabindex="0">${esc(n[2])}</p>` + chevs("r", "page") : ""); },
  "World Map": () => '<canvas class="chart" id="chart" role="img" aria-label="Map of the drowned coast. Arrow keys move the bracket."></canvas>',
};
PAGES_A["Local Map"] = PAGES_A["World Map"];
function inventoryA() {
  const i = rows()[sel()], box = (x, y, w, a, b) => `<div class="box" style="left:${x}px;top:${y}px;width:${w}px"><span>${a}</span>${b === undefined ? "" : `<span>${b}</span>`}</div>`;
  let side = "";
  if (i) {
    side = draw(i.ic) + (i.dmg ? box(583, 498, 187, "DAM", i.dmg) : i.res ? box(583, 498, 187, "RES", i.res) : "") + box(787, 562, 187, "WG", i.w ? clean(i.w) : "--") + box(988, 562, 181, "VAL", i.v || "--");
    if (i.dmg) side = side.replace("top:498px", "top:562px") + `<div class="box" style="left:583px;top:632px;width:586px"><span>CND</span><u><i style="width:${i.cnd}%"></i></u><span>${i.ammo ? `${i.ammo} (${S.inv.AMMO.find((a) => a.n === i.ammo).q})` : "--"}</span></div>`;
    else if (i.res) side = side.replace("top:498px", "top:562px");
    else if (i.hp !== undefined) side += box(583, 632, 586, "EFFECTS", [i.hp && `HP +${i.hp}`, i.tox && `TOX ${i.tox > 0 ? "+" : "-"}${Math.abs(i.tox)}`].filter(Boolean).join(", "));
  }
  const verb = i && (i.dmg || i.res ? (i.eq ? "Take off" : "Equip") : i.hp !== undefined ? "Use" : "");
  return list("inv", invRows(), V()) + chevs() + side + `<div class="acts">${verb ? btn("row:" + sel(), verb) : ""}${i ? btn("drop", "Drop") : ""}</div>`;
}
function headA() {
  const c = (x, w, a, b) => `<div class="cell" style="left:${x}px;width:${w}px"><span>${a}</span><span>${b}</span></div>`;
  const near = V() === "Local Map" ? PLACES[S.map.near][0] : "Saltmere Sound";
  return `<div class="cor"></div><div class="ttl">${T()}</div>` + (T() === "STATS" ? c(361, 151, "&nbsp;LVL", 6) + c(525, 199, "HP", `${S.hp}/${S.maxHp}`) + c(739, 172, "AP", `${S.ap}/${S.ap}`) + c(925, 246, "XP", "2140/3600")
    : T() === "ITEMS" ? c(349, 207, "Wg", `${carried()}/240`) + c(571, 188, "HP", `${S.hp}/${S.maxHp}`) + c(777, 134, "DR", resist()) + c(926, 244, "Tokens", 318)
      : c(327, 595, "", near) + c(934, 236, "", "11.04.31, 5:40"));
}
const headB = () => `<div class="rule" id="rule"></div>` + `<button type="button" class="sq" style="left:278px" data-act="theme:next" aria-label="Screen colour">${I.dial}</button>`
  + Object.keys(TABS.B).map((t, i) => `<button type="button" class="tab" id="tab-${t}" style="left:${[392, 538, 654, 802, 935][i]}px" data-act="tab:${t}" role="tab" aria-selected="${t === T()}">${t}</button>`).join("")
  + `<button type="button" class="sq" style="right:282px" data-act="restart" aria-label="Restart">${I.spool}</button>`;
function subs() {
  const all = TABS[S.model][T()], at = all.indexOf(V());
  return all.map((s, i) => `<button type="button" class="sub" id="sub-${i}" data-act="sub:${s}" data-d="${Math.abs(i - at)}" aria-current="${i === at}"${S.model === "A" && UNSEEN[s] ? ' aria-disabled="true"' : ""}>${s}</button>`).join(S.model === "A" ? '<i class="dash"></i>' : "");
}

/* boot of model B: five steps, as in the E3 and app clips */
const ROM = ["COPYRIGHT 2094 OSTRANDER WORKS(R)", "LOADER V2.3", "EXEC VERSION 15.04", "48k RAM SYSTEM", "29184 BYTES FREE", "NO SPOOL FOUND", "LOAD ROM(1): SALTMERE 131"];
const STREAM = Array.from({ length: 90 }, (_, i) => ["0x0000B2 0x00000000000000000 sound the hull 0 0x00004F", "start ballast check 1 0 0x000011 0x0000000000000000 PUMP", "0x00000000000000000 1 0 0x00001C PUMP open valve0 0x0000B2", "tide table loaded0 0x0000B2 0x00000000000000000 1 0", "0x000007 0x000000000000C41E PUMP starting lamp0 0x0000B2"][(i * 3 + (i >> 2)) % 5]).join(" ");
const T0 = 2.6, T1 = 3.2, CPS = 26, TEND = T1 + ROM.join("").length / CPS + .9, FIN = TEND + 3.4;
function bootPage(t) {
  if (t < T0) return `<div class="boot stream"><div style="transform:translateY(${(811 - t / T0 * 3000).toFixed(0)}px)">${STREAM}</div></div>`;
  if (t < TEND) {
    let n = Math.max(0, Math.floor((t - T1) * CPS)), text = "";
    for (const l of ROM) { if (n <= 0) break; text += (text ? "\n" : "") + l.slice(0, n); n -= l.length; }
    return `<div class="boot sys">************* BRASSARD(R) V15.0.4 *************\n\n\n\n${text}<span class="cur"></span></div>`;
  }
  return `<div class="boot fig0"><svg class="art" viewBox="-30 0 260 320">${diver(t > TEND + 1.3 ? "signal" : "idle")}</svg><span>SURFACING...</span></div>`;
}

/* ===================== render ===================== */
const cache = {};
const put = (id, html) => { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; } };
function render() {
  const A = S.model === "A", old = $("list"), keep = old && old.dataset && old.dataset.k === key() ? old.scrollTop : 0;
  let focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.act : null;
  if (/^row:/.test(focus)) focus = "row:" + sel(); // focus goes with the selection
  $("dev").className = A ? "dev ma" : "dev mb";
  const p = THEMES[S.theme];
  if (p) $("dev").style.setProperty("--p", p); else $("dev").style.removeProperty("--p");
  put("case", A ? caseA() : caseB());
  put("ctl", controls());
  for (const m of ["A", "B"]) $("model-" + m).setAttribute("aria-pressed", String(S.model === m));
  for (const t of Object.keys(THEMES)) $("theme-" + t).setAttribute("aria-pressed", String(S.theme === t));
  $("sound").setAttribute("aria-pressed", String(S.sound)); $("sound").textContent = "Sound: " + (S.sound ? "on" : "off");
  $("hint").textContent = hint();
  if (S.boot !== null) { put("head", ""); put("subrow", ""); put("foot", ""); $("body").className = "v-boot"; put("body", bootPage(S.boot)); return; }
  put("head", A ? headA() : headB());
  put("subrow", subs());
  put("body", isInv() ? (A ? inventoryA() : inventoryB()) : (A ? PAGES_A : PAGES_B)[V()]());
  $("body").className = "v-" + V().toLowerCase().replace(" ", "-") + (isInv() ? " inv" : "");
  put("foot", A ? "" : footB());
  settle(keep);
  if (focus && (document.activeElement.dataset || {}).act !== focus) { const f = document.querySelector(`#dev [data-act="${focus}"]`); if (f) f.focus({ preventScroll: true }); }
  if (isMap()) drawMap();
}
/* what needs the measured size of the drawn text */
function settle(keep) {
  const l = $("list"), on = $("tab-" + T()), row = on && $("subrow"), at = TABS[S.model][T()].indexOf(V()), sub = $("sub-" + at);
  if (S.model === "B" && on && on.offsetWidth) {
    const x = on.offsetLeft - $("rule").offsetLeft;
    $("rule").style.setProperty("--a", x - 14 + "px"); $("rule").style.setProperty("--b", x + on.offsetWidth + 14 + "px");
    if (sub) row.style.transform = `translateX(${on.offsetLeft + on.offsetWidth / 2 - $("subs").offsetLeft - sub.offsetLeft - sub.offsetWidth / 2}px)`;
  } else if (row) row.style.transform = "";
  if (l && l.dataset) {
    l.dataset.k = key(); l.scrollTop = keep;
    const r = l.children && l.children[sel()];
    if (r) { if (r.offsetTop < l.scrollTop) l.scrollTop = r.offsetTop; else if (r.offsetTop + r.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTop = r.offsetTop + r.offsetHeight - l.clientHeight; }
  }
  arrows();
}
function arrows() {
  for (const id of ["list", "page"]) {
    const l = $(id), u = $(id + "-up"), d = $(id + "-dn");
    if (!l || !u || !d) continue;
    u.hidden = !(l.scrollTop > 2); d.hidden = !(l.scrollTop + l.clientHeight < l.scrollHeight - 2);
  }
}
const say = (t) => { $("note").textContent = t; };
function hint() {
  if (S.boot !== null) return "Any key or click: skip the start.";
  const common = S.model === "A" ? "1–3 lit buttons · ←→ tabs · " : "1–5 tabs · ←→ sub-tabs · ";
  if (isMap()) return S.model === "A" ? "Arrows, click or drag: move the bracket · Enter: travel there · , and . change tab · 1–3 lit buttons" : "Arrows or drag: move · + and – or wheel: zoom · Enter: travel · L: local map · 1–5 tabs";
  return common + "↑↓ list" + (isInv() ? " · Enter: use or equip · D: drop" + (S.model === "B" ? " · F: favourite · S: sort" : "") : V() === "RADIO" ? " · Enter: tune in or out" : "") + " · C: screen colour" + (S.model === "B" ? " · R: restart" : "");
}

/* ===================== actions ===================== */
function setTab(t) { S.tab[S.model] = t; click(420); render(); }
function setSub(s) {
  if (S.model === "A" && UNSEEN[s]) return say(`«${s}» is on the game's screen, but no frame we have shows it open. It is not built.`);
  S.sub[subKey()] = s; click(620); render();
}
function step(d) { // next sub-tab; model A jumps over the unseen ones
  const all = TABS[S.model][T()].filter((s) => S.model === "B" || !UNSEEN[s]), i = all.indexOf(V()) + d;
  if (all[i]) setSub(all[i]);
}
function pick(i) {
  const r = rows(); if (!r.length) return;
  i = clamp(i, 0, r.length - 1);
  if (S.model === "A" && V() === "Status" && i === 2) return say("«EFF» is on the game's screen, but no frame we have shows it open. It is not built.");
  S.sel[key()] = i;
  if (V() === "Notes") S.note[NOTES.indexOf(r[i])] = true;
  click(880); render();
}
function use(i) {
  const v = V(), o = rows()[i]; if (!o) return;
  if (v === "RADIO") return tune(S.tuned === i ? -1 : i);
  if (v === "QUESTS") { S.quest = i; say(`${o[0]} is now your active quest.`); return render(); }
  if (!isInv() || S.parts && cat() === "JUNK") return;
  if (o.dmg || o.res) {
    const was = o.eq;
    S.inv[cat()].forEach((x) => { if (x === o || o.dmg || x.slot === o.slot) x.eq = false; });
    o.eq = !was; say(`${o.n} ${o.eq ? "equipped" : "taken off"}.`); click(300); return render();
  }
  if (o.hp !== undefined) return consume(o);
}
function consume(o) {
  if (!o || !o.q) return;
  if (!(o.hp && S.hp < S.maxHp) && !(o.tox < 0 && S.tox > 0)) return say(`${o.n} would do nothing now.`);
  S.hp = clamp(S.hp + (o.hp || 0), 0, S.maxHp); S.tox = clamp(S.tox + (o.tox || 0), 0, 1000);
  if (o.n in S.used) S.used[o.n]++;
  say(`${o.n} used. HP ${S.hp}/${S.maxHp}, toxins ${S.tox}.`); take(o); click(240); render();
}
function take(o) {
  o.q--;
  for (const k of Object.keys(S.inv)) if (!o.q) S.inv[k] = S.inv[k].filter((x) => x !== o);
  const n = rows().length; if (sel() >= n) S.sel[key()] = Math.max(0, n - 1);
}
function drop() { const o = isInv() && !(S.parts && cat() === "JUNK") && rows()[sel()]; if (!o) return; if (o.q === 1) o.eq = false; say(`${o.n} dropped.`); take(o); click(180); render(); }
function sortItems() {
  if (!isInv() || S.model === "A" || S.parts && cat() === "JUNK") return;
  S.sort = (S.sort + 1) % 3; const l = S.inv[cat()], o = l[sel()];
  l.sort([(a, b) => a.n.localeCompare(b.n), (a, b) => b.v - a.v, (a, b) => b.w - a.w][S.sort]);
  S.sel[key()] = Math.max(0, l.indexOf(o)); say("Sorted by " + ["name", "value", "weight"][S.sort] + "."); render();
}
const ACT = {
  model: (m) => { S.model = m; S.boot = null; say(""); fit(); render(); },
  theme: (t) => { const k = Object.keys(THEMES); S.theme = t === "next" ? k[(k.indexOf(S.theme) + 1) % k.length] : t; render(); },
  sound: () => { S.sound = !S.sound; click(660); play(); render(); },
  tab: setTab, sub: setSub, step: (d) => step(+d),
  row: (i) => (+i === sel() ? use(+i) : pick(+i)),
  wheel: (d) => (isMap() ? (S.model === "A" ? move(0, +d) : zoom(d < 0 ? 1.25 : .8)) : pick(sel() + +d)),
  roll: (d) => { const l = $("page"); if (l) { l.scrollTop += d * 70.4 * 2; arrows(); } },
  rank: (d) => { const i = sel(), r = clamp(S.rank[i] + +d, 1, 3); if (r !== S.rank[i]) { S.rank[i] = r; click(700); render(); } },
  quick: (n) => consume(S.inv.AID.find((i) => i.n === n)),
  drop, sort: sortItems,
  fav: () => { const o = isInv() && rows()[sel()]; if (o && o.w !== undefined) { o.fav = !o.fav; render(); } },
  parts: () => { S.parts = !S.parts; render(); },
  unread: () => { S.unread = !S.unread; S.sel[key()] = 0; render(); },
  local: () => { S.map.local = !S.map.local; render(); },
  onmap: () => { const n = V() === "QUESTS" ? QUESTS[sel()][3] : HARBOURS[sel()][0]; go(PLACES.findIndex((p) => p[0] === n)); S.map.local = false; setTab("MAP"); },
  tune: (d) => tune((S.tuned + +d + STATIONS.length + 1) % (STATIONS.length + 1) === STATIONS.length ? -1 : (S.tuned + +d + STATIONS.length + 1) % (STATIONS.length + 1)),
  restart: () => restart(),
};
function act(a) {
  if (S.boot !== null && !/^(model|theme|sound)/.test(a)) return skip();
  const i = a.indexOf(":"), f = ACT[i < 0 ? a : a.slice(0, i)];
  if (f) f(i < 0 ? "" : a.slice(i + 1));
}
function restart() { S.model = "B"; S.tab.B = "STAT"; S.sub.STAT = "STATUS"; if (calm) { say("Restarted."); S.boot = null; } else { S.boot = 0; say(""); } render(); run(); }
function skip() { S.boot = null; render(); }

/* ===================== radio ===================== */
let audio = null, next = null, beat = 0;
function tone(f, len, type, vol) {
  if (!S.sound) return;
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + len);
}
const click = (f) => tone(f, .035, "square", .02);
function play() {
  clearTimeout(next);
  if (!S.sound || S.tuned < 0) return;
  const [, ms, type, notes] = STATIONS[S.tuned], n = notes[beat++ % notes.length];
  if (n !== null) tone(220 * 2 ** (n / 12), ms / 380, type, .06);
  next = setTimeout(play, ms);
}
function tune(i) { S.tuned = i; beat = 0; say(i < 0 ? "Radio off." : `Tuned to ${STATIONS[i][0]}${S.sound ? "" : ". Turn the sound on to hear it"}.`); play(); render(); }

/* ===================== the map: a drowned coast of its own ===================== */
const W = 2100, H = 1700, C = 10; let land = null;
function noise(x, y, s) {
  const h = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 982451653); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
}
const fbm = (x, y, s) => noise(x, y, s) * .46 + noise(x * 2.1, y * 2.1, s + 1) * .25 + noise(x * 4.3, y * 4.3, s + 2) * .16 + noise(x * 9.7, y * 9.7, s + 3) * .13;
/* > 0 is land: high in the west, sea in the east, and firm ground at each place */
function height(x, y) {
  let h = fbm(x / 330, y / 330, 7) - .3 - Math.max(0, x / W - .42) * .52 - Math.max(0, noise(x / 46, y / 46, 17) * noise(x / 210, y / 210, 19) - .3) * 1.7 - Math.max(0, noise(x / 27, y / 27, 23) * noise(x / 260, y / 260, 29) - .4) * 1.9;
  for (const [, px, py] of PLACES) h += .2 * Math.exp(-((x - px) ** 2 + (y - py) ** 2) / 5200);
  return h;
}
function world() {
  if (land) return land;
  const nx = Math.ceil(W / C), ny = Math.ceil(H / C), g = [], fill = new Path2D(), coast = new Path2D();
  for (let j = 0; j <= ny; j++) { g.push(new Float32Array(nx + 1)); for (let i = 0; i <= nx; i++) g[j][i] = height(i * C, j * C); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = q.map(([a, b]) => g[b][a]);
    if (v.every((k) => k > 0)) { let e = i; while (e + 1 < nx && g[j][e + 2] > 0 && g[j + 1][e + 2] > 0) e++; fill.rect(i * C, j * C, (e - i + 1) * C + .6, C + .6); i = e; continue; }
    if (v.every((k) => k <= 0)) continue;
    const poly = [], cut = [];
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4; if (v[k] > 0) poly.push([q[k][0] * C, q[k][1] * C]);
      if (v[k] > 0 !== v[n] > 0) { const f = v[k] / (v[k] - v[n]), p = [(q[k][0] + (q[n][0] - q[k][0]) * f) * C, (q[k][1] + (q[n][1] - q[k][1]) * f) * C]; poly.push(p); cut.push(p); }
    }
    poly.forEach((p, k) => (k ? fill.lineTo(p[0], p[1]) : fill.moveTo(p[0], p[1]))); fill.closePath();
    for (let k = 0; k + 1 < cut.length; k += 2) { coast.moveTo(cut[k][0], cut[k][1]); coast.lineTo(cut[k + 1][0], cut[k + 1][1]); }
  }
  /* roads: cheapest way over the same ground, water costs a bridge */
  const main = new Path2D(), lane = new Path2D(), R = 28, rx = Math.floor(W / R), ry = Math.floor(H / R);
  const cost = Array.from({ length: rx * ry }, (_, k) => { const x = (k % rx + .5) * R, y = (Math.floor(k / rx) + .5) * R; return (height(x, y) > .01 ? 1 : 9) + noise(x / 75, y / 75, 31) * 9; });
  const road = (path, a, b) => {
    const at = (p) => clamp(Math.floor(p[1] / R), 0, ry - 1) * rx + clamp(Math.floor(p[0] / R), 0, rx - 1), s = at(a), e = at(b);
    const dist = new Float32Array(rx * ry).fill(1e9), from = new Int32Array(rx * ry).fill(-1), open = new Set([s]); dist[s] = 0;
    while (open.size) {
      let k = -1; for (const o of open) if (k < 0 || dist[o] < dist[k]) k = o;
      if (k === e) break; open.delete(k); const x = k % rx, y = (k - x) / rx;
      for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
        const u = x + dx, w = y + dy, n = w * rx + u; if (!dx && !dy || u < 0 || w < 0 || u >= rx || w >= ry) continue;
        const c = dist[k] + cost[n] * (dx && dy ? 1.42 : 1); if (c < dist[n]) { dist[n] = c; from[n] = k; open.add(n); }
      }
    }
    const pts = [b]; for (let k = from[e]; k > 0 && k !== s; k = from[k]) pts.push([(k % rx + .5) * R, (Math.floor(k / rx) + .5) * R]);
    pts.push(a); path.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length - 1; k++) path.quadraticCurveTo(pts[k][0], pts[k][1], (pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2);
    path.lineTo(a[0], a[1]);
  };
  const P = PLACES.map((p) => [p[1], p[2]]);
  [[10, 5], [5, 1], [1, 0], [0, 8], [9, 6], [6, 0], [1, 4], [4, 11]].forEach(([a, b]) => road(main, P[a], P[b]));
  [[3, 9], [3, 5], [3, 1], [8, 2], [11, 7], [7, 8], [10, 4], [12, 6], [13, 4], [14, 6], [15, 7], [16, 11], [17, 9], [18, 13], [19, 7], [20, 10], [21, 15], [22, 6], [23, 4]].forEach(([a, b]) => road(lane, P[a], P[b]));
  return (land = { fill, coast, main, lane });
}
const ICON = { quay: "M-14 12V2L-8-2V-12H8V-2L14 2V12ZM-4-8H4V-2H-4Z", house: "M-13 12V-3L0-13L13-3V12ZM-4 12V2H4V12Z", bell: "M-11 9Q-7 4-7-4Q-7-12 0-12T7-4Q7 4 11 9ZM-3 11H3V14H-3Z", farm: "M-13 12V-6L-5-12L3-6V12ZM5 12V2H14V12Z" };
/* everything under the lines never changes: drawn once per model and colour */
const grounds = {};
function ground(A, f, colour) {
  const id = (A ? "A" : "B") + colour; if (grounds[id]) return grounds[id];
  const c = document.createElement("canvas"), k = A ? 1.24 : .8, L = world(); c.width = W * k; c.height = H * k;
  const x = c.getContext("2d"); x.scale(k, k); x.lineCap = x.lineJoin = "round";
  if (A) { // dark ground, bright lines, faint survey grid (A-, LM 0:05)
    x.fillStyle = f(.1); x.fillRect(0, 0, W, H); x.save(); x.clip(L.fill); x.fillStyle = f(.25); x.fillRect(0, 0, W, H);
    x.globalAlpha = .5; for (let k = 0; k < 700; k++) { x.fillStyle = f(.1 + noise(k, 3, 2) * .28); x.fillRect(noise(k, 1, 3) * W * 1.1 - 60, noise(k, 2, 4) * H * 1.1 - 60, 40 + noise(k, 5, 5) * 130, 14 + noise(k, 6, 6) * 60); } x.restore();
    x.lineWidth = 1.6; x.strokeStyle = f(.3); x.beginPath(); for (let k = 60; k < W; k += 175) { x.moveTo(k, 0); x.lineTo(k, H); } for (let k = 40; k < H; k += 290) { x.moveTo(0, k); x.lineTo(W, k); } x.stroke();
    x.strokeStyle = f(.05); x.lineWidth = 6; x.stroke(L.coast);
    x.strokeStyle = f(.46); x.lineWidth = 5; x.stroke(L.lane); x.strokeStyle = f(.58); x.lineWidth = 10; x.stroke(L.main);
  } else { // land glows from the west, the coast has a dark halo (A-, APP 4:53–5:26)
    x.fillStyle = f(.125); x.fillRect(0, 0, W, H);
    x.strokeStyle = f(.15); x.lineWidth = 2; x.beginPath(); for (let k = 90; k < W; k += 180) { x.moveTo(k, 0); x.lineTo(k, H); x.moveTo(0, k); x.lineTo(W, k); } x.stroke();
    const g = x.createLinearGradient(0, 0, W * .7, 0); g.addColorStop(0, f(.37)); g.addColorStop(.35, f(.29)); g.addColorStop(1, f(.25)); x.fillStyle = g; x.fill(L.fill); x.save(); x.clip(L.fill); x.globalAlpha = .4;
    for (let k = 0; k < 26; k++) { const u = noise(k, 1, 41) * W * 1.2 - 200, v = noise(k, 2, 43) * H * 1.2 - 170, q = 150 + noise(k, 3, 47) * 260, b = x.createRadialGradient(u, v, 0, u, v, q); b.addColorStop(0, k % 3 ? f(.42) : f(.12)); b.addColorStop(1, "transparent"); x.fillStyle = b; x.fillRect(u - q, v - q, q * 2, q * 2); } x.restore();
    for (const [a, b] of [[30, .1], [20, .16], [11, .3]]) { x.strokeStyle = `rgb(0 0 0 / ${b})`; x.lineWidth = a; x.stroke(L.coast); }
    x.strokeStyle = f(.3); x.globalAlpha = .3; x.lineWidth = 34; x.stroke(L.main);
  }
  return (grounds[id] = c);
}
/* model A moves the bracket and scrolls only to reach the south; model B moves the map.
   A narrow model A has no room for that: its map follows the bracket. */
function view(w, h) {
  const m = S.map;
  if (S.model === "B") return [m.z, w / 2 - m.x * m.z, h / 2 - m.y * m.z];
  return w > 900 ? [.62, 1003 - W * .62, -60 - Math.max(0, S.cur[1] * .62 - 530)] : [.62, w / 2 - S.cur[0] * .62, h / 2 - S.cur[1] * .62];
}
function drawMap() {
  const c = $("chart"); if (!c || !c.getContext) return;
  const A = S.model === "A", w = c.clientWidth, h = c.clientHeight, q = clamp(shown(c) * (window.devicePixelRatio || 1), .75, 2), m = S.map;
  if (c.width !== Math.round(w * q)) { c.width = Math.round(w * q); c.height = Math.round(h * q); }
  const x = c.getContext("2d"), P = getComputedStyle($("dev")).getPropertyValue("--p").trim().split(/\s+/).map(Number);
  const f = (l) => `rgb(${P.map((v) => Math.round(v * l)).join(" ")})`, local = A ? V() === "Local Map" : m.local;
  const [z, ox, oy] = view(w, h), at = (p) => [p[0] * z + ox, p[1] * z + oy];
  x.setTransform(q, 0, 0, q, 0, 0); x.clearRect(0, 0, w, h); x.lineCap = x.lineJoin = "round";
  if (!A) { x.fillStyle = f(local ? .2 : .125); x.fillRect(0, 0, w, h); }
  if (local) return drawPlan(x, w, h, f, A);
  const L = world();
  x.save(); x.translate(ox, oy); x.scale(z, z);
  x.drawImage(ground(A, f, P.join()), 0, 0, W, H);
  if (!A) {
    x.strokeStyle = f(.035); x.lineWidth = 4.5; x.stroke(L.coast);
    x.strokeStyle = f(.37); x.lineWidth = 3.4; x.stroke(L.lane); x.strokeStyle = f(.4); x.lineWidth = 7.5; x.stroke(L.main);
    const b = [96, 96, W - 192, H - 192]; x.strokeStyle = f(.46); x.lineWidth = 13; x.strokeRect(...b); x.strokeStyle = f(.3); x.lineWidth = 8; x.strokeRect(...b); x.strokeStyle = f(.66); x.lineWidth = 12; x.lineCap = "butt"; x.setLineDash([94, 88]); x.strokeRect(...b);
  }
  x.restore();
  const goal = PLACES.findIndex((p) => p[0] === QUESTS[S.quest][3]);
  if (A) {
    x.fillStyle = f(.3); x.fillRect(W * z + ox, 0, w, h); // the lit margin beyond the survey
    const a = at(m.me), b = at([PLACES[goal][1], PLACES[goal][2]]), n = Math.max(1, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 27)); x.fillStyle = f(1);
    for (let k = 1; k < n; k++) x.fillRect(a[0] + (b[0] - a[0]) * k / n - 2, a[1] + (b[1] - a[1]) * k / n - 2, 5, 5);
  }
  PLACES.forEach((p, i) => {
    const [u, v] = at([p[1], p[2]]), on = i === m.near, s = A ? (on ? 1.6 : .82) : clamp(z, .7, 1.7) * (on ? 1.55 : 1.2); if (u < -40 || v < -40 || u > w + 40 || v > h + 40) return;
    x.save(); x.translate(u, v); x.scale(s, s);
    if (A) { x.fillStyle = f(on ? .95 : .6); x.fillRect(-15, -15, 30, 30); x.fillStyle = f(.08); x.scale(.82, .82); x.fill(new Path2D(ICON[p[3]]), "evenodd"); }
    else { const d = new Path2D(ICON[p[3]]); x.strokeStyle = f(.05); x.lineWidth = 5; x.stroke(d); x.fillStyle = f(on ? 1 : .82); x.fill(d, "evenodd"); }
    x.restore();
    if (!A && on) { x.font = '700 27px "Brassard Sans", sans-serif'; x.textAlign = "center"; x.lineWidth = 6; x.strokeStyle = f(.08); x.strokeText(p[0], u, v + 50); x.fillStyle = f(1); x.fillText(p[0], u, v + 50); }
  });
  arrow(x, at(m.me), f, A);
  if (A) bracket(x, at(S.cur), f, PLACES[m.near][0], Math.hypot(PLACES[m.near][1] - S.cur[0], PLACES[m.near][2] - S.cur[1]) < 90);
}
function arrow(x, [u, v], f, A) { x.save(); x.translate(u, v + (A ? 0 : 34)); x.rotate(A ? 0 : -.55); const d = new Path2D(A ? "M0-20L11 6V18H-11V6Z" : "M0-24L15 18L0 10L-15 18Z"); x.lineWidth = A ? 4 : 5; x.strokeStyle = f(A ? .95 : .04); x.fillStyle = f(A ? .1 : 1); if (A) { x.fill(d); x.stroke(d); } else { x.stroke(d); x.fill(d); } x.restore(); }
function bracket(x, [u, v], f, name, on) {
  x.strokeStyle = f(.95); x.lineWidth = 4; x.lineCap = "butt"; x.beginPath();
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { x.moveTo(u + a * 103, v + b * 46); x.lineTo(u + a * 103, v + b * 103); x.lineTo(u + a * 46, v + b * 103); } x.stroke();
  if (on) { x.font = '33px "Brassard Mono", monospace'; x.textAlign = "center"; x.fillStyle = f(1); x.fillText(name, clamp(u, 130, Math.max(300, x.canvas.clientWidth - 130)), v + 150); }
}
/* the plan of the building you stand in; model B's is provisional */
function drawPlan(x, w, h, f, A) {
  const u = A ? 509 : w / 2, v = A ? 448 : h / 2, k = A ? 1 : 2.6, m = S.map.near % 2 ? -1 : 1, n = S.map.near % 3 * 8;
  x.save(); x.translate(u, v); x.scale(k * m, k); x.lineWidth = A ? 5 : 3.5; x.strokeStyle = f(.52);
  x.stroke(new Path2D(`M-14 34H-52V-30H-${66 - n}V-74H-34V-30H-52M-34-60H-6V-34H14V-${74 - n}H-6M14-46H44V-8H20V-46M-34-44H-20V-60`));
  x.fillStyle = f(.95); x.fillRect(-14, 18, 34, 34); x.fillStyle = f(.08); x.fillRect(-3, 26, 13, 26); x.fillStyle = f(.95); x.fillRect(5, 38, 3, 4); x.restore();
  if (A) bracket(x, [u, v], f, "Saltmere Sound", true);
  arrow(x, [u + 34 * k, v - 72 * k], f, A);
}
function near(x, y, r) { let k = -1, b = r; PLACES.forEach((p, i) => { const d = Math.hypot(p[1] - x, p[2] - y); if (d < b) { b = d; k = i; } }); return k; }
function go(i) { S.map.near = i; S.map.x = PLACES[i][1]; S.map.y = PLACES[i][2]; S.cur = [PLACES[i][1], PLACES[i][2]]; }
function move(dx, dy) {
  const m = S.map;
  if (S.model === "A") { S.cur = [clamp(S.cur[0] + dx * 60, 60, W - 60), clamp(S.cur[1] + dy * 60, 200, H - 100)]; const n = near(S.cur[0], S.cur[1], 90); if (n >= 0) { m.near = n; } }
  else { m.x = clamp(m.x + dx * 90 / m.z, 0, W); m.y = clamp(m.y + dy * 90 / m.z, 0, H); const n = near(m.x, m.y, 170); if (n >= 0) m.near = n; }
  render(); drawMap();
}
function zoom(k) { S.map.z = clamp(S.map.z * k, .55, 2.4); drawMap(); }
function travel() { if (S.map.local || V() === "Local Map") return; const p = PLACES[S.map.near]; S.map.me = [p[1], p[2] + (S.model === "A" ? 60 : 0)]; say(`You travel to ${p[0]}.`); drawMap(); }

/* ===================== the case ===================== */
/* own drawing; the frame only gives where each control sits */
const bolt = (x, y, r = 11) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#0e1310"/><path d="M${x - r * .7} ${y}L${x - r * .35} ${y - r * .62}H${x + r * .35}L${x + r * .7} ${y}L${x + r * .35} ${y + r * .62}H${x - r * .35}Z" fill="#8b8f7c"/>`;
function gauge(x, y, r) { const a = (S.tox / 1000 * 150 - 75) * Math.PI / 180; return `<circle cx="${x}" cy="${y}" r="${r + 9}" fill="#1a1e19"/><circle cx="${x}" cy="${y}" r="${r}" fill="#e8dfb4"/><path d="M${x + r * .35} ${y - r * .75}A${r * .83} ${r * .83} 0 0 1 ${x + r * .8} ${y - r * .2}" stroke="#b63a22" stroke-width="${r * .2}" fill="none"/><path d="M${x} ${y + r * .3}L${(x + Math.sin(a) * r * .8).toFixed(1)} ${(y + r * .3 - Math.cos(a) * r * .9).toFixed(1)}" stroke="#20221b" stroke-width="3"/><circle cx="${x}" cy="${y + r * .3}" r="${r * .13}" fill="#20221b"/><text x="${x}" y="${y + r * .78}" font-size="${r * .34}" text-anchor="middle" fill="#20221b" font-family="Brassard Sans, sans-serif" font-weight="700">TOX</text>`; }
const defs = (a, b, c) => `<defs><linearGradient id="g1" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><linearGradient id="g2" x2="0" y2="1"><stop stop-color="${c}"/><stop offset="1" stop-color="${a}"/></linearGradient><linearGradient id="g3" y2="1" x2="0"><stop stop-color="#0c0f0c"/><stop offset=".3" stop-color="${a}"/><stop offset=".5" stop-color="#cfcaa0"/><stop offset=".7" stop-color="${a}"/><stop offset="1" stop-color="#0c0f0c"/></linearGradient><radialGradient id="g4"><stop offset=".4" stop-color="#ff9a4c" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a2c" stop-opacity="0"/></radialGradient></defs>`;
function caseA() {
  let ribs = "", cogs = "", dial = "";
  for (let i = 0; i < 4; i++) ribs += `<rect x="102" y="${268 + i * 28}" width="176" height="17" fill="url(#g2)"/>`;
  for (let i = 0; i < 9; i++) cogs += `<path d="M306 ${222 + i * 20}H342" stroke="#23251c" stroke-width="5"/>`;
  for (let i = 0; i < 9; i++) { const a = (i * 30 - 30) * Math.PI / 180; dial += `M${178 + Math.cos(a) * 62} ${498 + Math.sin(a) * 62}L${178 + Math.cos(a) * 74} ${498 + Math.sin(a) * 74}`; }
  return defs("#59675a", "#39443a", "#161b17") + `<path d="M60 330Q30 520 110 720H1180Q1262 520 1220 300L1140 235V640H100V235Z" fill="#20271f"/>
<path d="M96 210L140 60Q180 20 250 40L345 90L385 38H600L625 20H790L815 38H1030L1062 92L1128 110V610H930L890 720H500L470 612H96Z" fill="url(#g1)" stroke="#0b0e0b" stroke-width="4"/>
<path d="M368 88L400 46H1034L1066 88V518L1026 580H410L368 518Z" fill="#0a0d0a"/><path fill-rule="evenodd" d="M368 88L400 46H1034L1066 88V518L1026 580H410L368 518ZM444 58Q392 58 392 112V474Q392 526 444 526H990Q1044 526 1044 474V112Q1044 58 990 58Z" fill="url(#g2)" stroke="#8d9a86" stroke-width="1.5"/>
<path d="M620 36H785V74H620Z" fill="rgb(var(--p) / .2)" stroke="#0b0e0b" stroke-width="5"/>
<rect x="100" y="222" width="180" height="34" fill="#1b211b"/><text x="190" y="247" text-anchor="middle" font-size="24" letter-spacing="5" fill="#a9b09a" font-family="Brassard Sans, sans-serif" font-weight="700">BRASSARD</text>${ribs}
<rect x="138" y="381" width="116" height="24" fill="#0d110d"/><text x="196" y="398" text-anchor="middle" font-size="14" letter-spacing="1" fill="#c9c7a4" font-family="Brassard Mono, monospace">MODEL 7</text>
<rect x="296" y="196" width="56" height="224" rx="10" fill="#0d110d"/><rect x="305" y="208" width="38" height="200" rx="6" fill="url(#g3)"/>${cogs}
<circle cx="178" cy="498" r="82" fill="#59635a" stroke="#0b0e0b" stroke-width="4"/><path d="${dial}" stroke="#10140f" stroke-width="3"/><circle cx="178" cy="498" r="50" fill="#161b17"/><path d="M178 498L${178 + 58 * Math.cos((TABS.A[S.tab.A].indexOf(S.sub[S.tab.A === "DATA" ? "DATA_A" : S.tab.A]) * 30 - 60) * Math.PI / 180)} ${498 + 58 * Math.sin((TABS.A[S.tab.A].indexOf(S.sub[S.tab.A === "DATA" ? "DATA_A" : S.tab.A]) * 30 - 60) * Math.PI / 180)}" stroke="#0b0e0b" stroke-width="20" stroke-linecap="round"/><circle cx="178" cy="498" r="24" fill="#39443a"/>
<path d="M506 508H536V520H880V508H908V636L880 660H534L506 636Z" fill="url(#g1)" stroke="#0b0e0b" stroke-width="4"/>${[580, 640, 700, 760, 820].map((x) => `<path d="M${x} 662V720" stroke="#0b0e0b" stroke-width="26"/>`).join("")}
${["STATS", "ITEMS", "DATA"].map((t, i) => { const x = 620 + i * 84, on = S.tab.A === t; return (on ? `<circle cx="${x}" cy="588" r="60" fill="url(#g4)"/>` : "") + `<circle cx="${x}" cy="588" r="33" fill="#0d100d"/><circle cx="${x}" cy="588" r="29" fill="#8d8f86"/><circle cx="${x}" cy="588" r="23" fill="${on ? "#ffb173" : "#74513d"}"/>` + (on ? `<circle cx="${x}" cy="588" r="15" fill="#fff3bc"/>` : `<circle cx="${x - 6}" cy="581" r="7" fill="#9c7355"/>`); }).join("")}
<rect x="1080" y="215" width="58" height="190" fill="#161b17"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="1086" y="${222 + i * 36}" width="46" height="26" fill="url(#g1)"/>`).join("")}${bolt(329, 128, 17)}${bolt(1096, 172, 17)}${bolt(1102, 574, 17)}${bolt(316, 590, 17)}${gauge(219, 126, 45)}`;
}
function caseB() {
  let cogs = "", scale = "", petals = ""; const n = Object.keys(TABS.B).indexOf(S.tab.B);
  for (let i = 0; i < 9; i++) cogs += `<path d="M1046 ${112 + i * 19}H1090" stroke="#0a0a08" stroke-width="6"/><path d="M66 ${112 + i * 14}H140" stroke="#0a0a08" stroke-width="5"/>`;
  for (let i = 0; i <= 20; i++) { const a = (118 + i * 5) * Math.PI / 180, r = i % 5 ? 118 : 108; scale += `M${(1127 + Math.cos(a) * r).toFixed(1)} ${(527 + Math.sin(a) * r).toFixed(1)}L${(1127 + Math.cos(a) * 128).toFixed(1)} ${(527 + Math.sin(a) * 128).toFixed(1)}`; }
  for (let i = 0; i < 8; i++) { const a = (i * 45 + (S.tuned + 1) * 30) * Math.PI / 180; petals += `<circle cx="${(1127 + Math.cos(a) * 52).toFixed(1)}" cy="${(527 + Math.sin(a) * 52).toFixed(1)}" r="20" fill="#121311"/>`; }
  return defs("#7d7350", "#5f573b", "#39341f") + `<path d="M40 300L30 640L110 720H1240L1262 420L1190 60H1100L1060 300Z" fill="#332f1e"/>
<path d="M62 260V640L120 700H930L960 660V60L900 14H640L620 0H400L380 14H190L140 70V250Z" fill="url(#g1)" stroke="#1c190e" stroke-width="4"/><path d="M930 72H1180L1216 120V640L1160 700H930Z" fill="url(#g1)" stroke="#1c190e" stroke-width="4"/>
<path d="M176 88L226 28H846L894 88V560L846 620H226L176 560Z" fill="#1c1f22"/><path d="M200 96L238 52H838L872 96V550L834 598H242L200 550Z" fill="#0b0c0d" stroke="#4a5054" stroke-width="2"/><path d="M226 28H846L838 52H238Z" fill="#33383c"/>
<path d="M430 0H626V32L604 44H452L430 32Z" fill="#26241b"/><text x="528" y="30" text-anchor="middle" font-size="23" letter-spacing="6" fill="#a39a72" font-family="Brassard Sans, sans-serif" font-weight="700">BRASSARD</text>
<rect x="58" y="96" width="92" height="140" rx="10" fill="#191a18"/>${cogs}<rect x="1040" y="92" width="58" height="196" rx="8" fill="#191a18"/>${cogs}
${[0, 1, 2, 3, 4].map((i) => `<path d="M80 ${336 + i * 21}H126" stroke="#2a2615" stroke-width="9" stroke-linecap="round"/>`).join("")}
<path d="M930 300H1058V420H930Z" fill="#4d4730" stroke="#1c190e" stroke-width="3"/>${gauge(1000, 360, 38)}
<path d="M1100 330H1190M1100 350H1190M1100 370H1190M1100 390H1190" stroke="#2a2615" stroke-width="8"/>
<path d="${scale}" stroke="#ddd6b4" stroke-width="2.5"/><circle cx="1127" cy="527" r="62" fill="#121311"/>${petals}<circle cx="1127" cy="527" r="30" fill="#26272a"/><circle cx="1127" cy="527" r="9" fill="#50545a"/><text x="1127" y="452" text-anchor="middle" font-size="14" fill="#d6c06a" font-family="Brassard Sans, sans-serif" font-weight="700">TUNE</text>
<circle cx="805" cy="668" r="32" fill="#191a18"/><circle cx="805" cy="668" r="24" fill="#ff9a2e"/><circle cx="800" cy="662" r="11" fill="#ffe2a8"/><text x="872" y="663" text-anchor="middle" font-size="14" fill="#d6c06a" font-family="Brassard Sans, sans-serif" font-weight="700">POWER</text>
${[450, 520, 590, 660].map((x) => `<rect x="${x}" y="650" width="44" height="44" rx="6" fill="#39341f" stroke="#1c190e" stroke-width="3"/><path d="M${x + 22} 658V686" stroke="#d6c9a0" stroke-width="4"/>`).join("")}
${bolt(914, 60, 13)}${bolt(130, 606, 15)}${bolt(922, 600, 13)}${bolt(1196, 330, 12)}<path d="M1036 ${113 + n * 28}l-9-6v12Z" fill="#ffe9a0"/>`;
}
function controls() {
  const b = (a, x, y, w, h, label, cls = "turn", extra = "") => `<button type="button" class="${cls}" data-act="${a}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" aria-label="${label}" ${extra}></button>`;
  if (S.model === "A") return b("wheel:-1", 300, 200, 48, 106, "Wheel up", "turn k1") + b("wheel:1", 300, 308, 48, 106, "Wheel down", "turn k2") + b("step:-1", 96, 440, 82, 116, "Knob: previous tab", "turn k3") + b("step:1", 178, 440, 82, 116, "Knob: next tab", "turn k4")
    + ["STATS", "ITEMS", "DATA"].map((t, i) => `<button type="button" class="lamp" data-act="tab:${t}" data-n="${t}" style="left:${584 + i * 84}px" aria-pressed="${S.tab.A === t}">${t}</button>`).join("");
  return b("wheel:-1", 58, 96, 92, 70, "Wheel up", "turn k1") + b("wheel:1", 58, 166, 92, 70, "Wheel down", "turn k2") + b("step:-1", 1036, 92, 62, 98, "Selector: previous sub-tab", "turn k3") + b("step:1", 1036, 190, 62, 98, "Selector: next sub-tab", "turn k4")
    + Object.keys(TABS.B).map((t, i) => `<button type="button" class="sel" data-act="tab:${t}" style="top:${100 + i * 28}px;left:926px" aria-pressed="${S.tab.B === t}">${t}</button>`).join("")
    + b("tune:-1", 1052, 455, 75, 145, "Tune: previous station", "turn k5") + b("tune:1", 1127, 455, 75, 145, "Tune: next station", "turn k6") + b("restart", 770, 634, 70, 68, "Power: restart", "turn k7");
}

/* ===================== motion, size, input ===================== */
let scale = 1, last = 0, busy = false;
function tick(dt) {
  S.t += dt;
  if (S.boot !== null) { S.boot += dt; if (S.boot >= FIN) skip(); else put("body", bootPage(S.boot)); return; }
  if (V() === "STATUS") { const w = $("walker"); if (w) w.innerHTML = diver("idle", S.t * 5.2); }
  if (V() === "RADIO") { const w = $("wave"); if (w) w.setAttribute("d", wave(S.t)); }
}
function run() {
  if (busy || calm) return;
  busy = true; last = 0;
  const loop = (t) => { if (S.boot === null && V() !== "STATUS" && V() !== "RADIO") { busy = false; return; } if (last) tick(Math.min(.1, (t - last) / 1000)); last = t; requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
function fit() {
  const st = $("stage"), d = $("dev"); if (!st.clientWidth) return;
  d.style.transform = "none"; st.style.height = "";
  const w = d.offsetWidth, slim = w < 1000;
  scale = slim ? st.clientWidth / w : Math.min(st.clientWidth / 1280, st.clientHeight / 720);
  d.style.transform = slim ? `scale(${scale})` : `translate(${(st.clientWidth - 1280 * scale) / 2}px, ${(st.clientHeight - 720 * scale) / 2}px) scale(${scale})`;
  if (slim) st.style.height = Math.ceil(d.offsetHeight * scale) + "px";
}
const refit = () => { fit(); render(); if ($("dev").offsetWidth < 1000) fit(); };
document.addEventListener("click", (e) => {
  if (dragged) { dragged = false; return; }
  const b = e.target.closest("[data-act]");
  if (b) { act(b.getAttribute("data-act")); run(); after(); }
  else if (S.boot !== null && e.target.closest("#stage")) { skip(); run(); }
});
/* narrow screens grow and shrink with their page */
const after = () => { if ($("dev").offsetWidth < 1000) fit(); };
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key, onButton = e.target && e.target.closest && e.target.closest("button, a");
  if ((k === "Enter" || k === " ") && onButton) return;
  if (S.boot !== null) { if (k !== "Tab" && k !== "Shift") { e.preventDefault(); skip(); run(); } return; }
  const A = S.model === "A", tabs = Object.keys(TABS[S.model]), arrowed = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
  let hit = true;
  if (tabs[k - 1]) setTab(tabs[k - 1]);
  else if (arrowed && isMap() && V() !== "Local Map") move(...arrowed);
  else if (arrowed && arrowed[1]) pick(sel() + arrowed[1]);
  else if (arrowed) step(arrowed[0]);
  else if (k === "," || k === ".") step(k === "," ? -1 : 1);
  else if (k === "Enter") isMap() ? travel() : use(sel());
  else if (k === "+" || k === "=" || k === "-") { if (V() === "MAP") zoom(k === "-" ? .8 : 1.25); }
  else if (k === "PageDown" || k === "PageUp") ACT.roll(k === "PageDown" ? 1 : -1);
  else {
    const f = { d: drop, c: () => ACT.theme("next"), r: A ? null : restart, l: V() === "MAP" ? ACT.local : null, f: A ? null : ACT.fav, s: sortItems }[k.toLowerCase()];
    if (f) f(); else hit = false;
  }
  if (hit) { e.preventDefault(); run(); after(); }
});
let drag = null, dragged = false;
const shown = (c) => c.getBoundingClientRect().width / c.clientWidth || 1; // the glass is scaled inside a scaled case
const where = (e) => { const c = $("chart"), r = c.getBoundingClientRect(), k = shown(c); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
document.addEventListener("pointerdown", (e) => { if (e.target.id === "chart") { const [x, y] = where(e); drag = { x, y, far: 0 }; if (e.target.setPointerCapture) e.target.setPointerCapture(e.pointerId); } });
document.addEventListener("pointermove", (e) => {
  if (!drag) return; const [x, y] = where(e), dx = x - drag.x, dy = y - drag.y; drag.far += Math.hypot(dx, dy); drag.x = x; drag.y = y;
  if (S.model === "A" && $("chart").clientWidth > 900) aimAt(x, y); else if (S.model === "A") { S.cur = [clamp(S.cur[0] - dx / .62, 0, W), clamp(S.cur[1] - dy / .62, 0, H)]; const n = near(S.cur[0], S.cur[1], 60); if (n >= 0) S.map.near = n; drawMap(); } else if (!S.map.local) { S.map.x = clamp(S.map.x - dx / S.map.z, 0, W); S.map.y = clamp(S.map.y - dy / S.map.z, 0, H); drawMap(); }
});
document.addEventListener("pointerup", (e) => { if (!drag) return; const [x, y] = where(e), d = drag; drag = null; if (d.far < 8) aimAt(x, y); });
/* a press on a place picks it; a second press travels there */
function aimAt(x, y) {
  const A = S.model === "A", m = S.map, c = $("chart"); if (m.local && !A || V() === "Local Map") return;
  const [z, ox, oy] = view(c.clientWidth, c.clientHeight), p = [(x - ox) / z, (y - oy) / z], n = near(p[0], p[1], A ? 70 : 45 / m.z);
  if (A) S.cur = n >= 0 ? [PLACES[n][1], PLACES[n][2]] : p;
  if (n < 0) return drawMap();
  if (n === m.near && !(A && drag)) travel(); else { m.near = n; click(880); drawMap(); }
}
document.addEventListener("wheel", (e) => { if (e.target.id === "chart" && S.model === "B") { e.preventDefault(); zoom(e.deltaY < 0 ? 1.12 : .89); } }, { passive: false });
document.addEventListener("scroll", arrows, true);
window.addEventListener("resize", refit);

window.BRASSARD = { S, TABS, UNSEEN, PLACES, POSES, APTITUDES, KNACKS, FIN, act, tick, render, diver, height, rows, sel, carried, drawMap };
if (!calm) S.boot = 0;
refit();
/* the map writes on a canvas, which does not wait for a typeface */
if (document.fonts) Promise.all(['400 30px "Brassard Mono"', '700 30px "Brassard Sans"', '400 30px "Brassard Sans"'].map((f) => document.fonts.load(f))).then(refit);
run();
})();
