---
name: problem-framing
description: "Turns a vague business ask into one key question with scope, success criteria and constraints. Use before analysis starts."
---

# Problem Framing

Convert a loose request into a problem statement that a team can solve and a decision maker can accept.

## Input

- The request, plus any context on the business, the trigger, and the deadline.

## Depth

- **Quick view**: the person wants the question sharpened today. Give the decision, the key question, and the fields you could not fill.
- **Full worksheet**: a team will start work on it. Do every step, run the script, and give the worksheet and the open questions.
- **Do not frame** when the question is agreed and the person wants it split (use `issue-tree`), or wants the team, timeline and fees (use `engagement-proposal`). Say so.

## Method

1. State the decision this work will inform and who makes it.
2. Write the key question: specific, measurable, action-oriented, time-bound. Example: "How can we raise EBIT margin from 8% to 12% by FY27 without cutting R&D?"
3. Describe the context and the trigger: why now.
4. Set scope: what is in, what is out.
5. Define success criteria as measurable outcomes.
6. List constraints: budget, time, policy, things that must not change.
7. Name stakeholders and sources of insight.
8. Test the question: would a clear answer change a decision? If not, reframe.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Frame the outcome, not the solution.** "How do we implement the new platform?" has already decided. Ask what the platform is for, and put that outcome in the question. The platform becomes one option.
2. **One question, with a from, a to and a by.** "Improve onboarding and the customer experience" is two topics and no measure. Name one measure, its value now, its target value and the date.
3. **Name the person who decides.** "The leadership team" cannot say yes. Name one role, and the decision that person will make with the answer.
4. **Out of scope is the list you expect an argument about.** An empty list moves the argument to the final meeting. Name the nearby things the sponsor may assume are included.
5. **A constraint rules out a good idea.** "Budget to be confirmed" is an open question. A constraint is fixed and it removes options, such as "no new staff".
6. **Success is the result, not the report.** "A clear recommendation" is a deliverable. A success criterion is a business measure the sponsor will check on a date.
7. **Do not solve while you frame.** A cause or an option that comes up goes to the open questions. Splitting the question is the work of `issue-tree`.
8. **A reframed question is an assumption until the sponsor agrees it.** Show the request in the sponsor's words beside your question. Label each number the sponsor did not give as [Assumption].

## Compute and check

When you can run code, write the worksheet to a JSON file and run the script in this skill's folder:

```bash
node scripts/problem-framing.mjs framing.json --out framing.csv
```

The header of `scripts/problem-framing.mjs` gives the input format. The script checks that the key question is one question with a measure, a subject and a time, and holds no solution. It checks for a decision, a named decision maker, success criteria with a number and a date, constraints, both sides of the scope, and stakeholders. It writes the worksheet as a one-page CSV table.

- A `blocker` finding means do not start the analysis: the question is two questions, or it holds the solution.
- Fix each `major` finding, or list it as an open question for the sponsor.
- A `minor` finding is a point to consider.

The script reads words. It cannot see two topics joined in one question by a plain "and". It cannot judge whether this is the right question, or whether the decision maker agrees. That stays with you.

When you cannot run code, apply the same checks by reading the worksheet, one field at a time.

Read `references/worked-example.md` before a full worksheet. It shows one framing done wrongly and then correctly.

## Output

A problem statement worksheet with these fields: Decision and decision maker, Key question, Context, In scope, Out of scope, Success criteria, Constraints, Stakeholders, Deadline, Open questions.

For a full worksheet where code can run: the table from the script, and its findings.

## Quality bar

- One key question, not a list of topics.
- Success criteria can be measured.
- Scope exclusions are explicit.
- The script reports no finding above minor.

## Boundaries

- Not for profiling who will receive the answer: use `audience-brief`.
- Not for splitting the question into parts: use `issue-tree`.
- Not for the engagement scope, team, timeline, and fees: use `engagement-proposal`.
- Hand off to: `issue-tree`, `audience-brief`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
