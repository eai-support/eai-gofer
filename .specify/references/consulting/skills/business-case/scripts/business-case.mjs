#!/usr/bin/env node
// Compute an investment case from cash flows and write a workbook with live formulas.
//
//   node scripts/business-case.mjs <input.json> [--out <file.xlsx>]
//
// Input (amounts as positive numbers, one entry per period, period 0 first):
//   {
//     "title": "Warehouse automation", "currency": "AUD", "periodLabel": "Year",
//     "discountRate": 0.10, "hurdleRate": 0.12,
//     "project": { "costs": [900, 120, 120, 120], "benefits": [0, 380, 520, 560] },
//     "baseCase": { "costs": [0, 40, 40, 40], "benefits": [0, 0, 0, 0] }
//   }
// It prints the results as JSON. Exit code 1 means the input cannot be computed. A "blocker" check means do not present the case.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { cellName, columnName, workbook } from "../../../lib/xlsx.mjs";

const round = (value, places = 2) => (value === null ? null : Math.round(value * 10 ** places) / 10 ** places);
const sum = (values) => values.reduce((total, value) => total + value, 0);

export function npv(rate, flows) {
  return flows.reduce((total, flow, period) => total + flow / (1 + rate) ** period, 0);
}

// IRR by bisection. It is defined here only when the flows change sign exactly once.
export function irr(flows) {
  const signs = flows.filter((flow) => flow !== 0).map((flow) => Math.sign(flow));
  const changes = signs.filter((sign, index) => index > 0 && sign !== signs[index - 1]).length;
  if (changes !== 1) return { value: null, signChanges: changes };
  let low = -0.99;
  let high = 10;
  if (npv(low, flows) * npv(high, flows) > 0) return { value: null, signChanges: changes };
  for (let step = 0; step < 200; step += 1) {
    const middle = (low + high) / 2;
    if (npv(low, flows) * npv(middle, flows) <= 0) high = middle;
    else low = middle;
  }
  return { value: (low + high) / 2, signChanges: changes };
}

// The period, with a fraction, in which the running total first reaches zero.
export function payback(flows) {
  let running = 0;
  for (let period = 0; period < flows.length; period += 1) {
    const before = running;
    running += flows[period];
    if (running >= 0 && period > 0 && before < 0) return period - 1 + -before / flows[period];
    if (running >= 0 && period === 0 && flows.some((flow) => flow < 0) === false) return 0;
  }
  return null;
}

function series(input, name, length) {
  const values = input ?? new Array(length).fill(0);
  if (!Array.isArray(values) || values.some((value) => typeof value !== "number" || !Number.isFinite(value))) throw new Error(`${name} must be a list of numbers.`);
  if (values.length !== length) throw new Error(`${name} has ${values.length} periods. Every series needs ${length}.`);
  return values;
}

