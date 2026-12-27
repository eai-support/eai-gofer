# Worked example: a bakery adds a wholesale line

The figures are invented to show the method. Amounts are in AUD thousand.

## The request

A retail bakery wants to sell bread to cafes and grocers. It expects to sell 400 thousand loaves in year 1, 500 thousand in year 2 and 575 thousand in year 3, at 4.50 a loaf. A loaf costs 2.60 to make. Staff and the lease cost 520, 560 and 590. An oven and a van cost 450 in year 1, and equipment costs 50 in each later year. The owners will put in 300. They ask: is 300 enough?

## A first draft that is wrong

> The wholesale line earns a net profit of 112.5 in year 1, 217.5 in year 2 and 294.38 in year 3. It is profitable from the first year, so the 300 from the owners is enough. No other funding is needed.

What is wrong with it:

1. **It reads profit as cash.** The profit figures are correct. The answer is wrong. The line spends 450 on equipment in year 1 and charges only 90 of it to profit.
2. **It has no working capital.** Cafes pay 45 days after delivery. At the end of year 1, customers owe 221.92 that the bakery has already paid to make.
3. **It gives no source for any driver.** The reader cannot tell a signed order from a hope.
4. **It has no check.** There is no cash flow and no balance sheet, so nothing shows that the statements agree.

## The same model done correctly

Input file:

```json
{
  "title": "Harbour Bakery wholesale line", "currency": "AUD thousand", "periodLabel": "Year", "periods": 3,
  "drivers": {
    "units":          { "value": [400, 500, 575], "unit": "thousand loaves", "source": "Letters of intent from 14 cafes and 2 grocers" },
    "price":          { "value": 4.5, "unit": "AUD per loaf", "source": "Wholesale price list, 2026" },
    "unitCost":       { "value": 2.6, "unit": "AUD per loaf", "source": "Costed recipe and 2026 flour contract" },
    "fixedCosts":     { "value": [520, 560, 590], "source": "Staffing plan and lease quote" },
    "capex":          { "value": [450, 50, 50], "source": "Oven and van quotes" },
    "usefulLife":     { "value": 5, "unit": "years", "source": "Accounting policy" },
    "receivableDays": { "value": 45, "unit": "days", "assumption": true },
    "inventoryDays":  { "value": 10, "unit": "days", "assumption": true },
    "payableDays":    { "value": 30, "unit": "days", "source": "Supplier terms" },
    "taxRate":        { "value": 0.25, "source": "Company tax rate" }
  },
  "opening": { "cash": 300, "shareCapital": 300 },
  "plausible": { "revenueGrowth": [-0.05, 0.3], "ebitdaMargin": [0.05, 0.25] }
}
```

What the script returns:

| Income statement | Year 1 | Year 2 | Year 3 |
| --- | ---: | ---: | ---: |
| Revenue | 1,800 | 2,250 | 2,587.5 |
| Cost of sales | 1,040 | 1,300 | 1,495 |
| Gross profit | 760 | 950 | 1,092.5 |
| Fixed costs | 520 | 560 | 590 |
| EBITDA | 240 | 390 | 502.5 |
| Depreciation | 90 | 100 | 110 |
| EBIT | 150 | 290 | 392.5 |
| Tax | 37.5 | 72.5 | 98.13 |
| Net profit | 112.5 | 217.5 | 294.38 |

| Cash flow | Year 1 | Year 2 | Year 3 |
| --- | ---: | ---: | ---: |
| Net profit | 112.5 | 217.5 | 294.38 |
| Depreciation | 90 | 100 | 110 |
| Change in working capital | -164.93 | -41.23 | -30.92 |
| Operating cash flow | 37.57 | 276.27 | 373.45 |
| Capex | 450 | 50 | 50 |
| Free cash flow | -412.43 | 226.27 | 323.45 |
| Opening cash | 300 | -112.43 | 113.84 |
| Closing cash | -112.43 | 113.84 | 437.29 |

| Balance sheet | Opening | Year 1 | Year 2 | Year 3 |
| --- | ---: | ---: | ---: | ---: |
| Cash | 300 | -112.43 | 113.84 | 437.29 |
| Receivables | 0 | 221.92 | 277.4 | 319.01 |
| Inventory | 0 | 28.49 | 35.62 | 40.96 |
| Fixed assets | 0 | 360 | 310 | 250 |
| Total assets | 300 | 497.98 | 736.85 | 1,047.25 |
| Payables | 0 | 85.48 | 106.85 | 122.88 |
| Share capital | 300 | 300 | 300 | 300 |
| Retained earnings | 0 | 112.5 | 330 | 624.38 |
| Total liabilities and equity | 300 | 497.98 | 736.85 | 1,047.25 |

| Measure | Year 1 | Year 2 | Year 3 |
| --- | ---: | ---: | ---: |
| Revenue growth | | 25% | 15% |
| EBITDA margin | 13.33% | 17.33% | 19.42% |

The balance sheet balances in every year, and closing cash ties to the cash flow. Growth and margin are inside the stated ranges. The script raises one check: major, cash is negative in period 1, with a lowest point of -112.43.

## The answer

- **Question:** is 300 enough to start the wholesale line?
- **Answer:** no. The line is profitable in every year, but cash falls to -112.43 at the end of year 1. The owners need at least 112.43 more, or a facility of that size, plus a margin for a slow start.
- **Why:** year 1 takes 450 of capex and 164.93 of working capital. Operating cash flow is only 37.57.
- **After year 1:** free cash flow is 226.27 in year 2 and 323.45 in year 3. Cash is 437.29 at the end of year 3.
- **Assumptions to verify first:** receivable days of 45 and inventory days of 10 are [Assumption]. If cafes pay in 60 days, the gap is larger.
- **Next step:** send the cash gap to `sensitivity-analysis` to test receivable days and year 1 volume.

What makes this version right: every driver has a source or is marked as an assumption, the three statements are linked and the balance sheet proves it, the answer is about cash and not profit, and the funding gap is stated and not tuned away.
