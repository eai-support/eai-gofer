#!/usr/bin/env node
// Check a labelled Situation, Complication, Question, Answer draft, and write a table of the four parts with their findings.
//
//   node scripts/scqa-storyline.mjs <draft.md> [--out <storyline.csv>]
//
// Input: the working draft, with one label at the start of each part. A part can run over several lines.
//   Situation: We repair about 9,000 mains leaks a year with four crews of our own.
//   Complication: Since the dry summer of 2026, reported leaks have risen 30%.
//   Question: How do we bring the backlog under 4 weeks before April 2027?
//   Answer: Contract two extra crews for the six months to April 2027.
// Write all four parts, in this order, even when you will present another order or leave the question unspoken.
// The script reads the words. It reports: a part that is missing, repeated or out of order; a situation the reader could dispute
// (words such as "should", "must", "problem"); a complication that states no change; a question that is not one question or
// shares no words with the complication; an answer that is a question, describes the work in place of the answer, or shares
// no words with the question; and a part over its length limit.
// Limits: situation 2 sentences and 40 words; complication 2 and 50; question 1 and 30; answer 2 and 45; 6 sentences in all.
// It cannot judge whether the reader accepts the situation, whether the question is the one the complication raises,
// or whether the answer is right. It marks these for the author.
// With --out it writes a CSV table. Exit code 1 means the draft cannot be read.
import { writeFileSync } from "node:fs";
import { runCli } from "../../../lib/cli.mjs";
import { csvTable, overlap, sentences, sharedWords, stopWordsWith, wordSet } from "../../../lib/text.mjs";

const parts = ["situation", "complication", "question", "answer"];
const limits = { situation: [2, 40], complication: [2, 50], question: [1, 30], answer: [2, 45] };
const stopWords = stopWordsWith("because but can its should than");
const words = (text) => wordSet(text, { stopWords, stems: true, shortNumbers: true });
const disputed = /\b(should|must|ought|need to|needs to|needs|problem|problems|issue|issues|crisis|failing|failed|failure|fails|poor|poorly|bad|badly|weak|wrong|too|unfortunately|sadly|serious|urgent|urgently|inadequate|unacceptable|lacks?|lacking|struggling|struggles?|behind|broken|outdated|inefficient)\b/gi;
const change = /\d|\b(since|now|new|newly|but|however|until|after|recently|no longer|rose|risen|rising|fell|fallen|falling|grew|grown|growing|lost|won|doubled|halved|tripled|changed|increased|decreased|dropped|slowed|entered|left|launched|announced|will|from next|this year|last year)\b/i;
const notAnAnswer = /\b(we (have )?(analysed|analyzed|reviewed|assessed|examined|looked at|considered|explored|studied|identified)|will (present|explore|discuss|outline|review|assess|share)|this (deck|paper|document|report|memo|presentation) |(three|four|five|several|a number of|various|some) options|options (include|are)|further (work|analysis|study)|it depends|to be (confirmed|decided|determined)|findings|next steps)\b/i;

export const cannotJudge = [
  "Whether the reader already accepts the situation.",
  "Whether the question is the one the complication raises for this reader.",
  "Whether the answer is right, and whether it answers the question in full.",
];

export function parse(text) {
  const found = [];
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^[\s>*#-]+/, "").replace(/\*\*/g, "").trim();
    if (!line) continue;
    const label = line.match(/^(situation|complication|question|answer)\s*[:.-]\s*(.*)$/i);
    if (label) {
      current = { part: label[1].toLowerCase(), text: label[2].trim() };
      found.push(current);
    } else if (current) current.text = `${current.text} ${line}`.trim();
  }
  if (!found.length) throw new Error('The draft has no labelled parts. Start each part with its label, such as "Situation:".');
  return { parts: found };
}

