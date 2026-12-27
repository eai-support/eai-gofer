import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const chain = await loadScript("value-chain", "value-chain.mjs");
const example = workedExample("value-chain");
// The worked example, done correctly: the input is the json block the example shows.
const carrier = JSON.parse(example.match(/```json\n([\s\S]+?)\n```/)[1]);
// The worked example's first draft: the ledger by department, every row a strength.
const draft = {
  title: "Parcel carrier: value chain", unit: "AUD million",
  activities: [["Operations", "primary", 138.6], ["Sales team", "primary", 7.2], ["Customer service department", "primary", 5.4], ["IT", "support", 9.0], ["HR", "support", 3.6], ["Fleet", "support", 9.0], ["Finance", "support", 5.4]].map(([name, type, cost]) => ({ name, type, cost, rating: "strength" })),
};
const levels = (result) => ["blocker", "major", "minor"].map((level) => result.checks.filter((check) => check.level === level).length);
const has = (result, pattern, level) => result.checks.some((check) => (!level || check.level === level) && pattern.test(check.message));
const change = (name, changes) => ({ ...carrier, activities: carrier.activities.map((activity) => (activity.name === name ? { ...activity, ...changes } : activity)) });
const close = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: ${actual} against ${expected}`);

test("the value chain script gives the shares of cost its worked example states", () => {
  const result = chain.compute(carrier);
  assert.deepEqual(result.activities.map((activity) => [activity.name, activity.type, activity.cost, activity.share, activity.rating]), [
    ["Pickup", "primary", 21.6, 0.12, "parity"],
    ["Sorting", "primary", 27, 0.15, "advantage"],
    ["Line haul", "primary", 32.4, 0.18, "parity"],
    ["Last-mile delivery", "primary", 57.6, 0.32, "leakage"],
    ["Marketing and sales", "primary", 7.2, 0.04, "parity"],
    ["Service", "primary", 5.4, 0.03, "leakage"],
    ["Technology", "support", 9, 0.05, "parity"],
    ["People", "support", 3.6, 0.02, "leakage"],
    ["Fleet purchasing and maintenance", "support", 9, 0.05, "advantage"],
    ["Firm infrastructure", "support", 5.4, 0.03, "parity"],
  ]);
  assert.deepEqual([result.mode, result.unit, result.totalCost, result.statedTotal, result.allocated, result.unallocated, result.unallocatedShare], ["cost", "AUD million", 180, true, 178.2, 1.8, 0.01]);
  assert.deepEqual(result.byRating, { advantage: { activities: 2, cost: 36, share: 0.2 }, parity: { activities: 5, cost: 75.6, share: 0.42 }, leakage: { activities: 3, cost: 66.6, share: 0.37 }, notRated: { activities: 0, cost: 0, share: 0 } });
  assert.deepEqual(result.byType, { primary: { activities: 6, cost: 151.2, share: 0.84 }, support: { activities: 4, cost: 27, share: 0.15 } });
  assert.deepEqual(result.largest, { name: "Last-mile delivery", cost: 57.6, share: 0.32 });
  assert.equal(result.activities[0].benchmark, "Cost per pickup stop, AUD: 6.2 against 6 (Carrier cost survey 2026)");
  assert.equal(result.activities[4].benchmark, "Sales cost as a share of revenue: 4.0% against 3.9% (annual reports of three listed peers)");
  assert.deepEqual(result.checks, [{ level: "minor", message: "1% of the cost is in no activity: Insurance excess and legal costs of AUD 1.8 million are not allocated. Say so beside the table." }]);
  assert.equal(result.passed, true);

  // By another route: the leakage share is one less the other shares and the gap, and each group adds up from the input.
  const costOf = (test) => carrier.activities.filter(test).reduce((sum, activity) => sum + activity.cost, 0);
  close(result.byRating.leakage.share, 1 - result.byRating.advantage.share - result.byRating.parity.share - result.unallocatedShare, "leakage share");
  close(result.byRating.leakage.share, costOf((activity) => activity.rating === "leakage") / 180, "leakage share from the input");
  close(result.byType.primary.share + result.byType.support.share + result.unallocatedShare, 1, "the types and the gap make the whole");
  close(result.activities.reduce((sum, activity) => sum + activity.share, 0), 178.2 / 180, "the shares add to the allocated share");
});

test("the value chain check fails the first draft of its worked example", () => {
  const result = chain.compute(draft);
  assert.equal(result.passed, false);
  assert.equal(result.checks.length, 23);
  assert.deepEqual(levels(result), [0, 9, 14]);
  assert.deepEqual(result.activities.map((activity) => [activity.cost, activity.share, activity.rating]), [[138.6, 0.7778, "advantage"], [7.2, 0.0404, "advantage"], [5.4, 0.0303, "advantage"], [9, 0.0505, "advantage"], [3.6, 0.0202, "advantage"], [9, 0.0505, "advantage"], [5.4, 0.0303, "advantage"]]);
  assert.deepEqual([result.totalCost, result.statedTotal, result.allocated, result.unallocated, result.byRating.advantage], [178.2, false, 178.2, 0, { activities: 7, cost: 178.2, share: 1 }]);
  for (const [level, expected] of [
    ["minor", /No total cost is given, so the shares are of the activities listed/],
    ["major", /All 7 activities are rated a source of advantage\. No firm leads its competitors in every activity/],
    ["major", /"Operations" is rated advantage with no evidence/],
    ["major", /"Operations" is the largest activity, with 77\.8% of cost, and has no benchmark/],
    ["minor", /"Fleet" is rated advantage with no benchmark\. The rating is a comparison, so say against whom/],
    ["minor", /"Customer service department" reads as a department, not an activity/],
    ["minor", /"IT" reads as a department/],
    ["minor", /"Operations" holds 77\.8% of cost\. An activity that holds half the cost hides where the money goes/],
    ["minor", /7 activities have no cost driver: "Operations", "Sales team", "Customer service department", "IT", "HR", "Fleet", "Finance"/],
  ]) assert.ok(has(result, expected, level), String(expected));
  assert.ok(!has(result, /"Fleet" reads as a department/));
});

test("each value chain check fires on an input made to trigger it, and not on the good chain", () => {
  const good = chain.compute(carrier);
  const fires = (input, pattern, level) => {
    assert.ok(!has(good, pattern), `the good chain does not raise ${pattern}`);
    const result = chain.compute(input);
    assert.ok(has(result, pattern, level), `${level} ${pattern} in ${JSON.stringify(result.checks)}`);
    assert.equal(result.passed, level === "minor" && result.checks.every((check) => check.level === "minor"));
    return result;
  };
  const { gapNote, ...noNote } = carrier;
  fires(noNote, /The activities add up to 178\.2 AUD million, and the total is 180 AUD million\. 1% of the cost is in no activity\. Find it, or give the reason in "gapNote"/, "major");
  fires({ ...noNote, totalCost: 200 }, /10\.9% of the cost is in no activity/, "major");
  assert.ok(!has(chain.compute({ ...noNote, totalCost: 179 }), /in no activity/), "a gap under half a percent is rounding");
  const over = fires({ ...carrier, totalCost: 170 }, /The activities add up to 178\.2 AUD million, above the total of 170 AUD million\. A cost is counted in two activities, or the total is wrong/, "blocker");
  assert.deepEqual([over.unallocated, over.unallocatedShare], [-8.2, -0.0482]);
  const { totalCost, gapNote: note, ...noTotal } = carrier;
  const derived = fires(noTotal, /No total cost is given, so the shares are of the activities listed/, "minor");
  assert.deepEqual([derived.totalCost, derived.statedTotal, derived.unallocated, derived.activities[3].share], [178.2, false, 0, 0.3232]);
  fires({ ...carrier, activities: carrier.activities.filter((activity) => activity.type === "primary") }, /The chain has no support activity\. Support activities carry cost that the primary activities depend on/, "major");
  fires({ ...carrier, activities: carrier.activities.filter((activity) => activity.type === "support") }, /The chain has no primary activity/, "major");
  fires({ ...carrier, activities: carrier.activities.map(({ benchmark, ...activity }) => ({ ...activity, rating: "parity" })) }, /All 10 activities have the rating "parity"\. A chain with one rating points to no activity/, "major");
  fires(change("Sorting", { rating: "" }), /"Sorting" is not rated\. Mark it a source of advantage, at parity, or leakage/, "major");
  assert.deepEqual(chain.compute(change("Sorting", { rating: null })).byRating.notRated, { activities: 1, cost: 27, share: 0.15 });
  fires(change("Sorting", { evidence: " " }), /"Sorting" is rated advantage with no evidence\. State the fact the rating rests on/, "major");
  fires(change("Last-mile delivery", { benchmark: null }), /"Last-mile delivery" is the largest activity, with 32% of cost, and has no benchmark\. The rating of the largest cost must rest on a comparison/, "major");
  fires(change("Sorting", { benchmark: "" }), /"Sorting" is rated advantage with no benchmark\. The rating is a comparison, so say against whom/, "minor");
  assert.equal(chain.compute(change("Pickup", { benchmark: undefined })).checks.length, 1, "a small activity at parity can stand without a benchmark");
  fires(change("Sorting", { rating: "leakage" }), /"Sorting" is rated leakage, but its benchmark shows it ahead of the peer figure \(Parcels sorted per labour hour: 410 against 330 \(Carrier cost survey 2026\)\)/, "major");
  fires(change("Last-mile delivery", { rating: "strength" }), /"Last-mile delivery" is rated advantage, but its benchmark shows it behind the peer figure/, "major");
  assert.equal(chain.compute(change("Technology", { rating: "advantage" })).checks.length, 1, "equal figures contradict no rating");
  fires(change("People", { name: "HR" }), /"HR" reads as a department, not an activity\. Name the work that is done/, "minor");
  fires(change("Service", { name: "Claims team" }), /"Claims team" reads as a department/, "minor");
  fires({ ...noNote, totalCost: 100, activities: [{ ...carrier.activities[3], cost: 50 }, { ...carrier.activities[6], cost: 50 }] }, /"Last-mile delivery" holds 50% of cost\. An activity that holds half the cost hides where the money goes\. Split it/, "minor");
  fires(change("Line haul", { costDrivers: "" }), /1 activity has no cost driver: "Line haul"\. A share says where the cost is\. The driver says what moves it/, "minor");
});

test("the value chain script takes shares in place of costs, and refuses input it cannot read", () => {
  const shares = { activities: [["Make", "primary", 55, "parity"], ["Sell", "primary", 25, "weakness"], ["Run the firm", "support", 15, "par"]].map(([name, type, share, rating]) => ({ name, type, share, rating, evidence: "A fact", benchmark: "A comparison", costDrivers: "A driver" })) };
  const result = chain.compute(shares);
  assert.deepEqual([result.mode, result.unit, result.totalCost, result.allocated, result.unallocated, result.unallocatedShare], ["share", "% of cost", 100, 95, 5, 0.05]);
  assert.deepEqual(result.activities.map((activity) => [activity.share, activity.rating]), [[0.55, "parity"], [0.25, "leakage"], [0.15, "parity"]]);
  assert.deepEqual(result.checks.map((check) => [check.level, check.message]), [["major", 'The activities add up to 95%, and the total is 100%. 5% of the cost is in no activity. Find it, or give the reason in "gapNote".'], ["minor", '"Make" holds 55% of cost. An activity that holds half the cost hides where the money goes. Split it into its main steps.']]);
  assert.ok(has(chain.compute({ activities: shares.activities.map((activity) => ({ ...activity, share: activity.share + 5 })) }), /The activities add up to 110%, above the total of 100%/, "blocker"));

  const refuses = (input, pattern) => assert.throws(() => chain.compute(input), (error) => error instanceof Error && pattern.test(error.message), String(pattern));
  refuses([], /must be a JSON object/);
  refuses({ activities: [] }, /Give "activities"/);
  refuses({ activities: [{ cost: 3 }] }, /Activity 1 has no name/);
  refuses({ activities: [carrier.activities[0], { ...carrier.activities[1], name: "pickup" }] }, /Two activities are named "pickup"/);
  refuses({ activities: [{ name: "Make", type: "primary" }] }, /No activity has a cost\. Give "cost" for every activity, or "share" in percent for every activity/);
  refuses({ activities: [{ name: "Make", type: "primary", cost: 5 }, { name: "Sell", type: "primary", share: 20 }] }, /Some activities have "cost" and some have "share"/);
  refuses(change("Pickup", { cost: null }), /"Pickup" has the cost ""\. Give a number of 0 or more, and put the currency in "unit"/);
  refuses(change("Pickup", { cost: "21.6m" }), /"Pickup" has the cost "21\.6m"/);
  refuses(change("Pickup", { cost: -1 }), /"Pickup" has the cost "-1"/);
  refuses(change("Pickup", { type: "core" }), /"Pickup" has the type "core"\. Use "primary" or "support"/);
  refuses(change("Pickup", { rating: "good" }), /"Pickup" has the rating "good"\. Use "advantage", "parity" or "leakage"/);
  refuses(change("Pickup", { benchmark: { measure: "Cost per stop", own: "6.20", peer: 6 } }), /"Pickup": a benchmark given as an object needs "measure", and numbers for "own" and "peer"/);
  refuses(change("Pickup", { benchmark: { measure: "Cost per stop", own: 6.2, peer: 6, better: "less" } }), /benchmark "better" must be "lower" or "higher"/);
  refuses({ ...carrier, totalCost: 0 }, /totalCost must be a number above 0/);
  refuses({ ...shares, totalCost: 100 }, /With "share" for each activity the total is 100%\. Remove "totalCost"/);
  refuses({ activities: [{ name: "Make", type: "primary", cost: 0 }] }, /The activities have no cost in total/);
});

test("the value chain workbook carries the shares as formulas with the computed values", () => {
  const result = chain.compute(carrier);
  const buffer = chain.toWorkbook(result);
  assert.match(unzip(buffer)["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Activities" sheetId="2"/);
  const cells = formulas(buffer);
  const at = (sheet, cell) => cells.find(([file, name]) => file === `xl/worksheets/sheet${sheet}.xml` && name === cell)?.slice(2);
  assert.deepEqual(at(2, "D2"), ["C2/Summary!$B$4", 0.12]);
  assert.deepEqual(at(2, "D5"), ["C5/Summary!$B$4", 0.32]);
  assert.deepEqual(at(2, "C12"), ["SUM(C2:C11)", 178.2]);
  assert.deepEqual(at(2, "D12"), ["C12/Summary!$B$4", 0.99]);
  assert.equal(at(1, "B4"), undefined, "the stated total is a number, not a formula");
  assert.deepEqual(at(1, "B5"), ["Activities!C12", 178.2]);
  assert.deepEqual(at(1, "B6"), ["B4-B5", 1.8]);
  assert.deepEqual(at(1, "B7"), ["B6/B4", 0.01]);
  assert.deepEqual(at(1, "B10"), ['COUNTIF(Activities!E2:E11,"advantage")', 2]);
  assert.deepEqual(at(1, "C10"), ['SUMIF(Activities!E2:E11,"advantage",Activities!C2:C11)', 36]);
  assert.deepEqual(at(1, "D10"), ["C10/$B$4", 0.2]);
  assert.deepEqual(["D11", "D12", "D13"].map((cell) => at(1, cell)[1]), [0.42, 0.37, 0]);
  assert.deepEqual(at(1, "C12"), ['SUMIF(Activities!E2:E11,"leakage",Activities!C2:C11)', 66.6]);
  assert.deepEqual(at(1, "C16"), ['SUMIF(Activities!B2:B11,"primary",Activities!C2:C11)', 151.2]);
  assert.deepEqual([at(1, "D16")[1], at(1, "D17")[1]], [0.84, 0.15]);
  assert.deepEqual(at(1, "C19"), ["MAX(Activities!C2:C11)", 57.6]);
  assert.deepEqual(at(1, "D19"), ["C19/$B$4", 0.32]);
  assert.equal(cells.length, 35);
  assert.match(unzip(buffer)["xl/worksheets/sheet1.xml"], /minor: 1% of the cost is in no activity/);
  assert.ok(buffer.equals(chain.toWorkbook(chain.compute(carrier))), "two runs give the same bytes");
  // With no stated total, the total cell is itself a formula. An activity that is not rated is counted by its own word.
  const loose = formulas(chain.toWorkbook(chain.compute(draft)));
  assert.deepEqual(loose.find(([file, name]) => file.endsWith("sheet1.xml") && name === "B4").slice(2), ["Activities!C9", 178.2]);
  const unrated = chain.toWorkbook(chain.compute(change("Sorting", { rating: null })));
  assert.deepEqual(formulas(unrated).find(([file, name]) => file.endsWith("sheet1.xml") && name === "C13").slice(2), ['SUMIF(Activities!E2:E11,"not rated",Activities!C2:C11)', 27]);
  assert.match(unzip(unrated)["xl/worksheets/sheet2.xml"], /not rated/);
});

test("the value chain script runs from the command line and writes the workbook", () => {
  const plain = runShipped("value-chain", "value-chain.mjs", { "chain.json": carrier }, ["chain.json"]);
  const withFile = runShipped("value-chain", "value-chain.mjs", { "chain.json": carrier }, ["chain.json", "--out", "value-chain.xlsx"]);
  const weak = runShipped("value-chain", "value-chain.mjs", { "chain.json": draft }, ["chain.json"]);
  const broken = runShipped("value-chain", "value-chain.mjs", { "chain.json": "{" }, ["chain.json"]);
  const noCost = runShipped("value-chain", "value-chain.mjs", { "chain.json": { activities: [{ name: "Make", type: "primary" }] } }, ["chain.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().passed, true);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.equal(withFile.json().byRating.leakage.share, 0.37);
    assert.ok(withFile.read("value-chain.xlsx").equals(chain.toWorkbook(chain.compute(carrier))), "the file is the workbook of the same input");
    assert.equal(weak.status, 0, "a weak chain is a result, not an error");
    assert.equal(weak.json().passed, false);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(noCost.status, 1);
    assert.match(noCost.stderr, /No activity has a cost/);
  } finally {
    for (const run of [plain, withFile, weak, broken, noCost]) cleanUp(run);
  }
});

test("the value chain worked example shows the draft the tests use and quotes what the script returns", () => {
  const [wrong, right] = example.split("## The same value chain done correctly");
  const percent = (share, places) => `${(share * 100).toFixed(places).replace(/\.0+$/, "")}%`;
  const weak = chain.compute(draft);
  for (const [index, row] of draft.activities.entries()) assert.ok(wrong.includes(`| ${row.name} | ${row.type} | ${row.cost.toFixed(1)} | ${percent(weak.activities[index].share, 2)} | strength |`), row.name);
  for (const figure of ["178.2 in total", "The accounts say 180", "AUD 1.8 million is in no row", "23 findings on this draft and does not pass it: 0 blockers, 9 major and 14 minor"]) assert.ok(wrong.includes(figure), figure);
  const result = chain.compute(carrier);
  for (const activity of result.activities) assert.ok(right.includes(`| ${activity.name} | ${activity.type} | ${activity.cost.toFixed(1)} | ${percent(activity.share, 0)} | ${activity.rating} | ${activity.benchmark.replace(/ \([^()]+\)$/, "")} |`), activity.name);
  for (const figure of [
    "with 1 minor finding: 1% of the cost is in no activity",
    "| Total of the activities | | 178.2 | 99% | | |",
    "| In no activity | | 1.8 | 1% | | |",
    "| Source of advantage | 2 | 36.0 | 20% |",
    "| At parity | 5 | 75.6 | 42% |",
    "| Leakage | 3 | 66.6 | 37% |",
    "Primary activities hold 84% of the cost and support activities 15%",
    "The largest activity is last-mile delivery, with 32%",
    "37% of cost is leakage, against 20% that is advantage",
  ]) assert.ok(right.includes(figure), figure);
});
