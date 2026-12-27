#!/usr/bin/env node
// Check a hypothesis map, one row per issue-tree leaf, and write the workplan table in test order.
//
//   node scripts/hypothesis-map.mjs <map.json> [--out <workplan.csv>]
//
// Input:
//   {
//     "keyQuestion": "Why did gross margin fall 3 points this year?",
//     "dayOneAnswer": "Margin fell because hours per site rose on the sites won in 2025.",
//     "leaves": [
//       { "id": "2.1", "question": "Did hours per site rise?",
//         "hypothesis": "Hours per site rose by more than 10% on the sites won in 2025.",
//         "disprovedIf": "Hours per site on those sites rose by less than 5%.",
//         "analysis": "Compare hours per site by year won", "dataSource": "Timesheet system, 2024 to 2026",
//         "priority": "High", "owner": "Operations analyst", "due": "2027-01-15" }
//     ]
//   }
// Required: keyQuestion, and "leaves" with an id for each leaf. Every other field can be empty; an empty field is a finding.
// priority: "High", "Medium" or "Low". due: a date as YYYY-MM-DD. "TBC", "TBD", "?" and "n/a" count as empty.
// The script reads the words. It cannot judge whether a hypothesis is likely, whether the analysis tests it,
// or whether the priority is right. Those stay with the author.
// With --out it writes the workplan as a CSV file: High priority first, then by due date.
// It prints the results as JSON. Exit code 1 means the input cannot be read. A "blocker" finding means do not present the map.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { csvTable, isEmpty } from "../../../lib/text.mjs";

const priorities = ["High", "Medium", "Low"];
const questionStart = /^(is|are|was|were|do|does|did|has|have|can|could|should|would|will|what|why|how|which|who|where|when|whether)\b/i;
const cannotBeFalse = /\b(may|might|could|possibly|perhaps|potentially|plays? a role|played a role|a factor|factors|is important|are important|is key|matters?|is an issue|are an issue|to some extent|in part|partly|contribut\w+|needs? to be|should be)\b/i;
const vagueSource = /^(data|internal data|finance|finance data|the system|systems?|reports?|various|interviews?|research|desk research|analysis)$/i;
const teamWords = /\b(team|teams|department|dept|committee|group|board|everyone|all)\b|^(finance|operations|sales|marketing|hr|it)$/i;

