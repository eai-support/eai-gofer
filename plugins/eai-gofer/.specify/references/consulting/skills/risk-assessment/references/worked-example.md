# Worked example: smart meter programme

The facts and figures are invented to show the method.

## The request

A water utility has approved a plan to replace 40,000 customer meters with smart meters in 18 months. The programme director asks for the risk register before the first steering meeting. The pilot results are in the plan. The director also says that the contractor who surveyed the meter pits withdrew last month.

## A first draft that is wrong

| # | Risk | L | I | Score | Response | Mitigation | Owner |
| --- | --- | ---: | ---: | ---: | --- | --- | --- |
| 1 | Supplier delays | 4 | 4 | 16 | Monitor | Monitor the supplier | Procurement |
| 2 | Pit condition | 4 | 4 | 16 | Mitigate | Add crews if needed | Field delivery |
| 3 | Billing integration | 4 | 4 | 16 | Monitor | Track in the weekly meeting | |
| 4 | Customer pushback | 4 | 4 | 16 | Mitigate | Communications plan | Customer team |
| 5 | Network coverage | 4 | 4 | 16 | Mitigate | | IT |
| 6 | The pit survey contractor has withdrawn | 4 | 4 | 16 | Mitigate | Find a new contractor | Field delivery |

What is wrong with it:

1. **The rows are topics, not risks.** "Billing integration" names no cause, no event and no consequence. No one can say when it has occurred, so no one can own it.
2. **Every risk scores 16.** Six risks are rated high and none stands out. No score has a basis, and the impact scale is not defined, so a 4 means nothing.
3. **Two high risks are only watched.** "Monitor" changes neither the likelihood nor the impact.
4. **Row 6 has already happened.** The contractor has withdrawn. That is an issue to manage now, not a risk to rate.
5. **High risks lack an owner, an action and a trigger.** Row 3 has no owner. Row 5 has no action. No row has a trigger. The owners that are named are teams.
6. **The actions are headings.** "Communications plan" does not say what will be done, or which score it lowers. No row has a residual rating.

The script reports 30 findings on this draft and does not pass it: 2 blockers, 24 major and 4 minor.

## The same register done correctly

The withdrawn contractor goes to the issue log. What may still follow from it, slower installation, is covered by R2.

Input file:

```json
{
  "title": "Smart meter programme: risk register", "topLimit": 5,
  "scale": {
    "max": 5,
    "impact": [
      "Under AUD 50,000, or under 1 week late",
      "AUD 50,000 to 250,000, or 1 to 4 weeks late",
      "AUD 250,000 to 500,000, or 1 to 3 months late",
      "AUD 500,000 to 1 million, or 3 to 6 months late",
      "Over AUD 1 million, over 6 months late, harm to a person, or a regulator's notice"
    ]
  },
  "risks": [
    { "id": "R1", "category": "Delivery", "cause": "the meter supplier has one factory and a lead time of 14 weeks", "event": "a shipment may arrive late", "consequence": "install crews standing idle at AUD 60,000 a week", "likelihood": { "score": 3, "basis": "2 of the supplier's last 6 shipments to us were late" }, "impact": { "score": 3, "basis": "6 idle weeks cost AUD 360,000" }, "response": "reduce", "action": "Hold 6 weeks of meter stock in the depot", "owner": "Procurement manager", "trigger": "The supplier moves a ship date by more than 1 week", "residual": { "likelihood": 3, "impact": 2 } },
    { "id": "R2", "category": "Operational", "cause": "one meter pit in seven is flooded or damaged", "event": "installation may run slower than planned", "consequence": "the programme finishing 4 months late", "likelihood": { "score": 4, "basis": "62 of the 430 pits in the pilot needed repair" }, "impact": { "score": 4, "basis": "4 months late is level 4 on the impact scale" }, "response": "reduce", "action": "Survey the pits one suburb ahead and send a civil crew first", "owner": "Field delivery manager", "trigger": "Fewer than 520 installations a week for 2 weeks", "residual": { "likelihood": 3, "impact": 3 } },
    { "id": "R3", "category": "Technology", "cause": "the billing system has never taken half-hourly readings", "event": "bills may be wrong after the first cut-over", "consequence": "refunds and a notice from the regulator", "likelihood": { "score": 3, "basis": "The billing vendor's estimate: 3 of its 8 similar cut-overs had billing errors" }, "impact": { "score": 5, "basis": "A regulator's notice is level 5 on the impact scale" }, "response": "reduce", "action": "Run 2,000 accounts in parallel for two billing cycles before cut-over", "owner": "Head of billing", "trigger": "More than 0.5% of parallel bills differ from the old system", "residual": { "likelihood": 2, "impact": 4 } },
    { "id": "R4", "category": "Reputational", "cause": "customers have not been told that crews need access to their property", "event": "more than one customer in twenty may refuse entry", "consequence": "meters left unreplaced and return visits", "likelihood": { "score": 4, "basis": "9% of pilot customers refused the first visit" }, "impact": { "score": 2, "basis": "Return visits for 9% of 40,000 meters cost about AUD 180,000" }, "response": "reduce", "action": "Send a letter and a text message 10 days before each suburb starts", "owner": "Customer manager", "trigger": "More than 5% of first visits refused in a week", "residual": { "likelihood": 2, "impact": 2 } },
    { "id": "R5", "category": "Technology", "cause": "the radio network has gaps in the hill suburbs", "event": "new meters may fail to report", "consequence": "manual reading continuing in those suburbs", "likelihood": { "score": 3, "basis": "The network survey found gaps in 3 of 22 suburbs, and the vendor gives an even chance of closing them in time" }, "impact": { "score": 3, "basis": "A year of manual reading in 3 suburbs costs AUD 300,000" }, "response": "transfer", "action": "Write a coverage guarantee with service credits into the network contract", "owner": "Head of technology", "trigger": "Fewer than 98% of installed meters report in a week", "residual": { "likelihood": 3, "impact": 2 } },
    { "id": "R6", "category": "People", "cause": "crews work beside live roads", "event": "a worker may be struck by a vehicle", "consequence": "harm to a person and a stop to all work", "likelihood": { "score": 2, "basis": "1 near miss in 14 weeks of the pilot" }, "impact": { "score": 5, "basis": "Harm to a person is level 5 on the impact scale" }, "response": "reduce", "action": "Use a traffic controller on every road rated at 60 km/h or more", "owner": "Safety manager", "trigger": "Any near miss reported", "residual": { "likelihood": 1, "impact": 5 } },
    { "id": "R7", "category": "Financial", "cause": "later meter orders are priced in US dollars", "event": "the exchange rate may fall", "consequence": "a budget overrun of about AUD 200,000", "likelihood": { "score": 2, "basis": "Treasury's estimate: a 20% chance of a 5% fall" }, "impact": { "score": 2, "basis": "AUD 200,000 is level 2 on the impact scale" }, "response": "accept", "action": "Hold the overrun in contingency", "owner": "Finance manager", "trigger": "The rate falls below 0.62" }
  ]
}
```

