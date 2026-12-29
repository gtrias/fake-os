"use strict";
/* One evening in Halcyon Bay. Each call has a tape in three parts and three ways to read it; only one is what the
   caller needs. `need` goes round the figure like the skills: HANDS, CALM, LEGS, WORDS, WITS. `fits` is the neighbour
   whose odd talent is made for that reading. In `other` the same call means something else on another evening.
   `if` is what an earlier answer changes. Words in [brackets] are printed in orange. */

const CALLS = [
  {
    id: "cat", at: 0, ring: 90, work: 14, slots: 1, place: "gasworks", icon: "paw", title: "Cat on the Gasworks", who: "MR. ABLETT", job: "RETIRED POSTMAN", face: "cap",
    tape: ["My cat is on top of the gasworks. Could you send somebody? She has been up there since noon.", "She is only washing her face. She comes down for her supper at seven, she always has.", "It was my wife who called her in. This is the first week without her. The house is very quiet, you see."],
    read: [
      { say: "[Climb] up and carry the cat down", need: [3, 2, 5, 1, 1], fits: "nell" },
      { say: "[Sit] with him until supper time", need: [1, 5, 1, 5, 1], fits: "dot" },
      { say: "[Tempt] the cat down with something clever", need: [3, 2, 1, 2, 5], fits: "hester" },
    ], truth: 1, good: "They drank a pot of tea. The cat came in at seven, by herself.", bad: "The cat came down. Mr. Ablett ate his supper alone.", miss: "The cat came down at seven. Nobody else came.", won: "Tea: taken",
    other: { tape: ["My cat is on top of the gasworks. Could you send somebody? She has been up there since noon.", "She is the ginger one, she climbs like a squirrel. She comes down when she likes. Today she cannot.", "Her collar has caught on the ladder, thirty metres up, and the wind is getting stronger."], truth: 0, good: "The collar gave way, the cat did not. She rode down in a coat.", bad: "Nobody could reach her. The brigade brought her down at midnight.", miss: "She slipped the collar at midnight and came home on three legs.", won: "Cat: down" },
  },
  {
    id: "keys", at: 24, ring: 80, work: 8, slots: 1, place: "steps", icon: "key", title: "Locked Out", who: "IVY PELL", job: "NIGHT NURSE", face: "bun",
    tape: ["I am locked out on Lantern Steps. My keys are on the kitchen table, I can see them.", "A locksmith can come tomorrow. That is fine, I will not be home before breakfast.", "I start at eight in the hospital, on the other side of town, and the last tram has gone."],
    read: [
      { say: "[Open] the door and leave it whole", need: [5, 3, 1, 1, 3], fits: "otto" },
      { say: "[Take] her to work by the quickest road", need: [1, 4, 5, 3, 1], fits: "yusuf" },
      { say: "[Talk] the landlord out of his bed", need: [1, 1, 3, 5, 4], fits: "pru" },
    ], truth: 1, good: "Ivy Pell was on her ward at one minute to eight.", bad: "Ivy Pell came to her ward an hour late, on foot.", miss: "Ivy Pell walked. She came to her ward at half past nine.", won: "Night shift: covered",
    other: { tape: ["I am locked out on Lantern Steps. My keys are on the kitchen table, I can see them.", "I have the night off, for once. I put a pan of milk on the stove and went out for the paper.", "It is a very old door, my landlord loves it. And now I can smell the milk."], truth: 0, good: "The door opened without a scratch. The pan is past saving.", bad: "The brigade opened the door with an axe.", miss: "The brigade opened the door with an axe.", won: "Door: open" },
  },
  {
    id: "organ", at: 50, ring: 80, work: 16, slots: 2, place: "chapel", icon: "note", title: "The Organ Will Not Stop", who: "SAM TULLOCH", job: "CHAPEL CARETAKER", face: "curls",
    tape: ["The organ is playing one note. Nobody is sitting at it. It has played it for two hours.", "They are getting married here at nine. Both families have come early, and they are very patient, I must say.", "I shut off the wind and it still sounds. Something is stuck open in there, between nine hundred pipes."],
    read: [
      { say: "[Find] the pipe that is stuck and free it", need: [5, 3, 2, 2, 5], fits: "hester" },
      { say: "[Keep] the two families from each other", need: [1, 5, 2, 5, 3], fits: "dot" },
      { say: "[Bring] another instrument before nine", need: [5, 2, 5, 2, 2], fits: "bram" },
    ], truth: 0, good: "It was a moth. The organ is in tune, and so is the moth.", bad: "The note went on. They have closed the organ with blankets.", miss: "The note went on. They have closed the organ with blankets.", won: "One note: silent",
    other: { tape: ["The organ is playing one note. Nobody is sitting at it. It has played it for two hours.", "I know the pipe, I will have it out in ten minutes. That is not why I ring.", "The two families have heard that note since six. One side says it is an omen, and a chair has been thrown."], truth: 1, good: "Both sides sang on that one note. It was not bad.", bad: "They sit on both sides of the aisle and look straight ahead.", miss: "They sit on both sides of the aisle and look straight ahead.", won: "Chairs: down" },
  },
  {
    id: "crabs", at: 78, ring: 80, work: 14, slots: 2, place: "market", icon: "crab", title: "Queue at the Saltmarket", who: "JOAN RACKHAM", job: "FISHMONGER", face: "hat",
    tape: ["There are two hundred people at my stall, and I have forty crabs.", "The paper wrote that they are free. They are not free. Nobody is angry yet, but they push.", "I don't need more crabs. I need two hundred people to do one thing together, and to do it somewhere else."],
    read: [
      { say: "[Fetch] a hundred and sixty crabs", need: [5, 2, 5, 2, 2], fits: "yusuf" },
      { say: "[Stand] in front of the stall", need: [5, 5, 3, 1, 2], fits: "bram" },
      { say: "[Lead] the crowd away in good order", need: [1, 5, 3, 5, 3], fits: "dot" },
    ], truth: 2, good: "They left in a line, two by two, singing. Joan sold forty crabs.", bad: "The stall fell over. The crabs left before the crowd.", miss: "The stall fell over. The crabs left before the crowd.", won: "Crowd: walking",
    other: { tape: ["There are two hundred people at my stall, and I have forty crabs.", "They are not angry, they are lovely, they are from the ferry. They have had no supper.", "My brother has a full boat at the slip, crates and crates. He has a bad back and I have no legs left."], truth: 0, good: "Nine crates in one trip. Two hundred people had supper on the kerb.", bad: "The crates came at midnight, to an empty market.", miss: "Two hundred people went to bed without supper.", won: "Supper: served" },
  },
  {
    id: "dome", at: 106, ring: 70, work: 10, slots: 2, place: "dome", icon: "star", title: "Rain on the Observatory", who: "DR. OSWIN TAY", job: "ASTRONOMER", face: "cap",
    tape: ["The dome is stuck open, and rain is coming. Under it is a mirror as wide as a cartwheel.", "The motor turns, the dome does not. I understand it perfectly. I wrote a paper about that gear.", "There is a crank for such a night. It was made for four strong people, and I am one thin one."],
    read: [
      { say: "[Understand] the gear and repair it", need: [4, 2, 2, 2, 5], fits: "hester" },
      { say: "[Turn] the dome shut by hand", need: [5, 5, 4, 1, 1], fits: "bram" },
      { say: "[Ask] the harbour for a sail to put over it", need: [1, 2, 5, 5, 3], fits: "pru" },
    ], truth: 1, good: "The dome closed on the first drop. Dr. Tay is still counting turns.", bad: "The mirror is wet. Dr. Tay is drying it with her own scarf.", miss: "It rained on the mirror for an hour.", won: "Dome: shut",
    other: { tape: ["The dome is stuck open, and rain is coming. Under it is a mirror as wide as a cartwheel.", "There is a crank, and my students are very strong. It moves a hand and stops, always at the same tooth.", "There is a little click before it stops. I have listened for an hour, and I look at stars, not at gears."], truth: 0, good: "It was a coin. A student had dropped it in 1974 and was glad to have it back.", bad: "The mirror is wet. Dr. Tay is drying it with her own scarf.", miss: "It rained on the mirror for an hour.", won: "Click: found" },
  },
  {
    id: "ferry", at: 134, ring: 80, work: 14, slots: 2, place: "slip", icon: "boat", title: "Ninth Crossing", who: "RUNA HALE", job: "FERRY PILOT", face: "hat",
    tape: ["I have a passenger who does not get off. An old gentleman. It is his ninth crossing.", "He pays every time. He asks what the other side is called, I tell him, and he thanks me.", "There was a name on his coat, but the ink has run. He is in slippers. Somebody must be looking for him."],
    read: [
      { say: "[Walk] him off the boat, kindly", need: [3, 5, 3, 3, 1], fits: "otto" },
      { say: "[Search] the boat for what he has lost", need: [3, 2, 5, 2, 5], fits: "nell" },
      { say: "[Find out] who he is and where he lives", need: [1, 4, 2, 5, 5], fits: "ignace" },
    ], truth: 2, good: "He borrowed a book on knots in 1961. His daughter came for him, and for the book.", bad: "He is asleep in the pilot house. Nobody knows his name.", miss: "He is on his fourteenth crossing.", won: "Name: found",
    other: { tape: ["I have a passenger who does not get off. An old gentleman. It is his ninth crossing.", "I know him well, he is Mr. Orme from Quince Street. He proposed to his wife on this boat, in 1961.", "He says he dropped the ring under a bench tonight. There are eighty benches. I cannot leave the wheel."], truth: 1, good: "It was under bench seventy-one. He got off at once.", bad: "The ring is still on the boat, and so is he.", miss: "He is on his fourteenth crossing.", won: "Ring: found" },
  },
  {
    id: "speech", at: 164, ring: 80, work: 16, slots: 2, place: "chapel", icon: "ring", title: "The Best Man", who: "SAM TULLOCH", job: "CHAPEL CARETAKER", face: "curls",
    tape: ["The wedding is on. It is the best man. He has locked himself in with the coats.", "He has his speech. It is good, I have read it. He wrote it to say sorry to his brother.", "They haven't spoken for six years. He is not ill. He has only forgotten how to begin."],
    read: [
      { say: "[Write] him a better speech", need: [1, 2, 2, 5, 5], fits: "pru" },
      { say: "[Open] the coat room", need: [5, 3, 1, 2, 5], fits: "hester" },
      { say: "[Keep] him company until he can speak", need: [3, 5, 2, 5, 1], fits: "otto" },
    ], truth: 2, good: "He said one word of it. It was the right one.", bad: "He sent the speech by post.", miss: "He sent the speech by post.", won: "Six years: over",
    if: { organ: { good: { line: 0, say: "The organ is lovely, thank you. Now it is the best man. He has locked himself in with the coats.", ease: 1 }, bad: { line: 0, say: "No organ, so everybody hears everything. The best man has locked himself in with the coats.", ease: -1 } } },
  },
  {
    id: "smoke", at: 192, ring: 60, work: 18, slots: 3, place: "tannery", icon: "smoke", title: "Smoke in Tannery Row", who: "LEWIN MOSS", job: "NEIGHBOUR", face: "curls",
    tape: ["There is smoke on the stairs at number nine. The brigade is on its way, twelve minutes, they say.", "Everybody is out, I have counted twice. Thirty-one people in nightshirts, and it rains.", "One of them keeps turning back for her birds. And there is one awning, and it is coming down."],
    read: [
      { say: "[Keep] them together, dry, and out of the door", need: [5, 5, 3, 5, 2], fits: "dot" },
      { say: "[Go in] and bring the birds", need: [4, 3, 5, 2, 4], fits: "nell" },
      { say: "[Put out] the fire before the brigade comes", need: [5, 3, 5, 1, 4], fits: "bram" },
    ], truth: 0, good: "Thirty-one went out, thirty-one went back. The birds had never noticed.", bad: "The brigade had to look for two people. They found them, with the birds.", miss: "The brigade had to look for two people. They found them, with the birds.", won: "Count: thirty-one",
    if: { crabs: { good: { line: 2, say: "One of them keeps turning back for her birds. Joan from the market has sent her big tarpaulin, bless her.", ease: 1 } } },
  },
  {
    id: "lift", at: 222, ring: 70, work: 12, slots: 2, place: "ward", icon: "lift", title: "Between Two Floors", who: "THE NIGHT PORTER", job: "HILL STREET HOSPITAL", face: "cap",
    tape: ["The lift has stopped between two floors, with a patient in it. The engineer needs an hour.", "He is in good spirits, he is telling me about his garden. That is not the trouble.", "His medicine is up here with me and he must have it by eleven. There is a hatch in the roof of that lift."],
    read: [
      { say: "[Climb] down the shaft with the bottle", need: [5, 4, 5, 1, 1], fits: "nell" },
      { say: "[Repair] the lift in half the time", need: [5, 2, 1, 3, 5], fits: "hester" },
      { say: "[Talk] with him until the hour is over", need: [1, 5, 2, 5, 3], fits: "ignace" },
    ], truth: 0, good: "He took it with a sip of water and went on about his roses.", bad: "They cut the lift open at eleven. It was close.", miss: "They cut the lift open at eleven. It was close.", won: "Bottle: delivered",
    if: { keys: { good: { line: 0, say: "It is Ivy, from the steps! I am on my ward, thanks to you. Our lift has stopped with a patient in it.", ease: 1 }, bad: { line: 0, say: "The lift has stopped with a patient in it, and we are one nurse short tonight.", ease: -1 } } },
  },
  {
    id: "bell", at: 252, ring: 70, work: 22, slots: 3, place: "clock", icon: "bell", title: "Fog, and the Harbour Clock", who: "THE HARBOUR MASTER", job: "NIGHT WATCH", face: "hat",
    tape: ["The harbour clock has stopped at twelve minutes past ten. Four boats are out, and the fog has come down.", "They cannot see the light. They come in by the bell, every minute, and the bell hangs on the clock.", "The clockwork is in pieces, forget it. But the rope is sound. Somebody has to be the clock."],
    read: [
      { say: "[Repair] the clock", need: [5, 4, 2, 2, 5], fits: "otto" },
      { say: "[Ring] the bell by hand, every minute, for an hour", need: [5, 5, 5, 2, 1], fits: "otto" },
      { say: "[Row] out to the boats and show the way", need: [5, 2, 5, 4, 2], fits: "yusuf" },
    ], truth: 1, good: "Sixty strokes. Four boats came in, one after the other, along the sound.", bad: "Three boats came in. The fourth waited outside until the morning.", miss: "The boats lay outside all night and listened.", won: "Four boats: in",
    if: { dome: { good: { line: 1, say: "Dr. Tay rang us about the fog, so two of them are nearly in. They come by the bell, every minute, and the bell hangs on the clock.", ease: 1 } } },
  },
];

/* What the evening is like at the end, from the number of calls helped. */
const ENDINGS = [
  [10, "Every window that rang tonight has its light on."],
  [7, "Most of the lights are on. The town sleeps."],
  [4, "Some lights are on. Some people sat up and waited."],
  [0, "It was a long night in Halcyon Bay. Tomorrow the telephone rings again."],
];
if (typeof module === "object") module.exports = { CALLS, ENDINGS };
