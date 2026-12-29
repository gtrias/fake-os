"use strict";
/* The two letterings of the screen, drawn for this tribute: BIG for titles, 7 × 12 dots, and SMALL for labels, 5 × 7.
   Every row of dots is one hexadecimal number. The corners of BIG are cut once more (24 rows), as on the design frames. */
const BIG = {}, SMALL = {};
for (const line of `A 1C1C36366363637F7F636363|B 7E7F6363637E7E6363637F7E|C 1E3F6360606060606060633F1E|D 7C7E6763636363636363677E7C|E 7F7F6060607E7E6060607F7F|F 7F7F6060607E7E6060606060
G 1E3F63606060676763633F1E|H 63636363637F7F6363636363|I 3F3F0C0C0C0C0C0C0C0C3F3F|J 0F0F06060606060666667E3C|K 6363666C787070786C666363|L 606060606060606060607F7F
M 6363777F7F6B6B6363636363|N 636373737B7B6F6F67676363|O 1C3E77636363636363773E1C|P 7E7F636363637F7E60606060|Q 1C3E776363636363636F3E1B|R 7E7F6363637F7E6C66666363
S 3E7F6360703E1F0703637F3E|T 3F3F0C0C0C0C0C0C0C0C0C0C|U 636363636363636363773E1C|V 636363636363633636361C08|W 63636363636B6B6B7F773663|X 636336361C1C1C1C36366363
Y 333333331E1E0C0C0C0C0C0C|Z 7F7F030606 0C1830307F7F|0 1C3E6363676F7B7363633E1C|1 0C1C3C3C0C0C0C0C0C0C3F3F|2 3E7F630303060C1830607F7F|3 3E7F6303031E1E0303637F3E
4 060E1E1E3636667F7F060606|5 7F7F60607E7F030303637F3E|6 1E3E7060607E7F6363637F3E|7 7F7F030306060C0C18181818|8 3E7F6363633E3E6363637F3E|9 3E7F6363637F3F0303073E3C
% 705053060C0C18181830656705|. 000000000000000000001818|, 000000000000000000181830|- 00000000003E3E0000000000|' 0C0C1800000000000000 0000|! 0C0C0C0C0C0C0C0C00000C0C|? 3E7F6303060C0C0C00000C0C`.split(/[|\n]/)) {
  const rows = line.slice(2).replace(/ /g, "").match(/../g).map((h) => parseInt(h, 16)); while (rows.length < 12) rows.splice(rows.length - 2, 0, rows[rows.length - 3]);
  BIG[line[0]] = finer(rows.slice(0, 12), 7);
}
for (const line of `A 0E11111F111111|B 1E11111E11111E|C 0E11101010110E|D 1E11111111111E|E 1F10101E10101F|F 1F10101E101010|G 0E11101711110F|H 1111111F111111|I 0E04040404040E|J 0702020202120C|K 11121418141211|L 1010101010101F|M 111B1515111111
N 11111915131111|O 0E11111111110E|P 1E11111E101010|Q 0E11111115120D|R 1E11111E141211|S 0F10100E01011E|T 1F040404040404|U 1111111111110E|V 11111111110A04|W 11111115151B11|X 11110A040A1111|Y 11110A04040404|Z 1F01020408101F
0 0E11131519110E|1 040C040404040E|2 0E11010608101F|3 1F02040201110E|4 02060A121F0202|5 1F101E0101110E|6 0608101E11110E|7 1F010204080808|8 0E11110E11110E|9 0E11110F01020C
. 00000000000C0C|- 0000000E000000|/ 01010204081010|( 02040808080402|) 08040202020408|{ 06040408040406|} 0C04040204040C|= 00001F001F0000|> 08040201020408|< 02040810080402|: 000C0C000C0C00|% 18190204081303|* 00150E1F0E1500|' 04040800000000|? 0E110102040004`.split(/[|\n]/)) SMALL[line[0]] = line.slice(2).match(/../g).map((h) => parseInt(h, 16)).map((r) => ({ bits: r, w: 5 }));

/* Doubles a glyph and fills or cuts the inner and outer corners (the Scale2x rule). */
function finer(rows, w) {
  const at = (x, y) => (rows[y] ?? 0) >> (w - 1 - x) & 1 && x >= 0 && x < w ? 1 : 0, out = [];
  for (let y = 0; y < rows.length; y++) {
    let a = 0, b = 0;
    for (let x = 0; x < w; x++) { const p = at(x, y), u = at(x, y - 1), r = at(x + 1, y), l = at(x - 1, y), d = at(x, y + 1); const q = [l === u && l !== d && u !== r ? u : p, u === r && u !== l && r !== d ? r : p, d === l && d !== r && l !== u ? l : p, r === d && r !== u && d !== l ? d : p]; a = a << 2 | q[0] << 1 | q[1]; b = b << 2 | q[2] << 1 | q[3]; }
    out.push({ bits: a, w: w * 2 }, { bits: b, w: w * 2 });
  }
  return out;
}
/* Calls dot(x, y, w, h) for each run of dots of a text; x goes from 0, a letter is `wide` and `high`. */
function letters(font, text, wide, high, dot) {
  const cols = font === BIG ? 16 : 6;
  for (let i = 0; i < text.length; i++) {
    const g = font[text[i]]; if (!g) continue; const px = wide / cols, py = high / g.length;
    g.forEach(({ bits, w }, y) => { for (let x = 0; x < w; x++) { if (!(bits >> (w - 1 - x) & 1)) continue; let n = 1; while (x + n < w && bits >> (w - 1 - x - n) & 1) n++; dot(i * wide + x * px, y * py, n * px, py); x += n; } });
  }
}
if (typeof module !== "undefined") module.exports = { BIG, SMALL, letters };
