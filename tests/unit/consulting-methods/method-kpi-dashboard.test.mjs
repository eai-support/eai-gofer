import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const dashboard = await loadScript("kpi-dashboard", "kpi-dashboard.mjs");

const kpi = (name, formula, unit, owner, target, targetDate, source, frequency, type, direction, more = {}) => ({ name, formula, unit, owner, ownerType: "role", target, targetDate, source, frequency, type, direction, ...more });
// The worked example, done correctly.
const delivery = {
  title: "Home delivery dashboard", audience: "Operations director", tolerance: 0.1,
  inputs: [
    { name: "Deliveries made", source: "Transport system" },
    { name: "Deliveries on time", source: "Transport system" },
    { name: "Orders picked by 14:00", source: "Warehouse system" },
    { name: "Orders due today", source: "Warehouse system" },
    { name: "Carrier pickups on time", source: "Carrier portal" },
    { name: "Carrier pickups booked", source: "Carrier portal" },
  ],
  kpis: [
    kpi("On-time delivery rate", "Deliveries on time / Deliveries made", "%", "Head of transport", 95, "2027-06-30", "Transport system", "Weekly", "lagging", "up", { current: 91, inputs: ["Deliveries on time", "Deliveries made"] }),
    kpi("Late deliveries", "Deliveries made - Deliveries on time", "deliveries a week", "Head of transport", 200, "2027-06-30", "Transport system", "Weekly", "lagging", "down", { parent: "On-time delivery rate", rollup: "sum", current: 360, inputs: ["Deliveries made", "Deliveries on time"] }),
    kpi("Late deliveries from the warehouse", "Late deliveries with the cause code Warehouse", "deliveries a week", "Warehouse manager", 80, "2027-06-30", "Transport system", "Weekly", "lagging", "down", { parent: "Late deliveries", current: 84, inputs: ["Late deliveries"] }),
    kpi("Late deliveries from the carrier", "Late deliveries with the cause code Carrier", "deliveries a week", "Carrier contract manager", 120, "2027-06-30", "Transport system", "Weekly", "lagging", "down", { parent: "Late deliveries", current: 276, inputs: ["Late deliveries"] }),
    kpi("Orders picked by cut-off", "Orders picked by 14:00 / Orders due today", "%", "Warehouse manager", 98, "2027-03-31", "Warehouse system", "Daily", "leading", "up", { parent: "Late deliveries from the warehouse", current: 98.5, inputs: ["Orders picked by 14:00", "Orders due today"] }),
    kpi("Carrier pickups on time", "Carrier pickups on time / Carrier pickups booked", "%", "Carrier contract manager", 97, "2027-03-31", "Carrier portal", "Daily", "leading", "up", { parent: "Late deliveries from the carrier", current: 86, inputs: ["Carrier pickups on time", "Carrier pickups booked"] }),
  ],
};
// The worked example's first draft.
const draftRow = (name, formula, unit, owner, target, source, frequency, direction, inputs) => ({ name, formula, unit, ...(owner ? { owner } : {}), ...(target === null ? {} : { target }), source, frequency, type: "lagging", direction, inputs });
const draft = {
  title: "Home delivery dashboard",
  inputs: [{ name: "Deliveries made", source: "Transport system" }, { name: "Deliveries on time", source: "Transport system" }, { name: "Transport cost", source: "Finance ledger" }],
  kpis: [
    draftRow("On-time delivery rate", "Deliveries on time / Deliveries made", "%", "Transport team", 95, "Transport system", "Weekly", "up", ["Deliveries on time", "Deliveries made"]),
    draftRow("Delivery performance", "Deliveries on time / Deliveries made", "%", "Transport team", 95, "Transport system", "Monthly", "up", ["Deliveries on time", "Deliveries made"]),
    draftRow("Late deliveries", "Deliveries made - Deliveries on time", "deliveries a week", "Transport team", 200, "Transport system", "Weekly", "down", ["Deliveries made", "Deliveries on time"]),
    draftRow("Delivery complaint rate", "Complaints logged / Deliveries made", "%", "Customer service department", 1, "Service desk", "Monthly", "down", ["Complaints logged", "Deliveries made"]),
    draftRow("Cost per delivery", "Transport cost / Deliveries made", "AUD", null, null, "Finance ledger", "Monthly", "down", ["Transport cost", "Deliveries made"]),
  ],
};
const levels = (result) => ["blocker", "major", "minor"].map((level) => result.checks.filter((check) => check.level === level).length);
const has = (result, pattern, level) => result.checks.some((check) => (!level || check.level === level) && pattern.test(check.message));
const change = (name, changes) => ({ ...delivery, kpis: delivery.kpis.map((item) => (item.name === name ? { ...item, ...changes } : item)) });

