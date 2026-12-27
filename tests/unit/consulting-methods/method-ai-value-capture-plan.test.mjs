import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const capture = await loadScript("ai-value-capture-plan", "value-capture.mjs");

const claims = {
  title: "Claims AI", currency: "AUD", period: "Year",
  useCases: [
    { name: "Claim summaries", hoursSaved: 24000, adoptionRate: 0.75, costPerHour: 55, runCost: 90000,
      routes: [
        { type: "cost-removed", hours: 5400, owner: "Head of claims", date: "2027-03-31", budgetLine: "Contract claims handlers", captureCost: 45000 },
        { type: "redeployed", hours: 3600, work: "Recoveries backlog of 900 files", value: 240000, owner: "Recoveries lead", date: "2027-06-30" },
        { type: "cost-avoided", hours: 3600, owner: "Finance partner, claims", date: "2027-01-31", budgetLine: "Two planned hires" },
        { type: "not-captured", hours: 5400 },
      ] },
    { name: "Customer email replies", hoursSaved: 10000, adoptionRate: 0.6, costPerHour: 45, runCost: 40000,
      routes: [
        { type: "cost-avoided", hours: 1800, owner: "Head of service", date: "2027-02-28", budgetLine: "One planned hire" },
        { type: "not-captured", hours: 4200 },
      ] },
    { name: "Policy search", hoursSaved: 8000, adoptionRate: 0.5, costPerHour: 70, runCost: 30000, routes: [{ type: "not-captured", hours: 4000 }] },
  ],
};
// The first two use cases alone raise no check.
const clean = () => ({ ...structuredClone(claims), useCases: structuredClone(claims.useCases.slice(0, 2)) });
const messages = (input, level) => capture.compute(input).checks.filter((check) => !level || check.level === level).map((check) => check.message);
const fires = (input, level, pattern) => assert.ok(messages(input, level).some((message) => pattern.test(message)), `${level} ${pattern}: ${JSON.stringify(capture.compute(input).checks)}`);

test("the value capture plan gives the figures its worked example states", () => {
  const result = capture.compute(claims);
  assert.equal(result.hoursSaved, 42000);
  assert.equal(result.effectiveHours, 28000);
  assert.equal(result.grossValue, 1540000);
  assert.deepEqual(result.capturedByRoute, { costRemoved: 297000, redeployed: 240000, costAvoided: 279000 });
  assert.equal(result.capturedValue, 816000);
  assert.equal(result.captureRate, 0.5299);
  assert.equal(result.uncapturedHours, 13600);
  assert.equal(result.uncapturedValue, 766000);
  assert.equal(result.captureCosts, 45000);
  assert.equal(result.runCosts, 160000);
  assert.equal(result.netValue, 611000);
  assert.deepEqual(result.useCases.map((item) => [item.effectiveHours, item.grossValue, item.capturedValue, item.captureRate, item.uncapturedValue, item.captureCosts, item.runCost, item.netValue]), [
    [18000, 990000, 735000, 0.7424, 297000, 45000, 90000, 600000],
    [6000, 270000, 81000, 0.3, 189000, 0, 40000, 41000],
    [4000, 280000, 0, 0, 280000, 0, 30000, -30000],
  ]);
  assert.deepEqual(result.useCases[0].routes.map((route) => [route.label, route.hours, route.value]), [["Cost removed", 5400, 297000], ["Capacity redeployed", 3600, 240000], ["Cost avoided", 3600, 198000], ["Not captured", 5400, 0]]);
  assert.deepEqual(result.checks, [{ level: "major", message: "Policy search: captured value after capture costs is 0 and the AI costs 30,000 to run. Find a route for the hours or stop the spend." }]);
});

test("the value capture plan accounts for every hour: an independent check of the captured value", () => {
  const result = capture.compute(claims);
  // Another route: walk the input, value each hour once, and see that captured, redeployed and uncaptured hours use up the hours after adoption.
  let captured = 0;
  let hoursAtCost = 0;
  let gross = 0;
  for (const item of claims.useCases) {
    const after = item.hoursSaved * item.adoptionRate;
    gross += after * item.costPerHour;
    let left = after;
    for (const route of item.routes) {
      left -= route.hours;
      hoursAtCost += route.hours * item.costPerHour;
      if (route.type === "redeployed") captured += route.value;
      else if (route.type !== "not-captured") captured += route.hours * item.costPerHour;
    }
    assert.equal(left, 0, `${item.name}: every hour has one route`);
  }
  assert.equal(hoursAtCost, gross);
  assert.equal(result.grossValue, gross);
  assert.equal(result.capturedValue, captured);
  assert.equal(result.captureRate, Math.round((captured / gross) * 10000) / 10000);
  // Hours on a capture route, valued at cost, plus the hours not captured, valued at cost, give the gross value.
  const capturedAtCost = claims.useCases.reduce((total, item) => total + item.routes.filter((route) => route.type !== "not-captured").reduce((hours, route) => hours + route.hours, 0) * item.costPerHour, 0);
  assert.equal(capturedAtCost + result.uncapturedValue, result.grossValue);
  assert.equal(result.netValue, captured - 45000 - 160000);
});

