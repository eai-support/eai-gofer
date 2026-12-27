#!/usr/bin/env node
// Rate and rank a risk register, place each risk on the heat map, and check the register before it is presented.
//
//   node scripts/risk-assessment.mjs <risks.json> [--out <file.xlsx>]
//
// Input:
//   {
//     "title": "Meter replacement: risk register", "topLimit": 5,
//     "scale": {
//       "max": 5, "high": 15, "medium": 8,
//       "likelihood": ["Rare: under 10%", "Unlikely: 10 to 30%", "Possible: 30 to 50%", "Likely: 50 to 80%", "Almost certain: over 80%"],
//       "impact": ["Under AUD 50,000 or 1 week", "...", "...", "...", "Over AUD 1 million, over 3 months, or harm to a person"]
//     },
//     "risks": [
//       { "id": "R1", "category": "Delivery",
//         "cause": "one in seven meter pits is flooded or damaged", "event": "installation may run slower than planned",
//         "consequence": "the programme finishing four months late",
//         "likelihood": { "score": 4, "basis": "62 of 430 pits in the pilot needed repair" },
//         "impact": { "score": 4, "basis": "Four months late is level 4 on the impact scale" },
//         "response": "reduce", "action": "Survey the pits one suburb ahead", "owner": "Field delivery manager",
//         "trigger": "Fewer than 520 installations a week for two weeks",
//         "residual": { "likelihood": 3, "impact": 3 }, "happened": false }
//     ]
//   }
// Each risk needs a likelihood score and an impact score: whole numbers from 1 to scale.max. Rating = likelihood x impact.
// cause, event, consequence: the three parts of the risk, each written to fit "Because <cause>, <event>, leading to <consequence>."
// A draft that has only a label can give it as "risk"; the script then reports the parts that are missing.
// basis: what the score rests on. response: "avoid", "reduce" ("mitigate" is read as reduce), "transfer" or "accept". "monitor" is read and reported.
// residual (optional): the two scores that remain after the response. happened (optional): true when the event has already occurred.
// scale.max: 3 to 10, default 5. scale.high and scale.medium: the lowest rating that counts as high and as medium.
// The defaults are 60% and 30% of the highest rating, rounded up: 15 and 8 on a scale of 5.
// scale.likelihood and scale.impact: one line for each level, lowest first. The method's likelihood scale is used for a scale of 5 when none is given.
// topLimit: the most risks that may be rated high before the register is reported as having no order. The default is 5.
// With --out it writes the workbook: the register with live formulas, the counts by rating and the heat map.
// It prints the results as JSON. Exit code 1 means the input cannot be read. A "blocker" check means do not present the register.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { columnName, workbook } from "../../../lib/xlsx.mjs";