test("the KPI dashboard check passes the good dashboard of its worked example, with the status it states", () => {
  const result = dashboard.compute(delivery);
  assert.deepEqual([result.kpis, result.leading, result.lagging, result.topLevel, result.levels, result.checks.length, result.passed], [6, 2, 4, 1, 4, 0, true]);
  assert.deepEqual(result.status.map((row) => [row.name, row.target, row.current, row.gap, row.gapShare, row.status]), [
    ["On-time delivery rate", 95, 91, -4, -0.0421, "Amber"],
    ["Late deliveries", 200, 360, 160, 0.8, "Red"],
    ["Late deliveries from the warehouse", 80, 84, 4, 0.05, "Amber"],
    ["Orders picked by cut-off", 98, 98.5, 0.5, 0.0051, "Green"],
    ["Late deliveries from the carrier", 120, 276, 156, 1.3, "Red"],
    ["Carrier pickups on time", 97, 86, -11, -0.1134, "Red"],
  ]);
  assert.deepEqual(result.statusCounts, { green: 1, amber: 2, red: 3, noValue: 0, noTarget: 0 });
  assert.deepEqual(result.specification.map((row) => [row.level, row.parent]), [[1, null], [2, "On-time delivery rate"], [3, "Late deliveries"], [4, "Late deliveries from the warehouse"], [3, "Late deliveries"], [4, "Late deliveries from the carrier"]]);
  assert.deepEqual(result.specification[0], { name: "On-time delivery rate", level: 1, parent: null, type: "lagging", direction: "up", formula: "Deliveries on time / Deliveries made", unit: "%", owner: "Head of transport", source: "Transport system", frequency: "Weekly", target: 95, targetDate: "2027-06-30", missing: [] });
  // The status by another route: the share of target reached, with the tolerance as a band.
  for (const row of result.status) {
    const reached = row.direction === "up" ? row.current / row.target : row.target / row.current;
    const limit = row.direction === "up" ? 0.9 : 1 / 1.1;
    assert.equal(row.status, reached >= 1 ? "Green" : reached >= limit - 1e-12 ? "Amber" : "Red", row.name);
  }
  assert.equal(result.status[2].current + result.status[4].current, result.status[1].current);
});

test("the KPI dashboard check fails the first draft of its worked example", () => {
  const result = dashboard.compute(draft);
  assert.equal(result.passed, false);
  assert.equal(result.checks.length, 13);
  assert.deepEqual(levels(result), [1, 7, 5]);
  assert.deepEqual([result.leading, result.lagging, result.levels, result.topLevel], [0, 5, 1, 5]);
  for (const [level, expected] of [
    ["blocker", /"Cost per delivery" has no owner, target\./],
    ["major", /No KPI is a leading indicator/],
    ["major", /"On-time delivery rate" and "Delivery performance" have the same formula: Deliveries on time \/ Deliveries made/],
    ["major", /"Late deliveries" has a target of 200 deliveries a week and no date/],
    ["major", /"Delivery complaint rate" has a target of 1% and no date/],
    ["major", /formula of "Delivery complaint rate" uses "Complaints logged", which no KPI and no listed input defines/],
    ["minor", /owner of "Delivery complaint rate", Customer service department, reads as a team/],
    ["minor", /No KPI names a parent, so this is a list and not a tree/],
  ]) assert.ok(has(result, expected, level), String(expected));
  assert.deepEqual(result.status.map((row) => row.status), ["No value", "No value", "No value", "No value", "No target"]);
});

