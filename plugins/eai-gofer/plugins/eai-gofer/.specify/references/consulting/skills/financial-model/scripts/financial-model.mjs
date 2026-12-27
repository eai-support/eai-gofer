#!/usr/bin/env node
// Build a driver-based model: a linked income statement, cash flow and balance sheet by period, in a workbook with live formulas.
//
//   node scripts/financial-model.mjs <input.json> [--out <file.xlsx>]
//
// Input:
//   {
//     "title": "Coffee roastery", "currency": "AUD thousand", "periodLabel": "Year", "periods": 3,
//     "daysInPeriod": 365,
//     "drivers": {
//       "units":          { "value": [100, 120, 140], "unit": "tonnes", "source": "Signed supply contracts" },
//       "price":          { "value": 20, "unit": "per tonne", "source": "2026 price list" },
//       "unitCost":       { "value": 11, "assumption": true },
//       "fixedCosts":     { "value": [600, 630, 660], "source": "2026 budget" },
//       "capex":          { "value": [300, 0, 100], "source": "Supplier quote" },
//       "usefulLife":     { "value": 5, "unit": "periods", "source": "Accounting policy" },
//       "receivableDays": { "value": 45, "source": "2025 ledger" },
//       "inventoryDays":  { "value": 30, "assumption": true },
//       "payableDays":    { "value": 30, "source": "Supplier terms" },
//       "taxRate":        { "value": 0.25, "source": "Company tax rate" }
//     },
//     "opening": { "cash": 400, "receivables": 0, "inventory": 0, "fixedAssets": 0, "payables": 0, "shareCapital": 400, "retainedEarnings": 0 },
//     "plausible": { "revenueGrowth": [-0.1, 0.3], "ebitdaMargin": [0.05, 0.35] }
//   }
// A driver value is one number for every period, or a list with one number for each period. usefulLife is one whole number.
// inventoryDays and taxRate are optional and default to 0. Every amount in "opening" defaults to 0.
// Each driver needs a "source", or "assumption": true.
//
// The model: revenue = units x price. Cost of sales = units x unitCost. Depreciation is straight line over usefulLife,
// from the period of the spend. Receivables = revenue x receivableDays / daysInPeriod. Inventory and payables use cost of sales.
// Tax = taxRate x profit, when profit is positive, paid in the period. There is no debt and no dividend.
// It prints the results as JSON. Exit code 1 means the input cannot be computed. A "blocker" check means do not present the model.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { columnName, workbook } from "../../../lib/xlsx.mjs";

// Adding 0 turns a negative zero into zero.
const round = (value, places = 2) => (value === null ? null : Math.round(value * 10 ** places) / 10 ** places + 0);
const sum = (values) => values.reduce((total, value) => total + value, 0);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const list = (items) => items.join(", ");

// name, label, unit style in the workbook, required, one value only
const driverSpec = [
  ["units", "Units sold", "number", true],
  ["price", "Price per unit", "decimal", true],
  ["unitCost", "Cost per unit", "decimal", true],
  ["fixedCosts", "Fixed costs", "number", true],
  ["capex", "Capex", "number", true],
  ["receivableDays", "Receivable days", "decimal", true],
  ["inventoryDays", "Inventory days", "decimal", false],
  ["payableDays", "Payable days", "decimal", true],
  ["taxRate", "Tax rate", "percent", false],
  ["usefulLife", "Useful life (periods)", "decimal", true],
];
const openingSpec = [["cash", "Cash"], ["receivables", "Receivables"], ["inventory", "Inventory"], ["fixedAssets", "Fixed assets"], ["payables", "Payables"], ["shareCapital", "Share capital"], ["retainedEarnings", "Retained earnings"]];
const defaultPlausible = { revenueGrowth: [-0.2, 0.5], ebitdaMargin: [-0.1, 0.4] };
const tolerance = 0.005;