export function compute(input) {
  if (!input || typeof input !== "object") throw new Error("The input must be a JSON object.");
  const rate = input.discountRate;
  if (typeof rate !== "number" || !Number.isFinite(rate)) throw new Error("discountRate is required, as a fraction such as 0.10.");
  if (rate >= 1) throw new Error(`discountRate ${rate} reads as ${rate * 100}%. Give a fraction such as 0.10 for 10%.`);
  if (rate < 0) throw new Error("discountRate cannot be negative.");
  const length = input.project?.costs?.length;
  if (!length || length < 2) throw new Error("project.costs needs at least two periods, with period 0 first.");
  const projectCosts = series(input.project.costs, "project.costs", length);
  const projectBenefits = series(input.project.benefits, "project.benefits", length);
  const hasBase = Boolean(input.baseCase);
  const baseCosts = series(input.baseCase?.costs, "baseCase.costs", length);
  const baseBenefits = series(input.baseCase?.benefits, "baseCase.benefits", length);
  for (const [name, values] of [["project.costs", projectCosts], ["project.benefits", projectBenefits], ["baseCase.costs", baseCosts], ["baseCase.benefits", baseBenefits]]) {
    if (values.some((value) => value < 0)) throw new Error(`${name} has a negative amount. Give costs and benefits as positive numbers.`);
  }

  const incrementalCosts = projectCosts.map((value, period) => value - baseCosts[period]);
  const incrementalBenefits = projectBenefits.map((value, period) => value - baseBenefits[period]);
  const net = incrementalBenefits.map((value, period) => value - incrementalCosts[period]);
  const factors = net.map((_, period) => 1 / (1 + rate) ** period);
  const present = net.map((value, period) => value * factors[period]);
  const cumulative = net.map((_, period) => sum(net.slice(0, period + 1)));
  const value = sum(present);
  const rateOfReturn = irr(net);
  const pvBenefits = sum(incrementalBenefits.map((item, period) => item * factors[period]));
  const pvCosts = sum(incrementalCosts.map((item, period) => item * factors[period]));
  const discounted = payback(present);
  const simple = payback(net);

  // How far the case can slip before it stops paying.
  const scenario = (benefitFactor, costFactor, delay) => {
    const benefits = incrementalBenefits.map((_, period) => (period - delay >= 0 ? incrementalBenefits[period - delay] : 0) * benefitFactor);
    return npv(rate, benefits.map((item, period) => item - incrementalCosts[period] * costFactor));
  };
  const sensitivity = [
    { case: "Benefits 20% lower", npv: scenario(0.8, 1, 0) },
    { case: "Costs 20% higher", npv: scenario(1, 1.2, 0) },
    { case: "Benefits one period late", npv: scenario(1, 1, 1) },
    { case: "All three together", npv: scenario(0.8, 1.2, 1) },
  ];
  const breakEvenBenefitShare = pvBenefits > 0 ? pvCosts / pvBenefits : null;

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  if (!hasBase) add("blocker", "No base case was given. The benefits are not shown as incremental. Add the costs and benefits of not investing, even if they are zero by decision.");
  if (rateOfReturn.signChanges > 1) add("major", `The net cash flows change sign ${rateOfReturn.signChanges} times, so there is no single IRR. Report NPV and leave IRR out.`);
  if (rateOfReturn.signChanges === 0) add("major", "The net cash flows never change sign, so IRR and payback do not exist.");
  if (simple === null && rateOfReturn.signChanges > 0) add("major", "The investment is not paid back inside the horizon.");
  const lastShare = sum(incrementalBenefits) > 0 ? incrementalBenefits[length - 1] / sum(incrementalBenefits) : 0;
  if (length > 3 && lastShare > 0.5) add("major", `The last period holds ${Math.round(lastShare * 100)}% of all benefits. State why the benefit arrives so late, or lengthen the ramp-up.`);
  if (incrementalBenefits[0] > 0 && incrementalCosts[0] > 0) add("minor", "Benefits start in the same period as the first spend. Check the ramp-up.");
  if (typeof input.hurdleRate === "number" && rateOfReturn.value !== null && value > 0 && rateOfReturn.value < input.hurdleRate) add("major", "NPV is positive at the discount rate, but IRR is below the hurdle rate. Say which test the organisation uses to decide.");
  if (value > 0 && sensitivity[0].npv < 0) add("major", "The case fails if benefits come in 20% lower. Treat the benefit estimate as the main risk.");
  if (value > 0 && sensitivity[2].npv < 0) add("major", "The case fails if benefits arrive one period late. Treat the delivery date as a main risk and name its owner.");
  if (incrementalCosts.every((item, period) => period === 0 || item === 0)) add("minor", "No ongoing cost after period 0. Check for run costs such as licences, support and people.");

  return {
    title: input.title ?? "Business case",
    currency: input.currency ?? "",
    periodLabel: input.periodLabel ?? "Period",
    discountRate: rate,
    hurdleRate: typeof input.hurdleRate === "number" ? input.hurdleRate : null,
    periods: length,
    hasBase,
    series: { projectCosts, projectBenefits, baseCosts, baseBenefits, incrementalCosts, incrementalBenefits, net, cumulative, discountFactor: factors.map((item) => round(item, 6)), presentValue: present.map((item) => round(item)) },
    npv: round(value),
    irr: round(rateOfReturn.value, 4),
    paybackPeriods: round(simple),
    discountedPaybackPeriods: round(discounted),
    presentValueOfBenefits: round(pvBenefits),
    presentValueOfCosts: round(pvCosts),
    benefitCostRatio: pvCosts > 0 ? round(pvBenefits / pvCosts) : null,
    // The share of forecast benefits that must arrive for NPV to be zero.
    breakEvenBenefitShare: round(breakEvenBenefitShare, 4),
    sensitivity: sensitivity.map((item) => ({ case: item.case, npv: round(item.npv) })),
    decision: value > 0 ? "NPV is positive at the discount rate." : "NPV is not positive at the discount rate.",
    checks,
  };
}

