import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const sensitivity = await loadScript("sensitivity-analysis", "sensitivity-analysis.mjs");

const gym = {
  title: "New gym site", output: "Annual profit", unit: "AUD",
  formula: "members * (monthlyFee * 12 - costPerMember) - rent - staff",
  threshold: 0,
  drivers: {
    members: { base: 1500, low: 1100, high: 1750, basis: "Year 2 members at the six most similar sites" },
    monthlyFee: { base: 65, low: 59, high: 69, basis: "Fees at the four gyms within 5 km" },
    costPerMember: { base: 120, low: 100, high: 160, basis: "Lowest and highest site in the 2025 accounts" },
    rent: { base: 420000, low: 400000, high: 460000, basis: "The two lease offers received" },
    staff: { base: 520000, low: 500000, high: 580000, basis: "Roster with and without a second duty manager" },
  },
  linked: [["members", "monthlyFee"]],
};
// The first draft in the worked example: plus or minus 10% on every driver, and no basis.
const flat = { ...gym, linked: undefined, drivers: Object.fromEntries(Object.entries(gym.drivers).map(([name, { base }]) => [name, { base, low: base * 0.9, high: base * 1.1 }])) };
// A sound analysis: three ranges of their own, each with a basis, and no break-even near any range.
const sound = { formula: "a + b + c + 100", drivers: { a: { base: 10, low: 8, high: 13, basis: "x" }, b: { base: 10, low: 7, high: 12, basis: "y" }, c: { base: 10, low: 9, high: 14, basis: "z" } } };
const levels = (result, pattern) => result.checks.filter((check) => pattern.test(check.message)).map((check) => check.level);
const value = (formula, values = {}) => sensitivity.evaluate(sensitivity.parseFormula(formula), new Map(Object.entries(values)));

test("the sensitivity analysis gives the figures its worked example states", () => {
  const result = sensitivity.compute(gym);
  assert.equal(result.baseOutput, 50000);
  assert.equal(result.baseVersusThreshold, "above");
  assert.deepEqual(result.tornado.map((row) => [row.rank, row.driver, row.low, row.high, row.outputAtLow, row.outputAtHigh, row.swing, row.shareOfSwing]), [
    [1, "members", 1100, 1750, -214000, 215000, 429000, 0.5113],
    [2, "monthlyFee", 59, 69, -58000, 122000, 180000, 0.2145],
    [3, "costPerMember", 100, 160, 80000, -10000, 90000, 0.1073],
    [4, "staff", 500000, 580000, 70000, -10000, 80000, 0.0954],
    [5, "rent", 400000, 460000, 70000, 10000, 60000, 0.0715],
  ]);
  assert.deepEqual(result.tornado.map((row) => [row.breakEven, row.breakEvenChange, row.breakEvenInRange]), [[1424.2424, -0.0505, true], [62.2222, -0.0427, true], [153.3333, 0.2778, true], [570000, 0.0962, true], [470000, 0.119, false]]);
  assert.equal(result.totalSwing, 839000);
  assert.equal(result.topDriver, "members");
  assert.equal(result.topShare, 0.5113);
  assert.deepEqual(result.twoWay, { rowDriver: "members", columnDriver: "monthlyFee", rowValues: [1100, 1500, 1750], columnValues: [59, 65, 69], outputs: [[-293200, -214000, -161200], [-58000, 50000, 122000], [89000, 215000, 299000]] });
  assert.deepEqual(result.checks.map((check) => check.level), ["major", "major", "minor"]);
  assert.match(result.checks[0].message, /^members holds 51\.1% of the total swing/);
  assert.match(result.checks[1].message, /crosses 0 inside the range of: members \(at 1424\.2424\), monthlyFee \(at 62\.2222\), costPerMember \(at 153\.3333\), staff \(at 570000\)\./);
  assert.match(result.checks[2].message, /^members, monthlyFee move together/);

  // The first draft's figures, as the example quotes them.
  const draft = sensitivity.compute(flat);
  assert.deepEqual(draft.tornado.map((row) => [row.driver, row.swing]), [["monthlyFee", 234000], ["members", 198000], ["staff", 104000], ["rent", 84000], ["costPerMember", 36000]]);
  assert.deepEqual(draft.checks.map((check) => check.level), ["major", "blocker", "major"]);
});

