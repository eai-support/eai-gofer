import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, loadScript, runShipped, workedExample } from "./helpers/methods.mjs";

const model = await loadScript("operating-model", "operating-model.mjs");
const example = workedExample("operating-model");
// The worked example, done correctly: the input is the json block the example shows.
const national = JSON.parse(example.match(/```json\n([\s\S]+?)\n```/)[1]);
// The worked example's first draft.
const draft = {
  title: "National operating model",
  principles: ["Customer-centric", "One team", "Simple", "Agile", "Data-driven", "Efficient", "Empowered", "Scalable", "Digital first"],
  elements: [
    { element: "Structure", current: "Six state branches", target: "National functions with branches for sales and delivery", gap: "Move to national functions" },
    { element: "Processes", current: "Branch processes", target: "Standard national processes", gap: "Standardise the processes" },
    { element: "People", current: "410 staff", target: "395 staff with new national roles", gap: "New roles to fill", owner: "Head of people" },
    { element: "Technology", current: "One ERP system", target: "One ERP system" },
    { element: "Culture", current: "Branch first", target: "One team" },
  ],
  units: ["Commercial", "Supply chain", "Finance", "Branches"],
  capabilities: [{ name: "National account management", home: "Commercial" }, { name: "Pricing" }, { name: "Demand planning", home: "Planning team" }, { name: "Purchasing", home: "Supply chain" }, { name: "Warehousing and delivery", home: "Branches" }],
};
const seven = ["Structure", "Processes", "People", "Governance", "Technology and data", "Locations and sourcing", "Performance management"];
const levels = (result) => ["blocker", "major", "minor"].map((level) => result.checks.filter((check) => check.level === level).length);
const has = (result, pattern, level) => result.checks.some((check) => (!level || check.level === level) && pattern.test(check.message));
const change = (name, changes) => ({ ...national, elements: national.elements.map((element) => (element.element === name ? { ...element, ...changes } : element)) });

test("the operating model check passes the good model of its worked example", () => {
  const result = model.compute(national);
  assert.deepEqual([result.covered, result.outOfScope, result.gaps, result.gapsWithOwner, result.principles.length, result.checks.length, result.passed], [7, 0, 7, 7, 5, 0, true]);
  assert.deepEqual(result.elements.map((row) => row.element), seven);
  assert.deepEqual(result.elements.map((row) => [row.status, row.owner, row.principles.join(", ")]), [
    ["gap", "Chief operating officer", "P1, P2, P4"],
    ["gap", "Head of shared services", "P2, P4"],
    ["gap", "Head of people", "P1, P4"],
    ["gap", "Chief executive", "P3"],
    ["gap", "Chief information officer", "P1, P2"],
    ["gap", "Chief financial officer", "P4"],
    ["gap", "Chief financial officer", "P5"],
  ]);
  assert.deepEqual(result.principles.map((principle) => [principle.id, principle.usedBy.length]), [["P1", 3], ["P2", 3], ["P3", 1], ["P4", 4], ["P5", 1]]);
  assert.deepEqual(result.forums.map((forum) => [forum.name, forum.cadence, forum.decisions]), [
    ["Executive committee", "Monthly", ["Open or close a branch"]],
    ["Commercial forum", "Fortnightly", ["Change the national price list", "Approve a price exception above 5%"]],
    ["Supply forum", "Weekly", ["Set stock levels by branch", "Add or drop a supplier"]],
  ]);
  // By another route, straight from the input: every element named, every capability in a listed unit, every decision in a listed forum.
  assert.deepEqual(national.elements.map((element) => element.element), seven);
  assert.ok(national.elements.every((element) => element.current !== element.target && element.gap && element.owner && element.principles.every((id) => national.principles.some((principle) => principle.id === id))));
  assert.ok(national.principles.every((principle) => principle.rulesOut) && national.principles.length <= 7);
  assert.ok(national.capabilities.every((capability) => national.units.includes(capability.home)));
  assert.ok(national.decisions.every((decision) => national.forums.some((forum) => forum.name === decision.forum)));
  assert.equal(result.principles.reduce((sum, principle) => sum + principle.usedBy.length, 0), national.elements.reduce((sum, element) => sum + element.principles.length, 0));
});

