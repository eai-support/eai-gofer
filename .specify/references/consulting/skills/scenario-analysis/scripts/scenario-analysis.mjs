#!/usr/bin/env node
// Compute one model under each named scenario, the spread between scenarios, and the probability-weighted value, and write a workbook.
//
//   node scripts/scenario-analysis.mjs <input.json> [--out <file.xlsx>]
//
// Input:
//   {
//     "title": "Regional expansion", "output": "Annual profit", "unit": "AUD thousand",
//     "formula": "units * (price - unitCost) - fixedCosts",
//     "base": "Steady market",
//     "threshold": 0,
//     "scenarios": [
//       { "name": "Price war",     "narrative": "A rival cuts prices and volume holds.", "probability": 0.25,
//         "values": { "units": 1150, "price": 8.4, "unitCost": 6.2, "fixedCosts": 2600 } },
//       { "name": "Steady market", "narrative": "Demand and prices follow the last three years.", "probability": 0.5,
//         "values": { "units": 1200, "price": 9.5, "unitCost": 6.2, "fixedCosts": 2600 } },
//       { "name": "Demand surge",  "narrative": "A rival leaves; volume and costs rise.", "probability": 0.25,
//         "values": { "units": 1400, "price": 9.7, "unitCost": 6.4, "fixedCosts": 2750 } }
//     ]
//   }
// "formula" is the model. It may use numbers, driver names, + - * / and parentheses, and nothing more. It is parsed, never run as code.
// Every scenario gives a value for every driver in the formula. "base" names the base scenario.
// "probability" is optional: give it for every scenario or for none. "threshold" is optional: the output value below which the plan fails.
// It prints the results as JSON. Exit code 1 means the input cannot be computed. A "blocker" check means do not present the analysis.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { evaluate, namesIn, parseFormula, toSheetFormula } from "../../../lib/formula.mjs";
import { columnName, workbook } from "../../../lib/xlsx.mjs";

// Adding 0 turns a negative zero into zero.
const round = (value, places = 2) => (value === null ? null : Math.round(value * 10 ** places) / 10 ** places + 0);
const sum = (values) => values.reduce((total, value) => total + value, 0);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const list = (items) => items.join(", ");


