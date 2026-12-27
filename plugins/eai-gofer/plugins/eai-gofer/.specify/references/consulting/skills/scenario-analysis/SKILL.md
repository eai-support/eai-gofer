---
name: scenario-analysis
description: "Builds 3 to 4 consistent future scenarios from key uncertainties, with signposts and impacts. Use to plan under uncertainty."
---

# Scenario Analysis

Describe a few coherent futures, test the plan in each, and find moves that work in all of them.

## Input

- The decision or plan, its time horizon, and the main external drivers (from `pestel-scan` if available).

## Depth

- **Quick view**: the person wants to see the range of outcomes. Do Method steps 1 to 4 and 6 for three scenarios. Give the driver table and the outcome of each.
- **Full analysis**: the plan goes to a decision. Do every step, run the script, and give the workbook.
- **Do not build scenarios** to test one assumption, or when no decision depends on the result. Use `sensitivity-analysis` to test one assumption at a time.

## Method

1. List driving forces. Rate each by impact and uncertainty.
2. Choose the two most impactful and uncertain forces. Cross them in a 2x2 to get four scenarios. Low, base, and high cases are acceptable only if all drivers move together in each case.
3. Give each scenario a name and a short narrative.
4. Set the value of every key driver in each scenario so they move together consistently.
5. Define signposts: early signals that show which scenario is unfolding.
6. Estimate the impact of each scenario on the plan or the financials.
7. Classify moves: no-regret (work in all scenarios), hedges, and options to trigger later.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A scenario moves several drivers.** If two scenarios differ on one driver only, that is a sensitivity. Ask what else changes in that future and set those drivers too.
2. **Name the future, not the size.** "Low, base, high" says nothing about the cause. "Crowded grid" tells the reader what to watch for.
3. **The base is a middle.** If every other scenario is worse than the base, the plan assumes the best case. Add a better scenario or rename the base.
4. **Probabilities sum to 1.** They are judgments. Label them [Estimate] and say who gave them. Do not give a weighted value when they do not sum to 1.
5. **A weighted value is not a forecast.** No scenario produces it. Show it beside the spread, the worst case and the base, not in place of them. Say whether it is above or below the base: a base above the weighted value overstates what the plan can expect.
6. **Three to five scenarios.** Two give a contrast with no middle. More than five cannot be told apart, and the reader stops reading.
7. **Each scenario needs a signpost.** A scenario with no early signal cannot trigger a move. Name one fact to watch for each.
8. **Say what the plan does in the bad case.** A scenario where the plan fails is the finding. Do not drop it to tidy the table.

## Compute and check

When you can run code, write the scenarios to a JSON file and run the script in this skill's folder:

```bash
node scripts/scenario-analysis.mjs scenarios.json --out scenarios.xlsx
```

The header of `scripts/scenario-analysis.mjs` gives the input format. The model is one formula over named drivers, with + - * / and parentheses. Every scenario sets every driver. The script prints the outcome of each scenario, the best and the worst, the spread, the probability-weighted value when probabilities are given, and its checks. It writes a workbook with live formulas.

- A `blocker` check means do not present the weighted value: the probabilities do not sum to 1. Fix the input first.
- Report each `major` check to the reader: scenarios that differ on one driver only, a base that is the best or the worst case, fewer than three or more than five scenarios, or a scenario below the threshold.
- Consider each `minor` check.
- Use the script's figures in the answer. Do not round them differently in different places.

When you cannot run code, show the working for each scenario and label the results [Estimate].

Read `references/worked-example.md` before a full analysis. It shows one analysis done wrongly and then correctly, with the figures the script returns.

## Output

1. Scenario matrix with names and narratives.
2. Driver table: Driver | Scenario values.
3. Impact table and signposts.
4. No-regret moves, hedges, and options.
5. For a full analysis where code can run: the workbook from the script, with the spread and the weighted value.

## Quality bar

- Drivers within a scenario are consistent with each other.
- Scenarios are plausible, distinct, and decision-relevant.
- No `blocker` check remains, and each `major` check is reported.

## Boundaries

- Not for changing one variable at a time: use `sensitivity-analysis`.
- Not for macro trend scanning: use `pestel-scan`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
