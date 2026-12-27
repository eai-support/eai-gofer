#!/usr/bin/env node
// Check a stakeholder map, and write a workbook with the grid and the quadrant of each stakeholder, and an engagement plan as CSV.
//
//   node scripts/stakeholder-map.mjs <stakeholders.json> [--out <file.xlsx>]
//
// Input:
//   {
//     "title": "Shared service centre", "threshold": 4, "maxPerOwner": 5,
//     "stakeholders": [
//       { "name": "Chief financial officer", "type": "person", "influence": 5, "influenceBasis": "Signs the budget.",
//         "interest": "High", "interestBasis": "Her cost target depends on it.", "stance": 1, "neededStance": 2,
//         "concerns": "Service quality in the first quarter.", "action": "Brief each month on service levels.", "owner": "Programme director" }
//     ]
//   }
// Required for each stakeholder: name, influence and interest.
// influence, interest: a score from 1 to 5, or "Low" (1), "Medium" (3) or "High" (5). A score at or above threshold (default 4) is high.
// influenceBasis, interestBasis: the fact behind each score. stance, neededStance: a whole number from -2 (opposed) to +2 (champion).
// type (optional): "person", "body" (a board, committee or union that decides as one) or "group". A group is a finding.
// action, owner: what will be done and the one person who does it. maxPerOwner (default 5): more "manage closely" stakeholders than this for one owner is a finding.
// Quadrants: 1 manage closely (high influence, high interest), 2 keep satisfied (high influence), 3 keep informed (high interest), 4 monitor.
// With --out it writes the workbook, and the engagement plan beside it with the ending .csv.
// It prints the results as JSON. Exit code 1 means the input cannot be read. A "blocker" check means do not present the map.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { csvTable } from "../../../lib/text.mjs";
import { workbook } from "../../../lib/xlsx.mjs";

