#!/usr/bin/env node
// Check a RACI matrix, and write a workbook with the matrix, live counts for each task and each role, and the findings.
//
//   node scripts/raci-builder.mjs <raci.json or raci.csv> [--out <file.xlsx>]
//
// JSON input:
//   {
//     "title": "Month-end close", "rolesOnly": true, "maxConsulted": 3, "maxAccountableShare": 0.5,
//     "roles": ["Finance director", "Financial controller", "Accounts payable lead"],
//     "tasks": [
//       { "task": "Approve the close calendar", "assign": { "Finance director": "A", "Financial controller": "R", "Accounts payable lead": "C" } }
//     ]
//   }
// CSV input: a header row "Task,<role>,<role>,..." and one row for each task, with the letters in the cells. It uses the defaults.
// A cell holds none, one or more of R, A, C and I, such as "R", "A/R" or "". One role can hold R and A on a task.
// roles (optional in JSON): the columns, in order. Without it, the roles are taken from the tasks in the order they appear.
// rolesOnly (default false): when true, a column that reads as a person's name is a finding.
// maxConsulted (default 3): more C than this on one task is a finding.
// maxAccountableShare (default 0.5): a role that is A on a larger share of the tasks than this, and on 3 tasks or more, is a finding.
// With --out it writes the workbook. It prints the results as JSON.
// Exit code 1 means the input cannot be read. A "blocker" check means do not present the matrix.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { cellName, columnName, workbook } from "../../../lib/xlsx.mjs";

