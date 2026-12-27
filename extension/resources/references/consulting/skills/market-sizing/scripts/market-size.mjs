#!/usr/bin/env node
// Size a market two ways, reconcile the two, and write a workbook with live formulas.
//
//   node scripts/market-size.mjs <input.json> [--out <file.xlsx>]
//
// Input. Each factor has a low, base and high value and a source. A factor with no source must say "assumption": true.
//   {
//     "market": "Payroll software for Australian firms with 5 to 50 staff", "year": 2026, "currency": "AUD", "unit": "per year",
//     "topDown":  [{ "name": "SME software spend", "low": 9e9, "base": 1e10, "high": 1.1e10, "source": "..." },
//                  { "name": "Share on payroll", "low": 0.03, "base": 0.04, "high": 0.05, "assumption": true }],
//     "bottomUp": [{ "name": "Firms with 5 to 50 staff", ... }, { "name": "Price per firm per year", ... }],
//     "serviceable": [{ "name": "Share reachable by our channels", ... }],
//     "obtainable":  [{ "name": "Share won in 5 years", ... }],
//     "reconcile": "lower" | "topDown" | "bottomUp" | "mean",
//     "growth": { "low": 0.03, "base": 0.05, "high": 0.07, "years": 5 }
//   }
// Both routes must estimate the same thing: the total market (TAM). Exit code 1 means the input cannot be computed.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { cellName, workbook } from "../../../lib/xlsx.mjs";

const levels = ["low", "base", "high"];
const round = (value, places = 0) => Math.round(value * 10 ** places) / 10 ** places;

function factors(list, name, required) {
  if (list === undefined && !required) return [];
  if (!Array.isArray(list) || (required && list.length === 0)) throw new Error(`${name} must be a list of factors.`);
  return list.map((factor, index) => {
    const label = `${name}[${index}]${factor?.name ? ` "${factor.name}"` : ""}`;
    if (!factor || typeof factor.name !== "string" || !factor.name.trim()) throw new Error(`${label} needs a name.`);
    for (const level of levels) {
      if (typeof factor[level] !== "number" || !Number.isFinite(factor[level]) || factor[level] < 0) throw new Error(`${label} needs a ${level} value that is a number of zero or more.`);
    }
    if (factor.low > factor.base || factor.base > factor.high) throw new Error(`${label} must have low <= base <= high.`);
    return { name: factor.name.trim(), low: factor.low, base: factor.base, high: factor.high, source: typeof factor.source === "string" && factor.source.trim() ? factor.source.trim() : null, assumption: factor.assumption === true };
  });
}

const product = (list) => Object.fromEntries(levels.map((level) => [level, list.reduce((total, factor) => total * factor[level], 1)]));

