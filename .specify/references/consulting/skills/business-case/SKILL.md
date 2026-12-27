---
name: business-case
description: "Builds an investment case against a base case with NPV, IRR, payback and the funding ask. Use to justify funding a decision."
---

# Business Case

Show whether an investment is worth making, compared with not making it.

## Input

- The proposed initiative, the base case, cost and benefit estimates or cash flows (from `financial-model` if one is built), the discount rate, the hurdle rate, and the time horizon.

## Depth

- **Quick view**: the person wants a number today. Do Method steps 1 to 6 and give the one-page case. Say which inputs are assumptions.
- **Full case**: the case goes to a funding decision. Do every step, run the script, and give the workbook.
- **Do not build a case** when the spend is already committed, when there is one option and no base case to compare it with, or when the benefit cannot be stated in money. Say so, and offer `decision-memo` or `strategic-options`.

## Method

1. State the decision and the options, including the base case. The base case is what happens with no investment. It is rarely "nothing changes": costs rise, systems age, and customers leave.
2. Use the incremental view: project cash flows minus base case cash flows.
3. List costs: one-off (capex, implementation) and ongoing (opex).
4. List benefits: revenue, cost savings, avoided costs or risks, and non-financial benefits.
5. Phase costs and benefits over time, including ramp-up.
6. Compute NPV at the discount rate, IRR, and payback. Do not do this arithmetic by hand when you can run code: use the script in "Compute and check". Compare IRR with the hurdle rate. Rank exclusive options by NPV, because IRR can mislead when options differ in size or cash flows change sign.
7. State key assumptions with confidence levels.
8. Summarize the main risks and link to the risk register.
9. State the ask: amount, phasing, decision gates, and owner.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Time saved is not money saved.** Hours saved become a cash benefit only when a cost leaves the budget or the hours produce revenue. Say which, and name who removes the cost. If neither applies, list the time as a non-financial benefit.
2. **Count each benefit once.** A cost saving and the margin it creates are the same money.
3. **Leave sunk costs out.** Money already spent is the same in every option.
4. **Give the run costs.** A case with no cost after period 0 is missing licences, support, or people.
5. **Benefits ramp.** Full benefit in the first period after spend is rare. Show the ramp and say what drives it.
6. **Say where the rate comes from.** Use the organisation's own discount rate. If none is given, label yours [Assumption].
7. **A positive NPV is not the answer.** State how far benefits can fall, and how late they can arrive, before the case fails.
8. **A weak case is a valid result.** If NPV is negative, say so and say what would have to change. Do not adjust inputs to make it pass.

## Compute and check

When you can run code, write the cash flows to a JSON file and run the script in this skill's folder:

```bash
node scripts/business-case.mjs case.json --out business-case.xlsx
```

The header of `scripts/business-case.mjs` gives the input format. The script prints NPV, IRR, payback, discounted payback, the benefit to cost ratio, the share of benefits needed to break even, four sensitivity cases, and its checks. It writes a workbook with live formulas, so the reader can change an input and see the result.

- A `blocker` check means do not present the case. Fix the input first.
- Report each `major` check to the reader in the Risks part.
- Use the script's figures in the answer. Do not round them differently in different places.

When you cannot run code, show the working for each period and label the results [Estimate].

Read `references/worked-example.md` before a full case. It shows one case done wrongly and then correctly, with the figures the script returns.

## Output

1. One-page case: Decision, Recommendation, Ask, NPV, IRR, Payback, Key assumptions, Risks, Non-financial benefits.
2. Cash flow table by period: Costs | Benefits | Net | Cumulative.
3. For a full case where code can run: the workbook from the script, and its checks.

## Quality bar

- Benefits are incremental to the base case, with no double counting.
- The discount rate and its basis are stated.
- The answer states the benefit shortfall and the delay at which the case fails.
- No `blocker` check remains.

## Boundaries

- Not for building the model mechanics: use `financial-model`.
- Not for the detailed risk register: use `risk-assessment`.
- Not for turning AI time savings into P&L results: use `ai-value-capture-plan`.
- Not for the realized return after launch: use `ai-value-tracker`.
- Hand off to: `decision-memo`, `sensitivity-analysis`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
