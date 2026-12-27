import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const matrix = await loadScript("portfolio-matrix", "portfolio-matrix.mjs");

const xNames = ["Relative market share", "Margin against peers", "Customer retention"];
const yNames = ["Market growth", "Profit pool", "Low rivalry"];
// Scores in the order of the criteria, each with its basis.
const unit = (name, size, x, y) => ({
  name, size,
  scores: { x: Object.fromEntries(xNames.map((criterion, index) => [criterion, { score: x[index][0], basis: x[index][1] }])), y: Object.fromEntries(yNames.map((criterion, index) => [criterion, { score: y[index][0], basis: y[index][1] }])) },
});
const group = {
  title: "Site services group", sizeLabel: "Revenue, AUD million", grid: 3,
  axes: {
    x: { name: "Business strength", criteria: [{ name: xNames[0], weight: 0.4 }, { name: xNames[1], weight: 0.35 }, { name: xNames[2], weight: 0.25 }] },
    y: { name: "Market attractiveness", criteria: [{ name: yNames[0], weight: 0.4 }, { name: yNames[1], weight: 0.3 }, { name: yNames[2], weight: 0.3 }] },
  },
  items: [
    unit("Equipment hire", 210, [[5, "1.6 times the next rival, 2026 industry report"], [4, "EBIT 14% against a peer median of 11%"], [4, "91% of contract revenue renewed in 2026"]], [[2, "2% a year, industry report"], [4, "Largest pool in the sector, industry report"], [2, "Five national rivals, price-led tenders"]]),
    unit("Site services", 140, [[3, "0.8 times the leader"], [3, "EBIT 8%, at the peer median"], [4, "88% renewed"]], [[3, "4% a year"], [3, "Mid-sized pool"], [3, "Regional rivals, mixed tenders"]]),
    unit("Remote monitoring", 35, [[2, "0.3 times the leader"], [3, "EBIT 9% against 10%"], [3, "82% renewed"]], [[5, "18% a year, two analyst reports"], [4, "Small now, high margin"], [4, "Two specialist rivals"]]),
    unit("Scaffolding", 90, [[2, "0.4 times the leader"], [2, "EBIT 3% against 6%"], [3, "79% renewed"]], [[2, "1% a year"], [2, "Thin margins across the market"], [1, "Many local rivals, price only"]]),
    unit("Training academy", 25, [[4, "1.2 times the next rival in two states"], [5, "EBIT 22% against 12%"], [4, "90% repeat customers"]], [[3, "5% a year"], [2, "Small pool"], [4, "Licensing limits new entrants"]]),
    unit("Crane hire", 100, [[3, "0.7 times the leader"], [3, "EBIT 7%, at the peer median"], [2, "70% renewed"]], [[1, "Flat, industry report"], [2, "Thin margins"], [2, "Four national rivals"]]),
  ],
};
// With no margin, no unit is near a boundary and no check fires.
const clean = () => ({ ...structuredClone(group), margin: 0 });
const messages = (input, level) => matrix.compute(input).checks.filter((check) => !level || check.level === level).map((check) => check.message);
const fires = (input, level, pattern) => assert.ok(messages(input, level).some((message) => pattern.test(message)), `${level} ${pattern}: ${JSON.stringify(matrix.compute(input).checks)}`);
const silent = (input, pattern) => assert.equal(messages(input).some((message) => pattern.test(message)), false, `${pattern} should not fire`);

test("the portfolio matrix gives the figures its worked example states", () => {
  const result = matrix.compute(group);
  assert.deepEqual(result.items.map((item) => [item.name, item.x, item.y, item.cell, item.zone, item.rank, item.sizeShare]), [
    ["Equipment hire", 4.4, 2.6, "High / Medium", "Invest", 2, 0.35],
    ["Site services", 3.25, 3, "Medium / Medium", "Select", 4, 0.2333],
    ["Remote monitoring", 2.6, 4.4, "Medium / High", "Invest", 3, 0.0583],
    ["Scaffolding", 2.25, 1.7, "Low / Low", "Harvest or exit", 6, 0.15],
    ["Training academy", 4.35, 3, "High / Medium", "Invest", 1, 0.0417],
    ["Crane hire", 2.75, 1.6, "Medium / Low", "Harvest or exit", 5, 0.1667],
  ]);
  assert.deepEqual(result.axes.x.thresholds, [2.33, 3.67]);
  assert.deepEqual(result.axes.y.thresholds, [2.33, 3.67]);
  assert.equal(result.margin, 0.2);
  assert.equal(result.totalSize, 600);
  assert.deepEqual(result.cells.filter((cell) => cell.count > 0).map((cell) => [cell.cell, cell.count, cell.size, cell.sizeShare]), [
    ["Medium / High", 1, 35, 0.0583],
    ["Medium / Medium", 1, 140, 0.2333],
    ["High / Medium", 2, 235, 0.3917],
    ["Low / Low", 1, 90, 0.15],
    ["Medium / Low", 1, 100, 0.1667],
  ]);
  assert.equal(result.cells.length, 9);
  assert.deepEqual(result.items[3].nearBoundary, [{ axis: "x", threshold: 2.33, distance: 0.08 }]);
  assert.deepEqual(result.checks, [{ level: "major", message: "Scaffolding: within 0.2 of a cell boundary. The placement is not robust: a small change in one score moves the item. Say so, and test the scores that decide it." }]);
  // The worked example says that one more point on retention moves Scaffolding one cell, with the same role.
  const moved = structuredClone(group);
  moved.items[3].scores.x["Customer retention"].score = 4;
  assert.deepEqual([matrix.compute(moved).items[3].x, matrix.compute(moved).items[3].cell, matrix.compute(moved).items[3].zone], [2.5, "Medium / Low", "Harvest or exit"]);
});

