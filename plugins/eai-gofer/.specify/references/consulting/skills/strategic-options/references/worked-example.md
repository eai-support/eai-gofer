# Worked example: options for a bakery chain

The figures are invented to show the method.

## The request

Help us choose a strategy. We run 25 bakery shops and have 2 million pounds to invest. Profit is flat at 1.5 million pounds a year. Ideas from the team: open 10 new shops in the next county, build a central bakery to sell wholesale to cafes and supermarkets, improve online ordering, or sell the company. Facts: a shop earns 60,000 pounds of profit a year and costs 200,000 to open. Our last three new shops reached that profit in 14 months. The central bakery costs 1.8 million and takes 18 months to build. The owner expects 0.7 million of profit a year from wholesale. No wholesale customer has signed, and one supermarket has asked for a quote. Online ordering costs 0.1 million. Nobody on the board wants to sell.

## A first draft that is wrong

> | Option | Value | Feasibility | Risk | Fit | Total |
> | --- | --- | --- | --- | --- | --- |
> | 1. Do nothing | 1 | 1 | 1 | 1 | 1.0 |
> | 2. Open 10 shops | 4 | 4 | 3 | 5 | 4.2 |
> | 3. Wholesale bakery | 4 | 3 | 3 | 4 | 3.7 |
> | 4. Improve online ordering | 3 | 5 | 5 | 4 | 3.9 |
> | 5. Sell the company | 2 | 2 | 1 | 1 | 1.6 |
>
> Weights: value 40, feasibility 20, risk 10, fit 30. **Recommendation: open 10 shops.** It scores highest and is the clear winner.

What is wrong with it:

1. **Two options can both be done.** Online ordering costs 0.1 million. It fits beside either large option within 2 million. It is not an alternative to them.
2. **A straw man.** Nobody on the board wants to sell. Option 5 is there to fill the table.
3. **The base case is scored 1 on everything.** Doing nothing costs nothing and risks little. It cannot be the worst on feasibility and risk.
4. **The weights appear after the scores.** The draft does not say who set them or when.
5. **One fact counted twice.** "Value" and "fit" both reward the shops for being the present business.
6. **No evidence for any score, and no weight test.** The draft calls the winner "clear" and does not test whether other weights would change it.

## The same evaluation done correctly

> **Decision.** How to invest 2 million pounds for profit growth.
>
> **Options removed.** Online ordering (0.1 million) fits beside any option, so it is a separate decision. Selling the company has no supporter, so it is not an option.
>
> **Criteria and weights, set before scoring [Assumption: to agree with the board].** Value 40, feasibility 25, risk 20, time to impact 15. "Fit" is left out because it would count the value of the present business twice.
>
> | Option | What we do | What we stop | What must be true |
> | --- | --- | --- | --- |
> | A. Current plan | Keep 25 shops. | Nothing. | Profit stays at 1.5 million with no new investment. |
> | B. Wholesale bakery | Build the central bakery for 1.8 million. | New shops, for lack of money. | Customers sign for enough volume to earn 0.7 million a year. |
> | C. Ten new shops | Open 10 shops for 2 million. | The bakery. | Shops in a new county earn what present shops earn. |
>
> | Criterion | Weight | A. Current plan | B. Wholesale bakery | C. Ten new shops |
> | --- | --- | --- | --- | --- |
> | Value | 40 | 2: profit stays flat at 1.5 million | 4: 0.7 million a year, the owner's figure [Unverified] | 4: 10 x 60,000 = 0.6 million a year |
> | Feasibility | 25 | 5: no change | 3: no wholesale customer has signed | 4: the last three shops reached full profit in 14 months |
> | Risk | 20 | 4: no money at risk, but no growth | 3: 1.8 million spent before the first sale | 3: a new county, not yet tested [Assumption] |
> | Time to impact | 15 | 5: now | 2: 18 months to build | 3: 14 months to full profit |
> | **Weighted total** | 100 | **3.60** | **3.25** | **3.65** |
>
> **Result.** C leads A by 0.05. The scoring does not separate them.
>
> **Weight test.** Move 10 points from value to feasibility: A wins, 3.90 against 3.65. Move 10 points from feasibility to value: C wins, 3.65 against 3.30 for A. The weight on value decides the choice.
>
> **Recommendation.** Choose C if the board holds to a weight of 40 or more on value. The fact that would separate A and C is whether a shop in the new county earns 60,000 pounds. Open two shops first, and open the other eight only if those two are on course at 14 months.

What makes this version right: the option that fits beside the others is taken out, the straw man is removed, the current plan is scored on its merits, the weights are stated before the scores and marked for agreement, every score cites a fact or a label, and the close result and the weight test are reported as they are.
