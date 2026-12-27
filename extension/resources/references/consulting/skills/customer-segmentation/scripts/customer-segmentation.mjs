#!/usr/bin/env node
// Assign each customer to one segment by ordered rules, size each segment, and check the split. Writes a workbook and a CSV of customer to segment.
//
//   node scripts/customer-segmentation.mjs <input.json> [--out <file.xlsx>]
//
// Input:
//   {
//     "title": "Trade customers", "currency": "GBP",
//     "idField": "id",                 // optional; "id" is used when it is left out
//     "valueField": "revenue",         // optional; the numeric field to total for each segment
//     "minimumShare": 0.05,            // optional; a segment under this share of customers is too small (default 0.05)
//     "dominantShare": 0.6,            // optional; a segment over this share shows the split does not discriminate (default 0.6)
//     "customersFile": "customers.csv", // a CSV with a header row, or a JSON list; a path relative to this input file
//     "customers": [ { "id": "C01", "revenue": 52000, "orders": 14, "channel": "Direct" } ],  // or give the table here
//     "segments": [
//       { "name": "Large direct", "when": [ { "field": "revenue", "op": ">=", "value": 50000 }, { "field": "channel", "op": "=", "value": "Direct" } ] },
//       { "name": "Frequent",     "when": [ { "field": "orders", "op": "between", "value": [12, 1000] } ] },
//       { "name": "Other",        "otherwise": true }
//     ]
//   }
// A rule is a list of conditions, and a customer matches when every condition is true. Operators: = != > >= < <= in "not in" between.
// "between" takes [low, high] and includes both ends. "in" and "not in" take a list. Text is compared exactly, after spaces at the ends are removed.
// A customer with no value in a field matches no condition on that field. Rules are data: no code in the input is run.
// A customer goes to the first rule it matches, in the order given. "otherwise": true is a last segment for every customer left.
// It prints the results as JSON. With --out it also writes <file>.csv beside the workbook. Exit code 1 means the input cannot be computed.
// A "blocker" check means do not present the segmentation.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { csvTable } from "../../../lib/text.mjs";
import { workbook } from "../../../lib/xlsx.mjs";

const round = (value, places = 2) => (value === null ? null : Math.round(value * 10 ** places) / 10 ** places);
const sum = (values) => values.reduce((total, value) => total + value, 0);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const operators = ["=", "!=", ">", ">=", "<", "<=", "in", "not in", "between"];
const numeric = [">", ">=", "<", "<=", "between"];
const blank = (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "");
const asNumber = (value) => (isNumber(value) ? value : typeof value === "string" && /^-?\d+(\.\d+)?$/.test(value.trim()) ? Number(value.trim()) : null);
const same = (a, b) => (asNumber(a) !== null && asNumber(b) !== null ? asNumber(a) === asNumber(b) : String(a).trim() === String(b).trim());
const percent = (value) => `${round(value * 100, 1)}%`;

// A CSV with a header row. Quoted fields may hold commas, line breaks and doubled quotes. Every cell is returned as text; an empty cell is null.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const source = String(text).replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (quoted) throw new Error("The CSV has a quoted field that does not close. Check the quotation marks.");
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  const filled = rows.filter((cells) => cells.some((value) => value.trim() !== ""));
  if (filled.length < 2) throw new Error("The CSV needs a header row and at least one customer row.");
  const header = filled[0].map((name) => name.trim());
  if (header.some((name) => !name)) throw new Error("The CSV header has an empty column name.");
  if (new Set(header).size !== header.length) throw new Error("The CSV header has the same column name twice.");
  return filled.slice(1).map((cells, index) => {
    if (cells.length > header.length) throw new Error(`CSV row ${index + 2} has ${cells.length} cells, but the header has ${header.length}.`);
    return Object.fromEntries(header.map((name, column) => [name, blank(cells[column]) ? null : cells[column].trim()]));
  });
}

