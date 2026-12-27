#!/usr/bin/env node
// Turn the hours an AI use saves into captured value by route, and write a workbook with live formulas.
//
//   node scripts/value-capture.mjs <input.json> [--out <file.xlsx>]
//
// Input (all amounts and hours are for one period, such as one year):
//   {
//     "title": "Claims AI", "currency": "AUD", "period": "Year",
//     "captureCeiling": 0.7, "captureBasis": "Why a higher rate is credible (optional)",
//     "useCases": [
//       { "name": "Claim summaries", "hoursSaved": 24000, "adoptionRate": 0.75, "costPerHour": 55, "runCost": 90000,
//         "routes": [
//           { "type": "cost-removed", "hours": 5400, "owner": "Head of claims", "date": "2027-03-31", "budgetLine": "Contractors", "captureCost": 45000 },
//           { "type": "redeployed", "hours": 3600, "work": "Recoveries backlog", "value": 240000, "owner": "Recoveries lead", "date": "2027-06-30" },
//           { "type": "cost-avoided", "hours": 3600, "owner": "Finance partner", "date": "2027-01-31", "budgetLine": "Two planned hires" },
//           { "type": "not-captured", "hours": 5400 }
//         ] }
//     ]
//   }
// hoursSaved is the hours saved if every person uses the AI. adoptionRate is the share of those hours that people in fact save.
// Route types: cost-removed (roles or spend that leave the budget), redeployed (hours moved to named work; give its value),
// cost-avoided (hiring or spend not done), not-captured. Cost routes are valued at hours x costPerHour.
// It prints the results as JSON. Exit code 1 means the input cannot be computed. A "blocker" check means do not present the plan.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { workbook } from "../../../lib/xlsx.mjs";

const round = (value, places = 2) => Math.round(value * 10 ** places) / 10 ** places;
const sum = (values) => values.reduce((total, value) => total + value, 0);
const isNumber = (value) => typeof value === "number" && Number.isFinite(value);
const hasText = (value) => typeof value === "string" && value.trim() !== "";
const whole = (value) => round(value, 0).toLocaleString("en-GB");

export const routeLabels = { "cost-removed": "Cost removed", redeployed: "Capacity redeployed", "cost-avoided": "Cost avoided", "not-captured": "Not captured" };
const tolerance = 1e-6;

