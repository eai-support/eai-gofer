import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const unitEconomics = await loadScript("unit-economics", "unit-economics.mjs");

const soleTraders = { name: "Sole traders", revenuePerPeriod: 40, variableCostPerPeriod: 14, churnRate: 0.08, newCustomers: 400, acquisition: { marketing: 90000, salesSalaries: 48000, onboarding: 18000 } };
const firms = { name: "Firms", revenuePerPeriod: 220, variableCostPerPeriod: 55, churnRate: 0.02, newCustomers: 150, acquisition: { marketing: 60000, salesSalaries: 150000, onboarding: 45000 } };
const fieldwise = { title: "Fieldwise", currency: "GBP", period: "month", churnBasis: "month", paybackThresholdMonths: 12, segments: [soleTraders, firms] };
// A model with no fault: two segments, each above 3, each paid back inside the threshold.
const sound = { ...fieldwise, segments: [{ ...soleTraders, churnRate: 0.02, acquisition: { marketing: 60000, salesSalaries: 30000, onboarding: 10000 } }, firms] };
const fired = (result, level, pattern) => result.checks.some((check) => check.level === level && pattern.test(check.message));

test("unit economics gives the figures its worked example states", () => {
  const result = unitEconomics.compute(fieldwise);
  const [sole, firm] = result.segments;
  assert.deepEqual([sole.contributionPerPeriod, sole.marginRate, sole.lifetimePeriods, sole.acquisitionSpend, sole.cac, sole.ltv, sole.ltvToCac, sole.paybackMonths], [26, 0.65, 12.5, 156000, 390, 325, 0.83, 15]);
  assert.deepEqual([firm.contributionPerPeriod, firm.marginRate, firm.lifetimePeriods, firm.acquisitionSpend, firm.cac, firm.ltv, firm.ltvToCac, firm.paybackMonths], [165, 0.75, 50, 255000, 1700, 8250, 4.85, 10.3]);
  assert.deepEqual(result.blended, { newCustomers: 550, revenuePerPeriod: 89.09, contributionPerPeriod: 63.91, marginRate: 0.7173, cac: 747.27, ltv: 2486.36, ltvToCac: 3.33, paybackMonths: 11.7 });
  assert.deepEqual(result.checks.map((check) => check.level), ["blocker", "major", "major"]);
});

test("unit economics agrees with a second route: total margin over the lifetime against total spend", () => {
  // Follow the 400 sole traders month by month until almost none are left, and add the margin they leave.
  let customers = 400;
  let margin = 0;
  for (let month = 0; month < 2000; month += 1) {
    margin += customers * (40 - 14);
    customers *= 1 - 0.08;
  }
  const result = unitEconomics.compute(fieldwise);
  assert.ok(Math.abs(margin / 400 - result.segments[0].ltv) < 0.01, `${margin / 400}`);
  assert.ok(Math.abs(margin / 156000 - result.segments[0].ltvToCac) < 0.005, `${margin / 156000}`);
  // The blended ratio is all lifetime margin over all spend.
  assert.equal(Math.round(((400 * 325 + 150 * 8250) / (156000 + 255000)) * 100) / 100, result.blended.ltvToCac);
});

