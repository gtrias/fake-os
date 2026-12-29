/* Who talks, what is asked, and the rules of the walk. No drawing and no page here. */
const STORY = (() => {
  const { clamp } = KIT;
  const HOUSE = 140, FORD = 250; /* where the machine stops, in metres */
  const RING = 15; /* seconds to answer: provisional, the frames do not show the end of the ring */
  const HABITS = ["ASK THE DRIVER FIRST", "BRING EVERYBODY HOME", ": ELNA ROURE, WEIR HOUSE", "NOT LEARNT YET"];

  /* The link, second by second. Measured: black 0.75, lamps 2.25, rain 3.25 to 5.75, flash 2, image 2.5. The pauses for talk are shorter here. */
  const LINK = { line1: .75, lamps: 2.25, rain: 3.25, flash: 5.75, dark: 7.75, again: 8.75, line2: 12.5, longer: 16, line3: 20, end: 22.5 };
  const LINK_TALK = [
    [LINK.line1, "Habit one. Ask the driver first."], [LINK.rain, "Now I look for your feet. Do not move them."], [LINK.again, "Found them. Good morning, driver. I am Bastaix. I carry things."],
    [LINK.line2, "Habit two. Bring everybody home."], [LINK.longer, "Today everybody is one person: Elna Roure, who minds the weir."], [LINK.line3, "Habit three is empty. We have to learn that one on the way."]
  ];

  /* First the words of the machine, then two answers. The first one is what it does if you say nothing. */
  const ASK = {
    fear: { say: "Nineteen years I have walked this valley, and you have not walked it once. Are you afraid?", answers: [["talk", "A little. Keep talking to me."], ["quiet", "No. Quiet, and quickly."]], reply: { talk: "Then I will call every gust before it comes.", quiet: "Good. Quiet, and quickly. Watch the arrow at your feet." }, silent: "No answer. I will talk, in case." },
    road: { say: "The road goes under water here. The dyke beside it is dry, but all the wind is up there.", answers: [["dyke", "Take the dyke."], ["water", "Take the road, through the water."]], reply: { dyke: "Up we go. Lean when I lean.", water: "Slowly, then. I cannot see my feet." }, silent: "No answer. I keep my feet dry." },
    door: { say: "There she is, on the roof. She will not step onto a hand she does not know.", answers: [["face", "Open the hatch. Let her see a face."], ["take", "Take her now. The water is rising."]], reply: { face: "Opening. Wave at her.", take: "I have her. She is shouting at me." }, silent: "No answer. I open the hatch, and she can look at you." },
    drop: { say: "She asks me whether I have ever dropped anybody. What do I say?", answers: [["truth", "The truth."], ["hold", "Say that you are holding on."]], reply: { truth: "Once, nineteen years ago, a man from the mill. I told her. She took my thumb.", hold: "I said it. She is holding on too." }, silent: "No answer. I told her the truth." },
    last: { say: "A tree. My left leg is under it. The bank is just there, and the hatch still opens. What now?", answers: [["back", "We go, and I come back for you."], ["step", "One more step, together."]], reply: { back: "I heard that. I will keep the lamp on. Pull the handle, three times.", step: "One more step, together. That was the step. Now pull the handle, three times." }, silent: "Say nothing, then. Pull the handle, three times. I will keep the lamp on." }
  };
  const AT = { road: 52, drop: 178 }; /* metres */

  const habit = (a, silent) => {
    if (silent >= 4) return "LISTEN TO THOSE WHO SAY LITTLE";
    const first = a.drop === "hold" ? a.door === "take" ? "HOLD ON FIRST, TALK LATER" : "SHOW A FACE, THEN HOLD ON" : a.door === "take" ? "TELL THE TRUTH ON THE WAY" : "OPEN THE DOOR, TELL THE TRUTH";
    return `${first}. ${a.last === "step" ? "ONE MORE STEP" : "COME BACK"}`;
  };
  const ending = (S) => {
    const a = S.answers, out = ["Elna Roure is dry and has soup in front of her."];
    out.push(a.last === "step" ? "The last step took you to the stones, so nobody had to swim." : "You went back at noon with a winch and eleven neighbours.");
    out.push(S.hull === 5 && !S.falls ? "Bastaix stood up without a scratch above the knee." : S.hull >= 4 ? "Bastaix stood up with a few new scratches." : `Bastaix stood up. ${["", "Four", "Three", "Two", "One"][S.hull]} of its five plates ${S.hull === 4 ? "is" : "are"} at the smith.`);
    return out.join(" ");
  };

  const fresh = (seed = 7) => ({ phase: "open", t: 0, clock: 0, at: 0, walking: false, tilt: 0, lean: 0, push: 0, cover: 1, hull: 5, falls: 0, hurt: 0, gust: null, calm: 5, answers: {}, silent: 0, ask: null, told: [], rider: false, broken: false, pulls: 0, random: KIT.random(seed), sub: "", subFor: 0 });
  const limit = (S) => S.rider && S.answers.door === "take" ? .82 : 1; /* she did not choose to come: the hand has to be steadier */
  const speed = (S) => (S.answers.fear === "quiet" ? 6 : 5) * (onWater(S) ? .75 : 1) * (S.rider ? .9 : 1);
  const onWater = (S) => S.answers.road === "water" && S.at > AT.road && S.at < HOUSE - 8;
  const onDyke = (S) => S.answers.road === "dyke" && S.at > AT.road && S.at < HOUSE - 8;
  const wind = (g) => { if (!g) return 0; const t = g.t - g.warn; return t < 0 ? 0 : g.dir * g.power * clamp(t) * clamp(4.2 - t); };

  /* One moment of the walk. Gives back what happened: "gust", "fall", "road", "house", "drop", "ford" or nothing. */
  const walk = (S, dt) => {
    const lean = clamp(S.lean + (S.push > 0 ? S.pushTo : 0), -1, 1), w = wind(S.gust); S.push = Math.max(0, S.push - dt); let event;
    if (S.gust) { S.gust.t += dt; if (S.gust.t > S.gust.warn + 4.2) { S.gust = null; S.calm = (onDyke(S) ? 3 : onWater(S) ? 6 : 4.5) + S.random() * 2; } }
    if (S.walking) {
      S.at += speed(S) * dt; S.tilt += (w * .5 + lean * .62 - S.tilt * .22) * dt; S.cover = clamp(S.cover + .02 * dt);
      if (!S.gust && (S.calm -= dt) <= 0) { S.gust = { t: 0, dir: S.random() > .5 ? 1 : -1, power: onDyke(S) ? 1.2 : onWater(S) ? .8 : 1, warn: S.answers.fear === "quiet" ? .8 : 2 }; event = "gust"; }
    } else { S.tilt += (w * .1 + lean * .3 - S.tilt * 1.8) * dt; S.cover = clamp(S.cover + .12 * dt); }
    S.hurt = Math.max(0, S.hurt - dt);
    if (Math.abs(S.tilt) >= limit(S)) { S.falls++; if (S.cover >= .5) S.cover -= .5; else S.hull = Math.max(1, S.hull - 1); S.tilt = Math.sign(S.tilt) * .3; S.walking = false; S.hurt = .9; S.gust = null; S.calm = 4; return "fall"; }
    for (const [name, at] of [["road", AT.road], ["house", HOUSE], ["drop", AT.drop], ["ford", FORD]]) if (S.at >= at && !S.told.includes(name)) { S.told.push(name); S.walking = false; S.gust = null; S.calm = 3; return name; }
    return event;
  };
  return { HOUSE, FORD, AT, RING, HABITS, LINK, LINK_TALK, ASK, habit, ending, fresh, walk, wind, limit, onWater, onDyke };
})();
