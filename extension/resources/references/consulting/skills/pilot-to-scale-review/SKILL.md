---
name: pilot-to-scale-review
description: "Decides scale, fix or stop for each AI pilot from value, adoption, data, controls and ownership gates. Use to choose which AI pilots to scale or kill."
---

# Pilot To Scale Review

Decide what to do with each AI pilot, so effort moves to the few that can reach everyday use.

## Input

- A list of current AI pilots with their goal, business owner, results to date, users, costs, data sources, and control status.

## Depth

- **Quick view**: one pilot. Rate the five gates from what the person tells you. Name the main blocker, the decision, and the one fact that would change it.
- **Full review**: a list of pilots with results and costs. Do every step.
- **Do not review** a use that has not run on real work: use `ai-bootcamp-design`. For a pilot with no baseline, give no scale decision: the decision is fix, and `ai-value-tracker` sets the baseline. Say so.

## Method

1. List every pilot with its goal, owner, start date, spend to date, and run cost if scaled.
2. Test each pilot against five gates, each pass, partial, or fail, with evidence:
   - Value: a measured result against a baseline and target, from `ai-value-tracker` when it exists, and expected value at full scale above the full running cost at scale.
   - Adoption: the intended users use it in their normal work, and the workflow around it is redesigned.
   - Data: the data it needs is available at full scale, with an owner and acceptable quality.
   - Controls: the required approvals and controls are in place, from `ai-governance-controls` when they exist.
   - Ownership: a business owner and a funded running budget exist.
3. Name the main reason each stalled pilot is stuck: no measured value, low adoption, data not ready, controls not cleared, no owner or budget, or the work around it was not redesigned.
4. Decide with these rules, in order. Stop: measured value is below the minimum target, or a failed gate has no fix whose remaining cost is below the expected value. Scale: Value, Data, Controls, and Ownership pass, and Adoption passes or is partial with a dated fix. Fix: all other cases, with a review date; a pilot not fixed by then stops. Compare only future costs with future value; money already spent does not count.
5. For each fix, state the action, owner, date, and the gate it clears. For each stop, state what is kept, such as data or lessons.
6. Summarise the portfolio: pilots by decision, future budget freed by stops, and the few pilots to back.

## Judgment rules

1. **A demo is not a measured result.** Praise from users, a showcase, and the supplier's "saves about 30%" all fail the Value gate. It passes with a baseline taken before, the same measure after, and a count of cases.
2. **No baseline means fix, not scale.** Do not rebuild a baseline from memory. Measure a group that does not yet use the tool, and set a review date.
3. **Judge on the run cost at scale.** Pilots run on free credits, supplier staff and volunteers. Ask for licences, usage charges, integration, support and monitoring at full volume. With that cost unknown, the Value gate is partial at best.
4. **Adoption is ordinary users in normal work.** "25 users signed up" is not adoption. Ask what share of the eligible work went through the tool last month. Volunteers overstate adoption and effect.
5. **Name who supports it after the project team leaves.** Ownership passes when one role holds the running budget, and someone answers errors, trains new users and watches quality.
6. **Most pilots should not scale.** "Fix" for all twelve decides nothing. Back the few, stop those with no route, and state the budget the stops free.
7. **A fix has one owner, one date and one gate.** "Continue and monitor" is a stop that nobody has announced.

Read `references/worked-example.md` before a review goes to a funding forum. It shows one review done wrongly and then correctly.

## Output

1. Gate table: Pilot | Owner | Value | Adoption | Data | Controls | Ownership | Main blocker.
2. Decision list: Pilot | Decision | Reason | Action | Owner | Review date.
3. Portfolio summary: Scale | Fix | Stop | Budget freed.
4. For each pilot to scale: the run cost at scale, the adoption figure, and who supports it.

## Quality bar

- Every gate rating cites evidence, not the sponsor's opinion alone.
- A pilot is scaled only when its value is measured, not forecast.
- No pilot is scaled with its run cost at scale, adoption figure or support owner unknown.

## Boundaries

- Not for finding new AI uses: use `ai-opportunity-scan`.
- Not for the organisation's overall readiness: use `ai-readiness-assessment`.
- Not for testing a new use on client data: use `ai-bootcamp-design`.
- Not for the rollout plan of the pilots that scale: use `implementation-roadmap`.
- Not for business unit portfolio roles: use `portfolio-matrix`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
