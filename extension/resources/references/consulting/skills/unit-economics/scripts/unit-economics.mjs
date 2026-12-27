#!/usr/bin/env node
// Compute unit economics for each segment or product, and write a workbook with live formulas.
//
//   node scripts/unit-economics.mjs <input.json> [--out <file.xlsx>]
//
// Input (amounts as positive numbers; rates as fractions such as 0.03 for 3%):
//   {
//     "title": "Meal kits", "currency": "GBP",
//     "period": "month",              // the period of revenue and variable cost: "month" or "year"
//     "churnBasis": "month",          // the period of the churn rate: "month" or "year". Leave it out and a check is raised.
//     "paybackThresholdMonths": 12,   // optional; 12 is used when it is left out
//     "fixedCostsPerPeriod": 60000,   // optional; gives the break-even number of customers
//     "segments": [
//       { "name": "Families",
//         "revenuePerPeriod": 180,      // revenue from one customer in one period
//         "variableCostPerPeriod": 108, // or give "marginRate": 0.4 in its place
//         "churnRate": 0.04,            // the share of customers lost in one churn period
//         "newCustomers": 500,          // customers won in the period the acquisition spend covers
//         "acquisition": { "marketing": 60000, "salesSalaries": 25000, "onboarding": 10000, "other": 0 } }
//     ]
//   }
// Lifetime is 1 / churn, converted to the revenue period with 12 months to the year. Lifetime value is contribution margin per period x lifetime. It is not discounted.
// It prints the results as JSON. Exit code 1 means the input cannot be computed. A "blocker" check means do not present the model as sound.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { columnName, workbook } from "../../../lib/xlsx.mjs";

const round = (value, places = 2) => (value === null ? null : Math.round(value * 10 ** places) / 10 ** places);
const sum = (values) => values.reduce((total, value) => total + value, 0);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const periods = ["month", "year"];
const spendKinds = ["marketing", "salesSalaries", "onboarding", "other"];

