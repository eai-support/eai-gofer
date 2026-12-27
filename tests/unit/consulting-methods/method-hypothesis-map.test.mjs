import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, loadScript, runShipped, workedExample } from "./helpers/methods.mjs";

const map = await loadScript("hypothesis-map", "hypothesis-map.mjs");
const example = workedExample("hypothesis-map");
const good = JSON.parse(example.match(/```json\n([\s\S]*?)```/)[1]);
// The first draft of the worked example, as the table there shows it.
const draft = {
  keyQuestion: "Why did gross margin fall 3 points this year?",
  leaves: [
    { id: "1.1", hypothesis: "Is pricing a factor?", analysis: "Pricing analysis", priority: "High", owner: "Team" },
    { id: "1.2", hypothesis: "Contract mix may have played a role", analysis: "Mix analysis", dataSource: "Finance", priority: "High", owner: "Finance" },
    { id: "2.1", hypothesis: "Hours per site rose", analysis: "Review timesheets", dataSource: "Timesheet system", priority: "High", owner: "Operations analyst" },
    { id: "2.2", hypothesis: "Wage costs are important", analysis: "Wage benchmarking", dataSource: "Payroll system", priority: "High", owner: "Finance" },
    { id: "2.3", hypothesis: "TBC", analysis: "TBC", priority: "High" },
  ],
};
const clone = (value) => JSON.parse(JSON.stringify(value));
const change = (edit) => {
  const input = clone(good);
  edit(input);
  return map.compute(input);
};
const has = (result, level, leaf, message) => result.checks.some((check) => check.level === level && check.leaf === leaf && message.test(check.message));

test("the hypothesis map check passes the map of its worked example and gives the workplan order it states", () => {
  const result = map.compute(good);
  assert.deepEqual([result.leaves, result.checks.length, result.passed], [5, 0, true]);
  assert.deepEqual(result.priorityCounts, { high: 2, medium: 1, low: 2, notSet: 0 });
  assert.deepEqual(result.workplan.map((row) => [row.order, row.id, row.priority, row.due]), [
    [1, "2.1", "High", "2027-01-15"],
    [2, "2.2", "High", "2027-01-19"],
    [3, "1.1", "Medium", "2027-01-22"],
    [4, "1.2", "Low", "2027-01-29"],
    [5, "2.3", "Low", "2027-01-29"],
  ]);
  // By another route: sort the input rows by priority rank, then date, then position.
  const rank = { High: 0, Medium: 1, Low: 2 };
  const expected = good.leaves.map((leaf, index) => ({ leaf, index })).sort((a, b) => rank[a.leaf.priority] - rank[b.leaf.priority] || Date.parse(a.leaf.due) - Date.parse(b.leaf.due) || a.index - b.index).map(({ leaf }) => leaf.id);
  assert.deepEqual(result.workplan.map((row) => row.id), expected);
  assert.equal(result.cannotJudge.length, 3);
});

test("the hypothesis map check fails the first draft of its worked example", () => {
  const result = map.compute(draft);
  assert.equal(result.passed, false);
  assert.deepEqual(result.counts, { blocker: 1, major: 14, minor: 9 });
  assert.ok(has(result, "major", "day one answer", /no day one answer/));
  assert.ok(has(result, "major", "1.1", /hypothesis is a question/));
  assert.ok(has(result, "major", "1.1", /analysis has no data source/));
  assert.ok(has(result, "major", "1.2", /cannot be false: "may"/));
  assert.ok(has(result, "major", "2.2", /cannot be false: "are important"/));
  assert.ok(has(result, "major", "2.1", /what result would disprove/));
  assert.ok(!has(result, "major", "2.1", /cannot be false|question|topic/), "a plain statement is a hypothesis");
  assert.ok(has(result, "blocker", "2.3", /no hypothesis/));
  assert.ok(has(result, "major", "2.3", /No owner/));
  assert.ok(has(result, "major", "all", /All 5 leaves are High priority/));
  assert.ok(has(result, "minor", "1.2", /"Finance" does not say where the data is/));
  assert.ok(has(result, "minor", "1.1", /owner "Team" is a group/));
  // A leaf with no priority goes last in the workplan.
  assert.equal(change((input) => { delete input.leaves[2].priority; }).workplan.at(-1).id, "2.1");
});

