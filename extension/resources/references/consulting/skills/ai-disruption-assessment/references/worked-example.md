# Worked example: AI exposure of a contact centre outsourcer

The firm and every figure are invented to show the method.

## The request

We may buy a contact centre outsourcer and hold it for five years. How exposed is it to AI? Revenue is 200 million and EBITDA is 23.6 million. It has three lines:

- Customer service for retail and telecoms clients: revenue 120 million, EBITDA margin 10%. Billed by the agent hour. Contracts run three years.
- Collections and complaints for banks: revenue 50 million, margin 16%. Billed by the agent hour. The firm says the regulator requires a person to decide hardship cases and complaints.
- Claims back-office for insurers: revenue 30 million, margin 12%. Billed by the claims handler.

Management's plan says AI copilots will cut handling time by 30% and lift the margin from 12% to 18%. It also says the firm's data from 40 million contacts a year is a strong defence.

## A first draft that is wrong

> **AI exposure: moderate.** Generative AI will change the contact centre industry, but the firm is well placed.
>
> - AI is a tailwind. Copilots cut handling time by 30%, which lifts EBITDA margin from 12% to 18%, or about 12 million more EBITDA.
> - Defences are strong: long client relationships and proprietary data from 40 million contacts a year.
> - Risk: some simple contacts may move to chatbots over time.
>
> **Recommendation:** proceed, and monitor developments in AI.

What is wrong with it:

1. **It rates the firm, not the pools.** "Moderate" averages a line that AI can replace with a line the regulator protects.
2. **It names no mechanism.** "Will change the industry" does not say which client stops paying for what.
3. **It counts the cost gain as margin.** Every rival can buy the same copilots. Clients will ask for the saving at renewal, and all three lines renew inside the hold period.
4. **It misses the pricing unit.** The firm sells agent hours. A 30% cut in handling time is a 30% cut in billable hours for the same contacts, unless the price changes.
5. **It takes the defences from the seller.** The contact data belongs to the clients' customers and sits in the clients' systems. Nothing shows the firm may use it, or that a rival needs it.
6. **It gives one figure, on the upside only, and no signpost.** "Monitor developments" tells nobody what to look for.

## The same assessment done correctly

> **The largest line is the most exposed. In the base case AI puts 7.1 million of the 23.6 million EBITDA at risk by year 5, and 4.8 million of that is in customer service. Management's 18% margin is not a base case: the firm bills by the hour, so shorter handling time cuts its revenue first.**
>
> **Impact map** (millions; at risk by year 5)
>
> | Pool | Size | Margin | EBITDA | Effect | Where profit moves | Share of hours lost: low, base, high | EBITDA at risk: low, base, high |
> | --- | --- | --- | --- | --- | --- | --- | --- |
> | Customer service, retail and telecoms | 120 | 10% | 12.0 | Replace, for routine contacts | To clients, who answer routine contacts with their own AI agents, and to AI platform suppliers | 20%, 40%, 60% | 2.4, 4.8, 7.2 |
> | Collections and complaints, banks | 50 | 16% | 8.0 | Improve | To clients in price. Rivals get the same gain, so shorter handling time means fewer billed hours at renewal | 10%, 15%, 25% | 0.8, 1.2, 2.0 |
> | Claims back-office, insurers | 30 | 12% | 3.6 | Reshape | To insurers, who read claims documents with AI and keep the work, or pay by the claim | 15%, 30%, 50% | 0.54, 1.08, 1.8 |
> | Total | 200 | | 23.6 | | | | 3.74, 7.08, 11.0 |
>
> The firm's share of each market was not given [to confirm]. The shares of hours lost are [Estimate]. EBITDA at risk = share of hours lost x pool EBITDA. [Assumption] The price for each hour holds and agent cost falls with hours. Site and management costs do not fall as fast, so these figures are more likely low than high. Each loss is counted once, as hours. No price cut is added on top.
>
> Total at risk is 16%, 30% and 47% of EBITDA. Timing follows the contracts: little moves before a renewal, and every three-year contract renews at least once in the hold period.
>
> **Defence scorecard**
>
> | Pool | Data | Relationships | Regulation | Switching costs | Network effects | Assets |
> | --- | --- | --- | --- | --- | --- | --- |
> | Customer service | Weak: the data is the clients' | Medium | None | Weak: an AI agent needs no site and no hiring | None | Weak: sites and seats lose value |
> | Collections and complaints | Weak | Medium | Strong, if the rule is as the firm says [Unverified] | Medium | None | Medium |
> | Claims back-office | Weak | Medium | Weak | Medium: links to the insurers' claims systems | None | Weak |
>
> **Replication test.** For routine customer service, a client could put an AI agent on its own help content in months, with a platform supplier, at a cost far below a year of agent hours [Estimate; basis: no site, hiring or training is needed]. For hardship and complaint decisions, a rival still needs trained people and the bank's approval, so replication is slow.
>
> **Signposts**
>
> | Pool | Event and threshold | Where to look |
> | --- | --- | --- |
> | Customer service | Billed hours for a client fall more than 10% in a year while its contact volume holds | Monthly billing by client |
> | Customer service | A top-ten client asks for a price by resolved contact at renewal | Renewal requests |
> | Collections and complaints | Renewal discounts pass 15% | Renewal terms |
> | Claims back-office | An insurer client starts reading claims documents with its own AI | Client announcements and tenders |
>
> **Opportunities:** run AI agents for clients and charge by resolved contact, with people for the hard cases; move capacity to regulated work, where a person is required.
>
> **Moves worth testing:** customer service: attack with an outcome price, or exit the routine work. Banks: defend. Insurers: partner with a claims platform. `strategic-options` makes the choice. Before a bid, confirm the regulator's rule with counsel and ask for billed hours by client for the last 24 months.

What makes this version right: each pool has its own rating, a mechanism that names who stops paying, and its pricing unit; the cost gain is not counted as margin because rivals get it too; each defence is tested and not copied from the seller; the value at risk is a range with its assumptions and is counted once; and each signpost is an event with a threshold.
