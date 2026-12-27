---
name: ai-workforce-plan
description: "Plans how AI changes each role and job: task mix, role profiles, skill gaps and AI training paths. Use to prepare staff for AI."
---

# AI Workforce Plan

Show how AI changes the work of each role, and plan how people gain the skills the new roles need.

## Input

- The roles in scope with headcount, their main tasks and time spent, the AI uses and redesigned workflows, hiring plans, and the training budget.

## Depth

- **Quick view**: one role. Give its tasks with time shares, its share of time affected, and its two largest skill gaps.
- **Full plan**: several roles with headcount and task data. Do every step.
- **Do not plan the workforce** to find a headcount or cost saving (use `ai-value-capture-plan`), or to train people on one new process (use `change-plan`). Say so.

## Method

1. List the roles in scope with headcount and the main tasks of each, with the share of time each task takes.
2. Rate each task: automated, assisted (with the share of its time AI saves), or unchanged, and mark whether the change is planned or only possible. Weight by time share to get each role's share of time affected. Reuse `ai-workflow-redesign` output when it exists.
3. Show the future task mix for each role: tasks removed, tasks added such as checking AI output and handling exceptions, and time freed. Take net hours freed from `ai-workflow-redesign` when it exists; do not recount them.
4. Write a short future role profile for each role group: purpose, main tasks, and decisions it owns.
5. Find the skill gaps for each role group: AI literacy, judging and checking AI output, domain skills that grow in value, and new technical skills. Define a proficiency scale per skill, and rate the current level from a test, a manager rating, or a self-rating, naming the source.
6. Choose how to close each gap: train, hire, redeploy, or partner, with an owner. Plan a learning path by role group with format, duration, cost, and timing that matches the rollout.
7. Set the measures: share of staff at target proficiency, use of AI in daily work, and retention of key people.
8. Note the people risks and any consultation needed. Hand adoption communications for one change to `change-plan`.

## Judgment rules

1. **Rate tasks, not job titles.** "Buyers are 60% automatable" comes from a title or a published study. List the role's tasks with time shares, rate each, then weight. With no task data, label the share [Estimate] and say how to get the data.
2. **Share of time affected is not headcount.** 30% of the time of 40 people is not 12 posts. Do not turn the share into posts or cost. `ai-value-capture-plan` does that.
3. **Keep planned apart from possible.** A use is planned only when it has an owner and a date. A draft that adds every possible use alarms people about changes nobody has funded.
4. **Add the new work.** Every assisted task brings checking and exceptions. A future task mix that only removes time is wrong. Show each task added, with its time.
5. **Protect the skill that AI removes the practice for.** When AI takes the routine cases, new staff stop learning the judgement that checking needs. Name the roles where this happens and plan how they learn it.
6. **A self-rating is the weakest source.** People rate their AI skill high before they use the tools in real work. Name the source of every level. Test a sample when the plan rests on self-ratings.
7. **Time each path to that role's go-live.** One course for everyone, months before the tools arrive, is forgotten. Each path says what the role will do differently, and starts within weeks of go-live.
8. **Give team leaders their own profile and path.** They decide how freed time is used, and they read the AI quality measures.

Read `references/worked-example.md` before a plan goes to the head of a function or to HR. It shows one plan done wrongly and then correctly.

## Output

1. Role impact table: Role | Headcount | Share of time affected | Planned or possible | Tasks added | Time freed.
2. Future role profiles.
3. Skill gap matrix: Role group | Skill | Current level | Target level | How to close | Owner.
4. Uplift plan: Role group | Learning path | Format | Duration | Cost | Timing.
5. Measures and people risks.
6. One line that hands the question of posts and cost to `ai-value-capture-plan`.

## Quality bar

- Time freed comes from task data or is labelled an estimate.
- Each skill gap has a closing route and an owner.
- No share of time is turned into posts, and every current level names its source.

## Boundaries

- Not for adoption communications and training on one new process: use `change-plan`.
- Not for turning freed time into financial results: use `ai-value-capture-plan`.
- Not for organisation structure: use `operating-model`.
- Not for task design inside one workflow: use `ai-workflow-redesign`.

## Rules

- If a required input is missing, ask once when you can. Otherwise state an assumption, label it [Assumption], and continue.
- Do not invent facts, figures, or sources. Use provided material or sources you can check; label other knowledge [Unverified] and estimates [Estimate].
