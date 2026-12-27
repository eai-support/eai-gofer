# Worked example: the value chain of a parcel carrier

The facts and figures are invented to show the method.

## The request

A parcel carrier earns a thin margin. The chief executive asks where the firm is ahead of its competitors and where it loses money. The finance team gives the cost ledger by department, with a total cost of AUD 180 million. An industry cost survey is available.

## A first draft that is wrong

| Activity | Type | Cost (AUD million) | Share of cost | Rating |
| --- | --- | ---: | ---: | --- |
| Operations | primary | 138.6 | 77.78% | strength |
| Sales team | primary | 7.2 | 4.04% | strength |
| Customer service department | primary | 5.4 | 3.03% | strength |
| IT | support | 9.0 | 5.05% | strength |
| HR | support | 3.6 | 2.02% | strength |
| Fleet | support | 9.0 | 5.05% | strength |
| Finance | support | 5.4 | 3.03% | strength |

The draft concludes that the firm is strong across the chain and should "optimise operations".

What is wrong with it:

1. **The rows are departments.** The draft copies the ledger. "Operations" holds 77.78% of the cost, so the table cannot show where inside it the money goes.
2. **Everything is a strength.** Seven of seven activities are rated a strength, with no evidence and no benchmark. The ratings came from inside the firm. The largest cost has no comparison at all.
3. **The shares add to 100% and prove nothing.** They are shares of the rows listed, 178.2 in total. The accounts say 180. AUD 1.8 million is in no row, and the draft does not show it.
4. **No activity has a driver.** A share says where the cost is. It does not say what moves it, so "optimise operations" names nothing to do.

The script reports 23 findings on this draft and does not pass it: 0 blockers, 9 major and 14 minor.

## The same value chain done correctly

Operations is split into the four steps a parcel passes through. Each cost follows the work, not the department. Each rating rests on a benchmark.

Input file:

```json
{
  "title": "Parcel carrier: value chain", "unit": "AUD million", "totalCost": 180,
  "gapNote": "Insurance excess and legal costs of AUD 1.8 million are not allocated",
  "activities": [
    { "name": "Pickup", "type": "primary", "cost": 21.6, "rating": "parity", "evidence": "Cost per pickup stop is within 4% of the peer median", "benchmark": { "measure": "Cost per pickup stop, AUD", "own": 6.2, "peer": 6.0, "better": "lower", "source": "Carrier cost survey 2026" }, "costDrivers": "Stops per route, parcels per stop", "valueDrivers": "Late pickup cut-off time" },
    { "name": "Sorting", "type": "primary", "cost": 27.0, "rating": "advantage", "evidence": "Two automated hubs sort 24% more parcels per labour hour than the peer median", "benchmark": { "measure": "Parcels sorted per labour hour", "own": 410, "peer": 330, "better": "higher", "source": "Carrier cost survey 2026" }, "costDrivers": "Share of parcels sorted by machine, hub utilisation", "valueDrivers": "Missort rate" },
    { "name": "Line haul", "type": "primary", "cost": 32.4, "rating": "parity", "evidence": "Trailer fill is 1 point below the peer median", "benchmark": { "measure": "Trailer fill, %", "own": 84, "peer": 85, "better": "higher", "source": "Carrier cost survey 2026" }, "costDrivers": "Trailer fill, fuel price, empty return legs", "valueDrivers": "Overnight reach between capital cities" },
    { "name": "Last-mile delivery", "type": "primary", "cost": 57.6, "rating": "leakage", "evidence": "11% of deliveries need a second attempt, against 6% for peers", "benchmark": { "measure": "Cost per parcel delivered, AUD", "own": 4.8, "peer": 4.1, "better": "lower", "source": "Carrier cost survey 2026" }, "costDrivers": "Second delivery attempts, drops per route hour", "valueDrivers": "Delivery on the promised day" },
    { "name": "Marketing and sales", "type": "primary", "cost": 7.2, "rating": "parity", "evidence": "Sales cost is 4.0% of revenue, against 3.9% for peers", "benchmark": "Sales cost as a share of revenue: 4.0% against 3.9% (annual reports of three listed peers)", "costDrivers": "Number of account managers", "valueDrivers": "Share of revenue under contract" },
    { "name": "Service", "type": "primary", "cost": 5.4, "rating": "leakage", "evidence": "60% of contacts ask where a parcel is", "benchmark": { "measure": "Contacts per 1,000 parcels", "own": 38, "peer": 22, "better": "lower", "source": "Carrier cost survey 2026" }, "costDrivers": "Contacts per parcel, share answered by a person", "valueDrivers": "Claims settled within 5 days" },
    { "name": "Technology", "type": "support", "cost": 9.0, "rating": "parity", "evidence": "Scan events per parcel equal the peer median", "benchmark": { "measure": "Scan events per parcel", "own": 6, "peer": 6, "better": "higher", "source": "Carrier cost survey 2026" }, "costDrivers": "Licences, scanner fleet", "valueDrivers": "Live tracking for the receiver" },
    { "name": "People", "type": "support", "cost": 3.6, "rating": "leakage", "evidence": "Each driver who leaves costs AUD 9,000 to replace and train", "benchmark": { "measure": "Driver turnover a year, %", "own": 34, "peer": 25, "better": "lower", "source": "Transport workforce survey 2026" }, "costDrivers": "Driver turnover, training days per hire", "valueDrivers": "Drivers who know their route" },
    { "name": "Fleet purchasing and maintenance", "type": "support", "cost": 9.0, "rating": "advantage", "evidence": "One van model and in-house servicing cut maintenance cost per kilometre by 17%", "benchmark": { "measure": "Maintenance cost per kilometre, AUD", "own": 0.19, "peer": 0.23, "better": "lower", "source": "Fleet benchmark 2026" }, "costDrivers": "Number of vehicle models, vehicle age", "valueDrivers": "Vans available each morning" },
    { "name": "Firm infrastructure", "type": "support", "cost": 5.4, "rating": "parity", "evidence": "Overhead is 3.0% of revenue, against 3.1% for peers", "benchmark": "Overhead as a share of revenue: 3.0% against 3.1% (annual reports of three listed peers)", "costDrivers": "Head office headcount, property", "valueDrivers": "None that a customer sees" }
  ]
}
```