function readDriver(name, raw, periods) {
  const item = raw !== null && typeof raw === "object" && !Array.isArray(raw) ? raw : { value: raw };
  const single = name === "usefulLife";
  let values;
  if (isNumber(item.value)) values = new Array(single ? 1 : periods).fill(item.value);
  else if (Array.isArray(item.value) && !single) {
    if (item.value.some((value) => !isNumber(value))) throw new Error(`Driver ${name} must hold numbers only.`);
    if (item.value.length !== periods) throw new Error(`Driver ${name} has ${item.value.length} values. Give one value, or one for each of the ${periods} periods.`);
    values = [...item.value];
  } else throw new Error(single ? "Driver usefulLife must be one whole number of periods, such as 5." : `Driver ${name} needs a "value": one number, or a list with one number for each period.`);
  if (values.some((value) => value < 0)) throw new Error(`Driver ${name} cannot be negative.`);
  const source = typeof item.source === "string" && item.source.trim() ? item.source.trim() : null;
  const basis = item.assumption === true ? "assumption" : source ? "source" : "none";
  return { name, values, unit: typeof item.unit === "string" ? item.unit : "", source, basis };
}

// The two integrity checks. Each compares two routes to the same figure, so a fault in either route shows.
export function integrityChecks(balanceSheet, cashFlow) {
  const checks = [];
  const out = balanceSheet.difference.map((value, period) => [period, value]).filter(([, value]) => Math.abs(value) > tolerance);
  if (out.length) checks.push({ level: "blocker", message: `The balance sheet does not balance in period ${list(out.map(([period]) => period))}. Assets less liabilities and equity is ${list(out.map(([, value]) => round(value)))}. ${out[0][0] === 0 ? "The opening balance sheet is out: correct the opening amounts." : "Find the line that is in one statement and not in the other."}` });
  const untied = cashFlow.closingCash.map((value, index) => [index + 1, balanceSheet.cash[index + 1] - value]).filter(([, value]) => Math.abs(value) > tolerance);
  if (untied.length) checks.push({ level: "blocker", message: `Closing cash on the balance sheet does not tie to the cash flow in period ${list(untied.map(([period]) => period))}. The difference is ${list(untied.map(([, value]) => round(value)))}.` });
  return checks;
}

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("The input must be a JSON object.");
  const periods = input.periods;
  if (!Number.isInteger(periods) || periods < 2 || periods > 60) throw new Error("periods is required: a whole number from 2 to 60.");
  const days = input.daysInPeriod ?? 365;
  if (!isNumber(days) || days <= 0) throw new Error("daysInPeriod must be a positive number, such as 365 for a year or 30 for a month.");
  if (!input.drivers || typeof input.drivers !== "object" || Array.isArray(input.drivers)) throw new Error('drivers is required: an object such as { "units": { "value": [100, 120], "source": "..." } }.');
  const known = driverSpec.map(([name]) => name);
  for (const name of Object.keys(input.drivers)) if (!known.includes(name)) throw new Error(`${name} is not a driver of this model. The drivers are: ${list(known)}.`);
  const drivers = [];
  const d = {};
  for (const [name, label, , required] of driverSpec) {
    if (!Object.hasOwn(input.drivers, name)) {
      if (required) throw new Error(`Driver ${name} is missing. Give it as { "value": ..., "source": "..." }, or with "assumption": true.`);
      d[name] = new Array(periods).fill(0);
      continue;
    }
    const driver = readDriver(name, input.drivers[name], periods);
    drivers.push({ ...driver, label });
    d[name] = driver.values;
  }
  const life = d.usefulLife[0];
  if (!Number.isInteger(life) || life < 1) throw new Error("Driver usefulLife must be one whole number of periods, such as 5.");
  if (d.taxRate.some((value) => value >= 1)) throw new Error(`Driver taxRate ${Math.max(...d.taxRate)} reads as ${Math.max(...d.taxRate) * 100}%. Give a fraction such as 0.25 for 25%.`);
  const opening = {};
  if (input.opening !== undefined && (input.opening === null || typeof input.opening !== "object" || Array.isArray(input.opening))) throw new Error('opening must be an object such as { "cash": 400, "shareCapital": 400 }.');
  for (const name of Object.keys(input.opening ?? {})) if (!openingSpec.some(([key]) => key === name)) throw new Error(`${name} is not an opening balance of this model. The opening balances are: ${list(openingSpec.map(([key]) => key))}.`);
  for (const [name] of openingSpec) {
    const value = input.opening?.[name] ?? 0;
    if (!isNumber(value)) throw new Error(`opening.${name} must be a number.`);
    opening[name] = value;
  }
  const plausible = {};
  for (const name of ["revenueGrowth", "ebitdaMargin"]) {
    const range = input.plausible?.[name] ?? defaultPlausible[name];
    if (!Array.isArray(range) || range.length !== 2 || !range.every(isNumber) || range[0] > range[1]) throw new Error(`plausible.${name} must be a low and a high fraction, such as [-0.1, 0.3].`);
    plausible[name] = range;
  }
  const rangeStated = Boolean(input.plausible?.revenueGrowth && input.plausible?.ebitdaMargin);

  // Income statement.
  const each = (fn) => Array.from({ length: periods }, (_, index) => fn(index));
  const revenue = each((t) => d.units[t] * d.price[t]);
  const costOfSales = each((t) => d.units[t] * d.unitCost[t]);
  const grossProfit = each((t) => revenue[t] - costOfSales[t]);
  const fixedCosts = d.fixedCosts;
  const ebitda = each((t) => grossProfit[t] - fixedCosts[t]);
  // Straight line: the opening assets and each period's capex are written off over the useful life.
  const depreciation = each((t) => ((t < life ? opening.fixedAssets : 0) + sum(d.capex.slice(Math.max(0, t - life + 1), t + 1))) / life);
  const ebit = each((t) => ebitda[t] - depreciation[t]);
  const tax = each((t) => Math.max(0, ebit[t]) * d.taxRate[t]);
  const netProfit = each((t) => ebit[t] - tax[t]);

  // Balance sheet, with the opening position at index 0. Cash is built by the direct route: receipts less payments.
  const receivables = [opening.receivables, ...each((t) => (revenue[t] * d.receivableDays[t]) / days)];
  const inventory = [opening.inventory, ...each((t) => (costOfSales[t] * d.inventoryDays[t]) / days)];
  const payables = [opening.payables, ...each((t) => (costOfSales[t] * d.payableDays[t]) / days)];
  const fixedAssets = [opening.fixedAssets];
  const retainedEarnings = [opening.retainedEarnings];
  const cash = [opening.cash];
  for (let t = 0; t < periods; t += 1) {
    fixedAssets.push(fixedAssets[t] + d.capex[t] - depreciation[t]);
    retainedEarnings.push(retainedEarnings[t] + netProfit[t]);
    const receipts = revenue[t] - (receivables[t + 1] - receivables[t]);
    const paidToSuppliers = costOfSales[t] + (inventory[t + 1] - inventory[t]) - (payables[t + 1] - payables[t]);
    cash.push(cash[t] + receipts - paidToSuppliers - fixedCosts[t] - tax[t] - d.capex[t]);
  }
  const shareCapital = new Array(periods + 1).fill(opening.shareCapital);
  const totalAssets = cash.map((value, t) => value + receivables[t] + inventory[t] + fixedAssets[t]);
  const totalLiabilitiesAndEquity = payables.map((value, t) => value + shareCapital[t] + retainedEarnings[t]);
  const difference = totalAssets.map((value, t) => value - totalLiabilitiesAndEquity[t]);

  // Cash flow, by the indirect route: profit, plus depreciation, less the rise in working capital, less capex.
  const workingCapital = receivables.map((value, t) => value + inventory[t] - payables[t]);
  const workingCapitalChange = each((t) => -(workingCapital[t + 1] - workingCapital[t]));
  const operatingCashFlow = each((t) => netProfit[t] + depreciation[t] + workingCapitalChange[t]);
  const freeCashFlow = each((t) => operatingCashFlow[t] - d.capex[t]);
  const openingCash = [];
  const closingCash = [];
  for (let t = 0; t < periods; t += 1) {
    openingCash.push(t === 0 ? opening.cash : closingCash[t - 1]);
    closingCash.push(openingCash[t] + freeCashFlow[t]);
  }

  const revenueGrowth = each((t) => (t === 0 || revenue[t - 1] === 0 ? null : revenue[t] / revenue[t - 1] - 1));
  const grossMargin = each((t) => (revenue[t] === 0 ? null : grossProfit[t] / revenue[t]));
  const ebitdaMargin = each((t) => (revenue[t] === 0 ? null : ebitda[t] / revenue[t]));
  const lowestCash = Math.min(...closingCash);

  const checks = integrityChecks({ difference, cash }, { closingCash });
  const add = (level, message) => checks.push({ level, message });
  const percent = (value) => `${round(value * 100, 1)}%`;
  const negative = closingCash.map((value, t) => [t + 1, value]).filter(([, value]) => value < -tolerance);
  if (negative.length) add("major", `Cash is negative in period ${list(negative.map(([period]) => period))}. The lowest point is ${round(lowestCash)} in period ${closingCash.indexOf(lowestCash) + 1}. The model has no funding for this: say how the gap is funded, or change the plan.`);
  const outside = (values, [low, high]) => values.map((value, t) => [t + 1, value]).filter(([, value]) => value !== null && (value < low - 1e-9 || value > high + 1e-9));
  const growthOut = outside(revenueGrowth, plausible.revenueGrowth);
  if (growthOut.length) add("major", `Revenue growth is outside the plausible range of ${percent(plausible.revenueGrowth[0])} to ${percent(plausible.revenueGrowth[1])} in period ${list(growthOut.map(([period, value]) => `${period} (${percent(value)})`))}. Give the evidence for it, or change the driver.`);
  const marginOut = outside(ebitdaMargin, plausible.ebitdaMargin);
  if (marginOut.length) add("major", `EBITDA margin is outside the plausible range of ${percent(plausible.ebitdaMargin[0])} to ${percent(plausible.ebitdaMargin[1])} in period ${list(marginOut.map(([period, value]) => `${period} (${percent(value)})`))}. Give the evidence for it, or change the driver.`);
  if (!rangeStated) add("minor", `No plausible range was stated for revenue growth and EBITDA margin. The script used ${percent(plausible.revenueGrowth[0])} to ${percent(plausible.revenueGrowth[1])} and ${percent(plausible.ebitdaMargin[0])} to ${percent(plausible.ebitdaMargin[1])}. State the range from history or from peers.`);
  const noBasis = drivers.filter((driver) => driver.basis === "none").map((driver) => driver.name);
  if (noBasis.length) add("major", `No source for: ${list(noBasis)}. Give a source for each driver, or mark it as an assumption.`);
  const assumed = drivers.filter((driver) => driver.basis === "assumption").map((driver) => driver.name);
  if (assumed.length * 2 > drivers.length) add("minor", `${assumed.length} of ${drivers.length} drivers are assumptions (${list(assumed)}). Find a source for the ones that move the result most.`);
  if (ebit.some((value, t) => value < 0 && tax.slice(t + 1).some((later) => later > 0))) add("minor", "The model has a loss and then taxed profit. It does not carry tax losses forward, so later tax is overstated. Say so, or adjust the tax rate.");
  if (fixedCosts.every((value) => value === fixedCosts[0]) && revenue[0] > 0 && revenue[periods - 1] / revenue[0] >= 1.5) add("minor", `Fixed costs stay flat while revenue grows by ${percent(revenue[periods - 1] / revenue[0] - 1)}. Check whether people, space or systems step up with volume.`);

  const r = (values, places = 2) => values.map((value) => round(value, places));
  return {
    title: input.title ?? "Financial model",
    currency: input.currency ?? "",
    periodLabel: input.periodLabel ?? "Period",
    periods,
    daysInPeriod: days,
    usefulLife: life,
    drivers: drivers.map(({ name, label, values, unit, source, basis }) => ({ name, label, values, unit, source, basis })),
    opening,
    plausible: { ...plausible, stated: rangeStated },
    incomeStatement: { revenue: r(revenue), costOfSales: r(costOfSales), grossProfit: r(grossProfit), fixedCosts: r(fixedCosts), ebitda: r(ebitda), depreciation: r(depreciation), ebit: r(ebit), tax: r(tax), netProfit: r(netProfit) },
    cashFlow: { netProfit: r(netProfit), depreciation: r(depreciation), workingCapitalChange: r(workingCapitalChange), operatingCashFlow: r(operatingCashFlow), capex: r(d.capex), freeCashFlow: r(freeCashFlow), openingCash: r(openingCash), closingCash: r(closingCash) },
    // Each balance sheet line starts with the opening position, then one value for each period.
    balanceSheet: { cash: r(cash), receivables: r(receivables), inventory: r(inventory), fixedAssets: r(fixedAssets), totalAssets: r(totalAssets), payables: r(payables), shareCapital: r(shareCapital), retainedEarnings: r(retainedEarnings), totalLiabilitiesAndEquity: r(totalLiabilitiesAndEquity), difference: r(difference) },
    metrics: { revenueGrowth: r(revenueGrowth, 4), grossMargin: r(grossMargin, 4), ebitdaMargin: r(ebitdaMargin, 4), totalFreeCashFlow: round(sum(freeCashFlow)), lowestCash: round(lowestCash), lowestCashPeriod: closingCash.indexOf(lowestCash) + 1 },
    balances: checks.every((check) => check.level !== "blocker"),
    checks,
  };
}

