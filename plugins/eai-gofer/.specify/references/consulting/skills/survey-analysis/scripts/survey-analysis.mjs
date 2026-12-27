#!/usr/bin/env node
// Tabulate survey responses: bases, shares with margins of error, scale means, segment cuts and significance tests.
//
//   node scripts/survey-analysis.mjs <spec.json> [--out <file.xlsx>]
//
// Input: one JSON file with the specification and the responses.
//   {
//     "title": "Member survey", "population": 1500, "nonResponseThreshold": 0.10,
//     "questions": [
//       { "column": "recommend", "label": "Would recommend", "type": "single", "focus": "Yes" },
//       { "column": "satisfaction", "type": "scale", "min": 1, "max": 5 },
//       { "column": "visits", "type": "numeric" }
//     ],
//     "segments": ["region"],
//     "countColumn": "n",
//     "quoted":  [{ "question": "recommend", "answer": "Yes", "share": 0.52 }],
//     "compare": [{ "question": "recommend", "segment": "region", "a": "Metro", "b": "Regional" }],
//     "rows": [{ "region": "Metro", "recommend": "Yes", "satisfaction": 4, "visits": 3 }]
//   }
// Responses: give "rows" (a list of objects), or "csv" (the CSV text, header row first), or "file" (the path of a CSV file,
// read from the folder of the specification). One row is one respondent. A blank cell, NA or N/A is "no answer".
// countColumn is optional: it names a column that says how many respondents the row stands for.
// type: "single" (one choice; "options" may list the valid answers), "scale" (whole numbers from min to max), "numeric".
// focus: the answer that is tested between segments. Without it, the script takes the most chosen answer. A scale is tested on its top two box.
// quoted: shares you intend to state. compare: differences between two segment groups that you intend to state.
// Every pair of groups in each segment is tested. Margins of error and tests are at 95% (z = 1.96) and assume a simple random sample with no weights.
// It prints the results as JSON. Exit code 1 means the input cannot be computed. A "blocker" check means do not present the figures.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { workbook } from "../../../lib/xlsx.mjs";

export const Z = 1.96;
const LOW_BASE = 30;
const round = (value, places = 4) => (value === null || value === undefined || !Number.isFinite(value) ? null : Math.round(value * 10 ** places) / 10 ** places);
const percent = (share) => `${Math.round(share * 1000) / 10}%`;

// The margin of error of a share at 95%, for a simple random sample.
export const marginOfError = (share, base) => (base > 0 ? Z * Math.sqrt((share * (1 - share)) / base) : null);

// The standard normal distribution function, from the error function (Abramowitz and Stegun 7.1.26).
export function normalCdf(x) {
  const t = 1 / (1 + 0.3275911 * (Math.abs(x) / Math.SQRT2));
  const erf = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x) / 2);
  return x >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}

// The two-proportion z test with the pooled share. z is null when both shares are 0 or both are 1.
export function twoProportionTest(countA, baseA, countB, baseB) {
  if (!(baseA > 0) || !(baseB > 0)) return { z: null, pValue: null, significant: false };
  const pooled = (countA + countB) / (baseA + baseB);
  const error = Math.sqrt(pooled * (1 - pooled) * (1 / baseA + 1 / baseB));
  if (error === 0) return { z: null, pValue: null, significant: false };
  const z = (countA / baseA - countB / baseB) / error;
  return { z, pValue: 2 * (1 - normalCdf(Math.abs(z))), significant: Math.abs(z) >= Z };
}

// Read CSV text into a list of objects. Quoted fields may hold commas, quotes and line breaks.
export function parseCsv(text) {
  const records = [];
  let record = [];
  let field = "";
  let quoted = false;
  const source = String(text).replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field === "") quoted = true;
    else if (char === ",") {
      record.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i += 1;
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else field += char;
  }
  if (field !== "" || record.length) {
    record.push(field);
    records.push(record);
  }
  const filled = records.filter((cells) => cells.some((cell) => cell.trim() !== ""));
  if (filled.length < 2) throw new Error("The CSV needs a header row and at least one response row.");
  const header = filled[0].map((name) => name.trim());
  return filled.slice(1).map((cells, index) => {
    if (cells.length !== header.length) throw new Error(`CSV row ${index + 2} has ${cells.length} cells. The header has ${header.length}.`);
    return Object.fromEntries(header.map((name, column) => [name, cells[column]]));
  });
}

