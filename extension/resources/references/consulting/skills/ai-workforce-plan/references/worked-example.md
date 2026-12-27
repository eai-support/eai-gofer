# Worked example: a workforce plan for a procurement team

The firm and every figure are invented to show the method.

## The request

Plan how AI changes our procurement team of 30: 18 buyers, 8 category managers and 4 team leaders. Two uses go live on 1 June, owned by the head of procurement: AI raises purchase orders for catalogue items, and AI compares supplier quotes. We may later use AI to chase late deliveries and to review contracts, but nothing is decided. The training budget is 45,000. In a survey the team rated its own AI skill at 3.8 out of 5.

Time shares from last year's activity study:

- Buyers: raise purchase orders 30%, compare quotes 25%, chase late deliveries 20%, resolve invoice mismatches 15%, supplier meetings 10%.
- Category managers: negotiate with suppliers 35%, category strategy 25%, contracts 20%, spend analysis 20%.
- Team leaders: assign work and coach 40%, approve orders 30%, reporting 30%.

The workflow redesign gives these savings: purchase orders 80% of the time, quote comparison 40%, spend analysis 50%, reporting 50%. If they happen, chasing would save 50% and contract review 30%.

## A first draft that is wrong

> **AI workforce impact**
>
> | Role | Automatable | Headcount today | Headcount after |
> | --- | --- | --- | --- |
> | Buyers | 60% | 18 | 7 |
> | Category managers | 30% | 8 | 6 |
> | Team leaders | 0% | 4 | 4 |
>
> **Skills.** The team rates itself 3.8 out of 5, so the gap is small. The main skill needed is prompt engineering.
>
> **Training.** All 30 staff attend a two-day AI literacy course in January.

What is wrong with it:

1. **It rates job titles.** The 60% has no tasks behind it. The activity study gives the time shares, and the draft does not use them.
2. **It turns a share of time into posts.** 18 buyers become 7 with no decision by anyone on hiring, contracts or budgets. That work belongs to `ai-value-capture-plan`.
3. **It mixes planned with possible.** It does not say which uses are decided. The chasing and contract uses have no owner and no date, and a reader cannot tell whether the 60% counts them.
4. **It adds no new work.** Someone must check the orders that AI raises and deal with the ones it cannot.
5. **It trusts a self-rating.** The team gave the 3.8 before any of them had used the tools on real orders.
6. **One course, five months early.** January training for a June go-live will be forgotten, and it says nothing about what a buyer does differently.
7. **Team leaders are left out.** They are rated 0% and get no path, though they will decide how the freed time is used.

## The same plan done correctly

> **The two planned uses change about a third of a buyer's time and little of anyone else's. The skill that matters most is checking AI output, not writing prompts.**
>
> **Role impact.** Share of time affected = time share of the task x share of its time AI saves.
>
> | Role | Headcount | Planned: share of time affected | Possible, not decided | Tasks added | Net time freed (planned) |
> | --- | --- | --- | --- | --- | --- |
> | Buyers | 18 | 30% x 80% + 25% x 40% = 34% | Chasing: 20% x 50% = 10% | Check AI orders and handle the ones AI cannot raise: 6% [Estimate] | 28% |
> | Category managers | 8 | Spend analysis: 20% x 50% = 10% | Contracts: 20% x 30% = 6% | Check AI analysis against source data: 2% [Estimate] | 8% |
> | Team leaders | 4 | Reporting: 30% x 50% = 15% | None | Read the AI quality measures and reassign freed time: 10% [Estimate] | 5% |
>
> These are shares of time, not posts. `ai-value-capture-plan` decides what the freed time is worth and whether any post changes.
>
> **Future role profiles**
>
> - Buyer: owns supplier performance for a group of suppliers. Main tasks: check and release AI orders, handle exceptions, resolve mismatches, meet suppliers. Decides: which quote to accept, within the limit.
> - Category manager: owns the category plan. Main tasks: negotiation, strategy, contracts, and challenge of AI spend analysis. Decides: the supplier mix.
> - Team leader: owns the quality and pace of the team's work. Main tasks: assign work, coach, approve orders, watch the override rate. Decides: how freed time is used.
>
> **Skill gap matrix.** Scale: 1 aware, 2 does it with help, 3 does it alone, 4 teaches others.
>
> | Role group | Skill | Current level | Source | Target | How to close | Owner |
> | --- | --- | --- | --- | --- | --- | --- |
> | Buyers | Checking an AI order against the contract price and the requisition | 1 | Not tested. The 3.8 self-rating is for general AI skill | 3 | Train, then test on 20 real orders | Head of procurement |
> | Buyers | Supplier judgement that routine orders used to teach | 2 [Estimate] | Team leader rating, to collect | 3 | New buyers raise 50 orders by hand in their first month | Team leaders |
> | Category managers | Challenging AI spend analysis | 2 [Estimate] | Manager rating, to collect | 3 | Train | Head of procurement |
> | Team leaders | Reading the override rate and reassigning work | 1 | Not tested | 3 | Train and coach | Head of procurement |
>
> **Uplift plan** (costs are [Estimate], total 22,800 of the 45,000 budget)
>
> | Role group | Learning path | Format | Duration | Cost | Timing |
> | --- | --- | --- | --- | --- | --- |
> | Buyers | Release and correct AI orders | Half-day on live orders, then four weeks of checked practice | 5 weeks | 18 x 600 = 10,800 | Starts 18 May |
> | Category managers | Challenge AI spend analysis on their own category | Two workshops | 2 weeks | 8 x 900 = 7,200 | Starts 25 May |
> | Team leaders | Run a team that uses AI | Three coaching sessions | 6 weeks | 4 x 1,200 = 4,800 | Starts 11 May |
>
> **Measures:** share of buyers who pass the 20-order test, share of catalogue orders raised by AI, override rate, and retention of category managers.
>
> **People risks:** buyers will read "28% of time freed" as a threat to their jobs. Say what is planned and what is not decided. Check whether a change to the buyer role needs consultation [to confirm with HR]. `change-plan` takes the communications.

What makes this version right: every share comes from the tasks and their time, planned uses stand apart from possible ones, the new checking work is taken off, no share becomes a post, each current level names its source, the routine practice that new buyers lose is replaced, each path starts within three weeks of go-live, and team leaders have a profile and a path.
