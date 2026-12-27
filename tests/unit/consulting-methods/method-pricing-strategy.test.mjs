import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const pricing = await loadScript("pricing-strategy", "pricing-strategy.mjs");

const kit = {
  title: "Water test kit", currency: "EUR", unitCost: 18, competitorPrices: { low: 32, high: 48 }, valueCeiling: 60,
  current: { listPrice: 40, discountRate: 0.15, volume: 10000 },
  elasticity: { value: -1.4, basis: "Price test in two regions, 2025" },
  candidates: [{ name: "Raise list to 44", listPrice: 44 }, { name: "Hold list, cap discount at 10%", listPrice: 40, discountRate: 0.1 }, { name: "Cut list to 36", listPrice: 36 }],
};
// A comparison with no fault: one rise that pays, with a basis for the volume response.
const sound = { ...kit, candidates: [kit.candidates[0]] };
const fired = (result, level, pattern) => result.checks.some((check) => check.level === level && pattern.test(check.message));
const pick = (item) => [item.realisedPrice, item.unitMargin, item.marginRate, item.volume, item.profit, item.profitChange, item.priceChange, item.breakEvenVolumeChange, item.assumedVolumeChange, item.positionInRange, item.againstCompetitors];

test("pricing gives the figures its worked example states", () => {
  const result = pricing.compute(kit);
  assert.deepEqual(pick(result.current), [34, 16, 0.4706, 10000, 160000, 0, 0, 0, 0, 0.381, "In the competitor range"]);
  assert.deepEqual(pick(result.candidates[0]), [37.4, 19.4, 0.5187, 8600, 166840, 6840, 0.1, -0.1753, -0.14, 0.4619, "In the competitor range"]);
  assert.deepEqual(pick(result.candidates[1]), [36, 18, 0.5, 9176.47, 165176.47, 5176.47, 0.0588, -0.1111, -0.0824, 0.4286, "In the competitor range"]);
  assert.deepEqual(pick(result.candidates[2]), [30.6, 12.6, 0.4118, 11400, 143640, -16360, -0.1, 0.2698, 0.14, 0.3, "Below competitors"]);
  assert.equal(result.highestProfit, "Raise list to 44");
  assert.deepEqual(result.checks.map((check) => check.level), ["major", "minor"]);
});

test("pricing agrees with a second route: at the break-even volume, profit equals current profit", () => {
  const result = pricing.compute(kit);
  for (const [index, price] of [37.4, 36, 30.6].entries()) {
    // Search for the volume at which the candidate earns 160,000, with no use of the formula.
    let low = 0;
    let high = 100000;
    for (let step = 0; step < 100; step += 1) {
      const middle = (low + high) / 2;
      if ((price - 18) * middle < 160000) low = middle;
      else high = middle;
    }
    assert.ok(Math.abs(low / 10000 - 1 - result.candidates[index].breakEvenVolumeChange) < 0.00005, `${price}: ${low / 10000 - 1}`);
  }
  // Profit is revenue less cost of the units sold.
  assert.equal(result.candidates[0].profit, Math.round((result.candidates[0].revenue - 18 * 8600) * 100) / 100);
});

test("pricing raises no check on a sound comparison, and each check on the input made for it", () => {
  assert.deepEqual(pricing.compute(sound).checks, []);

  const below = pricing.compute({ ...sound, candidates: [{ name: "Clearance", listPrice: 20, volume: 30000 }] });
  assert.ok(fired(below, "blocker", /Clearance: the realised price of 17 is below the cost floor of 18/));
  assert.equal(below.candidates[0].breakEvenVolumeChange, null);
  assert.equal(below.highestProfit, "Current");

  assert.ok(fired(pricing.compute({ ...sound, candidates: [{ name: "Premium", listPrice: 75, volume: 9000 }] }), "blocker", /Premium: the realised price of 63\.75 is above the value ceiling of 60/));

  assert.ok(fired(pricing.compute({ ...sound, elasticity: { value: -1.4 } }), "major", /elasticity of -1\.4 has no basis/));
  assert.ok(fired(pricing.compute({ ...sound, elasticity: -1.4 }), "major", /has no basis/));
  // A stated volume needs no elasticity, so the check stays silent.
  assert.deepEqual(pricing.compute({ ...sound, elasticity: undefined, candidates: [{ name: "Raise list to 44", listPrice: 44, volume: 8600 }] }).checks, []);

  const tooFar = pricing.compute({ ...sound, candidates: [{ name: "Raise list to 44", listPrice: 44, volume: 8000 }] });
  assert.ok(fired(tooFar, "major", /price rise pays only if volume falls by less than 17\.5%\. The assumed fall is 20%, so profit falls/));
  assert.equal(tooFar.highestProfit, "Current");
  assert.ok(fired(pricing.compute(kit), "major", /Cut list to 36: the price cut pays only if volume rises by more than 27%\. The assumed rise is 14%/));
  assert.equal(fired(pricing.compute(kit), "major", /Raise list to 44/), false);

  const { discountRate, ...noDiscount } = kit.current;
  const atList = pricing.compute({ ...sound, current: noDiscount });
  assert.ok(fired(atList, "major", /No discount is given/));
  assert.equal(atList.current.realisedPrice, 40);
  assert.equal(fired(pricing.compute({ ...sound, current: { ...noDiscount, discountRate: 0 } }), "major", /No discount is given/), false);

  assert.ok(fired(pricing.compute(kit), "minor", /Cut list to 36: the realised price of 30\.6 is below every competitor/));
  assert.ok(fired(pricing.compute({ ...sound, current: { listPrice: 20, discountRate: 0.15, volume: 10000 } }), "blocker", /current realised price of 17 does not cover the unit cost of 18/));
});