function readRule(segment, index, fields) {
  const label = `segments[${index}]`;
  if (!segment || typeof segment !== "object") throw new Error(`${label} must be an object.`);
  if (typeof segment.name !== "string" || !segment.name.trim()) throw new Error(`${label} needs a name.`);
  const name = segment.name.trim();
  if (segment.otherwise === true) {
    if (segment.when !== undefined) throw new Error(`${name}: give "when" or "otherwise", not both.`);
    return { name, otherwise: true, conditions: [], text: "Every customer left" };
  }
  if (!Array.isArray(segment.when) || segment.when.length === 0) throw new Error(`${name}: "when" must be a list with at least one condition, or the segment must have "otherwise": true.`);
  const conditions = segment.when.map((condition, at) => {
    const where = `${name}, condition ${at + 1}`;
    if (!condition || typeof condition !== "object") throw new Error(`${where} must be an object with field, op and value.`);
    const { field, op, value } = condition;
    if (typeof field !== "string" || !fields.has(field)) throw new Error(`${where}: no customer has the field "${field}". The fields are: ${[...fields].join(", ")}.`);
    if (!operators.includes(op)) throw new Error(`${where}: "${op}" is not an operator. Use one of: ${operators.join(", ")}.`);
    if (op === "between") {
      if (!Array.isArray(value) || value.length !== 2 || !value.every(isNumber) || value[0] > value[1]) throw new Error(`${where}: "between" needs [low, high] as two numbers, with low first.`);
    } else if (op === "in" || op === "not in") {
      if (!Array.isArray(value) || value.length === 0 || value.some((item) => blank(item) || typeof item === "object")) throw new Error(`${where}: "${op}" needs a list of values.`);
    } else if (numeric.includes(op)) {
      if (!isNumber(value)) throw new Error(`${where}: "${op}" needs a number.`);
    } else if (blank(value) || typeof value === "object") throw new Error(`${where}: "${op}" needs one value, as text or a number.`);
    return { field, op, value };
  });
  const text = conditions.map(({ field, op, value }) => (op === "between" ? `${field} between ${value[0]} and ${value[1]}` : Array.isArray(value) ? `${field} ${op} (${value.join(", ")})` : `${field} ${op} ${value}`)).join(" and ");
  return { name, otherwise: false, conditions, text };
}

