import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const roadmap = await loadScript("implementation-roadmap", "implementation-roadmap.mjs");

const m = (id, name, workstream, date, owner, done, dependsOn = [], more = {}) => ({ id, name, workstream, date, ...(owner ? { owner } : {}), ...(done ? { done } : {}), ...(dependsOn.length ? { dependsOn } : {}), ...more });
// The worked example, done correctly.
const warehouse = {
  title: "Warehouse system roll-out", start: "2027-01-04", quickWinDays: 90, period: "month", maxPerPeriod: 4,
  workstreams: ["Process", "Data", "System", "People"],
  milestones: [
    m("M1", "Stock accuracy in aisle 4 reaches 98%", "Process", "2027-02-26", "Warehouse manager", "Two weekly counts in aisle 4 match the stock record at 98% or more.", [], { quickWin: true }),
    m("M2", "Item and location data cleaned", "Data", "2027-03-19", "Master data lead", "Every active item has one location and one unit of measure."),
    m("M3", "System configured and tested", "System", "2027-04-30", "IT delivery manager", "The test team signs off all 40 test cases.", ["M2"], { leadDays: 30 }),
    m("M4", "Shift leaders trained", "People", "2027-05-21", "Training lead", "All 12 shift leaders pass the practical test.", ["M3"], { leadDays: 14 }),
    m("M5", "First warehouse goes live", "System", "2027-06-14", "Operations director", "One full week of orders is picked from the new system.", ["M3", "M4"], { leadDays: 14 }),
    m("M6", "Paper pick lists withdrawn", "Process", "2027-07-12", "Warehouse manager", "No paper pick list is printed for two weeks.", ["M5"], { leadDays: 21 }),
    m("M7", "Second warehouse goes live", "System", "2027-09-06", "Operations director", "One full week of orders is picked from the new system.", ["M5"], { leadDays: 60 }),
  ],
};
// The worked example's first draft.
const draft = {
  title: "Warehouse system roll-out", start: "2027-01-04",
  workstreams: ["Process", "Data", "System", "People"],
  milestones: [
    m("M1", "Kick-off held", "Process", "2027-01-15", "Programme manager", null),
    m("M2", "System configured", "System", "2027-06-04", "IT delivery manager", null, ["M9"]),
    m("M3", "Testing complete", "System", "2027-06-11", "IT delivery manager", "The test team signs off all 40 test cases.", ["M2"]),
    m("M4", "Staff trained", "People", "2027-06-25", null, null, ["M3"]),
    m("M5", "First warehouse goes live", "System", "2027-06-14", "Operations director", null, ["M3", "M4"]),
    m("M6", "Paper pick lists withdrawn", "Process", "2027-06-28", "Warehouse manager", null, ["M5"]),
    m("M7", "Second warehouse goes live", "System", "2027-09-06", "Operations director", null, ["M5"]),
  ],
};
const levels = (result) => ["blocker", "major", "minor"].map((level) => result.checks.filter((check) => check.level === level).length);
const has = (result, pattern, level) => result.checks.some((check) => (!level || check.level === level) && pattern.test(check.message));
const change = (id, changes, more = {}) => ({ ...warehouse, ...more, milestones: warehouse.milestones.map((item) => (item.id === id ? { ...item, ...changes } : item)) });
const days = (from, to) => Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86_400_000);

