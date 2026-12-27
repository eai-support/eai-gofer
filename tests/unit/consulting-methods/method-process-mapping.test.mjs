import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, formulas, loadScript, runShipped, unzip, workedExample } from "./helpers/methods.mjs";

const mapping = await loadScript("process-mapping", "process-mapping.mjs");

const step = (id, name, actor, type, next, touch, wait, more = {}) => ({ id, name, ...(actor ? { actor } : {}), type, ...more, ...(next.length ? { next } : {}), ...(touch === null ? {} : { touch }), ...(wait === null ? {} : { wait }) });
// The worked example, done correctly.
const refund = {
  title: "Refund for a returned item", timeUnit: "minutes",
  steps: [
    step("1", "Receive the returned parcel", "Returns clerk", "task", ["2"], 3, 1440, { start: true }),
    step("2", "Inspect the item", "Returns clerk", "task", ["3"], 6, 2880),
    step("3", "Is the item fit for resale?", "Returns clerk", "decision", [{ to: "4", label: "Yes" }, { to: "5", label: "No" }], 1, 0),
    step("4", "Record the return in the order system", "Returns clerk", "task", ["6"], 4, 0),
    step("5", "Write to the customer with the reason for refusal", "Customer service agent", "task", [], 10, 1440, { end: true }),
    step("6", "Is the refund above 100 GBP?", "Customer service agent", "decision", [{ to: "7", label: "Yes" }, { to: "8", label: "No" }], 2, 2880),
    step("7", "Does the team leader approve the refund?", "Customer service team leader", "decision", [{ to: "8", label: "Yes" }, { to: "4", label: "No, the record is incomplete" }], 3, 4320),
    step("8", "Pay the refund to the customer's card", "Payments clerk", "task", [], 4, 2880, { end: true }),
  ],
};
// The worked example's first draft.
const draft = {
  title: "Refund for a returned item", timeUnit: "minutes",
  steps: [
    step("1", "Parcel received", "Warehouse", "task", ["2"], 3, null, { start: true }),
    step("2", "Inspection", null, "task", ["3"], 6, null),
    step("3", "Return recorded in the order system", "Warehouse", "task", ["4", "5"], 4, null),
    step("4", "Refund approved?", "Customer service", "decision", [{ to: "6", label: "Yes" }], 3, null),
    step("5", "Customer told that the refund is refused", "Customer service", "task", [], 10, null),
    step("6", "Refund paid", "Finance", "task", [], 4, null, { end: true }),
    step("7", "Return details queried", "Customer service", "task", ["8"], 5, null),
    step("8", "Return record corrected", "Warehouse", "task", ["7"], 4, null),
  ],
};
// A small map with no finding: three steps, one role.
const clean = { steps: [step("a", "Open the request", "Clerk", "task", ["b"], null, null, { start: true }), step("b", "Check the request", "Clerk", "task", ["c"], null, null), step("c", "File the request", "Clerk", "task", [], null, null, { end: true })] };
const levels = (result) => ["blocker", "major", "minor"].map((level) => result.checks.filter((check) => check.level === level).length);
const has = (result, pattern, level) => result.checks.some((check) => (!level || check.level === level) && pattern.test(check.message));
const change = (base, id, changes) => ({ ...base, steps: base.steps.map((item) => (item.id === id ? { ...item, ...changes } : item)) });

