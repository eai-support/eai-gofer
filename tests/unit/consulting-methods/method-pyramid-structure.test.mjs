import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, loadScript, runShipped, workedExample } from "./helpers/methods.mjs";

const pyramid = await loadScript("pyramid-structure", "pyramid-structure.mjs");
const example = workedExample("pyramid-structure");
const [draft, good] = [...example.matchAll(/```text\n([\s\S]*?)```/g)].map((match) => match[1].trim());
const audit = (text) => pyramid.check(pyramid.parse(text));
const has = (result, level, point, message) => result.findings.some((f) => f.level === level && f.point === point && message.test(f.message));
// A sound pyramid of three reasons, to change one part at a time.
const base = ["Governing thought: Close the Hull depot by June 2027, because it loses money and Leeds can serve its customers.", "1 The Hull depot lost 400,000 GBP in 2026.", "1.1 Revenue was 2.1 million GBP.", "1.2 Cost was 2.5 million GBP.", "2 The Leeds depot can serve every Hull customer within one day.", "2.1 Leeds is 60 miles from Hull.", "2.2 Leeds runs at 70% of its capacity.", "3 Customers accept delivery from Leeds.", "3.1 In a survey, 9 of 10 customers said one day is enough.", "3.2 The 2026 trial lost 2 of 80 customers."];
const withLine = (index, text) => audit(base.map((line, at) => (at === index ? text : line)).join("\n"));

test("the pyramid check passes the pyramid of its worked example and fails the first draft", () => {
  const result = audit(good);
  assert.deepEqual([result.keyLines, result.supportPoints, result.keyLineKind, result.findings.length, result.passed], [4, 9, "reasons", 0, true]);
  // By another route: count the numbered lines of the outline.
  const numbers = good.split("\n").slice(1).map((line) => line.split(" ")[0]);
  assert.deepEqual([numbers.filter((id) => !id.includes(".")).length, numbers.filter((id) => id.includes(".")).length], [result.keyLines, result.supportPoints]);
  assert.equal(result.cannotJudge.length, 4);
  assert.match(result.cannotJudge[0], /prove the governing thought/);

  const first = audit(draft);
  assert.equal(first.passed, false);
  assert.deepEqual(first.counts, { blocker: 1, major: 9, minor: 3 });
  assert.equal(first.keyLineKind, "mixed");
  assert.ok(has(first, "blocker", "top", /is a topic, not an answer/));
  assert.ok(has(first, "major", "top", /There are 6 key lines/));
  for (const [point, label] of [["1", "Background"], ["5", "Risks"], ["6", "Next steps"]]) assert.ok(has(first, "major", point, new RegExp(`"${label}" is a label`)));
  assert.ok(has(first, "major", "top", /mix steps and reasons: 3 reads as a step/));
  for (const point of ["3", "4", "5", "6"]) assert.ok(has(first, "major", point, /no support under it/));
  for (const point of ["1", "2"]) assert.ok(has(first, "minor", point, /one support point/));
  assert.ok(has(first, "minor", "1", /holds a figure/));
  assert.ok(!has(first, "major", "4", /is a label/), "a short full sentence is not a label");
});

