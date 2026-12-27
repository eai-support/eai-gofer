import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const map = await loadScript("stakeholder-map", "stakeholder-map.mjs");

const s = (name, type, influence, influenceBasis, interest, interestBasis, stance, neededStance, concerns, action, owner) => ({ name, ...(type ? { type } : {}), influence, ...(influenceBasis ? { influenceBasis } : {}), interest, ...(interestBasis ? { interestBasis } : {}), ...(stance === null ? {} : { stance }), ...(neededStance === null ? {} : { neededStance }), ...(concerns ? { concerns } : {}), ...(action ? { action } : {}), ...(owner ? { owner } : {}) });
// The worked example, done correctly.
const rostering = {
  title: "Electronic rostering for nursing", threshold: 4, maxPerOwner: 5,
  stakeholders: [
    s("Chief nurse", "person", 5, "Approves every change to the nurse rostering policy.", 5, "Agency spend is the largest overrun in the nursing budget.", 1, 2, "Ward managers lose control of their rosters.", "Agree the rostering rules before the pilot, and report agency spend each month.", "Programme director"),
    s("Staff-side chair, nursing union branch", "person", 4, "Can raise a formal dispute, which stops the roll-out until it is heard.", 5, "Members' shift patterns and self-rostering rights change.", -1, 0, "Fixed shift patterns that members rely on for childcare.", "Hold a joint review of the rostering rules before the pilot wards are named.", "Chief nurse"),
    s("Director of finance", "person", 5, "Releases the budget at each stage.", 2, "One of 30 projects in the savings plan.", 1, 1, "Savings arrive later than planned.", "Send the savings figures each quarter. Meet before each budget stage.", "Programme director"),
    s("Medical director", "person", 4, "Sits on the executive board, which can stop the programme.", 1, "Medical rosters are out of scope.", 0, 0, "A later extension to medical rosters.", "Confirm in writing that medical rosters are out of scope.", "Programme director"),
    s("Matron for medicine", "person", 3, "The other matrons follow this matron on ward practice.", 5, "The 9 pilot wards are in medicine.", -1, 1, "More administration for ward managers.", "Design the pilot together, and give the matron the first results to present.", "Deputy chief nurse"),
    s("Head of payroll", "person", 2, "Runs the pay interface but does not decide scope.", 4, "Roster data will drive enhancements pay.", 0, 1, "Pay errors in the first month.", "Run two parallel pay runs before go-live.", "Programme manager"),
    s("Head of IT service", "person", 3, "Controls the release calendar.", 2, "A standard hosted product with one interface.", 0, 0, "Support calls at go-live.", "Agree the go-live date in the release calendar.", "Programme manager"),
  ],
};
// The worked example's first draft.
const draft = {
  title: "Electronic rostering for nursing",
  stakeholders: [
    s("Chief nurse", null, "High", null, "High", null, 1, 2, null, "Monthly update", "Programme director"),
    s("Nursing staff", null, "High", null, "High", null, -1, 1, null, "Newsletter and roadshows", "Programme director"),
    s("Union", null, "High", null, "High", null, -2, 2, null, null, null),
    s("Director of finance", null, "High", null, "High", null, null, null, null, "Monthly update", "Programme director"),
    s("Ward managers", null, "High", null, "High", null, -1, 1, null, "Workshops", "Programme director"),
    s("Head of payroll", null, "High", null, "High", null, 0, 1, null, "Monthly update", "Programme director"),
    s("Head of IT service", null, "High", null, "High", null, 0, 0, null, "Monthly update", "Programme director"),
  ],
};
const levels = (result) => ["blocker", "major", "minor"].map((level) => result.checks.filter((check) => check.level === level).length);
const has = (result, pattern, level) => result.checks.some((check) => (!level || check.level === level) && pattern.test(check.message));
const change = (name, changes, more = {}) => ({ ...rostering, ...more, stakeholders: rostering.stakeholders.map((item) => (item.name === name ? { ...item, ...changes } : item)) });
const chair = "Staff-side chair, nursing union branch";

