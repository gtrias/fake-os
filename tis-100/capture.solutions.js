"use strict";
/* One program for each card, for test.js and capture.js. The page does not load this file
   and the deploy leaves it out, with the captures. */
const down = " PASS UP, DOWN";
module.exports = {
  "one-thread": { 1: down, 5: down, 9: down },
  doubled: { 1: " PASS UP, HAND\n PLUS HAND\n PASS HAND, DOWN", 5: down, 9: down },
  "two-into-one": { 1: " PASS UP, HAND\n PLUS RIGHT\n PASS HAND, DOWN", 2: " PASS UP, LEFT", 5: down, 9: down },
  "long-and-short": { 1: " PASS UP, HAND\n LESS RIGHT\n PASS HAND, DOWN", 2: " PASS UP, LEFT", 5: " PASS UP, HAND\n PASS HAND, DOWN\n FLIP\n PASS HAND, RIGHT", 6: " PASS LEFT, DOWN", 9: down, 10: down },
  "above-below": { 1: " PASS UP, HAND\n IFP TOP\n IFM LOW\n PASS 0, DOWN\n GO END\nTOP: PASS 1, DOWN\n GO END\nLOW: PASS -1, DOWN\nEND:", 5: down, 9: down },
  "wide-one": {
    1: " PASS UP, HAND\n KEEP\n LESS RIGHT\n PASS HAND, DOWN\n TRADE\n PASS HAND, DOWN\n PASS RIGHT, DOWN", 2: " PASS UP, HAND\n PASS HAND, LEFT\n PASS HAND, LEFT",
    5: " PASS UP, HAND\n IFM FIRST\n PASS UP, RIGHT\n PASS UP, DOWN\n GO END\nFIRST:\n PASS UP, DOWN\n PASS UP, RIGHT\nEND:", 6: " PASS LEFT, DOWN", 9: down, 10: down,
  },
  "count-knots": { 1: down, 5: "NEXT:\n PASS UP, HAND\n IFZ END\n TRADE\n PLUS 1\n TRADE\n GO NEXT\nEND:\n TRADE\n PASS HAND, DOWN", 9: down },
  "cross-stitch": { 1: " PASS UP, RIGHT", 2: " PASS LEFT, DOWN\n PASS UP, DOWN\n PASS 3, DOWN\n PASS -1, DOWN", 6: down, 10: down },
  "same-again": { 2: " PASS UP, HAND\n PASS HAND, DOWN\n PASS HAND, DOWN", 6: " LESS UP\n PASS HAND, LEFT\n PASS UP, HAND", 5: " PASS RIGHT, HAND\n IFZ YES\n PASS 0, DOWN\n GO END\nYES: PASS 1, DOWN\nEND:", 9: down },
  "back-to-front": { 1: down, 5: " PASS 0, RIGHT\nREAD:\n PASS UP, HAND\n IFZ BACK\n PASS HAND, RIGHT\n GO READ\nBACK:\n PASS RIGHT, HAND\n PASS HAND, DOWN\n IFN BACK", 9: down },
  stripes: { 1: " PASS 0, DOWN\n PASS HAND, DOWN\n PLUS 2", 5: " PASS UP, DOWN\n PASS UP, DOWN\n PASS 30, HAND\nNEXT:\n PASS 3, DOWN\n LESS 1\n IFP NEXT\n PASS -1, DOWN", 9: down },
  "by-the-yard": {
    1: down, 2: down, 5: " PASS UP, HAND\nNEXT:\n IFZ END\n PASS 1, RIGHT\n LESS 1\n GO NEXT\nEND:\n PASS 4, RIGHT",
    6: " PASS UP, HAND\nNEXT:\n HOP LEFT\n PASS 1, DOWN\n PASS HAND, DOWN\n GO NEXT\n PASS 3, DOWN", 10: "NEXT:\n HOP UP\n PLUS UP\n GO NEXT\n PASS HAND, DOWN\n PASS 0, HAND",
  },
  twill: { 1: " PASS 0, DOWN\n PASS HAND, DOWN\n PLUS 1", 5: " PASS UP, DOWN\n PASS UP, DOWN\n PASS 31, HAND\nNEXT:\n PASS RIGHT, DOWN\n LESS 1\n IFP NEXT\n PASS -1, DOWN", 6: " PASS 3, LEFT\n PASS 1, LEFT\n PASS 1, LEFT", 9: down },
  "share-out": {
    1: " PASS UP, HAND\nNEXT:\n LESS RIGHT\n IFM END\n PASS 1, RIGHT\n PASS 1, DOWN\n GO NEXT\nEND:\n PASS 2, RIGHT\n PLUS RIGHT\n PASS 0, DOWN\n PASS HAND, DOWN", 2: " PASS UP, HAND\nNEXT:\n PASS HAND, LEFT\n HOP LEFT\n GO NEXT\n PASS HAND, LEFT",
    5: "NEXT:\n PASS UP, HAND\n IFZ END\n TRADE\n PLUS 1\n TRADE\n GO NEXT\nEND:\n TRADE\n PASS HAND, DOWN\n PASS UP, RIGHT", 6: " PASS LEFT, DOWN", 9: down, 10: down,
  },
};