test("the roadmap check passes the good roadmap of its worked example, with the slack and the critical path it states", () => {
  const result = roadmap.compute(warehouse);
  assert.deepEqual([result.milestones, result.workstreams, result.checks.length, result.passed, result.smallestSlack], [7, ["Process", "Data", "System", "People"], 0, true, 7]);
  assert.deepEqual(result.table.map((row) => [row.id, row.day, row.lastDependency, row.leadDays, row.slack, row.critical, row.period]), [
    ["M1", 53, null, 0, 53, false, "2027-02"],
    ["M2", 74, null, 0, 74, true, "2027-03"],
    ["M3", 116, "M2", 30, 12, true, "2027-04"],
    ["M4", 137, "M3", 14, 7, true, "2027-05"],
    ["M5", 161, "M4", 14, 10, true, "2027-06"],
    ["M6", 189, "M5", 21, 7, true, "2027-07"],
    ["M7", 245, "M5", 60, 24, false, "2027-09"],
  ]);
  assert.deepEqual(result.criticalPath, { milestones: ["M2", "M3", "M4", "M5", "M6"], length: 5, end: "2027-07-12", totalSlack: 110, tightest: { id: "M4", slack: 7 } });
  assert.deepEqual(result.quickWinsInWindow, ["M1"]);
  assert.deepEqual(result.periods.map((item) => item.milestones), [1, 1, 1, 1, 1, 1, 1]);
  assert.deepEqual(result.table[4], { id: "M5", name: "First warehouse goes live", workstream: "System", owner: "Operations director", date: "2027-06-14", day: 161, dependsOn: ["M3", "M4"], lastDependency: "M4", leadDays: 14, slack: 10, period: "2027-06", quickWin: false, done: "One full week of orders is picked from the new system.", critical: true });
  // The slack by another route: calendar days between the two dates, less the days of work.
  const dateOf = Object.fromEntries(warehouse.milestones.map((item) => [item.id, item.date]));
  for (const item of warehouse.milestones) {
    const from = (item.dependsOn ?? []).map((dep) => dateOf[dep]).sort().at(-1) ?? warehouse.start;
    assert.equal(result.table.find((row) => row.id === item.id).slack, days(from, item.date) - (item.leadDays ?? 0), item.id);
  }
  // The critical path by another route: list every chain, keep the longest, then the one with least slack.
  const slackOf = Object.fromEntries(result.table.map((row) => [row.id, row.slack]));
  const chains = (item) => ((item.dependsOn ?? []).length ? item.dependsOn.flatMap((dep) => chains(warehouse.milestones.find((other) => other.id === dep)).map((chain) => [...chain, item.id])) : [[item.id]]);
  const all = warehouse.milestones.flatMap(chains).map((chain) => ({ chain, slack: chain.reduce((sum, id) => sum + slackOf[id], 0) }));
  all.sort((a, b) => b.chain.length - a.chain.length || a.slack - b.slack);
  assert.deepEqual([all[0].chain, all[0].slack], [result.criticalPath.milestones, result.criticalPath.totalSlack]);
  assert.deepEqual([all[1].chain, all[1].slack], [["M2", "M3", "M4", "M5", "M7"], 127]);
});

test("the roadmap check fails the first draft of its worked example", () => {
  const result = roadmap.compute(draft);
  assert.equal(result.passed, false);
  assert.deepEqual(levels(result), [2, 9, 0]);
  assert.deepEqual(result.periods, [{ period: "2027-01", milestones: 1 }, { period: "2027-06", milestones: 5 }, { period: "2027-09", milestones: 1 }]);
  assert.deepEqual([result.quickWinsInWindow, result.smallestSlack, result.maxPerPeriod, result.quickWinDays, result.period], [[], -11, 4, 90, "month"]);
  for (const [level, expected] of [
    ["blocker", /"M2 System configured" depends on "M9", which is not a milestone in the list/],
    ["blocker", /"M5 First warehouse goes live" is dated 2027-06-14, before "M4 Staff trained" \(2027-06-25\), which it depends on/],
    ["major", /"M1 Kick-off held" has no done criterion\. Without a criterion, no one can say that it is reached\.$/],
    ["major", /"M4 Staff trained" has no owner and no done criterion\. One role or person must answer for it\. Without a criterion/],
    ["major", /The workstream "Data" has no milestone/],
    ["major", /5 milestones land in 2027-06\. More than 4 in one month/],
    ["major", /No milestone is marked as a quick win\. The roadmap shows no result in the first 90 days/],
  ]) assert.ok(has(result, expected, level), String(expected));
  assert.equal(result.checks.filter((check) => /has no (owner and no )?done criterion/.test(check.message)).length, 6);
});

