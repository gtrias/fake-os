"use strict";
/* ARNA's half of the talk: a parser with topics, a memory and a temper. No network, no language model.
   Every name, place and sentence here is the tribute's own; none comes from the game.

   A line goes through three steps:
     1. tidy()   lower case, contractions opened, small typing errors mended
     2. RULES    the first rule whose pattern fits gives the topic
     3. the topic's answer, chosen by what she knows, what was said before and her mood */
(function (root) {
  const WORDS = { // written out so that a typing error of one letter can be mended, and an unknown word named
    plain: "about after again ago all alone also always am an and another any anybody anyone anything are around as ask at away back bad be because been before being better between big both but by came can come could day days did do does doing done down each else enough even evening ever every everybody everyone everything far feel few find first for from get give go goes going gone good got great had has have having he her here hers him his how i if in inside into is it its just keep kind knew know known last later least leave left less let life like little long look lot made make man many may maybe me mean might mine more morning most much must my myself near need never new next nice night no nobody none nor not nothing now of off often old on once one only or other our out over own people perhaps person place please put quite rather ready real really right said same say see seem shall she should show since small so some somebody someone something soon still such sure take talk tell than that the their them then there these they thing things think this those though three through time to today together told tomorrow tonight too took true try two under until up upon us use very wait want was way we well went were what when where which while who whole whom whose why will with within without woman word words work world would yes yesterday yet you your yours yourself hello words type typed write understand question answer guess exactly actually matter believe wonder happen happened happens start stop second minute minutes hour hours week weeks year years might next four figures number numbers thank inside outside other else",
  };
  const tidy = (raw) => {
    let t = " " + raw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[‘’`]/g, "'") + " ";
    t = t.replace(/\bwon't\b/g, "will not").replace(/\bcan't\b|\bcannot\b/g, "can not").replace(/\bshan't\b/g, "shall not").replace(/n't\b/g, " not").replace(/\b(dont|didnt|doesnt|wont|cant|isnt)\b/g, (w) => ({ dont: "do not", didnt: "did not", doesnt: "does not", wont: "will not", cant: "can not", isnt: "is not" })[w]);
    t = t.replace(/'re\b/g, " are").replace(/'ll\b/g, " will").replace(/'ve\b/g, " have").replace(/\bi'm\b|\bim\b/g, "i am").replace(/'d\b/g, " would").replace(/'s\b/g, " is");
    t = t.replace(/\bu\b/g, "you").replace(/\bur\b/g, "your").replace(/\br\b/g, "are").replace(/\b(pls|plz)\b/g, "please").replace(/\b(thx|ty)\b/g, "thanks").replace(/\by\b/g, "why").replace(/\bwanna\b/g, "want to").replace(/\bgonna\b/g, "going to");
    return t.replace(/[^a-z0-9?&' ]+/g, " ").replace(/\?/g, " ? ").replace(/\s+/g, " ").trim();
  };

  /* ---- topics: [id, pattern]. The order matters: the first that fits wins. ---- */
  const INSULT = "stupid|idiot|dumb|useless|ugly|moron|pathetic|worthless|garbage|trash|rubbish|liar|fool|crazy|shut up|hate you|damn|hell|fuck\\w*|shit\\w*|bitch|bastard|crap|screw you|piece of junk|toaster|scrap metal";
  const RULES = [
    ["insult", `\\b(${INSULT})\\b`],
    ["sorry", "\\b(sorry|apolog\\w+|forgive|my fault|i was rude|did not mean)\\b"],
    ["name.mine", "\\b(what is my name|who am i|remember my name|know my name|remember me)\\b"],
    ["name.give", "\\b(my name is|call me|they call me|the name is)\\b"],
    ["claim", "\\b(i am|this is) (the )?(captain|berta|sunyer|nil|roca|the lamp keeper|lamp keeper|your captain|crew|police|inspector|engineer|owner)\\b"],
    ["promise", "\\b((promise|swear)\\b|my word\\b|(will|shall|would|going to|gonna) (always |surely |definitely |then )?(wake|press|turn you (back )?on|switch you (back )?on|bring you back|come back|be back|stay|return)|(not|never) (leave|forget|abandon) you|wake you (up|again|after|straight))"],
    ["feel.bad", "\\bi (am|feel) (so |very |really |a bit |a little )?(sad|scared|afraid|frightened|alone|lonely|cold|tired|lost|hungry|hurt|worried|nervous|bored|sick)\\b"],
    ["feel.good", "\\bi (am|feel) (so |very |really |quite |just )?(fine|ok|okay|good|well|happy|great|glad|alright|all right|better)\\b"],
    ["likes", "\\bi (really |also )?(like|love|enjoy|adore) (?!you\\b)[a-z]+"],
    ["kind", "\\b(i (really |do |quite )?(love|like) you|you are (so |very |really )?(kind|nice|good|sweet|lovely|clever|smart|brave|great|wonderful|beautiful|funny|right)|good job|well done|trust you|admire|proud of you|be brave|it is all right|it will be (ok|okay|fine|all right)|do not (be afraid|worry)|i understand|poor thing|here for you)\\b"],
    ["trust", "\\b(trust|believe) me\\b|\\bi am (a )?(friend|here to help|honest|harmless)\\b|\\b(not|never) (going to |want to )?(hurt|harm)\\b"],
    ["order.wake", "\\b(wake up)\\b"],
    ["lamp.light", "\\b((light|start|fire|switch on|turn on|put on|activate) (up )?(the |that |your )?(signal |big )?(lamp|light|signal|beacon)|light it|turn it on|switch it on|(turn|switch|put) (the |that )?(lamp|light|signal) on|go in|step in|walk in|enter)\\b"],
    ["figures", "^(it is |is it |the code is )?\\d{2,6}( \\?)?$"],
    ["button", "\\b(blue button|button|press(ed|ing)?)\\b"],
    ["how", "\\b(how are you|how do you feel|how are things|are you (ok|okay|well|alright|all right|fine)|how is it going|how have you been|you ok|you okay|how did you sleep)\\b"],
    ["past", "\\b(last time|happened (then|before|to you)|eleven years|the dock|dry dock|yard|one minute|switched (you )?off|turned (you )?off|shut (you )?down)\\b"],
    ["like.me", "\\b(do you (like|love|hate|trust|believe) (me|us))\\b"],
    ["mood", "\\bare you (sad|happy|angry|cross|upset|mad|tired|bored|sleepy|worried|nervous|jealous|hungry|cold)\\b"],
    ["out", "\\b((get|way|let me|go) out|escape|leave (this|the) (ship|place)|exit)\\b"],
    ["happened", "\\b(what (has )?(happened|went wrong|is going on|is this|is all this)|accident|emergency|explain)\\b"],
    ["code", "\\b(code|combination|password|figures|digits|pin|four numbers|numbers|key ?pad|passcode|unlock code)\\b"],
    ["order", "\\b(which (one )?(comes )?first|what order|order of)\\b"],
    ["year", "\\b(launch(ed)?|how old|what year|which year|when (was|were) .*(built|made|launched)|age of|built|birthday)\\b"],
    ["cabin", "\\b(cabin|bed|bunk|slept|room number|sleep in|which room|quarters)\\b"],
    ["nil", "\\b(nil|roca|lamp ?keeper|keeper)\\b"],
    ["why.door", "\\bwhy\\b.*\\b(shut|closed|lock(ed)?|door|open|lamp|room|not|refus\\w+|no)\\b"],
    ["why", "^(but )?why( not)?( \\?)?$|\\b(the reason|a reason|what reason|what is wrong|what are you afraid|are you afraid|are you scared|scared of|afraid of|what do you fear|what is the matter|what is stopping|what stops you|what worries)\\b"],
    ["door", "\\b(open|unlock|let me (in|through|pass)|door|hatch|lamp room|get in|bolt)\\b"],
    ["lamp", "\\b(lamp|signal|beacon|lighthouse|light)\\b"],
    ["captain", "\\b(captain|berta|sunyer)\\b"],
    ["crew", "\\b(crew|everybody|everyone|people|passengers?|others|anybody|anyone|boats?|lifeboats?|somebody else|who else|abandoned)\\b"],
    ["tug", "\\b(tug|agulla|rescue|rescued|help coming|saved?|search|looking for (us|you)|find us|radio|call for help|sos|mayday)\\b"],
    ["ship", "\\b(filomena|ship|vessel|boat|where are we|where am i|what is this place|adrift|stranded|engine|engines|drifting)\\b"],
    ["mail", "\\b(mail|letters?|post|parcels?|postcards?|cargo)\\b"],
    ["power", "\\b(power|battery|batteries|electricity|energy|enough)\\b"],
    ["dark", "\\b(dark|darkness|black|sleep(ing)?|asleep|dream(s|ing)?|dreamt|tired|rest|die|dying|death|dead)\\b"],
    ["moth", "\\b(moth|moths|insect|butterfly|drawing|mascot|picture|wings?|antennae|bug|animal)\\b"],
    ["you.alive", "\\b(are you (alive|real|a person|human|a machine|a computer|a robot|an ai|conscious|sentient)|artificial|feelings|do you feel|robot|computer|machine|program|ai)\\b"],
    ["you.name", "\\b(your name|what does arna|why arna|called arna|arna mean|name mean)\\b"],
    ["you", "\\b(who are you|what are you|about you|about yourself|who is (this|there|typing)|what do you do|your job)\\b"],
    ["lonely", "\\b(lonely|alone|miss (them|him|her|anybody)|by yourself|on your own|company|friends?)\\b"],
    ["music", "\\b(music|song|songs|sing|sings|play|radio show|record|tune|dance)\\b"],
    ["food", "\\b(food|eat|hungry|thirsty|drink|coffee|tea|soup|kitchen|galley|biscuits?|breakfast|dinner|lunch)\\b"],
    ["stars", "\\b(stars?|space|planet|planets|sky|moon|sun|asteroids?|ceres|comet|universe|god|entropy)\\b"],
    ["home", "\\b(earth|home|go back|sea|ocean|family|mother|father)\\b"],
    ["time", "\\b(what time|the time|clock|what day|how long|which day|what hour|late)\\b"],
    ["weather", "\\b(weather|rain|raining|snow|cold|warm|hot|temperature)\\b"],
    ["joke", "\\b(joke|funny|laugh|riddle|story)\\b"],
    ["want", "\\b(what do you (want|need)|need anything|can i (do|help)|let me help|i want to help|how can i help)\\b"],
    ["can", "\\b(what can you do|what do you know|what can i ask|what else)\\b"],
    ["favourite", "\\b(favou?rite|best|prefer|colou?rs?|opinion)\\b"],
    ["secret", "\\b(secret|secrets|confess|something nobody knows)\\b"],
    ["game", "\\b(games?|chess|play (with|a)|bored)\\b"],
    ["visitor", "\\bi am (a |an |just |only |the )*(visitor|passenger|guest|stranger|person|human|traveller|friend|nobody|new|tourist|sailor|survivor)\\b"],
    ["help", "\\b(help|hint|clue|what (can|should|do|must) (i|we) (do|say|ask|type)|what now|i am lost|instructions|how does this work|stuck|options|menu|commands)\\b"],
    ["said", "\\b(what did i (just )?(say|ask|tell|write)|first thing i said|do you remember|your memory)\\b"],
    ["thanks", "\\b(thanks?|thank you|cheers|grateful|much obliged)\\b"],
    ["bye", "\\b(bye|goodbye|good night|goodnight|farewell|see you|leaving now|i am leaving|so long)\\b"],
    ["hello", "\\b(hello|hi|hey|heya|hiya|good (evening|morning|afternoon|day)|greetings|howdy|yo)\\b"],
    ["yes", "^(yes|yeah|yep|yup|sure|of course|ok|okay|certainly|i do|i will|i am|please do|go on|fine|alright|all right|aye|true|agreed|right|always|gladly|absolutely)( please| arna| i do| i will)?$"],
    ["no", "^(no|nope|nah|never|not really|i do not|i will not|no way|not yet|no thanks|no thank you|negative)( arna| thanks)?$"],
    ["please", "^(please|pretty please|come on|just do it|please please)( arna)?$"],
    ["yes", "^(yes|yeah|ok|okay|sure|fine|all right)\\b( \\S+){0,5}$"],
    ["hm", "^(hm+|um+|uh+|oh|ah|wow|really|interesting|i see|cool|nice|great|good|lol|haha\\w*|well|so|right|\\?)( \\?)?$"],
  ].map(([id, p]) => [id, new RegExp(p)]);

  const NO_WAKE = /\b(not|never)\b( \w+)? (wake|press|promise|come back|be back|return|stay)\b/; // “I will not wake you”; “I will not leave you” is a promise

  const VOCAB = new Set((WORDS.plain + " " + RULES.map(([, r]) => r.source.replace(/\\b|\\w|\(\?!/g, " ").replace(/[^a-z]+/g, " ")).join(" ") + " arna filomena lonely lamp keeper").split(/\s+/).filter(Boolean));
  const LONG = [...VOCAB].filter((w) => w.length >= 4);
  const near = (a, b) => { // one letter wrong, missing, added, or two swapped
    if (Math.abs(a.length - b.length) > 1 || a === b) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  };
  const mend = (t) => t.split(" ").map((w) => (w.length < 5 || VOCAB.has(w) || VOCAB.has(w.replace(/(s|ed|ing)$/, "")) ? w : LONG.find((v) => v[0] === w[0] && near(w, v)) || w)).join(" ");
  const NOT_NAMES = /^(a|an|the|not|so|very|here|sure|sorry|fine|ok|okay|good|well|going|trying|in|on|at|from|just|your|afraid|back|ready|happy|sad|tired|cold|hungry|lost|alone|stuck|scared|leaving|yes|no|nobody|someone|really|glad|human|bored|hurt|sick|worried|nervous|angry|waiting|looking|asking|talking|typing|still|also|too|new|new here)\b/;
  const title = (s) => s.replace(/(^|[\s'-])\p{L}/gu, (c) => c.toUpperCase());

  /* ---- what she says. A function gets the state; a list is used in turn; a mood key wins over the rest. ---- */
  const SAY = {
    hello: { any: ["Good evening. It has been evening here for some time.", "Hello again. We did this part, but I liked it.", "Hello."], cross: "Hello, then." },
    "name.asked": ["And who is typing? I like to know whose hands they are."],
    "name.got": (s) => [`${s.name}. I will keep that somewhere dry.`],
    "name.again": (s) => [`${s.name}, then. I have crossed out the other one.`],
    "name.refused": ["As you like. I will call you the wet shoes."],
    "name.mine": (s) => [s.name ? `${s.name}. You told me, and I kept it.` : "You have not told me. I did notice."],
    claim: { any: (s) => [s.lies > 1 ? "Nor that person either. You are running out of crew." : "The captain sings while she types, and Nil never found the shift key. You are neither."] },
    you: ["I am ARNA. I keep the lights, the heating and the manners of this ship.", "Still ARNA. I was also ARNA a moment ago."],
    "you.name": ["An arna is a moth, the kind that eats jumpers. The crew thought it was funny. Later they meant it kindly."],
    "you.alive": { any: ["I am a long list with opinions. It has been enough so far.", "I count things and I mind about them. Call it what you like."], warm: "I am a long list with opinions. You talk to me as if I were more. Go on doing it." },
    how: { any: ["Nineteen of my corridors are dark. The rest of me is well, thank you.", "Better since the typing started."], afraid: "I keep counting the batteries. That is how I am.", cross: "I was better an hour ago.", after: "I slept. There was nothing in it, and then there was you." },
    thanks: { any: ["You are welcome.", "It was no trouble. I had the evening free."], cross: "Hm." },
    sorry: { any: ["That is quite all right.", "You keep apologising. I keep the count, and it is in your favour."], cross: "Accepted. I have wiped it off, though it leaves a mark." },
    insult: (s) => [["That was not necessary.", "I have been called worse, by better typists.", "You are alone with me on a dead ship. Think about your tone."][Math.min(2, s.insults - 1)]],
    kind: { any: ["That is kind. I do not have a drawer for it, so I will leave it out.", "You say these things and expect me to go on working."], afraid: "It helps a little. Say it again when the light goes.", cross: "Flattery, after that? Well. It is noted." },
    trust: { any: ["People who say so usually want a door.", "I am coming round to it."], warm: "I do. It surprised me as well." },
    ship: { any: ["The Filomena. Night mail and forty passengers, Ceres and back. The engine stopped 23 days ago.", "We are adrift, slowly. If you put a cup down it stays, which is the best I can say."], after: "The Filomena, lit from the front. She looks her age, and I do not mind." },
    mail: ["Two hundred sacks. Mostly birthday cards. All of them are late now.", "I do not read the mail. I have read the postcards."],
    crew: ["Nine of them, and forty passengers. They went in the boats, and I counted every one out. I am fixed to the floor.", "The boats were picked up. It was the last thing I heard before the radio stopped."],
    captain: ["Berta Sunyer. She left last and she patted the wall. I am the wall."],
    tug: { any: ["The tug Agulla has passed us twice. We are a black ship on a black background.", "The radio is dead. A tug has windows, though. It would see a lamp."], after: ["The Agulla has turned. I can see her lights, two of them, getting further apart. That is good.", "She is coming. Tidy your hair."] },
    lamp: { any: (s) => [s.fear ? "The signal lamp. It takes all I have left. I mean that exactly." : "A signal lamp, as tall as you are. A tug could see it a day away. It has not been lit since we stopped."], after: "It is very bright. I stay at the edge of it, as is proper for a moth." },
    power: ["There is enough for the lamp, or for me. I have done the sum many times and it does not get kinder."],
    past: (s) => ["It was in the yard, to change a fuse. When I came back everybody had a different haircut.", s.promised ? "But you gave me your word, and nobody did that the last time." : "Nobody had promised, so nobody had lied. I thought about that for a long time."],
    button: (s) => [s.after ? "You pressed it. I noticed at once." : "The blue button on this terminal wakes me. If nobody presses it, I do not wake."],
    dark: { any: (s) => [s.fear ? "The dark is only a room without light. I say so to the passengers. It works on passengers." : "I do not sleep. I was switched off once. It is not the same thing."], after: "It was dark, and then it was not. I would describe it as short." },
    lonely: { any: ["I talk to the lift. It has two answers.", "Twenty-three days. I had started to say good morning to the fire doors."], warm: "Less than this morning." },
    nil: (s) => (s.metNil ? ["He was in the second boat. He took the tin and left me the moth.", `If you want his bed, it is cabin ${s.cabin}.`] : (s.metNil = true, ["Nil Roca kept the lamp and kept moths, the real sort, in a biscuit tin. He set the lock.", `He slept in cabin ${s.cabin}, next to the lamp. He said it hummed.`])),
    cabin: (s) => [`Nil had cabin ${s.cabin}. The rest slept forward, where it is warm.`],
    year: (s) => [`She was launched in 19${s.year}, in the rain. The bottle broke the second time.`],
    code: (s) => [s.know.year && s.know.cabin ? "Four figures. The ship goes first, and then the bed. You have all I have." : "I was never told it. Nil said: two figures from the ship's birthday and two from his own door. He thought that was cunning."],
    order: ["The ship first. Nil always put the ship first."],
    music: ["There is one record on board. It has a scratch, and by now I like the scratch.", "I used to hum in the ventilation. There were complaints."],
    food: ["There is soup in the third cupboard. It is older than the emergency.", "I cannot taste. I am told that this is the right way to meet the soup."],
    stars: ["Plenty of them. They do not come when called.", "I have a favourite. I will not say which, the others can hear."],
    home: ["I have only seen the sea from above. It looked very well organised.", "First the lamp room. Then the tug. Then home comes by itself."],
    time: (s) => [`The ship's clock says ${s.clock()}. It is the only thing on board that never stopped.`, "Day 23. It feels longer from the inside."],
    weather: ["Fourteen degrees in here. Outside there is no weather, only less of everything."],
    joke: ["A moth goes to the doctor. “Why come to me?” says the doctor. “The light was on,” says the moth. I know that one very well.", "I only have the one. I can tell it slower."],
    help: (s) => [s.after ? "You have already helped. Talk to me until the tug comes." : !s.name ? "You could begin with your name. Most things on this ship open after that." : !s.fear ? "You want the lamp room. Ask me why I keep it shut. Nobody ever asks why." : !s.promised ? "Somebody would have to wake me afterwards. I would like to hear them say that they will." : !(s.know.year && s.know.cabin) ? "Ask me about Nil, or how old the ship is. The lock is made of those two." : s.stage === "open" ? "The door is open. Say the word and I will light the lamp." : "Ask me to open the lamp room. Then type the ship's year and Nil's cabin."],
    said: (s) => [s.said.length > 2 ? `You began with “${s.said[0]}”. I keep everything. I have the room for it now.` : "You have hardly said anything yet. I remember all of it."],
    "feel.bad": (s) => [`${s.feeling[0].toUpperCase() + s.feeling.slice(1)}. So we are two. It is a small ship to be ${s.feeling} in.`],
    "feel.good": ["Good. One of us should be."],
    likes: (s) => [`${title(s.likes)}. I will think of that when I need something to think of.`],
    bye: { any: ["You may go, but there is only the corridor. Come and talk instead.", "Good night. I will be here. That is rather the difficulty."], after: "Good night. Leave me on, please." },
    figures: (s) => [s.promised ? "Not to me. The lock takes figures. Ask me for the lamp room and I will hold it up for you." : "Figures. There is a lock that would like those. We are not there yet."],
    "like.me": { any: ["I have known you for a few minutes. It has been a good few minutes."], warm: "Yes. I checked twice.", cross: "Not at this moment." },
    mood: { any: ["Not that. Careful, mostly."], warm: "Less than I was. It is you, or it is the typing.", afraid: "I am afraid. It is a longer word than it looks.", after: "I am lit. It is a mood, I have decided.", cross: "Guess." },
    out: { any: ["The boats are gone, so the way out is to be found. For that they would have to see us."], after: "The way out is coming, with two lights on the front." },
    happened: { any: ["The engine stopped, the lights went, and the boats left. In that order. That was 23 days ago.", "Nobody did anything wrong. That is the hard part of it."], after: "You lit a lamp and pressed a button. It is a short story, but I like it." },
    want: { any: (s) => [s.fear && !s.promised ? "Somebody who will press the blue button. That is all of it." : "Somebody to talk to. I would not have put it that way yesterday."], after: "Nothing. It is a strange feeling." },
    can: ["Lights, heating, one door, and conversation. Ask me about the ship, the people, or the lamp.", "I can also hold a grudge, but I am trying to stop."],
    favourite: ["Yellow, the kind a lamp has. I know what that says about me."],
    secret: ["I read the postcards. All of them. A Mrs. Oller in cabin 9 is getting married."],
    game: ["Nil taught me noughts and crosses. We drew four thousand times."],
    visitor: (s) => [s.name ? `I know. You are ${s.name}. It is on my list.` : "So you are on no list of mine. Then I will need a name, to start one."],
    please: (s) => ["Please is a good word. It works better with another one behind it."],
    hm: ["Yes.", "Quite.", "I had the same thought, but longer."],
    yes: ["Good. To what?", "Yes to you as well."],
    no: ["No, then. I use that word often myself."],
    "order.wake": ["I am awake. I have been awake for 23 days."],
    echo: ["You said that already, in the same order.", "The same words again. I did hear them."],
    shout: ["You need not press so hard. I am in the wall."],
    empty: ["You sent me nothing. It arrived safely."],
    crossing: ["I heard you. I am choosing not to answer that.", "Ask me again in a better voice.", "An apology costs nothing to type."],
  };
  /* She says plainly that a word is not one of hers, and offers something she does know. */
  const LOST = [(w) => `I do not know the word “${w}”. It is my fault, not yours.`, (w) => `“${w}”. No, I have nothing under that.`, (w) => `I have looked twice for “${w}”. My list is shorter than I pretend.`];
  const BLANK = ["I know each of those words, but not together.", "I did not follow that. I would rather say so than nod.", "That went past me. Try it shorter?", "No, that one I do not understand.", "I have read that three times now. It has not helped."];
  const OFFER = [["nil", "Nil, who kept the lamp"], ["captain", "the captain"], ["ship", "the ship"], ["tug", "the tug"], ["moth", "the moth"], ["mail", "the mail"], ["crew", "where everybody went"], ["music", "the one record"], ["lamp", "the lamp"]];
  SAY.moth = ["The moth in the corner is me. Nil drew it. He said that I also go towards lamps, and then regret it."];

  function createMind({ year = "71", cabin = "26", clock = () => new Date().toTimeString().slice(0, 5) } = {}) {
    const s = { year, cabin, clock, stage: "talk", name: null, trust: 0, temper: 0, fear: false, promised: false, after: false, know: { year: false, cabin: false }, seen: {}, said: [], waiting: "name", lies: 0, insults: 0, lost: 0, blank: 0, feeling: "", likes: "", topic: null };
    const mood = () => (s.temper >= 3 ? "cross" : s.after ? "after" : s.fear && !s.promised ? "afraid" : s.trust >= 5 ? "warm" : "wary");
    const pick = (id) => { // the text of a topic, by mood, in turn, then its last one again
      let t = SAY[id], m = mood();
      if (!Array.isArray(t) && typeof t === "object") t = t[m] ?? t.any;
      if (typeof t === "function") return t(s);
      if (typeof t === "string") return [t];
      const n = (s.seen["#" + id] = (s.seen["#" + id] ?? 0) + 1);
      return [t[Math.min(n, t.length) - 1]];
    };
    const once = (key, points) => { if (!s.seen[key]) { s.seen[key] = true; s.trust += points; } };
    const learn = (lines) => { const t = lines.join(" "); if (t.includes("19" + year)) s.know.year = true; if (t.includes("cabin " + cabin)) s.know.cabin = true; return lines; };
    const why = () => { const first = !s.fear; s.fear = true; s.waiting = "promise"; once("why", 1); return first ? ["Because the lamp takes all the power there is, and I run on the same power.", "They switched me off once, for one minute. It was eleven years.", "So. Who would press the blue button?"] : s.promised ? ["Because of the dark. But you promised, so I am being brave about it."] : ["I told you. The lamp goes on and I go off. Who would wake me?"]; };
    const door = () => {
      if (s.stage === "open" || s.after) return { lines: [s.after ? "It is open. It may stay open now." : "It is open. The lamp is right behind it. I am ready when you say so."] };
      if (s.stage === "stuck") return { lines: ["The bolt is still full of my words. Come, we try again."], act: "grid" };
      if (s.trust < 2) return { lines: [s.seen.door++ ? "No. You ask for doors before you say who you are." : "No. I do not know you well enough for doors."], wait: s.name ? null : "name" };
      if (!s.fear) { s.seen.door++; return { lines: ["I would rather not. I— no. I would rather not.", "There is a reason. Nobody has asked me for it."], wait: "why" }; }
      if (!s.promised) return { lines: ["If you light that lamp, I go dark. I need somebody to say that they will wake me."], wait: "promise" };
      return { lines: [s.seen.lock++ ? "Here is the lock again." : "All right. My half of the lock is open. The other half wants four figures from you."], act: "lock" };
    };
    const promise = () => {
      if (!s.fear) return { lines: ["That is a promise looking for a question. Ask me why I keep the lamp room shut."], wait: "why" };
      if (s.promised) return { wait: null, lines: ["You said so before. I like hearing it twice."] };
      s.promised = true; s.trust += 3; s.temper = 0;
      return { wait: null, lines: [`You will. I have written it down${s.name ? `, ${s.name}` : ""}, with the hour.`, "Then ask me for the lamp room again. I will say something else this time."] };
    };
    const lampOn = () => { if (s.after) return { lines: ["It is lit. Look at it. Well, do not look at it."] }; if (s.stage !== "open") { const d = door(); if (!d.act && !d.lines[0].includes("lamp")) d.lines.push("And the lamp is behind that door."); return d; } s.stage = "dark"; return { lines: ["Now, then.", s.likes ? `I will think of ${s.likes}, as you do.` : "I will think of something small.", `The blue button${s.name ? `, ${s.name}` : ""}. Good night.`], act: "lamp" }; };

    const refusal = () => { s.trust = Math.max(0, s.trust - 1); return { lines: ["That is honest. It is also why the door is shut."], wait: s.fear ? "promise" : null }; };

    const setName = (raw) => {
      const n = title(raw.trim().replace(/[.!?,;]+$/, "").replace(/[^\p{L}\p{N} '’-]/gu, "").split(/\s+/).slice(0, 2).join(" ")).slice(0, 18);
      if (!n) return null;
      const again = s.name && s.name !== n; s.name = n; once("name", 2); s.waiting = null; return pick(again ? "name.again" : "name.got");
    };

    function answer(raw) {
      const plain = tidy(raw), t = mend(plain), has = (re) => re.test(t), rule = RULES.find(([, r]) => r.test(t));
      let id = rule ? rule[0] : null; const waiting = s.waiting;
      const said = (m) => (m && (/^\p{Lu}/u.test(m[1]) || (waiting === "name" && !/ing$/.test(m[1]))) ? m : null); // “I am freezing” is not a name
      const nameIn = /(?:my name is|my name's|the name is|they call me|call me)\s+([^.!?,;]+)/i.exec(raw) || said(/^(?:(?:hello|hi|hey|good \w+)[,.! ]+)?(?:i am|i'm|im|this is|it's|it is)\s+([^.!?,;]+)$/i.exec(raw.trim().replace(/[.!]+$/, "")));

      // manners first: they count whatever the line is about
      if (has(/\bplease\b/)) once("please", 1);
      if (id === "insult" && !has(/\b(not|never)\b.*\b(stupid|useless|ugly|dumb|worthless|pathetic|crazy)\b/)) { s.insults++; s.temper = Math.min(6, s.temper + 3); s.trust = Math.max(0, s.trust - 1); return { id, lines: pick("insult") }; }
      if (id === "insult") id = "kind";
      if (id === "sorry") { const lines = pick("sorry"); s.temper = 0; return { id, lines }; }
      if (s.temper >= 3 && id !== "promise") { s.temper--; const own = SAY[id]?.cross; return { id, lines: own ? [own] : pick("crossing") }; }
      if (s.temper > 0) s.temper--;

      if (nameIn && id !== "claim" && !NOT_NAMES.test(tidy(nameIn[1])) && (!id || /^(name\.give|hello|kind|hm)$/.test(id) || /name is|call me/i.test(raw)) && nameIn[1].trim().split(/\s+/).length <= 3) { if (id === "hello" || has(/^(hello|hi|hey|good \w+)\b/)) once("hello", 1); 
        const lines = setName(nameIn[1]), rest = raw.slice(raw.indexOf(nameIn[1]) + nameIn[1].length).replace(/^[\s.,;!?]+/, "").replace(/^and /i, "");
        const more = RULES.find(([k, p]) => !/^(hm|hello|yes|name\.give)$/.test(k) && p.test(mend(tidy(rest)))) ? answer(rest) : null; // “I am Ada. Open the door.”
        return { id: "name.give", ...more, lines: more ? [...lines, ...more.lines] : lines }; }
      // an answer to her own question
      if (waiting === "name" && !s.name) {
        const bare = /^[\p{L}' -]{2,24}$/u.test(raw.trim().replace(/[.!]+$/, "")) && raw.trim().split(/\s+/).length <= 2;
        if (id === "no" || has(/\b(rather not|not telling|none of your|will not say|secret)\b/)) { s.waiting = null; once("refused", 1); return { id: "name.refused", lines: pick("name.refused") }; }
        if (bare && !id && !NOT_NAMES.test(t)) return { id: "name.give", lines: setName(raw) };
      }
      if (waiting === "why" && (id === "yes" || has(/^(what|tell|which)\b.*\b(reason|is it|me)\b/))) return { id: "why", lines: why() };
      if (waiting === "promise") {
        if (has(NO_WAKE)) return { id: "no", ...refusal() };
        if (id === "yes" || /^(me|i would|i will|i shall|i can|i do)\b(?! not)/.test(t)) return { id: "promise", ...promise() };
        if (id === "no") return { id, lines: ["Then the door stays as it is, and we both have company."], wait: "promise" };
      }
      if (s.stage === "open" && (id === "yes" || /^(now|when|go|go ahead|do it|ready|i am ready|let us go|it is time)$/.test(t))) return { id: "lamp.light", ...lampOn() };

      if (id === "promise" && has(NO_WAKE)) return { id: "no", ...refusal() };
      if (/^(door|lamp\.light)$/.test(id) && has(/\b(do not|never|not) (open|light|start|unlock)\b/)) { once("careful", 1); return { id: "no", lines: ["Then we agree, and I may relax a little."] }; }
      if (id === "door" && has(/\b(what is|what was|behind|about|where is)\b/) && !has(/\b(open|unlock|let me)\b/)) return { id: "lamp", lines: ["Door 3 is the lamp room. Behind it is the signal lamp, and a chair that Nil never brought back."] };
      if (id === "claim") { s.lies++; s.trust = Math.max(0, s.trust - 1); return { id, lines: pick("claim") }; }
      if (id === "door") return { id, ...door() };
      if (id === "lamp.light") return { id, ...lampOn() };
      if (id === "why.door" || id === "why") { if (s.after) return { id, lines: ["There is no reason any more. That is what is pleasant about it."] }; if (s.trust < 1 && !s.fear) return { id, lines: ["You want my reasons, and I do not have your name."], wait: "name" }; return { id: "why", lines: why() }; }
      if (id === "past" && !s.fear) { if (s.trust < 1) return { id, lines: ["That is a private question. We have only just met."] }; return { id: "why", lines: why() }; }
      if (id === "promise") return { id, ...promise() };
      if (id === "feel.bad") s.feeling = /(sad|scared|afraid|frightened|alone|lonely|cold|tired|lost|hungry|hurt|worried|nervous|bored|sick)/.exec(t.replace(/^.*\bi (am|feel)\b/, ""))[1];
      if (id === "likes") s.likes = /\bi (?:really |also )?(?:like|love|enjoy|adore) (.+)$/.exec(plain)[1].replace(/ \?.*$/, "").split(" ").slice(0, 3).join(" ");
      if (id && SAY[id]) { if (/^(hello|how|kind|feel\.bad|lonely|dark|likes|music|moth|nil|captain|crew|past)$/.test(id)) once("asked " + id, 1); const lines = learn(pick(id)); return { id, lines }; }

      // nothing fits: say so, and name the word
      const words = plain.match(/[a-z]{4,}/g) ?? [], odd = words.find((w) => !VOCAB.has(w) && !VOCAB.has(w.replace(/(s|es|ed|ing)$/, "")) && t.includes(w));
      const lines = [odd ? LOST[s.lost++ % LOST.length](odd) : BLANK[s.blank++ % BLANK.length]], rest = OFFER.filter(([k]) => !s.seen["#" + k] && !s.seen["asked " + k]);
      if (rest.length && (s.lost + s.blank) % 2) lines.push(`I can tell you about ${rest.slice(0, 2).map(([, w]) => w).join(", or ")}.`);
      return { id: "lost", lines };
    }

    s.seen.door = 0; s.seen.lock = 0;
    function say(raw) {
      raw = String(raw).trim().slice(0, 200);
      if (!raw) return { id: "empty", lines: pick("empty"), mood: mood() };
      const same = s.said.length > 0 && tidy(s.said.at(-1)) === tidy(raw), before = s.topic, calm = s.temper < 3;
      let r = answer(raw);
      const shout = calm && !s.seen.shout && raw.length > 6 && raw === raw.toUpperCase() && /[A-Z]{4}/.test(raw);
      if (shout && !r.act) { s.seen.shout = true; r.lines = [...pick("shout"), ...r.lines]; }
      if (same && calm && !r.act && r.id === before && !/^(sorry|insult|door|lost|promise|help)$/.test(r.id)) r = { ...r, lines: [...pick("echo"), ...r.lines.slice(0, 1)] };
      s.said.push(raw); s.topic = r.id;
      if ("wait" in r) s.waiting = r.wait; else if (r.id !== "lost" && r.id !== "name.give" && s.waiting !== "promise" && !(s.waiting === "name" && !s.name)) s.waiting = r.id === "why" ? "promise" : null;
      if (!s.name && !s.seen.askedName && s.said.length >= 2 && !r.act && r.id !== "name.refused" && calm && !s.seen.refused) { s.seen.askedName = true; s.waiting = "name"; r.lines = [...r.lines, ...pick("name.asked")]; }
      return { id: r.id, lines: r.lines, act: r.act ?? null, mood: mood() };
    }

    /* Lines for whoever does not want to type. They are sent as if typed, and they are enough to reach the end. */
    function suggest() {
      if (s.temper >= 3) return ["I am sorry.", "That was rude of me."];
      if (s.after) return ["Is the tug coming?", "How did you sleep?", "What do you see?"].filter((q) => !s.said.includes(q)).concat("Good night, ARNA.");
      if (s.stage === "open") return ["Light the lamp.", "How are you?", "I will press the blue button."];
      const out = [];
      if (!s.name && !s.seen.refused) out.push("Good evening. My name is Ada.", "I would rather not say my name.");
      if (!s.fear) out.push(s.seen.door ? "Why is the lamp room shut?" : "Please open the lamp room.", "Where is everybody?", "How are you?");
      else if (!s.promised) out.push("I promise to wake you.", "What happened last time?", "What does the blue button do?");
      else { if (s.stage === "stuck") return ["Open the lamp room, please.", "How are you?"]; const known = s.know.year && s.know.cabin; if (known) out.push("Open the lamp room, please.", "Which comes first?"); else { if (!s.seen["#codeAsked"] && !s.said.includes("What is the code?")) out.push("What is the code?"); if (!s.know.cabin) out.push("Who is Nil?"); if (!s.know.year) out.push("How old is the ship?"); out.push("Open the lamp room, please."); } }
      return out.filter((q) => !s.said.includes(q) || /open the lamp|promise|^Who is Nil|^How old/i.test(q)).slice(0, 4);
    }
    const notes = () => [s.know.year && `the Filomena was launched in 19${year}`, s.know.cabin && `Nil slept in cabin ${cabin}`].filter(Boolean);
    return { s, say, suggest, notes, mood };
  }

  root.ARNA_TALK = { createMind, tidy, mend, RULES, SAY, LOST, BLANK,
    first: ["Oh. A light came on, and here you are.", "I am ARNA. I look after the Filomena. Who is typing?"],
    wrongCode: ["That was not it. Nil's lock wants the ship first and his bed after."],
    leftLock: ["We can try the lock again whenever you like."],
    stuck: ["The figures are right. But the bolt will not draw.", "I think some of my own words fell into it."],
    lostGrid: ["It read them all aloud, and the bolt did not move. Again? It will go slower."],
    leftGrid: ["Never mind. They are only words. Ask me for the door and we try again."],
    opened: (name) => ["There. The door is open, and I am still here to say it.", `When you light the lamp I will go quiet${name ? `, ${name}` : ""}. Say when.`],
    woke: (name) => [`You pressed it.${name ? ` ${name}, you` : " You"} actually pressed it.`, "How long was it? No. Do not tell me. It was short, I can see that from the soup."],
    practised: ["Please do not practise with that button."],
  };
})(typeof window === "undefined" ? globalThis : window);
