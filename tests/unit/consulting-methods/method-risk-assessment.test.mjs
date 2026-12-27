import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const register = await loadScript("risk-assessment", "risk-assessment.mjs");
const example = workedExample("risk-assessment");
// The worked example, done correctly: the input is the json block the example shows.
const meters = JSON.parse(example.match(/```json\n([\s\S]+?)\n```/)[1]);
// The worked example's first draft.
const draftRow = (id, risk, response, action, owner, more = {}) => ({ id, risk, likelihood: 4, impact: 4, response, ...(action ? { action } : {}), ...(owner ? { owner } : {}), ...more });
const draft = {
  title: "Smart meter programme: risk register",
  risks: [
    draftRow("1", "Supplier delays", "monitor", "Monitor the supplier", "Procurement"),
    draftRow("2", "Pit condition", "mitigate", "Add crews if needed", "Field delivery"),
    draftRow("3", "Billing integration", "monitor", "Track in the weekly meeting", null),
    draftRow("4", "Customer pushback", "mitigate", "Communications plan", "Customer team"),
    draftRow("5", "Network coverage", "mitigate", null, "IT"),
    draftRow("6", "The pit survey contractor has withdrawn", "mitigate", "Find a new contractor", "Field delivery", { happened: true }),
  ],
};
const levels = (result) => ["blocker", "major", "minor"].map((level) => result.checks.filter((check) => check.level === level).length);
const has = (result, pattern, level) => result.checks.some((check) => (!level || check.level === level) && pattern.test(check.message));
const change = (id, changes) => ({ ...meters, risks: meters.risks.map((risk) => (risk.id === id ? { ...risk, ...changes } : risk)) });

test("the risk register rates, ranks and places the risks of its worked example", () => {
  const result = register.compute(meters);
  assert.deepEqual(result.register.map((risk) => [risk.rank, risk.id, risk.likelihood, risk.impact, risk.score, risk.rating, risk.residualScore, risk.scoreAfter, risk.ratingAfter]), [
    [1, "R2", 4, 4, 16, "High", 9, 9, "Medium"],
    [2, "R3", 3, 5, 15, "High", 8, 8, "Medium"],
    [3, "R6", 2, 5, 10, "Medium", 5, 5, "Low"],
    [4, "R1", 3, 3, 9, "Medium", 6, 6, "Low"],
    [5, "R5", 3, 3, 9, "Medium", 6, 6, "Low"],
    [6, "R4", 4, 2, 8, "Medium", 4, 4, "Low"],
    [7, "R7", 2, 2, 4, "Low", null, 4, "Low"],
  ]);
  assert.deepEqual([result.risks, result.top, result.counts, result.countsAfter], [7, ["R2", "R3"], { high: 2, medium: 4, low: 1 }, { high: 0, medium: 2, low: 5 }]);
  assert.deepEqual(result.scale, { max: 5, high: 15, medium: 8, likelihood: ["Rare: under 10%", "Unlikely: 10 to 30%", "Possible: 30 to 50%", "Likely: 50 to 80%", "Almost certain: over 80%"], impact: meters.scale.impact });
  assert.equal(result.register[0].statement, "Because one meter pit in seven is flooded or damaged, installation may run slower than planned, leading to the programme finishing 4 months late.");
  assert.equal(result.register[0].cell, "likelihood 4, impact 4");
  assert.deepEqual(result.heatMap.map((row) => [row.impact, row.risks.map((cell) => cell.join(", "))]), [
    [5, ["", "R6", "R3", "", ""]],
    [4, ["", "", "", "R2", ""]],
    [3, ["", "", "R1, R5", "", ""]],
    [2, ["", "R7", "", "R4", ""]],
    [1, ["", "", "", "", ""]],
  ]);
  assert.deepEqual(result.checks, [{ level: "minor", message: "R6 has the highest impact (5) and a rating of 10, which is not high. A low likelihood hides a severe event. Report it beside the high risks." }]);
  assert.equal(result.passed, true);

  // By another route: rate each input risk directly, sort the ratings, and count the map.
  const direct = meters.risks.map((risk) => risk.likelihood.score * risk.impact.score).sort((a, b) => b - a);
  assert.deepEqual(result.register.map((risk) => risk.score), direct);
  assert.equal(direct.filter((score) => score >= 15).length, result.counts.high);
  assert.equal(result.heatMap.flatMap((row) => row.counts).reduce((sum, count) => sum + count, 0), meters.risks.length);
  for (const risk of meters.risks) assert.ok(result.heatMap.find((row) => row.impact === risk.impact.score).risks[risk.likelihood.score - 1].includes(risk.id), risk.id);
});