export function compute(input) {
  if (!input || typeof input !== "object") throw new Error("The input must be a JSON object.");
  for (const field of ["market", "year", "currency"]) if (input[field] === undefined || input[field] === "") throw new Error(`${field} is required.`);
  const topDown = factors(input.topDown, "topDown", true);
  const bottomUp = factors(input.bottomUp, "bottomUp", true);
  const serviceable = factors(input.serviceable, "serviceable", true);
  const obtainable = factors(input.obtainable, "obtainable", true);
  for (const [name, list] of [["serviceable", serviceable], ["obtainable", obtainable]]) {
    for (const factor of list) if (factor.high > 1) throw new Error(`${name} factor "${factor.name}" is above 1. These factors are shares of the market before them, between 0 and 1.`);
  }
  const top = product(topDown);
  const bottom = product(bottomUp);
  const lower = Math.min(top.base, bottom.base);
  const higher = Math.max(top.base, bottom.base);
  if (lower <= 0) throw new Error("A route gives a base total of zero. Check its factors.");
  // The gap is measured against the lower result, so 25% means the higher result is 1.25 times the lower.
  const gap = higher / lower - 1;
  const choice = input.reconcile ?? "lower";
  const pick = { lower: top.base <= bottom.base ? top : bottom, topDown: top, bottomUp: bottom, mean: Object.fromEntries(levels.map((level) => [level, (top[level] + bottom[level]) / 2])) }[choice];
  if (!pick) throw new Error('reconcile must be "lower", "topDown", "bottomUp" or "mean".');
  const sam = Object.fromEntries(levels.map((level) => [level, pick[level] * product(serviceable)[level]]));
  const som = Object.fromEntries(levels.map((level) => [level, sam[level] * product(obtainable)[level]]));

  const all = [...topDown, ...bottomUp, ...serviceable, ...obtainable];
  const unlabelled = all.filter((factor) => !factor.source && !factor.assumption);
  const assumed = all.filter((factor) => factor.assumption);
  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  for (const factor of unlabelled) add("blocker", `"${factor.name}" has no source and is not marked as an assumption. Give the source, or set "assumption": true and say so in the answer.`);
  if (gap > 0.25) add("major", `The two routes differ by ${Math.round(gap * 100)}% (top-down ${round(top.base)}, bottom-up ${round(bottom.base)}). Explain which factor causes the gap before you report a figure.`);
  if (choice === "mean" && gap > 0.25) add("major", "The mean of two routes that disagree hides the disagreement. Choose a route and give the reason.");
  const spread = pick.low > 0 ? pick.high / pick.low : Infinity;
  if (spread > 5) add("major", `The high figure is ${round(spread, 1)} times the low figure. A range this wide does not support a decision. Find the factor that drives it and narrow it.`);
  const share = product(obtainable).base;
  if (share > 0.2) add("major", `The obtainable share is ${Math.round(share * 100)}% of the serviceable market. A share above 20% needs a named benchmark.`);
  if (all.length && assumed.length / all.length > 0.5) add("major", `${assumed.length} of ${all.length} factors are assumptions. Say so next to the figure, and name the one to verify first.`);
  if (topDown.length < 2) add("minor", "The top-down route has one factor. A total with no narrowing step is usually a wider market than the one defined.");
  if (bottomUp.length < 2) add("minor", "The bottom-up route has one factor. It needs at least a count and a value for each.");
  for (const factor of all) if (factor.low === factor.base && factor.base === factor.high && factor.assumption) add("minor", `"${factor.name}" is an assumption with no range. Give a low and a high value.`);

  let growth = null;
  if (input.growth) {
    const g = input.growth;
    for (const level of levels) if (typeof g[level] !== "number" || g[level] <= -1 || g[level] >= 1) throw new Error(`growth.${level} must be a fraction such as 0.05.`);
    if (!Number.isInteger(g.years) || g.years < 1) throw new Error("growth.years must be a whole number of years.");
    growth = { years: g.years, rate: { low: g.low, base: g.base, high: g.high }, tamAfter: Object.fromEntries(levels.map((level) => [level, round(pick[level] * (1 + g[level]) ** g.years)])) };
  }
  const rounded = (item) => Object.fromEntries(levels.map((level) => [level, round(item[level])]));
  return {
    market: input.market, year: input.year, currency: input.currency, unit: input.unit ?? "per year",
    routes: { topDown: { factors: topDown, total: rounded(top) }, bottomUp: { factors: bottomUp, total: rounded(bottom) } },
    reconciliation: { gap: round(gap, 4), withinTolerance: gap <= 0.25, basis: choice },
    serviceable, obtainable,
    tam: rounded(pick), sam: rounded(sam), som: rounded(som),
    growth,
    assumptions: assumed.map((factor) => factor.name),
    checks,
  };
}

