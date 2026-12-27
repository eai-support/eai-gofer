#!/usr/bin/env node
// Flex each driver of a model one at a time, rank the drivers by swing, find each break-even value, and write a workbook with a tornado table.
//
//   node scripts/sensitivity-analysis.mjs <input.json> [--out <file.xlsx>]
//
// Input:
//   {
//     "title": "Home battery launch", "output": "Annual profit", "unit": "AUD thousand",
//     "formula": "units * (price - unitCost) - fixedCosts",
//     "threshold": 0,
//     "drivers": {
//       "units":      { "base": 1200, "low": 900,  "high": 1400, "basis": "Lowest and highest of the last three years" },
//       "price":      { "base": 9.5,  "low": 8.8,  "high": 9.9,  "basis": "Competitor price lists" },
//       "unitCost":   { "base": 6.2,  "low": 5.9,  "high": 7.1,  "basis": "Supplier quotes" },
//       "fixedCosts": { "base": 2600 }
//     },
//     "linked": [["units", "price"]]
//   }
// "formula" is the model. It may use numbers, driver names, + - * / and parentheses, and nothing more. It is parsed, never run as code.
// "threshold" is the output value at which the decision changes. It defaults to 0.
// A driver with "low" and "high" is flexed. "basis" says where its range comes from. A driver with "base" only is held fixed.
// "linked" is optional: sets of drivers that move together in practice.
// It prints the results as JSON. Exit code 1 means the input cannot be computed. A "blocker" check means do not present the analysis.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { evaluate, namesIn, parseFormula, toSheetFormula } from "../../../lib/formula.mjs";
import { workbook } from "../../../lib/xlsx.mjs";

// Adding 0 turns a negative zero into zero.
const round = (value, places = 2) => (value === null ? null : Math.round(value * 10 ** places) / 10 ** places + 0);
const sum = (values) => values.reduce((total, value) => total + value, 0);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const list = (items) => items.join(", ");