test("the operating model check fails the first draft of its worked example", () => {
  const result = model.compute(draft);
  assert.equal(result.passed, false);
  assert.equal(result.checks.length, 22);
  assert.deepEqual(levels(result), [1, 20, 1]);
  assert.deepEqual([result.covered, result.gaps, result.gapsWithOwner, result.principles.length], [4, 3, 1, 9]);
  assert.deepEqual(result.elements.map((row) => row.status), ["gap", "gap", "gap", "missing", "no change", "missing", "missing"]);
  for (const [level, expected] of [
    ["blocker", /The model has no entry for "Governance", "Locations and sourcing", "Performance management"\. An operating model covers all seven elements\. Describe each/],
    ["major", /"Culture" is not one of the seven elements/],
    ["major", /The gap in "Structure" has no owner/],
    ["major", /The gap in "Processes" has no owner/],
    ["major", /The target for "People" names no design principle/],
    ["major", /The target for "Technology and data" is the same as the current state/],
    ["major", /The model has 9 design principles, and the limit is 7/],
    ["major", /Principle P1, "Customer-centric", does not say what it rules out/],
    ["major", /Principle P9, "Digital first", does not say what it rules out/],
    ["major", /The capability "Pricing" has no home in the structure/],
    ["major", /The capability "Demand planning" has the home "Planning team", which is not a unit in the target structure/],
    ["major", /No key decisions are listed/],
    ["minor", /The unit "Finance" holds no listed capability/],
  ]) assert.ok(has(result, expected, level), String(expected));
  assert.ok(!has(result, /The gap in "People" has no owner/));
  assert.ok(!has(result, /No element names principle/), "one finding says that no target names a principle");
});

