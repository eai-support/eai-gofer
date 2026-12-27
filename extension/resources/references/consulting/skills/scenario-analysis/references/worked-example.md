# Worked example: the first year of a solar farm

The figures are invented to show the method. Amounts are in AUD thousand.

## The request

An investor will own a solar farm. The model is: annual profit = output in GWh x (price per MWh - variable cost per MWh) - fixed costs. The plan assumes output of 170 GWh, a price of 62, a variable cost of 9 and fixed costs of 6,400, for a profit of 2,610. The investor asks how the first full year could turn out, and what to prepare for.

## A first draft that is wrong

> Low case: price 20% lower, profit 502, probability 30%. Base case: profit 2,610, probability 50%. High case: price 20% higher, profit 4,718, probability 30%. The farm is profitable in every scenario. The expected profit is 2,871.

What is wrong with it:

1. **Only the price moves.** Each case changes one driver. That is a sensitivity with three points. In a market with low prices, output and costs change too.
2. **The cases have no cause.** "Low" and "high" do not say what happens in the world, so nobody knows what to watch for.
3. **The probabilities sum to 1.1.** The "expected profit" of 2,871 is above the base case for that reason only. It is not a valid figure.
4. **The conclusion does not follow.** "Profitable in every scenario" is true only because no scenario moves output and price together.

The script blocks this draft: the probabilities sum to 1.1, and every pair of scenarios differs on price only.

## The same analysis done correctly

Input file:

```json
{
  "title": "Solar farm, first full year", "output": "Annual profit", "unit": "AUD thousand",
  "formula": "outputGWh * (price - variableCost) - fixedCosts",
  "base": "Steady transition", "threshold": 0,
  "scenarios": [
    { "name": "Crowded grid", "probability": 0.3,
      "narrative": "More solar connects nearby. Midday prices fall and the grid operator curtails output.",
      "values": { "outputGWh": 150, "price": 48, "variableCost": 9, "fixedCosts": 6400 } },
    { "name": "Steady transition", "probability": 0.4,
      "narrative": "Prices and output follow the market operator's central forecast.",
      "values": { "outputGWh": 170, "price": 62, "variableCost": 9, "fixedCosts": 6400 } },
    { "name": "Coal exit", "probability": 0.2,
      "narrative": "A coal plant closes early. Prices rise, and network charges rise with them.",
      "values": { "outputGWh": 172, "price": 78, "variableCost": 10, "fixedCosts": 6600 } },
    { "name": "Late connection", "probability": 0.1,
      "narrative": "The grid connection is four months late. Output is lost and the bridging loan adds cost.",
      "values": { "outputGWh": 120, "price": 66, "variableCost": 9, "fixedCosts": 6700 } }
  ]
}
```

What the script returns:

| Scenario | Output GWh | Price | Variable cost | Fixed costs | Probability | Annual profit | Against the base |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Crowded grid | 150 | 48 | 9 | 6,400 | 30% | -550 | -3,160 |
| Steady transition (base) | 170 | 62 | 9 | 6,400 | 40% | 2,610 | 0 |
| Coal exit | 172 | 78 | 10 | 6,600 | 20% | 5,096 | 2,486 |
| Late connection | 120 | 66 | 9 | 6,700 | 10% | 140 | -2,470 |

| Measure | Result |
| --- | ---: |
| Best outcome (Coal exit) | 5,096 |
| Worst outcome (Crowded grid) | -550 |
| Spread | 5,646 |
| Sum of probabilities | 1 |
| Probability-weighted value | 1,912.2 |

The script raises two checks. Major: profit is below 0 in 1 of 4 scenarios, Crowded grid. Minor: the weighted value of 1,912.2 is below the base of 2,610 by more than 10%.

## The answer

- **Range:** the first full year gives a profit between -550 and 5,096. The spread of 5,646 is more than twice the base profit.
- **The plan is not the middle:** the weighted value is 1,912.2, against 2,610 in the plan. Two of the three other futures are worse than the base. The probabilities are [Estimate] from the investment team.
- **The bad case:** in Crowded grid the farm loses 550. Signpost: new solar connection approvals in the same grid zone. Hedge: a fixed-price contract for part of the output.
- **Late connection:** profit falls to 140. Signpost: the grid operator's test date. Hedge: a delay clause in the construction contract.
- **Coal exit:** profit is 5,096. Signpost: a closure notice from the plant owner. Option: keep part of the output uncontracted.
- **No-regret move:** agree the delay clause now. It costs little in every scenario.

What makes this version right: each scenario is a named future in which several drivers move together, the base has a better and a worse case beside it, the probabilities sum to 1 and are labelled as estimates, and the answer says what the plan does in the scenario where it fails.
