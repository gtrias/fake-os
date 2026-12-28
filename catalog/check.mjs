// Offline count of the catalog. Only valid, unique entries with a matching verification count.
import { hash, key, load, loadVerified } from "./lib.mjs";

const verified = loadVerified();
const seen = new Map();
const count = { references: 0, strict_os: 0, unverified: 0, duplicates: 0, invalid: 0 };

for (const { at, e, problem } of load()) {
  if (problem) {
    count.invalid++;
    console.error(`${at} invalid: ${problem}`);
  } else if (seen.has(key(e))) {
    count.duplicates++;
    console.error(`${at} duplicate of ${seen.get(key(e))}: ${e.name}`);
  } else if (!verified[hash(e)]) {
    count.unverified++;
    console.error(`${at} unverified: ${e.name}`);
  } else {
    seen.set(key(e), at);
    count.references++;
    if (e.kind === "os") count.strict_os++;
  }
}
for (const [name, value] of Object.entries(count)) console.log(`METRIC ${name}=${value}`);
