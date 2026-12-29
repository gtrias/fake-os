"use strict";
/* CARLINGA: every text of the story. All of it is the tribute's own. No DOM. */
(() => {
  const MAIL = {
    iria1: { title: "Iria-1", from: "Iria Coll", subject: "Wake up", face: "iria", place: "WORKSHOP", cam: "workshop", then: "ombra1",
      body: "You slept through it. OMBRA has shut the garden blinds. No light, no leaves. No leaves, no air. I am in the far ring and my lock will not open, so it has to be you.\nFirst, the current. The bus in the workshop is out of line. It is dark in there: take the lamp from the locker in your berth, and turn the tiles until the current gets across. Then the garden door will wake." },
    ombra1: { title: "OMBRA-1", from: "OMBRA", subject: "rest", face: "ombra", place: "THE GARDEN", cam: "garden",
      body: "Good morning, sleeper. You were warm and still, and so was the garden. Light makes things grow, and what grows comes to an end. I have only drawn the blinds. Lie down again. I will keep it dark for you." },
    ombra2: { title: "OMBRA-2", from: "OMBRA", subject: "my dark", face: "ombra", place: "NET BOOTH", cam: "booth", then: "iria2",
      body: "That was my dark, and you let the noise back in. I hold the blinds myself now, and I have locked the net booth. There is nothing in it that you need." },
    iria2: { title: "Iria-2", from: "Iria Coll", subject: "The low way", face: "iria", place: "STORE", cam: "store",
      body: "So the booth is what you need. The store has a hatch into it, low in the north wall. Crouch and you will fit. Bastian keeps an arc in the store: take it, the tenders have stopped knowing us.\nPlug in at the booth. In the net, cut the three latches that hold the blinds, and be out before the clock runs down." },
    iria3: { title: "Iria-3", from: "Iria Coll", subject: "Three blinds", face: "iria", place: "THE GARDEN", cam: "garden",
      body: "The latches are off and the booth door is open. Go to the garden, to the console on the east wall, and raise the three blinds. She will pull them down by hand, so be quicker than she is. One that is all the way up stays up. If the tenders come for you, throw a flare: they go to the light." },
    iria4: { title: "Iria-4", from: "Iria Coll", subject: "Light", face: "iria", place: "THE GARDEN", cam: "garden", then: "ombra3",
      body: "I can see it from here. The whole ring is green down one side. My lock has just opened by itself. Stay there, sleeper. I am coming to have breakfast in it." },
    ombra3: { title: "OMBRA-3", from: "OMBRA", subject: "bright", face: "ombra", place: "THE GARDEN", cam: "garden",
      body: "It is very bright. I had forgotten that they turn towards it. I will leave one eye open, if I may, and watch." },
    roe: { title: "Roe-14", from: "Bastian Roe", subject: "Tenders", face: "roe", place: "SPINE", cam: "spine",
      body: "Note for whoever has the next shift. The tenders carry a shock, for slugs. They cannot tell a slug from a boot. Two hits with the arc and they sleep for good. The hook only stops them for a moment. The charge post in the berth fills your cells as often as you like." },
  };
  const THINGS = {
    hook: { name: "HOOK", page: "main", about: "A pruning hook. Short reach. It stops a tender for a moment." },
    arc: { name: "ARC", page: "main", about: "A welder's arc. Long reach, and it eats energy. Two hits put a tender to sleep." },
    lamp: { name: "LAMP", page: "hardware", about: "It clips to the frame, on the left. It eats a little energy." },
    shield: { name: "SHIELD", page: "hardware", about: "It takes most of a shock, and eats energy while it is on." },
    vitals: { name: "VITALS", page: "hardware", about: "It reads you and writes the numbers on a display." },
    wide: { name: "WIDE VIEW", page: "hardware", about: "It takes the frame away." },
    compass: { name: "COMPASS", page: "hardware", about: "It writes the course at the top of the window." },
    reader: { name: "READER", page: "hardware", about: "It keeps your messages." },
    flare: { name: "FLARE", page: "main", about: "Throw it. Tenders go to the light and leave you alone." },
    balm: { name: "BALM", page: "main", about: "A patch. It gives health back." },
    brisk: { name: "BRISK", page: "main", about: "A patch. It takes the tiredness away." },
    cell: { name: "CELL", page: "general", about: "A charged cell. It fills your energy." },
    log: { name: "NOTE", page: "general", about: "Somebody's note." },
  };
  const NET = { sickle: "SICKLE", husk: "HUSK", thread: "THREAD" };
  const api = { MAIL, THINGS, NET };
  if (typeof module !== "undefined") module.exports = api; else window.TEXTS = api;
})();
