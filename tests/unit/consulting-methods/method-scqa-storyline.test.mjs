import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, loadScript, runShipped, workedExample } from "./helpers/methods.mjs";

const scqa = await loadScript("scqa-storyline", "scqa-storyline.mjs");
const example = workedExample("scqa-storyline");
const [draft, good] = [...example.matchAll(/```text\n([\s\S]*?)```/g)].map((match) => match[1].trim());
const audit = (text) => scqa.check(scqa.parse(text));
const has = (result, level, part, message) => result.findings.some((f) => f.level === level && f.part === part && message.test(f.message));
const base = {
  situation: "We run 12 clinics in the north of England.",
  complication: "Since January 2027, waiting time for a first visit has risen from 9 days to 21 days.",
  question: "How do we bring waiting time back under 10 days by September 2027?",
  answer: "Open the six largest clinics on Saturdays from May 2027, which brings waiting time to 9 days.",
};
const text = (parts) => Object.entries(parts).map(([part, value]) => `${part[0].toUpperCase()}${part.slice(1)}: ${value}`).join("\n");
const withPart = (part, value) => audit(text({ ...base, [part]: value }));

test("the SCQA check passes the opening of its worked example and fails the first draft", () => {
  const result = audit(good);
  assert.deepEqual([result.sentences, result.words, result.findings.length, result.passed], [6, 98, 0, true]);
  assert.deepEqual(result.parts.map((row) => [row.part, row.sentences, row.words]), [["situation", 1, 14], ["complication", 2, 35], ["question", 1, 12], ["answer", 2, 37]]);
  // By another route: count the words of the draft without its four labels.
  assert.equal(good.split(/\s+/).length - 4, result.words);
  assert.equal(result.cannotJudge.length, 3);

  const first = audit(draft);
  assert.equal(first.passed, false);
  assert.deepEqual(first.counts, { blocker: 0, major: 3, minor: 1 });
  assert.ok(has(first, "major", "situation", /could dispute: "serious", "problem", "must"/));
  assert.ok(has(first, "minor", "complication", /states no change/));
  assert.ok(has(first, "major", "answer", /describes the work, not the answer: "We have analysed"/));
  assert.ok(has(first, "major", "answer", /shares no words with the question/));
  // The script cannot see that the draft's question does not follow, and the example says so.
  assert.ok(!first.findings.some((finding) => finding.part === "question"));
});

test("each SCQA check fires on a draft made to trigger it, and not on a sound one", () => {
  assert.equal(audit(text(base)).findings.length, 0, JSON.stringify(audit(text(base)).findings));
  for (const part of ["situation", "complication", "question", "answer"]) {
    const { [part]: dropped, ...rest } = base;
    const missing = audit(text(rest));
    assert.ok(has(missing, "blocker", part, new RegExp(`The ${part} is missing`)), part);
    assert.equal(missing.passed, false);
  }
  assert.ok(has(withPart("answer", ""), "blocker", "answer", /is missing/));
  assert.ok(has(audit(`${text(base)}\nAnswer: Open on Saturdays to cut waiting time.`), "blocker", "answer", /given 2 times/));
  const direct = audit(text({ answer: base.answer, situation: base.situation, complication: base.complication, question: base.question }));
  assert.ok(has(direct, "major", "order", /order answer, situation, complication, question/));

  for (const word of ["should", "must", "problem", "too", "poor", "failing"]) assert.ok(has(withPart("situation", `Our 12 clinics ${word} see patients sooner.`), "major", "situation", new RegExp(`"${word}"`)), word);
  assert.ok(has(withPart("situation", "Do we run 12 clinics in the north?"), "major", "situation", /is a question/));
  assert.ok(has(withPart("complication", "Patients wait a long time for a first visit."), "minor", "complication", /states no change/));
  assert.ok(has(withPart("complication", "We run clinics in the north of England."), "major", "complication", /repeats the situation/));
  assert.ok(has(withPart("question", "What to do about waiting time"), "major", "question", /does not end with a question mark/));
  assert.ok(has(withPart("question", "How do we cut waiting time? Who pays for it?"), "major", "question", /holds 2 questions/));
  assert.ok(has(withPart("question", "Which supplier is cheapest?"), "major", "question", /shares no words with the complication/));
  assert.ok(has(withPart("answer", "Should we open on Saturdays to cut waiting time?"), "major", "answer", /is a question/));
  for (const dodge of ["We reviewed waiting time and identified four options.", "This paper sets out how to cut waiting time.", "It depends on the waiting time in each clinic.", "Waiting time needs further analysis."]) assert.ok(has(withPart("answer", dodge), "major", "answer", /describes the work/), dodge);
  assert.ok(has(withPart("answer", "Hire two locum doctors."), "major", "answer", /shares no words with the question/));

  const long = withPart("situation", "We run 12 clinics in the north of England. Each clinic has four doctors. Each doctor sees 20 patients a day. They open five days a week.");
  assert.ok(has(long, "minor", "situation", /has 4 sentences and 27 words\. The limit is 2 sentences and 40 words/));
  assert.ok(has(long, "major", "length", /opening is 7 sentences/));
  assert.ok(has(withPart("question", `How do we bring waiting time ${"for a first visit to a clinic ".repeat(4)}back under 10 days?`), "minor", "question", /The limit is 1 sentence and 30 words/));
  // A decimal point does not end a sentence, and a part can run over two lines.
  const wrapped = audit(text(base).replace("which brings", "at 1.5 million GBP,\nwhich brings"));
  assert.deepEqual([wrapped.findings.length, wrapped.parts[3].sentences], [0, 1]);
  assert.match(wrapped.parts[3].text, /GBP, which brings waiting time to 9 days\.$/);
});

