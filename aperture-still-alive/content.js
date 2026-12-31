"use strict";
/* Everything the terminal shows. All of it was written and drawn for this
   tribute: the letter, the names, the boats and the drawings. No text, name
   or drawing of the game is used. */

/* Pages of the left panel. Each row: [second it starts, text, drawing that
   appears with it]; 0 is an empty row. A page wipes the one before. */
const PAGES = [
  { start: 1.0, rows: [
    [1.0, "Station Log, Sheet 4417:"],
    [3.8, "Handover of the Lamp"],
    0,
    0,
    [7.5, "You have hung up your coat."],
    [11.0, "I have noted the hour:"],
    [14.2, "TEN PAST FIVE."],
    [17.0, "There is rust on the rail,"],
    [20.4, "there is fog on the bay."],
    [24.0, "Ostrel Lamp & Signal", "lighthouse"],
    [27.0, "Somebody lights it"],
    [29.6, "so nobody drowns."],
    [32.6, "It is a good arrangement."],
    [36.2, "The moths have concerns.", "moth"],
    0,
    [39.4, "I have oil for a year,", "lighthouse"],
    [42.5, "I have bread for a week."],
    [46.1, "The kettle still sings", "kettle"],
    [48.9, "if you ask it to speak."],
    [51.8, "And the light goes around.", "lighthouse"],
  ] },
  { start: 55.0, rows: [
    [55.0, "Station Log, Sheet 4418:"],
    [57.7, "Personal Effects, Uncollected"],
    0,
    [61.2, "Attention <<Keeper No. 31>>:"],
    0,
    [65.0, "I went through your drawers."],
    [68.2, "I was tidy, I swear."],
    [70.7, "Here is your umbrella.", "umbrella"],
    [73.3, "It has met the wind."],
    [75.8, "Here is the spare key", "key"],
    [78.4, "to a door we took out."],
    [82.2, "Here is the herring", "fish"],
    [84.6, "you were saving for Sunday."],
    [88.0, "And a moon, second hand,", "moon"],
    [90.8, "with the far side worn down."],
    0,
    [94.6, "I would post you the lot,"],
    [98.1, "but the postman is scared"],
    [101.0, "of the stairs, and of me.", "lighthouse"],
    [104.4, "(Mostly the stairs.)"],
  ] },
  { start: 107.5, rows: [
    [107.5, "Station Log, Sheet 4419:"],
    [110.2, "Weather, and Other Opinions"],
    0,
    [113.6, "Since you asked:"],
    0,
    [116.4, "Take the road by the pines."],
    [119.5, "It is dull, but it is dry."],
    [122.6, "You should learn to play chess"],
    [126.0, "with a man who can lose."],
    [128.7, "The sea will be rude", "boat"],
    [131.2, "to whoever comes next."],
    [134.4, "I HAVE TOLD IT TO WAIT."],
    [138.4, "The cat has your chair.", "cat"],
    [141.0, "She is running things now."],
    [144.2, "She is better at forms."],
    [147.2, "The moths send regards.", "moth"],
    [150.4, "The kettle is cold.", "kettle"],
    [153.4, "And the light goes around.", "lighthouse"],
  ] },
  { start: 158.5, rows: [
    0,
    0,
    0,
    [158.9, "N.B. The bulb was not your fault."],
    [162.8, "N.B. It was partly your fault."],
    0,
    [166.6, "LAST ENTRY:"],
    [168.6, "Wave when you pass the cape."],
    [172.0, "I will wave back."],
    [174.4, "I only have the one gesture."],
  ] },
  { start: 179.5, rows: [
  ] },
];