test("each KPI dashboard check fires on an input made to trigger it, and not on the good dashboard", () => {
  const good = dashboard.compute(delivery);
  const fires = (input, pattern, level) => {
    assert.ok(!has(good, pattern), `the good dashboard does not raise ${pattern}`);
    const result = dashboard.compute(input);
    assert.ok(has(result, pattern, level), `${level} ${pattern} in ${JSON.stringify(result.checks)}`);
    assert.equal(result.passed, level === "minor" && result.checks.every((check) => check.level === "minor"));
    return result;
  };
  for (const field of ["formula", "unit", "owner", "target", "source", "frequency", "type", "direction"]) {
    const result = fires(change("Carrier pickups on time", { [field]: field === "target" ? null : " " }), new RegExp(`"Carrier pickups on time" has no ${field}\\.`), "blocker");
    assert.deepEqual(result.specification.at(-1).missing, [field]);
  }
  const many = (count) => ({ kpis: Array.from({ length: count }, (_, index) => kpi(`KPI ${index + 1}`, `Input ${index + 1} / Base`, "%", "Head of sales", 50, "2027-06-30", "CRM", "Monthly", index % 2 ? "leading" : "lagging", "up", index ? { parent: "KPI 1" } : {})) });
  fires(many(13), /The dashboard has 13 KPIs\. More than 12 on one dashboard/, "major");
  fires(many(10), /The dashboard has 10 KPIs\. The method asks for 5 to 9/, "minor");
  assert.deepEqual(dashboard.compute(many(12)).checks.map((check) => check.level), ["minor"]);
  assert.deepEqual(dashboard.compute(many(9)).checks, []);
  fires({ ...delivery, kpis: delivery.kpis.map((item) => ({ ...item, type: "lagging" })) }, /No KPI is a leading indicator/, "major");
  fires({ ...delivery, kpis: delivery.kpis.map((item) => ({ ...item, type: "leading" })) }, /No KPI is a lagging indicator/, "major");
  fires(change("Late deliveries", { formula: "deliveries on time/deliveries  made" }), /"On-time delivery rate" and "Late deliveries" have the same formula/, "major");
  fires(change("Orders picked by cut-off", { inputs: ["Orders picked by 14:00", "Orders released", "Pick slots"] }), /formula of "Orders picked by cut-off" uses "Orders released", "Pick slots", which no KPI and no listed input defines\. Define them/, "major");
  const { inputs, ...noInputList } = change("Orders picked by cut-off", { inputs: ["Orders released"] });
  assert.equal(dashboard.compute(noInputList).checks.length, 0, "with no list of inputs, the terms are not checked");
  fires(change("Late deliveries", { targetDate: "" }), /"Late deliveries" has a target of 200 deliveries a week and no date/, "major");
  fires(change("Late deliveries", { owner: "Transport planning", ownerType: "team" }), /owner of "Late deliveries" is a team: Transport planning\. Name one role or person/, "major");
  fires(change("Late deliveries", { owner: "Transport department", ownerType: undefined }), /owner of "Late deliveries", Transport department, reads as a team/, "minor");
  assert.equal(dashboard.compute(change("Late deliveries", { owner: "Transport team leader", ownerType: undefined })).checks.length, 0, "a role in a team is a role");
  fires(change("Late deliveries from the carrier", { unit: "% of deliveries" }), /"Late deliveries from the carrier" is in % of deliveries, but its parent "Late deliveries" is a sum in deliveries a week\. The units cannot roll up/, "major");
  assert.equal(dashboard.compute(change("Orders picked by cut-off", { unit: "orders" })).checks.length, 0, "a driver can have its own unit");
  fires(change("Late deliveries from the carrier", { current: 250 }), /children of "Late deliveries" add up to 334, but its current value is 360/, "major");
  fires(change("Carrier pickups on time", { parent: "Carrier performance" }), /names the parent "Carrier performance", which is not a KPI in the list/, "blocker");
  fires(change("On-time delivery rate", { parent: "Carrier pickups on time" }), /sits under itself through its parent .* A KPI tree cannot loop/, "blocker");
  fires({ kpis: delivery.kpis.map(({ parent, rollup, ...item }) => item) }, /No KPI names a parent, so this is a list and not a tree/, "minor");
});

