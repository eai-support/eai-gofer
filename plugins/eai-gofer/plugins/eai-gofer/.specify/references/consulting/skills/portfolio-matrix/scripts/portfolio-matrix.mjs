#!/usr/bin/env node
// Score units, products or initiatives on two weighted axes, place each in a cell, and write a workbook with the scores and a chart data table.
//
//   node scripts/portfolio-matrix.mjs <input.json> [--out <file.xlsx>]
//
// Input:
//   {
//     "title": "Group portfolio", "sizeLabel": "Revenue, AUD million",
//     "grid": 3, "scale": { "min": 1, "max": 5 }, "margin": 0.2,
//     "axes": {
//       "x": { "name": "Business strength", "criteria": [{ "name": "Relative share", "weight": 0.5 }, { "name": "Margin", "weight": 0.5 }] },
//       "y": { "name": "Market attractiveness", "criteria": [{ "name": "Growth", "weight": 0.6 }, { "name": "Profit pool", "weight": 0.4 }] }
//     },
//     "items": [
//       { "name": "Fleet leasing", "size": 180,
//         "scores": { "x": { "Relative share": { "score": 4, "basis": "1.4 times the next rival, 2026 industry report" }, "Margin": { "score": 3, "basis": "EBIT 11%, management accounts" } },
//                     "y": { "Growth": { "score": 2, "basis": "2% a year, industry report" }, "Profit pool": { "score": 3, "basis": "[Estimate]" } } } }
//     ]
//   }
// grid is 3 (nine cells: Low, Medium, High) or 2 (four cells: Low, High). The default is 3. The default scale is 1 to 5.
// Cells split the scale evenly, unless an axis gives "thresholds": one number for grid 2, two for grid 3.
// margin is how near a threshold a score can be before its placement is not robust. The default is 5% of the scale.
// size is the bubble size, such as revenue. A cell is written "x level / y level".
// It prints the results as JSON. Exit code 1 means the input cannot be computed. A "blocker" check means do not present the matrix.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { columnName, workbook } from "../../../lib/xlsx.mjs";

const round = (value, places = 2) => Math.round(value * 10 ** places) / 10 ** places;
const sum = (values) => values.reduce((total, value) => total + value, 0);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const hasText = (value) => typeof value === "string" && value.trim() !== "";
const levelNames = { 2: ["Low", "High"], 3: ["Low", "Medium", "High"] };
const zones = ["Harvest or exit", "Select", "Invest"];
const axisKeys = ["x", "y"];

