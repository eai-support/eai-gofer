# Worked example: warehouse system roll-out

The company, the dates and the milestones are invented to show the method.

## The request

A food distributor's board approved a new warehouse management system for its two warehouses. The programme starts on 4 January 2027. The operations director asks for a roadmap, and wants the first warehouse live before the summer peak in July.

## A first draft that is wrong

Workstreams: Process, Data, System, People.

| ID | Milestone | Workstream | Date | Owner | Done when | Depends on |
| --- | --- | --- | --- | --- | --- | --- |
| M1 | Kick-off held | Process | 2027-01-15 | Programme manager | | |
| M2 | System configured | System | 2027-06-04 | IT delivery manager | | M9 |
| M3 | Testing complete | System | 2027-06-11 | IT delivery manager | The test team signs off all 40 test cases. | M2 |
| M4 | Staff trained | People | 2027-06-25 | | | M3 |
| M5 | First warehouse goes live | System | 2027-06-14 | Operations director | | M3, M4 |
| M6 | Paper pick lists withdrawn | Process | 2027-06-28 | Warehouse manager | | M5 |
| M7 | Second warehouse goes live | System | 2027-09-06 | Operations director | | M5 |

What is wrong with it:

1. **The dates come from the deadline.** Five milestones land in June 2027, the month before the peak. The plan works back from "live before July" and stacks everything there.
2. **Go-live comes before the training it depends on.** M5 is dated 14 June. M4, which it depends on, is dated 25 June.
3. **A dependency points at nothing.** M2 depends on M9, the data clean-up. M9 is not in the plan, and the Data workstream has no milestone.
4. **There is no quick win.** Nothing that people can see lands in the first 90 days. The only early milestone is a kick-off, which is an activity.
5. **Six milestones have no done criterion, and one has no owner.** No one can say when "Staff trained" is reached, or who answers for it.

The script reports 11 findings on this draft and does not pass it: 2 blocker and 9 major.

## The same roadmap done correctly

Input file:

```json
{
  "title": "Warehouse system roll-out", "start": "2027-01-04", "quickWinDays": 90, "period": "month", "maxPerPeriod": 4, "workstreams": ["Process", "Data", "System", "People"],
  "milestones": [
    { "id": "M1", "name": "Stock accuracy in aisle 4 reaches 98%", "workstream": "Process", "date": "2027-02-26", "owner": "Warehouse manager", "done": "Two weekly counts in aisle 4 match the stock record at 98% or more.", "quickWin": true },
    { "id": "M2", "name": "Item and location data cleaned", "workstream": "Data", "date": "2027-03-19", "owner": "Master data lead", "done": "Every active item has one location and one unit of measure." },
    { "id": "M3", "name": "System configured and tested", "workstream": "System", "date": "2027-04-30", "owner": "IT delivery manager", "done": "The test team signs off all 40 test cases.", "dependsOn": ["M2"], "leadDays": 30 },
    { "id": "M4", "name": "Shift leaders trained", "workstream": "People", "date": "2027-05-21", "owner": "Training lead", "done": "All 12 shift leaders pass the practical test.", "dependsOn": ["M3"], "leadDays": 14 },
    { "id": "M5", "name": "First warehouse goes live", "workstream": "System", "date": "2027-06-14", "owner": "Operations director", "done": "One full week of orders is picked from the new system.", "dependsOn": ["M3", "M4"], "leadDays": 14 },
    { "id": "M6", "name": "Paper pick lists withdrawn", "workstream": "Process", "date": "2027-07-12", "owner": "Warehouse manager", "done": "No paper pick list is printed for two weeks.", "dependsOn": ["M5"], "leadDays": 21 },
    { "id": "M7", "name": "Second warehouse goes live", "workstream": "System", "date": "2027-09-06", "owner": "Operations director", "done": "One full week of orders is picked from the new system.", "dependsOn": ["M5"], "leadDays": 60 }
  ]
}
```

The script passes it with no findings: 7 milestones in 4 workstreams, no more than 1 in any month, and 1 quick win in the first 90 days.

| ID | Milestone | Workstream | Date | Day from start | Last dependency | Days of work needed | Slack (days) |
| --- | --- | --- | --- | ---: | --- | ---: | ---: |
| M1 | Stock accuracy in aisle 4 reaches 98% (quick win) | Process | 2027-02-26 | 53 | | 0 | 53 |
| M2 | Item and location data cleaned | Data | 2027-03-19 | 74 | | 0 | 74 |
| M3 | System configured and tested | System | 2027-04-30 | 116 | M2 | 30 | 12 |
| M4 | Shift leaders trained | People | 2027-05-21 | 137 | M3 | 14 | 7 |
| M5 | First warehouse goes live | System | 2027-06-14 | 161 | M4 | 14 | 10 |
| M6 | Paper pick lists withdrawn | Process | 2027-07-12 | 189 | M5 | 21 | 7 |
| M7 | Second warehouse goes live | System | 2027-09-06 | 245 | M5 | 60 | 24 |

Slack is the date, less the date of the last dependency, less the days of work needed. For M4: day 137 less day 116 less 14 days gives 7.

Critical path: M2, M3, M4, M5, M6. It is the longest chain of dependencies, with 5 milestones, and it ends on 2027-07-12. The tightest milestones on it are M4 and M6, with 7 days of slack each. The smallest slack in the plan is 7 days.

Quick win: M1, on day 53. A manual count routine in one aisle needs no new system, and it shows the result the system is bought for.

What the roadmap tells the director: the first warehouse goes live on 14 June, more than two weeks before July, and that holds only while the data clean-up finishes by 19 March. The training has 7 days in hand before its date, and the go-live has 10 days in hand after the training. The second warehouse goes live after the peak, not during it.

What makes this version right: each milestone is a state with a done criterion that a third person can check, each has one owner, each date follows from its dependencies and the work between, the data clean-up that the first draft forgot is a milestone with an owner, every workstream has a milestone, a real result lands in the first 90 days, and the slack shows which milestone to watch.
