---
name: change-plan
description: "Plans the people side of change: impact, readiness, communications, training and adoption metrics. Use to drive adoption."
---

# Change Plan

Help each affected group move from the old way of working to the new one, and prove adoption.

## Input

- The change, the operating model gaps (from `operating-model` if any), the future-state process (from `process-mapping` if any), the affected groups, and the timeline (from `implementation-roadmap` if available).

## Depth

- **Quick view**: the person names the change and the groups and wants a first plan. Give the impact table, and for each group one intervention aimed at its first weak step. Mark each readiness rating you did not measure [Assumption].
- **Full plan**: give all three outputs.
- **Do not write a change plan** when the request is how to handle named people (use `stakeholder-map`), or when the new way of working is not yet designed (use `operating-model` or `process-mapping`). Say so.

## Method

1. Assess impact by group: what changes in process, systems, role, and behaviour. Rate the degree High, Medium, or Low.
2. Assess readiness with ADKAR (Awareness, Desire, Knowledge, Ability, Reinforcement). Find the first weak step per group.
3. Write the case for change: why, why now, and what it means for each group.
4. Plan interventions per group:
   - Communications: audience, message, channel, sender, timing.
   - Training: content, format, timing.
   - Change agents and sponsor actions.
   - Reinforcement: incentives, recognition, and KPIs.
5. Plan for resistance: likely causes and responses.
6. Define adoption metrics: usage, proficiency, and speed of adoption.

## Judgment rules

These are the errors a first draft makes most often. Check each one before you present.

1. **Communications and training do not change behaviour by themselves.** A first draft is a communications calendar with a training course. For each High impact group, say what changes in its incentives, role, measures or manager's routine. If nothing changes there, say that the old behaviour will return, and name who can decide the change.
2. **Name what each group loses.** An impact row that lists only benefits is a sales text. Write the loss: authority, overtime, discretion or status. Resistance starts there.
3. **Aim at the first weak step, which is often not Knowledge.** Training repairs Knowledge. A group that understands the change and does not want it has a Desire gap, and more training will not close it. Answer the loss.
4. **Close the old way.** A draft adds the new process and leaves the old form or system open. Give the date the old route closes and who closes it, or mark it [to confirm].
5. **Choose the sender for each message.** A draft sends everything from the project team. People hear the reason for the change from the senior sponsor, and the effect on their own job from their line manager.
6. **Measure behaviour in the work, not attendance.** "90% trained" measures the project. Measure the new behaviour, such as the share of jobs logged on site, with a baseline, a target, a date, and the level that triggers action.
7. **Readiness needs a source.** Give each rating its evidence: a survey, interviews or a manager's view. With none, mark it [Assumption].
8. **Never invent an owner, a date or a target.** Name a role and mark it [Assumption], or write [to confirm].

Read `references/worked-example.md` when a group loses something in the change. It shows one plan done wrongly and then correctly.

## Output

1. Impact table: Group | What changes | Degree | Readiness gap.
2. Intervention plan: Group | Action | Owner | Timing.
3. Adoption metrics with targets.

When a document file is wanted, hand the finished tables to a file skill of the host.

## Quality bar

- Interventions target each group's weakest readiness step.
- Adoption is measured, not assumed.
- Each High impact group has its loss named and a change to incentives, role or measures.
- No owner, date or target is invented.

## Boundaries

- Not for individual stakeholder tactics: use `stakeholder-map`.
- Not for the project timeline: use `implementation-roadmap`.
- Not for roles: use `raci-builder`.
- Not for an organisation's readiness to scale AI: use `ai-readiness-assessment`.
- Not for role redesign and skills uplift for AI: use `ai-workforce-plan`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