export function compute(input) {
  if (!input || typeof input !== "object") throw new Error("The input must be a JSON object.");
  if (!Array.isArray(input.useCases) || input.useCases.length === 0) throw new Error("useCases is required: give at least one AI use with its hours saved.");
  const ceiling = input.captureCeiling ?? 0.7;
  if (!isNumber(ceiling) || ceiling <= 0 || ceiling > 1) throw new Error("captureCeiling must be a fraction above 0 and at most 1, such as 0.7.");
  const names = new Set();
  const checks = [];
  const add = (level, message) => checks.push({ level, message });

  const useCases = input.useCases.map((item, index) => {
    const name = item?.name;
    if (!hasText(name)) throw new Error(`Use case ${index + 1} has no name. Give each use case a name.`);
    if (names.has(name)) throw new Error(`Two use cases are named "${name}". Give each use case its own name.`);
    names.add(name);
    if (!isNumber(item.hoursSaved) || item.hoursSaved <= 0) throw new Error(`${name}: hoursSaved must be a number above 0, in hours per period.`);
    if (!isNumber(item.costPerHour) || item.costPerHour <= 0) throw new Error(`${name}: costPerHour must be a number above 0. Give the loaded cost of one hour.`);
    const adoptionGiven = item.adoptionRate !== undefined && item.adoptionRate !== null;
    if (adoptionGiven && (!isNumber(item.adoptionRate) || item.adoptionRate <= 0)) throw new Error(`${name}: adoptionRate must be a fraction above 0, such as 0.75.`);
    if (adoptionGiven && item.adoptionRate > 1) throw new Error(`${name}: adoptionRate ${item.adoptionRate} reads as ${item.adoptionRate * 100}%. Give a fraction such as 0.75 for 75%.`);
    const runCost = item.runCost ?? 0;
    if (!isNumber(runCost) || runCost < 0) throw new Error(`${name}: runCost must be a number, zero or more.`);
    const adoptionRate = adoptionGiven ? item.adoptionRate : 1;
    const effectiveHours = item.hoursSaved * adoptionRate;
    if (item.routes !== undefined && !Array.isArray(item.routes)) throw new Error(`${name}: routes must be a list.`);

    const routes = (item.routes ?? []).map((route, routeIndex) => {
      const where = `${name}, route ${routeIndex + 1}`;
      if (!routeLabels[route?.type]) throw new Error(`${where}: type must be one of cost-removed, redeployed, cost-avoided, not-captured.`);
      if (!isNumber(route.hours) || route.hours <= 0) throw new Error(`${where}: hours must be a number above 0.`);
      if (route.date !== undefined && route.date !== null && route.date !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(route.date)) throw new Error(`${where}: date "${route.date}" is not a date. Give it as YYYY-MM-DD.`);
      const captureCost = route.captureCost ?? 0;
      if (!isNumber(captureCost) || captureCost < 0) throw new Error(`${where}: captureCost must be a number, zero or more.`);
      let value = 0;
      if (route.type === "redeployed") {
        if (!isNumber(route.value) || route.value < 0) throw new Error(`${where}: a redeployed route needs "value", the value per period of the work the hours go to.`);
        value = route.value;
      } else if (route.type !== "not-captured") {
        if (route.value !== undefined) throw new Error(`${where}: a ${route.type} route is valued at hours x costPerHour. Remove "value".`);
        value = route.hours * item.costPerHour;
      }
      return { type: route.type, label: routeLabels[route.type], hours: route.hours, value, captureCost, owner: hasText(route.owner) ? route.owner : null, date: hasText(route.date) ? route.date : null, work: hasText(route.work) ? route.work : null, budgetLine: hasText(route.budgetLine) ? route.budgetLine : null };
    });

    const captured = routes.filter((route) => route.type !== "not-captured");
    const routedHours = sum(routes.map((route) => route.hours));
    const capturedHours = sum(captured.map((route) => route.hours));
    const unroutedHours = Math.max(0, effectiveHours - routedHours);
    const uncapturedHours = Math.max(0, effectiveHours - capturedHours);
    const capturedValue = sum(captured.map((route) => route.value));
    const captureCosts = sum(routes.map((route) => route.captureCost));
    const grossValue = effectiveHours * item.costPerHour;

    if (!adoptionGiven) add("major", `${name}: no adoption rate was given, so every hour is counted as saved. Give the share of the hours that people in fact save.`);
    if (routedHours > item.hoursSaved + tolerance) add("blocker", `${name}: the routes hold ${whole(routedHours)} hours, but only ${whole(item.hoursSaved)} are saved. The same hours are counted in two routes. Give each hour one route.`);
    else if (routedHours > effectiveHours + tolerance) add("blocker", `${name}: the routes hold ${whole(routedHours)} hours, but only ${whole(effectiveHours)} are saved at ${round(adoptionRate * 100, 1)}% adoption. The adoption rate is not applied to the routes. Reduce the route hours.`);
    if (unroutedHours > tolerance) add("major", `${name}: ${whole(unroutedHours)} hours have no route. They are shown as not captured, worth ${whole(unroutedHours * item.costPerHour)}. Give them a route or mark them not-captured.`);
    for (const route of captured) {
      const missing = [route.owner ? null : "owner", route.date ? null : "date"].filter(Boolean);
      if (missing.length) add("major", `${name}: the ${route.label.toLowerCase()} route of ${whole(route.hours)} hours has no ${missing.join(" and no ")}. A route with no ${missing.join(" or ")} is a hope, not a plan.`);
      if (route.type === "redeployed" && !route.work) add("major", `${name}: ${whole(route.hours)} hours are redeployed to no named work. Name the revenue or backlog work, or count the hours as not captured.`);
    }
    if (capturedValue - captureCosts < runCost && runCost > 0) add("major", `${name}: captured value after capture costs is ${whole(capturedValue - captureCosts)} and the AI costs ${whole(runCost)} to run. Find a route for the hours or stop the spend.`);

    return {
      name, hoursSaved: item.hoursSaved, adoptionRate, adoptionGiven, costPerHour: item.costPerHour,
      effectiveHours: round(effectiveHours), grossValue: round(grossValue), capturedHours: round(capturedHours), uncapturedHours: round(uncapturedHours), unroutedHours: round(unroutedHours),
      uncapturedValue: round(uncapturedHours * item.costPerHour), capturedValue: round(capturedValue), captureRate: round(capturedValue / grossValue, 4),
      captureCosts: round(captureCosts), runCost, netValue: round(capturedValue - captureCosts - runCost),
      routes: routes.map((route) => ({ ...route, value: round(route.value) })),
    };
  });

  const total = (pick) => sum(useCases.map(pick));
  const byRoute = (type) => round(sum(useCases.flatMap((item) => item.routes.filter((route) => route.type === type).map((route) => route.value))));
  const grossValue = total((item) => item.hoursSaved * item.adoptionRate * item.costPerHour);
  const capturedValue = total((item) => sum(item.routes.filter((route) => route.type !== "not-captured").map((route) => route.value)));
  const captureCosts = total((item) => item.captureCosts);
  const runCosts = total((item) => item.runCost);
  const captureRate = capturedValue / grossValue;
  const hasBasis = hasText(input.captureBasis);
  if (captureRate > ceiling + tolerance && !hasBasis) add("major", `The capture rate is ${round(captureRate * 100, 1)}%, above the ceiling of ${round(ceiling * 100, 1)}%. State the basis for so high a rate in captureBasis, or lower the routes.`);
  if (runCosts === 0) add("minor", "No run cost of the AI was given. Check for licences, usage fees, support and people.");
  if (capturedValue - captureCosts - runCosts < 0 && runCosts > 0) add("major", "The plan captures less value than the AI costs to run. Say so. Do not present the gross value of the hours as the result.");

  return {
    title: input.title ?? "AI value capture plan",
    currency: input.currency ?? "",
    period: input.period ?? "Period",
    captureCeiling: ceiling,
    captureBasis: hasBasis ? input.captureBasis : null,
    useCases,
    hoursSaved: round(total((item) => item.hoursSaved)),
    effectiveHours: round(total((item) => item.effectiveHours)),
    grossValue: round(grossValue),
    capturedByRoute: { costRemoved: byRoute("cost-removed"), redeployed: byRoute("redeployed"), costAvoided: byRoute("cost-avoided") },
    capturedValue: round(capturedValue),
    captureRate: round(captureRate, 4),
    uncapturedHours: round(total((item) => item.uncapturedHours)),
    uncapturedValue: round(total((item) => item.uncapturedValue)),
    captureCosts: round(captureCosts),
    runCosts: round(runCosts),
    netValue: round(capturedValue - captureCosts - runCosts),
    checks,
  };
}