test("the process map check passes the good map of its worked example, with the totals it states", () => {
  const result = mapping.compute(refund);
  assert.deepEqual([result.steps, result.links, result.handoffs, result.handoffShare, result.passed], [8, 9, 6, 0.6667, true]);
  assert.deepEqual(result.byType, { task: 5, decision: 3, handoff: 0, wait: 0 });
  assert.deepEqual(result.actors, [{ actor: "Returns clerk", steps: 4 }, { actor: "Customer service agent", steps: 2 }, { actor: "Customer service team leader", steps: 1 }, { actor: "Payments clerk", steps: 1 }]);
  assert.deepEqual([result.starts, result.ends], [["1"], ["5", "8"]]);
  assert.deepEqual(result.loops, [{ steps: ["4", "6", "7"], exit: true }]);
  assert.deepEqual(result.times, { unit: "minutes", stepsWithTimes: 8, touch: 33, wait: 15840, elapsed: 15873, touchShare: 0.0021, longestWait: { id: "7", name: "Does the team leader approve the refund?", wait: 4320, shareOfWait: 0.2727 } });
  assert.deepEqual(result.checks, [
    { level: "minor", message: "6 of 9 links pass the work to another actor (66.7%). Each hand-off adds a queue and a chance of error. Check which ones the process needs." },
    { level: "minor", message: "The map has a loop, and the time totals count each step once. Rework repeats steps, so the real elapsed time is longer. State the share of items that go round again." },
  ]);
  assert.deepEqual(result.table.map((row) => row.handoffTo), [[], [], ["Customer service agent"], ["Customer service agent"], [], ["Customer service team leader", "Payments clerk"], ["Payments clerk", "Returns clerk"], []]);
  // The totals by another route: straight from the input.
  const touch = refund.steps.reduce((sum, item) => sum + item.touch, 0);
  const wait = refund.steps.reduce((sum, item) => sum + item.wait, 0);
  assert.deepEqual([touch, wait, touch + wait], [33, 15840, 15873]);
  assert.equal(Math.round((touch / (touch + wait)) * 10000) / 10000, result.times.touchShare);
  assert.equal(Math.round((touch + wait) / 1440), 11, "about 11 days");
  // The hand-offs by another route: list each pair of step ids, then compare the two roles.
  const roleOf = Object.fromEntries(refund.steps.map((item) => [item.id, item.actor]));
  const pairs = refund.steps.flatMap((item) => (item.next ?? []).map((link) => [item.id, link.to ?? link]));
  assert.equal(pairs.filter(([from, to]) => roleOf[from] !== roleOf[to]).length, result.handoffs);
});

test("the process map check fails the first draft of its worked example", () => {
  const result = mapping.compute(draft);
  assert.equal(result.passed, false);
  assert.deepEqual(levels(result), [4, 4, 2]);
  assert.deepEqual(result.loops, [{ steps: ["7", "8"], exit: false }]);
  assert.deepEqual(result.times, { unit: "minutes", stepsWithTimes: 8, touch: 39, wait: 0, elapsed: 39, touchShare: 1, longestWait: null });
  for (const [level, expected] of [
    ["major", /Step "3 Return recorded in the order system" has 2 ways out and is not a decision\. The rule that picks the path is hidden/],
    ["major", /The decision "4 Refund approved\?" has 1 way out and 1 with a label/],
    ["blocker", /Step "5 Customer told that the refund is refused" has no way out and is not an end/],
    ["blocker", /Step "7 Return details queried" cannot be reached from a start/],
    ["blocker", /Step "8 Return record corrected" cannot be reached from a start/],
    ["blocker", /The loop through "7 Return details queried", "8 Return record corrected" has no exit/],
    ["major", /Step "2 Inspection" has no actor/],
    ["major", /No step has a wait time, so the elapsed time equals the touch time/],
    ["minor", /5 of 7 links pass the work to another actor \(71\.4%\)/],
    ["minor", /The map has a loop, and the time totals count each step once/],
  ]) assert.ok(has(result, expected, level), String(expected));
});

