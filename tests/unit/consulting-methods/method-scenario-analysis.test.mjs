import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const scenario = await loadScript("scenario-analysis", "scenario-analysis.mjs");
const sensitivity = await loadScript("sensitivity-analysis", "sensitivity-analysis.mjs");

const solar = {
  title: "Solar farm, first full year", output: "Annual profit", unit: "AUD thousand",
  formula: "outputGWh * (price - variableCost) - fixedCosts",
  base: "Steady transition", threshold: 0,
  scenarios: [
    { name: "Crowded grid", probability: 0.3, narrative: "More solar connects nearby. Midday prices fall and the grid operator curtails output.", values: { outputGWh: 150, price: 48, variableCost: 9, fixedCosts: 6400 } },
    { name: "Steady transition", probability: 0.4, narrative: "Prices and output follow the market operator's central forecast.", values: { outputGWh: 170, price: 62, variableCost: 9, fixedCosts: 6400 } },
    { name: "Coal exit", probability: 0.2, narrative: "A coal plant closes early. Prices rise, and network charges rise with them.", values: { outputGWh: 172, price: 78, variableCost: 10, fixedCosts: 6600 } },
    { name: "Late connection", probability: 0.1, narrative: "The grid connection is four months late. Output is lost and the bridging loan adds cost.", values: { outputGWh: 120, price: 66, variableCost: 9, fixedCosts: 6700 } },
  ],
};
// The first draft in the worked example: only the price moves, and the probabilities sum to 1.1.
const draft = {
  formula: solar.formula, base: "Base",
  scenarios: [["Low", 0.3, 49.6], ["Base", 0.5, 62], ["High", 0.3, 74.4]].map(([name, probability, price]) => ({ name, probability, values: { outputGWh: 170, price, variableCost: 9, fixedCosts: 6400 } })),
};
// A sound set: three named futures, several drivers in each, a base in the middle, probabilities that sum to 1.
const sound = {
  formula: "a * b - c", base: "Middle",
  scenarios: [
    { name: "Down", narrative: "n", probability: 0.25, values: { a: 10, b: 20, c: 100 } },
    { name: "Middle", narrative: "n", probability: 0.5, values: { a: 12, b: 25, c: 100 } },
    { name: "Up", narrative: "n", probability: 0.25, values: { a: 14, b: 30, c: 120 } },
  ],
};
const change = (index, changes, from = sound) => ({ ...from, scenarios: from.scenarios.map((item, at) => (at === index ? { ...item, ...changes } : item)) });
const levels = (result, pattern) => result.checks.filter((check) => pattern.test(check.message)).map((check) => check.level);

test("the scenario analysis gives the figures its worked example states", () => {
  const result = scenario.compute(solar);
  assert.deepEqual(result.drivers, ["outputGWh", "price", "variableCost", "fixedCosts"]);
  assert.deepEqual(result.scenarios.map((item) => [item.name, item.outcome, item.rank, item.versusBase]), [["Crowded grid", -550, 4, -3160], ["Steady transition", 2610, 2, 0], ["Coal exit", 5096, 1, 2486], ["Late connection", 140, 3, -2470]]);
  assert.deepEqual(result.scenarios.map((item) => item.driversChangedFromBase), [["outputGWh", "price"], null, ["outputGWh", "price", "variableCost", "fixedCosts"], ["outputGWh", "price", "fixedCosts"]]);
  assert.deepEqual(result.best, { name: "Coal exit", outcome: 5096 });
  assert.deepEqual(result.worst, { name: "Crowded grid", outcome: -550 });
  assert.equal(result.spread, 5646);
  assert.equal(result.spreadShareOfBase, 2.1632);
  assert.equal(result.probabilityTotal, 1);
  assert.equal(result.weightedValue, 1912.2);
  assert.deepEqual(result.belowThreshold, ["Crowded grid"]);
  assert.deepEqual(result.singleDriverPairs, []);
  assert.deepEqual(result.checks.map((check) => check.level), ["major", "minor"]);
  assert.match(result.checks[0].message, /^The output is below 0 in 1 of 4 scenarios: Crowded grid\./);
  assert.match(result.checks[1].message, /^The weighted value 1912\.2 is below the base 2610 by more than 10%/);

  // The first draft's figures, as the example quotes them, and the two findings that stop it.
  const wrong = scenario.compute(draft);
  assert.deepEqual(wrong.scenarios.map((item) => item.outcome), [502, 2610, 4718]);
  assert.equal(wrong.probabilityTotal, 1.1);
  assert.equal(wrong.weightedValue, null);
  assert.deepEqual(wrong.checks.map((check) => check.level), ["blocker", "major", "minor"]);
  // The draft's own "expected profit" is what the three figures give when weights of 1.1 are used as they are.
  assert.equal(Math.round(0.3 * 502 + 0.5 * 2610 + 0.3 * 4718), 2871);
});