The likelihood scale is the method's. The impact scale is in the input, in the utility's terms. A risk is high from a rating of 15 and medium from 8.

The register, in rank order:

| Rank | ID | Risk | L | I | Rating | Band | Response | Owner | Residual | Band after |
| ---: | --- | --- | ---: | ---: | ---: | --- | --- | --- | ---: | --- |
| 1 | R2 | Because one meter pit in seven is flooded or damaged, installation may run slower than planned, leading to the programme finishing 4 months late. | 4 | 4 | 16 | High | reduce | Field delivery manager | 9 | Medium |
| 2 | R3 | Because the billing system has never taken half-hourly readings, bills may be wrong after the first cut-over, leading to refunds and a notice from the regulator. | 3 | 5 | 15 | High | reduce | Head of billing | 8 | Medium |
| 3 | R6 | Because crews work beside live roads, a worker may be struck by a vehicle, leading to harm to a person and a stop to all work. | 2 | 5 | 10 | Medium | reduce | Safety manager | 5 | Low |
| 4 | R1 | Because the meter supplier has one factory and a lead time of 14 weeks, a shipment may arrive late, leading to install crews standing idle at AUD 60,000 a week. | 3 | 3 | 9 | Medium | reduce | Procurement manager | 6 | Low |
| 5 | R5 | Because the radio network has gaps in the hill suburbs, new meters may fail to report, leading to manual reading continuing in those suburbs. | 3 | 3 | 9 | Medium | transfer | Head of technology | 6 | Low |
| 6 | R4 | Because customers have not been told that crews need access to their property, more than one customer in twenty may refuse entry, leading to meters left unreplaced and return visits. | 4 | 2 | 8 | Medium | reduce | Customer manager | 4 | Low |
| 7 | R7 | Because later meter orders are priced in US dollars, the exchange rate may fall, leading to a budget overrun of about AUD 200,000. | 2 | 2 | 4 | Low | accept | Finance manager | | Low |

Two risks with the same rating are ranked by the higher impact, so R6 comes before R1.

Before the responses, 2 risks are high, 4 are medium and 1 is low. After the responses, 0 are high, 2 are medium and 5 are low.

The heat map, with impact in rows and likelihood in columns:

| Impact | 1 | 2 | 3 | 4 | 5 |
| ---: | --- | --- | --- | --- | --- |
| 5 | | R6 | R3 | | |
| 4 | | | | R2 | |
| 3 | | | R1, R5 | | |
| 2 | | R7 | | R4 | |
| 1 | | | | | |

The script passes the register with 1 minor finding: R6 has the highest impact (5) and a rating of 10, which is not high. The steering meeting therefore sees three risks: R2 and R3 because they are high, and R6 because a low likelihood must not hide harm to a person.

What makes this version right: each risk states a cause, an event and a consequence, each score has a basis that a reader can check against the written scale, the ratings spread from 4 to 16 so the order is clear, each response is an act that lowers a named score, each risk has one owner and a trigger that comes before the event, and the event that had already happened is in the issue log.
