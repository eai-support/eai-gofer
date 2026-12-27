// The command line every method script shares.
//   node scripts/<name>.mjs <input file> [--out <file or folder>]
// The handler gets the input text, the --out value, and the input file's path. It returns the result, which is printed as JSON.
// Exit code 1 means the input cannot be read or computed. A weak result is not an error.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function runCli(metaUrl, usage, handler) {
  if (!process.argv[1] || path.resolve(process.argv[1]) !== fileURLToPath(metaUrl)) return;
  const args = process.argv.slice(2);
  const outIndex = args.indexOf("--out");
  const out = outIndex >= 0 ? args[outIndex + 1] : null;
  const file = args.find((arg, index) => !arg.startsWith("--") && (outIndex < 0 || index !== outIndex + 1));
  try {
    if (!file) throw new Error(`Give the input file: ${usage}`);
    if (outIndex >= 0 && !out) throw new Error("--out needs a path.");
    const result = handler(readFileSync(file, "utf8"), out ? path.resolve(out) : null, path.resolve(file));
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
}

export function readJson(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`The input is not valid JSON: ${error.message}`);
  }
}
