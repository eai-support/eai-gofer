# Worked example: home delivery dashboard

The figures are invented to show the method.

## The request

A furniture retailer delivers to homes. Too many deliveries arrive late. The operations director wants a dashboard to steer the delivery operation, and gives the data sources: the transport system, the warehouse system, the carrier portal, the service desk and the finance ledger.

## A first draft that is wrong

| KPI | Formula | Unit | Owner | Target | Source | Frequency | Type | Good direction |
| --- | --- | --- | --- | ---: | --- | --- | --- | --- |
| On-time delivery rate | Deliveries on time / Deliveries made | % | Transport team | 95 | Transport system | Weekly | lagging | up |
| Delivery performance | Deliveries on time / Deliveries made | % | Transport team | 95 | Transport system | Monthly | lagging | up |
| Late deliveries | Deliveries made - Deliveries on time | deliveries a week | Transport team | 200 | Transport system | Weekly | lagging | down |
| Delivery complaint rate | Complaints logged / Deliveries made | % | Customer service department | 1 | Service desk | Monthly | lagging | down |
| Cost per delivery | Transport cost / Deliveries made | AUD | | | Finance ledger | Monthly | lagging | down |

The listed inputs are Deliveries made, Deliveries on time and Transport cost.

What is wrong with it:

1. **Every KPI is a result.** All five are lagging. The dashboard shows that deliveries were late. It gives no warning that they will be.
2. **Two KPIs are one KPI.** "On-time delivery rate" and "Delivery performance" have the same formula. Reported weekly and monthly, they will give two numbers in one meeting.
3. **No one owns anything.** A team owns four KPIs, and one KPI has no owner and no target.
4. **No target has a date.** "95%" with no date cannot be missed.
5. **A term is not defined.** No KPI and no listed input defines "Complaints logged".
6. **It is a list, not a tree.** Nothing says which KPI moves which. The director cannot see why deliveries are late.

The script reports 13 findings on this draft and does not pass it: 1 blocker, 7 major and 5 minor.

## The same dashboard done correctly

Input file:

```json
{
  "title": "Home delivery dashboard", "audience": "Operations director", "tolerance": 0.10,
  "inputs": [
    { "name": "Deliveries made", "source": "Transport system" },
    { "name": "Deliveries on time", "source": "Transport system" },
    { "name": "Orders picked by 14:00", "source": "Warehouse system" },
    { "name": "Orders due today", "source": "Warehouse system" },
    { "name": "Carrier pickups on time", "source": "Carrier portal" },
    { "name": "Carrier pickups booked", "source": "Carrier portal" }
  ],
  "kpis": [
    { "name": "On-time delivery rate", "formula": "Deliveries on time / Deliveries made", "unit": "%", "owner": "Head of transport", "ownerType": "role", "target": 95, "targetDate": "2027-06-30", "source": "Transport system", "frequency": "Weekly", "type": "lagging", "direction": "up", "current": 91, "inputs": ["Deliveries on time", "Deliveries made"] },
    { "name": "Late deliveries", "formula": "Deliveries made - Deliveries on time", "unit": "deliveries a week", "owner": "Head of transport", "ownerType": "role", "target": 200, "targetDate": "2027-06-30", "source": "Transport system", "frequency": "Weekly", "type": "lagging", "direction": "down", "parent": "On-time delivery rate", "rollup": "sum", "current": 360, "inputs": ["Deliveries made", "Deliveries on time"] },
    { "name": "Late deliveries from the warehouse", "formula": "Late deliveries with the cause code Warehouse", "unit": "deliveries a week", "owner": "Warehouse manager", "ownerType": "role", "target": 80, "targetDate": "2027-06-30", "source": "Transport system", "frequency": "Weekly", "type": "lagging", "direction": "down", "parent": "Late deliveries", "current": 84, "inputs": ["Late deliveries"] },
    { "name": "Late deliveries from the carrier", "formula": "Late deliveries with the cause code Carrier", "unit": "deliveries a week", "owner": "Carrier contract manager", "ownerType": "role", "target": 120, "targetDate": "2027-06-30", "source": "Transport system", "frequency": "Weekly", "type": "lagging", "direction": "down", "parent": "Late deliveries", "current": 276, "inputs": ["Late deliveries"] },
    { "name": "Orders picked by cut-off", "formula": "Orders picked by 14:00 / Orders due today", "unit": "%", "owner": "Warehouse manager", "ownerType": "role", "target": 98, "targetDate": "2027-03-31", "source": "Warehouse system", "frequency": "Daily", "type": "leading", "direction": "up", "parent": "Late deliveries from the warehouse", "current": 98.5, "inputs": ["Orders picked by 14:00", "Orders due today"] },
    { "name": "Carrier pickups on time", "formula": "Carrier pickups on time / Carrier pickups booked", "unit": "%", "owner": "Carrier contract manager", "ownerType": "role", "target": 97, "targetDate": "2027-03-31", "source": "Carrier portal", "frequency": "Daily", "type": "leading", "direction": "up", "parent": "Late deliveries from the carrier", "current": 86, "inputs": ["Carrier pickups on time", "Carrier pickups booked"] }
  ]
}
```

The script passes it with no findings: 6 KPIs, 2 leading and 4 lagging, in a tree of 4 levels.

The tree:

```text
On-time delivery rate
  Late deliveries (the sum of its two children)
    Late deliveries from the warehouse
      Orders picked by cut-off (leading)
    Late deliveries from the carrier
      Carrier pickups on time (leading)
```

Status against target, with a tolerance of 10%:

| KPI | Unit | Good direction | Target | Current | Gap | Gap as a share of target | Status |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| On-time delivery rate | % | up | 95 | 91 | -4 | -4.21% | Amber |
| Late deliveries | deliveries a week | down | 200 | 360 | 160 | 80% | Red |
| Late deliveries from the warehouse | deliveries a week | down | 80 | 84 | 4 | 5% | Amber |
| Orders picked by cut-off | % | up | 98 | 98.5 | 0.5 | 0.51% | Green |
| Late deliveries from the carrier | deliveries a week | down | 120 | 276 | 156 | 130% | Red |
| Carrier pickups on time | % | up | 97 | 86 | -11 | -11.34% | Red |

1 KPI is green, 2 are amber and 3 are red. The two children of "Late deliveries" add up to its value: 84 and 276 make 360.

What the tree shows: the warehouse branch is close to target, and its leading KPI is green. The carrier branch is red at both levels. The director's first question goes to the carrier contract manager, about pickups.

Dashboard wireframe:

| Zone | KPIs | Visual type |
| --- | --- | --- |
| Headline | On-time delivery rate, Late deliveries | Number with status colour and target |
| Trend | Late deliveries from the warehouse, Late deliveries from the carrier | Stacked columns by week, with the target line |
| Early warning | Orders picked by cut-off, Carrier pickups on time | Daily line against target |

What makes this version right: each result has a driver that moves first, each KPI has one named role, one formula and one source, each target has a date, every formula term is a listed input or another KPI, and the late deliveries split into two branches that add up, so the reader can see which branch to act on.
