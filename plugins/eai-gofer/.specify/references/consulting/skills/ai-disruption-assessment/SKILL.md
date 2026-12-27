---
name: ai-disruption-assessment
description: "Assesses how AI could replace, reshape or improve an industry's profit pools and a firm's defenses. Use for AI threat reviews, including deal targets."
---

# AI Disruption Assessment

Show how AI could change the economics of an industry and how well a firm can defend its position.

## Input

- The firm, its industry, revenue and profit by product or activity, its customers and channels, and its main assets. Market research and investor material help.

## Depth

- **Quick view**: rate the firm's three largest profit pools as replace, reshape or improve, each with its mechanism. Name the weakest defence. Give no value at risk.
- **Full assessment**: revenue and profit by pool exist. Do every step, with low, base and high.
- **Do not assess disruption** to find AI uses inside the firm (use `ai-opportunity-scan`), or to choose the response (use `strategic-options`). Say so.

## Method

1. Map the industry's profit pools by value chain stage, product, or customer: size, margin, and the firm's share. Note where profit could move, for example to AI suppliers, platforms, or customers.
2. For each pool, rate the likely effect of AI: replace (AI makes the offer free or unnecessary), reshape (AI changes how value is delivered and who captures it), or improve (AI lowers cost or raises quality without changing the model). For improve, state whether rivals get the same gain, so that the saving passes to customers in price.
3. Test the firm's defences for each pool: unique data, customer relationships and distribution, regulation and licences, switching costs, network effects, and physical assets, and whether AI weakens each defence.
4. Run a replication test: estimate how fast and how cheaply a new entrant, an adjacent player, or a customer could rebuild the core offer with current AI tools. Label the estimate and its basis.
5. Estimate revenue and EBITDA at risk per pool by year as low, base, and high over the decision horizon, for example a hold period. Do not count one loss twice. Name the signposts that would show the change is coming.
6. List the opportunities AI opens for the firm: new offers, new pricing models, and a better cost position.
7. List the moves worth testing per pool, such as defend, attack, partner, or exit. Hand the choice to `strategic-options`.

## Judgment rules

1. **Rate the pools, not the firm.** "Moderately exposed" hides one pool that can go to zero beside one AI cannot touch. Rate and size each pool before you give any overall view.
2. **Name who stops paying for what.** "Generative AI will disrupt the sector" is a statement about technology. Say which customer stops buying which offer, and what they use in its place.
3. **A cost gain every rival gets is a price cut.** A first draft books the firm's own AI saving as margin. Where rivals buy the same tools, assume customers take the saving at the next renewal. State the share the firm keeps, and the defence that lets it.
4. **Test each defence against AI itself.** Data defends only when it is unique and the offer needs it. Switching costs fall when AI can move the data and rebuild the links. Do not copy "strong" from the firm's own material.
5. **Check the unit the firm charges in.** A firm paid by the seat, the hour or the head loses revenue when customers need fewer of them, though no customer leaves. Name the pricing unit of each pool.
6. **The customer sets the speed, not the technology.** Contract terms, regulation and the cost of change slow it. Use renewal dates and the buying cycle to set the low, base and high timing.
7. **A signpost is an event with a threshold.** "Monitor the market" is not one. Name what a reader would see: a rival prices by outcome, renewal discounts pass 15%, seats for each customer fall.

Read `references/worked-example.md` before an assessment goes to a board or an investment committee. It shows one assessment done wrongly and then correctly.

## Output

1. Impact map: Pool | Size | Margin | Firm share | Effect (replace, reshape, improve) | Where profit moves | EBITDA at risk (low, base, high).
2. Defence scorecard: Pool | Data | Relationships | Regulation | Switching costs | Network effects | Assets.
3. Replication test summary.
4. Opportunities and moves worth testing per pool.
5. Signposts: Pool | Event and threshold | Where to look.

## Quality bar

- Value at risk is a range with stated assumptions, not a single figure.
- Each effect rating names the mechanism, not only the technology.
- Each pool has its own rating and pricing unit, and no AI saving is counted as margin without a defence that holds the price.

## Boundaries

- Not for general industry structure: use `five-forces`.
- Not for macro trends: use `pestel-scan`.
- Not for full future scenarios: use `scenario-analysis`.
- Not for finding AI uses inside the firm: use `ai-opportunity-scan`.
- Not for choosing the overall strategy: use `strategic-options`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