test("the scenario analysis agrees with the arithmetic done by hand", () => {
  // Another route: each profit and the weighted value, written out with no formula parser.
  const profit = (gwh, price, cost, fixed) => gwh * (price - cost) - fixed;
  const outcomes = [profit(150, 48, 9, 6400), profit(170, 62, 9, 6400), profit(172, 78, 10, 6600), profit(120, 66, 9, 6700)];
  const result = scenario.compute(solar);
  assert.deepEqual(result.scenarios.map((item) => item.outcome), outcomes);
  assert.equal(result.weightedValue, Math.round((0.3 * outcomes[0] + 0.4 * outcomes[1] + 0.2 * outcomes[2] + 0.1 * outcomes[3]) * 100) / 100);
  assert.equal(result.spread, Math.max(...outcomes) - Math.min(...outcomes));
  // The weighted value lies between the worst and the best outcome.
  assert.ok(result.weightedValue > result.worst.outcome && result.weightedValue < result.best.outcome);
  // Both methods read a formula in the same way, so a model can pass from one to the other.
  const text = "-a * (b - 1.5) / c + .5";
  assert.deepEqual(scenario.parseFormula(text), sensitivity.parseFormula(text));
  assert.equal(scenario.evaluate(scenario.parseFormula(text), new Map([["a", 2], ["b", 4], ["c", 5]])), -0.5);
});

test("the scenario analysis raises no check on a sound set, and each check on a set made to trigger it", () => {
  const good = scenario.compute(sound);
  assert.deepEqual(good.checks, []);
  assert.deepEqual([good.scenarios.map((item) => item.outcome), good.spread, good.weightedValue, good.spreadShareOfBase], [[100, 200, 300], 200, 200, 1]);
  assert.equal(good.threshold, null);
  assert.deepEqual(good.belowThreshold, []);

  // One driver apart: a sensitivity.
  const single = scenario.compute(change(0, { values: { a: 12, b: 20, c: 100 } }));
  assert.deepEqual(levels(single, /^These scenarios differ on one driver only: "Down" and "Middle" \(b\)\. That is a sensitivity, not a scenario/), ["major"]);
  assert.deepEqual(single.singleDriverPairs, [{ scenarios: ["Down", "Middle"], driver: "b" }]);
  assert.deepEqual(single.scenarios[0].driversChangedFromBase, ["b"]);
  // A model with one driver cannot move two, so the check is silent there.
  assert.deepEqual(scenario.compute({ formula: "a * 2", scenarios: [1, 2, 3].map((a) => ({ name: `S${a}`, narrative: "n", values: { a } })), base: "S2" }).checks, []);
  const twins = scenario.compute(change(2, { values: { a: 12, b: 25, c: 100 } }));
  assert.deepEqual(levels(twins, /^These scenarios set every driver the same: "Middle" and "Up"\./), ["major"]);

  // Probabilities.
  const over = scenario.compute(change(0, { probability: 0.35 }));
  assert.deepEqual(levels(over, /^The probabilities sum to 1\.1, not 1\. No weighted value is given/), ["blocker"]);
  assert.equal(over.weightedValue, null);
  assert.equal(over.spread, 200, "the spread does not need probabilities");
  assert.deepEqual(levels(scenario.compute(change(0, { probability: 0.15 })), /^The probabilities sum to 0\.9, not 1/), ["blocker"]);
  // Thirds written to three places are close enough.
  const thirds = scenario.compute({ ...sound, scenarios: sound.scenarios.map((item) => ({ ...item, probability: 0.333 })) });
  assert.deepEqual(levels(thirds, /probabilities/), []);
  assert.equal(thirds.weightedValue, 199.8);
  // None given: no weighted value and no finding.
  const none = scenario.compute({ ...sound, scenarios: sound.scenarios.map(({ probability, ...item }) => item) });
  assert.deepEqual([none.checks, none.probabilityTotal, none.weightedValue], [[], null, null]);

  // The base at an end.
  assert.deepEqual(levels(scenario.compute({ ...sound, base: "Up" }), /^The base scenario "Up" is the best case/), ["major"]);
  assert.deepEqual(levels(scenario.compute({ ...sound, base: "Down" }), /^The base scenario "Down" is the worst case/), ["major"]);
  assert.deepEqual(levels(scenario.compute({ ...sound, base: undefined }), /^No base scenario is named/), ["minor"]);

  // The number of scenarios.
  const two = scenario.compute({ ...sound, scenarios: [{ ...sound.scenarios[0], probability: 0.5 }, sound.scenarios[1]] });
  assert.deepEqual(levels(two, /^There are 2 scenarios\..*Use three to five/), ["major"]);
  assert.deepEqual(levels(two, /best case|worst case/), [], "with two scenarios the base is always at an end");
  const extra = [["Four", 15, 31, 130], ["Five", 16, 32, 140], ["Six", 17, 33, 150]].map(([name, a, b, c]) => ({ name, narrative: "n", probability: 0, values: { a, b, c } }));
  assert.deepEqual(levels(scenario.compute({ ...sound, scenarios: [...sound.scenarios, ...extra.slice(0, 2)] }), /^There are/), []);
  assert.deepEqual(levels(scenario.compute({ ...sound, scenarios: [...sound.scenarios, ...extra] }), /^There are 6 scenarios\..*more than five/), ["major"]);

  // The plan fails in a scenario; the weighted value leans away from the base; a scenario has no narrative.
  const failing = scenario.compute({ ...sound, threshold: 150 });
  assert.deepEqual(levels(failing, /^The output is below 150 in 1 of 3 scenarios: Down\./), ["major"]);
  assert.deepEqual(levels(scenario.compute({ ...sound, threshold: 100 }), /is below/), [], "an outcome at the threshold has not failed");
  const skewed = scenario.compute({ ...sound, scenarios: sound.scenarios.map((item, index) => ({ ...item, probability: [0.1, 0.5, 0.4][index] })) });
  assert.equal(skewed.weightedValue, 230);
  assert.deepEqual(levels(skewed, /^The weighted value 230 is above the base 200 by more than 10%/), ["minor"]);
  assert.deepEqual(levels(scenario.compute(change(2, { narrative: " " })), /^No narrative for: Up\./), ["minor"]);
});

