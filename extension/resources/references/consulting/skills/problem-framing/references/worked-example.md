# Worked example: opening a business account

The bank, the people and every figure are invented to show the method.

## The request

The chief operating officer of a business bank writes: "Onboarding is taking far too long and customers are complaining. We probably need a new onboarding platform. Can you frame this up so the team can start?"

Facts given in a short call: opening a business current account takes 23 days. Two competitors do it in under 7 days. In 2026, 31% of applicants gave up before the account opened. The change budget for 2027 is 400,000 GBP. The answer is due on 26 February 2027.

## A first draft that is wrong

```json
{
  "decision": "",
  "decisionMaker": "Leadership team",
  "keyQuestion": "How do we implement a new onboarding platform and improve the customer experience?",
  "context": "Business customers complain that opening an account takes too long.",
  "inScope": ["Onboarding"],
  "outOfScope": [],
  "successCriteria": ["Faster onboarding", "Happier customers"],
  "constraints": [],
  "stakeholders": ["Leadership team"],
  "deadline": ""
}
```

What is wrong with it:

1. **The question holds the solution.** "How do we implement a new onboarding platform" has decided that a platform is the answer. Nobody has shown that software is what takes 23 days.
2. **It is two questions.** "And improve the customer experience" is a second topic. A team cannot tell which one to answer.
3. **It has no measure and no date.** The call gave 23 days and 31%. The question uses neither.
4. **Nobody decides.** "Leadership team" cannot say yes, and no decision is named.
5. **Success cannot be checked.** "Faster" and "happier" have no number and no date.
6. **Nothing is out of scope, and nothing is fixed.** Personal accounts, lending and the compliance policy will each come up in the final meeting.

The script reports 13 findings on this draft and does not pass it: 1 blocker, 9 major and 3 minor. It does not report point 2. It cannot see two topics joined by a plain "and".

## The same framing done correctly

Input file:

```json
{
  "decision": "Whether to fund a redesign of business account opening in the 2027 budget, and what to change first",
  "decisionMaker": "Chief operating officer",
  "keyQuestion": "How can we cut the median time to open a business current account from 23 days to 10 days by 30 September 2027, without weakening our compliance checks?",
  "context": "Two competitors now open a business account in under 7 days. In 2026, 31% of applicants gave up before the account opened.",
  "inScope": ["Business current accounts for firms with turnover under 5 million GBP", "Every step from application to first deposit", "Identity, ownership and credit checks"],
  "outOfScope": ["Personal accounts", "Lending products", "The choice of a software supplier"],
  "successCriteria": [
    { "measure": "Median days from application to open account", "target": "10 days", "by": "2027-09-30" },
    { "measure": "Share of applicants who give up before the account opens", "target": "15%", "by": "2027-09-30" }
  ],
  "constraints": ["No change to the anti-money-laundering policy", "Change budget of 400,000 GBP in 2027", "No new staff in the checks team"],
  "stakeholders": ["Head of business banking", "Head of compliance", "Checks team leader", "Branch managers", "Six recent applicants, for interviews"],
  "deadline": "2027-02-26",
  "openQuestions": ["Is the 23 days a median or a mean?", "How many of the 23 days does the bank wait for the customer?"]
}
```

The script passes this framing with no findings. It reads the measure, the subject and the time in the key question, with the time as "30 September 2027". It writes this table:

| Field | Content |
| --- | --- |
| Decision and decision maker | Whether to fund a redesign of business account opening in the 2027 budget, and what to change first. Decided by: Chief operating officer |
| Key question | How can we cut the median time to open a business current account from 23 days to 10 days by 30 September 2027, without weakening our compliance checks? |
| Context | Two competitors now open a business account in under 7 days. In 2026, 31% of applicants gave up before the account opened. |
| In scope | Business current accounts for firms with turnover under 5 million GBP; Every step from application to first deposit; Identity, ownership and credit checks |
| Out of scope | Personal accounts; Lending products; The choice of a software supplier |
| Success criteria | Median days from application to open account: 10 days by 2027-09-30; Share of applicants who give up before the account opens: 15% by 2027-09-30 |
| Constraints | No change to the anti-money-laundering policy; Change budget of 400,000 GBP in 2027; No new staff in the checks team |
| Stakeholders | Head of business banking; Head of compliance; Checks team leader; Branch managers; Six recent applicants, for interviews |
| Deadline | 2027-02-26 |
| Open questions | Is the 23 days a median or a mean?; How many of the 23 days does the bank wait for the customer? |

What changed from the request, for the chief operating officer to confirm:

- The request names a platform. The question asks for the outcome, a shorter time to open, and leaves the platform as one option. The choice of a supplier is out of scope for now.
- [Assumption] The targets of 10 days and 15%, the date of 30 September 2027, the turnover limit and the rule of no new staff did not come from the call. Each needs the chief operating officer's agreement before work starts.

What makes this version right: the question asks for one outcome with a value now, a target and a date, one named person makes one named decision, the scope says what the team will not do, and each number the sponsor did not give is marked for agreement.
