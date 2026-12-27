---
name: market-sizing
description: "Estimates TAM, SAM and SOM by top-down and bottom-up triangulation. Use to size a market or opportunity."
---

# Market Sizing

Estimate how big a market is, how much of it is reachable, and how much is winnable.

## Input

- The product or service, target customers, geography, year, and currency.

## Depth

- **Quick view**: the person wants a rough number today. Do every Method step with the inputs you have, label each unsourced input, and give the table.
- **Full sizing**: the number goes into a plan or a funding case. Source each input, run the script, and give the workbook.
- **Do not size the market** when the question is which customers to serve (use `customer-segmentation`), or when the decision does not depend on the size. Say so.

## Method

1. Define the market: product, customer, geography, year, value or volume.
2. TAM: total demand for the need. SAM: the part the offer and channels can serve. SOM: the share you can win in 3 to 5 years, based on share benchmarks.
3. Top-down: total spend x relevant share.
4. Bottom-up: number of customers x adoption rate x purchase frequency x price.
5. Triangulate. Both routes must estimate the same thing: the TAM. If the two results differ by more than 25%, explain why and adjust.
6. Give a range (low, base, high) and the growth rate (CAGR) with drivers.
7. Source every input or label it [Assumption].

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Size the need, not the category.** "Business software" is not the market for a payroll product. The first top-down factor must be narrowed to the need.
2. **Keep the two routes independent.** If the bottom-up count is taken from the top-down total, there is one route, not two.
3. **Agreement is not proof.** Two routes that share an input agree by construction. Say which inputs are shared.
4. **Do not average a disagreement.** When the routes differ by more than 25%, find the factor that causes the gap. Then choose a route and give the reason.
5. **SOM needs a benchmark.** A share above 20% of the serviceable market needs a named example of a company that reached it.
6. **A range must support a decision.** If the high figure is more than five times the low figure, find the factor that drives the spread and narrow it first.
7. **One year, one currency, one unit.** Do not mix revenue with volume, or annual with monthly amounts.
8. **Say when the figure is mostly assumption.** If more than half of the inputs are assumptions, say so next to the figure, and name the one to verify first.

## Compute and check

When you can run code, write the factors to a JSON file and run the script in this skill's folder:

```bash
node scripts/market-size.mjs market.json --out market-size.xlsx
```

The header of `scripts/market-size.mjs` gives the input format. The script multiplies the factors of each route, measures the gap between the routes, computes TAM, SAM and SOM at low, base and high, applies the growth rate, and prints its checks. It writes a workbook with live formulas.

- A `blocker` check means an input has no source and no label. Fix it before you present.
- Report each `major` check to the reader in the reconciliation note.

When you cannot run code, show each multiplication and label the results [Estimate].

Read `references/worked-example.md` before a full sizing. It shows one sizing done wrongly and then correctly, with the figures the script returns.

## Output

1. Driver tree for each method.
2. Table: Measure | Low | Base | High | Key assumptions | Sources.
3. Reconciliation note and growth outlook.
4. For a full sizing where code can run: the workbook from the script, and its checks.

## Quality bar

- Units, year, and currency are stated.
- Every number traces to a source or a labeled assumption.
- The gap between the two routes is stated as a percentage.
- No `blocker` check remains.

## Boundaries

- Not for defining customer segments: use `customer-segmentation`.
- Not for flexing assumptions: use `sensitivity-analysis`.
- Hand off to: `growth-strategy`, `business-case`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
