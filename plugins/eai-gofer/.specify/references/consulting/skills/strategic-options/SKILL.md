---
name: strategic-options
description: "Builds 3 to 5 mutually exclusive strategic alternatives and scores them on weighted criteria. Use to choose a strategy."
---

# Strategic Options

Define real alternatives, evaluate them fairly, and recommend one.

## Input

- The decision to make, and candidate ideas (from `growth-strategy`, `swot-analysis`, or the team).

## Depth

- **Quick view**: the person gives the options and wants a view today. Test that the options are real and exclude each other, state the criteria and weights, score from the facts given, and say what would change the choice.
- **Full evaluation**: the choice goes to a board. Do every step, with evidence for each score and the weight test.
- **Do not build options** when one course is already chosen and needs approval (use `decision-memo`), when the ideas can run together and need ranking (use `growth-strategy`), or when one option needs its figures (use `business-case`). Say so.

## Method

1. State the decision and agree the criteria and weights before scoring. Typical criteria: value, feasibility, risk, fit with strategy, time to impact.
2. Build 3 to 5 options that exclude each other. Always include the base case (do nothing or current plan).
3. Describe each option: what we would do, what we would stop, and what it needs.
4. For each option, write "what would have to be true" for it to succeed.
5. Score each option 1 to 5 per criterion with evidence. Compute weighted totals.
6. Test robustness: does the winner change if weights change by plus or minus 10 points?
7. Recommend one option and name the conditions that would change the choice.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Options must exclude each other.** Test each pair: can the firm do both with the money and people it has? If yes, they are not alternatives. Join them, or take the small one out as a separate decision. "Grow the core" beside "cut costs" is not a choice.
2. **No straw man.** Write the best one-sentence case for each option. If nobody would argue for an option, or it loses on every criterion, remove it. An option added to make the favourite look good misleads the reader.
3. **The base case is a real option.** Describe what happens under the current plan, with its figures. Do not score it 1 on every criterion by habit. Doing nothing is often cheap and low risk.
4. **Set the weights before the scores, and say who set them.** Weights chosen after scoring choose the answer. When the person gives none, propose them, mark them [Assumption], and ask for agreement.
5. **A score cites a fact.** A 4 for feasibility needs a reason, such as "the team has run two such launches before". Where there is no evidence, mark the cell [Assumption]. Do not hide it in a 3.
6. **A close result is a result.** When the top two totals are within 0.2 of each other, say that the scoring does not separate them. Name the one fact that would.
7. **Report the weight test honestly.** Move each weight by 10 points. If the winner changes, say which criterion decides, and let the person choose with that in view.
8. **Do not count one benefit twice.** "Value" and "fit with strategy" often reward the same fact. Define each criterion so that a fact can raise only one score.

Read `references/worked-example.md` when the choice goes to a board. It shows one evaluation done wrongly and then correctly.

## Output

1. Option descriptions.
2. Scoring matrix: Criterion | Weight | Option scores with evidence | Weighted total.
3. Recommendation, robustness result, and decision conditions.
4. A note of any option removed or joined, with the reason.

## Quality bar

- Options are distinct strategies, not variations of one.
- Criteria and weights are fixed before scoring.
- No pair of options can both be done, no option is a straw man, and the base case is scored on its merits.

## Boundaries

- Not for detailed financials: use `business-case`.
- Not for execution risks of the choice: use `risk-assessment`.
- Hand off to: `business-case`, `pyramid-structure`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
