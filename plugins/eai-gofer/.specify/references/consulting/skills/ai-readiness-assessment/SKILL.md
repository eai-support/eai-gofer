---
name: ai-readiness-assessment
description: "Scores AI readiness across strategy, data, technology, people, governance and operating model. Use before scaling AI."
---

# AI Readiness Assessment

Show how ready an organisation is to get value from AI at scale, and what to fix first.

## Input

- The organisation's goals, current AI use and pilots, data sources, core systems, skills, policies, and budget. Interview, survey, or workshop notes help.

## Depth

- **Quick view**: score the six dimensions from what the person tells you. Mark each score [Estimate]. Name the one gap that blocks the ambition.
- **Full assessment**: interviews, a survey or documents exist. Do every step, with written level definitions and evidence for each score.
- **Do not assess readiness** when the person has one chosen use and needs a funding decision (use `business-case`), or needs a decision on pilots that run today (use `pilot-to-scale-review`). Say so, and check only what that use needs.

## Method

1. Confirm the scope: the whole organisation, one business unit, or one function.
2. Before scoring, write what scores of 1, 3, and 5 look like for each dimension. Then score six dimensions from 1 (not started) to 5 (scaled), with evidence for each score:
   - Strategy: an AI ambition tied to business goals, with an owner and a funded plan.
   - Data: the data that priority uses need exists, is accessible, has an owner, and is good enough.
   - Technology: approved AI tools, secure access, and links to core systems.
   - People: AI skills by role, leadership sponsorship, and capacity to change.
   - Governance: AI policy, risk tiers, human oversight, privacy, and regulatory compliance.
   - Operating model: who funds, prioritises, builds, and runs AI work, and how value is measured.
3. Check the scale gap: count the current pilots that have an owner, a measured result, and a path to everyday use. Use `pilot-to-scale-review` for a decision on each pilot.
4. Set a target score per dimension from the ambition. The gap is the target minus the score. A low score matters only where the ambition needs that dimension.
5. Rank the gaps by effect on value and by effort to close.
6. Recommend the first 3 to 5 actions with owners.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Never report an average.** A mean of 3.2 hides a governance score of 1 that stops every use from going live. Name the blocking gap: the dimension furthest below its target that stops the ambition. Lead the verdict with it.
2. **A score needs evidence someone could check.** "Leadership is committed" is an opinion. Cite a funded plan, a named owner, a count of trained staff, or a dated policy. With no such evidence, score 2 at most and say what would raise it.
3. **Score the data that the priority uses need, not the data estate.** A data lake does not make three uses ready. Name the uses and the data each needs. If no priority uses exist, say so and use `ai-opportunity-scan`.
4. **The target is not 5.** A firm that buys AI inside standard software needs technology at 3. A gap measured against 5 spends the first year on work the ambition does not need.
5. **Many pilots are not readiness.** Twelve pilots with no owner, no measured result and none in everyday use show a weak operating model. Count the three tests; do not count pilots.
6. **Self-ratings run high.** When the people responsible gave the scores, say so. Test the two highest scores against a document or a system.
7. **Order the actions by what they unblock.** The first action closes the blocking gap, even when another gap is easier. Each action names an owner and the gap it closes. "Set up a centre of excellence" closes no named gap.

Read `references/worked-example.md` before an assessment goes to an executive team. It shows one assessment done wrongly and then correctly.

## Output

1. Scorecard: Dimension | Score | Target | Evidence | Gap.
2. Level definitions: Dimension | What 1 looks like | What 3 looks like | What 5 looks like.
3. Pilot summary: Pilots | With owner | With measured result | With path to everyday use.
4. Ranked gaps and first actions: Action | Gap closed | Owner | Effort.
5. A one-paragraph readiness verdict. It opens with the blocking gap and gives no average score.

## Quality bar

- Every score cites evidence and matches the written level definitions.
- Gaps are measured against target scores set from the ambition, not against a perfect score.
- The verdict names one blocking gap, and the first action closes it.

## Boundaries

- Not for finding where AI creates value: use `ai-opportunity-scan`.
- Not for the full target operating model: use `operating-model`.
- Not for general strengths and weaknesses: use `swot-analysis`.
- Not for risks to delivering a plan: use `risk-assessment`.
- Not for one group's readiness to adopt a change: use `change-plan`.
- Not for AI risk tiers and controls: use `ai-governance-controls`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