export function toWorkbook(result) {
  const cases = result.useCases;
  const routes = cases.flatMap((item) => item.routes.map((route) => ({ ...route, useCase: item.name })));
  const lastCase = cases.length + 1;
  const lastRoute = Math.max(routes.length, 1) + 1;
  const inCases = (column) => `'Use cases'!$${column}$2:$${column}$${lastCase}`;
  const inRoutes = (column) => `Routes!$${column}$2:$${column}$${lastRoute}`;
  const bold = (value) => ({ value, style: "bold" });
  const money = (formula, value) => ({ formula, value, style: "number" });

  const summary = [
    [bold(`${result.title}: value capture per ${result.period.toLowerCase()}${result.currency ? ` (${result.currency})` : ""}`)],
    [],
    ["Gross value of hours saved", money(`SUM(${inCases("F")})`, result.grossValue)],
    ["Cost removed", money(`SUMIF(${inRoutes("B")},"${routeLabels["cost-removed"]}",${inRoutes("E")})`, result.capturedByRoute.costRemoved)],
    ["Capacity redeployed", money(`SUMIF(${inRoutes("B")},"${routeLabels.redeployed}",${inRoutes("E")})`, result.capturedByRoute.redeployed)],
    ["Cost avoided", money(`SUMIF(${inRoutes("B")},"${routeLabels["cost-avoided"]}",${inRoutes("E")})`, result.capturedByRoute.costAvoided)],
    ["Captured value", money("SUM(B4:B6)", result.capturedValue)],
    ["Capture rate", { formula: "B7/B3", value: result.captureRate, style: "percent" }],
    ["Value of hours not captured", money(`SUM(${inCases("I")})`, result.uncapturedValue)],
    ["Capture costs", money(`SUM(${inRoutes("F")})`, result.captureCosts)],
    ["Run costs of the AI", money(`SUM(${inCases("K")})`, result.runCosts)],
    ["Net value", money("B7-B10-B11", result.netValue)],
    ["Capture rate ceiling", { value: result.captureCeiling, style: "percent" }],
    [],
    [bold("Checks")],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];

  const caseRows = [
    ["Use case", "Hours saved", "Adoption rate", "Hours after adoption", "Cost per hour", "Gross value", "Captured hours", "Hours not captured", "Value not captured", "Captured value", "Run cost", "Capture costs", "Net value"].map(bold),
    ...cases.map((item, index) => {
      const row = index + 2;
      return [
        item.name,
        { value: item.hoursSaved, style: "number" },
        { value: item.adoptionRate, style: "percent" },
        money(`B${row}*C${row}`, item.effectiveHours),
        { value: item.costPerHour, style: "decimal" },
        money(`D${row}*E${row}`, item.grossValue),
        money(`SUMIFS(${inRoutes("C")},${inRoutes("A")},A${row},${inRoutes("B")},"<>${routeLabels["not-captured"]}")`, item.capturedHours),
        money(`MAX(0,D${row}-G${row})`, item.uncapturedHours),
        money(`H${row}*E${row}`, item.uncapturedValue),
        money(`SUMIF(${inRoutes("A")},A${row},${inRoutes("E")})`, item.capturedValue),
        { value: item.runCost, style: "number" },
        money(`SUMIF(${inRoutes("A")},A${row},${inRoutes("F")})`, item.captureCosts),
        money(`J${row}-L${row}-K${row}`, item.netValue),
      ];
    }),
  ];

  const routeRows = [
    ["Use case", "Route", "Hours", "Cost per hour", "Value", "Capture cost", "Owner", "Date", "Named work or budget line"].map(bold),
    ...routes.map((route, index) => {
      const row = index + 2;
      const costPerHour = cases.find((item) => item.name === route.useCase).costPerHour;
      return [
        route.useCase,
        route.label,
        { value: route.hours, style: "number" },
        { formula: `INDEX(${inCases("E")},MATCH(A${row},${inCases("A")},0))`, value: costPerHour, style: "decimal" },
        route.type === "redeployed" || route.type === "not-captured" ? { value: route.value, style: "number" } : money(`C${row}*D${row}`, route.value),
        { value: route.captureCost, style: "number" },
        route.type === "not-captured" ? "" : route.owner ?? "No owner",
        route.type === "not-captured" ? "" : route.date ?? "No date",
        route.work ?? route.budgetLine ?? "",
      ];
    }),
  ];

  return workbook([
    { name: "Summary", rows: summary, widths: [34, 18] },
    { name: "Use cases", rows: caseRows, widths: [30, 13, 13, 18, 13, 14, 14, 16, 16, 14, 12, 13, 14] },
    { name: "Routes", rows: routeRows, widths: [30, 20, 12, 13, 14, 13, 22, 12, 34] },
  ]);
}

runCli(import.meta.url, "node scripts/value-capture.mjs <input.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});
