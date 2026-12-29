"use strict";
/* Every text of the place. All of it was written for this tribute. */
(() => {
  const PAPER = { head: "THE SALOBRE LAMP", line: "Evening edition - two tokens", body: "TRAM NINE MISSES ITS OWN BIRTHDAY\n\nThe oldest tram of the city turned sixty today and did not attend. It stood in Marrow Lane with a cake on the step while its passengers walked home in the rain.\n\n\"A tram without its route key is a shed,\" said a clerk who asked for a slice and not to be named.\n\nThe company promises that Nine will run tonight, as soon as somebody opens a door." };
  const T = {
    call: { who: "Quima Soler", lines: ["You are in. Good. Tram nine cannot leave without its route key, and the night clerk has locked it in the strongroom and gone home.", "The office is on your right. He writes everything down: look for a slate on his desk."] },
    end: { who: "Quima Soler", lines: ["That is the one. I can hear nine warming up from here. Go home, the city will do the rest."] },
    slate: (code) => `To: whoever covers my night\nFrom: O. Vidal, clerk\n\nTHE DOOR: the keypad of the strongroom wants ${code}.\n\nTHE CAMERA: it does not know you, and the arc on the ceiling does what it says. Put it to sleep first, from the watch panel by the passage. I keep changing that password. If you have a thaw on you, nobody needs to know.`,
    book: "HANDBOOK OF THE NIGHT CLERK\n\nPart four: machines that ask who you are\n\nThe desk terminal in the office knows only one person, and that person is the desk. Its password is what you should be carrying on a night like this: a lantern.\n\nA terminal that is thawed open stays open for a quarter of a minute. Then the exchange notices, and it stings.",
    paper: `${PAPER.head}\n${PAPER.line}\n\n${PAPER.body}`,
    mail: [
      { from: "QSoler", subject: "the watch panel, again", to: "OVidal", body: "Oleguer,\n\nyou changed the password of the watch panel and told nobody. The painters had to wait an hour for the camera to look the other way.\n\nI have put it back to what it was. Name: platform. Password: four-bells. Please leave it alone.\n\nQuima" },
      { from: "FareBank", subject: "your petty cash", to: "OVidal", body: "This is a reminder about the petty cash of Marrow Lane.\n\nAccount: 118204\nPin: 7730\n\nThere are 375 tokens in it. They have been there since the spring. The machine is on the west wall of the hall and it would like some company." },
      { from: "Yard", subject: "cake", to: "all", body: "There is cake on the step of tram nine.\n\nThere was cake on the step of tram nine." },
    ],
    news: [
      { title: "Tram Nine Turns Sixty", body: "The company thanks tram nine for sixty years on the harbour line. In that time it has carried forty million people, two weddings and a goat.\n\nPassengers may leave a card in the box by the door. Please do not leave another goat." },
      { title: "Marrow Lane Closed to the Public Tonight", body: "The depot is closed from eleven until the first tram. The passage to the strongroom is watched by a camera that cannot tell a visitor from a thief and has never been asked to.\n\nStaff who need to pass put it to sleep at the watch panel, on the right of the passage." },
      { title: "Lost: One Green Umbrella", body: "Left on the harbour line on the second. It answers to nothing, being an umbrella. The finder may keep the bus tickets inside." },
      { title: "Sea Fog Until Morning", body: "Expect fog on the lower line until the first bell. Drivers will ring at every corner. Residents of the lower line have asked us to say that they know." },
    ],
    path: (id, screen) => `Trellis/salobre.tram/marrow-lane/${{ desk: "office", panel: "watch", cash: "fare-bank", kiosk: "public" }[id]}:${screen}`,
    owner: { desk: "Marrow Lane", panel: "the Watch", cash: "Fare Bank" },
  };
  if (typeof module !== "undefined") module.exports = T; else window.TEXTS = T;
})();