// The value of one driver at which the output equals the threshold, with every other driver at its base. Null when there is none.
function breakEven(gap, base, low, high) {
  const span = high - low || Math.max(Math.abs(base), 1);
  const points = [base - span, base, base + span, base + 2 * span].map(gap);
  if (points.every(Number.isFinite)) {
    const scale = Math.max(...points.map(Math.abs), 1);
    const slope = (points[2] - points[0]) / (2 * span);
    const straight = Math.abs(points[1] - (points[0] + points[2]) / 2) <= 1e-9 * scale && Math.abs(points[3] - (points[2] + slope * span)) <= 1e-9 * scale;
    if (straight) return Math.abs(slope * span) <= 1e-12 * scale ? null : base - points[1] / slope;
  }
  // The output is not a straight line in this driver. Look for a crossing inside the range, then in a wider band, and take the one nearest the base.
  const search = (from, to, steps) => {
    const roots = [];
    let previousX = from;
    let previous = gap(from);
    for (let step = 1; step <= steps; step += 1) {
      const x = from + ((to - from) * step) / steps;
      const value = gap(x);
      if (Number.isFinite(previous) && Number.isFinite(value) && (previous === 0 || previous * value < 0)) {
        let a = previousX;
        let b = x;
        for (let i = 0; i < 100 && previous !== 0; i += 1) {
          const middle = (a + b) / 2;
          if (gap(a) * gap(middle) <= 0) b = middle;
          else a = middle;
        }
        const root = previous === 0 ? previousX : (a + b) / 2;
        // A jump across a point where the formula divides by zero is not a crossing.
        if (Math.abs(gap(root)) <= 1e-6 * Math.max(Math.abs(previous), Math.abs(value), 1)) roots.push(root);
      }
      previousX = x;
      previous = value;
    }
    return roots.sort((x, y) => Math.abs(x - base) - Math.abs(y - base))[0] ?? null;
  };
  return (high > low ? search(low, high, 400) : null) ?? search(base - 10 * span, base + 10 * span, 4000);
}

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("The input must be a JSON object.");
  const tree = parseFormula(input.formula);
  if (!input.drivers || typeof input.drivers !== "object" || Array.isArray(input.drivers) || !Object.keys(input.drivers).length) throw new Error('drivers is required: an object such as { "price": { "base": 9.5, "low": 8.8, "high": 9.9, "basis": "..." } }.');
  const threshold = input.threshold ?? 0;
  if (!isNumber(threshold)) throw new Error("threshold must be a number: the output value at which the decision changes.");
  const drivers = Object.entries(input.drivers).map(([name, raw]) => {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new Error(`Driver name "${name}" cannot be used in a formula. Use letters, digits and underscores, and start with a letter.`);
    const item = isNumber(raw) ? { base: raw } : raw;
    if (!item || typeof item !== "object" || !isNumber(item.base)) throw new Error(`Driver ${name} needs a "base" number.`);
    const hasLow = item.low !== undefined && item.low !== null;
    const hasHigh = item.high !== undefined && item.high !== null;
    if (hasLow !== hasHigh) throw new Error(`Driver ${name} has only one end of its range. Give both "low" and "high", or neither to hold it fixed.`);
    if (hasLow && (!isNumber(item.low) || !isNumber(item.high))) throw new Error(`Driver ${name} needs numbers for "low" and "high".`);
    if (hasLow && !(item.low <= item.base && item.base <= item.high)) throw new Error(`Driver ${name} has base ${item.base} outside its range of ${item.low} to ${item.high}. Give low, base and high in that order of size.`);
    const basis = typeof item.basis === "string" && item.basis.trim() ? item.basis.trim() : null;
    return { name, base: item.base, low: hasLow ? item.low : null, high: hasLow ? item.high : null, basis, flexed: hasLow };
  });
  const given = new Set(drivers.map((driver) => driver.name));
  const used = namesIn(tree);
  const missing = [...used].filter((name) => !given.has(name));
  if (missing.length) throw new Error(`The formula uses ${list(missing)}, which is not in drivers. Add it, or correct the formula.`);
  const flexed = drivers.filter((driver) => driver.flexed);
  if (!flexed.length) throw new Error('No driver has a range. Give "low" and "high" for each driver to flex.');

  const baseValues = new Map(drivers.map((driver) => [driver.name, driver.base]));
  const output = (changes = []) => evaluate(tree, new Map([...baseValues, ...changes]));
  const finite = (value, where) => {
    if (!Number.isFinite(value)) throw new Error(`The formula has no value ${where}. It divides by zero there. Change the formula or the range.`);
    return value;
  };
  const baseOutput = finite(output(), "at the base values");

  const rows = flexed.map((driver) => {
    const atLow = finite(output([[driver.name, driver.low]]), `with ${driver.name} at ${driver.low}`);
    const atHigh = finite(output([[driver.name, driver.high]]), `with ${driver.name} at ${driver.high}`);
    const point = used.has(driver.name) ? breakEven((x) => output([[driver.name, x]]) - threshold, driver.base, driver.low, driver.high) : null;
    return { driver: driver.name, low: driver.low, high: driver.high, basis: driver.basis, atLow, atHigh, swing: Math.abs(atHigh - atLow), point, inRange: point !== null && point >= driver.low - 1e-9 && point <= driver.high + 1e-9, base: driver.base };
  });
  const totalSwing = sum(rows.map((row) => row.swing));
  const ranked = [...rows].sort((a, b) => b.swing - a.swing);
  // Rank as a spreadsheet does: equal swings share a rank.
  const rank = (row) => 1 + rows.filter((other) => other.swing > row.swing).length;
  const top = ranked[0];
  const topShare = totalSwing > 0 ? top.swing / totalSwing : null;

  let twoWay = null;
  if (ranked.length >= 2 && ranked[1].swing > 0) {
    const [a, b] = ranked;
    const points = (row) => [row.low, row.base, row.high];
    twoWay = { rowDriver: a.driver, columnDriver: b.driver, rowValues: points(a), columnValues: points(b), outputs: points(a).map((x) => points(b).map((y) => round(finite(output([[a.driver, x], [b.driver, y]]), `with ${a.driver} at ${x} and ${b.driver} at ${y}`)))) };
  }

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  const percent = (value) => `${round(value * 100, 1)}%`;
  const noBasis = flexed.filter((driver) => !driver.basis).map((driver) => driver.name);
  if (noBasis.length) add("major", `No basis for the range of: ${list(noBasis)}. Say where each low and high comes from: history, a benchmark, a quote, or a named expert.`);
  const spreads = flexed.filter((driver) => driver.base !== 0).map((driver) => [(driver.base - driver.low) / Math.abs(driver.base), (driver.high - driver.base) / Math.abs(driver.base)]);
  const same = (x, y) => Math.abs(x - y) <= 1e-6;
  const lazy = spreads.length >= 2 && spreads.length === flexed.length && spreads[0][0] > 0 && spreads.every(([down, up]) => same(down, up) && same(down, spreads[0][0]));
  // The same percentage on every driver is a finding. With no basis for any of them, there is nothing to present.
  if (lazy) add(noBasis.length === flexed.length ? "blocker" : "major", `Every range is the same plus or minus ${percent(spreads[0][0])}. The ranking then shows only the shape of the formula, not which driver is uncertain. Set each range from that driver's own evidence.`);
  if (flexed.length >= 3 && topShare !== null && topShare > 0.5) add("major", `${top.driver} holds ${percent(topShare)} of the total swing. The answer depends on this one driver. Verify its range first, and say so to the reader.`);
  const flips = ranked.filter((row) => row.inRange);
  if (flips.length) add("major", `The output crosses ${threshold} inside the range of: ${list(flips.map((row) => `${row.driver} (at ${round(row.point, 4)})`))}. The decision can change on a value that is plausible. State each as a threshold in business terms.`);
  const still = rows.filter((row) => row.swing === 0).map((row) => row.driver);
  if (still.length) add("minor", `No swing from: ${list(still)}. ${still.some((name) => !used.has(name)) ? "A driver that is not in the formula cannot move the output. Correct the formula or remove the driver." : "Check the range."}`);
  const linked = Array.isArray(input.linked) ? input.linked.filter((group) => Array.isArray(group) && group.length >= 2 && group.every((name) => given.has(name))) : [];
  for (const group of linked) add("minor", `${list(group)} move together. A one-at-a-time flex understates their joint effect. Send them to scenario-analysis.`);
  if (flexed.length === 1) add("minor", "One driver is flexed. A ranking needs at least two.");

  const fall = baseOutput >= threshold ? "above" : "below";
  return {
    title: input.title ?? "Sensitivity analysis",
    output: input.output ?? "Output",
    unit: input.unit ?? "",
    formula: input.formula.trim(),
    threshold,
    baseOutput: round(baseOutput),
    baseVersusThreshold: fall,
    drivers,
    tornado: ranked.map((row) => ({
      rank: rank(row),
      driver: row.driver,
      low: row.low,
      high: row.high,
      outputAtLow: round(row.atLow),
      outputAtHigh: round(row.atHigh),
      swing: round(row.swing),
      shareOfSwing: totalSwing > 0 ? round(row.swing / totalSwing, 4) : null,
      breakEven: round(row.point, 4),
      breakEvenInRange: row.point === null ? null : row.inRange,
      // How far the driver must move from its base to reach the threshold, as a fraction of the base.
      breakEvenChange: row.point === null || row.base === 0 ? null : round((row.point - row.base) / Math.abs(row.base), 4),
      basis: row.basis,
    })),
    totalSwing: round(totalSwing),
    topDriver: top.driver,
    topShare: round(topShare, 4),
    twoWay,
    checks,
  };
}

