---
name: five-forces
description: "Rates industry attractiveness with Porter's Five Forces and profit-pool implications. Use to assess industry structure."
---

# Five Forces

Explain how attractive an industry is, and why, using Porter's Five Forces.

## Input

- The industry, defined by product scope and geography.

## Depth

- **Quick view**: the person names an industry and wants a view today. Rate the forces from the facts given. Write "not rated: no evidence" where there is none. Give the verdict and the one or two forces that decide it.
- **Full analysis**: the result will shape a strategy. Do every step, give evidence for each rating, and check the verdict against the industry's margin.
- **Do not run five forces** when the question is about named rivals (use `competitor-benchmark`), about macro trends (use `pestel-scan`), or about the firm's own strengths (use `vrio-analysis`). Say so.

## Method

1. Define the industry boundary first. A wrong boundary gives a wrong answer.
2. Assess each force with its drivers:
   - Rivalry: number and size of rivals, growth, fixed costs, exit barriers, differentiation.
   - Threat of new entrants: scale economies, capital needs, access to channels, regulation, brand.
   - Threat of substitutes: price and performance of alternatives, switching costs.
   - Buyer power: concentration, volume, switching costs, price sensitivity, backward integration.
   - Supplier power: concentration, uniqueness of inputs, switching costs, forward integration.
3. Rate each force Low, Medium, or High, with its trend (rising, stable, falling). A high force lowers industry attractiveness.
4. Note complementors and regulation where they shape profits.
5. Conclude on overall attractiveness and where profit pools sit in the value chain.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **A rating with no fact behind it is a guess.** Each rating cites one fact about this industry: a share, a count, a switching cost, a price change. "Buyers are price sensitive" is true of every industry. With no fact, write "not rated: no evidence" and name the data that would rate it.
2. **Say what the force does to margin.** A force is High only when you can show it moving price or cost, such as "four buyers take 60% of volume and the last tender cut price 5%". A force with no effect on margin is Low, however many drivers you can list.
3. **Five Mediums is not an analysis.** One or two forces explain most of an industry's profit. Name them. If every force is Medium, you have not found them yet.
4. **Rate the industry, not the client.** "We have a strong brand" is the client's position. A force applies to every firm inside the boundary. State the client's exposure in the Implication column.
5. **The boundary decides what is a rival and what is a substitute.** State the boundary in one sentence. A product inside it is a rival. A product outside it is a substitute. Say if a wider or narrower boundary would change the verdict.
6. **Check the verdict against real profit.** Give the industry's margin or return, or mark it [Unverified]. If the forces say "unattractive" and the margin is high, a rating is wrong or a force is missing. Find it before you present.
7. **A trend needs a named change.** "Rising" cites what changed and when: an entrant, a merger, a rule with a date. A sense that things get harder is not a trend.
8. **The verdict changes what the client does.** End with where in the chain the profit sits and which force the client can weaken or avoid. "Moderately attractive" with no consequence is not a conclusion.

Read `references/worked-example.md` when the analysis goes into a strategy paper. It shows one analysis done wrongly and then correctly.

## Output

1. Table: Force | Key drivers and evidence | Rating | Trend | Implication.
2. Overall attractiveness verdict and profit-pool notes.
3. One line that checks the verdict against the industry's margin.

## Quality bar

- Every rating is backed by drivers and evidence.
- Implications say what the client should do differently.
- The verdict names the one or two forces that decide it, and agrees with the industry's margin.

## Boundaries

- Not for macro trends: use `pestel-scan`.
- Not for comparing named competitors: use `competitor-benchmark`.
- Not for AI's effect on profit pools: use `ai-disruption-assessment`.
- Hand off to: `swot-analysis`, `strategic-options`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
