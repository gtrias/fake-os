"use strict";
/* PLUMBLINE: the seal, the icons, the portraits and the photos, all drawn here as SVG. Nobody in them exists. */
const ART = (() => {
  let n = 0;
  const range = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join(""), P = (r, deg) => [200 + r * Math.cos(deg * Math.PI / 180), 200 + r * Math.sin(deg * Math.PI / 180)].map((v) => v.toFixed(1)).join(" ");

  /* The seal: a plumb bob under a set square, over an open register, in the scale of a protractor. 400 x 400, one colour. */
  function seal(cls = "", name = "OFFICE OF PUBLIC INQUIRY", motto = "WHAT HANGS TRUE", sign = "bob") {
    const a = "seal-a" + ++n, b = "seal-b" + n;
    return `<svg class="seal ${cls}" viewBox="0 0 400 400" aria-hidden="true"><g fill="none" stroke="currentColor">
      <circle cx="200" cy="200" r="189" stroke-width="5"/><g stroke-width="5">${range(72, (i) => i % 2 ? `<path d="M${P(189, i * 5)}L${P(197, i * 5)}"/>` : "")}</g><g stroke-width="9">${range(36, (i) => `<path d="M${P(188, i * 10)}L${P(199, i * 10)}"/>`)}</g>
      <circle cx="200" cy="200" r="176" stroke-width="3"/><circle cx="200" cy="200" r="122" stroke-width="3"/>
      <path d="M${P(149, 158)}A149 149 0 1 1 ${P(149, 22)}" stroke-width="46"/>
      ${sign === "bob" ? `<path d="M118 118H282M200 118V206" stroke-width="5"/><path d="M118 104V132M282 104V132" stroke-width="7"/><path d="M134 126L200 186L266 126" stroke-width="4"/>` : ""}</g>${sign === "bob" ? `
      <path fill="currentColor" d="M192 200h16l4 14c12 6 18 16 18 28 0 16-14 26-30 48-16-22-30-32-30-48 0-12 6-22 18-28z"/>
      <g fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"><path d="M196 300C176 284 150 280 120 284V244C140 241 152 243 162 248M204 300C224 284 250 280 280 284V244C260 241 248 243 238 248"/><path d="M130 258l22 1M130 270l30 4M270 258l-22 1M270 270l-30 4" stroke-width="3.5"/></g>` : `<g fill="currentColor"><path d="M180 262l7-104h26l7 104zM182 150v-26h36v26zM178 120l22-22 22 22z"/><path d="M120 268q20-14 40 0t40 0 40 0 40 0v10q-20 14-40 0t-40 0-40 0-40 0z"/><path d="M172 132l-46-18v34zM228 132l46-18v34z" opacity=".75"/></g>`}
      <g class="cut"><path id="${a}" fill="none" d="M${P(140, 158)}A140 140 0 1 1 ${P(140, 22)}"/><text font-size="28" font-weight="900" textLength="520"><textPath href="#${a}" startOffset="50%" text-anchor="middle">${name}</textPath></text></g>
      <path id="${b}" fill="none" d="M${P(158, 146)}A158 158 0 0 0 ${P(158, 34)}"/><text fill="currentColor" font-size="22" font-weight="700" letter-spacing="2"><textPath href="#${b}" startOffset="50%" text-anchor="middle">${motto}</textPath></text>
      <g fill="currentColor">${[153, 141.5, 38.5, 27].map((d) => { const [x, y] = P(149, d).split(" ").map(Number); return `<path d="M${x} ${y - 9}l6 9-6 9-6-9z"/>`; }).join("")}</g></svg>`;
  }

  /* Icons: 48 x 48, w = white part, c = cyan part, k = lines in the colour of what is behind. */
  const paper = "M10 3h19l9 9v33H10z", rule = "M15 17h18M15 23h18M15 29h18M15 35h12";
  const ICON = {
    documents: `<path class="w" d="M11 3h26v18H11z"/><path class="k" d="M16 9h16M20 14h12"/><path class="w" d="M2 16h16l4 5h23l-4 25H6z"/><path class="c" d="M45 21 41 46H10z"/><path class="k" d="M2.500 16h15.500l4 5h20"/>`,
    cases: `<path class="w" d="M5 6h38l1 5H4zM4 14h40l1 5H3zM2 23h13l3 5h12l3-5h13v19H2z"/><path class="c" d="M2 38h44v5H2zM46 26v14H26z"/>`,
    folder: `<path class="w" d="M2 4h17l5 6h22v34H2z"/><path class="c" d="M46 10v34H12z"/>`,
    trash: `<path class="w" d="M5 2h38l-4 44H9z"/><path class="c" d="M26 2h17l-4 44H26z"/><path class="k" d="M24 11l5 8M17 21l6-10M14 26l4 9h8M30 24l5 6-4 6M20 15l4-4 4 1M15 30l-1-5 5 0M34 34l-4 2-1-4"/>`,
    notepad: `<path class="w" d="M5 6h32v26L25 44H5z"/><path class="k" d="M10 2v7M17 2v7M24 2v7M31 2v7"/><path class="c" d="M44 24l4 4-17 17-6 2 2-6z"/>`,
    settings: `<g fill="none" class="s"><circle cx="24" cy="24" r="15"/><path d="M24 24V10M24 24l-12 8M24 24l12 8"/></g><path class="w" d="${range(8, (i) => { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a), q = (r, t) => `${(24 + r * c - t * s).toFixed(1)} ${(24 + r * s + t * c).toFixed(1)}`; return `M${q(15, -4)}L${q(23, -3)}L${q(23, 3)}L${q(15, 4)}z`; })}"/><circle class="w" cx="24" cy="24" r="4"/>`,
    terminal: `<path class="w" d="M1 8h46v31H1z"/><path class="c" d="M47 8v31H9z"/><path class="k" d="M14 13l-8 5 8 5M20 24h9"/>`,
    calculator: `<path class="w" d="M6 2h36v13H6zM6 18h17v12H6zM6 33h17v13H6zM26 33h16v13H26z"/><path class="c" d="M26 18h16v12H26zM42 2v13H20zM42 33v13H30z"/><path class="k" d="M10 24h9M14.500 20v8M30 24h8M11 36l7 7M18 36l-7 7M30 38h8M30 42h8"/>`,
    people: `<path class="w" d="M1 7h46v34h-7a5 5 0 0 0-9 0H17a5 5 0 0 0-9 0H1z"/><path class="k" d="M7 33c1-7 14-7 15 0M14.500 13a5 5 0 1 0 .1 0M28 16h13M28 23h13M28 30h9"/>`,
    vans: `<path class="w" d="M3 26l5-11h19l5 11 3 3v11H1V29z"/><path class="c" d="M1 34h34v6H1zM5 40h7v5H5zM24 40h7v5h-7z"/><path class="k" d="M7 26h21l-3-7H10z"/><circle class="w" cx="41" cy="9" r="5.500"/><path class="c" d="M35 17h12v13h-3v12h-6V30h-3z"/><path class="s" fill="none" stroke-dasharray="4 3" d="M8 11V4h26"/>`,
    text: `<path class="w" d="${paper}"/><path class="k" d="${rule}"/>`,
    letter: `<path class="w" d="${paper}"/><path class="k" d="${rule}"/>`,
    photo: `<path class="w" d="${paper}"/><path class="k" d="M15 20h18v15H15zM16 33l6-7 4 4 3-3 4 5"/><circle class="d" cx="28" cy="24" r="1.600"/>`,
    up: `<path class="w" d="M2 6h16l5 6h20v28H2z"/><path class="c" d="M43 12v28H11z"/><circle class="d" cx="36" cy="35" r="11"/><path class="s" fill="none" d="M36 41V29M31 34l5-5 5 5"/>`,
    phone: `<path fill="currentColor" d="M8 4c5-3 7-1 9 4l2 5c1 3-3 4-4 6 3 6 7 10 13 13 2-1 3-5 6-4l6 3c5 2 6 4 3 9-4 6-10 6-17 2C15 36 8 27 5 18 3 12 3 7 8 4z"/>`,
    down: `<path fill="currentColor" d="M3 28C1 18 12 13 24 13s23 5 21 15c-1 5-3 6-8 5l-5-1c-3-1-2-5-3-7-3-1-7-1-10 0-1 2 0 6-3 7l-5 1c-5 1-7 0-8-5z"/>`,
    badge: `<path fill="currentColor" d="M24 1l6 5 8-1 2 8 7 4-3 7 3 7-7 4-2 8-8-1-6 5-6-5-8 1-2-8-7-4 3-7-3-7 7-4 2-8 8 1z"/><path d="M15 24l7 7 12-13" fill="none" stroke="var(--bar)" stroke-width="5"/>`,
    alert: `<path fill="#8a0a10" stroke="currentColor" stroke-width="2.500" d="M24 4L46 44H2z"/><path stroke="currentColor" stroke-width="4" d="M24 17v14M24 35v4"/>`,
  };
  const icon = (name) => `<svg class="icon" viewBox="0 0 48 48" aria-hidden="true">${ICON[name]}</svg>`;

  /* ---- portraits, 300 x 300 ---- */
  const LOOKS = {
    vance: { bg: ["#e9e6df", "#c7c6c4"], skin: "#e3b597", dark: "#a86c50", hair: "#b9b6b0", hair2: "#8b8781", eye: "#6b4428", brow: "#8f8982", w: 62, h: 82, style: "bob", age: .75, glasses: "#7a3b2c", cloth: "#7f3140", collar: "scarf", smile: 9 },
    vane: { bg: ["#dfe3e4", "#b9c1c6"], skin: "#ecc9b2", dark: "#b07f69", hair: "#ece9e4", hair2: "#bdbab5", eye: "#5f86a6", brow: "#c4bdb5", w: 55, h: 80, style: "bun", age: 1, cloth: "#3c4a5e", collar: "round", smile: -2 },
    edwin: { bg: ["#d6d4cc", "#a9a69d"], skin: "#d9a487", dark: "#94593f", hair: "#8f8b85", hair2: "#6b6761", eye: "#6a8a5d", brow: "#77716a", w: 65, h: 86, style: "back", age: .8, beard: "#9d9890", cloth: "#4d4636", collar: "tie", tie: "#7c8a5a", smile: 2 },
    pell: { bg: ["#cfd8dc", "#93a2aa"], skin: "#8f5a3c", dark: "#4f2c1b", hair: "#211b19", hair2: "#0f0c0b", eye: "#3a2316", brow: "#1c1614", w: 71, h: 84, style: "crop", age: .45, moustache: "#241d1a", cloth: "#1f3348", collar: "roll", smile: 4 },
    okell: { bg: ["#dcd7e2", "#aba5b8"], skin: "#a8714d", dark: "#653a22", hair: "#1d1614", hair2: "#0c0908", eye: "#3b2414", brow: "#1d1512", w: 58, h: 80, style: "curls", age: .1, cloth: "#2f5d57", collar: "v", smile: 5 },
    fenwick: { bg: ["#6d7579", "#393f43"], skin: "#d9a283", dark: "#8a4d36", hair: "#7b3a1f", hair2: "#4c2010", eye: "#54715a", brow: "#5d2c18", w: 60, h: 82, style: "tied", age: .35, cloth: "#20262e", collar: "coat", tie: "#c9ced2", smile: 3 },
    tredwell: { bg: ["#7a7466", "#3f3a31"], skin: "#c98f70", dark: "#7d4830", hair: "#4a443e", hair2: "#2c2824", eye: "#4c6474", brow: "#3b342e", w: 68, h: 90, style: "bald", age: .7, glasses: "#1c1c1f", cloth: "#2b2622", collar: "tie", tie: "#6e2027", smile: -4 },
  };
  const CX = 150, CY = 138;
  function head(look) {
    const L = LOOKS[look], id = "p" + ++n, { w, h } = L, l = CX - w, r = CX + w, top = CY - h, chin = CY + h, ey = CY - 2, ex = w * .43;
    const face = `M${l} ${CY - 18}C${l - 2} ${top + 6} ${r + 2} ${top + 6} ${r} ${CY - 18}C${r + 2} ${CY + 28} ${r - 12} ${CY + 50} ${CX + 26} ${chin - 5}C${CX + 12} ${chin + 3} ${CX - 12} ${chin + 3} ${CX - 26} ${chin - 5}C${l + 12} ${CY + 50} ${l - 2} ${CY + 28} ${l} ${CY - 18}z`;
    const back = {
      bob: `<path d="M${l - 20} ${CY + 48}C${l - 34} ${top - 26} ${r + 34} ${top - 26} ${r + 20} ${CY + 48}C${r + 4} ${CY + 66} ${l - 4} ${CY + 66} ${l - 20} ${CY + 48}z"/>`,
      bun: `<circle cx="${CX}" cy="${top - 14}" r="27"/><path d="M${l - 5} ${CY + 6}C${l - 14} ${top - 18} ${r + 14} ${top - 18} ${r + 5} ${CY + 6}z"/>`,
      curls: range(17, (i) => { const a = Math.PI * (1.18 - 1.36 * i / 16); return `<circle cx="${CX - (w + 14) * Math.cos(a - Math.PI) * -1}" cy="${CY - 14 - (h + 6) * Math.sin(a)}" r="${25 + i * 7 % 6}"/>`; }) + `<ellipse cx="${CX}" cy="${CY - 34}" rx="${w + 16}" ry="${h - 14}"/>`,
      tied: `<path d="M${l - 7} ${CY + 14}C${l - 20} ${top - 22} ${r + 20} ${top - 22} ${r + 7} ${CY + 14}z"/><path d="M${r - 4} ${CY + 30}c22 18 24 60 10 92l-18-8c8-30 6-56-4-76z"/>`,
      back: `<path d="M${l - 5} ${CY}C${l - 14} ${top - 14} ${r + 14} ${top - 14} ${r + 5} ${CY}z"/>`, crop: `<path d="M${l - 3} ${CY - 8}C${l - 10} ${top - 12} ${r + 10} ${top - 12} ${r + 3} ${CY - 8}z"/>`, bald: `<path d="M${l - 5} ${CY + 8}C${l - 10} ${CY - 44} ${l + 4} ${CY - 50} ${l + 10} ${CY - 40}L${r - 10} ${CY - 40}C${r - 4} ${CY - 50} ${r + 10} ${CY - 44} ${r + 5} ${CY + 8}z"/>`,
    }[L.style];
    const front = {
      bob: `<path d="M${l - 4} ${CY + 24}C${l - 16} ${CY - 50} ${l + 14} ${top - 10} ${CX - 14} ${top - 6}C${CX + 6} ${top + 26} ${r - 20} ${CY - 46} ${r + 3} ${CY + 20}C${r + 18} ${CY - 40} ${r + 6} ${top - 18} ${CX} ${top - 18}C${l - 14} ${top - 16} ${l - 18} ${CY - 34} ${l - 4} ${CY + 24}z"/>`,
      bun: `<path d="M${l - 3} ${CY - 2}C${l + 2} ${CY - 46} ${CX - 26} ${top + 22} ${CX} ${top + 14}C${CX + 26} ${top + 22} ${r - 2} ${CY - 46} ${r + 3} ${CY - 2}C${r + 10} ${top + 2} ${CX + 30} ${top - 10} ${CX} ${top - 10}C${CX - 30} ${top - 10} ${l - 10} ${top + 2} ${l - 3} ${CY - 2}z"/>`,
      curls: `<path d="M${l - 4} ${CY - 6}C${l + 4} ${CY - 44} ${CX - 24} ${top + 24} ${CX} ${top + 22}C${CX + 24} ${top + 24} ${r - 4} ${CY - 44} ${r + 4} ${CY - 6}C${r + 14} ${top} ${l - 14} ${top} ${l - 4} ${CY - 6}z"/>`,
      tied: `<path d="M${l - 3} ${CY + 2}C${l + 2} ${CY - 50} ${CX + 4} ${top + 28} ${CX + 24} ${top + 8}C${CX + 40} ${top + 30} ${r - 2} ${CY - 42} ${r + 3} ${CY + 2}C${r + 12} ${top - 6} ${CX + 24} ${top - 14} ${CX} ${top - 12}C${l + 8} ${top - 12} ${l - 14} ${top + 14} ${l - 3} ${CY + 2}z"/>`,
      back: `<path d="M${l - 2} ${CY - 12}C${l + 2} ${CY - 50} ${l + 18} ${top + 24} ${CX - 8} ${top + 18}C${CX + 24} ${top + 14} ${r - 6} ${top + 34} ${r + 2} ${CY - 12}C${r + 12} ${top} ${CX + 20} ${top - 14} ${CX} ${top - 12}C${l + 8} ${top - 12} ${l - 12} ${top + 8} ${l - 2} ${CY - 12}z"/>`,
      crop: `<path d="M${l} ${CY - 20}C${l + 4} ${CY - 48} ${CX - 40} ${top + 24} ${CX} ${top + 20}C${CX + 40} ${top + 24} ${r - 4} ${CY - 48} ${r} ${CY - 20}C${r + 8} ${top + 2} ${l - 8} ${top + 2} ${l} ${CY - 20}z"/>`, bald: "",
    }[L.style];
    const eye = (s) => { const x = CX + s * ex; return `<path d="M${x - 15} ${ey + 1}Q${x} ${ey - 11} ${x + 15} ${ey + 1}Q${x} ${ey + 9} ${x - 15} ${ey + 1}z" fill="#efe9e2"/><circle cx="${x}" cy="${ey - 1}" r="6.600" fill="${L.eye}"/><circle cx="${x}" cy="${ey - 1}" r="3" fill="#0b0706"/><circle cx="${x + 2}" cy="${ey - 3.500}" r="1.500" fill="#fff"/><path d="M${x - 17} ${ey + 1}Q${x} ${ey - 14} ${x + 17} ${ey + 1}" fill="none" stroke="#2c1710" stroke-width="2.800"/><path d="M${x - 15} ${ey - 8}Q${x} ${ey - 19} ${x + 16} ${ey - 7}" fill="none" stroke="${L.dark}" stroke-width="1.600" opacity=".7"/><path d="M${x - 12} ${ey + 10}Q${x} ${ey + 15} ${x + 13} ${ey + 9}" fill="none" stroke="${L.dark}" stroke-width="2" opacity="${.25 + L.age * .45}"/><path d="M${x - 18} ${ey - 21 + (s < 0 ? 2 : -3)}Q${x} ${ey - 31} ${x + 18} ${ey - 21 + (s < 0 ? -3 : 2)}" fill="none" stroke="${L.brow}" stroke-width="5" stroke-linecap="round" opacity=".85"/>`; };
    const my = CY + 47, s = L.smile;
    return `<defs><clipPath id="${id}f"><path d="${face}"/></clipPath><radialGradient id="${id}s" cx=".4" cy=".4" r=".68"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".45" stop-color="${L.dark}" stop-opacity="0"/><stop offset="1" stop-color="${L.dark}" stop-opacity=".85"/></radialGradient><linearGradient id="${id}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${L.hair}"/><stop offset="1" stop-color="${L.hair2}"/></linearGradient><filter id="${id}b" x="-.3" y="-.3" width="1.600" height="1.600"><feGaussianBlur stdDeviation="5"/></filter></defs>
      <g fill="url(#${id}h)">${back}</g>
      <path d="M${CX - 28} ${chin - 34}h56v52q-28 26-56 0z" fill="${L.skin}"/><path d="M${CX - 28} ${chin - 24}q28 34 56 0v30q-28 20-56 0z" fill="${L.dark}" opacity=".6"/>
      ${L.style === "bob" || L.style === "curls" ? "" : `<path d="M${l + 2} ${ey - 8}c-14-6-14 26 2 32zM${r - 2} ${ey - 8}c14-6 14 26-2 32z" fill="${L.skin}" stroke="${L.dark}" stroke-width="1.500"/>`}
      <path d="${face}" fill="${L.skin}"/><path d="${face}" fill="url(#${id}s)"/>
      <g clip-path="url(#${id}f)"><g filter="url(#${id}b)" fill="${L.dark}"><path opacity=".5" d="M${CX + 12} ${ey}q10 26 4 40l${w} 40V${top}z"/><ellipse opacity=".4" cx="${CX - ex}" cy="${ey - 4}" rx="19" ry="11"/><ellipse opacity=".55" cx="${CX + ex}" cy="${ey - 4}" rx="19" ry="11"/><ellipse cx="${CX}" cy="${CY + 33}" rx="15" ry="5" opacity=".6"/><ellipse cx="${CX}" cy="${my + 15}" rx="20" ry="5" opacity=".45"/></g><ellipse cx="${CX - w * .56}" cy="${CY + 25}" rx="15" ry="10" fill="#d0523c" opacity=".16" filter="url(#${id}b)"/>
        ${L.beard ? `<path d="M${l - 4} ${CY + 14}q14 22 30 22q34-12 68 0q16 0 40-22v90H${l - 4}z" fill="${L.beard}"/><path d="M${CX - 22} ${my}q22-8 44 0q-22 14-44 0z" fill="${L.skin}"/>` : ""}</g>
      ${eye(-1)}${eye(1)}
      <path d="M${CX - 5} ${ey + 4}q-6 20-9 25q2 6 9 4q5 4 10 0q8 2 9-4q-3-6-7-14" fill="none" stroke="${L.dark}" stroke-width="2.200" opacity=".75"/><path d="M${CX - 2} ${ey + 2}q-3 14 0 24" stroke="#fff" stroke-width="4" opacity=".16" fill="none"/>
      ${L.moustache ? `<path d="M${CX - 34} ${my - 2}q14-15 34-10q20-5 34 10q-18-3-34-2q-16-1-34 2z" fill="${L.moustache}"/>` : ""}
      <path d="M${CX - 23} ${my - s * .5}Q${CX - 8} ${my - 7} ${CX} ${my - 4}Q${CX + 8} ${my - 7} ${CX + 23} ${my - s * .5}Q${CX} ${my + 8 + s} ${CX - 23} ${my - s * .5}z" fill="${L.style === "crop" || L.collar === "tie" ? L.dark : "#a94f45"}" opacity=".8"/><path d="M${CX - 24} ${my - s * .5}Q${CX} ${my + s} ${CX + 24} ${my - s * .5}" fill="none" stroke="#4c1d17" stroke-width="2.200"/>
      <g fill="none" stroke="${L.dark}" stroke-width="2" opacity="${L.age * .7}"><path d="M${CX - 22} ${CY + 26}q-12 10-12 24M${CX + 22} ${CY + 26}q12 10 12 24M${CX - 28} ${CY - 52}q28-7 56 0M${CX - 22} ${CY - 62}q22-5 44 0M${CX - ex - 22} ${ey + 2}l-8-4M${CX - ex - 22} ${ey + 6}l-8 3M${CX + ex + 22} ${ey + 2}l8-4M${CX + ex + 22} ${ey + 6}l8 3"/></g>
      <g fill="${L.hair}">${front}</g>${front && L.style !== "crop" ? `<path d="M${l + 6} ${CY - 40}Q${CX - 30} ${top - 2} ${CX - 4} ${top - 2}" stroke="#fff" opacity=".18" stroke-width="6" fill="none"/>` : ""}
      ${L.glasses ? `<g fill="#cfe6ee" fill-opacity=".12" stroke="${L.glasses}" stroke-width="4"><rect x="${CX - ex - 22}" y="${ey - 15}" width="44" height="33" rx="13"/><rect x="${CX + ex - 22}" y="${ey - 15}" width="44" height="33" rx="13"/><path d="M${CX - ex + 22} ${ey - 3}q${ex - 22} -8 ${2 * ex - 44} 0M${CX - ex - 22} ${ey - 5}L${l - 3} ${ey - 9}M${CX + ex + 22} ${ey - 5}L${r + 3} ${ey - 9}"/></g>` : ""}`;
  }
  function body(look) {
    const L = LOOKS[look], collar = {
      scarf: `<path d="M98 236q52 44 104 0l12 26q-64 46-128 0z" fill="#d8a53d"/><path d="M104 246q48 36 92 0" stroke="#a87420" stroke-width="3" fill="none"/>`, round: `<path d="M112 238q38 34 76 0l10 12q-48 44-96 0z" fill="#dfe0dd"/>`,
      tie: `<path d="M112 228l38 34 38-34 22 18-50 54h-20l-50-54z" fill="#e2e0d8"/><path d="M140 260h20l8 40h-36z" fill="${L.tie}"/>`, coat: `<path d="M112 230l38 40 38-40 14 14-46 56h-12l-46-56z" fill="${L.tie}"/><path d="M92 240l40 60H60z M208 240l-40 60h72z" fill="#2f3741"/>`,
      roll: `<path d="M108 226q42 26 84 0l4 30q-46 28-92 0z" fill="#2c4660"/>`, v: `<path d="M118 236l32 48 32-48 12 6-44 58-44-58z" fill="#e9e4d6"/>`,
    }[L.collar];
    return `<path d="M4 300C10 262 60 250 108 236h84C240 250 290 262 296 300z" fill="${L.cloth}"/><path d="M192 236c48 14 98 26 104 64H200z" fill="#000" opacity=".22"/>${collar}`;
  }
  function portrait(look, label) {
    const L = LOOKS[look], id = "g" + ++n;
    return `<svg class="portrait" viewBox="0 0 300 300" role="img" aria-label="${label}"><defs><radialGradient id="${id}" cx=".35" cy=".35" r=".9"><stop offset="0" stop-color="${L.bg[0]}"/><stop offset="1" stop-color="${L.bg[1]}"/></radialGradient></defs><rect width="300" height="300" fill="url(#${id})"/><g transform="translate(-7 6) scale(1.050)">${head(look).replace(/(<path d="M122)/, body(look) + "$1")}</g></svg>`;
  }

  /* ---- photos ---- */
  const grain = (id, k) => `<filter id="${id}" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  ${k} 0 0 0 -${k * .36}"/></filter>`;
  const PHOTOS = {
    /* The van from behind, at the ferry slip, before sunrise: grey, with grain, and the plate found by the desk in green. */
    van: () => `<defs>${grain("gr-van", 1.1)}<linearGradient id="vsky" x2="0" y2="1"><stop offset="0" stop-color="#2b3138"/><stop offset="1" stop-color="#9aa3aa"/></linearGradient><radialGradient id="vlamp"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#dfe6ea" stop-opacity=".7"/><stop offset="1" stop-color="#cfd8dc" stop-opacity="0"/></radialGradient><linearGradient id="vbody" x2="1" y2=".3"><stop offset="0" stop-color="#c6cbce"/><stop offset=".7" stop-color="#8f979c"/><stop offset="1" stop-color="#59626a"/></linearGradient></defs>
      <rect width="600" height="380" fill="url(#vsky)"/><path d="M0 172h600v60H0z" fill="#59646c"/><path d="M0 172h600" stroke="#bfc8cd" stroke-width="2"/><path d="M20 184h70M130 192h60M470 182h90M520 196h60M30 208h90" stroke="#8e9aa1" stroke-width="2"/><path d="M430 158h70l8 14h-86zM446 144h34v14h-34z" fill="#1d242a"/>
      <path d="M0 380V262L210 214h180l210 52v114z" fill="#33393e"/><path d="M0 330l600-30M0 296l600-12" stroke="#474f55" stroke-width="3"/>
      <path d="M70 60h8v200h-8zM66 56h46v8H66z" fill="#14191d"/><circle cx="104" cy="72" r="62" fill="url(#vlamp)"/><circle cx="104" cy="72" r="8" fill="#fff"/>
      <ellipse cx="304" cy="334" rx="170" ry="20" fill="#0d1013" opacity=".8"/>
      <path d="M170 318V108c0-26 12-38 38-40h188c26 2 38 14 38 40v210z" fill="url(#vbody)"/><path d="M196 92h206" stroke="#e3e8ea" stroke-width="3" opacity=".6"/><path d="M196 104h100v76H190zM308 104h100l8 76H308z" fill="#171c21"/><path d="M200 108h40l-30 68h-16z" fill="#59656d" opacity=".7"/>
      <path d="M302 70v248" stroke="#33393e" stroke-width="4"/><path d="M292 206h20v12h-20z" fill="#2a2f34"/><path d="M174 228h16v44h-16zM414 228h16v44h-16z" fill="#efeff0"/><path d="M166 300h272v24H166z" fill="#22272c"/><path d="M186 322h44v30h-44zM374 322h44v30h-44z" fill="#0c0e10"/>
      <path d="M434 118l54 24v160l-54 16z" fill="#6f787e"/><path d="M444 134l34 16v52l-34-8z" fill="#20262b"/><path d="M448 262q90 20 116-24" stroke="#cfd6da" stroke-width="9" opacity=".25" fill="none"/>
      <rect x="226" y="238" width="152" height="46" rx="3" fill="#dfe3e4"/><text x="302" y="274" text-anchor="middle" font-size="38" font-weight="900" textLength="132" fill="#14181b">GL 4180</text>
      <rect width="600" height="380" filter="url(#gr-van)" opacity=".5"/><rect x="210" y="224" width="184" height="74" fill="#00d060" fill-opacity=".3" stroke="#00b050"/><path d="M200 238v-24h24M380 214h24v24M404 284v24h-24M224 308h-24v-24" fill="none" stroke="#19f06c" stroke-width="4"/>`,
    /* Dorothea on the pier with a cake, in the colours of a cheap print. */
    pier: () => `<defs>${grain("gr-pier", .7)}<linearGradient id="psky" x2="0" y2="1"><stop offset="0" stop-color="#5b9ac0"/><stop offset="1" stop-color="#dcebe6"/></linearGradient><linearGradient id="psea" x2="0" y2="1"><stop offset="0" stop-color="#2e6f86"/><stop offset="1" stop-color="#1d4a5f"/></linearGradient></defs>
      <rect width="600" height="380" fill="url(#psky)"/><path d="M380 70q30-26 60-6 26-22 52 4 34 0 30 22H366q-6-16 14-20z" fill="#fff" opacity=".8"/><rect y="168" width="600" height="212" fill="url(#psea)"/><path d="M0 168q70-30 150-10l60 10z" fill="#6d8a6d"/><path d="M96 150v-34h10v34M92 116h18l-9-10z" fill="#f3efe4" stroke="#b84a3c" stroke-width="2"/>
      <path d="M20 200h80M150 214h60M420 196h90M500 220h80M30 240h60" stroke="#8fc0cc" stroke-width="3" opacity=".7"/><path d="M0 380l210-150h180l210 150z" fill="#a88f6e"/><path d="M60 380l166-150M190 380l60-150M302 380V230M420 380l-60-150M544 380L378 230" stroke="#6c573f" stroke-width="3"/><path d="M0 250h196M404 250h196M40 214v80M130 214v56M560 214v80M470 214v56" stroke="#e8e2d2" stroke-width="7"/>
      <g transform="translate(168 46) scale(.9)"><path d="M56 372C52 300 60 262 108 240h84c48 22 56 60 52 132z" fill="#7f3140"/>${head("vance")}<path d="M98 236q52 44 104 0l12 26q-64 46-128 0z" fill="#d8a53d"/><path d="M58 300q-8 40 42 46l100 0q50-6 42-46l-22 4q0 22-28 22H108q-28 0-28-22z" fill="#8f3a4a"/></g>
      <g><path d="M226 322h152l-10 22H236z" fill="#e9e9ec"/><path d="M244 284h116v40H244z" fill="#f3dcc0"/><path d="M244 284q58-14 116 0v12q-10 10-19 0-10 12-20 0-10 12-20 0-10 12-19 0-10 10-19 0-10 10-19 0z" fill="#c8475c"/><g stroke="#f7f2d8" stroke-width="4"><path d="M270 280v-18M290 277v-18M312 277v-18M334 280v-18"/></g><g fill="#ffcf4a"><circle cx="270" cy="258" r="4"/><circle cx="290" cy="255" r="4"/><circle cx="312" cy="255" r="4"/><circle cx="334" cy="258" r="4"/></g></g>
      <rect width="600" height="380" fill="#ffb35c" opacity=".1"/><rect width="600" height="380" filter="url(#gr-pier)" opacity=".3"/><text x="574" y="356" text-anchor="end" class="stamp" font-size="26" fill="#ffa640">91 08 19</text>`,
  };
  const photo = (name, label) => `<svg class="photo" viewBox="0 0 600 380" role="img" aria-label="${label}">${PHOTOS[name]()}</svg>`;

  /* Pictures of the vehicles, 300 x 192. */
  function vehicle(look) {
    const v = look === "van", c = v ? ["#d9c9a0", "#a8966c"] : ["#5f8d62", "#3b5f40"], plate = v ? "GL 4180" : "GL 4130";
    return `<svg class="vehicle" viewBox="0 0 300 192" role="img" aria-label="${v ? "A sand-coloured van" : "A green truck"}"><rect width="300" height="192" fill="#b9c4c4"/><path d="M0 60q60-24 130-8t170-10v60H0z" fill="#71836f"/><path d="M0 100h300v92H0z" fill="#8b8a84"/><path d="M0 128h300" stroke="#a5a49d" stroke-width="3"/><ellipse cx="150" cy="160" rx="126" ry="9" fill="#3a3a38" opacity=".6"/>
      ${v ? `<path d="M30 148V62q2-18 20-18h136q14 0 24 14l24 34 30 8q8 4 8 14v34z" fill="${c[0]}"/><path d="M30 112h242v36H30z" fill="${c[1]}"/><path d="M174 54h12q8 0 14 10l20 28h-46z" fill="#26343c"/><path d="M52 56h46v30H52zM106 56h56v30h-56z" fill="#33434c"/><path d="M168 48v100M104 48v100" stroke="#7e6f4c" stroke-width="2"/>`
        : `<path d="M22 146V78h140v68z" fill="#6b5b43"/><path d="M22 90h140M22 104h140M22 118h140" stroke="#4b3f2e" stroke-width="3"/><path d="M168 148V52h52l22 40 28 6q8 3 8 12v38z" fill="${c[0]}"/><path d="M168 118h110v30H168z" fill="${c[1]}"/><path d="M180 62h32l16 30h-48z" fill="#26343c"/>`}
      <g fill="#1b1b1c"><circle cx="78" cy="148" r="22"/><circle cx="222" cy="148" r="22"/></g><g fill="#a7a9a8"><circle cx="78" cy="148" r="10"/><circle cx="222" cy="148" r="10"/></g><rect x="252" y="126" width="38" height="13" fill="#eee"/><text x="271" y="136" font-size="9.500" font-weight="700" text-anchor="middle" fill="#111">${plate}</text></svg>`;
  }
  return { seal, icon, portrait, photo, vehicle, LOOKS };
})();
if (typeof module !== "undefined") module.exports = ART;
