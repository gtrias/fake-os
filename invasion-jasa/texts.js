// Words of PLUMELINE. All of them are the tribute's own: the service, the ship, the people, the dishes.
"use strict";
const TEXTS = {
  SHIP: "Goldcrest", ROCKET: "HERON 5", CREW: ["Ines Calloway", "Tobias Renn"],
  // One reading of each desk is outside its limit. `right` is the order that mends it; the others say what they would do.
  DESKS: [
    { id: "FUEL", row: "TANK PRESSURE", unit: "bar", bad: "4.6", good: "3.9", limit: "under 4.2", says: "Tank pressure is 4.6 bar. It must be under 4.2.", right: 1, done: "The vent opens, a white cloud leaves the rocket, and the pressure falls to 3.9.",
      orders: [["Pump in more fuel", "More fuel means more pressure."], ["Let some gas out"], ["Warm the tanks", "Warm gas pushes harder. The pressure would go up."], ["Shut every valve", "Then nothing can leave, and the pressure stays."], ["Tap the gauge", "The gauge is right. It is the tank."]] },
    { id: "POWER", row: "BATTERY B", unit: "volt", bad: "24.1", good: "28.3", limit: "over 27.0", says: "Battery B is at 24.1 volt. It must be over 27.", right: 3, done: "Battery B fills up to 28.3 volt.",
      orders: [["Charge battery A", "Battery A is full. It is B that is low."], ["Turn on every lamp", "Lamps take power. B would go lower."], ["Leave battery B behind", "The crew needs both."], ["Charge battery B"], ["Read it again", "Still 24.1."]] },
    { id: "GUIDANCE", row: "HEADING", unit: "degrees", bad: "062", good: "067", limit: "067", says: "The heading is 062. It must be 067.", right: 2, done: "The heading is 067. That way lies the station.",
      orders: [["Turn 5 less", "That gives 057, further off."], ["Turn 15 more", "That gives 077, too far."], ["Turn 5 more"], ["Turn half round", "That way is the car park."], ["Use the wind", "The wind has its own plans."]] },
    { id: "CREW", row: "SUIT 2 WARMTH", unit: "°C", bad: "27.8", good: "21.5", limit: "under 24", says: "Tobias has suit 2, and it is 27.8 degrees inside. It must be under 24.", right: 4, done: "Cool water runs through suit 2. Tobias says thank you.",
      orders: [["Cool suit 1", "Suit 1 is fine. Ines would freeze."], ["Warm suit 2", "He is too warm already."], ["Open the door", "The door stays shut until they land."], ["Tell him a cold joke", "He laughed. It is 27.9 now."], ["Cool suit 2"]] },
    { id: "RANGE", row: "BOATS BELOW", unit: "boats", bad: "1", good: "0", limit: "0", says: "One fishing boat is under the path. There must be none.", right: 0, done: "The boat turns for home. The sea below the path is empty.",
      orders: [["Send the boat home"], ["Ask it to come closer", "Closer is worse."], ["Launch over it", "Not over people. Ever."], ["Count again", "Still one boat."], ["Move the sea", "The sea says no."]] },
  ],
  STEPS: ["Count to zero", "Boosters away", "Stage apart", "Two burns", "Call the ship"],
  TITLE: "HERON 5 · ALL DESKS",
  HEAD: ["TANSY HEAD", "PAD 2", "DAY 118", "CREWED", "WIND 04", "SEA 1", "GOLDCREST", "TWO ABOARD", "SKY 3/8", "TIDE OUT", "DOOR SHUT", "ARM FREE", "LOOP A"],
  // Names in the tables. Null: a row without a name of its own.
  T1: ["PATH_N", 0, "BOATS", 0, "BIRDS", 0, "WIND_LO", "WIND_HI", "RAIN"], T1B: ["CLEAR", 0, "", 0, "CALL", 0, "KEEP", "KEEP", "WAIT"],
  T2: [0, "MAST_E", "MAST_W", 0, 0, "ECHO", 0, 0, 0, "DELAY"], T2B: [0, "DISH", "DISH", 0, 0, "TONE", 0, 0, 0, "SEC"],
  T3: ["CREW", "DESK"], T3B: ["READY", "READY"],
  FUEL: ["PUMP_ONE", "PUMP_TWO", 0, 0, "TANK_PRESS", "TANK_LEVEL", "TANK_COLD", "LINE_FLOW", 0, "VALVE_01", "VALVE_02", "VALVE_03", "VALVE_04", 0, "UP", "CONE_HEAT", "CONE_TILT", "CONE_SPIN", "CONE_FLOW", "SIDE_LEFT", "SIDE_RIGHT", "SIDE_LOCK", 0, "LOW", 0, "DRAIN_ONE", "DRAIN_TWO", "FILL_ONE", "FILL_TWO", "FROST_SKIN", "IN", "PLUME_LAMP", 0, "HOSE_FREE", "HOSE_SHUT"],
  EPS: ["BATTERY_A", 0, "BATTERY_B", "CELL_HEAT", "MAIN_BUS", null, null, null, "LAMP_CABIN", "LAMP_DOOR_S", "FAN_ONE", "FAN_TWO", "HEAT_AIR", "HEAT_WATER", "RADIO_ONE", "RADIO_TWO", 0, 0, "CLOCK_SHIP", null, null, null, "WING_LEFT", "WING_RIGHT", "WING_FOLD", 0, "WING_LOCK"], EPSB: ["SPARE_ONE", "SPARE_TWO", "SPARE_COLD"],
  MATES: ["SUIT_1_AIR", "SUIT_1_WARM", "SUIT_2_AIR", "SUIT_2_WARM", "SEAT_ONE", "SEAT_TWO", 0, "DOOR_SEAL", 0, null, "PULSE_ONE", "PULSE_TWO", "VOICE_LOOP", 0, "TEA_HOT"],
  GUIDE: ["HEADING", "ROLL_SLOW", "PITCH", 0, "STAR_ONE", 0, "STAR_TWO", "STAR_LOST", 0, "MAP_HERE", "MAP_THERE", "CLOCK_SEA", "CLOCK_SHIP", null, "SPIN_X", "SPIN_Y"],
  FOOT: "SPARE", FOOTS: [["ARM", "HOSE", "DOOR", "LADDER"], ["COUNT"], ["GUARD", "GATE", "ROAD"], ["LAMPS", "HORN", "CAMERA", "FILM"], ["KITCHEN", "SOUP", "BREAD"], ["CAKE", "PLATES", "FORKS"]],
  DISHES: [{ id: "QUILLBACK", lon: -119.7, wrong: "She passed Quillback half an hour ago." }, { id: "SALTMARSH", lon: -18.4, wrong: "She has just left Saltmarsh behind." }, { id: "CINDER BAY", lon: 115.6 }],
  HELLO: ["We are up. The sun rose twice since lunch.", "Is anybody down there?"],
  REPLIES: [["We hear you", "Good. Then we can stop whispering."], ["The whole room is standing", "Tell them to sit down, and to save us some cake."], ["How is the view?", "Big. Tobias has stopped talking. Write that in the log."]],
  FILMS: [["FIRST LIGHT", "The sun comes round the edge, and the cabin turns gold.", "dawn"], ["A MUG", "Tobias let go of his mug. It is still where he left it.", "mug"], ["THE STATION", "A small bright thing ahead. It does not blink.", "station"], ["NIGHT SIDE", "Every light down there is somebody’s kitchen.", "night"], ["A LONG BLUE", "Twenty minutes of sea. Nobody said a word.", "day"], ["SLEEP", "Two sleeping bags on a wall. Which way is down is a matter of taste.", "mug"], ["STORM", "It flashes without a sound.", "night"], ["HOME", "Ines found Tansy Head. She covered it with one thumb.", "day"]],
};
if (typeof module !== "undefined") module.exports = TEXTS; else globalThis.TEXTS = TEXTS;