test("unit economics raises no check on a sound model, and each check on the input made for it", () => {
  assert.deepEqual(unitEconomics.compute(sound).checks, []);

  const { variableCostPerPeriod, ...noMargin } = firms;
  const onRevenue = unitEconomics.compute({ ...sound, segments: [noMargin] });
  assert.ok(fired(onRevenue, "blocker", /built on revenue/));
  assert.equal(onRevenue.segments[0].ltv, 11000);
  assert.equal(fired(unitEconomics.compute({ ...sound, segments: [{ ...noMargin, marginRate: 0.75 }] }), "blocker", /built on revenue/), false);
  assert.equal(unitEconomics.compute({ ...sound, segments: [{ ...noMargin, marginRate: 0.75 }] }).segments[0].ltv, 8250);

  const { churnBasis, ...noBasis } = sound;
  assert.ok(fired(unitEconomics.compute(noBasis), "major", /churn basis is not stated/));

  const noSales = unitEconomics.compute({ ...sound, segments: [{ ...firms, acquisition: { marketing: 60000, salesSalaries: 0 } }] });
  assert.ok(fired(noSales, "major", /no sales salaries and no onboarding cost/));
  assert.ok(fired(unitEconomics.compute({ ...sound, segments: [{ ...firms, acquisition: { marketing: 60000, salesSalaries: 150000 } }, sound.segments[0]] }), "major", /Firms: the acquisition cost has no onboarding cost\./));

  assert.ok(fired(unitEconomics.compute(fieldwise), "blocker", /Sole traders: LTV to CAC is 0\.83/));
  const thin = unitEconomics.compute({ ...sound, segments: [{ ...firms, churnRate: 0.04 }, sound.segments[0]] });
  assert.equal(thin.segments[0].ltvToCac, 2.43);
  assert.ok(fired(thin, "major", /Firms: LTV to CAC is 2\.43, under 3/));
  assert.equal(fired(thin, "blocker", /./), false);

  assert.ok(fired(unitEconomics.compute(fieldwise), "major", /paid back in 15 months, over the threshold of 12\./));
  assert.ok(fired(unitEconomics.compute({ ...sound, paybackThresholdMonths: 6 }), "major", /Firms: the acquisition cost is paid back in 10\.3 months, over the threshold of 6/));
  const { paybackThresholdMonths, ...noThreshold } = fieldwise;
  assert.ok(fired(unitEconomics.compute(noThreshold), "major", /threshold of 12 \(the default; none was stated\)/));

  assert.ok(fired(unitEconomics.compute(fieldwise), "major", /blended LTV to CAC is 3\.33, but Sole traders is under 1/));
  assert.ok(fired(unitEconomics.compute({ ...sound, segments: [firms] }), "minor", /One segment is given/));

  const loss = unitEconomics.compute({ ...sound, segments: [{ ...firms, variableCostPerPeriod: 230 }, sound.segments[0]] });
  assert.ok(fired(loss, "blocker", /contribution margin is -10/));
  assert.equal(loss.segments[0].paybackMonths, null);
  assert.match(unzip(unitEconomics.toWorkbook(loss))["xl/worksheets/sheet1.xml"], /<c r="P8" t="inlineStr"><is><t xml:space="preserve">Never<\/t>/);
});

test("unit economics converts a yearly churn rate and yearly revenue to the right lifetime and payback", () => {
  const yearlyChurn = unitEconomics.compute({ ...sound, churnBasis: "year", segments: [{ ...firms, churnRate: 0.24 }] });
  assert.equal(yearlyChurn.segments[0].lifetimePeriods, 50);
  assert.equal(yearlyChurn.segments[0].ltv, 8250);
  const yearly = unitEconomics.compute({ period: "year", churnBasis: "year", fixedCostsPerPeriod: 1000000, segments: [{ ...firms, revenuePerPeriod: 2640, variableCostPerPeriod: 660, churnRate: 0.24 }] });
  assert.deepEqual([yearly.segments[0].lifetimePeriods, yearly.segments[0].ltv, yearly.segments[0].paybackMonths], [4.17, 8250, 10.3]);
  assert.equal(yearly.breakEvenCustomers, 506);
});