test("the stakeholder map check passes the good map of its worked example, with the quadrants it states", () => {
  const result = map.compute(rostering);
  assert.deepEqual([result.stakeholders, result.threshold, result.maxPerOwner, result.checks.length, result.passed], [7, 4, 5, 0, true]);
  assert.deepEqual(result.quadrants, { "Manage closely": 2, "Keep satisfied": 2, "Keep informed": 2, Monitor: 1 });
  assert.deepEqual(result.grid.map((row) => [row.name, row.influence, row.interest, row.quadrant, row.approach, row.stance, row.neededStance, row.gap]), [
    ["Chief nurse", 5, 5, 1, "Manage closely", 1, 2, 1],
    [chair, 4, 5, 1, "Manage closely", -1, 0, 1],
    ["Director of finance", 5, 2, 2, "Keep satisfied", 1, 1, 0],
    ["Medical director", 4, 1, 2, "Keep satisfied", 0, 0, 0],
    ["Matron for medicine", 3, 5, 3, "Keep informed", -1, 1, 2],
    ["Head of payroll", 2, 4, 3, "Keep informed", 0, 1, 1],
    ["Head of IT service", 3, 2, 4, "Monitor", 0, 0, 0],
  ]);
  assert.deepEqual(result.opponentsWithHighInfluence, [chair]);
  assert.deepEqual(result.owners, [{ owner: "Programme director", stakeholders: 3, manageClosely: 1 }, { owner: "Chief nurse", stakeholders: 1, manageClosely: 1 }, { owner: "Deputy chief nurse", stakeholders: 1, manageClosely: 0 }, { owner: "Programme manager", stakeholders: 2, manageClosely: 0 }]);
  assert.deepEqual(result.plan, [chair, "Chief nurse", "Medical director", "Director of finance", "Matron for medicine", "Head of payroll", "Head of IT service"]);
  // The quadrants by another route: sort the input into four lists.
  const high = (score) => score >= 4;
  const names = (test) => rostering.stakeholders.filter(test).map((item) => item.name);
  assert.deepEqual(names((item) => high(item.influence) && high(item.interest)), ["Chief nurse", chair]);
  assert.deepEqual(names((item) => high(item.influence) && !high(item.interest)), ["Director of finance", "Medical director"]);
  assert.deepEqual(names((item) => !high(item.influence) && high(item.interest)), ["Matron for medicine", "Head of payroll"]);
  assert.deepEqual(names((item) => !high(item.influence) && !high(item.interest)), ["Head of IT service"]);
  assert.equal(Math.max(...rostering.stakeholders.map((item) => item.neededStance - item.stance)), 2);
});

test("the stakeholder map check fails the first draft of its worked example", () => {
  const result = map.compute(draft);
  assert.equal(result.passed, false);
  assert.deepEqual(levels(result), [1, 10, 3]);
  assert.deepEqual(result.quadrants, { "Manage closely": 7, "Keep satisfied": 0, "Keep informed": 0, Monitor: 0 });
  assert.deepEqual(result.owners, [{ owner: "Programme director", stakeholders: 6, manageClosely: 6 }]);
  for (const [level, expected] of [
    ["blocker", /"Union" has high influence, opposes the initiative \(stance -2\) and has no action and no owner/],
    ["major", /"Chief nurse": the influence score of 5 and the interest score of 5 have no basis/],
    ["major", /"Director of finance" has no stance/],
    ["major", /All 7 stakeholders are in one quadrant: manage closely/],
    ["major", /"Programme director" owns 6 stakeholders to manage closely\. More than 5 for one owner/],
    ["minor", /"Union" must move 4 steps, from -2 to \+2\. Few opponents become champions/],
    ["minor", /"Nursing staff" reads as a group/],
    ["minor", /"Ward managers" reads as a group/],
  ]) assert.ok(has(result, expected, level), String(expected));
  assert.equal(result.checks.filter((check) => /have no basis/.test(check.message)).length, 7);
});

