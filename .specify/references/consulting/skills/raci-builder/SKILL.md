---
name: raci-builder
description: "Builds a RACI matrix of activities or decisions by role, one Accountable per row. Use to clarify who does and approves each item."
---

# RACI Builder

Make clear who does, owns, advises on, and hears about each activity or decision.

## Input

- A list of activities or decisions, and the roles involved.

## Depth

- **Quick view**: the person wants a first matrix today. Do Method steps 1 to 4 for up to ten rows. Say which rows the role holders have not yet agreed.
- **Full matrix**: the matrix will be agreed and used. Do every step, run the script, and give the workbook and the findings.
- **Do not build a RACI** when the question is who may see or change records (use `business-object-map`), how units and forums are organised (use `operating-model`), or how to win people over (use `stakeholder-map`). Say so.

## Method

1. Write rows as verb-noun activities or decisions, for example "Approve budget".
2. Use roles as columns, not names of people.
3. Assign codes:
   - R (Responsible): does the work.
   - A (Accountable): owns the outcome and gives final approval.
   - C (Consulted): gives input before the work; two-way.
   - I (Informed): told after; one-way.
4. Check every row: exactly one A, at least one R. A and R can be the same role.
5. Check every column: no role is overloaded with A. Remove roles that have no letter in any row.
6. Limit C to people whose input changes the result.

## Judgment rules

1. **A row is an action, not an outcome.** "Contract signed" hides who negotiates, who checks and who signs. Write a verb and a noun. Split a row when two roles could each claim the A.
2. **Give the A to the lowest role that can decide.** A first draft gives every A to the most senior role. That role becomes the queue for every approval. Choose the role nearest the work that can accept the risk.
3. **Two A is no A.** When two roles both want the A, the row holds two tasks, or one decision is not yet made. Split the row or get the decision.
4. **Each C costs a meeting.** The work waits for every C. Keep C for a role whose input can change the result, and make the others I.
5. **Sign-off is not R.** R does the work. A role that only reviews or approves is A or C. When a row has several R, name the one that leads.
6. **Columns are roles.** A name dates the matrix on the day that person moves. A column with no letter, or with I in every row, has no reason to be there.
7. **R and A in one role is allowed, and it is a fact to check.** It suits routine work. For money, safety and compliance, no role approves its own work. Count these rows and check each one.
8. **A matrix that no one agreed is a guess.** A draft from documents shows the formal view. Mark each row as agreed or [Assumption]. The rows where two role holders disagree are the finding.

## Compute and check

When you can run code, write the matrix to a JSON or CSV file and run the script in this skill's folder:

```bash
node scripts/raci-builder.mjs raci.json --out raci.xlsx
```

The header of `scripts/raci-builder.mjs` gives both input formats. The script checks each row for one A, at least one R and no more than 3 C. It checks each role for no letter, and for the A on more than 50% of the tasks. It flags a row that does not open with an action verb and, with `"rolesOnly": true`, a column that reads as a person's name. It counts the rows where one role holds R and A. The input can set both limits. The workbook holds the matrix, the counts for each task and role as formulas, and the findings.

- A `blocker` finding means do not present the matrix. Fix the row first.
- Report each `major` finding to the reader, or fix it.
- A `minor` finding is a point for the author to check.

The script cannot judge whether a letter is true.

When you cannot run code, count by hand the A and R in each row, then the A in each column.

Read `references/worked-example.md` before a full matrix.

## Output

1. RACI matrix.
2. Check results: rows without one A, rows without R, overloaded roles, and fixes.
3. For a full matrix where code can run: the workbook from the script, and its findings.

## Quality bar

- Exactly one A per row.
- Every role in the matrix has a reason to be there.
- The script reports no finding above minor.

## Boundaries

- Not for organisation structure and forums: use `operating-model`.
- Not for stakeholder engagement: use `stakeholder-map`.
- Not for who may see or change records: use `business-object-map`.
- Not for owners of compliance obligations: use `compliance-obligation-map`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
