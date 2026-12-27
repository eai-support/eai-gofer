---
name: risk-assessment
description: "Builds a risk register for an approved plan: likelihood, impact, mitigation, owner and trigger. Use to manage delivery risks."
---

# Risk Assessment

Find what could stop the plan from delivering, and decide how to manage it.

## Input

- The plan or recommendation, and its key assumptions and dependencies.

## Depth

- **Quick view**: the person wants the main risks today. Give the top five, each with its three parts, both scores and one response. State the scales you assumed.
- **Full register**: the register will be reviewed and managed. Do every step, run the script, and give the workbook.
- **Do not build a register** when the question is how a result moves with its inputs (use `sensitivity-analysis`), or when the events have already happened (use `status-report`). Say so.

## Method

1. Identify risks that could stop the plan from delivering, across categories: strategic, financial, operational, people, technology, regulatory, reputational, and delivery.
2. Write each risk as cause, event, and consequence. Example: "Because vendor capacity is limited, the migration slips, which delays savings by two quarters."
3. Define both scales before rating. Likelihood: 1 rare (under 10 percent), 2 unlikely (10 to 30), 3 possible (30 to 50), 4 likely (50 to 80), 5 almost certain (over 80). Impact: 1 negligible to 5 severe, with each level set in the client's terms of cost, delay, quality, or harm, and written down. Rate each risk on both. Score = likelihood x impact.
4. Choose a response: avoid, reduce, transfer, or accept.
5. Define mitigation actions, owner, due date, and an early-warning trigger.
6. Rate residual risk after mitigation.
7. Highlight the top 5 risks.

## Judgment rules

Check each one before you present.

1. **A risk has three parts.** "Supplier delays" is a topic. No one can tell when it has occurred. Write the cause, the event and the consequence.
2. **An event that has happened is an issue.** Do not rate it at likelihood 5. Move it to the issue log and act now.
3. **Size the consequence, then read the score from the scale.** A 4 with no basis is a mood. Write what each score rests on: a count, a record, or a named person's estimate.
4. **If every risk is high, none is.** Compare the risks in pairs and ask which one you would fix first. More than five high risks means rate again.
5. **Monitor is not a response.** Watching changes neither the likelihood nor the impact. Choose a response, and make the watching the trigger.
6. **An action must move a score.** "Communications plan" is a heading. State the act, and whether it lowers the likelihood or the impact. A residual above the first rating means the scores are swapped.
7. **A trigger comes before the event.** "The migration slips" is the event. "Fewer than 520 installations a week for two weeks" warns the owner in time to act. The owner is one person, not a team.
8. **Do not multiply away a severe event.** Likelihood 1 times impact 5 scores 5 and drops off the top list. Report every risk at the highest impact beside the high risks.

## Compute and check

When you can run code, write the register to a JSON file and run the script in this skill's folder:

```bash
node scripts/risk-assessment.mjs risks.json --out register.xlsx
```

The header of `scripts/risk-assessment.mjs` gives the input format. The script rates and ranks the risks, counts them by band before and after the response, and places each on the heat map. It checks the three parts, the basis of each score, the spread of ratings, the owner, action, trigger and response of each high risk, the residual ratings, and events marked as happened. The workbook holds the register, the counts and the heat map as live formulas.

- A `blocker` finding means do not present it.
- Report each `major` finding to the reader, or fix it.
- A `minor` finding is a point to consider.

The script cannot find a missing risk or judge a score. That stays with you.

When you cannot run code, apply the same checks by reading the register, one row at a time.

Read `references/worked-example.md` before a full register. It shows one register done wrongly and then correctly.

## Output

1. Risk register: # | Risk (cause, event, consequence) | Category | L | I | Score | Response | Mitigation | Owner | Trigger | Residual.
2. Heat map positions and the top 5 risks.
3. For a full register where code can run: the workbook from the script, and its findings.

## Quality bar

- Risks are specific events, not vague worries.
- Every high risk has an owner and a trigger.
- The script reports no finding above minor.

## Boundaries

- Not for external trends: use `pestel-scan` or `swot-analysis`.
- Not for flexing model inputs: use `sensitivity-analysis`.
- Not for the issue, action, and decision log: use `status-report`.
- Not for controls and oversight of AI uses: use `ai-governance-controls`.
- Not for the rules a process must meet: use `compliance-obligation-map`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