export function toWorkbook(result) {
  const { periods, incomeStatement: is, cashFlow: cf, balanceSheet: bs, metrics } = result;
  const n = periods;
  const col = (t) => columnName(2 + t); // period t+1 is in column C onwards, on every sheet
  const lastCol = col(n - 1);
  const head = (text) => [{ value: text, style: "bold" }];
  const numbers = Array.from({ length: n }, (_, t) => ({ value: t + 1, style: "bold" }));

  // Inputs. Row numbers are fixed, so the Model sheet can name them.
  const row = { units: 5, price: 6, unitCost: 7, fixedCosts: 8, capex: 9, receivableDays: 10, inventoryDays: 11, payableDays: 12, taxRate: 13, usefulLife: 15, days: 16, cash: 19, receivables: 20, inventory: 21, fixedAssets: 22, payables: 23, shareCapital: 24, retainedEarnings: 25 };
  const byName = Object.fromEntries(result.drivers.map((driver) => [driver.name, driver]));
  const basisText = (driver) => (driver ? (driver.basis === "assumption" ? "Assumption" : driver.basis === "source" ? "Source" : "No source") : "Not used");
  const inputs = [
    head(`${result.title}: inputs${result.currency ? ` (${result.currency})` : ""}`),
    ["Change a value here. Every other sheet recalculates."],
    [],
    [{ value: "Driver", style: "bold" }, { value: "Unit", style: "bold" }, ...numbers, { value: "Basis", style: "bold" }, { value: "Source", style: "bold" }],
    ...driverSpec.filter(([name]) => name !== "usefulLife").map(([name, label, style]) => [label, byName[name]?.unit ?? "", ...Array.from({ length: n }, (_, t) => ({ value: byName[name]?.values[t] ?? 0, style })), basisText(byName[name]), byName[name]?.source ?? ""]),
    [],
    ["Useful life (periods)", byName.usefulLife.unit, { value: result.usefulLife, style: "decimal" }, ...new Array(n - 1).fill(null), basisText(byName.usefulLife), byName.usefulLife.source ?? ""],
    [`Days in a ${result.periodLabel.toLowerCase()}`, "", { value: result.daysInPeriod, style: "decimal" }],
    [],
    head("Opening balance sheet"),
    ...openingSpec.map(([name, label]) => [label, "", { value: result.opening[name], style: "number" }]),
  ];

  const input = (name, c) => `Inputs!${c}${row[name]}`;
  const fixed = (name) => `Inputs!$C$${row[name]}`;
  const line = (label, values, formula, style = "number", openingCell = null) => [label, openingCell, ...values.map((value, t) => (value === null ? null : { formula: formula(col(t), columnName(1 + t), t), value, style }))];
  const open = (name, value) => ({ formula: fixed(name), value, style: "number" });
  const periodsRange = `Inputs!$C$4:$${lastCol}$4`;
  const capexRange = `Inputs!$C$${row.capex}:$${lastCol}$${row.capex}`;
  const model = [
    head(`${result.title}: model${result.currency ? ` (${result.currency})` : ""}`),
    [],
    [{ value: result.periodLabel, style: "bold" }, { value: 0, style: "bold" }, ...numbers],
    head("Income statement"),
    line("Revenue", is.revenue, (c) => `${input("units", c)}*${input("price", c)}`), // 5
    line("Cost of sales", is.costOfSales, (c) => `${input("units", c)}*${input("unitCost", c)}`), // 6
    line("Gross profit", is.grossProfit, (c) => `${c}5-${c}6`), // 7
    line("Fixed costs", is.fixedCosts, (c) => input("fixedCosts", c)), // 8
    line("EBITDA", is.ebitda, (c) => `${c}7-${c}8`), // 9
    line("Depreciation", is.depreciation, (c) => `(IF(${c}$3<=${fixed("usefulLife")},${fixed("fixedAssets")},0)+SUMPRODUCT((${periodsRange}>=${c}$3-${fixed("usefulLife")}+1)*(${periodsRange}<=${c}$3)*${capexRange}))/${fixed("usefulLife")}`), // 10
    line("EBIT", is.ebit, (c) => `${c}9-${c}10`), // 11
    line("Tax", is.tax, (c) => `MAX(0,${c}11)*${input("taxRate", c)}`), // 12
    line("Net profit", is.netProfit, (c) => `${c}11-${c}12`), // 13
    [],
    head("Balance sheet"),
    line("Cash", bs.cash.slice(1), (c, p) => `${p}16+${c}5-(${c}17-${p}17)-${c}6-(${c}18-${p}18)+(${c}21-${p}21)-${c}8-${c}12-${input("capex", c)}`, "number", open("cash", bs.cash[0])), // 16
    line("Receivables", bs.receivables.slice(1), (c) => `${c}5*${input("receivableDays", c)}/${fixed("days")}`, "number", open("receivables", bs.receivables[0])), // 17
    line("Inventory", bs.inventory.slice(1), (c) => `${c}6*${input("inventoryDays", c)}/${fixed("days")}`, "number", open("inventory", bs.inventory[0])), // 18
    line("Fixed assets", bs.fixedAssets.slice(1), (c, p) => `${p}19+${input("capex", c)}-${c}10`, "number", open("fixedAssets", bs.fixedAssets[0])), // 19
    line("Total assets", bs.totalAssets.slice(1), (c) => `SUM(${c}16:${c}19)`, "number", { formula: "SUM(B16:B19)", value: bs.totalAssets[0], style: "number" }), // 20
    line("Payables", bs.payables.slice(1), (c) => `${c}6*${input("payableDays", c)}/${fixed("days")}`, "number", open("payables", bs.payables[0])), // 21
    line("Share capital", bs.shareCapital.slice(1), (c, p) => `${p}22`, "number", open("shareCapital", bs.shareCapital[0])), // 22
    line("Retained earnings", bs.retainedEarnings.slice(1), (c, p) => `${p}23+${c}13`, "number", open("retainedEarnings", bs.retainedEarnings[0])), // 23
    line("Total liabilities and equity", bs.totalLiabilitiesAndEquity.slice(1), (c) => `SUM(${c}21:${c}23)`, "number", { formula: "SUM(B21:B23)", value: bs.totalLiabilitiesAndEquity[0], style: "number" }), // 24
    [],
    head("Cash flow"),
    line("Net profit", cf.netProfit, (c) => `${c}13`), // 27
    line("Depreciation", cf.depreciation, (c) => `${c}10`), // 28
    line("Change in working capital", cf.workingCapitalChange, (c, p) => `-((${c}17+${c}18-${c}21)-(${p}17+${p}18-${p}21))`), // 29
    line("Operating cash flow", cf.operatingCashFlow, (c) => `SUM(${c}27:${c}29)`), // 30
    line("Capex", cf.capex, (c) => input("capex", c)), // 31
    line("Free cash flow", cf.freeCashFlow, (c) => `${c}30-${c}31`), // 32
    line("Opening cash", cf.openingCash, (c, p) => `${p}34`), // 33
    line("Closing cash", cf.closingCash, (c) => `${c}33+${c}32`, "number", { formula: "B16", value: bs.cash[0], style: "number" }), // 34
    [],
    head("Checks: each must be zero"),
    line("Assets less liabilities and equity", bs.difference.slice(1), (c) => `${c}20-${c}24`, "decimal", { formula: "B20-B24", value: bs.difference[0], style: "decimal" }), // 37
    line("Balance sheet cash less closing cash", cf.closingCash.map((value, t) => round(bs.cash[t + 1] - value)), (c) => `${c}16-${c}34`, "decimal"), // 38
    [],
    head("Measures"),
    line("Revenue growth", metrics.revenueGrowth, (c, p) => `${c}5/${p}5-1`, "percent"), // 41
    line("Gross margin", metrics.grossMargin, (c) => `${c}7/${c}5`, "percent"), // 42
    line("EBITDA margin", metrics.ebitdaMargin, (c) => `${c}9/${c}5`, "percent"), // 43
  ];

  const link = (label, values, modelRow, style = "number") => [label, ...values.map((value, t) => (value === null ? null : { formula: `Model!${col(t)}${modelRow}`, value, style }))];
  const summary = [
    head(`${result.title}: summary${result.currency ? ` (${result.currency})` : ""}`),
    [],
    [{ value: result.periodLabel, style: "bold" }, ...numbers],
    link("Revenue", is.revenue, 5),
    link("EBITDA", is.ebitda, 9),
    link("EBITDA margin", metrics.ebitdaMargin, 43, "percent"),
    link("Net profit", is.netProfit, 13),
    link("Free cash flow", cf.freeCashFlow, 32),
    link("Closing cash", cf.closingCash, 34),
    [],
    ["Lowest closing cash", { formula: `MIN(Model!C34:${lastCol}34)`, value: metrics.lowestCash, style: "number" }],
    ["Total free cash flow", { formula: `SUM(Model!C32:${lastCol}32)`, value: metrics.totalFreeCashFlow, style: "number" }],
    ["Balance sheet differences, total", { formula: `SUMPRODUCT(ABS(Model!B37:${lastCol}37))`, value: round(sum(bs.difference.map(Math.abs))), style: "decimal" }],
    ["Cash differences, total", { formula: `SUMPRODUCT(ABS(Model!C38:${lastCol}38))`, value: round(sum(cf.closingCash.map((value, t) => Math.abs(bs.cash[t + 1] - value)))), style: "decimal" }],
    [],
    head("Checks"),
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  const widths = [34, 14, ...new Array(n).fill(13), 14, 40];
  return workbook([
    { name: "Summary", rows: summary, widths: [34, ...new Array(n).fill(14)] },
    { name: "Inputs", rows: inputs, widths },
    { name: "Model", rows: model, widths: widths.slice(0, n + 2) },
  ]);
}

runCli(import.meta.url, "node scripts/financial-model.mjs <input.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});
