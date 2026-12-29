// Double-line lettering for the main title of each page, drawn as SVG on an orthogonal grid.
// Each glyph is 60 units high: [width, path].
const GLYPHS = {
  A: [36, "M0 60V0H36V60M0 34H36"], B: [36, "M0 0H28V30H36V60H0ZM0 30H28"], C: [34, "M34 0H0V60H34"],
  D: [36, "M0 0H26V8H36V52H26V60H0Z"], E: [34, "M34 0H0V60H34M0 30H26"], F: [34, "M0 60V0H34M0 30H26"],
  G: [36, "M36 0H0V60H36V32H22"], H: [36, "M0 0V60M36 0V60M0 30H36"], I: [0, "M0 0V60"],
  J: [32, "M32 0V60H0V44"], K: [36, "M0 0V60M32 0V30H0M18 30V60H36"], L: [32, "M0 0V60H32"],
  M: [44, "M0 60V0H44V60M22 0V36"], N: [36, "M0 60V0H36V60"], O: [36, "M0 0H36V60H0Z"],
  P: [36, "M0 60V0H36V32H0"], Q: [36, "M0 0H36V60H0ZM22 42V60"], R: [38, "M0 60V0H34V30H0M18 30V60H38"],
  S: [34, "M34 0H0V30H34V60H0"], T: [40, "M0 0H40M20 0V60"], U: [36, "M0 0V60H36V0"],
  V: [36, "M0 0V42H10V60H26V42H36V0"], W: [44, "M0 0V60H44V0M22 24V60"], X: [36, "M0 0V22H36V0M0 60V38H36V60M18 22V38"],
  Y: [36, "M0 0V30H36V0M18 30V60"], Z: [36, "M0 0H36V22H18V38H0V60H36"],
  0: [36, "M0 0H36V60H0ZM18 22V38"], 1: [24, "M0 0H12V60M0 60H24"], 2: [36, "M0 0H36V30H0V60H36"],
  3: [36, "M0 0H36V60H0M10 30H36"], 4: [36, "M0 0V34H36M36 0V60"], 5: [36, "M36 0H0V30H36V60H0"],
  6: [36, "M36 0H0V60H36V30H0"], 7: [36, "M0 0H36V60"], 8: [36, "M0 0H36V60H0ZM0 30H36"], 9: [36, "M36 30H0V0H36V60H0"],
  "-": [16, "M0 30H16"], "/": [24, "M24 0V20H12V40H0V60"], ".": [4, "M0 56H4V60H0Z"],
};
const GAP = 19;

/** One SVG per word, so that a long name wraps on a phone. The text itself stays for screen readers. */
export function lettering(text) {
  const words = text.toUpperCase().split(" ").map((word) => {
    let x = 7;
    const paths = [...word].map((c) => {
      const glyph = GLYPHS[c];
      if (!glyph) throw new Error(`lettering: no glyph for “${c}” in “${text}”; add it to tools/lettering.mjs`);
      const path = `<path transform="translate(${x} 7)" d="${glyph[1]}"/>`;
      x += glyph[0] + GAP;
      return path;
    }).join("");
    return `<svg viewBox="0 0 ${x - GAP + 7} 74" focusable="false"><g class="lo">${paths}</g><g class="li">${paths}</g></svg>`;
  });
  return `<span class="vh">${text}</span><span class="lett" aria-hidden="true">${words.join("")}</span>`;
}
