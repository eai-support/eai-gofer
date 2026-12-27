#!/usr/bin/env node
// Check the structure of an issue tree and write a diagram and a leaf table.
//
//   node scripts/issue-tree.mjs <tree.md> [--out <folder>]
//
// Input: one line for the key question, then one line per node with its number first.
//   Key question: Why did software renewals fall 8% this year?
//   1 Did fewer customers reach their renewal date in good standing?
//   1.1 Did product usage fall before renewal?
//   1.1.1 Which customer segments lost active users?
// The script checks structure only. It cannot judge whether a level is exclusive and complete: that stays with the author.
// With --out it writes tree.mmd (a Mermaid diagram) and leaves.csv. Exit code 1 means the outline cannot be read.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runCli } from "../../../lib/cli.mjs";
import { parseOutline } from "../../../lib/outline.mjs";
import { csvTable, overlap, wordSet } from "../../../lib/text.mjs";

export const parse = (text) => parseOutline(text, {
  labels: ["key question", "root"],
  noRoot: 'The outline needs a first line that starts with "Key question:".',
  noNodes: "The outline has no numbered nodes, such as: 1.1 Did usage fall before renewal?",
});

export function check({ root, nodes }) {
  const findings = [];
  const add = (level, id, message) => findings.push({ level, node: id, message });
  const byId = new Map();
  for (const node of nodes) {
    if (byId.has(node.id)) add("blocker", node.id, "This number is used twice.");
    byId.set(node.id, node);
  }
  const parentOf = (id) => (id.includes(".") ? id.slice(0, id.lastIndexOf(".")) : "");
  const children = new Map([["", []]]);
  for (const node of byId.values()) {
    const parent = parentOf(node.id);
    if (parent && !byId.has(parent)) add("blocker", node.id, `Its parent ${parent} is missing.`);
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(node);
  }
  if (!root.endsWith("?")) add("major", "root", "The key question is not phrased as a question.");
  for (const node of byId.values()) {
    if (!node.text.endsWith("?")) add("major", node.id, "This node is not phrased as a question.");
    if (/\b(and|or)\b/i.test(node.text.replace(/\b(between|both)\b[^?]*?\band\b/gi, ""))) add("minor", node.id, 'This node joins two ideas with "and" or "or". Check that it is one question.');
  }
  for (const [parent, list] of children) {
    const label = parent || "root";
    if (list.length === 1) add("major", label, "It has one branch. A split needs 2 to 5 branches; with one, remove the level.");
    if (list.length > 5) add("major", label, `It has ${list.length} branches. Group them into 2 to 5.`);
    const numbers = list.map((node) => Number(node.id.split(".").pop())).sort((a, b) => a - b);
    if (numbers.some((number, index) => number !== index + 1)) add("minor", label, "Its branches are not numbered 1, 2, 3 in order.");
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        if (overlap(wordSet(list[i].text), wordSet(list[j].text)) >= 0.7) add("major", `${list[i].id} and ${list[j].id}`, "These two branches use nearly the same words. Check that they do not overlap.");
      }
    }
  }
  const leaves = [...byId.values()].filter((node) => !children.has(node.id));
  const depth = (id) => id.split(".").length;
  const deepest = Math.max(...[...byId.keys()].map(depth));
  if (deepest < 3) add("major", "root", `The tree is ${deepest} level${deepest === 1 ? "" : "s"} deep. Go 3 to 4 levels, until each leaf can be answered by one analysis.`);
  if (deepest > 4) add("minor", "root", `The tree is ${deepest} levels deep. Past 4 levels, check that the lower levels can still change the decision.`);
  for (const leaf of leaves) if (depth(leaf.id) < 2) add("major", leaf.id, "This first-level branch is never split, so it cannot be assigned to one analysis.");
  const order = (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true });
  return {
    keyQuestion: root,
    nodes: byId.size,
    levels: deepest,
    branchesAtLevelOne: (children.get("") ?? []).length,
    leaves: leaves.sort(order).map((leaf) => ({ id: leaf.id, question: leaf.text })),
    findings,
    passed: !findings.some((finding) => finding.level !== "minor"),
    notChecked: "Whether each level is mutually exclusive and collectively exhaustive, and whether a leaf can change the decision.",
    ordered: [...byId.values()].sort(order),
  };
}

const quote = (text) => `"${text.replace(/"/g, "'")}"`;
export function mermaid(result) {
  const name = (id) => `n${id.replace(/\./g, "_")}`;
  const lines = ["flowchart LR", `  root[${quote(result.keyQuestion)}]`];
  for (const node of result.ordered) {
    const parent = node.id.includes(".") ? name(node.id.slice(0, node.id.lastIndexOf("."))) : "root";
    lines.push(`  ${name(node.id)}[${quote(`${node.id} ${node.text}`)}]`, `  ${parent} --> ${name(node.id)}`);
  }
  return `${lines.join("\n")}\n`;
}

export const leafTable = (result) => csvTable([["Leaf", "Leaf question", "Why it matters", "Data needed"], ...result.leaves.map((leaf) => [leaf.id, leaf.question, "", ""])]);

runCli(import.meta.url, "node scripts/issue-tree.mjs <tree.md> [--out <folder>]", (text, out) => {
  const result = check(parse(text));
  const { ordered, ...report } = result;
  if (out) {
    mkdirSync(out, { recursive: true });
    writeFileSync(path.join(out, "tree.mmd"), mermaid(result));
    writeFileSync(path.join(out, "leaves.csv"), leafTable(result));
    report.files = [path.join(out, "tree.mmd"), path.join(out, "leaves.csv")];
  }
  return report;
});
