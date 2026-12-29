"use strict";
/* The terminal as an object: case, deck and cabinet, in an SVG of our own.
   Units are those of the corrected frame: the outer edge of the screen bezel is the rectangle 530,170 to 1419,870.
   Case and deck are traced on store images ss_1beac9 and ss_e7f3d5, corrected to that rectangle; the cabinet on
   ss_c81868. The brand, the room, the door and the porthole are ours. */
(function (root) {
  const RIM = "M290 32H1392C1450 34 1490 90 1492 165L1480 950Q1482 968 1490 985L1555 1165C1562 1212 1520 1262 1470 1262H235C180 1262 130 1225 142 1170L222 990Q230 970 230 950L192 165C196 80 240 34 290 32Z";
  const FACE = "M322 72H1372C1424 74 1454 112 1456 172L1446 952L1512 1165C1518 1200 1495 1228 1460 1228H245C205 1228 172 1200 180 1165L258 985L264 950L232 172C234 110 272 74 322 72Z";
  const PLATE = "M285 162H462Q484 164 484 190L482 948Q484 970 502 972H1395Q1412 974 1418 990L1470 1125Q1474 1142 1455 1142H245Q230 1142 236 1125L298 985L266 190Q266 164 285 162Z";
  /* The glass, traced from the edges of the corrected ss_1beac9: widest above the middle, narrower at the foot. */
  const GLASS = "M585 405C585 330 592 282 640 264C668 253 800 246 965 246C1130 246 1240 250 1285 262C1330 275 1343 330 1343 405C1343 520 1330 640 1313 745C1306 785 1290 800 1250 806C1160 816 1060 821 965 821C860 821 760 816 690 810C645 805 627 795 619 750C603 660 585 520 585 405Z";
  const holes = () => { let s = ""; for (const [n, r, a] of [[1, 0, 0], [8, 28, .2], [12, 52, 0]]) for (let i = 0; i < n; i++) s += `<circle cx="${(387 + r * Math.cos(a + i * 2 * Math.PI / n)).toFixed(1)}" cy="${(872 + r * 1.04 * Math.sin(a + i * 2 * Math.PI / n)).toFixed(1)}" r="7.6"/>`; return s; };
  const screw = (x, y) => `<circle cx="${x}" cy="${y}" r="12" fill="#3d3228"/><circle cx="${x}" cy="${y}" r="9.5" fill="#9b8a75"/><path d="M${x - 5} ${y - 5}l10 10m0-10l-10 10" stroke="#54473a" stroke-width="2.5"/>`;
  const led = (x, y) => `<rect x="${x - 22}" y="${y - 12}" width="42" height="24" rx="9" fill="url(#k-pill)"/><rect x="${x - 5}" y="${y - 5.5}" width="11" height="11" fill="#7bd314"/><rect x="${x - 9}" y="${y - 9}" width="19" height="19" rx="5" fill="#79c513" opacity=".28"/>`;
  const slider = (y) => `<rect x="338" y="${y}" width="88" height="22" rx="10" fill="#0a0b0a"/><rect x="368" y="${y + 3}" width="30" height="16" rx="3" fill="#8b7a66"/><rect x="368" y="${y + 3}" width="30" height="5" rx="2" fill="#b3a18a"/>`;
  /* The deck lies further back at the top: a point (u, v) of 0..1 in the block of keys goes to the traced trapeze. */
  const keys = () => {
    const at = (u, v) => [688 - 25 * v + (577 + 50 * v) * u, 988 + 132 * v].map((n) => n.toFixed(1)).join(" "); let s = "";
    const rows = [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.6], [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.1], [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.8], [2.2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.4], [1.2, 1.2, 1.2, 6.4, 1.2, 1.1, 1.1, 1.2]];
    rows.forEach((row, r) => { const sum = row.reduce((a, b) => a + b); let x = 0; for (const w of row) { const a = x / sum + .004, b = (x + w) / sum - .004, t = r / 5 + .012, e = (r + 1) / 5 - .012; s += `<path d="M${at(a, t)}L${at(b, t)}L${at(b, e)}L${at(a, e)}Z" fill="#10181a"/><path d="M${at(a + .008, t + .015)}L${at(b - .008, t + .015)}L${at(b - .008, e - .045)}L${at(a + .008, e - .045)}Z" fill="#1c2628"/>`; x += w; } });
    return s;
  };
  const grain = () => { let s = "", n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 34; i++) { const y = i * 5 + rnd() * 4, d = rnd() * 7 - 3.5; s += `<path d="M0 ${y.toFixed(1)}C150 ${(y + d).toFixed(1)} 350 ${(y - d).toFixed(1)} 500 ${y.toFixed(1)}" stroke="${rnd() < .3 ? "#3b2d20" : "#120e0a"}" stroke-width="${(.7 + rnd() * 2.4).toFixed(1)}" opacity="${(.25 + rnd() * .45).toFixed(2)}" fill="none"/>`; } return s; };

  const draw = () => `
<svg class="case" viewBox="0 0 1700 2240" aria-hidden="true" focusable="false">
 <defs>
  <clipPath id="k-glass" clipPathUnits="objectBoundingBox"><path transform="scale(${1 / 759} ${1 / 576}) translate(-585 -246)" d="${GLASS}"/></clipPath>
  <linearGradient id="k-cream" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8c785f"/><stop offset=".5" stop-color="#7a6853"/><stop offset="1" stop-color="#5a4e40"/></linearGradient>
  <linearGradient id="k-plate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#816d57"/><stop offset=".5" stop-color="#836d56"/><stop offset="1" stop-color="#6b5a48"/></linearGradient>
  <linearGradient id="k-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3a32"/><stop offset="1" stop-color="#2c2e29"/></linearGradient>
  <linearGradient id="k-left" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#64594b"/><stop offset="1" stop-color="#443f37"/></linearGradient>
  <linearGradient id="k-right" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#403930"/><stop offset="1" stop-color="#605446"/></linearGradient>
  <linearGradient id="k-low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#665746"/><stop offset="1" stop-color="#7c6852"/></linearGradient>
  <linearGradient id="k-pill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d7862"/><stop offset="1" stop-color="#4a3d31"/></linearGradient>
  <linearGradient id="k-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1d19" stop-opacity=".2"/><stop offset=".72" stop-color="#0c0b09" stop-opacity=".3"/><stop offset=".78" stop-color="#050706" stop-opacity=".75"/><stop offset="1" stop-color="#050505" stop-opacity=".85"/></linearGradient>
  <radialGradient id="k-pad" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#6d6152"/><stop offset=".6" stop-color="#4f463b"/><stop offset="1" stop-color="#1e1b18"/></radialGradient>
  <radialGradient id="k-blue"><stop offset="0" stop-color="#1a3cff" stop-opacity=".5"/><stop offset="1" stop-color="#1a3cff" stop-opacity="0"/></radialGradient>
  <pattern id="k-wood" width="500" height="172" patternUnits="userSpaceOnUse"><rect width="500" height="172" fill="#241c15"/>${grain()}</pattern>
  <pattern id="k-quilt" width="250" height="330" patternUnits="userSpaceOnUse" x="100" y="-40"><rect width="250" height="330" fill="#15130f"/><rect x="3" y="3" width="244" height="324" rx="58" fill="url(#k-pad)"/><circle cx="0" cy="0" r="9" fill="#0b0b0a"/><circle cx="250" cy="0" r="9" fill="#0b0b0a"/><circle cx="0" cy="330" r="9" fill="#0b0b0a"/><circle cx="250" cy="330" r="9" fill="#0b0b0a"/></pattern>
 </defs>

 <!-- room: ours -->
 <rect x="-3000" y="-1500" width="7700" height="3240" fill="url(#k-quilt)"/>
 <rect x="-3000" y="1700" width="7700" height="2200" fill="#0c1718"/><path d="M-3000 1700H4700" stroke="#23312f" stroke-width="14"/>
 <g class="port"><circle cx="-560" cy="640" r="300" fill="#4d4337"/><circle cx="-560" cy="640" r="252" fill="#191612"/><circle cx="-560" cy="640" r="232" fill="#03060b"/>
  <g fill="#cfd8dc"><circle cx="-650" cy="560" r="4"/><circle cx="-520" cy="500" r="3"/><circle cx="-440" cy="640" r="4"/><circle cx="-600" cy="740" r="3"/><circle cx="-500" cy="780" r="2.5"/><circle cx="-700" cy="670" r="2.5"/></g>
  <g class="tug"><circle cx="-584" cy="640" r="8" fill="#ffd98a"/><circle cx="-548" cy="640" r="8" fill="#ffd98a"/></g></g>
 <g class="door"><rect x="1880" y="250" width="840" height="1450" rx="130" fill="#4b4136"/><rect x="1925" y="295" width="750" height="1360" rx="100" fill="#0a0c0b"/>
  <g class="beyond"><rect x="1925" y="295" width="750" height="1360" rx="100" fill="#ffe9b0"/><circle cx="2300" cy="800" r="230" fill="#fffdf2"/></g>
  <g class="leaf"><rect x="1925" y="295" width="750" height="1360" rx="100" fill="url(#k-cream)"/><rect x="1985" y="360" width="630" height="1230" rx="70" fill="none" stroke="#3b3128" stroke-width="10"/><circle cx="2300" cy="980" r="150" fill="none" stroke="#2b2621" stroke-width="26"/><path d="M2300 830V1130M2150 980H2450" stroke="#2b2621" stroke-width="22"/><circle cx="2300" cy="980" r="34" fill="#8b7a66"/>
   <text x="2300" y="620" text-anchor="middle" font-size="190" fill="#1d1915">3</text><text x="2300" y="715" text-anchor="middle" font-size="62" fill="#1d1915" letter-spacing="8">LAMP ROOM</text></g></g>

 <!-- cabinet: ss_c81868 -->
 <path d="M205 1290H1500Q1530 1294 1530 1330L1490 1995Q1486 2030 1450 2030H260Q225 2030 222 1995L172 1330Q172 1294 205 1290Z" fill="url(#k-cream)"/>
 <path d="M240 1330H1466Q1490 1332 1488 1356L1450 1985H262L214 1356Q214 1332 240 1330Z" fill="#14110d"/>
 <path d="M275 1372H882V1930H315Z" fill="#6a5d4d"/><path d="M892 1372H1440L1412 1930H892Z" fill="#6a5d4d"/>
 <path d="M385 1440H830V1860H400Z" fill="none" stroke="#4c4236" stroke-width="7"/><path d="M892 1440H1436M892 1560H1430" stroke="#2f271f" stroke-width="7"/>
 <rect x="790" y="1590" width="60" height="170" rx="26" fill="none" stroke="#161310" stroke-width="20"/>
 <rect x="918" y="1590" width="256" height="300" fill="#0b0b09"/>${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${936 + (i % 3) * 76}" y="${1610 + (i > 2 ? 46 : 0)}" width="66" height="36" rx="3" fill="#f3dc7a"/>`).join("")}<g fill="#5c5348"><circle cx="965" cy="1852" r="11"/><circle cx="1045" cy="1852" r="11"/><circle cx="1122" cy="1852" r="11"/></g>
 <circle cx="1330" cy="1815" r="70" fill="#16130f"/><path d="M1268 1785h124m-130 20h136m-136 20h136m-130 20h124m-100 20h76m-76-100h76M1330 1748v134" stroke="#6a5d4d" stroke-width="6"/>
 <path d="M212 2045H1460V2200H212Z" fill="#4a3d31"/><path d="M262 2075H1412V2165H262Z" fill="#0a0a08"/>

 <!-- case -->
 <path d="${RIM}" fill="url(#k-cream)" stroke="#1b1712" stroke-width="5"/>
 <path d="M300 40H1385C1440 44 1478 90 1482 160" fill="none" stroke="#8d7359" stroke-width="5" opacity=".7"/>
 <path d="${FACE}" fill="url(#k-wood)"/><path d="${FACE}" fill="url(#k-shade)" stroke="#070908" stroke-width="8"/>
 <path d="M520 958H1440" stroke="#7a6a56" stroke-width="7" opacity=".5"/>
 <path d="${PLATE}" fill="url(#k-plate)" stroke="#2a221b" stroke-width="4"/>
 <path d="M288 167H460Q478 168 479 190" fill="none" stroke="#927862" stroke-width="3" opacity=".8"/>
 ${screw(289, 191)}${screw(453, 190)}${screw(315, 984)}${screw(1405, 984)}${screw(258, 1124)}${screw(1446, 1122)}
 <path d="M330 268H416V548H332Z" fill="#7d6953" stroke="#463a2f" stroke-width="3"/><path d="M357 285V348L364 352L374 472L384 476V530" fill="none" stroke="#1a1611" stroke-width="7"/><path d="M372 352L384 470" fill="none" stroke="#4c3e32" stroke-width="2.5"/>
 <rect x="380" y="292" width="16" height="36" rx="3" fill="#574636"/><rect x="383" y="294" width="9" height="17" rx="3" fill="#ffa01c"/>
 ${[[326, 627], [383, 627], [438, 627], [317, 671], [372, 671], [427, 671]].map(([x, y]) => led(x, y)).join("")}
 ${slider(716)}${slider(750)}<g fill="#0b0c0b">${holes()}</g>
 <rect x="330" y="992" width="304" height="46" rx="10" fill="none" stroke="#3f342a" stroke-width="4"/><text x="348" y="1027" font-size="32" fill="#3b3027" stroke="#9a836c" stroke-width=".8" letter-spacing="3">CANDELA</text><text x="500" y="1026" font-size="24" fill="#3b3027">Desk Set 7</text>
 <path d="M352 1050H612L588 1160H297Z" fill="#0c100f"/><path d="M372 1064H578L570 1112H354Z" fill="#273030"/><g fill="#b9b09c"><path d="M322 1138l14 7l-14 7z"/><path d="M368 1138l10 7l-10 7zm10 0l10 7l-10 7z"/><path d="M430 1138l-10 7l10 7zm-10 0l-10 7l10 7z"/><rect x="462" y="1139" width="12" height="12"/><path d="M508 1138h4v14h-4zm8 0h4v14h-4z"/><circle cx="562" cy="1145" r="8"/></g>
 <path d="M684 984H1268L1295 1124H658Z" fill="#050808"/>${keys()}
 <g transform="rotate(-7 1340 1050)"><rect x="1308" y="1018" width="22" height="64" rx="10" fill="#0a0b0a"/><rect x="1346" y="1018" width="22" height="64" rx="10" fill="#0a0b0a"/><rect x="1311" y="1036" width="16" height="26" rx="3" fill="#8b7a66"/><rect x="1349" y="1036" width="16" height="26" rx="3" fill="#8b7a66"/></g>

 <!-- bezel: four slopes down to the glass -->
 <path d="M562 170H1388Q1419 172 1419 205V838Q1417 868 1386 870H560Q530 868 530 836V202Q532 172 562 170Z" fill="#2b2620"/>
 <path d="M540 180L700 330L1240 330L1410 180Q1402 172 1388 171H562Q548 172 540 180Z" fill="url(#k-top)"/>
 <path d="M540 180L700 330L720 750L540 861Q531 852 530 836V202Q531 190 540 180Z" fill="url(#k-left)"/>
 <path d="M1410 180L1240 330L1220 750L1410 860Q1418 850 1419 838V205Q1418 190 1410 180Z" fill="url(#k-right)"/>
 <path d="M540 861L720 750L1220 750L1410 860Q1400 869 1386 870H560Q548 868 540 861Z" fill="url(#k-low)"/>
 <path d="M550 188L622 256" stroke="#b5ac9a" stroke-width="4" stroke-linecap="round" opacity=".5"/>
 <path d="M546 857L640 799M1405 857L1300 796" stroke="#8b705a" stroke-width="3" opacity=".6"/>
 <path d="${GLASS}" fill="#070d10" stroke="#17211f" stroke-width="11"/><path d="${GLASS}" fill="none" stroke="#060807" stroke-width="5"/>
 <circle cx="1357" cy="919" r="80" fill="url(#k-blue)"/>
