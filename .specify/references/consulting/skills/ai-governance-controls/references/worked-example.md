# Worked example: controls for three AI uses at a consumer lender

The firm and every fact are invented to show the method.

## The request

Set the governance controls for our three AI uses before the risk committee meets. We are a consumer lender in one country.

- Use A: AI summarises each customer call into the case notes. Agents read the notes later.
- Use B: a model recommends credit limit increases. Increases under 2,000 are applied with no person involved. About 9,000 a month are applied this way.
- Use C: a chatbot on our website answers customers' questions about fees and repayment dates.

Our AI policy says a human stays in the loop for all AI.

## A first draft that is wrong

> **AI governance framework**
>
> Principles: fairness, transparency, accountability, safety.
>
> | Control | Owner |
> | --- | --- |
> | AI policy | Risk |
> | Human in the loop for all AI | The business |
> | Bias testing | IT |
> | Model documentation | IT |
> | AI ethics committee reviews every use | AI ethics committee |
> | Compliance with all applicable AI and privacy law | Legal |
>
> All three uses are generative AI and are rated **medium** risk. With these controls the uses comply with the regulations.

What is wrong with it:

1. **No control answers a named harm.** The list would be the same for any firm. Nothing says what "bias testing" tests, on which use, against what harm.
2. **There is no evidence.** A policy that says a human stays in the loop is contradicted by use B, which applies 9,000 increases a month with no person involved.
3. **The owners cannot act.** "The business" and "IT" are not roles. A committee is given a control to operate.
4. **One tier for three different uses.** Use B changes what a customer owes. Use A drafts an internal note. Both are "medium", and use B is not generative AI at all.
5. **The same heavy path for every use.** A full committee review for call summaries will delay a low-risk use by months.
6. **It states that the uses comply.** That is a legal opinion, and nobody has checked it.

## The same controls done correctly

> **Use B needs the committee's attention first. It acts on customers' credit with no person and no fairness test. Uses A and C can go live with light controls.**
>
> **Tier criteria**, written before rating:
>
> | Tier | Criteria | Oversight |
> | --- | --- | --- |
> | High | Changes a person's credit, money or legal position, or is hard to reverse | A person approves each recommendation, or AI acts within set limits with sample review and monitoring, approved by the risk committee |
> | Medium | Speaks to customers, and a wrong answer can cost them money | A person reviews samples each week |
> | Low | Internal draft that a person reads before use | The user checks the draft |
>
> **AI use register**
>
> | Use | What it does | Data | Main harms | Tier | Oversight | Approver | Accountable owner |
> | --- | --- | --- | --- | --- | --- | --- | --- |
> | B: limit increases | Acts under 2,000 | Credit and account history | Unfair treatment of a group; customers given debt they cannot repay | High | AI acts within the 2,000 limit; a credit analyst reviews 200 applied increases a month | Risk committee | Head of credit |
> | C: website chatbot | Answers | Fee and repayment data | A wrong fee or date that the customer acts on | Medium | Weekly sample of 100 answers | Chief risk officer | Head of customer service |
> | A: call summaries | Drafts | Call recordings | A wrong note that an agent relies on later | Low | The agent reads and corrects the note | Head of customer service | Head of customer service |
>
> Owners are [Assumption] until the lender confirms them.
>
> **Control matrix**
>
> | Control | Risk or obligation it answers | Tiers | Owner | Evidence | Frequency |
> | --- | --- | --- | --- | --- | --- |
> | Fairness test on held-out accounts: approval rates by age band and sex | Unfair treatment (B) | High | Head of credit risk models | Test report with the rates and the pass threshold | Before use, then every 6 months |
> | Affordability check before any increase is applied | Debt the customer cannot repay (B); responsible lending rules [Unverified: compliance to confirm] | High | Head of credit | Monthly report: increases applied, and arrears at 90 days for those accounts | Monthly |
> | Sample review of applied increases, with the override rate | Over-reliance on the model (B) | High | Senior credit analyst | Review log: 200 cases, decisions changed, reasons | Monthly |
> | Answers limited to the published fee table, with a route to an agent | Wrong fee or date (C) | Medium | Head of customer service | Weekly sample log: 100 answers, errors found | Weekly |
> | Notice that the customer is talking to AI | Customer misled (C); consumer rules [Unverified] | Medium | Head of customer service | Screenshot of the notice in the live chatbot | At each release |
> | Registration and approved tool only | Privacy breach of customer data (A, B, C) | All | Data protection officer | Register entry with the tool and data approved | At start, and after a material change |
>
> **Gaps today**
>
> | Gap | Risk | Action | Owner | Date |
> | --- | --- | --- | --- | --- |
> | Use B runs with no fairness test and no review | Unfair treatment, unseen | Run the test; start the monthly sample | Head of credit | [to confirm] |
> | The policy says a human is in the loop; use B has none | The policy is untrue | Change the policy to oversight by tier | Chief risk officer | [to confirm] |
> | No list of AI inside bought software or public tools used by staff | Uses with no tier | Ask each department head for both | Data protection officer | [to confirm] |
>
> This is not a legal opinion. Counsel confirms each obligation marked [Unverified].

What makes this version right: each use has its own tier, set by what can happen to a customer, each control names the harm or obligation it answers, one role that owns it and the record that proves it ran, the low-tier use has a short path, the gap between the policy and use B is stated, and no line claims that a use complies with a law.