test("each process map check fires on an input made to trigger it, and not on a clean map", () => {
  assert.deepEqual(mapping.compute(clean).checks, []);
  assert.deepEqual([mapping.compute(clean).times, mapping.compute(clean).handoffShare, mapping.compute(clean).loops], [null, 0, []]);
  const good = mapping.compute(clean);
  const fires = (input, pattern, level) => {
    assert.ok(!has(good, pattern), `the clean map does not raise ${pattern}`);
    const result = mapping.compute(input);
    assert.ok(has(result, pattern, level), `${level} ${pattern} in ${JSON.stringify(result.checks)}`);
    assert.equal(result.passed, !result.checks.some((check) => check.level !== "minor"));
    return result;
  };
  fires(change(clean, "b", { next: ["c", "z"] }), /Step "b Check the request" leads to step "z", which is not in the list/, "blocker");
  fires(change(clean, "a", { start: false }), /No step is marked as a start/, "blocker");
  fires(change(clean, "c", { end: false }), /No step is marked as an end/, "blocker");
  fires(change(clean, "c", { end: false }), /Step "c File the request" has no way out and is not an end/, "blocker");
  fires(change(clean, "c", { next: ["a"] }), /Step "c File the request" is marked as an end and leads on to another step/, "major");
  fires({ steps: [...clean.steps, step("d", "Archive the file", "Clerk", "task", ["c"], null, null)] }, /No step leads to "d Archive the file" and it is not a start/, "blocker");
  // An island: two steps that lead only to each other.
  const island = fires({ steps: [...clean.steps, step("d", "Query the file", "Clerk", "task", ["e"], null, null), step("e", "Answer the query", "Clerk", "task", ["d"], null, null)] }, /The loop through "d Query the file", "e Answer the query" has no exit/, "blocker");
  assert.ok(has(island, /Step "d Query the file" cannot be reached from a start/, "blocker"));
  // A loop on the main flow that no outcome leaves.
  const trap = { steps: [step("a", "Open the request", "Clerk", "task", ["b"], null, null, { start: true }), step("b", "Check the request", "Clerk", "task", ["c"], null, null), step("c", "Correct the request", "Clerk", "task", ["b"], null, null), step("d", "File the request", "Clerk", "task", [], null, null, { start: true, end: true })] };
  assert.deepEqual(fires(trap, /The loop through "b Check the request", "c Correct the request" has no exit/, "blocker").loops, [{ steps: ["b", "c"], exit: false }]);
  // A loop with an exit is counted, and is not a finding when no times are given. A step can loop to itself.
  const rework = change(change(clean, "b", { name: "Is the request complete?", type: "decision", next: [{ to: "c", label: "Yes" }, { to: "a", label: "No" }] }), "x", {});
  assert.deepEqual([mapping.compute(rework).loops, mapping.compute(rework).checks], [[{ steps: ["a", "b"], exit: true }], []]);
  const retry = change(clean, "b", { name: "Is the request complete?", type: "decision", next: [{ to: "c", label: "Yes" }, { to: "b", label: "No, ask again" }] });
  assert.deepEqual([mapping.compute(retry).loops, mapping.compute(retry).checks], [[{ steps: ["b"], exit: true }], []]);
  // Decisions.
  fires(change(clean, "b", { type: "decision" }), /The decision "b Check the request" has 1 way out and 0 with a label/, "major");
  fires(change(rework, "b", { next: [{ to: "c", label: "Yes" }, "a"] }), /The decision "b Is the request complete\?" has 2 ways out and 1 with a label/, "major");
  fires(change(rework, "b", { type: "task" }), /Step "b Is the request complete\?" has 2 ways out and is not a decision/, "major");
  // Actors and hand-offs.
  fires(change(change(clean, "a", { actor: " " }), "c", { actor: undefined }), /Steps "a Open the request", "c File the request" have no actor/, "major");
  const lanes = change(change(clean, "b", { actor: "Supervisor" }), "c", { actor: "Archivist" });
  assert.deepEqual([fires(lanes, /2 of 2 links pass the work to another actor \(100%\)/, "minor").handoffs, mapping.compute(lanes).passed], [2, true]);
  assert.deepEqual(mapping.compute(change(clean, "b", { actor: "Supervisor" })).checks.map((check) => check.level), ["minor"], "2 of 2");
  assert.deepEqual(mapping.compute({ ...lanes, maxHandoffShare: 1 }).checks, []);
  const four = { steps: [...clean.steps.slice(0, 2), step("c", "File the request", "Clerk", "task", ["d"], null, null), step("d", "Send the receipt", "Agent", "task", [], null, null, { end: true })] };
  assert.deepEqual([mapping.compute(four).handoffs, mapping.compute(four).handoffShare, mapping.compute(four).checks.length], [1, 0.3333, 0]);
  fires(change(clean, "b", { type: "handoff" }), /Step "b Check the request" is a hand-off, but the next step has the same actor/, "minor");
  assert.deepEqual(mapping.compute({ ...change(change(clean, "b", { type: "handoff" }), "c", { actor: "Archivist" }), maxHandoffShare: 1 }).checks, []);
  // Times.
  const timed = { ...clean, steps: clean.steps.map((item, index) => ({ ...item, touch: 5, wait: index * 30 })) };
  assert.deepEqual(mapping.compute(timed).checks, []);
  assert.deepEqual(mapping.compute(timed).times, { unit: null, stepsWithTimes: 3, touch: 15, wait: 90, elapsed: 105, touchShare: 0.1429, longestWait: { id: "c", name: "File the request", wait: 60, shareOfWait: 0.6667 } });
  fires(change(timed, "b", { touch: undefined, wait: null }), /2 of 3 steps have times\. Step "b Check the request" has none, so the totals are too low/, "major");
  assert.deepEqual(mapping.compute(change(timed, "b", { touch: 0, wait: undefined })).checks, [], "a step with one of the two times is timed");
  const noWait = { steps: [...four.steps.map((item) => ({ ...item, touch: 2 }))], maxHandoffShare: 1 };
  fires(noWait, /No step has a wait time, so the elapsed time equals the touch time/, "major");
  assert.deepEqual(mapping.compute(change(noWait, "d", { wait: 1 })).checks, []);
  fires({ ...rework, steps: rework.steps.map((item) => ({ ...item, touch: 1, wait: 1 })) }, /The map has a loop, and the time totals count each step once/, "minor");
});