test("the KPI dashboard gives each status, and refuses input it cannot read", () => {
  const status = (changes, tolerance = 0.1) => dashboard.compute({ ...change("Carrier pickups on time", changes), tolerance }).status.at(-1);
  assert.deepEqual([97, 87.3, 87.2].map((current) => status({ current }).status), ["Green", "Amber", "Red"]);
  assert.deepEqual([30, 33, 33.1].map((current) => status({ current, target: 30, direction: "down" }).status), ["Green", "Amber", "Red"]);
  assert.equal(status({ current: 96.9 }, 0).status, "Red");
  assert.deepEqual(status({ current: null }), { name: "Carrier pickups on time", unit: "%", direction: "up", target: 97, current: null, gap: null, gapShare: null, status: "No value" });
  assert.equal(status({ target: null }).status, "No target");
  assert.deepEqual([status({ target: 0, current: 2, direction: "down" }).gapShare, status({ target: 0, current: 2, direction: "down" }).status, status({ target: 0, current: 0, direction: "down" }).status], [null, "Red", "Green"]);

  const refuses = (input, pattern) => assert.throws(() => dashboard.compute(input), (error) => error instanceof Error && pattern.test(error.message), String(pattern));
  refuses([], /must be a JSON object/);
  refuses({ kpis: [] }, /Give "kpis"/);
  refuses({ kpis: [{ formula: "a / b" }] }, /KPI 1 has no name/);
  refuses({ kpis: [delivery.kpis[0], { ...delivery.kpis[1], name: "on-time  delivery rate" }] }, /Two KPIs are named "on-time {2}delivery rate"/);
  refuses(change("Late deliveries", { type: "outcome" }), /"Late deliveries" has the type "outcome"\. Use "leading" or "lagging"/);
  refuses(change("Late deliveries", { direction: "lower" }), /has the direction "lower"\. Use "up" or "down"/);
  refuses(change("Late deliveries", { target: "200 a week" }), /has the target "200 a week"\. Give a number, and put the unit in "unit"/);
  refuses(change("Late deliveries", { current: "360" }), /has the current "360"\. Give a number/);
  refuses(change("Late deliveries", { ownerType: "committee" }), /Use "person", "role" or "team"/);
  refuses(change("Late deliveries", { rollup: "total" }), /Use "sum", "average" or "formula"/);
  refuses(change("Late deliveries", { inputs: "Deliveries made" }), /"inputs" must be a list of the terms/);
  refuses({ ...delivery, inputs: ["Deliveries made"] }, /"inputs" must be a list such as/);
  refuses({ ...delivery, tolerance: 10 }, /tolerance must be a fraction/);
});

