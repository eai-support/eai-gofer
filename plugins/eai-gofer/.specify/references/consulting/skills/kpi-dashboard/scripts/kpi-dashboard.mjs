#!/usr/bin/env node
// Check a KPI list or tree, and write the dashboard specification, the status against target and a diagram of the tree.
//
//   node scripts/kpi-dashboard.mjs <kpis.json> [--out <file.xlsx>]
//
// Input:
//   {
//     "title": "Delivery dashboard", "audience": "Operations director", "tolerance": 0.10,
//     "inputs": [{ "name": "Deliveries made", "source": "Transport system" }],
//     "kpis": [
//       { "name": "On-time delivery rate", "formula": "Deliveries on time / Deliveries made", "unit": "%",
//         "owner": "Head of transport", "ownerType": "role", "target": 95, "targetDate": "2027-06-30",
//         "source": "Transport system", "frequency": "Weekly", "type": "lagging", "direction": "up",
//         "parent": null, "rollup": "formula", "current": 91, "inputs": ["Deliveries on time", "Deliveries made"] }
//     ]
//   }
// Required for each KPI: name, formula, unit, owner, target, source, frequency, type, direction.
// type: "leading" or "lagging". direction: "up" or "down", the way that is good. target and current are numbers; the unit goes in "unit".
// ownerType (optional): "person", "role" or "team". A team is a finding: one person answers for a KPI.
// parent (optional): the name of the KPI above this one. rollup (optional, on the parent): "sum" or "average" when its
// children add up or average to it, so they must share its unit. The default is "formula": the children are drivers and units can differ.
// inputs (optional): the terms the formula uses. With the top-level "inputs" list, each term must be a KPI or a listed input.
// tolerance: how far from target still counts as amber, as a fraction. The default is 0.10.
// With --out it writes the workbook, and the diagram beside it with the ending .mmd.
// It prints the results as JSON. Exit code 1 means the input cannot be read. A "blocker" check means do not present the dashboard.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { workbook } from "../../../lib/xlsx.mjs";

