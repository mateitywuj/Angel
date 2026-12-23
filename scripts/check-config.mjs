import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../web/src/config.ts", import.meta.url), "utf8");
const missing = [...src.matchAll(/(\w+):\s*"FILL_ME"/g)].map((m) => m[1]);

if (missing.length) {
  console.error("\n  Unfilled placeholders in web/src/config.ts:\n");
  for (const k of missing) console.error(`    - ${k}`);
  console.error("");
  process.exit(1);
}
console.log("  config ok");