test("the process map script refuses input it cannot read", () => {
  const refuses = (input, pattern) => assert.throws(() => mapping.compute(input), (error) => error instanceof Error && pattern.test(error.message), String(pattern));
  refuses([], /must be a JSON object with a "steps" list/);
  refuses({ steps: [] }, /Give "steps"/);
  refuses({ steps: [{ name: "Open" }] }, /Step 1 has no id/);
  refuses({ steps: [{ id: 1 }] }, /Step 1 has no name/);
  refuses({ steps: [clean.steps[0], { ...clean.steps[1], id: "a" }] }, /Two steps have the id "a"/);
  refuses(change(clean, "b", { type: "approval" }), /Step b has the type "approval"\. Use "task", "decision", "handoff" or "wait"/);
  refuses(change(clean, "b", { touch: "5 min" }), /Step b has the touch time "5 min"\. Give a number of 0 or more/);
  refuses(change(clean, "b", { wait: -1 }), /Step b has the wait time "-1"/);
  refuses(change(clean, "b", { next: "c" }), /Step b: "next" must be a list/);
  refuses(change(clean, "b", { next: [{ label: "Yes" }] }), /Step b has a link with no step to go to/);
  refuses({ ...clean, maxHandoffShare: 0 }, /maxHandoffShare must be a fraction/);
  // Ids can be numbers, and the type can be left out.
  assert.deepEqual(mapping.compute({ steps: [{ id: 1, name: "Open", actor: "Clerk", start: true, next: [2] }, { id: 2, name: "Close", actor: "Clerk", end: true }] }).table.map((row) => [row.id, row.type, row.next]), [["1", "task", [{ to: "2", label: null }]], ["2", "task", []]]);
});