test("pricing refuses input it cannot compute", () => {
  assert.throws(() => pricing.compute([]), /JSON object/);
  assert.throws(() => pricing.compute({ ...kit, unitCost: undefined }), /unitCost is required/);
  assert.throws(() => pricing.compute({ ...kit, valueCeiling: 15 }), /valueCeiling 15 is not above unitCost 18/);
  assert.throws(() => pricing.compute({ ...kit, competitorPrices: { low: 50, high: 40 } }), /lower price first/);
  assert.throws(() => pricing.compute({ ...kit, current: { listPrice: 40, discountRate: 15, volume: 10000 } }), /reads as 1500%/);
  assert.throws(() => pricing.compute({ ...kit, current: { listPrice: 40, discountRate: 0.15 } }), /current\.volume is required/);
  assert.throws(() => pricing.compute({ ...kit, elasticity: { value: 1.4 } }), /Give it as a negative number/);
  assert.throws(() => pricing.compute({ ...kit, elasticity: undefined }), /no volume and no elasticity/);
  assert.throws(() => pricing.compute({ ...kit, candidates: [] }), /at least one candidate/);
  assert.throws(() => pricing.compute({ ...kit, candidates: [kit.candidates[0], kit.candidates[0]] }), /Two candidates are named/);
  assert.throws(() => pricing.compute({ ...kit, candidates: [{ name: "Free", listPrice: 0 }] }), /Free: listPrice must be above 0/);
});

test("the pricing workbook carries formulas whose values are the computed figures", () => {
  const buffer = pricing.toWorkbook(pricing.compute(kit));
  assert.match(unzip(buffer)["xl/workbook.xml"], /<sheet name="Prices" sheetId="1"[^>]*\/><sheet name="Checks" sheetId="2"/);
  const cells = Object.fromEntries(formulas(buffer).map(([, cell, formula, value]) => [cell, [formula, value]]));
  assert.deepEqual(cells.D10, ["B10*(1-C10)", 34]);
  assert.deepEqual(cells.E11, ["D11-$B$2", 19.4]);
  assert.deepEqual(cells.G11, ["MAX(0,$G$10*(1+$B$7*(D11/$D$10-1)))", 8600]);
  assert.deepEqual(cells.I11, ["E11*G11-$B$6", 166840]);
  assert.deepEqual(cells.J13, ["I13-$I$10", -16360]);
  assert.deepEqual(cells.L11, ["-(D11-$D$10)/($E$10+D11-$D$10)", -0.1753]);
  assert.deepEqual(cells.L13, ["-(D13-$D$10)/($E$10+D13-$D$10)", 0.2698]);
  assert.deepEqual(cells.M12, ["G12/$G$10-1", -0.0824]);
  assert.deepEqual(cells.N12, ["(D12-$B$2)/($B$5-$B$2)", 0.4286]);
  // The current volume is an input, not a formula.
  assert.equal(cells.G10, undefined);
  assert.match(unzip(buffer)["xl/worksheets/sheet2.xml"], /major: Cut list to 36/);
  assert.ok(buffer.equals(pricing.toWorkbook(pricing.compute(kit))), "two runs give the same bytes");
});

test("the pricing script runs from the command line, with and without an output file", () => {
  const plain = runShipped("pricing-strategy", "pricing-strategy.mjs", { "prices.json": kit }, ["prices.json"]);
  const withFile = runShipped("pricing-strategy", "pricing-strategy.mjs", { "prices.json": kit }, ["prices.json", "--out", "prices.xlsx"]);
  const broken = runShipped("pricing-strategy", "pricing-strategy.mjs", { "prices.json": "{" }, ["prices.json"]);
  const refused = runShipped("pricing-strategy", "pricing-strategy.mjs", { "prices.json": { ...kit, candidates: [] } }, ["prices.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().candidates[0].profit, 166840);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.equal(withFile.read("prices.xlsx").subarray(0, 2).toString(), "PK");
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /at least one candidate/);
  } finally {
    for (const run of [plain, withFile, broken, refused]) cleanUp(run);
  }
});

test("the pricing worked example quotes the figures the script returns", () => {
  for (const figure of ["34.00", "37.40", "30.60", "19.40", "12.60", "47.06%", "51.87%", "41.18%", "5.88%", "8,600", "9,176.47", "11,400", "-17.53%", "-11.11%", "26.98%", "-8.24%", "166,840", "165,176.47", "143,640", "6,840", "5,176.47", "-16,360", "0.381", "0.4619", "0.4286"]) assert.ok(workedExample("pricing-strategy").includes(figure), figure);
});
