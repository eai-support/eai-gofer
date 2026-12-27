#!/usr/bin/env node
// Check the structure of a pyramid: one governing thought, key lines and support. Write a diagram of it.
//
//   node scripts/pyramid-structure.mjs <pyramid.md> [--out <pyramid.mmd>]
//
// Input: one line for the governing thought, then one line per point with its number first.
//   Governing thought: Move all motor claims handling to the Leeds centre by March 2027.
//   1 Leeds handles a motor claim for 18% less than the other two centres.
//   1.1 Cost per claim is 41 GBP in Leeds, against 50 GBP in Cardiff and in Dundee.
//   1.2 Leeds settles 62% of claims at first contact, against 44% elsewhere.
//   2 Leeds can take the full volume without new premises.
// Points numbered 1, 2, 3 are the key lines. Points numbered 1.1, 1.2 are the support for key line 1.
// The script reads words and shape. It reports: a governing thought that is a topic, a question or more than one sentence;
// fewer than 2 or more than 5 key lines; a key line that is a label and not a sentence; a group that mixes reasons and steps;
// a key line with no support; a key line that repeats the governing thought; and two key lines with nearly the same words.
// It tells a step from a reason by the first word (an instruction such as "Move" or "Hire", or "First", "Then").
// It cannot judge whether the key lines prove the governing thought, or whether the evidence is true.
// With --out it writes a Mermaid diagram. Exit code 1 means the outline cannot be read.
import { writeFileSync } from "node:fs";
import { runCli } from "../../../lib/cli.mjs";
import { parseOutline } from "../../../lib/outline.mjs";
import { overlap, sentences, sharedWords, stopWordsWith, tokens, wordSet } from "../../../lib/text.mjs";

const stopWords = stopWordsWith("because its than");
const words = (text) => wordSet(text, { stopWords, stems: true, shortNumbers: true });

const topicStart = /^(an? |the |our )?(overview|analysis|review|assessment|summary|update|options|findings|recommendations?|background|introduction|context|strategy|approach|key (findings|issues|points|messages)|next steps|results|status|risks?|issues|conclusions?|appendix|implications|considerations|current state|future state|market|financials?|timeline|agenda)\b/i;
const stepStart = /^(first|second|third|then|next|finally|lastly|step|phase|stage|week|month|year)\b|^(move|close|open|launch|build|buy|sell|hire|cut|raise|lower|reduce|increase|set|start|stop|renegotiate|negotiate|appoint|create|run|pilot|roll|train|merge|exit|enter|invest|fund|approve|agree|sign|switch|migrate|install|introduce|adopt|replace|redesign|review|test|define|publish|recruit|outsource|consolidate|transfer|extend|end|keep|make|give|take|put|add|remove|change|fix|plan|prepare|deliver|complete|implement|establish|select|choose|hold|track|measure|report|assign|contract|price|offer|focus|shift|scale|automate|standardise|centralise|simplify|expand)\b/i;
const isLabel = (text) => tokens(text).length < 4 || topicStart.test(text) || text.endsWith(":");

export const cannotJudge = [
  "Whether the key lines, read alone, prove the governing thought.",
  "Whether each key line is the summary of the support under it.",
  "Whether the key lines overlap in meaning, and whether one is missing.",
  "Whether the evidence is true.",
];

export function parse(text) {
  const { root, nodes } = parseOutline(text, {
    labels: ["governing thought", "answer", "top"],
    noRoot: 'The pyramid needs a first line that starts with "Governing thought:".',
    noNodes: "The pyramid has no numbered key lines, such as: 1 Leeds handles a claim for 18% less.",
  });
  return { top: root, nodes };
}