test("the scenario analysis refuses input it cannot compute, and says what to give", () => {
  assert.throws(() => scenario.compute("x"), /must be a JSON object/);
  assert.throws(() => scenario.compute({ scenarios: sound.scenarios }), /formula is required/);
  assert.throws(() => scenario.compute({ ...sound, formula: "a ** b" }), /cannot be read at position 4/);
  assert.throws(() => scenario.compute({ ...sound, formula: "require('fs')" }), /has "'" at position 9, which it cannot use/);
  assert.throws(() => scenario.compute({ ...sound, formula: "2 + 2" }), /The formula names no driver/);
  assert.throws(() => scenario.compute({ formula: "a" }), /scenarios is required: a list of at least two/);
  assert.throws(() => scenario.compute({ ...sound, scenarios: [sound.scenarios[0]] }), /at least two/);
  assert.throws(() => scenario.compute(change(1, { name: "" })), /Scenario 2 needs a name/);
  assert.throws(() => scenario.compute(change(1, { name: "Down" })), /Two scenarios are named "Down"/);
  assert.throws(() => scenario.compute(change(1, { values: [12, 25, 100] })), /Scenario "Middle" needs "values"/);
  assert.throws(() => scenario.compute(change(1, { values: { a: 12, b: "25" } })), /Scenario "Middle" has no number for: b, c\. Every scenario sets every driver/);
  assert.throws(() => scenario.compute(change(1, { values: { a: 12, b: 25, c: 100, d: 1 } })), /Scenario "Middle" sets d, which is not in the formula/);
  assert.throws(() => scenario.compute(change(1, { probability: 50 })), /Scenario "Middle" has probability 50\. Give a fraction from 0 to 1/);
  assert.throws(() => scenario.compute(change(1, { probability: undefined })), /Some scenarios have a probability and some do not/);
  assert.throws(() => scenario.compute({ ...sound, base: "Central" }), /base names "Central", which is not a scenario\. The scenarios are: Down, Middle, Up/);
  assert.throws(() => scenario.compute({ ...sound, threshold: "0" }), /threshold must be a number/);
  assert.throws(() => scenario.compute({ ...sound, formula: "a * b / c", scenarios: sound.scenarios.map((item, index) => (index ? item : { ...item, values: { a: 1, b: 2, c: 0 } })) }), /no value in scenario "Down"\. It divides by zero there/);
  // A formula name that every JavaScript object has is still a driver that must be given.
  assert.throws(() => scenario.compute({ ...sound, formula: "a * b - c + constructor" }), /Scenario "Down" has no number for: constructor/);
});

