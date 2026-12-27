import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const model = await loadScript("financial-model", "financial-model.mjs");

const bakery = {
  title: "Harbour Bakery wholesale line", currency: "AUD thousand", periodLabel: "Year", periods: 3,
  drivers: {
    units: { value: [400, 500, 575], unit: "thousand loaves", source: "Letters of intent from 14 cafes and 2 grocers" },
    price: { value: 4.5, unit: "AUD per loaf", source: "Wholesale price list, 2026" },
    unitCost: { value: 2.6, unit: "AUD per loaf", source: "Costed recipe and 2026 flour contract" },
    fixedCosts: { value: [520, 560, 590], source: "Staffing plan and lease quote" },
    capex: { value: [450, 50, 50], source: "Oven and van quotes" },
    usefulLife: { value: 5, unit: "years", source: "Accounting policy" },
    receivableDays: { value: 45, unit: "days", assumption: true },
    inventoryDays: { value: 10, unit: "days", assumption: true },
    payableDays: { value: 30, unit: "days", source: "Supplier terms" },
    taxRate: { value: 0.25, source: "Company tax rate" },
  },
  opening: { cash: 300, shareCapital: 300 },
  plausible: { revenueGrowth: [-0.05, 0.3], ebitdaMargin: [0.05, 0.25] },
};
// The same model with enough cash: no check should fire.
const funded = { ...bakery, opening: { cash: 500, shareCapital: 500 } };
const withDrivers = (changes, base = funded) => ({ ...base, drivers: { ...base.drivers, ...changes } });
const levels = (result, pattern) => result.checks.filter((check) => pattern.test(check.message)).map((check) => check.level);

test("the financial model gives the figures its worked example states", () => {
  const result = model.compute(bakery);
  assert.deepEqual(result.incomeStatement, {
    revenue: [1800, 2250, 2587.5], costOfSales: [1040, 1300, 1495], grossProfit: [760, 950, 1092.5], fixedCosts: [520, 560, 590], ebitda: [240, 390, 502.5],
    depreciation: [90, 100, 110], ebit: [150, 290, 392.5], tax: [37.5, 72.5, 98.13], netProfit: [112.5, 217.5, 294.38],
  });
  assert.deepEqual(result.cashFlow, {
    netProfit: [112.5, 217.5, 294.38], depreciation: [90, 100, 110], workingCapitalChange: [-164.93, -41.23, -30.92], operatingCashFlow: [37.57, 276.27, 373.45],
    capex: [450, 50, 50], freeCashFlow: [-412.43, 226.27, 323.45], openingCash: [300, -112.43, 113.84], closingCash: [-112.43, 113.84, 437.29],
  });
  assert.deepEqual(result.balanceSheet, {
    cash: [300, -112.43, 113.84, 437.29], receivables: [0, 221.92, 277.4, 319.01], inventory: [0, 28.49, 35.62, 40.96], fixedAssets: [0, 360, 310, 250], totalAssets: [300, 497.98, 736.85, 1047.25],
    payables: [0, 85.48, 106.85, 122.88], shareCapital: [300, 300, 300, 300], retainedEarnings: [0, 112.5, 330, 624.38], totalLiabilitiesAndEquity: [300, 497.98, 736.85, 1047.25], difference: [0, 0, 0, 0],
  });
  assert.deepEqual(result.metrics, { revenueGrowth: [null, 0.25, 0.15], grossMargin: [0.4222, 0.4222, 0.4222], ebitdaMargin: [0.1333, 0.1733, 0.1942], totalFreeCashFlow: 137.29, lowestCash: -112.43, lowestCashPeriod: 1 });
  assert.equal(result.balances, true);
  assert.deepEqual(result.checks.map((check) => check.level), ["major"]);
  assert.match(result.checks[0].message, /Cash is negative in period 1\. The lowest point is -112\.43 in period 1/);
  assert.deepEqual(result.drivers.filter((driver) => driver.basis === "assumption").map((driver) => driver.name), ["receivableDays", "inventoryDays"]);
});