export function toWorkbook(result) {
  const header = ["Factor", "Low", "Base", "High", "Source or assumption"].map((value) => ({ value, style: "bold" }));
  const rows = [[{ value: `${result.market}, ${result.year}, ${result.currency} ${result.unit}`, style: "bold" }], []];
  const style = (factor) => (factor.high <= 1 ? "percent" : "number");
  const block = (title, list, total) => {
    rows.push([{ value: title, style: "bold" }], header);
    const start = rows.length;
    for (const factor of list) rows.push([factor.name, ...levels.map((level) => ({ value: factor[level], style: style(factor) })), factor.source ?? "[Assumption]"]);
    const end = rows.length - 1;
    const totalRow = rows.length;
    rows.push([{ value: "Total", style: "bold" }, ...levels.map((level, index) => ({ formula: `PRODUCT(${cellName(start, index + 1)}:${cellName(end, index + 1)})`, value: total[level], style: "number" }))]);
    rows.push([]);
    return totalRow;
  };
  const topRow = block("Top-down route", result.routes.topDown.factors, result.routes.topDown.total);
  const bottomRow = block("Bottom-up route", result.routes.bottomUp.factors, result.routes.bottomUp.total);
  rows.push([{ value: "Reconciliation", style: "bold" }]);
  rows.push(["Gap between the base results, against the lower one", { formula: `MAX(${cellName(topRow, 2)},${cellName(bottomRow, 2)})/MIN(${cellName(topRow, 2)},${cellName(bottomRow, 2)})-1`, value: result.reconciliation.gap, style: "percent" }]);
  rows.push(["Basis used for the total market", result.reconciliation.basis], []);
  const basis = { topDown: (c) => cellName(topRow, c), bottomUp: (c) => cellName(bottomRow, c), lower: (c) => `MIN(${cellName(topRow, c)},${cellName(bottomRow, c)})`, mean: (c) => `AVERAGE(${cellName(topRow, c)},${cellName(bottomRow, c)})` }[result.reconciliation.basis];
  // "lower" takes the route with the lower base result for all three figures, so the low and high cells point at that route.
  const lowerRow = result.routes.topDown.total.base <= result.routes.bottomUp.total.base ? topRow : bottomRow;
  const tamFormula = (c) => (result.reconciliation.basis === "lower" ? cellName(lowerRow, c) : basis(c));
  rows.push([{ value: "Market measures", style: "bold" }], ["Measure", "Low", "Base", "High"].map((value) => ({ value, style: "bold" })));
  const tamRow = rows.length;
  rows.push(["TAM: total market", ...levels.map((level, index) => ({ formula: tamFormula(index + 1), value: result.tam[level], style: "number" }))]);
  rows.push([]);
  const shareBlock = (title, list, fromRow, total, label) => {
    rows.push([{ value: title, style: "bold" }], header);
    const start = rows.length;
    for (const factor of list) rows.push([factor.name, ...levels.map((level) => ({ value: factor[level], style: "percent" })), factor.source ?? "[Assumption]"]);
    const end = rows.length - 1;
    const totalRow = rows.length;
    rows.push([{ value: label, style: "bold" }, ...levels.map((level, index) => ({ formula: `${cellName(fromRow, index + 1)}*PRODUCT(${cellName(start, index + 1)}:${cellName(end, index + 1)})`, value: total[level], style: "number" }))]);
    rows.push([]);
    return totalRow;
  };
  const samRow = shareBlock("Serviceable share", result.serviceable, tamRow, result.sam, "SAM: serviceable market");
  shareBlock("Obtainable share", result.obtainable, samRow, result.som, "SOM: obtainable market");
  if (result.growth) {
    rows.push([{ value: `Total market after ${result.growth.years} years`, style: "bold" }]);
    const rateRow = rows.length;
    rows.push(["Growth rate per year", ...levels.map((level) => ({ value: result.growth.rate[level], style: "percent" }))]);
    rows.push(["TAM after growth", ...levels.map((level, index) => ({ formula: `${cellName(tamRow, index + 1)}*(1+${cellName(rateRow, index + 1)})^${result.growth.years}`, value: result.growth.tamAfter[level], style: "number" }))], []);
  }
  rows.push([{ value: "Checks", style: "bold" }], ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]));
  return workbook([{ name: "Market size", rows, widths: [48, 18, 18, 18, 60] }]);
}

runCli(import.meta.url, "node scripts/market-size.mjs <input.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});