const required = ["formula", "unit", "owner", "target", "source", "frequency", "type", "direction"];
const teamWords = /\b(team|teams|department|dept|committee|group|board|division|squad|everyone|all staff)\b/i;
const roleWords = /\b(head|director|manager|lead|leader|officer|chief|chair|supervisor|owner|controller|president|partner)\b/i;
const round = (value, places = 2) => (value === null || !Number.isFinite(value) ? null : Math.round(value * 10 ** places) / 10 ** places);
const blank = (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "");
const same = (text) => String(text).toLowerCase().replace(/\s+/g, "");
const list = (names) => names.map((name) => `"${name}"`).join(", ");

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("The input must be a JSON object with a \"kpis\" list.");
  if (!Array.isArray(input.kpis) || !input.kpis.length) throw new Error('Give "kpis": a list with one entry for each KPI.');
  const tolerance = input.tolerance ?? 0.1;
  if (!(typeof tolerance === "number" && tolerance >= 0 && tolerance < 1)) throw new Error("tolerance must be a fraction from 0 up to 1, such as 0.10.");
  const defined = input.inputs === undefined ? null : input.inputs;
  if (defined !== null && !(Array.isArray(defined) && defined.every((item) => item && !blank(item.name)))) throw new Error('"inputs" must be a list such as [{ "name": "Deliveries made", "source": "Transport system" }].');

  const byName = new Map();
  const kpis = input.kpis.map((kpi, index) => {
    if (!kpi || typeof kpi !== "object" || blank(kpi.name)) throw new Error(`KPI ${index + 1} has no name. Give each KPI a name.`);
    const name = String(kpi.name).trim();
    if (byName.has(same(name))) throw new Error(`Two KPIs are named "${name}". Give each KPI one name.`);
    if (!blank(kpi.type) && !["leading", "lagging"].includes(kpi.type)) throw new Error(`"${name}" has the type "${kpi.type}". Use "leading" or "lagging".`);
    if (!blank(kpi.direction) && !["up", "down"].includes(kpi.direction)) throw new Error(`"${name}" has the direction "${kpi.direction}". Use "up" or "down", the way that is good.`);
    for (const field of ["target", "current"]) if (!blank(kpi[field]) && !(typeof kpi[field] === "number" && Number.isFinite(kpi[field]))) throw new Error(`"${name}" has the ${field} "${kpi[field]}". Give a number, and put the unit in "unit".`);
    if (!blank(kpi.ownerType) && !["person", "role", "team"].includes(kpi.ownerType)) throw new Error(`"${name}" has the ownerType "${kpi.ownerType}". Use "person", "role" or "team".`);
    if (!blank(kpi.rollup) && !["sum", "average", "formula"].includes(kpi.rollup)) throw new Error(`"${name}" has the rollup "${kpi.rollup}". Use "sum", "average" or "formula".`);
    if (kpi.inputs !== undefined && !(Array.isArray(kpi.inputs) && kpi.inputs.every((item) => !blank(item)))) throw new Error(`"${name}": "inputs" must be a list of the terms its formula uses.`);
    const item = { ...kpi, name, parent: blank(kpi.parent) ? null : String(kpi.parent).trim(), target: blank(kpi.target) ? null : kpi.target, current: blank(kpi.current) ? null : kpi.current };
    byName.set(same(name), item);
    return item;
  });

  const checks = [];
  const add = (level, message) => checks.push({ level, message });

  // The tree: each parent must exist, and no KPI can sit under itself.
  for (const kpi of kpis) {
    if (kpi.parent && !byName.has(same(kpi.parent))) {
      add("blocker", `"${kpi.name}" names the parent "${kpi.parent}", which is not a KPI in the list. Add it or correct the name.`);
      kpi.parent = null;
    } else if (kpi.parent) kpi.parent = byName.get(same(kpi.parent)).name;
  }
  for (const kpi of kpis) {
    const seen = new Set([kpi.name]);
    for (let at = kpi; at.parent; at = byName.get(same(at.parent))) {
      if (seen.has(at.parent)) {
        add("blocker", `"${at.name}" sits under itself through its parent "${at.parent}". A KPI tree cannot loop. The link is left out.`);
        at.parent = null;
        break;
      }
      seen.add(at.parent);
    }
  }
  const childrenOf = (name) => kpis.filter((kpi) => kpi.parent === name);
  const depthOf = (kpi) => (kpi.parent ? 1 + depthOf(byName.get(same(kpi.parent))) : 1);

  for (const kpi of kpis) {
    kpi.missing = required.filter((field) => blank(kpi[field]));
    if (kpi.missing.length) add("blocker", `"${kpi.name}" has no ${kpi.missing.join(", ")}. A KPI that lacks a required field cannot be built or owned.`);
    if (kpi.target !== null && blank(kpi.targetDate)) add("major", `"${kpi.name}" has a target of ${kpi.target}${blank(kpi.unit) ? "" : kpi.unit === "%" ? "%" : ` ${kpi.unit}`} and no date. Say when the target must be met.`);
    if (kpi.ownerType === "team") add("major", `The owner of "${kpi.name}" is a team: ${kpi.owner}. Name one role or person who answers for it.`);
    else if (blank(kpi.ownerType) && !blank(kpi.owner) && teamWords.test(kpi.owner) && !roleWords.test(kpi.owner)) add("minor", `The owner of "${kpi.name}", ${kpi.owner}, reads as a team. Check that one role or person answers for it.`);
  }
  if (kpis.length > 12) add("major", `The dashboard has ${kpis.length} KPIs. More than 12 on one dashboard hides the few that matter. Keep 5 to 9, and move the others to a drill-down.`);
  else if (kpis.length > 9) add("minor", `The dashboard has ${kpis.length} KPIs. The method asks for 5 to 9 for one audience.`);
  const typed = (type) => kpis.filter((kpi) => kpi.type === type).length;
  if (typed("leading") === 0) add("major", "No KPI is a leading indicator. The dashboard reports results after the fact and gives no early warning. Add a driver that moves first.");
  if (typed("lagging") === 0) add("major", "No KPI is a lagging indicator. The dashboard shows activity and no result. Add the outcome the drivers serve.");
  if (kpis.length > 1 && kpis.every((kpi) => !kpi.parent)) add("minor", "No KPI names a parent, so this is a list and not a tree. Link each driver to the outcome it moves.");
  const formulas = new Map();
  for (const kpi of kpis) {
    if (blank(kpi.formula)) continue;
    const key = same(kpi.formula);
    if (formulas.has(key)) add("major", `"${formulas.get(key)}" and "${kpi.name}" have the same formula: ${kpi.formula}. They are one KPI. Remove one, or state how they differ.`);
    else formulas.set(key, kpi.name);
  }
  if (defined !== null) {
    const known = new Set([...defined.map((item) => same(item.name)), ...byName.keys()]);
    for (const kpi of kpis) {
      const unknown = (kpi.inputs ?? []).filter((term) => !known.has(same(term)));
      if (unknown.length) add("major", `The formula of "${kpi.name}" uses ${list(unknown)}, which no KPI and no listed input defines. Define ${unknown.length === 1 ? "it" : "them"} and name the source.`);
    }
  }
  for (const parent of kpis) {
    const children = childrenOf(parent.name);
    if (!children.length || !["sum", "average"].includes(parent.rollup)) continue;
    const wrong = children.filter((child) => !blank(child.unit) && !blank(parent.unit) && same(child.unit) !== same(parent.unit));
    for (const child of wrong) add("major", `"${child.name}" is in ${child.unit}, but its parent "${parent.name}" is a ${parent.rollup} in ${parent.unit}. The units cannot roll up. Use one unit, or make the parent a formula.`);
    if (parent.rollup === "sum" && !wrong.length && parent.current !== null && children.every((child) => child.current !== null)) {
      const total = children.reduce((sum, child) => sum + child.current, 0);
      if (Math.abs(total - parent.current) > Math.max(Math.abs(parent.current) * 0.005, 1e-9)) add("major", `The children of "${parent.name}" add up to ${round(total)}, but its current value is ${parent.current}. Find what the children leave out or count twice.`);
    }
  }

  // Status against target. Green: target met. Amber: inside the tolerance. Red: outside it.
  const status = (kpi) => {
    if (kpi.target === null || blank(kpi.direction)) return "No target";
    if (kpi.current === null) return "No value";
    const up = kpi.direction === "up";
    if (up ? kpi.current >= kpi.target : kpi.current <= kpi.target) return "Green";
    const limit = up ? kpi.target - Math.abs(kpi.target) * tolerance : kpi.target + Math.abs(kpi.target) * tolerance;
    return (up ? kpi.current >= limit : kpi.current <= limit) ? "Amber" : "Red";
  };
  const order = [];
  const walk = (kpi) => {
    order.push(kpi);
    childrenOf(kpi.name).forEach(walk);
  };
  kpis.filter((kpi) => !kpi.parent).forEach(walk);
  const text = (value) => (blank(value) ? null : String(value).trim());
  const specification = order.map((kpi) => ({
    name: kpi.name, level: depthOf(kpi), parent: kpi.parent, type: text(kpi.type), direction: text(kpi.direction), formula: text(kpi.formula), unit: text(kpi.unit), owner: text(kpi.owner),
    source: text(kpi.source), frequency: text(kpi.frequency), target: kpi.target, targetDate: text(kpi.targetDate), missing: kpi.missing,
  }));
  const statusTable = order.map((kpi) => {
    const has = kpi.target !== null && kpi.current !== null;
    return { name: kpi.name, unit: text(kpi.unit), direction: text(kpi.direction), target: kpi.target, current: kpi.current, gap: has ? round(kpi.current - kpi.target) : null, gapShare: has && kpi.target !== 0 ? round((kpi.current - kpi.target) / Math.abs(kpi.target), 4) : null, status: status(kpi) };
  });
  const count = (word) => statusTable.filter((row) => row.status === word).length;
  return {
    title: input.title ?? "KPI dashboard",
    audience: text(input.audience),
    tolerance,
    kpis: kpis.length,
    leading: typed("leading"),
    lagging: typed("lagging"),
    topLevel: kpis.filter((kpi) => !kpi.parent).length,
    levels: Math.max(...kpis.map(depthOf)),
    specification,
    status: statusTable,
    statusCounts: { green: count("Green"), amber: count("Amber"), red: count("Red"), noValue: count("No value"), noTarget: count("No target") },
    checks,
    passed: !checks.some((check) => check.level !== "minor"),
    notChecked: "Whether each KPI measures its objective, whether the formula is right, and whether the target is the right one.",
  };
}

