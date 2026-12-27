---
name: implementation-roadmap
description: "Plans phases, workstreams, milestones, dependencies and quick wins. Use to turn a recommendation into a plan."
---

# Implementation Roadmap

Turn the recommendation into a sequenced plan with clear milestones.

## Input

- The approved recommendation and its initiatives, operating model gaps (from `operating-model` if any), and constraints (budget, people, deadlines).

## Depth

- **Quick view**: the person wants a first sequence today. Do Method steps 1, 2, 5 and 7 and give the roadmap table. Say which dates and owners are not yet agreed.
- **Full roadmap**: the plan will be approved and run. Do every step, run the script, and give the gantt chart and the workbook.
- **Do not build a roadmap** when the person wants progress against a plan (use `status-report`), or a plan for how people take up the change (use `change-plan`). Say so.

## Method

1. Group initiatives into 3 to 6 workstreams.
2. Rank initiatives by value and effort. Do high-value, low-effort work first.
3. For each initiative, define scope, owner, start and end, deliverables, resources, and budget.
4. Set phases, for example: mobilise (0 to 3 months), scale, sustain.
5. Identify quick wins that deliver results within 90 days.
6. Map dependencies and find the critical path.
7. Set milestones and stage gates with clear exit criteria.
8. Set programme governance for the delivery period, for example a weekly delivery meeting and a monthly steering committee.

## Judgment rules

A first draft makes these errors. Check each one before you present.

1. **A milestone is a state that a third person can check.** "Training" is an activity. "All 12 shift leaders pass the practical test" is a milestone. Give each one a done criterion.
2. **Dates come from the dependencies, not from the deadline.** A first draft works back from the board date and stacks the milestones in the last month. Set each date from what must come first and the work between.
3. **Write down the dependency you assumed.** A draft lists rows in order and names no dependency. The ones left out are data and people: clean data before configuration, training before go-live.
4. **A quick win is a result that people can see.** A kick-off, a plan or a new forum is not a result. If nothing can land in 90 days, say so. Do not relabel an activity.
5. **One owner answers for each milestone.** "IT and Operations" means no one. Name one role or person.
6. **Slack is the finding.** With no slack on the longest chain, the first slip moves the end date. Name the tightest milestone and what you would cut.
7. **Every workstream shows movement.** A workstream with no milestone is not planned. People and data are the usual ones.
8. **The same people do the work.** Many milestones in one month fall on the same few people, who also run the business. Spread them, and keep clear of year end and peak season.

## Compute and check

When you can run code, write the milestones to a JSON file and run the script in this skill's folder:

```bash
node scripts/implementation-roadmap.mjs roadmap.json --out roadmap.xlsx
```

The header of `scripts/implementation-roadmap.mjs` gives the input format. The script checks: a dependency on a milestone that does not exist, a dependency cycle, a milestone dated before one it depends on, too few days for the work after a dependency, no owner or done criterion, more than 4 milestones in one month, no quick win in the first 90 days, and a workstream with no milestone. The input can set the limits. It computes the slack of each milestone, and reports the longest chain of dependencies as the critical path. It writes the workbook and `roadmap.mmd`, a Mermaid gantt chart.

- A `blocker` finding means do not present the roadmap.
- Report each `major` finding to the reader, or fix it.
- A `minor` finding is a point to consider.

The script cannot judge whether a date can be met with the people at hand, or whether a dependency is missing. That stays with you.

When you cannot run code, apply the same checks by hand: follow each dependency and compare the two dates, then count the milestones in each month.

Read `references/worked-example.md` before a full roadmap. It shows one roadmap done wrongly and then correctly.

## Output

1. Roadmap table: Workstream | Initiative | Owner | Start | End | Milestones | Depends on | Budget.
2. A text Gantt chart (a Mermaid gantt block is fine where it renders).
3. Quick wins, critical path, and stage gates.
4. For a full roadmap where code can run: the files from the script, and its findings.

## Quality bar

- Every initiative has one owner and dated milestones.
- Dependencies are explicit.
- The script reports no finding above minor.

## Boundaries

- Not for the people side of change: use `change-plan`.
- Not for permanent (run-state) governance: use `operating-model`.
- Not for progress reporting: use `status-report`.
- Not for roles and decision rights: use `raci-builder`.
- Not for risks: use `risk-assessment`. Not for KPIs: use `kpi-dashboard`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