test("unit economics refuses input it cannot compute", () => {
  assert.throws(() => unitEconomics.compute(null), /JSON object/);
  assert.throws(() => unitEconomics.compute({ ...fieldwise, period: "quarter" }), /period is required/);
  assert.throws(() => unitEconomics.compute({ ...fieldwise, churnBasis: "week" }), /churnBasis must be/);
  assert.throws(() => unitEconomics.compute({ ...fieldwise, segments: [] }), /at least one segment/);
  assert.throws(() => unitEconomics.compute({ ...fieldwise, segments: [firms, firms] }), /Two segments are named "Firms"/);
  assert.throws(() => unitEconomics.compute({ ...fieldwise, segments: [{ ...firms, churnRate: 2 }] }), /reads as 200%/);
  assert.throws(() => unitEconomics.compute({ ...fieldwise, segments: [{ ...firms, churnRate: 0 }] }), /churnRate must be above 0/);
  assert.throws(() => unitEconomics.compute({ ...fieldwise, segments: [{ ...firms, newCustomers: 0 }] }), /newCustomers must be a number above 0/);
  assert.throws(() => unitEconomics.compute({ ...fieldwise, segments: [{ ...firms, revenuePerPeriod: -5 }] }), /negative/);
  assert.throws(() => unitEconomics.compute({ ...fieldwise, segments: [{ ...firms, acquisition: {} }] }), /no acquisition spend/);
  assert.throws(() => unitEconomics.compute({ ...fieldwise, segments: [{ ...firms, variableCostPerPeriod: undefined, marginRate: 75 }] }), /marginRate must be a fraction/);
  assert.throws(() => unitEconomics.compute({ ...fieldwise, paybackThresholdMonths: 0 }), /paybackThresholdMonths/);
});

test("the unit economics workbook carries formulas whose values are the computed figures", () => {
  const buffer = unitEconomics.toWorkbook(unitEconomics.compute(fieldwise));
  assert.match(unzip(buffer)["xl/workbook.xml"], /<sheet name="Unit economics" sheetId="1"[^>]*\/><sheet name="Checks" sheetId="2"/);
  const cells = Object.fromEntries(formulas(buffer).map(([, cell, formula, value]) => [cell, [formula, value]]));
  assert.deepEqual(cells.D8, ["B8-C8", 26]);
  assert.deepEqual(cells.G8, ["$B$4/F8", 12.5]);
  assert.deepEqual(cells.M8, ["SUM(H8:K8)/L8", 390]);
  assert.deepEqual(cells.N8, ["D8*G8", 325]);
  assert.deepEqual(cells.O8, ["N8/M8", 0.83]);
  assert.deepEqual(cells.P9, ["M9/(D9/$B$3)", 10.3]);
  assert.deepEqual(cells.P10, ["M10/(D10/$B$3)", 11.7]);
  assert.deepEqual(cells.M10, ["SUM(H8:K9)/L10", 747.27]);
  assert.deepEqual(cells.N10, ["SUMPRODUCT(N8:N9,L8:L9)/L10", 2486.36]);
  assert.deepEqual(cells.O10, ["N10/M10", 3.33]);
  assert.match(unzip(buffer)["xl/worksheets/sheet2.xml"], /blocker: Sole traders: LTV to CAC is 0\.83/);
  assert.ok(buffer.equals(unitEconomics.toWorkbook(unitEconomics.compute(fieldwise))), "two runs give the same bytes");
});

test("the unit economics script runs from the command line, with and without an output file", () => {
  const plain = runShipped("unit-economics", "unit-economics.mjs", { "units.json": fieldwise }, ["units.json"]);
  const withFile = runShipped("unit-economics", "unit-economics.mjs", { "units.json": fieldwise }, ["units.json", "--out", "units.xlsx"]);
  const broken = runShipped("unit-economics", "unit-economics.mjs", { "units.json": "{" }, ["units.json"]);
  const refused = runShipped("unit-economics", "unit-economics.mjs", { "units.json": { ...fieldwise, period: "week" } }, ["units.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().segments[0].ltvToCac, 0.83);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.equal(withFile.read("units.xlsx").subarray(0, 2).toString(), "PK");
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /period is required/);
  } finally {
    for (const run of [plain, withFile, broken, refused]) cleanUp(run);
  }
});

test("the unit economics worked example quotes the figures the script returns", () => {
  for (const figure of ["89.09", "63.91", "71.73%", "12.5", "156,000", "255,000", "411,000", "747.27", "1,700", "2,486.36", "8,250", "0.83", "4.85", "3.33", "10.3", "11.7", "| CAC payback in months | 15 |"]) assert.ok(workedExample("unit-economics").includes(figure), figure);
});