export const cannotJudge = [
  "Whether each hypothesis is the likely answer for its leaf.",
  "Whether the analysis named would test the hypothesis.",
  "Whether the priority reflects the effect on the day one answer and the ease of the test.",
];

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error('The input must be a JSON object with "keyQuestion" and a "leaves" list.');
  if (isEmpty(input.keyQuestion)) throw new Error('Give "keyQuestion": the question at the top of the issue tree.');
  if (!Array.isArray(input.leaves) || !input.leaves.length) throw new Error('Give "leaves": a list with one entry for each leaf of the issue tree.');
  const seen = new Set();
  const text = (value) => (isEmpty(value) ? "" : String(value).trim());
  const rows = input.leaves.map((leaf, index) => {
    if (!leaf || typeof leaf !== "object" || isEmpty(leaf.id)) throw new Error(`Leaf ${index + 1} has no id. Give each leaf its number from the issue tree, such as "2.1".`);
    const id = String(leaf.id).trim();
    if (seen.has(id)) throw new Error(`Two leaves have the id "${id}". Give one row for each leaf.`);
    seen.add(id);
    const priority = text(leaf.priority);
    const match = priorities.find((item) => item.toLowerCase() === priority.toLowerCase());
    if (priority && !match) throw new Error(`Leaf ${id} has the priority "${priority}". Use "High", "Medium" or "Low".`);
    const due = text(leaf.due);
    if (due && !(/^\d{4}-\d{2}-\d{2}$/.test(due) && !Number.isNaN(Date.parse(due)))) throw new Error(`Leaf ${id} has the due date "${due}". Give a date as YYYY-MM-DD.`);
    return { id, question: text(leaf.question), hypothesis: text(leaf.hypothesis), disprovedIf: text(leaf.disprovedIf), analysis: text(leaf.analysis), dataSource: text(leaf.dataSource), priority: match ?? "", owner: text(leaf.owner), due };
  });

  const checks = [];
  const add = (level, leaf, message) => checks.push({ level, leaf, message });
  const dayOne = text(input.dayOneAnswer);
  if (!dayOne) add("major", "day one answer", "There is no day one answer. Write the most likely answer to the key question first; each hypothesis says what must be true at its leaf if that answer holds.");
  else if (dayOne.endsWith("?") || questionStart.test(dayOne)) add("major", "day one answer", "The day one answer is a question. Write it as a statement that can be wrong.");
  for (const row of rows) {
    if (!row.hypothesis) {
      add("blocker", row.id, "This leaf has no hypothesis. Write one, even when it is that nothing changed here.");
    } else {
      if (row.hypothesis.endsWith("?") || questionStart.test(row.hypothesis)) add("major", row.id, "The hypothesis is a question. Write the answer you expect, as a statement.");
      else if (row.hypothesis.split(/\s+/).length < 4) add("major", row.id, `"${row.hypothesis}" names a topic. Write a statement with a direction, such as what rose or fell and where.`);
      const soft = row.hypothesis.replace(/\bMay\b/g, "").match(cannotBeFalse);
      if (soft) add("major", row.id, `The hypothesis cannot be false: "${soft[0]}" is true whatever the data shows. Write what changed, by how much and where.`);
      if (!row.disprovedIf) add("major", row.id, "Nothing says what result would disprove the hypothesis. Write the result that would make you drop it.");
      else if (!/\d/.test(row.disprovedIf)) add("minor", row.id, "The result that would disprove the hypothesis has no number. Give a threshold where you can.");
    }
    if (!row.analysis) add("major", row.id, "No analysis is named. Name the one analysis that tests the hypothesis.");
    if (!row.dataSource) add("major", row.id, row.analysis ? "The analysis has no data source. Name the system, report or people that hold the data." : "No data source is named.");
    else if (vagueSource.test(row.dataSource)) add("minor", row.id, `"${row.dataSource}" does not say where the data is. Name the system or report, and the period.`);
    if (!row.owner) add("major", row.id, "No owner is named. One person answers for each test.");
    else if (teamWords.test(row.owner)) add("minor", row.id, `The owner "${row.owner}" is a group. Name one person or role.`);
    if (!row.priority) add("major", row.id, "The priority is not set. Rate it High, Medium or Low.");
    if (!row.due) add("minor", row.id, "There is no due date.");
  }
  const rated = rows.filter((row) => row.priority);
  const high = rated.filter((row) => row.priority === "High").length;
  if (rated.length >= 3 && high === rated.length) add("major", "all", `All ${rated.length} leaves are High priority, so the plan has no order. Keep High for the tests that can change the day one answer and are quick to run.`);
  else if (rated.length >= 4 && high * 2 > rated.length) add("minor", "all", `${high} of ${rated.length} leaves are High priority. Check that each one can change the day one answer.`);

  const rank = (row) => (row.priority ? priorities.indexOf(row.priority) : priorities.length);
  const workplan = rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => rank(a.row) - rank(b.row) || (a.row.due || "9999").localeCompare(b.row.due || "9999") || a.index - b.index)
    .map(({ row }, index) => ({ order: index + 1, ...row }));
  const count = (level) => checks.filter((check) => check.level === level).length;
  return {
    keyQuestion: String(input.keyQuestion).trim(),
    dayOneAnswer: dayOne,
    leaves: rows.length,
    priorityCounts: { high, medium: rated.filter((row) => row.priority === "Medium").length, low: rated.filter((row) => row.priority === "Low").length, notSet: rows.length - rated.length },
    workplan,
    checks,
    counts: { blocker: count("blocker"), major: count("major"), minor: count("minor") },
    passed: count("blocker") + count("major") === 0,
    cannotJudge,
  };
}

export const workplanTable = (result) => csvTable([["#", "Leaf", "Hypothesis", "Disproved if", "Analysis", "Data source", "Priority", "Owner", "Due"], ...result.workplan.map((row) => [row.order, row.id, row.hypothesis, row.disprovedIf, row.analysis, row.dataSource, row.priority, row.owner, row.due])]);

runCli(import.meta.url, "node scripts/hypothesis-map.mjs <map.json> [--out <workplan.csv>]", (text, out) => {
  if (out && !out.toLowerCase().endsWith(".csv")) throw new Error("Give --out a file name that ends with .csv. The workplan is a CSV table.");
  const result = compute(readJson(text));
  if (out) {
    writeFileSync(out, workplanTable(result));
    result.file = out;
  }
  return result;
});
