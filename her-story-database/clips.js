"use strict";
/* The tapes: who speaks, when, and what they say. All of it is our own story.
   A clip is [witness, reel, room, date, time, text]; "/" parts the subtitles.
   The order is the order of recording, which is also the order of the results. */
(() => {
  const WHO = {
    maud: { name: "Maud Tressick", voice: 190 }, gil: { name: "Gil Arkle", voice: 95 }, nell: { name: "Nell Quillan", voice: 215 },
    edvin: { name: "Edvin Roke", voice: 82 }, toby: { name: "Tobias Fenn", voice: 118 }, ione: { name: "Ione Hask", voice: 180 }, pim: { name: "Pim Quillan", voice: 290 },
  };
  const D1 = "19/11/90", D2 = "20/11/90", D3 = "28/11/90", D4 = "10/12/90", D5 = "10/01/91", D6 = "16/01/91";
  const ROWS = [
    ["maud", 1, 2, D1, "10:04:12", "My name is Maud Tressick. / I run the harbour at Sandrake: the moorings, the crane, the fog bell. / Well. I ran the bell. / There is a hook there now."],
    ["maud", 1, 2, D1, "10:09:40", "On the Thursday I locked the office at six, in thick fog. / On the Friday the bell was gone. / Who takes a bell? / It weighs as much as four men."],
    ["maud", 1, 2, D1, "10:17:03", "I was at home and I heard nothing. / That is all. / I was at home and I heard nothing. / You can write it down as I say it."],
    ["gil", 1, 2, D1, "11:31:25", "Gil Arkle. Scrap and salvage. / So a bell goes missing, and you send for the scrap man. / I would have sent for me too."],
    ["gil", 1, 2, D1, "11:36:50", "Look in my yard. Two boilers, a tractor, half a bus. No bell. / Everybody for forty miles would know that bell. / I could not sell it to my own mother."],
    ["gil", 1, 2, D1, "11:44:08", "That night? / I was at home and I heard nothing. / My lorry was in the yard. / It has a hoist on it, yes. It is a scrap lorry."],
    ["nell", 2, 2, D2, "09:02:31", "Nell Quillan. I have the bakery. / I am up at three every day of my life. / That night I was at home and I heard nothing. / Is that it? I have loaves in."],
    ["nell", 2, 2, D2, "09:08:15", "No, nobody came into the shop that night. / Who would want forty cups of tea at four in the morning? / I mean, if they had come. / Nobody did."],
    ["edvin", 2, 2, D2, "14:12:44", "Roke. Edvin Roke. / Keeper of the Sandrake light for thirty-one years. / A hundred and eight steps. / I could climb them in the dark."],
    ["edvin", 2, 2, D2, "14:19:20", "The lamp was lit at dusk, as it is every night. / I was at home and I heard nothing. / My home is the tower. / So I was in the tower, hearing nothing."],
    ["edvin", 2, 2, D2, "14:26:02", "It will be in the log book. / No, you read it to me. / I have come out without my glasses. / Is it raining still, or is that your machine?"],
    ["toby", 3, 1, D3, "10:20:17", "Tobias Fenn, skipper of the mail boat. The Dunlin. / She went on the sand that night, yes. / Nobody was hurt. / The letters got wet."],
    ["toby", 3, 1, D3, "10:24:55", "I was at home and I heard nothing. / No. That is wrong, is it not? / I was on a boat. / Can we do that one again?"],
    ["toby", 3, 1, D3, "10:31:09", "I was six hours late over from the mainland. / I had the post, two sacks of flour and a passenger. / Did I say passenger? / I meant the post."],
    ["toby", 3, 1, D3, "10:38:46", "You steer for the light until you can hear the bell. / Then you steer for the bell. / A child could do it. / I saw the light. Of course I saw the light."],
    ["ione", 3, 1, D3, "13:02:28", "Ione Hask. I am a midwife. / I live on the mainland, and I cross when somebody needs me. / That week somebody needed me."],
    ["ione", 3, 1, D3, "13:08:51", "The baby was three weeks early. / So the skipper held the boat for me, fog or no fog. / I was sick in a mail sack. / You may put that in."],
    ["ione", 3, 1, D3, "13:15:33", "The mother is Asta, the baker's eldest. / It was a girl, at ten to five in the morning. Both well. / They named her Isabel, and the whole quay laughed. / I had to say it twice before I saw why."],
    ["ione", 3, 1, D3, "13:24:10", "When did I land? About four. / No, not at the quay. On the sandbar. / There were people standing in the sea with lanterns. / One of them carried my bag on his head."],
    ["pim", 4, 2, D4, "15:40:05", "I am Pim. I am nine. / Mum is outside with the buns. / I was at home and I heard nothing. / Mum said to say it slowly."],
    ["pim", 4, 2, D4, "15:44:38", "It was the best night ever. / I was allowed to hold one of the lanterns. / I am not supposed to tell you about the raft."],
    ["pim", 4, 2, D4, "15:49:59", "Mr Roke gave me a toffee, and it was a button. / He is nice. / He thought I was my sister. / She is eighteen."],
    ["gil", 4, 2, D4, "16:20:14", "What raft? / Everybody has a raft. / Mine is oil drums and old doors. It is for salvage. / It floats with a fair weight on it. As it turns out."],
    ["gil", 4, 2, D4, "16:28:47", "All right. The lorry went out once, to the quay, and the hoist went up and down. / It was not stealing. / The harbour mistress stood next to me and told me I was doing it wrong."],
    ["toby", 4, 1, D4, "17:05:30", "I want to change what I said. / I did not see the light. / There was no light. It was black from end to end. / By two o'clock I was steering in circles."],
    ["toby", 4, 1, D4, "17:12:21", "With an east wind you hear nothing out on the sandbar. / The sound all goes inland. / They could have rung that bell on the quay until it split. / I was on the wrong side of the wind."],
    ["toby", 4, 1, D4, "17:19:44", "Then I heard it. / Dead ahead, and close, and far too low. / As if it was sitting on the sea. / I steered for it. I could have kissed it."],
    ["nell", 5, 2, D5, "09:10:36", "There is a list on the back of my kitchen door. It is a rota. For the buns. / Monday Maud, Tuesday me, Wednesday Toby, Thursday Gil, and my two do the rest. / Yes. He is a scrap man who makes buns."],
    ["nell", 5, 2, D5, "09:18:12", "A hundred and eight steps, with my knees, every Tuesday. / For buns. / Oh, you are quick. / Ask Maud. I have said enough."],
    ["maud", 5, 2, D5, "11:02:53", "We floated it out on the raft. / Four oars, and me with a coal hammer. / Two hours I rang it by hand, out there, until the Dunlin came in right on top of us."],
    ["maud", 5, 2, D5, "11:11:27", "She hit the raft, and the bell went over the side. Straight down. / Let it lie. It did its work. / I keep a red float on the place."],
    ["maud", 5, 2, D5, "11:19:40", "I have forty lobster pots, and forty-one floats. / Nobody counts floats. / You would be the first."],
    ["maud", 5, 2, D5, "11:27:18", "We said stolen, because a stolen bell is a matter for the police. / A dark tower is a matter for you. / You would put in a machine and a padlock. / And you would give him a room on the mainland."],
    ["edvin", 6, 1, D6, "14:03:22", "The bulb went at dusk. I felt it go cold. / So I changed it, the way I always do. / The new one in my left pocket, the dead one in my right. / Or the other way about."],
    ["edvin", 6, 1, D6, "14:10:05", "I put the dead one back. / All night I stood there polishing the glass, and I thought it was shining. / I can not see it, you understand. / I have not seen it for two winters."],
    ["edvin", 6, 1, D6, "14:18:49", "They come up at dusk now, one each night. For the view, they say. / They look at the lamp and say: lovely and bright this evening, Edvin. / I let them think I do not know."],
    ["edvin", 6, 1, D6, "14:25:31", "Write what you like. It is your job. / But that lamp has been lit every night since. / It had one keeper before. / Now it has seven."],
  ];
  const count = (s) => s.split(/\s+/).filter(Boolean).length;
  const CLIPS = ROWS.map(([who, reel, room, date, time, text], n) => {
    const lines = text.split(" / ");
    const spans = lines.map((l) => 0.9 + count(l) / 2.6);              /* seconds each subtitle stays */
    return { n, who, reel, room, date, time, lines, spans, seconds: Math.round(spans.reduce((a, b) => a + b, 0) + 1.2), name: `reel ${reel}, cut ${String(n + 1).padStart(2, "0")}` };
  });

  /* The report. "proof" is the clip that shows the answer; the right option is the one with a star. */
  const REPORT = [
    { id: "where", ask: "Where did the bell go that night?", proof: 29, options: ["To the scrap yard, on the lorry", "* Out to the sandbar, on a raft", "To a foundry on the mainland", "Nowhere: it fell off its hook"] },
    { id: "why", ask: "Why was it moved?", proof: 25, options: ["To be sold", "To let a baby sleep", "To hide a crack in it", "* So that the mail boat could hear it"] },
    { id: "light", ask: "What was wrong at the lighthouse?", proof: 34, options: ["Nothing: the lamp was lit", "The keeper was asleep", "* The keeper put the dead bulb back", "Somebody had taken the bulb"] },
    { id: "now", ask: "Where is the bell today?", proof: 30, options: ["* On the sea bed, under a red float", "In the bakery", "At the top of the tower", "Melted down"] },
    { id: "lie", ask: "Why did they all tell the same story?", proof: 32, options: ["They were afraid of the thief", "For the insurance money", "To spare the skipper", "* To keep the old man in his tower"] },
  ];

  const TEXTS = {
    first: { title: "Read me first.txt", text: `Hello. You are in, as a guest.

One night in 1990 the fog bell of
Sandrake went missing. The whole
village told the same story. I think
it was a lie, and a kind one.

Close this note and press Search.
Look at a clip, catch an odd word,
and search for that word.

You only get five clips, the oldest
first. The truth came late: it hides
behind them.

When you know what they did, open
Report on the desk and say so.

-- O.` },
    manual: { title: "Readme.txt", text: `ESCOLTA TAPE INDEX, GUEST COPY

What is here. 37 clips from seven
reels, cut at each answer. The voice
of the inspector was on reel 8, which
was not copied. You hear the answers
and have to guess the questions.

One word. Type a word and press
Search. You get every clip in which
somebody says that word. It has to be
the same word: LANTERN does not find
LANTERNS.

More words. Every word has to be in
the clip. This is how you get past
the first five.

Quotes. "FOG BELL" finds the words
side by side, in that order. Try it
on a sentence that you hear twice.

Tags. Write your own words on a clip.
They can be searched like the rest.

Session. A shelf for the clips that
you want to keep at hand.

The yellow eye. You have not looked
at that clip yet.

In a clip: Space stops and goes on,
the arrow keys move, Esc goes back.` },
    memo: { title: "memo_draft.txt", text: `DRAFT. DO NOT SEND YET.

From: Harbour Lights Office
To: all keepers

1. From next year every keeper will
   take an eye test.

2. A tower whose keeper does not pass
   will be given an automatic lamp
   and a padlock.

3. The keeper will be given a room on
   the mainland. It has a view of a
   car park.

(Why is this in the bin? -- Because
nobody here wanted to sign it.)` },
  };
  const ENDINGS = {
    send: "The Office thanks you. In spring a machine arrives on Sandrake, with a padlock. The keeper is given a room on the mainland. On clear nights, somebody phones him to tell him how bright it looks.",
    keep: "Filed: one bell, stolen, not found. The light at Sandrake is reported in good order, every night of the year. The inspector asks for a copy of the bun recipe.",
  };
  window.TAPES = { WHO, CLIPS, REPORT, TEXTS, ENDINGS };
})();
