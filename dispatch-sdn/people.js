"use strict";
/* The eight neighbours on the desk tonight: what they are good at, and their portraits, drawn here.
   Skills go round the five-sided figure from the top: HANDS, CALM, LEGS, WORDS, WITS; 0 to 5. */

const SKILLS = ["HANDS", "CALM", "LEGS", "WORDS", "WITS"];

const PEOPLE = (() => {
  /* A face seen from the front, a little turned (t from -1 to 1). Flat colours: skin, shade, deep. */
  function face({ skin, shade, deep, t = 0, w = 27, jaw = 15, top = 48, chin = 116, brow = 0, eye = "#e9e2cf", iris = "#3b2a20", lid = 0, mouth = 0, lip, brows = "#2a1d1a", thick = 4, old = 0, ears = true }) {
    const x = 85 + t * 4, s = t >= 0 ? -1 : 1, m = 85 + t * 11, y = top + (chin - top) * .5, L = x - w, R = x + w, e = 13.2;
    const eyes = [-1, 1].map((d) => { const cx = m + d * e * (1 - .18 * t * d), k = 6.6 * (1 - .15 * t * d); return `
      <path fill="${eye}" d="M${cx - k} ${y + 1 + lid * .4} Q${cx} ${y - 5 + lid} ${cx + k} ${y} Q${cx + 1} ${y + 4.4} ${cx - k} ${y + 1}Z"/><circle fill="${iris}" cx="${cx + t * 1.6}" cy="${y - .2 + lid * .3}" r="2.7"/>
      <path fill="none" stroke="${deep}" stroke-width="2" d="M${cx - k - 1} ${y + .5 + lid * .4} Q${cx} ${y - 5.6 + lid} ${cx + k + 1} ${y - .4}"/>
      <path fill="${brows}" d="M${cx - d * 8} ${y - 9 + brow * 3.4} L${cx + d * 9.5} ${y - 12 - brow * 1.2} l${d * -1} ${thick * .7} L${cx - d * 7.5} ${y - 9 + brow * 3.4 + thick}Z"/>${old ? `<path fill="none" stroke="${shade}" stroke-width="1.5" d="M${cx - 5} ${y + 7} q5 3 ${10} 0 M${cx + d * 9} ${y + 1} l${d * 4} 2"/>` : ""}`; }).join("");
    const n = y + (chin - top) * .23, q = y + (chin - top) * .34, lips = lip ?? deep;
    return `<path fill="${shade}" d="M${x - 14} ${chin - 18} L${x - 16} 142 Q85 160 ${x + 16} 142 L${x + 14} ${chin - 18}Z"/><path fill="${deep}" d="M${x - 14} ${chin - 8} Q85 ${chin + 16} ${x + 15} ${chin - 9} L${x + 15} ${chin - 1} Q85 ${chin + 26} ${x - 15} ${chin + 1}Z"/>
      ${ears ? `<path fill="${shade}" d="M${L + 1} ${y - 5} q-8 -4 -7 6 q1 11 8 11Z M${R - 1} ${y - 5} q8 -4 7 6 q-1 11 -8 11Z"/>` : ""}
      <path fill="${skin}" d="M${L} ${top + 12} Q${L} ${top - 8} ${x} ${top - 8} Q${R} ${top - 8} ${R} ${top + 12} L${R - 1} ${y + 12} L${x + jaw} ${chin - 4} Q${x} ${chin + 4} ${x - jaw} ${chin - 4} L${L + 1} ${y + 12}Z"/>
      <path fill="${shade}" d="${s < 0 ? `M${L} ${top + 6} L${L + 8} ${y - 8} L${L + 5} ${y + 4} L${L + 13} ${y + 16} L${x - jaw + 9} ${chin} L${x - jaw} ${chin - 4} L${L + 1} ${y + 12}Z` : `M${R} ${top + 6} L${R - 8} ${y - 8} L${R - 5} ${y + 4} L${R - 13} ${y + 16} L${x + jaw - 9} ${chin} L${x + jaw} ${chin - 4} L${R - 1} ${y + 12}Z`}"/>
      <path fill="${shade}" d="M${m + s * 1} ${y - 5} L${m + s * 5} ${n + 2} L${m - s * 4} ${n + 4} L${m - s * 1} ${n - 2}Z"/><path fill="${deep}" d="M${m - 4.5} ${n + 2.5} q4.5 3.4 9 0 q-4.5 5 -9 0Z"/>
      ${eyes}<path fill="${lips}" d="M${m - 9} ${q + 3 - mouth * 1.6} Q${m} ${q + 2 + mouth * 2.6} ${m + 9} ${q + 2.6 - mouth * 1.6} Q${m} ${q + 7 + mouth * 3} ${m - 9} ${q + 3 - mouth * 1.6}Z"/><path fill="none" stroke="${shade}" stroke-width="2" d="M${m - 5} ${q + 10} q5 2 10 0"/>
      ${old ? `<path fill="none" stroke="${shade}" stroke-width="1.8" d="M${m - 9} ${n + 2} q-4 5 -3 10 M${m + 9} ${n + 2} q4 5 3 10 M${m - 9} ${top + 7} q9 -3 18 0 M${m - 7} ${top + 12} q7 -2 14 0"/>` : ""}`;
  }
  const back = (c = "#484030") => `<rect width="170" height="186" fill="${c}"/>`;

  const ART = {
    /* Piano tuner: silver crop, tuning fork behind the ear. */
    hester: () => `<path fill="#8f9596" d="M50 74 Q40 26 88 24 Q132 26 122 76 L112 92 L58 92Z"/><path fill="#1f3a4a" d="M20 186 Q22 148 62 138 L108 138 Q150 148 152 186Z"/><path fill="#142a38" d="M20 186 Q22 148 62 138 L70 186Z"/><path fill="#d9cba6" d="M66 134 L86 186 L106 134 L98 128 L72 128Z"/>
      ${face({ skin: "#d7a583", shade: "#ae7a62", deep: "#7a4d42", t: -.55, w: 25, jaw: 12, chin: 114, brow: -.5, mouth: .4, brows: "#75797b", thick: 3, old: 1, iris: "#2f5a63", lip: "#93484a" })}
      <path fill="#c5cbc9" d="M54 80 Q48 34 88 30 Q124 30 118 78 L110 62 Q108 50 96 48 L104 58 Q84 46 74 58 L78 48 Q62 54 60 66Z"/><path fill="#8f9596" d="M54 80 Q50 48 66 38 Q58 56 60 66Z"/><path fill="none" stroke="#1c1512" stroke-width="2.2" d="M58 81 a10 8 0 1 0 20 0 a10 8 0 1 0 -20 0 M83 80 a10 8 0 1 0 20 0 a10 8 0 1 0 -20 0 M78 79 h5 M103 78 l11 -4"/>
      <path fill="none" stroke="#e8b04a" stroke-width="4" stroke-linecap="round" d="M124 92 L122 70 M116 40 L116 58 Q117 70 122 70 Q128 69 128 58 L127 38"/>`,
    /* Night baker: big, flour, a paper cap. */
    bram: () => `<path fill="#d8d2c0" d="M2 186 Q4 142 52 134 L118 134 Q166 142 168 186Z"/><path fill="#a9a596" d="M2 186 Q4 142 52 134 L60 186Z M118 150 L126 186 L108 186Z"/><path fill="#8a4a32" d="M46 136 L52 186 L62 186 L58 134Z M124 136 L118 186 L108 186 L112 134Z"/>
      ${face({ skin: "#8a5638", shade: "#663a28", deep: "#40231c", t: .35, w: 31, jaw: 21, top: 50, chin: 122, brow: -.7, mouth: .7, thick: 5.5, brows: "#1b1210", lip: "#6b3029" })}
      <path fill="#1b1210" d="M56 92 Q58 118 74 124 Q90 132 106 122 Q118 112 116 90 L111 100 Q106 106 100 104 Q90 98 80 105 Q66 108 62 98Z"/><path fill="#6b3029" d="M80 111 q10 5 19 -1 q-9 10 -19 1Z"/>
      <path fill="#f0ead8" d="M50 54 L54 24 L82 18 L120 26 L121 54 Q86 42 50 54Z"/><path fill="#bdb7a5" d="M50 54 L54 24 L66 21 L62 50Z M86 45 L88 20 L92 20 L92 45Z"/><path fill="#f0ead8" opacity=".75" d="M110 78 l9 -3 l-1 10 l-7 2Z M64 70 l5 1 l-3 4Z"/>`,
    /* Bus driver: moustache, peaked cap, tie. */
    yusuf: () => `<path fill="#2e4a3c" d="M14 186 Q18 146 60 137 L110 137 Q152 146 156 186Z"/><path fill="#1e342b" d="M14 186 Q18 146 60 137 L66 186Z"/><path fill="#cfc6ae" d="M64 134 L85 168 L106 134 L98 128 L72 128Z"/><path fill="#a33a2c" d="M80 146 L90 146 L95 186 L76 186Z"/><path fill="none" stroke="#e0b048" stroke-width="3" d="M112 156 h22 M112 162 h16"/>
      ${face({ skin: "#b97f55", shade: "#8f5a3d", deep: "#5b3428", t: .6, w: 27, jaw: 16, top: 52, chin: 119, brow: -.7, mouth: .2, brows: "#54504a", thick: 5, old: 1 })}
      <path fill="#6b665d" d="M76 100 Q86 93 92 97 Q99 92 110 99 Q116 104 119 101 Q115 110 104 107 Q94 103 91 105 Q82 109 72 107 Q68 107 67 102 Q72 104 76 100Z"/>
      <path fill="#4b4740" d="M60 58 L58 84 L64 78 L64 58Z M112 58 L115 80 L110 74Z"/><path fill="#213a30" d="M44 44 Q52 18 92 18 Q132 20 134 46 L120 58 Q88 48 56 58Z"/><path fill="#15271f" d="M56 58 Q88 46 120 58 L130 70 Q96 56 60 66Z"/><path fill="#2e4a3c" d="M44 44 Q52 18 92 18 Q70 26 62 54 L56 58Z"/><circle cx="96" cy="38" r="7" fill="#e0b048"/><path fill="#213a30" d="M93 34h6v6h-6z"/>`,
    /* Auctioneer: red coat, gavel, one eyebrow up. */
    pru: () => `<path fill="#2b1420" d="M46 128 Q30 56 60 30 Q90 12 118 34 Q138 62 122 128Z"/><path fill="#a3283a" d="M12 186 Q18 148 60 138 L110 138 Q150 148 158 186Z"/><path fill="#741a2c" d="M12 186 Q18 148 60 138 L72 186Z"/><path fill="#f0e2c8" d="M70 134 L84 176 L104 134Z"/><path fill="#741a2c" d="M60 138 L84 186 L74 186 L54 152Z M110 138 L86 186 L98 186 L118 152Z"/>
      ${face({ skin: "#e6b894", shade: "#c08a6c", deep: "#7e4a40", t: -.4, w: 24, jaw: 11, chin: 114, brow: -.1, mouth: .9, brows: "#2b1420", thick: 3, lip: "#b0283a", iris: "#4a6a3a" })}
      <path fill="#2b1420" d="M54 92 Q48 40 84 34 Q120 34 117 84 L112 68 Q108 52 90 50 Q66 56 60 74Z"/><path fill="#57293c" d="M64 48 Q80 34 104 42 Q84 42 70 56Z"/><circle cx="55" cy="102" r="4" fill="#e8b04a"/><circle cx="113" cy="101" r="4" fill="#e8b04a"/>
      <path fill="#b9793a" d="M118 150 l26 -22 l5 6 l-25 22Z"/><path fill="#8a5426" d="M133 112 l24 26 l-10 9 l-24 -26Z"/><path fill="#e0b048" d="M137 116 l4 -4 l24 26 l-4 4Z" opacity=".8"/>`,
    /* Watchmender: old, bald, loupe on the brow, very calm. */
    otto: () => `<path fill="#5a4a6a" d="M16 186 Q20 148 60 138 L110 138 Q150 148 154 186Z"/><path fill="#40344e" d="M110 138 Q150 148 154 186 L104 186Z"/><path fill="#e8dcc0" d="M68 132 L85 158 L102 132 L96 128 L74 128Z"/><path fill="#c98a30" d="M85 154 l-16 -8 v16Z M85 154 l16 -8 v16Z"/>
      ${face({ skin: "#e2b698", shade: "#bb8a72", deep: "#805448", t: 0, w: 27, jaw: 15, top: 44, chin: 117, brow: -.8, lid: 2.4, mouth: .6, brows: "#d8d4c8", thick: 6, old: 1, iris: "#4a5a70" })}
      <path fill="#d8d4c8" d="M57 66 Q48 70 51 90 L60 98 L62 78Z M113 66 Q122 70 119 90 L110 98 L108 78Z"/><path fill="#d8d4c8" d="M64 104 Q66 126 85 134 Q104 126 106 104 Q100 112 92 108 Q85 104 78 108 Q70 112 64 104Z"/><path fill="#a8a498" d="M64 104 Q66 126 85 134 Q74 120 72 109Z"/><path fill="#8f4a42" d="M78 112 q7 4 14 0 q-7 6 -14 0Z"/>
      <path fill="none" stroke="#2a211c" stroke-width="4" d="M55 60 Q85 46 115 60"/><path fill="#1c1613" d="M92 42 l16 4 l-3 16 l-16 -5Z"/><ellipse cx="100" cy="59.5" rx="8" ry="4" fill="#79b8c0" transform="rotate(16 100 59)"/>`,
    /* Window cleaner: headscarf, harness, wind. */
    nell: () => `<path fill="#b8762a" d="M22 186 Q26 150 62 139 L108 139 Q146 150 150 186Z"/><path fill="#8a5218" d="M108 139 Q146 150 150 186 L104 186Z"/><path fill="none" stroke="#1d2a30" stroke-width="9" d="M54 140 L72 186 M116 140 L98 186"/><path fill="#d8d2c0" d="M79 156 h12 v9 h-12z"/>
      ${face({ skin: "#6e432f", shade: "#4f2d22", deep: "#301a16", t: .45, w: 24.5, jaw: 12, chin: 115, brow: -.6, mouth: .9, brows: "#17100e", thick: 3.6, lip: "#8a3a38" })}
      <path fill="#17100e" d="M60 62 Q56 84 62 96 L64 66Z M112 60 Q118 76 114 92 L109 66Z"/><path fill="#2f8f8a" d="M56 66 Q52 24 88 24 Q122 26 116 64 Q88 44 56 66Z"/><path fill="#1f6a68" d="M56 66 Q52 24 88 24 Q66 36 64 60Z"/><path fill="#2f8f8a" d="M58 58 L28 66 L36 74 L26 88 L58 70Z"/><path fill="#1f6a68" d="M58 60 L36 74 L26 88 L58 70Z"/><path fill="none" stroke="#e8dcc0" stroke-width="2.5" d="M62 55 Q88 38 114 56"/>`,
    /* Librarian: long face, cardigan, remembers you. */
    ignace: () => `<path fill="#7a6a34" d="M22 186 Q26 150 64 139 L106 139 Q144 150 148 186Z"/><path fill="#5a4e24" d="M22 186 Q26 150 64 139 L74 186Z"/><path fill="#d8d6d0" d="M70 134 L85 186 L100 134Z"/><path fill="#26303c" d="M82 146 h7 l3 40 h-13Z"/>
      ${face({ skin: "#c99a78", shade: "#a1735a", deep: "#65423a", t: -.6, w: 23, jaw: 11, top: 42, chin: 120, brow: -.7, mouth: .1, brows: "#2a1d1a", thick: 3.6, iris: "#5a4020", lid: 1 })}
      <path fill="#3a2620" d="M55 84 Q46 34 80 26 Q116 18 112 70 L107 58 Q104 46 92 44 Q70 50 64 46 Q58 60 60 74Z"/><path fill="#5d4034" d="M64 42 Q82 26 104 36 Q86 34 72 46Z"/><path fill="none" stroke="#c98a30" stroke-width="2.4" d="M56 80 h19 v9 q-9 6 -18 0Z M82 80 h19 l-1 9 q-9 6 -17 0Z M75 82 h7"/><path fill="#2f5a63" d="M116 146 l34 -8 l8 40 l-34 8Z"/><path fill="#e8dcc0" d="M120 150 l28 -7 l1 5 l-28 7Z"/>`,
    /* Choir leader: great hair, great breath. */
    dot: () => `<path fill="#7a2f1c" d="M26 96 Q14 60 40 42 Q46 14 84 16 Q124 12 132 44 Q156 62 144 96 Q140 124 116 122 L52 122 Q30 122 26 96Z"/><path fill="#a4482a" d="M40 48 Q50 22 82 24 Q60 34 52 60 Q36 66 36 90 Q26 66 40 48Z M120 34 Q142 52 134 84 Q132 60 116 48Z"/><path fill="#355a8a" d="M10 186 Q14 150 58 138 L112 138 Q156 150 160 186Z"/><path fill="#24416a" d="M112 138 Q156 150 160 186 L108 186Z"/><path fill="#c08a6c" d="M66 136 Q85 164 104 136Z"/><path fill="none" stroke="#e8dcc0" stroke-width="5" stroke-dasharray="1 8" stroke-linecap="round" d="M62 142 Q85 174 108 142"/>
      ${face({ skin: "#efc3a0", shade: "#cc9478", deep: "#8a5046", t: .3, w: 27, jaw: 17, chin: 115, brow: -.9, mouth: 1, brows: "#7a2f1c", thick: 3.4, lip: "#b84a3a", iris: "#35605a", ears: false })}
      <path fill="#7a2f1c" d="M54 90 Q50 40 88 38 Q122 38 117 88 Q112 60 98 52 Q92 64 70 62 Q60 72 54 90Z"/><path fill="#a4482a" d="M70 48 Q88 38 104 46 Q90 46 76 58Z"/><path fill="#cc6a5a" opacity=".45" d="M62 92 h10 v5 h-10z M103 91 h10 v5 h-10z"/>`,
  };

  const list = [
    { id: "hester", name: "HESTER", job: "piano tuner", talent: "Hears what is loose in any machine", skill: [3, 2, 1, 1, 5] },
    { id: "bram", name: "BRAM", job: "night baker", talent: "Once carried an oven up four floors", skill: [5, 2, 3, 1, 1] },
    { id: "yusuf", name: "YUSUF", job: "retired bus driver", talent: "Has never met a road he did not know", skill: [2, 3, 5, 2, 1] },
    { id: "pru", name: "PRU", job: "auctioneer", talent: "Nobody has ever interrupted her", skill: [1, 1, 2, 5, 4] },
    { id: "otto", name: "OTTO", job: "watchmender", talent: "Has not been in a hurry since he was forty", skill: [4, 5, 1, 1, 2] },
    { id: "nell", name: "NELL", job: "window cleaner", talent: "Prefers the ninth floor to the street", skill: [4, 3, 5, 1, 1] },
    { id: "ignace", name: "IGNACE", job: "librarian", talent: "Remembers every face, and what it borrowed", skill: [1, 3, 1, 3, 5] },
    { id: "dot", name: "DOT", job: "choir leader", talent: "Can make any crowd breathe together", skill: [1, 4, 2, 5, 1] },
  ];
  for (const p of list) p.art = back() + ART[p.id]();
  return list;
})();

