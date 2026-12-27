import assert from "node:assert/strict";
import { test } from "vitest";
import { cleanUp, loadScript, runShipped, workedExample } from "./helpers/methods.mjs";

const map = await loadScript("business-object-map", "business-object-map.mjs");
const example = workedExample("business-object-map");
// The worked example, done correctly: the input is the json block the example shows.
const hire = JSON.parse(example.match(/```json\n([\s\S]+?)\n```/)[1]);
// The worked example's first draft.
const draft = {
  title: "Equipment hire: business objects",
  objects: [
    { name: "Customer", definition: "A person or business that hires equipment from us", attributes: ["Name", "Credit limit"] },
    { name: "Client", definition: "A business or person that hires equipment from us", owner: "Finance manager", attributes: ["Name", "Trading terms"] },
    { name: "Hire contract", key: "Contract number", definition: "An agreement to hire equipment", owner: "Hire desk manager", attributes: ["Start date", "End date", "Depot"], states: ["open", "closed"], relations: [{ to: "Customer", cardinality: "many-to-one" }, { to: "Equipment item", cardinality: "many-to-many" }, { to: "Depot", cardinality: "many-to-one" }] },
    { name: "Equipment item", key: "Asset number", definition: "A machine or tool we hire out", owner: "Fleet manager", attributes: ["Category", "Serial number"], states: ["available", "on hire"] },
    { name: "Inspection", owner: "Workshop supervisor", attributes: ["Result"], relations: [{ to: "Equipment item", cardinality: "many-to-one" }] },
    { name: "Invoicing", definition: "Raising the invoice for each hire", owner: "Finance manager", relations: [{ to: "Hire contract" }] },
    { name: "Utilisation report", definition: "The weekly report of items on hire by category", owner: "Fleet manager" },
  ],
};
const levels = (result) => ["blocker", "major", "minor"].map((level) => result.checks.filter((check) => check.level === level).length);
const has = (result, pattern, level) => result.checks.some((check) => (!level || check.level === level) && pattern.test(check.message));
const change = (name, changes) => ({ ...hire, objects: hire.objects.map((object) => (object.name === name ? { ...object, ...(typeof changes === "function" ? changes(object) : changes) } : object)) });
const link = (from, to, changes) => change(from, (object) => ({ relations: object.relations.map((relation) => (relation.to === to ? { ...relation, ...changes } : relation)) }));
const add = (...objects) => ({ ...hire, objects: [...hire.objects, ...objects] });
const thing = (name, more = {}) => ({ name, key: `${name} number`, definition: `One ${name.toLowerCase()} that the depot records and then closes`, owner: "Depot manager", attributes: ["Opened on"], states: ["open", "closed"], relations: [{ to: "Customer", meaning: "is raised for", cardinality: { from: "zero or many", to: "exactly one" } }], ...more });

test("the business object map check passes the good map of its worked example", () => {
  const result = map.compute(hire);
  assert.deepEqual([result.counts, result.checks, result.passed], [{ objects: 6, relations: 7, manyToMany: 1, orphans: 0 }, [], true]);
  assert.deepEqual(result.relations.map((relation) => [relation.from, relation.to, relation.fromCount, relation.toCount, relation.meaning, relation.via, relation.manyToMany]), [
    ["Hire contract", "Customer", "zero or many", "exactly one", "is made by", null, false],
    ["Hire contract", "Equipment item", "zero or many", "one or many", "covers", "Contract line", true],
    ["Contract line", "Hire contract", "one or many", "exactly one", "belongs to", null, false],
    ["Contract line", "Equipment item", "zero or many", "exactly one", "hires", null, false],
    ["Inspection", "Equipment item", "zero or many", "exactly one", "checks", null, false],
    ["Inspection", "Contract line", "zero or one", "exactly one", "follows", null, false],
    ["Invoice", "Hire contract", "zero or many", "exactly one", "bills", null, false],
  ]);
  assert.deepEqual(result.objects.map((object) => [object.name, object.key, object.owner, object.states.length, object.relations]), [
    ["Customer", "Customer number", "Credit controller", 4, []],
    ["Hire contract", "Contract number", "Hire desk manager", 6, ["is made by exactly one Customer", "covers one or many Equipment item"]],
    ["Contract line", "Contract number and line number", "Hire desk manager", 4, ["belongs to exactly one Hire contract", "hires exactly one Equipment item"]],
    ["Equipment item", "Asset number", "Fleet manager", 6, []],
    ["Inspection", "Inspection number", "Workshop supervisor", 3, ["checks exactly one Equipment item", "follows exactly one Contract line"]],
    ["Invoice", "Invoice number", "Finance manager", 5, ["bills exactly one Hire contract"]],
  ]);
  assert.deepEqual(result.objects[4].attributes, [{ name: "Result", type: "choice", required: true }, { name: "Damage found", type: "yes or no", required: true }, { name: "Photos", type: "file", required: false }]);
  // By another route, straight from the input: every link ends at a listed object, and every object is at one end of a link.
  const names = hire.objects.map((object) => object.name);
  const links = hire.objects.flatMap((object) => (object.relations ?? []).map((relation) => [object.name, relation.to]));
  assert.equal(links.length, result.counts.relations);
  assert.ok(links.every(([, to]) => names.includes(to)));
  assert.ok(names.every((name) => links.some((pair) => pair.includes(name))));
  assert.equal(links.filter(([from, to]) => hire.objects.find((object) => object.name === from).relations.find((relation) => relation.to === to).via).length, result.counts.manyToMany);
});

