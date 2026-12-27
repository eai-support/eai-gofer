#!/usr/bin/env node
// Check a problem statement worksheet, and write the framing as a one-page table.
//
//   node scripts/problem-framing.mjs <framing.json> [--out <framing.csv>]
//
// Input:
//   {
//     "decision": "Whether to fund a redesign of business account opening in the 2027 budget",
//     "decisionMaker": "Chief operating officer",
//     "keyQuestion": "How can we cut the time to open a business account from 23 days to 10 days by 30 September 2027?",
//     "context": "Two competitors now open accounts in under a week.",
//     "inScope": ["Business current accounts", "Identity and credit checks"],
//     "outOfScope": ["Personal accounts", "Lending products"],
//     "successCriteria": [{ "measure": "Median days from application to open account", "target": "10 days", "by": "2027-09-30" }],
//     "constraints": ["No change to the anti-money-laundering policy"],
//     "stakeholders": ["Head of compliance", "Head of business banking"],
//     "deadline": "2027-02-26",
//     "openQuestions": ["Is the 23 days a median or a mean?"]
//   }
// Required: keyQuestion. Every other field can be empty; an empty field is a finding.
// Each list can also be given as one string. A success criterion is { measure, target, by }; target holds the number and by holds the date.
// The script reads the words. It reports: a key question that is not one question, that names no measure, no subject or no time,
// or that already holds the solution (such as "How do we implement ..."); no decision or decision maker; success criteria with
// no number or no date; and empty constraints, scope or stakeholders.
// It cannot judge whether this is the right question, or whether the decision maker agrees with it.
// With --out it writes the worksheet as a CSV table of two columns. It prints the results as JSON.
// Exit code 1 means the input cannot be read. A "blocker" finding means do not start the analysis on this framing.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { csvTable, isEmpty, stopWordsWith } from "../../../lib/text.mjs";

const month = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const timeWords = new RegExp(`\\b(?:(?:\\d{1,2} )?(?:${month})(?: \\d{4})?|\\d{4}-\\d{2}-\\d{2}|(?:19|20)\\d{2}|fy ?\\d{2,4}|q[1-4](?: \\d{4})?|h[12](?: \\d{4})?|(?:within|in|over|for) (?:the next )?(?:\\d+|one|two|three|four|five|six|twelve|eighteen) (?:days?|weeks?|months?|quarters?|years?)|(?:this|next) (?:month|quarter|year|financial year)|year end)\\b`, "gi");
const hasTime = (value) => new RegExp(timeWords.source, "i").test(value);
const solutionVerbs = "implement|deploy|roll out|rollout|install|adopt|introduce|launch|migrate to|move to|switch to|set up|procure|buy|build";
const hiddenSolution = new RegExp(`^(?:how|when|where)\\b.{0,40}?\\b(${solutionVerbs})\\b|^(?:what|which)\\b.{0,60}?\\b(?:best|right|fastest|quickest) (?:way|approach|plan|vendor|tool|platform|system) to (${solutionVerbs})\\b`, "i");
const vagueWords = new Set("performance things thing situation business company results result improve improvement better best fix sort address issue issues problem problems challenge challenges optimise optimisation strategy future growth success".split(" "));
const stopWords = stopWordsWith("can could its less many more much should than us without");
const groupWords = /\b(team|teams|committee|board|leadership|management|department|group|everyone|exco|executives?|stakeholders)\b/i;

export const cannotJudge = [
  "Whether this is the right question: whether a clear answer would change the decision.",
  "Whether the decision maker has agreed the question, the scope and the success criteria.",
  "Whether the scope leaves out something the answer needs.",
];

