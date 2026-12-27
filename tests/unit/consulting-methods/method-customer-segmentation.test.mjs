import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const segmentation = await loadScript("customer-segmentation", "customer-segmentation.mjs");

const csv = `id,type,revenue,orders
C01,Café,62000,52
C02,Café,48000,50
C03,Retail,55000,26
C04,Hotel,41000,12
C05,Café,18000,48
C06,Café,22000,50
C07,Café,15500,36
C08,Office,9000,24
C09,Café,27000,44
C10,Café,12000,26
C11,Café,19500,30
C12,Café,8000,12
C13,Office,4500,10
C14,Café,7000,8
C15,Café,6500,12
C16,Office,3000,6
C17,Café,9500,20
C18,Café,1200,3
C19,Office,800,2
C20,Hotel,2500,4
`;
const customers = segmentation.parseCsv(csv);
const under = { field: "revenue", op: "<", value: 40000 };
const rules = {
  title: "Roastery trade customers", currency: "GBP", valueField: "revenue", minimumShare: 0.1,
  segments: [
    { name: "Key accounts", when: [{ field: "revenue", op: ">=", value: 40000 }] },
    { name: "Frequent buyers", when: [under, { field: "orders", op: ">=", value: 24 }] },
    { name: "Occasional buyers", when: [under, { field: "orders", op: "between", value: [6, 23] }] },
    { name: "Lapsing buyers", when: [under, { field: "orders", op: "<", value: 6 }] },
  ],
};
const roastery = { ...rules, customers };
const byType = (name, value) => ({ name, when: [{ field: "type", op: "=", value }] });
const firstDraft = { ...roastery, segments: [byType("Cafés", "Café"), byType("Retailers", "Retail"), byType("Offices", "Office"), { name: "High value", when: [{ field: "revenue", op: ">=", value: 40000 }] }] };
const fired = (result, level, pattern) => result.checks.some((check) => check.level === level && pattern.test(check.message));

test("customer segmentation gives the figures its worked example states", () => {
  const result = segmentation.compute(roastery);
  assert.deepEqual(result.segments, [
    { name: "Key accounts", rule: "revenue >= 40000", customers: 4, shareOfCustomers: 0.2, value: 206000, shareOfValue: 0.5538, averageValue: 51500 },
    { name: "Frequent buyers", rule: "revenue < 40000 and orders >= 24", customers: 7, shareOfCustomers: 0.35, value: 123000, shareOfValue: 0.3306, averageValue: 17571.43 },
    { name: "Occasional buyers", rule: "revenue < 40000 and orders between 6 and 23", customers: 6, shareOfCustomers: 0.3, value: 38500, shareOfValue: 0.1035, averageValue: 6416.67 },
    { name: "Lapsing buyers", rule: "revenue < 40000 and orders < 6", customers: 3, shareOfCustomers: 0.15, value: 4500, shareOfValue: 0.0121, averageValue: 1500 },
  ]);
  assert.deepEqual([result.customers, result.totalValue, result.unassigned, result.overlapping], [20, 372000, 0, 0]);
  assert.deepEqual(result.checks, []);
  assert.deepEqual(result.assignments.filter((item) => item.segment === "Key accounts").map((item) => item.id), ["C01", "C02", "C03", "C04"]);
  assert.deepEqual(result.assignments.filter((item) => item.segment === "Frequent buyers").map((item) => item.id), ["C05", "C06", "C07", "C08", "C09", "C10", "C11"]);
});

test("customer segmentation agrees with a second route: each customer once, and the parts add to the whole", () => {
  const result = segmentation.compute(roastery);
  // Sort the table by hand: plain filters on the parsed rows, with no rule engine.
  const rows = customers.map((row) => ({ revenue: Number(row.revenue), orders: Number(row.orders) }));
  const key = rows.filter((row) => row.revenue >= 40000);
  const frequent = rows.filter((row) => row.revenue < 40000 && row.orders >= 24);
  assert.equal(key.length, result.segments[0].customers);
  assert.equal(key.reduce((total, row) => total + row.revenue, 0), result.segments[0].value);
  assert.equal(frequent.reduce((total, row) => total + row.revenue, 0), result.segments[1].value);
  assert.equal(result.segments.reduce((total, row) => total + row.customers, 0), 20);
  assert.equal(result.segments.reduce((total, row) => total + row.value, 0), rows.reduce((total, row) => total + row.revenue, 0));
  assert.equal(new Set(result.assignments.map((item) => item.id)).size, 20);
  assert.ok(result.assignments.every((item) => item.matched.length === 1 && item.matched[0] === item.segment));
});