test("each value capture check fires on the input that should raise it, and not on a clean plan", () => {
  assert.deepEqual(capture.compute(clean()).checks, []);

  const noRoute = clean();
  noRoute.useCases[1].routes.pop();
  fires(noRoute, "major", /Customer email replies: 4,200 hours have no route\. They are shown as not captured, worth 189,000/);
  const unrouted = capture.compute(noRoute);
  assert.equal(unrouted.uncapturedValue, 486000, "hours with no route are shown as not captured");
  assert.equal(unrouted.capturedValue, 816000, "and are never counted as captured");
  const bare = clean();
  delete bare.useCases[1].routes;
  assert.equal(capture.compute(bare).useCases[1].capturedValue, 0);
  fires(bare, "major", /6,000 hours have no route/);

  const noOwner = clean();
  delete noOwner.useCases[0].routes[0].owner;
  fires(noOwner, "major", /cost removed route of 5,400 hours has no owner\./);
  const noDate = clean();
  noDate.useCases[0].routes[2].date = "";
  fires(noDate, "major", /cost avoided route of 3,600 hours has no date\./);
  const neither = clean();
  delete neither.useCases[0].routes[1].owner;
  delete neither.useCases[0].routes[1].date;
  fires(neither, "major", /no owner and no date/);

  const high = { ...clean(), captureCeiling: 0.5 };
  fires(high, "major", /capture rate is 64\.8%, above the ceiling of 50%/);
  assert.equal(messages({ ...high, captureBasis: "The contract roles end on a fixed date and finance has removed the lines." }).some((message) => /ceiling/.test(message)), false);
  assert.equal(capture.compute(clean()).captureRate, 0.6476);

  const noWork = clean();
  delete noWork.useCases[0].routes[1].work;
  fires(noWork, "major", /3,600 hours are redeployed to no named work/);

  const twice = clean();
  twice.useCases[0].routes.push({ type: "cost-avoided", hours: 8000, owner: "Finance partner, claims", date: "2027-01-31" });
  fires(twice, "blocker", /routes hold 26,000 hours, but only 24,000 are saved\. The same hours are counted in two routes/);

  const gross = clean();
  gross.useCases[0].routes[3].hours = 8400;
  fires(gross, "blocker", /routes hold 21,000 hours, but only 18,000 are saved at 75% adoption\. The adoption rate is not applied/);
  assert.equal(messages(gross, "blocker").some((message) => /two routes/.test(message)), false);

  const noAdoption = clean();
  delete noAdoption.useCases[1].adoptionRate;
  fires(noAdoption, "major", /Customer email replies: no adoption rate was given/);
  assert.equal(capture.compute(noAdoption).useCases[1].effectiveHours, 10000);

  const free = clean();
  for (const item of free.useCases) delete item.runCost;
  fires(free, "minor", /No run cost of the AI/);

  const costly = clean();
  costly.useCases[0].runCost = 900000;
  fires(costly, "major", /captures less value than the AI costs to run/);
  fires(costly, "major", /Claim summaries: captured value after capture costs is 690,000 and the AI costs 900,000 to run/);
  assert.equal(capture.compute(costly).netValue, -169000, "a weak result is a result");
});

test("the value capture plan refuses input it cannot compute", () => {
  const change = (edit) => {
    const input = clean();
    edit(input);
    return () => capture.compute(input);
  };
  assert.throws(() => capture.compute(null), /JSON object/);
  assert.throws(() => capture.compute({ useCases: [] }), /useCases is required/);
  assert.throws(change((input) => { input.captureCeiling = 70; }), /captureCeiling must be a fraction/);
  assert.throws(change((input) => { delete input.useCases[0].name; }), /Use case 1 has no name/);
  assert.throws(change((input) => { input.useCases[1].name = "Claim summaries"; }), /Two use cases are named/);
  assert.throws(change((input) => { input.useCases[0].hoursSaved = 0; }), /hoursSaved must be a number above 0/);
  assert.throws(change((input) => { delete input.useCases[0].costPerHour; }), /costPerHour must be a number above 0/);
  assert.throws(change((input) => { input.useCases[0].adoptionRate = 75; }), /reads as 7500%\. Give a fraction such as 0\.75/);
  assert.throws(change((input) => { input.useCases[0].adoptionRate = 0; }), /adoptionRate must be a fraction above 0/);
  assert.throws(change((input) => { input.useCases[0].runCost = -1; }), /runCost must be a number/);
  assert.throws(change((input) => { input.useCases[0].routes = {}; }), /routes must be a list/);
  assert.throws(change((input) => { input.useCases[0].routes[0].type = "saved"; }), /type must be one of cost-removed, redeployed, cost-avoided, not-captured/);
  assert.throws(change((input) => { input.useCases[0].routes[0].hours = -5; }), /hours must be a number above 0/);
  assert.throws(change((input) => { input.useCases[0].routes[0].date = "March 2027"; }), /is not a date\. Give it as YYYY-MM-DD/);
  assert.throws(change((input) => { input.useCases[0].routes[0].captureCost = "some"; }), /captureCost must be a number/);
  assert.throws(change((input) => { delete input.useCases[0].routes[1].value; }), /a redeployed route needs "value"/);
  assert.throws(change((input) => { input.useCases[0].routes[0].value = 500000; }), /valued at hours x costPerHour\. Remove "value"/);
});