test("the risk register check fails the first draft of its worked example", () => {
  const result = register.compute(draft);
  assert.equal(result.passed, false);
  assert.equal(result.checks.length, 30);
  assert.deepEqual(levels(result), [2, 24, 4]);
  assert.deepEqual([result.counts, result.top.length], [{ high: 6, medium: 0, low: 0 }, 6]);
  for (const [level, expected] of [
    ["major", /The impact scale is not defined/],
    ["major", /All 6 risks have a rating of 16/],
    ["major", /6 risks are rated high, and the limit is 5/],
    ["major", /Risk 3 states no cause, event and consequence\. It reads as a topic, not a risk/],
    ["major", /Risk 1 gives no basis for its likelihood score of 4 and impact score of 4/],
    ["major", /Risk 1 is rated high \(16\) and its response is "monitor"/],
    ["blocker", /Risk 3 is rated high \(16\) and has no owner/],
    ["blocker", /Risk 5 is rated high \(16\) and has no action/],
    ["major", /Risk 4 is rated high \(16\) and has no early-warning trigger/],
    ["major", /Risk 6 has already happened\. It is an issue, not a risk\. Move it to the issue log \(status-report\)/],
    ["minor", /Risk 2 is rated high and has no residual rating/],
  ]) assert.ok(has(result, expected, level), String(expected));
  assert.equal(result.register[1].response, "reduce", "mitigate is read as reduce");
});