test("the sensitivity analysis agrees with the algebra of a straight-line model", () => {
  // Another route. Profit = members x margin - fixed, so each swing and each break-even has a closed form.
  const margin = 65 * 12 - 120;
  const fixed = 420000 + 520000;
  const result = sensitivity.compute(gym);
  const row = (name) => result.tornado.find((item) => item.driver === name);
  assert.equal(row("members").swing, (1750 - 1100) * margin);
  assert.equal(row("monthlyFee").swing, 1500 * 12 * (69 - 59));
  assert.equal(row("rent").swing, 460000 - 400000);
  assert.equal(row("members").breakEven, Math.round((fixed / margin) * 1e4) / 1e4);
  assert.equal(row("monthlyFee").breakEven, Math.round(((fixed / 1500 + 120) / 12) * 1e4) / 1e4);
  // At each break-even value the model gives the threshold.
  for (const item of result.tornado) {
    const values = Object.fromEntries(Object.entries(gym.drivers).map(([name, driver]) => [name, driver.base]));
    assert.ok(Math.abs(value(gym.formula, { ...values, [item.driver]: item.breakEven })) < 15, item.driver);
  }
  // The shares add to 1 and the swings add to the total.
  assert.ok(Math.abs(result.tornado.reduce((total, item) => total + item.shareOfSwing, 0) - 1) < 0.001);
  assert.equal(result.tornado.reduce((total, item) => total + item.swing, 0), result.totalSwing);
});

