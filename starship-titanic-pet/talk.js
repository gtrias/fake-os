"use strict";
/* The talker. It looks for words it knows, picks the subject with the best match and answers with a line of its own.
   It has no other tricks, and it says so when it does not understand. No page needed: test.js runs it in Node. */
const TALK = (() => {
  // Each line: the word used in the subjects below, and the words that count as the same.
  const SAME = {};
  `door: doors gate entrance doorway
supper: dinner food eat eating meal dine dining feast lunch breakfast snack
hungry: starving starved famished peckish hunger hungrier
hello: hi hey greetings morning evening afternoon howdy hiya
bye: goodbye farewell cheerio
thanks: thank cheers ta grateful
sorry: apologise apologize apologies apology pardon forgive
please: pretty
yes: yeah yep yup sure ok okay certainly indeed absolutely aye
no: nope nah
not: cannot never
name: named called
old: age
job: work working duty duties
robot: machine android automaton ai computer program software chatbot bot algorithm
real: human alive person conscious sentient living
happy: glad cheerful content
sad: unhappy miserable melancholy upset crying cry
bored: boring dull tedious
lonely: alone
tired: exhausted weary sleepy
sleep: dream nap bed sleeping dreams
love: adore marry kiss
stupid: idiot useless dumb moron fool silly hate ugly rubbish horrible awful terrible worst pathetic rude annoying tin bucket scrap damn hell bloody crap ridiculous
shut: quiet silence
nice: lovely handsome beautiful clever wonderful great good excellent brilliant shiny elegant smart kind charming marvellous fantastic splendid best
joke: funny laugh jokes humour humor
sing: song songs
weather: rain storm wind draught
time: clock oclock hour watch
ship: liner vessel boat immoderate
where: whereabouts
going: destination heading voyage journey travelling
captain: officer commander crew bridge
founder: portrait picture painting lady hat woman frame
money: pay bribe tip cash coin coins gold rich buy
force: push break kick smash hit fight punch barge shove attack threaten fire
menu: soup dish dishes course courses cheese pudding bread
open: unlock unbolt
enter: admit admittance
let: allow permit
through: pass past
need: require requirements must conditions necessary
rule: rules regulations
want: wish desire
collar: tie necktie cravat bowtie dress clothes neck scarf wear wearing formal attire
chit: permission paper document pass permit form signature sign signed slip note
reason: because excuse motive
inside: behind beyond within
see: seen saw look looked looking peek
been: visited
ever:
with: alongside
come: join accompany
together: us both we
guest: invite invitation invited
tell: describe
show:
help: hint clue stuck advice suggest suggestion
tansy: kettle teapot trolley tea teabot cup cuppa coffee drink biscuit
barnaby: trunk porter suitcase baggage luggage bag bags case bellboy
pomfret: steward doorman doorknob knob
chair: seat sit sitting stool sofa armchair
light: lamp lamps lights dark dim bright glare
music: gramophone waltz record dance dancing tune
lost: lose losing missing mislaid property
colour: color shade
blue: navy azure
red: green yellow black white purple pink orange brown grey gray gold silver striped stripes stripy pattern
sweet: candy toffee
spoon: cutlery
key: keys
napkin: serviette
ticket: tickets
class: economy steerage first third
star: stars space planet moon galaxy universe sky
life: meaning purpose existence
moustache: mustache whiskers
keyhole: hole mouth
hand: glove gloves hands arm
stubborn: difficult unreasonable obstinate pedantic impossible
manager: supervisor boss complaint complain
hurry: quick quickly fast urgent
liar: lie lying lies
secret: secrets gossip
friend: friends buddy pal
made: built build create created maker invented
mother: father family parents brother sister wife husband children
polish: rust oil clean
history: story past
away: leave off
again: repeat
what: which
who: whom
why: 
how:
when:
like: enjoy fancy care
want: wanna
know: understand
think: opinion reckon
i: me my mine myself
you: your yours yourself u
is: are am was were be
in: into
go: walk step
get: obtain find
do: does did doing
can: could may might
would: will shall should
give: hand
have: has had got
first: before
say: said talk speak
word: words vocabulary
real:
long: years
test: testing asdf qwerty
stop: halt
wait: waiting queue
other: others anyone somebody else
lever: gadget meddler panel
bring: fetch take
feel: feeling feelings
that: this it
favourite: favorite
size: big small tall short
magic: spell wizard
dog: cat pet animal parrot bird
number:
room: hall saloon parlour
finger: fingers
here:`.split("\n").forEach((l) => { const [w, r = ""] = l.split(":"); for (const a of [w, ...r.trim().split(/\s+/)]) if (a && !(a in SAME)) SAME[a] = w; });
  const PLAIN = new Set("a an the of to and or but so if on at for from by as with there here then than some any all very really just too also more much many about up down out over now today tonight oh ah um er well right mr mrs ms sir madam dear his her him he she they them their its one two three four five six seven eight nine ten back".split(" "));
  const LIGHT = new Set("i you is in go get do can would have what who why how when where like want let that say not no yes it know think see first give been ever".split(" "));

  const plainText = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'")
    .replace(/\bcan't\b/g, "can not").replace(/\bwon't\b/g, "will not").replace(/n't\b/g, " not").replace(/\blet's\b|^lets\b/g, "shall we").replace(/'(?:m|re|s)\b/g, " is").replace(/\b(?:am|are)\b/g, "is").replace(/'(?:ll|d)\b/g, " would").replace(/'ve\b/g, " have").replace(/\bo'clock\b/g, "oclock")
    .replace(/\bcos\b|\bcoz\b/g, "because").replace(/\bother side\b/g, "inside").replace(/\bgood (?=(morning|evening|afternoon)\b)/g, "").replace(/\bgood day\b/g, "hello").replace(/[^a-z0-9]+/g, " ").trim();
  // One slip of the finger is forgiven in a word of five letters or more: two letters swapped, one missing, one too many.
  // A wrong letter only in a word of eight or more, or "being" becomes "bring". EVERYDAY words are never slips.
  const EVERYDAY = new Set("along being bring bringing start started starts starting stars stays state stand thing things world while clear click clean place plant plane plate shape share shell sheet short shore shirt sleeve speak spend steep steam still style there these those three trust truth under until voice where which whole write wrote wrong young front force found forth forty great green guess guest heart heard horse hurry learn least leave light lines liner lived lives lover lower might money month mouth never night noise north paint parent party paste peace piece power price pride quite quiet quilt reach ready right river rough round route score sense serve seven shake shall sharp shine shoes shoot shown sight since skill slept slide small smile smell snack south space speed spent sport stage stairs stick stone store storm story table taste teach thick think throw tight today total touch tower track trade train treat trial tried truck twice uncle water weight weird wheel white window winter woman women worry worse worth would yours another brother bother matter better letter latter butter bitter dinner winner thinner sinner singer finger ginger longer closer clothes closed closet contest content contents context counter country course cousin polite police policy please pleased places secret sector service several shower simple single sister spring string strong strange stranger street stupor summer supper super upper paper proper property tasty testy trance france waist waste waiter though strip launch crate blood writing marker setting charging insider though greta".split(" "));
  const near = (a, b) => {
    if (a[0] !== b[0] || Math.abs(a.length - b.length) > 1 || EVERYDAY.has(a)) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2)) || (a.length > 7 && x.slice(1) === y.slice(1));
  };
  const LONG = Object.keys(SAME).filter((w) => w.length >= 5);
  const stem = (w) => {
    if (Object.hasOwn(SAME, w)) return SAME[w];
    for (const end of ["s", "es", "ed", "ing", "ly", "d"]) if (w.endsWith(end) && w.length > end.length + 2) { const b = w.slice(0, -end.length); if (Object.hasOwn(SAME, b)) return SAME[b]; if (Object.hasOwn(SAME, `${b}e`)) return SAME[`${b}e`]; }
    return PLAIN.has(w) ? "" : null;
  };
  const mend = (flat) => flat.split(" ").map((w) => (w.length >= 5 && stem(w) === null && LONG.find((k) => near(w, k))) || w).join(" ");

  /* The invitation is the reason that opens the door, so it is not left to loose words: only these turns of phrase count.
     It is read clause by clause, and a "not" before it turns it round. Better to miss one than to hear one that was not there. */
  const GO = "(?:come|coming|go|going|walk|walking|step|stepping|eat|eating|dine|dining|sup|sit|sitting|enter|supper|dinner|soup|share|see it|see the room|inside|in|along)";
  const IN = "(?:to supper|to dinner|(?:in|inside|through)(?! (?!there|and|or|to supper|with|for|as|at|too|then|now|once|first|please|tonight|the (?:supper )?room)\\w+))", MEAL = "(?:supper|dinner|soup|table|meal|evening)";
  const PEOPLE = /\b(?:he|she|they|him|her|them|tansy|barnaby|captain|(?:husband|wife|partner|sister|brother|mother|father|mum|dad|son|daughter|child|children|family|friends?|aunt|uncle|boss|dog|cat|guests?|party|group)s?)\b/;
  const INVITES = [
    `\\b(?:join|joined|joining|accompany|accompanied|accompanying|escort) (?:me|us)\\b`, `\\b${GO}(?: (?!going|wrong|matter|on)\\w+){0,3} (?:with|beside|next to|alongside|by) (?:me|us)\\b`,
    `\\b(?:i|me|we|us|my|shall)\\b.*\\b${GO}(?: (?!going|wrong|on|not)\\w+){0,3} (?:with|beside|next to|alongside) you\\b`,
    `\\b(?:we|us|you|both)\\b.*\\btogether\\b.*\\b${GO}\\b`, `\\b(?:we|us|you|both)\\b.*\\b${GO}\\b.*\\btogether\\b`, `^(?:please )?(?:${GO} )*(?:have ${MEAL} )?together$`,
    `\\bkeep (?:me|us) company\\b`, `\\bkeep you company\\b`, `\\b(?:love|like|enjoy|want|need|appreciate|have|glad of|pleasure of|me with|us with) your company\\b`,
    `\\b(?:i|we|me|us)(?: \\w+){0,3} (?:invite|inviting) you\\b`, `\\byou(?: is)?(?: \\w+)? invited\\b`, `\\bbe (?:my|our) (?:guest|date|companion|company|plus one)\\b`, `\\b(?:come|go|in|inside|you) as (?:my|our) (?:guest|date|companion|plus one)\\b`,
    `\\b(?:bring|take|have|get) you (?:along|with (?:me|us)|${IN})\\b`,
    `\\byou (?:both |really |too |also )*(?:should|could|must|ought to|deserve to)(?: really| also| just| finally| both| too)* (?:come|go|walk|step|sit|be) ${IN}\\b`,
    `\\b(?:would|do|will) you(?: ever| really| not)? (?:like|love|care|want|wish) to (?:come|go|walk|step|be|sit) ${IN}\\b`, `\\bwhy (?:do|would) you (?:come|go|walk|step) (?:too|along|as well|${IN})\\b`,
    `\\byou(?: \\w+){0,4} (?:come|go)(?: ${IN})? (?:too|as well|also|along)(?: then| tonight| please)?$`, `^(?:please |do )*come(?: ${IN})? (?:too|along|as well)$`,
    `\\b(?:shall|should|how about|what if|suppose|why do) (?:we|us)(?: both| all| just)* (?:go|walk|step) ${IN}\\b`, `\\bwe(?: both| two)* (?:should|could)(?: both| just)* (?:go|walk|step) ${IN}\\b`, `\\bshall we(?: both| just)* (?:eat|dine|sup|enter|have ${MEAL})\\b`, `\\b(?:both|two) of us\\b.*\\b${GO}\\b`, `\\bwe\\b.*\\bboth (?:go|eat|dine|come) ${IN}\\b`,
    `\\b(?:seat|place|chair|room) for you(?: \\w+){0,2} (?:inside|in there|table|beside me|next to me)\\b`, `^take my arm\\b`, `^after you$`, `^so (?:that )?you (?:can|could|would|will)(?: finally| also)? (?:see|go|come|eat|taste|be|sit)\\b`,
  ].map((p) => new RegExp(p));
  // These have a "not" of their own.
  const SURE = [new RegExp(`\\b(?:not|never|refuse)\\b.*\\b${GO}(?: \\w+){0,3} without you\\b`), /^not without you$/, /\bbecause you (?:have |had )?(?:never|not)(?: ever| yet| once)* (?:been|seen|gone|eaten|had supper)\b/];
  const NOT = /\b(?:not|never|no|nobody|than|refuse|refusing|hate|dare|stop|why would i|as if|think i would|without)\b/, TAKEN_BACK = /^(?:no|never|not|absolutely not|no way|not really|(?:i is )?(?:just |only )?(?:joking|kidding))$/;
  function invites(text) {
    let found = false, refused = false;
    const whole = mend(plainText(text));
    if (/^(?:just )?you and (?:me|i) (?:both |together )?(?:at |for |to |in to |have )?(?:supper|dinner|inside|in there|tonight)\b/.test(whole)) return "invite";
    for (const part of text.split(/[.,;:!?\n]+|\bbut\b/i)) {
      const c = mend(plainText(part)).replace(/\b(why )?(do|would|will|can|could|should) not (you|we)\b(?! dare)/g, "$1$2 $3").replace(/ or not$/, "");
      if (!c) continue;
      if (found && TAKEN_BACK.test(c)) { found = false; refused = true; continue; }
      if (/\b(?:does|goes)\b|\b(?:this|that|it|these|those) (?:go|come)\b/.test(c)) continue; // things go with things
      if (PEOPLE.test(c) && (!/\byou\b/.test(c.replace(/\b(?:with|beside) you\b/g, "")) || /\b(?:let|allow|permit|admit)\b/.test(c)) && !/\bbe (?:my|our) guest\b/.test(c)) continue;
      if (SURE.some((p) => p.test(c))) { found = true; continue; }
      const m = INVITES.map((p) => p.exec(c)).find(Boolean); if (!m) continue;
      if (NOT.test(c.slice(0, m.index + m[0].length))) refused = true; else found = true;
    }
    return found ? "invite" : refused ? "uninvite" : null;
  }

  // Subjects, and the words that must all be there. The most telling match wins; the first one wins a draw.
  const SUBJECTS = String.raw`sorry: sorry
leave: go away|you away|get lost
list: guest|/\bi (is |was |have been )?(invited|expected)|invited (me|us)\b|guest list|on the list|\ban? (invitation|booking|reservation)|my (invitation|booking|reservation)|booked/
inside: you inside|what inside|who inside|inside like|/what is in (there|the room)|on the inside|like in there|\b(have|had|did|do|was|were|is|can|could) you (ever |never |not |really |yet |once )*(been|go|gone|get|got|look|looked|peek|peeked|see|seen) .*\b(in|inside|there|it|room|through|behind)\b|you have (never|not) (ever )?(been|seen|gone)|\bsee (it|the room|inside|in there)( then| too| yourself| for yourself)?$|what (it|the room|supper) (is|look|looks) like/
appetite: /\b(is|was) you (ever |not |never |also )*(hungry|peckish|starving)|you (ever |never )?(like |want |prefer )?(to )?(eat|ate|eaten|taste|tasted)\b|\byou (ever )?(like|want|fancy|care for|love|prefer) (to have |to |a |some |any |the )*(supper|dinner|soup|cheese|food|pudding|bread|sandwich|cake|biscuit)|you (want|like|have|having) for (supper|dinner)/
nothungry: /\bnot (\w+ )?(hungry|peckish|starving)|\bi (do |would )?not (want|need|like) (any |the |your |to eat|to have )*(supper|dinner|food|soup)|already (eaten|ate)/
need: what need|what i need|how get in|how i in|how open|what want|what i do|need|how enter|how through|what you let|how supper|rule|/what (do|must|should) i do|what now|now what|how (do|does|can|could|would|might|may|should|will) (i|we|one|anybody|anyone) .*\b(in|inside|past|through|supper)( there)?$/
name: what name|who you|you name|who is that|/^((hello|sorry|evening|morning|afternoon|and|but) )*who is you/
others: who other|who here|other|tansy barnaby
robot: robot|you real|you robot
howmany: how word|what word|word|/what (do|can) you (know|understand|say)|what can you do|what (can|should|do) i (say|ask|talk)/
how: how life|/how (do|is) you( do| feel| feeling| today| tonight| doing| keeping)*$|how (is|was|has) (your|the|you) (day|evening|night|week|shift)|how is (it|things|life)/
old: how old|old|/how (long|many years) (have|has|is|did) you/
job: job|/what do you do|what you do|what is you doing/
made: made|who made|/where (do|did|is) you (come )?from/
whynot: why not|why no|why
hungry: hungry|i hungry
menu: menu|what supper|what menu|what is supper
open: open door|open|let through|let i through|enter|in door|let i|get supper|i want supper|/\blet (\w+ ){1,5}?(come |go )?(in|inside|through|past)\b|\b(i|we|me|us|must|please|may|can|to) (\w+ ){0,4}(come|go|get|be|walk|step|slip|pop|see|look) (right |straight |back )?(in|inside|through|past)\b|^(come|go) in$|\bi want in\b/
door: door|door what|tell door
collar: collar|lost collar|have collar|i have collar|need collar|where collar|give collar
chit: chit|need chit|where chit|give chit|have chit
reason: reason|what reason|give reason
lost: lost|i lost
sing: sing|you sing
joke: joke|tell joke
love: love|i love you
manager: manager
force: force
money: money
stubborn: stubborn|you stubborn
stupid: stupid|shut|insult|/\byou is the last (person|one|thing)\b|\bnot (\w+ ){0,2}(nice|kind|good|helpful|clever|polite|funny|friendly|charming)\b|\b(not|nobody|no one) (really |even |would )?(like|likes|love|loves|trust|trusts|care for|want|wants) (to \w+ with )?(you|this|it|that)$/
liar: liar|not real
moustache: moustache|nice moustache|like moustache
keyhole: keyhole
hand: hand|stop hand|finger
nice: nice|/\bi (really |do |quite |rather )*(like|admire) you\b/
lonely: lonely|you lonely|friend|you friend
sad: sad|you sad|you happy|happy|you like job|like job|you bored|bored|you tired|tired|you feel|feel|you look tired
sleep: sleep|you sleep
mother: mother
going: going|where going|where ship go|when get|where together go|where you go
captain: captain
founder: founder|who founder|what founder|see founder
ship: ship|what ship|tell ship
where: where i|where is that|where
time: time|what time|when supper|when|when open
star: star
weather: weather
light: light
chair: chair|open chair
music: music|like music
sweet: sweet
spoon: spoon
key: key
napkin: napkin
ticket: ticket|class
tansy: tansy|who tansy|tell tansy|where tansy
barnaby: barnaby|who barnaby|tell barnaby|where barnaby
pomfret: pomfret|who pomfret|tell pomfret|think pomfret
polish: polish
history: history|tell history
secret: secret|tell secret
life: life|what life
lever: lever
magic: magic
dog: dog
size: size
wait: wait|how long wait|/(too|so) long|for (hours|ages|an hour)|how long (do|will|must|until|till|is this)/
hurry: hurry
help: help|give help|/not (know|understand|get it)|confused|lost me/
again: again|say again|/^what$|what did you say|come again/
colour: colour|blue|red
supper: supper
please: please
thanks: thanks
hello: hello|hello pomfret|hello tansy|hello barnaby|/^(hello|morning|evening|afternoon)( there| to you| my| dear| good| old| man| sir| friend| fellow| pomfret| again)*$/
bye: bye|/see you (later|soon|tomorrow)/
no: no
yes: yes
think: think|favourite|you like
number: number
test: test
stop: stop`.split("\n").map((l) => {
    // A set of words, in any order; or, between slashes, a turn of phrase.
    const at = l.indexOf(": "), [sets, phrase] = l.slice(at + 2).split("/");
    return { id: l.slice(0, at), phrase: phrase && new RegExp(phrase), sets: sets.split("|").filter(Boolean).map((s) => s.split(" ")) };
  });

  // Courtesies give way to whatever comes with them; praise and insults only to a subject of their own.
  const WEIGHT = { hello: .3, please: .3, yes: .3, no: .3, sorry: .8, nice: .9, stupid: .95, pomfret: .9, need: .9, rule: .9, stop: .5, insult: 1.5 };

  function read(text) {
    const flat = mend(plainText(text)), words = flat ? flat.split(" ") : [], got = new Set(), strange = [];
    for (const w of words) { const k = stem(w); if (k) got.add(k); else if (k === null && !/^\d+$/.test(w)) strange.push(w); }
    if (/\d/.test(flat)) got.add("number");
    const not = got.has("not") || got.has("no");
    if (got.has("sorry")) { got.delete("stupid"); got.delete("force"); }
    if (not) { got.delete("nice"); got.delete("stupid"); }
    if (got.has("stupid") && /\byou (?:is|have)\b|\bis you\b/.test(flat)) got.add("insult");
    let best = null, top = 0;
    for (const s of SUBJECTS) {
      if (s.phrase?.test(flat) && top < 2) { top = 2; best = s.id; }
      for (const set of s.sets) {
      if (!set.every((w) => got.has(w))) continue;
      const score = set.reduce((n, w) => n + (LIGHT.has(w) ? .45 : WEIGHT[w] ?? 1), 0) + set.length * .01;
      if (score > top) { top = score; best = s.id; }
      }
    }
    const name = /(?:my name is|call me|name is) ([a-z]{2,14})$|^i is called ([a-z]{2,14})/.exec(flat);
    return { flat, words, got, strange, subject: name && !["not", "what"].includes(name[1]) ? "myname" : invites(text) || best, name: name && (name[1] || name[2]), not, share: words.length ? 1 - strange.length / words.length : 1 };
  }
  return { read, subjects: ["invite", "uninvite", ...SUBJECTS.map((s) => s.id)], count: Object.keys(SAME).length };
})();
if (typeof module !== "undefined") module.exports = TALK;
