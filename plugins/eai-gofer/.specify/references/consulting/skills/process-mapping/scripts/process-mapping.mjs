#!/usr/bin/env node
// Check the structure of a process map, and write a swimlane diagram, a step table and a workbook with the counts and time totals.
//
//   node scripts/process-mapping.mjs <process.json> [--out <file.xlsx>]
//
// Input:
//   {
//     "title": "Supplier invoice to payment", "timeUnit": "minutes", "maxHandoffShare": 0.5,
//     "steps": [
//       { "id": "1", "name": "Receive the invoice", "actor": "Accounts payable clerk", "type": "task", "start": true, "next": ["2"], "touch": 2, "wait": 0 },
//       { "id": "2", "name": "Does the invoice match the order?", "actor": "Accounts payable clerk", "type": "decision",
//         "next": [{ "to": "3", "label": "Yes" }, { "to": "4", "label": "No" }], "touch": 5, "wait": 240 },
//       { "id": "3", "name": "Pay the invoice", "actor": "Treasury analyst", "type": "task", "end": true, "touch": 3, "wait": 0 }
//     ]
//   }
// Required for each step: id and name. actor: the role that does the step. type: "task" (the default), "decision", "handoff" or "wait".
// start, end: true on each step where the process starts or ends. next: the steps that follow, as ids or as { "to", "label" }.
// touch, wait (optional): the work time and the waiting time of the step, in timeUnit. Give both for every step, or for none.
// A hand-off is a link between two steps with different actors. maxHandoffShare (default 0.5): a larger share of links is a finding.
// The time totals count each step once. They are the time of one pass with no rework.
// With --out it writes the workbook, and beside it the diagram (.mmd) and the step table (.csv).
// It prints the results as JSON. Exit code 1 means the input cannot be read. A "blocker" check means do not present the map.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { csvTable } from "../../../lib/text.mjs";
import { workbook } from "../../../lib/xlsx.mjs";