test("the business object map check fails the first draft of its worked example", () => {
  const result = map.compute(draft);
  assert.equal(result.passed, false);
  assert.equal(result.checks.length, 23);
  assert.deepEqual(levels(result), [2, 10, 11]);
  assert.deepEqual(result.counts, { objects: 7, relations: 5, manyToMany: 1, orphans: 2 });
  for (const [level, expected] of [
    ["major", /"Customer" has no owner and no business key/],
    ["major", /"Client" has no business key\. Name what identifies one instance/],
    ["blocker", /"Inspection" has no definition\. People cannot agree on an object that is not defined\. Say what one inspection is/],
    ["minor", /"Invoicing" reads as an activity, not a thing the business keeps records of/],
    ["minor", /"Utilisation report" reads as a process or a report, not a thing/],
    ["minor", /"Customer" has no states/],
    ["minor", /"Invoicing" has no key attributes/],
    ["major", /"Customer" and "Client" have nearly the same definition\. If they are one object, keep one name/],
    ["major", /The link between "Hire contract" and "Equipment item" is many-to-many and names no linking object/],
    ["blocker", /"Hire contract" links to "Depot", which is not an object in the map/],
    ["major", /The link between "Invoicing" and "Hire contract" has no cardinality\. Say how many on each side, and whether zero is allowed/],
    ["minor", /4 links are given in short form: "Hire contract" to "Customer", "Hire contract" to "Equipment item", "Hire contract" to "Depot", "Inspection" to "Equipment item"/],
    ["minor", /5 links have no meaning: /],
    ["major", /"Client" has no link to any other object/],
    ["major", /"Utilisation report" has no link to any other object/],
  ]) assert.ok(has(result, expected, level), String(expected));
  assert.deepEqual(result.relations[0], { from: "Hire contract", to: "Customer", meaning: null, fromCount: "zero or many", toCount: "exactly one", via: null, manyToMany: false });
});