test("each stakeholder map check fires on an input made to trigger it, and not on the good map", () => {
  const good = map.compute(rostering);
  const only = (input, level, pattern) => {
    assert.ok(!has(good, pattern), `the good map does not raise ${pattern}`);
    const result = map.compute(input);
    assert.ok(has(result, pattern, level), `${level} ${pattern} in ${JSON.stringify(result.checks)}`);
    assert.equal(result.checks.length, 1, JSON.stringify(result.checks));
    assert.equal(result.passed, level === "minor");
    return result;
  };
  // Scores with no basis.
  only(change("Head of payroll", { influenceBasis: " " }), "major", /"Head of payroll": the influence score of 2 has no basis\. State the fact behind it/);
  only(change("Head of payroll", { interestBasis: null }), "major", /"Head of payroll": the interest score of 4 has no basis/);
  only(change("Head of payroll", { influenceBasis: "", interestBasis: "" }), "major", /the influence score of 2 and the interest score of 4 have no basis\. State the fact behind each/);
  // Everyone in one quadrant.
  const flat = { ...rostering, stakeholders: rostering.stakeholders.map((item) => ({ ...item, influence: 2, interest: 3 })) };
  only(flat, "major", /All 7 stakeholders are in one quadrant: monitor\. A map that treats everyone alike sets no priority/);
  assert.deepEqual(map.compute({ ...flat, stakeholders: flat.stakeholders.slice(0, 2) }).checks, [], "two stakeholders are too few to call it");
  // A high-influence opponent, and the other stakeholders with high influence.
  only(change(chair, { action: "" }), "blocker", /"Staff-side chair, nursing union branch" has high influence, opposes the initiative \(stance -1\) and has no action\. An opponent with power and no plan can stop the work/);
  only(change(chair, { owner: null }), "blocker", /opposes the initiative \(stance -1\) and has no owner\./);
  only(change(chair, { owner: null, action: null }), "blocker", /and has no action and no owner\./);
  only(change("Director of finance", { owner: "" }), "major", /"Director of finance" has high influence and no owner\. Set the action and name who does it/);
  only(change("Medical director", { action: "" }), "major", /"Medical director" has high influence and no action/);
  only(change("Matron for medicine", { action: "" }), "major", /"Matron for medicine" must move from -1 to \+1 and has no action\. Set the action, or accept the present stance/);
  assert.deepEqual(map.compute(change("Head of IT service", { action: "", owner: "" })).checks, [], "lower influence and no gap needs no action");
  // Stance.
  only(change("Head of IT service", { stance: null }), "major", /"Head of IT service" has no stance\. Say where the stakeholder stands today/);
  only(change("Head of IT service", { neededStance: undefined }), "minor", /"Head of IT service" has no needed stance/);
  assert.equal(only(change("Matron for medicine", { stance: -2 }), "minor", /"Matron for medicine" must move 3 steps, from -2 to \+1\. Few opponents become champions/).grid[4].gap, 3);
  // Groups where a person is needed.
  only(change("Matron for medicine", { type: "group" }), "major", /"Matron for medicine" is a group\. A group has no single stance and cannot be met/);
  for (const name of ["Ward managers", "Nursing staff", "IT department", "All employees"]) only(change("Head of IT service", { name, type: undefined }), "minor", new RegExp(`"${name}" reads as a group\\. Check that it is one person`));
  for (const name of ["Head of nursing staff", "Nursing union branch committee", "Staff council", "Lead for ward managers", "Dana Okoro"]) assert.deepEqual(map.compute(change("Head of IT service", { name, type: undefined })).checks, [], name);
  assert.deepEqual(map.compute(change("Head of IT service", { name: "Executive board", type: "body" })).checks, []);
  assert.deepEqual(map.compute(change("Head of IT service", { name: "Ward managers", type: "person" })).checks, [], "a stated type is not second-guessed");
  // Too many for one owner.
  only(change(chair, { owner: "Programme director" }, { maxPerOwner: 1 }), "major", /"Programme director" owns 2 stakeholders to manage closely\. More than 1 for one owner/);
  assert.deepEqual(map.compute(change(chair, { owner: "Programme director" }, { maxPerOwner: 2 })).checks, []);
  // Words for scores, and the threshold.
  const worded = map.compute(change("Chief nurse", { influence: "high", interest: " Medium " }));
  assert.deepEqual([worded.grid[0].influence, worded.grid[0].interest, worded.grid[0].approach], [5, 3, "Keep satisfied"]);
  assert.deepEqual(map.compute(change("Chief nurse", { influence: "Low", interest: "4" })).grid[0].approach, "Keep informed");
  assert.deepEqual(map.compute({ ...rostering, threshold: 3 }).quadrants, { "Manage closely": 3, "Keep satisfied": 3, "Keep informed": 1, Monitor: 0 });
});