test("the SCQA check refuses a draft with no labels, and reads labels in bold or in a list", () => {
  assert.throws(() => scqa.parse("We run 12 clinics. Waiting time has risen."), /no labelled parts/);
  assert.deepEqual(scqa.parse("- **Situation:** We run 12 clinics.\n## Complication - Waiting time has risen.").parts.map((part) => part.part), ["situation", "complication"]);
});

test("the SCQA script runs from the command line and writes the table", () => {
  const run = runShipped("scqa-storyline", "scqa-storyline.mjs", { "draft.md": good }, ["draft.md", "--out", "storyline.csv"]);
  const again = runShipped("scqa-storyline", "scqa-storyline.mjs", { "draft.md": good }, ["draft.md", "--out", "storyline.csv"]);
  const weak = runShipped("scqa-storyline", "scqa-storyline.mjs", { "draft.md": draft }, ["draft.md", "--out", "storyline.csv"]);
  const plain = runShipped("scqa-storyline", "scqa-storyline.mjs", { "draft.md": good }, ["draft.md"]);
  const none = runShipped("scqa-storyline", "scqa-storyline.mjs", {}, []);
  const broken = runShipped("scqa-storyline", "scqa-storyline.mjs", { "draft.md": "An opening with no labels." }, ["draft.md"]);
  try {
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.json().passed, true);
    const rows = run.read("storyline.csv").toString().trim().split("\n");
    assert.ok(run.read("storyline.csv").equals(again.read("storyline.csv")), "the same bytes on two runs");
    assert.equal(rows.length, 5);
    assert.equal(rows[0], '"Part","Text","Sentences","Words","Limit","Findings"');
    assert.equal(rows[3], '"Question","How do we bring the backlog under 4 weeks before April 2027?","1","12","1 sentence, 30 words",""');
    assert.equal(weak.status, 0, "a weak opening is a result, not an error");
    assert.equal(weak.json().passed, false);
    assert.match(weak.read("storyline.csv").toString(), /"Answer","We have analysed three options and will present the findings\.","1","10","2 sentences, 45 words","major: The answer describes the work/);
    assert.equal(plain.json().file, undefined);
    assert.equal(none.status, 1);
    assert.match(none.stderr, /Give the input file/);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /no labelled parts/);
  } finally {
    for (const item of [run, again, weak, plain, none, broken]) cleanUp(item);
  }
  // A finding on the order or the length gets its own row.
  assert.match(scqa.storylineTable(audit(text({ answer: base.answer, situation: base.situation, complication: base.complication, question: base.question }))), /\n"Order","","","","","major: The parts are in the order/);
});

test("the SCQA worked example quotes what the script returns", () => {
  assert.match(example, /4 findings on this draft and does not pass it: 3 major and 1 minor/);
  assert.match(example, /no findings: 6 sentences and 98 words/);
  assert.match(example, /shares the word "repairs" with the complication/);
});