export function toWorkbook(result) {
  const tree = parseFormula(result.formula);
  const head = (text) => [{ value: text, style: "bold" }];
  const bold = (items) => items.map((value) => ({ value, style: "bold" }));
  // Drivers sheet: one row for each driver, from row 5. Columns: name, base, low, high, basis.
  const rowOf = new Map(result.drivers.map((driver, index) => [driver.name, 4 + index]));
  const cell = (name, column) => `Drivers!$${"BCD"[column]}$${rowOf.get(name) + 1}`;
  const drivers = [
    head(`${result.title}: drivers`),
    [`${result.output} = ${result.formula}`],
    [],
    bold(["Driver", "Base", "Low", "High", "Basis of the range"]),
    ...result.drivers.map((driver) => [driver.name, { value: driver.base, style: "decimal" }, driver.flexed ? { value: driver.low, style: "decimal" } : "Fixed", driver.flexed ? { value: driver.high, style: "decimal" } : "Fixed", driver.basis ?? (driver.flexed ? "No basis given" : "")]),
    [],
    ["Threshold", { value: result.threshold, style: "decimal" }],
  ];
  const thresholdCell = `Drivers!$B$${result.drivers.length + 6}`;
  // The model formula, with chosen drivers moved to their low (1) or high (2) column.
  const model = (moves = {}) => toSheetFormula(tree, (name) => cell(name, moves[name] ?? 0));
  const first = 6;
  const last = first + result.tornado.length - 1;
  const tornado = [
    head(`${result.title}: tornado${result.unit ? ` (${result.unit})` : ""}`),
    [`${result.output} at the base values`, { formula: model(), value: result.baseOutput, style: "decimal" }],
    ["Each driver is moved to its low and its high. Every other driver stays at its base."],
    [],
    bold(["Driver", "Low value", "High value", "Output at low", "Output at high", "Swing", "Share of swing", "Rank", "Break-even value", "Inside the range"]),
    ...result.tornado.map((row, index) => {
      const r = first + index;
      return [
        row.driver,
        { formula: cell(row.driver, 1), value: row.low, style: "decimal" },
        { formula: cell(row.driver, 2), value: row.high, style: "decimal" },
        { formula: model({ [row.driver]: 1 }), value: row.outputAtLow, style: "decimal" },
        { formula: model({ [row.driver]: 2 }), value: row.outputAtHigh, style: "decimal" },
        { formula: `ABS(E${r}-D${r})`, value: row.swing, style: "decimal" },
        row.shareOfSwing === null ? null : { formula: `F${r}/SUM($F$${first}:$F$${last})`, value: row.shareOfSwing, style: "percent" },
        { formula: `RANK(F${r},$F$${first}:$F$${last})`, value: row.rank },
        row.breakEven === null ? "None" : { value: row.breakEven, style: "decimal" },
        row.breakEven === null ? "" : row.breakEvenInRange ? "Yes" : "No",
      ];
    }),
    ["Total", null, null, null, null, { formula: `SUM(F${first}:F${last})`, value: result.totalSwing, style: "decimal" }],
    [],
    [`A break-even value is where ${result.output} equals the threshold. It is computed by the script and does not recalculate.`],
    ["Threshold", { formula: thresholdCell, value: result.threshold, style: "decimal" }],
  ];
  const sheets = [
    { name: "Tornado", rows: tornado, widths: [30, 12, 12, 15, 15, 12, 14, 8, 17, 16] },
    { name: "Drivers", rows: drivers, widths: [24, 14, 14, 14, 60] },
  ];
  if (result.twoWay) {
    const t = result.twoWay;
    sheets.push({
      name: "Two-way",
      rows: [
        head(`${result.title}: ${result.output} by ${t.rowDriver} and ${t.columnDriver}`),
        [`Rows: ${t.rowDriver}. Columns: ${t.columnDriver}. Every other driver stays at its base.`],
        [],
        [null, ...t.columnValues.map((value, c) => ({ formula: cell(t.columnDriver, [1, 0, 2][c]), value, style: "bold" }))],
        ...t.rowValues.map((value, r) => [{ formula: cell(t.rowDriver, [1, 0, 2][r]), value, style: "bold" }, ...t.columnValues.map((_, c) => ({ formula: model({ [t.rowDriver]: [1, 0, 2][r], [t.columnDriver]: [1, 0, 2][c] }), value: t.outputs[r][c], style: "decimal" }))]),
      ],
      widths: [16, 16, 16, 16],
    });
  }
  sheets.push({ name: "Checks", rows: [head("Checks"), ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]])], widths: [120] });
  return workbook(sheets);
}

runCli(import.meta.url, "node scripts/sensitivity-analysis.mjs <input.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});

export { evaluate, namesIn, parseFormula };
