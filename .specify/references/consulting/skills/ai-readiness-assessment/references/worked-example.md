# Worked example: readiness of a building materials distributor

The firm and every fact are invented to show the method.

## The request

Assess our AI readiness. We distribute building materials from 40 branches. The board's ambition is AI in two uses in every branch within 18 months: answering customer order questions, and recommending quote prices. Facts from our interviews:

- The board approved the ambition in March. The chief operating officer owns it. 1.2 million is in next year's budget.
- Order and price history for all branches is in one system, with a named data owner. About 8% of customer records are duplicates.
- We have an approved AI tool with single sign-on. It has no link to the order system.
- 30 of 600 staff have had AI training. Branch managers have not been briefed.
- There is no AI policy and nobody approves AI uses. Two pilots put customer data into a public AI tool with no privacy review.
- Five pilots run. Two have an owner. One has a measured result. None has a path to everyday use. No one decides which pilots get money.

## A first draft that is wrong

> **AI readiness scorecard**
>
> | Dimension | Score (1 to 5) |
> | --- | --- |
> | Strategy | 4 |
> | Data | 4 |
> | Technology | 3 |
> | People | 2 |
> | Governance | 1 |
> | Operating model | 3 |
>
> **Overall readiness: 2.8 out of 5. The organisation is moderately ready and can proceed to scale.** Leadership is committed and five pilots show strong momentum.
>
> **Recommendations:** set up an AI centre of excellence; launch an AI literacy programme for all 600 staff; build a data lake; reach 5 on every dimension within two years.

What is wrong with it:

1. **It reports an average.** 2.8 reads as "nearly there". The governance score of 1 means no use can go live in a branch, and customer data is in a public tool today.
2. **The scores have no evidence and no level definitions.** A reader cannot tell why data is 4, or what a 4 is.
3. **It counts pilots as strength.** Five pilots with one measured result and no path to everyday use show that nobody chooses or funds the work. That is an operating model score of 2, not 3.
4. **The target is 5 everywhere.** The two uses need good order data and a link to one system. They do not need a data lake.
5. **The actions close no named gap and have no owner.** None of them stops the customer data going into a public tool.

## The same assessment done correctly

> **Verdict.** The organisation is not ready to put AI into its branches, for one reason: it has no AI governance. There is no policy and no approver, and two pilots put customer data into a public tool. Until that is fixed, neither use can go live. Strategy and data are close to what the ambition needs. The second gap is the operating model: nobody decides which pilots get money.
>
> Scope: the whole organisation, against the ambition of two uses in 40 branches within 18 months.
>
> | Dimension | Score | Target | Evidence | Gap |
> | --- | --- | --- | --- | --- |
> | Governance | 1 | 3 | No policy, no approver, customer data in a public tool with no privacy review | 2 (blocking) |
> | Operating model | 2 | 3 | Five pilots, no one allocates funds, one measured result | 1 |
> | People | 2 | 3 | 30 of 600 trained, branch managers not briefed | 1 |
> | Technology | 3 | 4 | Approved tool with single sign-on, no link to the order system | 1 |
> | Data | 4 | 4 | One system, named owner, 8% duplicate customer records | 0 |
> | Strategy | 4 | 4 | Board approval, named owner, 1.2 million budgeted | 0 |
>
> Targets come from the ambition. Both uses touch customers and prices, so governance needs risk tiers and a named approver (3), not a full audit function (5). Both need a link to the order system, so technology needs 4.
>
> | Level | Governance | Operating model |
> | --- | --- | --- |
> | 1 | No policy and no approver | Pilots start with no funding decision |
> | 3 | Policy, risk tiers and a named approver for each use | One forum funds and stops AI work, and each use has a measure |
> | 5 | Controls tested and audited each year | Value from each use is tracked in the budget |
>
> The other four definitions follow the same form.
>
> | Pilots | With owner | With measured result | With path to everyday use |
> | --- | --- | --- | --- |
> | 5 | 2 | 1 | 0 |
>
> | Action | Gap closed | Owner | Effort |
> | --- | --- | --- | --- |
> | Stop customer data going into the public tool, this week | Governance | Chief operating officer | Low |
> | Write the AI policy, set risk tiers and name an approver, using `ai-governance-controls` | Governance | General counsel [Assumption] | Medium |
> | Decide scale, fix or stop for the five pilots, using `pilot-to-scale-review` | Operating model | Chief operating officer | Low |
> | Link the approved tool to the order system | Technology | Head of IT [Assumption] | Medium |
> | Brief the 40 branch managers before the first use goes live | People | Head of branches [Assumption] | Low |

What makes this version right: the verdict opens with the one gap that blocks the ambition and gives no average, every score cites a fact from the interviews, the targets come from the two uses and not from a perfect 5, the five pilots are counted against the three tests, and the first action closes the blocking gap.