// The KPI tree as a Mermaid diagram. A status colour is set where a value is given.
export function mermaid(result) {
  const id = new Map(result.specification.map((kpi, index) => [kpi.name, `k${index + 1}`]));
  const clean = (value) => String(value).replace(/"/g, "'");
  const statusOf = new Map(result.status.map((row) => [row.name, row.status]));
  const lines = ["flowchart TD"];
  for (const kpi of result.specification) {
    const detail = [kpi.type, kpi.target === null ? null : `target ${kpi.target}${kpi.unit ? (kpi.unit === "%" ? "%" : ` ${kpi.unit}`) : ""}${kpi.targetDate ? ` by ${kpi.targetDate}` : ""}`].filter(Boolean).join(", ");
    lines.push(`  ${id.get(kpi.name)}["${clean(kpi.name)}${detail ? `<br/>${clean(detail)}` : ""}"]`);
  }
  for (const kpi of result.specification) if (kpi.parent) lines.push(`  ${id.get(kpi.parent)} --> ${id.get(kpi.name)}`);
  const colours = { Green: "fill:#d9f2d9,stroke:#2e7d32", Amber: "fill:#fff2cc,stroke:#b26a00", Red: "fill:#f8d7da,stroke:#b71c1c" };
  for (const [word, style] of Object.entries(colours)) {
    const members = result.specification.filter((kpi) => statusOf.get(kpi.name) === word).map((kpi) => id.get(kpi.name));
    if (members.length) lines.push(`  classDef ${word.toLowerCase()} ${style}`, `  class ${members.join(",")} ${word.toLowerCase()}`);
  }
  return `${lines.join("\n")}\n`;
}

export function toWorkbook(result) {
  const bold = (value) => ({ value, style: "bold" });
  const last = result.specification.length + 1;
  const specification = [
    ["KPI", "Level", "Parent", "Type", "Good direction", "Formula", "Unit", "Owner", "Data source", "Frequency", "Target", "Target date", "Missing fields"].map(bold),
    ...result.specification.map((kpi) => [kpi.name, kpi.level, kpi.parent, kpi.type, kpi.direction, kpi.formula, kpi.unit, kpi.owner, kpi.source, kpi.frequency, kpi.target, kpi.targetDate, kpi.missing.join(", ")]),
  ];
  const status = [
    ["KPI", "Unit", "Good direction", "Target", "Current", "Gap to target", "Gap as a share of target", "Status"].map(bold),
    ...result.status.map((row, index) => {
      const at = index + 2;
      return [row.name, row.unit, row.direction, row.target, row.current, row.gap === null ? null : { formula: `E${at}-D${at}`, value: row.gap, style: "decimal" }, row.gapShare === null ? null : { formula: `(E${at}-D${at})/ABS(D${at})`, value: row.gapShare, style: "percent" }, row.status];
    }),
  ];
  const counted = (label, range, word, value) => [label, { formula: `COUNTIF(${range},"${word}")`, value }];
  const summary = [
    [bold(`${result.title}: summary`)],
    ["Audience", result.audience ?? "Not given"],
    [],
    ["KPIs", { formula: `COUNTA(Specification!A2:A${last})`, value: result.kpis }],
    counted("Leading", `Specification!D2:D${last}`, "leading", result.leading),
    counted("Lagging", `Specification!D2:D${last}`, "lagging", result.lagging),
    ["Levels in the tree", { formula: `MAX(Specification!B2:B${last})`, value: result.levels }],
    [],
    [bold("Status against target"), bold("KPIs")],
    counted("Green: target met", `Status!H2:H${last}`, "Green", result.statusCounts.green),
    counted(`Amber: within ${Math.round(result.tolerance * 100)}% of target`, `Status!H2:H${last}`, "Amber", result.statusCounts.amber),
    counted("Red: outside that", `Status!H2:H${last}`, "Red", result.statusCounts.red),
    counted("No value", `Status!H2:H${last}`, "No value", result.statusCounts.noValue),
    counted("No target", `Status!H2:H${last}`, "No target", result.statusCounts.noTarget),
    [],
    [bold("Checks")],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  return workbook([
    { name: "Summary", rows: summary, widths: [40, 16] },
    { name: "Specification", rows: specification, widths: [34, 8, 30, 10, 14, 44, 12, 24, 24, 12, 10, 14, 24] },
    { name: "Status", rows: status, widths: [34, 12, 14, 10, 10, 14, 22, 12] },
  ]);
}

runCli(import.meta.url, "node scripts/kpi-dashboard.mjs <kpis.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    const diagram = out.replace(/\.xlsx$/i, "") + ".mmd";
    writeFileSync(out, toWorkbook(result));
    writeFileSync(diagram, mermaid(result));
    result.workbook = out;
    result.diagram = diagram;
  }
  return result;
});