test("customer segmentation raises each check on the first draft of its worked example", () => {
  const result = segmentation.compute(firstDraft);
  assert.deepEqual(result.segments.map((row) => [row.name, row.customers]), [["Cafés", 13], ["Retailers", 1], ["Offices", 4], ["High value", 1], ["Unassigned", 1]]);
  assert.ok(fired(result, "blocker", /1 of 20 customers match no rule: C20\./));
  assert.ok(fired(result, "major", /3 of 20 customers match more than one rule: C01, C02, C03\. The most common overlap is Cafés \+ High value \(2\)/));
  assert.ok(fired(result, "major", /Retailers holds 1 of 20 customers \(5%\), under the minimum of 10%/));
  assert.ok(fired(result, "major", /High value holds 1 of 20 customers/));
  assert.ok(fired(result, "major", /Cafés holds 65% of customers\. The split does not discriminate/));
  // The first rule a customer matches decides, in the order given.
  assert.equal(result.assignments[0].segment, "Cafés");
  assert.deepEqual(result.assignments[0].matched, ["Cafés", "High value"]);
});

test("customer segmentation raises the other checks on input made for them", () => {
  const withOther = segmentation.compute({ ...roastery, segments: [rules.segments[0], { name: "Other", otherwise: true }] });
  assert.equal(withOther.unassigned, 0);
  assert.equal(fired(withOther, "blocker", /./), false);
  assert.ok(fired(withOther, "major", /Other holds 80% of customers\. The split does not discriminate/));
  assert.ok(fired(withOther, "major", /The last segment, Other, holds 80% of customers, and they match no rule/));

  const bands = [0, 5, 10, 15, 20, 25, 30, 40, 60].map((low, index, all) => ({ name: `Band ${index + 1}`, when: [{ field: "orders", op: "between", value: [low, (all[index + 1] ?? 1000) - 0.5] }] }));
  const many = segmentation.compute({ ...roastery, minimumShare: 0.01, segments: bands });
  assert.ok(fired(many, "major", /There are 9 segments\. More than 7 is too many/));
  assert.equal(fired(segmentation.compute(roastery), "major", /too many/), false);

  const empty = segmentation.compute({ ...roastery, segments: [...rules.segments, { name: "Giants", when: [{ field: "revenue", op: ">", value: 1000000 }] }] });
  assert.ok(fired(empty, "major", /Giants holds no customers/));
  assert.equal(empty.segments[4].averageValue, null);

  const { valueField, ...countOnly } = roastery;
  assert.ok(fired(segmentation.compute(countOnly), "minor", /No value field is given/));
  assert.equal(segmentation.compute(countOnly).segments[0].value, null);

  const holes = segmentation.compute({ ...roastery, customers: [...customers.slice(0, 19), { id: "C20", type: "Hotel", revenue: null, orders: null }] });
  assert.ok(fired(holes, "blocker", /match no rule: C20/));
  assert.ok(fired(holes, "major", /1 of 20 customers have no value for "orders"/));
  assert.ok(fired(holes, "major", /1 of 20 customers have no value for "revenue"\. The script counted them as 0/));
});

test("customer segmentation reads each operator, and reads a CSV with quotes", () => {
  const table = segmentation.parseCsv('\uFEFFid,name,region,spend\r\n1,"Smith, Jones ""and"" Co",North,10\r\n2,Plain,South,20\r\n3,Third,,30\r\n');
  assert.deepEqual(table[0], { id: "1", name: 'Smith, Jones "and" Co', region: "North", spend: "10" });
  assert.equal(table[2].region, null);
  const split = (when) => segmentation.compute({ customers: table, segments: [{ name: "A", when }, { name: "B", otherwise: true }] }).assignments.map((item) => item.segment).join("");
  assert.equal(split([{ field: "region", op: "=", value: "North" }]), "ABB");
  assert.equal(split([{ field: "region", op: "!=", value: "North" }]), "BAB");
  assert.equal(split([{ field: "region", op: "in", value: ["North", "South"] }]), "AAB");
  assert.equal(split([{ field: "region", op: "not in", value: ["North"] }]), "BAB");
  assert.equal(split([{ field: "spend", op: ">", value: 10 }]), "BAA");
  assert.equal(split([{ field: "spend", op: "<=", value: 20 }]), "AAB");
  assert.equal(split([{ field: "spend", op: "between", value: [20, 30] }]), "BAA");
  assert.equal(split([{ field: "spend", op: "=", value: 20 }]), "BAB");
  assert.equal(split([{ field: "id", op: "in", value: [1, "3"] }]), "ABA");
});

