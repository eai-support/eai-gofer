# Worked example: job scheduling software

The figures are invented to show the method. Amounts are in GBP.

## The request

Fieldwise sells job scheduling software to trades. It has two kinds of customer: sole traders and firms. The founder wants to know if the business makes money on each customer, before spending more on marketing.

Last quarter it won 400 sole traders and 150 firms. A sole trader pays 40 a month and costs 14 a month to serve. A firm pays 220 a month and costs 55 a month to serve. Each month 8% of sole traders and 2% of firms leave. To win the sole traders it spent 90,000 on marketing, 48,000 on sales salaries and 18,000 on onboarding. To win the firms it spent 60,000 on marketing, 150,000 on sales salaries and 45,000 on onboarding.

## A first draft that is wrong

> The average customer pays 89 a month and stays 20 months, so lifetime value is 1,782. Marketing spend was 150,000 for 550 customers, so the acquisition cost is 273. LTV to CAC is 6.5. The model is strong. Recommend more marketing spend.

What is wrong with it:

1. **Lifetime value on revenue.** It multiplies revenue by lifetime. The customer leaves behind the margin, not the revenue. Serving the customer costs 14 or 55 a month.
2. **Acquisition cost with marketing only.** It leaves out 198,000 of sales salaries and 63,000 of onboarding. The full spend is 411,000, not 150,000.
3. **A lifetime with no source.** It does not say where 20 months comes from, or if churn is monthly or yearly.
4. **One blended figure.** The average hides that the two segments are very different. More marketing spend buys more of both.
5. **No payback.** It does not say how many months of margin repay the cost to win a customer.

## The same analysis done correctly

Input file:

```json
{
  "title": "Fieldwise", "currency": "GBP", "period": "month", "churnBasis": "month", "paybackThresholdMonths": 12,
  "segments": [
    { "name": "Sole traders", "revenuePerPeriod": 40, "variableCostPerPeriod": 14, "churnRate": 0.08, "newCustomers": 400,
      "acquisition": { "marketing": 90000, "salesSalaries": 48000, "onboarding": 18000 } },
    { "name": "Firms", "revenuePerPeriod": 220, "variableCostPerPeriod": 55, "churnRate": 0.02, "newCustomers": 150,
      "acquisition": { "marketing": 60000, "salesSalaries": 150000, "onboarding": 45000 } }
  ]
}
```

What the script returns:

| Measure | Sole traders | Firms | Blended |
| --- | ---: | ---: | ---: |
| Revenue per month | 40 | 220 | 89.09 |
| Contribution margin per month | 26 | 165 | 63.91 |
| Margin rate | 65% | 75% | 71.73% |
| Lifetime in months, 1 / monthly churn | 12.5 | 50 | |
| Acquisition spend | 156,000 | 255,000 | 411,000 |
| New customers | 400 | 150 | 550 |
| CAC | 390 | 1,700 | 747.27 |
| LTV on margin | 325 | 8,250 | 2,486.36 |
| LTV to CAC | 0.83 | 4.85 | 3.33 |
| CAC payback in months | 15 | 10.3 | 11.7 |

The script raises three checks:

- blocker: Sole traders have an LTV to CAC of 0.83. Each customer returns less than the cost to win them.
- major: Sole traders pay back the acquisition cost in 15 months, over the threshold of 12.
- major: the blended LTV to CAC is 3.33, but Sole traders are under 1. The blended figure hides a segment that loses money.

## The answer

- **Finding:** Fieldwise loses money on each sole trader it wins. It spends 390 to win a customer who returns 325 of margin. Firms return 8,250 for 1,700, a ratio of 4.85.
- **Why the average misleads:** the blended ratio is 3.33. It looks healthy only because firms carry the sole traders.
- **Payback:** firms repay their acquisition cost in 10.3 months. Sole traders need 15 months, and the average sole trader stays 12.5 months.
- **Levers, largest first:** sole trader churn (8% a month), the sales and onboarding cost for sole traders (66,000 for 400 customers), and the sole trader price.
- **Recommendation:** move marketing spend to firms. Sell to sole traders only through a channel with no sales staff, and test if that brings CAC under 325.
- **Assumptions:** lifetime is 1 / churn and assumes churn stays constant [Estimate]. Lifetime value is not discounted.

What makes this version right: lifetime value is built on contribution margin, the churn basis is stated, the acquisition cost holds sales salaries and onboarding, each segment is shown beside the blended figure, and the answer leads with the segment that loses money.