const missingWords = new Set(["", "na", "n/a"]);
const isBlank = (value) => value === null || value === undefined || missingWords.has(String(value).trim().toLowerCase());

function readRows(input) {
  const rows = Array.isArray(input.rows) ? input.rows : typeof input.csv === "string" ? parseCsv(input.csv) : null;
  if (!rows) throw new Error('Give the responses as "rows" (a list of objects), "csv" (the CSV text) or "file" (the path of a CSV file).');
  if (!rows.length) throw new Error("There are no responses. Give at least one row.");
  if (rows.some((row) => !row || typeof row !== "object" || Array.isArray(row))) throw new Error("Each response row must be an object with one value per column.");
  return rows;
}

// Tally one question over a set of weighted rows.
function tally(question, rows) {
  const total = rows.reduce((sum, row) => sum + row.weight, 0);
  let base = 0;
  let invalid = 0;
  const counts = new Map(question.type === "scale" ? Array.from({ length: question.max - question.min + 1 }, (_, i) => [question.min + i, 0]) : (question.options ?? (question.focus === undefined ? [] : [String(question.focus)])).map((option) => [option, 0]));
  const values = [];
  for (const row of rows) {
    const raw = row.data[question.column];
    if (isBlank(raw)) continue;
    if (question.type === "single") {
      const answer = String(raw).trim();
      if (question.options && !counts.has(answer)) invalid += row.weight;
      else {
        counts.set(answer, (counts.get(answer) ?? 0) + row.weight);
        base += row.weight;
      }
      continue;
    }
    const number = typeof raw === "number" ? raw : Number(String(raw).trim());
    const valid = Number.isFinite(number) && (question.type === "numeric" || (Number.isInteger(number) && number >= question.min && number <= question.max));
    if (!valid) invalid += row.weight;
    else {
      if (question.type === "scale") counts.set(number, counts.get(number) + row.weight);
      values.push([number, row.weight]);
      base += row.weight;
    }
  }
  const result = { total, base, noAnswer: total - base - invalid, invalid, lowBase: base < LOW_BASE };
  if (question.type !== "numeric") {
    const entries = [...counts.entries()];
    if (question.type === "single" && !question.options) entries.sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
    result.answers = entries.map(([answer, count]) => ({ answer, count, share: base ? count / base : null, marginOfError: base ? marginOfError(count / base, base) : null, shareOfAll: total ? count / total : null }));
  }
  if (question.type !== "single") {
    const mean = base ? values.reduce((sum, [value, weight]) => sum + value * weight, 0) / base : null;
    const moment = (power) => values.reduce((sum, [value, weight]) => sum + weight * (value - mean) ** power, 0) / base;
    const deviation = base > 1 ? Math.sqrt((moment(2) * base) / (base - 1)) : null;
    result.mean = mean;
    result.standardDeviation = deviation;
    result.meanMarginOfError = deviation === null ? null : (Z * deviation) / Math.sqrt(base);
    result.skewness = base > 2 && moment(2) > 0 ? moment(3) / moment(2) ** 1.5 : null;
    if (question.type === "numeric" && base) {
      const sorted = [...values].sort((a, b) => a[0] - b[0]);
      const at = (position) => {
        let seen = 0;
        for (const [value, weight] of sorted) {
          seen += weight;
          if (seen >= position) return value;
        }
        return sorted[sorted.length - 1][0];
      };
      result.median = base % 2 ? at((base + 1) / 2) : (at(base / 2) + at(base / 2 + 1)) / 2;
      result.minimum = sorted[0][0];
      result.maximum = sorted[sorted.length - 1][0];
    }
    if (question.type === "scale") {
      const box = (list) => {
        const count = list.reduce((sum, value) => sum + counts.get(value), 0);
        return { count, share: base ? count / base : null, marginOfError: base ? marginOfError(count / base, base) : null };
      };
      result.topTwoBox = box([question.max - 1, question.max]);
      result.bottomTwoBox = box([question.min, question.min + 1]);
    }
  }
  return result;
}

