import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const issueTree = await loadScript("issue-tree", "issue-tree.mjs");

const goodTree = `Key question: Why did software renewals fall 8% this year?
1 Did fewer customers want to renew?
1.1 Did customers get less value from the product?
1.1.1 Which segments lost active users in the six months before renewal?
1.1.2 Which features did lapsed customers stop using first?
1.2 Did a competitor offer a better deal?
1.2.1 Which competitors did lapsed customers move to?
1.2.2 How did their price compare at the renewal date?
2 Did customers who wanted to renew fail to complete it?
2.1 Did the renewal process lose them?
2.1.1 At which step of the renewal process did customers drop out?
2.1.2 How many renewals failed on payment?
2.2 Did our own terms push them out?
2.2.1 How did the renewal price change for lapsed customers?
2.2.2 Which contract terms changed this year?`;
const badTree = `Key question: Why did renewals fall
1 Pricing
2 Did the product get worse and did support get slower?
2.1 Did the product get worse for customers?
3 Did the product get worse for our customers this year?`;

test("the issue tree check passes the good tree and fails the bad tree of its worked example", () => {
  const good = issueTree.check(issueTree.parse(goodTree));
  assert.deepEqual([good.nodes, good.levels, good.leaves.length, good.findings.length, good.passed], [14, 3, 8, 0, true]);
  const bad = issueTree.check(issueTree.parse(badTree));
  assert.equal(bad.passed, false);
  assert.equal(bad.findings.length, 7);
  for (const expected of [/key question is not phrased/, /not phrased as a question/, /one branch/, /joins two ideas/, /2 levels deep/, /never split/]) {
    assert.ok(bad.findings.some((finding) => expected.test(finding.message)), String(expected));
  }
  assert.throws(() => issueTree.parse("1 Did usage fall?"), /Key question/);
  assert.match(issueTree.mermaid(good), /^flowchart LR\n {2}root\["Why did software renewals fall 8% this year\?"\]\n/);
  assert.equal(issueTree.leafTable(good).trim().split("\n").length, 9);
});

test("the issue tree check reports branches that overlap, a missing parent and a repeated number", () => {
  const result = issueTree.check(issueTree.parse(`Key question: Why did margin fall?
1 Did the price of our product fall?
1.1 Did list price fall?
1.2 Did discounts rise?
2 Did the price of our product fall this year?
2.1 Did volume fall?
2.2 Did mix change?
3.1.1 Did freight cost rise?
2.2 Did mix change again?`));
  assert.ok(result.findings.some((finding) => finding.node === "1 and 2" && /overlap/.test(finding.message)));
  assert.ok(result.findings.some((finding) => finding.level === "blocker" && /parent 3\.1 is missing/.test(finding.message)));
  assert.ok(result.findings.some((finding) => finding.level === "blocker" && /used twice/.test(finding.message)));
});

test("the issue tree script runs from the command line and writes its two files", () => {
  const run = runShipped("issue-tree", "issue-tree.mjs", { "tree.md": goodTree }, ["tree.md", "--out", "tree"]);
  const none = runShipped("issue-tree", "issue-tree.mjs", {}, []);
  try {
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.json().passed, true);
    assert.match(run.read("tree/tree.mmd").toString(), /^flowchart LR/);
    assert.equal(run.read("tree/leaves.csv").toString().trim().split("\n").length, 9);
    assert.equal(none.status, 1);
    assert.match(none.stderr, /Give the input file/);
  } finally {
    for (const item of [run, none]) cleanUp(item);
  }
});

test("the issue tree worked example holds the two trees the tests check", () => {
  const example = workedExample("issue-tree");
  assert.ok(example.includes(badTree.split("\n").slice(1).join("\n")));
  assert.ok(example.includes(goodTree));
  assert.match(example, /seven findings/);
  assert.match(example, /14 nodes, 3 levels, 8 leaves, no findings/);
});