test("customer segmentation refuses input it cannot compute, and runs no code from a rule", () => {
  assert.throws(() => segmentation.compute({ ...rules }), /customers is required/);
  assert.throws(() => segmentation.compute({ ...roastery, idField: "ref" }), /No customer has the id field "ref"/);
  assert.throws(() => segmentation.compute({ ...roastery, valueField: "margin" }), /No customer has the value field "margin"/);
  assert.throws(() => segmentation.compute({ ...roastery, segments: [rules.segments[0]] }), /at least two segments/);
  assert.throws(() => segmentation.compute({ ...roastery, segments: [rules.segments[0], rules.segments[0]] }), /Two segments are named "Key accounts"/);
  assert.throws(() => segmentation.compute({ ...roastery, segments: [{ name: "Other", otherwise: true }, rules.segments[0]] }), /must be the last segment/);
  assert.throws(() => segmentation.compute({ ...roastery, segments: [rules.segments[0], { name: "All", when: [] }] }), /at least one condition/);
  assert.throws(() => segmentation.compute({ ...roastery, segments: [rules.segments[0], { name: "Typo", when: [{ field: "revenu", op: ">", value: 1 }] }] }), /no customer has the field "revenu"\. The fields are: id, type, revenue, orders/);
  assert.throws(() => segmentation.compute({ ...roastery, segments: [rules.segments[0], { name: "Code", when: [{ field: "revenue", op: "process.exit(3)", value: 1 }] }] }), /is not an operator/);
  assert.throws(() => segmentation.compute({ ...roastery, segments: [rules.segments[0], { name: "Code", when: [{ field: "revenue", op: ">", value: "1; process.exit(3)" }] }] }), /">" needs a number/);
  assert.throws(() => segmentation.compute({ ...roastery, segments: [rules.segments[0], { name: "Range", when: [{ field: "revenue", op: "between", value: [10, 1] }] }] }), /low first/);
  assert.throws(() => segmentation.compute({ ...roastery, segments: [rules.segments[0], { name: "Text", when: [{ field: "type", op: ">", value: 5 }] }] }), /Customer C01: the field "type" holds "Café", which is not a number/);
  assert.throws(() => segmentation.compute({ ...roastery, customers: [...customers, customers[0]] }), /The id "C01" is in the table twice/);
  assert.throws(() => segmentation.compute({ ...roastery, customers: [...customers, { id: "C21", type: "Café", revenue: "lots", orders: 3 }] }), /Customer C21: the value field "revenue" holds "lots"/);
  assert.throws(() => segmentation.compute({ ...roastery, minimumShare: 5 }), /minimumShare must be a fraction/);
  assert.throws(() => segmentation.compute({ ...roastery, segments: [rules.segments[0], { name: "Unassigned", otherwise: true }] }), /Use another segment name/);
  assert.throws(() => segmentation.parseCsv('id,name\n1,"open'), /does not close/);
  assert.throws(() => segmentation.parseCsv("id,name\n"), /header row and at least one customer/);
  assert.throws(() => segmentation.parseCsv("id,id\n1,2\n"), /same column name twice/);
});

