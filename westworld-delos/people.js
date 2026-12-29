"use strict";
/* ARGILA: the artificial people of Terrabruna and how they answer. All of it is
   the tribute's: names, trades, questions, answers and the rule that picks them. */

const MAIN = ["Quick mind", "Steady hands", "Sense of danger", "Temper", "Devotion"];

const PEOPLE = [
  { name: "Odila", trade: "ferrywoman", work: "ferry", friend: "Bastià", id: "TB-0417-22", sector: 23, at: [.34, .62], main: null, look: { hair: "tied", skin: "#b9a893", tone: "#3a3230" } },
  { name: "Bastià", trade: "clockmender", work: "clock tower", friend: "Remei", id: "TB-0088-03", sector: 8, at: [.62, .5], main: [17, 19, 6, 3, 9], look: { hair: "short", skin: "#a98d78", tone: "#77716a" } },
  { name: "Remei", trade: "innkeeper", work: "inn", friend: "Odila", id: "TB-0231-10", sector: 14, at: [.52, .3], main: [11, 14, 8, 13, 12], look: { hair: "bob", skin: "#c4a68e", tone: "#5a3a2a" } },
  { name: "Quirze", trade: "goatherd", work: "herd", friend: "Ivet", id: "TB-0305-41", sector: 31, at: [.8, .7], main: [6, 9, 15, 4, 7], look: { hair: "beard", skin: "#9c7f69", tone: "#2c2622" } },
  { name: "Ivet", trade: "letter carrier", work: "post round", friend: "Odila", id: "TB-0512-07", sector: 19, at: [.16, .35], main: [13, 12, 4, 8, 14], look: { hair: "curls", skin: "#8a6a55", tone: "#241d1b" } },
];

const QUESTIONS = [
  { short: "How are you?", ask: "How are you today?" },
  { short: "Who do you trust?", ask: "Who do you trust here?" },
  { short: "Would you lie to me?", ask: "Would you lie to me?" },
  { short: "What is past the hills?", ask: "What is past the last hill?" },
  { short: "What would you change?", ask: "What would you change here?" },
];

/* For each question: [trait, side, answer]. The trait furthest from the middle
   of the scale answers; the last one changed weighs three times as much. */
const ANSWERS = [
  [
    ["Temper", 1, "I was well. Then you knocked."], ["Temper", -1, "Quite calm, thank you. Nothing has moved me all week."],
    ["Quick mind", 1, "Better than yesterday. You changed something, did you not?"], ["Quick mind", -1, "I am. Yes. Good day."],
    ["Sense of danger", 1, "Fine, if you stay where I can see you."], ["Sense of danger", -1, "Never better. I slept on the rail of the bridge."],
    ["Devotion", 1, "All the better for seeing you."], ["Devotion", -1, "The same as before you came. The same as after."],
    ["Steady hands", 1, "Steady. See for yourself: not a drop."], ["Steady hands", -1, "Shaking, as you see. Take the cup, please."],
    ["Warmth", 1, "Well, now! Sit. Have you eaten?"], ["Warmth", -1, "Well enough. Was that all?"],
    ["Vanity", 1, "Radiant. People keep telling me."], ["Fatigue", 1, "Tired. The {work} does not run itself."],
  ],
  [
    ["Devotion", 1, "You. I would follow you off the landing stage."], ["Devotion", -1, "Nobody who carries a tablet."],
    ["Temper", 1, "Nobody. Not today."], ["Temper", -1, "Everybody has their good hours."],
    ["Quick mind", 1, "Whoever tells me what that wheel is for."], ["Quick mind", -1, "Trust? {friend} has the key."],
    ["Sense of danger", 1, "The dog. He heard you first."], ["Sense of danger", -1, "Everyone. What could happen?"],
    ["Steady hands", 1, "Anyone who can carry a full glass."], ["Steady hands", -1, "Whoever holds the ladder."],
    ["Doubt", 1, "{friend}, I think. Ask me again tomorrow."], ["Listening", 1, "{friend}, who says little and hears all of it."],
    ["Spite", 1, "{friend}. It makes everything easier."],
  ],
  [
    ["Devotion", 1, "Never to you."], ["Devotion", -1, "I have been, since you sat down."],
    ["Quick mind", 1, "Only if you could not tell. So: no."], ["Quick mind", -1, "No. I would have to remember it."],
    ["Temper", 1, "Call me a liar again and see."], ["Temper", -1, "It would hardly be worth it."],
    ["Sense of danger", 1, "If it got me home, yes."], ["Sense of danger", -1, "Why would I need to?"],
    ["Steady hands", 1, "Look at my hands and tell me."], ["Steady hands", -1, "You would hear the cup."],
    ["Storytelling", 1, "It would be a better story."], ["Warmth", 1, "Only about the soup."], ["Spite", 1, "With great pleasure."],
  ],
  [
    ["Sense of danger", 1, "Nothing I would walk to at night."], ["Sense of danger", -1, "Let us go and look. Now."],
    ["Quick mind", 1, "The same hill, I expect, seen from behind."], ["Quick mind", -1, "More hill."],
    ["Devotion", 1, "I never asked. Should I have?"], ["Devotion", -1, "A road that is not yours."],
    ["Temper", 1, "Whatever it is, it is quieter than here."], ["Temper", -1, "Grass, I should think. Grass is fine."],
    ["Steady hands", 1, "A rope bridge. I have done it with eggs."], ["Steady hands", -1, "A rope bridge. So I stay."],
    ["Storytelling", 1, "A town where all the clocks disagree. My aunt used to wind them."],
    ["Nosiness", 1, "I was hoping that you would tell me."], ["Doubt", 1, "The sea, people say. People say many things."],
  ],
  [
    ["Quick mind", 1, "Who holds the tablet."], ["Quick mind", -1, "The lamp. It is too far away."],
    ["Temper", 1, "Your tone."], ["Temper", -1, "Nothing. It is all very pleasant."],
    ["Devotion", 1, "Nothing that you would not change yourself."], ["Devotion", -1, "The lock."],
    ["Sense of danger", 1, "I would put a second door in every room."], ["Sense of danger", -1, "I would take the rail off the bridge."],
    ["Steady hands", 1, "The clock face. It is a hair off centre."], ["Steady hands", -1, "These hands."],
    ["Pride", 1, "The sign. My name should be larger."], ["Dry wit", 1, "The soup. After that, the world."],
  ],
];
const DEFAULTS = [
  "Well, thank you. The {work} keeps me busy.",
  "{friend}. We have shared bread for years.",
  "I would rather not.",
  "The salt road. Beyond that I could not say.",
  "The step by the door. Everybody trips on it.",
];
