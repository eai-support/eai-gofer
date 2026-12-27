#!/usr/bin/env node
// Compare the value an AI use has realised with its plan and its cost, and write a workbook with live formulas.
//
//   node scripts/value-tracker.mjs <input.json> [--out <file.xlsx>]
//
// Input (one entry per period, period 1 first; amounts are captured value in money):
//   {
//     "title": "Claims AI", "currency": "AUD thousand", "periodLabel": "Month",
//     "baseline": { "date": "2026-06-30", "source": "Claims system, January to June 2026" },
//     "horizon": 12, "oneOffCost": 180, "runCost": 12,
//     "realisationThreshold": 0.7, "periodsRunning": 3, "runRatePeriods": 3,
//     "measures": [
//       { "name": "Contractor spend removed", "definition": "Ledger line 6120 against the baseline", "source": "General ledger",
//         "definitionChanged": "2026-09-01",
//         "planned": [10, 20, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
//         "actuals": [8, 15, null, 22],
//         "usage": [40, 55, 60, 62] }
//     ]
//   }
// planned has one entry per period of the horizon. actuals has one entry per period reported; null means the period is missing.
// usage is any adoption figure for the same periods, such as active users. A top-level "usage" list serves every measure that has none.
// runCost is one number per period, or a list with one entry per period of the horizon. oneOffCost is spent before period 1.
// definitionChanged is the date of the last change to the measure's definition, if any.
// It prints the results as JSON. Exit code 1 means the input cannot be computed. A "blocker" check means do not present the report.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { cellName, columnName, workbook } from "../../../lib/xlsx.mjs";

const round = (value, places = 2) => (value === null ? null : Math.round(value * 10 ** places) / 10 ** places);
const sum = (values) => values.reduce((total, value) => total + value, 0);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const hasText = (value) => typeof value === "string" && value.trim() !== "";
const isDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const list = (periods) => periods.join(", ");

function wholeNumber(value, name, low, fallback) {
  const result = value ?? fallback;
  if (!Number.isInteger(result) || result < low) throw new Error(`${name} must be a whole number, ${low} or more.`);
  return result;
}

