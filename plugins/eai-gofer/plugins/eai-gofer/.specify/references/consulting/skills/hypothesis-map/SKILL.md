---
name: hypothesis-map
description: "Assigns each issue-tree branch a hypothesis, analysis, data source and priority. Use to build a hypothesis-driven workplan."
---

# Hypothesis Map

Turn an issue tree into a hypothesis-driven workplan, so the team tests a likely answer instead of boiling the ocean.

## Input

- An issue tree (from `issue-tree`) and any early facts.

## Depth

- **Quick view**: the person wants a direction today. Give the day one answer and the three hypotheses that would most change it, each with what would disprove it.
- **Full map**: the team will work from it. Do every step for every leaf, run the script, and give the workplan file.
- **Do not map hypotheses** when there is no tree yet (use `issue-tree`), or when the person wants phases, team and fees (use `engagement-proposal`). Say so.

## Method

1. Write a "day one answer": the most likely answer to the key question.
2. For each leaf, write one hypothesis as a falsifiable statement. Example: "Churn rose because the 2024 price change hit small accounts."
3. Write what would disprove it (the kill criterion).
4. Name the analysis that tests it and the data source.
5. Rate priority by impact on the answer and ease of testing (High, Medium, Low).
6. Assign an owner and a due date.
7. Sequence high-impact, easy tests first.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A hypothesis takes a side.** "Pricing is a factor" survives any data. State the direction, the size and the place: "Renewal prices fell by more than 2% on contracts above 50 sites."
2. **Write the disproof before the analysis.** Name the result that would make you drop the hypothesis, with a threshold. If no result could, rewrite the hypothesis.
3. **Not every leaf is guilty.** Each hypothesis says what must be true at its leaf if the day one answer holds. For most leaves that is "nothing changed here", with a number. A map that blames every leaf has no answer.
4. **Priority must separate.** When every row is High, the plan has no order. High means the result can overturn the day one answer and the test takes days.
5. **Try to break the answer first.** Put first the test most likely to disprove the day one answer, not the one most likely to confirm it.
6. **Name the source, not the function.** "Finance data" is a hope. Name the system or report and the period. If the data does not exist, getting it is the first task.
7. **Do not leave a leaf blank.** With no view on a leaf, write the "no change" hypothesis and rate it Low. A blank leaf is dropped work that nobody decided to drop.
8. **One owner is one person.** A team does not answer for a test. Give a role or a name, and a date. When the person gave neither, propose them and mark them [Assumption], to be agreed.

## Compute and check

When you can run code, write the map to a JSON file and run the script in this skill's folder:

```bash
node scripts/hypothesis-map.mjs map.json --out workplan.csv
```

The header of `scripts/hypothesis-map.mjs` gives the input format. The script checks each leaf: a missing hypothesis, a hypothesis that is a question, a topic, or cannot be false, no stated disproof, no analysis, an analysis with no data source, no owner, and no priority. It checks the whole map for a missing day one answer and for all rows rated High. It writes the workplan as a CSV table, High priority first and then by due date.

- A `blocker` finding means a leaf has no hypothesis. Do not present the map.
- Fix each `major` finding, or tell the reader.
- A `minor` finding is a point to consider, such as a disproof with no number.

The script reads words. It cannot judge whether a hypothesis is likely, whether the analysis tests it, or whether the priority is right. That stays with you.

When you cannot run code, apply the same checks by reading the table, one row at a time.

Read `references/worked-example.md` before a full map. It shows one map done wrongly and then correctly.

## Output

1. Day one answer (one or two sentences).
2. Workplan table: # | Hypothesis | Disproved if | Analysis | Data source | Priority | Owner | Due.
3. For a full map where code can run: the workplan file from the script, and its findings.

## Quality bar

- Every hypothesis can be proven wrong.
- Every hypothesis maps to one analysis and one data source.
- The plan starts with the tests that most change the answer.
- The script reports no finding above minor.

## Boundaries

- Not for building the tree: use `issue-tree`.
- Not for engagement phases, staffing, timeline, and fees: use `engagement-proposal`.
- Not for running the analyses: use the analysis skills, for example `market-sizing` or `unit-economics`.
- Hand off to: `insight-synthesis` after tests return.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