test("each hypothesis map check fires on an input made to trigger it, and not on the good map", () => {
  const set = (index, field, value) => change((input) => { input.leaves[index][field] = value; });
  assert.ok(has(set(0, "hypothesis", ""), "blocker", "1.1", /no hypothesis/));
  assert.ok(has(set(0, "hypothesis", "Renewal prices fell by 3%?"), "major", "1.1", /is a question/));
  assert.ok(has(set(0, "hypothesis", "Did renewal prices fall by 3%"), "major", "1.1", /is a question/));
  assert.ok(has(set(0, "hypothesis", "Renewal pricing"), "major", "1.1", /names a topic/));
  for (const soft of ["Renewal prices might have fallen on large contracts", "Renewal pricing is a factor in the fall", "Discounts contributed to the fall in margin", "Renewal prices are important to margin"]) assert.ok(has(set(0, "hypothesis", soft), "major", "1.1", /cannot be false/), soft);
  // The month of May is not the word "may".
  assert.equal(set(0, "hypothesis", "Renewal prices fell by 3% after the price review in May 2026.").checks.length, 0);
  assert.ok(has(set(0, "disprovedIf", ""), "major", "1.1", /would disprove/));
  assert.ok(has(set(0, "disprovedIf", "Renewal prices did not fall."), "minor", "1.1", /has no number/));
  assert.ok(has(set(0, "analysis", "TBD"), "major", "1.1", /No analysis is named/));
  assert.ok(has(set(0, "dataSource", null), "major", "1.1", /analysis has no data source/));
  assert.ok(has(set(0, "dataSource", "Internal data"), "minor", "1.1", /does not say where the data is/));
  assert.ok(has(set(0, "owner", "?"), "major", "1.1", /No owner is named/));
  assert.ok(has(set(0, "owner", "Commercial team"), "minor", "1.1", /is a group/));
  assert.ok(has(set(0, "priority", ""), "major", "1.1", /priority is not set/));
  assert.ok(has(set(0, "due", ""), "minor", "1.1", /no due date/));
  assert.ok(has(change((input) => { input.dayOneAnswer = ""; }), "major", "day one answer", /no day one answer/));
  assert.ok(has(change((input) => { input.dayOneAnswer = "Did hours per site rise?"; }), "major", "day one answer", /is a question/));
  const allHigh = change((input) => { for (const leaf of input.leaves) leaf.priority = "high"; });
  assert.ok(has(allHigh, "major", "all", /All 5 leaves are High/));
  assert.equal(allHigh.workplan[0].priority, "High", "the priority is read whatever its case");
  const mostHigh = change((input) => { input.leaves[0].priority = "High"; });
  assert.ok(has(mostHigh, "minor", "all", /3 of 5 leaves are High/));
  assert.equal(mostHigh.passed, true);
  assert.equal(map.compute(good).checks.length, 0);
});

test("the hypothesis map refuses input it cannot read", () => {
  assert.throws(() => map.compute([]), /JSON object/);
  assert.throws(() => map.compute({ leaves: [{ id: "1" }] }), /Give "keyQuestion"/);
  assert.throws(() => map.compute({ keyQuestion: "Why?", leaves: [] }), /Give "leaves"/);
  assert.throws(() => map.compute({ keyQuestion: "Why?", leaves: [{ hypothesis: "Prices fell by 3%." }] }), /Leaf 1 has no id/);
  assert.throws(() => change((input) => { input.leaves[1].id = "1.1"; }), /Two leaves have the id "1\.1"/);
  assert.throws(() => change((input) => { input.leaves[0].priority = "Urgent"; }), /priority "Urgent"\. Use "High", "Medium" or "Low"/);
  assert.throws(() => change((input) => { input.leaves[0].due = "end of January"; }), /due date "end of January"\. Give a date as YYYY-MM-DD/);
});

test("the hypothesis map script runs from the command line and writes the workplan", () => {
  const plain = runShipped("hypothesis-map", "hypothesis-map.mjs", { "map.json": good }, ["map.json"]);
  const withFile = runShipped("hypothesis-map", "hypothesis-map.mjs", { "map.json": good }, ["map.json", "--out", "workplan.csv"]);
  const again = runShipped("hypothesis-map", "hypothesis-map.mjs", { "map.json": good }, ["map.json", "--out", "workplan.csv"]);
  const weak = runShipped("hypothesis-map", "hypothesis-map.mjs", { "map.json": draft }, ["map.json"]);
  const broken = runShipped("hypothesis-map", "hypothesis-map.mjs", { "map.json": "{" }, ["map.json"]);
  const wrongFile = runShipped("hypothesis-map", "hypothesis-map.mjs", { "map.json": good }, ["map.json", "--out", "workplan.xlsx"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().passed, true);
    assert.equal(plain.json().file, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    const table = withFile.read("workplan.csv").toString();
    assert.equal(table, map.workplanTable(map.compute(good)));
    assert.ok(withFile.read("workplan.csv").equals(again.read("workplan.csv")), "the same bytes on two runs");
    const rows = table.trim().split("\n");
    assert.equal(rows.length, 6);
    assert.equal(rows[0], '"#","Leaf","Hypothesis","Disproved if","Analysis","Data source","Priority","Owner","Due"');
    assert.match(rows[1], /^"1","2\.1","Hours per site rose by more than 10% on the 40 sites won in 2025, and by less than 2% on older sites\.",/);
    assert.match(rows[1], /"Timesheet system, weekly hours by site, 2025 and 2026","High","Operations analyst","2027-01-15"$/);
    assert.equal(weak.status, 0, "a weak map is a result, not an error");
    assert.equal(weak.json().passed, false);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(wrongFile.status, 1);
    assert.match(wrongFile.stderr, /ends with \.csv/);
  } finally {
    for (const run of [plain, withFile, again, weak, broken, wrongFile]) cleanUp(run);
  }
});

test("the hypothesis map worked example shows the draft the tests use and quotes what the script returns", () => {
  for (const leaf of draft.leaves) assert.ok(example.includes(`| ${leaf.id} | ${leaf.hypothesis} | | ${leaf.analysis} | ${leaf.dataSource ?? ""}`.trimEnd()), leaf.id);
  assert.match(example, /24 findings on this draft and does not pass it: 1 blocker, 14 major and 9 minor/);
  assert.match(example, /no findings: 5 leaves, 2 High, 1 Medium and 2 Low/);
  for (const row of map.compute(good).workplan) assert.ok(example.includes(`| ${row.order} | ${row.id} | ${row.hypothesis} | ${row.disprovedIf} | ${row.priority} | ${row.owner} | ${row.due} |`), row.id);
});