The script passes it with 1 minor finding: 1% of the cost is in no activity, and the note says why.

| Activity | Type | Cost (AUD million) | Share of cost | Rating | Benchmark |
| --- | --- | ---: | ---: | --- | --- |
| Pickup | primary | 21.6 | 12% | parity | Cost per pickup stop, AUD: 6.2 against 6 |
| Sorting | primary | 27.0 | 15% | advantage | Parcels sorted per labour hour: 410 against 330 |
| Line haul | primary | 32.4 | 18% | parity | Trailer fill, %: 84 against 85 |
| Last-mile delivery | primary | 57.6 | 32% | leakage | Cost per parcel delivered, AUD: 4.8 against 4.1 |
| Marketing and sales | primary | 7.2 | 4% | parity | Sales cost as a share of revenue: 4.0% against 3.9% |
| Service | primary | 5.4 | 3% | leakage | Contacts per 1,000 parcels: 38 against 22 |
| Technology | support | 9.0 | 5% | parity | Scan events per parcel: 6 against 6 |
| People | support | 3.6 | 2% | leakage | Driver turnover a year, %: 34 against 25 |
| Fleet purchasing and maintenance | support | 9.0 | 5% | advantage | Maintenance cost per kilometre, AUD: 0.19 against 0.23 |
| Firm infrastructure | support | 5.4 | 3% | parity | Overhead as a share of revenue: 3.0% against 3.1% |
| Total of the activities | | 178.2 | 99% | | |
| In no activity | | 1.8 | 1% | | |

Share of cost by rating:

| Rating | Activities | Cost (AUD million) | Share of cost |
| --- | ---: | ---: | ---: |
| Source of advantage | 2 | 36.0 | 20% |
| At parity | 5 | 75.6 | 42% |
| Leakage | 3 | 66.6 | 37% |

Primary activities hold 84% of the cost and support activities 15%. The largest activity is last-mile delivery, with 32%.

Linkages: sorting accuracy sets the number of failed deliveries, driver turnover in People raises second attempts in last-mile delivery, and second attempts create the "where is my parcel" contacts in Service.

Top opportunities:

1. Halve second delivery attempts, from 11% to the peer rate of 6%. [Estimate] This is the main driver of the gap of AUD 0.70 a parcel in last-mile delivery.
2. Cut driver turnover from 34% towards the peer rate of 25%, because new drivers fail more deliveries.
3. Send delivery messages to receivers, so that fewer of the 38 contacts per 1,000 parcels are needed.

What makes this version right: the activities are the work a parcel passes through and no activity holds more than a third of the cost, the shares are of the total in the accounts so the 1% that is not allocated is in view, each rating rests on a named measure against a peer figure, the result is weighed by cost (37% of cost is leakage, against 20% that is advantage), and each opportunity names the driver to change.