const toList = (value, name) => {
  if (isEmpty(value)) return [];
  if (Array.isArray(value)) return value.filter((item) => !isEmpty(item)).map((item) => (typeof item === "string" ? item.trim() : item));
  if (typeof value === "string") return [value.trim()];
  throw new Error(`"${name}" must be a list, such as ["First item", "Second item"].`);
};

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error('The input must be a JSON object with a "keyQuestion".');
  if (isEmpty(input.keyQuestion) || typeof input.keyQuestion !== "string") throw new Error('Give "keyQuestion": the one question this work must answer.');
  const text = (value) => (isEmpty(value) ? "" : String(value).trim());
  const question = input.keyQuestion.trim();
  const lists = Object.fromEntries(["inScope", "outOfScope", "constraints", "stakeholders", "openQuestions"].map((name) => [name, toList(input[name], name).map(String)]));
  const criteria = toList(input.successCriteria, "successCriteria").map((item, index) => {
    if (typeof item === "string") return { measure: item, target: "", by: "" };
    if (!item || typeof item !== "object" || isEmpty(item.measure)) throw new Error(`Success criterion ${index + 1} has no measure. Give { "measure": ..., "target": ..., "by": ... }.`);
    return { measure: text(item.measure), target: text(item.target), by: text(item.by) };
  });

  const checks = [];
  const add = (level, field, message) => checks.push({ level, field, message });

  // The key question: one question, with a measure, a subject and a time, and no solution inside it.
  const marks = (question.match(/\?/g) ?? []).length;
  const joined = /\b(and|or)\s+(how|what|why|which|where|when|who|should|can|could|do|does|is|are|will)\b/i.test(question);
  if (marks === 0) add("major", "Key question", "The key question does not end with a question mark. Write one question, not a topic.");
  if (marks > 1 || joined) add("blocker", "Key question", "The key question holds more than one question. Choose the one the decision needs; move the others to open questions or to the issue tree.");
  const solution = question.match(hiddenSolution);
  if (solution) add("blocker", "Key question", `The key question already holds the solution: "${(solution[1] ?? solution[2]).toLowerCase()}". Ask for the outcome the solution is meant to give, and treat the solution as one option.`);
  const times = question.match(timeWords) ?? [];
  const withoutTime = question.replace(timeWords, " ");
  const hasMeasure = /\d/.test(withoutTime);
  if (!hasMeasure) add("major", "Key question", "The key question names no measure with a number. Say what must move, from what value to what value.");
  if (!times.length) add("major", "Key question", "The key question names no time. Say by when.");
  const content = withoutTime.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter((word) => word.length > 2 && !stopWords.has(word));
  const specific = content.filter((word) => !vagueWords.has(word));
  if (specific.length < 2) add("major", "Key question", `The key question names no clear subject${content.length ? `: "${content.join(" ")}" could mean anything` : ""}. Name the product, unit, customer group or process.`);

  if (!text(input.decision)) add("major", "Decision", "No decision is stated. Say what will be decided with the answer; if nothing will, reframe the question.");
  const maker = text(input.decisionMaker);
  if (!maker) add("major", "Decision maker", "No decision maker is named. Name the one person who decides.");
  else if (groupWords.test(maker)) add("minor", "Decision maker", `"${maker}" is a group. Name the one person who decides, or the person who chairs it.`);

  if (!criteria.length) add("major", "Success criteria", "There are no success criteria. Give at least one measure with a number and a date.");
  for (const item of criteria) {
    const hasNumber = /\d/.test(item.target) || (!item.target && /\d/.test(item.measure.replace(timeWords, " ")));
    const hasDate = Boolean(item.by) || hasTime(item.measure) || hasTime(item.target);
    if (!hasNumber) add("major", "Success criteria", `"${item.measure}" has no number. Give the target value.`);
    if (!hasDate) add("major", "Success criteria", `"${item.measure}" has no date. Say by when.`);
  }
  if (!lists.constraints.length) add("major", "Constraints", "No constraint is listed. Ask what must not change, and what budget and time are fixed. If there is truly none, write that the decision maker confirmed it.");
  if (!lists.inScope.length) add("major", "In scope", "Nothing is listed as in scope.");
  if (!lists.outOfScope.length) add("major", "Out of scope", "Nothing is listed as out of scope. Name what the reader might expect and will not get.");
  const same = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const item of lists.inScope) if (lists.outOfScope.some((other) => same(other) === same(item))) add("blocker", "Scope", `"${item}" is both in scope and out of scope.`);
  if (!lists.stakeholders.length) add("major", "Stakeholders", "No stakeholder is listed. Name who is affected and who holds the facts.");
  else if (lists.stakeholders.length === 1 && maker && same(lists.stakeholders[0]) === same(maker)) add("minor", "Stakeholders", "The only stakeholder is the decision maker. Name who is affected and who holds the facts.");
  if (!text(input.context)) add("minor", "Context", "There is no context. Say what triggered the request: why now.");
  if (!text(input.deadline)) add("minor", "Deadline", "There is no deadline for the answer.");

  const count = (level) => checks.filter((check) => check.level === level).length;
  const join = (list) => list.join("; ");
  return {
    worksheet: [
      ["Decision and decision maker", [text(input.decision), maker].filter(Boolean).join(". Decided by: ")],
      ["Key question", question],
      ["Context", text(input.context)],
      ["In scope", join(lists.inScope)],
      ["Out of scope", join(lists.outOfScope)],
      ["Success criteria", join(criteria.map((item) => [item.measure, item.target && `: ${item.target}`, item.by && ` by ${item.by}`].filter(Boolean).join("")))],
      ["Constraints", join(lists.constraints)],
      ["Stakeholders", join(lists.stakeholders)],
      ["Deadline", text(input.deadline)],
      ["Open questions", join(lists.openQuestions)],
    ].map(([field, content]) => ({ field, content })),
    keyQuestion: { text: question, hasMeasure, time: times.map((item) => item.trim()), hasSubject: specific.length >= 2 },
    checks,
    counts: { blocker: count("blocker"), major: count("major"), minor: count("minor") },
    passed: count("blocker") + count("major") === 0,
    cannotJudge,
  };
}

export const worksheetTable = (result) => csvTable([["Field", "Content"], ...result.worksheet.map((row) => [row.field, row.content || "[Not given]"])]);

runCli(import.meta.url, "node scripts/problem-framing.mjs <framing.json> [--out <framing.csv>]", (text, out) => {
  if (out && !out.toLowerCase().endsWith(".csv")) throw new Error("Give --out a file name that ends with .csv. The worksheet is a CSV table.");
  const result = compute(readJson(text));
  if (out) {
    writeFileSync(out, worksheetTable(result));
    result.file = out;
  }
  return result;
});
