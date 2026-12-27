#!/usr/bin/env node
// Compute each activity's share of cost and the share of cost by rating, and check a value chain before it is presented.
//
//   node scripts/value-chain.mjs <chain.json> [--out <file.xlsx>]
//
// Input:
//   {
//     "title": "Dairy processor: value chain", "unit": "AUD million", "totalCost": 240,
//     "gapNote": "Depreciation of the head office is not allocated",
//     "activities": [
//       { "name": "Milk collection", "type": "primary", "cost": 31.2, "rating": "advantage",
//         "evidence": "Collection cost per litre is 12% below the peer median",
//         "benchmark": { "measure": "Collection cost, cents per litre", "own": 4.4, "peer": 5.0, "better": "lower", "source": "Industry cost survey 2026" },
//         "costDrivers": "Distance between farms, tanker fill", "valueDrivers": "Milk freshness at intake" }
//     ]
//   }
// type: "primary" or "support". Give "cost" for every activity, in one unit, or give "share" for every activity, in percent.
// totalCost (with costs): the total from the accounts. The shares are of this total, so a cost that is in no activity shows as a gap.
// gapNote: why the activities do not add up to the total, when that is known.
// rating: "advantage", "parity" or "leakage" ("strength", "par" and "weakness" are read as the same three).
// evidence: the fact the rating rests on. benchmark: a sentence, or { measure, own, peer, better, source } with numbers.
// better: "lower" or "higher". With it, the script checks that the rating agrees with the two numbers.
// With --out it writes the workbook: the activities with shares as live formulas, and the shares by rating and by type.
// It prints the results as JSON. Exit code 1 means the input cannot be read. A "blocker" check means do not present the chain.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { workbook } from "../../../lib/xlsx.mjs";