test("each business object map check fires on an input made to trigger it, and not on the good map", () => {
  const good = map.compute(hire);
  const fires = (input, pattern, level) => {
    assert.ok(!has(good, pattern), `the good map does not raise ${pattern}`);
    const result = map.compute(input);
    assert.ok(has(result, pattern, level), `${level} ${pattern} in ${JSON.stringify(result.checks)}`);
    assert.equal(result.passed, level === "minor" && result.checks.every((check) => check.level === "minor"));
    return result;
  };
  fires(change("Invoice", { definition: "" }), /"Invoice" has no definition/, "blocker");
  assert.equal(map.compute(change("Invoice", { definition: undefined, purpose: "A request for payment for one hire contract" })).checks.length, 0, "purpose is read as the definition");
  fires(change("Invoice", { owner: null }), /"Invoice" has no owner\. Name the role that answers for its records\.$/, "major");
  fires(change("Invoice", { key: " " }), /"Invoice" has no business key\. Name what identifies one instance, such as a number or a code\.$/, "major");
  fires(add(thing("Customers")), /"Customer" and "Customers" have nearly the same name\. If they are one object, keep one/, "major");
  fires(add(thing("Inspektion")), /"Inspection" and "Inspektion" have nearly the same name/, "major");
  fires(add(thing("Booking party", { definition: "A business or person that holds an account to hire equipment" })), /"Customer" and "Booking party" have nearly the same definition/, "major");
  assert.equal(map.compute(add(thing("Damage claim"))).checks.length, 0, "a new object with its own name and definition raises nothing");
  fires(link("Invoice", "Hire contract", { to: "Order" }), /"Invoice" links to "Order", which is not an object in the map\. Define it, or correct the name/, "blocker");
  fires(link("Invoice", "Hire contract", { cardinality: undefined }), /The link between "Invoice" and "Hire contract" has no cardinality/, "major");
  fires(link("Invoice", "Hire contract", { cardinality: "Many to One" }), /1 link is given in short form: "Invoice" to "Hire contract"\. Say for each side whether zero is allowed/, "minor");
  fires(link("Invoice", "Hire contract", { meaning: "" }), /1 link has no meaning: "Invoice" to "Hire contract"\. Give the verb that joins the two/, "minor");
  fires(add(thing("Damage claim", { relations: [] })), /"Damage claim" has no link to any other object\. An object the process uses is linked to at least one other/, "major");
  assert.deepEqual(map.compute({ objects: [thing("Damage claim", { relations: [] })] }).checks, [], "a map of one object has no orphan");
  for (const name of ["Invoicing", "Stock checking"]) fires(add(thing(name)), new RegExp(`"${name}" reads as an activity, not a thing the business keeps records of\\. Keep it only if one instance has its own key and life cycle`), "minor");
  for (const name of ["Utilisation report", "Returns process", "Fleet dashboard", "Daily summary"]) fires(add(thing(name)), new RegExp(`"${name}" reads as a process or a report, not a thing`), "minor");
  for (const name of ["Booking", "Meter reading", "Safety warning"]) assert.equal(map.compute(add(thing(name))).checks.length, 0, `${name} is a thing`);
  fires(link("Hire contract", "Equipment item", { via: undefined }), /The link between "Hire contract" and "Equipment item" is many-to-many and names no linking object\. If the link has its own fields or states, make it an object and name it in "via"\. If it has none, set "via" to "none"/, "major");
  assert.equal(map.compute(link("Hire contract", "Equipment item", { via: "none" })).checks.length, 0, "a many-to-many link can say that it holds nothing of its own");
  fires(link("Hire contract", "Equipment item", { via: "Hire line" }), /The link between "Hire contract" and "Equipment item" goes through "Hire line", which is not an object in the map/, "blocker");
  fires(link("Hire contract", "Equipment item", { via: "Invoice" }), /goes through "Invoice", but that object is not linked to both of them\. Give "Invoice" a link to each/, "major");
  fires(change("Customer", { relations: [{ to: "Hire contract", meaning: "makes", cardinality: { from: "exactly one", to: "zero or many" } }] }), /"Customer" and "Hire contract" are linked from both ends\. If this is one link, list it once/, "minor");
  fires(change("Invoice", { states: ["raised"] }), /"Invoice" has one state\. An object has a life cycle\. If this one has none, it may be a field of another object/, "minor");
  fires(change("Invoice", { states: [] }), /"Invoice" has no states/, "minor");
  fires(change("Invoice", { attributes: undefined }), /"Invoice" has no key attributes/, "minor");
  fires(change("Invoice", (object) => ({ attributes: [...object.attributes, "Customer name"] })), /"Invoice" has the attribute "Customer name", and "Customer" is an object with no link to it\. Link the two objects in place of a copied field/, "minor");
  assert.equal(map.compute(change("Hire contract", (object) => ({ attributes: [...object.attributes, "Customer name"] }))).checks.length, 0, "a linked object can show a field of the other");
});

