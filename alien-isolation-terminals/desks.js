"use strict";
/* The two green desks: what is written in them, and how one moves through it. No DOM here. */
const FressaDesks = (() => {
  const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
  const spoken = (n) => String(n).split("").map((d) => WORDS[d]).join(", ");

  /* A row is a title and a text. `play`: it is a voice note, seconds long. `act`: it does something. `no`: refused. */
  function content(w, desk) {
    const [a, b] = w.lockers;
    if (desk === "1") return { name: "WATCH ROOM DESK", tabs: [
      { name: "LETTERS", rows: [
        { title: "FOUR FIGURES", text: `Bru, the stores box on the office desk wants four figures again. Nobody can keep a number in the head, so I made it out of two lockers. Mine first, then Remei's.\n\nMine is ${a}. It is the one with the dent.\n\nHers I always forget. She has a voice note about it on the office desk, because so does she.\n\nOleguer` },
        { title: "HOW TO CROSS", text: "It does not see. I stood in the packing hall with my back to a crate, I counted to sixty, and it went past.\n\nIt hears. Running is the worst. Walking carries three or four squares. The tracker ticks when it reads something, so lower it when the dot is close, and keep still.\n\nIf the dot goes out, it has not left. It has stopped.\n\nQuimet" } ] },
      { name: "BOARD", rows: [{ title: "REFUSED: NOT YOUR DESK", no: true, text: "" }, { title: "REFUSED: NOT YOUR DESK", no: true, text: "" }] },
      { name: "VOICES", rows: [
        { title: "LAST ROUND", play: 24, text: "Round four. Cold store, shut. Hall, shut. Have you seen what the lamps do? They go down where it stands. They go down, and then they come back up, and that is when I walk.\n\nI am taking the stairs. No. I am taking the lift." },
        { title: "BRU, IF YOU HEAR THIS", play: 13, text: "Bru, it is Neus. We are all up. Forty minutes, and nobody has gone back down. Come up. Leave the oranges." } ] },
      { name: "TOOLS", sealed: true } ] };
    return { name: "OFFICE DESK", tabs: [
      w.store ? { name: "STORES", rows: [{ title: "SWITCH ROOM DOOR", act: "door", text: w.switchDoor ? "Released. The switch room is across the hall, south side." : "Stores box open. The switch room door can be released from here." }] } : { name: "STORES", keypad: true },
      { name: "LETTERS", rows: [
        { title: "FOR WHOEVER IS LAST", text: "The lift is not broken. Its power went to the heaters and the siren, and nobody put it back.\n\nThe board in the switch room can do it: four for the lift, two for the lobby door. Turn something off first. There is only so much to go round.\n\nThe siren is ugly, but it covers your steps. The bells ring in the hall, and it goes to look. You choose.\n\nRemei" },
        { title: "BREAKAGE", text: "Forty crates of oranges and nobody to eat them. I took one. Put it down as breakage.\n\nNeus" } ] },
      { name: "VOICES", rows: [{ title: "NOTE TO MYSELF", play: 15, text: `Remei, this is Remei. Your locker is ${spoken(b)}. ${b}. Say it again. ${b}.\n\nOleguer's goes first. His is in the letter he left in the watch room.` }] },
      { name: "TOOLS", rows: [{ title: "RING THE HALL", act: "ring", text: "One ring of the bells in the packing hall. Whatever is down here will go and look." }] } ] };
  }

  const open = (desk) => ({ desk, tab: 0, row: 0, level: "row", typed: "", wrong: false, result: null, playing: null });
  const here = (w, s) => content(w, s.desk).tabs[s.tab];
  const list = (w, s) => here(w, s).rows || [];
  function pick(w, s, tab) { Object.assign(s, { tab, row: 0, level: "tab", typed: "", wrong: false, result: null, playing: null }); }
  function openRow(w, s, row) { if (list(w, s)[row]) Object.assign(s, { row, level: "row", result: null, playing: null }); }
  /* Enter, or the button. Returns what happened. */
  function select(w, s) {
    const tab = here(w, s);
    if (tab.sealed) return "sealed";
    if (tab.keypad) { s.level = "keypad"; return "keypad"; }
    if (s.level === "tab") { openRow(w, s, 0); return "row"; }
    const r = list(w, s)[s.row];
    if (r.no) return "refused";
    if (r.play) { s.playing = s.playing === null ? 0 : null; return s.playing === null ? "stop" : "play"; }
    if (r.act === "door") { w.switchDoor = true; s.result = "Released. The switch room is across the hall, south side."; return "door"; }
    if (r.act === "ring") { w.lure = [12, 13, 8]; s.result = "Ringing. It will not listen to you for a while."; w.thing.deaf = Math.max(w.thing.deaf, 8); return "ring"; }
    return "row";
  }
  function digit(w, s, d) {
    if (!here(w, s).keypad) return null;
    s.level = "keypad"; s.wrong = false;
    if (d === "back") { s.typed = s.typed.slice(0, -1); return "back"; }
    s.typed += d;
    if (s.typed.length < 4) return "digit";
    if (s.typed === w.code) { w.store = true; Object.assign(s, { typed: "", level: "row", row: 0 }); return "right"; }
    s.typed = ""; s.wrong = true; return "wrong";
  }
  function move(w, s, dx, dy) {
    if (s.level === "tab") {
      if (dy) pick(w, s, (s.tab + dy + 4) % 4);
      else if (dx > 0) { if (here(w, s).keypad) s.level = "keypad"; else openRow(w, s, 0); }
    } else if (dx < 0) Object.assign(s, { level: "tab", playing: null, wrong: false });
    else if (dy && s.level === "row") { const n = s.row + dy; if (list(w, s)[n]) openRow(w, s, n); }
  }
  /* Back: from a row to its drawer, from the drawer to the deck. */
  function back(s) { if (s.level === "tab") return true; Object.assign(s, { level: "tab", playing: null, typed: "", wrong: false }); return false; }
  return { content, open, pick, openRow, select, digit, move, back, here, list };
})();
if (typeof module !== "undefined") module.exports = FressaDesks;
