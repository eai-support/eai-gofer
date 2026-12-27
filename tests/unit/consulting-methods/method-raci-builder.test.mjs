import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const raci = await loadScript("raci-builder", "raci-builder.mjs");

// The worked example, done correctly.
const onboarding = {
  title: "Supplier onboarding", rolesOnly: true,
  roles: ["Procurement director", "Category buyer", "Finance controller", "Accounts payable lead", "Quality manager", "Legal counsel", "Site manager"],
  tasks: [
    { task: "Raise the supplier request", assign: { "Category buyer": "A/R", "Site manager": "C" } },
    { task: "Check the supplier's finances", assign: { "Finance controller": "A/R", "Category buyer": "I" } },
    { task: "Audit the supplier's quality system", assign: { "Quality manager": "A/R", "Site manager": "C", "Category buyer": "I" } },
    { task: "Negotiate the contract terms", assign: { "Procurement director": "A", "Category buyer": "R", "Finance controller": "C", "Legal counsel": "C" } },
    { task: "Sign the contract", assign: { "Procurement director": "A/R", "Legal counsel": "C", "Category buyer": "I" } },
    { task: "Set up the supplier in the finance system", assign: { "Finance controller": "A", "Accounts payable lead": "R", "Category buyer": "I" } },
    { task: "Approve the supplier for orders", assign: { "Procurement director": "A", "Category buyer": "R", "Finance controller": "C", "Quality manager": "C", "Site manager": "I" } },
  ],
};
// The worked example's first draft, as its table shows it.
const draftRoles = ["Procurement director", "Sarah Chen", "Finance controller", "Quality manager", "Legal counsel", "Site manager", "IT service desk"];
const draftRows = [
  ["Supplier request", "A", "R", "C", "C", "C", "C", ""],
  ["Check the supplier's finances", "A", "C", "R", "", "", "", ""],
  ["Quality audit", "A", "C", "", "R", "", "C", ""],
  ["Contract signed", "A", "I", "", "", "A", "", ""],
  ["Set up the supplier in the finance system", "", "I", "R", "", "", "", ""],
  ["Supplier approved", "A", "R", "C", "C", "C", "I", ""],
];
const draft = { title: "Supplier onboarding", rolesOnly: true, roles: draftRoles, tasks: draftRows.map(([task, ...cells]) => ({ task, assign: Object.fromEntries(draftRoles.map((role, index) => [role, cells[index]])) })) };
const levels = (result) => ["blocker", "major", "minor"].map((level) => result.checks.filter((check) => check.level === level).length);
const has = (result, pattern, level) => result.checks.some((check) => (!level || check.level === level) && pattern.test(check.message));
const change = (task, assign, more = {}) => ({ ...onboarding, ...more, tasks: onboarding.tasks.map((item) => (item.task === task ? { ...item, assign: { ...item.assign, ...assign } } : item)) });

test("the RACI check passes the good matrix of its worked example, with the counts it states", () => {
  const result = raci.compute(onboarding);
  assert.deepEqual([result.tasks, result.roles.length, result.checks.length, result.passed], [7, 7, 0, true]);
  assert.deepEqual([result.tasksWithoutA, result.tasksWithSeveralA, result.tasksWithoutR, result.tasksWithSameRoleRA], [0, 0, 0, 4]);
  assert.deepEqual(result.byRole.map((item) => [item.role, item.R, item.A, item.C, item.I, item.tasks, item.accountableShare]), [
    ["Procurement director", 1, 3, 0, 0, 3, 0.4286],
    ["Category buyer", 3, 1, 0, 4, 7, 0.1429],
    ["Finance controller", 1, 2, 2, 0, 4, 0.2857],
    ["Accounts payable lead", 1, 0, 0, 0, 1, 0],
    ["Quality manager", 1, 1, 1, 0, 2, 0.1429],
    ["Legal counsel", 0, 0, 2, 0, 2, 0],
    ["Site manager", 0, 0, 2, 1, 3, 0],
  ]);
  assert.deepEqual(result.matrix.map((row) => Object.values(row.counts)), [[1, 1, 1, 0], [1, 1, 0, 1], [1, 1, 1, 1], [1, 1, 2, 0], [1, 1, 1, 1], [1, 1, 0, 1], [1, 1, 2, 1]]);
  assert.deepEqual(result.matrix[0], { task: "Raise the supplier request", letters: { "Category buyer": "A/R", "Site manager": "C" }, counts: { R: 1, A: 1, C: 1, I: 0 }, sameRoleRA: ["Category buyer"] });
  // The counts by another route: read every letter of the input as one flat list.
  const flat = onboarding.tasks.flatMap((item) => Object.entries(item.assign).flatMap(([role, letters]) => letters.split("/").map((letter) => [role, letter])));
  for (const item of result.byRole) for (const letter of ["R", "A", "C", "I"]) assert.equal(item[letter], flat.filter(([role, held]) => role === item.role && held === letter).length, `${item.role} ${letter}`);
  assert.equal(flat.filter(([, letter]) => letter === "A").length, 7, "one A for each of the 7 tasks");
  assert.equal(result.byRole.reduce((sum, item) => sum + item.A, 0) / result.tasks, 1);
});

