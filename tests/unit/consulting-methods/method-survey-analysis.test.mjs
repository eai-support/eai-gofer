import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const survey = await loadScript("survey-analysis", "survey-analysis.mjs");

// The worked example: 240 members, given as rows that each stand for n respondents.
const membersCsv = `region,recommend,satisfaction,n
Metro,Yes,5,40
Metro,Yes,4,50
Metro,Yes,3,15
Metro,Yes,,2
Metro,No,1,34
Metro,No,2,30
Metro,No,3,5
Metro,No,,2
Metro,,1,2
Metro,,2,11
Metro,,3,7
Metro,,4,6
Metro,,5,2
Regional,Yes,5,10
Regional,Yes,4,8
Regional,No,1,2
Regional,No,2,3
Regional,No,3,3
Regional,,4,6
Regional,,5,2
`;
const membersSpec = {
  title: "Click and collect member survey", population: 1500,
  questions: [
    { column: "recommend", label: "Would recommend", type: "single", focus: "Yes" },
    { column: "satisfaction", label: "Satisfaction", type: "scale", min: 1, max: 5 },
  ],
  segments: ["region"], countColumn: "n",
  quoted: [{ question: "recommend", answer: "Yes", share: 0.52 }],
  compare: [{ question: "recommend", segment: "region", a: "Regional", b: "Metro" }],
  file: "members.csv",
};
const { file, ...withoutFile } = membersSpec;
const members = { ...withoutFile, csv: membersCsv };

// A survey with no fault: two groups of 100, every question answered.
const cleanRows = [
  ...[["North", "Yes", 5, 20], ["North", "Yes", 4, 30], ["North", "Yes", 3, 20], ["North", "No", 3, 15], ["North", "No", 2, 10], ["North", "No", 1, 5]],
  ...[["South", "Yes", 5, 10], ["South", "Yes", 4, 20], ["South", "Yes", 3, 20], ["South", "No", 3, 25], ["South", "No", 2, 15], ["South", "No", 1, 10]],
].map(([area, renew, score, n]) => ({ area, renew, score, n }));
const clean = {
  population: 1000, countColumn: "n", segments: ["area"],
  questions: [{ column: "renew", type: "single", focus: "Yes" }, { column: "score", type: "scale", min: 1, max: 5 }],
  quoted: [{ question: "renew", answer: "Yes", share: 0.6 }],
  compare: [{ question: "renew", segment: "area", a: "North", b: "South" }],
  rows: cleanRows,
};
const messages = (result, level) => result.checks.filter((check) => !level || check.level === level).map((check) => check.message);
const has = (result, pattern, level) => messages(result, level).some((message) => pattern.test(message));