test("the scenario analysis workbook carries the model as live formulas with the computed values", () => {
  const buffer = scenario.toWorkbook(scenario.compute(solar));
  const sheets = unzip(buffer);
  assert.match(sheets["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Scenarios" sheetId="2"/);
  const cells = formulas(buffer);
  const at = (sheet, cell) => cells.find(([file, name]) => file.endsWith(`sheet${sheet}.xml`) && name === cell)?.slice(2);
  // Scenarios sheet: drivers in rows 5 to 8, probability in row 9, the outcome in row 10, one column for each scenario.
  assert.deepEqual(["B10", "C10", "D10", "E10"].map((cell) => at(2, cell)), [["((B5*(B6-B7))-B8)", -550], ["((C5*(C6-C7))-C8)", 2610], ["((D5*(D6-D7))-D8)", 5096], ["((E5*(E6-E7))-E8)", 140]]);
  assert.deepEqual(["B11", "D11"].map((cell) => at(2, cell)), [["RANK(B10,$B$10:$E$10)", 4], ["RANK(D10,$B$10:$E$10)", 1]]);
  assert.equal(cells.filter(([file, name]) => file.endsWith("sheet2.xml") && /^[B-E][5-9]$/.test(name)).length, 0, "driver values and probabilities are typed values");
  // Summary sheet: one row for each scenario from row 4, then the measures.
  assert.deepEqual(at(1, "B4"), ["Scenarios!B10", -550]);
  assert.deepEqual(at(1, "C6"), ["Scenarios!D9", 0.2]);
  assert.deepEqual(at(1, "D4"), ["B4-B5", -3160]);
  assert.deepEqual(at(1, "B9"), ["MAX(Scenarios!B10:E10)", 5096]);
  assert.deepEqual(at(1, "B10"), ["MIN(Scenarios!B10:E10)", -550]);
  assert.deepEqual(at(1, "B11"), ["MAX(Scenarios!B10:E10)-MIN(Scenarios!B10:E10)", 5646]);
  assert.deepEqual(at(1, "B12"), ["SUM(Scenarios!B9:E9)", 1]);
  assert.deepEqual(at(1, "B13"), ["SUMPRODUCT(Scenarios!B9:E9,Scenarios!B10:E10)", 1912.2]);
  assert.match(sheets["xl/worksheets/sheet1.xml"], /Steady transition \(base\)/);
  assert.match(sheets["xl/worksheets/sheet1.xml"], /major: The output is below 0 in 1 of 4 scenarios/);
  assert.match(sheets["xl/worksheets/sheet2.xml"], /A coal plant closes early/);
  assert.ok(buffer.equals(scenario.toWorkbook(scenario.compute(solar))), "two runs give the same bytes");
  // With probabilities that do not sum to 1, the workbook has no weighted value formula and says why.
  const blocked = scenario.toWorkbook(scenario.compute(draft));
  assert.equal(formulas(blocked).filter(([, , formula]) => formula.startsWith("SUMPRODUCT")).length, 0);
  assert.match(unzip(blocked)["xl/worksheets/sheet1.xml"], /Not given: the probabilities do not sum to 1/);
});

test("the scenario analysis script runs from the command line, with and without an output file", () => {
  const plain = runShipped("scenario-analysis", "scenario-analysis.mjs", { "scenarios.json": solar }, ["scenarios.json"]);
  const withFile = runShipped("scenario-analysis", "scenario-analysis.mjs", { "scenarios.json": solar }, ["scenarios.json", "--out", "scenarios.xlsx"]);
  const broken = runShipped("scenario-analysis", "scenario-analysis.mjs", { "scenarios.json": "[" }, ["scenarios.json"]);
  const refused = runShipped("scenario-analysis", "scenario-analysis.mjs", { "scenarios.json": { ...solar, base: "Base" } }, ["scenarios.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().weightedValue, 1912.2);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.ok(withFile.read("scenarios.xlsx").equals(scenario.toWorkbook(scenario.compute(solar))), "the shipped script writes the same workbook");
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /base names "Base", which is not a scenario/);
  } finally {
    for (const run of [plain, withFile, broken, refused]) cleanUp(run);
  }
});

test("the scenario analysis worked example quotes the figures the script returns", () => {
  const example = workedExample("scenario-analysis");
  for (const figure of ["-550", "2,610", "5,096", "140", "-3,160", "2,486", "-2,470", "5,646", "1,912.2", "502", "4,718", "2,871", "1.1"]) assert.ok(example.includes(figure), figure);
  assert.deepEqual(JSON.parse(example.match(/```json\n([\s\S]*?)\n```/)[1]), solar);
});