test("each operating model check fires on an input made to trigger it, and not on the good model", () => {
  const good = model.compute(national);
  const fires = (input, pattern, level) => {
    assert.ok(!has(good, pattern), `the good model does not raise ${pattern}`);
    const result = model.compute(input);
    assert.ok(has(result, pattern, level), `${level} ${pattern} in ${JSON.stringify(result.checks)}`);
    assert.equal(result.passed, level === "minor" && result.checks.every((check) => check.level === "minor"));
    return result;
  };
  for (const name of seven) {
    const result = fires({ ...national, elements: national.elements.filter((element) => element.element !== name) }, new RegExp(`The model has no entry for "${name}"\\. An operating model covers all seven elements\\. Describe it`), "blocker");
    assert.equal(result.covered, 6);
  }
  fires({ ...national, elements: [...national.elements, { element: "Culture", current: "Branch first", target: "One team" }] }, /"Culture" is not one of the seven elements\. Put its content under the element it belongs to/, "major");
  fires(change("Processes", { target: "" }), /"Processes" has no target state/, "blocker");
  fires(change("Processes", { current: null }), /"Processes" has no current state\. A gap cannot be measured from one end/, "major");
  const unchanged = fires(change("People", { target: "410 staff,  with pricing done by 14 branch sales clerks." }), /The target for "People" is the same as the current state/, "major");
  assert.equal(unchanged.elements[2].status, "no change");
  fires(change("Governance", { gap: "" }), /"Governance" has a target and no gap\. State what must change/, "major");
  fires(change("Governance", { owner: " " }), /The gap in "Governance" has no owner\. Name the one person/, "major");
  fires(change("Governance", { principles: [] }), /The target for "Governance" names no design principle/, "major");
  fires(change("Governance", { principles: ["P3", "P8"] }), /"Governance" names the principle "P8", which is not in the list of principles/, "blocker");
  fires({ ...national, principles: [] , elements: national.elements.map(({ principles, ...element }) => element) }, /The model has no design principles\. Write 5 to 7/, "major");
  const extra = ["P6", "P7", "P8"].map((id) => ({ id, text: `Principle ${id}`, rulesOut: "A named choice" }));
  fires({ ...national, principles: [...national.principles, ...extra] }, /The model has 8 design principles, and the limit is 7\. A long list ranks nothing/, "major");
  assert.ok(!has(model.compute({ ...national, principleLimit: 8, principles: [...national.principles, ...extra] }), /design principles, and the limit/), "the limit can be stated");
  fires({ ...national, principleLimit: 4 }, /The model has 5 design principles, and the limit is 4/, "major");
  fires({ ...national, principles: national.principles.slice(0, 4), elements: change("Performance management", { principles: ["P4"] }).elements }, /The model has 4 design principles\. The method asks for 5 to 7/, "minor");
  fires({ ...national, principles: national.principles.map((principle) => (principle.id === "P3" ? { ...principle, rulesOut: "" } : principle)) }, /Principle P3, "One forum takes each decision", does not say what it rules out\. A principle that forbids no design choice cannot be tested/, "major");
  fires(change("Performance management", { principles: ["P4"] }), /No element names principle P5\. Use it to make a choice, or remove it/, "minor");
  const capabilities = (list) => ({ ...national, capabilities: list });
  fires(capabilities([...national.capabilities, { name: "Fleet planning" }]), /The capability "Fleet planning" has no home in the structure\. Name the unit that holds it/, "major");
  fires(capabilities([...national.capabilities, { name: "Fleet planning", home: "Transport" }]), /The capability "Fleet planning" has the home "Transport", which is not a unit in the target structure/, "major");
  assert.equal(model.compute(capabilities([...national.capabilities, { name: "Fleet planning", home: "supply  chain" }])).checks.length, 0, "a unit is matched whatever the case or spacing");
  fires(capabilities(national.capabilities.filter((capability) => capability.home !== "Finance and shared services")), /The unit "Finance and shared services" holds no listed capability\. Say what it is for/, "minor");
  const { capabilities: none, ...noCapabilities } = national;
  fires(noCapabilities, /No capabilities are listed, so the check that each one has a home in the structure did not run/, "minor");
  const decisions = (list) => ({ ...national, decisions: list });
  fires(decisions([]), /No key decisions are listed\. List the decisions the strategy depends on, and assign each to a forum/, "major");
  fires(decisions([...national.decisions, { decision: "Approve the annual plan" }]), /The decision "Approve the annual plan" is assigned to no forum/, "major");
  fires(decisions([...national.decisions, { decision: "Approve the annual plan", forum: "Board" }]), /The decision "Approve the annual plan" goes to "Board", which is not in the list of forums/, "major");
  fires(decisions([...national.decisions, { decision: "Add or drop a supplier", forum: "Commercial forum" }]), /The decision "Add or drop a supplier" is assigned to two forums\. One forum takes a decision/, "major");
  fires({ ...national, forums: national.forums.map((forum) => (forum.name === "Supply forum" ? { name: forum.name } : forum)) }, /The forum "Supply forum" has no cadence/, "minor");
  fires({ ...national, forums: [...national.forums, { name: "Branch council", cadence: "Quarterly" }] }, /The forum "Branch council" takes none of the listed decisions\. Say what it decides, or remove it/, "minor");
});

test("the operating model reads short element names and scope notes, and refuses input it cannot read", () => {
  const renamed = model.compute({ ...national, elements: national.elements.map((element, index) => ({ ...element, element: ["Organisation structure", "Key processes", "people", "GOVERNANCE", "Technology & data", "Sourcing", "Performance"][index] })) });
  assert.deepEqual([renamed.elements.map((row) => row.element), renamed.checks], [seven, []]);
  const scoped = model.compute(change("Locations and sourcing", { outOfScope: "The board fixed the sites until 2029", current: undefined, target: undefined, gap: undefined, owner: undefined, principles: undefined }));
  assert.deepEqual([scoped.covered, scoped.outOfScope, scoped.gaps, scoped.elements[5].status, scoped.elements[5].note, scoped.checks], [7, 1, 6, "out of scope", "The board fixed the sites until 2029", []]);

  const refuses = (input, pattern) => assert.throws(() => model.compute(input), (error) => error instanceof Error && pattern.test(error.message), String(pattern));
  refuses([], /must be a JSON object/);
  refuses({ elements: [] }, /Give "elements"/);
  refuses({ elements: [{ current: "x" }] }, /Element 1 has no name\. Give "element": one of Structure, Processes, People, Governance, Technology and data, Locations and sourcing, Performance management/);
  refuses({ ...national, elements: [...national.elements, { element: "Technology", current: "a", target: "b" }] }, /The element "Technology and data" is listed twice/);
  refuses(change("People", { outOfScope: " " }), /"People": "outOfScope" must give the reason in words/);
  refuses(change("People", { principles: "P1" }), /"People": "principles" must be a list of principle ids/);
  refuses({ ...national, principles: "Simple" }, /"principles" must be a list such as/);
  refuses({ ...national, principles: [{ id: "P1" }] }, /Principle 1 has no text/);
  refuses({ ...national, principles: [...national.principles, { id: "p1", text: "Again" }] }, /Two principles have the id "p1"/);
  refuses({ ...national, principleLimit: 0 }, /principleLimit must be a whole number of 1 or more/);
  refuses({ ...national, units: ["Commercial", ""] }, /Unit 2 has no name/);
  refuses({ ...national, capabilities: [{ home: "Commercial" }] }, /Capability 1 has no name/);
  refuses({ ...national, forums: [{ cadence: "Monthly" }] }, /Forum 1 has no name/);
  refuses({ ...national, decisions: [{ forum: "Supply forum" }] }, /Decision 1 has no text/);
  refuses({ ...national, decisions: "Pricing" }, /"decisions" must be a list such as/);
});