test("the process map diagram, step table and workbook carry the lanes, the links and formulas with the computed values", () => {
  const result = mapping.compute(refund);
  assert.equal(mapping.mermaid(result), `flowchart LR
  subgraph lane1["Returns clerk"]
    s1(["1 Receive the returned parcel"])
    s2["2 Inspect the item"]
    s3{"3 Is the item fit for resale?"}
    s4["4 Record the return in the order system"]
  end
  subgraph lane2["Customer service agent"]
    s5(["5 Write to the customer with the reason for refusal"])
    s6{"6 Is the refund above 100 GBP?"}
  end
  subgraph lane3["Customer service team leader"]
    s7{"7 Does the team leader approve the refund?"}
  end
  subgraph lane4["Payments clerk"]
    s8(["8 Pay the refund to the customer's card"])
  end
  s1 --> s2
  s2 --> s3
  s3 -->|"Yes"| s4
  s3 -->|"No"| s5
  s4 --> s6
  s6 -->|"Yes"| s7
  s6 -->|"No"| s8
  s7 -->|"Yes"| s8
  s7 -->|"No, the record is incomplete"| s4
`);
  const shapes = mapping.mermaid(mapping.compute({ steps: [step("1", 'Wait for the "weekly" batch', null, "wait", ["2"], null, null, { start: false }), step("2", "Send to finance", "Clerk", "handoff", [], null, null)] }));
  assert.match(shapes, /subgraph lane1\["Clerk"\]\n {4}s2\[\["2 Send to finance"\]\]\n {2}end\n {2}subgraph lane2\["No actor"\]\n {4}s1\[\/"1 Wait for the 'weekly' batch"\/\]\n {2}end\n {2}s1 --> s2\n$/);

  const table = mapping.stepTable(result).split("\n");
  assert.equal(table.length, 10);
  assert.equal(table[0], '"Step","Action","Role","Type","Next","Hand-off to","Touch time","Wait time","Error rate","Adds value (Y/N)","Pain point"');
  assert.equal(table[7], '"7","Does the team leader approve the refund?","Customer service team leader","decision","8 (Yes); 4 (No, the record is incomplete)","Payments clerk; Returns clerk","3","4320","","",""');
  assert.equal(table[8], '"8","Pay the refund to the customer\'s card","Payments clerk","task","","","4","2880","","",""');

  const buffer = mapping.toWorkbook(result);
  const files = unzip(buffer);
  assert.match(files["xl/workbook.xml"], /<sheet name="Summary" sheetId="1"[^>]*\/><sheet name="Steps" sheetId="2"[^>]*\/><sheet name="Links" sheetId="3"/);
  const cells = formulas(buffer);
  const at = (sheet, cell) => cells.find(([file, name]) => file === `xl/worksheets/sheet${sheet}.xml` && name === cell)?.slice(2);
  assert.deepEqual(at(1, "B3"), ["COUNTA(Steps!A2:A9)", 8]);
  assert.deepEqual(at(1, "B4"), ['COUNTIF(Steps!D2:D9,"decision")', 3]);
  assert.deepEqual(at(1, "B6"), ["COUNTA(Links!A2:A10)", 9]);
  assert.deepEqual(at(1, "B7"), ["SUM(Links!F2:F10)", 6]);
  assert.deepEqual(at(1, "B8"), ["B7/B6", 0.6667]);
  assert.deepEqual(at(1, "B12"), ["SUM(Steps!F2:F9)", 33]);
  assert.deepEqual(at(1, "B13"), ["SUM(Steps!G2:G9)", 15840]);
  assert.deepEqual(at(1, "B14"), ["B12+B13", 15873]);
  assert.deepEqual(at(1, "B15"), ["B12/B14", 0.0021]);
  assert.deepEqual(at(1, "B16"), ["MAX(Steps!G2:G9)", 4320]);
  assert.deepEqual(at(2, "H8"), ["F8+G8", 4323]);
  assert.deepEqual([at(3, "F4"), at(3, "F5")], [['IF(AND(D4<>"",E4<>"",D4<>E4),1,0)', 0], ['IF(AND(D5<>"",E5<>"",D5<>E5),1,0)', 1]]);
  assert.equal(cells.length, 10 + 8 + 9);
  assert.match(files["xl/worksheets/sheet1.xml"], /Time for one pass with no rework \(minutes\)/);
  assert.match(files["xl/worksheets/sheet1.xml"], /minor: 6 of 9 links pass the work to another actor/);
  assert.ok(buffer.equals(mapping.toWorkbook(mapping.compute(refund))), "two runs give the same bytes");
  // With no times, the workbook has the counts and no time totals. With no links, it has no formula over an empty sheet.
  const untimed = mapping.toWorkbook(mapping.compute(clean));
  assert.equal(formulas(untimed).length, 5 + 2);
  assert.doesNotMatch(unzip(untimed)["xl/worksheets/sheet1.xml"], /Time for one pass/);
  assert.match(unzip(untimed)["xl/worksheets/sheet1.xml"], /No check raised a finding\./);
  assert.deepEqual(formulas(mapping.toWorkbook(mapping.compute({ steps: [{ id: "1", name: "Open", start: true, end: true }] }))).map(([, , formula]) => formula), ["COUNTA(Steps!A2:A2)", 'COUNTIF(Steps!D2:D2,"decision")']);
  assert.match(unzip(mapping.toWorkbook(mapping.compute(draft)))["xl/worksheets/sheet1.xml"], /blocker: Step &quot;5 Customer told that the refund is refused&quot; has no way out/);
});

