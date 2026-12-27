import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, loadScript, runShipped, workedExample } from "./helpers/methods.mjs";

const framing = await loadScript("problem-framing", "problem-framing.mjs");
const example = workedExample("problem-framing");
const [draft, good] = [...example.matchAll(/```json\n([\s\S]*?)```/g)].map((match) => JSON.parse(match[1]));
const change = (edit) => {
  const input = JSON.parse(JSON.stringify(good));
  edit(input);
  return framing.compute(input);
};
const ask = (keyQuestion) => change((input) => { input.keyQuestion = keyQuestion; });
const has = (result, level, field, message) => result.checks.some((check) => check.level === level && check.field === field && message.test(check.message));

test("the framing check passes the worksheet of its worked example and writes the table it shows", () => {
  const result = framing.compute(good);
  assert.deepEqual([result.checks.length, result.passed], [0, true]);
  assert.deepEqual(result.keyQuestion, { text: good.keyQuestion, hasMeasure: true, time: ["30 September 2027"], hasSubject: true });
  assert.deepEqual(result.worksheet.map((row) => row.field), ["Decision and decision maker", "Key question", "Context", "In scope", "Out of scope", "Success criteria", "Constraints", "Stakeholders", "Deadline", "Open questions"]);
  // By another route: every item of the input appears in the row for its field, and the example shows each row.
  for (const [field, key] of [["In scope", "inScope"], ["Out of scope", "outOfScope"], ["Constraints", "constraints"], ["Stakeholders", "stakeholders"], ["Open questions", "openQuestions"]]) {
    const row = result.worksheet.find((item) => item.field === field);
    for (const item of good[key]) assert.ok(row.content.includes(item), item);
    assert.equal(row.content.split("; ").length, good[key].length, field);
  }
  for (const row of result.worksheet) assert.ok(example.includes(`| ${row.field} | ${row.content} |`), row.field);
  assert.equal(result.cannotJudge.length, 3);
});

test("the framing check fails the first draft of its worked example", () => {
  const result = framing.compute(draft);
  assert.equal(result.passed, false);
  assert.deepEqual(result.counts, { blocker: 1, major: 9, minor: 3 });
  assert.ok(has(result, "blocker", "Key question", /already holds the solution: "implement"/));
  assert.ok(has(result, "major", "Key question", /no measure with a number/));
  assert.ok(has(result, "major", "Key question", /names no time/));
  assert.ok(has(result, "major", "Decision", /No decision is stated/));
  assert.ok(has(result, "minor", "Decision maker", /"Leadership team" is a group/));
  for (const measure of ["Faster onboarding", "Happier customers"]) {
    assert.ok(has(result, "major", "Success criteria", new RegExp(`"${measure}" has no number`)));
    assert.ok(has(result, "major", "Success criteria", new RegExp(`"${measure}" has no date`)));
  }
  assert.ok(has(result, "major", "Constraints", /No constraint is listed/));
  assert.ok(has(result, "major", "Out of scope", /Nothing is listed as out of scope/));
  assert.ok(has(result, "minor", "Stakeholders", /only stakeholder is the decision maker/));
  assert.ok(has(result, "minor", "Deadline", /no deadline/));
  // The script cannot see two topics joined by a plain "and", and the example says so.
  assert.ok(!has(result, "blocker", "Key question", /more than one question/));
  assert.match(framing.worksheetTable(result), /\n"Out of scope","\[Not given\]"\n/);
});

test("each check on the key question fires on a question made to trigger it", () => {
  // The model question in the method file passes.
  assert.equal(ask("How can we raise EBIT margin from 8% to 12% by FY27 without cutting R&D?").checks.length, 0);
  for (const question of ["How do we implement the new CRM for 400 sales staff by June 2027?", "How should we roll out self-service kiosks to 40 branches by Q3 2027?", "What is the best way to migrate to the cloud for 200 systems in 2027?", "How can we deploy 30 chatbots in the service centre within 6 months?"]) assert.ok(has(ask(question), "blocker", "Key question", /already holds the solution/), question);
  for (const question of ["How can we cut churn from 9% to 6% by June 2027, and which segments lose most customers?", "Why did churn rise to 9% in 2026? What will cut it to 6%?"]) assert.ok(has(ask(question), "blocker", "Key question", /more than one question/), question);
  assert.ok(has(ask("Cutting churn from 9% to 6% by June 2027"), "major", "Key question", /does not end with a question mark/));
  const noMeasure = ask("How can we cut account opening time by September 2027?");
  assert.ok(has(noMeasure, "major", "Key question", /no measure with a number/));
  assert.equal(noMeasure.keyQuestion.hasMeasure, false, "the year in the date is not a measure");
  assert.ok(has(ask("How can we cut account opening time from 23 days to 10 days?"), "major", "Key question", /names no time/));
  for (const [question, time] of [["by FY27", "FY27"], ["by Q3 2027", "Q3 2027"], ["within 18 months", "within 18 months"], ["by 2027-09-30", "2027-09-30"], ["by March 2027", "March 2027"]]) assert.deepEqual(ask(`How can we cut account opening time from 23 days to 10 days ${question}?`).keyQuestion.time, [time]);
  const vague = ask("How can we improve performance by 10% by 2027?");
  assert.ok(has(vague, "major", "Key question", /no clear subject: "improve performance" could mean anything/));
  assert.equal(vague.keyQuestion.hasSubject, false);
});