const codes = ["R", "A", "C", "I"];
const names = { R: "Responsible", A: "Accountable", C: "Consulted", I: "Informed" };
const verbs = new Set("accept agree align allocate analyse analyze appoint approve archive assess assign audit authorise authorize book brief build calculate cancel capture check choose close collect commission communicate compile complete conduct configure confirm consolidate create decide define deliver deploy design develop distribute document draft enter escalate estimate evaluate execute file forecast gather hire hold identify implement inform inspect install investigate invoice issue launch load log maintain manage map measure migrate monitor negotiate notify onboard open order pay perform plan post prepare present prioritise prioritize process procure produce publish raise receive reconcile record recruit release remove report request resolve review run schedule select send set sign specify submit test track train transfer update upload validate verify write answer respond handle grant reject pick pack ship clean change correct fix amend edit extract import export add sort scan match store buy sell renew terminate count dispatch forward chair lead host attend screen interview shortlist certify classify price quote bill refund settle fund".split(" "));
// A word that is a verb and a noun can open an outcome, such as "Invoice approved". In a row of up to three words, the last word shows it.
const nounVerbs = new Set("plan report review audit order process test design record document schedule forecast request issue release map log file post estimate invoice brief book check load run set sign track transfer update upload count price quote bill refund fund lead chair change fix".split(" "));
const stateWords = new Set("approved signed agreed complete completed done paid sent issued delivered closed live ready held built launched received accepted confirmed trained tested migrated published submitted resolved updated installed released".split(" "));
const roleWords = new Set("manager director head lead leader officer chief chair supervisor owner controller president partner sponsor analyst clerk counsel team board committee finance legal sales marketing operations procurement hr it human resources project programme program product engineer architect administrator coordinator specialist consultant accountant auditor secretary treasurer executive ceo cfo coo cio cto steering group office department support service services customer supplier vendor security risk compliance quality data business technical general senior junior payroll accounts payable receivable warehouse transport supply chain planning planner buyer agent user users staff unit desk function internal external audit tax treasury site plant store regional national global country change delivery pmo scrum master developer designer tester nurse doctor clinician teacher process system systems account commercial".split(" "));
const round = (value, places = 4) => Math.round(value * 10 ** places) / 10 ** places;
const blank = (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "");
const same = (text) => String(text).toLowerCase().replace(/\s+/g, " ").trim();
const percent = (share) => `${round(share * 100, 1)}%`;
const readsAsPerson = (role) => {
  if (/^(mr|mrs|ms|dr|prof)\.?\s/i.test(role)) return true;
  const words = role.trim().split(/\s+/);
  return words.length >= 2 && words.length <= 3 && words.every((word) => /^[A-Z][a-z'’-]+$/.test(word) && !roleWords.has(word.toLowerCase()));
};

function csvRows(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let at = 0; at < text.length; at += 1) {
    const char = text[at];
    if (quoted) {
      if (char === '"' && text[at + 1] === '"') {
        cell += '"';
        at += 1;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[at + 1] === "\n") at += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += char;
  }
  if (cell !== "" || row.length) rows.push([...row, cell]);
  return rows.map((cells) => cells.map((item) => item.trim())).filter((cells) => cells.some(Boolean));
}

// Read the input text: JSON when it opens with a brace, CSV otherwise.
export function parse(text) {
  if (text.trim().startsWith("{") || text.trim().startsWith("[")) return readJson(text);
  const rows = csvRows(text.replace(/^\uFEFF/, ""));
  if (rows.length < 2 || rows[0].length < 2) throw new Error('The CSV needs a header row "Task,<role>,<role>,..." and one row for each task.');
  const roles = rows[0].slice(1);
  return { roles, tasks: rows.slice(1).map((cells) => ({ task: cells[0], assign: Object.fromEntries(roles.map((role, index) => [role, cells[index + 1] ?? ""])) })) };
}

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error('The input must be a JSON object with a "tasks" list, or a CSV table.');
  if (!Array.isArray(input.tasks) || !input.tasks.length) throw new Error('Give "tasks": a list with one entry for each task, such as { "task": "Approve the budget", "assign": { "Finance director": "A" } }.');
  const maxConsulted = input.maxConsulted ?? 3;
  if (!(Number.isInteger(maxConsulted) && maxConsulted >= 1)) throw new Error("maxConsulted must be a whole number of 1 or more, such as 3.");
  const maxShare = input.maxAccountableShare ?? 0.5;
  if (!(typeof maxShare === "number" && maxShare > 0 && maxShare <= 1)) throw new Error("maxAccountableShare must be a fraction above 0 and up to 1, such as 0.5.");
  if (input.rolesOnly !== undefined && typeof input.rolesOnly !== "boolean") throw new Error("rolesOnly must be true or false.");
  if (input.roles !== undefined && !(Array.isArray(input.roles) && input.roles.length && input.roles.every((role) => typeof role === "string" && role.trim()))) throw new Error('"roles" must be a list of role names, such as ["Finance director", "Financial controller"].');

  const roles = [];
  const roleOf = new Map();
  const addRole = (role) => {
    if (roleOf.has(same(role))) return false;
    roleOf.set(same(role), role.trim());
    roles.push(role.trim());
    return true;
  };
  for (const role of input.roles ?? []) if (!addRole(role)) throw new Error(`Two roles are named "${role.trim()}". Give each role one column.`);
  const seen = new Set();
  const tasks = input.tasks.map((item, index) => {
    if (!item || typeof item !== "object" || blank(item.task)) throw new Error(`Task ${index + 1} has no name. Give each task a name in "task".`);
    const task = String(item.task).trim();
    if (seen.has(same(task))) throw new Error(`Two tasks are named "${task}". Give each task one row.`);
    seen.add(same(task));
    if (item.assign !== undefined && (!item.assign || typeof item.assign !== "object" || Array.isArray(item.assign))) throw new Error(`"${task}": "assign" must be an object of role and letters, such as { "Finance director": "A" }.`);
    const letters = {};
    for (const [role, value] of Object.entries(item.assign ?? {})) {
      if (blank(role)) throw new Error(`"${task}" gives letters to a role with no name.`);
      if (input.roles && !roleOf.has(same(role))) throw new Error(`"${task}" gives letters to "${role}", which is not in the roles list. Add the role or correct the name.`);
      addRole(role);
      const text = blank(value) ? "" : String(value).toUpperCase().replace(/[\s/,+&;-]/g, "");
      const wrong = [...text].find((char) => !codes.includes(char));
      if (wrong) throw new Error(`"${task}", ${role.trim()}: "${String(value).trim()}" is not a RACI code. Use R, A, C and I.`);
      const held = ["A", "R", "C", "I"].filter((code) => text.includes(code));
      if (held.length) letters[roleOf.get(same(role))] = held.join("/");
    }
    return { task, letters };
  });
  if (!roles.length) throw new Error("No task names a role. Give the roles and the letters each one holds.");

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  const holders = (row, code) => roles.filter((role) => (row.letters[role] ?? "").includes(code));
  const list = (items) => items.map((item) => `"${item}"`).join(", ");

  const matrix = tasks.map((row) => {
    const counts = Object.fromEntries(codes.map((code) => [code, holders(row, code).length]));
    const both = roles.filter((role) => row.letters[role]?.includes("R") && row.letters[role].includes("A"));
    if (counts.A === 0) add("blocker", `"${row.task}" has no A. No one answers for it. Give exactly one role the A.`);
    if (counts.A > 1) add("blocker", `"${row.task}" has ${counts.A} A: ${list(holders(row, "A"))}. When ${counts.A === 2 ? "two" : "several"} roles answer for a task, no one does. Keep one A, and make the others R or C.`);
    if (counts.R === 0) add("blocker", `"${row.task}" has no R. No one does the work. Give at least one role the R.`);
    if (counts.C > maxConsulted) add("major", `"${row.task}" has ${counts.C} C: ${list(holders(row, "C"))}. More than ${maxConsulted} slows the task. Keep C for the roles whose input changes the result, and make the others I.`);
    const first = row.task.toLowerCase().match(/[a-z]+/)?.[0] ?? "";
    const final = row.task.toLowerCase().match(/[a-z]+(?=[^a-z]*$)/)?.[0] ?? "";
    if (!verbs.has(first) || (nounVerbs.has(first) && stateWords.has(final) && row.task.trim().split(/\s+/).length <= 3)) add("minor", `"${row.task}" does not open with an action verb. It reads as an outcome or a topic, not a task. Write it as a verb and a noun, or check that it is one action.`);
    return { task: row.task, letters: row.letters, counts, sameRoleRA: both };
  });

  const byRole = roles.map((role) => {
    const counts = Object.fromEntries(codes.map((code) => [code, tasks.filter((row) => (row.letters[role] ?? "").includes(code)).length]));
    return { role, ...counts, tasks: tasks.filter((row) => row.letters[role]).length, accountableShare: round(counts.A / tasks.length) };
  });
  for (const item of byRole) {
    if (item.tasks === 0) add("major", `"${item.role}" has no letter on any task. Remove the column, or name the task it takes part in.`);
    if (item.A >= 3 && item.A / tasks.length > maxShare) add("major", `"${item.role}" is the A on ${item.A} of ${tasks.length} tasks (${percent(item.A / tasks.length)}). Above ${percent(maxShare)}, one role becomes the queue for every approval. Move the A down to the role that does the work where the risk is low.`);
    if (input.rolesOnly && readsAsPerson(item.role)) add("major", `"${item.role}" reads as a person's name. Use the role, so the matrix holds when the person moves.`);
  }

  return {
    title: input.title ?? "RACI matrix",
    tasks: tasks.length,
    roles,
    maxConsulted,
    maxAccountableShare: maxShare,
    matrix,
    byRole,
    tasksWithoutA: matrix.filter((row) => row.counts.A === 0).length,
    tasksWithSeveralA: matrix.filter((row) => row.counts.A > 1).length,
    tasksWithoutR: matrix.filter((row) => row.counts.R === 0).length,
    tasksWithSameRoleRA: matrix.filter((row) => row.sameRoleRA.length).length,
    checks,
    passed: !checks.some((check) => check.level !== "minor"),
    notChecked: "Whether each letter is true: that the A can decide, that each R has the time and skill, and that each C changes the result.",
  };
}

export function toWorkbook(result) {
  const bold = (value) => ({ value, style: "bold" });
  const roleCount = result.roles.length;
  const last = result.tasks + 1;
  const lastRole = columnName(roleCount);
  const count = (code, range, value) => ({ formula: `SUMPRODUCT(--ISNUMBER(SEARCH("${code}",${range})))`, value });
  const matrix = [
    ["Task", ...result.roles, ...codes.map((code) => `${code} count`)].map(bold),
    ...result.matrix.map((row, index) => [row.task, ...result.roles.map((role) => row.letters[role] ?? null), ...codes.map((code) => count(code, `B${index + 2}:${lastRole}${index + 2}`, row.counts[code]))]),
    [],
    ...codes.map((code) => [bold(`${code} (${names[code]}) tasks`), ...result.byRole.map((item, index) => count(code, `${columnName(index + 1)}2:${columnName(index + 1)}${last}`, item[code]))]),
    [bold("A as a share of all tasks"), ...result.byRole.map((item, index) => ({ formula: `${cellName(last + 2, index + 1)}/COUNTA($A$2:$A$${last})`, value: item.accountableShare, style: "percent" }))],
  ];
  const aColumn = `Matrix!${columnName(roleCount + 2)}2:${columnName(roleCount + 2)}${last}`;
  const rColumn = `Matrix!${columnName(roleCount + 1)}2:${columnName(roleCount + 1)}${last}`;
  const summary = [
    [bold(`${result.title}: summary`)],
    [],
    ["Tasks", { formula: `COUNTA(Matrix!A2:A${last})`, value: result.tasks }],
    ["Roles", { formula: `COUNTA(Matrix!B1:${lastRole}1)`, value: roleCount }],
    ["Tasks with no A", { formula: `COUNTIF(${aColumn},0)`, value: result.tasksWithoutA }],
    ["Tasks with more than one A", { formula: `COUNTIF(${aColumn},">1")`, value: result.tasksWithSeveralA }],
    ["Tasks with no R", { formula: `COUNTIF(${rColumn},0)`, value: result.tasksWithoutR }],
    ["Tasks where one role holds R and A", result.tasksWithSameRoleRA],
    ["Largest share of tasks with one role as the A", { formula: `MAX(Matrix!B${last + 6}:${lastRole}${last + 6})`, value: Math.max(...result.byRole.map((item) => item.accountableShare)), style: "percent" }],
    [],
    ["Most C allowed on one task", result.maxConsulted],
    ["Largest share of A allowed for one role", { value: result.maxAccountableShare, style: "percent" }],
    [],
    [bold("Findings")],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  return workbook([
    { name: "Summary", rows: summary, widths: [44, 14] },
    { name: "Matrix", rows: matrix, widths: [44, ...result.roles.map(() => 18), 10, 10, 10, 10] },
  ]);
}

runCli(import.meta.url, "node scripts/raci-builder.mjs <raci.json or raci.csv> [--out <file.xlsx>]", (text, out) => {
  const result = compute(parse(text));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});