test("the survey analysis gives the figures its worked example states", () => {
  const result = survey.compute(members);
  assert.deepEqual([result.respondents, result.population, result.responseRate], [240, 1500, 0.16]);
  const [recommend, satisfaction] = result.questions;
  assert.deepEqual([recommend.base, recommend.noAnswer, recommend.nonResponseRate], [204, 36, 0.15]);
  assert.deepEqual(recommend.answers, [
    { answer: "Yes", count: 125, share: 0.6127, marginOfError: 0.0668, shareOfAll: 0.5208 },
    { answer: "No", count: 79, share: 0.3873, marginOfError: 0.0668, shareOfAll: 0.3292 },
  ]);
  assert.deepEqual(satisfaction.answers.map((item) => [item.answer, item.count, item.share]), [[1, 38, 0.161], [2, 44, 0.1864], [3, 30, 0.1271], [4, 70, 0.2966], [5, 54, 0.2288]]);
  assert.deepEqual([satisfaction.base, satisfaction.mean, satisfaction.standardDeviation], [236, 3.25, 1.41]);
  assert.deepEqual(satisfaction.topTwoBox, { count: 124, share: 0.5254, marginOfError: 0.0637 });
  assert.deepEqual(satisfaction.bottomTwoBox, { count: 82, share: 0.3475, marginOfError: 0.0608 });
  const cut = (question, group) => question.bySegment.region.find((item) => item.group === group);
  assert.deepEqual([cut(recommend, "Metro").base, cut(recommend, "Metro").answers[0].share, cut(recommend, "Metro").answers[0].marginOfError, cut(recommend, "Metro").lowBase], [178, 0.6011, 0.0719, false]);
  assert.deepEqual([cut(recommend, "Regional").base, cut(recommend, "Regional").answers[0].share, cut(recommend, "Regional").answers[0].marginOfError, cut(recommend, "Regional").lowBase], [26, 0.6923, 0.1774, true]);
  assert.deepEqual([cut(satisfaction, "Metro").base, cut(satisfaction, "Metro").topTwoBox.share, cut(satisfaction, "Metro").topTwoBox.marginOfError, cut(satisfaction, "Metro").mean], [202, 0.4851, 0.0689, 3.13]);
  assert.deepEqual([cut(satisfaction, "Regional").base, cut(satisfaction, "Regional").topTwoBox.share, cut(satisfaction, "Regional").topTwoBox.marginOfError, cut(satisfaction, "Regional").mean], [34, 0.7647, 0.1426, 3.91]);
  assert.deepEqual(result.comparisons.map((item) => [item.answer, item.a, item.b, item.difference, item.z, item.pValue, item.significant, item.claimed, item.lowBase]), [
    ["Yes", "Metro", "Regional", -0.0912, -0.89, 0.3726, false, true, true],
    ["Top two box", "Metro", "Regional", -0.2796, -3.02, 0.0025, true, false, false],
  ]);
  assert.deepEqual(result.quoted, [{ question: "Would recommend", answer: "Yes", quotedShare: 0.52, shareOfAnswered: 0.6127, shareOfAll: 0.5208, base: 204, basis: "all respondents" }]);
  assert.deepEqual(result.checks.map((check) => check.level), ["major", "major", "major", "major", "major"]);
  for (const expected of [/quoted 52% .* share of all 240 respondents, but 36 gave no valid answer.* 204 who answered, the share is 61\.3%/, /segment bases under 30: region Regional \(n=26\)/, /15% of respondents gave no valid answer/, /sit at both ends: 34\.7% in the bottom two and 52\.5% in the top two/, /Metro \(60\.1%, n=178\) and Regional \(69\.2%, n=26\).*not significant at 95% \(z = -0\.89\)/]) assert.ok(has(result, expected), String(expected));
});

test("the survey statistics agree with an independent calculation", () => {
  // Route 1: one row per respondent, with no count column, gives the same tables.
  const expanded = survey.parseCsv(membersCsv).flatMap(({ n, ...row }) => Array.from({ length: Number(n) }, () => row));
  assert.equal(expanded.length, 240);
  const { csv, countColumn, ...spec } = members;
  const byRow = survey.compute({ ...spec, rows: expanded });
  const byCount = survey.compute(members);
  assert.deepEqual(byRow.questions, byCount.questions);
  assert.deepEqual(byRow.comparisons, byCount.comparisons);

  // Route 2: the margin of error from the variance of the 0 and 1 answers, not from p(1-p).
  const answered = expanded.filter((row) => row.recommend !== "").map((row) => (row.recommend === "Yes" ? 1 : 0));
  const mean = answered.reduce((sum, value) => sum + value, 0) / answered.length;
  const variance = answered.reduce((sum, value) => sum + (value - mean) ** 2, 0) / answered.length;
  const margin = 1.96 * Math.sqrt(variance / answered.length);
  assert.ok(Math.abs(survey.marginOfError(125 / 204, 204) - margin) < 1e-12);
  assert.equal(Math.round(margin * 1e4) / 1e4, byCount.questions[0].answers[0].marginOfError);

  // Route 3: z squared equals the Pearson chi-square of the 2 by 2 table.
  const chiSquare = (table) => {
    const rows = table.map((row) => row[0] + row[1]);
    const columns = [table[0][0] + table[1][0], table[0][1] + table[1][1]];
    const total = rows[0] + rows[1];
    return table.reduce((sum, row, i) => sum + row.reduce((inner, observed, j) => inner + (observed - (rows[i] * columns[j]) / total) ** 2 / ((rows[i] * columns[j]) / total), 0), 0);
  };
  // Route 4: the two-sided p-value by Simpson's rule on the normal density.
  const pValue = (z) => {
    const steps = 2000;
    const width = (2 * Math.abs(z)) / steps;
    const density = (x) => Math.exp(-(x * x) / 2) / Math.sqrt(2 * Math.PI);
    let area = density(-Math.abs(z)) + density(Math.abs(z));
    for (let i = 1; i < steps; i += 1) area += density(-Math.abs(z) + i * width) * (i % 2 ? 4 : 2);
    return 1 - (area * width) / 3;
  };
  for (const [countA, baseA, countB, baseB, z, p] of [[107, 178, 18, 26, -0.89, 0.3726], [98, 202, 26, 34, -3.02, 0.0025], [120, 150, 154, 220, 2.15, 0.0312]]) {
    const result = survey.twoProportionTest(countA, baseA, countB, baseB);
    assert.ok(Math.abs(result.z ** 2 - chiSquare([[countA, baseA - countA], [countB, baseB - countB]])) < 1e-9, "z squared is chi-square");
    assert.ok(Math.abs(result.pValue - pValue(result.z)) < 1e-6, "p-value");
    assert.equal(Math.round(result.z * 100) / 100, z);
    assert.equal(Math.round(result.pValue * 1e4) / 1e4, p);
    assert.equal(result.significant, Math.abs(z) >= 1.96);
  }
  assert.ok(Math.abs(survey.normalCdf(1.96) - 0.975) < 1e-4);
  assert.ok(Math.abs(survey.normalCdf(-1.96) - 0.025) < 1e-4);
  assert.ok(Math.abs(survey.normalCdf(0) - 0.5) < 1e-7);
  assert.deepEqual(survey.twoProportionTest(10, 10, 20, 20), { z: null, pValue: null, significant: false });

  // Route 5: the scale mean, the standard deviation and the top two box from the single rows.
  const scores = expanded.filter((row) => row.satisfaction !== "").map((row) => Number(row.satisfaction));
  const average = scores.reduce((sum, value) => sum + value, 0) / scores.length;
  const deviation = Math.sqrt(scores.reduce((sum, value) => sum + (value - average) ** 2, 0) / (scores.length - 1));
  assert.equal(Math.round(average * 100) / 100, byCount.questions[1].mean);
  assert.equal(Math.round(deviation * 100) / 100, byCount.questions[1].standardDeviation);
  assert.equal(Math.round(((1.96 * deviation) / Math.sqrt(scores.length)) * 100) / 100, byCount.questions[1].meanMarginOfError);
  assert.equal(scores.filter((value) => value >= 4).length, byCount.questions[1].topTwoBox.count);
});