export function compute(input) {
  if (!input || typeof input !== "object") throw new Error("The input must be a JSON object.");
  const grid = input.grid ?? 3;
  if (grid !== 2 && grid !== 3) throw new Error("grid must be 2 (four cells) or 3 (nine cells).");
  const low = input.scale?.min ?? 1;
  const high = input.scale?.max ?? 5;
  if (!isNumber(low) || !isNumber(high) || high <= low) throw new Error("scale needs min and max as numbers, with max above min, such as 1 and 5.");
  const margin = input.margin ?? round((high - low) * 0.05, 6);
  if (!isNumber(margin) || margin < 0) throw new Error("margin must be a number, zero or more, in score points.");
  if (!Array.isArray(input.items) || input.items.length === 0) throw new Error("items is required: give the units, products or initiatives to place.");

  const axes = {};
  for (const key of axisKeys) {
    const axis = input.axes?.[key];
    if (!axis || !Array.isArray(axis.criteria) || axis.criteria.length === 0) throw new Error(`axes.${key} needs a name and at least one criterion with a weight.`);
    const seen = new Set();
    for (const criterion of axis.criteria) {
      if (!hasText(criterion?.name)) throw new Error(`axes.${key}: each criterion needs a name.`);
      if (seen.has(criterion.name)) throw new Error(`axes.${key}: two criteria are named "${criterion.name}".`);
      seen.add(criterion.name);
      if (!isNumber(criterion.weight) || criterion.weight < 0) throw new Error(`axes.${key}, ${criterion.name}: weight must be a number, zero or more.`);
    }
    const weightSum = sum(axis.criteria.map((criterion) => criterion.weight));
    if (weightSum <= 0) throw new Error(`axes.${key}: the weights sum to zero. Give at least one criterion a weight.`);
    const thresholds = axis.thresholds ?? Array.from({ length: grid - 1 }, (_, index) => low + ((high - low) * (index + 1)) / grid);
    if (!Array.isArray(thresholds) || thresholds.length !== grid - 1 || thresholds.some((value, index) => !isNumber(value) || value <= low || value >= high || (index > 0 && value <= thresholds[index - 1]))) throw new Error(`axes.${key}: thresholds must be ${grid - 1} rising number${grid === 2 ? "" : "s"} inside the scale of ${low} to ${high}.`);
    axes[key] = { name: hasText(axis.name) ? axis.name : key.toUpperCase(), criteria: axis.criteria.map((criterion) => ({ name: criterion.name, weight: criterion.weight })), weightSum, thresholds };
  }

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  const names = new Set();
  const noBasis = [];
  const items = input.items.map((item, index) => {
    if (!hasText(item?.name)) throw new Error(`Item ${index + 1} has no name. Give each item a name.`);
    if (names.has(item.name)) throw new Error(`Two items are named "${item.name}". Give each item its own name.`);
    names.add(item.name);
    if (!isNumber(item.size) || item.size < 0) throw new Error(`${item.name}: size must be a number, zero or more, such as revenue.`);
    const placed = { name: item.name, size: item.size, scores: {} };
    const levels = {};
    const near = [];
    for (const key of axisKeys) {
      const axis = axes[key];
      placed.scores[key] = {};
      let weighted = 0;
      for (const criterion of axis.criteria) {
        const given = item.scores?.[key]?.[criterion.name];
        const score = isNumber(given) ? given : given?.score;
        if (!isNumber(score)) throw new Error(`${item.name}: no score for "${criterion.name}" on the ${key} axis. Give a score for every criterion.`);
        if (score < low || score > high) throw new Error(`${item.name}: the score ${score} for "${criterion.name}" is outside the scale of ${low} to ${high}.`);
        const basis = hasText(given?.basis) ? given.basis : null;
        if (!basis) noBasis.push(`${item.name}, ${criterion.name}`);
        placed.scores[key][criterion.name] = { score, basis };
        weighted += score * criterion.weight;
      }
      // Rounded to six places before placing, so that a sum such as 0.1 + 0.2 does not move an item across a threshold.
      const value = round(weighted / axis.weightSum, 6);
      placed[key] = value;
      levels[key] = axis.thresholds.filter((threshold) => value >= round(threshold, 6)).length;
      for (const threshold of axis.thresholds) {
        const distance = Math.abs(value - threshold);
        if (distance <= margin + 1e-9) near.push({ axis: key, threshold: round(threshold), distance: round(distance) });
      }
    }
    return { ...placed, levels, near };
  });

  for (const key of axisKeys) {
    const axis = axes[key];
    if (Math.abs(axis.weightSum - 1) > 0.001) add("blocker", `The weights on the ${key} axis (${axis.name}) sum to ${round(axis.weightSum, 4)}, not 1. The scores below use each weight divided by that sum. Correct the weights, then run again.`);
    const top = axis.criteria.reduce((best, criterion) => (criterion.weight > best.weight ? criterion : best));
    if (axis.criteria.length > 1 && top.weight / axis.weightSum > 0.5 + 1e-9) add("minor", `"${top.name}" carries ${round((top.weight / axis.weightSum) * 100, 1)}% of the weight on the ${key} axis (${axis.name}). The axis is in effect that one criterion. Say so, or spread the weight.`);
  }
  if (noBasis.length) add("major", `${noBasis.length} score${noBasis.length === 1 ? " has" : "s have"} no basis: ${noBasis.slice(0, 5).join("; ")}${noBasis.length > 5 ? "; and more" : ""}. A score with no basis is an opinion. Give the data or the source for each.`);
  if (items.length < 3) add("major", `There ${items.length === 1 ? "is 1 item" : `are ${items.length} items`}. A matrix compares a portfolio. With fewer than 3 items, compare them directly.`);

  const names2 = levelNames[grid];
  const cellOf = (levels) => `${names2[levels.x]} / ${names2[levels.y]}`;
  const order = [...items].sort((a, b) => b.x + b.y - (a.x + a.y) || b.size - a.size || a.name.localeCompare(b.name));
  const totalSize = sum(items.map((item) => item.size));
  const results = items.map((item) => {
    const band = item.levels.x + item.levels.y;
    return {
      name: item.name, size: item.size, x: round(item.x), y: round(item.y), total: round(item.x + item.y),
      cell: cellOf(item.levels), zone: zones[Math.sign(band - (grid - 1)) + 1], rank: order.indexOf(item) + 1,
      sizeShare: totalSize > 0 ? round(item.size / totalSize, 4) : null, nearBoundary: item.near, scores: item.scores,
    };
  });
  const cells = [];
  for (let y = grid - 1; y >= 0; y -= 1) {
    for (let x = 0; x < grid; x += 1) {
      const inside = results.filter((item) => item.cell === cellOf({ x, y }));
      const size = sum(inside.map((item) => item.size));
      cells.push({ cell: cellOf({ x, y }), items: inside.map((item) => item.name), count: inside.length, size: round(size), sizeShare: totalSize > 0 ? round(size / totalSize, 4) : null });
    }
  }
  if (items.length > 1 && cells.some((cell) => cell.count === items.length)) add("major", `All ${items.length} items are in one cell (${cells.find((cell) => cell.count === items.length).cell}). The criteria do not tell the items apart. Change the criteria or the thresholds, and say why.`);
  const onEdge = results.filter((item) => item.nearBoundary.length);
  if (onEdge.length) add("major", `${onEdge.map((item) => item.name).join(", ")}: within ${round(margin)} of a cell boundary. The placement is not robust: a small change in one score moves the item. Say so, and test the scores that decide it.`);
  if (totalSize === 0) add("minor", "Every size is zero, so the share of size in each cell cannot be shown. Give a size measure such as revenue.");

  return {
    title: input.title ?? "Portfolio matrix",
    sizeLabel: input.sizeLabel ?? "Size",
    grid,
    scale: { min: low, max: high },
    margin: round(margin),
    axes: Object.fromEntries(axisKeys.map((key) => [key, { name: axes[key].name, criteria: axes[key].criteria, weightSum: round(axes[key].weightSum, 4), thresholds: axes[key].thresholds.map((value) => round(value)) }])),
    items: results,
    cells,
    totalSize: round(totalSize),
    checks,
  };
}

