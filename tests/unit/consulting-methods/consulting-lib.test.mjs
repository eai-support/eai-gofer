// The text and outline helpers the method scripts share, and the rule that a script does not copy them.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { test } from "vitest";
import { source } from "./helpers/methods.mjs";

const lib = path.join(source, "../lib");
const { csvCell, csvTable, isEmpty, overlap, sentences, stopWordsWith, wordSet } = await import(path.join(lib, "text.mjs"));
const { parseOutline } = await import(path.join(lib, "outline.mjs"));

test("a value still to be confirmed counts as empty", () => {
  for (const value of [null, undefined, "", "  ", "TBC", " tbd ", "?", "??", "n/a", "None", "--"]) assert.equal(isEmpty(value), true, String(value));
  for (const value of [0, false, "0", "TBC by Friday", "to be confirmed", "none of these"]) assert.equal(isEmpty(value), false, String(value));
});

test("words in common are counted as each method asks", () => {
  assert.deepEqual([...wordSet("The claims cost 41 GBP in Q4")], ["claims", "cost", "gbp"]);
  assert.deepEqual([...wordSet("The claims cost 41 GBP in Q4", { stems: true, shortNumbers: true })], ["claim", "cost", "41", "gbp", "q4"]);
  assert.deepEqual([...wordSet("because claims", { stopWords: stopWordsWith("because") })], ["claims"]);
  const [two, four] = [new Set(["a", "b"]), new Set(["b", "c", "d", "e"])];
  assert.deepEqual([overlap(two, four), overlap(two, four, "larger"), overlap(two, four, "all")], [1 / 2, 1 / 4, 1 / 5]);
  assert.equal(overlap(new Set(), four), 0);
  assert.throws(() => overlap(two, four, "both"), /smaller/);
  assert.equal(sentences("Costs rose 3.5% in May. Then they fell."), 2);
});

test("a CSV cell is quoted always, or only when it must be", () => {
  assert.deepEqual([csvCell(null), csvCell(0), csvCell('a "b"')], ['""', '"0"', '"a ""b"""']);
  assert.deepEqual([csvCell("a", "needed"), csvCell("a,b", "needed"), csvCell('a"b', "needed"), csvCell("a\nb", "needed")], ["a", '"a,b"', '"a""b"', '"a\nb"']);
  assert.equal(csvTable([["a", 1], ["b", null]]), '"a","1"\n"b",""\n');
  assert.equal(csvTable([["a", 1], ["b,c", null]], "needed"), 'a,1\n"b,c",\n');
});

test("an outline is read with the labels and errors of the method", () => {
  const options = { labels: ["parent", "root"], noRoot: "no root", noNodes: "no nodes" };
  assert.deepEqual(parseOutline("> Parent: Cost\r\n- 1. Staff\n  * 1.1) Pay\na note", options), { root: "Cost", nodes: [{ id: "1", text: "Staff" }, { id: "1.1", text: "Pay" }] });
  assert.throws(() => parseOutline("Answer: Cost\n1 Staff", options), /no root/);
  assert.throws(() => parseOutline("Root: Cost", options), /no nodes/);
});

test("no method script holds its own copy of a shared helper", () => {
  const copies = { "a CSV cell": /\.replace\(\/"\/g, '""'\)/, "an outline parser": /\\d\+\(\?:\\\.\\d\+\)\*/, "the empty check": /tbc\|tbd/i, "the sentence count": /\(\?<=\[\.!\?\]\)/, "the common stop words": /"a an and are as at be .*\bwould\b/ };
  for (const method of readdirSync(source)) {
    const folder = path.join(source, method, "scripts");
    if (!existsSync(folder)) continue;
    for (const file of readdirSync(folder)) {
      const code = readFileSync(path.join(folder, file), "utf8");
      for (const [name, pattern] of Object.entries(copies)) assert.doesNotMatch(code, pattern, `${method}/${file} holds ${name}`);
    }
  }
});

test("a shared file imports only Node, because the build copies only the files a script names", () => {
  for (const file of readdirSync(lib)) assert.doesNotMatch(readFileSync(path.join(lib, file), "utf8"), /^(?:import|export)\b[^\n]*\bfrom "(?!node:)/m, file);
});
