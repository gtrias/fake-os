"use strict";
/* The talker. It looks for words it knows, picks the subject with the best match and answers with a line of its own.
   It has no other tricks, and it says so when it does not understand. No page needed: test.js runs it in Node. */
const TALK = (() => {
  // Each line: the word used in the subjects below, and the words that count as the same.
  const SAME = {};
  `door: doors gate entrance doorway
supper: dinner food eat eating meal dine dining feast lunch breakfast snack
hungry: starving starved famished peckish hunger
hello: hi hey greetings morning evening afternoon howdy hiya
bye: goodbye farewell later cheerio
thanks: thank cheers ta grateful
sorry: apologise apologize apologies apology pardon forgive
please: pretty
yes: yeah yep yup sure ok okay certainly indeed absolutely aye
no: nope nah never
not: cannot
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
stupid: idiot useless dumb moron fool silly hate ugly rubbish horrible awful terrible worst pathetic rude annoying tin bucket scrap damn hell bloody crap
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
need: require requirements must rules rule conditions necessary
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
number: one two three four five six seven eight nine ten
room: hall saloon parlour
finger: fingers
here:`.split("\n").forEach((l) => { const [w, r = ""] = l.split(":"); for (const a of [w, ...r.trim().split(/\s+/)]) if (a && !(a in SAME)) SAME[a] = w; });
  const PLAIN = new Set("a an the of to and or but so if on at for from by as with there here then than some any all very really just too also more much many about up down out over now today tonight oh ah um er well right mr mrs ms sir madam dear his her him he she they them their its one".split(" "));
  const LIGHT = new Set("i you is in go get do can would have what who why how when where like want let that say not no yes it know think see first give been ever".split(" "));

  const plainText = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'")
    .replace(/\bcan't\b/g, "can not").replace(/\bwon't\b/g, "will not").replace(/n't\b/g, " not").replace(/\blet's\b/g, "we go").replace(/'(?:m|re|s)\b/g, " is").replace(/'(?:ll|d)\b/g, " would").replace(/'ve\b/g, " have").replace(/\bo'clock\b/g, "oclock")
    .replace(/\bbecome\b|\bcos\b|\bcoz\b/g, "because").replace(/\bother side\b/g, "inside").replace(/[^a-z0-9]+/g, " ").trim();
  // One slip of the finger is forgiven in a word of five letters or more.
  const near = (a, b) => {
    if (a[0] !== b[0] || Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  };
  const LONG = Object.keys(SAME).filter((w) => w.length >= 5);
  const known = (w) => {
    if (Object.hasOwn(SAME, w)) return SAME[w];
    for (const end of ["s", "es", "ed", "ing", "ly", "d"]) if (w.endsWith(end) && w.length > end.length + 2) { const b = w.slice(0, -end.length); if (Object.hasOwn(SAME, b)) return SAME[b]; if (Object.hasOwn(SAME, `${b}e`)) return SAME[`${b}e`]; }
    if (PLAIN.has(w)) return "";
    if (w.length >= 5) { const n = LONG.find((k) => near(w, k)); if (n) return SAME[n]; }
    return null;
  };

  // Subjects, and the words that must all be there. The most telling match wins; the first one wins a draw.
  const SUBJECTS = String.raw`sorry: sorry
leave: go away|you away|get lost
invite: come together|come with|supper with i|go with i|chair with i|go together|you like come|you like go|you like see|you like in|you like supper|you like inside|you want see|you want go|you want in|you want inside|you want supper|you want come|you go with|you go in|you go first|you first|i tell you|i show you|bring you|guest|supper together|in together|inside together|you come|you hungry|/\bso (that )?you\b|\bfor you$|because you .*(never|not|see|seen|deserve|inside)|after you|(we|both) (can|could|should|will|would)? ?(both )?(go|eat|come)|keep (me|you) company/
inside: you inside|you ever in|you ever see|you ever go|you ever been|you been in|you see supper|what inside|inside like|you see room|you see that|you see in|who inside|/what is in (there|the room)|on the inside|like in there/
need: what need|what i need|how get in|how i in|how open|what want|you want|what i do|need|how enter|how through|what you let|how supper|/what (do|must|should) i do|what now|now what/
name: what name|who you|you name|who is that
others: who other|who here|other|tansy barnaby
robot: robot|you real|you robot
howmany: how word|what word|word|/what (do|can) you (know|understand|say)|what can you do|what (can|should|do) i (say|ask|talk)/
how: how life|/how (are|do) you( do| feel| today| doing)?$|how is (it|things|life)|how are you/
old: how old|old|how long|long
job: job|/what do you do|what you do|what are you doing/
made: made|who made
whynot: why not|why no|why|what that not
hungry: hungry|i hungry
menu: menu|what supper|what menu|what is supper
open: open door|open|let i in|let in|let through|let i through|enter|go in|in door|i in|i inside|i see in|let i|get supper|want supper|i want in|i want supper|have supper|i want see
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
stupid: stupid|you stupid|shut
liar: liar|not real
moustache: moustache|nice moustache|like moustache
keyhole: keyhole
hand: hand|stop hand|finger
nice: nice|you nice|i like you
lonely: lonely|you lonely|friend|you friend
sad: sad|you sad|you happy|happy|you like job|like job|you bored|bored|you tired|tired|you feel|feel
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
wait: wait|how long wait
hurry: hurry
help: help|give help|/not (know|understand|get it)|confused|lost me/
again: again|say again|/^what$|what did you say|come again/
colour: colour|blue|red
supper: supper
please: please
thanks: thanks
hello: hello
bye: bye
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

  function read(text) {
    const flat = plainText(text), words = flat ? flat.split(" ") : [], got = new Set(), strange = [];
    for (const w of words) { const k = known(w); if (k) got.add(k); else if (k === null && !/^\d+$/.test(w)) strange.push(w); }
    if (/\d/.test(flat)) got.add("number");
    let best = null, top = 0;
    for (const s of SUBJECTS) {
      if (s.phrase?.test(flat) && top < 2) { top = 2; best = s.id; }
      for (const set of s.sets) {
      if (!set.every((w) => got.has(w))) continue;
      const score = set.reduce((n, w) => n + (LIGHT.has(w) ? .45 : 1), 0) + set.length * .01;
      if (score > top) { top = score; best = s.id; }
      }
    }
    const name = /(?:my name is|call me|name is) ([a-z]{2,14})$|^i is called ([a-z]{2,14})/.exec(flat);
    return { flat, words, got, strange, subject: name && !["not", "what"].includes(name[1]) ? "myname" : best, name: name && (name[1] || name[2]), not: got.has("not") || got.has("no"), share: words.length ? 1 - strange.length / words.length : 1 };
  }
  return { read, count: Object.keys(SAME).length };
})();
if (typeof module !== "undefined") module.exports = TALK;
