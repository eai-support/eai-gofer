#!/usr/bin/env node
// Check a target operating model across its seven elements, and write the model table and a diagram of the elements.
//
//   node scripts/operating-model.mjs <model.json> [--out <folder>]
//
// Input:
//   {
//     "title": "National operating model", "principleLimit": 7,
//     "principles": [{ "id": "P1", "text": "One price list for the whole country", "rulesOut": "Branch price lists and branch discounts" }],
//     "elements": [
//       { "element": "Structure", "current": "Six state branches, each with its own functions",
//         "target": "National functions, with branches for sales and delivery only",
//         "gap": "Four functions move from the branches to national teams", "owner": "Chief operating officer", "principles": ["P1"] },
//       { "element": "Locations and sourcing", "outOfScope": "The board fixed the branch sites until the leases end in 2029" }
//     ],
//     "units": ["Commercial", "Supply chain", "Branches"],
//     "capabilities": [{ "name": "Pricing", "home": "Commercial" }],
//     "forums": [{ "name": "Commercial forum", "cadence": "Monthly" }],
//     "decisions": [{ "decision": "Change the national price list", "forum": "Commercial forum" }]
//   }
// elements: the seven of the method. Structure, Processes, People, Governance, Technology and data, Locations and sourcing,
// Performance management. Give current, target, gap, owner and the ids of the principles the target follows.
// An element that is truly outside the work has "outOfScope" with the reason, and no other field.
// principles: each has the text and "rulesOut", a design choice the principle forbids. A principle that forbids nothing cannot be tested.
// principleLimit: the most principles allowed. The default is 7.
// units (optional): the units of the target structure. capabilities (optional): each with "home", the unit that holds it.
// forums (optional): the run-state forums with their cadence. decisions: the key decisions, each with the forum that takes it.
// With --out it writes operating-model.csv (the model table) and operating-model.mmd (a Mermaid diagram) in the folder.
// It prints the results as JSON. Exit code 1 means the input cannot be read. A "blocker" check means do not present the model.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { csvTable } from "../../../lib/text.mjs";