// The count behind the share that a test or a quoted figure names.
function measureCount(question, cut, answer) {
  if (question.type === "scale" && answer === "Top two box") return cut.topTwoBox.count;
  const found = cut.answers.find((item) => String(item.answer) === String(answer));
  return found ? found.count : null;
}

function tidy(question, cut) {
  const share = (item) => ({ ...item, share: round(item.share), marginOfError: round(item.marginOfError), ...(item.shareOfAll === undefined ? {} : { shareOfAll: round(item.shareOfAll) }) });
  const out = { base: cut.base, noAnswer: cut.noAnswer, invalid: cut.invalid, lowBase: cut.lowBase };
  if (cut.answers) out.answers = cut.answers.map(share);
  if (question.type !== "single") {
    Object.assign(out, { mean: round(cut.mean, 2), standardDeviation: round(cut.standardDeviation, 2), meanMarginOfError: round(cut.meanMarginOfError, 2), skewness: round(cut.skewness, 2) });
    if (question.type === "numeric") Object.assign(out, { median: round(cut.median, 2), minimum: cut.minimum ?? null, maximum: cut.maximum ?? null });
    if (question.type === "scale") Object.assign(out, { topTwoBox: share(cut.topTwoBox), bottomTwoBox: share(cut.bottomTwoBox) });
  }
  return out;
}

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("The input must be a JSON object with questions and responses.");
  const rawRows = readRows(input);
  const columns = new Set(rawRows.flatMap((row) => Object.keys(row)));
  const needColumn = (column, what) => {
    if (typeof column !== "string" || !column) throw new Error(`${what} needs a column name.`);
    if (!columns.has(column)) throw new Error(`${what} names the column "${column}", which is not in the responses. The columns are: ${[...columns].join(", ")}.`);
  };
  if (!Array.isArray(input.questions) || !input.questions.length) throw new Error('Give "questions": a list such as [{ "column": "q1", "type": "single" }].');
  const questions = input.questions.map((question, index) => {
    needColumn(question?.column, `Question ${index + 1}`);
    if (!["single", "scale", "numeric"].includes(question.type)) throw new Error(`Question "${question.column}" has the type "${question.type}". Use "single", "scale" or "numeric".`);
    if (question.type === "scale" && !(Number.isInteger(question.min) && Number.isInteger(question.max) && question.max - question.min >= 2)) throw new Error(`Question "${question.column}" is a scale. Give its range as whole numbers, such as "min": 1, "max": 5.`);
    if (question.options !== undefined && !(Array.isArray(question.options) && question.options.length >= 2)) throw new Error(`Question "${question.column}": "options" must list at least two answers.`);
    if (question.options && question.focus !== undefined && !question.options.map(String).includes(String(question.focus))) throw new Error(`Question "${question.column}" has the focus "${question.focus}", which is not one of its options.`);
    return { ...question, label: question.label ?? question.column, options: question.options?.map(String) };
  });
  const segments = input.segments ?? [];
  if (!Array.isArray(segments)) throw new Error('"segments" must be a list of column names.');
  segments.forEach((segment) => needColumn(segment, "A segment"));
  if (input.countColumn !== undefined) needColumn(input.countColumn, "countColumn");
  const rows = rawRows.map((data, index) => {
    const weight = input.countColumn === undefined ? 1 : Number(data[input.countColumn]);
    if (!Number.isInteger(weight) || weight < 1) throw new Error(`Row ${index + 1} has the count "${data[input.countColumn]}". A count is a whole number of respondents, 1 or more.`);
    return { data, weight };
  });
  const respondents = rows.reduce((sum, row) => sum + row.weight, 0);
  const population = input.population ?? null;
  if (population !== null && !(typeof population === "number" && Number.isFinite(population) && population > 0)) throw new Error("population must be a number above zero: the count of people in the target group.");
  if (population !== null && population < respondents) throw new Error(`population is ${population}, but there are ${respondents} respondents. Give the size of the whole target group.`);
  const threshold = input.nonResponseThreshold ?? 0.1;
  if (!(typeof threshold === "number" && threshold > 0 && threshold < 1)) throw new Error("nonResponseThreshold must be a fraction between 0 and 1, such as 0.10.");

  // The groups of each segment, in order of size.
  const groups = Object.fromEntries(segments.map((segment) => {
    const sizes = new Map();
    for (const row of rows) if (!isBlank(row.data[segment])) sizes.set(String(row.data[segment]).trim(), (sizes.get(String(row.data[segment]).trim()) ?? 0) + row.weight);
    return [segment, [...sizes.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([group, size]) => ({ group, size }))];
  }));
  const inGroup = (segment, group) => rows.filter((row) => !isBlank(row.data[segment]) && String(row.data[segment]).trim() === group);

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  const overall = new Map();
  const cuts = new Map();
  const tables = questions.map((question) => {
    const all = tally(question, rows);
    overall.set(question.column, all);
    const bySegment = {};
    for (const segment of segments) {
      bySegment[segment] = groups[segment].map(({ group }) => {
        const cut = tally(question, inGroup(segment, group));
        cuts.set(`${question.column}|${segment}|${group}`, cut);
        return { group, respondents: cut.total, ...tidy(question, cut) };
      });
    }
    const focus = question.type === "single" ? String(question.focus ?? all.answers[0]?.answer ?? "") : question.type === "scale" ? "Top two box" : null;
    question.focusAnswer = focus;
    return { column: question.column, label: question.label, type: question.type, ...(question.type === "scale" ? { min: question.min, max: question.max } : {}), nonResponseRate: round(1 - all.base / respondents), ...tidy(question, all), tested: focus, bySegment };
  });
  const questionOf = (column, what) => {
    const question = questions.find((item) => item.column === column);
    if (!question) throw new Error(`${what} names the question "${column}", which is not in "questions".`);
    return question;
  };

  // Tests: every pair of groups in each segment, on the focus share of each question, then any other pair the author names.
  const comparisons = [];
  const test = (question, answer, segment, a, b, claimed) => {
    const existing = comparisons.find((item) => item.column === question.column && item.answer === answer && item.segment === segment && ((item.a === a && item.b === b) || (item.a === b && item.b === a)));
    if (existing) {
      existing.claimed = existing.claimed || claimed;
      return;
    }
    const [cutA, cutB] = [a, b].map((group) => cuts.get(`${question.column}|${segment}|${group}`));
    const [countA, countB] = [cutA, cutB].map((cut) => measureCount(question, cut, answer));
    const result = twoProportionTest(countA, cutA.base, countB, cutB.base);
    const [shareA, shareB] = [cutA.base ? countA / cutA.base : null, cutB.base ? countB / cutB.base : null];
    comparisons.push({
      column: question.column, question: question.label, answer, segment, a, b, countA, baseA: cutA.base, shareA: round(shareA), countB, baseB: cutB.base, shareB: round(shareB),
      difference: shareA === null || shareB === null ? null : round(shareA - shareB), z: round(result.z, 2), pValue: round(result.pValue), significant: result.significant, lowBase: cutA.lowBase || cutB.lowBase, claimed,
    });
  };
  for (const question of questions) {
    if (question.focusAnswer === null || question.focusAnswer === "") continue;
    for (const segment of segments) {
      const list = groups[segment];
      for (let i = 0; i < list.length; i += 1) for (let j = i + 1; j < list.length; j += 1) test(question, question.focusAnswer, segment, list[i].group, list[j].group, false);
    }
  }
  for (const [index, claim] of (input.compare ?? []).entries()) {
    const what = `compare ${index + 1}`;
    const question = questionOf(claim?.question, what);
    if (question.type === "numeric") throw new Error(`${what} names "${question.column}", a numeric question. The script tests shares only. Test a difference of means with a t-test.`);
    if (!segments.includes(claim.segment)) throw new Error(`${what} names the segment "${claim.segment}", which is not in "segments".`);
    for (const group of [claim.a, claim.b]) if (!groups[claim.segment].some((item) => item.group === String(group))) throw new Error(`${what} names the group "${group}", which is not a value of "${claim.segment}".`);
    if (String(claim.a) === String(claim.b)) throw new Error(`${what} compares "${claim.a}" with itself. Name two groups.`);
    const answer = question.type === "scale" ? "Top two box" : String(claim.answer ?? question.focusAnswer);
    if (measureCount(question, overall.get(question.column), answer) === null) throw new Error(`${what} names the answer "${answer}", which is not an answer to "${question.column}".`);
    test(question, answer, claim.segment, String(claim.a), String(claim.b), true);
  }

  // Quoted shares: say which base each one is on.
  const quoted = (input.quoted ?? []).map((claim, index) => {
    const what = `quoted ${index + 1}`;
    const question = questionOf(claim?.question, what);
    if (question.type === "numeric") throw new Error(`${what} names "${question.column}", a numeric question. A numeric question has no shares.`);
    if (!(typeof claim.share === "number" && claim.share >= 0 && claim.share <= 1)) throw new Error(`${what} needs "share" as a fraction, such as 0.52 for 52%.`);
    const answer = question.type === "scale" && claim.answer === undefined ? "Top two box" : String(claim.answer ?? question.focusAnswer);
    const cut = overall.get(question.column);
    const count = measureCount(question, cut, answer);
    if (count === null) throw new Error(`${what} names the answer "${answer}", which is not an answer to "${question.column}".`);
    const [ofAnswered, ofAll] = [cut.base ? count / cut.base : null, count / respondents];
    const near = (value) => value !== null && Math.abs(value - claim.share) <= 0.005 + 1e-9;
    const basis = near(ofAnswered) ? "answered" : near(ofAll) ? "all respondents" : "no match";
    if (basis === "all respondents") add("major", `The quoted ${percent(claim.share)} for "${question.label}: ${answer}" is a share of all ${respondents} respondents, but ${respondents - cut.base} gave no valid answer. Of the ${cut.base} who answered, the share is ${percent(ofAnswered)}. Quote that, with its base.`);
    if (basis === "no match") add("major", `The quoted ${percent(claim.share)} for "${question.label}: ${answer}" does not match the data. The share is ${ofAnswered === null ? "not defined" : percent(ofAnswered)} of the ${cut.base} who answered.`);
    return { question: question.label, answer, quotedShare: claim.share, shareOfAnswered: round(ofAnswered), shareOfAll: round(ofAll), base: cut.base, basis };
  });

  for (const question of questions) {
    const all = overall.get(question.column);
    if (all.base === 0) add("blocker", `No respondent gave a valid answer to "${question.label}". Check the column name, the type and the range.`);
    else if (all.lowBase) add("major", `"${question.label}" has a base of ${all.base}, under ${LOW_BASE}. Mark every figure built on it as directional.`);
    const low = segments.flatMap((segment) => groups[segment].map(({ group }) => [segment, group, cuts.get(`${question.column}|${segment}|${group}`).base])).filter(([, , base]) => base < LOW_BASE);
    if (low.length && all.base > 0) add("major", `"${question.label}" has segment bases under ${LOW_BASE}: ${low.map(([segment, group, base]) => `${segment} ${group} (n=${base})`).join(", ")}. Mark every figure built on them as directional.`);
    if (all.invalid > 0) add("major", `"${question.label}" has ${all.invalid} answer${all.invalid === 1 ? "" : "s"} outside its ${question.type === "scale" ? `range of ${question.min} to ${question.max}` : question.type === "numeric" ? "number format" : "options"}. They are left out of the base. Report them as removed.`);
    const rate = 1 - all.base / respondents;
    if (all.base > 0 && rate > threshold) add("major", `${percent(rate)} of respondents gave no valid answer to "${question.label}", above the ${percent(threshold)} threshold. State the base of ${all.base}, and say who did not answer.`);
    const middle = question.type === "scale" && all.base > 0 ? 1 - all.bottomTwoBox.share - all.topTwoBox.share : null;
    if (question.type === "scale" && all.base > 0 && question.max - question.min >= 3 && all.bottomTwoBox.share >= 0.3 && all.topTwoBox.share >= 0.3 && middle < Math.min(all.bottomTwoBox.share, all.topTwoBox.share)) add("major", `Answers to "${question.label}" sit at both ends: ${percent(all.bottomTwoBox.share)} in the bottom two and ${percent(all.topTwoBox.share)} in the top two. The mean of ${round(all.mean, 2)} describes few respondents. Report the spread, not the mean.`);
    else if (question.type !== "single" && all.skewness !== null && Math.abs(all.skewness) >= 1) add("minor", `Answers to "${question.label}" are skewed (skewness ${round(all.skewness, 2)}). Do not give the mean alone: give ${question.type === "scale" ? "the top two box and the spread" : "the median"} with it.`);
  }
  for (const item of comparisons.filter((comparison) => comparison.claimed && !comparison.significant)) {
    add("major", `The difference between ${item.a} (${percent(item.shareA)}, n=${item.baseA}) and ${item.b} (${percent(item.shareB)}, n=${item.baseB}) on "${item.question}: ${item.answer}" is not significant at 95%${item.z === null ? "" : ` (z = ${item.z})`}. Do not report it as a difference.`);
  }
  if (comparisons.length >= 20) add("minor", `${comparisons.length} tests were run. At 95%, about 1 test in 20 is significant by chance. Treat a lone significant result with care.`);
  if (population === null) add("minor", "The population size was not given, so the response rate cannot be stated. Give the count of people who were asked.");

  return {
    title: input.title ?? "Survey analysis",
    respondents,
    population,
    responseRate: population === null ? null : round(respondents / population),
    confidence: 0.95,
    nonResponseThreshold: threshold,
    questions: tables,
    comparisons,
    quoted,
    checks,
  };
}