/* Lines of the right panel, one per CREDIT_STEP seconds. */
const CREDITS = `>SHOW KEEPERS


Odalys Abernoll
Wim Achterhook
Petra Addlewick
Ignace Alderquist
Tove Anchorsby
Marisol Balcany
Hobart Bannerwell
Ludmila Barrowmere
Quill Beaconsop
Aurelio Bitterwick
Hanneke Blauwater
Corwin Brackenshaw
Ottoline Brineford
Casimir Bulbeck
Delphine Candlish
Rufus Chandlery
Saskia Cinderholt
Anselm Coldwharf
Mirela Cormorandi
Tobias Crankshaft
Ingrid Davitsen
Fergus Dimmerell
Noor Drizzleby
Evander Duskin
Clementina Ebbtide
Basil Emberlow
Yara Fathomley
Lucan Fennimast
Gudrun Flickersen
Horatio Foghill
Imelda Forecastle
Piet Gaslicht
Rosalba Glimmeri
Emrys Glowen
Sunniva Gullfoss
Aldous Halyard
Beatrix Harborough-Pym
Domenic Headland
Freya Highwater
Osric Inglenook
Vesna Jettisova
Magnus Keelhaven
Perpetua Kerosine
Joaquim Lampreia
Winnifred Lanternby
Ezra Leeward
Sidonie Lightbody-Orr
Klaus Logbuch
Nerys Lowtide
Amadou Mainspring
Philippa Marlinspike
Ulf Mistral
Tabitha Moorings
Cosmo Nightingall
Agneta Northcape
Barnaby Oarlock
Leocadia Oilskin
Stellan Paraffin
Dorothea Pharoway
Elias Pilotfish
Zora Quayside
Montague Reefknot
Annika Ropewalk
Silvestre Rosewind
Hedda Saltmarsh
Ambrose Semaphore
Lioba Shipley-Bell
Thaddeus Sou'wester
Ragnhild Spindrift
Emil Staircase
Cordula Stormglass
Jasper Tallowmere
Wilhelmina Tidewater
Oswin Trimwick
Fenna Undertow
Rafe Vantage
Isaura Ventisca
Bertil Wavecrest
Maud Weathervane
Cyprian Whistlebuoy
Henrike Wickstrom-Lund
Zeno Yardarm
Alma Zephyrine



'Handover of the Lamp' by:
GLOWWORM



Voices:
The foghorn - itself
The wind - EVERYONE ELSE



Boats brought home:
Patient Margaret
Second Opinion
The Other Dolphin
Mostly Dry
Herring Aid
Tuesday
Grandmother's Vote
Unsinkable VII
Lesser Evil
Slow Reply
The Loan
Buttered Side Up
Aunt Fathom
Probably North
Good Enough
Seventh Attempt
Moss
A Quiet Word
Borrowed Anchor
The Long Lunch
Small Print
Not That Island
Polite Cough
Wet Paint
Marzipan
Ask Again Later
The Understudy
Little Regret
Compass Optional
Half a Sandwich
Yes, Dear
Overdue
Second Kettle
Loud Penguin
The Apology
Beige Lightning
Nearly There
The Third Oar
Plain Jane II
What Fog
Tea at Four
Cheerful Rust
A Fair Point
No Relation
Home by Supper



Boats brought home twice:
Seventh Attempt



Lamps, in order of failure:
Number 1
Number 2
Number 4
Number 3 (dropped)
Number 5
Number 6 (moths)
Number 7
Number 8 (more moths)



Moths:
Too many to list



Stairs:
Two hundred and eleven



Stairs counted by:
GLOWWORM
The cat (disputed)



Songs the foghorn knows:
One



Fog:
Every other morning



Directions given by:
A puffin



Kettle by:
Keeper 31



Weather:
Supplied locally



Proofread by:
The cat



Special thanks to:
The postman
The other postman
Whoever left the biscuits






THE LAMP IS YOURS NOW.
PLEASE MIND
THE TOP STEP!!






`.split("\n");

