---
name: pricing-strategy
description: "Sets price metric, structure, level and discount rules from value, competitors and costs. Use for pricing decisions."
---

# Pricing Strategy

Recommend how to charge, how much, and how to protect price in the market.

## Input

- The offer, target segments, competitor prices, unit costs, and pricing goals (share, margin, positioning).

## Depth

- **Quick view**: the person wants a price check. Do Method steps 2, 6 and 8 for the current price and one candidate. Say which inputs are assumptions.
- **Full strategy**: the price goes to a decision or a launch. Do every step, run the script on the candidate prices, and give the workbook.
- **Do not set a price** when the unit cost is not known, or when the offer is a consulting engagement. Use `unit-economics` or `engagement-proposal`.

## Method

1. Set the pricing objective.
2. Estimate value to the customer: price of the next best alternative, plus the value of positive differences, minus the value of negative differences.
3. Estimate willingness to pay. Name the method used: interviews, price-sensitivity survey (Van Westendorp), conjoint, or market tests.
4. Choose the price metric: per unit, per user, by usage, by outcome, or subscription.
5. Design the structure: good-better-best tiers, bundles, and add-ons.
6. Set the price level between the cost floor and the value ceiling, with reference to competitors.
7. Set discount rules: limits, approval levels, and terms.
8. Estimate the effect on volume, revenue, and margin. State the elasticity assumption.
9. Plan rollout: communication, existing customers, and monitoring.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Cost sets the floor, not the price.** Cost plus a margin ignores what the offer is worth. Start from the value ceiling and work down.
2. **Use the realised price.** Customers pay list price less discounts. Compute margin on what they pay.
3. **Every price change moves volume.** A draft that holds volume constant overstates the gain. State the volume response and where it comes from.
4. **Give the break-even volume change.** Say how much volume a rise can lose, or a cut must win, before profit falls. Compare it with the assumed change.
5. **An elasticity needs a basis.** Name the price test, the past price change or the survey. With no basis, label it [Assumption] and show a second value.
6. **Stay between floor and ceiling.** A price under the unit cost loses money on every unit. A price over the customer's value will not hold its volume.
7. **A price cut rarely pays through volume.** At a thin margin the volume needed is large. Show the figure before you recommend a cut.
8. **Competitor prices are a reference, not a rule.** Say where the price sits against them, and what difference in value explains the gap.

## Compute and check

When you can run code, write the prices to a JSON file and run the script in this skill's folder:

```bash
node scripts/pricing-strategy.mjs prices.json --out pricing.xlsx
```

The header of `scripts/pricing-strategy.mjs` gives the input format. For each candidate the script prints the realised price, margin, volume, profit, the break-even volume change, and the position between the cost floor, competitors and the value ceiling. It writes a workbook with live formulas.

- A `blocker` check means do not present that price. It is under the cost floor or over the value ceiling.
- Report each `major` check to the reader. Consider each `minor` check.
- Use the script's figures in the answer. Do not round them differently in different places.

When you cannot run code, show the working for each candidate and label the results [Estimate].

Read `references/worked-example.md` before a full strategy. It shows one price decision done wrongly and then correctly, with the figures the script returns.

## Output

1. Pricing recommendation table: Element | Recommendation | Rationale.
2. Price and tier table.
3. Impact estimate with assumptions.
4. For a full strategy where code can run: the workbook from the script, and its checks.

## Quality bar

- Price is anchored to customer value, not only cost.
- Discount rules are specific and enforceable.
- The impact estimate uses the realised price and gives the break-even volume change for each candidate.
- No recommended price has a `blocker` check.

## Boundaries

- Not for pricing a consulting engagement: use `engagement-proposal`.
- Not for unit costs and margins: use `unit-economics`.
- Not for defining segments: use `customer-segmentation`.
- Not for competitor price research: use `competitor-benchmark`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
