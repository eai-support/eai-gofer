#!/usr/bin/env node
// Check a business object map, and write an entity diagram and the object table.
//
//   node scripts/business-object-map.mjs <objects.json> [--out <folder>]
//
// Input:
//   {
//     "title": "Equipment hire: business objects",
//     "objects": [
//       { "name": "Hire booking", "key": "Booking number", "definition": "A customer's agreement to hire one or more items for stated dates",
//         "owner": "Hire desk manager", "source": "Booking system",
//         "attributes": ["Start date", { "name": "Deposit paid", "type": "yes or no", "required": true }],
//         "states": ["requested", "confirmed", "on hire", "returned", "closed"],
//         "relations": [
//           { "to": "Customer", "meaning": "is made by", "cardinality": { "from": "zero or many", "to": "exactly one" } },
//           { "to": "Equipment item", "meaning": "reserves", "cardinality": "many-to-many", "via": "Booking line" }
//         ] }
//     ]
//   }
// definition: what one instance is, in a sentence ("purpose" is read as the same field). key: the business key that identifies one instance.
// attributes: a name, or { name, type, required }. type: text, number, date, yes or no, choice, file or link. The default is text.
// states: the life cycle, in order. relations: the links from this object. List each link once, from one end.
// cardinality: { "from": how many of this object one of the other can have, "to": how many of the other one of this object can have }.
// Each side is "zero or one", "exactly one", "zero or many" or "one or many". The short forms "one-to-one", "one-to-many",
// "many-to-one" and "many-to-many" are read, and reported, because they do not say whether zero is allowed.
// via: for a many-to-many link, the object that links the two, or "none" when the link holds no fields or states of its own.
// With --out it writes objects.mmd (a Mermaid erDiagram) and objects.csv (the object table) in the folder.
// It prints the results as JSON. Exit code 1 means the input cannot be read. A "blocker" check means do not present the map.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { readJson, runCli } from "../../../lib/cli.mjs";
import { csvTable, overlap } from "../../../lib/text.mjs";

const counts = ["zero or one", "exactly one", "zero or many", "one or many"];
const types = ["text", "number", "date", "yes or no", "choice", "file", "link"];
const notAThing = /\b(reports?|dashboards?|summary|summaries|process(es)?|workflows?|procedures?|screens?|extracts?|exports?)\b/i;
// Nouns that end in "ing" and name a thing, not an activity.
const thingsInIng = /\b(booking|meeting|building|reading|drawing|listing|rating|holding|ruling|finding|warning|hearing)$/i;
const stopWords = new Set("a an and are as at be by each for from has have in is it its of on one or that the their this to was which who with".split(" "));
const blank = (value) => value === null || value === undefined || (typeof value === "string" && value.trim() === "");
const text = (value) => (blank(value) ? null : String(value).trim());
const same = (value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const stem = (value) => same(value).split(" ").map((word) => word.replace(/ies$/, "y").replace(/([^s])s$/, "$1")).join(" ");
const many = (side) => side === "zero or many" || side === "one or many";

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const next = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = row[j];
      row[j] = next;
    }
  }
  return row[b.length];
}
// The share of words two definitions have in common, of all the words either one uses.
function sameWords(a, b) {
  const first = new Set(stem(a).split(" ").filter((word) => word.length > 2 && !stopWords.has(word)));
  const second = new Set(stem(b).split(" ").filter((word) => word.length > 2 && !stopWords.has(word)));
  return first.size < 3 || second.size < 3 ? 0 : overlap(first, second, "all");
}

