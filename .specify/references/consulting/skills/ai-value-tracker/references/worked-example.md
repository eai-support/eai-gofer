# Worked example: contact centre assistant

The figures are invented to show the method. Amounts are in AUD thousand.

## The request

A contact centre launched an AI assistant for its agents six months ago. It cost 120 to set up and costs 10 a month to run. The plan was for two results over 12 months: agency staff spend removed, and overtime avoided. The steering group asks what the assistant has returned so far.

## A first draft that is wrong

> The assistant has saved 9,000 agent hours in six months, worth 495 at loaded cost. Against a cost of 180, that is a return of 175%. The assistant is on track.

What is wrong with it:

1. **It counts capacity as value.** Hours saved are not money. Only the spend that left the budget counts: 111, not 495.
2. **No baseline.** It does not say what the figures are compared with, or from what date.
3. **No comparison with the plan.** "On track" has no test. The plan was 175 by month 6.
4. **No source and no usage figure.** Finance cannot check the hours, and nothing shows that agents used the assistant.
5. **No forecast.** It does not say where the year ends at the present rate, or when value passes cost.

## The same report done correctly

Input file:

```json
{
  "title": "Contact centre assistant", "currency": "AUD thousand", "periodLabel": "Month",
  "baseline": { "date": "2026-03-31", "source": "Ledger and roster data, October 2025 to March 2026" },
  "horizon": 12, "oneOffCost": 120, "runCost": 10,
  "measures": [
    { "name": "Agency staff spend removed", "definition": "Ledger line 6120 against the baseline month average", "source": "General ledger",
      "planned": [0, 10, 20, 30, 30, 30, 30, 30, 30, 30, 30, 30],
      "actuals": [0, 6, 12, 16, 18, 18],
      "usage": [35, 48, 60, 64, 66, 65] },
    { "name": "Overtime avoided", "definition": "Overtime pay against the baseline month average", "source": "Payroll report",
      "planned": [5, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10],
      "actuals": [4, 6, 7, 8, 8, 8],
      "usage": [35, 48, 60, 64, 66, 65] }
  ]
}
```

The usage figure is the percentage of agents who used the assistant in the month.

What the script returns:

| Month | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Planned value | 5 | 20 | 30 | 40 | 40 | 40 |
| Actual value | 4 | 12 | 19 | 24 | 26 | 26 |
| Variance | -1 | -8 | -11 | -16 | -14 | -14 |
| Cumulative planned | 5 | 25 | 55 | 95 | 135 | 175 |
| Cumulative actual | 4 | 16 | 35 | 59 | 85 | 111 |
| Cumulative variance | -1 | -9 | -20 | -36 | -50 | -64 |
| Realisation | 80.00% | 60.00% | 63.33% | 60.00% | 65.00% | 65.00% |
| Cumulative cost | 130 | 140 | 150 | 160 | 170 | 180 |
| Cumulative net value | -126 | -124 | -115 | -101 | -85 | -69 |

| Measure | Planned to date | Actual to date | Variance | Realisation |
| --- | ---: | ---: | ---: | ---: |
| Agency staff spend removed | 120 | 70 | -50 | 58.33% |
| Overtime avoided | 55 | 41 | -14 | 74.55% |

| Result | Figure |
| --- | ---: |
| Realisation rate to date | 63.43% |
| Run-rate, last 3 months | 25.33 a month |
| Forecast value at month 12 | 263 |
| Planned value at month 12 | 415 |
| Forecast as a share of plan | 63.37% |
| Cost to date | 180 |
| Net value to date | -69 |
| Return on cost to date | -38.33% |
| Cost at month 12 | 240 |
| Forecast net value at month 12 | 23 |
| Value passes cost | Month 11, forecast at the current run-rate. The plan had month 7. |

The script raises one check: major, realisation has been under 70% for the last 5 periods.

## The report to the steering group

- **Result:** the assistant has returned 111 of captured value in six months against a plan of 175. The realisation rate is 63.43%.
- **Return:** cost to date is 180. Net value is -69. Value has not yet passed cost.
- **Forecast [Estimate]:** at the run-rate of 25.33 a month, value reaches 263 by month 12 against a plan of 415. Value passes cost in month 11. The plan had month 7.
- **Where the gap is:** agency staff spend is at 58.33% of plan. Usage rose to about 65% of agents and stopped there.
- **Trigger:** realisation has been under 70% for five months running. This needs a fix or a scale, fix or stop decision. Use `pilot-to-scale-review`.
- **Not counted:** agent hours saved that removed no spend. They are capacity.

What makes this version right: the baseline has a date and a source, every actual has a source and a usage figure, the result is measured against the plan in each month, the forecast uses the present run-rate, and the run of weak months is named as a trigger.