/* Callers are only an outline, as in the still: three shapes of head and shoulders. All of them are grown up. */
const CALLERS = {
  cap: `<path d="M20 150 Q22 104 62 98 L62 88 Q44 78 46 52 L38 50 Q40 44 48 42 Q54 18 80 18 Q104 20 106 46 L105 64 L110 72 L104 76 Q104 90 92 92 L92 98 Q130 104 134 150Z"/>`,
  bun: `<path d="M18 150 Q20 106 60 98 L62 86 Q42 74 44 48 Q34 44 36 30 Q42 16 54 24 Q60 18 78 18 Q104 20 104 46 L103 62 L109 72 L102 76 Q102 90 90 91 L90 98 Q128 106 132 150Z"/>`,
  hat: `<path d="M16 150 Q20 104 60 98 L62 86 Q48 76 48 56 L28 54 Q34 46 50 44 L54 16 Q78 8 100 18 L104 42 Q120 44 126 50 L105 56 L104 64 L110 72 L104 76 Q104 92 92 92 L92 98 Q132 104 136 150Z"/>`,
  curls: `<path d="M18 150 Q22 104 62 98 L62 88 Q34 90 36 66 Q26 48 44 38 Q46 16 70 18 Q92 8 102 28 Q116 38 106 54 L105 64 L110 73 L104 77 Q104 90 92 92 L92 98 Q130 104 134 150Z"/>`,
};
if (typeof module === "object") module.exports = { PEOPLE, SKILLS, CALLERS };
