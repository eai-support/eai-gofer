---
name: sensitivity-analysis
description: "Flexes key drivers one or two at a time to rank impact and find where the decision flips. Use to stress-test a case."
---

# Sensitivity Analysis

Find which assumptions move the answer most, and where the answer flips.

## Input

- A model or case with an output metric (for example NPV, EBIT, or payback) and its drivers.

## Depth

- **Quick view**: the person wants to know which assumption matters most. Do Method steps 1 to 4 for the three to five largest drivers. Give the tornado table and one threshold.
- **Full analysis**: the result goes to a decision. Do every step, run the script, and give the workbook.
- **Do not flex one driver at a time** when the drivers move together, or when there is no model to flex. Use `scenario-analysis` for drivers that move together, and `financial-model` to build the model first.

## Method

1. List the drivers of the output metric.
2. Set a realistic low and high value for each driver from history, benchmarks, or expert range. Do not use a flat plus or minus 10% unless no better range exists.
3. Flex one driver at a time. Record the change in output.
4. Rank drivers by output swing (tornado).
5. For the top two drivers, build a two-way table.
6. Find thresholds, for example: "NPV turns negative if price falls below X."
7. Flag drivers that move together. Send those to `scenario-analysis`.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **The same percentage on every driver ranks the formula, not the risk.** A driver matters when it is uncertain and the output depends on it. Give each driver its own range.
2. **Every range has a basis.** Say where each low and high comes from: history, a benchmark, a quote, or a named expert. A range with no basis is a guess.
3. **Ranges are rarely symmetric.** Costs overrun more often than they underrun. Volumes miss more often than they beat. Set the low and the high separately.
4. **Give the threshold, not only the swing.** The reader decides on the value at which the answer flips. State it in business terms: "The site loses money below 1,424 members."
5. **Say whether the threshold is plausible.** A break-even value inside the range is a risk to the decision. One far outside the range is comfort. Say which.
6. **Name the driver that holds most of the swing.** When one driver holds more than half, the analysis is about that driver. Verify its range first.
7. **One at a time understates joint moves.** Price and volume move together. Flag the pair and send it on. Do not add the swings.
8. **Flex the inputs, not the result.** "Profit 10% lower" tests nothing. Move a driver that a person can observe.

## Compute and check

When you can run code, write the model and the ranges to a JSON file and run the script in this skill's folder:

```bash
node scripts/sensitivity-analysis.mjs model.json --out sensitivity.xlsx
```

The header of `scripts/sensitivity-analysis.mjs` gives the input format. The model is one formula over named drivers, with + - * / and parentheses. The script prints the base output, the tornado table ranked by swing, each driver's share of the total swing, the break-even value of each driver where one exists, a two-way table for the top two drivers, and its checks. It writes a workbook with live formulas.

- A `blocker` check means do not present the analysis: every range is the same percentage and none has a basis. Set real ranges first.
- Report each `major` check to the reader: a range with no basis, one driver that holds most of the swing, or a break-even value inside a range.
- Consider each `minor` check.
- Use the script's figures in the answer. Do not round them differently in different places.

When you cannot run code, show the output at the low and the high of each driver with the working, and label the results [Estimate].

Read `references/worked-example.md` before a full analysis. It shows one analysis done wrongly and then correctly, with the figures the script returns.

## Output

1. Tornado table: Driver | Low value | High value | Output at low | Output at high | Swing | Rank.
2. Two-way table for the top two drivers.
3. Threshold table and a one-paragraph insight.
4. For a full analysis where code can run: the workbook from the script, and its checks.

## Quality bar

- Ranges are justified, not arbitrary.
- Thresholds are stated in business terms.
- No `blocker` check remains, and each `major` check is reported.

## Boundaries

- Not for coherent multi-driver futures: use `scenario-analysis`.
- Not for building the model: use `financial-model`.
- Not for the base breakeven volume of a unit: use `unit-economics`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