test("each pyramid check fires on a pyramid made to trigger it, and not on a sound one", () => {
  assert.equal(audit(base.join("\n")).findings.length, 0, JSON.stringify(audit(base.join("\n")).findings));
  assert.ok(has(withLine(0, "Governing thought: Should we close the Hull depot by June 2027?"), "blocker", "top", /is a question/));
  for (const topic of ["Options for the Hull depot and the northern network", "The Hull depot", "Recommendations on the future of the depot network in the north"]) assert.ok(has(withLine(0, `Governing thought: ${topic}`), "blocker", "top", /is a topic/), topic);
  assert.ok(has(withLine(0, "Governing thought: Close the Hull depot by June 2027. It lost 0.4 million GBP in 2026 and Leeds can serve its customers."), "major", "top", /is 2 sentences/));
  // A decimal point does not end a sentence.
  assert.ok(!has(withLine(0, "Governing thought: Close the Hull depot by June 2027, because it lost 0.4 million GBP in 2026."), "major", "top", /sentences/));

  assert.ok(has(audit(base.slice(0, 4).join("\n")), "major", "top", /There is 1 key line/));
  const two = audit(base.slice(0, 7).join("\n"));
  assert.equal(two.findings.length, 0, "two key lines are enough");
  const six = audit([...base, "4 Staff can move to Leeds.", "4.1 Leeds has 12 open posts.", "4.2 Hull has 11 staff.", "5 The lease ends in June 2027.", "5.1 The break fee after June is 90,000 GBP.", "5.2 The landlord has a new tenant from July 2027.", "6 The site sells for 1.2 million GBP.", "6.1 Two agents valued it at 1.2 million GBP.", "6.2 A buyer offered 1.1 million GBP in 2026."].join("\n"));
  assert.ok(has(six, "major", "top", /There are 6 key lines/));

  assert.ok(has(withLine(1, "1 Financial performance"), "major", "1", /is a label or a question/));
  assert.ok(has(withLine(1, "1 Does the Hull depot lose money each year?"), "major", "1", /is a label or a question/));
  assert.ok(has(withLine(1, "1 Close the Hull depot by June 2027, because it loses money."), "major", "1", /repeats the governing thought/));
  assert.ok(has(withLine(4, "2 The Hull depot lost 400,000 GBP in the year 2026."), "major", "1 and 2", /nearly the same words/));

  const steps = withLine(7, "3 Move the Hull customers to Leeds in May 2027.");
  assert.ok(has(steps, "major", "top", /mix steps and reasons: 3 reads as a step/));
  assert.equal(steps.keyLineKind, "mixed");
  assert.ok(has(withLine(8, "3.1 First, write to every customer about the 1 day promise."), "major", "3", /points under 3 mix steps and reasons: 3\.1 reads as a step/));
  const allSteps = audit(["Governing thought: We can close the Hull depot in three steps by June 2027.", "1 Move the 80 Hull customers to Leeds routes in March 2027.", "1.1 Leeds has 6 spare routes.", "1.2 Each route takes 15 customers.", "2 Transfer the 11 Hull staff in April 2027.", "2.1 Leeds has 12 open posts.", "2.2 Nine of 11 staff said yes in the survey.", "3 Sell the site by June 2027.", "3.1 Two agents valued it at 1.2 million GBP.", "3.2 A buyer offered 1.1 million GBP in 2026."].join("\n"));
  assert.deepEqual([allSteps.keyLineKind, allSteps.findings.length], ["steps", 0]);

  assert.ok(has(audit(base.filter((line) => !line.startsWith("3.")).join("\n")), "major", "3", /no support under it/));
  assert.ok(has(audit(base.filter((line) => !line.startsWith("3.2")).join("\n")), "minor", "3", /one support point/));
  assert.ok(has(audit([...base, "3.3 Hull customers order 4 times a month.", "3.4 Leeds delivers 6 days a week.", "3.5 The trial ran for 12 weeks."].join("\n")), "minor", "3", /5 support points/));
  assert.ok(has(audit(base.map((line) => (line.startsWith("2.1") ? "2.1 Leeds is near Hull." : line.startsWith("2.2") ? "2.2 Leeds has spare capacity." : line)).join("\n")), "minor", "2", /holds a figure/));
  assert.ok(has(audit([...base, "3.2 The trial went well with 80 customers.", "4.1.1 A loose point with 1 figure."].join("\n")), "blocker", "3.2", /used twice/));
  assert.ok(has(audit([...base, "4.1.1 A loose point with 1 figure."].join("\n")), "blocker", "4.1.1", /4\.1, is missing/));
});

test("the pyramid check refuses an outline it cannot read", () => {
  assert.throws(() => pyramid.parse("1 Leeds handles a claim for 18% less."), /first line that starts with "Governing thought:"/);
  assert.throws(() => pyramid.parse("Governing thought: Move claims to Leeds.\nLeeds is cheaper."), /no numbered key lines/);
});

test("the pyramid script runs from the command line and writes the diagram", () => {
  const run = runShipped("pyramid-structure", "pyramid-structure.mjs", { "pyramid.md": good }, ["pyramid.md", "--out", "pyramid.mmd"]);
  const again = runShipped("pyramid-structure", "pyramid-structure.mjs", { "pyramid.md": good }, ["pyramid.md", "--out", "pyramid.mmd"]);
  const weak = runShipped("pyramid-structure", "pyramid-structure.mjs", { "pyramid.md": draft }, ["pyramid.md"]);
  const none = runShipped("pyramid-structure", "pyramid-structure.mjs", {}, []);
  const broken = runShipped("pyramid-structure", "pyramid-structure.mjs", { "pyramid.md": "Background\nRisks" }, ["pyramid.md"]);
  try {
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.json().passed, true);
    assert.equal(run.json().ordered, undefined);
    const diagram = run.read("pyramid.mmd").toString();
    assert.equal(diagram, pyramid.mermaid(audit(good)));
    assert.ok(run.read("pyramid.mmd").equals(again.read("pyramid.mmd")), "the same bytes on two runs");
    assert.match(diagram, /^flowchart TD\n {2}top\["Move all motor claims handling to the Leeds centre by March 2027, because it cuts the cost of a claim by 18% and holds service levels\."\]\n/);
    assert.equal(diagram.split("\n").filter((line) => line.includes(" --> ")).length, 13, "one arrow for each point");
    assert.match(diagram, /\n {2}top --> p4\n {2}p4_1\["4\.1 The one-time cost is 550,000 GBP for redundancy, hiring and training\."\]\n {2}p4 --> p4_1\n/);
    assert.equal(weak.status, 0, "a weak pyramid is a result, not an error");
    assert.equal(weak.json().passed, false);
    assert.equal(weak.json().file, undefined);
    assert.equal(none.status, 1);
    assert.match(none.stderr, /Give the input file/);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /Governing thought:/);
  } finally {
    for (const item of [run, again, weak, none, broken]) cleanUp(item);
  }
});

test("the pyramid worked example quotes what the script returns, and its figures agree", () => {
  assert.match(example, /13 findings on this draft and does not pass it: 1 blocker, 9 major and 3 minor/);
  assert.match(example, /no findings: 4 key lines, all reasons, and 9 support points/);
  // The invented figures in the good pyramid agree with each other.
  assert.equal(Math.round((1 - 41 / 50) * 100), 18);
  assert.equal(52_000 * (50 - 41), 468_000);
  assert.equal(Math.round((550_000 / 468_000) * 12), 14);
  assert.equal(Math.round(52_000 / (88_000 / 85)), 50);
});
