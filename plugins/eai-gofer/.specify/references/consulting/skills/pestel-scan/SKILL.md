---
name: pestel-scan
description: "Scans political, economic, social, technological, environmental and legal trends by impact. Use for macro-environment analysis."
---

# PESTEL Scan

Find the macro trends that will help or hurt the business, and rank them.

## Input

- The business, its markets and geographies, and the time horizon.

## Depth

- **Quick view**: the person has a decision and wants the trends that bear on it. Give the three to five trends that change the decision, ranked, each with its consequence. Do not fill all six factors.
- **Full scan**: the scan feeds a strategy or a set of scenarios. Do every step, with a dated source for each trend.
- **Do not run a PESTEL** when the question is about rivalry or industry structure (use `five-forces`), about the rules one process must meet (use `compliance-obligation-map`), or about futures built on the main uncertainties (use `scenario-analysis`). Say so.

## Method

1. For each factor (Political, Economic, Social, Technological, Environmental, Legal), list 2 to 4 trends that matter to this business.
2. Give evidence for each trend, with a source.
3. Rate direction (helps or hurts), likelihood, impact (High, Medium, Low), and timing (0-2, 2-5, 5+ years).
4. Write the implication for the business in one sentence.
5. Rank trends by impact x likelihood. Keep the top 5 to 8.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A trend with no consequence for this decision is cut.** Write the implication as "so the plan must ..." or "so the cost of X rises by ...". If you cannot finish that sentence for this client, delete the row. "Inflation raises costs" is true for every firm.
2. **Do not fill six boxes to the same depth.** A factor with nothing that changes the decision gets one line: "Nothing found that changes the decision." Padding hides the two trends that matter.
3. **A trend is a change with a size and a date.** Write "the regulator requires one nurse on duty for every 20 beds from April 2027", not "regulation is tightening". A headline or a topic is not a trend.
4. **Put a figure on the effect when the inputs allow it.** Multiply the change by the client's exposure, such as beds affected x cost per bed. Show the sum and label it [Estimate]. Impact "High" with no figure is an opinion.
5. **Test each trend against the client's real exposure.** A tariff on imported steel has little effect on a firm that buys its steel at home. Rate the impact on this client, not on the economy.
6. **Keep what is decided apart from what is uncertain.** A law that has passed is a fact to plan for. An election result is an uncertainty. Mark each trend one or the other. Hand the uncertain ones to `scenario-analysis`.
7. **One trend, one row.** A carbon tax is legal, environmental and economic. Put it once, under the factor that causes it. The same trend in three boxes looks like three trends.
8. **A trend is outside the firm.** "Launch an app" is an action, and "our ageing fleet" is a weakness. Neither belongs in the scan.

Read `references/worked-example.md` when the scan supports an investment decision. It shows one scan done wrongly and then correctly.

## Output

1. Table: Factor | Trend | Evidence and source | Direction | Likelihood | Impact | Timing | Implication.
2. Top trends, ranked, with a one-line reason each.
3. One sentence that says what the top trend means for the decision.

## Quality bar

- Trends are specific to this business, not generic headlines.
- Each trend has evidence and a dated source.
- Every row that stays has a consequence for this client's decision, with a figure where the inputs allow.

## Boundaries

- Not for industry structure or rivalry: use `five-forces`.
- Not for company-level competitor facts: use `competitor-benchmark`.
- Not for AI's effect on profit pools: use `ai-disruption-assessment`.
- Not for the obligations one process must meet: use `compliance-obligation-map`.
- Hand off to: `swot-analysis` (opportunities and threats), `scenario-analysis` (key uncertainties).

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
