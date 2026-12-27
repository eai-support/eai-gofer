# Worked example: refund for a returned item

The retailer, the steps and the times are invented to show the method.

## The request

An online retailer pays a refund about 11 days after a returned parcel arrives. Customers complain. The head of customer service asks for a map of the refund process from the parcel's arrival to the payment, and for the reason it is slow.

## A first draft that is wrong

| Step | Action | Role | Type | Next | Touch time (minutes) |
| --- | --- | --- | --- | --- | ---: |
| 1 | Parcel received | Warehouse | task, start | 2 | 3 |
| 2 | Inspection | | task | 3 | 6 |
| 3 | Return recorded in the order system | Warehouse | task | 4, 5 | 4 |
| 4 | Refund approved? | Customer service | decision | 6 (Yes) | 3 |
| 5 | Customer told that the refund is refused | Customer service | task | | 10 |
| 6 | Refund paid | Finance | task, end | | 4 |
| 7 | Return details queried | Customer service | task | 8 | 5 |
| 8 | Return record corrected | Warehouse | task | 7 | 4 |

The draft concludes: "The process takes 39 minutes of work. It is efficient. The delay must be a staffing problem."

What is wrong with it:

1. **It has no waiting time.** The draft measures touch time only, so the elapsed time equals 39 minutes. The customer waits 11 days. The map cannot show where.
2. **The decision has one way out.** "Refund approved?" has a Yes and no No. The rework path is not on the map.
3. **A task has two ways out.** Step 3 leads to step 4 and to step 5. The rule that picks the path is hidden.
4. **The query loop is not joined to the flow and has no exit.** Steps 7 and 8 lead only to each other. Nothing leads into them from the start, and no path from them reaches the end.
5. **A step ends nowhere.** Step 5 has no way out and is not marked as an end.
6. **Roles are departments, and one step has none.** "Warehouse" and "Customer service" do not say who acts. No one inspects the item.
7. **The steps are states.** "Parcel received" and "Refund paid" say what is true, not what someone does.

The script reports 10 findings on this draft and does not pass it: 4 blocker, 4 major and 2 minor.

## The same map done correctly

Input file, with times in minutes:

```json
{
  "title": "Refund for a returned item", "timeUnit": "minutes",
  "steps": [
    { "id": "1", "name": "Receive the returned parcel", "actor": "Returns clerk", "type": "task", "start": true, "next": ["2"], "touch": 3, "wait": 1440 },
    { "id": "2", "name": "Inspect the item", "actor": "Returns clerk", "type": "task", "next": ["3"], "touch": 6, "wait": 2880 },
    { "id": "3", "name": "Is the item fit for resale?", "actor": "Returns clerk", "type": "decision", "next": [{ "to": "4", "label": "Yes" }, { "to": "5", "label": "No" }], "touch": 1, "wait": 0 },
    { "id": "4", "name": "Record the return in the order system", "actor": "Returns clerk", "type": "task", "next": ["6"], "touch": 4, "wait": 0 },
    { "id": "5", "name": "Write to the customer with the reason for refusal", "actor": "Customer service agent", "type": "task", "end": true, "touch": 10, "wait": 1440 },
    { "id": "6", "name": "Is the refund above 100 GBP?", "actor": "Customer service agent", "type": "decision", "next": [{ "to": "7", "label": "Yes" }, { "to": "8", "label": "No" }], "touch": 2, "wait": 2880 },
    { "id": "7", "name": "Does the team leader approve the refund?", "actor": "Customer service team leader", "type": "decision", "next": [{ "to": "8", "label": "Yes" }, { "to": "4", "label": "No, the record is incomplete" }], "touch": 3, "wait": 4320 },
    { "id": "8", "name": "Pay the refund to the customer's card", "actor": "Payments clerk", "type": "task", "end": true, "touch": 4, "wait": 2880 }
  ]
}
```

The script reports no blocker and no major finding. It raises two minor points, and both are findings about the process, not faults in the map:

- 6 of 9 links pass the work to another role (66.7%).
- The map has a loop, through steps 4, 6 and 7, and the time totals count each step once.

| Step | Action | Role | Type | Next | Hand-off to | Touch | Wait |
| --- | --- | --- | --- | --- | --- | ---: | ---: |
| 1 | Receive the returned parcel | Returns clerk | task, start | 2 | | 3 | 1,440 |
| 2 | Inspect the item | Returns clerk | task | 3 | | 6 | 2,880 |
| 3 | Is the item fit for resale? | Returns clerk | decision | 4 (Yes); 5 (No) | Customer service agent | 1 | 0 |
| 4 | Record the return in the order system | Returns clerk | task | 6 | Customer service agent | 4 | 0 |
| 5 | Write to the customer with the reason for refusal | Customer service agent | task, end | | | 10 | 1,440 |
| 6 | Is the refund above 100 GBP? | Customer service agent | decision | 7 (Yes); 8 (No) | Customer service team leader; Payments clerk | 2 | 2,880 |
| 7 | Does the team leader approve the refund? | Customer service team leader | decision | 8 (Yes); 4 (No, the record is incomplete) | Payments clerk; Returns clerk | 3 | 4,320 |
| 8 | Pay the refund to the customer's card | Payments clerk | task, end | | | 4 | 2,880 |

Time for one pass with no rework, each step counted once:

| Measure | Minutes |
| --- | ---: |
| Touch time | 33 |
| Wait time | 15,840 |
| Elapsed time | 15,873 |
| Touch time as a share of elapsed time | 0.21% |

The elapsed time is 15,873 minutes, about 11 days. The work is 33 minutes of it. The longest wait is 4,320 minutes (3 days) before step 7, the team leader's approval. That is 27.27% of all waiting. The waits before steps 2, 6 and 8 are 2,880 minutes (2 days) each.

What the map shows: staffing is not the cause. The refund waits in four queues, and the longest is an approval that applies only above 100 GBP. The first questions for the root causes are why approvals are done in a batch, and what share of refunds the team leader sends back to step 4. That share is not yet measured, so the totals assume no rework [Assumption].

What makes this version right: each step is an action by one named role, each decision has two labelled outcomes, the rework path is on the map and has an exit, both ends are marked, each step has a touch time and a wait time, and the totals show that waiting, not work, is the process.