const words = { low: 1, medium: 3, high: 5 };
const approaches = ["Manage closely", "Keep satisfied", "Keep informed", "Monitor"];
const groupWords = /\b(staff|employees|workforce|everyone|users|customers|managers|teams?|departments?|suppliers|clients|colleagues|agents|engineers|drivers|nurses|workers|people)\b/i;
const bodyWords = /\b(board|committee|council|union|forum|regulator|authority|panel)\b/i;
const roleWords = /\b(head|director|manager|lead|leader|officer|chief|chair|supervisor|president|partner|secretary|representative|steward)\b/i;
const blank = (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "");
const same = (text) => String(text).toLowerCase().replace(/\s+/g, " ").trim();
const signed = (value) => (value > 0 ? `+${value}` : String(value));

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error('The input must be a JSON object with a "stakeholders" list.');
  if (!Array.isArray(input.stakeholders) || !input.stakeholders.length) throw new Error('Give "stakeholders": a list with one entry for each stakeholder.');
  const threshold = input.threshold ?? 4;
  if (!(typeof threshold === "number" && threshold > 1 && threshold <= 5)) throw new Error("threshold must be a score above 1 and up to 5, such as 4. A score at or above it is high.");
  const maxPerOwner = input.maxPerOwner ?? 5;
  if (!(Number.isInteger(maxPerOwner) && maxPerOwner >= 1)) throw new Error("maxPerOwner must be a whole number of 1 or more, such as 5.");

  const seen = new Set();
  const text = (value) => (blank(value) ? null : String(value).trim());
  const stakeholders = input.stakeholders.map((item, index) => {
    if (!item || typeof item !== "object" || blank(item.name)) throw new Error(`Stakeholder ${index + 1} has no name.`);
    const name = String(item.name).trim();
    if (seen.has(same(name))) throw new Error(`Two stakeholders are named "${name}". Give each one row.`);
    seen.add(same(name));
    const score = (field) => {
      const value = typeof item[field] === "string" ? words[item[field].trim().toLowerCase()] ?? Number(item[field].trim() || NaN) : item[field];
      if (blank(item[field])) throw new Error(`"${name}" has no ${field} score. Give a score from 1 to 5, or "Low", "Medium" or "High".`);
      if (!(typeof value === "number" && value >= 1 && value <= 5)) throw new Error(`"${name}" has the ${field} score "${item[field]}". Give a score from 1 to 5, or "Low", "Medium" or "High".`);
      return value;
    };
    const stance = (field) => {
      if (blank(item[field])) return null;
      if (!(Number.isInteger(item[field]) && item[field] >= -2 && item[field] <= 2)) throw new Error(`"${name}" has the ${field} "${item[field]}". Give a whole number from -2 (opposed) to 2 (champion).`);
      return item[field];
    };
    if (!blank(item.type) && !["person", "body", "group"].includes(item.type)) throw new Error(`"${name}" has the type "${item.type}". Use "person", "body" or "group".`);
    const influence = score("influence");
    const interest = score("interest");
    const quadrant = influence >= threshold ? (interest >= threshold ? 1 : 2) : interest >= threshold ? 3 : 4;
    const current = stance("stance");
    const needed = stance("neededStance");
    return { name, type: text(item.type), influence, interest, influenceBasis: text(item.influenceBasis), interestBasis: text(item.interestBasis), quadrant, approach: approaches[quadrant - 1], stance: current, neededStance: needed, gap: current === null || needed === null ? null : needed - current, concerns: text(item.concerns), action: text(item.action), owner: text(item.owner) };
  });

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  for (const item of stakeholders) {
    const noBasis = [item.influenceBasis ? null : `influence score of ${item.influence}`, item.interestBasis ? null : `interest score of ${item.interest}`].filter(Boolean);
    if (noBasis.length) add("major", `"${item.name}": the ${noBasis.join(" and the ")} ${noBasis.length === 1 ? "has" : "have"} no basis. State the fact behind ${noBasis.length === 1 ? "it" : "each"}, such as what the stakeholder signs, controls or loses.`);
    const missing = [item.action ? null : "action", item.owner ? null : "owner"].filter(Boolean);
    const high = item.influence >= threshold;
    if (high && item.stance !== null && item.stance < 0 && missing.length) add("blocker", `"${item.name}" has high influence, opposes the initiative (stance ${item.stance}) and has no ${missing.join(" and no ")}. An opponent with power and no plan can stop the work. Set the action and name who does it.`);
    else if (high && missing.length) add("major", `"${item.name}" has high influence and no ${missing.join(" and no ")}. Set the action and name who does it.`);
    else if (!high && item.gap !== null && item.gap > 0 && !item.action) add("major", `"${item.name}" must move from ${signed(item.stance)} to ${signed(item.neededStance)} and has no action. Set the action, or accept the present stance.`);
    if (item.stance === null) add("major", `"${item.name}" has no stance. Say where the stakeholder stands today, from -2 (opposed) to +2 (champion), and how you know.`);
    else if (item.neededStance === null) add("minor", `"${item.name}" has no needed stance. Say what stance the initiative needs, so the gap is clear.`);
    if (item.gap !== null && item.gap >= 3) add("minor", `"${item.name}" must move ${item.gap} steps, from ${signed(item.stance)} to ${signed(item.neededStance)}. Few opponents become champions. Check whether a neutral stance is enough.`);
    if (item.type === "group") add("major", `"${item.name}" is a group. A group has no single stance and cannot be met. Name the person who speaks or decides for it, and leave the group to the change plan.`);
    else if (!item.type && groupWords.test(item.name) && !bodyWords.test(item.name) && !roleWords.test(item.name)) add("minor", `"${item.name}" reads as a group. Check that it is one person, or a body that decides as one.`);
  }
  const counts = approaches.map((_, index) => stakeholders.filter((item) => item.quadrant === index + 1).length);
  const full = counts.findIndex((count) => count === stakeholders.length);
  if (stakeholders.length >= 3 && full >= 0) add("major", `All ${stakeholders.length} stakeholders are in one quadrant: ${approaches[full].toLowerCase()}. A map that treats everyone alike sets no priority. Score each one against the others, and check who is missing.`);
  const owners = [...new Set(stakeholders.map((item) => item.owner).filter(Boolean))].map((owner) => ({ owner, stakeholders: stakeholders.filter((item) => item.owner === owner).length, manageClosely: stakeholders.filter((item) => item.owner === owner && item.quadrant === 1).length }));
  for (const item of owners) if (item.manageClosely > maxPerOwner) add("major", `"${item.owner}" owns ${item.manageClosely} stakeholders to manage closely. More than ${maxPerOwner} for one owner means some get no real attention. Share them out.`);

  // The plan, in the order to act: by quadrant, then opponents first, then the largest gap.
  const plan = [...stakeholders].sort((a, b) => a.quadrant - b.quadrant || (a.stance ?? 0) - (b.stance ?? 0) || (b.gap ?? 0) - (a.gap ?? 0));
  return {
    title: input.title ?? "Stakeholder map",
    stakeholders: stakeholders.length,
    threshold,
    maxPerOwner,
    quadrants: Object.fromEntries(approaches.map((name, index) => [name, counts[index]])),
    opponentsWithHighInfluence: stakeholders.filter((item) => item.influence >= threshold && item.stance !== null && item.stance < 0).map((item) => item.name),
    owners,
    grid: stakeholders,
    plan: plan.map((item) => item.name),
    checks,
    passed: !checks.some((check) => check.level !== "minor"),
    notChecked: "Whether each score and stance is true, whether a stakeholder is missing, and whether the action will move the stance.",
  };
}