export function toWorkbook(result) {
  const bold = (value) => ({ value, style: "bold" });
  const { axes, items } = result;
  const xCount = axes.x.criteria.length;
  const yCount = axes.y.criteria.length;
  const first = 5;
  // Scores sheet: the x criteria from column B, then the y criteria. Row 4 holds the weights.
  const span = { x: [1, xCount], y: [1 + xCount, xCount + yCount] };
  const rangeOf = (key, row, fixed) => {
    const [from, to] = span[key].map((column) => columnName(column));
    return fixed ? `Scores!$${from}$${row}:$${to}$${row}` : `Scores!${from}${row}:${to}${row}`;
  };
  const scores = [
    [bold(`${result.title}: scores on a scale of ${result.scale.min} to ${result.scale.max}`)],
    [bold("Axis"), ...axes.x.criteria.map(() => `x: ${axes.x.name}`), ...axes.y.criteria.map(() => `y: ${axes.y.name}`)],
    [bold("Criterion"), ...axisKeys.flatMap((key) => axes[key].criteria.map((criterion) => bold(criterion.name)))],
    [bold("Weight"), ...axisKeys.flatMap((key) => axes[key].criteria.map((criterion) => ({ value: criterion.weight, style: "decimal" })))],
    ...items.map((item) => [item.name, ...axisKeys.flatMap((key) => axes[key].criteria.map((criterion) => ({ value: item.scores[key][criterion.name].score, style: "decimal" })))]),
  ];
  const axisScore = (key, row, value) => ({ formula: `SUMPRODUCT(${rangeOf(key, 4, true)},${rangeOf(key, row)})/SUM(${rangeOf(key, 4, true)})`, value, style: "decimal" });
  const chartLast = items.length + 1;
  const chart = [
    ["Item", `x: ${axes.x.name}`, `y: ${axes.y.name}`, result.sizeLabel, "Cell (x / y)", "Zone", "Rank", "Near a boundary"].map(bold),
    ...items.map((item, index) => [item.name, axisScore("x", first + index, item.x), axisScore("y", first + index, item.y), { value: item.size, style: "number" }, item.cell, item.zone, item.rank, item.nearBoundary.length ? item.nearBoundary.map((edge) => `${edge.axis} at ${edge.threshold}`).join(", ") : "No"]),
  ];
  const cellRange = `'Chart data'!$E$2:$E$${chartLast}`;
  const sizeRange = `'Chart data'!$D$2:$D$${chartLast}`;
  const firstCell = 4;
  const lastCell = firstCell + result.cells.length - 1;
  const summary = [
    [bold(`${result.title}: share of ${result.sizeLabel} by cell`)],
    [`Cells are written x / y. x is ${axes.x.name}, with thresholds at ${axes.x.thresholds.join(" and ")}. y is ${axes.y.name}, with thresholds at ${axes.y.thresholds.join(" and ")}.`],
    ["Cell (x / y)", "Items", result.sizeLabel, "Share of size", "Names"].map(bold),
    ...result.cells.map((cell, index) => {
      const row = firstCell + index;
      return [cell.cell, { formula: `COUNTIF(${cellRange},A${row})`, value: cell.count }, { formula: `SUMIF(${cellRange},A${row},${sizeRange})`, value: cell.size, style: "number" }, cell.sizeShare === null ? null : { formula: `C${row}/$C$${lastCell + 1}`, value: cell.sizeShare, style: "percent" }, cell.items.join(", ")];
    }),
    [bold("Total"), { formula: `SUM(B${firstCell}:B${lastCell})`, value: items.length }, { formula: `SUM(${sizeRange})`, value: result.totalSize, style: "number" }],
    [],
    [bold("Checks")],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  const basis = [
    ["Item", "Axis", "Criterion", "Score", "Basis"].map(bold),
    ...items.flatMap((item) => axisKeys.flatMap((key) => axes[key].criteria.map((criterion) => [item.name, axes[key].name, criterion.name, { value: item.scores[key][criterion.name].score, style: "decimal" }, item.scores[key][criterion.name].basis ?? "No basis given"]))),
  ];
  return workbook([
    { name: "Summary", rows: summary, widths: [22, 10, 22, 14, 60] },
    { name: "Scores", rows: scores, widths: [28, ...new Array(xCount + yCount).fill(20)] },
    { name: "Chart data", rows: chart, widths: [28, 22, 24, 22, 18, 16, 8, 20] },
    { name: "Basis", rows: basis, widths: [28, 24, 24, 8, 70] },
  ]);
}

runCli(import.meta.url, "node scripts/portfolio-matrix.mjs <input.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});
