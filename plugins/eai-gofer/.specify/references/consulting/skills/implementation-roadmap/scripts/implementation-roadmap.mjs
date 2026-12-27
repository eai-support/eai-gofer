#!/usr/bin/env node
// Check the structure of a roadmap, and write a Mermaid gantt chart and a workbook of milestones with the slack of each one.
//
//   node scripts/implementation-roadmap.mjs <roadmap.json> [--out <file.xlsx>]
//
// Input:
//   {
//     "title": "Claims programme", "start": "2027-01-04", "quickWinDays": 90, "period": "month", "maxPerPeriod": 4,
//     "workstreams": ["Process", "Systems", "People"],
//     "milestones": [
//       { "id": "M1", "name": "Triage rules agreed", "workstream": "Process", "date": "2027-02-12", "owner": "Head of claims",
//         "done": "The claims board signs the rules.", "dependsOn": [], "leadDays": 0, "quickWin": false }
//     ]
//   }
// Required: start, and for each milestone id, name and date. Dates are written as YYYY-MM-DD.
// owner: the one role or person who answers for the milestone. done: the criterion that shows it is reached.
// dependsOn: the ids of the milestones that must be reached first.
// leadDays (default 0): the days of work this milestone needs after its last dependency is reached.
// quickWin: true for a result that people can see early. quickWinDays (default 90): the window for the first quick win, in days after start.
// period: "month" (the default) or "quarter". maxPerPeriod (default 4): more milestones than this in one period is a finding.
// workstreams (optional): the full list. A workstream in it with no milestone is a finding.
// Slack of a milestone = its date - the later of the start and its last dependency - leadDays, in days.
// The critical path is the longest chain of dependencies. When two chains are as long, it is the one with less slack.
// With --out it writes the workbook, and the gantt chart beside it with the ending .mmd.
// It prints the results as JSON. Exit code 1 means the input cannot be read. A "blocker" check means do not present the roadmap.
import { writeFileSync } from "node:fs";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { workbook } from "../../../lib/xlsx.mjs";