</svg>`;

  /* A moth, line by line. It looks out from the lower edge, as the frames have a figure there. Ours in every shape. */
  const moth = `<svg class="moth" viewBox="0 0 110 112" aria-hidden="true" focusable="false"><g transform="rotate(14 55 80)" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
   <path d="M46 40C40 26 28 18 14 20M60 40C64 26 76 16 90 18"/><path stroke-width="2" d="M39 29l-3-9M32 23l-1-9M25 20l1-8M34 27l-9 4M27 22l-6 6M67 28l3-10M74 22l1-9M81 19l-1-8M71 26l9 4M79 20l6 6"/>
   <path fill="#060d0f" d="M42 60C28 62 14 78 8 118H50M64 60C78 62 94 78 100 118H56"/><path d="M53 74V120M20 96C28 88 38 88 46 96M60 96C68 88 80 88 88 96"/><circle cx="33" cy="98" r="4.5"/><circle cx="74" cy="98" r="4.5"/>
   <path fill="#060d0f" d="M34 66l5 7l6-5l5 7l5-7l6 6l5-7l5 4C72 62 68 58 64 57H42C38 58 34 62 34 66Z"/>
   <path fill="#060d0f" d="M53 34C40 34 34 42 35 50C36 58 44 63 53 63C62 63 70 58 71 50C72 42 66 34 53 34Z"/><circle cx="44" cy="48" r="5.5" fill="currentColor" stroke="none"/><circle cx="62" cy="48" r="5.5" fill="currentColor" stroke="none"/><path stroke-width="2" d="M50 57q3 2 6 0"/></g></svg>`;
  root.ARNA_CASE = { draw, moth };
})(typeof window === "undefined" ? globalThis : window);
