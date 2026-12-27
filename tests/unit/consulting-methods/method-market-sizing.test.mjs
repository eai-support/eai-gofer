import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const marketSize = await loadScript("market-sizing", "market-size.mjs");

const payroll = {
  market: "Payroll software for firms with 5 to 50 staff", year: 2026, currency: "AUD",
  topDown: [{ name: "Software spend", low: 2.4e9, base: 3e9, high: 3.6e9, assumption: true }, { name: "Share on payroll", low: 0.05, base: 0.06, high: 0.07, assumption: true }],
  bottomUp: [{ name: "Firms", low: 200000, base: 220000, high: 240000, source: "Register" }, { name: "Share that pay", low: 0.6, base: 0.7, high: 0.8, assumption: true }, { name: "Price", low: 900, base: 1100, high: 1300, source: "Price lists" }],
  serviceable: [{ name: "Supported industries", low: 0.5, base: 0.6, high: 0.7, assumption: true }],
  obtainable: [{ name: "Share in 5 years", low: 0.03, base: 0.05, high: 0.08, assumption: true }],
  reconcile: "lower", growth: { low: 0.03, base: 0.05, high: 0.07, years: 5 },
};

test("the market sizing gives the figures its worked example states", () => {
  const result = marketSize.compute(payroll);
  assert.deepEqual(result.routes.topDown.total, { low: 120000000, base: 180000000, high: 252000000 });
  assert.deepEqual(result.routes.bottomUp.total, { low: 108000000, base: 169400000, high: 249600000 });
  assert.equal(result.reconciliation.gap, 0.0626);
  assert.deepEqual(result.tam, result.routes.bottomUp.total);
  assert.deepEqual(result.sam, { low: 54000000, base: 101640000, high: 174720000 });
  assert.deepEqual(result.som, { low: 1620000, base: 5082000, high: 13977600 });
  assert.deepEqual(result.growth.tamAfter, { low: 125201600, base: 216202097, high: 350076912 });
  assert.deepEqual(result.checks.map((check) => check.level), ["major"]);
});

test("the market sizing blocks an unlabelled input and reports routes that disagree", () => {
  const unlabelled = structuredClone(payroll);
  delete unlabelled.topDown[0].assumption;
  assert.ok(marketSize.compute(unlabelled).checks.some((check) => check.level === "blocker" && /no source/.test(check.message)));
  const apart = structuredClone(payroll);
  apart.topDown[1] = { name: "Share on payroll", low: 0.1, base: 0.12, high: 0.14, assumption: true };
  const result = marketSize.compute(apart);
  assert.equal(result.reconciliation.withinTolerance, false);
  assert.ok(result.checks.some((check) => /differ by 113%/.test(check.message)));
  const greedy = structuredClone(payroll);
  greedy.obtainable[0] = { name: "Share", low: 0.2, base: 0.3, high: 0.4, assumption: true };
  assert.ok(marketSize.compute(greedy).checks.some((check) => /above 20%/.test(check.message)));
  assert.throws(() => marketSize.compute({ ...payroll, serviceable: [{ name: "Share", low: 1, base: 2, high: 3 }] }), /between 0 and 1/);
  assert.throws(() => marketSize.compute({ ...payroll, bottomUp: [{ name: "Firms", low: 3, base: 2, high: 1 }] }), /low <= base <= high/);
});

test("the market sizing workbook carries formulas whose values are the computed figures", () => {
  const buffer = marketSize.toWorkbook(marketSize.compute(payroll));
  const sheet = unzip(buffer)["xl/worksheets/sheet1.xml"];
  assert.match(sheet, /TAM: total market<\/t><\/is><\/c><c r="B\d+" s="2"><f>B\d+<\/f><v>108000000<\/v>/);
  assert.match(sheet, /SOM: obtainable market<\/t><\/is><\/c><c r="B\d+" s="2"><f>B\d+\*PRODUCT\(B\d+:B\d+\)<\/f><v>1620000<\/v>/);
  assert.ok(formulas(buffer).length >= 16);
});

test("the market sizing script runs from the command line", () => {
  const run = runShipped("market-sizing", "market-size.mjs", { "market.json": payroll }, ["--out", "market.xlsx", "market.json"]);
  try {
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.json().som.base, 5082000);
    assert.equal(run.read("market.xlsx").subarray(0, 2).toString(), "PK");
  } finally {
    cleanUp(run);
  }
});

test("the market sizing worked example quotes the figures the script returns", () => {
  for (const figure of ["180,000,000", "169,400,000", "6.26%", "101,640,000", "5,082,000", "13,977,600", "216,202,097", "5 of 7 factors"]) assert.ok(workedExample("market-sizing").includes(figure), figure);
});