test("the KPI dashboard diagram and workbook carry the tree, the status and formulas with the computed values", () => {
  const result = dashboard.compute(delivery);
  assert.equal(dashboard.mermaid(result), `flowchart TD
  k1["On-time delivery rate<br/>lagging, target 95% by 2027-06-30"]
  k2["Late deliveries<br/>lagging, target 200 deliveries a week by 2027-06-30"]
  k3["Late deliveries from the warehouse<br/>lagging, target 80 deliveries a week by 2027-06-30"]
  k4["Orders picked by cut-off<br/>leading, target 98% by 2027-03-31"]
  k5["Late deliveries from the carrier<br/>lagging, target 120 deliveries a week by 2027-06-30"]
  k6["Carrier pickups on time<br/>leading, target 97% by 2027-03-31"]
  k1 --> k2
  k2 --> k3
  k3 --> k4
  k2 --> k5
  k5 --> k6
  classDef green fill:#d9f2d9,stroke:#2e7d32
  class k4 green
  classDef amber fill:#fff2cc,stroke:#b26a00
  class k1,k3 amber
  classDef red fill:#f8d7da,stroke:#b71c1c
  class k2,k5,k6 red
`);
  assert.match(dashboard.mermaid(dashboard.compute({ kpis: [{ name: 'The "big" one' }] })), /^flowchart TD\n {2}k1\["The 'big' one"\]\n$/);
  const buffer = dashboard.toWorkbook(result);
  assert.match(unzip(buffer)["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Specification" sheetId="2"[^>]*\/><sheet name="Status" sheetId="3"/);
  const cells = formulas(buffer);
  const at = (sheet, cell) => cells.find(([file, name]) => file === `xl/worksheets/sheet${sheet}.xml` && name === cell)?.slice(2);
  assert.deepEqual(at(1, "B4"), ["COUNTA(Specification!A2:A7)", 6]);
  assert.deepEqual(at(1, "B5"), ["COUNTIF(Specification!D2:D7,\"leading\")", 2]);
  assert.deepEqual(at(1, "B7"), ["MAX(Specification!B2:B7)", 4]);
  assert.deepEqual(["B10", "B11", "B12", "B13", "B14"].map((cell) => at(1, cell)[1]), [1, 2, 3, 0, 0]);
  assert.deepEqual(at(1, "B12"), ["COUNTIF(Status!H2:H7,\"Red\")", 3]);
  assert.deepEqual(at(3, "F2"), ["E2-D2", -4]);
  assert.deepEqual(at(3, "G2"), ["(E2-D2)/ABS(D2)", -0.0421]);
  assert.deepEqual(at(3, "G6"), ["(E6-D6)/ABS(D6)", 1.3]);
  assert.equal(cells.length, 21);
  assert.match(unzip(buffer)["xl/worksheets/sheet1.xml"], /No check raised a finding\./);
  assert.ok(buffer.equals(dashboard.toWorkbook(dashboard.compute(delivery))), "two runs give the same bytes");
  const weak = unzip(dashboard.toWorkbook(dashboard.compute(draft)));
  assert.match(weak["xl/worksheets/sheet1.xml"], /blocker: &quot;Cost per delivery&quot; has no owner, target\./);
  assert.match(weak["xl/worksheets/sheet2.xml"], /owner, target/);
});

test("the KPI dashboard script runs from the command line and writes the workbook and the diagram", () => {
  const plain = runShipped("kpi-dashboard", "kpi-dashboard.mjs", { "kpis.json": delivery }, ["kpis.json"]);
  const withFile = runShipped("kpi-dashboard", "kpi-dashboard.mjs", { "kpis.json": delivery }, ["kpis.json", "--out", "dashboard.xlsx"]);
  const weak = runShipped("kpi-dashboard", "kpi-dashboard.mjs", { "kpis.json": draft }, ["kpis.json"]);
  const broken = runShipped("kpi-dashboard", "kpi-dashboard.mjs", { "kpis.json": "{" }, ["kpis.json"]);
  const unnamed = runShipped("kpi-dashboard", "kpi-dashboard.mjs", { "kpis.json": { kpis: [{}] } }, ["kpis.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().passed, true);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.deepEqual(withFile.json().statusCounts, { green: 1, amber: 2, red: 3, noValue: 0, noTarget: 0 });
    assert.ok(withFile.read("dashboard.xlsx").equals(dashboard.toWorkbook(dashboard.compute(delivery))), "the file is the workbook of the same input");
    assert.equal(withFile.read("dashboard.mmd").toString(), dashboard.mermaid(dashboard.compute(delivery)));
    assert.equal(weak.status, 0, "a weak dashboard is a result, not an error");
    assert.equal(weak.json().passed, false);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(unnamed.status, 1);
    assert.match(unnamed.stderr, /KPI 1 has no name/);
  } finally {
    for (const run of [plain, withFile, weak, broken, unnamed]) cleanUp(run);
  }
});

test("the KPI dashboard worked example shows the input the tests use and quotes what the script returns", () => {
  const example = workedExample("kpi-dashboard");
  assert.deepEqual(JSON.parse(example.match(/```json\n([\s\S]+?)\n```/)[1]), delivery);
  const [wrong, right] = example.split("## The same dashboard done correctly");
  for (const row of draft.kpis) assert.ok(wrong.includes(`| ${row.name} | ${row.formula} | ${row.unit} | ${row.owner ?? ""} | ${row.target ?? ""} | ${row.source} | ${row.frequency} | ${row.type} | ${row.direction} |`.replace(/ {2,}/g, " ")), row.name);
  assert.ok(wrong.includes("The listed inputs are Deliveries made, Deliveries on time and Transport cost."));
  assert.ok(wrong.includes("13 findings on this draft and does not pass it: 1 blocker, 7 major and 5 minor"));
  for (const figure of ["no findings: 6 KPIs, 2 leading and 4 lagging, in a tree of 4 levels", "| On-time delivery rate | % | up | 95 | 91 | -4 | -4.21% | Amber |", "| Late deliveries | deliveries a week | down | 200 | 360 | 160 | 80% | Red |", "| Late deliveries from the warehouse | deliveries a week | down | 80 | 84 | 4 | 5% | Amber |", "| Orders picked by cut-off | % | up | 98 | 98.5 | 0.5 | 0.51% | Green |", "| Late deliveries from the carrier | deliveries a week | down | 120 | 276 | 156 | 130% | Red |", "| Carrier pickups on time | % | up | 97 | 86 | -11 | -11.34% | Red |", "1 KPI is green, 2 are amber and 3 are red", "84 and 276 make 360"]) assert.ok(right.includes(figure), figure);
});