test("the business object map refuses input it cannot read", () => {
  const refuses = (input, pattern) => assert.throws(() => map.compute(input), (error) => error instanceof Error && pattern.test(error.message), String(pattern));
  refuses([], /must be a JSON object/);
  refuses({ objects: [] }, /Give "objects"/);
  refuses({ objects: [{ definition: "A thing" }] }, /Object 1 has no name/);
  refuses(add({ name: "customer" }), /Two objects are named "customer"/);
  refuses(change("Invoice", { states: "draft, sent" }), /"Invoice": "states" must be a list/);
  refuses(change("Invoice", { attributes: [{ type: "date" }] }), /"Invoice" has an attribute with no name/);
  refuses(change("Invoice", { attributes: [{ name: "Amount", type: "money" }] }), /"Invoice": the attribute "Amount" has the type "money"\. Use text, number, date, yes or no, choice, file, link/);
  refuses(change("Invoice", { relations: [{ meaning: "bills" }] }), /"Invoice": relation 1 has no "to"\. Name the object it links to/);
  refuses(link("Invoice", "Hire contract", { cardinality: "1:N" }), /"Invoice": the link to "Hire contract" has the cardinality "1:N"\. Give \{ "from": \.\.\., "to": \.\.\. \} with zero or one, exactly one, zero or many, one or many on each side/);
  refuses(link("Invoice", "Hire contract", { cardinality: { from: "many", to: "exactly one" } }), /"Invoice": the link to "Hire contract" has "many" on the "from" side\. Use zero or one, exactly one, zero or many, one or many/);
  refuses(link("Invoice", "Hire contract", { cardinality: { from: "zero or many" } }), /has "" on the "to" side/);
});

test("the business object map diagram and table carry the objects, their keys and their links", () => {
  const result = map.compute(hire);
  const diagram = map.mermaid(result);
  assert.equal(diagram, `erDiagram
  Customer {
    text Customer_number PK
    text Name "required"
    number Credit_limit
    choice Trading_terms
  }
  Hire_contract {
    text Contract_number PK
    date Start_date "required"
    date End_date "required"
    text Delivery_address
  }
  Contract_line {
    text Contract_number_and_line_number PK
    number Daily_rate "required"
    date Out_date
    date Back_date
  }
  Equipment_item {
    text Asset_number PK
    choice Category "required"
    text Serial_number
    date Purchase_date
  }
  Inspection {
    text Inspection_number PK
    choice Result "required"
    yes_or_no Damage_found "required"
    file Photos
  }
  Invoice {
    text Invoice_number PK
    number Amount "required"
    date Due_date "required"
  }
  Hire_contract }o--|| Customer : "is made by"
  Contract_line }|--|| Hire_contract : "belongs to"
  Contract_line }o--|| Equipment_item : "hires"
  Inspection }o--|| Equipment_item : "checks"
  Inspection |o--|| Contract_line : "follows"
  Invoice }o--|| Hire_contract : "bills"
`);
  assert.ok(!diagram.includes("covers"), "the many-to-many link is drawn through its linking object");
  assert.match(map.mermaid(map.compute(link("Hire contract", "Equipment item", { via: "none" }))), /Hire_contract \}o--\|\{ Equipment_item : "covers"/);
  // Each count has its own mark on each side. The key is marked on the attribute that holds it.
  const marks = map.mermaid(map.compute({ objects: [
    { name: "A", key: "Code", definition: "x", attributes: [{ name: "code", type: "number" }], relations: [{ to: "B (old)", meaning: 'has "its"', cardinality: { from: "zero or one", to: "zero or many" } }, { to: "B (old)", cardinality: { from: "exactly one", to: "zero or one" } }, { to: "A", meaning: "follows", cardinality: { from: "one or many", to: "one or many" }, via: "none" }, { to: "C", cardinality: "one-to-many" }, { to: "B (old)" }] },
    { name: "B (old)", definition: "y" },
  ] }));
  assert.equal(marks, `erDiagram
  A {
    number code PK
  }
  B_old
  A |o--o{ B_old : "has 'its'"
  A ||--o| B_old : "is linked to"
  A }|--|{ A : "follows"
`);
  const weak = map.mermaid(map.compute(draft));
  assert.match(weak, /Hire_contract \}o--\|\| Customer : "is linked to"\n {2}Hire_contract \}o--o\{ Equipment_item : "is linked to"\n {2}Inspection \}o--\|\| Equipment_item : "is linked to"\n$/);
  assert.ok(!weak.includes("Depot : "), "a link to an object that is not defined is not drawn");

  const lines = map.table(result).trimEnd().split("\n");
  assert.equal(lines.length, 7);
  assert.equal(lines[0], '"Object","Business key","Definition","Owner","Source today","Key attributes","States","Links"');
  assert.equal(lines[2], '"Hire contract","Contract number","An agreement by one customer to hire stated items for stated dates","Hire desk manager","Hire system","Start date (date, required); End date (date, required); Delivery address (text)","quoted > confirmed > on hire > returned > closed > cancelled","is made by exactly one Customer; covers one or many Equipment item"');
  assert.match(map.table(map.compute({ objects: [{ name: 'The "big" one' }] })), /^.+\n"The ""big"" one","","","","","","",""\n$/);
  assert.equal(map.table(result), map.table(map.compute(hire)), "two runs give the same table");
});