test("the customer segmentation workbook carries formulas whose values are the computed figures, and the CSV lists each customer", () => {
  const result = segmentation.compute(roastery);
  const buffer = segmentation.toWorkbook(result);
  const sheets = unzip(buffer);
  assert.match(sheets["xl/workbook.xml"], /<sheet name="Segments" sheetId="1"[^>]*\/><sheet name="Customers" sheetId="2"[^>]*\/><sheet name="Checks" sheetId="3"/);
  const cells = Object.fromEntries(formulas(buffer).map(([, cell, formula, value]) => [cell, [formula, value]]));
  assert.deepEqual(cells.C4, ["SUMPRODUCT(--(Customers!$B$2:$B$21=A4))", 4]);
  assert.deepEqual(cells.D5, ["C5/SUM($C$4:$C$7)", 0.35]);
  assert.deepEqual(cells.E4, ["SUMPRODUCT((Customers!$B$2:$B$21=A4)*Customers!$C$2:$C$21)", 206000]);
  assert.deepEqual(cells.F4, ["E4/SUM($E$4:$E$7)", 0.5538]);
  assert.deepEqual(cells.G5, ["E5/C5", 17571.43]);
  assert.deepEqual(cells.C8, ["SUM(C4:C7)", 20]);
  assert.deepEqual(cells.E8, ["SUM(E4:E7)", 372000]);
  assert.match(sheets["xl/worksheets/sheet2.xml"], /<c r="A21" t="inlineStr"><is><t xml:space="preserve">C20<\/t><\/is><\/c><c r="B21" t="inlineStr"><is><t xml:space="preserve">Lapsing buyers<\/t><\/is><\/c><c r="C21" s="4"><v>2500<\/v><\/c>/);
  assert.match(sheets["xl/worksheets/sheet3.xml"], /No check raised a finding\./);
  assert.ok(buffer.equals(segmentation.toWorkbook(segmentation.compute(roastery))), "two runs give the same bytes");
  const lines = segmentation.toCsv(result).split("\n");
  assert.deepEqual([lines.length, lines[0], lines[1], lines[20], lines[21]], [22, "id,segment", "C01,Key accounts", "C20,Lapsing buyers", ""]);
  assert.equal(segmentation.toCsv({ idField: "id", assignments: [{ id: 'a,"b"', segment: "S" }] }), 'id,segment\n"a,""b""",S\n');
});

test("the customer segmentation script runs from the command line, with a CSV table, with and without an output file", () => {
  const files = { "segments.json": { ...rules, customersFile: "customers.csv" }, "customers.csv": csv };
  const plain = runShipped("customer-segmentation", "customer-segmentation.mjs", files, ["segments.json"]);
  const withFile = runShipped("customer-segmentation", "customer-segmentation.mjs", files, ["segments.json", "--out", "segments.xlsx"]);
  const inline = runShipped("customer-segmentation", "customer-segmentation.mjs", { "segments.json": roastery }, ["segments.json"]);
  const broken = runShipped("customer-segmentation", "customer-segmentation.mjs", { "segments.json": "{" }, ["segments.json"]);
  const noTable = runShipped("customer-segmentation", "customer-segmentation.mjs", { "segments.json": { ...rules, customersFile: "missing.csv" } }, ["segments.json"]);
  const wrongOut = runShipped("customer-segmentation", "customer-segmentation.mjs", files, ["segments.json", "--out", "segments.csv"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().segments[0].shareOfValue, 0.5538);
    assert.deepEqual(plain.json().assignments[19], { id: "C20", segment: "Lapsing buyers" });
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.equal(withFile.json().assignments, undefined);
    assert.equal(withFile.read("segments.xlsx").subarray(0, 2).toString(), "PK");
    assert.match(withFile.read("segments.csv").toString(), /^id,segment\nC01,Key accounts\n/);
    assert.equal(inline.status, 0, inline.stderr);
    assert.deepEqual(inline.json().segments, plain.json().segments);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(noTable.status, 1);
    assert.match(noTable.stderr, /The customer file cannot be read/);
    assert.equal(wrongOut.status, 1);
    assert.match(wrongOut.stderr, /ends in \.xlsx/);
  } finally {
    for (const run of [plain, withFile, inline, broken, noTable, wrongOut]) cleanUp(run);
  }
});

test("the customer segmentation worked example quotes the table and the figures the script returns", () => {
  const example = workedExample("customer-segmentation");
  assert.ok(example.includes(csv), "the customer table");
  for (const figure of ["206,000", "123,000", "38,500", "4,500", "372,000", "55.38%", "33.06%", "10.35%", "1.21%", "51,500", "17,571.43", "6,416.67", "1,500", "| 4 | 20% |", "| 7 | 35% |", "| 6 | 30% |", "| 3 | 15% |", "revenue < 40000 and orders between 6 and 23", "13 of 20", "65%"]) assert.ok(example.includes(figure), figure);
});
