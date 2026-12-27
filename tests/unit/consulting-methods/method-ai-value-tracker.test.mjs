import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const tracker = await loadScript("ai-value-tracker", "value-tracker.mjs");

const assistant = {
  title: "Contact centre assistant", currency: "AUD thousand", periodLabel: "Month",
  baseline: { date: "2026-03-31", source: "Ledger and roster data, October 2025 to March 2026" },
  horizon: 12, oneOffCost: 120, runCost: 10,
  measures: [
    { name: "Agency staff spend removed", definition: "Ledger line 6120 against the baseline month average", source: "General ledger",
      planned: [0, 10, 20, 30, 30, 30, 30, 30, 30, 30, 30, 30], actuals: [0, 6, 12, 16, 18, 18], usage: [35, 48, 60, 64, 66, 65] },
    { name: "Overtime avoided", definition: "Overtime pay against the baseline month average", source: "Payroll report",
      planned: [5, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10], actuals: [4, 6, 7, 8, 8, 8], usage: [35, 48, 60, 64, 66, 65] },
  ],
};
// The same use with a lower bar raises no check.
const clean = () => ({ ...structuredClone(assistant), realisationThreshold: 0.6 });
const messages = (input, level) => tracker.compute(input).checks.filter((check) => !level || check.level === level).map((check) => check.message);
const fires = (input, level, pattern) => assert.ok(messages(input, level).some((message) => pattern.test(message)), `${level} ${pattern}: ${JSON.stringify(tracker.compute(input).checks)}`);
const silent = (input, pattern) => assert.equal(messages(input).some((message) => pattern.test(message)), false, `${pattern} should not fire`);

test("the value tracker gives the figures its worked example states", () => {
  const result = tracker.compute(assistant);
  assert.equal(result.periodsReported, 6);
  assert.deepEqual(result.series.planned.slice(0, 6), [5, 20, 30, 40, 40, 40]);
  assert.deepEqual(result.series.actual, [4, 12, 19, 24, 26, 26]);
  assert.deepEqual(result.series.variance, [-1, -8, -11, -16, -14, -14]);
  assert.deepEqual(result.series.cumulativePlanned, [5, 25, 55, 95, 135, 175, 215, 255, 295, 335, 375, 415]);
  assert.deepEqual(result.series.cumulativeActual, [4, 16, 35, 59, 85, 111]);
  assert.deepEqual(result.series.cumulativeVariance, [-1, -9, -20, -36, -50, -64]);
  assert.deepEqual(result.series.realisation, [0.8, 0.6, 0.6333, 0.6, 0.65, 0.65]);
  assert.deepEqual(result.series.cumulativeCost, [130, 140, 150, 160, 170, 180, 190, 200, 210, 220, 230, 240]);
  assert.deepEqual(result.series.cumulativeNet, [-126, -124, -115, -101, -85, -69]);
  assert.deepEqual(result.measures.map((measure) => [measure.plannedToDate, measure.actualToDate, measure.variance, measure.realisationRate]), [[120, 70, -50, 0.5833], [55, 41, -14, 0.7455]]);
  assert.equal(result.plannedToDate, 175);
  assert.equal(result.actualToDate, 111);
  assert.equal(result.varianceToDate, -64);
  assert.equal(result.realisationRate, 0.6343);
  assert.equal(result.runRate, 25.33);
  assert.equal(result.runRatePeriods, 3);
  assert.equal(result.forecastAtEnd, 263);
  assert.equal(result.plannedAtEnd, 415);
  assert.equal(result.forecastRealisation, 0.6337);
  assert.equal(result.costToDate, 180);
  assert.equal(result.netValueToDate, -69);
  assert.equal(result.roiToDate, -0.3833);
  assert.equal(result.costAtEnd, 240);
  assert.equal(result.forecastNetAtEnd, 23);
  assert.deepEqual(result.breakEven, { period: 11, status: "forecast at the current run-rate", plannedPeriod: 7 });
  assert.equal(result.periodsUnderThreshold, 5);
  assert.deepEqual(result.checks, [{ level: "major", message: "Realisation has been under 70% for the last 5 periods. This is the trigger for a fix or for a scale, fix or stop decision: use pilot-to-scale-review." }]);
});