test("the portfolio matrix scores agree with a weighted sum done by hand, and the shares add up", () => {
  const result = matrix.compute(group);
  // Another route: integer arithmetic in hundredths, with the weights written out.
  const byHand = { "Equipment hire": [(40 * 5 + 35 * 4 + 25 * 4) / 100, (40 * 2 + 30 * 4 + 30 * 2) / 100], Scaffolding: [(40 * 2 + 35 * 2 + 25 * 3) / 100, (40 * 2 + 30 * 2 + 30 * 1) / 100], "Training academy": [(40 * 4 + 35 * 5 + 25 * 4) / 100, (40 * 3 + 30 * 2 + 30 * 4) / 100] };
  for (const [name, [x, y]] of Object.entries(byHand)) {
    const item = result.items.find((entry) => entry.name === name);
    assert.deepEqual([item.x, item.y], [x, y], name);
  }
  assert.equal(result.cells.reduce((total, cell) => total + cell.size, 0), 600);
  assert.equal(result.cells.reduce((total, cell) => total + cell.count, 0), 6);
  assert.ok(Math.abs(result.cells.reduce((total, cell) => total + cell.sizeShare, 0) - 1) < 0.0002);
  assert.deepEqual(result.items.map((item) => item.rank).sort(), [1, 2, 3, 4, 5, 6]);
  // The two weakest cells hold the share the worked example quotes.
  assert.equal(Math.round(((100 + 90) / 600) * 10000) / 100, 31.67);
});

test("the portfolio matrix places items on a four-cell grid with stated thresholds", () => {
  const growthShare = {
    grid: 2, scale: { min: 0, max: 20 }, margin: 0.5,
    axes: { x: { name: "Relative share", criteria: [{ name: "Share", weight: 1 }], thresholds: [10] }, y: { name: "Market growth", criteria: [{ name: "Growth", weight: 1 }], thresholds: [6] } },
    items: [
      { name: "A", size: 50, scores: { x: { Share: { score: 14, basis: "Report" } }, y: { Growth: { score: 2, basis: "Report" } } } },
      { name: "B", size: 30, scores: { x: { Share: { score: 4, basis: "Report" } }, y: { Growth: { score: 12, basis: "Report" } } } },
      { name: "C", size: 20, scores: { x: { Share: { score: 12, basis: "Report" } }, y: { Growth: { score: 9, basis: "Report" } } } },
      { name: "D", size: 0, scores: { x: { Share: { score: 10, basis: "Report" } }, y: { Growth: { score: 3, basis: "Report" } } } },
    ],
  };
  const result = matrix.compute(growthShare);
  assert.deepEqual(result.items.map((item) => [item.cell, item.zone]), [["High / Low", "Select"], ["Low / High", "Select"], ["High / High", "Invest"], ["High / Low", "Select"]]);
  assert.deepEqual(result.cells.map((cell) => [cell.cell, cell.sizeShare]), [["Low / High", 0.3], ["High / High", 0.2], ["Low / Low", 0], ["High / Low", 0.5]]);
  // A score on the threshold goes to the higher cell, and is reported as on the boundary. One criterion on an axis is not a dominant criterion.
  assert.deepEqual(result.checks.map((check) => [check.level, check.message.split(".")[0]]), [["major", "D: within 0"]]);
  assert.deepEqual(result.items[3].nearBoundary, [{ axis: "x", threshold: 10, distance: 0 }]);
});

