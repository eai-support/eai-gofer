# Worked example: a status report for a finance system programme

The figures are invented to show the method.

## The request

Write this month's status report for the steering committee. Facts: three workstreams. Data migration: the milestone "data loaded" was planned for 30 April and is now forecast for 28 May. The team can hold 28 May only with a second test environment, which costs 60,000 and needs the committee's approval. Training: on plan, 120 of 300 users trained against a plan of 110. Reporting: on plan. Budget: plan 2.0 million, spent 1.3 million, forecast 2.15 million. Go-live is planned for 30 June and depends on the data load. Last month every rating was Green. Use our rules: Green is less than 2 weeks late and less than 5% over budget; Amber is 2 to 4 weeks late or 5% to 10% over, and the team can recover it; Red is worse.

## A first draft that is wrong

> **Overall status: Green.** The programme made good progress this month.
>
> **Highlights.** The team held six workshops and completed two test cycles. Training is ahead of plan. Data migration is slightly behind, but the team is confident.
>
> **Budget.** 1.3 million spent of 2.0 million. On track.
>
> **Next steps.** Continue migration. Mark Evans to resolve the test environment by 15 May.

What is wrong with it:

1. **Green by average.** Go-live depends on the data load, and the data load is 4 weeks late. Two Green workstreams do not make the programme Green.
2. **Rated on work done, not on the forecast.** The budget is "on track" only if you read the spend to date. The forecast is 2.15 million, which is 7.5% over.
3. **No rule and no trend.** The reader cannot see why it is Green, or that last month was Green too.
4. **Activity in place of results.** Six workshops say nothing about dates.
5. **No ask.** The 28 May date needs 60,000 from the committee, and the report does not ask for it.
6. **An invented owner and date.** The facts name no person and no 15 May.

## The same report done correctly

> **Status report, steering committee. Period: this month [dates to confirm].**
>
> **Overall: Amber, was Green.** Data migration is 4 weeks late and go-live depends on it. The forecast holds only if the committee approves one item.
>
> **Decision needed**
>
> | Decision | Why | By when |
> | --- | --- | --- |
> | Approve 60,000 for a second test environment | Without it the team cannot hold 28 May for the data load, and 30 June for go-live is at risk | This meeting |
>
> **Workstreams**
>
> | Workstream | Now | Was | Rule applied |
> | --- | --- | --- | --- |
> | Data migration | Amber | Green | 4 weeks late (30 April to 28 May); the rule is 2 to 4 weeks, and the team can recover it |
> | Training | Green | Green | 120 users trained against a plan of 110 |
> | Reporting | Green | Green | On plan |
>
> **Budget: Amber, was Green.** Plan 2.0 million, spent 1.3 million, forecast 2.15 million. That is 7.5% over; the rule is 5% to 10%.
>
> **Milestones**
>
> | Milestone | Planned | Forecast | Status |
> | --- | --- | --- | --- |
> | Data loaded | 30 April | 28 May | Amber |
> | Go-live | 30 June | 30 June, if the data load holds | Amber |
>
> **Path to Green.** Data migration: second test environment, owner the migration lead [Assumption], date [to confirm]. Budget: the facts give no plan to recover the 0.15 million; the programme manager [Assumption] brings one to the next meeting.
>
> **Next period.** Load the data by 28 May. Train the other 180 users [dates to confirm].

What makes this version right: the overall rating follows the workstream that go-live depends on, each rating has its rule and last month's rating beside it, the budget is rated on the forecast of 2.15 million and not on the spend, the one decision leads the page with what happens without it, no name or date is invented, and the page is under 400 words.