const ratings = { advantage: "advantage", strength: "advantage", parity: "parity", par: "parity", "at par": "parity", "at parity": "parity", leakage: "leakage", weakness: "leakage" };
const labels = { advantage: "Source of advantage", parity: "At parity", leakage: "Leakage", "not rated": "Not rated" };
const departmentWord = /\b(department|dept|team|division|office|function|staff)\b/i;
const departmentName = new Set(["finance", "hr", "human resources", "it", "legal", "admin", "administration", "accounting", "corporate", "management", "overheads", "other"]);
const blank = (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "");
const text = (value) => (blank(value) ? null : Array.isArray(value) ? value.join(", ") : String(value).trim());
const round = (value, places = 4) => Math.round(value * 10 ** places) / 10 ** places;
const amount = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
const percent = (share) => `${round(share * 100, 1)}%`;
const list = (names) => names.map((name) => `"${name}"`).join(", ");

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error('The input must be a JSON object with an "activities" list.');
  if (!Array.isArray(input.activities) || !input.activities.length) throw new Error('Give "activities": a list with one entry for each activity.');
  const given = input.activities.map((activity, index) => {
    if (!activity || typeof activity !== "object" || blank(activity.name)) throw new Error(`Activity ${index + 1} has no name. Give each activity a name.`);
    return { ...activity, name: String(activity.name).trim() };
  });
  const names = new Set();
  for (const activity of given) {
    if (names.has(activity.name.toLowerCase())) throw new Error(`Two activities are named "${activity.name}". Give each activity once.`);
    names.add(activity.name.toLowerCase());
  }
  const withCost = given.filter((activity) => !blank(activity.cost)).length;
  const withShare = given.filter((activity) => !blank(activity.share)).length;
  if (withCost && withShare) throw new Error('Some activities have "cost" and some have "share". Give cost for every activity, or share for every activity.');
  const mode = withShare ? "share" : "cost";
  if (!withCost && !withShare) throw new Error('No activity has a cost. Give "cost" for every activity, or "share" in percent for every activity.');
  for (const activity of given) {
    if (!amount(activity[mode])) throw new Error(`"${activity.name}" has the ${mode} "${activity[mode] ?? ""}". Give a number of 0 or more${mode === "cost" ? ', and put the currency in "unit"' : ", in percent"}.`);
    if (!["primary", "support"].includes(activity.type)) throw new Error(`"${activity.name}" has the type "${activity.type ?? ""}". Use "primary" or "support".`);
    if (!blank(activity.rating) && !ratings[String(activity.rating).trim().toLowerCase()]) throw new Error(`"${activity.name}" has the rating "${activity.rating}". Use "advantage", "parity" or "leakage".`);
    const mark = activity.benchmark;
    if (mark && typeof mark === "object") {
      if (blank(mark.measure) || typeof mark.own !== "number" || typeof mark.peer !== "number") throw new Error(`"${activity.name}": a benchmark given as an object needs "measure", and numbers for "own" and "peer".`);
      if (!blank(mark.better) && !["lower", "higher"].includes(mark.better)) throw new Error(`"${activity.name}": benchmark "better" must be "lower" or "higher".`);
    }
  }
  if (mode === "share" && input.totalCost !== undefined) throw new Error('With "share" for each activity the total is 100%. Remove "totalCost", or give costs.');
  if (input.totalCost !== undefined && !(amount(input.totalCost) && input.totalCost > 0)) throw new Error("totalCost must be a number above 0: the total cost from the accounts.");
  const allocated = round(given.reduce((sum, activity) => sum + activity[mode], 0));
  if (!(allocated > 0)) throw new Error("The activities have no cost in total. Give the cost of each activity.");
  const statedTotal = mode === "share" || input.totalCost !== undefined;
  const totalCost = mode === "share" ? 100 : input.totalCost ?? allocated;

  const activities = given.map((activity) => {
    const mark = activity.benchmark;
    const structured = mark && typeof mark === "object";
    return {
      name: activity.name, type: activity.type, cost: activity[mode], share: round(activity[mode] / totalCost),
      rating: blank(activity.rating) ? "not rated" : ratings[String(activity.rating).trim().toLowerCase()],
      evidence: text(activity.evidence),
      benchmark: structured ? `${String(mark.measure).trim()}: ${mark.own} against ${mark.peer}${blank(mark.source) ? "" : ` (${String(mark.source).trim()})`}` : text(mark),
      ahead: structured && !blank(mark.better) && mark.own !== mark.peer ? (mark.better === "lower" ? mark.own < mark.peer : mark.own > mark.peer) : null,
      costDrivers: text(activity.costDrivers), valueDrivers: text(activity.valueDrivers),
    };
  });
  const group = (members) => {
    const cost = round(members.reduce((sum, activity) => sum + activity.cost, 0));
    return { activities: members.length, cost, share: round(cost / totalCost) };
  };
  const byRating = { advantage: group(activities.filter((a) => a.rating === "advantage")), parity: group(activities.filter((a) => a.rating === "parity")), leakage: group(activities.filter((a) => a.rating === "leakage")), notRated: group(activities.filter((a) => a.rating === "not rated")) };
  const byType = { primary: group(activities.filter((a) => a.type === "primary")), support: group(activities.filter((a) => a.type === "support")) };
  const largest = activities.reduce((top, activity) => (activity.cost > top.cost ? activity : top));
  const unallocated = round(totalCost - allocated);

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  const unit = mode === "share" ? "%" : blank(input.unit) ? "" : ` ${String(input.unit).trim()}`;
  const gapShare = unallocated / totalCost;
  if (gapShare < -0.005) add("blocker", `The activities add up to ${allocated}${unit}, above the total of ${totalCost}${unit}. A cost is counted in two activities, or the total is wrong. The shares cannot be used until they agree.`);
  else if (gapShare > 0.005 && blank(input.gapNote)) add("major", `The activities add up to ${allocated}${unit}, and the total is ${totalCost}${unit}. ${percent(gapShare)} of the cost is in no activity. Find it, or give the reason in "gapNote".`);
  else if (gapShare > 0.005) add("minor", `${percent(gapShare)} of the cost is in no activity: ${String(input.gapNote).trim()}. Say so beside the table.`);
  if (!statedTotal) add("minor", "No total cost is given, so the shares are of the activities listed. Give the total from the accounts to show that no cost is left out.");
  for (const type of ["primary", "support"]) if (!byType[type].activities) add("major", `The chain has no ${type} activity. ${type === "support" ? "Support activities carry cost that the primary activities depend on. Add them." : "Add the activities that make, sell and deliver the product."}`);
  const rated = activities.filter((activity) => activity.rating !== "not rated");
  if (rated.length >= 3 && rated.length === activities.length && rated.every((activity) => activity.rating === rated[0].rating)) {
    add("major", rated[0].rating === "advantage" ? `All ${rated.length} activities are rated a source of advantage. No firm leads its competitors in every activity. Rate each one against a named competitor or benchmark.` : `All ${rated.length} activities have the rating "${rated[0].rating}". A chain with one rating points to no activity. Rate each one against a named competitor or benchmark.`);
  }
  for (const activity of activities) {
    if (activity.rating === "not rated") add("major", `"${activity.name}" is not rated. Mark it a source of advantage, at parity, or leakage.`);
    else if (!activity.evidence) add("major", `"${activity.name}" is rated ${activity.rating} with no evidence. State the fact the rating rests on.`);
    if (activity === largest && !activity.benchmark) add("major", `"${activity.name}" is the largest activity, with ${percent(activity.share)} of cost, and has no benchmark. The rating of the largest cost must rest on a comparison. Find one, or label the rating [Estimate].`);
    else if (!activity.benchmark && ["advantage", "leakage"].includes(activity.rating)) add("minor", `"${activity.name}" is rated ${activity.rating} with no benchmark. The rating is a comparison, so say against whom.`);
    if (activity.ahead === true && activity.rating === "leakage") add("major", `"${activity.name}" is rated leakage, but its benchmark shows it ahead of the peer figure (${activity.benchmark}). Correct the rating, or explain it.`);
    if (activity.ahead === false && activity.rating === "advantage") add("major", `"${activity.name}" is rated advantage, but its benchmark shows it behind the peer figure (${activity.benchmark}). Correct the rating, or explain it.`);
    if (departmentWord.test(activity.name) || departmentName.has(activity.name.toLowerCase())) add("minor", `"${activity.name}" reads as a department, not an activity. Name the work that is done, so that the cost follows the work and not the organisation chart.`);
  }
  if (activities.length > 1 && largest.share >= 0.5) add("minor", `"${largest.name}" holds ${percent(largest.share)} of cost. An activity that holds half the cost hides where the money goes. Split it into its main steps.`);
  const noDriver = activities.filter((activity) => !activity.costDrivers).map((activity) => activity.name);
  if (noDriver.length) add("minor", `${noDriver.length === 1 ? "1 activity has" : `${noDriver.length} activities have`} no cost driver: ${list(noDriver)}. A share says where the cost is. The driver says what moves it.`);

  return {
    title: text(input.title) ?? "Value chain",
    unit: mode === "share" ? "% of cost" : text(input.unit),
    mode,
    totalCost,
    statedTotal,
    allocated,
    unallocated,
    unallocatedShare: round(gapShare),
    gapNote: text(input.gapNote),
    activities: activities.map(({ ahead, ...activity }) => activity),
    byRating,
    byType,
    largest: { name: largest.name, cost: largest.cost, share: largest.share },
    checks,
    passed: !checks.some((check) => check.level !== "minor"),
    notChecked: "Whether the activities are the right ones for the industry, whether each rating is right, and the linkages between activities.",
  };
}