// The engagement plan, in the order to act. Message, channel and frequency are for the author to fill in.
export function engagementPlan(result) {
  const byName = new Map(result.grid.map((item) => [item.name, item]));
  const head = ["Stakeholder", "Approach", "Influence", "Interest", "Current stance", "Needed stance", "Gap", "Concerns", "Action", "Owner", "Message", "Channel", "Frequency"];
  const rows = result.plan.map((name) => byName.get(name)).map((item) => [item.name, item.approach, item.influence, item.interest, item.stance, item.neededStance, item.gap, item.concerns, item.action, item.owner, "", "", ""]);
  return csvTable([head, ...rows]);
}

export function toWorkbook(result) {
  const bold = (value) => ({ value, style: "bold" });
  const last = result.stakeholders + 1;
  const limit = "Summary!$B$3";
  const grid = [
    ["Stakeholder", "Influence (1 to 5)", "Interest (1 to 5)", "Quadrant", "Approach", "Current stance", "Needed stance", "Gap", "Owner", "Action", "Basis of the influence score", "Basis of the interest score", "Concerns"].map(bold),
    ...result.grid.map((item, index) => {
      const at = index + 2;
      return [item.name, item.influence, item.interest, { formula: `IF(B${at}>=${limit},IF(C${at}>=${limit},1,2),IF(C${at}>=${limit},3,4))`, value: item.quadrant }, item.approach, item.stance, item.neededStance, item.gap === null ? null : { formula: `G${at}-F${at}`, value: item.gap }, item.owner, item.action, item.influenceBasis, item.interestBasis, item.concerns];
    }),
  ];
  const summary = [
    [bold(`${result.title}: summary`)],
    [],
    ["A score at or above this is high", result.threshold],
    ["Stakeholders", { formula: `COUNTA(Grid!A2:A${last})`, value: result.stakeholders }],
    [],
    [bold("Quadrant"), bold("Stakeholders"), bold("Approach")],
    ...approaches.map((name, index) => [index + 1, { formula: `COUNTIF(Grid!D2:D${last},A${index + 7})`, value: result.quadrants[name] }, `${name}: ${["high influence, high interest", "high influence, lower interest", "lower influence, high interest", "lower influence, lower interest"][index]}`]),
    [],
    ["Opponents with high influence", { formula: `COUNTIFS(Grid!B2:B${last},">="&B3,Grid!F2:F${last},"<0")`, value: result.opponentsWithHighInfluence.length }],
    ["Largest gap between current and needed stance", { formula: `MAX(0,Grid!H2:H${last})`, value: Math.max(0, ...result.grid.map((item) => item.gap ?? 0)) }],
    ['Most "manage closely" stakeholders allowed for one owner', result.maxPerOwner],
    [],
    [bold("Findings")],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  return workbook([
    { name: "Summary", rows: summary, widths: [52, 14, 46] },
    { name: "Grid", rows: grid, widths: [34, 16, 16, 10, 16, 14, 14, 8, 26, 50, 44, 44, 44] },
  ]);
}

runCli(import.meta.url, "node scripts/stakeholder-map.mjs <stakeholders.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    const plan = `${out.replace(/\.xlsx$/i, "")}.csv`;
    writeFileSync(out, toWorkbook(result));
    writeFileSync(plan, engagementPlan(result));
    result.workbook = out;
    result.planFile = plan;
  }
  return result;
});
