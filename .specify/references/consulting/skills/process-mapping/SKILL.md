---
name: process-mapping
description: "Maps one process end to end, finds waste and root causes, and designs the future state. Use to fix a slow or costly process."
---

# Process Mapping

Show how one business process works today, why it underperforms, and how it should work.

## Input

- The process to map, where it starts and ends, and data on volumes, times, errors, and costs. Interview or workshop notes help.

## Depth

- **Quick view**: the person wants a first picture today. Do Method steps 1 to 3. Say which times are not measured.
- **Full map**: the process will be redesigned. Do every step, run the script, and give its files.
- **Do not map the process** for the customer's view of it (use `customer-journey-map`) or a redesign around AI (use `ai-workflow-redesign`). Say so.

## Method

1. Set boundaries: the trigger that starts the process, the output that ends it, and what is out of scope.
2. Build a SIPOC: suppliers, inputs, 5 to 7 high-level steps, outputs, and customers.
3. Map the current state step by step: role, action, hand-off, and the system or document used.
4. Measure each step: volume, touch time, waiting time, and error or rework rate. Total the elapsed time and the share that adds value for the customer.
5. Find waste: waiting, rework, extra hand-offs, extra approvals, duplicate data entry, and idle capacity.
6. For the top 3 pain points, find root causes with 5 whys or a fishbone diagram.
7. Design the future state: remove, combine, and simplify steps before you automate them. Note role changes as input to `change-plan`. If AI will take on tasks, stop after the root causes and hand the current state to `ai-workflow-redesign`.
8. List improvements with their expected effect on time, cost, and quality.

## Judgment rules

1. **Map what happens, not the procedure.** The manual shows no rework and no waiting. Follow real cases.
2. **The wait is the process.** A map with touch times only shows a fast process that customers call slow. Measure the wait before each step.
3. **Follow the "No".** A decision with one way out hides the rework path, where the time goes. Label two or more outcomes.
4. **Two arrows out of a task is a hidden decision.** Make the rule its own step and name who decides.
5. **A hand-off is a queue.** Work waits each time it moves to another role. Count the hand-offs.
6. **One role does each step.** "Customer service" does nothing; an agent does. A step with two roles is two steps and a hand-off.
7. **A loop needs an exit and a rate.** State what share of items go round again. The time totals count each step once.

## Compute and check

When you can run code, write the steps to a JSON file and run:

```bash
node scripts/process-mapping.mjs process.json --out process.xlsx
```

The header of `scripts/process-mapping.mjs` gives the input format. The script checks for: a dead end, a step that nothing leads to, a decision with fewer than two labelled outcomes, a task with two ways out, a loop with no exit, a step with no actor, and times that are partial or have no wait. It counts the hand-offs and, with times, totals touch, wait and elapsed time for one pass. It writes the workbook, a Mermaid flowchart with a lane for each role (`.mmd`) and the current-state table (`.csv`).

- A `blocker` finding means do not present the map.
- Report each `major` finding to the reader, or fix it.
- A `minor` finding is a point to consider, and often a pain point.

The script cannot judge whether the map shows what people do.

When you cannot run code, trace each step by hand, forward to an end and back to the start.

Read `references/worked-example.md` before a full map.

## Output

1. SIPOC table.
2. Current-state table: Step | Role | Action | Hand-off to | Touch time | Wait time | Error rate | Adds value (Y/N) | Pain point.
3. Root causes for the top pain points.
4. Future-state steps and an improvement list: Improvement | Effect | Effort | Owner.
5. Optional: a Mermaid flowchart where it renders.
6. For a full map where code can run: the script's files and findings.

## Quality bar

- Times and volumes come from data or are labelled.
- Root causes are checked against data, and explain why a problem happens, not what the symptom is.
- The script reports no blocker and no major finding.

## Boundaries

- Not for firm-wide activity costs: use `value-chain`.
- Not for redesigning a workflow around AI: use `ai-workflow-redesign`.
- Not for the records, states, and actions a process uses: use `business-object-map`.
- Not for the customer's view of the journey: use `customer-journey-map`.
- Not for organisation design: use `operating-model`.
- Not for valuing an improvement that needs investment: use `business-case`.
- Not for helping people adopt the new process: use `change-plan`.
- Not for sequencing improvements: use `implementation-roadmap`.
- Not for who approves each step: use `raci-builder`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