const types = ["task", "decision", "handoff", "wait"];
const round = (value, places = 2) => Math.round(value * 10 ** places) / 10 ** places;
const blank = (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "");
const label = (step) => `"${step.id} ${step.name}"`;
const list = (steps) => steps.map(label).join(", ");

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error('The input must be a JSON object with a "steps" list.');
  if (!Array.isArray(input.steps) || !input.steps.length) throw new Error('Give "steps": a list with one entry for each step of the process.');
  const maxShare = input.maxHandoffShare ?? 0.5;
  if (!(typeof maxShare === "number" && maxShare > 0 && maxShare <= 1)) throw new Error("maxHandoffShare must be a fraction above 0 and up to 1, such as 0.5.");

  const byId = new Map();
  const steps = input.steps.map((item, index) => {
    if (!item || typeof item !== "object" || blank(item.id)) throw new Error(`Step ${index + 1} has no id. Give each step an id, such as "1".`);
    const id = String(item.id).trim();
    if (blank(item.name)) throw new Error(`Step ${id} has no name. Say what happens in the step.`);
    if (byId.has(id)) throw new Error(`Two steps have the id "${id}". Give each step its own id.`);
    const type = blank(item.type) ? "task" : String(item.type).trim().toLowerCase();
    if (!types.includes(type)) throw new Error(`Step ${id} has the type "${item.type}". Use "task", "decision", "handoff" or "wait".`);
    for (const field of ["touch", "wait"]) if (!blank(item[field]) && !(typeof item[field] === "number" && Number.isFinite(item[field]) && item[field] >= 0)) throw new Error(`Step ${id} has the ${field} time "${item[field]}". Give a number of 0 or more, and put the unit in "timeUnit".`);
    if (item.next !== undefined && item.next !== null && !Array.isArray(item.next)) throw new Error(`Step ${id}: "next" must be a list of the steps that follow, such as ["2"] or [{ "to": "3", "label": "Yes" }].`);
    const next = (item.next ?? []).map((link) => {
      const to = link !== null && typeof link === "object" ? link.to : link;
      if (blank(to)) throw new Error(`Step ${id} has a link with no step to go to. Give the id of the next step.`);
      return { to: String(to).trim(), label: link !== null && typeof link === "object" && !blank(link.label) ? String(link.label).trim() : null };
    });
    const step = { id, name: String(item.name).trim(), actor: blank(item.actor) ? null : String(item.actor).trim(), type, start: item.start === true, end: item.end === true, next, touch: blank(item.touch) ? null : item.touch, wait: blank(item.wait) ? null : item.wait };
    byId.set(id, step);
    return step;
  });

  const checks = [];
  const add = (level, message) => checks.push({ level, message });

  for (const step of steps) {
    const unknown = step.next.filter((link) => !byId.has(link.to));
    for (const link of unknown) add("blocker", `Step ${label(step)} leads to step "${link.to}", which is not in the list. Add the step or correct the id.`);
    step.next = step.next.filter((link) => byId.has(link.to));
  }
  const links = steps.flatMap((step) => step.next.map((link) => ({ from: step, to: byId.get(link.to), label: link.label })));
  const reach = (starts, forward) => {
    const found = new Set(starts.map((step) => step.id));
    const queue = [...starts];
    while (queue.length) {
      const at = queue.pop();
      for (const link of links) {
        const [here, there] = forward ? [link.from, link.to] : [link.to, link.from];
        if (here === at && !found.has(there.id)) {
          found.add(there.id);
          queue.push(there);
        }
      }
    }
    return found;
  };
  const starts = steps.filter((step) => step.start);
  const ends = steps.filter((step) => step.end);
  if (!starts.length) add("blocker", 'No step is marked as a start. Mark the step that the trigger sets off with "start": true.');
  if (!ends.length) add("blocker", 'No step is marked as an end. Mark each step that gives the output with "end": true.');
  const fromStart = reach(starts, true);
  const toEnd = reach(ends, false);
  for (const step of steps) {
    const arrivals = links.filter((link) => link.to === step && link.from !== step).length;
    if (!step.next.length && !step.end) add("blocker", `Step ${label(step)} has no way out and is not an end. Say what happens next, or mark it as an end.`);
    if (step.next.length && step.end) add("major", `Step ${label(step)} is marked as an end and leads on to another step. An end gives the output and stops. Remove the mark or the link.`);
    if (!arrivals && !step.start) add("blocker", `No step leads to ${label(step)} and it is not a start. Link it from the step before it, or mark it as a start.`);
    else if (starts.length && !fromStart.has(step.id)) add("blocker", `Step ${label(step)} cannot be reached from a start. Link its part of the map to the main flow.`);
    const labelled = step.next.filter((link) => link.label).length;
    if (step.type === "decision" && (labelled < 2 || labelled < step.next.length)) add("major", `The decision ${label(step)} has ${step.next.length} way${step.next.length === 1 ? "" : "s"} out and ${labelled} with a label. A decision needs two or more outcomes, each with its condition, such as "Yes" and "No".`);
    if (step.type !== "decision" && step.next.length > 1) add("major", `Step ${label(step)} has ${step.next.length} ways out and is not a decision. The rule that picks the path is hidden. Add the decision as its own step.`);
    if (step.type === "handoff" && step.actor && step.next.length && step.next.every((link) => byId.get(link.to).actor === step.actor)) add("minor", `Step ${label(step)} is a hand-off, but the next step has the same actor. Name the actor who receives the work, or change the type.`);
  }

  // Loops: groups of steps that lead back to themselves. A loop with no path to an end never finishes.
  const forward = new Map(steps.map((step) => [step.id, reach([step], true)]));
  const inLoop = (step) => links.some((link) => link.from === step && forward.get(link.to.id).has(step.id));
  const grouped = new Set();
  const loops = [];
  for (const step of steps) {
    if (grouped.has(step.id) || !inLoop(step)) continue;
    const members = steps.filter((other) => other === step || (forward.get(step.id).has(other.id) && forward.get(other.id).has(step.id)));
    members.forEach((member) => grouped.add(member.id));
    const exit = members.some((member) => toEnd.has(member.id));
    loops.push({ steps: members.map((member) => member.id), exit });
    if (!exit && ends.length) add("blocker", `The loop through ${list(members)} has no exit: no path from it reaches an end. Add the outcome that leaves the loop.`);
  }

  const noActor = steps.filter((step) => !step.actor);
  if (noActor.length) add("major", `${noActor.length === 1 ? "Step" : "Steps"} ${list(noActor)} ${noActor.length === 1 ? "has" : "have"} no actor. A step that no role does is not done. Name the role for each.`);
  const handoffs = links.filter((link) => link.from.actor && link.to.actor && link.from.actor !== link.to.actor);
  const handoffShare = links.length ? round(handoffs.length / links.length, 4) : null;
  if (links.length && handoffs.length / links.length > maxShare) add("minor", `${handoffs.length} of ${links.length} links pass the work to another actor (${round((handoffs.length / links.length) * 100, 1)}%). Each hand-off adds a queue and a chance of error. Check which ones the process needs.`);

  const timed = steps.filter((step) => step.touch !== null || step.wait !== null);
  let times = null;
  if (timed.length) {
    const untimed = steps.filter((step) => step.touch === null && step.wait === null);
    if (untimed.length) add("major", `${timed.length} of ${steps.length} steps have times. ${untimed.length === 1 ? "Step" : "Steps"} ${list(untimed)} ${untimed.length === 1 ? "has" : "have"} none, so the totals are too low. Measure or estimate each one, and give 0 where a step takes no time.`);
    if (loops.length) add("minor", `The map has ${loops.length === 1 ? "a loop" : `${loops.length} loops`}, and the time totals count each step once. Rework repeats steps, so the real elapsed time is longer. State the share of items that go round again.`);
    const touch = round(steps.reduce((sum, step) => sum + (step.touch ?? 0), 0));
    const wait = round(steps.reduce((sum, step) => sum + (step.wait ?? 0), 0));
    if (!untimed.length && steps.length > 3 && wait === 0) add("major", "No step has a wait time, so the elapsed time equals the touch time. Work waits between steps in nearly every process, and the wait is most of what the customer sees. Measure the wait before each step.");
    const longest = steps.reduce((best, step) => ((step.wait ?? 0) > (best?.wait ?? 0) ? step : best), null);
    times = {
      unit: blank(input.timeUnit) ? null : String(input.timeUnit).trim(), stepsWithTimes: timed.length, touch, wait, elapsed: round(touch + wait),
      touchShare: touch + wait > 0 ? round(touch / (touch + wait), 4) : null,
      longestWait: longest ? { id: longest.id, name: longest.name, wait: longest.wait, shareOfWait: round(longest.wait / wait, 4) } : null,
    };
  }

  const actors = [...new Set(steps.map((step) => step.actor).filter(Boolean))];
  return {
    title: input.title ?? "Process map",
    steps: steps.length,
    byType: Object.fromEntries(types.map((type) => [type, steps.filter((step) => step.type === type).length])),
    actors: actors.map((actor) => ({ actor, steps: steps.filter((step) => step.actor === actor).length })),
    starts: starts.map((step) => step.id),
    ends: ends.map((step) => step.id),
    links: links.length,
    handoffs: handoffs.length,
    handoffShare,
    maxHandoffShare: maxShare,
    loops,
    times,
    table: steps.map((step) => ({ id: step.id, name: step.name, actor: step.actor, type: step.type, start: step.start, end: step.end, next: step.next, handoffTo: [...new Set(step.next.map((link) => byId.get(link.to).actor).filter((actor) => actor && step.actor && actor !== step.actor))], touch: step.touch, wait: step.wait })),
    checks,
    passed: !checks.some((check) => check.level !== "minor"),
    notChecked: "Whether the map shows what people do today and not the written procedure, whether each time is measured, and what causes each wait.",
  };
}