test("each roadmap check fires on an input made to trigger it, and not on the good roadmap", () => {
  const good = roadmap.compute(warehouse);
  const fires = (input, pattern, level) => {
    assert.ok(!has(good, pattern), `the good roadmap does not raise ${pattern}`);
    const result = roadmap.compute(input);
    assert.ok(has(result, pattern, level), `${level} ${pattern} in ${JSON.stringify(result.checks)}`);
    assert.equal(result.passed, !result.checks.some((check) => check.level !== "minor"));
    return result;
  };
  const only = (input, level, pattern) => {
    const result = fires(input, pattern, level);
    assert.equal(result.checks.length, 1, JSON.stringify(result.checks));
    return result;
  };
  // Dependencies.
  assert.deepEqual(only(change("M3", { dependsOn: ["M2", "M9"] }), "blocker", /"M3 System configured and tested" depends on "M9", which is not a milestone/).table[2].dependsOn, ["M2"]);
  const cycle = fires(change("M2", { dependsOn: ["M5"] }), /The dependencies form a cycle: M2 needs M5 needs M3 needs M2\. No milestone in it can be reached first/, "blocker");
  assert.deepEqual(cycle.table[2].dependsOn, [], "the link that closes the cycle is left out");
  only(change("M1", { dependsOn: ["M1"] }), "blocker", /The dependencies form a cycle: M1 needs M1\./);
  const early = fires(change("M4", { date: "2027-04-23" }), /"M4 Shift leaders trained" is dated 2027-04-23, before "M3 System configured and tested" \(2027-04-30\), which it depends on/, "blocker");
  assert.deepEqual([early.checks.length, early.table[3].slack], [1, -21]);
  assert.equal(roadmap.compute(change("M4", { date: "2027-04-30", leadDays: 0 })).checks.length, 0, "the same day as a dependency is allowed");
  assert.equal(only(change("M4", { date: "2027-05-07" }), "major", /"M4 Shift leaders trained" needs 14 days after "M3 System configured and tested" and has 7\. Move its date by 7 days, or cut the work/).table[3].slack, -7);
  only(change("M2", { leadDays: 80 }), "major", /"M2 Item and location data cleaned" needs 80 days after the start and has 74\. Move its date by 6 days/);
  only(change("M2", { date: "2026-12-18" }), "major", /"M2 Item and location data cleaned" is dated 2026-12-18, before the start on 2027-01-04/);
  only({ ...warehouse, milestones: warehouse.milestones.map(({ dependsOn, leadDays, ...item }) => item) }, "minor", /No milestone depends on another\. A plan of this size has dependencies/);
  assert.equal(roadmap.compute({ ...warehouse, milestones: warehouse.milestones.map(({ dependsOn, leadDays, ...item }) => item) }).criticalPath, null);
  // Owners, criteria and workstreams.
  only(change("M6", { owner: " " }), "major", /"M6 Paper pick lists withdrawn" has no owner\. One role or person must answer for it\.$/);
  only(change("M6", { done: null }), "major", /"M6 Paper pick lists withdrawn" has no done criterion\./);
  only(change("M5", { workstream: "" }), "major", /"M5 First warehouse goes live" names no workstream/);
  fires(change("M4", { workstream: "Training" }), /"M4 Shift leaders trained" names the workstream "Training", which is not in the workstreams list/, "blocker");
  fires(change("M4", { workstream: "Training" }), /The workstream "People" has no milestone/, "major");
  only({ ...warehouse, workstreams: [...warehouse.workstreams, "Finance"] }, "major", /The workstream "Finance" has no milestone\. No one can see whether it moves/);
  assert.equal(roadmap.compute(change("M4", { workstream: "people" })).table[3].workstream, "People");
  const { workstreams, ...unlisted } = warehouse;
  assert.deepEqual([roadmap.compute(unlisted).workstreams, roadmap.compute(unlisted).checks], [["Process", "Data", "System", "People"], []]);
  only({ ...unlisted, milestones: unlisted.milestones.map((item, index) => ({ ...item, workstream: `Stream ${index + 1}` })) }, "minor", /The roadmap has 7 workstreams\. The method asks for 3 to 6/);
  // Too many in one period.
  only({ ...warehouse, period: "quarter", maxPerPeriod: 2 }, "major", /3 milestones land in 2027-Q2\. More than 2 in one quarter/);
  assert.deepEqual(roadmap.compute({ ...warehouse, period: "quarter" }).periods, [{ period: "2027-Q1", milestones: 2 }, { period: "2027-Q2", milestones: 3 }, { period: "2027-Q3", milestones: 2 }]);
  fires(change("M7", { date: "2027-07-30", leadDays: 0 }, { maxPerPeriod: 1 }), /2 milestones land in 2027-07\. More than 1 in one month/, "major");
  // Quick wins.
  only(change("M1", { quickWin: false }), "major", /No milestone is marked as a quick win\. The roadmap shows no result in the first 90 days/);
  only({ ...warehouse, quickWinDays: 30 }, "major", /No quick win lands in the first 30 days\. The first one, "M1 Stock accuracy in aisle 4 reaches 98%", is on day 53\. Bring one result forward/);
  assert.deepEqual(roadmap.compute(change("M1", { date: "2027-04-04" })).quickWinsInWindow, ["M1"], "day 90 is in the window");
  only(change("M1", { date: "2027-04-05" }), "major", /No quick win lands in the first 90 days\. The first one, .*, is on day 91/);
  for (const name of ["Kick-off workshop held", "Programme plan approved", "Governance forum set up", "Mobilisation complete"]) only(change("M1", { name }), "minor", /The quick win "M1 .*" reads as an activity, not a result/);
  assert.equal(roadmap.compute(change("M2", { name: "Data plan approved" })).checks.length, 0, "the word test applies to quick wins only");
});