test("the financial model's closing cash agrees with a count of money in and money out", () => {
  // Another route: over three years, cash moves by what customers paid, less what was paid out. No statement is used.
  const units = [400, 500, 575];
  const revenue = units.map((value) => value * 4.5);
  const costOfSales = units.map((value) => value * 2.6);
  const fixed = [520, 560, 590];
  const capex = [450, 50, 50];
  const depreciation = [450 / 5, 500 / 5, 550 / 5];
  const tax = revenue.map((value, t) => (value - costOfSales[t] - fixed[t] - depreciation[t]) * 0.25);
  const total = (values) => values.reduce((a, b) => a + b, 0);
  const owedByCustomers = (revenue[2] * 45) / 365;
  const stock = (costOfSales[2] * 10) / 365;
  const owedToSuppliers = (costOfSales[2] * 30) / 365;
  const cash = 300 + (total(revenue) - owedByCustomers) - (total(costOfSales) + stock - owedToSuppliers) - total(fixed) - total(tax) - total(capex);
  const result = model.compute(bakery);
  assert.ok(Math.abs(cash - result.cashFlow.closingCash[2]) < 0.005, `${cash}`);
  assert.equal(result.balanceSheet.cash[3], result.cashFlow.closingCash[2]);
  // Equity moves only by profit: there is no dividend and no new capital.
  assert.ok(Math.abs(result.balanceSheet.totalAssets[3] - result.balanceSheet.payables[3] - 300 - total(result.incomeStatement.netProfit)) < 0.011);
});

test("the financial model writes assets off over the useful life and no longer", () => {
  const result = model.compute({ periods: 4, drivers: { units: 100, price: 10, unitCost: 4, fixedCosts: 100, capex: { value: [100, 0, 60, 0] }, usefulLife: 2, receivableDays: 0, payableDays: 0 }, opening: { cash: 50, fixedAssets: 80, shareCapital: 130 } });
  assert.deepEqual(result.incomeStatement.depreciation, [90, 90, 30, 30]);
  assert.deepEqual(result.balanceSheet.fixedAssets, [80, 90, 0, 30, 0]);
  assert.deepEqual(result.balanceSheet.difference, [0, 0, 0, 0, 0]);
});

test("the financial model raises no check on a sound model, and each check on a model made to trigger it", () => {
  assert.deepEqual(model.compute(funded).checks, []);

  // The opening balance sheet is out by 40, so every period is out by 40.
  const unbalanced = model.compute({ ...funded, opening: { cash: 500, shareCapital: 460 } });
  assert.deepEqual(levels(unbalanced, /balance sheet does not balance in period 0, 1, 2, 3/), ["blocker"]);
  assert.match(unbalanced.checks[0].message, /is 40, 40, 40, 40\. The opening balance sheet is out/);
  assert.equal(unbalanced.balances, false);
  assert.deepEqual(unbalanced.balanceSheet.difference, [40, 40, 40, 40]);

  // The two statements are built by two routes. A fault in either shows as a difference.
  assert.deepEqual(model.integrityChecks({ difference: [0, 0, 0], cash: [10, 20, 30] }, { closingCash: [20, 30] }), []);
  const untied = model.integrityChecks({ difference: [0, 0, 0], cash: [10, 20, 30] }, { closingCash: [20, 27.5] });
  assert.deepEqual(untied.map((check) => check.level), ["blocker"]);
  assert.match(untied[0].message, /does not tie to the cash flow in period 2\. The difference is 2\.5\./);
  assert.match(model.integrityChecks({ difference: [0, 0, -3], cash: [10, 20, 30] }, { closingCash: [20, 30] })[0].message, /period 2\..* is -3\. Find the line/);

  assert.deepEqual(levels(model.compute(bakery), /Cash is negative/), ["major"]);
  const fast = model.compute(withDrivers({ units: { value: [400, 560, 600], source: "x" } }));
  assert.deepEqual(levels(fast, /Revenue growth is outside the plausible range of -5% to 30% in period 2 \(40%\)/), ["major"]);
  const rich = model.compute(withDrivers({ unitCost: { value: 1.5, source: "x" } }));
  assert.deepEqual(levels(rich, /EBITDA margin is outside the plausible range of 5% to 25% in period 1 \(37\.8%\), 2 \(41\.8%\), 3 \(43\.9%\)/), ["major"]);
  const { plausible, ...noRange } = funded;
  assert.deepEqual(levels(model.compute(noRange), /No plausible range was stated.*-20% to 50% and -10% to 40%/), ["minor"]);
  assert.deepEqual(model.compute(noRange).plausible, { revenueGrowth: [-0.2, 0.5], ebitdaMargin: [-0.1, 0.4], stated: false });

  const unsourced = model.compute(withDrivers({ price: { value: 4.5 }, capex: [450, 50, 50] }));
  assert.deepEqual(levels(unsourced, /^No source for: price, capex\./), ["major"]);
  const guessed = model.compute(withDrivers({ units: { value: [400, 500, 575], assumption: true }, price: { value: 4.5, assumption: true }, unitCost: { value: 2.6, assumption: true }, fixedCosts: { value: [520, 560, 590], assumption: true } }));
  assert.deepEqual(levels(guessed, /^6 of 10 drivers are assumptions \(units, price, unitCost, fixedCosts, receivableDays, inventoryDays\)/), ["minor"]);

  const lossFirst = model.compute(withDrivers({ units: { value: [250, 500, 575], source: "x" } }, { ...funded, opening: { cash: 900, shareCapital: 900 }, plausible: { revenueGrowth: [-1, 2], ebitdaMargin: [-1, 1] } }));
  assert.ok(lossFirst.incomeStatement.ebit[0] < 0 && lossFirst.incomeStatement.tax[0] === 0 && lossFirst.incomeStatement.tax[1] > 0);
  assert.deepEqual(levels(lossFirst, /does not carry tax losses forward/), ["minor"]);
  const flat = model.compute(withDrivers({ units: { value: [400, 500, 600], source: "x" }, fixedCosts: { value: 520, source: "x" } }, { ...funded, plausible: { revenueGrowth: [-1, 2], ebitdaMargin: [-1, 1] } }));
  assert.deepEqual(levels(flat, /Fixed costs stay flat while revenue grows by 50%/), ["minor"]);
});

