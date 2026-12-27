---
name: unit-economics
description: "Calculates per-unit economics: contribution margin, CAC, LTV, CAC payback and breakeven. Use to test if a business model makes money."
---

# Unit Economics

Show whether each unit or customer makes money, and which levers matter most.

## Input

- Price, variable costs, acquisition spend, retention or churn, and fixed costs.

## Depth

- **Quick view**: the person wants to know if one unit makes money. Do Method steps 1 to 5 for one unit and give the ratio table. Say which inputs are assumptions.
- **Full analysis**: the result goes to a funding, pricing or growth decision. Do every step for each segment or product, run the script, and give the workbook.
- **Do not compute unit economics** for a forecast over several years, or to justify one investment. Use `financial-model` or `business-case`.

## Method

1. Define the unit: order, customer, store, seat, or another unit.
2. Build the unit waterfall: revenue per unit, minus variable costs (goods, fulfillment, payment, support), equals contribution margin.
3. CAC = fully loaded sales and marketing spend / new customers in the same period.
4. LTV = average revenue per period x contribution margin % x expected lifetime in periods. Expected lifetime is about 1 / churn rate. Discount if periods are long. If you use gross margin instead (common in software), say so.
5. LTV to CAC ratio, and CAC payback in months = CAC / (monthly revenue per customer x the same margin %).
6. Breakeven volume = fixed costs / contribution per unit.
7. Show cohorts if the data allows, because blended averages hide decay.
8. Name the 3 levers with the biggest effect.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Lifetime value is built on margin, not revenue.** Revenue is not what the customer leaves behind. Take variable costs out first.
2. **State the churn basis.** A monthly rate of 3% and a yearly rate of 3% give lifetimes 12 times apart. Say which it is, and use the same period as the revenue.
3. **Load the acquisition cost fully.** Add sales salaries, commission and onboarding to the marketing spend. Divide by the customers won in the same period.
4. **A ratio under 1 is the finding.** The segment loses money on each customer it wins. Lead with it. Do not adjust inputs to lift it.
5. **A ratio under 3 is thin.** Say what would lift it: price, variable cost, churn or acquisition cost.
6. **Give the payback, not only the ratio.** A high ratio with a long payback still needs cash. State the threshold you test against.
7. **Do not report a blended figure alone.** A healthy average can hide a segment that loses money. Show each segment beside it.
8. **Lifetime from churn is an estimate.** It assumes churn stays constant. Label it [Estimate] when the business is young.

## Compute and check

When you can run code, write the inputs to a JSON file and run the script in this skill's folder:

```bash
node scripts/unit-economics.mjs units.json --out unit-economics.xlsx
```

The header of `scripts/unit-economics.mjs` gives the input format. For each segment the script prints contribution margin, CAC, lifetime, LTV on margin, LTV to CAC and CAC payback in months. It also prints the blended figures and its checks. It writes a workbook with live formulas.

- A `blocker` check means do not present the model as sound. Fix the input. If the check is a ratio under 1, report the loss as the main finding.
- Report each `major` check to the reader. Consider each `minor` check.
- Use the script's figures in the answer. Do not round them differently in different places.

When you cannot run code, show the working for each figure and label the results [Estimate].

Read `references/worked-example.md` before a full analysis. It shows one analysis done wrongly and then correctly, with the figures the script returns.

## Output

1. Unit waterfall table.
2. Ratio table: Metric | Value | Formula | Inputs and sources.
3. Lever summary.
4. For a full analysis where code can run: the workbook from the script, and its checks.

## Quality bar

- Every formula is shown with its inputs.
- CAC and LTV use the same customer definition and period.
- Lifetime value uses contribution margin, and the churn basis is stated.
- Each segment is shown beside the blended figure, and each `blocker` check is fixed or is the lead finding.

## Boundaries

- Not for multi-year projections: use `financial-model`.
- Not for flexing inputs: use `sensitivity-analysis`.
- Hand off to: `pricing-strategy`, `business-case`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