test("each risk register check fires on an input made to trigger it, and not on the good register", () => {
  const good = register.compute(meters);
  const fires = (input, pattern, level) => {
    assert.ok(!has(good, pattern), `the good register does not raise ${pattern}`);
    const result = register.compute(input);
    assert.ok(has(result, pattern, level), `${level} ${pattern} in ${JSON.stringify(result.checks)}`);
    assert.equal(result.passed, level === "minor");
    return result;
  };
  fires(change("R1", { cause: "" }), /R1 states no cause\. It reads as a worry, not a risk/, "major");
  fires(change("R1", { event: " ", consequence: null }), /R1 states no event and consequence\. It reads as a topic/, "major");
  fires(change("R4", { likelihood: { score: 4 } }), /R4 gives no basis for its likelihood score of 4\./, "major");
  fires(change("R4", { impact: 2 }), /R4 gives no basis for its impact score of 2\./, "major");
  const flat = { ...meters, risks: meters.risks.slice(3).map((risk) => ({ ...risk, likelihood: { score: 2, basis: "A count" }, impact: { score: 3, basis: "A cost" }, residual: undefined })) };
  fires(flat, /All 4 risks have a rating of 6\. A register that rates every risk the same/, "major");
  assert.ok(!has(register.compute({ ...flat, risks: flat.risks.slice(0, 2) }), /rates every risk the same/), "two risks can share a rating");
  fires({ ...meters, topLimit: 1 }, /2 risks are rated high, and the limit is 1/, "major");
  fires(change("R2", { owner: "" }), /R2 is rated high \(16\) and has no owner/, "blocker");
  fires(change("R7", { owner: "" }), /^R7 has no owner\.$/, "minor");
  fires(change("R2", { action: null }), /R2 is rated high \(16\) and has no action/, "blocker");
  assert.equal(register.compute(change("R7", { action: null })).checks.length, 1, "a low risk can have no action");
  fires(change("R3", { trigger: "" }), /R3 is rated high \(15\) and has no early-warning trigger/, "major");
  fires(change("R3", { response: "Monitor" }), /R3 is rated high \(15\) and its response is "monitor"\. Watching a high risk does not change it/, "major");
  fires(change("R7", { response: "monitor" }), /R7 has the response "monitor", which is not a response\. Use "accept"/, "minor");
  fires(change("R3", { response: "" }), /R3 has no response\. Choose avoid, reduce, transfer or accept/, "major");
  fires(change("R7", { response: null }), /R7 has no response/, "minor");
  fires(change("R1", { residual: { likelihood: 4, impact: 3 } }), /R1 has a residual rating of 12, above its rating of 9 before the response\. A response cannot raise the risk/, "blocker");
  fires(change("R1", { residual: { likelihood: 3, impact: 3 } }), /R1 has the same rating before and after its response \(9\)/, "minor");
  assert.ok(!has(register.compute(change("R7", { residual: { likelihood: 2, impact: 2 } })), /same rating before and after/), "an accepted risk keeps its rating");
  fires(change("R2", { residual: null }), /R2 is rated high and has no residual rating/, "minor");
  fires(change("R5", { happened: true }), /R5 has already happened\. It is an issue, not a risk/, "major");
  fires({ ...meters, scale: { max: 5 } }, /The impact scale is not defined/, "major");
  const four = { ...meters, scale: { max: 4, impact: ["a", "b", "c", "d"] }, risks: meters.risks.slice(3).map((risk) => ({ ...risk, impact: { score: 2, basis: "A cost" }, residual: undefined })) };
  fires(four, /The likelihood scale is not defined for a scale of 1 to 4/, "major");
  assert.deepEqual(register.compute({ ...four, scale: { ...four.scale, likelihood: ["a", "b", "c", "d"] } }).checks, []);
  assert.ok(has(good, /R6 has the highest impact \(5\) and a rating of 10, which is not high/, "minor"));
  assert.ok(!has(good, /R3 has the highest impact/), "a high risk at the highest impact is already in view");
  fires({ ...meters, risks: meters.risks.map((risk) => ({ ...risk, category: "Delivery" })) }, /All 7 risks are in one category: Delivery\. Scan the other categories/, "minor");
});