test("each portfolio matrix check fires on the input that should raise it, and not on a clean matrix", () => {
  assert.deepEqual(matrix.compute(clean()).checks, []);

  const heavy = clean();
  heavy.axes.x.criteria[0].weight = 0.5;
  fires(heavy, "blocker", /weights on the x axis \(Business strength\) sum to 1\.1, not 1/);
  assert.equal(matrix.compute(heavy).items[0].x, 4.45, "the score uses each weight divided by the sum");
  silent(heavy, /y axis/);

  const opinion = clean();
  delete opinion.items[1].scores.x["Customer retention"].basis;
  opinion.items[2].scores.y["Profit pool"] = 4;
  fires(opinion, "major", /2 scores have no basis: Site services, Customer retention; Remote monitoring, Profit pool\./);
  assert.equal(matrix.compute(opinion).items[2].y, 4.4, "a score given as a plain number is still used");

  const same = clean();
  for (const item of same.items) for (const axis of ["x", "y"]) for (const score of Object.values(item.scores[axis])) score.score = 3;
  fires(same, "major", /All 6 items are in one cell \(Medium \/ Medium\)\. The criteria do not tell the items apart/);

  fires(group, "major", /Scaffolding: within 0\.2 of a cell boundary/);
  fires({ ...group, margin: 0.4 }, "major", /^Equipment hire, Remote monitoring, Scaffolding: within 0\.4/);
  silent({ ...group, margin: 0.05 }, /cell boundary/);

  const dominant = clean();
  dominant.axes.y.criteria = [{ name: yNames[0], weight: 0.6 }, { name: yNames[1], weight: 0.2 }, { name: yNames[2], weight: 0.2 }];
  fires(dominant, "minor", /"Market growth" carries 60% of the weight on the y axis/);
  const half = clean();
  half.axes.y.criteria = [{ name: yNames[0], weight: 0.5 }, { name: yNames[1], weight: 0.25 }, { name: yNames[2], weight: 0.25 }];
  silent(half, /carries/);

  const few = clean();
  few.items = few.items.slice(0, 2);
  fires(few, "major", /There are 2 items\. A matrix compares a portfolio/);
  const one = clean();
  one.items = one.items.slice(0, 1);
  fires(one, "major", /There is 1 item\./);
  silent(one, /in one cell/);

  const noSize = clean();
  for (const item of noSize.items) item.size = 0;
  fires(noSize, "minor", /Every size is zero/);
  assert.equal(matrix.compute(noSize).cells[0].sizeShare, null);
});

test("the portfolio matrix refuses input it cannot compute", () => {
  const change = (edit) => {
    const input = clean();
    edit(input);
    return () => matrix.compute(input);
  };
  assert.throws(() => matrix.compute(null), /JSON object/);
  assert.throws(change((input) => { input.grid = 4; }), /grid must be 2 \(four cells\) or 3 \(nine cells\)/);
  assert.throws(change((input) => { input.scale = { min: 5, max: 1 }; }), /scale needs min and max/);
  assert.throws(change((input) => { input.margin = -1; }), /margin must be a number/);
  assert.throws(change((input) => { input.items = []; }), /items is required/);
  assert.throws(change((input) => { delete input.axes.y; }), /axes\.y needs a name and at least one criterion/);
  assert.throws(change((input) => { input.axes.x.criteria[1].name = xNames[0]; }), /two criteria are named "Relative market share"/);
  assert.throws(change((input) => { input.axes.x.criteria[0].weight = -0.4; }), /weight must be a number, zero or more/);
  assert.throws(change((input) => { for (const criterion of input.axes.x.criteria) criterion.weight = 0; }), /weights sum to zero/);
  assert.throws(change((input) => { input.axes.x.thresholds = [4, 2]; }), /thresholds must be 2 rising numbers inside the scale of 1 to 5/);
  assert.throws(change((input) => { delete input.items[0].name; }), /Item 1 has no name/);
  assert.throws(change((input) => { input.items[1].name = "Equipment hire"; }), /Two items are named "Equipment hire"/);
  assert.throws(change((input) => { input.items[0].size = -3; }), /size must be a number, zero or more/);
  assert.throws(change((input) => { delete input.items[2].scores.y["Low rivalry"]; }), /Remote monitoring: no score for "Low rivalry" on the y axis/);
  assert.throws(change((input) => { input.items[2].scores.x[xNames[0]].score = 7; }), /the score 7 for "Relative market share" is outside the scale of 1 to 5/);
});

