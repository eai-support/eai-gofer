# Worked example: warehouse automation

The figures are invented to show the method. Amounts are in AUD thousand.

## The request

A distributor wants to automate picking in one warehouse. The work costs 900 now. The new system costs 120 a year to run. The old system costs 40 a year to keep running. The team expects savings of 380 in year 1, 520 in year 2, and 560 in years 3 and 4. The discount rate is 10%. The hurdle rate is 12%.

## A first draft that is wrong

> The project returns 2,020 in savings for 1,380 in cost, a return of 46%. It pays back in under three years. Recommend approval.

What is wrong with it:

1. **No base case.** It compares the project with spending nothing. The old system costs 40 a year, so the true extra running cost is 80 a year, not 120.
2. **No time value.** It adds amounts from different years as if they were equal. A return of 46% over four years says nothing about the 10% the organisation needs each year.
3. **No test of the benefits.** It does not say what happens if savings are lower or arrive late.
4. **No ask.** It does not say how much, when, or who owns the result.

## The same case done correctly

Input file:

```json
{
  "title": "Warehouse automation", "currency": "AUD thousand", "periodLabel": "Year",
  "discountRate": 0.10, "hurdleRate": 0.12,
  "project":  { "costs": [900, 120, 120, 120, 120], "benefits": [0, 380, 520, 560, 560] },
  "baseCase": { "costs": [0, 40, 40, 40, 40],       "benefits": [0, 0, 0, 0, 0] }
}
```

What the script returns:

| Year | 0 | 1 | 2 | 3 | 4 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Incremental costs | 900 | 80 | 80 | 80 | 80 |
| Incremental benefits | 0 | 380 | 520 | 560 | 560 |
| Net | -900 | 300 | 440 | 480 | 480 |
| Cumulative | -900 | -600 | -160 | 320 | 800 |
| Present value | -900.00 | 272.73 | 363.64 | 360.63 | 327.85 |

| Measure | Result |
| --- | ---: |
| NPV at 10% | 424.84 |
| IRR | 28.63% |
| Payback | 2.33 years |
| Discounted payback | 2.73 years |
| Benefit to cost ratio, present value | 1.37 |
| Share of benefits needed to break even | 73.08% |

| Sensitivity case | NPV |
| --- | ---: |
| Benefits 20% lower | 109.16 |
| Costs 20% higher | 194.12 |
| Benefits one year late | -66.37 |
| All three together | -514.53 |

The script raises one check: major, the case fails if benefits arrive one period late.

## The one-page case

- **Decision:** fund the automation of picking in the warehouse, or keep the present system.
- **Recommendation:** fund it, with a gate at go-live.
- **Ask:** 900 now. Owner: the operations director. Gate: release the last third of the spend only when the go-live date is confirmed.
- **Result:** NPV 424.84 at 10%. IRR 28.63%, above the 12% hurdle. Payback in 2.33 years.
- **Key assumptions:** savings of 380, 520, 560 and 560 [Estimate, medium confidence]. Running cost of 120 a year [from the supplier quote, high confidence].
- **Risks:** the case holds if savings are 20% lower (NPV 109.16). It fails if savings start one year late (NPV -66.37). The delivery date is the main risk. The case needs 73% of the forecast savings to break even.
- **Non-financial benefits:** fewer picking errors. Not counted in the figures.

What makes this version right: the benefits are measured against the base case, every amount is discounted, the answer says where the case fails, and the ask names an amount, an owner and a gate.
