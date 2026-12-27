---
name: business-object-map
description: "Maps the business data model of a process: objects, fields, links, states, actions and access. Use to define a data model in business terms."
---

# Business Object Map

Describe, in business language, the things a process creates, changes, and decides about, so that people agree on them before anything is built.

## Input

- The process or workflow in scope (from `process-mapping` or `ai-workflow-redesign` when they exist), the documents and forms it uses, and the systems that hold its data today.

## Depth

- **Quick view**: a first list today. Do steps 1, 2 and 4.
- **Full map**: the map will be agreed or built from. Do every step and run the script.
- **Do not map objects** when the request is the steps and timing of the work: use `process-mapping`.

## Method

1. List the nouns the process works with, for example Claim, Assessment, and Payment. Keep only those with their own identity and life cycle. These are the business objects. Name the business key that identifies one instance, for example a claim number.
2. For each object, write its purpose, owner, source of truth today, and the documents attached to it.
3. List each object's key fields with a plain type: text, number, date, yes or no, choice from a list, file, or link to another object. Mark the required fields.
4. Map the links and how many on each side, including whether zero is allowed: zero or one, exactly one, zero or many, or one or many. If a many-to-many link has its own fields or states, make it an object.
5. Set each object's states, for example submitted, in review, approved, and closed, and the allowed moves between them.
6. List the actions that move an object between states: who may take each action, the rule that must hold first, and what the action changes.
7. List who may see and change each object, and which fields are sensitive.
8. Check the map against real cases: every case can be recorded, and no field holds two meanings.

## Judgment rules

1. **An object is a thing, not work or a view.** "Invoicing" is a step. "Utilisation report" is a view of other objects. Can you point to one instance?
2. **Two names may be one object.** The hire desk says Customer and finance says Client. If the definitions match, keep one name.
3. **Define one instance.** "The equipment" may mean one machine or a model of machine. Begin the definition with "One" or "A".
4. **Find the object inside a many-to-many link.** A contract covers many items, and an item is on many contracts. The dates and the rate belong to the contract line, which the draft left out.
5. **Zero is a business rule.** "Many-to-one" does not say whether a contract can exist with no customer. Ask for each side.
6. **Link, do not copy.** "Customer name" on a contract is a second copy that will drift. Link the two objects.
7. **Two states are not a life cycle.** "Open" and "closed" hide where the work waits. List each state in which someone must act.

## Compute and check

When you can run code, write the objects to a JSON file and run:

```bash
node scripts/business-object-map.mjs objects.json --out map-files
```

The header of `scripts/business-object-map.mjs` gives the input format. The script checks for: an object with no definition, owner or key; names or definitions that nearly match; a link to an undefined object; a link with no count on each side; an object with no link; a name that reads as a process or a report; and a many-to-many link with no linking object. It writes `objects.mmd`, a Mermaid entity diagram, and `objects.csv`.

- `blocker`: do not present the map.
- `major`: tell the reader, or fix it.
- `minor`: a point to consider. The script cannot find a missing object or test real cases.

When you cannot run code, apply the same checks by reading the tables.

Read `references/worked-example.md` before a full map.

## Output

1. Object catalogue: Object | Business key | Purpose | Owner | Source today | Documents.
2. Field table per object: Field | Type | Required | Meaning.
3. Link table: From | To | How many | Meaning.
4. Action table: Object | Action | Who | From state | To state | Rule | Changes.
5. Access table: Object | Who can see | Who can change | Sensitive fields.
6. Optional: a Mermaid entity diagram where it renders.
7. Where code can run: the script's diagram, table and findings.

## Quality bar

- Every field has one meaning, and every state move has a named action.
- Real cases from the process fit the map without workarounds.
- The script reports no finding above minor.

## Boundaries

- Not for the steps and timing of the process: use `process-mapping`.
- Not for performance measures: use `kpi-dashboard`.
- Not for accountability for activities: use `raci-builder`.
- Not for organisation structure: use `operating-model`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
