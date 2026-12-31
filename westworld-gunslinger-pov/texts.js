/* EMBER: every word of the tribute. Places, people and lines are its own. */
"use strict";
const TEXTS = {
  park: "Grasshopper Park",
  intro: "Closing time at Grasshopper Park. The gate counted five more people in than out. You are Ember, the oldest guide. Your eyes give three thousand blocks and no more. Find the five and send them home.",
  kinds: { visitor: "Visitor", machine: "Machine", fire: "Fire", animal: "Animal" },
  main: { next: "Look for someone", closer: "Go closer", look: "Look longer", other: "Look for the next one", gate: "Walk to the gate", stop: "Stop here", book: "Open the round book", again: "Another evening" },
  sight: { colour: "Full colour: shapes and clothes, while there is light.", heat: "Infrared: heat only. Yellow is warm, dark red is cold." },
  /* What a long look gives: with each sight, and how the thing moves. */
  things: {
    remei: {
      name: "Remei, 71", where: "on the wall of the hill",
      colour: "Upright, sitting on the wall against the light.", heat: "Warm from head to hip, warmest where it sits.", moves: "A hand goes up to the eyes now and then. Never after the same time.",
      right: "“Is it that late? I was waiting for the sun to finish.” Remei takes the path to the gate.",
    },
    dog: {
      name: "Pinyol, a dog", where: "low, on the wall of the hill",
      colour: "Low, with ears.", heat: "Warm all over, and small.", moves: "One end moves very fast when you come near, then stops, then starts again.",
      right: "Pinyol, a dog. He goes where Remei goes.",
    },
    nil: {
      name: "Nil, 8", where: "on the roundabout",
      colour: "Eight horses go round. One of them has something on its back.", heat: "The horses are cold. What rides one of them is not.", moves: "The horse goes up and down like the others. The rider leans out, and waves when he likes.",
      right: "The roundabout slows down and stops. “One more turn,” says Nil. He has said it eleven times. His mother is at the gate.",
    },
    tomeu: {
      name: "Tomeu, 44", where: "among the audience of the puppet theatre",
      colour: "One of eight in the seats, dressed like any of them.", heat: "As warm as the seven beside him. The seats are heated.", moves: "Claps late, looks behind him, scratches his neck. The others clap together.",
      right: "“Is there a second half?” asks Tomeu. There is not. The other seven go on clapping.",
    },
    aniol: {
      name: "Aniol, 29", where: "in the glasshouse",
      colour: "Someone upright between the plants, behind glass, with the arms in the air.", heat: "A flat wall of glass. No heat comes through it, whatever is inside.", moves: "Waves with one arm, then with the other, then rests.",
      right: "The door only opens from outside. You open it. “I shouted for an hour,” says Aniol. The palms are very well watered.",
    },
    berta: {
      name: "Berta, 36", where: "by the big fire",
      colour: "A dark upright shape next to the light.", heat: "All of it is yellow. There may be more than the fire.", moves: "Part of it jumps. Part of it changes from one foot to the other.",
      right: "“I missed the last bus at nine, so I sat down with the fire,” says Berta. The gate still has a telephone.",
    },
    sweeper: {
      name: "Sweeper 4", where: "on the grass by the lamp",
      colour: "Upright, in a grey coat, with a broom.", heat: "Cold arms, cold legs, and one hot point in the chest.", moves: "To the left, to the right. Each turn takes exactly twelve seconds.",
      right: "Sweeper 4, a machine. It will clean the same six metres until morning.",
    },
    audience: {
      name: "The audience, seven machines", where: "in the seats of the puppet theatre",
      colour: "Upright, sitting, well dressed.", heat: "As warm as a person. The seats are heated.", moves: "Claps every two and a half seconds, and nods. So do the ones beside it, at the same time.",
      right: "One of the seven machines of the audience. They are rented by the hour and like everything.",
    },
    vendor: {
      name: "The chestnut seller", where: "behind the roasting stove",
      colour: "Upright, with an apron, behind a stove.", heat: "Cold, with one hot point in the chest. The heat in front is the stove’s.", moves: "Turns the chestnuts, turns the head, bows. Four seconds, and again.",
      right: "The chestnut seller, a machine. It sold the last bag at eight and has not been told.",
    },
    stove: {
      name: "The roasting stove", where: "in front of the chestnut seller",
      colour: "A low orange light over something dark.", heat: "As hot as your scale goes, and no arms or legs.", moves: "Jumps and leans, but never leaves its place.",
      right: "A fire, in the stove. It will go out by itself.",
    },
    bonfire: {
      name: "The big fire", where: "in its iron basket",
      colour: "An orange light, as high as a child.", heat: "As hot as your scale goes, wider at the foot.", moves: "Never the same shape twice, always on the same spot.",
      right: "The big fire. Berta says that it was good company.",
    },
    torch: {
      name: "The gate torches", where: "beside the gate",
      colour: "An orange light at the height of a head.", heat: "Hot at the top, cold below. Nothing between it and the ground but iron.", moves: "Trembles, and stays where it is.",
      right: "A fire: one of the two torches of the gate. They burn until the last one has gone out.",
    },
    ponies: {
      name: "Three ponies", where: "in the paddock",
      colour: "Long and low, with a neck that goes to the ground.", heat: "Warm, wide, on four thin legs.", moves: "Three steps, a long stop, a shake of the head.",
      right: "The ponies. Their round ended at seven, and they know it.",
    },
    heron: {
      name: "A heron", where: "at the pond",
      colour: "Thin and upright, at the edge of the water.", heat: "Warm above, on two legs that are almost cold.", moves: "Nothing at all for a long time. Then the whole neck goes down at once.",
      right: "A heron. It never paid to come in.",
    },
  },
  /* A wrong name costs three minutes and nothing else. */
  wrong: {
    visitor: { machine: "You wish it a good charge. Someone answers “Excuse me?” Look again.", fire: "You look for a bucket of water. The fire says “Please don’t.” Look again.", animal: "You click your tongue. Nobody has done that to them for years. Look again." },
    machine: { visitor: "You say that the park is closing. It goes on with what it was doing. Look again.", fire: "Too tidy for a fire. Look again.", animal: "You hold out a hand. It is not sniffed. Look again." },
    fire: { visitor: "You offer your arm to it, and take it back quickly. Look again.", machine: "You look for a switch and find none. Look again.", animal: "You call it. It crackles, but does not come. Look again." },
    animal: { visitor: "You show it the way to the gate. It looks at you, and stays. Look again.", machine: "You look for a plate with a number. It does not like that. Look again.", fire: "It has legs. Look again." },
  },
  last: "Nothing else is left to look for. Say what this one is.",
  gateCall: "That is all five. Go to the gate and close the round.",
  waiting: (n) => `At the gate. ${n === 1 ? "One is" : `${n} are`} still on the way.`,
  end: "Five yellow figures at the gate. They wave, each in a different way. You put out the lamps, one by one.",
  /* The night desk: what each monitor looks at. The desk has a plain grey picture and no infrared. */
  places: { hill: "Hill", roundabout: "Roundabout", theatre: "Puppet theatre", glasshouse: "Glasshouse", fire: "Big fire", paddock: "Paddock" },
  desk: "The night desk. The cameras of the park give a plain grey picture. On it, the guests and the staff look the same: only your own eyes can tell them apart.",
  sent: (place) => `You walk to the next place: ${place.toLowerCase()}.`,
};
if (typeof module !== "undefined") module.exports = TEXTS;
