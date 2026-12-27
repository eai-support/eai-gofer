// Shared by the method tests. Scripts are loaded from the consulting source and run from the packaged Gofer plugin.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
export const source = path.join(root, ".specify/references/consulting/skills");
export const shipped = path.join(root, "plugins/eai-gofer/.specify/references/consulting/skills");

export const loadScript = (method, file) => import(path.join(source, method, "scripts", file));
export const workedExample = (method) => readFileSync(path.join(source, method, "references/worked-example.md"), "utf8");

// Read a workbook back with no library: walk the central directory and inflate each entry.
export function unzip(buffer) {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buffer.readUInt16LE(end + 10);
  let at = buffer.readUInt32LE(end + 16);
  const files = {};
  for (let i = 0; i < count; i += 1) {
    const packedSize = buffer.readUInt32LE(at + 20);
    const nameLength = buffer.readUInt16LE(at + 28);
    const local = buffer.readUInt32LE(at + 42);
    const name = buffer.subarray(at + 46, at + 46 + nameLength).toString("utf8");
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    files[name] = inflateRawSync(buffer.subarray(start, start + packedSize)).toString("utf8");
    at += 46 + nameLength + buffer.readUInt16LE(at + 30) + buffer.readUInt16LE(at + 32);
  }
  return files;
}

const unescape = (text) => text.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

// Every formula in a workbook, as [sheet file, cell, formula, cached value].
export function formulas(buffer) {
  const found = [];
  for (const [name, xml] of Object.entries(unzip(buffer))) {
    if (!name.startsWith("xl/worksheets/")) continue;
    for (const [, cell, formula, value] of xml.matchAll(/<c r="([A-Z]+\d+)"[^>]*><f>([^<]*)<\/f>(?:<v>([^<]*)<\/v>)?<\/c>/g)) found.push([name, cell, unescape(formula), value === undefined ? null : Number(value)]);
  }
  return found;
}

// Run a shipped script as a person would. `files` are written to a scratch folder first; `args` name them by key.
// The caller removes the folder with cleanUp.
export function runShipped(method, script, files, args) {
  const scratch = mkdtempSync(path.join(os.tmpdir(), "eai-method-"));
  for (const [name, content] of Object.entries(files)) writeFileSync(path.join(scratch, name), typeof content === "string" ? content : JSON.stringify(content));
  const result = spawnSync(process.execPath, [path.join(shipped, method, "scripts", script), ...args.map((arg) => (arg.startsWith("--") ? arg : path.join(scratch, arg)))], { encoding: "utf8", timeout: 30_000 });
  const read = (name) => readFileSync(path.join(scratch, name));
  return { status: result.status, stdout: result.stdout, stderr: result.stderr, json: () => JSON.parse(result.stdout), read, scratch };
}
// Call this when the test has read what it needs. It removes the scratch folder.
export const cleanUp = (run) => rmSync(run.scratch, { recursive: true, force: true });
