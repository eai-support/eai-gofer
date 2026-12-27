#!/usr/bin/env node
// Audit the wording and shape of a structure that already exists, and write a findings table and a diagram.
//
//   node scripts/mece-check.mjs <structure.md> [--out <folder>]
//
// Input: one line for the parent, then one line per item with its number first. An item can be a phrase or a question.
//   Parent: Where can the bakery chain cut operating cost?
//   1 Labour cost
//   1.1 Store staff pay
//   1.2 Bakery staff pay
//   2 Premises cost
// The first line can also start with "Key question:", "Governing thought:" or "Root:".
// The script reads words and shape only. It reports: two items with nearly the same words, a child that repeats its parent,
// an "other" branch, a level with one branch, a level whose items start or end with different words, uneven depth,
// and an item that joins two things. It cannot judge whether two items with different words hold the same members,
// or whether a level covers its parent. Those two tests stay with the author.
// With --out it writes findings.csv and structure.mmd (a Mermaid diagram that marks the items with findings).
// Exit code 1 means the outline cannot be read. A structure with faults is a result, not an error.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runCli } from "../../../lib/cli.mjs";
import { parseOutline } from "../../../lib/outline.mjs";
import { csvTable, overlap, sharedWords, stem, tokens, wordSet } from "../../../lib/text.mjs";

const words = (text) => wordSet(text, { stems: true });
const otherBranch = /^(other|others|miscellaneous|misc|general|various|sundry|everything else|all other|the rest|remaining|anything else)\b|\bother (factors|items|causes|reasons|costs|issues|things|areas|segments|customers|products)\b/i;

export const cannotJudge = [
  "Whether two items with different words hold the same members. Place one real case in each pair of items.",
  "Whether a level covers its parent. Name a real case that fits under no item.",
  "Whether the split is the right one for the decision.",
];

export const parse = (text) => parseOutline(text, {
  labels: ["parent", "key question", "governing thought", "root"],
  noRoot: 'The structure needs a first line that starts with "Parent:". It names what the items must cover.',
  noNodes: "The structure has no numbered items, such as: 1.1 Store staff pay",
});

// The items whose key differs from the key most of the group shares. Empty when the group has no shared key or all share it.
function oddOnes(list, keyOf) {
  const counts = new Map();
  for (const node of list) counts.set(keyOf(node), (counts.get(keyOf(node)) ?? 0) + 1);
  const [key, count] = [...counts].sort((a, b) => b[1] - a[1])[0];
  if (!key || count < 2 || count === list.length || count * 2 < list.length) return null;
  return { key, odd: list.filter((node) => keyOf(node) !== key) };
}