test("the RACI check fails the first draft of its worked example", () => {
  const result = raci.compute(draft);
  assert.equal(result.passed, false);
  assert.deepEqual(levels(result), [3, 4, 4]);
  assert.deepEqual([result.tasksWithoutA, result.tasksWithSeveralA, result.tasksWithoutR, result.tasksWithSameRoleRA], [1, 1, 1, 0]);
  for (const [level, expected] of [
    ["blocker", /"Contract signed" has 2 A: "Procurement director", "Legal counsel"\. When two roles answer for a task, no one does/],
    ["blocker", /"Contract signed" has no R\./],
    ["blocker", /"Set up the supplier in the finance system" has no A\./],
    ["major", /"Supplier request" has 4 C: "Finance controller", "Quality manager", "Legal counsel", "Site manager"\. More than 3/],
    ["major", /"Procurement director" is the A on 5 of 6 tasks \(83\.3%\)\. Above 50%/],
    ["major", /"Sarah Chen" reads as a person's name/],
    ["major", /"IT service desk" has no letter on any task/],
    ["minor", /"Supplier request" does not open with an action verb/],
    ["minor", /"Quality audit" does not open with an action verb/],
    ["minor", /"Contract signed" does not open with an action verb/],
    ["minor", /"Supplier approved" does not open with an action verb/],
  ]) assert.ok(has(result, expected, level), String(expected));
});

test("each RACI check fires on an input made to trigger it, and not on the good matrix", () => {
  const good = raci.compute(onboarding);
  const fires = (input, pattern, level) => {
    assert.ok(!has(good, pattern), `the good matrix does not raise ${pattern}`);
    const result = raci.compute(input);
    assert.ok(has(result, pattern, level), `${level} ${pattern} in ${JSON.stringify(result.checks)}`);
    assert.equal(result.passed, level === "minor" && result.checks.every((check) => check.level === "minor"));
    return result;
  };
  fires(change("Sign the contract", { "Procurement director": "R" }), /"Sign the contract" has no A\. No one answers for it/, "blocker");
  fires(change("Sign the contract", { "Legal counsel": "A" }), /"Sign the contract" has 2 A: "Procurement director", "Legal counsel"/, "blocker");
  fires(change("Sign the contract", { "Legal counsel": "A", "Category buyer": "A" }), /has 3 A: .* When several roles answer/, "blocker");
  fires(change("Sign the contract", { "Procurement director": "A" }), /"Sign the contract" has no R\. No one does the work/, "blocker");
  fires(change("Negotiate the contract terms", { "Quality manager": "C", "Site manager": "C" }), /"Negotiate the contract terms" has 4 C: .* More than 3 slows the task/, "major");
  assert.equal(raci.compute(change("Negotiate the contract terms", { "Quality manager": "C" })).checks.length, 0, "3 C is at the limit");
  fires(change("Negotiate the contract terms", { "Quality manager": "C" }, { maxConsulted: 2 }), /has 3 C: .* More than 2 slows/, "major");
  fires({ ...onboarding, roles: [...onboarding.roles, "Internal auditor"] }, /"Internal auditor" has no letter on any task/, "major");
  // The bottleneck: above the share, and on 3 tasks or more.
  const heavy = change("Check the supplier's finances", { "Finance controller": "R", "Procurement director": "A" });
  const result = fires(heavy, /"Procurement director" is the A on 4 of 7 tasks \(57\.1%\)\. Above 50%/, "major");
  assert.equal(result.byRole[0].accountableShare, 0.5714);
  assert.equal(raci.compute({ ...heavy, maxAccountableShare: 0.6 }).checks.length, 0);
  fires({ ...onboarding, maxAccountableShare: 0.4 }, /"Procurement director" is the A on 3 of 7 tasks \(42\.9%\)\. Above 40%/, "major");
  const two = { roles: ["Head of finance", "Financial controller"], tasks: [{ task: "Approve the budget", assign: { "Head of finance": "A", "Financial controller": "R" } }, { task: "Post the journals", assign: { "Head of finance": "A", "Financial controller": "R" } }] };
  assert.deepEqual(raci.compute(two).checks, [], "the A on 2 of 2 tasks is too few tasks to call a queue");
  // People where roles are expected: only when the flag says so.
  const named = { ...onboarding, roles: onboarding.roles.map((role) => (role === "Legal counsel" ? "Priya Nair" : role)), tasks: onboarding.tasks.map((item) => ({ ...item, assign: Object.fromEntries(Object.entries(item.assign).map(([role, letters]) => [role === "Legal counsel" ? "Priya Nair" : role, letters])) })) };
  fires(named, /"Priya Nair" reads as a person's name\. Use the role/, "major");
  assert.equal(raci.compute({ ...named, rolesOnly: false }).checks.length, 0, "without the flag, names are not checked");
  for (const role of ["Dr Okafor", "Mr. Lee"]) assert.ok(has(raci.compute({ rolesOnly: true, tasks: [{ task: "Approve the plan", assign: { [role]: "A/R" } }] }), /reads as a person's name/, "major"), role);
  for (const role of ["Finance Director", "Human Resources", "Underwriter", "Chief Executive"]) assert.deepEqual(raci.compute({ rolesOnly: true, tasks: [{ task: "Approve the plan", assign: { [role]: "A/R" } }] }).checks, [], role);
  // Outcomes and topics, not actions.
  for (const task of ["Answer pay queries", "Review the approved budget", "Check that the invoice is paid.", "Plan the audit", "Sign the contract (legal)"]) assert.deepEqual(raci.compute({ ...onboarding, tasks: onboarding.tasks.map((item, index) => (index === 0 ? { ...item, task } : item)) }).checks, [], task);
  for (const task of ["Budget approved", "Supplier onboarding", "Approved budget", "Go-live", "Invoice approved", "Audit report signed", "Plan agreed."]) {
    const renamed = { ...onboarding, tasks: onboarding.tasks.map((item, index) => (index === 0 ? { ...item, task } : item)) };
    assert.deepEqual(raci.compute(renamed).checks, [{ level: "minor", message: `"${task}" does not open with an action verb. It reads as an outcome or a topic, not a task. Write it as a verb and a noun, or check that it is one action.` }]);
    assert.equal(raci.compute(renamed).passed, true, "a minor finding does not fail the matrix");
  }
});

test("the RACI script reads letters in each form, reads CSV, and refuses input it cannot read", () => {
  const letters = (value) => raci.compute({ tasks: [{ task: "Approve the plan", assign: { "Head of finance": value, "Financial controller": "A/R" } }] }).matrix[0].letters["Head of finance"];
  assert.deepEqual(["c", " C ", "C/I", "I, C", "ic", "RACI", "r+a", "-", ""].map(letters), ["C", "C", "C/I", "C/I", "C/I", "A/R/C/I", "A/R", undefined, undefined]);
  // Roles are taken from the tasks when no list is given, in the order they appear.
  assert.deepEqual(raci.compute({ tasks: [{ task: "Approve the plan", assign: { "Head of finance": "A" } }, { task: "Draft the plan", assign: { Analyst: "R", "head of  finance": "A" } }] }).roles, ["Head of finance", "Analyst"]);

  const csv = ["Task,Procurement director,Sarah Chen,Finance controller,Quality manager,Legal counsel,Site manager,IT service desk", ...draftRows.map((row) => row.map((cell) => (cell.includes(",") ? `"${cell}"` : cell)).join(","))].join("\r\n");
  const { rolesOnly, title, ...plain } = draft;
  assert.deepEqual(raci.parse(csv), plain);
  assert.deepEqual(levels(raci.compute(raci.parse(csv))), [3, 3, 4], "the CSV uses the defaults, so names are not checked");
  assert.deepEqual(raci.parse('\uFEFFTask,"Head, finance",Controller\n"Approve the ""big"" budget",A,R\n\n'), { roles: ["Head, finance", "Controller"], tasks: [{ task: 'Approve the "big" budget', assign: { "Head, finance": "A", Controller: "R" } }] });
  assert.deepEqual(raci.parse(JSON.stringify(onboarding)), onboarding);

  const refuses = (input, pattern) => assert.throws(() => raci.compute(input), (error) => error instanceof Error && pattern.test(error.message), String(pattern));
  refuses([], /must be a JSON object with a "tasks" list, or a CSV table/);
  refuses({ tasks: [] }, /Give "tasks"/);
  refuses({ tasks: [{ assign: {} }] }, /Task 1 has no name/);
  refuses({ tasks: [onboarding.tasks[0], { ...onboarding.tasks[1], task: "raise the  supplier request" }] }, /Two tasks are named "raise the {2}supplier request"/);
  refuses({ tasks: [{ task: "Approve the plan", assign: ["A"] }] }, /"Approve the plan": "assign" must be an object/);
  refuses({ tasks: [{ task: "Approve the plan", assign: { "Head of finance": "X" } }] }, /"Approve the plan", Head of finance: "X" is not a RACI code\. Use R, A, C and I/);
  refuses({ tasks: [{ task: "Approve the plan", assign: { "Head of finance": "Lead" } }] }, /"Lead" is not a RACI code/);
  refuses({ tasks: [{ task: "Approve the plan" }] }, /No task names a role/);
  refuses({ ...onboarding, roles: ["Procurement director"] }, /gives letters to "Category buyer", which is not in the roles list/);
  refuses({ ...onboarding, roles: [...onboarding.roles, "site  manager"] }, /Two roles are named "site {2}manager"/);
  refuses({ ...onboarding, roles: "Procurement director" }, /"roles" must be a list of role names/);
  refuses({ ...onboarding, maxConsulted: 0 }, /maxConsulted must be a whole number of 1 or more/);
  refuses({ ...onboarding, maxAccountableShare: 50 }, /maxAccountableShare must be a fraction/);
  refuses({ ...onboarding, rolesOnly: "yes" }, /rolesOnly must be true or false/);
  assert.throws(() => raci.parse("Task\nApprove the plan"), /The CSV needs a header row "Task,<role>,<role>,\.\.\."/);
  assert.throws(() => raci.parse("{"), /not valid JSON/);
});

test("the RACI workbook carries the matrix and the counts as formulas with the computed values", () => {
  const result = raci.compute(onboarding);
  const buffer = raci.toWorkbook(result);
  const files = unzip(buffer);
  assert.match(files["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Matrix" sheetId="2"/);
  const cells = formulas(buffer);
  const at = (sheet, cell) => cells.find(([file, name]) => file === `xl/worksheets/sheet${sheet}.xml` && name === cell)?.slice(2);
  // Each task: the counts of R, A, C and I across the seven role columns B to H.
  assert.deepEqual(["I2", "J2", "K2", "L2"].map((cell) => at(2, cell)), [['SUMPRODUCT(--ISNUMBER(SEARCH("R",B2:H2)))', 1], ['SUMPRODUCT(--ISNUMBER(SEARCH("A",B2:H2)))', 1], ['SUMPRODUCT(--ISNUMBER(SEARCH("C",B2:H2)))', 1], ['SUMPRODUCT(--ISNUMBER(SEARCH("I",B2:H2)))', 0]]);
  assert.deepEqual(at(2, "K8"), ['SUMPRODUCT(--ISNUMBER(SEARCH("C",B8:H8)))', 2]);
  // Each role: rows 10 to 13 count R, A, C and I, and row 14 is the share of tasks.
  assert.deepEqual(["B10", "B11", "B12", "B13"].map((cell) => at(2, cell)), [['SUMPRODUCT(--ISNUMBER(SEARCH("R",B2:B8)))', 1], ['SUMPRODUCT(--ISNUMBER(SEARCH("A",B2:B8)))', 3], ['SUMPRODUCT(--ISNUMBER(SEARCH("C",B2:B8)))', 0], ['SUMPRODUCT(--ISNUMBER(SEARCH("I",B2:B8)))', 0]]);
  assert.deepEqual(at(2, "B14"), ["B11/COUNTA($A$2:$A$8)", 0.4286]);
  assert.deepEqual(at(2, "C13"), ['SUMPRODUCT(--ISNUMBER(SEARCH("I",C2:C8)))', 4]);
  assert.deepEqual(at(2, "D14"), ["D11/COUNTA($A$2:$A$8)", 0.2857]);
  assert.deepEqual(at(1, "B3"), ["COUNTA(Matrix!A2:A8)", 7]);
  assert.deepEqual(at(1, "B4"), ["COUNTA(Matrix!B1:H1)", 7]);
  assert.deepEqual(at(1, "B5"), ["COUNTIF(Matrix!J2:J8,0)", 0]);
  assert.deepEqual(at(1, "B6"), ['COUNTIF(Matrix!J2:J8,">1")', 0]);
  assert.deepEqual(at(1, "B7"), ["COUNTIF(Matrix!I2:I8,0)", 0]);
  assert.deepEqual(at(1, "B9"), ["MAX(Matrix!B14:H14)", 0.4286]);
  assert.equal(cells.length, 7 * 4 + 7 * 5 + 6);
  assert.match(files["xl/worksheets/sheet2.xml"], /<c r="C2" t="inlineStr"><is><t xml:space="preserve">A\/R<\/t>/);
  assert.match(files["xl/worksheets/sheet1.xml"], /No check raised a finding\./);
  assert.ok(buffer.equals(raci.toWorkbook(raci.compute(onboarding))), "two runs give the same bytes");
  const weak = raci.toWorkbook(raci.compute(draft));
  const weakCells = formulas(weak);
  const weakAt = (cell) => weakCells.find(([file, name]) => file === "xl/worksheets/sheet1.xml" && name === cell)?.[3];
  assert.deepEqual(["B5", "B6", "B7", "B9"].map(weakAt), [1, 1, 1, 0.8333]);
  assert.match(unzip(weak)["xl/worksheets/sheet1.xml"], /blocker: &quot;Contract signed&quot; has no R\./);
});

test("the RACI script runs from the command line and writes the workbook", () => {
  const plain = runShipped("raci-builder", "raci-builder.mjs", { "raci.json": onboarding }, ["raci.json"]);
  const withFile = runShipped("raci-builder", "raci-builder.mjs", { "raci.json": onboarding }, ["raci.json", "--out", "raci.xlsx"]);
  const fromCsv = runShipped("raci-builder", "raci-builder.mjs", { "raci.csv": "Task,Head of finance,Controller\nApprove the budget,A,R\nBudget,A,\n" }, ["raci.csv", "--out", "raci.xlsx"]);
  const broken = runShipped("raci-builder", "raci-builder.mjs", { "raci.json": "{" }, ["raci.json"]);
  const badCode = runShipped("raci-builder", "raci-builder.mjs", { "raci.csv": "Task,Head of finance\nApprove the budget,Owner\n" }, ["raci.csv"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().passed, true);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.equal(withFile.json().tasksWithSameRoleRA, 4);
    assert.ok(withFile.read("raci.xlsx").equals(raci.toWorkbook(raci.compute(onboarding))), "the file is the workbook of the same input");
    assert.equal(fromCsv.status, 0, "a weak matrix is a result, not an error");
    assert.deepEqual([fromCsv.json().passed, fromCsv.json().tasksWithoutR, fromCsv.json().roles], [false, 1, ["Head of finance", "Controller"]]);
    assert.ok(fromCsv.read("raci.xlsx").length > 1000);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(badCode.status, 1);
    assert.match(badCode.stderr, /"Owner" is not a RACI code/);
  } finally {
    for (const run of [plain, withFile, fromCsv, broken, badCode]) cleanUp(run);
  }
});

test("the RACI worked example shows the input the tests use and quotes what the script returns", () => {
  const example = workedExample("raci-builder");
  assert.deepEqual(JSON.parse(example.match(/```json\n([\s\S]+?)\n```/)[1]), onboarding);
  const [wrong, right] = example.split("## The same matrix done correctly");
  assert.ok(wrong.includes(`| Task | ${draftRoles.join(" | ")} |`));
  for (const row of draftRows) assert.ok(wrong.includes(`| ${row.join(" | ")} |`.replace(/ {2,}/g, " ")), row[0]);
  for (const figure of ["the A on 5 of 6 tasks (83.3%)", "11 findings on this draft and does not pass it: 3 blocker, 4 major and 4 minor"]) assert.ok(wrong.includes(figure), figure);
  const result = raci.compute(onboarding);
  const share = (value) => `${Math.round(value * 10000) / 100}%`;
  for (const row of result.matrix) assert.ok(right.includes(`| ${row.task} | ${result.roles.map((role) => row.letters[role] ?? "").join(" | ")} |`.replace(/ {2,}/g, " ")), row.task);
  for (const item of result.byRole) assert.ok(right.includes(`| ${item.role} | ${item.R} | ${item.A} | ${item.C} | ${item.I} | ${share(item.accountableShare)} |`), item.role);
  for (const figure of ["no findings: 7 tasks, 7 roles, each task with one A and one R", "No task has more than 2 C", "One role holds R and A on 4 of the 7 tasks", "holds 3 of 7 and not 5 of 6"]) assert.ok(right.includes(figure), figure);
  assert.equal(Math.max(...result.matrix.map((row) => row.counts.C)), 2);
});