test("the survey analysis raises no check on a clean survey, and tabulates a numeric question", () => {
  const result = survey.compute(clean);
  assert.deepEqual(result.checks, []);
  assert.equal(result.responseRate, 0.2);
  assert.deepEqual(result.quoted[0].basis, "answered");
  assert.deepEqual(result.comparisons.map((item) => [item.answer, item.shareA, item.shareB, item.z, item.significant]), [["Yes", 0.7, 0.5, 2.89, true], ["Top two box", 0.5, 0.3, 2.89, true]]);
  const numeric = survey.compute({ population: 50, questions: [{ column: "visits", type: "numeric" }], rows: [1, 2, 2, 3, 3, 3, 4, 4, 5, 13].flatMap((visits) => [{ visits }, { visits }, { visits }]) }).questions[0];
  assert.deepEqual([numeric.base, numeric.mean, numeric.median, numeric.minimum, numeric.maximum, numeric.standardDeviation, numeric.tested], [30, 4, 3, 1, 13, 3.25, null]);
  assert.equal(numeric.answers, undefined);
});

test("each survey check fires on an input made to trigger it", () => {
  const good = survey.compute(clean);
  const fires = (input, pattern, level) => {
    assert.ok(!has(good, pattern), `the clean survey does not raise ${pattern}`);
    const result = survey.compute(input);
    assert.ok(has(result, pattern, level), `${level} ${pattern} in ${JSON.stringify(messages(result))}`);
    return result;
  };
  // A base under 30, overall.
  const small = fires({ ...clean, segments: [], compare: [], quoted: [], rows: cleanRows.slice(0, 1) }, /"renew" has a base of 20, under 30\. Mark every figure/, "major");
  assert.equal(small.questions[0].lowBase, true);
  // A base under 30 in one group, and the flag on the figures built on it.
  const thin = fires({ ...clean, compare: [], rows: [...cleanRows, { area: "West", renew: "Yes", score: 4, n: 12 }] }, /segment bases under 30: area West \(n=12\)/, "major");
  assert.equal(thin.questions[0].bySegment.area.find((item) => item.group === "West").lowBase, true);
  assert.deepEqual(thin.comparisons.filter((item) => item.b === "West").map((item) => item.lowBase), [true, true, true, true]);
  // A difference the author reports that is not significant.
  const close = cleanRows.map((row) => (row.area === "South" && row.renew === "Yes" && row.score === 5 ? { ...row, n: 25 } : row.area === "South" && row.renew === "No" && row.score === 3 ? { ...row, n: 10 } : row));
  fires({ ...clean, quoted: [], rows: close }, /North \(70%, n=100\) and South \(65%, n=100\) on "renew: Yes" is not significant at 95% \(z = 0\.75\)\. Do not report it/, "major");
  assert.ok(!has(survey.compute({ ...clean, quoted: [], compare: [], rows: close }), /not significant/), "a difference nobody reports raises no check");
  // Item non-response over the threshold, and a share quoted on the full sample.
  const skipped = [...cleanRows, { area: "North", renew: "", score: 3, n: 30 }];
  fires({ ...clean, quoted: [], rows: skipped }, /13% of respondents gave no valid answer to "renew", above the 10% threshold/, "major");
  assert.ok(!has(survey.compute({ ...clean, quoted: [], rows: skipped, nonResponseThreshold: 0.2 }), /gave no valid answer/));
  fires({ ...clean, quoted: [{ question: "renew", answer: "Yes", share: 0.52 }], rows: skipped }, /quoted 52% for "renew: Yes" is a share of all 230 respondents, but 30 gave no valid answer\. Of the 200 who answered, the share is 60%/, "major");
  fires({ ...clean, quoted: [{ question: "renew", answer: "Yes", share: 0.75 }] }, /quoted 75% for "renew: Yes" does not match the data\. The share is 60% of the 200 who answered/, "major");
  // A scale whose mean hides the spread: answers at both ends, then answers piled at one end.
  fires({ ...clean, rows: cleanRows.map((row) => ({ ...row, score: row.renew === "Yes" ? 5 : 1 })) }, /"score" sit at both ends: 40% in the bottom two and 60% in the top two\. The mean of 3\.4 describes few/, "major");
  fires({ ...clean, rows: cleanRows.map((row) => ({ ...row, score: row.score <= 2 ? 1 : 5 })) }, /"score" are skewed \(skewness -1\.5\)\. Do not give the mean alone: give the top two box/, "minor");
  // No population, answers outside the range, no valid answer, and many tests.
  const { population, ...noPopulation } = clean;
  fires(noPopulation, /population size was not given, so the response rate cannot be stated/, "minor");
  assert.equal(survey.compute(noPopulation).responseRate, null);
  fires({ ...clean, rows: [...cleanRows, { area: "North", renew: "Yes", score: 7, n: 2 }, { area: "North", renew: "Yes", score: "high", n: 1 }] }, /"score" has 3 answers outside its range of 1 to 5\. They are left out of the base/, "major");
  fires({ ...clean, questions: [{ column: "renew", type: "single", options: ["Yes", "No"] }], rows: [...cleanRows, { area: "North", renew: "Maybe", score: 3, n: 1 }] }, /"renew" has 1 answer outside its options/, "major");
  fires({ ...clean, compare: [], quoted: [], rows: cleanRows.map((row) => ({ ...row, renew: "NA" })) }, /No respondent gave a valid answer to "renew"/, "blocker");
  const seven = ["A", "B", "C", "D", "E", "F", "G"].flatMap((area) => cleanRows.filter((row) => row.area === "North").map((row) => ({ ...row, area })));
  fires({ ...clean, compare: [], rows: seven }, /42 tests were run\. At 95%, about 1 test in 20 is significant by chance/, "minor");
});

