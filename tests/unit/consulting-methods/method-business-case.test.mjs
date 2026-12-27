import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const businessCase = await loadScript("business-case", "business-case.mjs");

const warehouse = {
  title: "Warehouse automation", currency: "AUD thousand", periodLabel: "Year", discountRate: 0.1, hurdleRate: 0.12,
  project: { costs: [900, 120, 120, 120, 120], benefits: [0, 380, 520, 560, 560] },
  baseCase: { costs: [0, 40, 40, 40, 40], benefits: [0, 0, 0, 0, 0] },
};

test("the business case gives the figures its worked example states", () => {
  const result = businessCase.compute(warehouse);
  assert.deepEqual(result.series.net, [-900, 300, 440, 480, 480]);
  assert.deepEqual(result.series.presentValue, [-900, 272.73, 363.64, 360.63, 327.85]);
  assert.equal(result.npv, 424.84);
  assert.equal(result.irr, 0.2863);
  assert.equal(result.paybackPeriods, 2.33);
  assert.equal(result.discountedPaybackPeriods, 2.73);
  assert.equal(result.benefitCostRatio, 1.37);
  assert.equal(result.breakEvenBenefitShare, 0.7308);
  assert.deepEqual(result.sensitivity.map((item) => item.npv), [109.16, 194.12, -66.37, -514.53]);
  assert.deepEqual(result.checks.map((check) => check.level), ["major"]);
  // The rate the script calls IRR brings NPV to zero.
  assert.ok(Math.abs(businessCase.npv(businessCase.irr(result.series.net).value, result.series.net)) < 1e-6);
});

test("the business case blocks a case with no base case and refuses input it cannot compute", () => {
  const { baseCase, ...alone } = warehouse;
  assert.ok(businessCase.compute(alone).checks.some((check) => check.level === "blocker" && /base case/.test(check.message)));
  assert.throws(() => businessCase.compute({ ...warehouse, discountRate: 10 }), /fraction/);
  assert.throws(() => businessCase.compute({ ...warehouse, baseCase: { costs: [0, 40], benefits: [0, 0] } }), /periods/);
  assert.throws(() => businessCase.compute({ ...warehouse, project: { costs: [900, -1, 0, 0, 0], benefits: [0, 1, 1, 1, 1] } }), /negative/);
});

test("the business case gives no IRR when the cash flows change sign twice, and says a weak case is weak", () => {
  const twice = businessCase.compute({ discountRate: 0.1, project: { costs: [100, 0, 300], benefits: [0, 350, 0] }, baseCase: { costs: [0, 0, 0], benefits: [0, 0, 0] } });
  assert.equal(twice.irr, null);
  assert.ok(twice.checks.some((check) => /no single IRR/.test(check.message)));
  const weak = businessCase.compute({ discountRate: 0.1, project: { costs: [1000, 0, 0], benefits: [0, 300, 300] }, baseCase: { costs: [0, 0, 0], benefits: [0, 0, 0] } });
  assert.ok(weak.npv < 0);
  assert.match(weak.decision, /not positive/);
  assert.equal(weak.paybackPeriods, null);
});

test("the business case workbook carries formulas whose values are the computed figures", () => {
  const buffer = businessCase.toWorkbook(businessCase.compute(warehouse));
  const sheets = unzip(buffer);
  assert.match(sheets["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Cash flows" sheetId="2"/);
  const cells = formulas(buffer);
  assert.deepEqual(cells.find(([, cell, formula]) => cell === "B3" && formula.startsWith("SUM(")), ["xl/worksheets/sheet1.xml", "B3", "SUM('Cash flows'!B14:F14)", 424.84]);
  assert.deepEqual(cells.find(([, , formula]) => formula.startsWith("IRR(")).slice(2), ["IRR('Cash flows'!B11:F11)", 0.2863]);
  assert.deepEqual(cells.find(([sheet, cell]) => sheet.endsWith("sheet2.xml") && cell === "C11").slice(2), ["C10-C9", 300]);
  assert.ok(buffer.equals(businessCase.toWorkbook(businessCase.compute(warehouse))), "two runs give the same bytes");
});

test("the business case script runs from the command line, with and without an output file", () => {
  const plain = runShipped("business-case", "business-case.mjs", { "case.json": warehouse }, ["case.json"]);
  const withFile = runShipped("business-case", "business-case.mjs", { "case.json": warehouse }, ["case.json", "--out", "case.xlsx"]);
  const broken = runShipped("business-case", "business-case.mjs", { "case.json": "{" }, ["case.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().npv, 424.84);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.equal(withFile.read("case.xlsx").subarray(0, 2).toString(), "PK");
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
  } finally {
    for (const run of [plain, withFile, broken]) cleanUp(run);
  }
});

test("the business case worked example quotes the figures the script returns", () => {
  for (const figure of ["424.84", "28.63%", "2.33 years", "2.73 years", "1.37", "73.08%", "109.16", "194.12", "-66.37", "-514.53", "272.73", "327.85"]) assert.ok(workedExample("business-case").includes(figure), figure);
});