test("the process map script runs from the command line and writes the workbook, the diagram and the step table", () => {
  const plain = runShipped("process-mapping", "process-mapping.mjs", { "process.json": refund }, ["process.json"]);
  const withFile = runShipped("process-mapping", "process-mapping.mjs", { "process.json": refund }, ["process.json", "--out", "process.xlsx"]);
  const weak = runShipped("process-mapping", "process-mapping.mjs", { "process.json": draft }, ["process.json"]);
  const broken = runShipped("process-mapping", "process-mapping.mjs", { "process.json": "{" }, ["process.json"]);
  const unnamed = runShipped("process-mapping", "process-mapping.mjs", { "process.json": { steps: [{}] } }, ["process.json"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().passed, true);
    assert.equal(plain.json().workbook, undefined);
    assert.equal(withFile.status, 0, withFile.stderr);
    assert.deepEqual([withFile.json().times.touch, withFile.json().times.wait, withFile.json().times.elapsed], [33, 15840, 15873]);
    assert.ok(withFile.read("process.xlsx").equals(mapping.toWorkbook(mapping.compute(refund))), "the file is the workbook of the same input");
    assert.equal(withFile.read("process.mmd").toString(), mapping.mermaid(mapping.compute(refund)));
    assert.equal(withFile.read("process.csv").toString(), mapping.stepTable(mapping.compute(refund)));
    assert.equal(weak.status, 0, "a weak map is a result, not an error");
    assert.equal(weak.json().passed, false);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(unnamed.status, 1);
    assert.match(unnamed.stderr, /Step 1 has no id/);
  } finally {
    for (const run of [plain, withFile, weak, broken, unnamed]) cleanUp(run);
  }
});

test("the process map worked example shows the input the tests use and quotes what the script returns", () => {
  const example = workedExample("process-mapping");
  assert.deepEqual(JSON.parse(example.match(/```json\n([\s\S]+?)\n```/)[1]), refund);
  const [wrong, right] = example.split("## The same map done correctly");
  const kind = (item) => `${item.type}${item.start ? ", start" : ""}${item.end ? ", end" : ""}`;
  const next = (item) => (item.next ?? []).map((link) => (link.label ? `${link.to} (${link.label})` : link)).join(", ");
  for (const item of draft.steps) assert.ok(wrong.includes(`| ${item.id} | ${item.name} | ${item.actor ?? ""} | ${kind(item)} | ${next(item)} | ${item.touch} |`.replace(/ {2,}/g, " ")), item.name);
  for (const figure of ["The process takes 39 minutes of work", "the elapsed time equals 39 minutes", "10 findings on this draft and does not pass it: 4 blocker, 4 major and 2 minor"]) assert.ok(wrong.includes(figure), figure);
  const result = mapping.compute(refund);
  const number = (value) => value.toLocaleString("en-GB");
  for (const row of result.table) assert.ok(right.includes(`| ${row.id} | ${row.name} | ${row.actor} | ${kind(row)} | ${row.next.map((link) => (link.label ? `${link.to} (${link.label})` : link.to)).join("; ")} | ${row.handoffTo.join("; ")} | ${row.touch} | ${number(row.wait)} |`.replace(/ {2,}/g, " ")), row.name);
  for (const figure of ["6 of 9 links pass the work to another role (66.7%)", "a loop, through steps 4, 6 and 7", "| Touch time | 33 |", "| Wait time | 15,840 |", "| Elapsed time | 15,873 |", "| Touch time as a share of elapsed time | 0.21% |", "15,873 minutes, about 11 days", "The work is 33 minutes", "The longest wait is 4,320 minutes (3 days) before step 7", "That is 27.27% of all waiting", "The waits before steps 2, 6 and 8 are 2,880 minutes (2 days) each"]) assert.ok(right.includes(figure), figure);
  assert.deepEqual(refund.steps.filter((item) => item.wait === 2880).map((item) => item.id), ["2", "6", "8"]);
});
