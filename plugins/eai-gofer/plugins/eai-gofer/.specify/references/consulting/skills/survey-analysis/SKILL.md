---
name: survey-analysis
description: "Analyzes survey data: sample checks, weighting, cross-tabs, significance and open-ends. Use for questionnaire results."
---

# Survey Analysis

Turn questionnaire responses into reliable, segment-level findings.

## Input

- Survey response data, the questionnaire, and the target population.

## Depth

- **Quick view**: the person wants the headline today. Do Method steps 1, 4 and 5. Give each share with its base and its margin of error, and mark tests as not run.
- **Full analysis**: the findings go to a decision. Do every step, run the script, and give the workbook.
- **Do not analyse as a survey** a handful of free-text answers (use `interview-synthesis`), or a request to group customers (use `customer-segmentation`). Say so.

## Method

1. Check the sample: size, response rate, and fit to the target population. Note quotas.
2. Clean: remove speeders, straight-liners, duplicates, and invalid answers. Report what was removed.
3. Weight to the population when the sample is skewed. State the weighting variables.
4. Report descriptive results with base sizes (n) for every figure.
5. Cross-tab by key segments.
6. Test differences: chi-square for proportions, t-test for means. Flag bases under 30 as directional. At 95% confidence, a simple random sample has a margin of error of about 1.96 x sqrt(p(1-p)/n) for a share p. With weights, use effective n = sum(w)^2 / sum(w^2). Flag results when you run many tests.
7. Without code execution, report descriptive results only and mark tests as not run.
8. Code open-ended answers into categories with counts.
9. If asked for drivers, use correlation or regression, and state that correlation is not causation.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A share has a base.** Compute each share on the people who answered that question, and print n beside it. A share of the full sample counts every blank as a "no".
2. **A gap is not a difference.** Two shares differ only when the test says so at 95%. If it does not, write "no significant difference", and do not rank the groups.
3. **Under 30 is directional.** Mark every figure on a base under 30. Do not build a finding on it.
4. **Say who did not answer.** State the response rate. When many skip one question, say so: those who skip often differ from those who answer.
5. **A mean can hide the answer.** When answers sit at both ends of a scale, or pile up at one end, give the spread and the top two box with the mean.
6. **Many tests find false differences.** At 95%, about 1 test in 20 is significant by chance. Decide which comparisons matter before you look.
7. **Give the margin of error.** A share of 61% with a margin of 7 points is "between 54% and 68%". Do not write it to a decimal place.
8. **The sample is not the population.** State who was asked. If one group is over-represented, weight the data or say that the total leans to it.

## Compute and check

When you can run code, write the specification and the responses to a file and run the script:

```bash
node scripts/survey-analysis.mjs spec.json --out survey.xlsx
```

The header of `scripts/survey-analysis.mjs` gives the input format. The responses can be rows, CSV text or a CSV file. The script prints, for each question, the base, the count and share of each answer with its margin of error at 95%, and the mean and top two box of a scale. It gives the same cut for each segment, and a two-proportion z test for each pair of groups. List the shares and differences you intend to state under `quoted` and `compare`: the script checks them. It writes a workbook with the tables as live formulas.

- A `blocker` check means do not present the figures. Fix the input first.
- Report each `major` check to the reader as a caveat on the finding it touches.
- A `minor` check is a point to consider.

The script does not weight or clean the data, it tests shares only, and it does not code open-ended answers. Those stay with you.

When you cannot run code, show the working for each share and margin of error, label them [Estimate], and mark the tests as not run.

Read `references/worked-example.md` before a full analysis. It shows one survey reported wrongly and then correctly, with the figures the script returns.

## Output

1. Sample and cleaning summary.
2. Results tables with n, percentages, and significance flags.
3. Coded open-ends: Category | Count | Example.
4. Top findings as full sentences, with caveats.
5. For a full analysis where code can run: the workbook from the script, and its checks.

## Quality bar

- Every percentage shows its base.
- Only significant differences are called differences.
- No `blocker` check remains, and each `major` check is stated as a caveat.

## Boundaries

- Not for designing the questionnaire.
- Not for interviews or focus groups: use `interview-synthesis`.
- Not for building segments: use `customer-segmentation`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
