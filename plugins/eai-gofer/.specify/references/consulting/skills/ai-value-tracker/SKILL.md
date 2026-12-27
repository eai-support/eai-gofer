---
name: ai-value-tracker
description: "Sets an AI use's baseline and attribution before launch, then reports realized ROI. Use to prove an AI pilot's ROI."
---

# AI Value Tracker

Prove what an AI use returns, with numbers that a finance team accepts.

## Input

- The AI use, its business case or target, the measures that matter, data from before launch, and data since launch.

## Depth

- **Quick view**: give planned value, actual value, the realisation rate and cost to date. Say which figures have no source.
- **Full report**: the report goes to finance. Do every step, run the script, and give the workbook.
- **Do not report realised value** when no baseline exists: say so and give the measurement plan only. For a forecast case, use `business-case`.

## Method

1. Choose 3 to 5 measures: one financial result, one or two operating measures such as cycle time, volume, or error rate, and one adoption measure.
2. Set the baseline from data before launch over a comparable period. Note seasonal effects and one-off events.
3. Before launch, choose the attribution method, strongest first: a randomized comparison group, a phased start across teams, a matched comparison group, or the trend before launch projected forward. Compare changes, not levels, and check that the groups moved together before launch. State the limits.
4. Agree the measure owners, data sources, and reporting cadence with finance.
5. Report results: actual against baseline and target, and all costs to date, one-off and running, including AI running costs.
6. Separate capacity from captured value. Use `ai-value-capture-plan` output when it exists. Count only captured value as a return.
7. Compute the return on captured value only: net value is captured value minus all costs to date; ROI is net value divided by costs; payback is the month when cumulative captured value first exceeds cumulative cost. If costs to date are zero, report ROI as N/A and say why. If value has not yet passed cost, report payback as not reached and give a labeled [Estimate] month only when the trend supports one.
8. State what the results show against the target. For a scale, fix, or stop decision on this or any pilot, use `pilot-to-scale-review`.

## Judgment rules

1. **No dated baseline, no claim.** Without a fixed starting point, the change cannot be shown to come from the AI.
2. **Keep each definition fixed.** If a definition changes after the baseline, restate the baseline on the new definition.
3. **Every actual has a source.** Name the system or report, so that finance can check it.
4. **A missing period is not a good period.** Count it as zero and say that it is missing.
5. **Value needs usage behind it.** Value in a period with no usage figure may have another cause.
6. **Report against the plan.** Value above zero is not value on plan. Give the variance and the realisation rate.
7. **A run of weak periods is a trigger.** Realisation under 70% for three periods running needs a fix or `pilot-to-scale-review`.
8. **Forecast at the current run-rate.** Do not assume that the plan's later periods arrive.

## Compute and check

When you can run code, write the baseline, the plan and the actuals to a JSON file and run:

```bash
node scripts/value-tracker.mjs tracker.json --out value-tracker.xlsx
```

The header of `scripts/value-tracker.mjs` gives the input format. Give captured value only, in money. The script prints the variance by period and in total, the realisation rate, the run-rate, the forecast at that run-rate, net value to date, the period in which value passes cost, and its checks. It writes a workbook with live formulas.

- `blocker`: do not present. There is no dated baseline.
- `major`: tell the reader. Examples: a changed definition, no source, missing periods, no usage figure, a run of weak periods.
- `minor`: consider.

When you cannot run code, show the working for each period and label the results [Estimate].

Read `references/worked-example.md` before a full report. It shows one report done wrongly and then correctly.

## Output

1. Measurement plan: Measure | Definition | Baseline | Target | Source | Owner | Cadence.
2. Value report: Measure | Baseline | Actual | Target | Change.
3. Return summary: Captured value | Capacity (not counted) | Costs | Net value | ROI | Payback month.
4. Results against the target.
5. For a full report where code can run: the workbook from the script, and its checks.

## Quality bar

- The baseline and attribution method are fixed before launch, or the report says that only a trend method was possible.
- Costs include AI running costs, not only the first investment.
- Every actual has a source, and no `blocker` check remains.

## Boundaries

- Not for a KPI tree or dashboard design: use `kpi-dashboard`.
- Not for the forecast investment case: use `business-case`.
- Not for programme progress reporting: use `status-report`.
- Not for converting capacity into financial results: use `ai-value-capture-plan`.
- Not for scale, fix, or stop decisions: use `pilot-to-scale-review`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