test("the portfolio matrix workbook carries the scores, a chart data table, and formulas whose values are the computed figures", () => {
  const buffer = matrix.toWorkbook(matrix.compute(group));
  const sheets = unzip(buffer);
  assert.match(sheets["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Scores" sheetId="2"[^>]*\/><sheet name="Chart data" sheetId="3"[^>]*\/><sheet name="Basis" sheetId="4"/);
  const cells = formulas(buffer);
  const cell = (sheet, name) => cells.find(([file, at]) => file.endsWith(`sheet${sheet}.xml`) && at === name).slice(2);
  assert.deepEqual(cell(3, "B2"), ["SUMPRODUCT(Scores!$B$4:$D$4,Scores!B5:D5)/SUM(Scores!$B$4:$D$4)", 4.4]);
  assert.deepEqual(cell(3, "C2"), ["SUMPRODUCT(Scores!$E$4:$G$4,Scores!E5:G5)/SUM(Scores!$E$4:$G$4)", 2.6]);
  assert.deepEqual(cell(3, "B5")[1], 2.25);
  assert.deepEqual(cell(3, "C7")[1], 1.6);
  assert.deepEqual(cell(1, "B9"), ["COUNTIF('Chart data'!$E$2:$E$7,A9)", 2]);
  assert.deepEqual(cell(1, "C9"), ["SUMIF('Chart data'!$E$2:$E$7,A9,'Chart data'!$D$2:$D$7)", 235]);
  assert.deepEqual(cell(1, "D9"), ["C9/$C$13", 0.3917]);
  assert.deepEqual(cell(1, "B13"), ["SUM(B4:B12)", 6]);
  assert.deepEqual(cell(1, "C13"), ["SUM('Chart data'!$D$2:$D$7)", 600]);
  assert.equal(cells.length, 41);
  assert.match(sheets["xl/worksheets/sheet3.xml"], /High \/ Medium/);
  assert.match(sheets["xl/worksheets/sheet3.xml"], /x at 2\.33/);
  assert.match(sheets["xl/worksheets/sheet4.xml"], /1\.6 times the next rival, 2026 industry report/);
  assert.match(sheets["xl/worksheets/sheet1.xml"], /major: Scaffolding: within 0\.2 of a cell boundary/);
  assert.ok(buffer.equals(matrix.toWorkbook(matrix.compute(group))), "two runs give the same bytes");
  const opinion = clean();
  delete opinion.items[0].scores.x[xNames[0]].basis;
  assert.match(unzip(matrix.toWorkbook(matrix.compute(opinion)))["xl/worksheets/sheet4.xml"], /No basis given/);
});

test("the portfolio matrix script runs from the command line, with and without an output file", () => {
  const plain = runShipped("portfolio-matrix", "portfolio-matrix.mjs", { "portfolio.json": group }, ["portfolio.json"]);
  const withFile = runShipped("portfolio-matrix", "portfolio-matrix.mjs", { "portfolio.json": group }, ["portfolio.json", "--out", "portfolio.xlsx"]);
  const broken = runShipped("portfolio-matrix", "portfolio-matrix.mjs", { "portfolio.json": "{" }, ["portfolio.json"]);
  const refused = runShipped("portfolio-matrix", "portfolio-matrix.mjs", { "portfolio.json": { items: [] } }, ["portfolio.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().items[0].x, 4.4);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.equal(withFile.json().cells[5].sizeShare, 0.3917);
    assert.equal(withFile.read("portfolio.xlsx").subarray(0, 2).toString(), "PK");
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /items is required/);
  } finally {
    for (const run of [plain, withFile, broken, refused]) cleanUp(run);
  }
});

test("the portfolio matrix worked example shows an input item and quotes the figures the script returns", () => {
  const example = workedExample("portfolio-matrix");
  assert.deepEqual(JSON.parse(example.match(/```json\n([\s\S]*?)\n```/)[1]), group.items[3], "the item in the example is the item tested here");
  for (const row of [
    "| Training academy | 4.35 | 3.00 | High / Medium | Invest | 1 | 4.17% |", "| Equipment hire | 4.40 | 2.60 | High / Medium | Invest | 2 | 35.00% |", "| Remote monitoring | 2.60 | 4.40 | Medium / High | Invest | 3 | 5.83% |",
    "| Site services | 3.25 | 3.00 | Medium / Medium | Select | 4 | 23.33% |", "| Crane hire | 2.75 | 1.60 | Medium / Low | Harvest or exit | 5 | 16.67% |", "| Scaffolding | 2.25 | 1.70 | Low / Low | Harvest or exit | 6 | 15.00% |",
    "| High / Medium | 2 | 235 | 39.17% |", "| Medium / High | 1 | 35 | 5.83% |", "| Medium / Medium | 1 | 140 | 23.33% |", "| Medium / Low | 1 | 100 | 16.67% |", "| Low / Low | 1 | 90 | 15.00% |",
    "at 2.33 and 3.67", "within 0.2 of a cell boundary", "0.08 under the threshold of 2.33", "31.67%",
  ]) assert.ok(example.includes(row), row);
  // The score table in the example is the tested input.
  for (const item of group.items) {
    const scores = (axis, names) => names.map((criterion) => item.scores[axis][criterion].score).join(", ");
    assert.ok(example.includes(`| ${item.name} | ${item.size} | ${scores("x", xNames)} | ${scores("y", yNames)} |`), item.name);
  }
});