// A Mermaid flowchart with one lane for each actor.
export function mermaid(result) {
  const clean = (value) => String(value).replace(/"/g, "'");
  const id = new Map(result.table.map((step, index) => [step.id, `s${index + 1}`]));
  const shape = (step) => {
    const text = `"${clean(`${step.id} ${step.name}`)}"`;
    if (step.type === "decision") return `{${text}}`;
    if (step.start || step.end) return `([${text}])`;
    if (step.type === "wait") return `[/${text}/]`;
    return step.type === "handoff" ? `[[${text}]]` : `[${text}]`;
  };
  const lines = ["flowchart LR"];
  const lanes = [...result.actors.map((item) => item.actor), null];
  lanes.forEach((actor, index) => {
    const members = result.table.filter((step) => step.actor === actor);
    if (!members.length) return;
    lines.push(`  subgraph lane${index + 1}["${actor ? clean(actor) : "No actor"}"]`, ...members.map((step) => `    ${id.get(step.id)}${shape(step)}`), "  end");
  });
  for (const step of result.table) for (const link of step.next) lines.push(`  ${id.get(step.id)} -->${link.label ? `|"${clean(link.label)}"|` : ""} ${id.get(link.to)}`);
  return `${lines.join("\n")}\n`;
}

const nextText = (step) => step.next.map((link) => (link.label ? `${link.to} (${link.label})` : link.to)).join("; ");
// The current-state table. The last three columns are for the author to fill in.
export function stepTable(result) {
  const head = ["Step", "Action", "Role", "Type", "Next", "Hand-off to", "Touch time", "Wait time", "Error rate", "Adds value (Y/N)", "Pain point"];
  const rows = result.table.map((step) => [step.id, step.name, step.actor, step.type, nextText(step), step.handoffTo.join("; "), step.touch, step.wait, "", "", ""]);
  return csvTable([head, ...rows]);
}

export function toWorkbook(result) {
  const bold = (value) => ({ value, style: "bold" });
  const last = result.steps + 1;
  const unit = result.times?.unit ? ` (${result.times.unit})` : "";
  const stepRows = [
    ["Step", "Action", "Role", "Type", "Next", `Touch time${unit}`, `Wait time${unit}`, `Elapsed time${unit}`].map(bold),
    ...result.table.map((step, index) => [step.id, step.name, step.actor, step.type, nextText(step), step.touch, step.wait, step.touch === null && step.wait === null ? null : { formula: `F${index + 2}+G${index + 2}`, value: round((step.touch ?? 0) + (step.wait ?? 0)), style: "decimal" }]),
  ];
  const actorOf = new Map(result.table.map((step) => [step.id, step.actor]));
  const linkList = result.table.flatMap((step) => step.next.map((link) => [step.id, link.to, link.label, step.actor, actorOf.get(link.to)]));
  const lastLink = linkList.length + 1;
  const linkRows = [
    ["From step", "To step", "Outcome", "From role", "To role", "Hand-off (1 = yes)"].map(bold),
    ...linkList.map((row, index) => [...row, { formula: `IF(AND(D${index + 2}<>"",E${index + 2}<>"",D${index + 2}<>E${index + 2}),1,0)`, value: row[3] && row[4] && row[3] !== row[4] ? 1 : 0 }]),
  ];
  const summary = [
    [bold(`${result.title}: summary`)],
    [],
    ["Steps", { formula: `COUNTA(Steps!A2:A${last})`, value: result.steps }],
    ["Decisions", { formula: `COUNTIF(Steps!D2:D${last},"decision")`, value: result.byType.decision }],
    ["Roles", result.actors.length],
    ["Links between steps", result.links ? { formula: `COUNTA(Links!A2:A${lastLink})`, value: result.links } : 0],
    ["Hand-offs: links that pass the work to another role", result.links ? { formula: `SUM(Links!F2:F${lastLink})`, value: result.handoffs } : 0],
    ["Hand-offs as a share of links", result.links ? { formula: "B7/B6", value: result.handoffShare, style: "percent" } : null],
    ["Loops", result.loops.length],
    [],
  ];
  if (result.times) {
    summary.push(
      [bold(`Time for one pass with no rework${unit}`)],
      ["Touch time", { formula: `SUM(Steps!F2:F${last})`, value: result.times.touch, style: "decimal" }],
      ["Wait time", { formula: `SUM(Steps!G2:G${last})`, value: result.times.wait, style: "decimal" }],
      ["Elapsed time", { formula: "B12+B13", value: result.times.elapsed, style: "decimal" }],
      ["Touch time as a share of elapsed time", result.times.touchShare === null ? null : { formula: "B12/B14", value: result.times.touchShare, style: "percent" }],
      ["Longest wait", { formula: `MAX(Steps!G2:G${last})`, value: result.times.longestWait?.wait ?? 0, style: "decimal" }],
      [],
    );
  }
  summary.push([bold("Findings")], ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]));
  return workbook([
    { name: "Summary", rows: summary, widths: [50, 14] },
    { name: "Steps", rows: stepRows, widths: [8, 44, 28, 12, 26, 16, 16, 18] },
    { name: "Links", rows: linkRows, widths: [12, 12, 20, 28, 28, 18] },
  ]);
}

runCli(import.meta.url, "node scripts/process-mapping.mjs <process.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    const base = out.replace(/\.xlsx$/i, "");
    writeFileSync(out, toWorkbook(result));
    writeFileSync(`${base}.mmd`, mermaid(result));
    writeFileSync(`${base}.csv`, stepTable(result));
    result.workbook = out;
    result.diagram = `${base}.mmd`;
    result.stepTable = `${base}.csv`;
  }
  return result;
});
