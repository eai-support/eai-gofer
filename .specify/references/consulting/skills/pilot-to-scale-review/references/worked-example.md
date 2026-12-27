# Worked example: a review of three pilots at a grocery retailer

The firm and every figure are invented to show the method.

## The request

Review our three AI pilots and tell the investment forum which to scale. We are a grocery retailer with 200 stores.

- **Fresh food ordering.** AI proposes the daily fresh food order. It ran for 12 weeks in 20 stores chosen by region. Waste in those stores fell from 6.2% to 4.9% of fresh sales. In 20 comparison stores it went from 6.3% to 6.2%. Store managers accepted 82% of the AI orders unchanged in the last four weeks. Fresh sales are 300 million a year across all stores. The supplier quotes 0.5 million a year to run it in 200 stores, with support. The data exists for every store. The use is registered and approved as low risk. The supply chain director owns it and has the running cost in next year's plan.
- **Website chatbot.** It answers customer questions. It ran for 8 weeks on 10% of website visits. The demo to the executive team went very well. The supplier says it deflects 30% of contacts. Nobody measured contact volume before the pilot. The pilot ran on a free licence, and there is no price for full volume. The privacy review is done. The head of customer service sponsors it and has no running budget.
- **CV screening.** AI ranks applicants for store jobs. It started 14 months ago and has cost 250,000. The HR director who sponsored it has left. It has had no fairness test. Recruiters say it is faster; nothing was measured. The supplier estimates 150,000 to test and rebuild it, then 80,000 a year to run. The time it would save recruiters is worth about 60,000 a year. Next year's plan holds 230,000 for it.

## A first draft that is wrong

> **All three pilots show strong promise.**
>
> | Pilot | Decision | Reason |
> | --- | --- | --- |
> | Fresh food ordering | Scale | Waste fell from 6.2% to 4.9% |
> | Website chatbot | Scale | Excellent demo, strong executive support, 30% of contacts deflected |
> | CV screening | Continue | 250,000 already invested and the tool is nearly ready. Recruiters like it |
>
> **Recommendation:** fund all three and set up an AI centre of excellence to support them.

What is wrong with it:

1. **It scales the chatbot on a demo.** The 30% is the supplier's figure. With no contact volume from before the pilot, nobody can measure a fall.
2. **It scales the chatbot with no run cost.** The pilot was free. The price at full volume is not known, so value cannot be compared with cost.
3. **It counts money already spent.** The 250,000 is gone whatever is decided. Only the next 150,000 and the 80,000 a year matter, against 60,000 a year of value.
4. **"Continue" is not a decision.** CV screening has no owner, no fairness test, no action and no date.
5. **It ignores the comparison stores.** The right effect for fresh food is the fall in the pilot stores less the fall in the comparison stores.
6. **It backs everything.** No budget moves from a weak pilot to a strong one.

## The same review done correctly

> **Scale fresh food ordering. Fix the chatbot by measuring it. Stop CV screening and free 230,000 from next year's plan.**
>
> **Gate table**
>
> | Pilot | Owner | Value | Adoption | Data | Controls | Ownership | Main blocker |
> | --- | --- | --- | --- | --- | --- | --- | --- |
> | Fresh food ordering | Supply chain director | Pass: waste fell 1.3 points against 0.1 in comparison stores, so the effect is 1.2 points. 300 million x 1.2% = 3.6 million a year [Estimate], against a run cost of 0.5 million | Pass: 82% of orders accepted unchanged, in stores that did not volunteer | Pass: data for all 200 stores | Pass: registered, low risk | Pass: owner, budget, and supplier support in the quote | None |
> | Website chatbot | Head of customer service | Fail: no baseline, and the 30% is the supplier's claim. Run cost at full volume unknown | Partial: shown on 10% of visits | Pass [Assumption: it uses published help content] | Pass: privacy review done | Partial: a sponsor, but no running budget and no support named | No measured value |
> | CV screening | None | Fail: nothing measured | Not known | Not known | Fail: it ranks people for jobs and has had no fairness test | Fail: no owner | No owner, and controls not cleared |
>
> **Decision list**
>
> | Pilot | Decision | Reason | Action | Owner | Review date |
> | --- | --- | --- | --- | --- | --- |
> | Fresh food ordering | Scale | Four gates pass and adoption passes | Plan the move to 200 stores with `implementation-roadmap`. Keep the comparison measure with `ai-value-tracker` | Supply chain director | Not needed |
> | Website chatbot | Fix | The Value gate fails for want of a baseline | 1. Measure contacts for each 1,000 visits for four weeks, with and without the chatbot (clears Value). 2. Get a price for full volume (clears Value). 3. Put the running cost in a budget and name who supports it (clears Ownership) | Head of customer service | [to confirm], about eight weeks from now. If not fixed by then, stop |
> | CV screening | Stop | The fix costs 150,000 and then 80,000 a year, for value of 60,000 a year. It never pays. No owner asks for it | Keep the lesson: test fairness before a pilot that ranks people. Tell the recruiters and the supplier | Chief people officer [Assumption] | Not needed |
>
> **Portfolio summary**
>
> | Scale | Fix | Stop | Budget freed |
> | --- | --- | --- | --- |
> | 1 | 1 | 1 | 230,000 next year |
>
> **For the pilot to scale:** run cost 0.5 million a year, adoption 82% of orders accepted unchanged, and support from the supplier under the quote, with the supply chain director as owner.

What makes this version right: the one pilot that scales has a measured effect against comparison stores, a run cost at scale, an adoption figure from ordinary stores and a named owner; the chatbot gets no scale decision until it has a baseline and a price; the money already spent on CV screening is left out; each fix names the gate it clears; and the stop frees a stated budget.
