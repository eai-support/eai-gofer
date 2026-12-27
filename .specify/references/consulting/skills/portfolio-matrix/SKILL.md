---
name: portfolio-matrix
description: "Places existing units on a growth-share or nine-box matrix with invest, hold or exit roles. Use for portfolio allocation."
---

# Portfolio Matrix

Decide how to allocate resources across existing business units or product lines.

## Input

- A list of units or products with revenue, profit, market growth, and market share data.

## Depth

- **Quick view**: the person wants a first placement. Score each unit on the two axes, place it, and label each score with no data [Estimate].
- **Full matrix**: the matrix supports an allocation decision. Do every step, run the script, and give the workbook.
- **Do not build a matrix** for fewer than 3 units: compare them directly with `strategic-options`. To find new growth avenues, use `growth-strategy`.

## Method

1. Choose the matrix:
   - Growth-share (BCG): market growth vs. relative market share. Quadrants: stars, cash cows, question marks, dogs.
   - Nine-box (GE-McKinsey): industry attractiveness vs. business strength, each a weighted score of stated factors.
2. Compute axis values for each unit and state the method and weights.
3. Place each unit. Size each bubble by revenue.
4. Assign a role: invest to grow, hold, harvest, or divest.
5. Check portfolio balance: do cash generators fund growth units?

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Fix the criteria and weights before you score.** A change made after the placement is known steers the result. If you change one, say so and show both placements.
2. **Weights on an axis sum to 1.** If they do not, the axis score is not on the scale and the thresholds do not apply.
3. **Every score has a basis.** Give the data or the source for each score. A score with no basis is an opinion.
4. **One heavy criterion is the whole axis.** If one criterion carries more than half of the weight, say that the axis is in effect that criterion, or spread the weight.
5. **One full cell tells you nothing.** If every unit lands in one cell, the criteria do not tell the units apart. Change the criteria or the thresholds, and say why.
6. **A unit near a boundary has no firm place.** Say that the placement is not robust, and test the scores that decide it.
7. **The role does not come from history or size.** A large or old unit is not strong for that reason. The cell gives a starting role; strategy confirms it.
8. **Show where the money sits.** Give the share of total size in each cell. A portfolio with most of its revenue in weak cells is the finding.

## Compute and check

When you can run code, write the criteria, weights, scores and sizes to a JSON file and run the script in this skill's folder:

```bash
node scripts/portfolio-matrix.mjs portfolio.json --out portfolio-matrix.xlsx
```

The header of `scripts/portfolio-matrix.mjs` gives the input format. The script prints the weighted score of each unit on each axis, its cell, a starting role, its rank, the share of total size in each cell, and its checks. It writes a workbook with the scores, the basis of each score and a chart data table.

- A `blocker` check means do not present the matrix. The weights on an axis do not sum to 1.
- Report each `major` check to the reader: a score with no basis, all units in one cell, a unit near a cell boundary, or fewer than 3 units.
- Consider each `minor` check, such as one criterion that carries most of the weight.
- Use the script's figures in the answer. Do not round them differently in different places.

When you cannot run code, show the weighted sum for each unit on each axis and label the results [Estimate].

Read `references/worked-example.md` before a full matrix. It shows one matrix done wrongly and then correctly, with the figures the script returns.

## Output

1. Table: Unit | X value | Y value | Revenue | Position | Role | Rationale.
2. Portfolio balance note and top reallocation moves.
3. Chart data ready for `data-visualization`.
4. For a full matrix where code can run: the workbook from the script, and its checks.

## Quality bar

- Axis definitions and thresholds are stated.
- Roles follow from position and strategy, not from history.
- Each score has a basis, each unit near a boundary is named, and no `blocker` check remains.

## Boundaries

- Not for finding new growth avenues: use `growth-strategy`.
- Not for drawing the chart: use `data-visualization`.
- Not for ranking AI uses: use `ai-opportunity-scan`.
- Not for scale or stop decisions on AI pilots: use `pilot-to-scale-review`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