export function compute(input) {
  if (!input || typeof input !== "object") throw new Error("The input must be a JSON object.");
  const horizon = input.horizon;
  if (!Number.isInteger(horizon) || horizon < 1) throw new Error("horizon is required: the number of periods the plan covers, as a whole number.");
  if (!Array.isArray(input.measures) || input.measures.length === 0) throw new Error("measures is required: give at least one measure with its planned value and its actuals.");
  const threshold = input.realisationThreshold ?? 0.7;
  if (!isNumber(threshold) || threshold <= 0 || threshold > 1) throw new Error("realisationThreshold must be a fraction above 0 and at most 1, such as 0.7.");
  const periodsRunning = wholeNumber(input.periodsRunning, "periodsRunning", 2, 3);
  const runRatePeriods = wholeNumber(input.runRatePeriods, "runRatePeriods", 1, 3);
  const oneOffCost = input.oneOffCost ?? 0;
  if (!isNumber(oneOffCost) || oneOffCost < 0) throw new Error("oneOffCost must be a number, zero or more.");
  const runInput = input.runCost ?? 0;
  const runCost = Array.isArray(runInput) ? runInput : new Array(horizon).fill(runInput);
  if (runCost.length !== horizon || runCost.some((value) => !isNumber(value) || value < 0)) throw new Error(`runCost must be one number, or a list of ${horizon} numbers, each zero or more.`);
  const baselineDate = input.baseline?.date;
  if (baselineDate !== undefined && baselineDate !== null && baselineDate !== "" && !isDate(baselineDate)) throw new Error(`baseline.date "${baselineDate}" is not a date. Give it as YYYY-MM-DD.`);
  const hasBaseline = isDate(baselineDate);
  if (input.usage !== undefined && !Array.isArray(input.usage)) throw new Error("usage must be a list with one entry per period reported.");

  const names = new Set();
  for (const [index, measure] of input.measures.entries()) {
    const name = measure?.name;
    if (!hasText(name)) throw new Error(`Measure ${index + 1} has no name. Give each measure a name.`);
    if (names.has(name)) throw new Error(`Two measures are named "${name}". Give each measure its own name.`);
    names.add(name);
    if (!Array.isArray(measure.planned) || measure.planned.length !== horizon || measure.planned.some((value) => !isNumber(value))) throw new Error(`${name}: planned must be a list of ${horizon} numbers, one for each period of the horizon.`);
    if (!Array.isArray(measure.actuals)) throw new Error(`${name}: actuals must be a list, one entry for each period reported. Use null for a missing period.`);
    if (measure.actuals.length > horizon) throw new Error(`${name}: actuals has ${measure.actuals.length} periods, but the horizon is ${horizon}. Lengthen the horizon or remove the extra periods.`);
    if (measure.actuals.some((value) => value !== null && !isNumber(value))) throw new Error(`${name}: each actual must be a number, or null for a missing period.`);
    if (measure.usage !== undefined && !Array.isArray(measure.usage)) throw new Error(`${name}: usage must be a list with one entry per period reported.`);
    if (measure.definitionChanged !== undefined && measure.definitionChanged !== null && !isDate(measure.definitionChanged)) throw new Error(`${name}: definitionChanged "${measure.definitionChanged}" is not a date. Give it as YYYY-MM-DD.`);
  }
  const reported = Math.max(...input.measures.map((measure) => measure.actuals.length));
  if (reported === 0) throw new Error("No actuals were given. Give at least one period of actuals for one measure.");

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  if (!hasBaseline) add("blocker", "No dated baseline was given. Without one, the change cannot be shown to come from the AI use. Give baseline.date and the source of the baseline data.");

  const each = (count, pick) => Array.from({ length: count }, (_, period) => pick(period));
  const measures = input.measures.map((measure) => {
    const actuals = each(reported, (period) => (isNumber(measure.actuals[period]) ? measure.actuals[period] : null));
    const missing = each(reported, (period) => period + 1).filter((period) => actuals[period - 1] === null);
    const usage = measure.usage ?? input.usage ?? [];
    const noUsage = each(reported, (period) => period + 1).filter((period) => actuals[period - 1] > 0 && !(isNumber(usage[period - 1]) && usage[period - 1] > 0));
    const plannedToDate = sum(measure.planned.slice(0, reported));
    const actualToDate = sum(actuals.map((value) => value ?? 0));
    if (hasBaseline && isDate(measure.definitionChanged) && measure.definitionChanged > baselineDate) add("major", `${measure.name}: the definition changed on ${measure.definitionChanged}, after the baseline of ${baselineDate}. The actuals and the baseline do not measure the same thing. Restate the baseline on the new definition.`);
    if (!hasText(measure.source)) add("major", `${measure.name}: the actuals have no source. Name the system or report they come from, so that finance can check them.`);
    if (missing.length) add("major", `${measure.name}: no actual for ${missing.length === 1 ? "period" : "periods"} ${list(missing)}. A missing period counts as zero. Get the figure or say why there is none.`);
    if (noUsage.length) add("major", `${measure.name}: value is claimed in ${noUsage.length === 1 ? "period" : "periods"} ${list(noUsage)} with no usage or adoption figure. Value with no use of the AI behind it may have another cause. Give the usage for each period.`);
    return {
      name: measure.name, definition: measure.definition ?? null, source: hasText(measure.source) ? measure.source : null,
      planned: measure.planned, actuals, missingPeriods: missing,
      plannedToDate: round(plannedToDate), actualToDate: round(actualToDate), variance: round(actualToDate - plannedToDate),
      realisationRate: plannedToDate > 0 ? round(actualToDate / plannedToDate, 4) : null,
    };
  });

  const planned = each(horizon, (period) => sum(measures.map((measure) => measure.planned[period])));
  const actual = each(reported, (period) => sum(measures.map((measure) => measure.actuals[period] ?? 0)));
  const running = (values) => values.map((_, period) => sum(values.slice(0, period + 1)));
  const cumulativePlanned = running(planned);
  const cumulativeActual = running(actual);
  const cumulativeCost = running(runCost).map((value) => value + oneOffCost);
  const realisation = actual.map((value, period) => (planned[period] > 0 ? value / planned[period] : null));
  const plannedToDate = cumulativePlanned[reported - 1];
  const actualToDate = cumulativeActual[reported - 1];
  const costToDate = cumulativeCost[reported - 1];
  const window = Math.min(runRatePeriods, reported);
  const runRate = sum(actual.slice(reported - window)) / window;
  const forecastCumulative = each(horizon, (period) => (period < reported ? cumulativeActual[period] : actualToDate + runRate * (period + 1 - reported)));
  const forecast = forecastCumulative[horizon - 1];

  // The first period in which cumulative realised value is at or above cumulative cost.
  let breakEven = { period: null, status: "not inside the horizon" };
  const first = forecastCumulative.findIndex((value, period) => value >= cumulativeCost[period]);
  if (first >= 0) breakEven = { period: first + 1, status: first < reported ? "reached" : "forecast at the current run-rate" };
  const plannedFirst = cumulativePlanned.findIndex((value, period) => value >= cumulativeCost[period]);
  breakEven.plannedPeriod = plannedFirst >= 0 ? plannedFirst + 1 : null;

  let under = 0;
  for (let period = reported - 1; period >= 0 && realisation[period] !== null && realisation[period] < threshold; period -= 1) under += 1;
  if (under >= periodsRunning) add("major", `Realisation has been under ${round(threshold * 100, 1)}% for the last ${under} periods. This is the trigger for a fix or for a scale, fix or stop decision: use pilot-to-scale-review.`);
  const totalCost = oneOffCost + sum(runCost);
  if (totalCost === 0) add("minor", "No cost was given. Return and payback cannot be stated. Give the one-off cost and the run cost of the AI.");
  if (totalCost > 0 && breakEven.period === null) add("major", "At the current run-rate, cumulative realised value does not pass cumulative cost inside the horizon. Say so. Do not report a payback date.");
  if (reported < runRatePeriods) add("minor", `The run-rate rests on ${reported} period${reported === 1 ? "" : "s"}. Label the forecast [Estimate] and say that it can move.`);

  return {
    title: input.title ?? "AI value tracker",
    currency: input.currency ?? "",
    periodLabel: input.periodLabel ?? "Period",
    baseline: { date: hasBaseline ? baselineDate : null, source: hasText(input.baseline?.source) ? input.baseline.source : null },
    horizon,
    periodsReported: reported,
    oneOffCost,
    realisationThreshold: threshold,
    measures,
    series: {
      planned: planned.map((value) => round(value)),
      actual: actual.map((value) => round(value)),
      variance: actual.map((value, period) => round(value - planned[period])),
      cumulativePlanned: cumulativePlanned.map((value) => round(value)),
      cumulativeActual: cumulativeActual.map((value) => round(value)),
      cumulativeVariance: cumulativeActual.map((value, period) => round(value - cumulativePlanned[period])),
      realisation: realisation.map((value) => round(value, 4)),
      runCost,
      cumulativeCost: cumulativeCost.map((value) => round(value)),
      cumulativeNet: cumulativeActual.map((value, period) => round(value - cumulativeCost[period])),
    },
    plannedToDate: round(plannedToDate),
    actualToDate: round(actualToDate),
    varianceToDate: round(actualToDate - plannedToDate),
    realisationRate: plannedToDate > 0 ? round(actualToDate / plannedToDate, 4) : null,
    runRate: round(runRate),
    runRatePeriods: window,
    plannedAtEnd: round(cumulativePlanned[horizon - 1]),
    forecastAtEnd: round(forecast),
    forecastRealisation: cumulativePlanned[horizon - 1] > 0 ? round(forecast / cumulativePlanned[horizon - 1], 4) : null,
    costToDate: round(costToDate),
    netValueToDate: round(actualToDate - costToDate),
    roiToDate: costToDate > 0 ? round((actualToDate - costToDate) / costToDate, 4) : null,
    costAtEnd: round(cumulativeCost[horizon - 1]),
    forecastNetAtEnd: round(forecast - cumulativeCost[horizon - 1]),
    breakEven,
    periodsUnderThreshold: under,
    checks,
  };
}