// The frame is the method's. The pattern reads the usual short names for each element.
const frame = [
  ["Structure", /^(organi[sz]ation(al)? )?structure$|^organi[sz]ation$/],
  ["Processes", /^(key |core )?process(es)?$/],
  ["People", /^people( (and )?(skills|capabilities|culture))?$/],
  ["Governance", /^governance$/],
  ["Technology and data", /^(technology|systems|data|it)( (and )?(data|systems|technology))?$/],
  ["Locations and sourcing", /^(locations?|sourcing|footprint)( (and )?(sourcing|locations?))?$/],
  ["Performance management", /^performance( management| measures)?$/],
];
const blank = (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "");
const text = (value) => (blank(value) ? null : String(value).trim());
const same = (value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const list = (names) => names.map((name) => `"${name}"`).join(", ");
const named = (items, label, example) => {
  if (items === undefined || items === null) return null;
  if (!Array.isArray(items)) throw new Error(`"${label}" must be a list such as ${example}.`);
  return items;
};

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error('The input must be a JSON object with an "elements" list.');
  if (!Array.isArray(input.elements) || !input.elements.length) throw new Error('Give "elements": a list with one entry for each element of the operating model.');
  const principleLimit = input.principleLimit ?? 7;
  if (!(Number.isInteger(principleLimit) && principleLimit >= 1)) throw new Error("principleLimit must be a whole number of 1 or more.");

  const checks = [];
  const add = (level, message) => checks.push({ level, message });

  const principleIds = new Map();
  const principles = (named(input.principles, "principles", '[{ "id": "P1", "text": "...", "rulesOut": "..." }]') ?? []).map((principle, index) => {
    const item = typeof principle === "string" ? { text: principle } : principle;
    if (!item || typeof item !== "object" || blank(item.text)) throw new Error(`Principle ${index + 1} has no text. Give each principle as { "id", "text", "rulesOut" }.`);
    const id = text(item.id) ?? `P${index + 1}`;
    if (principleIds.has(same(id))) throw new Error(`Two principles have the id "${id}". Give each principle its own id.`);
    const row = { id, text: text(item.text), rulesOut: text(item.rulesOut), usedBy: [] };
    principleIds.set(same(id), row);
    return row;
  });

  const seen = new Map();
  const unknown = [];
  for (const [index, element] of input.elements.entries()) {
    if (!element || typeof element !== "object" || blank(element.element)) throw new Error(`Element ${index + 1} has no name. Give "element": one of ${frame.map(([name]) => name).join(", ")}.`);
    const match = frame.find(([, pattern]) => pattern.test(same(element.element)));
    if (!match) {
      unknown.push(text(element.element));
      continue;
    }
    if (seen.has(match[0])) throw new Error(`The element "${match[0]}" is listed twice. Give each element once.`);
    if (element.outOfScope !== undefined && blank(element.outOfScope)) throw new Error(`"${match[0]}": "outOfScope" must give the reason in words.`);
    if (element.principles !== undefined && !(Array.isArray(element.principles) && element.principles.every((id) => !blank(id)))) throw new Error(`"${match[0]}": "principles" must be a list of principle ids, such as ["P1", "P3"].`);
    seen.set(match[0], element);
  }

  const elements = frame.map(([name]) => {
    const given = seen.get(name);
    if (!given) return { element: name, status: "missing", current: null, target: null, gap: null, owner: null, principles: [], note: null };
    if (!blank(given.outOfScope)) return { element: name, status: "out of scope", current: null, target: null, gap: null, owner: null, principles: [], note: text(given.outOfScope) };
    const row = { element: name, status: "gap", current: text(given.current), target: text(given.target), gap: text(given.gap), owner: text(given.owner), principles: [], note: null };
    for (const id of given.principles ?? []) {
      const principle = principleIds.get(same(id));
      if (!principle) add("blocker", `"${name}" names the principle "${id}", which is not in the list of principles. Add it or correct the id.`);
      else if (!row.principles.includes(principle.id)) {
        row.principles.push(principle.id);
        principle.usedBy.push(name);
      }
    }
    if (row.current && row.target && same(row.current) === same(row.target)) row.status = "no change";
    return row;
  });

  const missing = elements.filter((row) => row.status === "missing").map((row) => row.element);
  if (missing.length) add("blocker", `The model has no entry for ${list(missing)}. An operating model covers all seven elements. Describe ${missing.length === 1 ? "it" : "each"}, or mark it out of scope with the reason.`);
  for (const name of unknown) add("major", `"${name}" is not one of the seven elements. Put its content under the element it belongs to.`);
  for (const row of elements.filter((item) => !["missing", "out of scope"].includes(item.status))) {
    if (!row.target) add("blocker", `"${row.element}" has no target state. The target is the design. Without it there is nothing to decide.`);
    if (!row.current) add("major", `"${row.element}" has no current state. A gap cannot be measured from one end.`);
    if (row.status === "no change") add("major", `The target for "${row.element}" is the same as the current state. Say what changes, or say that nothing changes and why the strategy does not need it to.`);
    else if (row.target && !row.gap) add("major", `"${row.element}" has a target and no gap. State what must change to move from the current state to the target.`);
    if (row.gap && !row.owner) add("major", `The gap in "${row.element}" has no owner. Name the one person who answers for closing it.`);
    if (row.target && !row.principles.length && row.status !== "no change") add("major", `The target for "${row.element}" names no design principle. Every target choice traces to a principle. Name the principle, or ask why the choice is there.`);
  }

  if (!principles.length) add("major", "The model has no design principles. Write 5 to 7 principles from the strategy before you judge any target.");
  else if (principles.length > principleLimit) add("major", `The model has ${principles.length} design principles, and the limit is ${principleLimit}. A long list ranks nothing. Keep the ones that settle a real choice.`);
  else if (principles.length < 5) add("minor", `The model has ${principles.length} design principles. The method asks for 5 to 7.`);
  for (const principle of principles) {
    if (!principle.rulesOut) add("major", `Principle ${principle.id}, "${principle.text}", does not say what it rules out. A principle that forbids no design choice cannot be tested. State a choice it rejects.`);
    if (!principle.usedBy.length && principles.some((other) => other.usedBy.length)) add("minor", `No element names principle ${principle.id}. Use it to make a choice, or remove it.`);
  }

  const units = (named(input.units, "units", '["Commercial", "Supply chain"]') ?? []).map((unit, index) => {
    if (blank(unit)) throw new Error(`Unit ${index + 1} has no name.`);
    return String(unit).trim();
  });
  const capabilityList = named(input.capabilities, "capabilities", '[{ "name": "Pricing", "home": "Commercial" }]');
  const capabilities = (capabilityList ?? []).map((capability, index) => {
    if (!capability || typeof capability !== "object" || blank(capability.name)) throw new Error(`Capability ${index + 1} has no name. Give each capability as { "name", "home" }.`);
    const capabilityName = String(capability.name).trim();
    const home = text(capability.home);
    const unit = home && units.find((item) => same(item) === same(home));
    if (!home) add("major", `The capability "${capabilityName}" has no home in the structure. Name the unit that holds it.`);
    else if (units.length && !unit) add("major", `The capability "${capabilityName}" has the home "${home}", which is not a unit in the target structure. Add the unit or correct the name.`);
    return { name: capabilityName, home: unit || home };
  });
  if (capabilityList === null) add("minor", "No capabilities are listed, so the check that each one has a home in the structure did not run.");
  else for (const unit of units) if (!capabilities.some((capability) => capability.home === unit)) add("minor", `The unit "${unit}" holds no listed capability. Say what it is for.`);

  const forums = (named(input.forums, "forums", '[{ "name": "Commercial forum", "cadence": "Monthly" }]') ?? []).map((forum, index) => {
    const item = typeof forum === "string" ? { name: forum } : forum;
    if (!item || typeof item !== "object" || blank(item.name)) throw new Error(`Forum ${index + 1} has no name. Give each forum as { "name", "cadence" }.`);
    return { name: String(item.name).trim(), cadence: text(item.cadence), decisions: [] };
  });
  const decisionList = named(input.decisions, "decisions", '[{ "decision": "Change the price list", "forum": "Commercial forum" }]') ?? [];
  const takenBy = new Map();
  const decisions = decisionList.map((decision, index) => {
    if (!decision || typeof decision !== "object" || blank(decision.decision)) throw new Error(`Decision ${index + 1} has no text. Give each key decision as { "decision", "forum" }.`);
    const name = String(decision.decision).trim();
    const where = text(decision.forum);
    const forum = where && forums.find((item) => same(item.name) === same(where));
    if (!where) add("major", `The decision "${name}" is assigned to no forum. State which forum takes it.`);
    else if (forums.length && !forum) add("major", `The decision "${name}" goes to "${where}", which is not in the list of forums. Add the forum or correct the name.`);
    const key = same(name);
    if (where && takenBy.has(key) && takenBy.get(key) !== same(where)) add("major", `The decision "${name}" is assigned to two forums. One forum takes a decision. Name it, and say whom it consults.`);
    if (where && !takenBy.has(key)) takenBy.set(key, same(where));
    if (forum) forum.decisions.push(name);
    return { decision: name, forum: forum?.name ?? where };
  });
  if (!decisions.length) add("major", "No key decisions are listed. List the decisions the strategy depends on, and assign each to a forum.");
  for (const forum of forums) {
    if (!forum.cadence) add("minor", `The forum "${forum.name}" has no cadence. Say how often it meets.`);
    if (decisions.length && !forum.decisions.length) add("minor", `The forum "${forum.name}" takes none of the listed decisions. Say what it decides, or remove it.`);
  }

  const inScope = elements.filter((row) => !["missing", "out of scope"].includes(row.status));
  return {
    title: text(input.title) ?? "Operating model",
    elements,
    covered: elements.filter((row) => row.status !== "missing").length,
    outOfScope: elements.filter((row) => row.status === "out of scope").length,
    gaps: inScope.filter((row) => row.gap).length,
    gapsWithOwner: inScope.filter((row) => row.gap && row.owner).length,
    principleLimit,
    principles,
    units,
    capabilities,
    forums,
    decisions,
    checks,
    passed: !checks.some((check) => check.level !== "minor"),
    notChecked: "Whether the principles follow from the strategy, whether each target is the right design, and whether the structure options were compared.",
  };
}