test("the stakeholder map script refuses input it cannot read", () => {
  const refuses = (input, pattern) => assert.throws(() => map.compute(input), (error) => error instanceof Error && pattern.test(error.message), String(pattern));
  refuses([], /must be a JSON object with a "stakeholders" list/);
  refuses({ stakeholders: [] }, /Give "stakeholders"/);
  refuses({ stakeholders: [{ influence: 3, interest: 3 }] }, /Stakeholder 1 has no name/);
  refuses({ stakeholders: [rostering.stakeholders[0], { ...rostering.stakeholders[1], name: "chief  nurse" }] }, /Two stakeholders are named "chief {2}nurse"/);
  refuses(change("Chief nurse", { influence: undefined }), /"Chief nurse" has no influence score\. Give a score from 1 to 5, or "Low", "Medium" or "High"/);
  refuses(change("Chief nurse", { interest: "" }), /"Chief nurse" has no interest score/);
  refuses(change("Chief nurse", { influence: 6 }), /"Chief nurse" has the influence score "6"/);
  refuses(change("Chief nurse", { interest: "Very high" }), /"Chief nurse" has the interest score "Very high"/);
  refuses(change("Chief nurse", { stance: 3 }), /"Chief nurse" has the stance "3"\. Give a whole number from -2 \(opposed\) to 2 \(champion\)/);
  refuses(change("Chief nurse", { neededStance: "+2" }), /"Chief nurse" has the neededStance "\+2"/);
  refuses(change("Chief nurse", { stance: 0.5 }), /has the stance "0\.5"/);
  refuses(change("Chief nurse", { type: "team" }), /"Chief nurse" has the type "team"\. Use "person", "body" or "group"/);
  refuses({ ...rostering, threshold: 1 }, /threshold must be a score above 1 and up to 5/);
  refuses({ ...rostering, maxPerOwner: 0 }, /maxPerOwner must be a whole number of 1 or more/);
});