function amount(value, name, { required = false } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new Error(`${name} is required, as a number.`);
    return 0;
  }
  if (!isNumber(value)) throw new Error(`${name} must be a number.`);
  if (value < 0) throw new Error(`${name} is negative. Give amounts as positive numbers.`);
  return value;
}

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("The input must be a JSON object.");
  if (!periods.includes(input.period)) throw new Error('period is required: "month" or "year". It is the period of revenue and variable cost.');
  const churnBasisStated = input.churnBasis !== undefined && input.churnBasis !== null;
  if (churnBasisStated && !periods.includes(input.churnBasis)) throw new Error('churnBasis must be "month" or "year".');
  const churnBasis = churnBasisStated ? input.churnBasis : input.period;
  const thresholdStated = input.paybackThresholdMonths !== undefined && input.paybackThresholdMonths !== null;
  if (thresholdStated && (!isNumber(input.paybackThresholdMonths) || input.paybackThresholdMonths <= 0)) throw new Error("paybackThresholdMonths must be a number of months above 0.");
  const threshold = thresholdStated ? input.paybackThresholdMonths : 12;
  const fixedCosts = input.fixedCostsPerPeriod === undefined || input.fixedCostsPerPeriod === null ? null : amount(input.fixedCostsPerPeriod, "fixedCostsPerPeriod");
  if (!Array.isArray(input.segments) || input.segments.length === 0) throw new Error("segments is required: a list with at least one segment or product.");

  const monthsPerPeriod = input.period === "year" ? 12 : 1;
  // Revenue periods in one churn period. A yearly churn rate on monthly revenue gives a lifetime of 12 / churn months.
  const periodsPerChurnPeriod = (churnBasis === "year" ? 12 : 1) / monthsPerPeriod;

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  if (!churnBasisStated) add("major", `The churn basis is not stated. The script read each churn rate as a share lost in one ${input.period}. A monthly rate read as a yearly rate makes lifetime 12 times too long. State churnBasis.`);

  const names = new Set();
  const raw = input.segments.map((segment, index) => {
    const label = `segments[${index}]`;
    if (!segment || typeof segment !== "object") throw new Error(`${label} must be an object.`);
    if (typeof segment.name !== "string" || !segment.name.trim()) throw new Error(`${label} needs a name.`);
    const name = segment.name.trim();
    if (names.has(name)) throw new Error(`Two segments are named "${name}". Give each segment its own name.`);
    names.add(name);
    const revenue = amount(segment.revenuePerPeriod, `${name}: revenuePerPeriod`, { required: true });
    if (revenue === 0) throw new Error(`${name}: revenuePerPeriod is 0. Give the revenue from one customer in one ${input.period}.`);
    const hasCost = segment.variableCostPerPeriod !== undefined && segment.variableCostPerPeriod !== null;
    const hasRate = segment.marginRate !== undefined && segment.marginRate !== null;
    let variableCost = 0;
    if (hasCost) variableCost = amount(segment.variableCostPerPeriod, `${name}: variableCostPerPeriod`);
    else if (hasRate) {
      if (!isNumber(segment.marginRate) || segment.marginRate > 1) throw new Error(`${name}: marginRate must be a fraction such as 0.4 for 40%.`);
      variableCost = revenue * (1 - segment.marginRate);
    }
    const marginGiven = hasCost || hasRate;
    const churn = segment.churnRate;
    if (!isNumber(churn)) throw new Error(`${name}: churnRate is required, as a fraction such as 0.03.`);
    if (churn > 1) throw new Error(`${name}: churnRate ${churn} reads as ${churn * 100}%. Give a fraction such as 0.03 for 3%.`);
    if (churn <= 0) throw new Error(`${name}: churnRate must be above 0. With no churn the lifetime has no end and lifetime value cannot be computed.`);
    const newCustomers = segment.newCustomers;
    if (!isNumber(newCustomers) || newCustomers <= 0) throw new Error(`${name}: newCustomers must be a number above 0. It is the number of customers the acquisition spend won.`);
    const spendInput = segment.acquisition ?? {};
    if (typeof spendInput !== "object" || Array.isArray(spendInput)) throw new Error(`${name}: acquisition must be an object with marketing, salesSalaries, onboarding and other.`);
    const spend = Object.fromEntries(spendKinds.map((kind) => [kind, amount(spendInput[kind], `${name}: acquisition.${kind}`)]));
    const totalSpend = sum(Object.values(spend));
    if (totalSpend === 0) throw new Error(`${name}: no acquisition spend is given, so there is no acquisition cost to compare. Give acquisition.marketing, salesSalaries and onboarding.`);

    const contribution = revenue - variableCost;
    const lifetime = periodsPerChurnPeriod / churn;
    const cac = totalSpend / newCustomers;
    const ltv = contribution * lifetime;
    const monthlyContribution = contribution / monthsPerPeriod;
    return { name, revenue, variableCost, marginGiven, contribution, marginRate: contribution / revenue, churn, lifetime, newCustomers, spend, totalSpend, cac, ltv, ltvToCac: ltv / cac, paybackMonths: contribution > 0 ? cac / monthlyContribution : null };
  });

  const customers = sum(raw.map((segment) => segment.newCustomers));
  const weighted = (field) => sum(raw.map((segment) => segment[field] * segment.newCustomers)) / customers;
  const blendedRaw = { revenue: weighted("revenue"), contribution: weighted("contribution"), cac: sum(raw.map((segment) => segment.totalSpend)) / customers, ltv: weighted("ltv") };
  blendedRaw.ltvToCac = blendedRaw.ltv / blendedRaw.cac;
  blendedRaw.paybackMonths = blendedRaw.contribution > 0 ? blendedRaw.cac / (blendedRaw.contribution / monthsPerPeriod) : null;

  for (const segment of raw) {
    const ratio = round(segment.ltvToCac);
    if (!segment.marginGiven) add("blocker", `${segment.name}: no variable cost or margin rate is given, so lifetime value is built on revenue. Revenue is not what the customer leaves behind. Give variableCostPerPeriod or marginRate.`);
    if (segment.contribution <= 0) add("blocker", `${segment.name}: the contribution margin is ${round(segment.contribution)} a ${input.period}. Each customer loses money before any acquisition cost. Report this as the main finding.`);
    else if (ratio < 1) add("blocker", `${segment.name}: LTV to CAC is ${ratio}. Each customer returns less than the cost to win them. Report this as the main finding, and do not present the segment as one that makes money.`);
    else if (ratio < 3) add("major", `${segment.name}: LTV to CAC is ${ratio}, under 3. The margin over the acquisition cost is thin. Say what would lift it.`);
    const missing = ["salesSalaries", "onboarding"].filter((kind) => segment.spend[kind] === 0);
    if (missing.length) add("major", `${segment.name}: the acquisition cost has no ${missing.map((kind) => (kind === "salesSalaries" ? "sales salaries" : "onboarding cost")).join(" and no ")}. A cost that leaves these out is too low. Add them, or state that they are zero and why.`);
    if (segment.paybackMonths !== null && round(segment.paybackMonths, 1) > threshold) add("major", `${segment.name}: the acquisition cost is paid back in ${round(segment.paybackMonths, 1)} months, over the threshold of ${threshold}${thresholdStated ? "" : " (the default; none was stated)"}. The business must fund that gap for each new customer.`);
  }
  const losing = raw.filter((segment) => round(segment.ltvToCac) < 1);
  if (raw.length > 1 && losing.length && round(blendedRaw.ltvToCac) >= 1) add("major", `The blended LTV to CAC is ${round(blendedRaw.ltvToCac)}, but ${losing.map((segment) => segment.name).join(" and ")} ${losing.length === 1 ? "is" : "are"} under 1. Do not report the blended figure alone: it hides a segment that loses money.`);
  if (raw.length === 1) add("minor", "One segment is given. A single blended figure can hide a segment or product that loses money. Split by segment, product or channel when the data allows.");

  const breakEvenCustomers = fixedCosts === null ? null : blendedRaw.contribution > 0 ? fixedCosts / blendedRaw.contribution : null;

  return {
    title: input.title ?? "Unit economics",
    currency: input.currency ?? "",
    period: input.period,
    churnBasis,
    churnBasisStated,
    monthsPerPeriod,
    periodsPerChurnPeriod,
    paybackThresholdMonths: threshold,
    paybackThresholdStated: thresholdStated,
    fixedCostsPerPeriod: fixedCosts,
    segments: raw.map((segment) => ({
      name: segment.name,
      revenuePerPeriod: round(segment.revenue),
      variableCostPerPeriod: round(segment.variableCost),
      marginGiven: segment.marginGiven,
      contributionPerPeriod: round(segment.contribution),
      marginRate: round(segment.marginRate, 4),
      churnRate: segment.churn,
      lifetimePeriods: round(segment.lifetime),
      newCustomers: segment.newCustomers,
      acquisition: segment.spend,
      acquisitionSpend: round(segment.totalSpend),
      cac: round(segment.cac),
      ltv: round(segment.ltv),
      ltvToCac: round(segment.ltvToCac),
      paybackMonths: round(segment.paybackMonths, 1),
    })),
    // Weighted by new customers. Use it only beside the segment figures.
    blended: {
      newCustomers: customers,
      revenuePerPeriod: round(blendedRaw.revenue),
      contributionPerPeriod: round(blendedRaw.contribution),
      marginRate: round(blendedRaw.contribution / blendedRaw.revenue, 4),
      cac: round(blendedRaw.cac),
      ltv: round(blendedRaw.ltv),
      ltvToCac: round(blendedRaw.ltvToCac),
      paybackMonths: round(blendedRaw.paybackMonths, 1),
    },
    // Customers needed for contribution to cover fixed costs, at the mix of new customers.
    breakEvenCustomers: breakEvenCustomers === null ? null : Math.ceil(round(breakEvenCustomers, 6)),
    checks,
  };
}

