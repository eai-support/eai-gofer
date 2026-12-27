---
name: vrio-analysis
description: "Tests resources and capabilities for Value, Rarity, Imitability and Organization. Use to find sustainable strengths."
---

# VRIO Analysis

Judge which resources and capabilities give a lasting competitive advantage.

## Input

- A list of the firm's resources and capabilities, or enough context to draft one.

## Depth

- **Quick view**: the person names a few resources and wants a verdict today. Test those, with the evidence given. Write "not known" where there is none.
- **Full analysis**: the result will guide where to invest. List 8 to 12 candidates and do every step.
- **Do not run VRIO** when the question is how the firm compares with peers on measures (use `competitor-benchmark`), where its costs sit (use `value-chain`), or what its overall position is (use `swot-analysis`). Say so.

## Method

1. List 8 to 12 candidates: tangible (assets, locations), intangible (brand, IP, data), and organisational (processes, culture, relationships).
2. For each, answer with evidence:
   - Valuable: does it raise customer value or lower cost?
   - Rare: do few competitors have it?
   - Inimitable: is it costly or slow to copy or substitute?
   - Organised: is the firm set up to capture its value?
3. Classify the result:
   - Not valuable: competitive disadvantage.
   - Valuable, not rare: parity.
   - Valuable and rare, easy to copy: temporary advantage.
   - Valuable, rare, hard to copy, not organised: unused advantage.
   - All four: sustained advantage.
4. Recommend: protect, build, exploit, or stop investing.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Rare needs a named competitor that lacks it.** Name the main rivals and say which of them have the resource. If two of three have it, it is not rare. If you do not know, write "not known" and what to check. Do not write Yes.
2. **Valuable needs a price or a cost.** Show that customers pay more, buy more, or that a cost is lower, with a figure. "An experienced team" with no effect on price, win rate or cost is not shown to be valuable.
3. **Hard to copy needs a barrier and a time.** Name what stops a rival: a lease, a licence, years of data, a contract. Say what copying would cost and how long it would take. Check substitutes too: a rival that reaches the same result another way has no need to copy.
4. **Test in order, and stop at the first No.** A resource that is not rare gets no credit for being hard to copy. Write "not tested" in the later columns.
5. **Organised means the firm captures the value today.** Evidence is a price that reflects it, an owner, a measure. Data that nobody uses is an unused advantage, not a sustained one.
6. **Expect parity.** In most firms one or two resources in ten pass all four tests. A table full of sustained advantages is flattery. If more than three pass, test Rare again.
7. **Name the resource at the level a rival could copy.** "Technology" and "great people" cannot be tested. "Routing software trained on nine years of our delivery data" can.
8. **The action follows the result.** Parity: spend to the standard and no more. Temporary: exploit now, or build a barrier. Unused: fix the organisation. Sustained: protect. "Invest" in every row is not a recommendation.

Read `references/worked-example.md` when the analysis will decide where to invest. It shows one analysis done wrongly and then correctly.

## Output

1. Table: Resource or capability | V | R | I | O | Evidence | Result | Action.
2. Short list of sustained and unused advantages.
3. For each Rare answer, the rivals that have the resource and the rivals that lack it.

## Quality bar

- Each Yes or No has evidence, not opinion.
- Capabilities are specific, not "great people".
- Every "rare" names the rivals that lack the resource, and the actions differ by result.

## Boundaries

- Not for activity costs: use `value-chain`.
- Not for the overall strategic summary: use `swot-analysis`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