test("the risk register uses the stated scale and bands, and refuses input it cannot read", () => {
  // The default bands are 60% and 30% of the highest rating, rounded up.
  const bands = (max) => {
    const { scale } = register.compute({ scale: { max }, risks: [{ risk: "A", likelihood: 1, impact: 1 }] });
    return [scale.high, scale.medium];
  };
  assert.deepEqual([3, 4, 5, 10].map(bands), [[6, 3], [10, 5], [15, 8], [60, 30]]);
  const rated = (likelihood, impact, scale = {}) => register.compute({ scale, risks: [{ risk: "A", likelihood, impact }] }).register[0].rating;
  assert.deepEqual([rated(3, 5), rated(2, 4), rated(2, 2), rated(1, 7, { max: 10 }), rated(7, 9, { max: 10 }), rated(3, 4, { high: 12, medium: 6 })], ["High", "Medium", "Low", "Low", "High", "High"]);
  // Ties: the higher impact first, then the order given.
  const tied = register.compute({ risks: [{ id: "a", risk: "A", likelihood: 4, impact: 2 }, { id: "b", risk: "B", likelihood: 2, impact: 4 }, { id: "c", risk: "C", likelihood: 2, impact: 4 }] });
  assert.deepEqual(tied.register.map((risk) => risk.id), ["b", "c", "a"]);
  assert.equal(register.compute({ risks: [{ risk: "A", likelihood: 1, impact: 1 }] }).register[0].id, "R1");

  const refuses = (input, pattern) => assert.throws(() => register.compute(input), (error) => error instanceof Error && pattern.test(error.message), String(pattern));
  refuses([], /must be a JSON object/);
  refuses({ risks: [] }, /Give "risks"/);
  refuses({ risks: ["Supplier delays"] }, /Risk 1 must be an object/);
  refuses({ risks: [{ likelihood: 3, impact: 3 }] }, /R1 has no wording\. Give its cause, event and consequence/);
  refuses({ risks: [meters.risks[0], { ...meters.risks[1], id: "r1" }] }, /Two risks have the id "r1"/);
  refuses(change("R1", { likelihood: { score: 6, basis: "x" } }), /R1 has the likelihood score "6"\. Give a whole number from 1 to 5/);
  refuses(change("R1", { impact: undefined }), /R1 has the impact score ""\. Give a whole number from 1 to 5/);
  refuses(change("R1", { impact: { score: 2.5 } }), /R1 has the impact score "2\.5"/);
  refuses(change("R1", { response: "ignore" }), /R1 has the response "ignore"\. Use "avoid", "reduce", "transfer" or "accept"/);
  refuses(change("R1", { residual: { likelihood: 2 } }), /R1: "residual" needs a likelihood and an impact/);
  refuses(change("R1", { happened: "yes" }), /"happened" must be true or false/);
  refuses({ ...meters, scale: { max: 2 } }, /scale\.max must be a whole number from 3 to 10/);
  refuses({ ...meters, scale: { high: 8, medium: 8 } }, /scale\.medium and scale\.high must be whole numbers with medium below high, and high no more than 25/);
  refuses({ ...meters, scale: { impact: ["low", "high"] } }, /scale\.impact must be a list of 5 lines/);
  refuses({ ...meters, scale: "1 to 5" }, /"scale" must be an object/);
  refuses({ ...meters, topLimit: 0 }, /topLimit must be a whole number of 1 or more/);
});