test("the value capture workbook carries formulas whose values are the computed figures", () => {
  const buffer = capture.toWorkbook(capture.compute(claims));
  const sheets = unzip(buffer);
  assert.match(sheets["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Use cases" sheetId="2"[^>]*\/><sheet name="Routes" sheetId="3"/);
  const cells = formulas(buffer);
  const cell = (sheet, name) => cells.find(([file, at]) => file.endsWith(`sheet${sheet}.xml`) && at === name).slice(2);
  assert.deepEqual(cell(1, "B3"), ["SUM('Use cases'!$F$2:$F$4)", 1540000]);
  assert.deepEqual(cell(1, "B4"), ["SUMIF(Routes!$B$2:$B$8,\"Cost removed\",Routes!$E$2:$E$8)", 297000]);
  assert.deepEqual(cell(1, "B5")[1], 240000);
  assert.deepEqual(cell(1, "B6")[1], 279000);
  assert.deepEqual(cell(1, "B7"), ["SUM(B4:B6)", 816000]);
  assert.deepEqual(cell(1, "B8"), ["B7/B3", 0.5299]);
  assert.deepEqual(cell(1, "B9"), ["SUM('Use cases'!$I$2:$I$4)", 766000]);
  assert.deepEqual(cell(1, "B12"), ["B7-B10-B11", 611000]);
  assert.deepEqual(cell(2, "D2"), ["B2*C2", 18000]);
  assert.deepEqual(cell(2, "H3"), ["MAX(0,D3-G3)", 4200]);
  assert.deepEqual(cell(2, "M4"), ["J4-L4-K4", -30000]);
  assert.deepEqual(cell(3, "E2"), ["C2*D2", 297000]);
  assert.equal(cells.length, 44);
  assert.match(sheets["xl/worksheets/sheet1.xml"], /major: Policy search: captured value/);
  assert.match(sheets["xl/worksheets/sheet3.xml"], /Recoveries backlog of 900 files/);
  assert.ok(buffer.equals(capture.toWorkbook(capture.compute(claims))), "two runs give the same bytes");
  // A plan with no route at all still gives a workbook, and a route with no owner says so.
  const bare = clean();
  for (const item of bare.useCases) delete item.routes;
  assert.match(unzip(capture.toWorkbook(capture.compute(bare)))["xl/worksheets/sheet1.xml"], /No run cost|hours have no route/);
  const noOwner = clean();
  delete noOwner.useCases[0].routes[0].owner;
  assert.match(unzip(capture.toWorkbook(capture.compute(noOwner)))["xl/worksheets/sheet3.xml"], /No owner/);
});

test("the value capture script runs from the command line, with and without an output file", () => {
  const plain = runShipped("ai-value-capture-plan", "value-capture.mjs", { "plan.json": claims }, ["plan.json"]);
  const withFile = runShipped("ai-value-capture-plan", "value-capture.mjs", { "plan.json": claims }, ["plan.json", "--out", "plan.xlsx"]);
  const broken = runShipped("ai-value-capture-plan", "value-capture.mjs", { "plan.json": "{" }, ["plan.json"]);
  const refused = runShipped("ai-value-capture-plan", "value-capture.mjs", { "plan.json": { useCases: [] } }, ["plan.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().capturedValue, 816000);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.equal(withFile.json().netValue, 611000);
    assert.equal(withFile.read("plan.xlsx").subarray(0, 2).toString(), "PK");
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /useCases is required/);
  } finally {
    for (const run of [plain, withFile, broken, refused]) cleanUp(run);
  }
});

test("the value capture worked example shows the input and quotes the figures the script returns", () => {
  const example = workedExample("ai-value-capture-plan");
  assert.deepEqual(JSON.parse(example.match(/```json\n([\s\S]*?)\n```/)[1]), claims, "the input in the example is the input tested here");
  for (const figure of ["28,000", "1,540,000", "816,000", "52.99%", "766,000", "611,000", "297,000", "240,000", "279,000", "198,000", "81,000", "735,000", "74.24%", "30.00%", "189,000", "280,000", "600,000", "41,000", "-30,000", "45,000", "160,000", "14,400"]) assert.ok(example.includes(figure), figure);
  // The wrong draft's figure is the hours before adoption at loaded cost.
  assert.equal(claims.useCases.reduce((total, item) => total + item.hoursSaved * item.costPerHour, 0), 2330000);
  assert.ok(example.includes("2,330,000"));
});