test("the value tracker forecast and break-even agree with a month-by-month walk", () => {
  const result = tracker.compute(assistant);
  // Another route: walk the months one at a time, with no running sums from the script.
  const actual = [4, 12, 19, 24, 26, 26];
  const rate = (24 + 26 + 26) / 3;
  let value = 0;
  let cost = 120;
  let passed = null;
  for (let month = 1; month <= 12; month += 1) {
    value += month <= 6 ? actual[month - 1] : rate;
    cost += 10;
    if (passed === null && value >= cost) passed = month;
  }
  assert.equal(Math.round(value * 100) / 100, result.forecastAtEnd);
  assert.equal(cost, result.costAtEnd);
  assert.equal(passed, result.breakEven.period);
  assert.equal(Math.round((value - cost) * 100) / 100, result.forecastNetAtEnd);
  // The two measures add up to the total.
  assert.equal(result.measures[0].actualToDate + result.measures[1].actualToDate, result.actualToDate);
  assert.equal(result.measures[0].plannedToDate + result.measures[1].plannedToDate, result.plannedToDate);
});

test("the value tracker reports a break-even that is reached, and one that is not", () => {
  const cheap = tracker.compute({ ...clean(), oneOffCost: 20, runCost: 2 });
  assert.deepEqual(cheap.breakEven, { period: 3, status: "reached", plannedPeriod: 2 });
  assert.equal(cheap.roiToDate, 2.4688);
  const dear = { ...clean(), oneOffCost: 400 };
  assert.deepEqual(tracker.compute(dear).breakEven, { period: null, status: "not inside the horizon", plannedPeriod: null });
  fires(dear, "major", /does not pass cumulative cost inside the horizon/);
  const byPeriod = tracker.compute({ ...clean(), runCost: [10, 10, 10, 10, 10, 10, 5, 5, 5, 5, 5, 5] });
  assert.equal(byPeriod.costAtEnd, 210);
  assert.equal(byPeriod.breakEven.period, 10);
});

test("each value tracker check fires on the input that should raise it, and not on a clean report", () => {
  assert.deepEqual(tracker.compute(clean()).checks, []);

  const noBaseline = clean();
  delete noBaseline.baseline;
  fires(noBaseline, "blocker", /No dated baseline/);
  fires({ ...clean(), baseline: { source: "Ledger" } }, "blocker", /No dated baseline/);

  const changed = clean();
  changed.measures[0].definitionChanged = "2026-07-01";
  fires(changed, "major", /Agency staff spend removed: the definition changed on 2026-07-01, after the baseline of 2026-03-31/);
  const before = clean();
  before.measures[0].definitionChanged = "2026-02-01";
  silent(before, /definition changed/);

  const noSource = clean();
  delete noSource.measures[1].source;
  fires(noSource, "major", /Overtime avoided: the actuals have no source/);

  const gap = clean();
  gap.measures[0].actuals[2] = null;
  fires(gap, "major", /Agency staff spend removed: no actual for period 3\. A missing period counts as zero/);
  assert.equal(tracker.compute(gap).actualToDate, 99, "the missing period counts as zero");
  const short = clean();
  short.measures[1].actuals = [4, 6, 7, 8];
  fires(short, "major", /Overtime avoided: no actual for periods 5, 6/);
  assert.equal(tracker.compute(short).periodsReported, 6);

  fires(assistant, "major", /under 70% for the last 5 periods.*pilot-to-scale-review/);
  silent({ ...assistant, periodsRunning: 6 }, /Realisation has been under/);
  const recovered = structuredClone(assistant);
  recovered.measures[0].actuals[5] = 24;
  assert.equal(tracker.compute(recovered).periodsUnderThreshold, 0);
  silent(recovered, /Realisation has been under/);

  const noUsage = clean();
  delete noUsage.measures[0].usage;
  fires(noUsage, "major", /Agency staff spend removed: value is claimed in periods 2, 3, 4, 5, 6 with no usage or adoption figure/);
  silent({ ...noUsage, usage: [35, 48, 60, 64, 66, 65] }, /no usage/);
  const idle = clean();
  idle.measures[1].usage[3] = 0;
  fires(idle, "major", /Overtime avoided: value is claimed in period 4 with no usage/);

  const free = { ...clean(), oneOffCost: 0, runCost: 0 };
  fires(free, "minor", /No cost was given/);
  assert.equal(tracker.compute(free).roiToDate, null);

  const early = clean();
  for (const measure of early.measures) measure.actuals = measure.actuals.slice(0, 2);
  fires(early, "minor", /run-rate rests on 2 periods/);
  assert.equal(tracker.compute(early).runRate, 8);
  assert.equal(tracker.compute(early).forecastAtEnd, 96);
});