export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("The input must be a JSON object.");
  const tree = parseFormula(input.formula);
  const drivers = [...namesIn(tree)];
  if (!drivers.length) throw new Error("The formula names no driver. Write it over driver names, such as units * price.");
  if (!Array.isArray(input.scenarios) || input.scenarios.length < 2) throw new Error("scenarios is required: a list of at least two, each with a name and values. A spread needs two.");
  const names = new Set();
  const scenarios = input.scenarios.map((raw, index) => {
    if (!raw || typeof raw !== "object" || typeof raw.name !== "string" || !raw.name.trim()) throw new Error(`Scenario ${index + 1} needs a name.`);
    const name = raw.name.trim();
    if (names.has(name)) throw new Error(`Two scenarios are named "${name}". Give each scenario its own name.`);
    names.add(name);
    if (!raw.values || typeof raw.values !== "object" || Array.isArray(raw.values)) throw new Error(`Scenario "${name}" needs "values": one number for each driver.`);
    const missing = drivers.filter((driver) => !isNumber(raw.values[driver]));
    if (missing.length) throw new Error(`Scenario "${name}" has no number for: ${list(missing)}. Every scenario sets every driver.`);
    const extra = Object.keys(raw.values).filter((key) => !drivers.includes(key));
    if (extra.length) throw new Error(`Scenario "${name}" sets ${list(extra)}, which is not in the formula. Remove it, or correct the formula.`);
    const hasProbability = raw.probability !== undefined && raw.probability !== null;
    if (hasProbability && (!isNumber(raw.probability) || raw.probability < 0 || raw.probability > 1)) throw new Error(`Scenario "${name}" has probability ${raw.probability}. Give a fraction from 0 to 1, such as 0.25.`);
    const outcome = evaluate(tree, new Map(drivers.map((driver) => [driver, raw.values[driver]])));
    if (!Number.isFinite(outcome)) throw new Error(`The formula has no value in scenario "${name}". It divides by zero there.`);
    return { name, narrative: typeof raw.narrative === "string" && raw.narrative.trim() ? raw.narrative.trim() : null, probability: hasProbability ? raw.probability : null, values: Object.fromEntries(drivers.map((driver) => [driver, raw.values[driver]])), outcome };
  });
  const withProbability = scenarios.filter((scenario) => scenario.probability !== null).length;
  if (withProbability && withProbability < scenarios.length) throw new Error("Some scenarios have a probability and some do not. Give one for every scenario, or for none.");
  if (input.base !== undefined && input.base !== null && !names.has(input.base)) throw new Error(`base names "${input.base}", which is not a scenario. The scenarios are: ${list([...names])}.`);
  if (input.threshold !== undefined && input.threshold !== null && !isNumber(input.threshold)) throw new Error("threshold must be a number: the output value below which the plan fails.");
  const threshold = input.threshold ?? null;
  const base = scenarios.find((scenario) => scenario.name === input.base) ?? null;

  const outcomes = scenarios.map((scenario) => scenario.outcome);
  const best = scenarios.reduce((a, b) => (b.outcome > a.outcome ? b : a));
  const worst = scenarios.reduce((a, b) => (b.outcome < a.outcome ? b : a));
  const spread = best.outcome - worst.outcome;
  const probabilityTotal = withProbability ? sum(scenarios.map((scenario) => scenario.probability)) : null;
  const sumsToOne = probabilityTotal !== null && Math.abs(probabilityTotal - 1) <= 0.001;
  const expected = sumsToOne ? sum(scenarios.map((scenario) => scenario.probability * scenario.outcome)) : null;
  const differing = (a, b) => drivers.filter((driver) => a.values[driver] !== b.values[driver]);

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  if (probabilityTotal !== null && !sumsToOne) add("blocker", `The probabilities sum to ${round(probabilityTotal, 4)}, not 1. No weighted value is given. Correct them so that the scenarios cover every outcome once.`);
  if (scenarios.length < 3) add("major", `There are ${scenarios.length} scenarios. Two give a contrast and no middle. Use three to five.`);
  if (scenarios.length > 5) add("major", `There are ${scenarios.length} scenarios. A reader cannot hold more than five. Merge the ones that lead to the same decision.`);
  const single = [];
  const equal = [];
  for (let a = 0; a < scenarios.length; a += 1) {
    for (let b = a + 1; b < scenarios.length; b += 1) {
      const changed = differing(scenarios[a], scenarios[b]);
      if (changed.length === 1) single.push({ scenarios: [scenarios[a].name, scenarios[b].name], driver: changed[0] });
      if (changed.length === 0) equal.push(`"${scenarios[a].name}" and "${scenarios[b].name}"`);
    }
  }
  if (equal.length) add("major", `These scenarios set every driver the same: ${list(equal)}. Remove one, or say what differs.`);
  if (single.length && drivers.length > 1) add("major", `These scenarios differ on one driver only: ${list(single.map((pair) => `"${pair.scenarios[0]}" and "${pair.scenarios[1]}" (${pair.driver})`))}. That is a sensitivity, not a scenario. Set the other drivers that would move in that future, or use sensitivity-analysis.`);
  if (!base) add("minor", 'No base scenario is named. Name it with "base", so the reader knows which future the plan assumes.');
  if (base && scenarios.length >= 3 && base === best) add("major", `The base scenario "${base.name}" is the best case. Every other scenario is worse, so the plan assumes the best. Add a scenario that is better than the base, or rename the base.`);
  if (base && scenarios.length >= 3 && base === worst) add("major", `The base scenario "${base.name}" is the worst case. Every other scenario is better. Add a scenario that is worse than the base, or rename the base.`);
  const failing = threshold === null ? [] : scenarios.filter((scenario) => scenario.outcome < threshold).map((scenario) => scenario.name);
  if (failing.length) add("major", `The output is below ${threshold} in ${failing.length} of ${scenarios.length} scenarios: ${list(failing)}. Say what the plan does in each, and name the early signal for it.`);
  if (expected !== null && base && base.outcome !== 0 && Math.abs(expected - base.outcome) / Math.abs(base.outcome) > 0.1) add("minor", `The weighted value ${round(expected)} is ${expected < base.outcome ? "below" : "above"} the base ${round(base.outcome)} by more than 10%. The scenarios lean one way. Show the weighted value beside the base.`);
  const untold = scenarios.filter((scenario) => !scenario.narrative).map((scenario) => scenario.name);
  if (untold.length) add("minor", `No narrative for: ${list(untold)}. Say in one or two sentences what happens in each future and why the drivers move together.`);

  // Rank from the best outcome. Equal outcomes share a rank, as in a spreadsheet.
  const rank = (scenario) => 1 + outcomes.filter((value) => value > scenario.outcome).length;
  return {
    title: input.title ?? "Scenario analysis",
    output: input.output ?? "Output",
    unit: input.unit ?? "",
    formula: input.formula.trim(),
    drivers,
    base: base?.name ?? null,
    threshold,
    scenarios: scenarios.map((scenario) => ({ name: scenario.name, narrative: scenario.narrative, probability: scenario.probability, values: scenario.values, outcome: round(scenario.outcome), rank: rank(scenario), versusBase: base ? round(scenario.outcome - base.outcome) : null, driversChangedFromBase: base && scenario !== base ? differing(scenario, base) : null })),
    best: { name: best.name, outcome: round(best.outcome) },
    worst: { name: worst.name, outcome: round(worst.outcome) },
    spread: round(spread),
    // The spread as a share of the base outcome, when a base is named and is not zero.
    spreadShareOfBase: base && base.outcome !== 0 ? round(spread / Math.abs(base.outcome), 4) : null,
    probabilityTotal: round(probabilityTotal, 4),
    weightedValue: round(expected),
    belowThreshold: failing,
    singleDriverPairs: drivers.length > 1 ? single : [],
    checks,
  };
}