export function toWorkbook(result) {
  const bold = (value) => ({ value, style: "bold" });
  const last = result.activities.length + 1;
  const total = last + 1;
  const costs = `Activities!C2:C${last}`;
  const activities = [
    ["Activity", "Type", `Cost (${result.unit ?? "no unit given"})`, "Share of cost", "Rating", "Benchmark", "Evidence", "Cost drivers", "Value drivers"].map(bold),
    ...result.activities.map((activity, index) => [activity.name, activity.type, { value: activity.cost, style: "decimal" }, { formula: `C${index + 2}/Summary!$B$4`, value: activity.share, style: "percent" }, activity.rating, activity.benchmark, activity.evidence, activity.costDrivers, activity.valueDrivers]),
    [bold("Total of the activities"), null, { formula: `SUM(C2:C${last})`, value: result.allocated, style: "decimal" }, { formula: `C${total}/Summary!$B$4`, value: round(result.allocated / result.totalCost), style: "percent" }],
  ];
  const grouped = (label, column, word, group, at) => [label, { formula: `COUNTIF(Activities!${column}2:${column}${last},"${word}")`, value: group.activities }, { formula: `SUMIF(Activities!${column}2:${column}${last},"${word}",${costs})`, value: group.cost, style: "decimal" }, { formula: `C${at}/$B$4`, value: group.share, style: "percent" }];
  const summary = [
    [bold(`${result.title}: summary`)],
    ["Unit", result.unit ?? "Not given"],
    [],
    ["Total cost", result.statedTotal ? { value: result.totalCost, style: "decimal" } : { formula: `Activities!C${total}`, value: result.totalCost, style: "decimal" }],
    ["Total of the activities", { formula: `Activities!C${total}`, value: result.allocated, style: "decimal" }],
    ["In no activity", { formula: "B4-B5", value: result.unallocated, style: "decimal" }],
    ["Share in no activity", { formula: "B6/B4", value: result.unallocatedShare, style: "percent" }],
    [],
    [bold("Rating"), bold("Activities"), bold("Cost"), bold("Share of cost")],
    grouped(labels.advantage, "E", "advantage", result.byRating.advantage, 10),
    grouped(labels.parity, "E", "parity", result.byRating.parity, 11),
    grouped(labels.leakage, "E", "leakage", result.byRating.leakage, 12),
    grouped(labels["not rated"], "E", "not rated", result.byRating.notRated, 13),
    [],
    [bold("Type"), bold("Activities"), bold("Cost"), bold("Share of cost")],
    grouped("Primary", "B", "primary", result.byType.primary, 16),
    grouped("Support", "B", "support", result.byType.support, 17),
    [],
    ["Largest activity", result.largest.name, { formula: `MAX(${costs})`, value: result.largest.cost, style: "decimal" }, { formula: "C19/$B$4", value: result.largest.share, style: "percent" }],
    [],
    [bold("Checks")],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  return workbook([
    { name: "Summary", rows: summary, widths: [26, 22, 14, 14] },
    { name: "Activities", rows: activities, widths: [30, 10, 18, 14, 12, 50, 50, 36, 36] },
  ]);
}

runCli(import.meta.url, "node scripts/value-chain.mjs <chain.json> [--out <file.xlsx>]", (input, out) => {
  const result = compute(readJson(input));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});