test("the sensitivity analysis reads a formula as arithmetic and never as code", () => {
  assert.equal(value("2 + 3 * 4"), 14);
  assert.equal(value("(2 + 3) * 4"), 20);
  assert.equal(value("20 / 4 / 5"), 1);
  assert.equal(value("10 - 4 - 3"), 3);
  assert.equal(value("-a * -(b - 1.5) + .5", { a: 2, b: 4 }), 5.5);
  assert.equal(value("--a + +a", { a: 3 }), 6);
  assert.equal(value("a_1 * B2", { a_1: 6, B2: 7 }), 42);
  assert.deepEqual([...sensitivity.namesIn(sensitivity.parseFormula("a * (b - a) / c2"))], ["a", "b", "c2"]);
  assert.equal(value("1 / (a - a)", { a: 2 }), Infinity);
  for (const [text, message] of [
    ["", /formula is required/],
    [undefined, /formula is required/],
    ["a ^ 2", /has "\^" at position 3, which it cannot use/],
    ["process.exit(1)", /has "\." at position 8/],
    ["a; b", /has ";" at position 2/],
    ['a + "b"', /has """ at position 5/],
    ["a[0]", /has "\[" at position 2/],
    ["a => a", /has "=" at position 3/],
    ["a b", /cannot be read at position 3/],
    ["f(a)", /cannot be read at position 2/],
    ["2 a", /cannot be read at position 3/],
    ["(a + b", /ends too early/],
    ["a + b)", /cannot be read at position 6/],
    ["a * / b", /cannot be read at position 5/],
    ["a +", /ends too early/],
    ["()", /cannot be read at position 2/],
    ["1e5", /cannot be read at position 2/],
    ["a".padEnd(1001, " "), /longer than 1,000 characters/],
    ["(".repeat(51) + "a" + ")".repeat(51), /more than 50 deep/],
  ]) assert.throws(() => sensitivity.parseFormula(text), message, String(text).slice(0, 20));
  // A name is looked up in the drivers only. Names that exist on every JavaScript object are not drivers.
  assert.throws(() => sensitivity.compute({ formula: "constructor + a", drivers: { a: { base: 1, low: 0, high: 2, basis: "x" } } }), /The formula uses constructor, which is not in drivers/);
  assert.throws(() => sensitivity.compute({ formula: "a + toString", drivers: { a: { base: 1, low: 0, high: 2, basis: "x" } } }), /uses toString/);
});

test("the sensitivity analysis finds a break-even on a curve, and gives none where there is none", () => {
  // Profit = price x (1000 - 50 x price) - 3000 is zero at price = 10 - sqrt(40) and 10 + sqrt(40).
  const curve = sensitivity.compute({ formula: "price * (1000 - 50 * price) - 3000", drivers: { price: { base: 8, low: 3, high: 9, basis: "x" } } });
  assert.equal(curve.tornado[0].breakEven, Math.round((10 - Math.sqrt(40)) * 1e4) / 1e4);
  assert.equal(curve.tornado[0].breakEvenInRange, true);
  // Outside the range, the nearest crossing is reported and marked as outside.
  const outside = sensitivity.compute({ formula: "100 / x - 10", drivers: { x: { base: 5, low: 4, high: 8, basis: "x" } } });
  assert.deepEqual([outside.tornado[0].breakEven, outside.tornado[0].breakEvenInRange], [10, false]);
  assert.deepEqual(levels(outside, /crosses/), []);
  // The sign changes where the formula divides by zero. That is not a break-even.
  const pole = sensitivity.compute({ formula: "1 / (x - 5)", drivers: { x: { base: 4.5, low: 4, high: 6, basis: "x" } } });
  assert.deepEqual([pole.tornado[0].breakEven, pole.tornado[0].breakEvenInRange, pole.tornado[0].breakEvenChange], [null, null, null]);
  // A threshold other than zero.
  const hurdle = sensitivity.compute({ ...gym, threshold: 100000 });
  assert.equal(hurdle.baseVersusThreshold, "below");
  assert.equal(hurdle.tornado[0].breakEven, Math.round((1040000 / 660) * 1e4) / 1e4);
  // A driver with no slope has no break-even.
  const level = sensitivity.compute({ formula: "a - a + b", drivers: { a: { base: 1, low: 0, high: 2, basis: "x" }, b: { base: 5, low: 4, high: 7, basis: "y" } } });
  assert.equal(level.tornado.find((row) => row.driver === "a").breakEven, null);
  assert.equal(level.twoWay, null);
});

test("the sensitivity analysis raises no check on sound ranges, and each check on ranges made to trigger it", () => {
  const good = sensitivity.compute(sound);
  assert.deepEqual(good.checks, []);
  assert.deepEqual(good.tornado.map((row) => [row.rank, row.swing, row.breakEven, row.breakEvenInRange]), [[1, 5, -120, false], [1, 5, -120, false], [1, 5, -120, false]]);

  // Every range the same percentage. With no basis at all it blocks; with a basis for each it is reported.
  const lazy = sensitivity.compute(flat);
  assert.deepEqual(levels(lazy, /Every range is the same plus or minus 10%/), ["blocker"]);
  assert.deepEqual(levels(lazy, /^No basis for the range of: members, monthlyFee, costPerMember, rent, staff\./), ["major"]);
  const lazyWithBasis = sensitivity.compute({ ...flat, drivers: Object.fromEntries(Object.entries(flat.drivers).map(([name, driver]) => [name, { ...driver, basis: "No history exists" }])) });
  assert.deepEqual(levels(lazyWithBasis, /Every range is the same plus or minus 10%/), ["major"]);
  assert.deepEqual(levels(lazyWithBasis, /No basis/), []);
  // One range that is not the same, and the check is silent.
  assert.deepEqual(levels(sensitivity.compute({ ...flat, drivers: { ...flat.drivers, rent: { base: 420000, low: 400000, high: 462000 } } }), /Every range is the same/), []);
  // The same width but not symmetric is not the same percentage.
  assert.deepEqual(levels(sensitivity.compute({ formula: "a + b", drivers: { a: { base: 10, low: 9, high: 12 }, b: { base: 20, low: 18, high: 24 } } }), /Every range is the same/), []);

  const oneBare = sensitivity.compute({ ...gym, drivers: { ...gym.drivers, rent: { base: 420000, low: 400000, high: 460000, basis: "  " } } });
  assert.deepEqual(levels(oneBare, /^No basis for the range of: rent\./), ["major"]);

  assert.deepEqual(levels(sensitivity.compute(gym), /^members holds 51\.1%/), ["major"]);
  // At exactly half, or with two drivers, there is no finding.
  assert.deepEqual(levels(sensitivity.compute({ formula: "a + b + c", threshold: -99, drivers: { a: { base: 10, low: 8, high: 12, basis: "x" }, b: { base: 10, low: 9, high: 11, basis: "y" }, c: { base: 10, low: 9, high: 11, basis: "z" } } }), /holds/), []);
  assert.deepEqual(levels(sensitivity.compute({ formula: "a + b", threshold: -99, drivers: { a: { base: 10, low: 1, high: 30, basis: "x" }, b: { base: 10, low: 9, high: 11.5, basis: "y" } } }), /holds/), []);

  assert.deepEqual(levels(sensitivity.compute(gym), /crosses 0 inside the range/), ["major"]);
  assert.deepEqual(levels(sensitivity.compute({ ...gym, threshold: -300000 }), /crosses/), []);

  const unused = sensitivity.compute({ ...sound, drivers: { ...sound.drivers, d: { base: 5, low: 4, high: 7, basis: "w" } } });
  assert.deepEqual(levels(unused, /^No swing from: d\. A driver that is not in the formula cannot move the output/), ["minor"]);
  assert.equal(unused.tornado.find((row) => row.driver === "d").breakEven, null);
  assert.deepEqual(levels(sensitivity.compute({ ...sound, linked: [["a", "b"], ["a", "nobody"], "a"] }), /^a, b move together.*scenario-analysis/), ["minor"]);
  const single = sensitivity.compute({ formula: "a * b", threshold: 5, drivers: { a: { base: 10, low: 8, high: 13, basis: "x" }, b: 2 } });
  assert.deepEqual(single.checks.map((check) => [check.level, check.message]), [["minor", "One driver is flexed. A ranking needs at least two."]]);
  assert.deepEqual(single.drivers[1], { name: "b", base: 2, low: null, high: null, basis: null, flexed: false });
  assert.equal(single.twoWay, null);
});

test("the sensitivity analysis refuses input it cannot compute, and says what to give", () => {
  const one = (driver, formula = "a + 1") => ({ formula, drivers: { a: driver } });
  assert.throws(() => sensitivity.compute([]), /must be a JSON object/);
  assert.throws(() => sensitivity.compute({ drivers: {} }), /formula is required/);
  assert.throws(() => sensitivity.compute({ formula: "a" }), /drivers is required/);
  assert.throws(() => sensitivity.compute({ formula: "a", drivers: {} }), /drivers is required/);
  assert.throws(() => sensitivity.compute({ ...sound, threshold: "0" }), /threshold must be a number/);
  assert.throws(() => sensitivity.compute({ formula: "a", drivers: { "unit cost": { base: 1 } } }), /Driver name "unit cost" cannot be used in a formula/);
  assert.throws(() => sensitivity.compute(one({ low: 1, high: 2 })), /Driver a needs a "base" number/);
  assert.throws(() => sensitivity.compute(one({ base: 1, low: 0 })), /Driver a has only one end of its range/);
  assert.throws(() => sensitivity.compute(one({ base: 1, low: "0", high: 2 })), /Driver a needs numbers for "low" and "high"/);
  assert.throws(() => sensitivity.compute(one({ base: 5, low: 6, high: 9 })), /Driver a has base 5 outside its range of 6 to 9/);
  assert.throws(() => sensitivity.compute(one({ base: 5, low: 9, high: 1 })), /outside its range/);
  assert.throws(() => sensitivity.compute({ formula: "a * price", drivers: { a: { base: 1, low: 0, high: 2 } } }), /The formula uses price, which is not in drivers/);
  assert.throws(() => sensitivity.compute(one({ base: 5 })), /No driver has a range/);
  assert.throws(() => sensitivity.compute(one({ base: 0, low: 0, high: 2 }, "10 / a")), /no value at the base values\. It divides by zero there/);
  assert.throws(() => sensitivity.compute(one({ base: 1, low: 0, high: 2 }, "10 / a")), /no value with a at 0\. It divides by zero there/);
});

test("the sensitivity analysis workbook carries the model as live formulas with the computed values", () => {
  const buffer = sensitivity.toWorkbook(sensitivity.compute(gym));
  const sheets = unzip(buffer);
  assert.match(sheets["xl/workbook.xml"], /<sheet name="Tornado" sheetId="1"[^>]*\/><sheet name="Drivers" sheetId="2"[^>]*\/><sheet name="Two-way" sheetId="3"[^>]*\/><sheet name="Checks" sheetId="4"/);
  const cells = formulas(buffer);
  const at = (sheet, cell) => cells.find(([file, name]) => file.endsWith(`sheet${sheet}.xml`) && name === cell)?.slice(2);
  // Drivers are in rows 5 to 9 of the Drivers sheet: base in B, low in C, high in D.
  assert.deepEqual(at(1, "B2"), ["(((Drivers!$B$5*((Drivers!$B$6*12)-Drivers!$B$7))-Drivers!$B$8)-Drivers!$B$9)", 50000]);
  assert.deepEqual(at(1, "D6"), ["(((Drivers!$C$5*((Drivers!$B$6*12)-Drivers!$B$7))-Drivers!$B$8)-Drivers!$B$9)", -214000]);
  assert.deepEqual(at(1, "E7"), ["(((Drivers!$B$5*((Drivers!$D$6*12)-Drivers!$B$7))-Drivers!$B$8)-Drivers!$B$9)", 122000]);
  assert.deepEqual(at(1, "B6"), ["Drivers!$C$5", 1100]);
  assert.deepEqual(at(1, "F6"), ["ABS(E6-D6)", 429000]);
  assert.deepEqual(at(1, "G6"), ["F6/SUM($F$6:$F$10)", 0.5113]);
  assert.deepEqual(["H6", "H7", "H8", "H9", "H10"].map((cell) => at(1, cell)), [1, 2, 3, 4, 5].map((rank, index) => [`RANK(F${6 + index},$F$6:$F$10)`, rank]));
  assert.deepEqual(at(1, "F11"), ["SUM(F6:F10)", 839000]);
  // The two-way table: members down, monthly fee across.
  assert.deepEqual(at(3, "B5"), ["(((Drivers!$C$5*((Drivers!$C$6*12)-Drivers!$B$7))-Drivers!$B$8)-Drivers!$B$9)", -293200]);
  assert.deepEqual(at(3, "D7"), ["(((Drivers!$D$5*((Drivers!$D$6*12)-Drivers!$B$7))-Drivers!$B$8)-Drivers!$B$9)", 299000]);
  assert.equal(cells.filter(([file]) => file.endsWith("sheet2.xml")).length, 0, "the Drivers sheet holds typed values only");
  assert.match(sheets["xl/worksheets/sheet2.xml"], /Year 2 members at the six most similar sites/);
  assert.match(sheets["xl/worksheets/sheet4.xml"], /major: members holds 51\.1% of the total swing/);
  assert.ok(buffer.equals(sensitivity.toWorkbook(sensitivity.compute(gym))), "two runs give the same bytes");
  // With one flexed driver there is no two-way sheet, and a fixed driver shows as fixed.
  const small = unzip(sensitivity.toWorkbook(sensitivity.compute({ formula: "a * b", drivers: { a: { base: 10, low: 8, high: 13, basis: "x" }, b: 2 } })));
  assert.match(small["xl/workbook.xml"], /<sheet name="Tornado" sheetId="1"[^>]*\/><sheet name="Drivers" sheetId="2"[^>]*\/><sheet name="Checks" sheetId="3"/);
  assert.match(small["xl/worksheets/sheet2.xml"], /Fixed/);
});

test("the sensitivity analysis script runs from the command line, with and without an output file", () => {
  const plain = runShipped("sensitivity-analysis", "sensitivity-analysis.mjs", { "model.json": gym }, ["model.json"]);
  const withFile = runShipped("sensitivity-analysis", "sensitivity-analysis.mjs", { "model.json": gym }, ["model.json", "--out", "tornado.xlsx"]);
  const broken = runShipped("sensitivity-analysis", "sensitivity-analysis.mjs", { "model.json": "{" }, ["model.json"]);
  const unsafe = runShipped("sensitivity-analysis", "sensitivity-analysis.mjs", { "model.json": { ...gym, formula: "process.exit(0)" } }, ["model.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().tornado[0].swing, 429000);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.ok(withFile.read("tornado.xlsx").equals(sensitivity.toWorkbook(sensitivity.compute(gym))), "the shipped script writes the same workbook");
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(unsafe.status, 1);
    assert.match(unsafe.stderr, /which it cannot use/);
  } finally {
    for (const run of [plain, withFile, broken, unsafe]) cleanUp(run);
  }
});

test("the sensitivity analysis worked example quotes the figures the script returns", () => {
  const example = workedExample("sensitivity-analysis");
  for (const figure of ["50,000", "-214,000", "215,000", "429,000", "51.13%", "-58,000", "122,000", "180,000", "21.45%", "90,000", "10.73%", "80,000", "9.54%", "60,000", "7.15%", "839,000", "1,424.24", "-5.05%", "62.22", "-4.27%", "153.33", "27.78%", "570,000", "9.62%", "470,000", "11.9%", "-293,200", "-161,200", "89,000", "299,000", "234,000", "198,000", "51.1%"]) assert.ok(example.includes(figure), figure);
  assert.deepEqual(JSON.parse(example.match(/```json\n([\s\S]*?)\n```/)[1]), gym);
});