export function toWorkbook(result) {
  const tree = parseFormula(result.formula);
  const head = (text) => [{ value: text, style: "bold" }];
  const count = result.scenarios.length;
  const col = (index) => columnName(1 + index); // scenario columns start at B
  const last = col(count - 1);
  // Scenarios sheet: drivers from row 5, one column for each scenario.
  const driverRow = new Map(result.drivers.map((driver, index) => [driver, 5 + index]));
  const probabilityRow = 5 + result.drivers.length;
  const outcomeRow = probabilityRow + 1;
  const hasProbability = result.probabilityTotal !== null;
  const sheet = [
    head(`${result.title}: scenarios${result.unit ? ` (${result.unit})` : ""}`),
    [`${result.output} = ${result.formula}`],
    [],
    [{ value: "Driver", style: "bold" }, ...result.scenarios.map((scenario) => ({ value: scenario.name === result.base ? `${scenario.name} (base)` : scenario.name, style: "bold" }))],
    ...result.drivers.map((driver) => [driver, ...result.scenarios.map((scenario) => ({ value: scenario.values[driver], style: "decimal" }))]),
    ["Probability", ...result.scenarios.map((scenario) => (scenario.probability === null ? null : { value: scenario.probability, style: "percent" }))],
    [{ value: result.output, style: "bold" }, ...result.scenarios.map((scenario, index) => ({ formula: toSheetFormula(tree, (name) => `${col(index)}${driverRow.get(name)}`), value: scenario.outcome, style: "decimal" }))],
    ["Rank", ...result.scenarios.map((scenario, index) => ({ formula: `RANK(${col(index)}${outcomeRow},$B$${outcomeRow}:$${last}$${outcomeRow})`, value: scenario.rank }))],
    [],
    head("Narratives"),
    ...result.scenarios.map((scenario) => [scenario.name, scenario.narrative ?? "No narrative given"]),
  ];
  const outcomeRange = `Scenarios!B${outcomeRow}:${last}${outcomeRow}`;
  const probabilityRange = `Scenarios!B${probabilityRow}:${last}${probabilityRow}`;
  const summary = [
    head(`${result.title}: summary${result.unit ? ` (${result.unit})` : ""}`),
    [],
    [{ value: "Scenario", style: "bold" }, { value: result.output, style: "bold" }, { value: "Probability", style: "bold" }, { value: "Against the base", style: "bold" }],
    ...result.scenarios.map((scenario, index) => [
      scenario.name === result.base ? `${scenario.name} (base)` : scenario.name,
      { formula: `Scenarios!${col(index)}${outcomeRow}`, value: scenario.outcome, style: "decimal" },
      scenario.probability === null ? null : { formula: `Scenarios!${col(index)}${probabilityRow}`, value: scenario.probability, style: "percent" },
      scenario.versusBase === null ? null : { formula: `B${4 + index}-B${4 + result.scenarios.findIndex((item) => item.name === result.base)}`, value: scenario.versusBase, style: "decimal" },
    ]),
    [],
    ["Best outcome", { formula: `MAX(${outcomeRange})`, value: result.best.outcome, style: "decimal" }, result.best.name],
    ["Worst outcome", { formula: `MIN(${outcomeRange})`, value: result.worst.outcome, style: "decimal" }, result.worst.name],
    ["Spread", { formula: `MAX(${outcomeRange})-MIN(${outcomeRange})`, value: result.spread, style: "decimal" }],
    ["Sum of probabilities", hasProbability ? { formula: `SUM(${probabilityRange})`, value: result.probabilityTotal, style: "percent" } : "Not given"],
    ["Probability-weighted value", result.weightedValue === null ? (hasProbability ? "Not given: the probabilities do not sum to 1" : "Not given") : { formula: `SUMPRODUCT(${probabilityRange},${outcomeRange})`, value: result.weightedValue, style: "decimal" }],
    [],
    head("Checks"),
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  return workbook([
    { name: "Summary", rows: summary, widths: [34, 18, 16, 18] },
    { name: "Scenarios", rows: sheet, widths: [26, ...new Array(count).fill(20)] },
  ]);
}

runCli(import.meta.url, "node scripts/scenario-analysis.mjs <input.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});

export { evaluate, namesIn, parseFormula };
