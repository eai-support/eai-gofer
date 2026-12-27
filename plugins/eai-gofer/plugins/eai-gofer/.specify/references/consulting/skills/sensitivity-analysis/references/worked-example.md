# Worked example: a new gym site

The figures are invented to show the method. Amounts are in AUD a year.

## The request

A gym chain plans a new site. The model is: annual profit = members x (monthly fee x 12 - cost per member) - rent - staff. The base values are 1,500 members, a fee of 65 a month, a cost of 120 per member, rent of 420,000 and staff of 520,000. The base profit is 50,000. The board asks which assumption matters most, and where the site stops making money.

## A first draft that is wrong

> We flexed each driver by plus or minus 10%. The monthly fee is the most sensitive driver, with a swing of 234,000. Members are second, with 198,000. Staff, rent and cost per member follow. The site is most exposed to price, so the board should focus on the fee.

What is wrong with it:

1. **Every range is the same 10%.** The ranking shows the shape of the formula, not the risk. The fee is set by the chain and moves little. Member numbers at a new site are much less certain.
2. **No range has a basis.** Nothing says why 10% is the right width for rent, which is in two written offers, or for members, which nobody has yet signed up.
3. **The conclusion is wrong as a result.** With ranges from evidence, members swing the profit by 429,000 and the fee by 180,000. The board would watch the wrong driver.
4. **It gives no threshold.** The board asked where the site stops making money. A swing does not answer that.

The script blocks this draft: every range is the same percentage and none has a basis.

## The same analysis done correctly

Input file:

```json
{
  "title": "New gym site", "output": "Annual profit", "unit": "AUD",
  "formula": "members * (monthlyFee * 12 - costPerMember) - rent - staff",
  "threshold": 0,
  "drivers": {
    "members":       { "base": 1500,   "low": 1100,   "high": 1750,   "basis": "Year 2 members at the six most similar sites" },
    "monthlyFee":    { "base": 65,     "low": 59,     "high": 69,     "basis": "Fees at the four gyms within 5 km" },
    "costPerMember": { "base": 120,    "low": 100,    "high": 160,    "basis": "Lowest and highest site in the 2025 accounts" },
    "rent":          { "base": 420000, "low": 400000, "high": 460000, "basis": "The two lease offers received" },
    "staff":         { "base": 520000, "low": 500000, "high": 580000, "basis": "Roster with and without a second duty manager" }
  },
  "linked": [["members", "monthlyFee"]]
}
```

What the script returns. The base profit is 50,000.

| Rank | Driver | Low value | High value | Profit at low | Profit at high | Swing | Share of swing |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Members | 1,100 | 1,750 | -214,000 | 215,000 | 429,000 | 51.13% |
| 2 | Monthly fee | 59 | 69 | -58,000 | 122,000 | 180,000 | 21.45% |
| 3 | Cost per member | 100 | 160 | 80,000 | -10,000 | 90,000 | 10.73% |
| 4 | Staff | 500,000 | 580,000 | 70,000 | -10,000 | 80,000 | 9.54% |
| 5 | Rent | 400,000 | 460,000 | 70,000 | 10,000 | 60,000 | 7.15% |

The total swing is 839,000.

| Driver | Break-even value | Change from base | Inside the range |
| --- | ---: | ---: | --- |
| Members | 1,424.24 | -5.05% | Yes |
| Monthly fee | 62.22 | -4.27% | Yes |
| Cost per member | 153.33 | 27.78% | Yes |
| Staff | 570,000 | 9.62% | Yes |
| Rent | 470,000 | 11.9% | No |

Profit by members (rows) and monthly fee (columns):

| | Fee 59 | Fee 65 | Fee 69 |
| --- | ---: | ---: | ---: |
| 1,100 members | -293,200 | -214,000 | -161,200 |
| 1,500 members | -58,000 | 50,000 | 122,000 |
| 1,750 members | 89,000 | 215,000 | 299,000 |

The script raises two major checks and one minor check. Major: members hold 51.1% of the total swing. Major: profit crosses zero inside the range of members, monthly fee, cost per member and staff. Minor: members and monthly fee move together.

## The answer

- **What matters most:** member numbers. They hold 51.13% of the total swing, more than the other four drivers together.
- **Where the site stops making money:** below 1,425 members at the base fee. That is 5.05% under the plan, and the six similar sites range from 1,100 to 1,750. The threshold is well inside what has happened before.
- **Second threshold:** a fee below 62.22 a month. The lowest fee at a nearby gym is 59.
- **What is safe:** rent. The site breaks even at rent of 470,000, and the higher of the two offers is 460,000.
- **What this does not show:** a lower fee would bring more members. The two-way table shows the pair, but a fee cut and its effect on members is one future, not two flexes. Send it to `scenario-analysis`.
- **Next step:** verify the member range first. Get pre-sale sign-ups before the lease is signed.

What makes this version right: each range comes from that driver's own evidence, the ranking follows the uncertainty and not the formula, each threshold is stated in terms a manager can observe, and the answer says which thresholds are plausible and which are not.