export function toWorkbook(result) {
  const { series: s, periods } = result;
  const first = 1;
  const last = periods;
  const range = (row) => `${cellName(row, first)}:${cellName(row, last)}`;
  const line = (label, values, style = "number") => [label, ...values.map((value) => ({ value, style }))];
  const perPeriod = (label, formula, values, style = "number") => [label, ...values.map((value, index) => ({ formula: formula(columnName(first + index), index), value, style }))];
  const flows = [
    [{ value: `${result.title}: cash flows${result.currency ? ` (${result.currency})` : ""}`, style: "bold" }],
    [{ value: "Discount rate", style: "bold" }, { value: result.discountRate, style: "percent" }],
    [],
    [{ value: result.periodLabel, style: "bold" }, ...s.net.map((_, period) => ({ value: period, style: "bold" }))],
    line("Project costs", s.projectCosts),
    line("Project benefits", s.projectBenefits),
    line("Base case costs", s.baseCosts),
    line("Base case benefits", s.baseBenefits),
    perPeriod("Incremental costs", (column) => `${column}5-${column}7`, s.incrementalCosts),
    perPeriod("Incremental benefits", (column) => `${column}6-${column}8`, s.incrementalBenefits),
    perPeriod("Net cash flow", (column) => `${column}10-${column}9`, s.net),
    perPeriod("Cumulative net", (column) => `SUM($B$11:${column}11)`, s.cumulative),
    perPeriod("Discount factor", (column) => `1/(1+$B$2)^${column}4`, s.discountFactor, "decimal"),
    perPeriod("Present value", (column) => `${column}11*${column}13`, s.presentValue),
  ];
  const summary = [
    [{ value: `${result.title}: summary`, style: "bold" }],
    [],
    ["NPV", { formula: `SUM('Cash flows'!${range(13)})`, value: result.npv, style: "number" }],
    ["IRR", result.irr === null ? "No single IRR" : { formula: `IRR('Cash flows'!${range(10)})`, value: result.irr, style: "percent" }],
    ["Hurdle rate", result.hurdleRate === null ? "Not given" : { value: result.hurdleRate, style: "percent" }],
    ["Payback (periods)", result.paybackPeriods === null ? "Not inside the horizon" : { value: result.paybackPeriods, style: "decimal" }],
    ["Discounted payback (periods)", result.discountedPaybackPeriods === null ? "Not inside the horizon" : { value: result.discountedPaybackPeriods, style: "decimal" }],
    ["Benefit to cost ratio (present value)", result.benefitCostRatio === null ? "No cost" : { value: result.benefitCostRatio, style: "decimal" }],
    ["Share of benefits needed to break even", result.breakEvenBenefitShare === null ? "No benefit" : { value: result.breakEvenBenefitShare, style: "percent" }],
    [],
    [{ value: "Sensitivity", style: "bold" }, { value: "NPV", style: "bold" }],
    ...result.sensitivity.map((item) => [item.case, { value: item.npv, style: "number" }]),
    [],
    [{ value: "Checks", style: "bold" }],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  return workbook([
    { name: "Summary", rows: summary, widths: [42, 18] },
    { name: "Cash flows", rows: flows, widths: [24, ...s.net.map(() => 14)] },
  ]);
}

runCli(import.meta.url, "node scripts/business-case.mjs <input.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});
