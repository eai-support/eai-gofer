# Worked example: a water test kit

The figures are invented to show the method. Amounts are in EUR for one kit.

## The request

A firm sells a water test kit to laboratories. The list price is 40. The average discount is 15%. It sells 10,000 kits a year. One kit costs 18 to make and ship. Competitors charge 32 to 48 after discounts. Customer interviews put the value of the kit at 60, measured against the next best alternative. A price test in two regions in 2025 gave an elasticity of -1.4.

The sales director wants to cut the list price to 36 to win volume. The finance director wants to raise it to 44. Which is right?

## A first draft that is wrong

> Raise the list price by 10% to 44. The margin rises from 22 to 26 a kit. On 10,000 kits, profit rises by 40,000. The price stays inside the competitor range, so volume will hold. Recommend the rise.

What is wrong with it:

1. **List price, not realised price.** Customers pay 34 after the 15% discount, not 40. The margin is 16 a kit, not 22.
2. **No volume response.** It assumes no customer leaves after a 10% rise. The price test says volume falls 1.4% for each 1% of price.
3. **No break-even volume.** It does not say how much volume the rise can lose before profit falls.
4. **No look at discounts.** The discount is a price lever. The draft does not test it.
5. **No view of the cut.** It does not answer the sales director with a figure.

## The same price decision done correctly

Input file:

```json
{
  "title": "Water test kit", "currency": "EUR",
  "unitCost": 18,
  "competitorPrices": { "low": 32, "high": 48 },
  "valueCeiling": 60,
  "current": { "listPrice": 40, "discountRate": 0.15, "volume": 10000 },
  "elasticity": { "value": -1.4, "basis": "Price test in two regions, 2025" },
  "candidates": [
    { "name": "Raise list to 44", "listPrice": 44 },
    { "name": "Hold list, cap discount at 10%", "listPrice": 40, "discountRate": 0.10 },
    { "name": "Cut list to 36", "listPrice": 36 }
  ]
}
```

What the script returns:

| Measure | Current | Raise list to 44 | Hold list, cap discount at 10% | Cut list to 36 |
| --- | ---: | ---: | ---: | ---: |
| Realised price | 34.00 | 37.40 | 36.00 | 30.60 |
| Unit margin | 16.00 | 19.40 | 18.00 | 12.60 |
| Margin rate | 47.06% | 51.87% | 50.00% | 41.18% |
| Price change | | 10.00% | 5.88% | -10.00% |
| Volume | 10,000 | 8,600 | 9,176.47 | 11,400 |
| Assumed volume change | | -14.00% | -8.24% | 14.00% |
| Break-even volume change | | -17.53% | -11.11% | 26.98% |
| Profit | 160,000 | 166,840 | 165,176.47 | 143,640 |
| Profit change | | 6,840 | 5,176.47 | -16,360 |
| Position, 0 is floor and 1 is ceiling | 0.381 | 0.4619 | 0.4286 | 0.3 |
| Against competitors | In the range | In the range | In the range | Below competitors |

The script raises two checks:

- major: the cut to 36 pays only if volume rises by more than 27%. The assumed rise is 14%, so profit falls.
- minor: the cut gives a realised price of 30.6, below every competitor, while the value ceiling of 60 is above them.

## The answer

- **Recommendation:** do not cut. Raise the list price to 44, or cap the discount at 10%. Both lift profit by a small amount.
- **The cut:** profit falls by 16,360. The cut needs 26.98% more volume to break even, and the price test supports 14%.
- **The rise:** profit rises by 6,840. The rise can lose 17.53% of volume before profit falls, and the price test says it loses 14%. The room for error is 3.53 points of volume.
- **The discount cap:** profit rises by 5,176.47 with a smaller price change of 5.88%. It can lose 11.11% of volume, against an assumed loss of 8.24%. It needs a discount rule: no discount over 10% without approval from the sales director.
- **Position:** each price that lifts profit stays inside the competitor range of 32 to 48 and under halfway between the cost floor of 18 and the value ceiling of 60. The value estimate leaves room above.
- **Assumptions:** the elasticity of -1.4 comes from one test in two regions. Run the rise in one more region before the full launch.

What makes this version right: margin is computed on the realised price, each candidate has a volume response with a stated basis, the break-even volume change is set beside the assumed change, the discount is tested as a price lever, and each price is placed between the cost floor, competitors and the value ceiling.