test("the financial model refuses input it cannot compute, and says what to give", () => {
  assert.throws(() => model.compute(null), /must be a JSON object/);
  assert.throws(() => model.compute({ ...funded, periods: 1 }), /periods is required: a whole number from 2 to 60/);
  assert.throws(() => model.compute({ ...funded, daysInPeriod: 0 }), /daysInPeriod must be a positive number/);
  assert.throws(() => model.compute({ periods: 3 }), /drivers is required/);
  const { price, ...noPrice } = funded.drivers;
  assert.throws(() => model.compute({ ...funded, drivers: noPrice }), /Driver price is missing/);
  assert.throws(() => model.compute(withDrivers({ headcount: 4 })), /headcount is not a driver of this model\. The drivers are: units, price/);
  assert.throws(() => model.compute(withDrivers({ units: { value: [400, 500], source: "x" } })), /Driver units has 2 values\. Give one value, or one for each of the 3 periods/);
  assert.throws(() => model.compute(withDrivers({ units: { value: [400, "500", 575] } })), /Driver units must hold numbers only/);
  assert.throws(() => model.compute(withDrivers({ price: { source: "x" } })), /Driver price needs a "value"/);
  assert.throws(() => model.compute(withDrivers({ fixedCosts: -5 })), /Driver fixedCosts cannot be negative/);
  assert.throws(() => model.compute(withDrivers({ taxRate: 25 })), /taxRate 25 reads as 2500%\. Give a fraction such as 0\.25/);
  assert.throws(() => model.compute(withDrivers({ usefulLife: 2.5 })), /usefulLife must be one whole number/);
  assert.throws(() => model.compute(withDrivers({ usefulLife: { value: [5, 5, 5] } })), /usefulLife must be one whole number/);
  assert.throws(() => model.compute({ ...funded, opening: { cash: "500" } }), /opening\.cash must be a number/);
  assert.throws(() => model.compute({ ...funded, opening: { debt: 100 } }), /debt is not an opening balance of this model/);
  assert.throws(() => model.compute({ ...funded, plausible: { revenueGrowth: [0.3, 0.1], ebitdaMargin: [0, 1] } }), /plausible\.revenueGrowth must be a low and a high fraction/);
});