export function check({ parts: found }) {
  const findings = [];
  const add = (level, part, message) => findings.push({ level, part, message });
  const text = {};
  for (const part of parts) {
    const all = found.filter((item) => item.part === part);
    if (!all.length || !all[0].text) add("blocker", part, `The ${part} is missing. Write all four parts in the working draft, even when you will not say the question aloud.`);
    if (all.length > 1) add("blocker", part, `The ${part} is given ${all.length} times. Give each part once.`);
    text[part] = all[0]?.text ?? "";
  }
  const order = [...new Set(found.map((item) => item.part))];
  const expected = parts.filter((part) => order.includes(part));
  if (order.join() !== expected.join()) add("major", "order", `The parts are in the order ${order.join(", ")}. Write the working draft as situation, complication, question, answer; choose the order to present afterwards.`);

  const { situation, complication, question, answer } = text;
  if (situation) {
    const hits = [...new Set((situation.match(disputed) ?? []).map((word) => word.toLowerCase()))];
    if (hits.length) add("major", "situation", `The situation holds a judgment the reader could dispute: ${hits.map((word) => `"${word}"`).join(", ")}. Keep the situation to facts the reader accepts, and move the judgment to the complication.`);
    if (situation.endsWith("?")) add("major", "situation", "The situation is a question. State a fact the reader accepts.");
  }
  if (complication) {
    if (!change.test(complication)) add("minor", "complication", "The complication states no change: it has no figure, no date and no word such as \"since\" or \"now\". Say what changed, when and by how much.");
    if (situation && overlap(words(complication), words(situation)) >= 0.7) add("major", "complication", "The complication repeats the situation in nearly the same words. It must say what changed.");
  }
  if (question) {
    const marks = (question.match(/\?/g) ?? []).length;
    if (!question.endsWith("?")) add("major", "question", "The question does not end with a question mark. Write it as one question.");
    if (marks > 1) add("major", "question", `The question holds ${marks} questions. Keep the one the answer resolves.`);
    if (complication && !sharedWords(words(question), words(complication)).length) add("major", "question", "The question shares no words with the complication. Check that it is the question the complication raises.");
  }
  if (answer) {
    if (answer.endsWith("?")) add("major", "answer", "The answer is a question. State the answer.");
    const dodge = answer.match(notAnAnswer);
    if (dodge) add("major", "answer", `The answer describes the work, not the answer: "${dodge[0].trim()}". State what to do or what is true.`);
    if (question && !sharedWords(words(answer), words(question)).length) add("major", "answer", "The answer shares no words with the question. Check that it answers that question, in the question's terms.");
  }
  let total = 0;
  const table = parts.map((part) => {
    const count = { words: text[part] ? text[part].split(/\s+/).length : 0, sentences: text[part] ? sentences(text[part]) : 0 };
    total += count.sentences;
    const [maxSentences, maxWords] = limits[part];
    if (count.sentences > maxSentences || count.words > maxWords) add("minor", part, `The ${part} has ${count.sentences} sentence${count.sentences === 1 ? "" : "s"} and ${count.words} words. The limit is ${maxSentences} sentence${maxSentences === 1 ? "" : "s"} and ${maxWords} words.`);
    return { part, text: text[part], ...count, limit: `${maxSentences} sentence${maxSentences === 1 ? "" : "s"}, ${maxWords} words` };
  });
  if (total > 6) add("major", "length", `The opening is ${total} sentences. Keep it to 4 to 6; the argument belongs after the opening.`);

  const count = (level) => findings.filter((finding) => finding.level === level).length;
  return {
    parts: table,
    sentences: total,
    words: table.reduce((sum, row) => sum + row.words, 0),
    findings,
    counts: { blocker: count("blocker"), major: count("major"), minor: count("minor") },
    passed: count("blocker") + count("major") === 0,
    cannotJudge,
  };
}

const title = (part) => part[0].toUpperCase() + part.slice(1);
export const storylineTable = (result) => csvTable([["Part", "Text", "Sentences", "Words", "Limit", "Findings"], ...result.parts.map((row) => [title(row.part), row.text, row.sentences, row.words, row.limit, result.findings.filter((finding) => finding.part === row.part).map((finding) => `${finding.level}: ${finding.message}`).join(" ")]), ...result.findings.filter((finding) => !parts.includes(finding.part)).map((finding) => [title(finding.part), "", "", "", "", `${finding.level}: ${finding.message}`])]);

runCli(import.meta.url, "node scripts/scqa-storyline.mjs <draft.md> [--out <storyline.csv>]", (text, out) => {
  const result = check(parse(text));
  if (out) {
    writeFileSync(out, storylineTable(result));
    result.file = out;
  }
  return result;
});