export function toWorkbook(result) {
  const first = 7; // zero-based row of the first segment
  const count = result.segments.length;
  const last = first + count - 1;
  const blendedRow = last + 1;
  const column = (index, from = first, to = last) => `${columnName(index)}${from + 1}:${columnName(index)}${to + 1}`;
  const money = (value) => ({ value, style: "decimal" });
  const header = ["Segment", `Revenue per ${result.period}`, `Variable cost per ${result.period}`, "Contribution margin", "Margin rate", `Churn per ${result.churnBasis}`, `Lifetime (${result.period}s)`, "Marketing", "Sales salaries", "Onboarding", "Other", "New customers", "CAC", "LTV on margin", "LTV to CAC", "CAC payback (months)"];
  const segmentRow = (segment, index) => {
    const r = first + index + 1;
    return [
      segment.name,
      money(segment.revenuePerPeriod),
      money(segment.variableCostPerPeriod),
      { formula: `B${r}-C${r}`, value: segment.contributionPerPeriod, style: "decimal" },
      { formula: `D${r}/B${r}`, value: segment.marginRate, style: "percent" },
      { value: segment.churnRate, style: "percent" },
      { formula: `$B$4/F${r}`, value: segment.lifetimePeriods, style: "decimal" },
      money(segment.acquisition.marketing),
      money(segment.acquisition.salesSalaries),
      money(segment.acquisition.onboarding),
      money(segment.acquisition.other),
      { value: segment.newCustomers, style: "number" },
      { formula: `SUM(H${r}:K${r})/L${r}`, value: segment.cac, style: "decimal" },
      { formula: `D${r}*G${r}`, value: segment.ltv, style: "decimal" },
      { formula: `N${r}/M${r}`, value: segment.ltvToCac, style: "decimal" },
      // Text cannot carry a cached value, so a payback that never comes is written as text.
      segment.paybackMonths === null ? "Never" : { formula: `M${r}/(D${r}/$B$3)`, value: segment.paybackMonths, style: "decimal" },
    ];
  };
  const b = blendedRow + 1;
  const customers = `SUM(${column(11)})`;
  const blended = [
    { value: "Blended, by new customers", style: "bold" },
    { formula: `SUMPRODUCT(${column(1)},${column(11)})/${customers}`, value: result.blended.revenuePerPeriod, style: "decimal" },
    null,
    { formula: `SUMPRODUCT(${column(3)},${column(11)})/${customers}`, value: result.blended.contributionPerPeriod, style: "decimal" },
    { formula: `D${b}/B${b}`, value: result.blended.marginRate, style: "percent" },
    null,
    null,
    null,
    null,
    null,
    null,
    { formula: customers, value: result.blended.newCustomers, style: "number" },
    { formula: `SUM(${columnName(7)}${first + 1}:${columnName(10)}${last + 1})/L${b}`, value: result.blended.cac, style: "decimal" },
    { formula: `SUMPRODUCT(${column(13)},${column(11)})/L${b}`, value: result.blended.ltv, style: "decimal" },
    { formula: `N${b}/M${b}`, value: result.blended.ltvToCac, style: "decimal" },
    result.blended.paybackMonths === null ? "Never" : { formula: `M${b}/(D${b}/$B$3)`, value: result.blended.paybackMonths, style: "decimal" },
  ];
  const rows = [
    [{ value: `${result.title}: unit economics${result.currency ? ` (${result.currency})` : ""}`, style: "bold" }],
    ["Revenue period", result.period],
    ["Months in one revenue period", result.monthsPerPeriod],
    [`Revenue periods in one churn period (churn is per ${result.churnBasis}${result.churnBasisStated ? "" : ", not stated"})`, result.periodsPerChurnPeriod],
    [`Payback threshold (months${result.paybackThresholdStated ? "" : ", default"})`, result.paybackThresholdMonths],
    [],
    header.map((value) => ({ value, style: "bold" })),
    ...result.segments.map(segmentRow),
    blended,
    [],
    ...(result.fixedCostsPerPeriod === null
      ? []
      : [
          [`Fixed costs per ${result.period}`, money(result.fixedCostsPerPeriod)],
          ["Break-even customers, at the mix of new customers", result.breakEvenCustomers === null ? "None: contribution is not positive" : { formula: `ROUNDUP(ROUND(B${blendedRow + 3}/D${b},6),0)`, value: result.breakEvenCustomers, style: "number" }],
        ]),
  ];
  const checks = [
    [{ value: "Checks", style: "bold" }],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  return workbook([
    { name: "Unit economics", rows, widths: [44, 16, 18, 18, 12, 14, 16, 14, 14, 14, 12, 14, 12, 14, 12, 18] },
    { name: "Checks", rows: checks, widths: [120] },
  ]);
}

runCli(import.meta.url, "node scripts/unit-economics.mjs <input.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});
