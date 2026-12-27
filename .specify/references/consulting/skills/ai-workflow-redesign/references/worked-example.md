# Worked example: trade credit applications at a wholesaler

The firm and every figure are invented to show the method.

## The request

Redesign our trade credit application workflow with AI. We get 3,000 applications a year. The steps today:

| Step | Who | Work | Wait before it |
| --- | --- | --- | --- |
| 1. Rekey the PDF form into the credit system | Credit administrator | 10 minutes | 1 day |
| 2. Chase missing documents (35% of applications) | Credit administrator | 10 minutes | 4 days |
| 3. Get the credit report and write the assessment | Credit analyst (2 people) | 45 minutes | 3 days |
| 4. Approve the limit (every application) | Credit manager | 10 minutes | 2 days |
| 5. Set up the account and send the letter | Credit administrator | 15 minutes | 1 day |

A complete application takes 7 days. One with missing documents takes 11 days. 10% of applications ask for a limit above 50,000.

## A first draft that is wrong

> **AI-enabled credit application workflow**
>
> | Step | Today | With AI |
> | --- | --- | --- |
> | 1 | Administrator rekeys the form | AI-assisted data entry |
> | 2 | Administrator chases documents | AI drafts the chase email |
> | 3 | Analyst writes the assessment | AI drafts the assessment, analyst reviews |
> | 4 | Manager approves | AI summarises the case for the manager |
> | 5 | Administrator sets up the account | AI drafts the welcome letter |
>
> AI halves the work at each step: 3,000 x 80 minutes x 50% = 2,000 hours saved, worth 80,000 a year. A human reviews all AI output.

What is wrong with it:

1. **It adds AI to five steps and removes none.** The rekeying, the chase and the second approval all stay, each with its queue.
2. **It aims at work time.** The work is 80 minutes. The elapsed time is 7 to 11 days, and nearly all of it is waiting. Halving the work leaves the customer waiting 7 days.
3. **It does not find the constraint.** The 3-day wait for two analysts sets the pace. The draft never says so.
4. **"A human reviews all AI output" is not a check.** It does not say who compares what with what.
5. **It has no exception path.** 35% of applications arrive incomplete today.
6. **It reports gross hours and turns them into money.** The 2,000 hours take off no time for checking, and the 80,000 is not a saving until a budget line changes.

## The same redesign done correctly

> **Outcome:** a credit decision the customer can trade on, within one day for a complete application.
>
> **Constraint today:** the analyst's assessment, with a 3-day queue for two people. The longest single wait is the 4-day document chase, which hits 35% of applications.
>
> **Five steps become three for nine applications in ten.**
>
> | Step | Done by | Check | Handoff to | Exception route | Time |
> | --- | --- | --- | --- | --- | --- |
> | 1. Capture: the customer fills in an online form. AI checks that it is complete and asks the customer for a missing document at once | AI alone | None needed: nothing is decided here | Step 2 | Still incomplete after 2 days: credit administrator (10% of applications) [Estimate] | Same day |
> | 2. Assess and decide: AI gets the credit report and drafts the assessment with a recommended limit | AI checked by a credit analyst | The analyst compares the recommended limit with the credit score band and the latest filed accounts, then approves or changes it | Step 3, or the credit manager | Low confidence, a score below the threshold, or a limit above 50,000: the analyst writes a full assessment (30% of applications) [Estimate] | 12 minutes; 45 minutes for exceptions |
> | 3. Set up the account and send the letter from the approved record | AI alone, within set limits | None needed: it copies an approved decision | The customer | A set-up that fails: credit administrator | Same day |
>
> The credit manager approves only limits above 50,000 (10% of applications), at 10 minutes each. An analyst stays accountable for every credit decision.
>
> **Steps removed**
>
> | Step removed | Why it is no longer needed |
> | --- | --- |
> | Rekeying | The form is filled in online |
> | Separate document chase | AI asks at capture, while the customer is still there |
> | Manager approval of every application | The analyst's check is the approval up to 50,000 |
>
> **Constraint analysis**
>
> | Current constraint | Change | Expected elapsed time |
> | --- | --- | --- |
> | Analyst assessment: 3,000 x 45 minutes = 2,250 hours a year | Analyst work falls to 1,095 hours, so the queue clears | 1 day for a standard application, 3 days for an exception [Estimate] |
>
> Reviewer capacity: 2,100 standard x 12 minutes + 900 exceptions x 45 minutes = 420 + 675 = 1,095 hours. That is under half of today's 2,250 hours, so the check does not become the new constraint.
>
> **Role changes and net hours freed** [Estimate]
>
> | Role | Tasks removed | Tasks added | Hours today | Hours in future | Net hours freed |
> | --- | --- | --- | --- | --- | --- |
> | Credit administrator | Rekeying, most chases, account set-up | Late chases and failed set-ups | 500 + 175 + 750 = 1,425 | 300 x 10 minutes = 50 | 1,375 |
> | Credit analyst | Writing standard assessments | Checking AI assessments | 2,250 | 1,095 | 1,155 |
> | Credit manager | Approving limits up to 50,000 | None | 500 | 300 x 10 minutes = 50 | 450 |
> | Total | | | 4,175 | 1,195 | 2,980 |
>
> **Measures:** share of AI limits the analyst changes (override rate), share of applications on the exception path, elapsed days, and bad debt on accounts opened this way against accounts opened before.
>
> The 2,980 hours are capacity by role. `ai-value-capture-plan` decides what they are worth. `ai-workforce-plan` takes the role changes.

What makes this version right: it starts from the outcome, names the constraint, removes three steps and says why each is not needed, states what the analyst compares with what, sizes the exception path at 30%, shows that the check fits within the analysts' time, and gives net hours by role without turning them into money.