test("the stakeholder workbook and engagement plan carry the grid, and formulas with the computed values", () => {
  const result = map.compute(rostering);
  const plan = map.engagementPlan(result).split("\n");
  assert.equal(plan.length, 9);
  assert.equal(plan[0], '"Stakeholder","Approach","Influence","Interest","Current stance","Needed stance","Gap","Concerns","Action","Owner","Message","Channel","Frequency"');
  assert.equal(plan[1], '"Staff-side chair, nursing union branch","Manage closely","4","5","-1","0","1","Fixed shift patterns that members rely on for childcare.","Hold a joint review of the rostering rules before the pilot wards are named.","Chief nurse","","",""');
  assert.equal(plan[7], '"Head of IT service","Monitor","3","2","0","0","0","Support calls at go-live.","Agree the go-live date in the release calendar.","Programme manager","","",""');
  assert.match(map.engagementPlan(map.compute(draft)), /^"Union","Manage closely","5","5","-2","2","4","","","","","",""$/m);
  assert.match(map.engagementPlan(map.compute({ stakeholders: [{ name: 'The "old guard" chair', influence: 5, interest: 5 }] })), /^"The ""old guard"" chair","Manage closely","5","5","","","","","","","","",""$/m);

  const buffer = map.toWorkbook(result);
  const files = unzip(buffer);
  assert.match(files["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Grid" sheetId="2"/);
  const cells = formulas(buffer);
  const at = (sheet, cell) => cells.find(([file, name]) => file === `xl/worksheets/sheet${sheet}.xml` && name === cell)?.slice(2);
  const quadrant = (row) => `IF(B${row}>=Summary!$B$3,IF(C${row}>=Summary!$B$3,1,2),IF(C${row}>=Summary!$B$3,3,4))`;
  assert.deepEqual([2, 3, 4, 5, 6, 7, 8].map((row) => at(2, `D${row}`)), [1, 1, 2, 2, 3, 3, 4].map((value, index) => [quadrant(index + 2), value]));
  assert.deepEqual([2, 6, 8].map((row) => at(2, `H${row}`)), [["G2-F2", 1], ["G6-F6", 2], ["G8-F8", 0]]);
  assert.deepEqual(at(1, "B4"), ["COUNTA(Grid!A2:A8)", 7]);
  assert.deepEqual(["B7", "B8", "B9", "B10"].map((cell) => at(1, cell)), [["COUNTIF(Grid!D2:D8,A7)", 2], ["COUNTIF(Grid!D2:D8,A8)", 2], ["COUNTIF(Grid!D2:D8,A9)", 2], ["COUNTIF(Grid!D2:D8,A10)", 1]]);
  assert.deepEqual(at(1, "B12"), ['COUNTIFS(Grid!B2:B8,">="&B3,Grid!F2:F8,"<0")', 1]);
  assert.deepEqual(at(1, "B13"), ["MAX(0,Grid!H2:H8)", 2]);
  assert.equal(cells.length, 7 + 7 + 7);
  assert.match(files["xl/worksheets/sheet1.xml"], /<c r="B3"><v>4<\/v><\/c>/);
  assert.match(files["xl/worksheets/sheet1.xml"], /No check raised a finding\./);
  assert.match(files["xl/worksheets/sheet2.xml"], /<c r="E2" t="inlineStr"><is><t xml:space="preserve">Manage closely<\/t>/);
  assert.ok(buffer.equals(map.toWorkbook(map.compute(rostering))), "two runs give the same bytes");
  const weak = map.toWorkbook(map.compute(draft));
  const weakCells = formulas(weak);
  const weakAt = (cell) => weakCells.find(([file, name]) => file === "xl/worksheets/sheet1.xml" && name === cell)?.[3];
  assert.deepEqual(["B7", "B8", "B9", "B10", "B12", "B13"].map(weakAt), [7, 0, 0, 0, 3, 4]);
  assert.equal(weakCells.filter(([file, name]) => file === "xl/worksheets/sheet2.xml" && name.startsWith("H")).length, 6, "no gap formula where a stance is missing");
  assert.match(unzip(weak)["xl/worksheets/sheet1.xml"], /blocker: &quot;Union&quot; has high influence, opposes the initiative/);
});

test("the stakeholder map script runs from the command line and writes the workbook and the engagement plan", () => {
  const plain = runShipped("stakeholder-map", "stakeholder-map.mjs", { "stakeholders.json": rostering }, ["stakeholders.json"]);
  const withFile = runShipped("stakeholder-map", "stakeholder-map.mjs", { "stakeholders.json": rostering }, ["stakeholders.json", "--out", "stakeholders.xlsx"]);
  const weak = runShipped("stakeholder-map", "stakeholder-map.mjs", { "stakeholders.json": draft }, ["stakeholders.json"]);
  const broken = runShipped("stakeholder-map", "stakeholder-map.mjs", { "stakeholders.json": "{" }, ["stakeholders.json"]);
  const unscored = runShipped("stakeholder-map", "stakeholder-map.mjs", { "stakeholders.json": { stakeholders: [{ name: "Chief nurse" }] } }, ["stakeholders.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().passed, true);
    assert.deepEqual([plain.json().workbook, plain.json().planFile], [undefined, undefined]);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.deepEqual(withFile.json().quadrants, { "Manage closely": 2, "Keep satisfied": 2, "Keep informed": 2, Monitor: 1 });
    assert.equal(withFile.json().plan[0], chair);
    assert.ok(withFile.read("stakeholders.xlsx").equals(map.toWorkbook(map.compute(rostering))), "the file is the workbook of the same input");
    assert.equal(withFile.read("stakeholders.csv").toString(), map.engagementPlan(map.compute(rostering)));
    assert.equal(weak.status, 0, "a weak map is a result, not an error");
    assert.equal(weak.json().passed, false);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(unscored.status, 1);
    assert.match(unscored.stderr, /"Chief nurse" has no influence score/);
  } finally {
    for (const run of [plain, withFile, weak, broken, unscored]) cleanUp(run);
  }
});

test("the stakeholder map worked example shows the input the tests use and quotes what the script returns", () => {
  const example = workedExample("stakeholder-map");
  assert.deepEqual(JSON.parse(example.match(/```json\n([\s\S]+?)\n```/)[1]), rostering);
  const [wrong, right] = example.split("## The same map done correctly");
  const signed = (value) => (value === undefined || value === null ? "" : value > 0 ? `+${value}` : String(value));
  for (const item of draft.stakeholders) assert.ok(wrong.includes(`| ${item.name} | ${item.influence} | ${item.interest} | ${signed(item.stance)} | ${signed(item.neededStance)} | ${item.action ?? ""} | ${item.owner ?? ""} |`.replace(/ {2,}/g, " ")), item.name);
  for (const figure of ["All 7 stakeholders sit in \"manage closely\"", "The union is at -2", "asked to move 4 steps", "One owner holds six", "14 findings on this draft and does not pass it: 1 blocker, 10 major and 3 minor"]) assert.ok(wrong.includes(figure), figure);
  const result = map.compute(rostering);
  const byName = new Map(result.grid.map((row) => [row.name, row]));
  const rows = result.plan.map((name) => byName.get(name)).map((row) => `| ${row.name} | ${row.influence} | ${row.interest} | ${row.approach} | ${signed(row.stance)} | ${signed(row.neededStance)} | ${row.gap} | ${row.owner} |`);
  assert.ok(right.includes(rows.join("\n")), "the plan table, in the order to act");
  for (const figure of ["no findings: 7 stakeholders, with 2 to manage closely, 2 to keep satisfied, 2 to keep informed and 1 to monitor", "One opponent has high influence: the staff-side chair", "The largest gap is 2 steps, for the matron for medicine", "No owner has more than 1 stakeholder to manage closely", "only the four owners may see it"]) assert.ok(right.includes(figure), figure);
  assert.equal(result.owners.length, 4);
});