const methodLikelihood = ["Rare: under 10%", "Unlikely: 10 to 30%", "Possible: 30 to 50%", "Likely: 50 to 80%", "Almost certain: over 80%"];
const responses = ["avoid", "reduce", "transfer", "accept", "monitor"];
const blank = (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "");
const text = (value) => (blank(value) ? null : String(value).trim());
const whole = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
const words = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error('The input must be a JSON object with a "risks" list.');
  if (!Array.isArray(input.risks) || !input.risks.length) throw new Error('Give "risks": a list with one entry for each risk.');
  const scale = input.scale ?? {};
  if (typeof scale !== "object" || Array.isArray(scale)) throw new Error('"scale" must be an object such as { "max": 5, "impact": ["...", "..."] }.');
  const max = scale.max ?? 5;
  if (!whole(max, 3, 10)) throw new Error("scale.max must be a whole number from 3 to 10. It is the highest score for likelihood and for impact.");
  const high = scale.high ?? Math.ceil(0.6 * max * max);
  const medium = scale.medium ?? Math.ceil(0.3 * max * max);
  if (!(whole(medium, 2, max * max) && whole(high, 3, max * max) && medium < high)) throw new Error(`scale.medium and scale.high must be whole numbers with medium below high, and high no more than ${max * max}.`);
  const topLimit = input.topLimit ?? 5;
  if (!whole(topLimit, 1, 1000)) throw new Error("topLimit must be a whole number of 1 or more: the most risks that may be rated high.");
  for (const side of ["likelihood", "impact"]) {
    if (scale[side] !== undefined && !(Array.isArray(scale[side]) && scale[side].length === max && scale[side].every((line) => !blank(line)))) throw new Error(`scale.${side} must be a list of ${max} lines, one for each level, lowest first.`);
  }
  const likelihoodScale = scale.likelihood ?? (max === 5 ? methodLikelihood : null);
  const impactScale = scale.impact ?? null;
  const rating = (score) => (score >= high ? "High" : score >= medium ? "Medium" : "Low");

  const ids = new Set();
  const risks = input.risks.map((risk, index) => {
    if (!risk || typeof risk !== "object" || Array.isArray(risk)) throw new Error(`Risk ${index + 1} must be an object.`);
    const id = text(risk.id) ?? `R${index + 1}`;
    if (ids.has(id.toLowerCase())) throw new Error(`Two risks have the id "${id}". Give each risk its own id.`);
    ids.add(id.toLowerCase());
    const label = text(risk.risk);
    const parts = { cause: text(risk.cause), event: text(risk.event), consequence: text(risk.consequence) };
    if (!label && !parts.cause && !parts.event && !parts.consequence) throw new Error(`${id} has no wording. Give its cause, event and consequence.`);
    const scored = (field) => {
      const given = risk[field] !== null && typeof risk[field] === "object" ? risk[field] : { score: risk[field] };
      if (!whole(given.score, 1, max)) throw new Error(`${id} has the ${field} score "${given.score ?? ""}". Give a whole number from 1 to ${max}.`);
      return { score: given.score, basis: text(given.basis) };
    };
    const likelihood = scored("likelihood");
    const impact = scored("impact");
    let response = text(risk.response)?.toLowerCase() ?? null;
    if (response === "mitigate") response = "reduce";
    if (response && !responses.includes(response)) throw new Error(`${id} has the response "${risk.response}". Use "avoid", "reduce", "transfer" or "accept".`);
    let residual = null;
    if (risk.residual !== undefined && risk.residual !== null) {
      if (!whole(risk.residual.likelihood, 1, max) || !whole(risk.residual.impact, 1, max)) throw new Error(`${id}: "residual" needs a likelihood and an impact, each a whole number from 1 to ${max}.`);
      residual = { likelihood: risk.residual.likelihood, impact: risk.residual.impact, score: risk.residual.likelihood * risk.residual.impact };
    }
    if (risk.happened !== undefined && typeof risk.happened !== "boolean") throw new Error(`${id}: "happened" must be true or false.`);
    const score = likelihood.score * impact.score;
    const full = parts.cause && parts.event && parts.consequence;
    const scoreAfter = residual ? residual.score : score;
    return {
      id, order: index, category: text(risk.category), ...parts,
      statement: full ? `Because ${parts.cause}, ${parts.event}, leading to ${parts.consequence}.` : label ?? [parts.cause, parts.event, parts.consequence].filter(Boolean).join("; "),
      missingParts: Object.keys(parts).filter((part) => !parts[part]),
      likelihood: likelihood.score, likelihoodBasis: likelihood.basis, impact: impact.score, impactBasis: impact.basis, score, rating: rating(score),
      cell: `likelihood ${likelihood.score}, impact ${impact.score}`,
      response, action: text(risk.action), owner: text(risk.owner), trigger: text(risk.trigger),
      residualLikelihood: residual?.likelihood ?? null, residualImpact: residual?.impact ?? null, residualScore: residual?.score ?? null,
      scoreAfter, ratingAfter: rating(scoreAfter), happened: risk.happened === true,
    };
  });

  // Rank: highest rating first, then the higher impact, then the higher likelihood, then the order given.
  const register = [...risks].sort((a, b) => b.score - a.score || b.impact - a.impact || b.likelihood - a.likelihood || a.order - b.order).map(({ order, ...risk }, index) => ({ rank: index + 1, ...risk }));
  const top = register.filter((risk) => risk.rating === "High");

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  if (!impactScale) add("major", "The impact scale is not defined. An impact score means nothing until each level is set in the client's terms of cost, delay, quality or harm. Give scale.impact.");
  if (!likelihoodScale) add("major", `The likelihood scale is not defined for a scale of 1 to ${max}. Give scale.likelihood, one line for each level.`);
  if (register.length >= 3 && register.every((risk) => risk.score === register[0].score)) add("major", `All ${register.length} risks have a rating of ${register[0].score}. A register that rates every risk the same gives no order to act in. Rate each risk again against the scale definitions.`);
  if (top.length > topLimit) add("major", `${top.length} risks are rated high, and the limit is ${topLimit}. When most risks are high, none stands out. Rate them again against the scale, or raise the limit and say why.`);
  for (const item of register) {
    // A bare number reads badly at the start of a sentence, so "3" is named "Risk 3".
    const risk = { ...item, id: /^\d/.test(item.id) ? `Risk ${item.id}` : item.id };
    const isTop = risk.rating === "High";
    if (risk.missingParts.length) add("major", `${risk.id} states no ${words(risk.missingParts)}. It reads as a ${risk.missingParts.includes("event") ? "topic" : "worry"}, not a risk. Write it as: because of a cause, an event may happen, leading to a consequence.`);
    const noBasis = [risk.likelihoodBasis ? null : `likelihood score of ${risk.likelihood}`, risk.impactBasis ? null : `impact score of ${risk.impact}`].filter(Boolean);
    if (noBasis.length) add("major", `${risk.id} gives no basis for its ${words(noBasis)}. Say what each score rests on: a record, a count, or a named person's estimate.`);
    if (risk.happened) add("major", `${risk.id} has already happened. It is an issue, not a risk. Move it to the issue log (status-report) and manage it now.`);
    if (isTop && !risk.owner) add("blocker", `${risk.id} is rated high (${risk.score}) and has no owner. Name the one person who answers for it.`);
    else if (!risk.owner) add("minor", `${risk.id} has no owner.`);
    if (isTop && !risk.action) add("blocker", `${risk.id} is rated high (${risk.score}) and has no action. State what will be done, or the plan to use if it is accepted and then occurs.`);
    if (isTop && !risk.trigger) add("major", `${risk.id} is rated high (${risk.score}) and has no early-warning trigger. State the sign that tells the owner to act.`);
    if (!isTop && risk.impact === max) add("minor", `${risk.id} has the highest impact (${max}) and a rating of ${risk.score}, which is not high. A low likelihood hides a severe event. Report it beside the high risks.`);
    if (risk.response === "monitor") add(isTop ? "major" : "minor", isTop ? `${risk.id} is rated high (${risk.score}) and its response is "monitor". Watching a high risk does not change it. Choose avoid, reduce, transfer or accept, and make the watching its trigger.` : `${risk.id} has the response "monitor", which is not a response. Use "accept" and state the trigger that would reopen it.`);
    else if (!risk.response) add(isTop ? "major" : "minor", `${risk.id} has no response. Choose avoid, reduce, transfer or accept.`);
    if (risk.residualScore !== null && risk.residualScore > risk.score) add("blocker", `${risk.id} has a residual rating of ${risk.residualScore}, above its rating of ${risk.score} before the response. A response cannot raise the risk. Check that the two pairs of scores are not swapped.`);
    else if (risk.residualScore === risk.score && ["avoid", "reduce", "transfer"].includes(risk.response)) add("minor", `${risk.id} has the same rating before and after its response (${risk.score}). Say what the action changes: the likelihood, the impact, or neither.`);
    else if (isTop && risk.residualScore === null && ["avoid", "reduce", "transfer"].includes(risk.response)) add("minor", `${risk.id} is rated high and has no residual rating. Rate what remains after the response.`);
  }
  const categories = new Set(register.map((risk) => risk.category?.toLowerCase()).filter(Boolean));
  if (register.length >= 5 && categories.size === 1 && register.every((risk) => risk.category)) add("minor", `All ${register.length} risks are in one category: ${register[0].category}. Scan the other categories before you call the register complete.`);

  const count = (field) => ({ high: register.filter((risk) => risk[field] === "High").length, medium: register.filter((risk) => risk[field] === "Medium").length, low: register.filter((risk) => risk[field] === "Low").length });
  const levels = Array.from({ length: max }, (_, index) => index + 1);
  const heatMap = [...levels].reverse().map((impact) => {
    const cells = levels.map((likelihood) => register.filter((risk) => risk.impact === impact && risk.likelihood === likelihood).map((risk) => risk.id));
    return { impact, counts: cells.map((cell) => cell.length), risks: cells };
  });
  return {
    title: text(input.title) ?? "Risk register",
    risks: register.length,
    scale: { max, high, medium, likelihood: likelihoodScale, impact: impactScale },
    topLimit,
    counts: count("rating"),
    countsAfter: count("ratingAfter"),
    top: top.map((risk) => risk.id),
    register,
    heatMap,
    checks,
    passed: !checks.some((check) => check.level !== "minor"),
    notChecked: "Whether a risk is missing, whether each score is right, and whether each action will work.",
  };
}