test("the business object map script runs from the command line and writes the diagram and the table", () => {
  const plain = runShipped("business-object-map", "business-object-map.mjs", { "objects.json": hire }, ["objects.json"]);
  const withFiles = runShipped("business-object-map", "business-object-map.mjs", { "objects.json": hire }, ["objects.json", "--out", "map-files"]);
  const weak = runShipped("business-object-map", "business-object-map.mjs", { "objects.json": draft }, ["objects.json"]);
  const broken = runShipped("business-object-map", "business-object-map.mjs", { "objects.json": "{" }, ["objects.json"]);
  const unnamed = runShipped("business-object-map", "business-object-map.mjs", { "objects.json": { objects: [{}] } }, ["objects.json"]);
  const asFile = runShipped("business-object-map", "business-object-map.mjs", { "objects.json": hire }, ["objects.json", "--out", "map.mmd"]);
  try {
    assert.equal(plain.status, 0, plain.stderr);
    assert.equal(plain.json().passed, true);
    assert.equal(plain.json().files, undefined);
    assert.equal(withFiles.status, 0, withFiles.stderr);
    assert.deepEqual(withFiles.json().files.map((file) => file.split("/").slice(-2).join("/")), ["map-files/objects.mmd", "map-files/objects.csv"]);
    assert.equal(withFiles.read("map-files/objects.mmd").toString(), map.mermaid(map.compute(hire)));
    assert.equal(withFiles.read("map-files/objects.csv").toString(), map.table(map.compute(hire)));
    assert.equal(weak.status, 0, "a weak map is a result, not an error");
    assert.equal(weak.json().passed, false);
    assert.equal(broken.status, 1);
    assert.match(broken.stderr, /not valid JSON/);
    assert.equal(unnamed.status, 1);
    assert.match(unnamed.stderr, /Object 1 has no name/);
    assert.equal(asFile.status, 1);
    assert.match(asFile.stderr, /--out names a folder, not a file\. The script writes objects\.mmd and objects\.csv in it/);
  } finally {
    for (const run of [plain, withFiles, weak, broken, unnamed, asFile]) cleanUp(run);
  }
});

test("the business object map worked example shows the draft the tests use and quotes what the script returns", () => {
  const [wrong, right] = example.split("## The same object map done correctly");
  for (const object of draft.objects) {
    const links = (object.relations ?? []).map((relation) => (relation.cardinality ? `${relation.to} (${relation.cardinality})` : relation.to)).join(", ");
    assert.ok(wrong.includes(`| ${object.name} | ${object.key ?? ""} | ${object.definition ?? ""} | ${object.owner ?? ""} | ${(object.states ?? []).join(", ")} | ${links} |`.replace(/ {2,}/g, " ")), object.name);
  }
  assert.ok(wrong.includes("Five of the seven objects have no business key"));
  assert.equal(draft.objects.filter((object) => !object.key).length, 5);
  assert.ok(wrong.includes("23 findings on this draft and does not pass it: 2 blockers, 10 major and 11 minor"));
  const result = map.compute(hire);
  assert.ok(right.includes("no findings: 6 objects, 7 links, 1 of them many-to-many, and no object without a link"));
  for (const relation of result.relations) assert.ok(right.includes(`| ${relation.from} | ${relation.to} | ${relation.fromCount} | ${relation.toCount} | ${relation.meaning}${relation.via ? `, through ${relation.via}` : ""} |`), `${relation.from} to ${relation.to}`);
  assert.equal(right.match(/```mermaid\n([\s\S]+?)```/)[1], map.mermaid(result));
});