test("the roadmap script refuses input it cannot read", () => {
  const refuses = (input, pattern) => assert.throws(() => roadmap.compute(input), (error) => error instanceof Error && pattern.test(error.message), String(pattern));
  refuses([], /must be a JSON object with "start" and a "milestones" list/);
  refuses({ start: "2027-01-04", milestones: [] }, /Give "milestones"/);
  refuses({ milestones: warehouse.milestones }, /Give "start": the date the programme starts/);
  refuses({ ...warehouse, start: "4 January 2027" }, /The start "4 January 2027" is not a date\. Write it as YYYY-MM-DD/);
  refuses(change("M3", { date: "2027-02-30" }), /The date of milestone M3 "2027-02-30" is not a date/);
  refuses(change("M3", { date: "30\/04\/2027" }), /The date of milestone M3 "30\/04\/2027" is not a date/);
  refuses(change("M3", { date: 20270430 }), /The date of milestone M3 "20270430" is not a date/);
  refuses(change("M3", { date: "" }), /Milestone M3 has no date\. A milestone is a dated event/);
  refuses(change("M3", { id: "" }), /Milestone 3 has no id/);
  refuses(change("M3", { name: null }), /Milestone M3 has no name/);
  refuses(change("M3", { id: "m2" }), /Two milestones have the id "m2"/);
  refuses(change("M3", { dependsOn: "M2" }), /Milestone M3: "dependsOn" must be a list of milestone ids/);
  refuses(change("M3", { leadDays: -1 }), /Milestone M3 has the leadDays "-1"/);
  refuses({ ...warehouse, quickWinDays: 0 }, /quickWinDays must be a number of days above 0/);
  refuses({ ...warehouse, maxPerPeriod: 1.5 }, /maxPerPeriod must be a whole number of 1 or more/);
  refuses({ ...warehouse, period: "week" }, /The period "week" is not known\. Use "month" or "quarter"/);
  refuses({ ...warehouse, workstreams: "Process" }, /"workstreams" must be a list of names/);
});

