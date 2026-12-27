# Worked example: claims AI at an insurer

The figures are invented to show the method. Amounts are in AUD a year.

## The request

An insurer runs three AI uses in its claims division. Claim summaries save 24,000 hours a year at a loaded cost of 55 an hour, and 75% of handlers use the tool. Customer email replies save 10,000 hours at 45 an hour, with 60% adoption. Policy search saves 8,000 hours at 70 an hour, with 50% adoption. The three cost 90,000, 40,000 and 30,000 a year to run. The finance director asks how much of the saving to put in next year's budget.

## A first draft that is wrong

> The three uses save 42,000 hours a year, worth 2,330,000 at loaded cost. That is equal to 23 full-time roles. Recommend a budget saving of 2,330,000.

What is wrong with it:

1. **Hours are counted as money.** No role leaves, no hire is stopped and no work is named. Nothing in the budget changes.
2. **Adoption is not applied.** The hours assume that every person uses the tools. At the stated adoption rates, 28,000 hours are saved, not 42,000.
3. **No route, owner or date.** Nobody is named to remove a cost, and no budget line is named.
4. **Small fractions are counted.** Policy search saves a few minutes a day for each of many people. Those minutes are not pooled, so no cost can leave.
5. **No costs.** The AI costs 160,000 a year to run, and ending contracts has a cost.

## The same plan done correctly

Input file:

```json
{
  "title": "Claims AI", "currency": "AUD", "period": "Year",
  "useCases": [
    { "name": "Claim summaries", "hoursSaved": 24000, "adoptionRate": 0.75, "costPerHour": 55, "runCost": 90000,
      "routes": [
        { "type": "cost-removed", "hours": 5400, "owner": "Head of claims", "date": "2027-03-31", "budgetLine": "Contract claims handlers", "captureCost": 45000 },
        { "type": "redeployed", "hours": 3600, "work": "Recoveries backlog of 900 files", "value": 240000, "owner": "Recoveries lead", "date": "2027-06-30" },
        { "type": "cost-avoided", "hours": 3600, "owner": "Finance partner, claims", "date": "2027-01-31", "budgetLine": "Two planned hires" },
        { "type": "not-captured", "hours": 5400 }
      ] },
    { "name": "Customer email replies", "hoursSaved": 10000, "adoptionRate": 0.6, "costPerHour": 45, "runCost": 40000,
      "routes": [
        { "type": "cost-avoided", "hours": 1800, "owner": "Head of service", "date": "2027-02-28", "budgetLine": "One planned hire" },
        { "type": "not-captured", "hours": 4200 }
      ] },
    { "name": "Policy search", "hoursSaved": 8000, "adoptionRate": 0.5, "costPerHour": 70, "runCost": 30000,
      "routes": [ { "type": "not-captured", "hours": 4000 } ] }
  ]
}
```

What the script returns, by use case:

| Use case | Hours after adoption | Gross value | Captured value | Capture rate | Value not captured | Capture costs | Run cost | Net value |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Claim summaries | 18,000 | 990,000 | 735,000 | 74.24% | 297,000 | 45,000 | 90,000 | 600,000 |
| Customer email replies | 6,000 | 270,000 | 81,000 | 30.00% | 189,000 | 0 | 40,000 | 41,000 |
| Policy search | 4,000 | 280,000 | 0 | 0.00% | 280,000 | 0 | 30,000 | -30,000 |
| Total | 28,000 | 1,540,000 | 816,000 | 52.99% | 766,000 | 45,000 | 160,000 | 611,000 |

Captured value by route:

| Route | Hours | Value | Owner | Date |
| --- | ---: | ---: | --- | --- |
| Cost removed: contract claims handlers | 5,400 | 297,000 | Head of claims | 2027-03-31 |
| Capacity redeployed: recoveries backlog of 900 files | 3,600 | 240,000 | Recoveries lead | 2027-06-30 |
| Cost avoided: two planned hires in claims | 3,600 | 198,000 | Finance partner, claims | 2027-01-31 |
| Cost avoided: one planned hire in service | 1,800 | 81,000 | Head of service | 2027-02-28 |
| Captured value | 14,400 | 816,000 | | |

Cost avoided is 279,000 in total. The redeployed hours are valued at the work they do, 240,000, not at their cost.

The script raises one check: major, policy search captures nothing and costs 30,000 a year to run.

## The answer to the finance director

- **Budget:** put 816,000 of captured value in next year's budget, not 2,330,000. After capture costs of 45,000 and run costs of 160,000, the net value is 611,000.
- **Capture rate:** 52.99% of the 1,540,000 that the saved hours are worth.
- **Not captured:** hours worth 766,000 have no route. They are capacity. Do not count them.
- **Decisions needed:** end the contract handler roles by 31 March 2027 (Head of claims). Cancel three planned hires (Finance partner, claims, and Head of service). Set a recoveries target of 240,000 for the redeployed team (Recoveries lead).
- **Policy search:** it costs 30,000 a year and captures nothing. Pool the work so that a route exists, or stop the spend.

What makes this version right: adoption is applied before any hour is given a route, each hour has one route, each route has an owner and a date, the value of hours not captured is shown and not counted, and the costs of capture and of running the AI are taken off.