export function table(result) {
  const rows = result.elements.map((row) => {
    if (row.status === "missing") return [row.element, "Missing", "Missing", "", "", ""];
    if (row.status === "out of scope") return [row.element, "Out of scope", `Out of scope: ${row.note}`, "", "", ""];
    return [row.element, row.current, row.target, row.gap, row.owner, row.principles.join(", ")];
  });
  return csvTable([["Element", "Current", "Target", "Gap", "Owner", "Principles"], ...rows]);
}

// The seven elements under the model, with the units under Structure and the forums under Governance.
export function mermaid(result) {
  const clean = (value) => String(value).replace(/"/g, "'");
  const short = (value) => (value.length > 90 ? `${value.slice(0, 87).trimEnd()}...` : value);
  const lines = ["flowchart TD", `  model["${clean(result.title)}"]`];
  const id = new Map(result.elements.map((row, index) => [row.element, `e${index + 1}`]));
  for (const row of result.elements) {
    const detail = row.status === "missing" ? ["Missing"] : row.status === "out of scope" ? ["Out of scope"] : [row.target ? `Target: ${short(row.target)}` : "No target", row.gap ? `Gap owner: ${row.owner ?? "none"}` : null].filter(Boolean);
    lines.push(`  ${id.get(row.element)}["${clean(row.element)}<br/>${detail.map(clean).join("<br/>")}"]`, `  model --> ${id.get(row.element)}`);
  }
  result.units.forEach((unit, index) => {
    const held = result.capabilities.filter((capability) => capability.home === unit).map((capability) => capability.name);
    lines.push(`  u${index + 1}["${clean(unit)}${held.length ? `<br/>${clean(held.join(", "))}` : ""}"]`, `  ${id.get("Structure")} --> u${index + 1}`);
  });
  result.forums.forEach((forum, index) => {
    lines.push(`  f${index + 1}["${clean(forum.name)}${forum.cadence ? `, ${clean(forum.cadence.toLowerCase())}` : ""}${forum.decisions.length ? `<br/>Decides: ${clean(forum.decisions.join("; "))}` : ""}"]`, `  ${id.get("Governance")} --> f${index + 1}`);
  });
  const classes = { change: ["fill:#fff2cc,stroke:#b26a00", (row) => row.status === "gap" && row.gap], missing: ["fill:#f8d7da,stroke:#b71c1c", (row) => row.status === "missing"], outside: ["fill:#eeeeee,stroke:#757575", (row) => row.status === "out of scope"] };
  for (const [name, [style, test]] of Object.entries(classes)) {
    const members = result.elements.filter(test).map((row) => id.get(row.element));
    if (members.length) lines.push(`  classDef ${name} ${style}`, `  class ${members.join(",")} ${name}`);
  }
  return `${lines.join("\n")}\n`;
}

runCli(import.meta.url, "node scripts/operating-model.mjs <model.json> [--out <folder>]", (input, out) => {
  const result = compute(readJson(input));
  if (out) {
    if (/\.(xlsx|csv|mmd|json)$/i.test(out)) throw new Error("--out names a folder, not a file. The script writes operating-model.csv and operating-model.mmd in it.");
    mkdirSync(out, { recursive: true });
    result.files = [path.join(out, "operating-model.csv"), path.join(out, "operating-model.mmd")];
    writeFileSync(result.files[0], table(result));
    writeFileSync(result.files[1], mermaid(result));
  }
  return result;
});