/* Drawings, 40 x 20 characters like the ones of the game. */
const ART = {
  lighthouse: String.raw`                   ;;
.,                 =+                 ,.
:==-;:,.         ,X##X,         .,:;-==:
-X$$%//+=-;:,.  .+XXXX+.   ,:;-=+//%$$X-
://%%$$$XX$$$$%+ :MMMM: +%$$$$XX$$$%%%/:
,;;;;::::::::::: :MMMM: ::::::::::::;;;,
                XXXXXXXX
                 H@@@@H
                ,######,
                ;X$/=-:
                :   ,;-;
                %H@####X
                @##MX$/=
               ,:.
               :;-+%$H@#=
               %########%
               H########H
              ,H@@MMMM@@H,
,;;;:.    .-/$$$$$$$$$$$$$$/-,:;;;,
,   ,;;;;+$$$$$$$$$$$$$$$$$$$$-   :;;;;:`,
  moth: String.raw`
  ::::,       :-        -:       ,::::
 =######M$=,   :/,    ,/:   ,=$M######=
 /##########H=  ./,  ,/.  =H##########/
 +####@-,,:X##M= .%..%. =M##X:,,-@####+
 ,####% H#::####H,:++:,H####::#H %####,
  =####+,,;H######-//-######H;,,+####=
   =##############@HH@##############=
    :X############X##X############X:
      ;$##########$##$##########$;
         :-=+%$XX$=##=$XX$%+=-:
          ,=%$$$$$+##+$$$$$%=,
        ,/$$$$$$$$+##+$$$$$$$$/,
        +$$$$$$$$$-@@-$$$$$$$$$+
        =$$$$$$$$/ HX /$$$$$$$$=
        :$$$$$$$%. -- .%$$$$$$$:
         +$$$$$/.      ./$$$$$+
          -$$$-          -$$$-
            :              :
`,
  kettle: String.raw`
  ;  -,         .:;--;:.
  ;; -:      :%M#@MHHM@#M%:
  =:;-      /#M=,      ,=M#/
 =, +      +#$            $#+
.+  -,     @#.    ;+/;    .#@
 ;,       :#H    .H##H.    H#:
   :      :HH+$M########M$+HH:
 ,$MH=    =@################@=
  =MMMH=  M##################M
   ;HMMMH+####################:
    ,$MMMM@###################/
      +MMM@###################@
       ;H@#####################;
        =$$$$$$$$$$$$$$$$$$$$$$=
        =----------------------=
       :########################:
        +H@@@@@@@@@@@@@@@@@@@@H+
         ;--------------------;
         ,,,,,,,,,,,,,,,,,,,,,,`,
  umbrella: String.raw`                   ::
                   ==
           :=%XHM@X==X@MHX%=;
       .=X######H-%##%-H######X+.
     ,%########/=@####@=/########%,
    =#########/=########=/#########=
   +#########M:##########:M#########+
  -##########+%##########%+##########-
  @##########;H##########H;##########@
 -#HH@###HXH#;HMXX@##@XXMH;#HXH###@HH#-
 :.   :+,   .;:    MM    :;.   .+:   .:
                   HH
                   HH
                   HH
                   HH
                   HH
             ,,    MH
             @H   :#$
             :H@HM@$.
                ,,`,
  key: String.raw`




      .;-=-;-.
    +H########$,
 ,+@###@XXH#####-
 H###M;    ,%####::H+
:####:       H#########################
:####:       H#########################
 H###M;    ,%####::H+         ##H  H##:
 ,H####@XXH#####-             ##H  H##:
   +M#########$,              ##H  H##:
     :+%$$$/-.                HH$  H##:
                                   H##:



`,
  fish: String.raw`


                  ,-++/+;
                ;%$$$$$$;
           :=+/%XX$$$$$$.            .-
       ;/H#+@########@@M%-          =@+
    .+M####++#############@%,     -M##;
   +@@$M###M.##H+###+H##@$###%. :X####:
 :M##/ -####.M##=H##@-###;####@$######,
 H##########,M##%$###:###=M###########,
  +@#######@ ###-@##H+##@;####$-X#####;
   ./@#####%-##MX###%####@##M-   :X###+
      -$@##,H#############X-       :$#X
         :--XHM@##@MMHX/-.           ,/.
                 -$$$$%
                  .-+//.


`,
  moon: String.raw`                 ,;-==-;,
             -%H###M%-:
          :$#####%:
        ,$#####$,
       -######+
      +######+               %%
     ;######H              =H##H=
     M###HXM=                $$
    :###@/+/:                ..
    =#####M#;
    =#######/           ,+X;      ,+X:
    ,#######@,           :+       ,+X:
     X####M/++;
     ,@###H/++%:
      ;@###@M@##%,
       :H#########X=,           :=:
         +@########@$%$/+===+%X@$,
           =X######@$X#######M/,
             .-/XM######@H$=:
                    ,,.`,
  boat: String.raw`
                   =
                  /%
                 -#% :
                ;##% +$;
               ;###% +XX/.
              -####% +XXX$:
             /#####% +XXXXX-
           ,X######% +XXXXXX+
          -@#######% +XXXXXXX/
        ,$#########% +XXXXXXXX/
       +###########% +XXXXXXXXX+
      -++++++++++++; :----------,
  ,$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$$,
   /#//////////////////////////////@%
    +##############################/
     ,%@#########################X;
 ,::,   :;;=+=-;;;;;;=+=;;;;;;-=;,
--;;=+;::=/-;;++;:;=+-;-+=::;++;;-/-::;;
     .:;;,     ,;;;,     ,;;:.     :;;:`,
  cat: String.raw`
          ;,                ,;
          +#X;            ;X#+
          -###M+-+/%%/+-+M###-
          ,##################,
           #####@######@#####
           M###; +####+ ;###M
    ,;;;;, @###$=H####H=$###@ ,;;;;,
     ,::;: X#######$$#######X :;::,
    .,,    ,X##############X,    ,,.
             -############=
           .%##############%.
          :M################M:   -$$+
         ,@##################@,  .%H#H
         X####################$    .@#-
        :########@####@########:    H#+
        /########=H##H=########/   .@#-
        X########=H##H=########X ,=M#X
        H########=H##H=#########@##H=
        :;;;;;;;;,:;;:,;;;;;;;;--:`,
};

if (typeof module !== "undefined") module.exports = { PAGES, CREDITS, ART };