test("the survey analysis refuses input it cannot compute, and says what to give", () => {
  const refuses = (input, pattern) => assert.throws(() => survey.compute(input), (error) => error instanceof Error && pattern.test(error.message), String(pattern));
  refuses(null, /must be a JSON object/);
  refuses({ questions: clean.questions }, /Give the responses as "rows"/);
  refuses({ ...clean, rows: [] }, /There are no responses/);
  refuses({ ...clean, rows: ["Yes"] }, /Each response row must be an object/);
  refuses({ ...clean, questions: [] }, /Give "questions"/);
  refuses({ ...clean, questions: [{ column: "renewal", type: "single" }] }, /names the column "renewal", which is not in the responses\. The columns are: area, renew, score, n\./);
  refuses({ ...clean, questions: [{ column: "renew", type: "multi" }] }, /Use "single", "scale" or "numeric"/);
  refuses({ ...clean, questions: [{ column: "score", type: "scale" }] }, /is a scale\. Give its range as whole numbers/);
  refuses({ ...clean, questions: [{ column: "renew", type: "single", options: ["Yes"] }] }, /"options" must list at least two answers/);
  refuses({ ...clean, questions: [{ column: "renew", type: "single", options: ["Yes", "No"], focus: "Maybe" }], compare: [], quoted: [] }, /focus "Maybe", which is not one of its options/);
  // A focus answer that nobody chose is a share of zero, not an error.
  assert.deepEqual(survey.compute({ ...clean, questions: [{ column: "renew", type: "single", focus: "Maybe" }], compare: [], quoted: [] }).questions[0].answers.at(-1), { answer: "Maybe", count: 0, share: 0, marginOfError: 0, shareOfAll: 0 });
  refuses({ ...clean, segments: "area" }, /"segments" must be a list/);
  refuses({ ...clean, segments: ["region"] }, /A segment names the column "region"/);
  refuses({ ...clean, countColumn: "weight" }, /countColumn names the column "weight"/);
  refuses({ ...clean, rows: [{ ...cleanRows[0], n: 1.5 }] }, /Row 1 has the count "1\.5"\. A count is a whole number/);
  refuses({ ...clean, population: 100 }, /population is 100, but there are 200 respondents/);
  refuses({ ...clean, population: "many" }, /population must be a number above zero/);
  refuses({ ...clean, nonResponseThreshold: 10 }, /nonResponseThreshold must be a fraction/);
  refuses({ ...clean, compare: [{ question: "price", segment: "area", a: "North", b: "South" }] }, /compare 1 names the question "price"/);
  refuses({ ...clean, compare: [{ question: "renew", segment: "size", a: "North", b: "South" }] }, /compare 1 names the segment "size"/);
  refuses({ ...clean, compare: [{ question: "renew", segment: "area", a: "North", b: "East" }] }, /compare 1 names the group "East", which is not a value of "area"/);
  refuses({ ...clean, compare: [{ question: "renew", segment: "area", a: "North", b: "North" }] }, /compares "North" with itself/);
  refuses({ ...clean, compare: [{ question: "renew", answer: "Maybe", segment: "area", a: "North", b: "South" }] }, /compare 1 names the answer "Maybe"/);
  refuses({ ...clean, quoted: [{ question: "renew", answer: "Yes", share: 60 }] }, /quoted 1 needs "share" as a fraction/);
  refuses({ ...clean, quoted: [{ question: "renew", answer: "Maybe", share: 0.6 }] }, /quoted 1 names the answer "Maybe"/);
  const numeric = { questions: [{ column: "visits", type: "numeric" }], segments: ["area"], rows: [{ area: "North", visits: 2 }, { area: "South", visits: 3 }] };
  refuses({ ...numeric, compare: [{ question: "visits", segment: "area", a: "North", b: "South" }] }, /numeric question\. The script tests shares only/);
  refuses({ ...numeric, quoted: [{ question: "visits", share: 0.5 }] }, /A numeric question has no shares/);
  assert.throws(() => survey.parseCsv("a,b\n1\n"), /CSV row 2 has 1 cells\. The header has 2\./);
  assert.throws(() => survey.parseCsv("a,b\n"), /header row and at least one response row/);
  assert.deepEqual(survey.parseCsv('\uFEFFname,note\r\n"Lee, Kim","said ""yes"""\r\n\r\nPat,\r\n'), [{ name: "Lee, Kim", note: 'said "yes"' }, { name: "Pat", note: "" }]);
});