const blank = (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "");
const same = (text) => String(text).toLowerCase().replace(/\s+/g, " ").trim();
const activityWords = /\b(plan|plans|planning|kick-?off|workshop|workshops|charter|governance|meeting|mobilis\w*|mobiliz\w*|strategy|roadmap|assessment|review|design|designed|scoping|scoped|business case)\b/i;
const day = 86_400_000;
function dayOf(text, what) {
  const match = typeof text === "string" ? text.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/) : null;
  const time = match ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : NaN;
  if (!match || new Date(time).toISOString().slice(0, 10) !== text.trim()) throw new Error(`${what} "${text ?? ""}" is not a date. Write it as YYYY-MM-DD, such as 2027-03-31.`);
  return time / day;
}
const tag = (item) => `"${item.id} ${item.name}"`;

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error('The input must be a JSON object with "start" and a "milestones" list.');
  if (!Array.isArray(input.milestones) || !input.milestones.length) throw new Error('Give "milestones": a list with one entry for each milestone.');
  if (blank(input.start)) throw new Error('Give "start": the date the programme starts, as YYYY-MM-DD. The quick win window and the slack count from it.');
  const startDay = dayOf(input.start, "The start");
  const quickWinDays = input.quickWinDays ?? 90;
  if (!(typeof quickWinDays === "number" && quickWinDays > 0)) throw new Error("quickWinDays must be a number of days above 0, such as 90.");
  const maxPerPeriod = input.maxPerPeriod ?? 4;
  if (!(Number.isInteger(maxPerPeriod) && maxPerPeriod >= 1)) throw new Error("maxPerPeriod must be a whole number of 1 or more, such as 4.");
  const period = input.period ?? "month";
  if (!["month", "quarter"].includes(period)) throw new Error(`The period "${period}" is not known. Use "month" or "quarter".`);
  if (input.workstreams !== undefined && !(Array.isArray(input.workstreams) && input.workstreams.every((item) => typeof item === "string" && item.trim()))) throw new Error('"workstreams" must be a list of names, such as ["Process", "Systems", "People"].');
  const periodOf = (date) => (period === "month" ? date.slice(0, 7) : `${date.slice(0, 4)}-Q${Math.ceil(Number(date.slice(5, 7)) / 3)}`);

  const byId = new Map();
  const milestones = input.milestones.map((item, index) => {
    if (!item || typeof item !== "object" || blank(item.id)) throw new Error(`Milestone ${index + 1} has no id. Give each milestone an id, such as "M1".`);
    const id = String(item.id).trim();
    if (blank(item.name)) throw new Error(`Milestone ${id} has no name.`);
    if (byId.has(same(id))) throw new Error(`Two milestones have the id "${id}". Give each milestone its own id.`);
    if (blank(item.date)) throw new Error(`Milestone ${id} has no date. A milestone is a dated event. Give the date as YYYY-MM-DD.`);
    if (item.dependsOn !== undefined && item.dependsOn !== null && !(Array.isArray(item.dependsOn) && item.dependsOn.every((dep) => !blank(dep)))) throw new Error(`Milestone ${id}: "dependsOn" must be a list of milestone ids, such as ["M1"].`);
    const leadDays = item.leadDays ?? 0;
    if (!(typeof leadDays === "number" && Number.isFinite(leadDays) && leadDays >= 0)) throw new Error(`Milestone ${id} has the leadDays "${item.leadDays}". Give a number of days of 0 or more.`);
    const text = (value) => (blank(value) ? null : String(value).trim());
    const milestone = { id, name: String(item.name).trim(), workstream: text(item.workstream), date: item.date.trim?.() ?? item.date, day: dayOf(item.date, `The date of milestone ${id}`) - startDay, owner: text(item.owner), done: text(item.done), dependsOn: [...new Set((item.dependsOn ?? []).map((dep) => String(dep).trim()))], leadDays, quickWin: item.quickWin === true };
    byId.set(same(id), milestone);
    return milestone;
  });

  const checks = [];
  const add = (level, message) => checks.push({ level, message });

  for (const item of milestones) {
    for (const dep of item.dependsOn.filter((name) => !byId.has(same(name)))) add("blocker", `${tag(item)} depends on "${dep}", which is not a milestone in the list. Add it or correct the id.`);
    item.dependsOn = item.dependsOn.filter((name) => byId.has(same(name))).map((name) => byId.get(same(name)).id);
  }
  // Cycles: walk the dependencies of each milestone. A link that leads back to a milestone on the walk is reported and left out.
  const state = new Map();
  const visit = (item, trail) => {
    state.set(item.id, "open");
    for (const dep of [...item.dependsOn]) {
      if (state.get(dep) === "open") {
        const loop = [...trail.slice(trail.indexOf(dep)), item.id, dep];
        add("blocker", `The dependencies form a cycle: ${loop.join(" needs ")}. No milestone in it can be reached first. Remove one link.`);
        item.dependsOn = item.dependsOn.filter((name) => name !== dep);
      } else if (!state.has(dep)) visit(byId.get(same(dep)), [...trail, item.id]);
    }
    state.set(item.id, "done");
  };
  for (const item of milestones) if (!state.has(item.id)) visit(item, []);

  for (const item of milestones) {
    const deps = item.dependsOn.map((name) => byId.get(same(name)));
    const early = deps.filter((dep) => dep.day > item.day);
    for (const dep of early) add("blocker", `${tag(item)} is dated ${item.date}, before ${tag(dep)} (${dep.date}), which it depends on. Move one of the dates, or remove the dependency.`);
    const last = deps.reduce((best, dep) => (best === null || dep.day > best.day ? dep : best), null);
    item.lastDependency = last ? last.id : null;
    item.slack = item.day - Math.max(0, last ? last.day : 0) - item.leadDays;
    if (item.day < 0) add("major", `${tag(item)} is dated ${item.date}, before the start on ${input.start.trim()}. Correct the date or the start.`);
    else if (item.slack < 0 && !early.length) add("major", `${tag(item)} needs ${item.leadDays} days after ${last ? tag(last) : "the start"} and has ${item.day - Math.max(0, last ? last.day : 0)}. Move its date by ${-item.slack} days, or cut the work.`);
    const missing = [item.owner ? null : "owner", item.done ? null : "done criterion"].filter(Boolean);
    if (missing.length) add("major", `${tag(item)} has no ${missing.join(" and no ")}. ${item.owner ? "" : "One role or person must answer for it. "}${item.done ? "" : "Without a criterion, no one can say that it is reached."}`.trim());
    if (!item.workstream) add("major", `${tag(item)} names no workstream. Put it in the workstream that delivers it.`);
    if (item.quickWin && activityWords.test(item.name)) add("minor", `The quick win ${tag(item)} reads as an activity, not a result. A quick win is a result that people outside the programme can see. Check it.`);
  }

  const listed = input.workstreams ? input.workstreams.map((name) => name.trim()) : null;
  const workstreams = listed ? [...listed] : [];
  for (const item of milestones) {
    if (!item.workstream) continue;
    const known = workstreams.find((name) => same(name) === same(item.workstream));
    if (known) item.workstream = known;
    else {
      if (listed) add("blocker", `${tag(item)} names the workstream "${item.workstream}", which is not in the workstreams list. Add it or correct the name.`);
      workstreams.push(item.workstream);
    }
  }
  for (const name of workstreams) if (!milestones.some((item) => item.workstream === name)) add("major", `The workstream "${name}" has no milestone. No one can see whether it moves. Give it a dated milestone, or remove it.`);
  if (workstreams.length > 6) add("minor", `The roadmap has ${workstreams.length} workstreams. The method asks for 3 to 6. Merge the ones that share an owner or an outcome.`);

  const periods = [...new Set(milestones.map((item) => periodOf(item.date)))].sort().map((name) => ({ period: name, milestones: milestones.filter((item) => periodOf(item.date) === name).length }));
  for (const item of periods) if (item.milestones > maxPerPeriod) add("major", `${item.milestones} milestones land in ${item.period}. More than ${maxPerPeriod} in one ${period} asks the same people to finish everything at once. Spread them, or say which ones can slip.`);

  const wins = milestones.filter((item) => item.quickWin);
  const inWindow = wins.filter((item) => item.day >= 0 && item.day <= quickWinDays);
  if (!inWindow.length) add("major", wins.length ? `No quick win lands in the first ${quickWinDays} days. The first one, ${tag(wins.reduce((best, item) => (item.day < best.day ? item : best)))}, is on day ${Math.min(...wins.map((item) => item.day))}. Bring one result forward.` : `No milestone is marked as a quick win. The roadmap shows no result in the first ${quickWinDays} days. Mark one, or add one.`);
  if (milestones.length >= 4 && milestones.every((item) => !item.dependsOn.length)) add("minor", "No milestone depends on another. A plan of this size has dependencies. Find them before they find you, and add them.");

  // The longest chain of dependencies. With two chains of one length, the one with less slack.
  const best = new Map();
  const chain = (item) => {
    if (best.has(item.id)) return best.get(item.id);
    let found = { ids: [item.id], slack: item.slack };
    for (const dep of item.dependsOn) {
      const before = chain(byId.get(same(dep)));
      const candidate = { ids: [...before.ids, item.id], slack: before.slack + item.slack };
      if (candidate.ids.length > found.ids.length || (candidate.ids.length === found.ids.length && candidate.slack < found.slack)) found = candidate;
    }
    best.set(item.id, found);
    return found;
  };
  let longest = null;
  for (const item of milestones) {
    const found = chain(item);
    if (!longest || found.ids.length > longest.ids.length || (found.ids.length === longest.ids.length && found.slack < longest.slack)) longest = found;
  }
  const onPath = new Set(longest.ids.length > 1 ? longest.ids : []);
  const pathItems = [...onPath].map((id) => byId.get(same(id)));
  const tightest = pathItems.reduce((low, item) => (low === null || item.slack < low.slack ? item : low), null);

  return {
    title: input.title ?? "Implementation roadmap",
    start: input.start.trim(),
    milestones: milestones.length,
    workstreams,
    period,
    maxPerPeriod,
    quickWinDays,
    quickWinsInWindow: inWindow.map((item) => item.id),
    periods,
    criticalPath: onPath.size ? { milestones: longest.ids, length: longest.ids.length, end: pathItems.at(-1).date, totalSlack: longest.slack, tightest: { id: tightest.id, slack: tightest.slack } } : null,
    smallestSlack: Math.min(...milestones.map((item) => item.slack)),
    table: milestones.map((item) => ({ id: item.id, name: item.name, workstream: item.workstream, owner: item.owner, date: item.date, day: item.day, dependsOn: item.dependsOn, lastDependency: item.lastDependency, leadDays: item.leadDays, slack: item.slack, period: periodOf(item.date), quickWin: item.quickWin, done: item.done, critical: onPath.has(item.id) })),
    checks,
    passed: !checks.some((check) => check.level !== "minor"),
    notChecked: "Whether each date can be met with the people and budget at hand, whether a dependency is missing, and whether a quick win matters to the people who must back the programme.",
  };
}