export function toWorkbook(result) {
  const bold = (value) => ({ value, style: "bold" });
  const last = result.register.length + 1;
  const scores = `Register!I2:I${last}`;
  const after = `Register!Q2:Q${last}`;
  const register = [
    ["Rank", "ID", "Risk", "Category", "Likelihood", "Likelihood basis", "Impact", "Impact basis", "Rating", "Band", "Response", "Action", "Owner", "Trigger", "Residual likelihood", "Residual impact", "Rating after response", "Band after response"].map(bold),
    ...result.register.map((risk, index) => {
      const at = index + 2;
      return [risk.rank, risk.id, risk.statement, risk.category, risk.likelihood, risk.likelihoodBasis, risk.impact, risk.impactBasis, { formula: `E${at}*G${at}`, value: risk.score }, risk.rating, risk.response, risk.action, risk.owner, risk.trigger, risk.residualLikelihood, risk.residualImpact, { formula: `IF(COUNT(O${at}:P${at})=2,O${at}*P${at},I${at})`, value: risk.scoreAfter }, risk.ratingAfter];
    }),
  ];
  const band = (label, range, formula, before, afterValue) => [label, { formula: formula(range), value: before }, { formula: formula(after), value: afterValue }];
  const summary = [
    [bold(`${result.title}: summary`)],
    ["Scale", `1 to ${result.scale.max} for likelihood and for impact. Rating = likelihood x impact.`],
    [],
    ["High from a rating of", result.scale.high],
    ["Medium from a rating of", result.scale.medium],
    ["Limit on risks rated high", result.topLimit],
    [],
    [bold("Band"), bold("Risks"), bold("After response")],
    band("High", scores, (range) => `COUNTIF(${range},">="&B4)`, result.counts.high, result.countsAfter.high),
    band("Medium", scores, (range) => `COUNTIFS(${range},">="&B5,${range},"<"&B4)`, result.counts.medium, result.countsAfter.medium),
    band("Low", scores, (range) => `COUNTIF(${range},"<"&B5)`, result.counts.low, result.countsAfter.low),
    ["All risks", { formula: `COUNTA(Register!B2:B${last})`, value: result.risks }],
    [],
    [bold("Likelihood scale")],
    ...(result.scale.likelihood ?? ["Not defined."]).map((line, index) => [result.scale.likelihood ? index + 1 : null, line]),
    [],
    [bold("Impact scale")],
    ...(result.scale.impact ?? ["Not defined."]).map((line, index) => [result.scale.impact ? index + 1 : null, line]),
    [],
    [bold("Checks")],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  const levels = Array.from({ length: result.scale.max }, (_, index) => index + 1);
  const heat = [
    [bold("Count of risks: impact in rows, likelihood in columns")],
    [bold("Impact"), ...levels.map((level) => ({ value: level, style: "bold" }))],
    ...result.heatMap.map((row, index) => [row.impact, ...levels.map((_, column) => ({ formula: `COUNTIFS(Register!$E$2:$E$${last},${columnName(column + 1)}$2,Register!$G$2:$G$${last},$A${index + 3})`, value: row.counts[column] }))]),
    [],
    [bold("The risks in each cell")],
    [bold("Impact"), ...levels.map((level) => ({ value: level, style: "bold" }))],
    ...result.heatMap.map((row) => [row.impact, ...row.risks.map((cell) => cell.join(", "))]),
  ];
  return workbook([
    { name: "Summary", rows: summary, widths: [28, 60, 16] },
    { name: "Register", rows: register, widths: [6, 6, 70, 14, 10, 40, 8, 40, 8, 9, 10, 44, 24, 40, 10, 10, 12, 12] },
    { name: "Heat map", rows: heat, widths: [10, ...levels.map(() => 12)] },
  ]);
}

runCli(import.meta.url, "node scripts/risk-assessment.mjs <risks.json> [--out <file.xlsx>]", (input, out) => {
  const result = compute(readJson(input));
  if (out) {
    writeFileSync(out, toWorkbook(result));
    result.workbook = out;
  }
  return result;
});