export function compute(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error('The input must be a JSON object with an "objects" list.');
  if (!Array.isArray(input.objects) || !input.objects.length) throw new Error('Give "objects": a list with one entry for each business object.');
  const byName = new Map();
  const objects = input.objects.map((object, index) => {
    if (!object || typeof object !== "object" || blank(object.name)) throw new Error(`Object ${index + 1} has no name. Give each object a name.`);
    const name = String(object.name).trim();
    if (byName.has(same(name))) throw new Error(`Two objects are named "${name}". Give each object once.`);
    for (const field of ["attributes", "states", "relations"]) if (object[field] !== undefined && !Array.isArray(object[field])) throw new Error(`"${name}": "${field}" must be a list.`);
    const attributes = (object.attributes ?? []).map((attribute) => {
      const item = typeof attribute === "string" ? { name: attribute } : attribute;
      if (!item || typeof item !== "object" || blank(item.name)) throw new Error(`"${name}" has an attribute with no name.`);
      const type = text(item.type)?.toLowerCase() ?? "text";
      if (!types.includes(type)) throw new Error(`"${name}": the attribute "${item.name}" has the type "${item.type}". Use ${types.join(", ")}.`);
      return { name: String(item.name).trim(), type, required: item.required === true };
    });
    const item = { name, key: text(object.key), definition: text(object.definition) ?? text(object.purpose), owner: text(object.owner), source: text(object.source), attributes, states: (object.states ?? []).filter((state) => !blank(state)).map((state) => String(state).trim()), given: object.relations ?? [] };
    byName.set(same(name), item);
    return item;
  });

  const checks = [];
  const add = (level, message) => checks.push({ level, message });
  const relations = [];
  for (const object of objects) {
    object.given.forEach((relation, index) => {
      if (!relation || typeof relation !== "object" || blank(relation.to)) throw new Error(`"${object.name}": relation ${index + 1} has no "to". Name the object it links to.`);
      const target = byName.get(same(relation.to));
      const row = { from: object.name, to: target?.name ?? String(relation.to).trim(), defined: Boolean(target), meaning: text(relation.meaning), fromCount: null, toCount: null, shortForm: false, via: null, linkObject: null };
      const given = relation.cardinality;
      if (typeof given === "string" && !blank(given)) {
        const short = given.trim().toLowerCase().match(/^(one|many)[\s-]+to[\s-]+(one|many)$/);
        if (!short) throw new Error(`"${object.name}": the link to "${row.to}" has the cardinality "${given}". Give { "from": ..., "to": ... } with ${counts.join(", ")} on each side.`);
        [row.fromCount, row.toCount] = [short[1], short[2]].map((word) => (word === "one" ? "exactly one" : "zero or many"));
        row.shortForm = true;
      } else if (given && typeof given === "object") {
        for (const side of ["from", "to"]) {
          const value = text(given[side])?.toLowerCase();
          if (!counts.includes(value)) throw new Error(`"${object.name}": the link to "${row.to}" has "${given[side] ?? ""}" on the "${side}" side. Use ${counts.join(", ")}.`);
          row[`${side}Count`] = value;
        }
      }
      if (!blank(relation.via)) {
        row.via = String(relation.via).trim();
        if (same(row.via) !== "none") row.linkObject = byName.get(same(row.via))?.name ?? null;
      }
      row.manyToMany = many(row.fromCount) && many(row.toCount);
      relations.push(row);
    });
  }
  const linked = (a, b) => relations.some((relation) => (relation.from === a && relation.to === b) || (relation.from === b && relation.to === a));

  for (const object of objects) {
    if (!object.definition) add("blocker", `"${object.name}" has no definition. People cannot agree on an object that is not defined. Say what one ${object.name.toLowerCase()} is, in a sentence.`);
    const missing = [object.owner ? null : "owner", object.key ? null : "business key"].filter(Boolean);
    if (missing.length) add("major", `"${object.name}" has no ${missing.join(" and no ")}. ${object.owner ? "" : "Name the role that answers for its records. "}${object.key ? "" : "Name what identifies one instance, such as a number or a code."}`.trim());
    const activity = /ing$/i.test(object.name) && !thingsInIng.test(object.name);
    if (activity || notAThing.test(object.name)) add("minor", `"${object.name}" reads as ${notAThing.test(object.name) ? "a process or a report" : "an activity"}, not a thing the business keeps records of. Keep it only if one instance has its own key and life cycle. Otherwise name the thing it works on.`);
    if (object.states.length < 2) add("minor", `"${object.name}" has ${object.states.length === 1 ? "one state" : "no states"}. An object has a life cycle. If this one has none, it may be a field of another object.`);
    if (!object.attributes.length) add("minor", `"${object.name}" has no key attributes. List the fields people use to describe it.`);
    for (const attribute of object.attributes) {
      const other = objects.find((item) => item !== object && (stem(attribute.name) === stem(item.name) || stem(attribute.name).startsWith(`${stem(item.name)} `)));
      if (other && !linked(object.name, other.name)) add("minor", `"${object.name}" has the attribute "${attribute.name}", and "${other.name}" is an object with no link to it. Link the two objects in place of a copied field.`);
    }
  }
  for (let i = 0; i < objects.length; i += 1) {
    for (let j = i + 1; j < objects.length; j += 1) {
      const [a, b] = [objects[i], objects[j]];
      const [first, second] = [stem(a.name), stem(b.name)];
      if (first === second || (Math.min(first.length, second.length) >= 6 && distance(first, second) <= 1)) add("major", `"${a.name}" and "${b.name}" have nearly the same name. If they are one object, keep one. If not, rename them so that no one confuses them.`);
      else if (a.definition && b.definition && sameWords(a.definition, b.definition) >= 0.7) add("major", `"${a.name}" and "${b.name}" have nearly the same definition. If they are one object, keep one name. If not, write what sets them apart.`);
    }
  }
  const seenPairs = new Set();
  for (const relation of relations) {
    const label = `The link between "${relation.from}" and "${relation.to}"`;
    if (!relation.defined) add("blocker", `"${relation.from}" links to "${relation.to}", which is not an object in the map. Define it, or correct the name.`);
    if (!relation.fromCount) add("major", `${label} has no cardinality. Say how many on each side, and whether zero is allowed.`);
    if (relation.manyToMany && !relation.via) add("major", `${label} is many-to-many and names no linking object. If the link has its own fields or states, make it an object and name it in "via". If it has none, set "via" to "none".`);
    if (relation.via && same(relation.via) !== "none") {
      if (!relation.linkObject) add("blocker", `${label} goes through "${relation.via}", which is not an object in the map. Define it, or correct the name.`);
      else if (relation.defined && !(linked(relation.linkObject, relation.from) && linked(relation.linkObject, relation.to))) add("major", `${label} goes through "${relation.linkObject}", but that object is not linked to both of them. Give "${relation.linkObject}" a link to each.`);
    }
    const pair = [relation.from, relation.to].sort().join(" | ");
    if (relation.from !== relation.to && !seenPairs.has(pair) && relations.some((other) => other.from === relation.to && other.to === relation.from)) {
      seenPairs.add(pair);
      add("minor", `"${relation.from}" and "${relation.to}" are linked from both ends. If this is one link, list it once. If there are two, their meanings must differ.`);
    }
  }
  const pairs = (rows) => rows.map((relation) => `"${relation.from}" to "${relation.to}"`).join(", ");
  const shortForms = relations.filter((relation) => relation.shortForm);
  if (shortForms.length) add("minor", `${shortForms.length === 1 ? "1 link is" : `${shortForms.length} links are`} given in short form: ${pairs(shortForms)}. Say for each side whether zero is allowed: zero or one, exactly one, zero or many, or one or many.`);
  const unnamed = relations.filter((relation) => !relation.meaning);
  if (unnamed.length) add("minor", `${unnamed.length === 1 ? "1 link has" : `${unnamed.length} links have`} no meaning: ${pairs(unnamed)}. Give the verb that joins the two, such as "is made by".`);
  const orphans = objects.filter((object) => !relations.some((relation) => relation.from === object.name || relation.to === object.name || relation.linkObject === object.name)).map((object) => object.name);
  if (objects.length > 1) for (const name of orphans) add("major", `"${name}" has no link to any other object. An object the process uses is linked to at least one other. Add the link, or take it out of the map.`);

  const sentence = (relation) => `${relation.meaning ?? "is linked to"} ${relation.toCount ?? ""} ${relation.to}`.replace(/\s+/g, " ");
  return {
    title: text(input.title) ?? "Business object map",
    objects: objects.map(({ given, ...object }) => ({ ...object, relations: relations.filter((relation) => relation.from === object.name).map(sentence) })),
    relations: relations.map(({ defined, shortForm, linkObject, ...relation }) => relation),
    counts: { objects: objects.length, relations: relations.length, manyToMany: relations.filter((relation) => relation.manyToMany).length, orphans: objects.length > 1 ? orphans.length : 0 },
    checks,
    passed: !checks.some((check) => check.level !== "minor"),
    notChecked: "Whether an object is missing, whether each definition is right, and whether real cases fit the map.",
  };
}