// A Mermaid gantt chart: one section for each workstream, one marker for each milestone, the critical path marked.
export function mermaid(result) {
  const clean = (value) => String(value).replace(/[:;#,]/g, " ").replace(/\s+/g, " ").trim();
  const lines = ["gantt", `  title ${clean(result.title)}`, "  dateFormat YYYY-MM-DD", "  axisFormat %b %Y"];
  const index = new Map(result.table.map((item, at) => [item.id, at + 1]));
  for (const workstream of [...result.workstreams, null]) {
    const members = result.table.filter((item) => item.workstream === workstream).sort((a, b) => a.day - b.day);
    if (!members.length) continue;
    lines.push(`  section ${workstream ? clean(workstream) : "No workstream"}`);
    for (const item of members) lines.push(`  ${clean(`${item.id} ${item.name}`)}${item.quickWin ? " (quick win)" : ""} :${item.critical ? "crit, " : ""}milestone, m${index.get(item.id)}, ${item.date}, 0d`);
  }
  return `${lines.join("\n")}\n`;
}

export function toWorkbook(result) {
  const bold = (value) => ({ value, style: "bold" });
  const last = result.milestones + 1;
  const rowOf = new Map(result.table.map((item, index) => [item.id, index + 2]));
  const table = [
    ["ID", "Milestone", "Workstream", "Owner", "Date", "Day from start", "Depends on", "Days of work needed", "Day of the last dependency", "Slack (days)", result.period === "month" ? "Month" : "Quarter", "Quick win", "On the critical path", "Done when"].map(bold),
    ...result.table.map((item, index) => {
      const at = index + 2;
      const lastDay = Math.max(0, ...item.dependsOn.map((dep) => result.table[rowOf.get(dep) - 2].day));
      return [item.id, item.name, item.workstream, item.owner, item.date, { formula: `DATEVALUE(E${at})-DATEVALUE(Summary!$B$3)`, value: item.day }, item.dependsOn.join(", "), item.leadDays, item.dependsOn.length ? { formula: `MAX(0,${item.dependsOn.map((dep) => `F${rowOf.get(dep)}`).join(",")})`, value: lastDay } : 0, { formula: `F${at}-I${at}-H${at}`, value: item.slack }, item.period, item.quickWin ? "yes" : null, item.critical ? "yes" : null, item.done];
    }),
  ];
  const periods = [[result.period === "month" ? "Month" : "Quarter", "Milestones"].map(bold), ...result.periods.map((item, index) => [item.period, { formula: `SUMPRODUCT(--(Milestones!K2:K${last}=A${index + 2}))`, value: item.milestones }])];
  const path = result.criticalPath;
  const summary = [
    [bold(`${result.title}: summary`)],
    [],
    ["Start", result.start],
    ["Milestones", { formula: `COUNTA(Milestones!A2:A${last})`, value: result.milestones }],
    ["Workstreams", result.workstreams.length],
    ["Smallest slack (days)", { formula: `MIN(Milestones!J2:J${last})`, value: result.smallestSlack }],
    ["Milestones with negative slack", { formula: `COUNTIF(Milestones!J2:J${last},"<0")`, value: result.table.filter((item) => item.slack < 0).length }],
    ["Quick win window (days from start)", result.quickWinDays],
    ["Quick wins in the window", { formula: `COUNTIFS(Milestones!L2:L${last},"yes",Milestones!F2:F${last},">=0",Milestones!F2:F${last},"<="&B8)`, value: result.quickWinsInWindow.length }],
    [`Most milestones in one ${result.period}`, { formula: `MAX(Periods!B2:B${result.periods.length + 1})`, value: Math.max(...result.periods.map((item) => item.milestones)) }],
    [`Most allowed in one ${result.period}`, result.maxPerPeriod],
    [],
    ["Critical path", path ? path.milestones.join(" > ") : "No milestone depends on another."],
    ["Milestones on the critical path", { formula: `COUNTIF(Milestones!M2:M${last},"yes")`, value: path ? path.length : 0 }],
    ["Slack on the critical path (days)", { formula: `SUMIF(Milestones!M2:M${last},"yes",Milestones!J2:J${last})`, value: path ? path.totalSlack : 0 }],
    [],
    [bold("Findings")],
    ...(result.checks.length ? result.checks.map((check) => [`${check.level}: ${check.message}`]) : [["No check raised a finding."]]),
  ];
  return workbook([
    { name: "Summary", rows: summary, widths: [40, 30] },
    { name: "Milestones", rows: table, widths: [8, 40, 18, 26, 12, 14, 14, 18, 24, 12, 10, 10, 18, 60] },
    { name: "Periods", rows: periods, widths: [12, 12] },
  ]);
}

runCli(import.meta.url, "node scripts/implementation-roadmap.mjs <roadmap.json> [--out <file.xlsx>]", (text, out) => {
  const result = compute(readJson(text));
  if (out) {
    const diagram = `${out.replace(/\.xlsx$/i, "")}.mmd`;
    writeFileSync(out, toWorkbook(result));
    writeFileSync(diagram, mermaid(result));
    result.workbook = out;
    result.diagram = diagram;
  }
  return result;
});