export function check({ top, nodes }) {
  const findings = [];
  const add = (level, point, message) => findings.push({ level, point, message });
  const byId = new Map();
  for (const node of nodes) {
    if (byId.has(node.id)) add("blocker", node.id, "This number is used twice.");
    byId.set(node.id, node);
  }
  const parentOf = (id) => (id.includes(".") ? id.slice(0, id.lastIndexOf(".")) : "");
  const children = new Map([["", []]]);
  for (const node of byId.values()) {
    const parent = parentOf(node.id);
    if (parent && !byId.has(parent)) add("blocker", node.id, `The point above it, ${parent}, is missing.`);
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(node);
  }
  const keyLines = children.get("");

  if (top.endsWith("?")) add("blocker", "top", "The governing thought is a question. Give the answer.");
  else if (isLabel(top)) add("blocker", "top", "The governing thought is a topic, not an answer. Write one sentence the reader can agree or disagree with.");
  if (sentences(top) > 1) add("major", "top", `The governing thought is ${sentences(top)} sentences. Make it one.`);

  if (keyLines.length < 2) add("major", "top", `There ${keyLines.length === 1 ? "is 1 key line" : "are no key lines"}. Give 2 to 5.`);
  if (keyLines.length > 5) add("major", "top", `There are ${keyLines.length} key lines. Group them into 2 to 5.`);
  const kindOf = (node) => (stepStart.test(node.text) ? "step" : "reason");
  for (const node of keyLines) {
    const label = isLabel(node.text) || node.text.endsWith("?");
    if (label) add("major", node.id, `"${node.text}" is a label or a question, not a statement. Write the full sentence that this part proves.`);
    const repeat = sharedWords(words(node.text), words(top)).length;
    if (!label && repeat >= 3 && repeat / words(node.text).size >= 0.7) add("major", node.id, "This key line repeats the governing thought. It must give a reason or a step, not the answer again.");
    const support = children.get(node.id) ?? [];
    if (!support.length) add("major", node.id, "This key line has no support under it. Add 2 to 4 points with evidence.");
    else if (support.length === 1) add("minor", node.id, "This key line has one support point. One point is the key line again; give 2 to 4.");
    else if (support.length > 4) add("minor", node.id, `This key line has ${support.length} support points. Keep the 2 to 4 that carry the evidence.`);
    if (support.length && !support.some((point) => /\d/.test(point.text))) add("minor", node.id, "No support point under this key line holds a figure. Add the evidence.");
  }
  const groups = [["top", keyLines.filter((node) => !isLabel(node.text))], ...keyLines.map((node) => [node.id, children.get(node.id) ?? []])];
  for (const [label, list] of groups) {
    const steps = list.filter((node) => kindOf(node) === "step");
    if (steps.length && steps.length < list.length) add("major", label, `The points under ${label === "top" ? "the governing thought" : label} mix steps and reasons: ${steps.map((node) => node.id).join(", ")} ${steps.length === 1 ? "reads" : "read"} as a step. Make the group all reasons or all steps.`);
  }
  for (let i = 0; i < keyLines.length; i += 1) {
    for (let j = i + 1; j < keyLines.length; j += 1) {
      if (overlap(words(keyLines[i].text), words(keyLines[j].text)) >= 0.7) add("major", `${keyLines[i].id} and ${keyLines[j].id}`, "These two key lines use nearly the same words. Check that they do not overlap.");
    }
  }

  const order = (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true });
  const count = (level) => findings.filter((finding) => finding.level === level).length;
  const sound = keyLines.filter((node) => !isLabel(node.text));
  return {
    governingThought: top,
    keyLines: keyLines.length,
    supportPoints: byId.size - keyLines.length,
    keyLineKind: !sound.length ? "not clear" : sound.every((node) => kindOf(node) === "step") ? "steps" : sound.every((node) => kindOf(node) === "reason") ? "reasons" : "mixed",
    findings,
    counts: { blocker: count("blocker"), major: count("major"), minor: count("minor") },
    passed: count("blocker") + count("major") === 0,
    cannotJudge,
    ordered: [...byId.values()].sort(order),
  };
}

const quote = (text) => `"${text.replace(/"/g, "'")}"`;
export function mermaid(result) {
  const name = (id) => `p${id.replace(/\./g, "_")}`;
  const lines = ["flowchart TD", `  top[${quote(result.governingThought)}]`];
  for (const node of result.ordered) {
    const parent = node.id.includes(".") ? name(node.id.slice(0, node.id.lastIndexOf("."))) : "top";
    lines.push(`  ${name(node.id)}[${quote(`${node.id} ${node.text}`)}]`, `  ${parent} --> ${name(node.id)}`);
  }
  return `${lines.join("\n")}\n`;
}

runCli(import.meta.url, "node scripts/pyramid-structure.mjs <pyramid.md> [--out <pyramid.mmd>]", (text, out) => {
  const result = check(parse(text));
  const { ordered, ...report } = result;
  if (out) {
    writeFileSync(out, mermaid(result));
    report.file = out;
  }
  return report;
});
