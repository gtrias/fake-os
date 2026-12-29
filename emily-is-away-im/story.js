"use strict";
/* The story of CORDILL: two friends, a kite and five evenings on the line.
   Nothing here comes from the game. An answer is
     [label, message that is written, what Berta says next, { near, set, note }]
   and any text may be a function of the state: me, near, f (what was chosen before). */
window.STORY = (() => {
  const CLOSE = 12, WARM = 4; // of -6 to 21: how near the two friends still are
  const by = (kite) => (s) => kite[s.f.kite];

  const evenings = [
    {
      date: "Friday, 22 June 2001", clock: 22 * 60 + 41, sky: "blue", picture: "p-kite",
      profile: [["c", "forty metres of string"], ["p", "and still not enough sky"], ["", ""], ["y", "last exam: DONE"], ["y", "bedsheets welcome"]],
      beats: [
        { says: [(s) => `${s.me}! youre here`], ask: [
          ["always", "always. well, since dinner", "good. i have news and nobody to tell it to"],
          ["not for long", "not for long, my mum needs the phone in ten minutes", "then ill write fast"],
          ["who is this?", "who is this, and why do you have bertas picture?", "its bertas evil twin. she has news"]] },
        { says: ["first: the admiral flew today. forty metres. forty!!"], ask: [
          ["the bedsheet?", "our admiral? the kite we made from your mums bedsheet?", "the very same. she still blames the washing line"],
          ["without me?", "you flew him without me?", "the wind came and you were at work! dont be sore. i have a photo", { set: { sore: 1 } }],
          ["told you so", "i told you so. the tail was too short before", "you did. im writing that down so you can frame it", { near: 1 }]] },
        { says: ["second. i got the place. at the school in brennhal. i leave in september"], ask: [
          ["congratulations!", "congratulations!! youve been drawing bridges since you were six", "stop it, im going to cry on my dads keyboard", { near: 1, set: { news: "glad" }, note: "berta keeps that one" }],
          ["thats far away", "thats nine hours by train. i looked it up once, just in case", "you looked it up?? now im going to cry on my dads keyboard", { near: 1, set: { news: "far" }, note: "berta keeps that one" }],
          ["oh", "oh. ok. good for you", "ok? thats all i get? ok", { near: -1, set: { news: "oh" }, note: "berta keeps that one" }]] },
        { says: ["and somebody has to look after the admiral. he hates trains"], ask: [
          ["leave him with me", "leave him with me. ill take him out every time theres wind", "deal. dont let him forget me", { near: 1, set: { kite: "me" }, note: "the admiral stays with you" }],
          ["take him with you", "take him with you. youll want something from here on the wall", "ok. but he gets the window seat", { near: 1, set: { kite: "her" }, note: "the admiral goes north" }],
          ["cut the string in two", "we cut the string in two. half for you, half for me, and he stays in the shed", "thats very dramatic. i love it", { near: 1, set: { kite: "string" }, note: "one string, two halves" }]] },
        { says: ["my dad wants the phone. same time tomorrow?"], ask: [
          ["same time", "same time. bring the photo", "i will. night!"],
          ["all summer", "same time all summer, please", "all summer. night!", { near: 1 }],
          ["if im not busy", "if im not busy. ill see", "ooh, busy. night then"]] },
      ],
    },
    {
      date: "Sunday, 18 November 2001", clock: 21 * 60 + 12, sky: "rain", picture: "p-rain",
      profile: [["c", "6th floor, window to the river"], ["p", "days of rain: 19"], ["", ""], ["y", "if i am away i am looking"], ["y", "for the other glove"]],
      beats: [
        { says: ["hello from the sixth floor", "nineteen days of rain. i count them"], ask: [
          ["hows brennhal?", "hows brennhal? tell me everything, start with the food", "potatoes. every day in a different hat"],
          ["you said youd write", "you said youd write in october. its november", "i know. i start a letter, something happens, and then the letter is old", { set: { asked: 1 } }],
          ["its quiet here", "its too quiet here. even the baker asks about you", "the baker!! tell him nobody here knows what bread is", { near: 1 }]] },
        { says: [by({ me: "and the admiral? do you take him out?", her: "the admiral is on the wall over my bed. people ask. i say hes my landlord", string: "my half of the string is on the door handle. people ask. i say its the other half of something" })],
          ask: (s) => ({
            me: [
              ["every sunday", "every sunday. he pulls north, i swear", "i felt that. i really did", { near: 1 }],
              ["not once", "not once. i keep meaning to, and then its dark", "its ok. he waits well", { set: { idle: 1 } }],
              ["he misses you", "he misses you. he wont eat", "give him some wind and a biscuit", { near: 1 }]],
            her: [
              ["does he pay rent?", "tell him he still owes me for the string", "he says send it to his lawyer", { near: 1 }],
              ["take him out!", "take him out berta! on a wall hes only a bedsheet", "youre right. sunday. rain or no rain", { near: 1 }],
              ["i miss him here", "i miss him here. the shed looks huge", "ill send you a photo. of him, not of the shed"]],
            string: [
              ["mines in my pocket", "mines in my coat pocket. its there right now", "ok thats the best thing ive read all week", { near: 1 }],
              ["i lost mine", "i have to tell you something. i lost mine. i think it went in the wash", "thank you for telling me. i can cut mine again", { set: { lost: 1 } }],
              ["do they laugh?", "do they laugh at you?", "a bit. i tie it tighter"]],
          })[s.f.kite] },
        { says: ["theres a party on my floor tonight. everybody knows everybody", "or i stay in and talk to you. it would be easier"], ask: [
          ["go!", "go! stand next to the food and ask somebody what they build", "thats a terrible plan. ok. im putting on shoes", { near: 1, set: { party: 1 }, note: "you sent berta to the party" }],
          ["stay", "stay. i have biscuits and all night", "biscuits. you know me. ok, one hour more", { set: { party: 0 }, note: "you asked berta to stay" }],
          ["up to you", "up to you. im up at six anyway", "right. ok", { near: -1, set: { party: 0 } }]] },
        { says: ["if i come home in august, will you be there? like, properly there?"], ask: [
          ["where else", "where else would i be. ill be on the pier with two ice creams", "pistachio. im writing it on the calendar", { near: 1, set: { pier: 1 }, note: "two ice creams, on the pier, in august" }],
          ["come sooner", "come sooner. august is a rumour", "i would if trains were free. august!", { near: 1 }],
          ["a lot can change", "a lot can change before august. but come and see", "hm. thats a very grown up answer"]] },
        { says: [(s) => (s.f.party ? "ok shoes are on. wish me luck" : "somebodys at the door. its the girl from 604. she has soup!!")], ask: [
          ["good luck", "good luck. tell me all of it", "all of it. night!"],
          ["night, berta", "night, berta. stay dry", "never. night!"],
          ["write to me", "write to me. old letters are fine too", "you asked for it. night!", { near: 1 }]] },
      ],
    },
    {
      date: "Saturday, 31 August 2002", clock: 23 * 60 + 4, sky: "dusk", picture: "p-wheel",
      profile: [["c", "home / not home / home"], ["p", "13 nights in my old bed"], ["p", "my feet stick out"], ["", ""], ["y", "train: 7.10"]],
      beats: [
        { says: ["im in my old room. i can see your street from here", "two weeks at home, and i saw you for one hour"], ask: [
          ["i was working", "i was working. somebody has to sell the postcards", "i know. i walked past the shop twice. you looked busy, so i didnt go in"],
          ["you had your friends", "you came with four people from brennhal. i didnt know where to stand", "next to me. that was where. i should have said it", { near: 1, set: { honest: 1 } }],
          ["im sorry", "im sorry. i kept thinking there was another day", "me too. thats the trouble with august, its all other days", { near: 1 }]] },
        { says: [(s) => (s.f.pier ? "also: there were no ice creams on the pier. i checked" : "i kept you a chair at the beach, you know. people put their towels on it")],
          ask: (s) => (s.f.pier ? [
            ["i was there tuesday", "i was there on the tuesday. i waited, and then i ate both", "TUESDAY. i was there on the wednesday. were hopeless", { near: 1 }],
            ["i thought it was a joke", "i thought that was only something we said", "it was on my calendar", { near: -1, note: "it was on her calendar" }],
            ["i owe you one", "then i owe you one. pistachio, with interest", "two years of interest. thats a bucket", { near: 1 }]]
          : [
            ["i saw the chair", "i saw the chair. i thought it was for somebody else", "it had your name on it. in sand, but still", { near: 1 }],
            ["you never said", "you never told me that", "no. im telling you now, which is useless"],
            ["next summer", "next summer i sit in it, towels or no towels", "ill hold you to that", { near: 1 }]]) },
        { says: ["my train is at ten past seven. you dont have to come"], ask: [
          ["ill be there", "ill be there. platform two, with breakfast", "ok. good. i was hoping youd argue", { near: 2, set: { train: "yes" }, note: "platform two, ten past seven" }],
          ["ill try", "ill try. i open the shop at seven", "try is fine. ill take the last carriage, just in case", { set: { train: "try" }, note: "the last carriage, just in case" }],
          ["travel safe", "travel safe. write when you get there", "will do", { near: -1, set: { train: "no" }, note: "berta takes the 7.10" }]] },
        { says: ["i should sleep. do you think it gets easier? this part"], ask: [
          ["no", "no. but i think we get better at it", "id like that", { near: 1 }],
          ["it already is", "it already is easier, a bit", "oh. ok. thats good i guess", { near: -1 }],
          ["ask me in a year", "ask me again in a year", "i will. night"]] },
      ],
    },
    {
      date: "Wednesday, 11 February 2004", clock: 22 * 60 + 27, sky: "winter", picture: "p-sail",
      profile: [["c", "thread, wax, needle no. 14"], ["p", "ask me what a luff is"], ["", ""], ["y", "back soon means back soon"]],
      beats: [
        { says: ["hi stranger", (s) => ({
          yes: "i found my ticket from that morning. platform two. it still smells of your terrible coffee",
          try: "i never told you. i saw you run the whole platform. the train was already moving",
          no: "the last thing you wrote me was travel safe. that was a year and a half ago",
        })[s.f.train]], ask: [
          ["i think of it too", "i think about that morning more than i should", "me too. usually on trains", { near: 1 }],
          ["ive been busy", "ive been busy. the shop is mine now, more or less", "yours! look at you. you could have said"],
          ["i wrote thirty messages", "i wrote you about thirty messages. i sent none of them", "i have a drawer like that", { near: 1, set: { honest: 1 }, note: "berta keeps that one" }]] },
        { says: ["can i tell you something before i tell my parents?", "im leaving the course. theres a workshop here that makes sails, and they want me"], ask: [
          ["sails?!", "sails?! berta, thats only the admiral with a salary", "THATS WHAT I SAID. to nobody, because nobody here knows the admiral", { near: 1 }],
          ["are you sure?", "are you sure? it was always going to be bridges", "it was. im not sure. im happy though, its confusing"],
          ["what will they say?", "your dad will need a chair. do you want to practise on me first?", "yes. dad, sit down. ok thats all i have so far", { near: 1 }]] },
        { says: ["it means i stay up here. for good, i think"], ask: [
          ["then im glad", "then im glad. it took me a minute to write that, but i am", "i saw the minute. thank you for it", { near: 1 }],
          ["i hoped youd come back", "i always thought youd come back. i never said so, so im saying it now", "i know. i think i always knew. thank you for saying it", { near: 1, set: { honest: 1 }, note: "you said it, at last" }],
          ["ok", "ok. well. good luck with it", "thanks. thats what the bank said too", { near: -1 }]] },
        { says: ["do you think we only talk because we used to?"], ask: [
          ["no", "no. i think we stop because we used to, and once a year feels like cheating", "then lets cheat more often", { near: 1, note: "berta keeps that one" }],
          ["sometimes", "sometimes. and then you write, and i stop thinking it", "same. exactly the same", { near: 1, note: "berta keeps that one" }],
          ["maybe", "maybe. would that be so bad?", "no. a little sad. not bad", { near: -1, note: "berta keeps that one" }]] },
      ],
    },
    {
      date: "Thursday, 29 December 2005", clock: 23 * 60 + 18, sky: "night", picture: "p-tins",
      profile: [["c", "on the line until saturday"], ["p", "then on paper, or in person"], ["", ""], ["y", "thank you for the string"]],
      beats: [
        { says: ["did you see the notice? they close cordill on saturday. the list, the cards, everything"], ask: [
          ["i saw it", "i saw it. i came to see who was still here. its only you", "its only you here too", { near: 1 }],
          ["good riddance", "good riddance. it ate five years of my phone bill", "ha. mine too. best money i ever spent"],
          ["then where do i find you?", "then where do i find you, after saturday?", "thats what i came to talk about", { near: 1 }]] },
        { says: ["ive been reading the old ones. june, when i told you about brennhal", (s) => ({
          glad: "you wrote: youve been drawing bridges since you were six",
          far: "you wrote: nine hours by train, i looked it up once, just in case",
          oh: "you wrote: oh. ok. good for you",
        })[s.f.news]], ask: [
          ["i remember", "i remember. i read it four times before i sent it", "it shows. it was a good one to keep", { near: 1 }],
          ["i was seventeen", "i was seventeen and my best friend was leaving", "i know. i was seventeen and leaving my best friend", { near: 1 }],
          ["did i?", "did i? i dont remember that at all", "well. one of us does", { near: -1 }]] },
        { says: [by({ me: "do you still have him? the admiral?", her: "the admiral is still on my wall. he needs a new tail", string: "i still have the string, you know. its grey now" })],
          ask: (s) => (s.f.kite === "me" ? [
            ["hes right here", "hes right here, on top of the wardrobe. hes listening", "hello admiral. stand up straight"],
            ["he needs work", "he needs a new sail. i hear you know somebody", "i know the best. shes expensive", { near: 1 }],
            ["hes had better days", "hes had better days. so have i", "come here. i mean, you know what i mean", { near: 1 }]]
          : [
            ["i have an old shirt", "i have an old shirt that would do for a tail", "it has to be an ugly one. he has standards", { near: 1 }],
            ["you kept that?", "you kept that? all this time?", "of course i did. what did you think?"],
            ["i think of it", "i think of it when its windy. so, most days here", "same. so, most days here", { near: 1 }]]) },
        { last: true, says: ["so. our last night on the line. what do we do?"], ask: [
          ["ill come in april", "ill come up in april, when theres wind. give me a street, on paper", (s) => (s.near >= CLOSE ? "sailmakers lane 4. bring ice cream. i mean it this time and so do you" : "you said something like that about august. write to me first. sailmakers lane 4")],
          ["ill write to you", "ill write to you. real letters. you can be late", (s) => (s.near >= WARM ? "ill be so late. sailmakers lane 4. go on then, you start" : "sure. sailmakers lane 4. do that")],
          ["we leave it here", "we leave it here. it was a good line. i dont want to promise another august", "ok. thats fair. its kinder than going grey"]] },
      ],
    },
  ];

  const ends = {
    april: { name: "Wind in April", text: (s) => [
      { me: "You take the Admiral on your knees, nine hours, in the window seat.", her: "Berta takes the Admiral down from the wall and gives him an ugly new tail.", string: s.f.lost ? "Berta cuts her string again, in front of you, and gives you the longer half." : "Two halves of a string, grey and a little less grey, and one good knot." }[s.f.kite],
      "On the hill above the river he goes up forty-six metres. A new record.",
      "Nobody writes anything all day."] },
    paper: { name: "A Street on Paper", text: () => [
      "The first letter takes six days. It is mostly about soup.",
      "You answer the same night. Then it is Berta’s turn, and then yours. Some years there are four letters, some years there is one.",
      "None of them says sorry for being late."] },
    turn: { name: "Nobody’s Turn", text: () => [
      "You write the address on the back of a receipt. There is a card that winter, and another one the next.",
      "After that, each of you is quite sure that it is the other one’s turn.",
      "Nobody did anything wrong. On windy days you still look up."] },
    line: { name: "A Good Line", text: () => [
      "On Saturday at midnight the whole list goes grey at once. You look at it a little longer than you need to.",
      "Years later, on a windy day, you say “forty metres” out loud, and somebody asks what that means.",
      "You tell them all of it. It is a good story."] },
  };
  const end = (s) => (s.last === 2 ? "line" : s.last === 0 && s.near >= CLOSE ? "april" : s.near >= WARM ? "paper" : "turn");

  /* Everybody else on the line. 0 here, 1 back soon, 2 gone: one figure for each evening. */
  const others = [
    { nick: "moth_radio", on: [0, 0, 1, 2, 2], profile: [["y", "channel 9 after midnight"], ["c", "i only play B sides"]] },
    { nick: "saltlamp", on: [1, 0, 0, 1, 2], profile: [["p", "gone swimming"], ["p", "do not rescue me"]] },
    { nick: "ninepins", on: [1, 1, 2, 2, 2], profile: [["c", "undefeated since tuesday"]] },
    { nick: "polwheels", on: [2, 1, 0, 2, 2], profile: [["y", "for sale: one skateboard"], ["y", "for sale: one ramp"], ["p", "free: advice about ramps"]] },
    { nick: "grandmas_pc", on: [2, 2, 2, 0, 2], profile: [["c", "HOW DO I MAKE IT SMALL"]] },
  ];
  const nicks = ["paperboat", "sevensocks", "two_left_feet", "low_tide", "mapmaker", "lampshade", "biscuit_tin", "slow_comet"];
  const names = ["Alex", "Noa", "Pol", "Robin", "Jana", "Marti", "Sam", "Iris"];
  return { friend: "Berta", nick: "tinkite", evenings, ends, end, others, nicks, names };
})();
