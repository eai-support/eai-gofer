---
name: ai-value-capture-plan
description: "Plans how AI time savings become P&L results: avoided hires, redeployment, growth or cost cuts. Use before counting savings."
---

# AI Value Capture Plan

Make sure the time AI saves turns into financial results, not only into capacity that nobody uses.

## Input

- The AI uses and redesigned workflows, the time each frees by role, current headcount and hiring plans, growth plans, and budgets.

## Depth

- **Quick view**: do Method steps 1 to 3 for the largest use. Give gross value, captured value and the capture rate.
- **Full plan**: the figures go into a budget. Do every step, run the script, and give the workbook.
- **Do not build a capture plan** before the hours saved are estimated: use `ai-workflow-redesign`. To decide on funding, use `business-case`.

## Method

1. Convert time saved into capacity: hours per role per period, net of new tasks such as checking AI output. Take net hours by role from `ai-workflow-redesign` when it exists.
2. For each role, choose how the capacity is captured:
   - Avoid planned hiring or contractor spend.
   - Absorb volume growth without new cost.
   - Redeploy people to revenue or service work, with a named target.
   - Reduce cost through natural attrition or a role change.
   - Improve quality or speed, with the financial effect stated.
3. Count each hour once across capture choices. Fractions of a full-time role spread across many people are captured only if the work is pooled; say how.
4. Put each choice into the budget: the line it changes, the amount net of capture costs such as retraining, severance, or backfill, and the period with ramp-up.
5. List the decisions needed and their owners, for example a hiring freeze or a new sales target.
6. Note the effects on people and any consultation needed. Hand off people-side actions to `change-plan`.
7. Hand the captured value to `business-case` as its benefit line. If a case already exists, reconcile with it and explain each gap.

## Judgment rules

1. **Hours saved are not value.** Only hours with a route count. Show the value of hours not captured beside the captured value. Work it out from the hours with no route, at their cost per hour. It is not gross value less captured value, because redeployed hours are valued at the work they do.
2. **Apply adoption before you route.** Multiply the hours by the adoption rate, then give routes to what is left.
3. **Count each hour once.** A hire avoided and the same hours redeployed are one saving.
4. **A route needs an owner and a date.** The owner is the person whose budget line changes.
5. **Small fractions do not leave the budget.** Ten minutes a day across 200 people removes no role unless the work is pooled. Mark those hours not captured.
6. **Redeployed hours need named work with a value.** "More time for customers" is capacity.
7. **A high capture rate needs a basis.** Above the ceiling (70% unless the organisation sets one), state why.
8. **Take off the costs.** Net value is captured value minus capture costs and the run costs of the AI.

## Compute and check

When you can run code, write the use cases and their routes to a JSON file and run:

```bash
node scripts/value-capture.mjs plan.json --out value-capture.xlsx
```

The header of `scripts/value-capture.mjs` gives the input format. The script prints gross value after adoption, captured value by route, the capture rate, the value of hours not captured, net value after capture and run costs, and its checks. It writes a workbook with live formulas.

- `blocker`: do not present. The same hours are in two routes, or the routes ignore adoption.
- `major`: tell the reader. Examples: hours with no route, a route with no owner or date, a use that costs more than it captures.
- `minor`: consider.

When you cannot run code, show the working for each route and label the results [Estimate].

Read `references/worked-example.md` before a full plan. It shows one plan done wrongly and then correctly.

## Output

1. Capacity table: Role | Hours freed | New tasks | Net capacity.
2. Capture plan: Role | Capture choice | Budget line | Gross amount | Capture costs | Net amount | Period | Decision owner.
3. Reconciliation: Claimed value | Captured value | Gap | Reason.
4. For a full plan where code can run: the workbook from the script, and its checks.

## Quality bar

- Only captured value counts as a financial result. Time saved alone is labeled capacity.
- No hour is counted twice, and each amount links to a budget line and an owner.
- The value of hours not captured is shown, and no `blocker` check remains.

## Boundaries

- Not for valuing the investment: use `business-case`.
- Not for measuring results after launch: use `ai-value-tracker`.
- Not for the people-side change plan: use `change-plan`.
- Not for organization design: use `operating-model`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
