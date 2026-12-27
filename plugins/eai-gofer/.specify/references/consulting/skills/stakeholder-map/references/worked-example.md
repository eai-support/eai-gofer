# Worked example: electronic rostering for nursing

The hospital, the people and the scores are invented to show the method.

## The request

A hospital will replace paper nursing rosters with an electronic rostering system, to cut agency spend. The programme director asks for a stakeholder map before the pilot wards are named.

## A first draft that is wrong

| Stakeholder | Influence | Interest | Current stance | Needed stance | Action | Owner |
| --- | --- | --- | ---: | ---: | --- | --- |
| Chief nurse | High | High | +1 | +2 | Monthly update | Programme director |
| Nursing staff | High | High | -1 | +1 | Newsletter and roadshows | Programme director |
| Union | High | High | -2 | +2 | | |
| Director of finance | High | High | | | Monthly update | Programme director |
| Ward managers | High | High | -1 | +1 | Workshops | Programme director |
| Head of payroll | High | High | 0 | +1 | Monthly update | Programme director |
| Head of IT service | High | High | 0 | 0 | Monthly update | Programme director |

What is wrong with it:

1. **Everyone is high and high.** All 7 stakeholders sit in "manage closely". The map sets no priority, so the head of IT service gets the same attention as the chief nurse.
2. **No score has a basis.** Nothing says what each one signs, controls or can stop.
3. **The opponent with the most power has no plan.** The union is at -2, has no action and has no owner. It is also asked to move 4 steps, to champion.
4. **Three rows are not people.** "Nursing staff" and "Ward managers" are groups. They belong in the change plan. "Union" does not say who speaks for it.
5. **One owner holds six.** The programme director cannot manage six stakeholders closely, and is not the person a union chair listens to.
6. **A stance is missing.** The director of finance has no stance. No one has asked.
7. **The action is the same for all.** "Monthly update" is a channel. It does not answer a concern, because no concern is written down.

The script reports 14 findings on this draft and does not pass it: 1 blocker, 10 major and 3 minor.

## The same map done correctly

Input file. A score of 4 or more is high:

```json
{
  "title": "Electronic rostering for nursing", "threshold": 4, "maxPerOwner": 5,
  "stakeholders": [
    { "name": "Chief nurse", "type": "person", "influence": 5, "influenceBasis": "Approves every change to the nurse rostering policy.", "interest": 5, "interestBasis": "Agency spend is the largest overrun in the nursing budget.", "stance": 1, "neededStance": 2, "concerns": "Ward managers lose control of their rosters.", "action": "Agree the rostering rules before the pilot, and report agency spend each month.", "owner": "Programme director" },
    { "name": "Staff-side chair, nursing union branch", "type": "person", "influence": 4, "influenceBasis": "Can raise a formal dispute, which stops the roll-out until it is heard.", "interest": 5, "interestBasis": "Members' shift patterns and self-rostering rights change.", "stance": -1, "neededStance": 0, "concerns": "Fixed shift patterns that members rely on for childcare.", "action": "Hold a joint review of the rostering rules before the pilot wards are named.", "owner": "Chief nurse" },
    { "name": "Director of finance", "type": "person", "influence": 5, "influenceBasis": "Releases the budget at each stage.", "interest": 2, "interestBasis": "One of 30 projects in the savings plan.", "stance": 1, "neededStance": 1, "concerns": "Savings arrive later than planned.", "action": "Send the savings figures each quarter. Meet before each budget stage.", "owner": "Programme director" },
    { "name": "Medical director", "type": "person", "influence": 4, "influenceBasis": "Sits on the executive board, which can stop the programme.", "interest": 1, "interestBasis": "Medical rosters are out of scope.", "stance": 0, "neededStance": 0, "concerns": "A later extension to medical rosters.", "action": "Confirm in writing that medical rosters are out of scope.", "owner": "Programme director" },
    { "name": "Matron for medicine", "type": "person", "influence": 3, "influenceBasis": "The other matrons follow this matron on ward practice.", "interest": 5, "interestBasis": "The 9 pilot wards are in medicine.", "stance": -1, "neededStance": 1, "concerns": "More administration for ward managers.", "action": "Design the pilot together, and give the matron the first results to present.", "owner": "Deputy chief nurse" },
    { "name": "Head of payroll", "type": "person", "influence": 2, "influenceBasis": "Runs the pay interface but does not decide scope.", "interest": 4, "interestBasis": "Roster data will drive enhancements pay.", "stance": 0, "neededStance": 1, "concerns": "Pay errors in the first month.", "action": "Run two parallel pay runs before go-live.", "owner": "Programme manager" },
    { "name": "Head of IT service", "type": "person", "influence": 3, "influenceBasis": "Controls the release calendar.", "interest": 2, "interestBasis": "A standard hosted product with one interface.", "stance": 0, "neededStance": 0, "concerns": "Support calls at go-live.", "action": "Agree the go-live date in the release calendar.", "owner": "Programme manager" }
  ]
}
```

The script passes it with no findings: 7 stakeholders, with 2 to manage closely, 2 to keep satisfied, 2 to keep informed and 1 to monitor. One opponent has high influence: the staff-side chair.

The engagement plan, in the order to act:

| Stakeholder | Influence | Interest | Approach | Current stance | Needed stance | Gap | Owner |
| --- | ---: | ---: | --- | ---: | ---: | ---: | --- |
| Staff-side chair, nursing union branch | 4 | 5 | Manage closely | -1 | 0 | 1 | Chief nurse |
| Chief nurse | 5 | 5 | Manage closely | +1 | +2 | 1 | Programme director |
| Medical director | 4 | 1 | Keep satisfied | 0 | 0 | 0 | Programme director |
| Director of finance | 5 | 2 | Keep satisfied | +1 | +1 | 0 | Programme director |
| Matron for medicine | 3 | 5 | Keep informed | -1 | +1 | 2 | Deputy chief nurse |
| Head of payroll | 2 | 4 | Keep informed | 0 | +1 | 1 | Programme manager |
| Head of IT service | 3 | 2 | Monitor | 0 | 0 | 0 | Programme manager |

The largest gap is 2 steps, for the matron for medicine. No owner has more than 1 stakeholder to manage closely.

What the map tells the programme director: the first meeting is the joint review with the staff-side chair, and the chief nurse leads it. The aim is a neutral stance, not support. The matron for medicine has less formal power but the largest gap, and the pilot runs on the matron's wards, so the pilot is designed with the matron. Nursing staff and ward managers as groups go to the change plan.

Each stance is [Assumption] until the owner has heard it from the stakeholder. The map names people and their stance: only the four owners may see it.

What makes this version right: each score rests on a stated fact, the scores spread the stakeholders over four quadrants, each row is a person who can be met, the one opponent with high influence has an action and an owner that this person listens to, the needed stance is the least that the programme needs, and no owner holds more stakeholders than they can meet.