function matches(condition, customer, id) {
  const actual = customer[condition.field];
  if (blank(actual)) return false;
  const { op, value } = condition;
  if (numeric.includes(op)) {
    const number = asNumber(actual);
    if (number === null) throw new Error(`Customer ${id}: the field "${condition.field}" holds "${actual}", which is not a number. The operator "${op}" needs a number.`);
    if (op === ">") return number > value;
    if (op === ">=") return number >= value;
    if (op === "<") return number < value;
    if (op === "<=") return number <= value;
    return number >= value[0] && number <= value[1];
  }
  if (op === "=") return same(actual, value);
  if (op === "!=") return !same(actual, value);
  const found = value.some((item) => same(actual, item));
  return op === "in" ? found : !found;
}

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("The input must be a JSON object.");
  const customers = input.customers;
  if (!Array.isArray(customers) || customers.length === 0) throw new Error("customers is required: a list with at least one customer, or customersFile with the path of a CSV or JSON table.");
  if (customers.some((customer) => !customer || typeof customer !== "object" || Array.isArray(customer))) throw new Error("Each customer must be an object with named fields.");
  const idField = input.idField ?? "id";
  const valueField = input.valueField ?? null;
  const fields = new Set(customers.flatMap((customer) => Object.keys(customer)));
  if (!fields.has(idField)) throw new Error(`No customer has the id field "${idField}". Give idField, or add the column.`);
  if (valueField !== null && !fields.has(valueField)) throw new Error(`No customer has the value field "${valueField}". The fields are: ${[...fields].join(", ")}.`);
  const fraction = (value, name, fallback) => {
    if (value === undefined || value === null) return fallback;
    if (!isNumber(value) || value <= 0 || value >= 1) throw new Error(`${name} must be a fraction between 0 and 1, such as ${fallback}.`);
    return value;
  };
  const minimumShare = fraction(input.minimumShare, "minimumShare", 0.05);
  const dominantShare = fraction(input.dominantShare, "dominantShare", 0.6);
  if (!Array.isArray(input.segments) || input.segments.length < 2) throw new Error("segments is required: a list of at least two segments, each with a name and a rule.");
  const rules = input.segments.map((segment, index) => readRule(segment, index, fields));
  const names = rules.map((rule) => rule.name);
  const repeated = names.find((name, index) => names.indexOf(name) !== index);
  if (repeated) throw new Error(`Two segments are named "${repeated}". Give each segment its own name.`);
  if (names.includes("Unassigned")) throw new Error('"Unassigned" is the name the script gives to customers that match no rule. Use another segment name.');
  const catchAll = rules.findIndex((rule) => rule.otherwise);
  if (catchAll >= 0 && catchAll !== rules.length - 1) throw new Error(`"${rules[catchAll].name}" has "otherwise": true, so it must be the last segment.`);

  const seen = new Set();
  const assignments = customers.map((customer, index) => {
    if (blank(customer[idField])) throw new Error(`Customer row ${index + 1} has no ${idField}.`);
    const id = String(customer[idField]).trim();
    if (seen.has(id)) throw new Error(`The id "${id}" is in the table twice. Each customer must be one row.`);
    seen.add(id);
    let value = null;
    if (valueField !== null) {
      value = blank(customer[valueField]) ? 0 : asNumber(customer[valueField]);
      if (value === null) throw new Error(`Customer ${id}: the value field "${valueField}" holds "${customer[valueField]}", which is not a number.`);
    }
    // Each rule is tested alone, so an overlap is seen even though the first match decides.
    const matched = rules.filter((rule) => !rule.otherwise && rule.conditions.every((condition) => matches(condition, customer, id))).map((rule) => rule.name);
    const segment = matched[0] ?? (catchAll >= 0 ? rules[catchAll].name : "Unassigned");
    return { id, segment, value, matched };
  });

  const total = assignments.length;
  const totalValue = valueField === null ? null : sum(assignments.map((item) => item.value));
  const unassigned = assignments.filter((item) => item.segment === "Unassigned");
  const rows = [...rules, ...(unassigned.length ? [{ name: "Unassigned", otherwise: false, text: "Matches no rule" }] : [])].map((rule) => {
    const members = assignments.filter((item) => item.segment === rule.name);
    const value = valueField === null ? null : sum(members.map((item) => item.value));
    return {
      name: rule.name,
      rule: rule.text,
      customers: members.length,
      shareOfCustomers: round(members.length / total, 4),
      value: round(value),
      shareOfValue: value === null || !totalValue ? null : round(value / totalValue, 4),
      averageValue: value === null || members.length === 0 ? null : round(value / members.length),
    };
  });

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  const list = (items) => `${items.slice(0, 5).map((item) => item.id).join(", ")}${items.length > 5 ? `, and ${items.length - 5} more` : ""}`;
  if (unassigned.length) add("blocker", `${unassigned.length} of ${total} customers match no rule: ${list(unassigned)}. Each customer must belong to one segment. Widen a rule, or add a last segment with "otherwise": true and say what it holds.`);
  const overlapping = assignments.filter((item) => item.matched.length > 1);
  if (overlapping.length) {
    const pairs = new Map();
    for (const item of overlapping) pairs.set(item.matched.join(" + "), (pairs.get(item.matched.join(" + ")) ?? 0) + 1);
    const worst = [...pairs.entries()].sort((a, b) => b[1] - a[1])[0];
    add("major", `${overlapping.length} of ${total} customers match more than one rule: ${list(overlapping)}. The most common overlap is ${worst[0]} (${worst[1]}). The order of the rules decided their segment. Change the rules so they exclude each other, or state the order as a decision.`);
  }
  const real = rows.filter((row) => row.name !== "Unassigned");
  for (const row of real) {
    if (row.customers === 0) add("major", `${row.name} holds no customers. Remove the segment or change its rule.`);
    else if (row.customers / total < minimumShare) add("major", `${row.name} holds ${row.customers} of ${total} customers (${percent(row.customers / total)}), under the minimum of ${percent(minimumShare)}. It is too small to serve as its own segment unless its value is high. Merge it, or say why it stands alone.`);
  }
  const largest = [...real].sort((a, b) => b.customers - a.customers)[0];
  if (largest.customers / total > dominantShare) add("major", `${largest.name} holds ${percent(largest.customers / total)} of customers. The split does not discriminate. Split that segment on a field that predicts behaviour.`);
  const other = catchAll >= 0 ? real[catchAll] : null;
  if (other && other.customers / total > 0.2) add("major", `The last segment, ${other.name}, holds ${percent(other.customers / total)} of customers, and they match no rule. A team cannot act on "everyone else". Define who they are.`);
  if (real.length > 7) add("major", `There are ${real.length} segments. More than 7 is too many to act on. Merge segments that need the same offer.`);
  const usedFields = [...new Set(rules.flatMap((rule) => rule.conditions.map((condition) => condition.field)))];
  for (const field of usedFields) {
    const empty = customers.filter((customer) => blank(customer[field])).length;
    if (empty) add("major", `${empty} of ${total} customers have no value for "${field}". They match no condition on that field. Fill the data, or say how these customers are treated.`);
  }

  if (valueField === null) add("minor", "No value field is given, so segments are sized by count only. A small segment can hold most of the revenue. Give valueField when the table has revenue or margin.");
  const noValue = valueField === null ? 0 : customers.filter((customer) => blank(customer[valueField])).length;
  if (noValue) add("major", `${noValue} of ${total} customers have no value for "${valueField}". The script counted them as 0. Fill the data, or say that the value totals leave them out.`);

  return {
    title: input.title ?? "Customer segmentation",
    currency: input.currency ?? "",
    idField,
    valueField,
    minimumShare,
    dominantShare,
    customers: total,
    totalValue: round(totalValue),
    segments: rows,
    unassigned: unassigned.length,
    overlapping: overlapping.length,
    assignments,
    checks,
  };
}

