import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const ROOT = import.meta.dirname;
export const VERIFIED = join(ROOT, "verified.json");
export const KINDS = ["os", "interface", "computer", "ai", "network", "software"];
export const MEDIA = ["film", "tv", "game", "anime", "comic", "literature", "audio", "web"];
const TEXT = ["name", "work", "franchise", "description", "source", "quote"];

export const norm = (s) =>
  s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Whole-word containment on normalised text. */
export const has = (text, part) => ` ${norm(text)} `.includes(` ${norm(part)} `);

export const hash = (e) =>
  createHash("sha256").update(JSON.stringify([e.name, e.work, e.source, e.quote])).digest("hex").slice(0, 16);

export const key = (e) => `${norm(e.name)}|${norm(e.franchise)}`;

export function problem(e) {
  for (const f of TEXT) if (typeof e[f] !== "string" || !norm(e[f])) return `missing ${f}`;
  if (!KINDS.includes(e.kind)) return `bad kind ${e.kind}`;
  if (!MEDIA.includes(e.medium)) return `bad medium ${e.medium}`;
  if (!Number.isInteger(e.year) || e.year < 1800 || e.year > 2026) return `bad year ${e.year}`;
  if (!/^https:\/\//.test(e.source)) return "source is not https";
  if (e.quote.length < 30 || e.quote.length > 300) return "quote must be 30-300 characters";
  if (!has(e.quote, e.name)) return "quote does not contain the name";
  if (e.description.length < 40) return "description under 40 characters";
  return null;
}

/** Entries live in entries/*.jsonl, one JSON object per line, one file per batch. */
export function load() {
  const dir = join(ROOT, "entries");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".jsonl")).sort().flatMap((f) =>
    readFileSync(join(dir, f), "utf8").split("\n").flatMap((line, i) => {
      if (!line.trim()) return [];
      const at = `${f}:${i + 1}`;
      try {
        const e = JSON.parse(line);
        return [{ at, e, problem: problem(e) }];
      } catch {
        return [{ at, e: null, problem: "invalid JSON" }];
      }
    }));
}

export const loadVerified = () => (existsSync(VERIFIED) ? JSON.parse(readFileSync(VERIFIED, "utf8")) : {});

const cmpText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** The published references: valid, verified and unique, in a stable order. Throws on an invalid entry. */
export function references() {
  const verified = loadVerified();
  const seen = new Set();
  const entries = [];
  const invalid = [];
  for (const { at, e, problem } of load()) {
    if (problem) invalid.push(`${at} invalid: ${problem}`);
    else if (!seen.has(key(e)) && verified[hash(e)]) {
      seen.add(key(e));
      entries.push(e);
    }
  }
  if (invalid.length) throw new Error(invalid.join("\n"));
  return entries.sort((a, b) =>
    a.year - b.year || cmpText(a.name, b.name) || cmpText(a.work, b.work) ||
    cmpText(a.franchise, b.franchise) || cmpText(a.source, b.source));
}
