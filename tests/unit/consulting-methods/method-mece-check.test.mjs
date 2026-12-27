import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, loadScript, runShipped, workedExample } from "./helpers/methods.mjs";

const mece = await loadScript("mece-check", "mece-check.mjs");
const example = workedExample("mece-check");
const [given, revised] = [...example.matchAll(/```text\n([\s\S]*?)```/g)].map((match) => match[1].trim());
const audit = (text) => mece.check(mece.parse(text));
const has = (result, level, issue, item, evidence) => result.findings.some((f) => f.level === level && f.issue === issue && (item === undefined || f.item === item) && (evidence === undefined || evidence.test(f.evidence)));

test("the MECE check finds the six faults in the structure of its worked example, and none in the revised structure", () => {
  const first = audit(given);
  assert.deepEqual([first.items, first.levels, first.findings.length, first.passed], [14, 2, 6, false]);
  assert.deepEqual(first.counts, { blocker: 0, major: 4, minor: 2 });
  assert.equal(first.result, "Faults found in the wording or shape");
  assert.ok(has(first, "major", "overlap", "1.1 and 3.2", /under two branches/));
  assert.ok(has(first, "major", "gap", "5", /Other costs/));
  assert.ok(has(first, "major", "gap", "4", /one branch, 4\.1/));
  assert.ok(has(first, "major", "overlap", "4.1", /repeats its parent/));
  assert.ok(has(first, "minor", "mixed logic", "1.2", /end with "staff"\. "Overtime" does not/));
  assert.ok(has(first, "minor", "level", "2", /joins two things/));

  const second = audit(revised);
  assert.deepEqual([second.items, second.levels, second.findings.length, second.passed], [16, 2, 0, true]);
  assert.equal(second.result, "No fault found in the wording or shape");
  // The script never gives a MECE verdict, and it says what it cannot judge even on a clean structure.
  assert.doesNotMatch(JSON.stringify(second), /"MECE"|is MECE/);
  assert.equal(second.cannotJudge.length, 3);
  assert.match(second.cannotJudge.join(" "), /different words hold the same members/);
  assert.match(second.cannotJudge.join(" "), /covers its parent/);
});

test("each MECE check fires on a structure made to trigger it", () => {
  const siblings = audit("Parent: Who buys from us?\n1 Small business customers\n2 Small business customers in cities\n3 Large firms");
  assert.ok(has(siblings, "major", "overlap", "1 and 2", /nearly the same words\./));

  const numbering = audit("Parent: Why did margin fall?\n1 Price\n1 Volume\n2.1.1 Freight");
  assert.ok(has(numbering, "blocker", "numbering", "1", /used twice/));
  assert.ok(has(numbering, "blocker", "numbering", "2.1.1", /parent 2\.1 is missing/));
  assert.equal(numbering.passed, false);

  const leading = audit("Parent: Why did sales fall?\n1 Did price rise?\n2 Did volume fall?\n3 Which regions lost customers?");
  assert.ok(has(leading, "minor", "mixed logic", "3", /start with "did"/));
  assert.equal(leading.passed, true, "a minor finding alone does not fail the structure");
  assert.equal(leading.result, "Points to consider");

  const depth = audit("Parent: Costs\n1 Labour\n1.1 Stores\n1.1.1 Weekday shifts\n1.1.2 Weekend shifts\n1.2 Bakeries\n2 Rent");
  assert.ok(has(depth, "minor", "level", "parent", /1 has 3 levels, 2 has 1 level/));

  const wide = audit(`Parent: Segments\n${["North", "South", "East", "West", "Online", "Export", "Trade", "Public sector"].map((name, index) => `${index + 1} ${name}`).join("\n")}`);
  assert.ok(has(wide, "minor", "level", "parent", /8 branches/));

  for (const name of ["Other factors", "Miscellaneous", "Everything else", "All other customers"]) assert.ok(has(audit(`Parent: Causes\n1 Price\n2 ${name}`), "major", "gap", "2"), name);
  // A word that only contains "other" is not an "other" branch, and "between ... and" is one thing.
  const clean = audit("Parent: Routes\n1 Mothercare stores\n2 Trade between France and Spain");
  assert.equal(clean.findings.length, 0, JSON.stringify(clean.findings));
});

test("the MECE check refuses an outline it cannot read", () => {
  assert.throws(() => mece.parse("1 Labour cost\n2 Rent"), /first line that starts with "Parent:"/);
  assert.throws(() => mece.parse("Parent: Costs\nLabour\nRent"), /no numbered items/);
  assert.equal(mece.parse("Key question: Why?\n- 1. Price\n- 2) Volume").nodes.length, 2);
});

test("the MECE findings table and diagram hold every finding", () => {
  const first = audit(given);
  const rows = mece.findingsTable(first).trim().split("\n");
  assert.equal(rows[0], '"Item","Issue","Level","Evidence","Fix"');
  // By another route: one row for each finding, and one for each thing the script cannot judge.
  assert.equal(rows.length, 1 + first.counts.blocker + first.counts.major + first.counts.minor + 3);
  assert.equal(rows.filter((row) => row.includes('"not judged by the script"')).length, 3);
  assert.match(rows[1], /^"2","level","minor","""Ingredient and packaging cost"" joins two things\."/);
  const diagram = mece.mermaid(first);
  assert.match(diagram, /^flowchart LR\n {2}root\["Where can the bakery chain cut operating cost\?"\]\n/);
  for (const id of ["n1_1", "n1_2", "n2", "n3_2", "n4", "n4_1", "n5"]) assert.match(diagram, new RegExp(`  ${id}\\[[^\\n]+\\]:::finding\\n`), id);
  for (const id of ["n1", "n1_3", "n3", "n3_1"]) assert.match(diagram, new RegExp(`  ${id}\\[[^\\n]+\\]\\n`), id);
  assert.doesNotMatch(mece.mermaid(audit(revised)), /:::finding/);
});

test("the MECE check script runs from the command line and writes its two files", () => {
  const run = runShipped("mece-check", "mece-check.mjs", { "structure.md": given }, ["structure.md", "--out", "audit"]);
  const again = runShipped("mece-check", "mece-check.mjs", { "structure.md": given }, ["structure.md", "--out", "audit"]);
  const plain = runShipped("mece-check", "mece-check.mjs", { "structure.md": revised }, ["structure.md"]);
  const none = runShipped("mece-check", "mece-check.mjs", {}, []);
  const broken = runShipped("mece-check", "mece-check.mjs", { "structure.md": "Labour, rent, other" }, ["structure.md"]);
  try {
    assert.equal(run.status, 0, "a structure with faults is a result, not an error");
    assert.equal(run.json().passed, false);
    assert.equal(run.json().ordered, undefined);
    assert.equal(run.read("audit/findings.csv").toString(), mece.findingsTable(audit(given)));
    assert.equal(run.read("audit/structure.mmd").toString(), mece.mermaid(audit(given)));
    assert.ok(run.read("audit/findings.csv").equals(again.read("audit/findings.csv")), "the same bytes on two runs");
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().passed, true);
    assert.equal(plain.json().files, undefined);
    assert.equal(none.status, 1);
    assert.match(none.stderr, /Give the input file/);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /starts with "Parent:"/);
  } finally {
    for (const item of [run, again, plain, none, broken]) cleanUp(item);
  }
});

test("the MECE check worked example quotes what the script returns", () => {
  assert.match(example, /The script reports 6 findings on the structure: 4 major and 2 minor\./);
  assert.match(example, /16 items, 2 levels, no findings/);
  assert.match(example, /most branches under 1 end with "staff"; "Overtime" does not/);
});
