"use strict";
/* Every text of the station. All of it is the tribute's own. */
globalThis.TEXTS = {
  relay: {
    name: "STATION STATUS RELAY", code: ["TARN-4", "0417 2-6"],
    alert: ["MAIN POWER LOST", "STATION SEALED"], section: "STATION ROUTINES",
    lines: ["Shelter closed by hand", "Waiting for a technician", "FAULT CODE 31"], strip: ["03: 14/0.19: 0", "LEVEL C2 GALLERY WEST"],
    earlier: [["Ice moved under the west wing", "No damage reported", "NOTE CODE 04"], ["Gallery pumps serviced", "Signed by I. Sorell", "NOTE CODE 02"], ["Shelter closed by hand", "Waiting for a technician", "FAULT CODE 31"]],
    scan: "STARTING SURVEY", gaps: "SURVEY HAS GAPS", missing: "READINGS MISSING",
    rows: [["SHELTER COUNT:", "NO READING"], ["GALLERY WATER:", "NO READING"], ["HEATING LOOP:", "NO READING"], ["FIRST FAULT:", "NO READING"]],
    tracing: "FOLLOWING THE GAP", mast: "NORTH UPLINK FEED:", silent: "SILENT", carrier: "NO CARRIER",
    sweep: "SWEEPING...", route: "ROUTE CHECK", posts: ["Post 1 - ANSWERS", "Post 2 - ANSWERS", "Post 3 - SILENT"], place: "GALLERY WEST",
    narrow: "CLOSING IN", found: "DEAD FEEDER LOCATED", cams: ["YARD CAM 4", "MAST CAM 1"],
    comms: "MAST AND FEEDERS", fault: ["++ FEEDER", "FAULT ++"], down: ["MAIN POWER: DOWN", "HEATING: DOWN"], gauges: [["CARRIER", "0417.26"], ["ICE TEMP", "-41"], ["FEED", "0"]],
    call: "VOICE LINE OPEN", who: "Marta Quer", role: "Shift chief, Tarn Station",
    speech: [[31.4, "We are thirty-one in the shelter, behind Sluice Nine. Everyone is well, and cold."], [34.8, "The ice moved, something shorted, and the main bus tripped. Find what failed first and cut it off."], [38.2, "Then share out the cells: pumps, heating, sluice. And open that door, please."]],
    end: ["SLUICE NINE OPEN", "SHELTER EMPTY"], endLines: ["Thirty-one people out, all well", "Heating and pumps running"],
  },
  spots: { relay: "Status relay", terminal: "Wall terminal", power: "Power board", drone: "Service drone", feed: "Gallery camera", door: "Sluice Nine" },
  next: {
    alert: "Main power is gone. Touch FULL REPORT.", run: "The relay looks for the fault by itself.", calibrate: "The visor finds its marks.",
    find: "Go to the wall terminal. One of five systems leaked current before the main bus tripped at 03:14:19: play their records and cut that one off.",
    wrong: "The bus tripped again: the leak is still there. Go back to the wall terminal and look for a leak that starts before 03:14:19.",
    reset: "One system is cut off. Go to the power board and start the main power again.",
    rack: "Main power holds. The service drone woke up and carries energy cells: take a rack.",
    pumps: "Water stands behind Sluice Nine. In the suit menus, give the pumps 4 cells and the heating 2, or the pumps freeze.",
    wait: "The pumps are emptying the gallery. Wait for 0.0 m.",
    sluice: "The gallery is dry. Move cells: the sluice motor needs all 5, and the heating keeps 2.",
    door: "Everything is ready. Open Sluice Nine.", done: "The shelter is empty. The station is back.",
  },
  blocked: { power: "No power", rack: "No cells for the motor", water: "Water behind the door", heat: "Sluice frozen", motor: "Motor needs 5 cells" },
  loads: {
    heat: ["Heating", "Keeps the pumps and the sluice from freezing. Needs 2 cells."], pumps: ["Gallery pumps", "Lift the water out of the west gallery. Need 4 cells; 5 are faster."],
    sluice: ["Sluice motor", "Moves both leaves of Sluice Nine. Needs all 5 cells."], air: ["Air", "Fed by the main bus. It needs no cells."], drill: ["Cut off", "Stays off until somebody repairs it."],
  },
  kit: [
    ["Cell carrier", "Holds one rack of energy cells. The cells move by wire to any load of the station."],
    ["Hand lamp", "Six hours of light. It clips to the left shoulder."],
    ["Line tester", "Shows if a cable leaks current to the ground."],
    ["Winch key", "Turns a sluice by hand. Three hundred turns for each leaf."],
    ["Radio", "Short range. Ice stops it after two walls."],
  ],
  log: {
    STATION: [["Tarn Station", "ST-01", 31, "people", 4, "levels", "A small ice works. The bore brings up clean ice, the workshop cuts it, and the yard sends it away. The living rooms, the shelter and the gallery lie under the ice.", "plan"], ["Sluice Nine", "ST-09", 2, "leaves", 5, "cells", "The last door before the shelter. Two leaves close against the water like the gates of a canal. The motor needs a full row of cells to part them.", "logo"]],
    PEOPLE: [["Marta Quer", "PE-01", 9, "winters", 31, "in her care", "Shift chief. She closed the shelter by hand and counted everyone twice.", "suit"], ["Ivo Sorell", "PE-14", 3, "winters", 2, "pumps", "Looks after the gallery pumps. He says they do not mind water; they mind cold.", "suit"]],
    SYSTEMS: [["Main bus", "SY-01", 1, "bus", 5, "loads on it", "It cuts itself off when current leaks to the ground. A system that stops at the same moment as the bus was only a victim. Look for the leak that began before.", "mast"], ["Service drone", "SY-07", 2, "racks", 15, "cells on board", "It sleeps when the main power is gone and wakes when it comes back. It gives you one rack at a time, and changes it if you ask.", "drone"]],
  },
};