test("the survey workbook carries formulas whose values are the computed figures", () => {
  const buffer = survey.toWorkbook(survey.compute(members));
  assert.match(unzip(buffer)["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Questions" sheetId="2"[^>]*\/><sheet name="Means" sheetId="3"[^>]*\/><sheet name="Segments" sheetId="4"[^>]*\/><sheet name="Tests" sheetId="5"/);
  const cells = formulas(buffer);
  const at = (sheet, cell) => cells.find(([file, name]) => file === `xl/worksheets/sheet${sheet}.xml` && name === cell)?.slice(2);
  assert.deepEqual(at(1, "B5"), ["B3/B4", 0.16]);
  assert.deepEqual(at(1, "D10"), ["C10/$B$3", 0.15]);
  assert.deepEqual(at(2, "F2"), ["D2/E2", 0.6127]);
  assert.deepEqual(at(2, "G2"), ["1.96*SQRT(F2*(1-F2)/E2)", 0.0668]);
  assert.deepEqual(at(2, "H2"), ["D2/Summary!$B$3", 0.5208]);
  assert.deepEqual(at(3, "C2"), ["SUMPRODUCT(Questions!C4:C8,Questions!D4:D8)/B2", 3.25]);
  assert.deepEqual(at(3, "G2"), ["SUM(Questions!D7:D8)", 124]);
  assert.deepEqual(at(3, "H2"), ["G2/B2", 0.5254]);
  assert.deepEqual(at(4, "G4"), ["E4/F4", 0.6923]);
  assert.deepEqual(at(4, "H4"), ["1.96*SQRT(G4*(1-G4)/F4)", 0.1774]);
  assert.deepEqual(at(5, "M2"), ["(G2-K2)/SQRT(((E2+I2)/(F2+J2))*(1-((E2+I2)/(F2+J2)))*(1/F2+1/J2))", -0.89]);
  assert.deepEqual(at(5, "N2"), ["2*(1-NORMSDIST(ABS(M2)))", 0.3726]);
  assert.deepEqual(at(5, "M3").slice(1), [-3.02]);
  assert.equal(cells.length, 72);
  assert.match(unzip(buffer)["xl/worksheets/sheet4.xml"], /Under 30/);
  assert.ok(buffer.equals(survey.toWorkbook(survey.compute(members))), "two runs give the same bytes");
  // A survey with no population, no segment and a numeric question still gives a workbook.
  const plain = unzip(survey.toWorkbook(survey.compute({ questions: [{ column: "visits", type: "numeric" }], rows: [{ visits: 2 }, { visits: 4 }] })));
  assert.match(plain["xl/worksheets/sheet1.xml"], /Not given/);
  assert.match(plain["xl/worksheets/sheet3.xml"], /<c r="C2" s="4"><v>3<\/v><\/c>/);
});

test("the survey script runs from the command line, with a CSV file, with and without an output file", () => {
  const files = { "spec.json": membersSpec, "members.csv": membersCsv };
  const plain = runShipped("survey-analysis", "survey-analysis.mjs", files, ["spec.json"]);
  const withFile = runShipped("survey-analysis", "survey-analysis.mjs", files, ["spec.json", "--out", "survey.xlsx"]);
  const broken = runShipped("survey-analysis", "survey-analysis.mjs", { "spec.json": "{" }, ["spec.json"]);
  const noCsv = runShipped("survey-analysis", "survey-analysis.mjs", { "spec.json": membersSpec }, ["spec.json"]);
  const none = runShipped("survey-analysis", "survey-analysis.mjs", {}, []);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().questions[0].answers[0].share, 0.6127);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.equal(withFile.json().comparisons[1].z, -3.02);
    assert.ok(withFile.read("survey.xlsx").equals(survey.toWorkbook(survey.compute(members))), "the file is the workbook of the same input");
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(noCsv.status, 1);
    assert.match(noCsv.stderr, /responses file .*members\.csv cannot be read/);
    assert.equal(none.status, 1);
    assert.match(none.stderr, /Give the input file/);
  } finally {
    for (const run of [plain, withFile, broken, noCsv, none]) cleanUp(run);
  }
});

test("the survey worked example shows the input the tests use and quotes the figures the script returns", () => {
  const example = workedExample("survey-analysis");
  assert.ok(example.includes(`\`\`\`csv\n${membersCsv}\`\`\``), "the responses");
  assert.deepEqual(JSON.parse(example.match(/```json\n([\s\S]+?)\n```/)[1]), membersSpec);
  const correct = example.split("## The same survey done correctly")[1];
  for (const figure of ["240 of 1,500", "16%", "| Yes | 125 | 61.27% | 6.68 points |", "| No | 79 | 38.73% | 6.68 points |", "| No answer | 36 | 15% of all respondents |", "| 38 | 44 | 30 | 70 | 54 |", "| 16.1% | 18.64% | 12.71% | 29.66% | 22.88% |", "124 members, 52.54%", "6.37 points", "82 members, 34.75%", "Mean: 3.25", "60.11% (n=178, margin 7.19 points)", "69.23% (n=26, margin 17.74 points)", "| -0.89 | 0.3726 | No |", "48.51% (n=202, margin 6.89 points)", "76.47% (n=34, margin 14.26 points)", "| -3.02 | 0.0025 | Yes |", "five checks, all major"]) assert.ok(correct.includes(figure), figure);
});