export function toWorkbook(result) {
  const bold = (value) => ({ value, style: "bold" });
  const share = (count, base, value) => (value === null ? null : { formula: `${count}/${base}`, value, style: "percent" });
  const margin = (shareCell, base, value) => (value === null ? null : { formula: `1.96*SQRT(${shareCell}*(1-${shareCell})/${base})`, value, style: "percent" });
  const flag = (low) => (low ? "Under 30" : null);

  const questions = [[bold("Question"), bold("Type"), bold("Answer"), bold("Count"), bold("Base"), bold("Share of answered"), bold("Margin of error"), bold("Share of all respondents"), bold("Base flag")]];
  const means = [[bold("Question"), bold("Base"), bold("Mean"), bold("Standard deviation"), bold("Margin of error of the mean"), bold("Skewness"), bold("Top two box count"), bold("Top two box share"), bold("Margin of error")]];
  for (const question of result.questions) {
    const first = questions.length + 1;
    for (const item of question.answers ?? []) {
      const row = questions.length + 1;
      questions.push([question.label, question.type, item.answer, item.count, question.base, share(`D${row}`, `E${row}`, item.share), margin(`F${row}`, `E${row}`, item.marginOfError), share(`D${row}`, "Summary!$B$3", item.shareOfAll), flag(question.lowBase)]);
    }
    const last = questions.length;
    if (question.type === "single") continue;
    const row = means.length + 1;
    const mean = question.type === "scale" && question.mean !== null ? { formula: `SUMPRODUCT(Questions!C${first}:C${last},Questions!D${first}:D${last})/B${row}`, value: question.mean, style: "decimal" } : { value: question.mean, style: "decimal" };
    const box = question.topTwoBox;
    means.push([question.label, question.base, mean, { value: question.standardDeviation, style: "decimal" }, { value: question.meanMarginOfError, style: "decimal" }, { value: question.skewness, style: "decimal" },
      box ? { formula: `SUM(Questions!D${last - 1}:D${last})`, value: box.count } : null, box ? share(`G${row}`, `B${row}`, box.share) : null, box ? margin(`H${row}`, `B${row}`, box.marginOfError) : null]);
  }

  const segments = [[bold("Segment"), bold("Group"), bold("Question"), bold("Answer"), bold("Count"), bold("Base"), bold("Share of answered"), bold("Margin of error"), bold("Mean"), bold("Base flag")]];
  for (const question of result.questions) {
    for (const [segment, list] of Object.entries(question.bySegment)) {
      for (const cut of list) {
        const lines = question.type === "numeric" ? [{ answer: "Mean", count: null, share: null, marginOfError: null }] : [...cut.answers, ...(question.type === "scale" ? [{ answer: "Top two box", ...cut.topTwoBox }] : [])];
        for (const item of lines) {
          const row = segments.length + 1;
          const withMean = item.answer === "Mean" || item.answer === "Top two box";
          segments.push([segment, cut.group, question.label, item.answer, item.count, cut.base, item.count === null ? null : share(`E${row}`, `F${row}`, item.share), item.count === null ? null : margin(`G${row}`, `F${row}`, item.marginOfError), withMean ? { value: cut.mean, style: "decimal" } : null, flag(cut.lowBase)]);
        }
      }
    }
  }

  const tests = [[bold("Question"), bold("Answer"), bold("Segment"), bold("Group A"), bold("Count A"), bold("Base A"), bold("Share A"), bold("Group B"), bold("Count B"), bold("Base B"), bold("Share B"), bold("Difference"), bold("z"), bold("p-value"), bold("Significant at 95%"), bold("Reported"), bold("Base flag")]];
  for (const item of result.comparisons) {
    const row = tests.length + 1;
    const pooled = `((E${row}+I${row})/(F${row}+J${row}))`;
    tests.push([item.question, item.answer, item.segment, item.a, item.countA, item.baseA, share(`E${row}`, `F${row}`, item.shareA), item.b, item.countB, item.baseB, share(`I${row}`, `J${row}`, item.shareB),
      item.difference === null ? null : { formula: `G${row}-K${row}`, value: item.difference, style: "percent" },
      item.z === null ? "Not defined" : { formula: `(G${row}-K${row})/SQRT(${pooled}*(1-${pooled})*(1/F${row}+1/J${row}))`, value: item.z, style: "decimal" },
      item.pValue === null ? null : { formula: `2*(1-NORMSDIST(ABS(M${row})))`, value: item.pValue, style: "percent" },
      item.significant ? "Yes" : "No", item.claimed ? "Yes" : null, flag(item.lowBase)]);
  }

  const summary = [
    [bold(`${result.title}: summary`)],
    [],
    ["Respondents", result.respondents],
    ["Population", result.population === null ? "Not given" : result.population],
    ["Response rate", result.responseRate === null ? "Not given" : { formula: "B3/B4", value: result.responseRate, style: "percent" }],
    ["Confidence level", { value: result.confidence, style: "percent" }],
    ["Basis", "Simple random sample, no weights. Margin of error = 1.96 x SQRT(p x (1 - p) / n)."],
    [],
    [bold("Question"), bold("Base"), bold("No valid answer"), bold("Non-response rate")],
    ...result.questions.map((question, index) => [question.label, question.base, { formula: `$B$3-B${10 + index}`, value: result.respondents - question.base }, { formula: `C${10 + index}/$B$3`, value: question.nonResponseRate, style: "percent" }]),
    [],
    [bold("Quoted share"), bold("Quoted"), bold("Of answered"), bold("Of all respondents"), bold("Basis")],
    ...(result.quoted.length ? result.quoted.map((item) => [`${item.question}: ${item.answer}`, { value: item.quotedShare, style: "percent" }, { value: item.shareOfAnswered, style: "percent" }, { value: item.shareOfAll, style: "percent" }, item.basis]) : [["None given."]]),
    [],
    [bold("Checks")],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  return workbook([
    { name: "Summary", rows: summary, widths: [44, 14, 16, 20, 18] },
    { name: "Questions", rows: questions, widths: [32, 10, 18, 10, 10, 18, 16, 24, 12] },
    { name: "Means", rows: means, widths: [32, 10, 10, 20, 28, 10, 18, 18, 16] },
    { name: "Segments", rows: segments, widths: [16, 18, 32, 18, 10, 10, 18, 16, 10, 12] },
    { name: "Tests", rows: tests, widths: [32, 18, 16, 16, 10, 10, 10, 16, 10, 10, 10, 12, 8, 10, 18, 10, 12] },
  ]);
}

runCli(import.meta.url, "node scripts/survey-analysis.mjs <spec.json> [--out <file.xlsx>]", (text, out) => {
  const input = readJson(text);
  if (input && typeof input.file === "string" && !Array.isArray(input.rows) && typeof input.csv !== "string") {
    // The CSV path is read from the folder of the specification file.
    const args = process.argv.slice(2);
    const spec = args.find((arg, index) => !arg.startsWith("--") && args[index - 1] !== "--out");
    const file = path.resolve(path.dirname(path.resolve(spec)), input.file);
    try {
      input.csv = readFileSync(file, "utf8");
    } catch {
      throw new Error(`The responses file ${file} cannot be read. Give "file" as a path from the folder of the specification.`);
    }
  }
  const result = compute(input);
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});