export function toWorkbook(result) {
  const { series: s, horizon, periodsReported: reported, measures } = result;
  const count = measures.length;
  // Row numbers on the Periods sheet, as a spreadsheet shows them.
  const rows = { header: 4, planned: 5, plannedTotal: 5 + count, actual: 6 + count, actualTotal: 6 + 2 * count };
  Object.assign(rows, { variance: rows.actualTotal + 1, cumulativePlanned: rows.actualTotal + 2, cumulativeActual: rows.actualTotal + 3, cumulativeVariance: rows.actualTotal + 4, realisation: rows.actualTotal + 5, runCost: rows.actualTotal + 6, cumulativeCost: rows.actualTotal + 7, cumulativeNet: rows.actualTotal + 8 });
  const bold = (value) => ({ value, style: "bold" });
  const perPeriod = (label, length, formula, values, style = "number") => [label, ...values.slice(0, length).map((value, index) => (value === null ? null : { formula: formula(columnName(index + 1)), value, style }))];
  const periods = [
    [bold(`${result.title}: value by ${result.periodLabel.toLowerCase()}${result.currency ? ` (${result.currency})` : ""}`)],
    [bold("One-off cost"), { value: result.oneOffCost, style: "number" }],
    [],
    [bold(result.periodLabel), ...s.planned.map((_, period) => bold(period + 1))],
    ...measures.map((measure) => [`Planned: ${measure.name}`, ...measure.planned.map((value) => ({ value, style: "number" }))]),
    perPeriod("Planned value", horizon, (column) => `SUM(${column}${rows.planned}:${column}${rows.plannedTotal - 1})`, s.planned),
    ...measures.map((measure) => [`Actual: ${measure.name}`, ...measure.actuals.map((value) => (value === null ? null : { value, style: "number" }))]),
    perPeriod("Actual value", reported, (column) => `SUM(${column}${rows.actual}:${column}${rows.actualTotal - 1})`, s.actual),
    perPeriod("Variance", reported, (column) => `${column}${rows.actualTotal}-${column}${rows.plannedTotal}`, s.variance),
    perPeriod("Cumulative planned", horizon, (column) => `SUM($B$${rows.plannedTotal}:${column}${rows.plannedTotal})`, s.cumulativePlanned),
    perPeriod("Cumulative actual", reported, (column) => `SUM($B$${rows.actualTotal}:${column}${rows.actualTotal})`, s.cumulativeActual),
    perPeriod("Cumulative variance", reported, (column) => `${column}${rows.cumulativeActual}-${column}${rows.cumulativePlanned}`, s.cumulativeVariance),
    perPeriod("Realisation", reported, (column) => `${column}${rows.actualTotal}/${column}${rows.plannedTotal}`, s.realisation, "percent"),
    ["Run cost", ...s.runCost.map((value) => ({ value, style: "number" }))],
    perPeriod("Cumulative cost", horizon, (column) => `$B$2+SUM($B$${rows.runCost}:${column}${rows.runCost})`, s.cumulativeCost),
    perPeriod("Cumulative net value", reported, (column) => `${column}${rows.cumulativeActual}-${column}${rows.cumulativeCost}`, s.cumulativeNet),
  ];
  const at = (row, period) => `Periods!${cellName(row - 1, period)}`;
  const windowRange = `Periods!${cellName(rows.actualTotal - 1, reported - result.runRatePeriods + 1)}:${cellName(rows.actualTotal - 1, reported)}`;
  const money = (formula, value) => ({ formula, value, style: "number" });
  const rate = (formula, value, text) => (value === null ? text : { formula, value, style: "percent" });
  const summary = [
    [bold(`${result.title}: realised value`)],
    [],
    ["Baseline date", result.baseline.date ?? "No dated baseline"],
    [`${result.periodLabel}s reported`, result.periodsReported],
    [`Horizon, in ${result.periodLabel.toLowerCase()}s`, result.horizon],
    ["Planned value to date", money(at(rows.cumulativePlanned, reported), result.plannedToDate)],
    ["Actual value to date", money(at(rows.cumulativeActual, reported), result.actualToDate)],
    ["Variance to date", money("B7-B6", result.varianceToDate)],
    ["Realisation rate", rate("B7/B6", result.realisationRate, "No planned value to date")],
    [`Run-rate, last ${result.runRatePeriods} reported`, money(`AVERAGE(${windowRange})`, result.runRate)],
    ["Forecast value at the end of the horizon", money("B7+B10*(B5-B4)", result.forecastAtEnd)],
    ["Planned value at the end of the horizon", money(at(rows.cumulativePlanned, horizon), result.plannedAtEnd)],
    ["Forecast as a share of plan", rate("B11/B12", result.forecastRealisation, "No planned value")],
    ["Cost to date", money(at(rows.cumulativeCost, reported), result.costToDate)],
    ["Net value to date", money("B7-B14", result.netValueToDate)],
    ["Return on cost to date", rate("B15/B14", result.roiToDate, "No cost given")],
    ["Cost at the end of the horizon", money(at(rows.cumulativeCost, horizon), result.costAtEnd)],
    ["Forecast net value at the end of the horizon", money("B11-B17", result.forecastNetAtEnd)],
    ["Value passes cost in", result.breakEven.period === null ? "Not inside the horizon" : `${result.periodLabel} ${result.breakEven.period} (${result.breakEven.status})`],
    ["Plan had value pass cost in", result.breakEven.plannedPeriod === null ? "Not inside the horizon" : `${result.periodLabel} ${result.breakEven.plannedPeriod}`],
    [],
    [bold("Checks")],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  return workbook([
    { name: "Summary", rows: summary, widths: [44, 22] },
    { name: "Periods", rows: periods, widths: [40, ...s.planned.map(() => 12)] },
  ]);
}

runCli(import.meta.url, "node scripts/value-tracker.mjs <input.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});