test("the risk register workbook carries the ratings, the counts and the heat map as formulas with the computed values", () => {
  const result = register.compute(meters);
  const buffer = register.toWorkbook(result);
  assert.match(unzip(buffer)["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Register" sheetId="2"[^>]*\/><sheet name="Heat map" sheetId="3"/);
  const cells = formulas(buffer);
  const at = (sheet, cell) => cells.find(([file, name]) => file === `xl/worksheets/sheet${sheet}.xml` && name === cell)?.slice(2);
  assert.deepEqual(at(2, "I2"), ["E2*G2", 16]);
  assert.deepEqual(at(2, "Q2"), ["IF(COUNT(O2:P2)=2,O2*P2,I2)", 9]);
  assert.deepEqual(at(2, "Q8"), ["IF(COUNT(O8:P8)=2,O8*P8,I8)", 4]);
  assert.deepEqual(["I2", "I3", "I4", "I5", "I6", "I7", "I8"].map((cell) => at(2, cell)[1]), [16, 15, 10, 9, 9, 8, 4]);
  assert.deepEqual(at(1, "B9"), ['COUNTIF(Register!I2:I8,">="&B4)', 2]);
  assert.deepEqual(at(1, "B10"), ['COUNTIFS(Register!I2:I8,">="&B5,Register!I2:I8,"<"&B4)', 4]);
  assert.deepEqual(at(1, "B11"), ['COUNTIF(Register!I2:I8,"<"&B5)', 1]);
  assert.deepEqual(["C9", "C10", "C11"].map((cell) => at(1, cell)[1]), [0, 2, 5]);
  assert.deepEqual(at(1, "C9"), ['COUNTIF(Register!Q2:Q8,">="&B4)', 0]);
  assert.deepEqual(at(1, "B12"), ["COUNTA(Register!B2:B8)", 7]);
  // Heat map: impact 5 is in row 3, likelihood 1 to 5 in columns B to F.
  assert.deepEqual(at(3, "C3"), ["COUNTIFS(Register!$E$2:$E$8,C$2,Register!$G$2:$G$8,$A3)", 1]);
  assert.deepEqual(at(3, "D5"), ["COUNTIFS(Register!$E$2:$E$8,D$2,Register!$G$2:$G$8,$A5)", 2]);
  assert.deepEqual(["B", "C", "D", "E", "F"].map((column) => at(3, `${column}6`)[1]), [0, 1, 0, 1, 0]);
  assert.equal(cells.length, 46);
  const sheets = unzip(buffer);
  assert.match(sheets["xl/worksheets/sheet1.xml"], /minor: R6 has the highest impact/);
  assert.match(sheets["xl/worksheets/sheet1.xml"], /Over AUD 1 million, over 6 months late, harm to a person, or a regulator's notice/);
  assert.match(sheets["xl/worksheets/sheet3.xml"], /R1, R5/);
  assert.ok(buffer.equals(register.toWorkbook(register.compute(meters))), "two runs give the same bytes");
  const weak = unzip(register.toWorkbook(register.compute(draft)));
  assert.match(weak["xl/worksheets/sheet1.xml"], /blocker: Risk 3 is rated high \(16\) and has no owner/);
  assert.match(weak["xl/worksheets/sheet1.xml"], /Not defined\./);
});

test("the risk register script runs from the command line and writes the workbook", () => {
  const plain = runShipped("risk-assessment", "risk-assessment.mjs", { "risks.json": meters }, ["risks.json"]);
  const withFile = runShipped("risk-assessment", "risk-assessment.mjs", { "risks.json": meters }, ["risks.json", "--out", "register.xlsx"]);
  const weak = runShipped("risk-assessment", "risk-assessment.mjs", { "risks.json": draft }, ["risks.json"]);
  const broken = runShipped("risk-assessment", "risk-assessment.mjs", { "risks.json": "{" }, ["risks.json"]);
  const unscored = runShipped("risk-assessment", "risk-assessment.mjs", { "risks.json": { risks: [{ risk: "Supplier delays" }] } }, ["risks.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().passed, true);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.deepEqual(withFile.json().top, ["R2", "R3"]);
    assert.ok(withFile.read("register.xlsx").equals(register.toWorkbook(register.compute(meters))), "the file is the workbook of the same input");
    assert.equal(weak.status, 0, "a weak register is a result, not an error");
    assert.equal(weak.json().passed, false);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(unscored.status, 1);
    assert.match(unscored.stderr, /R1 has the likelihood score ""/);
  } finally {
    for (const run of [plain, withFile, weak, broken, unscored]) cleanUp(run);
  }
});

test("the risk register worked example shows the draft the tests use and quotes what the script returns", () => {
  const [wrong, right] = example.split("## The same register done correctly");
  const shown = { monitor: "Monitor", mitigate: "Mitigate" };
  for (const row of draft.risks) assert.ok(wrong.includes(`| ${row.id} | ${row.risk} | 4 | 4 | 16 | ${shown[row.response]} | ${row.action ?? ""} | ${row.owner ?? ""} |`.replace(/ {2,}/g, " ")), row.risk);
  assert.ok(wrong.includes("30 findings on this draft and does not pass it: 2 blockers, 24 major and 4 minor"));
  const result = register.compute(meters);
  for (const risk of result.register) assert.ok(right.includes(`| ${risk.rank} | ${risk.id} | ${risk.statement} | ${risk.likelihood} | ${risk.impact} | ${risk.score} | ${risk.rating} | ${risk.response} | ${risk.owner} | ${risk.residualScore ?? ""} | ${risk.ratingAfter} |`.replace(/ {2,}/g, " ")), risk.id);
  for (const row of result.heatMap) assert.ok(right.includes(`| ${row.impact} | ${row.risks.map((cell) => cell.join(", ")).join(" | ")} |`.replace(/ {2,}/g, " ")), `impact ${row.impact}`);
  for (const figure of ["high from a rating of 15 and medium from 8", "2 risks are high, 4 are medium and 1 is low", "0 are high, 2 are medium and 5 are low", "with 1 minor finding: R6 has the highest impact (5) and a rating of 10, which is not high"]) assert.ok(right.includes(figure), figure);
});