export function toCsv(result) {
  return csvTable([[result.idField, "segment"], ...result.assignments.map((item) => [item.id, item.segment])], "needed");
}

export function toWorkbook(result) {
  const hasValue = result.valueField !== null;
  const first = 4; // one-based row of the first segment
  const last = first + result.segments.length - 1;
  const end = result.assignments.length + 1;
  const names = `Customers!$B$2:$B$${end}`;
  const values = `Customers!$C$2:$C$${end}`;
  const header = ["Segment", "Rule", "Customers", "Share of customers", ...(hasValue ? [`Value: ${result.valueField}${result.currency ? ` (${result.currency})` : ""}`, "Share of value", "Average value"] : [])];
  const segmentRows = result.segments.map((row, index) => {
    const r = first + index;
    return [
      row.name,
      row.rule,
      { formula: `SUMPRODUCT(--(${names}=A${r}))`, value: row.customers, style: "number" },
      { formula: `C${r}/SUM($C$${first}:$C$${last})`, value: row.shareOfCustomers, style: "percent" },
      ...(hasValue
        ? [
            { formula: `SUMPRODUCT((${names}=A${r})*${values})`, value: row.value, style: "decimal" },
            row.shareOfValue === null ? null : { formula: `E${r}/SUM($E$${first}:$E$${last})`, value: row.shareOfValue, style: "percent" },
            row.averageValue === null ? null : { formula: `E${r}/C${r}`, value: row.averageValue, style: "decimal" },
          ]
        : []),
    ];
  });
  const totalRow = [
    { value: "Total", style: "bold" },
    null,
    { formula: `SUM(C${first}:C${last})`, value: result.customers, style: "number" },
    null,
    ...(hasValue ? [{ formula: `SUM(E${first}:E${last})`, value: result.totalValue, style: "decimal" }, null, result.customers ? { formula: `E${last + 1}/C${last + 1}`, value: round(result.totalValue / result.customers), style: "decimal" } : null] : []),
  ];
  const segments = [
    [{ value: `${result.title}: segments`, style: "bold" }],
    [],
    header.map((value) => ({ value, style: "bold" })),
    ...segmentRows,
    totalRow,
  ];
  const customerRows = [
    [result.idField, "Segment", ...(hasValue ? [result.valueField] : []), "Rules matched"].map((value) => ({ value, style: "bold" })),
    ...result.assignments.map((item) => [item.id, item.segment, ...(hasValue ? [{ value: item.value, style: "decimal" }] : []), item.matched.join("; ")]),
  ];
  const checks = [
    [{ value: "Checks", style: "bold" }],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  return workbook([
    { name: "Segments", rows: segments, widths: [28, 60, 12, 18, 20, 16, 16] },
    { name: "Customers", rows: customerRows, widths: [18, 28, 16, 40] },
    { name: "Checks", rows: checks, widths: [120] },
  ]);
}

// The table may be in the input, or in a CSV or JSON file named by customersFile. A relative path starts at the folder of the input file.
function loadCustomers(input) {
  if (!input || typeof input !== "object" || input.customers !== undefined || input.customersFile === undefined) return input;
  if (typeof input.customersFile !== "string" || !input.customersFile.trim()) throw new Error("customersFile must be the path of a CSV or JSON file.");
  const args = process.argv.slice(2);
  const outIndex = args.indexOf("--out");
  const inputFile = args.find((arg, index) => !arg.startsWith("--") && (outIndex < 0 || index !== outIndex + 1));
  const file = path.resolve(path.dirname(path.resolve(inputFile)), input.customersFile);
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    throw new Error(`The customer file cannot be read: ${file}. Give customersFile as a path relative to the input file.`);
  }
  return { ...input, customers: file.toLowerCase().endsWith(".json") ? readJson(text) : parseCsv(text) };
}

runCli(import.meta.url, "node scripts/customer-segmentation.mjs <input.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(loadCustomers(readJson(text)));
  const { assignments, ...printed } = result;
  if (out) {
    if (!out.toLowerCase().endsWith(".xlsx")) throw new Error("--out names the workbook. Give a path that ends in .xlsx. The CSV is written beside it.");
    const csv = `${out.slice(0, -5)}.csv`;
    writeFileSync(out, toWorkbook(result));
    writeFileSync(csv, toCsv(result));
    return { ...printed, workbook: out, csv };
  }
  // With no output file, the customer to segment list is printed with the result.
  return { ...printed, assignments: assignments.map(({ id, segment }) => ({ id, segment })) };
});