test("the value tracker refuses input it cannot compute", () => {
  const change = (edit) => {
    const input = clean();
    edit(input);
    return () => tracker.compute(input);
  };
  assert.throws(() => tracker.compute(null), /JSON object/);
  assert.throws(change((input) => { delete input.horizon; }), /horizon is required/);
  assert.throws(change((input) => { input.measures = []; }), /measures is required/);
  assert.throws(change((input) => { input.realisationThreshold = 70; }), /realisationThreshold must be a fraction/);
  assert.throws(change((input) => { input.periodsRunning = 1; }), /periodsRunning must be a whole number, 2 or more/);
  assert.throws(change((input) => { input.runRatePeriods = 0; }), /runRatePeriods must be a whole number, 1 or more/);
  assert.throws(change((input) => { input.oneOffCost = -1; }), /oneOffCost must be a number/);
  assert.throws(change((input) => { input.runCost = [10, 10]; }), /runCost must be one number, or a list of 12 numbers/);
  assert.throws(change((input) => { input.baseline.date = "March 2026"; }), /baseline\.date "March 2026" is not a date\. Give it as YYYY-MM-DD/);
  assert.throws(change((input) => { input.usage = 60; }), /usage must be a list/);
  assert.throws(change((input) => { delete input.measures[0].name; }), /Measure 1 has no name/);
  assert.throws(change((input) => { input.measures[1].name = input.measures[0].name; }), /Two measures are named/);
  assert.throws(change((input) => { input.measures[0].planned = [0, 10]; }), /planned must be a list of 12 numbers/);
  assert.throws(change((input) => { delete input.measures[0].actuals; }), /actuals must be a list/);
  assert.throws(change((input) => { input.measures[0].actuals = new Array(13).fill(1); }), /actuals has 13 periods, but the horizon is 12/);
  assert.throws(change((input) => { input.measures[0].actuals[1] = "six"; }), /each actual must be a number, or null/);
  assert.throws(change((input) => { input.measures[0].definitionChanged = "last week"; }), /definitionChanged "last week" is not a date/);
  assert.throws(change((input) => { for (const measure of input.measures) measure.actuals = []; }), /No actuals were given/);
});