test("each check on the other fields fires on a worksheet made to trigger it, and not on the good one", () => {
  const without = (field) => change((input) => { input[field] = Array.isArray(input[field]) ? [] : ""; });
  assert.ok(has(without("decision"), "major", "Decision", /No decision is stated/));
  assert.ok(has(without("decisionMaker"), "major", "Decision maker", /No decision maker is named/));
  assert.ok(has(change((input) => { input.decisionMaker = "Executive committee"; }), "minor", "Decision maker", /is a group/));
  assert.ok(has(without("successCriteria"), "major", "Success criteria", /no success criteria/));
  assert.ok(has(change((input) => { input.successCriteria[0].target = "lower"; }), "major", "Success criteria", /"Median days from application to open account" has no number/));
  assert.ok(has(change((input) => { input.successCriteria[1].by = ""; }), "major", "Success criteria", /"Share of applicants who give up before the account opens" has no date/));
  // A criterion given as one sentence passes when it holds a number and a date.
  assert.equal(change((input) => { input.successCriteria = ["Median time to open an account is 10 days by September 2027"]; }).checks.length, 0);
  assert.ok(has(change((input) => { input.successCriteria = "Median time to open an account is 10 days"; }), "major", "Success criteria", /has no date/));
  assert.ok(has(without("constraints"), "major", "Constraints", /No constraint is listed/));
  assert.ok(has(change((input) => { input.constraints = ["TBC"]; }), "major", "Constraints", /No constraint is listed/));
  assert.ok(has(without("inScope"), "major", "In scope", /Nothing is listed as in scope/));
  assert.ok(has(without("outOfScope"), "major", "Out of scope", /Nothing is listed as out of scope/));
  assert.ok(has(change((input) => { input.inScope.push("personal accounts"); }), "blocker", "Scope", /"personal accounts" is both in scope and out of scope/));
  assert.ok(has(without("stakeholders"), "major", "Stakeholders", /No stakeholder is listed/));
  assert.ok(has(change((input) => { input.stakeholders = ["Chief operating officer"]; }), "minor", "Stakeholders", /only stakeholder is the decision maker/));
  assert.ok(has(without("context"), "minor", "Context", /no context/));
  assert.ok(has(without("deadline"), "minor", "Deadline", /no deadline/));
  assert.equal(without("openQuestions").checks.length, 0, "open questions are not required");
  assert.equal(framing.compute(good).checks.length, 0);
});

test("the framing check refuses input it cannot read", () => {
  assert.throws(() => framing.compute(null), /JSON object/);
  assert.throws(() => framing.compute({ decision: "Fund it" }), /Give "keyQuestion"/);
  assert.throws(() => change((input) => { input.inScope = 3; }), /"inScope" must be a list/);
  assert.throws(() => change((input) => { input.successCriteria = [{ target: "10 days" }]; }), /Success criterion 1 has no measure/);
});

test("the framing script runs from the command line and writes the one-page table", () => {
  const plain = runShipped("problem-framing", "problem-framing.mjs", { "framing.json": good }, ["framing.json"]);
  const withFile = runShipped("problem-framing", "problem-framing.mjs", { "framing.json": good }, ["framing.json", "--out", "framing.csv"]);
  const again = runShipped("problem-framing", "problem-framing.mjs", { "framing.json": good }, ["framing.json", "--out", "framing.csv"]);
  const weak = runShipped("problem-framing", "problem-framing.mjs", { "framing.json": draft }, ["framing.json"]);
  const broken = runShipped("problem-framing", "problem-framing.mjs", { "framing.json": "{" }, ["framing.json"]);
  const wrongFile = runShipped("problem-framing", "problem-framing.mjs", { "framing.json": good }, ["framing.json", "--out", "framing.xlsx"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().passed, true);
    assert.equal(plain.json().file, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    const table = withFile.read("framing.csv").toString();
    assert.equal(table, framing.worksheetTable(framing.compute(good)));
    assert.ok(withFile.read("framing.csv").equals(again.read("framing.csv")), "the same bytes on two runs");
    const rows = table.trim().split("\n");
    assert.equal(rows.length, 11);
    assert.equal(rows[0], '"Field","Content"');
    assert.equal(rows[9], '"Deadline","2027-02-26"');
    assert.equal(weak.status, 0, "a weak framing is a result, not an error");
    assert.equal(weak.json().passed, false);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(wrongFile.status, 1);
    assert.match(wrongFile.stderr, /ends with \.csv/);
  } finally {
    for (const run of [plain, withFile, again, weak, broken, wrongFile]) cleanUp(run);
  }
});

test("the framing worked example quotes what the script returns", () => {
  assert.match(example, /13 findings on this draft and does not pass it: 1 blocker, 9 major and 3 minor/);
  assert.match(example, /with the time as "30 September 2027"/);
});