test("the operating model table and diagram carry the seven elements, the units and the forums", () => {
  const result = model.compute(national);
  const lines = model.table(result).trimEnd().split("\n");
  assert.equal(lines.length, 8);
  assert.equal(lines[0], '"Element","Current","Target","Gap","Owner","Principles"');
  assert.equal(lines[4], '"Governance","Monthly branch reviews, with price exceptions approved by the branch and then by the commercial director","Three forums, with each key decision taken by one of them","Two forums to set up, and the branch reviews to end","Chief executive","P3"');
  assert.equal(lines[7].split('","').at(-1), 'P5"');
  const diagram = model.mermaid(result);
  assert.equal(diagram, `flowchart TD
  model["National operating model"]
  e1["Structure<br/>Target: Four national functions: Commercial, Supply chain, Finance and shared services, Branch...<br/>Gap owner: Chief operating officer"]
  model --> e1
  e2["Processes<br/>Target: Three national processes: quote to cash, plan to stock, procure to pay<br/>Gap owner: Head of shared services"]
  model --> e2
  e3["People<br/>Target: 395 staff, with 9 national account managers and a pricing team of 5<br/>Gap owner: Head of people"]
  model --> e3
  e4["Governance<br/>Target: Three forums, with each key decision taken by one of them<br/>Gap owner: Chief executive"]
  model --> e4
  e5["Technology and data<br/>Target: One price file owned by Commercial and one item master owned by Supply chain<br/>Gap owner: Chief information officer"]
  model --> e5
  e6["Locations and sourcing<br/>Target: Finance in one shared service centre in Adelaide, and payroll still outsourced<br/>Gap owner: Chief financial officer"]
  model --> e6
  e7["Performance management<br/>Target: National margin by customer segment, with branches measured on delivery in full and on...<br/>Gap owner: Chief financial officer"]
  model --> e7
  u1["Commercial<br/>National account management, Pricing"]
  e1 --> u1
  u2["Supply chain<br/>Demand planning, Purchasing"]
  e1 --> u2
  u3["Finance and shared services<br/>Credit control"]
  e1 --> u3
  u4["Branch operations<br/>Warehousing and delivery, Counter sales"]
  e1 --> u4
  f1["Executive committee, monthly<br/>Decides: Open or close a branch"]
  e4 --> f1
  f2["Commercial forum, fortnightly<br/>Decides: Change the national price list; Approve a price exception above 5%"]
  e4 --> f2
  f3["Supply forum, weekly<br/>Decides: Set stock levels by branch; Add or drop a supplier"]
  e4 --> f3
  classDef change fill:#fff2cc,stroke:#b26a00
  class e1,e2,e3,e4,e5,e6,e7 change
`);
  const weak = model.compute({ ...draft, title: 'The "new" model', elements: [...draft.elements, { element: "Governance", outOfScope: "Set by the parent company" }] });
  const weakTable = model.table(weak).split("\n");
  assert.equal(weakTable[4], '"Governance","Out of scope","Out of scope: Set by the parent company","","",""');
  assert.equal(weakTable[6], '"Locations and sourcing","Missing","Missing","","",""');
  const weakDiagram = model.mermaid(weak);
  assert.match(weakDiagram, /model\["The 'new' model"\]/);
  assert.match(weakDiagram, /e1\["Structure<br\/>Target: National functions with branches for sales and delivery<br\/>Gap owner: none"\]/);
  assert.match(weakDiagram, /e5\["Technology and data<br\/>Target: One ERP system"\]/);
  assert.match(weakDiagram, /class e1,e2,e3 change\n {2}classDef missing fill:#f8d7da,stroke:#b71c1c\n {2}class e6,e7 missing\n {2}classDef outside fill:#eeeeee,stroke:#757575\n {2}class e4 outside\n$/);
  assert.equal(model.table(result), model.table(model.compute(national)), "two runs give the same table");
});

test("the operating model script runs from the command line and writes the table and the diagram", () => {
  const plain = runShipped("operating-model", "operating-model.mjs", { "model.json": national }, ["model.json"]);
  const withFiles = runShipped("operating-model", "operating-model.mjs", { "model.json": national }, ["model.json", "--out", "model-files"]);
  const weak = runShipped("operating-model", "operating-model.mjs", { "model.json": draft }, ["model.json"]);
  const broken = runShipped("operating-model", "operating-model.mjs", { "model.json": "{" }, ["model.json"]);
  const unnamed = runShipped("operating-model", "operating-model.mjs", { "model.json": { elements: [{}] } }, ["model.json"]);
  const asFile = runShipped("operating-model", "operating-model.mjs", { "model.json": national }, ["model.json", "--out", "model.xlsx"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().passed, true);
    assert.equal(plain.json().files, undefined);
    assert.equal(withFiles.status, 0, withFiles.stderr);
    assert.deepEqual(withFiles.json().files.map((file) => file.split("/").slice(-2).join("/")), ["model-files/operating-model.csv", "model-files/operating-model.mmd"]);
    assert.equal(withFiles.read("model-files/operating-model.csv").toString(), model.table(model.compute(national)));
    assert.equal(withFiles.read("model-files/operating-model.mmd").toString(), model.mermaid(model.compute(national)));
    assert.equal(weak.status, 0, "a weak model is a result, not an error");
    assert.equal(weak.json().passed, false);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(unnamed.status, 1);
    assert.match(unnamed.stderr, /Element 1 has no name/);
    assert.equal(asFile.status, 1);
    assert.match(asFile.stderr, /--out names a folder, not a file\. The script writes operating-model\.csv and operating-model\.mmd in it/);
  } finally {
    for (const run of [plain, withFiles, weak, broken, unnamed, asFile]) cleanUp(run);
  }
});

test("the operating model worked example shows the draft the tests use and quotes what the script returns", () => {
  const [wrong, right] = example.split("## The same model done correctly");
  assert.ok(wrong.includes(`Design principles: ${draft.principles.join(". ")}.`));
  for (const row of draft.elements) assert.ok(wrong.includes(`| ${row.element} | ${row.current} | ${row.target} | ${row.gap ?? ""} | ${row.owner ?? ""} |`.replace(/ {2,}/g, " ")), row.element);
  assert.ok(wrong.includes(`Units: ${draft.units.join(", ")}.`));
  assert.ok(wrong.includes("Capabilities: National account management (Commercial), Pricing (no home), Demand planning (Planning team), Purchasing (Supply chain), Warehousing and delivery (Branches)."));
  assert.ok(wrong.includes("22 findings on this draft and does not pass it: 1 blocker, 20 major and 1 minor"));
  const result = model.compute(national);
  assert.ok(right.includes("no findings: 7 of 7 elements covered, 7 gaps and each with an owner, 5 principles and each one used"));
  for (const row of result.elements) assert.ok(right.includes(`| ${row.element} | ${row.current} | ${row.target} | ${row.gap} | ${row.owner} | ${row.principles.join(", ")} |`), row.element);
  for (const forum of result.forums) assert.ok(right.includes(`| ${forum.name} | ${forum.cadence} | ${forum.decisions.join("; ")} |`), forum.name);
});