test("the roadmap gantt chart and workbook carry the milestones, the critical path and formulas with the computed values", () => {
  const result = roadmap.compute(warehouse);
  assert.equal(roadmap.mermaid(result), `gantt
  title Warehouse system roll-out
  dateFormat YYYY-MM-DD
  axisFormat %b %Y
  section Process
  M1 Stock accuracy in aisle 4 reaches 98% (quick win) :milestone, m1, 2027-02-26, 0d
  M6 Paper pick lists withdrawn :crit, milestone, m6, 2027-07-12, 0d
  section Data
  M2 Item and location data cleaned :crit, milestone, m2, 2027-03-19, 0d
  section System
  M3 System configured and tested :crit, milestone, m3, 2027-04-30, 0d
  M5 First warehouse goes live :crit, milestone, m5, 2027-06-14, 0d
  M7 Second warehouse goes live :milestone, m7, 2027-09-06, 0d
  section People
  M4 Shift leaders trained :crit, milestone, m4, 2027-05-21, 0d
`);
  assert.match(roadmap.mermaid(roadmap.compute({ title: "Phase 1: pilot, then scale", start: "2027-01-04", milestones: [{ id: "A", name: "Go-live: site 1; site 2", date: "2027-02-01" }] })), /^gantt\n {2}title Phase 1 pilot then scale\n.*\n.*\n {2}section No workstream\n {2}A Go-live site 1 site 2 :milestone, m1, 2027-02-01, 0d\n$/);

  const buffer = roadmap.toWorkbook(result);
  const files = unzip(buffer);
  assert.match(files["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Milestones" sheetId="2"[^>]*\/><sheet name="Periods" sheetId="3"/);
  const cells = formulas(buffer);
  const at = (sheet, cell) => cells.find(([file, name]) => file === `xl/worksheets/sheet${sheet}.xml` && name === cell)?.slice(2);
  assert.deepEqual(at(2, "F4"), ["DATEVALUE(E4)-DATEVALUE(Summary!$B$3)", 116]);
  assert.deepEqual(at(2, "I4"), ["MAX(0,F3)", 74]);
  assert.deepEqual(at(2, "J4"), ["F4-I4-H4", 12]);
  assert.deepEqual(at(2, "I6"), ["MAX(0,F4,F5)", 137]);
  assert.deepEqual(at(2, "J6"), ["F6-I6-H6", 10]);
  assert.deepEqual([at(2, "I2"), at(2, "J2")], [undefined, ["F2-I2-H2", 53]]);
  assert.deepEqual(["J2", "J3", "J4", "J5", "J6", "J7", "J8"].map((cell) => at(2, cell)[1]), [53, 74, 12, 7, 10, 7, 24]);
  assert.deepEqual(at(1, "B4"), ["COUNTA(Milestones!A2:A8)", 7]);
  assert.deepEqual(at(1, "B6"), ["MIN(Milestones!J2:J8)", 7]);
  assert.deepEqual(at(1, "B7"), ['COUNTIF(Milestones!J2:J8,"<0")', 0]);
  assert.deepEqual(at(1, "B9"), ['COUNTIFS(Milestones!L2:L8,"yes",Milestones!F2:F8,">=0",Milestones!F2:F8,"<="&B8)', 1]);
  assert.deepEqual(at(1, "B10"), ["MAX(Periods!B2:B8)", 1]);
  assert.deepEqual(at(1, "B14"), ['COUNTIF(Milestones!M2:M8,"yes")', 5]);
  assert.deepEqual(at(1, "B15"), ['SUMIF(Milestones!M2:M8,"yes",Milestones!J2:J8)', 110]);
  assert.deepEqual(at(3, "B2"), ["SUMPRODUCT(--(Milestones!K2:K8=A2))", 1]);
  assert.equal(cells.length, 7 + 5 + 7 + 7 + 7);
  assert.match(files["xl/worksheets/sheet1.xml"], /M2 &gt; M3 &gt; M4 &gt; M5 &gt; M6/);
  assert.match(files["xl/worksheets/sheet1.xml"], /No check raised a finding\./);
  assert.ok(buffer.equals(roadmap.toWorkbook(roadmap.compute(warehouse))), "two runs give the same bytes");
  const weak = roadmap.toWorkbook(roadmap.compute(draft));
  const weakCells = formulas(weak);
  const weakAt = (sheet, cell) => weakCells.find(([file, name]) => file === `xl/worksheets/sheet${sheet}.xml` && name === cell)?.slice(2);
  assert.deepEqual([weakAt(1, "B6")[1], weakAt(1, "B7")[1], weakAt(1, "B9")[1], weakAt(1, "B10")[1], weakAt(3, "B3")[1]], [-11, 1, 0, 5, 5]);
  assert.deepEqual(weakAt(2, "I3"), undefined, "a dependency that does not exist is not in a formula");
  assert.match(unzip(weak)["xl/worksheets/sheet1.xml"], /blocker: &quot;M2 System configured&quot; depends on &quot;M9&quot;/);
});

test("the roadmap script runs from the command line and writes the workbook and the gantt chart", () => {
  const plain = runShipped("implementation-roadmap", "implementation-roadmap.mjs", { "roadmap.json": warehouse }, ["roadmap.json"]);
  const withFile = runShipped("implementation-roadmap", "implementation-roadmap.mjs", { "roadmap.json": warehouse }, ["roadmap.json", "--out", "roadmap.xlsx"]);
  const weak = runShipped("implementation-roadmap", "implementation-roadmap.mjs", { "roadmap.json": draft }, ["roadmap.json"]);
  const broken = runShipped("implementation-roadmap", "implementation-roadmap.mjs", { "roadmap.json": "{" }, ["roadmap.json"]);
  const undated = runShipped("implementation-roadmap", "implementation-roadmap.mjs", { "roadmap.json": { milestones: [{ id: "M1", name: "Go-live" }] } }, ["roadmap.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().passed, true);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.deepEqual(withFile.json().criticalPath.milestones, ["M2", "M3", "M4", "M5", "M6"]);
    assert.ok(withFile.read("roadmap.xlsx").equals(roadmap.toWorkbook(roadmap.compute(warehouse))), "the file is the workbook of the same input");
    assert.equal(withFile.read("roadmap.mmd").toString(), roadmap.mermaid(roadmap.compute(warehouse)));
    assert.equal(weak.status, 0, "a weak roadmap is a result, not an error");
    assert.equal(weak.json().passed, false);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(undated.status, 1);
    assert.match(undated.stderr, /Give "start"/);
  } finally {
    for (const run of [plain, withFile, weak, broken, undated]) cleanUp(run);
  }
});

test("the roadmap worked example shows the input the tests use and quotes what the script returns", () => {
  const example = workedExample("implementation-roadmap");
  assert.deepEqual(JSON.parse(example.match(/```json\n([\s\S]+?)\n```/)[1]), warehouse);
  const [wrong, right] = example.split("## The same roadmap done correctly");
  for (const item of draft.milestones) assert.ok(wrong.includes(`| ${item.id} | ${item.name} | ${item.workstream} | ${item.date} | ${item.owner ?? ""} | ${item.done ?? ""} | ${(item.dependsOn ?? []).join(", ")} |`.replace(/ {2,}/g, " ")), item.id);
  for (const figure of ["Workstreams: Process, Data, System, People.", "Five milestones land in June 2027", "M5 is dated 14 June. M4, which it depends on, is dated 25 June", "Six milestones have no done criterion, and one has no owner", "11 findings on this draft and does not pass it: 2 blocker and 9 major"]) assert.ok(wrong.includes(figure), figure);
  const result = roadmap.compute(warehouse);
  for (const row of result.table) assert.ok(right.includes(`| ${row.id} | ${row.name}${row.quickWin ? " (quick win)" : ""} | ${row.workstream} | ${row.date} | ${row.day} | ${row.lastDependency ?? ""} | ${row.leadDays} | ${row.slack} |`.replace(/ {2,}/g, " ")), row.id);
  for (const figure of ["no findings: 7 milestones in 4 workstreams, no more than 1 in any month, and 1 quick win in the first 90 days", "For M4: day 137 less day 116 less 14 days gives 7", "Critical path: M2, M3, M4, M5, M6", "with 5 milestones, and it ends on 2027-07-12", "The tightest milestones on it are M4 and M6, with 7 days of slack each", "The smallest slack in the plan is 7 days", "Quick win: M1, on day 53", "The training has 7 days in hand before its date, and the go-live has 10 days in hand after the training"]) assert.ok(right.includes(figure), figure);
  assert.deepEqual(result.table.filter((row) => row.critical && row.slack === 7).map((row) => row.id), ["M4", "M6"]);
});