test("the value tracker workbook carries formulas whose values are the computed figures", () => {
  const buffer = tracker.toWorkbook(tracker.compute(assistant));
  const sheets = unzip(buffer);
  assert.match(sheets["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Periods" sheetId="2"/);
  const cells = formulas(buffer);
  const cell = (sheet, name) => cells.find(([file, at]) => file.endsWith(`sheet${sheet}.xml`) && at === name).slice(2);
  assert.deepEqual(cell(1, "B6"), ["Periods!G12", 175]);
  assert.deepEqual(cell(1, "B7"), ["Periods!G13", 111]);
  assert.deepEqual(cell(1, "B8"), ["B7-B6", -64]);
  assert.deepEqual(cell(1, "B9"), ["B7/B6", 0.6343]);
  assert.deepEqual(cell(1, "B10"), ["AVERAGE(Periods!E10:G10)", 25.33]);
  assert.deepEqual(cell(1, "B11"), ["B7+B10*(B5-B4)", 263]);
  assert.deepEqual(cell(1, "B13"), ["B11/B12", 0.6337]);
  assert.deepEqual(cell(1, "B16"), ["B15/B14", -0.3833]);
  assert.deepEqual(cell(1, "B18"), ["B11-B17", 23]);
  assert.deepEqual(cell(2, "G7"), ["SUM(G5:G6)", 40]);
  assert.deepEqual(cell(2, "G10"), ["SUM(G8:G9)", 26]);
  assert.deepEqual(cell(2, "G11"), ["G10-G7", -14]);
  assert.deepEqual(cell(2, "M12"), ["SUM($B$7:M7)", 415]);
  assert.deepEqual(cell(2, "D15"), ["D10/D7", 0.6333]);
  assert.deepEqual(cell(2, "M17"), ["$B$2+SUM($B$16:M16)", 240]);
  assert.deepEqual(cell(2, "G18"), ["G13-G17", -69]);
  assert.equal(cells.some(([file, at]) => file.endsWith("sheet2.xml") && at === "H10"), false, "no actual is written for a period not yet reported");
  assert.match(sheets["xl/worksheets/sheet1.xml"], /Month 11 \(forecast at the current run-rate\)/);
  assert.match(sheets["xl/worksheets/sheet1.xml"], /major: Realisation has been under 70%/);
  assert.ok(buffer.equals(tracker.toWorkbook(tracker.compute(assistant))), "two runs give the same bytes");
  // A report with no baseline, no cost and a missing period still gives a workbook.
  const weak = clean();
  delete weak.baseline;
  weak.oneOffCost = 0;
  weak.runCost = 0;
  weak.measures[0].actuals[2] = null;
  const text = unzip(tracker.toWorkbook(tracker.compute(weak)))["xl/worksheets/sheet1.xml"];
  assert.match(text, /No dated baseline/);
  assert.match(text, /No cost given/);
});

test("the value tracker script runs from the command line, with and without an output file", () => {
  const plain = runShipped("ai-value-tracker", "value-tracker.mjs", { "tracker.json": assistant }, ["tracker.json"]);
  const withFile = runShipped("ai-value-tracker", "value-tracker.mjs", { "tracker.json": assistant }, ["tracker.json", "--out", "tracker.xlsx"]);
  const broken = runShipped("ai-value-tracker", "value-tracker.mjs", { "tracker.json": "{" }, ["tracker.json"]);
  const refused = runShipped("ai-value-tracker", "value-tracker.mjs", { "tracker.json": { horizon: 12 } }, ["tracker.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().realisationRate, 0.6343);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.equal(withFile.json().forecastAtEnd, 263);
    assert.equal(withFile.read("tracker.xlsx").subarray(0, 2).toString(), "PK");
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /measures is required/);
  } finally {
    for (const run of [plain, withFile, broken, refused]) cleanUp(run);
  }
});

test("the value tracker worked example shows the input and quotes the figures the script returns", () => {
  const example = workedExample("ai-value-tracker");
  assert.deepEqual(JSON.parse(example.match(/```json\n([\s\S]*?)\n```/)[1]), assistant, "the input in the example is the input tested here");
  for (const figure of ["63.43%", "25.33", "263", "415", "63.37%", "-38.33%", "58.33%", "74.55%", "63.33%", "Month 11", "month 7", "| Cumulative actual | 4 | 16 | 35 | 59 | 85 | 111 |", "| Variance | -1 | -8 | -11 | -16 | -14 | -14 |", "| Cumulative variance | -1 | -9 | -20 | -36 | -50 | -64 |", "| Cumulative cost | 130 | 140 | 150 | 160 | 170 | 180 |", "| Cumulative net value | -126 | -124 | -115 | -101 | -85 | -69 |", "| Realisation | 80.00% | 60.00% | 63.33% | 60.00% | 65.00% | 65.00% |", "| Forecast net value at month 12 | 23 |", "| Net value to date | -69 |", "under 70% for the last 5 periods"]) assert.ok(example.includes(figure), figure);
});