// A Mermaid erDiagram. A link is drawn when both objects are defined and both sides have a count.
// A many-to-many link that goes through a linking object is not drawn: the linking object's own links show it.
export function mermaid(result) {
  const id = (name) => String(name).trim().replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "object";
  const left = { "zero or one": "|o", "exactly one": "||", "zero or many": "}o", "one or many": "}|" };
  const right = { "zero or one": "o|", "exactly one": "||", "zero or many": "o{", "one or many": "|{" };
  const names = new Set(result.objects.map((object) => object.name));
  const lines = ["erDiagram"];
  for (const object of result.objects) {
    const fields = object.attributes.map((attribute) => ({ ...attribute, isKey: object.key !== null && same(attribute.name) === same(object.key) }));
    if (object.key && !fields.some((field) => field.isKey)) fields.unshift({ name: object.key, type: "text", required: true, isKey: true });
    if (!fields.length) lines.push(`  ${id(object.name)}`);
    else lines.push(`  ${id(object.name)} {`, ...fields.map((field) => `    ${id(field.type)} ${id(field.name)}${field.isKey ? " PK" : ""}${field.required && !field.isKey ? ' "required"' : ""}`), "  }");
  }
  for (const relation of result.relations) {
    if (!names.has(relation.from) || !names.has(relation.to) || !relation.fromCount || !relation.toCount) continue;
    if (relation.manyToMany && relation.via && same(relation.via) !== "none" && [...names].some((name) => same(name) === same(relation.via))) continue;
    lines.push(`  ${id(relation.from)} ${left[relation.fromCount]}--${right[relation.toCount]} ${id(relation.to)} : "${(relation.meaning ?? "is linked to").replace(/"/g, "'")}"`);
  }
  return `${lines.join("\n")}\n`;
}

export function table(result) {
  const rows = result.objects.map((object) => [object.name, object.key, object.definition, object.owner, object.source, object.attributes.map((attribute) => `${attribute.name} (${attribute.type}${attribute.required ? ", required" : ""})`).join("; "), object.states.join(" > "), object.relations.join("; ")]);
  return csvTable([["Object", "Business key", "Definition", "Owner", "Source today", "Key attributes", "States", "Links"], ...rows]);
}

runCli(import.meta.url, "node scripts/business-object-map.mjs <objects.json> [--out <folder>]", (input, out) => {
  const result = compute(readJson(input));
  if (out) {
    if (/\.(xlsx|csv|mmd|json)$/i.test(out)) throw new Error("--out names a folder, not a file. The script writes objects.mmd and objects.csv in it.");
    mkdirSync(out, { recursive: true });
    result.files = [path.join(out, "objects.mmd"), path.join(out, "objects.csv")];
    writeFileSync(result.files[0], mermaid(result));
    writeFileSync(result.files[1], table(result));
  }
  return result;
});
