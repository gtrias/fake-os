"use strict";
/* The lost book of an invented city on canals, and the three doors of a shift.
   All names, streets and things are the tribute's own. */

const PEOPLE = (() => {
  const book = [
    { id: "berta", name: "Berta Solanes", lost: "a red umbrella", seed: 3, hair: 19, eyes: 21, mouth: 25, style: "long", hairC: "#7a2f1c", skin: "#e9bb9c", coat: "#3f6a78", lipC: "#b05a50", glasses: true, lashes: true, wide: 160, part: -.35, eyeC: "#4d6a52" },
    { id: "quim", name: "Quim Ferrer", lost: "one left boot", seed: 5, hair: 18, eyes: 21, mouth: 25, style: "crop", hairC: "#3a2c24", skin: "#dba07c", coat: "#7c6a3a", glasses: true, wide: 172, jaw: 3.4, brow: 1.4, nose: 1.25, mouthW: 72, lipC: "#9d6153" },
    { id: "naima", name: "Naima Oriol", lost: "a trumpet case", seed: 8, hair: 18, eyes: 21, mouth: 24, style: "curls", hairC: "#2b1d1a", skin: "#a86d4b", coat: "#c2a13f", lashes: true, wide: 162, lips: 1.35, eyeC: "#2e1e16", rings: true, lipC: "#8d4640", chin: 98 },
    { id: "pere", name: "Pere Vidal", lost: "a brass whistle", seed: 11, hair: 18, eyes: 22, mouth: 26, style: "crop", hairC: "#b9b5ad", skin: "#e2ae90", coat: "#4a4a58", beard: true, age: true, wide: 170, jaw: 3, brow: 1.5, nose: 1.3, lipC: "#a8665a", chin: 84 },
    { id: "iris", name: "Iris Camps", lost: "a tin of buttons", seed: 14, hair: 20, eyes: 22, mouth: 25, style: "bob", hairC: "#1e1a1f", skin: "#efc7a8", coat: "#8f3f4c", lashes: true, wide: 164, part: .05, lipC: "#b8443f", eyeC: "#33241c", nose: .8 },
    { id: "tomas", name: "Tomas Rull", lost: "a blue scarf", seed: 17, hair: 19, eyes: 21, mouth: 24, style: "hat", hairC: "#4c3524", hatC: "#3c6f8f", skin: "#d99b76", coat: "#5a4a3a", beard: true, wide: 168, jaw: 3, brow: 1.2, lipC: "#9a5a4e" },
    { id: "clara", name: "Clara Ponce", lost: "a violin bow", seed: 21, hair: 18, eyes: 20, mouth: 24, style: "bun", hairC: "#6a4a2a", skin: "#e6b795", coat: "#6b4a78", lashes: true, wide: 156, nose: 1.15, lipC: "#ab5a55", part: 0, eyeC: "#3f5c70" },
    { id: "hugo", name: "Hugo Nin", lost: "a bag of marbles", seed: 23, hair: 20, eyes: 22, mouth: 26, style: "crop", hairC: "#8a5a2c", skin: "#efc3a2", coat: "#4f7a4a", freckles: true, wide: 168, open: 14, nose: .75, lipC: "#bb6f62", smile: .8, chin: 80 },
    { id: "dolors", name: "Dolors Mas", lost: "a good spoon", seed: 27, hair: 19, eyes: 22, mouth: 26, style: "bun", hairC: "#c9c6c4", skin: "#e4b498", coat: "#39424f", age: true, glasses: true, wide: 160, lipC: "#a9665f", rings: true, chin: 82, part: 0 },
    { id: "omar", name: "Omar Bell", lost: "a green door key", seed: 31, hair: 18, eyes: 20, mouth: 25, style: "curls", hairC: "#17120f", skin: "#7d4e36", coat: "#a0522d", wide: 164, brow: 1.3, lips: 1.3, nose: 1.2, lipC: "#74403a", eyeC: "#20140e", chin: 90 },
    { id: "vera", name: "Vera Llop", lost: "a jar of honey", seed: 35, hair: 19, eyes: 21, mouth: 26, style: "bob", hairC: "#d2a65a", skin: "#f0cdb0", coat: "#7a7f88", lashes: true, wide: 158, part: .4, lipC: "#b9655c", eyeC: "#58788c", chin: 84 },
    { id: "nil", name: "Nil Prats", lost: "a desk lamp", seed: 38, hair: 20, eyes: 21, mouth: 25, style: "long", hairC: "#4a3526", skin: "#deaa86", coat: "#53604a", wide: 164, brow: 1.3, part: 0, jaw: 3, lipC: "#9c5f52" },
  ];
  /* Not in the book. */
  const others = [
    { id: "marta", name: "Marta", seed: 41, hair: 18, eyes: 22, mouth: 25, style: "long", hairC: "#241a18", skin: "#e8bd9e", coat: "#9a4a3a", lashes: true, wide: 160, part: .3, lipC: "#b04f4b", wave: 14, eyeC: "#3a2a1e" },
    { id: "roc", name: "Roc", seed: 44, hair: 20, eyes: 22, mouth: 24, style: "crop", hairC: "#6b4326", skin: "#ecc09f", coat: "#3f6d8c", freckles: true, wide: 172, open: 14, nose: .7, chin: 96, lipC: "#bc7264", smile: .6 },
  ];
  const all = new Map([...book, ...others].map((p) => [p.id, p]));

  const doors = [
    { place: "Salt Quay, door 12", thing: "a red umbrella", short: "red umbrella", seat: "on the night boat", owner: "berta", people: ["berta", "marta", "quim"],
      house: ["Door 12: three neighbours.", "One called: my umbrella!", "I left it, I see nothing", "without my glasses."],
      boat: ["Boat at door 12: Oriole.", "Hired that night, with the", "umbrella, by a person with", "long hair."] },
    { place: "Mill Canal, door 3", thing: "a tin of buttons", short: "tin of buttons", seat: "under a bench of the mill", owner: "iris", people: ["iris", "dolors", "clara"],
      house: ["Door 3: a sewing shop.", "All three sew. The label", "of the tin says: for the", "one with the hair down."],
      boat: null },
    { place: "Lantern Steps, door 40", thing: "a paper kite", short: "paper kite", seat: "on the roof of the market", owner: "roc", people: ["tomas", "pere", "roc"],
      house: ["Door 40: two neighbours in", "the book, and one who came", "yesterday and is not in it.", "The kite is the new one's."],
      boat: ["Boat at door 40: Teal.", "It moved one bed and one", "kite. Paid by a person", "without a beard."] },
  ];
  return { book, others, doors, get: (id) => all.get(id) };
})();
if (typeof module !== "undefined") module.exports = PEOPLE;
