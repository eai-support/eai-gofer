---
name: ai-bootcamp-design
description: "Plans a 1 to 5 day AI bootcamp or workshop where staff build a use on their own data, ending in go or no-go. Use before funding."
---

# AI Bootcamp Design

Plan a short, hands-on working session that tests one AI use on the client's own data and ends in a decision.

## Input

- The priority use (from `ai-opportunity-scan` when it exists), its business owner, the data it needs, the people available, and the decision the bootcamp must support.

## Depth

- **Quick view**: give the charter only: the decision, the measure, the baseline, the target, the go threshold, and the readiness items due before day 1.
- **Full design**: the use, the owner and the dates are set. Do every step.
- **Do not design a bootcamp** when no use is chosen (use `ai-opportunity-scan`), when the aim is general AI training (use `ai-workforce-plan`), or when the use already runs as a pilot (use `pilot-to-scale-review`). Say so.

## Method

1. State the one decision the bootcamp supports, for example fund, change, or stop the use.
2. Set the success criteria before day 1: the measure, its baseline, the target, and the minimum result for a go.
3. Confirm data access and approvals in advance: sample data, privacy checks, and the systems needed. If data or approvals are not ready, move the date.
4. Choose the team: the business owner, 2 to 4 people who do the work today, and a builder who can make a working prototype.
5. Plan each day as a timed agenda: understand the work, build, try real cases, measure, and decide.
6. Plan the trial: a stated number of real cases with known answers, held out from the build. Time the same cases done today's way as the baseline. Count errors by severity. Any critical error is a no-go.
7. Plan the closing session: show the prototype working, compare results with the criteria, and record the go or no-go decision with owners.
8. Plan the next step after a go: the next owner, the workflow redesign, and how value will be tracked.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A demo is not a result.** A first draft ends with a showcase on cases the team chose. The decision rests only on the held-out cases, scored against the threshold.
2. **Fix the threshold before anyone sees a result.** A threshold set on the last day lands just below what was achieved. Put the go threshold, and the result that means stop, in the charter. The business owner signs it.
3. **No baseline, no decision.** "Faster than today" needs today's time and error rate on the same cases. Where no baseline exists, plan time for people to do the trial cases by hand.
4. **Data access sets the date.** Most failed bootcamps spend the first days waiting for an extract or a privacy approval. Give each readiness item an owner and a due date. If one is open five working days before day 1, move the date.
5. **Sample the trial cases as work arrives.** Cases the team picks are the easy ones. Take them from a real period, with the hard and the untidy ones. Below about 30 cases, call the result indicative.
6. **An accuracy average hides the error that matters.** 95% correct with one wrong payment is a no-go. Agree with the owner what a critical error is before the trial.
7. **The person who decides is in the room at the close.** "We will report to the steering group" is no decision. Name who decides. Make stop and change real options.
8. **One use for each bootcamp.** Three uses in five days give three demos and no measured result.

Read `references/worked-example.md` before a design goes to the sponsor. It shows one bootcamp done wrongly and then correctly.

## Output

1. Bootcamp charter: Decision | Use | Success criteria | Baseline | Target | Go threshold.
2. Readiness checklist: Item | Owner | Status | Due before day 1.
3. Day-by-day agenda: Day | Session | Purpose | Who | Output.
4. Trial template: Case | Expected result | AI result | Time with AI | Time today | Error severity.
5. Decision record: Decision | Evidence | Owner | Next step.
6. The charter also names who decides, the result that means stop, and what counts as a critical error.

## Quality bar

- The success criteria and go threshold are set before the work starts.
- The trial uses held-out real cases, or a labelled sample, and the same cases done today's way.
- The agenda ends in a decision by a named person, not in a demo.

## Boundaries

- Not for choosing which use to test: use `ai-opportunity-scan`.
- Not for redesigning the full workflow after a go: use `ai-workflow-redesign`.
- Not for a multi-month rollout plan: use `implementation-roadmap`.
- Not for the proposal that sells the bootcamp: use `engagement-proposal`.
- Not for pilots already running: use `pilot-to-scale-review`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