test("the financial model workbook carries formulas whose values are the computed figures", () => {
  const buffer = model.toWorkbook(model.compute(bakery));
  const sheets = unzip(buffer);
  assert.match(sheets["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Inputs" sheetId="2"[^>]*\/><sheet name="Model" sheetId="3"/);
  const cells = formulas(buffer);
  // The helper returns formula text as the file holds it, so < and > arrive escaped.
  const plain = (text) => text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const at = (sheet, cell) => cells.filter(([file, name]) => file.endsWith(`sheet${sheet}.xml`) && name === cell).map(([, , formula, value]) => [plain(formula), value])[0];
  assert.deepEqual(at(3, "C5"), ["Inputs!C5*Inputs!C6", 1800]);
  assert.deepEqual(at(3, "E10"), ["(IF(E$3<=Inputs!$C$15,Inputs!$C$22,0)+SUMPRODUCT((Inputs!$C$4:$E$4>=E$3-Inputs!$C$15+1)*(Inputs!$C$4:$E$4<=E$3)*Inputs!$C$9:$E$9))/Inputs!$C$15", 110]);
  assert.deepEqual(at(3, "E12"), ["MAX(0,E11)*Inputs!E13", 98.13]);
  assert.deepEqual(at(3, "C16"), ["B16+C5-(C17-B17)-C6-(C18-B18)+(C21-B21)-C8-C12-Inputs!C9", -112.43]);
  assert.deepEqual(at(3, "D17"), ["D5*Inputs!D10/Inputs!$C$16", 277.4]);
  assert.deepEqual(at(3, "E24"), ["SUM(E21:E23)", 1047.25]);
  assert.deepEqual(at(3, "C29"), ["-((C17+C18-C21)-(B17+B18-B21))", -164.93]);
  assert.deepEqual(at(3, "E34"), ["E33+E32", 437.29]);
  // The two checks are live formulas, one for each period, and each is zero.
  assert.deepEqual(["B37", "C37", "D37", "E37"].map((cell) => at(3, cell)), [["B20-B24", 0], ["C20-C24", 0], ["D20-D24", 0], ["E20-E24", 0]]);
  assert.deepEqual(["C38", "D38", "E38"].map((cell) => at(3, cell)), [["C16-C34", 0], ["D16-D34", 0], ["E16-E34", 0]]);
  assert.deepEqual(at(3, "D41"), ["D5/C5-1", 0.25]);
  assert.equal(at(3, "C41"), undefined, "no growth for the first period");
  assert.deepEqual(at(1, "B9"), ["Model!C34", -112.43]);
  assert.deepEqual(at(1, "B11"), ["MIN(Model!C34:E34)", -112.43]);
  assert.deepEqual(at(1, "B13"), ["SUMPRODUCT(ABS(Model!B37:E37))", 0]);
  // Every input is a typed value on the Inputs sheet: no formula there, and no number typed inside a Model formula.
  assert.equal(cells.filter(([file]) => file.endsWith("sheet2.xml")).length, 0);
  assert.match(sheets["xl/worksheets/sheet2.xml"], /Letters of intent from 14 cafes and 2 grocers/);
  assert.match(sheets["xl/worksheets/sheet1.xml"], /major: Cash is negative in period 1/);
  assert.ok(buffer.equals(model.toWorkbook(model.compute(bakery))), "two runs give the same bytes");
});

test("the financial model script runs from the command line, with and without an output file", () => {
  const plain = runShipped("financial-model", "financial-model.mjs", { "model.json": bakery }, ["model.json"]);
  const withFile = runShipped("financial-model", "financial-model.mjs", { "model.json": bakery }, ["model.json", "--out", "model.xlsx"]);
  const broken = runShipped("financial-model", "financial-model.mjs", { "model.json": "{" }, ["model.json"]);
  const refused = runShipped("financial-model", "financial-model.mjs", { "model.json": { ...bakery, periods: 0 } }, ["model.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.deepEqual(plain.json().cashFlow.closingCash, [-112.43, 113.84, 437.29]);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.equal(withFile.read("model.xlsx").subarray(0, 2).toString(), "PK");
    assert.ok(withFile.read("model.xlsx").equals(model.toWorkbook(model.compute(bakery))), "the shipped script writes the same workbook");
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /periods is required/);
  } finally {
    for (const run of [plain, withFile, broken, refused]) cleanUp(run);
  }
});

test("the financial model worked example quotes the figures the script returns", () => {
  const example = workedExample("financial-model");
  for (const figure of ["2,587.5", "1,092.5", "502.5", "98.13", "294.38", "-164.93", "-41.23", "-30.92", "37.57", "276.27", "373.45", "-412.43", "226.27", "323.45", "-112.43", "113.84", "437.29", "221.92", "277.4", "319.01", "28.49", "35.62", "40.96", "497.98", "736.85", "1,047.25", "85.48", "106.85", "122.88", "624.38", "13.33%", "17.33%", "19.42%"]) assert.ok(example.includes(figure), figure);
  // The input in the example is the input tested here.
  assert.deepEqual(JSON.parse(example.match(/```json\n([\s\S]*?)\n```/)[1]), bakery);
});