export function check({ root, nodes }) {
  const findings = [];
  const add = (level, item, issue, evidence, fix) => findings.push({ level, item, issue, evidence, fix });
  const byId = new Map();
  for (const node of nodes) {
    if (byId.has(node.id)) add("blocker", node.id, "numbering", "This number is used twice.", "Give each item its own number.");
    byId.set(node.id, node);
  }
  const parentOf = (id) => (id.includes(".") ? id.slice(0, id.lastIndexOf(".")) : "");
  const children = new Map([["", []]]);
  for (const node of byId.values()) {
    const parent = parentOf(node.id);
    if (parent && !byId.has(parent)) add("blocker", node.id, "numbering", `Its parent ${parent} is missing.`, `Add item ${parent} or renumber this item.`);
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(node);
  }
  const textOf = (id) => (id ? byId.get(id)?.text ?? "" : root);
  const height = (id) => 1 + Math.max(0, ...(children.get(id) ?? []).map((child) => height(child.id)));
  const related = (a, b) => a.startsWith(`${b}.`) || b.startsWith(`${a}.`);

  for (const [parent, list] of children) {
    const label = parent || "parent";
    if (list.length === 1) add("major", label, "gap", `It has one branch, ${list[0].id}. One branch cannot split its parent.`, "Add the branches that are missing, or remove the level.");
    if (list.length > 7) add("minor", label, "level", `It has ${list.length} branches. With more than 7, the pair tests are hard to do.`, "Group the branches under 2 to 5 headings of one kind.");
    for (const node of list) {
      const own = words(node.text);
      const above = words(textOf(parent));
      if (sharedWords(own, above).length >= 2 && overlap(own, above, "larger") >= 0.75) add("major", node.id, "overlap", `It repeats its parent in nearly the same words: "${node.text}".`, "Say what part of the parent this item holds, or remove it.");
      if (otherBranch.test(node.text)) add("major", node.id, "gap", `"${node.text}" is a branch for what is left over. It hides what the split does not cover.`, "List what sits in it. Give each large member its own branch, or change the split.");
      if (/\b(and|or)\b|&|\//i.test(node.text.replace(/\b(between|both)\b.*?\band\b/gi, ""))) add("minor", node.id, "level", `"${node.text}" joins two things.`, "Check that it is one item. If it is two, split it.");
    }
    const leading = oddOnes(list, (node) => tokens(node.text)[0] ?? "");
    const ending = list.some((node) => node.text.endsWith("?")) ? null : oddOnes(list, (node) => stem(tokens(node.text).at(-1) ?? ""));
    const mixed = list.length >= 3 ? ending ?? leading : null;
    if (mixed) add("minor", mixed.odd.map((node) => node.id).join(", "), "mixed logic", `Most branches under ${label} ${mixed === ending ? "end" : "start"} with "${mixed.key}". ${mixed.odd.map((node) => `"${node.text}"`).join(", ")} ${mixed.odd.length === 1 ? "does" : "do"} not.`, "Name the one thing this level splits by. Move or reword a branch that splits by something else.");
    const heights = list.map((node) => height(node.id));
    if (list.length >= 2 && Math.max(...heights) - Math.min(...heights) >= 2) add("minor", label, "level", `Its branches go to uneven depth: ${list.map((node, index) => `${node.id} has ${heights[index]} level${heights[index] === 1 ? "" : "s"}`).join(", ")}.`, "Check that the branches are at the same level of detail. Uneven depth is right only where the detail is needed.");
  }
  const all = [...byId.values()];
  for (let i = 0; i < all.length; i += 1) {
    for (let j = i + 1; j < all.length; j += 1) {
      if (related(all[i].id, all[j].id)) continue;
      if (overlap(words(all[i].text), words(all[j].text)) < 0.7) continue;
      const siblings = parentOf(all[i].id) === parentOf(all[j].id);
      add("major", `${all[i].id} and ${all[j].id}`, "overlap", `"${all[i].text}" and "${all[j].text}" use nearly the same words${siblings ? "" : ", under two branches"}.`, siblings ? "Merge them, or reword each so that no member can sit in both." : "Keep the item under one branch. If it fits both, the level above mixes two splits.");
    }
  }

  const order = (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true });
  const worst = findings.some((finding) => finding.level !== "minor");
  return {
    parent: root,
    items: byId.size,
    levels: Math.max(...[...byId.keys()].map((id) => id.split(".").length)),
    findings,
    counts: { blocker: findings.filter((f) => f.level === "blocker").length, major: findings.filter((f) => f.level === "major").length, minor: findings.filter((f) => f.level === "minor").length },
    passed: !worst,
    result: worst ? "Faults found in the wording or shape" : findings.length ? "Points to consider" : "No fault found in the wording or shape",
    cannotJudge,
    ordered: all.sort(order),
  };
}

export const findingsTable = (result) => csvTable([["Item", "Issue", "Level", "Evidence", "Fix"], ...result.findings.map((f) => [f.item, f.issue, f.level, f.evidence, f.fix]), ...result.cannotJudge.map((line) => ["all", "not judged by the script", "", line, ""])]);

const quote = (text) => `"${text.replace(/"/g, "'")}"`;
export function mermaid(result) {
  const name = (id) => `n${id.replace(/\./g, "_")}`;
  const flagged = new Set(result.findings.flatMap((finding) => finding.item.split(/,? and |, /)));
  const lines = ["flowchart LR", `  root[${quote(result.parent)}]`];
  for (const node of result.ordered) {
    const parent = node.id.includes(".") ? name(node.id.slice(0, node.id.lastIndexOf("."))) : "root";
    lines.push(`  ${name(node.id)}[${quote(`${node.id} ${node.text}`)}]${flagged.has(node.id) ? ":::finding" : ""}`, `  ${parent} --> ${name(node.id)}`);
  }
  lines.push("  classDef finding stroke:#b00020,stroke-width:3px");
  return `${lines.join("\n")}\n`;
}

runCli(import.meta.url, "node scripts/mece-check.mjs <structure.md> [--out <folder>]", (text, out) => {
  const result = check(parse(text));
  const { ordered, ...report } = result;
  if (out) {
    mkdirSync(out, { recursive: true });
    writeFileSync(path.join(out, "findings.csv"), findingsTable(result));
    writeFileSync(path.join(out, "structure.mmd"), mermaid(result));
    report.files = [path.join(out, "findings.csv"), path.join(out, "structure.mmd")];
  }
  return report;
});
